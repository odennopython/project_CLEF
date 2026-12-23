"""合奏の描き手。録音された奏者（samples.py の目録）と計算の声・鐘を、席の決まった部屋に置いて混ぜる。
時刻は秒、音程は MIDI（小数可）、強さは 0..1。輪になる曲は N+余韻 で描いて頭へ折り返すので継ぎ目が無い。"""
import os, json, numpy as np
from scipy.signal import oaconvolve, sosfilt, butter, sosfiltfilt
from scipy.ndimage import uniform_filter1d
import scipy.fft as sfft
from rooms import ir
W = os.environ.get('SND_WORK', '/tmp/claude-0/s/678062605581/scratchpad/sound'); SR = 48000
BANK = json.load(open(W + '/bank.json')) if os.path.exists(W + '/bank.json') else {}
if 'timp' in BANK:  # 強打では5度上の倍音が勝つので、太鼓ごとの主音を固定する
    for s in BANK['timp']['s']: s['n'] = {1: 41.55, 2: 46.7, 3: 49.5, 4: 51.8, 5: 53.85}[int(s['f'][13])]; s['c'] = 0
_c = {}
def smp(f):
    if f not in _c:
        if len(_c) > 260: _c.pop(next(iter(_c)))
        _c[f] = np.load(f'{W}/bank/{f}', mmap_mode='r')
    return _c[f]
# 席：左右(-1..1)、距離(0近..1遠)、族
SEAT = dict(vn=(-.55, .35), sv=(-.22, .12), va=(.18, .38), vc=(.48, .32), cb=(.68, .5), harp=(-.62, .45), hn=(-.32, .72), tb=(.42, .8), tb2=(.36, .78), tu=(.52, .82), tp=(.12, .78), fl=(-.12, .52), ob=(.08, .5), cl=(-.16, .56), bn=(.18, .56), org=(0, .9), orgq=(0, .9), orgP=(0, .9), orgp=(0, .9), glock=(-.42, .7), mar=(-.36, .66), timp=(.1, .85), choirF=(-.25, .9), choirM=(.25, .9), solo=(-.05, .2), bell=(0, .95), perc=(0, .8), fx=(0, .5))
FAM = {k: k.split('_')[0] for k in BANK}
TILT = dict(vn=.9, va=.95, vc=1., cb=1.05, sv=.62, hn=.95, tb=.85, tb2=.85, tu=.9, tp=.6, fl=.62, ob=.5, cl=.6, bn=.62, harp=1.5, org=.8, orgq=.7, orgP=1., orgp=.9, glock=.5, mar=1.4, timp=2.0)
def herm(x, p):  # 4点補間
    i = p.astype(np.int64); f = (p - i).astype(np.float32)[:, None]; n = len(x) - 1; i0 = int(max(i[0] - 1, 0)); i1 = int(min(i.max() + 3, n + 1)); y = np.asarray(x[i0:i1]); i = i - i0; m = len(y) - 1; a = y[np.clip(i - 1, 0, m)]; b = y[np.clip(i, 0, m)]; c = y[np.clip(i + 1, 0, m)]; d = y[np.clip(i + 2, 0, m)]
    return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
class Mix:
    def __init__(s, sec, seed=1, room='hall', wet=.5, loop=True, tail=9., tune=0.):
        s.sec = sec; s.N = int(round(sec * SR)); s.T = s.N + int(tail * SR); s.rng = np.random.default_rng(seed); s.room = room; s.wet = wet; s.loop = loop; s.bus = {}; s.last = {}; s.tune = tune; s.gain = {}
    def b(s, k):
        if k not in s.bus: s.bus[k] = np.zeros((s.T, 2), np.float32)
        return s.bus[k]
    def put(s, k, y, t, g=1., pan=None):
        i = int(round(t * SR)); y = y if y.ndim == 2 else y[:, None].repeat(2, 1)
        if s.loop and i < 0: i += s.N
        if i < 0: y = y[-i:]; i = 0
        if i >= s.T: return
        y = y[:s.T - i]
        if pan is not None: a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; w = .35; mid = y.mean(1, keepdims=True); y = (y * w + mid * (1 - w)) * np.array([np.cos(a), np.sin(a)], np.float32) * 1.414
        s.b(k)[i:i + len(y)] += (y * g).astype(np.float32)
    def pick(s, inst, p, vel):
        S = BANK[inst]['s']; vs = sorted({r['v'] for r in S}); v = vs[min(len(vs) - 1, int(vel * len(vs)))]; key = lambda r: abs(r['n'] - p) + (.8 if r['n'] < p - 4 else 0) + (abs(r['v'] - v) * 1.6)
        C = sorted(S, key=key); d0 = key(C[0]); C = [r for r in C[:6] if key(r) < d0 + .6]; l = s.last.get((inst, round(p))); C2 = [r for r in C if r['f'] != l] or C; r = C2[s.rng.integers(len(C2))]; s.last[(inst, round(p))] = r['f']; return r
    def note(s, inst, t, dur, p, vel=.5, g=1., atk=None, rel=None, swell=None, glide=0., legato=False, hum=1., pan=None, bus=None, det=None):
        """swell: [(割合,音量),...]。glide: 前の音からの差（半音）。"""
        fam = FAM[inst]; ty = BANK[inst]['ty']; r = s.pick(inst, p, vel); sm = smp(r['f']); solo = fam in ('sv', 'cb', 'ob', 'fl', 'cl', 'bn', 'hn', 'tp', 'tb', 'tu')
        t = t + s.rng.normal(0, .010 if ty == 'p' else .016) * hum; cents = s.rng.normal(0, 4 if solo else 3) if det is None else det; ratio = 2 ** ((p + s.tune - r['n'] - (r['c'] + cents * hum) / 100) / 12) if False else 2 ** ((p + s.tune + cents * hum / 100 - r['n'] - r['c'] / 100) / 12)
        if ty == 's':
            atk = atk if atk is not None else .22 - .14 * vel; rel = rel if rel is not None else (.32 if fam in ('vn', 'va', 'vc', 'cb') else .2); st = max(0., r['at'] / ratio - atk) * ratio if not legato else max(r['at'], .18); t0 = t - atk * (.55 if not legato else .3)
            n = int((dur + atk * .4 + rel) * SR); pos = st * SR + np.arange(n) * ratio; L = len(sm) - 4; E = L - int(.25 * SR)  # 終わり際は弓が離れるので使わない
            if pos[-1] > E:  # 録音より長い音は、真ん中を交差しながら回す
                a = max(st * SR + .5 * SR, .3 * L); X = .35 * SR; per = max(E - a - X, SR * .6); k = np.maximum(0, np.floor((pos - a) / per)) * (pos > a); q = pos - k * per; y = herm(sm, np.clip(q, 0, L)); w = np.clip((q - a) / X, 0, 1) * (k > 0) + (k == 0); q2 = q + per; o = (w < 1); z = np.zeros_like(y)
                if o.any(): z[o] = herm_any(sm, np.clip(q2[o], 0, L)); y = y * np.sqrt(w)[:, None] + z * np.sqrt(1 - w)[:, None]
            else: y = herm(sm, pos)
            if glide: 
                gl = int(.085 * SR); c = np.cumsum(ratio * 2 ** (-glide * (1 - np.clip(np.arange(n) / gl, 0, 1)) ** 1.5 / 12)); y = herm(sm, np.clip(st * SR + c, 0, L)) if st * SR + c[-1] < E else y
            e = np.ones(n, np.float32); A = int((atk if not legato else .07) * SR); e[:A] *= np.sin(np.linspace(0, np.pi / 2, A)) ** 2 if A > 1 else 1; B = min(n - 1, int(rel * SR)); e[-B:] *= np.cos(np.linspace(0, np.pi / 2, B)) ** 2
            if swell: xs, ys = zip(*swell); e *= np.interp(np.linspace(0, 1, n), xs, ys).astype(np.float32)
            lvl = max(r['rms'], 1e-4)
        else:
            t0 = t - min(r['at'], .05); n = int(min((len(sm) - 6) / ratio, (dur + (rel or .5)) * SR if dur else 1e12)); y = herm(sm, np.arange(n) * ratio); e = np.ones(n, np.float32); B = min(n - 1, int((rel or .25) * SR)); e[-B:] *= np.linspace(1, 0, B) ** 1.5; lvl = r['pk'] * .22 if r['pk'] > 0 else 1
        dyn = .16 + .84 * vel ** 1.6; y = y * e[:, None] * (.055 * dyn * g / lvl * TILT.get(fam, 1))
        s.put(bus or fam, y, t0, 1., (SEAT.get(fam, (0, .5))[0] if pan is None else pan) + s.rng.normal(0, .03))
    def hit(s, inst, t, vel=.7, g=1., p=0., pan=0., bus='perc', cut=None, hum=1., spread=2):
        """無音程の打楽器。強さで録音を選ぶ。p は半音の変化"""
        S = BANK[inst]['s']; i = int(np.clip(vel * len(S) - 1 + s.rng.integers(-spread, spread + 1) * .7, 0, len(S) - 1)); r = S[i]; sm = smp(r['f']); ra = 2 ** ((p + s.rng.normal(0, .12)) / 12); n = int((len(sm) - 6) / ra); n = min(n, int(cut * SR)) if cut else n; y = herm(sm, np.arange(n) * ra); B = min(n // 2, int(.4 * SR)); y[-B:] *= np.linspace(1, 0, B)[:, None] ** 2
        s.put(bus, y * (.42 * (.12 + .88 * vel ** 1.7) * g / max(r['pk'], .008)), t + s.rng.normal(0, .007) * hum, 1., pan)
    def render(s, sends=None, eq=None):
        """席ごとの初期反射 → 共通の残響。返り値は折り返し済み (N,2)"""
        out = np.zeros((s.T, 2), np.float32); send = np.zeros((s.T, 2), np.float32)
        for k, x in s.bus.items():
            pan, dist = SEAT.get(k, (0, .6)); g = s.gain.get(k, 1.); x = x * g
            if dist > .3: x = sosfilt(butter(1, 17500 - 9500 * dist, fs=SR, output='sos'), x, axis=0).astype(np.float32)
            er = ir(s.room, round(pan, 1), 3, False, True); m = oaconvolve(x, er * (.35 + .5 * dist), axes=0)[:s.T].astype(np.float32); d = 1 - .45 * dist * min(1, s.wet * 1.4); out += x * d + m * s.wet; send += (x + m) * (.35 + .75 * dist) * (sends or {}).get(k, 1.)
        send = sosfilt(butter(2, 95, 'high', fs=SR, output='sos'), send, axis=0).astype(np.float32); T = ir(s.room, 0., 7, True, False)
        for c in range(2): out[:, c] += s.wet * oaconvolve(send[:, c], T[:, c])[:s.T].astype(np.float32)
        return fold(out, s.N, s.loop)
def herm_any(x, p): 
    i0 = int(max(p.min() - 2, 0)); i1 = int(p.max() + 4); y = np.asarray(x[i0:i1]); i = p.astype(np.int64); f = (p - i).astype(np.float32)[:, None]; i = np.clip(i - i0, 0, len(y) - 2); return y[i] * (1 - f) + y[i + 1] * f
def fold(x, N, loop):
    y = x[:N].copy() if loop else x
    if loop:
        r = x[N:]
        while len(r): y[:len(r[:N])] += r[:N]; r = r[N:]
    return y
# ---- 計算の声 ----
FORM = dict(  # 母音の共鳴（Hz, dB, 幅）。男声／女声
  aM=[(600, 0, 70), (1040, -7, 90), (2250, -14, 110), (2700, -13, 120), (3100, -16, 130)], oM=[(400, 0, 60), (750, -11, 80), (2400, -21, 110), (2650, -20, 120), (3000, -24, 130)], uM=[(330, 0, 50), (620, -18, 70), (2350, -30, 110), (2650, -30, 120), (3000, -34, 130)], eM=[(400, 0, 60), (1620, -12, 80), (2400, -14, 100), (2800, -14, 120), (3300, -20, 130)],
  aF=[(850, 0, 85), (1200, -6, 95), (2800, -18, 120), (3500, -22, 130), (4700, -34, 140)], oF=[(450, 0, 70), (820, -9, 85), (2800, -22, 110), (3600, -26, 130), (4900, -40, 140)], uF=[(370, 0, 60), (690, -14, 80), (2750, -32, 120), (3500, -36, 130), (4900, -44, 140)], eF=[(420, 0, 65), (2000, -14, 100), (2800, -18, 120), (3650, -24, 130), (4900, -38, 140)])
def formant(F, spec, breath=False, k=1.):  # 振幅応答。声門の下り坂は波形側で付ける
    H = np.full(len(F), 2e-3)
    for f, db, bw in spec: f = f * k; bw = bw * 1.35; H = H + 10 ** (db / 20) / np.sqrt(1 + ((F - f) / (bw / 1)) ** 2) ** 1.0
    return H * (1 / (1 + (F / 5200.) ** 4)) * (1 if not breath else np.minimum(1, F / 900))
def _pulse(ph, f):  # 声門の流れの微分に近い波（倍音を約-9dB/oct で足した表）
    global _tab
    n = 4096
    if '_tab' not in globals():
        _tab = {}
        for K in (6, 10, 16, 24, 36, 56, 90):
            x = np.arange(n) / n * 2 * np.pi; _tab[K] = sum(np.sin(k * x + .35 * k ** .5) * k ** -1.35 for k in range(1, K + 1)).astype(np.float32)
    K = max([k for k in _tab if k * f < 11000] or [6]); i = (ph % 1) * n; j = i.astype(np.int32); fr = (i - j).astype(np.float32); T = _tab[K]; return T[j] * (1 - fr) + T[(j + 1) % n] * fr
def voice(rng, line, sec, sex='F', n=6, vowel='a', tail=1.2, vib=(5.4, 34), breath=.05, port=.09, scatter=.05):
    """line=[(t,dur,midi,vel[,母音])]。1本の旋律を n 人で歌う。戻り (len,2)。休みを跨がない限り声は切れずに滑る"""
    SV = SR // 2; L = sfft.next_fast_len(int((sec + tail) * SV) + 1, real=True); L = L if L % 2 == 0 else 2 * sfft.next_fast_len(L // 2 + 1, real=True); D = 32; m = L // D + 1; tt = np.arange(m) * D / SV; out = {}  # 24kHz で歌わせ、最後に 48kHz へ戻す（母音の共鳴は 5kHz 以下）
    line = [(*x, vowel) if len(x) == 4 else x for x in line]; pans = np.linspace(-.7, .7, n) + rng.normal(0, .06, n) if n > 1 else [0.]
    for v in range(n):
        off = rng.normal(0, scatter) if n > 1 else 0; det = rng.normal(0, 7) if n > 1 else 0; p = np.full(m, float(line[0][2])); a = np.zeros(m); vow = {}; prev = -9; va = np.zeros(m)
        for i, (t, d, q, ve, vw) in enumerate(line):
            t = t + off + rng.normal(0, scatter * .5); i0, i1 = np.searchsorted(tt, [t, t + d]); con = t - prev < .12; s = np.clip((tt[i0:] - t + (port * .5 if con else 0)) / (port * rng.uniform(.8, 1.4)), 0, 1); s = s * s * (3 - 2 * s); p[i0:] = p[i0:] * (1 - s) + (q + (rng.normal(0, .05))) * s if con else q
            at = rng.uniform(.16, .34) if not con else .1; u = tt[i0:i1] - t; e = np.minimum(1, u / at) * (.82 + .18 * np.sin(np.pi * np.clip(u / d, 0, 1))); lv = .25 + .75 * ve ** 1.3; r1 = np.searchsorted(tt, t + d + .3); a[i0:i1] = np.maximum(a[i0:i1] * (con and .0 or 1), e * lv) if not con else lv * np.maximum(e, .85); rr = r1 - i1
            if rr > 0 and i1 < m: a[i1:r1] = (a[i1 - 1] * np.cos(np.linspace(0, np.pi / 2, r1 - i1)) ** 1.5)[:len(a[i1:r1])]
            w = vow.setdefault(vw, np.zeros(m)); w[i0:r1] = 1; 
            for o, z in vow.items():
                if o != vw: z[i0:r1] = 0
            va[i0:r1] = np.minimum(1, np.maximum(0, (tt[i0:r1] - t - .35) / .5)); prev = t + d
        k = 9; a = uniform_filter1d(a, 23); jit = uniform_filter1d(rng.standard_normal(m), 30) * 30 ** .5 * 4 + uniform_filter1d(rng.standard_normal(m), 450) * 450 ** .5 * 5
        f = 440 * 2 ** ((p - 69 + (det + jit + vib[1] * va * np.sin(2 * np.pi * (vib[0] + rng.normal(0, .35)) * tt + rng.uniform(0, 6.3))) / 100) / 12); a = a * (1 + .05 * uniform_filter1d(rng.standard_normal(m), 60) * 60 ** .5)
        x = np.arange(L) / D; ff = np.interp(x, np.arange(m), f); ph = np.cumsum(ff) / SV + rng.uniform(); y = _pulse(ph, float(np.median(f))) * np.interp(x, np.arange(m), a); nz = np.diff(rng.standard_normal(L + 1, np.float32)) * .55 * np.interp(x, np.arange(m), a) * (.6 + .4 * (ph % 1 < .5))
        ang = (pans[v] + 1) * np.pi / 4; P = np.array([np.cos(ang), np.sin(ang)], np.float32); gsh = int(v % 3)
        for vw, w in vow.items():
            w = uniform_filter1d(w, 50); ww = np.interp(x, np.arange(m), w).astype(np.float32); key = (vw, gsh); o = out.setdefault(key, np.zeros((L, 2), np.float32)); o += ((y + breath * 1.6 * nz) * ww)[:, None].astype(np.float32) * P
    F = np.fft.rfftfreq(L, 1 / SV); acc = np.zeros((L + 1, 2), np.complex64)
    for (vw, gsh), o in out.items(): acc[:L // 2 + 1] += sfft.rfft(o, axis=0) * formant(F, FORM[vw + sex], k=(.96, 1., 1.045)[gsh]).astype(np.float32)[:, None]
    return sfft.irfft(acc, 2 * L, axis=0).astype(np.float32) * 2 / (n ** .5) * .11
# ---- 計算の鐘 ----
BELL = [(.5, .55, 1.6), (1, .75, 1.), (1.19, .6, .82), (1.5, .3, .6), (2, 1., .55), (2.52, .4, .4), (2.66, .36, .38), (3.01, .62, .34), (4.03, .56, .25), (5.12, .42, .18), (6.3, .34, .13), (7.6, .26, .1), (9.1, .18, .075), (10.9, .12, .055), (13.2, .08, .04)]
def bell(rng, f, sec=9., hard=.5, t60=11., spread=.006, partials=BELL, strike=True, warp=0.):
    """f は打音（第2倍音の半分）。鋳むらで各部分音は二重になり、うなる。hard が高いほど上の部分音が鳴る"""
    n = int(sec * SR); t = np.arange(n) / SR; y = np.zeros((n, 2), np.float32)
    for r, a, d in partials:
        r = r * (1 + warp * rng.normal()); 
        if f * r > 16000: continue
        a = a * (r / 2 if r < 2 else 1) ** (.2) * min(1., (hard * 1.6) ** max(0, np.log2(max(r, 1)) - 1)); T = t60 * d * (130 / max(f, 60)) ** .35
        for q in (-1, 1): ph = rng.uniform(0, 6.28); w = 2 * np.pi * f * r * (1 + q * spread * rng.uniform(.1, .5) / r ** .5); s = (np.sin(w * t + ph) * np.exp(-6.9 * t / (T * rng.uniform(.8, 1.15))) * a * .5).astype(np.float32); y[:, 0] += s * rng.uniform(.6, 1); y[:, 1] += s * rng.uniform(.6, 1)
    y *= np.minimum(1, t / .002)[:, None].astype(np.float32)
    if strike: k = int(.06 * SR); z = rng.standard_normal((k, 2)) * np.exp(-np.arange(k) / SR / .009)[:, None]; y[:k] += sosfilt(butter(2, [f * 6, min(f * 40, 14000)], 'band', fs=SR, output='sos'), z, axis=0).astype(np.float32) * .5 * hard
    y[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))[:, None].astype(np.float32); return y * .3
def waterphone(rng, f, sec, move=1.):
    """水を入れた胴に鉄の棒を立てて弓で擦る楽器。棒の部分音は整数倍にならず、水が動くと音程が揺れる"""
    n = int(sec * SR); t = np.arange(n) / SR; y = np.zeros((n, 2), np.float32); lf = lambda s: uniform_filter1d(rng.standard_normal(n // 480 + 2), s) * s ** .5; g = np.arange(n) / 480
    for k in range(9):
        r = [1, 1.34, 1.88, 2.41, 2.93, 3.7, 4.6, 5.33, 6.8][k] * (1 + rng.normal(0, .012)); dr = np.interp(g, np.arange(n // 480 + 2), np.cumsum(lf(40)) * .02); a = np.clip(np.interp(g, np.arange(n // 480 + 2), lf(70)) + .3, 0, 3); s = np.sin(2 * np.pi * np.cumsum(f * r * 2 ** (move * (.25 * np.sin(2 * np.pi * .11 * t + k) + dr) / 12)) / SR) * a / (1 + k * .35); p = rng.uniform(.2, .8); y[:, 0] += (s * p).astype(np.float32); y[:, 1] += (s * (1 - p)).astype(np.float32)
    nz = sosfilt(butter(2, [f * 2, min(f * 9, 15000)], 'band', fs=SR, output='sos'), rng.standard_normal((n, 2)), axis=0); y += (nz * .05 * np.clip(np.interp(g, np.arange(n // 480 + 2), lf(60)), 0, 2)[:, None]).astype(np.float32); e = np.minimum(1, t / (sec * .3)) * np.minimum(1, (sec - t) / (sec * .4)); return y * e[:, None].astype(np.float32) * .12
# ---- 仕上げ ----
_K = None
def lufs(x):  # ITU-R BS.1770-4（48kHz）
    a = [[1.53512485958697, -2.69169618940638, 1.19839281085285, 1, -1.69065929318241, .73248077421585], [1, -2, 1, 1, -1.99004745483398, .99007225036621]]; y = sosfilt(np.array(a), x, axis=0); b = int(.4 * SR); h = int(.1 * SR); c = np.concatenate([[0], np.cumsum((y ** 2).sum(1))]); i = np.arange(0, max(1, len(y) - b), h); z = (c[np.minimum(i + b, len(y))] - c[i]) / b; l = -.691 + 10 * np.log10(z + 1e-12); z1 = z[l > -70]
    if not len(z1): return -99.
    g = -.691 + 10 * np.log10(z1.mean()) - 10; z2 = z[(l > -70) & (l > g)]; return float(-.691 + 10 * np.log10(z2.mean()))
def master(x, target=-18., ceil=-1.5, comp=.35, low=30, air=0., pres=0., mud=0.):
    """低域の掃除 → 遅い圧縮 → 音量合わせ → 先読みの頭止め。輪の曲でも継ぎ目が変わらないように、前後を足して掛ける"""
    P = SR * 2; y = np.concatenate([x[-P:], x, x[:P]]).astype(np.float64); y = sosfilt(butter(2, low, 'high', fs=SR, output='sos'), y, axis=0)
    if mud: y = y - mud * sosfilt(butter(1, [90, 260], 'band', fs=SR, output='sos'), y, axis=0)  # 低い弦の溜まりを削る
    if pres: y = y + pres * sosfilt(butter(1, 2200, 'high', fs=SR, output='sos'), y, axis=0)  # 弓と息の当たり
    if air: y = y + air * sosfilt(butter(1, 6500, 'high', fs=SR, output='sos'), y, axis=0)
    e = np.sqrt(uniform_filter1d((y ** 2).mean(1), int(.35 * SR))) + 1e-7; th = np.percentile(e, 70); g = np.minimum(1, (e / th) ** -comp); y *= uniform_filter1d(g, int(.12 * SR))[:, None]; c = 10 ** (ceil / 20)
    for _ in range(3):
        y *= 10 ** ((target - lufs(y[P:-P])) / 20); pk = np.abs(y).max(1); from_ = np.minimum(1, c * .97 / np.maximum(pk, 1e-9)); from scipy.ndimage import minimum_filter1d; w = int(.006 * SR); gg = uniform_filter1d(minimum_filter1d(from_, w * 2 + 1), w); y *= gg[:, None]
    return np.clip(y[P:-P], -c, c).astype(np.float32)
