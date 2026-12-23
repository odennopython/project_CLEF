"""譜面の道具：旋律・和音の書式、声部連結、フレーズの強弱、刻み、太鼓。曲は tracks.py に書く。"""
import re, itertools, numpy as np
from orch import *
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
Q = {'': [0, 4, 7], 'm': [0, 3, 7], '5': [0, 7], 'dim': [0, 3, 6], '+': [0, 4, 8], 'sus4': [0, 5, 7], 'sus2': [0, 2, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11], 'm6': [0, 3, 7, 9], 'm7b5': [0, 3, 6, 10], 'add9': [0, 2, 4, 7], 'madd9': [0, 2, 3, 7], 'dim7': [0, 3, 6, 9], 'mM7': [0, 3, 7, 11], '7b9': [0, 1, 4, 7, 10]}
def nn(x): m = re.match(r'([A-G])([#b]*)(-?\d)$', x); return PC[m[1]] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)
def mel(s):  # "A4:3 Bb4:1 r:2" → [(拍,長さ,音)], 全長
    o, b = [], 0.
    for w in s.replace('|', ' ').split(): n, d = w.split(':'); d = float(d); (o.append((b, d, nn(n))) if n != 'r' else 0); b += d
    return o, b
def chd(s):  # "Dm:4 Gm6/D:2" → [(拍,長さ,根,低音,[音級])], 全長
    o, b = [], 0.
    for w in s.replace('|', ' ').split():
        n, d = w.rsplit(':', 1); d = float(d); m = re.match(r'([A-G][#b]?)([^/]*)(?:/([A-G][#b]?))?$', n); r = (PC[m[1][0]] + m[1].count('#') - m[1].count('b')) % 12; q = Q[m[2]]; ba = (PC[m[3][0]] + m[3].count('#') - m[3].count('b')) % 12 if m[3] else r; o.append((b, d, r, ba, [(r + i) % 12 for i in q])); b += d
    return o, b
def tr(L, k): return [(b, d, p + k) for b, d, p in L]
def trc(C, k): return [(b, d, (r + k) % 12, (ba + k) % 12, [(x + k) % 12 for x in pcs]) for b, d, r, ba, pcs in C]
def invert(L, axis): return [(b, d, 2 * axis - p) for b, d, p in L]
def shift(L, k): return [(x[0] + k, *x[1:]) for x in L]
def part(L, a, z): return [(x[0] - a, *x[1:]) for x in L if a <= x[0] < z]
RNG4 = [(43, 58), (53, 68), (59, 74), (66, 81)]
def lead(C, ranges=RNG4, prev=None):
    """近い音へ動く声部連結。構成音を満たし、交差・平行8度5度・3度の重複を避ける。返り値 [声部][和音]"""
    out = []; mid = [(a + b) / 2 for a, b in ranges]; n = len(ranges)
    for b, d, r, ba, pcs in C:
        cand = [[p for p in range(lo, hi + 1) if p % 12 in pcs and (prev is None or abs(p - prev[i]) <= 9)] or [p for p in range(lo, hi + 1) if p % 12 in pcs] for i, (lo, hi) in enumerate(ranges)]; best = None
        for v in itertools.product(*cand):
            if any(not 1 <= v[i + 1] - v[i] <= 14 for i in range(n - 1)): continue
            c = 9. * len(set(pcs) - {x % 12 for x in v} - {ba}) + (2 if len(pcs) > 2 and sum(x % 12 == pcs[1] for x in v) > 1 else 0)
            if prev: c += sum(abs(a - q) + (3 if abs(a - q) > 5 else 0) for a, q in zip(v, prev)) * .5 + sum(6 for i in range(n) for j in range(i) if v[i] != prev[i] and v[j] != prev[j] and (v[i] - v[j]) % 12 in (0, 7) and (v[i] - v[j]) % 12 == (prev[i] - prev[j]) % 12) + .06 * sum(abs(a - m) for a, m in zip(v, mid))
            else: c += .3 * sum(abs(a - m) for a, m in zip(v, mid))
            if best is None or c < best[0]: best = (c, v)
        prev = best[1] if best else prev or tuple(c[0] for c in cand); out.append(prev)
    return [[v[i] for v in out] for i in range(n)]
class Piece:
    def __init__(s, beats, bpm, seed=1, room='hall', wet=.5, loop=True, rub=.0, phrase=16, stems=('a',), tail=9., tune=0.):
        s.beats = beats; s.spb = 60 / bpm; s.sec = beats * s.spb; s.rub = rub; s.ph = phrase; s.m = {k: Mix(s.sec, seed + i * 97, room, wet, loop, tail, tune) for i, k in enumerate(stems)}; s.rng = np.random.default_rng(seed + 5); s.st = stems[0]; s.loop = loop
    def t(s, b): return s.spb * (b - s.rub * s.ph / (2 * np.pi) * np.sin(2 * np.pi * b / s.ph) - .35 * s.rub * s.ph / (4 * np.pi) * np.sin(4 * np.pi * b / s.ph))  # 句の頭でゆるみ、中で進む
    def M(s, st): return s.m[st or s.st]
    def line(s, inst, L, at=0, vel=.5, k=0, st=None, leg=.9, arch=.25, g=1., len_=1., **kw):
        """旋律。句の山へ膨らみ、弱い拍の短い音は軽い。前の音に近ければ弓や息を継がずに繋ぐ"""
        if not L: return
        M = s.M(st); a, z = L[0][0], L[-1][0] + L[-1][1]; hi = max(p for *_, p in L); lo = min(p for *_, p in L); pv = None; ty = BANK[inst]['ty']
        for b, d, p in L:
            x = (b - a) / max(1e-6, z - a); v = vel * (1 - arch + arch * np.sin(np.pi * min(1, x * 1.15 + .08)) + .18 * (p - lo) / max(1, hi - lo) - (.10 if d <= 1 and b % 1 else 0)) * s.rng.normal(1, .05); v = float(np.clip(v, .04, 1)); t0, t1 = s.t(at + b), s.t(at + b + d * len_); lg = ty == 's' and pv is not None and abs(pv[1] - b) < .02 and abs(p - pv[0]) <= 7 and p != pv[0]
            M.note(inst, t0, t1 - t0, p + k, v, g, legato=lg and s.rng.random() < leg, glide=(p - pv[0]) if lg and abs(p - pv[0]) <= 4 and s.rng.random() < .5 else 0, swell=[(0, .72), (.45, 1), (1, .62)] if d * s.spb > 1.6 and ty == 's' else None, **kw); pv = (p, b + d)
    def held(s, notes, durs, maxd=9.):  # 同じ高さが続くところは弓を繋ぐ
        o = []
        for (b, d), p in zip(durs, notes):
            if o and o[-1][2] == p and abs(o[-1][0] + o[-1][1] - b) < .01 and (o[-1][1] + d) * s.spb < maxd: o[-1][1] += d
            else: o.append([b, d, p])
        return o
    def pad(s, C, at=0, vel=.35, st=None, insts=('vc', 'va', 'va', 'vn'), bass='cb', ranges=RNG4, g=1., sus=.3, shape=(.55, 1, .6), bg=1., thick=False, bassoct=0, prev=None):
        """弦の和音。声部ごとに歌わせ、時々遅れて解決させる（掛留）"""
        V = lead(C, ranges, prev); M = s.M(st); du = [(b, d) for b, d, *_ in C]; sh = list(zip((0, .5, 1), shape))
        for i, inst in enumerate(insts):
            H = s.held(V[i], du)
            for j in range(1, len(H)):
                if i and s.rng.random() < sus and H[j - 1][2] - H[j][2] in (1, 2) and H[j][1] >= 2: x = min(1., H[j][1] / 3); H[j - 1][1] += x; H[j][0] += x; H[j][1] -= x
            for b, d, p in H:
                v = float(np.clip(vel * s.rng.normal(1, .07), .03, 1)); t0, t1 = s.t(at + b), s.t(at + b + d); M.note(inst, t0 + s.rng.normal(0, .02), t1 - t0, p, v, g, swell=sh, atk=.34 - .22 * vel)
                if thick: M.note(inst, t0 + s.rng.normal(.01, .02), t1 - t0, p, v * .9, g * .7, swell=sh, atk=.3, det=s.rng.normal(0, 7))
        if bass: s.bass(C, at, vel, st, bass, g * bg, bassoct, shape)
        return tuple(v[-1] for v in V)
    def bass(s, C, at=0, vel=.4, st=None, inst='cb', g=1., oct=0, shape=(.7, 1, .7), lo=28):
        ps = []; p = None
        for *_, ba, pcs in C: q = [x for x in range(lo + oct * 12, lo + 15 + oct * 12) if x % 12 == ba]; p = min(q, key=lambda x: abs(x - (p or lo + 8 + oct * 12))); ps.append(p)
        for b, d, p in s.held(ps, [(b, d) for b, d, *_ in C]): t0, t1 = s.t(at + b), s.t(at + b + d); s.M(st).note(inst, t0, t1 - t0, p, vel, g, swell=list(zip((0, .5, 1), shape)), atk=.25 - .15 * vel)
    def choir(s, C, at=0, vel=.5, st=None, vow='a', parts='SATB', n=4, g=1., vows=None, port=.09, breath=.05, ranges=None):
        R = dict(S=(64, 79), A=(56, 70), T=(48, 64), B=(38, 54)); sel = [p for p in 'BTAS' if p in parts]; V = lead(C, ranges or [R[p] for p in sel]); L = C[-1][0] + C[-1][1]; b0 = C[0][0]; t0 = s.t(at + b0)
        for i, p in enumerate(sel):
            H = s.held(V[i], [(b, d) for b, d, *_ in C], 7.5); ln = [(s.t(at + b) - t0 + .3, (s.t(at + b + d) - s.t(at + b)) * .985, q, float(np.clip(vel * s.rng.normal(1, .06), .05, 1)), (vows[int(j) % len(vows)] if vows else vow)) for j, (b, d, q) in enumerate(H)]
            s.M(st).put('choirF' if p in 'SA' else 'choirM', voice(s.rng, ln, s.t(at + L) - t0 + .4, 'F' if p in 'SA' else 'M', n, vow, port=port, breath=breath), t0 - .3, g * {'S': .8, 'A': .8, 'T': 1.1, 'B': 1.35}[p])
    def sing(s, L, at=0, vel=.5, st=None, sex='F', n=1, vow='a', k=0, g=1., bus=None, breath=.08, vib=(5.3, 40), port=.11, vows=None):
        t0 = s.t(at + L[0][0]); ln = [(s.t(at + b) - t0 + .3, (s.t(at + b + d) - s.t(at + b)) * .985, p + k, vel * (.8 + .2 * np.sin(np.pi * (j + 1) / (len(L) + 1))), vows[j % len(vows)] if vows else vow) for j, (b, d, p) in enumerate(L)]; s.M(st).put(bus or ('solo' if n == 1 else 'choirF' if sex == 'F' else 'choirM'), voice(s.rng, ln, s.t(at + L[-1][0] + L[-1][1]) - t0 + .4, sex, n, vow, vib=vib, breath=breath, port=port), t0 - .3, g)
    def ost(s, inst, C, pat, step=.5, at=0, vel=.5, st=None, lo=36, g=1., acc=None, dur=None):
        """刻み。pat は和音の中の番号（0=低音,1=次の構成音…,-1=1オクターブ下,'-'=休み）"""
        for b, d, r, ba, pcs in C:
            base = min(x for x in range(lo, lo + 12) if x % 12 == ba); up = sorted({(x - ba) % 12 for x in pcs}); T = [base] + [base + 12 * o + u for o in (0, 1) for u in up if (o or u)]
            for j in range(int(round(d / step))):
                n = int(round((b + j * step) / step)); q = pat[n % len(pat)]
                if q == '-': continue
                p = T[q % len(T)] if q >= 0 else base - 12; s.M(st).note(inst, s.t(at + b + j * step), (dur or step * .9) * s.spb, p, float(np.clip(vel * (acc[n % len(acc)] if acc else 1.) * s.rng.normal(1, .07), .04, 1)), g)
    def arp(s, inst, C, step=.5, at=0, vel=.4, st=None, lo=48, n=6, g=1., order='up', skip=.1, dur=None):
        for b, d, r, ba, pcs in C:
            T = [[p for p in range(lo - 7, lo + 5) if p % 12 == ba][0]] + [p for p in range(lo, lo + 30) if p % 12 in pcs][:n]; sq = T if order == 'up' else T + T[-2:0:-1]
            for j in range(int(round(d / step))):
                if s.rng.random() > skip: s.M(st).note(inst, s.t(at + b + j * step) + s.rng.normal(0, .012), dur or 2.5, sq[j % len(sq)], float(np.clip(vel * (1.15 if j == 0 else .8 + .25 * np.sin(j)) * s.rng.normal(1, .08), .04, 1)), g, rel=.8)
    def drum(s, inst, pat, bars=1, at=0, step=.5, vel=.8, st=None, g=1., p=0, pan=0., cut=None):  # 'X'強 'x'中 'o'弱 '.'休み
        pat = pat.replace(' ', '')
        for i in range(len(pat) * bars):
            c = pat[i % len(pat)]
            if c in 'Xxo': s.M(st).hit(inst, s.t(at + i * step), float(np.clip(vel * {'X': 1, 'x': .72, 'o': .42}[c] * s.rng.normal(1, .06), .05, 1)), g, p, pan, cut=cut)
    def hit(s, inst, at, vel=.7, g=1., st=None, **k): s.M(st).hit(inst, s.t(at), vel, g, **k)
    def bell(s, p, at, g=1., st=None, hard=.6, sec=11., t60=12.): s.M(st).put('bell', bell(s.rng, 440 * 2 ** ((p - 69) / 12), sec, hard, t60), s.t(at), g * .5)
    def wp(s, p, at, beats, g=1., st=None): s.M(st).put('fx', waterphone(s.rng, 440 * 2 ** ((p - 69) / 12), beats * s.spb), s.t(at), g * .35)
    def tex(s, inst, at, vel=.5, g=1., st=None, rev=False, p=0, pan=0., maxs=9.):  # 弓で擦った金属などの録音を音色として置く
        S = BANK[inst]['s']; x = np.array(smp(S[s.rng.integers(len(S))]['f'])); x = herm(x, np.arange(int((len(x) - 6) / 2 ** (p / 12))) * 2 ** (p / 12)) if p else x; x = x[:int(maxs * SR)]; x = x[::-1] if rev else x; n = len(x); f = min(n // 3, SR); x = x * np.minimum(1, np.minimum(np.arange(n) / (f if rev else 400), (n - np.arange(n)) / f))[:, None]; s.M(st).put('fx', x * (.042 * vel * g / (np.sqrt((x ** 2).mean()) + 1e-5)), s.t(at) - (n / SR if rev else 0), 1., pan)
    def out(s, target=None, **kw): return {k: master(m.render(), **{**dict(target=-18), **(target or {}).get(k, {}), **kw}) if s.loop else finish(m.render(), (target or {}).get(k, {}).get('target', -16)) for k, m in s.m.items()}
def finish(x, target):  # 終わりのある曲
    y = sosfilt(butter(2, 30, 'high', fs=SR, output='sos'), x, axis=0); y *= 10 ** ((target - lufs(y)) / 20); pk = np.abs(y).max(); y = np.tanh(y / .84 * 1.) * .84 if pk > .84 else y; n = int(.6 * SR); y[-n:] *= np.linspace(1, 0, n)[:, None]; return y.astype(np.float32)
