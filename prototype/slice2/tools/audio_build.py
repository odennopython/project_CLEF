# audio_build.py：フリー素材（CC0・CC-BY・OGA-BY・効果音ラボ）から、ゲームの音（assets/audio/）と licenses.json を作る（docs/90）。
#   使い方：python3 -I tools/audio_build.py <素材の置き場> [名前…]
#     素材の置き場＝ダウンロードした物の入った専用ディレクトリ（dl/fs＝freesound の試聴 MP3 と作品ページの記録 JSON、dl/sel＝効果音ラボ、dl/oga＝OpenGameArt の曲、dl/kenney＝Kenney）。
#     素材は未信頼データとして扱う：ffmpeg で PCM へ読むだけ。実行はしない。
#   加工：無音を切る → 層を重ねる（時刻・音量・帯域・速さ）→ 50ms の RMS の最大で揃える → 先読みの軽いリミッタで山を −1dBFS に → 16kHz より上を落とす → MP3（効果音はモノ 44.1k 96k、床はモノ 64k、曲はステレオ 96k）。
#   床（ループ）は終わりと始めを等電力で重ねてつなぐ。デコードして回す短いループ（roll）は前後に 0.1 秒の「のりしろ」を付ける（MP3 の頭の遅れがあっても継ぎ目が出ない。audio.js が loopStart/loopEnd を使う）。
import sys, os, json, subprocess, datetime, glob
import numpy as np
from scipy.signal import butter, sosfiltfilt

SR = 44100
RAW = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.expanduser('~/snd')
ONLY = set(sys.argv[2:])
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'audio')
TODAY = '2026-12-07'

def ff_load(path, sr=SR):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True)
    x = np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)
    if len(x) == 0: raise RuntimeError('empty ' + path)
    return x

_cache = {}
def src(key):
    # key 例：'fs:440576'、'sel:katana-clash1'、'k:interface-sounds/select_002'
    if key in _cache: return _cache[key]
    kind, name = key.split(':', 1)
    if kind == 'k': p = os.path.join(RAW, 'kenney', name.split('/')[0], 'Audio', name.split('/')[1] + '.ogg')
    else: p = os.path.join(RAW, kind, name + '.mp3')
    _cache[key] = ff_load(p); return _cache[key]

def filt(x, lp=None, hp=None):
    if hp: x = sosfiltfilt(butter(2, hp / (SR / 2), 'highpass', output='sos'), x)
    if lp: x = sosfiltfilt(butter(2, min(lp, SR / 2 - 100) / (SR / 2), 'lowpass', output='sos'), x)
    return x

def onset(x, rel=0.06):
    a = np.abs(x); th = a.max() * rel; i = int(np.argmax(a > th)); return max(0, i - int(0.002 * SR))

def fade(x, fi=0.002, fo=0.03):
    x = x.copy(); n1 = min(len(x), int(fi * SR)); n2 = min(len(x), int(fo * SR))
    if n1 > 0: x[:n1] *= np.linspace(0, 1, n1)
    if n2 > 0: x[-n2:] *= np.cos(np.linspace(0, np.pi / 2, n2)) ** 2
    return x

def resamp(x, rate):   # 速さ（音程も変わる）。rate>1＝高く短く
    if rate == 1: return x
    n = int(len(x) / rate); return np.interp(np.arange(n) * rate, np.arange(len(x)), x)

def layer(key, t0=None, dur=None, db=0.0, at=0.0, lp=None, hp=None, rate=1.0, fo=0.03, fi=0.002, rev=False):
    x = src(key)
    s = onset(x) if t0 is None else int(t0 * SR)
    e = len(x) if dur is None else min(len(x), s + int(dur * SR / rate * 1.0) if rate != 1 else s + int(dur * SR))
    y = x[s:e]
    y = resamp(y, rate)
    if dur is not None: y = y[:int(dur * SR)]
    y = filt(y, lp, hp)
    if rev: y = y[::-1]
    y = fade(y, fi, fo) * (10 ** (db / 20))
    return (int(at * SR), y, key)

def mix(layers, total=None):
    n = max(o + len(y) for o, y, _ in layers); n = int(total * SR) if total else n
    out = np.zeros(n)
    for o, y, _ in layers:
        m = min(len(y), n - o)
        if m > 0: out[o:o + m] += y[:m]
    return out

def rms_max(x, win=0.05):
    w = int(win * SR);
    if len(x) < w: return np.sqrt((x ** 2).mean())
    cs = np.concatenate(([0.0], np.cumsum(x.astype(np.float64) ** 2))); c = (cs[w:] - cs[:-w]) / w; return np.sqrt(max(c.max(), 0.0))

def limit(x, ceil_db=-1.0):
    c = 10 ** (ceil_db / 20); a = np.abs(x)
    if a.max() <= c: return x
    g = np.minimum(1.0, c / np.maximum(a, 1e-9))
    w = int(0.002 * SR)   # 2ms の先読み（最小値の窓）
    from scipy.ndimage import minimum_filter1d
    g = minimum_filter1d(g, size=2 * w + 1)
    r = np.exp(-1 / (0.03 * SR)); out = np.empty_like(g); v = 1.0   # 解放 30ms
    for i in range(len(g)):
        v = g[i] if g[i] < v else g[i] + (v - g[i]) * r
        out[i] = v
    y = x * out
    return np.clip(y, -c, c)

def tail_trim(x, floor_db=-60):
    a = np.abs(x); th = a.max() * 10 ** (floor_db / 20); idx = np.where(a > th)[0]
    return x[:idx[-1] + int(0.01 * SR)] if len(idx) else x

def loop_xf(x, n_loop, xf):   # x の先頭 n_loop をループにする（終わりの xf 秒を頭に重ねる、等電力）
    X = int(xf * SR); assert len(x) >= n_loop + X
    y = x[:n_loop].copy(); t = np.linspace(0, np.pi / 2, X)
    y[:X] = x[:X] * np.sin(t) + x[n_loop:n_loop + X] * np.cos(t)
    return y

def enc(x, path, br='96k', sr=SR):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    x = filt(x, lp=16000)
    d = x.astype(np.float32).tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', str(sr), '-c:a', 'libmp3lame', '-b:a', br, path], input=d, check=True)

MAN = []   # licenses.json の行の元
def rec(name, kind, layers_or_keys, how):
    keys = []
    for l in layers_or_keys:
        k = l[2] if isinstance(l, tuple) else l
        if k not in keys: keys.append(k)
    MAN.append({'file': name, 'kind': kind, 'sources': keys, 'processing': how})

# ───────── 効果音（デコードして鳴らす。モノ） ─────────
RMS_T = -12.0   # 50ms の RMS の最大をここへ揃える（音量の差は audio.js の LV で付ける）
def sfx(name, layers, total=None, how='', br='96k', sr=SR, rms=RMS_T, fo=0.04):
    if ONLY and name not in ONLY: rec('sfx/' + name + '.mp3', 'sfx', layers, how); return
    y = mix(layers, total); y = tail_trim(y); y = fade(y, 0.0005, fo)
    y = y * 10 ** ((rms - 20 * np.log10(rms_max(y) + 1e-12)) / 20); y = limit(y, -1.0)
    enc(y, os.path.join(OUT, 'sfx', name + '.mp3'), br, sr)
    rec('sfx/' + name + '.mp3', 'sfx', layers, how)

def build_sfx():
    L = layer
    # ── 弾き（作品の顔）：刀の打ち合い（効果音ラボ）＋鳴り（刃の残響）＋高い鈴の粒＋低い胴（打撃の低域だけ）
    ring = lambda k, db, d=0.9: L(k, dur=d, db=db, hp=1800, fo=0.35)
    # 2026-12-09（docs/122 §0 の 2・6、§9）：芯（打ち合い）の頭の擦れを切って山を止め（3 コマ＝50ms）の内へ。中身（250Hz〜2kHz）に金属の打撃（Kenney Impact Sounds の impactMetal_medium）を足す。
    #   低域の層は 90Hz の高域通過で 60Hz より下を落とす（本体のスピーカーで出ない帯域に頼らない）
    body = lambda k, db, lp=2500, rate=1.0: L('k:impact-sounds/' + k, db=db, hp=150, lp=lp, rate=rate, fo=0.08)
    low2 = lambda k, db, d=0.2: L(k, dur=d, db=db, hp=90, lp=500, fo=0.08)
    sfx('parry_a', [L('sel:katana-clash1', t0=0.075, dur=0.6, fi=0.004, fo=0.25), body('impactMetal_medium_000', 1), ring('fs:440576', -9), low2('sel:punch-heavy2', -14), L('sel:eye-shine2', dur=0.5, db=-24, hp=5000, at=0.01, fo=0.3)], how='刀の打ち合い（頭 75ms の擦れを切る）＋金属の打撃（中身）＋刃の鳴り（高域通過 1.8k）＋打撃（90〜500Hz）＋きらりの高域を薄く')
    sfx('parry_b', [L('sel:katana-clash4', t0=0.055, dur=0.6, fi=0.004, fo=0.25), body('impactMetal_medium_003', 1), ring('fs:760636', -11, 1.0), low2('sel:punch-heavy2', -14), L('sel:eye-shine2', dur=0.5, db=-24, hp=5000, at=0.01, fo=0.3)], how='同上（打ち合い 4 の頭 55ms を切る・中身 impactMetal_medium_003・鳴り 760636）')
    sfx('parry_c', [L('sel:katana-clash3', t0=0.05, dur=0.55, fi=0.004, fo=0.25), body('impactMetal_medium_001', 1), ring('fs:471095', -8), low2('sel:blow1', -14), L('sel:eye-shine2', dur=0.5, db=-24, hp=5000, at=0.01, fo=0.3)], how='同上（打ち合い 3 の頭 50ms を切る・中身 impactMetal_medium_001・鳴り 471095）')
    # ── 一拍（完璧）：打ち合い＋抜きの「シャキーン」＋長い鳴り＋きらーん＋低い「ドーン」＋重低音
    #   一拍（止め 6 コマ＝100ms）：重低音（157245）を外し、ドーンは 70Hz〜700Hz に。中身に鐘のような金属の鳴り（impactBell_heavy_000）と金属の打撃。鳴りの尾は 1.2 秒まで（残りは残響の送り）
    sfx('perfect', [L('sel:katana-clash1', t0=0.06, dur=0.8, fi=0.004, fo=0.3), body('impactMetal_medium_000', 1), L('k:impact-sounds/impactBell_heavy_000', dur=1.2, db=-1, hp=200, fo=0.6), L('fs:529019', dur=1.2, db=-4, fo=0.5), L('fs:760636', dur=1.2, db=-8, hp=1500, fo=0.6),
                    L('sel:eye-shine1', dur=1.2, db=-11, hp=2500, at=0.04, fo=0.6), L('sel:doon1', dur=1.0, db=-6, hp=70, lp=700, fo=0.5)],
        how='刀の打ち合い（頭 60ms を切る）＋金属の打撃（中身）＋鐘のような金属の鳴り（中身、Kenney）＋アニメ調の抜きの響き（529019）＋刃の鳴り（760636、高域通過）＋きらーん（高域通過 2.5k）＋ドーン（70〜700Hz）', fo=0.5)
    # ── 受け（早すぎた弾き）：こもった鉄
    sfx('guard', [L('sel:katana-clash2', dur=0.45, lp=2200, fo=0.2), L('sel:punch-heavy1', dur=0.3, db=-5, lp=900, fo=0.1)], how='打ち合い（低域通過 2.2k＝こもり）＋打撃')
    # ── 拍の三段（docs/93 §7.4 P0-1）：受け＝鈍い木と鉄。F-1（P0-2）：早すぎ＝高く短い擦れ、遅れ＝低い鈍い音
    sfx('ukeru', [L('sel:katana-clash2', dur=0.3, lp=1600, fo=0.15), L('sel:hyoushigi2', dur=0.25, db=-6, lp=2500, rate=0.8, fo=0.1), L('sel:punch-heavy1', dur=0.25, db=-6, lp=600, fo=0.1)], how='打ち合い（低域通過 1.6k）＋拍子木（0.8 倍速・低域通過＝鈍い木）＋打撃の低域')
    sfx('early', [L('sel:katana-gesture1', dur=0.14, hp=3500, rate=1.5, fo=0.06), L('sel:katana-clash3', dur=0.1, db=-10, hp=4000, rate=1.3, fo=0.05)], how='素振りの頭（1.5 倍速・高域通過 3.5k）＋打ち合いの頭を薄く＝高く短い擦れ', rms=-16)
    #   遅れ（2026-12-09 作り直し、docs/122 §2.2）：旧は 60Hz 未満が 66%＝本体のスピーカーで聞こえない見込み。鈍い鉄の擦れ（打ち合いを 0.7 倍速・1.2kHz 低域通過）＋金属の打撃を低く＋打撃の中域で、250Hz〜2kHz に置く
    sfx('late', [L('sel:katana-clash2', dur=0.35, rate=0.7, hp=200, lp=1200, fo=0.2), body('impactMetal_medium_002', -3, lp=1500, rate=0.75), L('sel:punch-heavy2', dur=0.12, db=-8, hp=250, lp=1200, fo=0.06), L('fs:435789', dur=0.3, db=-6, hp=300, lp=1500, fo=0.15)],
        how='打ち合い（0.7 倍速・200Hz〜1.2kHz）＋金属の打撃（0.75 倍速、Kenney）＋パンチの頭（250Hz〜1.2kHz）＋刃の擦れ（435789、300Hz〜1.5kHz）＝低く鈍い鉄の擦れ')
    # ── 風（P0-3）：突風の接近（0.4 秒前から近づく）、凪の解け（斬った瞬間に風が一気に戻る）
    sfx('gust', [L('sel:gust-wind1', t0=0.2, dur=1.4, fi=0.35, fo=0.7)], how='突風（効果音ラボ）の 0.2 秒から 1.4 秒（頭 0.35 秒で近づく）', rms=-14)
    sfx('wind_ret', [L('sel:gust-wind1', t0=0.6, dur=1.6, fi=0.02, fo=1.0), L('fs:449996', dur=0.6, db=-6, fo=0.3)], how='突風（立ち上がりを切って一気に）＋風切り', rms=-14)
    # ── 受けられた（こちらの斬りを相手が刃で受けた）：乾いた「キン」＋木の芯
    sfx('uke', [L('sel:katana-clash3', dur=0.35, hp=1500, fo=0.2), L('sel:hyoushigi2', dur=0.2, db=-12, fo=0.1), L('sel:blow3', dur=0.2, db=-12, lp=500, fo=0.08)], how='打ち合い（高域通過＝乾いた音・短い）＋拍子木を薄く＋打撃の低域')
    # ── 浅い斬り（型の相手に技でない太刀。docs/122 §5 P2・§9.13）：刃が硬い物に当たって滑り、すぐ止まる。受け（uke：高い乾いた「キン」0.3 秒・立ち上がり 70ms）と耳で分ける＝
    #   低く（中心 2.3kHz 前後）・短く（0.15 秒）・立ち上がりが速い（15ms 以内）。素材は大きな包丁の刃で金床を打って擦った録音（434338、CC0）の 3 か所。0.62 倍速で低く、300Hz〜3.2kHz、0.17 秒で切る（止まる）。
    #   中身（250Hz〜2kHz）に Kenney の短い金属の打撃（impactMetal_medium_004、他の音で使っていない物）を −6dB
    for n, t0 in (('asai_a', 33.035), ('asai_b', 20.34), ('asai_c', 26.76)):
        sfx(n, [L('fs:434338', t0=t0, dur=0.17, rate=0.62, hp=300, lp=3200, fo=0.05), L('k:impact-sounds/impactMetal_medium_004', db=-6, hp=250, lp=2000, fo=0.03)],
            how='包丁で金床を打って擦る（434338）の %.2f 秒から、0.62 倍速・300Hz〜3.2kHz・0.17 秒で切る＋金属の打撃（Kenney、250Hz〜2kHz、−6dB）' % t0)
    # ── 得物の欠片（docs/121 B-11、docs/122 §5 P3・§9.13）：崩しが入って得物から欠片が飛ぶ時。木（棒・弓）＝竹の乾いた割れ、鉄（刃）＝細い金属の欠け。小さく鳴らす（audio.js の lv）
    sfx('kakera_ki_a', [L('fs:861098', t0=2.87, dur=0.2, hp=400, fo=0.1)], how='竹が割れる音（861098）の 2.87 秒から 0.2 秒（400Hz 高域通過）')
    sfx('kakera_ki_b', [L('fs:108263', t0=11.14, dur=0.18, rate=0.8, hp=400, lp=6000, fo=0.08)], how='折れた竹の割れ（108263）の 11.14 秒から、0.8 倍速・400Hz〜6kHz')
    sfx('kakera_ki_c', [L('fs:108263', t0=0.455, dur=0.18, rate=0.8, hp=400, lp=6000, fo=0.08)], how='折れた竹の割れ（108263）の 0.455 秒から、0.8 倍速・400Hz〜6kHz')
    sfx('kakera_te_a', [L('fs:413296', t0=0.60, dur=0.14, hp=600, fo=0.08)], how='小さな金属片が落ちる（413296）の 0.6 秒から 0.14 秒（600Hz 高域通過）')
    sfx('kakera_te_b', [L('fs:413301', t0=0.07, dur=0.12, hp=600, fo=0.06)], how='小さな金属片が落ちる（413301）の 0.07 秒から 0.12 秒（600Hz 高域通過）')
    sfx('kakera_te_c', [L('fs:413300', t0=0.58, dur=0.2, hp=600, fo=0.1)], how='小さな金属片が落ちる（413300）の 0.58 秒から 0.2 秒（600Hz 高域通過）')
    # ── 弾かれた：詰まった鉄（低く下がる）
    sfx('blocked', [L('fs:125404', dur=0.7, rate=0.85, fo=0.3), L('fs:842171', dur=0.5, db=-5, rate=0.9, fo=0.2), L('sel:punch-heavy2', dur=0.3, db=-6, lp=600, fo=0.1)], how='鈍い金属（125404 を 0.85 倍速＝低く）＋金属音（842171）＋打撃')
    # ── 斬れた：斬撃＋打撃の胴
    #   hit_a（刀で斬る 1）は頭 0.2 秒が風切りの平らな続きで、山が 225ms と止め（110ms）の後だった。頭 0.13 秒を切り落とす（docs/122 §9.11）
    for n, k, t0 in (('hit_a', 'katana-slash1', 0.13), ('hit_b', 'katana-slash2', None), ('hit_c', 'katana-slash5', None)):
        sfx(n, [L('sel:' + k, t0=t0, dur=0.7 - (t0 or 0), fi=0.003, fo=0.25), L('sel:punch-heavy1', dur=0.25, db=-9, lp=500, fo=0.1)], how='刀で斬る（効果音ラボ）＋打撃の低域' + ('（頭 %.2f 秒を切る）' % t0 if t0 else ''))
    # ── 食らった：重い打撃（叫ばない・高域を抑える）
    #   被弾（止め 2 コマ＝33ms）：山が 109ms で止めの後だった。立ち上がりの早い打撃（Kenney impactPunch、山 22〜35ms）を芯と中身に、パンチの頭 0.15 秒を重ねる。60Hz より下は 80Hz の高域通過で落とす
    sfx('hurt', [L('k:impact-sounds/impactPunch_heavy_002', db=-2, hp=80, fo=0.12), L('k:impact-sounds/impactPunch_medium_003', db=-3, hp=120, fo=0.12), L('sel:punch-heavy2', dur=0.3, db=0, hp=150, lp=3500, fo=0.15),
                 L('sel:blow5', t0=0.03, dur=0.35, db=-2, hp=120, lp=1500, fo=0.2), L('k:impact-sounds/impactSoft_heavy_001', db=-2, hp=100, fo=0.2)],
        how='重い打撃と中くらいの打撃（Kenney、80Hz・120Hz 高域通過）＋重いパンチ（150Hz〜3.5k）＋打撃（120Hz〜1.5k）＋鈍い打撃（Kenney、100Hz 高域通過）', rms=-11)
    # ── とどめ：大剣の斬り＋斬撃＋ドーン＋きらり。finisherSeq で 0.12 秒後に鳴る
    #   とどめ（止め 10 コマ＝167ms）：重さの 59% が 60Hz より下だった。重低音（157245）を外し、ドーンを 60Hz〜800Hz に。中身に金属の鳴り（impactBell_heavy_003）と打撃（impactPunch_medium_003）
    sfx('finisher', [L('sel:large-sword-slash1', dur=1.6, fo=0.5), L('sel:katana-slash2', dur=0.6, db=-4, at=0.015, fo=0.2), L('sel:doon1', dur=1.6, db=-3, hp=60, lp=800, fo=0.7),
                     L('k:impact-sounds/impactBell_heavy_003', db=-6, at=0.015, hp=150, fo=0.3), L('k:impact-sounds/impactPunch_medium_003', db=-5, at=0.015, hp=120, fo=0.12), L('sel:eye-shine2', dur=1.0, db=-16, hp=4000, at=0.12, fo=0.6)],
        how='大剣で斬る＋刀で斬る＋ドーン（60〜800Hz）＋金属の鳴りと打撃（中身、Kenney）＋きらり（高域）', fo=0.7)
    sfx('ret_swell', [L('fs:774635', t0=1.95, dur=0.95, hp=1200, fi=0.2, fo=0.005)], how='逆再生のシンバル（774635）の終わり 0.95 秒（戻りの小節頭へ吸い込む）', fo=0.005)
    sfx('down', [L('fs:417994', dur=1.2, lp=5000, fo=0.3)], how='倒れる音（417994、低域通過 5k）')
    sfx('break', [L('fs:686849', dur=0.8, fo=0.3), L('sel:doon1', dur=1.2, db=-5, lp=300, fo=0.5), L('sel:katana-clash4', dur=0.5, db=-7, fo=0.2)], how='ガラスの割れ＋ドーン（低域）＋打ち合い')
    # ── 芯（docs/121 B-1 §7 を決まり 2 で読み替え。docs/122 §9.4）：斬りの重さの層。B の「120Hz より下の芯」は本体のスピーカーで消えるので、
    #   鈍い打撃（Kenney impactPunch_heavy・impactWood_heavy）の 250Hz〜1kHz の 0.15 秒（止め 0.11〜0.15 秒の内に山）。大きい斬り・崩し切りに audio.js が重ねる
    sfx('core', [L('k:impact-sounds/impactPunch_heavy_000', dur=0.15, hp=250, lp=1000, fo=0.06), L('k:impact-sounds/impactWood_heavy_000', dur=0.15, db=-4, hp=250, lp=1000, fo=0.06)],
        how='鈍い打撃（impactPunch_heavy_000）＋木の重い打撃（impactWood_heavy_000、−4dB）の頭 0.15 秒を、どちらも 250Hz〜1kHz に（統括の読み替え、docs/121 B-1 §7）')
    # ── 鳥の飛び立ちの羽音（docs/121 A-1 の望み、docs/122 §9.8。'sk:flush' で audio.js が n 回ずらして重ねる）。質感 A の 1 回目の雑音の打ちを置き換える
    #   鳩（S1）＝1 羽が近くで飛び立つ録音 2 つ（689998・207387）と群れ（616623）。雀（S2・S3）＝茂みの中の雀の羽ばたき（543773）と餌台の小鳥（574659）。鴎（S5）は鳩を 0.8 倍で鳴らす（素材待ち）
    sfx('flap_hato_a', [L('fs:689998', t0=0.82, dur=0.75, hp=250, fi=0.01, fo=0.25)], how='鳩が近くで飛び立つ（689998）の 0.82 秒から 0.75 秒（250Hz 高域通過）', rms=-14)
    sfx('flap_hato_b', [L('fs:207387', t0=0.3, dur=0.6, hp=250, fi=0.005, fo=0.25)], how='鳩の飛び立ち（207387）の 0.3 秒から 0.6 秒', rms=-14)
    sfx('flap_hato_c', [L('fs:616623', t0=1.15, dur=1.0, hp=250, fi=0.02, fo=0.4)], how='鳩の群れの飛び立ち（616623）の 1.15 秒から 1 秒', rms=-14)
    sfx('flap_suzume_a', [L('fs:543773', t0=0.42, dur=0.45, hp=400, fi=0.01, fo=0.15)], how='茂みの中の雀の羽ばたき（543773）の 0.42 秒から 0.45 秒（400Hz 高域通過）', rms=-14)
    sfx('flap_suzume_b', [L('fs:543773', t0=2.1, dur=0.45, hp=400, fi=0.01, fo=0.15)], how='同（543773）の 2.1 秒から 0.45 秒', rms=-14)
    sfx('flap_suzume_c', [L('fs:574659', t0=30.15, dur=0.7, hp=400, fi=0.01, fo=0.2)], how='餌台の小鳥の羽ばたき（574659）の 30.15 秒から 0.7 秒', rms=-14)
    # ── 振り・風切り
    sfx('slash_a', [L('sel:katana-gesture1', dur=0.5, fo=0.15)], how='刀の素振り 1')
    sfx('slash_b', [L('sel:katana-gesture2', dur=0.5, fo=0.15)], how='刀の素振り 2')
    sfx('slash_c', [L('fs:840716', dur=0.5, fo=0.15)], how='剣の振り（840716）')
    sfx('whoosh', [L('fs:449996', dur=1.0, fo=0.4)], how='風切り（449996）')
    sfx('dodge', [L('fs:877976', dur=0.5, fo=0.2), L('fs:701647', t0=1.3, dur=0.35, db=-9, fo=0.15)], how='振りの風（877976）＋布のはためき（701647 の一部）')
    # ── 板
    sfx('ollie', [L('fs:105076', dur=0.6, fo=0.2)], how='オーリーの弾き（105076）')
    sfx('land', [L('fs:740121', dur=0.6, fo=0.25)], how='板の着地（740121）')
    sfx('thunk', [L('fs:740121', dur=0.12, lp=1800, fo=0.05)], how='着地の頭 0.12 秒（低域通過）＝路面の継ぎ目の「コトン」', rms=-18)
    #   替え（docs/122 §9.11）：同じ「板が硬い面を叩く頭 0.12 秒・1.8k の低域通過」で、元の録音を替える。オーリーの尾の叩き（515229）と木の打撃（547414、60Hz より下を 100Hz の高域通過で落とす）
    sfx('thunk_b', [L('fs:515229', dur=0.12, lp=1800, fo=0.05)], how='スケートボードのオーリーの頭 0.12 秒（低域通過）', rms=-18)
    sfx('thunk_c', [L('fs:547414', dur=0.12, hp=100, lp=1800, fo=0.05)], how='木の打撃の頭 0.12 秒（100Hz〜1.8k）', rms=-18)
    # ── 技・解放
    # 回り斬り（2026-12-09、docs/122 §2.3・§9）：1 種・1.1 秒・揺れ 0 を、4 種・0.45 秒に。効果音ラボ「刀の連続素振り」の別々の一振り（頭の位置違い）＋同じ一振りを 0.85 倍速・1.8kHz 低域通過で 15ms 遅らせて重ねる（回る刃の胴、250Hz〜2kHz）。
    #   旧の 877983（Qvantor）は作者が合成器（Chisper）で作った音なので外した（docs/122 §0 の 1 の趣旨）。尾は残響の送りで足す（audio.js の verb）
    #   一振りの頭（素材の中の秒）と長さ（次の一振りの頭の 10ms 前まで、最大 0.45 秒）
    for n, t0, d in (('mawari_a', 0.695, 0.34), ('mawari_b', 1.04, 0.375), ('mawari_c', 1.42, 0.44), ('mawari_d', 1.865, 0.45)):
        sfx(n, [L('sel:katana-continuity1', t0=t0, dur=d, fi=0.004, fo=0.12), L('sel:katana-continuity1', t0=t0, dur=d, rate=0.85, lp=1800, db=-7, at=0.015, fi=0.004, fo=0.12)],
            how='刀の連続素振り（効果音ラボ）の %.3f 秒からの一振り %.2f 秒＋同じ一振りを 0.85 倍速・1.8kHz 低域通過で 15ms 遅らせて −7dB' % (t0, d))
    sfx('kaze', [L('sel:gust-wind1', t0=0.6, dur=1.3, fi=0.1, fo=0.5), L('fs:449996', dur=0.8, db=-3, fo=0.3), L('sel:katana-hold1', dur=0.5, db=-8, at=0.05, fo=0.2)], how='突風（効果音ラボ）＋風切り＋刀を構える音')
    # ── 予兆・合図
    sfx('tell', [L('fs:549898', dur=1.0, hp=1500, fo=0.5)], how='澄んだ鐘（549898、高域通過）。技ごとの音程は再生の速さで')
    sfx('glint', [L('sel:eye-shine2', dur=0.35, hp=3000, fo=0.15)], how='きらーん 2 の頭 0.35 秒')
    sfx('clap', [L('sel:hyoushigi2', dur=0.5, fo=0.15)], how='拍子木（効果音ラボ）')
    sfx('maneki', [L('sel:bell1', dur=1.0, fo=0.4)], how='鈴を鳴らす（効果音ラボ）')
    sfx('koiguchi', [L('sel:katana-hold1', dur=0.4, hp=1500, fo=0.15)], how='刀を構える（鯉口を切る小さな音、高域通過）')
    sfx('nearmiss', [L('fs:761414', dur=0.22, hp=2000, fo=0.1)], how='短い風切り（761414）')
    sfx('gapopen', [L('k:interface-sounds/glass_002', fo=0.2)], how='Kenney Interface Sounds glass_002')
    sfx('tap', [L('k:interface-sounds/tick_002', fo=0.05)], how='Kenney tick_002', rms=-20)
    # 鍛冶の焼き入れ（2026-12-09、docs/122 §5 P0。旧は forge.js が白色雑音を合成していた）：熱した鉄を水に入れる録音（395864、CC0）の 29.42 秒から 1.6 秒（水に入る瞬間から「ジュッ」が続く所）。
    #   録音は換気の唸りが大きく（作者の説明どおり）、2kHz より下は唸りと同じ大きさなので、1.8kHz で高域通過して湯気の擦れだけを残す
    sfx('quench', [L('fs:395864', t0=29.42, dur=1.6, hp=1800, fi=0.03, fo=0.6)], how='熱した鉄を水に入れる（395864）の 29.42 秒から 1.6 秒、1.8kHz 高域通過（換気の唸りを落とす）', rms=-16)
    sfx('rally', [L('fs:435789', dur=1.0, hp=900, fo=0.4)], how='刃が擦れて鳴る（435789）')
    sfx('counter', [L('sel:iainuki1', dur=0.9, fo=0.3)], how='居合抜き（効果音ラボ）')
    #   替え（docs/122 §9.11）：同じ「鞘走り＋振り」の形で、抜く録音を替える（どれも CC0）。振りは刀の連続素振りの 1 振り（0.30 秒〜）を 80ms 後に薄く
    sfx('counter_b', [L('fs:107589', t0=0.1, dur=0.75, fi=0.004, fo=0.3), L('sel:katana-continuity1', t0=0.28, dur=0.3, db=-8, at=0.08, fo=0.12)], how='刀を抜く（107589、頭 0.1 秒を切る）＋刀の素振り（効果音ラボ）を薄く')
    sfx('counter_c', [L('fs:581594', t0=0.3, dur=0.85, fi=0.004, fo=0.35), L('sel:katana-continuity1', t0=0.68, dur=0.3, db=-8, at=0.08, fo=0.12)], how='刀を抜く（581594、頭 0.3 秒を切る）＋刀の素振り（効果音ラボ）を薄く')
    sfx('don', [L('sel:drum-japanese1', dur=1.4, fo=0.5)], how='和太鼓でドン（効果音ラボ）')
    sfx('clear', [L('sel:drum-japanese2', dur=1.5, fo=0.5), L('sel:eye-shine1', dur=1.6, db=-7, at=0.35, fo=0.6)], how='和太鼓でドドン＋きらーん')
    sfx('tier_up', [L('fs:774635', t0=2.25, dur=0.65, hp=2500, fi=0.1, fo=0.005), L('sel:eye-shine2', dur=0.6, db=-8, at=0.64, hp=2500, fo=0.3)], how='逆再生シンバルの終わり 0.65 秒＋拍の頭でのきらーん', fo=0.3)
    sfx('boss_bell', [L('fs:872621', t0=2.0, dur=1.4, lp=6000, fo=0.4), L('fs:816376', dur=2.4, db=-8, lp=200, fo=0.9)], how='踏切の鐘（872621）＋低い圧（816376 の低域）')
    # ── UI（ui_*。UI 担当が sfx('ui_*') で呼ぶ。名前は docs/90）
    for n, k, h in (('ui_move', 'select_002', 'カーソル・切り替え'), ('ui_ok', 'confirmation_002', '決定'), ('ui_back', 'back_002', '戻る・閉じる')):   # UI 担当の依頼で 3 つだけ（docs/91 §8）
        sfx(n, [L('k:interface-sounds/' + k, fo=0.05)], how='Kenney Interface Sounds ' + k + '（' + h + '）', rms=-16)
    # ── ステージの小さな出来事（ステージごとに読む）
    sfx('crow', [L('sel:corvus-macrorhynchos-cry1', dur=0.6, fo=0.15)], how='ハシブトガラス（効果音ラボ）', rms=-16)
    sfx('furin', [L('fs:501168', t0=0.33, dur=2.2, fo=0.9)], how='風鈴（501168）。終幕（S5 の ending）の一度だけの風鈴', rms=-16)
    sfx('furin_noki', [L('fs:67112', t0=1.0, dur=1.95, hp=1500, fo=0.45)], how='軒の風鈴（S1・S2）：金沢の軒先の風鈴の録音（67112）から 1.0 秒〜の連打 1.95 秒、1.5kHz 高域通過（車・街の低い音を落とす）。終幕の風鈴（4.26kHz のガラス）と別の音（2.79kHz の金属質）', rms=-16)
    sfx('clank', [L('fs:270589', dur=1.0, lp=3000, fo=0.4)], how='金床の一打（270589、低域通過）', rms=-16)
    sfx('creak', [L('fs:119468', t0=0.0, dur=1.6, fi=0.08, fo=0.5)], how='金属の軋み（119468）', rms=-16, br='64k', sr=22050)
    sfx('flap', [L('fs:386797', t0=0.4, dur=1.4, fi=0.05, fo=0.4)], how='旗のはためき（386797）', rms=-16, br='64k', sr=22050)
    sfx('gull', [L('fs:263786', fo=0.1)], how='カモメ（263786）', rms=-16)

# ───────── ループ（roll はデコード、それ以外の床は <audio> で流す） ─────────
def bed(name, key, t0, n_sec, xf=1.5, db_rms=-20.0, lp=None, hp=None, br='64k', how='', extra=None):
    rec('amb/' + name + '.mp3', 'amb', [key] + ([e[0] for e in extra] if extra else []), how or '')
    if ONLY and name not in ONLY: return
    x = src(key); s = int(t0 * SR); need = int((n_sec + xf) * SR); seg = x[s:s + need]
    if len(seg) < need: raise RuntimeError('short ' + name)
    seg = filt(seg, lp, hp)
    if extra:   # 別の素材を重ねる [(key, t0, db)]
        for k, et0, edb in extra:
            y = src(k)[int(et0 * SR):int(et0 * SR) + need]; y = np.pad(y, (0, need - len(y))); seg = seg + y * 10 ** (edb / 20)
    y = loop_xf(seg, int(n_sec * SR), xf)
    r = np.sqrt((y ** 2).mean()); y = y * 10 ** ((db_rms - 20 * np.log10(r + 1e-12)) / 20); y = limit(y, -2.5)   # MP3 の符号化で山が 1dB ほど上がるため余裕を取る
    enc(y, os.path.join(OUT, 'amb', name + '.mp3'), br)

def roll():
    rec('sfx/roll.mp3', 'sfx', ['fs:849492'], '車輪の転がり（849492）の 4 秒をループに（等電力 0.4 秒で重ねる）＋前後 0.1 秒ののりしろ（loopStart=0.1、loopEnd=4.1）')
    if ONLY and 'roll' not in ONLY: return
    x = src('fs:849492'); s = int(1.0 * SR); n = int(4.0 * SR); X = int(0.4 * SR)
    lp = loop_xf(x[s:s + n + X], n, 0.4); G = int(0.1 * SR)
    y = np.concatenate([lp[-G:], lp, lp[:G]])
    y = y * 10 ** ((-16 - 20 * np.log10(np.sqrt((y ** 2).mean()) + 1e-12)) / 20); y = limit(y, -1)
    enc(y, os.path.join(OUT, 'sfx', 'roll.mp3'), '96k')

# ───────── 耳元の風（docs/121 A-1 の望み、docs/122 §9.8）：流速で重ねて切り替える 3 本のループ。audio.js の earWind が鳴らす ─────────
#   質感 A の 1 回目は雑音を作って鳴らしていた（決まり 1 に反する）。録った風に置き換える：遅い＝効果音ラボ「風が吹く 1」（250Hz〜2kHz が 95%）、
#   中＝自転車で坂を下る時のマイクの上を過ぎる空気（freesound 20108、CC0）、速い＝「風が吹く 2」（2〜8kHz が 21%）に 20108 を 1.25 倍で重ねる。
#   ループは roll と同じ形：n 秒を等電力 xf 秒で輪にし、前後 0.1 秒ののりしろ（loopStart=0.1、loopEnd=0.1+n）。RMS −20dBFS（作っていた雑音と同じ）
def eloop(name, layers, n, xf, hp, lp, how):
    rec('sfx/' + name + '.mp3', 'sfx', layers, how)
    if ONLY and name not in ONLY: return
    x = filt(mix(layers), lp, hp); N = int(n * SR); lp_ = loop_xf(x[:N + int(xf * SR)], N, xf); G = int(0.1 * SR)
    y = np.concatenate([lp_[-G:], lp_, lp_[:G]])
    y = y * 10 ** ((-20 - 20 * np.log10(np.sqrt((y ** 2).mean()) + 1e-12)) / 20); y = limit(y, -2.5)
    enc(y, os.path.join(OUT, 'sfx', name + '.mp3'), '64k')

def ear():
    L = layer
    eloop('ear_lo', [L('sel:wind1', t0=30.0, dur=7.5, fi=0.01, fo=0.01)], 6.0, 1.2, 200, 4000, '耳元の風・遅い：効果音ラボ「風が吹く 1」の 30 秒から 6 秒をループに（200Hz〜4kHz）')
    eloop('ear_mid', [L('fs:20108', t0=2.0, dur=7.5, fi=0.01, fo=0.01)], 6.0, 1.2, 200, 6000, '耳元の風・中：自転車で坂を下る時、マイクの上を過ぎる空気（20108）の 2 秒から 6 秒をループに（200Hz 高域通過）')
    eloop('ear_hi', [L('sel:wind2', t0=20.0, dur=6.5, fi=0.01, fo=0.01), L('fs:20108', t0=11.0, dur=6.5, db=-4, rate=1.25, fi=0.01, fo=0.01)], 5.0, 1.2, 300, 7000,
          '耳元の風・速い：効果音ラボ「風が吹く 2」の 20 秒から＋20108 を 1.25 倍・−4dB で重ね、5 秒をループに（300Hz〜7kHz）')

# ───────── 残響の形（畳み込みの応答。audio.js の送りの残響。docs/122 §5 P1・§9） ─────────
#   仮：freesound 724672「1.87s McDonald Alley (Impulse Response)」（djericmark、CC0）の試聴の MP3（有損失、約 174kbps）から作った。オーナーが元の WAV を取ったら、同じ加工で差し替える。
#   加工：頭（直の音）を 0→1 で 6ms かけて上げる（送りの残響は濡れた音だけにする。乾いた音と重なって櫛形の色が付くのを避ける）→ 1.6 秒で切る（−90dB より下）→ 終わり 0.4 秒をフェード → 山を −1dBFS → ステレオ MP3 128kbps
def ir():
    key = 'fs:724672'
    rec('ir/ir_alley.mp3', 'ir', [key], '仮（試聴の MP3 から）：路地のインパルス応答（724672）の頭から 1.6 秒。直の音（頭 6ms）を 0→1 に上げて抜く、終わり 0.4 秒をフェード、ステレオ MP3 128kbps。元の WAV を取ったら差し替える')
    if ONLY and 'ir_alley' not in ONLY: return
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(RAW, 'fs', '724672.mp3'), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    x = np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64).reshape(-1, 2)
    a = np.abs(x).max(1); i0 = int(np.argmax(a > a.max() * 0.05)); x = x[i0:i0 + int(1.6 * SR)].copy()
    n1 = int(0.006 * SR); x[:n1] *= (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, n1)))[:, None]
    n2 = int(0.4 * SR); x[-n2:] *= (np.cos(np.linspace(0, np.pi / 2, n2)) ** 2)[:, None]
    x = x * 10 ** (-1 / 20) / np.abs(x).max()
    path = os.path.join(OUT, 'ir', 'ir_alley.mp3'); os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', path], input=x.astype(np.float32).tobytes(), check=True)

def build_amb():
    bed('wind_soft', 'sel:wind1', 20, 30, how='風が吹く 1（効果音ラボ）の 30 秒をループに')
    bed('wind_strong', 'fs:565140', 4, 30, how='強い突風（565140）の 30 秒をループに')
    bed('howl', 'fs:877970', 2, 25, xf=2.0, how='風の唸り（877970、作られた音）の 25 秒をループに')
    bed('s1_cicada', 'sel:hyalessa-maculaticollis-thickets1', 10, 30, how='ミンミンゼミが鳴く雑木林（効果音ラボ）30 秒')
    bed('town', 'fs:244645', 5, 30, how='東京の住宅地の昼（244645）30 秒')
    bed('s2_abura', 'sel:aburazemi-cry1', 5, 30, how='アブラゼミ（効果音ラボ）30 秒')
    bed('s2_higu', 'sel:higurashi-cry1', 1, 27, xf=2.0, how='ヒグラシ（効果音ラボ）27 秒')
    bed('s2_crowd', 'fs:320069', 2, 30, how='盆踊りの人のざわめき（320069）30 秒')
    bed('s2_hayashi', 'fs:315888', 2, 40, xf=2.0, how='浅草の祭りの太鼓と笛（315888）40 秒')
    bed('s3_river', 'sel:creek1', 5, 30, how='小川（効果音ラボ）30 秒')
    bed('s3_mushi', 'sel:teleogryllus-emma-cry1', 1, 30, xf=2.0, extra=[('fs:746366', 3, -6)], how='エンマコオロギ（効果音ラボ）＋夏の夕の虫（746366、−6dB）30 秒')
    bed('s4_rain', 'sel:rain2', 5, 30, how='雨が降る 2（効果音ラボ）30 秒')
    bed('s4_roof', 'fs:521841', 10, 30, how='夜、屋根に当たる雨（521841）30 秒')
    bed('s5_sea', 'fs:534909', 0, 30, xf=2.5, how='波（534909）30 秒')
    bed('s5_storm', 'fs:867645', 20, 36, xf=2.5, how='嵐の荒波（867645）36 秒')
    bed('s5_dawn', 'sel:sparrow-morning1', 5, 30, how='スズメが鳴く朝（効果音ラボ）30 秒')
    # 一度きりの長い出来事（<audio> で流す。ループしない）
    rec('amb/s3_train.mp3', 'amb', ['fs:872621', 'fs:825412'], '踏切の警報と通過（872621 の 30〜50 秒）＋鉄橋を渡る電車（825412 の頭 14 秒を 5 秒後から、−4dB）')
    if not ONLY or 's3_train' in ONLY:
        a = filt(src('fs:872621')[30 * SR:50 * SR], lp=9000); b = src('fs:825412')[:14 * SR]; b = fade(b, 1.5, 3.0) * 10 ** (-4 / 20)
        y = a.copy(); y[5 * SR:5 * SR + len(b)] += b[:len(y) - 5 * SR]; y = fade(y, 0.3, 3.0)
        y = y * 10 ** ((-18 - 20 * np.log10(np.sqrt((y ** 2).mean()))) / 20); y = limit(y, -1); enc(y, os.path.join(OUT, 'amb', 's3_train.mp3'), '64k')
    for n, k, t0, d, h in (('thunder_a', 'sel:thunder2', 0, 11, '落雷 2（効果音ラボ）'), ('thunder_b', 'fs:778374', 2, 16, '豪雨の遠雷（778374）')):
        rec('amb/' + n + '.mp3', 'amb', [k], h + '、' + str(d) + ' 秒（低域通過 6k）')
        if ONLY and n not in ONLY: continue
        y = filt(src(k)[t0 * SR:(t0 + d) * SR], lp=6000); y = fade(y, 0.05, 2.5); y = y * 10 ** ((-16 - 20 * np.log10(rms_max(y, 0.4))) / 20); y = limit(y, -1)
        enc(y, os.path.join(OUT, 'amb', n + '.mp3'), '64k')

# ───────── 曲（<audio> で流す。ステレオ） ─────────
OGA = os.path.join(RAW, 'oga')
MUSIC = [  # (出力, 元, 目安の長さ(秒、None=全部), bpm, 最初の拍(秒), ループか, 説明[, 切り出しの頭(秒、既定 0)])。ループする曲は 4 小節の倍数で切る（継ぎ目が小節の頭に来る）
    ('home', 'yoiyami-core-theme-%E2%80%93-deep-blue-ambient-piano.wav', 60, 130.1, 0.33, True, 'ホーム（タイトル）'),
    ('s1', 'ninja-anthem-edm-beat.mp3', 72, 120.06, 0.23, True, 'ステージ1'),
    ('s2', 'japanese-samurai-ninja-battle-trailer.mp3', 80, 122.2, 0.02, True, 'ステージ2'),
    ('s3', 'fantastic-japanese-style-shoot-em-up-game-music.mp3', 80, 156.3, 0.35, True, 'ステージ3'),
    # s4：元は Matthew Pablo の CC-BY 3.0（技術的な手段の条項が App Store と食い違いうる、docs/114 §9.3）→ 2026-12-09 に CC0 の環の曲の後半へ差し替え。
    #     環（ring）とは頭をずらす（4 小節×5＝31.95 秒の小節の頭から 4 小節×12）。曲の最後の 4 小節（終わりの形）は使わない
    ('s4', 'jrpg-epic-rock-battle-theme-1.mp3', 80, 152.0, 0.37, True, 'ステージ4', 0.37 + 5 * 16 * 60.0 / 152.0),
    ('s5', 'passionate-dramatic-battle-music.mp3', 80, 151.4, 0.05, True, 'ステージ5'),
    ('boss', 'determination-anime-style-music.mp3', 72, 112.2, 0.07, True, 'ボス（ステージ1〜4）'),
    ('boss5', 'boss-battle-emotional-uplifting-metal-rock.mp3', 80, 131.2, 0.43, True, 'ボス（ステージ5）'),
    # s7：G_P「Boss_Koto」（CC0、https://opengameart.org/content/bosskoto 、頁の表示「License(s): CC0」2026-12-11 に確かめた）。130bpm・最初の拍 0.025 秒。
    #     頭 8 小節（静かな入り）と終わり（44 小節目から下がる）を外し、本体の 9 小節目（14.79 秒、0 始まりの 8）から 4 小節×8＝59.08 秒。継ぎ目の後に来る頭は、元で終わりの次の小節（41 小節目）と波形の相関 0.962
    ('s7', 'bosskoto.mp3', 60, 130.0, 0.025, True, 'ステージ7', 0.025 + 8 * 4 * 60.0 / 130.0),
    ('ring', 'jrpg-epic-rock-battle-theme-1.mp3', 80, 152.0, 0.37, True, '環（エンドレス）'),
    ('ending', 'emotional-dramatic-strings-piano.mp3', 80, 99.1, 0.35, True, '終幕'),
    ('win', 'victory-theme-for-rpg.mp3', 13, 110, 0.01, False, 'ステージクリアのジングル'),
    ('lose', 'death-of-a-ninja-game-over.mp3', None, 97.6, 0.4, False, '負けのジングル'),
]
# 曲ごとの足しの加工（2026-12-09、docs/122 §4.3 の 7・8、§9）。lo＝低い一撃の山を均す（120Hz で 2 つの帯域に分け、低い方だけを圧縮して戻す）＋35Hz の高域通過。post＝loudnorm の後の音量（AAC で真のピークが −1dBTP を超えないように）
MUSIC_FX = {
    'home': {'lo': True, 'post': -1.0, 'how': '120Hz より下だけを圧縮（−20dBFS・6:1・立ち上がり 2ms・戻り 200ms）して低い一撃（15.1 秒）の山を均す、35Hz 高域通過'},
    's2': {'lo': True, 'post': -1.0, 'how': '120Hz より下だけを圧縮（同上）して低い一撃（37.4 秒ほか小節ごと）の山を均す、35Hz 高域通過'},
    'ending': {'post': -2.5, 'how': 'loudnorm の後に −2.5dB（AAC にすると真のピークが +1.3dBTP になっていた）'},
}
LO_FX = 'acrossover=split=120[lo][hi];[lo]acompressor=threshold=0.1:ratio=6:attack=2:release=200:makeup=1[loc];[loc][hi]amix=inputs=2:normalize=0,highpass=f=35:poles=2,highpass=f=35:poles=2'
def build_music():
    for name, f, dur, bpm, off, loop, h, *st in MUSIC:
        S = st[0] if st else 0.0   # 切り出しの頭。0 でなければ小節の頭に置く（書き出した曲の最初の拍は 0 秒）
        p = os.path.join(OGA, f)
        d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip())
        L = min(d - S, dur or 1e9)
        if loop:   # 4 小節の倍数（最初の拍から）で切る
            blk = 4 * 4 * 60.0 / bpm; L = (off if not S else 0) + max(1, int((L - (off if not S else 0)) / blk)) * blk
        fo = 0.03 if loop else min(3.0, L * 0.2)
        FX = MUSIC_FX.get(name, {})
        rec('bgm/' + name + '.m4a', 'bgm', ['oga:' + f], h + ('：%.2f 秒（小節の頭）から %.2f 秒' % (S, L) if S else '：先頭から %.2f 秒' % L) + ('（4 小節の倍数＝ループの継ぎ目を小節の頭に）' if loop else '') + '、終わり %.2f 秒をフェード、' % fo + (FX['how'] + '、' if FX else '') + 'ラウドネス −16 LUFS（loudnorm、真のピーク −1.5dB）' + ('、%+.1fdB' % FX['post'] if FX.get('post') else '') + '、16.5kHz 低域通過、AAC ステレオ 96kbps')
        if ONLY and name not in ONLY: continue
        head = 'atrim=%.4f:%.4f,asetpts=N/SR/TB,afade=t=in:d=0.005,afade=t=out:st=%.4f:d=%.4f' % (S, S + L, max(0, L - fo), fo)
        tail = 'loudnorm=I=-16:TP=-1.5:LRA=11' + (',volume=%.1fdB' % FX['post'] if FX.get('post') else '') + ',lowpass=f=16500,aresample=44100'
        fc = '[0:a]' + head + (',' + LO_FX if FX.get('lo') else '') + ',' + tail + '[out]'
        os.makedirs(os.path.join(OUT, 'bgm'), exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-filter_complex', fc, '-map', '[out]', '-ac', '2', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', os.path.join(OUT, 'bgm', name + '.m4a')], check=True)

# ───────── 出典の表（licenses.json） ─────────
def meta_of(key):
    kind, name = key.split(':', 1)
    if kind == 'fs':
        m = json.load(open(os.path.join(RAW, 'fs', name + '.json')))
        lic = m['license'][0] if m['license'] else ''
        return {'source': 'freesound', 'title': m['title'].replace('Freesound - ', ''), 'author': m['user'].replace('%20', ' '), 'url': m['url'], 'license': 'CC0 1.0' if 'zero' in lic else lic, 'license_url': lic, 'attribution_required': 'zero' not in lic, 'retrieved': m['got'], 'note': 'freesound の試聴用 MP3（高音質版、約 128kbps）から作った' + ('。' + m['note'] if m.get('note') else '')}
    if kind == 'sel':
        m = json.load(open(os.path.join(RAW, 'sel', 'meta.json')))[name]
        return {'source': '効果音ラボ', 'title': m['title'], 'author': '効果音ラボ', 'url': m['page'], 'license': '効果音ラボ 利用規約（商用可・クレジット任意・素材の再配布禁止）', 'license_url': 'https://soundeffect-lab.info/agreement/', 'attribution_required': False, 'retrieved': m['got'], 'note': '規約の「再配布でないケース 例1：アプリに操作音として組み込む（音源ファイルむき出しでも可）」に当たる使い方'}
    if kind == 'k':
        pack = name.split('/')[0]
        return {'source': 'Kenney', 'title': pack + ' / ' + name.split('/')[1] + '.ogg', 'author': 'Kenney (www.kenney.nl)', 'url': 'https://kenney.nl/assets/' + pack, 'license': 'CC0 1.0', 'license_url': 'http://creativecommons.org/publicdomain/zero/1.0/', 'attribution_required': False, 'retrieved': TODAY}
    if kind == 'oga':
        for l in open(os.path.join(RAW, '..', 'meta', 'oga_music.jsonl')):
            d = json.loads(l)
            fn = name.split('/')[-1]
            if any(fn.startswith(d['slug']) for _ in [0]) or d['slug'] in name or (d['slug'] == 'blackmoor-ninjas-battle-theme' and 'Blackmoor' in name):
                lic = 'CC0 1.0' if 'CC0' in d['lic'] else d['lic'][0]
                names = {'isao': 'ISAo', 'matthew-pablo': 'Matthew Pablo', 'hydrogene': 'HydroGene', 'yoiyami': 'yoiyami', 'joth': 'Joth', 'cynicmusic': 'cynicmusic'}
                lu = {'CC0 1.0': 'http://creativecommons.org/publicdomain/zero/1.0/', 'OGA-BY 3.0': 'https://static.opengameart.org/OGA-BY-3.0.txt', 'CC-BY 3.0': 'https://creativecommons.org/licenses/by/3.0/', 'CC-BY 4.0': 'https://creativecommons.org/licenses/by/4.0/'}[lic]
                return {'source': 'OpenGameArt', 'title': __import__('urllib.parse').parse.unquote(d['slug']), 'author': names.get(d['author'][0], d['author'][0]), 'url': 'https://opengameart.org/content/' + d['slug'], 'license': lic, 'license_url': lu, 'attribution_required': lic != 'CC0 1.0', 'retrieved': TODAY, 'posted': d['date'][0] if d['date'] else ''}
        raise RuntimeError('meta ' + key)

def write_licenses():
    rows = []
    for m in MAN:
        p = os.path.join(OUT, m['file'])
        srcs = [dict(meta_of(k), key=k) for k in m['sources']]
        rows.append({'file': m['file'], 'kind': m['kind'], 'bytes': os.path.getsize(p) if os.path.exists(p) else 0, 'processing': m['processing'], 'sources': srcs,
                     'attribution_required': any(s['attribution_required'] for s in srcs)})
    doc = {'version': 1, 'generated': TODAY, 'base': 'assets/audio/', 'note': '全ファイルの一覧（service worker のキャッシュ対象）。sources は元の素材（作者・出典・ライセンス・取得日）。attribution_required が true の物はクレジット画面に載せる。',
           'credits': sorted({(s['author'], s['title'], s['license'], s['url']) for r in rows for s in r['sources'] if s['attribution_required']}), 'files': rows}
    doc['credits'] = [{'author': a, 'title': t, 'license': l, 'url': u} for a, t, l, u in doc['credits']]
    # items：クレジット画面（home.js）が読む一覧 [{title, author, license, url, source}]。表示が要る物（CC-BY・OGA-BY）を先に、同じ素材は 1 行
    seen, items = set(), []
    for s in sorted((s for r in rows for s in r['sources']), key=lambda s: (not s['attribution_required'], s['source'], s['author'], s['title'])):
        k = (s['author'], s['title'], s['url'])
        if k in seen: continue
        seen.add(k); items.append({'title': s['title'], 'author': s['author'], 'license': s['license'], 'url': s['url'], 'source': s['source']})
    doc = dict({'version': 1, 'generated': TODAY, 'base': 'assets/audio/', 'items': items}, **{k: v for k, v in doc.items() if k not in ('version', 'generated', 'base')})
    json.dump(doc, open(os.path.join(OUT, 'licenses.json'), 'w'), ensure_ascii=False, indent=1)
    # CREDITS.md（人が読む版。licenses.json と同じ中身から作る）
    by = {}
    for it in items: by.setdefault(it['license'], []).append(it)
    md = ['# 音のクレジット（風切 KAZEKIRI slice2）', '', '`tools/audio_build.py` が `licenses.json` と一緒に書き出す（手で直さない）。ファイルごとの加工と元の素材は `licenses.json` の `files`。設計と規約の確かめは `docs/90-sound.md`。', '',
          '合計 %d ファイル、%.1f MB。生成日 %s。' % (len(rows), sum(r['bytes'] for r in rows) / 1048576, TODAY), '']
    order = sorted(by, key=lambda l: (l.startswith('CC0'), l.startswith('効果音ラボ'), l))
    for lic in order:
        need = any(r['attribution_required'] for r in [{'attribution_required': x['license'] not in ('CC0 1.0',) and not x['license'].startswith('効果音ラボ')} for x in by[lic]])
        md += ['## ' + lic + ('（表示が必要）' if need else '（表示は任意）'), '']
        md += ['- %s — %s（%s）<%s>' % (x['title'], x['author'], x['source'], x['url']) for x in by[lic]] + ['']
    open(os.path.join(OUT, 'CREDITS.md'), 'w').write('\n'.join(md))

if __name__ == '__main__':
    build_sfx(); roll(); ear(); ir(); build_amb(); build_music(); write_licenses()
    tot = sum(os.path.getsize(os.path.join(OUT, r['file'])) for r in MAN if os.path.exists(os.path.join(OUT, r['file'])))
    print('files', len(MAN), 'bytes', tot)
