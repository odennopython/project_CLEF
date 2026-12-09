#!/usr/bin/env python3
"""econ_model.py — 『風切』の経済（玉鋼・成長・鍛冶・App 内課金）の模型と最適化（docs/120-economy.md）。

遊ぶ人の母集団を 90 日ぶん日ごとに模擬し、
  遊ぶ → 経験値・玉鋼 → 鍛冶（ガチャ）→ その日の手応え（目標への近さ・新しい刀・強くなった実感・詰まり・飽き・後悔）
  → 満足（指数の移動平均）→ 継続（離れる確率）→ 課金（足りない時だけ買う画面に出会う）
をつなぐ。目的関数は「90 日の期待収益（手取り）」と「満足した遊びの日数」の重み付きの和。害（弱い人の使いすぎ）の分は収益から引く。

正直な前提（docs/120 §8）：遊ぶ人の本物のデータは無い。係数は文献の幅と遊びの実測（docs/117 の bot）から置いた仮定で、
出る最適解は「この模型の上での最適」。結論は、順位と感度と頑健さ（前提を崩しても上位に残るか）で読むこと。

使い方（重いので回数を絞る。混んだ 4 コアの機械で、1 回の評価は N=3000 で約 3〜5 秒、all は約 30 分）：
  python3 tools/econ_model.py base                 今の値（meta.js・forge.js・iap.config.json）で 1 回。指標を出す
  python3 tools/econ_model.py calib                今の値で継続の目安（D1・D7・D30）に合わせる係数を格子で探し、課金率の a0 も並べる（結果は CAL・BEH に手で写す）
  python3 tools/econ_model.py search [n=240] [w=0.5]   乱択の探索 → 上位から座標ごとの詰め
  python3 tools/econ_model.py weights              重み w を 1.0〜0.0 で変えた時の最適解の違い
  python3 tools/econ_model.py sens                 推す案のまわりで、変数を 1 つずつ動かした時の効き（感度）
  python3 tools/econ_model.py robust               上位の案を、前提を崩した 10 の場面で比べる（最悪の場面での損の小ささで選ぶ）
  python3 tools/econ_model.py growth --g '<json>'   その案と今の案の経験値の曲線を、決まった遊び方の道筋で表にする（成長の担当へ）
  推す案（docs/120 §0）は REC_G・REC_PACKS・rec_theta()
  python3 tools/econ_model.py all                  上の全部（結果は --out に JSON で書く）
  共通：--n 2400 --seed 7 --out <path.json>
"""
import json
import math
import sys
import time

import numpy as np

# ═════════════════════════ 1. 遊びの表（変えない物。出典はコードの本体） ═════════════════════════
# 撃破の数（1 回の通し、bot human 40 回の平均。docs/117 §2.2）。ステージ 4・5 の内訳は測っていないので、合計に合わせて置いた（仮定）
KILLS = {1: (4.1, 8.4, 1.0), 2: (13.2, 5.9, 1.0), 3: (8.3, 7.2, 1.0), 4: (8.0, 7.4, 1.0), 5: (8.5, 8.0, 1.0)}
XP_BASE = np.array([8.0, 20.0, 150.0])                      # 雑魚・番・ボス（js/meta.js XP）
XPST = {1: 1.0, 2: 1.6, 3: 2.4, 4: 3.4, 5: 4.6}             # ステージの倍（js/meta.js XPST）
TAMA_KILL = np.array([2.0, 4.0, 25.0])                      # 撃破ごとの玉鋼（js/meta.js TAMA.kill）
TAMA_FIRST = {1: 220, 2: 300, 3: 360, 4: 420, 5: 500}       # 初回クリア
TAMA_AGAIN = {1: 90, 2: 110, 3: 130, 4: 150, 5: 170}        # 再クリア
MILE = {5: 100, 10: 200, 20: 300, 30: 400, 40: 500, 50: 700, 60: 1500}   # 節目の Lv
EARLY = [0, 20, 24, 28, 34, 42, 54, 72, 100, 150, 210, 280, 360, 440]    # Lv 1〜13 の表（js/meta.js EARLY）
MAXLV = 60
RUN_MIN = 4.0                                               # 1 回の通しの分（docs/117 §2.2 の模擬の長さ 3.3〜5.9 分の中ほど）

# 刀（js/swords.js・docs/119 §2）：段ごとの本数と威力の平均
TIER_N = [8, 8, 6, 10, 3]
TIER_POW = [1.04, 1.11, 1.18, 1.29, 1.38]
SW_TIER = np.repeat(np.arange(5), TIER_N)                   # 35 振りの段
SW_POW = np.array([TIER_POW[t] for t in SW_TIER])
REFUND = np.array([10, 30, 100, 500, 1500])                 # 研ぎ＋5 の後の被りを玉鋼に戻す（docs/110 §8 S-5）
TIER_V = np.array([0.6, 1.0, 2.0, 4.0, 6.0])                # 新しい刀の「うれしさ」の重み（仮定。段が上がるほど大きく、凹の関数で受ける）
SW_V = TIER_V[SW_TIER]
OPEN_AT = [1, 1, 2, 3, 5]                                   # その段が鍛冶に入るステージのクリア数（docs/110 §3）

# App Store（日本）の手取り：小規模事業者の手数料 10% ＋ App 内課金の決済の手数料 5%（Apple「Payment options on the App Store in Japan」）。
# 値段は税込で、手取りは税抜きから引く、と置いた（消費税の扱いは未確認）。
NET = 0.85 / 1.10

# ═════════════════════════ 2. 決める変数（今の値と、探す格子） ═════════════════════════
# 今の値（js/meta.js・js/forge.js RULE・app/iap.config.json）。packs は (玉鋼, 円)
CURRENT = dict(
    xp_k=1.0, xp_q=0.0,                 # 経験値の曲線：Lv 13 より上の倍と、後半の傾き（need ×k×(L/13)^q を Lv 13〜20 で滑らかにつなぐ）
    st_A=0.6, st_r=1.0,                 # 命と構えの倍：1 + A×((L−1)/59)^r（今は A=0.6・直線）
    tm_first=1.0, tm_again=1.0, tm_mile=1.0,   # 玉鋼：初回クリアの倍、再クリア・撃破・エンドレスの層の倍、節目の倍
    one=100, ten=900,                   # 一振り・十振り
    r=(60.0, 30.0, 8.0, 1.8, 0.2),      # 出る割合（侍・名・宝・国宝・神器）
    cardK=100, cardJ=300,               # 選び札（戻らない天井）
    packs=((120, 160), (650, 800), (1400, 1600), (4200, 4500)),
    starter=0,                          # 初めての購入の包み（1 回だけ・期限なし）：0＝無し
    st_pts=((1, 1.0), (10, 1.3), (30, 1.5), (60, 1.6)),   # 命と構えの折れ線（main の js/meta.js STAT、0a3f384 で前寄せに）
)
CURRENT_LINEAR = dict(CURRENT, st_pts=None)   # docs/120 §0〜§5 の比べで「今の値」としていた直線の版

# 日本の App Store で選べる値段（Apple「App Store の価格設定に関する最大のアップグレード」2022-12：最低 50 円、2,000 円までは 10 円刻み、
#   2,000〜15,000 円は 100 円刻み。下 2 桁が 80・90 の値段も選べる、とあるが、2,000 円より上で x,980 があるかは表が画像で読めず未確認）
def snap_yen(y):
    y = max(50, y)
    return int(round(y / 10) * 10) if y <= 2000 else int(round(y / 100) * 100)

PACK_PULLS = (1, 10, 20, 50)            # 包みを鍛冶の回数に揃える（一振り・十振り・十振り 2 回・十振り 5 回）

def make_packs(yen1, bulk):
    """一振りぶんの値段 yen1 と、いちばん大きい包みの割引 bulk から、4 つの包み（玉鋼, 円）を作る。割引は回数の対数で直線に増やす"""
    out = []
    for k, n in enumerate(PACK_PULLS):
        d = bulk * (math.log(n) / math.log(PACK_PULLS[-1]))
        out.append((n * 100, snap_yen(yen1 * n * (1 - d))))
    return tuple(out)

# 推す案（docs/120 §10 で改めた最終）。模型の上位の方向に沿い、統括の判断（終盤は「数十戦で 1 Lv」＝xp_k 0.8）と倫理の枠（包みの最大）で丸めた。
# 初回クリアは今のまま（命と構えの折れ線が序盤を既に厚くしたので、2 倍は「満足に敏い継続」の場面で今の main を下回った）
REC_G = dict(xp_k=0.8, xp_q=0.5, st_A=0.6, st_r=0.6, tm_first=1.0, tm_again=0.5, tm_mile=1.0, ten=800,
             r3=8.0, r4=1.8, r5=0.2, cardK=80, cardJ=300, yen1=120, bulk=0.0, starter=0)
REC_PACKS = ((100, 120), (800, 980), (1600, 1900), (4000, 4500))   # 一振り・十振り・十振り 2 回・十振り 5 回（ten=800 に揃える）

REC_STAT = ((1, 1.0), (10, 1.3), (30, 1.5), (60, 1.6))   # 命と構え：main の折れ線のまま（docs/120 §10。冪の式より上だった）

def rec_theta():
    th = theta_from(REC_G); th['packs'] = REC_PACKS; th['st_pts'] = REC_STAT; return th

GRID = dict(
    xp_k=[0.6, 0.8, 1.0, 1.25, 1.5],
    xp_q=[-0.5, 0.0, 0.5],
    st_A=[0.4, 0.6],                    # 上限 0.6（Lv 60 で 1.6 倍）は柱で決める（§3.3）。大きくすると模型は必ず得をする（詰まりが減る）ので、探索に入れない
    st_r=[0.6, 1.0, 1.5],
    tm_first=[0.75, 1.0, 1.5, 2.0],
    tm_again=[0.4, 0.6, 0.8, 1.0, 1.25],
    tm_mile=[0.5, 1.0, 2.0],
    ten=[1000, 900, 800],
    r3=[5.0, 8.0, 12.0],
    r4=[1.2, 1.8, 2.5, 3.5],
    r5=[0.2, 0.4, 0.6],
    cardK=[50, 80, 100, 150],
    cardJ=[150, 200, 300, 400],
    yen1=[100, 120, 140, 160],
    bulk=[0.0, 0.1, 0.2, 0.3],
    starter=[0, 1],
)

def theta_from(g):
    """格子の点 → 模擬の変数（命と構えは冪の式。折れ線は th['st_pts'] を後から置く）"""
    r3, r4, r5 = g['r3'], g['r4'], g['r5']
    th = dict(CURRENT, st_pts=None)
    th.update({k: g[k] for k in ('xp_k', 'xp_q', 'st_A', 'st_r', 'tm_first', 'tm_again', 'tm_mile', 'ten', 'cardK', 'cardJ', 'starter')})
    th['r'] = (100.0 - 30.0 - r3 - r4 - r5, 30.0, r3, r4, r5)
    th['packs'] = make_packs(g['yen1'], g['bulk'])
    th['_g'] = dict(g)
    return th

# ═════════════════════════ 3. 遊ぶ人の母集団と行動の係数（仮定。根拠は docs/120 §4.2） ═════════════════════════
POP = dict(
    freq_p=(0.50, 0.35, 0.15),          # 軽い・ふつう・重い（遊ぶ頻度の型）
    p_day=(0.40, 0.65, 0.85),           # 続けている間、その日に遊ぶ確率（ファミ通白書 2026：モバイルゲームを遊ぶ日は月 16.44 日＝0.55 を中ほどに）
    sess=(1.0, 1.5, 2.2),               # 遊ぶ日の回数（平均）
    runs=(2.0, 3.0, 4.0),               # 1 回に通す数（平均）。1 通し 4 分
    pi_pay=0.10,                        # 払いうる人の割合（買う画面で選ぶかは下の効用で決まる）。90 日の課金率が 2〜4% になるように置いた
    budget_med=1500.0, budget_sig=1.2,  # 払いうる人の 30 日の予算（円）：対数正規。平均 約 3,100 円、上位 1% 約 2.4 万円
    vuln=0.05,                          # 払いうる人のうち、使いすぎやすい人（予算 ×4・値段に鈍い ×0.4）。害の項で重く数える
    vuln_budget=4.0, vuln_ap=0.4,
    planner=0.5,                        # 十振りまで貯める人の割合（残りは一振りずつ打つ）
    skill_mu=0.0, skill_sd=1.0,
)
BEH = dict(
    kappa=1.2,                          # 満足が離れる確率に効く強さ：h = h0(t)·exp(−κS)
    a_v=1.4, a_pity=0.6, a_S=0.8, a_p=1.2, a_first=-0.8,   # 買う時の効用：回数の価値・天井に届く・満足・値段/予算・初めての購入の壁
    a0=2.2,                             # 買わない時の効用（calib で課金率 3% 前後に合わせた）
    g_lv=1.5, g_sw=1.0,                 # 命と構え（Lv）・刀の威力が勝ちの確率に効く強さ（対数で）
)
CAL = dict(h0=0.65, h1=12.0, hb=0.3)    # 離れる確率の基線：初日 h0、t 日目 h1·t^(−hb)（×人ごとの離れやすさ×exp(−κS)）。格子で今の値が D1 32%・D7 8%・D30 2.5% 前後になるよう合わせた（D1 31〜33・D7 7.6・D30 2.3）

# 前提を崩した場面（robust）
SCEN = {
    'base': {},
    '課金率が半分': dict(pi_pay=0.05),
    '遊ぶ頻度が倍': dict(sess=(2.0, 3.0, 4.4)),
    '遊ぶ頻度が半分': dict(sess=(0.5, 0.75, 1.1)),
    '満足に鈍い継続': dict(kappa=0.6),
    '満足に敏い継続': dict(kappa=2.4),
    '腕が低い（bot との差が大）': dict(skill_mu=-0.6),
    '値段に敏い': dict(a_p=1.8),
    '値段に鈍い': dict(a_p=0.6),
    '初めての購入の壁が無い': dict(a_first=0.0),
    '重い人が多い（予算の裾が長い）': dict(budget_sig=1.5),
}

def sig(x):
    return 1.0 / (1.0 + np.exp(-x))

# ═════════════════════════ 4. 曲線 ═════════════════════════
def need_table(th):
    """Lv L → L+1 に要る経験値。Lv 1〜13 は今の表（序盤「1 戦で 1 Lv」はオーナーの要求なので触らない）。14 からは今の式に倍をかける"""
    k, q = th['xp_k'], th['xp_q']
    need = np.zeros(MAXLV + 1)
    for L in range(1, MAXLV):
        if L < len(EARLY):
            need[L] = EARLY[L]; continue
        base = 40 * L + (3.5 * (L - 19) ** 2 if L > 19 else 0)   # js/meta.js needOf と同じ式。丸めは 1 回（JS の Math.round と同じに 0.5 は上へ）
        base = base * (1 + (k * (L / 13.0) ** q - 1) * min(1.0, (L - 12) / 8.0))
        need[L] = max(10, math.floor(base / 10 + 0.5) * 10)
    need[MAXLV] = 1e18
    return need

def stat_of(th, lv):
    """命と構えの倍。th['st_pts'] があれば折れ線（js/meta.js の STAT と同じ形：[[Lv, 倍], …]）、無ければ 1 + A×((L−1)/59)^r"""
    lv = np.clip(lv, 1, MAXLV)
    if th.get('st_pts'):
        xs, ys = zip(*th['st_pts'])
        return np.interp(lv, xs, ys)
    return 1.0 + th['st_A'] * ((lv - 1) / (MAXLV - 1)) ** th['st_r']

# ═════════════════════════ 5. 模擬 ═════════════════════════
def simulate(th, N=2400, seed=7, days=90, scen=None, detail=False):
    P = dict(POP); B = dict(BEH)
    for k, v in (scen or {}).items():
        (P if k in P else B)[k] = v
    rng0 = np.random.default_rng(seed)
    # 層別の標本：払いうる人を半分に増やして抜き出し、重みで母集団の割合に戻す（収益の揺れを小さくするため）
    payer = np.zeros(N, bool); payer[N // 2:] = True
    w = np.where(payer, P['pi_pay'] / 0.5, (1 - P['pi_pay']) / 0.5) / N     # 重みの和＝1（1 人の入れた人あたり）
    ftype = rng0.choice(3, N, p=P['freq_p'])
    skill = rng0.normal(P['skill_mu'], P['skill_sd'], N)
    coll = rng0.beta(2, 2, N)                                   # 集める動機の強さ
    planner = rng0.random(N) < P['planner']
    budget = np.exp(rng0.normal(math.log(P['budget_med']), P['budget_sig'], N))
    vuln = payer & (rng0.random(N) < P['vuln'])
    budget = np.where(vuln, budget * P['vuln_budget'], budget)
    a_p = np.where(vuln, B['a_p'] * P['vuln_ap'], B['a_p'])
    frail = rng0.gamma(0.6, 1 / 0.6, N)                         # 人ごとの離れやすさ（ジャンルが合わない人は経済と無関係に早く離れる）。平均 1
    gm = 1.0 + 0.5 * sig(skill - 0.5)                           # 決めの格の平均の倍（bot は 1.3〜1.4、人はそれより低い、docs/117 §2.2）
    p_day = np.array(P['p_day'])[ftype]; m_sess = np.array(P['sess'])[ftype]; m_runs = np.array(P['runs'])[ftype]

    need = need_table(th)
    r = np.array(th['r'], float)
    ONE, TEN, cK_, cJ_ = th['one'], th['ten'], th['cardK'], th['cardJ']
    TMX = int(th.get('togi_max', 5))                            # 研ぎの上限（docs/120 §12：5 → 100）
    BON = np.array([th['togi_bonus'](n) if th.get('togi_bonus') else 0.02 * n for n in range(TMX + 1)] + [0.0])   # 研ぎ n の威力の足し（割合）。最後は上限の後の印
    BON[TMX + 1] = BON[TMX]
    REF = np.array(th.get('refund', REFUND))
    packs = list(th['packs'])
    if th.get('starter'):
        packs = packs + [(packs[1][0] * 2, packs[1][1])]       # 初めての包み：十振りの包みと同じ値段で 2 倍の量（1 回だけ）
    PT = np.array([p[0] for p in packs], float); PY = np.array([p[1] for p in packs], float); NP = len(packs)
    starter_ix = NP - 1 if th.get('starter') else -1
    D = np.array([0, -1.6, -1.0, -0.5, 0.0, 0.5])               # ステージの難しさ（腕の目盛り。仮定）

    # 状態
    alive = np.ones(N, bool); lv = np.ones(N, int); xp = np.zeros(N); tama = np.zeros(N); paid = np.zeros(N)
    cleared = np.zeros(N, int); att = np.zeros(N); ringBest = np.zeros(N); ringRuns = np.zeros(N); replays = np.zeros(N)
    own = np.zeros((N, 35), np.int16); pulls = np.zeros(N); cK = np.zeros(N); cJ = np.zeros(N)
    S = np.zeros(N); bought = np.zeros(N, int); spent = np.zeros(N); sp30 = np.zeros((N, 30)); harm = np.zeros(N)
    starter_used = np.zeros(N, bool); income_ema = np.full(N, 300.0); xp_ema = np.full(N, 200.0)
    own[:, 0] = 1                                               # 無銘は最初から持つ
    satday = np.zeros(N); minutes = np.zeros(N); played_days = np.zeros(N)
    act = np.zeros(days + 1); alive_at = np.zeros(days + 1); rev_day = np.zeros(days + 1)
    first_new = np.full(N, -1.0); last_new = np.full(N, -1.0); gaps = []
    first_koku = np.full(N, -1.0); lv_at = {}; first_pay = np.full(N, -1.0); trace = []

    def power():
        o = own > 0
        p = SW_POW[None, :] * (1 + BON[np.clip(own - 1, 0, TMX)])
        return np.minimum(1.5, np.where(o, p, 1.0).max(1))

    def rates_for(cl):
        """解放前の段の率は侍刀へ（docs/110 §8 S-4）"""
        R = np.tile(r, (len(cl), 1))
        for t in (2, 3, 4):
            lock = cl < OPEN_AT[t]
            R[lock, 0] += R[lock, t]; R[lock, t] = 0
        return R / R.sum(1, keepdims=True)

    def want_of(ix):
        o = own[ix]; cl = cleared[ix]
        openm = np.stack([cl >= OPEN_AT[t] for t in SW_TIER], 1)
        unowned = ((o == 0) & openm) * SW_V[None, :]
        oc = np.clip(o, 1, TMX + 1); marg = (BON[oc] - BON[oc - 1]) / 0.02     # 次の研ぎ 1 つの伸び（前の決まりの ＋1＝2% を 1 とする）
        togi = ((o >= 1) & openm) * SW_V[None, :] * 0.08 * marg
        return (unowned.sum(1) + togi.sum(1)) / (SW_V.sum() * 1.4) * (0.5 + coll[ix])

    for day in range(days):
        rd = np.random.default_rng(seed * 100003 + day)        # 共通乱数：どの案でも同じ日に同じ乱数を引く
        u_play = rd.random(N); n_s = np.minimum(3, rd.poisson(m_sess)); n_r = np.minimum(6, 1 + rd.poisson(np.maximum(0, m_runs - 1)[:, None], (N, 3)))
        u_win = rd.random((N, 3, 6)); u_frac = rd.random((N, 3, 6)); z_lay = rd.normal(0, 1.2, (N, 3, 6))
        gum = rd.gumbel(0, 1, (N, 3, NP + 1)); u_h = rd.random(N); U = rd.random((N, 160)).astype(np.float32)
        ptr = np.zeros(N, int)

        play = alive & (u_play < p_day) & (n_s > 0)
        X = np.zeros(N); lv0 = lv.copy(); st0 = stat_of(th, lv); spend_today = np.zeros(N); new_today = np.zeros(N); newv = np.zeros(N)
        tama_in = np.zeros(N); xp_in = np.zeros(N); frustr = np.zeros(N); mastery = np.zeros(N); togi_up = np.zeros(N); new_hi = np.zeros(N)
        pw = power()

        def strike(mask, ten):
            """mask の人が一振り（ten=False）か十振り（ten=True）を打つ。被り・研ぎ・天井（選び札）・十振りの保証"""
            ix = np.where(mask)[0]
            if not len(ix):
                return
            R = rates_for(cleared[ix]); cum = R.cumsum(1)
            g = np.where(cleared[ix] >= OPEN_AT[2], 2, 1)
            got = np.zeros(len(ix), bool)
            for j in range(10 if ten else 1):
                u = U[ix, np.minimum(ptr[ix], 159)]; u2 = U[ix, np.minimum(ptr[ix] + 1, 159)]; ptr[ix] += 2
                t = (u[:, None] > cum).sum(1)
                if ten and j == 9:                               # 最後の一振りの前までに保証の段が出ていなければ、保証の段より上から引き直す
                    redo = ~got
                    if redo.any():
                        Rg = R[redo].copy(); Rg[np.arange(5)[None, :] < g[redo][:, None]] = 0; Rg /= Rg.sum(1, keepdims=True)
                        t[redo] = (u[redo][:, None] > Rg.cumsum(1)).sum(1)
                t = np.minimum(t, 4); got |= t >= g
                give(ix, t, u2)
                # 選び札（戻らない数え。その段が鍛冶に入ってから数える）
                k3 = cleared[ix] >= OPEN_AT[3]; cK[ix] += k3
                c3 = k3 & (cK[ix] % cK_ == 0) & (cK[ix] > 0)
                if c3.any():
                    pick(ix[c3], 3)
                k4 = cleared[ix] >= OPEN_AT[4]; cJ[ix] += k4
                c4 = k4 & (cJ[ix] % cJ_ == 0) & (cJ[ix] > 0)
                if c4.any():
                    pick(ix[c4], 4)
            pulls[ix] += 10 if ten else 1

        def give(ix, t, u2):
            base = np.cumsum([0] + TIER_N)[t]
            s = base + np.minimum((u2 * np.array(TIER_N)[t]).astype(int), np.array(TIER_N)[t] - 1)
            add_sword(ix, s)

        def add_sword(ix, s):
            c = own[ix, s]
            nw = c == 0; tg = (c >= 1) & (c <= TMX); rf = c >= TMX + 1
            own[ix, s] = np.minimum(c + 1, TMX + 2)
            cc = np.clip(c, 1, TMX + 1)
            new_today[ix] += nw; newv[ix] += nw * SW_V[s]; togi_up[ix] += tg * (BON[cc] - BON[cc - 1]) / 0.02   # 研ぎのうれしさは伸びの大きさに比例（前の ＋1 を 1）
            tama[ix] += rf * REF[SW_TIER[s]]
            if nw.any():
                jj = ix[nw]
                for p in jj:
                    if last_new[p] >= 0 and day > last_new[p]:
                        gaps.append((day - last_new[p], w[p]))
                    if last_new[p] < day:
                        last_new[p] = day
                    if first_new[p] < 0:
                        first_new[p] = day
                kk = jj[SW_TIER[s[nw]] >= 3]
                first_koku[kk] = np.where(first_koku[kk] < 0, day, first_koku[kk])

        def pick(ix, tier):
            lo = sum(TIER_N[:tier]); hi = lo + TIER_N[tier]
            o = own[ix, lo:hi].astype(float); o[o >= TMX + 1] = 99
            s = lo + o.argmin(1)
            add_sword(ix, s)

        def spend_tama(ix, n):
            tama[ix] -= n
            free = np.maximum(0, tama[ix] - paid[ix])                # 使う順：無償の玉鋼が先（有償の未使用残高を多めに見積もる＝資金決済法の見積もりで安全側）
            paid[ix] = np.minimum(paid[ix], tama[ix])

        def use_tama(mask):
            """持っている玉鋼で打つ（欲しい物がある間）"""
            wnt = np.zeros(N); ix = np.where(mask)[0]
            if len(ix):
                wnt[ix] = want_of(ix)
            for _ in range(40):
                can10 = mask & (wnt > 0.03) & (tama >= TEN) & (ptr < 140)
                if not can10.any():
                    break
                spend_tama(np.where(can10)[0], TEN); strike(can10, True)
            for _ in range(12):
                can1 = mask & ~planner & (wnt > 0.03) & (tama >= ONE) & (ptr < 156)
                if not can1.any():
                    break
                spend_tama(np.where(can1)[0], ONE); strike(can1, False)
            return wnt

        for si in range(3):
            on = play & (n_s > si)
            if not on.any():
                continue
            for ri in range(6):
                m = on & (n_r[:, si] > ri)
                if not m.any():
                    continue
                ix = np.where(m)[0]
                stv = stat_of(th, lv[ix]); pwi = pw[ix]
                first = cleared[ix] < 5
                # ── 初回クリアを目指す（次のステージ）──
                fi = ix[first]
                if len(fi):
                    s = cleared[fi] + 1
                    lg = 1.3 * (skill[fi] + 0.35 * np.log1p(att[fi]) - D[s]) + B['g_lv'] * np.log(stat_of(th, lv[fi])) + B['g_sw'] * np.log(pw[fi])
                    win = u_win[fi, si, ri] < sig(lg)
                    kz = np.array([KILLS[int(x)] for x in s])
                    frac = np.where(win, 1.0, 0.2 + 0.6 * u_frac[fi, si, ri])
                    kills = kz * np.stack([frac, frac, win.astype(float)], 1)
                    stk = np.array([XPST[int(x)] for x in s])
                    xg = (kills * XP_BASE).sum(1) * stk * gm[fi]
                    tg = (kills * TAMA_KILL).sum(1) * th['tm_again'] + win * np.array([TAMA_FIRST[int(x)] for x in s]) * th['tm_first']
                    xp[fi] += xg; xp_in[fi] += xg; tama[fi] += tg; tama_in[fi] += tg
                    att[fi] += 1; frustr[fi] += ~win
                    wi = fi[win]; cleared[wi] += 1; att[wi] = 0; mastery[wi] += 1
                # ── 全部クリアした後：ステージ 5 の再クリアとエンドレスを交互に（docs/117 §2.3 の道筋と同じ）──
                ri_ = ix[~first]
                if len(ri_):
                    ring = ((day + si + ri) % 2) == 0
                    if ring:
                        mu = 1.5 + 1.6 * skill[ri_] + 0.5 * np.log1p(ringRuns[ri_]) + 1.5 * np.log(stat_of(th, lv[ri_]) * pw[ri_])
                        L = np.clip(np.floor(mu + z_lay[ri_, si, ri]), 0, 30)
                        xg = 78 * gm[ri_] * (3 * (L + 1) + 0.35 * L * (L + 1) / 2)
                        tg = (20 * L + 3 * L * (L + 1) + (5.6 * L + 3) * 3) * th['tm_again']
                        hi = L > ringBest[ri_]; tg += hi * 60 * th['tm_again']; new_hi[ri_] += hi
                        ringBest[ri_] = np.maximum(ringBest[ri_], L); ringRuns[ri_] += 1
                    else:
                        kz = np.array(KILLS[5]); win = u_win[ri_, si, ri] < 0.85
                        frac = np.where(win, 1.0, 0.5)
                        xg = (kz * XP_BASE).sum() * XPST[5] * gm[ri_] * frac
                        tg = ((kz * TAMA_KILL).sum() * frac) * th['tm_again'] + win * TAMA_AGAIN[5] * th['tm_again']
                    xp[ri_] += xg; xp_in[ri_] += xg; tama[ri_] += tg; tama_in[ri_] += tg; replays[ri_] += 1
                minutes[ix] += RUN_MIN
                # Lv
                while True:
                    up = (lv < MAXLV) & (xp >= need[lv])
                    if not up.any():
                        break
                    xp[up] -= need[lv[up]]; lv[up] += 1
                    for L, amt in MILE.items():
                        hit = up & (lv == L)
                        tama[hit] += amt * th['tm_mile']; tama_in[hit] += amt * th['tm_mile']
                xp[lv >= MAXLV] = 0
            # ── 打つ・買う（回の終わり）──
            forge = on & (cleared >= 1)
            wnt = use_tama(forge)
            cost_goal = np.where(planner, TEN, ONE)
            short = forge & payer & (wnt > 0.03) & (tama < cost_goal) & (spend_today < 1)
            if short.any():
                ix = np.where(short)[0]
                brem = budget[ix] - sp30[ix].sum(1)
                t0 = tama[ix]
                gain = np.zeros((len(ix), NP)); reach = np.zeros((len(ix), NP))
                for k in range(NP):
                    tt = t0 + PT[k]
                    n10 = np.floor(tt / TEN); rest = tt - n10 * TEN
                    gain[:, k] = 10 * n10 + np.where(planner[ix], 0, np.floor(rest / ONE))
                    leftK = cK_ - (cK[ix] % cK_); leftJ = cJ_ - (cJ[ix] % cJ_)
                    reach[:, k] = ((cleared[ix] >= OPEN_AT[3]) & (gain[:, k] >= leftK)) | ((cleared[ix] >= OPEN_AT[4]) & (gain[:, k] >= leftJ))
                u = (B['a_v'] * np.log1p(gain) * wnt[ix][:, None] + B['a_pity'] * reach + B['a_S'] * S[ix][:, None]
                     - a_p[ix][:, None] * PY[None, :] / budget[ix][:, None] + B['a_first'] * (bought[ix] == 0)[:, None] + gum[ix, si, :NP])
                ok = PY[None, :] <= brem[:, None]
                if starter_ix >= 0:
                    ok[:, starter_ix] &= ~starter_used[ix]
                u = np.where(ok, u, -1e9)
                u0 = B['a0'] + gum[ix, si, NP]
                k = u.argmax(1); buy = u[np.arange(len(ix)), k] > u0
                bi = ix[buy]; kb = k[buy]
                if len(bi):
                    price = PY[kb]
                    exc0 = harm_excess(sp30[bi].sum(1), vuln[bi])
                    tama[bi] += PT[kb]; paid[bi] += PT[kb]; spend_today[bi] += price; spent[bi] += price; bought[bi] += 1
                    sp30[bi, day % 30] += price
                    harm[bi] += harm_excess(sp30[bi].sum(1), vuln[bi]) - exc0
                    if starter_ix >= 0:
                        starter_used[bi[kb == starter_ix]] = True
                    first_pay[bi] = np.where(first_pay[bi] < 0, day, first_pay[bi])
                    rev_day[day] += (price * w[bi]).sum()
                    m2 = np.zeros(N, bool); m2[bi] = True
                    use_tama(m2)

        # ── その日の手応え → 満足 → 継続 ──
        pl = play
        st1 = stat_of(th, lv)
        lvups = lv - lv0
        growth = 0.30 * np.log1p(lvups) + 4.0 * np.log(st1 / st0)
        novelty = 0.5 * np.log1p(newv) * (0.5 + coll) + np.minimum(0.3, 0.04 * togi_up)
        income_ema = np.where(pl, 0.7 * income_ema + 0.3 * tama_in, income_ema)
        xp_ema = np.where(pl, 0.7 * xp_ema + 0.3 * xp_in, xp_ema)
        wnt_all = want_of(np.arange(N))
        goal_t = np.where(planner, TEN, ONE)
        d_forge = np.where(cleared >= 1, np.maximum(0, goal_t - tama) / np.maximum(30, income_ema), 9)
        d_lv = np.where(lv < MAXLV, (need[np.minimum(lv, MAXLV - 1)] - xp) / np.maximum(20, xp_ema), 9)
        leftK = (cK_ - cK % cK_) * ONE; d_card = np.where(cleared >= 3, np.maximum(0, leftK - tama) / np.maximum(30, income_ema), 9)
        near = 0.35 * np.exp(-np.minimum(d_forge, d_card) / 1.5) * np.minimum(1, wnt_all * 3) + 0.15 * np.exp(-d_lv / 1.5)
        bored = np.where(cleared >= 5, 0.12 * np.log1p(replays / 20.0), 0) - 0.3 * new_hi
        exhaust = ((lv >= MAXLV) & (wnt_all < 0.03)) * 0.4 + (wnt_all < 0.03) * (cleared >= 5) * 0.2
        regret = np.where(spend_today > 0, 0.6 * np.minimum(2, spend_today / budget) * np.where(newv >= TIER_V[2], 0.2, 1.0), 0)
        X = 1.0 * mastery - np.minimum(0.8, 0.2 * frustr) + growth + novelty + near - bored - exhaust - regret
        S = np.where(pl, 0.65 * S + 0.35 * X, 0.9 * S)
        satday += pl * (X > 0); played_days += pl
        if detail and pl.any():
            ww = w * pl
            trace.append([day, float((S * w * alive).sum() / max(1e-9, (w * alive).sum())), float((X * ww).sum() / ww.sum()),
                          float((mastery * ww).sum() / ww.sum()), float((growth * ww).sum() / ww.sum()), float((novelty * ww).sum() / ww.sum()),
                          float((near * ww).sum() / ww.sum()), float((bored * ww).sum() / ww.sum()), float((exhaust * ww).sum() / ww.sum()),
                          float((regret * ww).sum() / ww.sum()), float((np.minimum(0.8, 0.2 * frustr) * ww).sum() / ww.sum())])
        act[day] += (w * pl).sum() if day > 0 else 0
        if day in (6, 29, 89):
            lv_at[day + 1] = [float(np.average(lv[(ftype == f) & alive], weights=w[(ftype == f) & alive])) if ((ftype == f) & alive).any() else None for f in range(3)]
        h = (CAL['h0'] if day == 0 else CAL['h1'] * (day ** -CAL['hb'])) * frail * np.exp(-B['kappa'] * S)
        alive &= ~(u_h < np.clip(h, 0, 0.95))
        alive_at[day + 1] = (w * alive).sum()
        sp30[:, (day + 1) % 30] = 0

    # 指標（1,000 人の入れた人あたり）
    K = 1000
    rev = (spent * w).sum() * K
    hrm = (harm * w).sum() * K
    payers = ((bought > 0) * w).sum()
    arppu = rev / K / payers if payers > 0 else 0
    q = alive_at[90] / max(1e-9, alive_at[60])
    rev_6190 = rev_day[60:90].sum() * K
    out = dict(
        rev=rev, net=rev * NET, harm=hrm, rev_tail=rev_6190 * (q + q * q + q ** 3),
        conv=payers * 100, arppu=arppu,
        D1=_ret(act, 1), D7=_ret(act, 7), D30=_ret(act, 30), alive90=alive_at[90] * 100,
        satdays=(satday * w).sum(), playdays=(played_days * w).sum(), minutes=(minutes * w).sum(),
        paid_bal=(paid * w).sum() * K,
    )
    if detail:
        g = np.array(gaps) if gaps else np.zeros((1, 2))
        o = np.argsort(g[:, 0]); cw = np.cumsum(g[o, 1]); med_gap = float(g[o, 0][np.searchsorted(cw, cw[-1] / 2)]) if len(g) > 1 else None
        fk = first_koku >= 0
        out.update(
            lv_at=lv_at, gap_new_med=med_gap, trace=trace,
            koku_by90=float((fk * w).sum() / w.sum() * 100),
            koku_day_med=float(np.median(first_koku[fk])) if fk.any() else None,
            lv60=float(((lv >= MAXLV) * w).sum() * 100),
            pulls_payer=float(np.average(pulls[bought > 0], weights=w[bought > 0])) if (bought > 0).any() else 0,
            pulls_free=float(np.average(pulls[(bought == 0) & (pulls > 0)], weights=w[(bought == 0) & (pulls > 0)])) if ((bought == 0) & (pulls > 0)).any() else 0,
            spend_top1=_top_share(spent, w, 0.01), spend_top10=_top_share(spent, w, 0.10),
            vuln_share=float((spent * w * vuln).sum() / max(1e-9, (spent * w).sum()) * 100),
            first_pay_med=float(np.median(first_pay[first_pay >= 0])) if (first_pay >= 0).any() else None,
        )
    return out

def harm_excess(s30, vuln):
    """害の数え：30 日の支出が、弱い人は 5,000 円、他の人は 30,000 円を越えた分（越えた分は収益に数えない）"""
    return np.maximum(0, s30 - np.where(vuln, 5000, 30000))

def _ret(act, d):
    return act[d] * 100

def _top_share(spent, w, f):
    o = np.argsort(-spent); cw = np.cumsum(w[o]); k = np.searchsorted(cw, f * w.sum())
    tot = (spent * w).sum()
    return float((spent[o][:k + 1] * w[o][:k + 1]).sum() / tot * 100) if tot > 0 else 0

# ═════════════════════════ 6. 目的関数 ═════════════════════════
REF = {}

def objective(m, wgt, ref):
    """J = w·(収益 − 害)/基準の収益 + (1−w)·満足した遊びの日/基準。基準は今の値（CURRENT）での値"""
    return wgt * (m['rev'] - m['harm']) / ref['rev'] + (1 - wgt) * m['satdays'] / ref['satdays']

def constraints_ok(th):
    """法と柱の枠（docs/120 §5）：天井までの最悪の金額が 5 万円以内（JOGA 2012 の目安、二次資料で確認）。いちばん大きい包みは 1 万円以内"""
    yen_per_pull = min(p[1] / (p[0] / 100) for p in th['packs'])
    worst_J = th['cardJ'] * (th['ten'] / 10) / 100 * max(p[1] / (p[0] / 100) for p in th['packs'])
    return worst_J <= 50000 and max(p[1] for p in th['packs']) <= 10000, yen_per_pull, worst_J

def current_g():
    return dict(xp_k=1.0, xp_q=0.0, st_A=0.6, st_r=1.0, tm_first=1.0, tm_again=1.0, tm_mile=1.0, ten=900, r3=8.0, r4=1.8, r5=0.2,
                cardK=100, cardJ=300, yen1=None, bulk=None, starter=0)

def eval_g(g, N, seed, scen=None, detail=False):
    th = CURRENT if g is None else theta_from(g)
    return simulate(th, N=N, seed=seed, scen=scen, detail=detail)

# ═════════════════════════ 7. 探索・感度・頑健さ ═════════════════════════
def rand_g(rng):
    return {k: v[rng.integers(len(v))] for k, v in GRID.items()}

def search(N, seed, n, wgt, ref, log=print, refine=3, passes=2):
    rng = np.random.default_rng(seed + 1)
    seen = {}
    def ev(g):
        key = json.dumps(g, sort_keys=True)
        if key in seen:
            return seen[key]
        th = theta_from(g); ok, _, _ = constraints_ok(th)
        if not ok:
            seen[key] = (-9, None); return seen[key]
        m = simulate(th, N=N, seed=seed); seen[key] = (objective(m, wgt, ref), m); return seen[key]
    cands = [rand_g(rng) for _ in range(n)]
    t0 = time.time()
    for i, g in enumerate(cands):
        ev(g)
        if (i + 1) % 40 == 0:
            log(f'  乱択 {i + 1}/{n}  {time.time() - t0:.0f}s')
    top = sorted(seen.items(), key=lambda kv: -kv[1][0])[:refine]
    for key, _ in top:                                          # 座標ごとの詰め（2 周）
        g = json.loads(key)
        for _ in range(passes):
            moved = False
            for k, vals in GRID.items():
                best = (ev(g)[0], g[k])
                for v in vals:
                    g2 = dict(g); g2[k] = v; j = ev(g2)[0]
                    if j > best[0] + 1e-9:
                        best = (j, v)
                if best[1] != g[k]:
                    g[k] = best[1]; moved = True
            if not moved:
                break
    ranked = sorted(seen.items(), key=lambda kv: -kv[1][0])
    search.seen = seen
    return [(json.loads(k), j, m) for k, (j, m) in ranked if m is not None]

def sensitivity(g0, N, seed, wgt, ref):
    base = simulate(theta_from(g0), N=N, seed=seed); j0 = objective(base, wgt, ref)
    rows = []
    for k, vals in GRID.items():
        for v in vals:
            g = dict(g0); g[k] = v
            th = theta_from(g); ok, _, _ = constraints_ok(th)
            m = simulate(th, N=N, seed=seed) if v != g0[k] else base
            rows.append(dict(var=k, val=v, ok=ok, J=objective(m, wgt, ref) - j0, rev=(m['rev'] / base['rev'] - 1) * 100,
                             sat=(m['satdays'] / base['satdays'] - 1) * 100, D30=m['D30'] - base['D30'], conv=m['conv']))
    return base, rows

# ═════════════════════════ 8. 経験値の道筋（成長の担当へ） ═════════════════════════
def growth_path(th, gm=1.15, extra=200):
    """決まった遊び方（初回は 1 回で勝つ、負けは無し）の道筋で、各ステージの初回クリアの後の Lv と、Lv の帯ごとの「1 Lv に要る通しの数」"""
    need = need_table(th); lv, xp, runs = 1, 0.0, 0; at = {}; per = {}
    def add(x):
        nonlocal lv, xp
        xp += x
        while lv < MAXLV and xp >= need[lv]:
            xp -= need[lv]; lv += 1; per[lv] = runs
    for s in range(1, 6):
        runs += 1; add((np.array(KILLS[s]) * XP_BASE).sum() * XPST[s] * gm); at[s] = lv
    i = 0
    while lv < MAXLV and i < 5000:
        i += 1; runs += 1
        if i % 2:
            add((np.array(KILLS[5]) * XP_BASE).sum() * XPST[5] * gm)
        else:
            L = 4; add(78 * gm * (3 * (L + 1) + 0.35 * L * (L + 1) / 2))
    band = {}
    prev = 0
    for L in range(2, MAXLV + 1):
        if L in per:
            band.setdefault((L - 1) // 10, []).append(per[L] - prev); prev = per[L]
    return dict(after_first=at, runs_to_60=runs if lv >= MAXLV else None, total_xp=float(need[1:MAXLV].sum()),
                runs_per_lv={f'Lv {10 * b + 1}〜{10 * b + 10}': round(float(np.mean(v)), 1) for b, v in sorted(band.items())},
                need={L: int(need[L]) for L in (5, 10, 13, 15, 20, 25, 30, 40, 50, 59)})

# ═════════════════════════ 9. 入口 ═════════════════════════
def fmt_m(m):
    return (f"収益 {m['rev']:,.0f} 円/千人（手取り {m['net']:,.0f}）  害 {m['harm']:,.0f}  課金率 {m['conv']:.2f}%  ARPPU {m['arppu']:,.0f}  "
            f"D1 {m['D1']:.1f}%  D7 {m['D7']:.1f}%  D30 {m['D30']:.2f}%  90 日残り {m['alive90']:.2f}%  満足した日 {m['satdays']:.2f}  遊んだ日 {m['playdays']:.2f}")

def main():
    a = sys.argv[1:]
    mode = a[0] if a else 'base'
    opt = {}
    pos = []
    i = 1
    while i < len(a):
        if a[i].startswith('--'):
            opt[a[i][2:]] = a[i + 1]; i += 2
        else:
            pos.append(a[i]); i += 1
    N = int(opt.get('n', 2400)); seed = int(opt.get('seed', 7)); outp = opt.get('out')
    res = {}
    t0 = time.time()
    base = simulate(CURRENT, N=N, seed=seed, detail=True)
    res['current'] = base
    print('今の値：', fmt_m(base))
    ref = dict(rev=base['rev'], satdays=base['satdays'])
    if mode == 'base':
        print(json.dumps({k: v for k, v in base.items()}, ensure_ascii=False, default=str, indent=1))
    if mode == 'calib':
        # 継続の基線を格子で合わせる（目標は GameAnalytics の中央値と上位 10% の間。公開後は Apple の分析の値に置き換える：docs/120 §7.1）
        best = None
        for h0 in (0.5, 0.65, 0.8):
            for h1 in (6.0, 9.0, 12.0, 16.0):
                for hb in (0.2, 0.3, 0.45):
                    CAL.update(h0=h0, h1=h1, hb=hb); m = simulate(CURRENT, N=600, seed=seed)
                    err = (m['D1'] - 32) ** 2 / 32 + (m['D7'] - 8) ** 2 / 8 + (m['D30'] - 2.5) ** 2 / 2.5
                    if best is None or err < best[0]:
                        best = (err, h0, h1, hb, m['D1'], m['D7'], m['D30'], m['conv'])
        print('継続の合わせ（D1 32%・D7 8%・D30 2.5% へ）：', best)
        CAL.update(h0=best[1], h1=best[2], hb=best[3])
        for a0 in (1.6, 2.2, 2.8, 3.4, 4.0):
            BEH['a0'] = a0; m = simulate(CURRENT, N=N, seed=seed)
            print(f'  a0={a0}：課金率 {m["conv"]:.2f}%  ARPPU {m["arppu"]:,.0f}  収益 {m["rev"]:,.0f}')
    if mode in ('search', 'all', 'weights', 'sens', 'robust', 'growth'):
        n = int(pos[0]) if pos else 240
        wgt = float(pos[1]) if len(pos) > 1 else 0.5
        if mode in ('search', 'all'):
            ranked = search(N, seed, n, wgt, ref)
            res['top'] = [dict(g=g, J=j, m=m) for g, j, m in ranked[:12]]
            print(f'\n上位（w={wgt}、{time.time() - t0:.0f}s）')
            for g, j, m in ranked[:8]:
                print(f'  J={j:.3f}  {g}\n     {fmt_m(m)}')
        if mode in ('weights', 'all'):
            # 重み w を変えた時の最適：探索で評価した全部の案（乱択＋詰め）を、w ごとの目的関数で並べ直す（新しく模擬はしない）
            res['weights'] = {}
            pool = [(json.loads(k), m) for k, (j, m) in search.seen.items() if m is not None]
            for wv in (1.0, 0.7, 0.5, 0.3, 0.0):
                g, m = max(pool, key=lambda gm_: objective(gm_[1], wv, ref)); j = objective(m, wv, ref)
                res['weights'][wv] = dict(g=g, J=j, m=m)
                print(f'\n重み w={wv}：J={j:.3f} {g}\n   {fmt_m(m)}')
        if mode in ('robust', 'all'):
            top = res.get('top') or json.load(open(opt['from']))['top']
            cands = [t['g'] for t in top[:8]] + [None]
            tab = {}
            for sn, sc in SCEN.items():
                refs = simulate(CURRENT, N=N, seed=seed, scen=sc); rf = dict(rev=refs['rev'], satdays=refs['satdays'])
                row = []
                for g in cands:
                    m = eval_g(g, N, seed, scen=sc); row.append(objective(m, wgt, rf))
                tab[sn] = row
                print(f'  場面「{sn}」 ' + '  '.join(f'{x:.3f}' for x in row))
            arr = np.array(list(tab.values()))
            regret = (arr.max(1, keepdims=True) - arr).max(0)
            res['robust'] = dict(table=tab, regret=regret.tolist(), cands=cands)
            print('最悪の場面での損（小さいほど頑健）：', np.round(regret, 3).tolist())
            pick = int(np.argmin(regret[:-1])); res['pick'] = cands[pick]
            print('推す案：', cands[pick])
        if mode in ('sens', 'all'):
            g0 = res.get('pick') or json.loads(opt['g'])
            bm, rows = sensitivity(g0, N, seed, wgt, ref)
            res['sens'] = dict(base=bm, rows=rows)
            for r_ in rows:
                print(f"  {r_['var']:9s} {str(r_['val']):6s} ΔJ {r_['J']:+.3f}  収益 {r_['rev']:+6.1f}%  満足 {r_['sat']:+6.1f}%  ΔD30 {r_['D30']:+.2f}  {'' if r_['ok'] else '（枠の外）'}")
        if mode in ('growth', 'all'):
            g0 = res.get('pick') or (json.loads(opt['g']) if 'g' in opt else None)
            res['growth'] = dict(current=growth_path(CURRENT), current_bot=growth_path(CURRENT, gm=1.35))
            if g0:
                res['growth']['pick'] = growth_path(theta_from(g0)); res['pickdetail'] = simulate(theta_from(g0), N=N, seed=seed, detail=True)
            print(json.dumps(res['growth'], ensure_ascii=False, indent=1))
    if outp:
        json.dump(res, open(outp, 'w'), ensure_ascii=False, default=lambda o: o.tolist() if hasattr(o, 'tolist') else str(o), indent=1)
    print(f'（{time.time() - t0:.0f}s）')

if __name__ == '__main__':
    main()
