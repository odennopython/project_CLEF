"""種の声：体の作りごとの八組と、今ある組の足りない技。python build_shu.py [組…] → 作業場/sfx/v_<組>/*.npy
組：kara 甲と節・mushi 羽虫・hebi 長い体・tori 鳥と鱏・ushi 大きな四つ足・numa ぬめる物・ki 根を張る物・iwa 岩と金物の大きな体、hojo（soldier・giant・diver・monk・hound に足す技）
耳の文法は全部の組で同じ（形だけで次の技が分かり、声の質で相手の体が分かる）：
 tate 縦＝上がって強まる声 ／ yoko 横＝長く下がる声と擦れ ／ tsuki 突き＝短い二度、二つ目が高い ／ tsukami 掴み＝吸う息、急に止む ／ nage 投げる・撃つ＝高く、細かく刻んで速まる ／ ji 地を打つ・唱える＝低い震え、頭が一番強い"""
import sys, json, glob, itertools, numpy as np
import build_sfx as B
from build_sfx import *
from build_voice import glide, wet, CR, C2, MO, Zb, seg
from nature import _bubbles
WAZA = ('tate', 'yoko', 'tsuki', 'tsukami', 'nage', 'ji'); g_ = lambda k: np.random.default_rng(7000 + k); N = lambda sec: int(sec * SR)
def rail(a, b, n, c=1.): return a * (b / a) ** (np.linspace(0, 1, n) ** c)
def bp(x, lo, hi): return eq(x, hp=lo, lp=hi)
def move(x, fc, w=.9):  # 高さの動く帯：固定の帯を通した後、録音機の回転のように動かす（fc は1を基準の列）
    p = np.cumsum(np.interp(np.linspace(0, 1, len(x)), np.linspace(0, 1, len(fc)), fc)); p = p / p[-1] * (len(x) - 2); return np.interp(p, np.arange(len(x)), x).astype(np.float32)
def kizami(n, r0, r1, k, jit=.18):  # 速さの変わる刻みの時刻
    g = g_(k); t = 0.; o = []
    while t < n / SR: o.append(t); u = t / (n / SR); t += (1 + g.normal(0, jit)) / (r0 * (r1 / r0) ** u)
    return o
def maku(T, n, one, k): # 刻みごとに one(i, u) を置く
    y = np.zeros(n + N(.4), np.float32); g = g_(k)
    for i, t in enumerate(T): x = one(i, t * SR / n); a = int(max(0, t) * SR); m = min(len(x), len(y) - a); y[a:a + m] += x[:m] * float(g.uniform(.55, 1.))
    return y[:n]
# ---- 体の材（計算）：m(秒, はじめ, おわり, 種)。1 が並の高さ・速さ ----
def m_kara(sec, a, b, k):  # 殻の節が順に当たる
    g = g_(k); P = [g.uniform(900, 2900) for _ in range(7)]
    return maku(kizami(N(sec), 17 * a, 17 * b, k), N(sec), lambda i, u: modal(P[i % 7] * (a * (b / a) ** min(u, 1)) ** .5, [(1, 1, .035), (2.3, .7, .02), (3.9, .5, .012)], .07), k)
def m_mushi(sec, a, b, k):  # 羽音：速さがそのまま高さ
    n = N(sec); g = g_(k); f = 235 * rail(a, b, n) * (1 + .02 * np.interp(np.arange(n), np.linspace(0, n, 40), g.normal(0, 1, 40))); p = np.cumsum(f) / SR; w = np.maximum(0, np.sin(2 * np.pi * p)) ** 3 + .5 * np.maximum(0, np.sin(2 * np.pi * p * 1.013 + 1)) ** 5; x = (w - w.mean()).astype(np.float32); x = x + .5 * norm(bp(g.standard_normal(n).astype(np.float32), 2200, 6500) * w); return bp(np.tanh(3 * x) + .25 * x * g.standard_normal(n), 330, 8500).astype(np.float32)
def m_hebi(sec, a, b, k):  # 鱗の擦れと、細い息
    n = N(sec); g = g_(k); r = np.interp(np.arange(n), np.linspace(0, n, int(sec * 45) + 2), np.clip(g.normal(1, .5, int(sec * 45) + 2), .1, 2.6)); return (move(bp(g.standard_normal(n).astype(np.float32), 1500, 5200), rail(a, b, 50)) * r + .5 * maku(kizami(n, 38 * a, 38 * b, k), n, lambda i, u: decay(bp(g.standard_normal(400).astype(np.float32), 2500, 9000), .01), k)).astype(np.float32)
def m_tori(sec, a, b, k):  # 羽ばたきと、羽の裂け目の笛
    n = N(sec); g = g_(k); fl = maku(kizami(n, 8.5 * a, 8.5 * b, k, .06), n, lambda i, u: bp(g.standard_normal(N(.09)).astype(np.float32), 180, 1300) * np.hanning(N(.09)).astype(np.float32), k); return norm(fl) + .35 * norm(move(bp(bp(g.standard_normal(n).astype(np.float32), 1700, 2300), 1700, 2300), rail(a, b, 50)))
def m_ushi(sec, a, b, k):  # 鼻息：太く、喉で震える
    n = N(sec); g = g_(k); p = np.cumsum(27 * rail(a, b, n)) / SR; return (bp(g.standard_normal(n).astype(np.float32), 90, 800) * (.35 + .65 * np.abs(np.sin(np.pi * p)) ** 2)).astype(np.float32)
def m_numa(sec, a, b, k): n = N(sec); m = (a * b) ** .5; return _bubbles(g_(k), n, 85 * rail(a, b, n), 330 * m, 1900 * m, (.006, .035))
def m_ki(sec, a, b, k):  # 木の軋み：溜まっては滑る
    g = g_(k); f = [g.uniform(150, 210), g.uniform(330, 460), g.uniform(780, 1050), g.uniform(1500, 1900), g.uniform(2600, 3300)]; return maku(kizami(N(sec), 34 * a, 34 * b, k, .3), N(sec), lambda i, u: modal(1., [(q, 1 / (j + 1) ** .5, .05 * .72 ** j) for j, q in enumerate(f)], .09), k)
def m_iwa(sec, a, b, k):  # 岩の擦れと、吊った鉄
    n = N(sec); g = g_(k); r = np.interp(np.arange(n), np.linspace(0, n, int(sec * 28) + 2), np.clip(g.normal(1, .6, int(sec * 28) + 2), .05, 3)); return (norm(move(bp(g.standard_normal(n).astype(np.float32), 180, 1900), rail(a, b, 50)) * r) + .55 * norm(maku(kizami(n, 6 * a, 6 * b, k), n, lambda i, u: modal(730 * (a * (b / a) ** min(1, u)) ** .5, [(1, 1, .3), (2.76, .7, .22), (5.4, .5, .12)], .35), k))).astype(np.float32)
# ---- 技の形 ----
def nobasu(x, sec):  # 高さを保って長さを合わせる
    x = x[:N(2.)]; e = np.sqrt(np.convolve(x ** 2, np.ones(960) / 960, 'same')); q = np.nonzero(e > .10 * e.max())[0]; x = x[q[0]:q[-1] + 1]; k = sec / (len(x) / SR); return stretch(np.pad(x, (0, 4096)), k)[:N(sec)] if k > 1.05 else x[:N(sec)]
def okisa(x, st):  # 体の大きさ：高さだけを下げ、長さは変えない
    f = lambda q: (lambda y: stretch(np.pad(y, (0, 4096)), len(x) / len(y))[:len(x)])(ps(x, q)); a, b = f(st), f(st - 5); n = min(len(a), len(b)); return lay((norm(a[:n]), 0), (norm(eq(b[:n], lp=1800)), -5, .008))[:len(x)]
def narasu(x, k=.85, w=.03):  # 録音そのものの強弱をならす（形は技の側で付ける）
    n = N(w); e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same')) + .04 * np.abs(x).max(); return (x / e ** k).astype(np.float32)
def hiraku(x, a, b, f=1100, t=14):  # 口の開き：0 こもる 〜 1 開く。時間で動かす
    lo = eq(x, lp=f, o=1); hi = eq(x, hp=f, o=1); u = np.linspace(a, b, len(x)); return (lo * 10 ** (-t * u / 20) + hi * 10 ** (-t * (1 - u) / 20)).astype(np.float32)
def moru(x, a, b, c=1.): return (x * rail(a, b, len(x), c)).astype(np.float32)
def kata(w, src, mat, body, k, dv=0., dm=-6., fo=1100):  # src 声の元、mat 体の材、body 体に合わせる処理、dv・dm 声と材の量
    j = g_(500 + k); q = float(j.normal(0, .5)); V = lambda x, st, g=0., d=0.: (norm(body(ps(x, st + q))), dv + g, d); f = lambda x, o=.05, i=.004: fade(x, None, o, i)
    if w == 'tate': v = narasu(nobasu(src, .62)); return f(moru(narasu(hiraku(lay((norm(body(moru(f(glide(ps(v, q), -7, 8, 1.3)), .25, 1., .8))), dv), (norm(moru(mat(.70, .7, 1.6, k), .25, 1.)), dm))[:N(.74)], 0, 1, fo, 20), .7, .05), .3, 1.))
    if w == 'yoko': v = nobasu(src, .85); return hiraku(lay((norm(body(moru(f(glide(ps(v, q), 1, -9), .2), 1., .5))), dv - 3), (norm(moru(f(mat(1.0, 1.25, .5, k), .25, .02), 1., .45)), dm + 5)), 1, 0, fo, 20)
    if w == 'tsuki': s = lambda st: f(ps(src, st)[:N(.115)], .035); return lay(V(s(-1), 0), V(s(5), 0, 1., .185), (norm(f(mat(.10, 1.2, 1.2, k), .03)), dm + 2), (norm(f(mat(.10, 1.9, 1.9, k + 1), .03)), dm + 3, .185))
    if w == 'tsukami':
        v = nobasu(src, .60)[::-1].copy(); n = N(.62); h = move(bp(j.standard_normal(n).astype(np.float32), 500, 2600), rail(.7, 1.7, 40)); return lay((norm(f(moru(h, .06, 1., 1.1), .012)), -1), (norm(f(moru(body(glide(eq(v, hp=350), -5, 3)), .05, 1.), .012)), dv - 4), (norm(f(moru(mat(.6, .8, 1.3, k), .08, 1.), .012)), dm - 3))
    if w == 'nage': v = narasu(nobasu(src, .62), .6); T = np.cumsum(rail(11, 27, len(v))) / SR; return hiraku(lay((norm(body(moru(f(ps(np.pad(v, (0, len(v))), 8 + q)[:len(v)]) * (.12 + .88 * (np.sin(2 * np.pi * T) > -.1)), .45, 1.))), dv), (norm(f(mat(.62, 1.7, 2.3, k))), dm - 1)), .85, 1, fo)
    if w == 'ji': v = moru(narasu(nobasu(ps(src, -9 + q), 1.0), .7), 1., .4); t = np.arange(len(v)) / SR; return hiraku(lay((norm(body(f(eq(v, lp=1500), .2, .008) * (.15 + .85 * np.cos(2 * np.pi * 5.6 * t) ** 2))), dv), (norm(moru(f(eq(mat(1.0, .5, .42, k), lp=2600), .2, .01), 1., .4)), dm), (thump(j, 62, 44, .9, 1.1), -5)), .05, 0, fo)
K8 = {  # 名: (材, 体に合わせる処理, 技の声の元×6, 気づく, 痛み, 死, ふだん, 声の量, 材の量, 種の番)
    'kara': (m_kara, lambda x: eq(x, hp=300), lambda: [C2('monster_18'), C2('monster_13'), C2('misc_17'), C2('misc_13'), C2('bug_10'), CR('monster_06')], lambda: [C2('monster_17'), CR('bug_01')], lambda: [C2('attack_01'), C2('misc_18'), C2('monster_10')], lambda: C2('monster_16'), None, -6, 0, 100),
    'mushi': (m_mushi, lambda x: eq(x, hp=900), lambda: [CR('bug_01'), C2('alien_08'), C2('bug_10'), CR('bug_04'), CR('misc_01'), C2('misc_17')], lambda: [C2('bug_06'), CR('misc_06')], lambda: [C2('bug_13'), C2('bug_08'), C2('misc_22')], lambda: CR('alien_02'), None, -9, 0, 200),
    'hebi': (m_hebi, lambda x: eq(okisa(x, -5), hp=110, lp=4500), lambda: [MO(14), CR('monster_03'), MO(8), MO(13), MO(15), C2('monster_12')], lambda: [CR('spit_01'), MO(1)], lambda: [MO(7), MO(4), CR('spit_03')], lambda: MO(2), None, 0, -6, 300),
    'tori': (m_tori, lambda x: eq(x, hp=350), lambda: [CR('cute_04'), CR('scream_02'), CR('cute_07'), CR('alien_03'), CR('cute_05'), CR('weird_01')], lambda: [CR('scream_02'), CR('hurt_01')], lambda: [C2('misc_19'), CR('cute_06'), CR('hurt_01')], lambda: C2('die_01'), None, 0, -8, 400),
    'ushi': (m_ushi, lambda x: eq(okisa(x, -4), hp=60, lp=5000) + 1.3 * eq(x, hp=1000, lp=1500), lambda: [C2('roar_04'), CR('troll_02'), C2('misc_11'), CR('grunt_05'), CR('hurt_05'), CR('grunt_03')], lambda: [C2('roar_06'), C2('roar_04')], lambda: [CR('hurt_05'), CR('grunt_04'), CR('troll_03')], lambda: CR('howl'), None, -2, -2, 500),
    'numa': (m_numa, lambda x: wet(eq(x, hp=90, lp=1500), .45), lambda: [CR('burp_02'), CR('burble_02'), CR('misc_02'), CR('misc_05'), C2('slime_08'), CR('burp_01')], lambda: [CR('burble_01'), CR('burp_02')], lambda: [C2('slime_07'), C2('slime_02'), CR('misc_03')], lambda: CR('burble_02'), None, 0, -7, 600),
    'ki': (m_ki, lambda x: eq(okisa(x, -3), hp=110, lp=3800), lambda: [C2('human_07'), CR('ooh'), C2('weird_07'), CR('breath'), C2('weird_08'), CR('monster_06')], lambda: [C2('weird_06'), C2('human_07')], lambda: [CR('weird_02'), C2('misc_15'), C2('misc_20')], lambda: C2('weird_06'), None, -5, 1, 700),
    'iwa': (m_iwa, lambda x: eq(okisa(x, -7), hp=45, lp=4200), lambda: [C2('roar_05'), C2('grunt_07'), C2('grunt_08'), CR('snore'), C2('roar_06'), C2('monster_20')], lambda: [C2('roar_05'), C2('roar_04')], lambda: [C2('grunt_08'), CR('troll_03'), C2('grunt_07')], lambda: s('cc0-deep-monster-roar', '*'), None, 0, -6, 800)}
FO = dict(kara=2000, mushi=1400, hebi=1500, tori=1700, ushi=600, numa=800, ki=600, iwa=800)  # 口の開きの境（Hz）
def eight(p):
    mat, body, src, al, hu, di, _, dv, dm, sd = K8[p]; V = 'v_' + p; S_ = src(); loud_ = -12 if p == 'iwa' else -13 if p == 'ushi' else -15
    for i, w in enumerate(WAZA): put(V, 'tell_' + w, [kata(w, S_[i], mat, body, sd + i * 10 + v, dv, dm, FO.get(p, 1100)) for v in range(2)], loud_, 1.1, .08, keep=True)
    put(V, 'alert', [lay((norm(body(x)), dv), (norm(fade(mat(.9, .9 + .4 * i, 1.5 - .4 * i, sd + 71 + i), None, .3)), dm - 1)) for i, x in enumerate(al())], loud_ - 1, 1.4, .25)
    put(V, 'hurt', [lay((norm(body(ps(x, 1 - i))), dv + 2), (norm(fade(mat(.25, 2., 1.1, sd + 81 + i), None, .1)), dm)) for i, x in enumerate(hu())], loud_ - 2, .6, .15)
    put(V, 'die', [lay((norm(body(glide(nobasu(di(), 1.5 if p != 'iwa' else 2.), 0, -7, 1.4))), dv + 1), (norm(moru(fade(mat(1.8, 1.4, .25, sd + 91), None, .5), 1., .3)), dm))], loud_, 2.1, .5)
    put(V, 'idle', [fade(moru(mat(1.3, .7, .75 + .2 * i, sd + 95 + i), 1., .7), None, .4, .15) for i in range(2)], loud_ - 11, 1.5, .4, keep=True)
def hojo():
    cp = lambda x: wet(x, .5); lo = lambda x: eq(okisa(x, -7), hp=45)
    def add(p, w, src, mat, body, k, dv, dm, t): put(p, 'tell_' + w, [kata(w, src, mat, body, k + v, dv, dm, 500 if p == 'v_giant' else 1000) for v in range(2)], t, 1.1, .08, keep=True)
    nuno = lambda sec, a, b, k: maku(kizami(N(sec), 9 * a, 9 * b, k), N(sec), lambda i, u: norm(pick(RU, i))[:N(.1)] * np.hanning(N(.1)).astype(np.float32)[:len(pick(RU, i)[:N(.1)])], k); RU = [x for x in RUSTLE() if len(x) > N(.12)]
    add('v_soldier', 'tsukami', Zb(8), nuno, cp, 1000, 0, -6, -16); add('v_soldier', 'nage', Zb(9), nuno, cp, 1010, 0, -6, -16); add('v_soldier', 'ji', Zb(18), nuno, cp, 1020, 0, -9, -16)
    add('v_giant', 'tsuki', C2('grunt_07'), m_iwa, lo, 1030, 0, -8, -12); add('v_giant', 'tsukami', CR('grunt_01'), m_iwa, lo, 1040, 0, -9, -12)
    add('v_diver', 'tsukami', MO(15), m_numa, lambda x: wet(x, .5), 1050, 0, -9, -15); add('v_diver', 'nage', MO(16), m_numa, lambda x: wet(x, .5), 1060, 0, -9, -15)
    add('v_monk', 'tsukami', C2('human_07'), m_ki, lambda x: eq(x, lp=3500), 1070, -2, -8, -16)
    add('v_hound', 'tate', C2('roar_04'), m_ushi, lambda x: wet(eq(ps(x, 3), hp=70), .3), 1080, 0, -6, -15)
if __name__ == '__main__':
    G = sys.argv[1:] or [*K8, 'hojo']
    for g in G:
        SRC.clear(); (hojo if g == 'hojo' else lambda: eight(g))(); json.dump(sorted(SRC), open(f'{B.OUT}/{"shu_hojo" if g == "hojo" else "v_" + g}_src.json', 'w'), ensure_ascii=False); print(g, sum(c for r in REG.values() for _, c in r), flush=True)
