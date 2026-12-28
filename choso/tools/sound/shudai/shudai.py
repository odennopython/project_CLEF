"""主題の五つの案（docs/69）。一つの節を、本編・題名・道中・強敵 の四つに編み直す。 python shudai.py A hon|dai|michi|ikusa …  → out/A_hon.mp3
仕組みはゼルダ（BotW）に倣う：主役はピアノ、音の間を空ける、道中は節のかけらだけを間を置いて鳴らす。節・和音・編曲は全部ここで書いた物"""
import sys, os, subprocess, numpy as np
from score import *
import orch, score
_s = {}
def smp9(f):  # 圧縮して残してある物も読む
    if f not in _s:
        if len(_s) > 220: _s.pop(next(iter(_s)))
        a = np.load(f'{orch.W}/bank/{f}', mmap_mode='r', allow_pickle=False); _s[f] = a if isinstance(a, np.ndarray) else nobasu(a)
    return _s[f]
def nobasu(z): a = z[z.files[0]]; return a.astype(np.float32) * float(z['g']) / 32767. if a.dtype.kind == 'i' else a
orch.smp = score.smp = smp9
SEAT.update(pno=(-.08, .28), pnoL=(-.02, .34), zith=(.3, .3), kal=(.35, .4), reca=(-.2, .3), rect=(-.2, .3), recb=(-.2, .35), glk=(.4, .6), vibow=(.5, .7), harp2=(-.5, .45), choirF=(-.1, .8), choirM=(.1, .85), solo=(.05, .45), taiko=(0, .7), chime=(.3, .7), psal=(.35, .5))
def J(*a): return ' '.join(a)
T = {
 # 引き潮：D 短調。上がって、届かずに引く
 'A': dict(na='引き潮', bpm=74, bt=4, room='hall', wet=.5, lead='sv', lead2='vn',
  A='D5:1.5 E5:.5 A5:2 | G5:1 F5:.5 E5:.5 C5:2 | D5:1.5 E5:.5 G5:1 F5:1 | E5:4 | D5:1.5 E5:.5 A5:2 | C6:1 A5:.5 G5:.5 A5:2 | Bb5:1 A5:1 F5:1 G5:1 | A5:4',
  Ac='Dm:4 F/C:2 C:2 Bbmaj7:4 Am7:4 Dm:4 F/A:4 Bb:2 C:2 Asus4:2 A:2',
  B='F5:1 G5:1 C6:2 | Bb5:.5 A5:.5 G5:1 D5:2 | E5:1 F5:1 Bb5:1.5 A5:.5 | A5:4 | D6:1.5 C6:.5 A5:2 | G5:1 A5:1 F5:1 E5:1 | D5:2 C5:1 E5:1 | D5:4',
  Bc='F:4 Gm7:4 C7/E:4 F:4 Dm/F:4 Gm7:2 C:2 Bbmaj7:2 C:2 Dm:4',
  ctr='F4:2 D4:2 | A4:2 G4:2 | D4:2 F4:2 | C4:3 G3:1 | F4:2 D4:2 | C4:2 F4:2 | D4:2 G4:2 | D4:2 C#4:2', arp=[0, 2, 4, 3, 5, 4, 3, 4], ost=[0, 3, 2, 3, 4, 3, 2, 3]),
 # 沈んだ国：E 短調、三拍子。子守唄のように揺れる
 'B': dict(na='沈んだ国', bpm=88, bt=3, room='hall', wet=.6, lead='fl', lead2='vn',
  A='B4:1 E5:1.5 F#5:.5 | G5:2 F#5:1 | D5:1 E5:1 B4:1 | A4:3 | B4:1 E5:1.5 F#5:.5 | A5:2 G5:1 | F#5:1 D5:1 E5:1 | E5:3',
  Ac='Em:3 Cmaj7:3 G:3 D:3 Em:3 Am7:3 Bm7:3 Em:3',
  B='G5:1.5 A5:.5 B5:1 | A5:2 F#5:1 | G5:1.5 F#5:.5 E5:1 | D5:3 | E5:1 F#5:1 G5:1 | A5:1 B5:1 D6:1 | B5:2 F#5:1 | E5:3',
  Bc='C:3 D:3 Em:3 G/B:3 C:3 D:3 Bm:3 Em:3',
  ctr='G4:2 F#4:1 | E4:3 | D4:2 G4:1 | F#4:3 | G4:2 E4:1 | C4:2 E4:1 | D4:2 F#4:1 | G4:3', arp=[0, 2, 3, 4, 3, 2], ost=[0, 2, 3, 2, 4, 2]),
 # 空の鎖：D。登っていく、見晴らしの曲
 'C': dict(na='空の鎖', bpm=96, bt=4, room='hall', wet=.5, lead='ob', lead2='hn',
  A='A4:1 D5:1 E5:.5 A5:1.5 | G5:1 F#5:1 E5:2 | D5:1 E5:.5 F#5:1.5 A5:1 | E5:4 | A4:1 D5:1 E5:.5 A5:1.5 | B5:1 A5:1 F#5:2 | G5:1 A5:1 D5:1 E5:1 | D5:4',
  Ac='Dadd9:4 C:4 Gmaj7:4 Asus4:2 A:2 D:4 Bm7:4 G:2 A:2 D:4',
  B='F#5:1.5 G5:.5 A5:1 D6:1 | C6:1 B5:.5 A5:.5 G5:2 | E5:1.5 F#5:.5 G5:1 C6:1 | B5:2 A5:2 | D6:1.5 C6:.5 A5:2 | G5:1 A5:1 E5:2 | F#5:1 E5:1 B4:1 D5:1 | D5:4',
  Bc='G:2 D/F#:2 C:4 Am7:4 Em7:2 A:2 D/F#:4 C:4 G:2 A:2 D:4',
  ctr='F#4:2 E4:2 | E4:2 G4:2 | B4:2 A4:2 | A4:2 C#5:2 | F#4:2 A4:2 | D4:2 F#4:2 | B3:2 E4:2 | F#4:4', arp=[0, 2, 3, 4, 2, 3, 5, 3], ost=[0, 2, 3, 0, 2, 3, 0, 3]),
 # 名を呼ぶ：F 短調。鐘の動機（5 ♭6 2 1）から。弔いの曲
 'D': dict(na='名を呼ぶ', bpm=60, bt=4, room='nave', wet=.42, lead='vc', lead2='choir',
  A='C5:2 Db5:.5 G4:1.5 | F4:4 | C5:2 Db5:.5 F5:1.5 | Eb5:4 | Ab5:2 G5:.5 C5:1.5 | Db5:2 Eb5:1 C5:1 | Bb4:1 C5:1 Ab4:1 G4:1 | F4:4',
  Ac='Fm:2 C/E:2 Fm:4 Dbmaj7:4 Ab/C:4 Fm:2 Cm:2 Bbm7:4 Db:2 C:2 Fm:4',
  B='F4:1.5 E4:.5 Bb4:1 C5:1 | F5:3 Eb5:1 | C5:2 Ab4:1 Bb4:1 | C5:4 | Db5:1.5 C5:.5 Ab5:2 | G5:1 F5:1 Eb5:1 C5:1 | Db5:2 G4:1 C5:1 | F5:4',
  Bc='Fm:2 C7:2 Db:4 Ab:2 Bbm:2 C:4 Bbm7:4 Eb:2 Ab/C:2 Bbm:2 C7:2 F:4',
  ctr='Ab3:2 G3:2 | Ab3:4 | F3:2 Ab3:2 | C4:2 Ab3:2 | C4:2 Eb4:2 | F3:2 Ab3:2 | F3:2 E3:2 | F3:4', arp=[0, 2, 3, 4, 3, 2, 3, 2], ost=[0, 0, 2, 0, 3, 0, 2, 0]),
 # 鐘の浜：A、都節と律を行き来する。撥弦と太鼓
 'E': dict(na='鐘の浜', bpm=92, bt=4, room='forge', wet=.4, lead='rect', lead2='sv',
  A='E5:1.5 D5:.5 A4:2 | Bb4:1 A4:.5 G4:.5 A4:2 | D5:1 E5:.5 G5:.5 A5:2 | G5:.5 E5:.5 D5:1 E5:2 | A5:1.5 Bb5:.5 A5:1 E5:1 | G5:1 E5:.5 D5:.5 E5:2 | D5:1 Bb4:1 A4:1 G4:1 | A4:4',
  Ac='A5:4 Gm:2 A5:2 Dsus4:4 A5:4 Bbmaj7:4 Em7:2 A5:2 Gm:2 Gm/Bb:2 A5:4',
  B='D5:1.5 E5:.5 A5:2 | B5:1 A5:.5 F#5:.5 E5:2 | D5:1 E5:1 F#5:1 A5:1 | E5:4 | A5:1.5 B5:.5 D6:2 | B5:1 A5:1 F#5:1 E5:1 | D5:1 E5:.5 D5:.5 Bb4:2 | A4:4',
  Bc='D5:4 Bm7:2 E5:2 Gmaj7:4 A5:4 D/F#:4 Bm7:2 E5:2 Gm/Bb:4 A5:4',
  ctr='A3:2 E4:2 | D4:2 E4:2 | A3:2 D4:2 | E4:4 | D4:4 | B3:2 E4:2 | Bb3:2 D4:2 | E4:4', arp=[0, 2, 3, 2, 4, 3, 2, 3], ost=[0, 2, 0, 3, 0, 2, 4, 3]),
}
def sukasu(C): return [(b, d, r, ba, [x for x in p if x != r] if (r + 11) % 12 in p and len(p) > 3 else p) for b, d, r, ba, p in C]
class K(Piece):
    def pad(s, C, *a, **k): return super().pad(sukasu(C), *a, **k)
    def choir(s, C, *a, **k): return super().choir(sukasu(C), *a, **k)
    def __init__(s, k, beats, bpm=None, room=None, wet=None, seed=7, rub=.035):
        s.d = d = T[k]; s.k = k; s.bt = d['bt']; super().__init__(beats, bpm or d['bpm'], seed, room or d['room'], wet or d['wet'], False, rub, d['bt'] * 4, ('a',), 8.); s.A, s.LA = mel(d['A']); s.Ac = chd(d['Ac'])[0]; s.B, s.LB = mel(d['B']); s.Bc = chd(d['Bc'])[0]; s.ctr = mel(d['ctr'])[0]
        for L, n in ((s.A, 'A'), (s.B, 'B')): pass
        assert abs(s.LA - chd(d['Ac'])[1]) < .01 and abs(s.LB - chd(d['Bc'])[1]) < .01 and abs(mel(d['ctr'])[1] - s.LA) < .01, k
    def p(s, t, d, p, v, g=1., rel=1.2): s.M(None).note('pno', s.t(t), d * s.spb, p, float(np.clip(v * s.rng.normal(1, .06), .04, 1)), g, rel=rel)
    def deg(s, c, lo): b, d, r, ba, pcs = c; base = min(x for x in range(lo, lo + 12) if x % 12 == ba); up = sorted({(x - ba) % 12 for x in pcs}); return [base] + [base + 12 * o + u for o in (0, 1, 2) for u in up if (o or u) and not (u == 0 and 11 in up)]
    def arp9(s, C, at, step, pat, lo=36, v=.34, ped=True, inst=None, thin=0., top=99):
        """左手の分散。和音の間はペダルで伸ばす。拍の頭をわずかに重く"""
        for c in C:
            b, d = c[0], c[1]; D = s.deg(c, lo)
            for j in range(int(round(d / step))):
                if j and s.rng.random() < thin: continue
                i = pat[int(round((b + j * step) / step)) % len(pat)] if d >= len(pat) * step - .01 or j else 0; i = 0 if j == 0 else i; q = min(D[min(i, len(D) - 1)], top); vv = v * (1.12 if j == 0 else .78 + .12 * ((j * step) % 1 == 0)); rest = (d - j * step) if ped else step
                if inst: s.M(None).note(inst, s.t(at + b + j * step), rest * s.spb, q, float(np.clip(vv, .04, 1)), 1., rel=.8)
                else: s.p(at + b + j * step, rest, q, vv)
    def uta(s, L, at, v, k=0, octv=False, rel=1.6):  # ピアノの歌：句の山へ強く、長い音は深く
        n = len(L); hi = max(x[2] for x in L); lo = min(x[2] for x in L)
        for i, (b, d, p) in enumerate(L):
            w = v * (.82 + .26 * (p - lo) / max(1, hi - lo) + .08 * (d >= 1.5) - .08 * (b % 1 != 0)); s.p(at + b, d * 1.02, p + k, w, rel=rel)
            if octv: s.p(at + b + .012, d, p + k - 12, w * .72, rel=rel)
    def awa(s, L, C, at, k, v, every=1):  # 節の下に付ける和音の音（三度か六度）
        for b, d, p in L:
            if d < 1: continue
            c = next((c for c in C if c[0] <= b < c[0] + c[1] - .01), None); q = [x for x in range(p - 10, p - 2) if x % 12 in c[4]] if c else []
            if q: s.p(at + b + .006, d, q[-1] + k, v)
def balance(M, tgt):
    """耳の代わり：族ごとの音量を、鳴っている所の RMS で合わせる（dB、ピアノ基準）"""
    r = {}
    for k, x in M.bus.items():
        e = np.sqrt((x[:len(x) // 2400 * 2400].reshape(-1, 2400, 2) ** 2).mean((1, 2))); a = e[e > e.max() * .12]; r[k] = 20 * np.log10(np.sqrt((a ** 2).mean()) + 1e-9) if len(a) else -99
    for k in M.bus: M.gain[k] = 10 ** ((tgt.get(k, -8) - r[k] - 24) / 20)
def enka(s):
    if not getattr(s, 'env', None): return
    M = s.M(None); E = sorted(s.env); x = np.interp(np.arange(M.T) / SR, [s.t(b) for b, _ in E], [g for _, g in E]).astype(np.float32)[:, None]
    for k in M.bus: M.bus[k] *= x
# 本編の組み立て：案ごとに違う。(節, 歌う楽器, 伴奏, 弦の強さ, 添える物, 音量)。間に B（息）を挟む
PLAN = {
 'A': [('A', ['sv'], 'mabara', 0, '', .40), ('B', ['pno'], 'nami', .22, 'vc', .56), 'B', ('A', ['vn', 'pno8', 'hn-'], 'kizami', .50, 'ctr bd', .92), ('B', ['vn', 'sv', 'pno8', 'hn-'], 'kizami', .62, 'bd', 1.12), 'E'],
 'B': [('A', ['fl'], 'yure', 0, '', .42), ('B', ['fl', 'ob6'], 'yure', .20, '', .55), ('A', ['vn', 'pno'], 'yure', .38, 'ctr', .78), ('B', ['vn', 'fl+', 'pno'], 'yure', .52, 'ctr', 1.0), 'B', ('A2', ['pno'], 'mabara', 0, '', .40), 'E'],
 'C': ['I', ('A', ['ob'], 'mitsu', .16, '', .50), ('B', ['hn-', 'vc'], 'mitsu', .34, '', .72), 'B', ('A', ['vn', 'hn-', 'pno8'], 'mitsu', .52, 'ctr bd', .98), ('B', ['vn', 'fl+', 'hn-', 'pno8'], 'mitsu', .64, 'bd', 1.15), 'E'],
 'D': [('A', ['pno'], 'kane', 0, 'bell', .40), ('A', ['vc'], 'kane', .18, 'choir', .56), 'B', ('B', ['cho', 'vn'], 'kane', .46, 'vc choir bell', 1.0), ('A2', ['vc', 'pno'], 'mabara', .14, '', .42), 'E'],
 'E': ['I', ('A', ['rect'], 'tsuma', 0, '', .46), ('B', ['rect', 'sv'], 'tsuma', .22, 'vc', .62), 'B', ('A', ['sv', 'vn', 'zith'], 'kizami', .44, 'ctr taiko', .96), ('B', ['vn', 'sv', 'hn-'], 'kizami', .58, 'taiko', 1.12), 'E'],
}
def hon(k):
    """本編：独りで始まり、広がり、息を継いで、全員になり、引く"""
    d = T[k]; bt = d['bt']; n = 8 * bt; P = PLAN[k]; tot = sum({'B': bt, 'I': 4 * bt, 'E': 5 * bt}[p] if isinstance(p, str) else n if p[0] != 'A2' else 4 * bt for p in P) + 2; s = K(k, tot + bt); M = s.M(None); t = 1.; env = [(0, .4)]
    for i, p in enumerate(P):
        if p == 'I': # 前奏：伴奏だけが先に始まる
            C = [(0, 2 * bt, *s.Ac[0][2:]), (2 * bt, 2 * bt, *s.Ac[1][2:])] if k == 'C' else [(j * bt, bt, *s.Ac[0][2:]) for j in range(4)]; env += [(t, .30), (t + 4 * bt, .44)]; ban(s, C, t, 'mitsu' if k == 'C' else 'tsuma', .3); k == 'E' and s.uta([(x[0], x[1] * 1.5, x[2] - 12) for x in s.A if x[0] < bt], t, .3); t += 4 * bt; continue
        if p == 'B': # 息：前の響きだけを残し、次へ膨らむ
            g = P[i + 1][-1]; env += [(t - .01, env[-1][1] * .8), (t + bt * .5, env[-1][1] * .55), (t + bt, g)]; g > .7 and M.hit('cym_cresc', s.t(t + bt) - 2.6, .5, .5, cut=3.2); s.p(t, bt, s.deg(s.Bc[-1], 36)[0] , .24); t += bt; continue
        if p == 'E': # 終わり：動機だけが残る
            env += [(t, .36), (t + 5 * bt, .30)]; L = [x for x in s.A if x[0] < bt]; s.uta([(x[0] * 1.2, x[1] * 1.5, x[2]) for x in L], t + .5, .34, rel=3.); q = t + .5 + bt * 1.2 + .8; z = s.Bc[-1] if k in 'ABDE' and k != 'B' else s.Ac[-1]; D = s.deg(z, 36); s.p(q, 7, D[0], .28, rel=3.); s.p(q + .06, 7, D[2], .2, rel=3.); s.p(q + 1, 6, D[4], .22, rel=3.); continue
        nm, U, st, pv, ex, g = p; L, C = (s.B, s.Bc) if nm == 'B' else (s.A, s.Ac); z = 4 * bt if nm == 'A2' else n; L = [x for x in L if x[0] < z]; C = [c for c in C if c[0] < z]; ln = z
        for j in range(4 if ln == n else 2): u = t + j * 2 * bt; env += [(u, g * (.80 + .07 * j)), (u + bt * 1.1, g * (.95 + .05 * j)), (u + bt * 1.9, g * (.84 + .06 * j))]  # 二小節ごとに、寄せて引く
        ban(s, C, t, st, .30 + .2 * g); q = max(x[2] for x in L)
        for u in U:
            b = u.rstrip('8-+6'); v = .42 + .34 * g
            if u in ('pno', 'pno8'): s.uta(L, t, v * .92, 0, octv=u[-1] == '8')
            elif u == 'cho': s.sing(L, t, .62, sex='F', n=8, vow='o', bus='choirF')
            elif u == 'zith': [M.note('zith', s.t(t + x[0]), x[1] * s.spb, x[2] - (12 if x[2] > 83 else 0), v, 1., rel=1.) for x in L]
            elif u[-1] == '6': s.line(b, [(x[0], x[1], max([y for y in range(x[2] - 9, x[2] - 2) if y % 12 in next(c for c in C if c[0] <= x[0] < c[0] + c[1])[4]] or [x[2] - 5])) for x in L if x[1] >= 1], t, v * .7, leg=.95)
            else: s.line(b, L, t, v, k=-12 if u[-1] == '-' or b in ('vc', 'cl') else 12 if u[-1] == '+' and q <= 84 else 0, leg=.95, arch=.35)
        if pv: s.pad(C, t, pv, thick=pv > .4, shape=(.6, 1, .65), bass='cb' if pv > .3 else None)
        if 'ctr' in ex: s.line('vc', s.ctr if nm != 'B' else _ten(C, 55), t, .5, leg=1.)
        elif 'vc' in ex: s.line('vc', _ten(C, 52), t, .42, leg=1.)
        if 'choir' in ex: s.choir(C, t, .34 + .2 * g, vow='o' if g < .7 else 'a', parts='TB' if g < .7 else 'ATB', n=5)
        if 'bell' in ex: [s.bell(q9 % 12 + 48, t + b9, .5, hard=.3) for b9, q9 in ((0, C[0][3]), (4 * bt, next(c for c in C if c[0] >= 4 * bt)[3]))]
        if 'bd' in ex: [M.hit('bd', s.t(t + j * bt), .30 + .02 * j, 1.) for j in range(0, 8, 2)]
        if 'taiko' in ex: [s.drum('taiko', ('X..x..x.' if j % 4 < 3 else 'X..x.xXx') if g < 1 else ('X..x.xx.' if j % 2 == 0 else 'X.xx.xXx'), 1, t + j * bt, .5, .55 + .15 * (g > 1)) for j in range(8)]
        t += ln
    balance(M, dict(pno=0, pnoL=-8, sv=-2, fl=-2, ob=-3, cl=-6, vc=-5, rect=-2, vn=-3.5, va=-9, cb=-8, hn=-6, choirF=-3, choirM=-9, perc=-9, zith=-6, taiko=-6, harp2=-7, bell=-14)); s.env = env; return s
def ban(s, C, at, st, v):
    """伴奏の型。どれも、和音が替わる頭にだけ重みを置く"""
    N = lambda t, d, p, v, i='pno': s.M(None).note(i, s.t(at + t), d * s.spb, p, float(np.clip(v * s.rng.normal(1, .07), .04, 1)), 1., rel=1.6 if i == 'pno' else 1., bus='pnoL' if i == 'pno' else None)
    for c in C:
        b, d = c[0], c[1]; D = s.deg(c, 36 if st != 'tsuma' else 45); D += [D[-1] + 12] * 4
        if st == 'mabara': [N(b + x, d - x, D[i], v * w) for x, i, w in ((0, 0, 1), (.5, 2, .7), (1.5, 4, .62), (2.5, 3, .5)) if x < d]          # まばら：四つだけ
        elif st == 'nami': [N(b + x, d - x, D[i], v * w) for x, i, w in ((0, 0, 1), (.5, 2, .7), (1, 3, .66), (1.5, 4, .72), (2, 5, .78), (2.5, 4, .6), (3, 3, .54)) if x < d]  # 波：上がって戻る
        elif st == 'yure': N(b, d, D[0], v, 'harp2'); [N(b + x, d - x, D[i], v * w, 'harp2') for x, i, w in ((1, 2, .6), (1, 3, .55), (2, 3, .55), (2, 4, .5)) if x < d]; v > .42 and N(b, d, D[0], v * .8)   # 三拍子の揺れ
        elif st == 'mitsu': [N(b + j * .5, min(2, d - j * .5), D[i], v * (1. if j % 8 in (0, 3, 6) else .58)) for j, i in ((j, [0, 2, 3, 4, 2, 3, 5, 3][j % 8]) for j in range(int(d * 2)))]  # 3+3+2
        elif st == 'kane': N(b, d, D[0], v); d >= 2 and N(b + 1, d - 1, D[2], v * .55); d >= 4 and (N(b + 2, d - 2, D[3], v * .6), N(b + 2, d - 2, D[4], v * .5))   # 鐘のように、間を置いて
        elif st == 'tsuma': [N(b + x, .9, D[i], v * w * 1.3, 'zith') for x, i, w in ((0, 0, 1), (.75, 2, .6), (1.5, 3, .8), (2, 2, .5), (3, 4, .7), (3.5, 3, .5)) if x < d]   # 爪弾き
        elif st == 'kizami': [N(b + j * .5, min(1.5, d - j * .5), D[i], v * (1.15 if j == 0 else .9 if j % 4 == 0 else .6)) for j, i in ((j, [0, 3, 2, 3, 4, 3, 2, 3][j % 8]) for j in range(int(d * 2)))]; N(b, d, D[0] - 12, v * .9) if D[0] >= 33 else None
def _ten(C, mid):  # 和音の中を近い音だけで動く内声
    o = []; p = mid
    for b, d, r, ba, pcs in C: p = min([x for x in range(mid - 7, mid + 9) if x % 12 in pcs], key=lambda x: (abs(x - p), x)); o.append((b, d, p))
    r = []
    for b, d, p in o:
        if r and r[-1][2] == p: r[-1] = (r[-1][0], r[-1][1] + d, p)
        else: r.append((b, d, p))
    return r
def dai(k):
    """題名：ピアノ一台。節の前半だけ。音と音の間に、鳴り終わるまでの間を置く"""
    d = T[k]; bt = d['bt']; s = K(k, 11 * bt + 6, bpm=d['bpm'] * .66, wet=.75, rub=.06); L = [x for x in s.A if x[0] < 4 * bt]; g = lambda b: b * 1.25 + bt * (b // bt) * .0; C = [c for c in s.Ac if c[0] < 4 * bt]
    s.uta([(g(x[0]), x[1] * 1.7, x[2]) for x in L], 1, .4, rel=3.); E = [x for x in s.A if x[0] >= 7 * bt - .01] if k not in 'A' else s.B[-3:]; z = E[0][0]; s.uta([(x[0] - z, x[1] * 2, x[2]) for x in E], 1 + g(4 * bt) + bt * .8, .32, rel=4.)
    for c in C + [s.Ac[-1] if k != 'A' else s.Bc[-1]]:
        b = g(c[0]) if c in C else g(4 * bt) + bt * .8 + (E[-1][0] - z); D = s.deg(c, 34); s.p(1 + b, 6, D[0], .26, rel=3.); s.p(1 + b + .5, 5, D[2], .17, rel=3.); c[1] >= 2 and s.p(1 + b + 1, 4, D[4], .14, rel=3.)
    s.pad([(g(c[0]), c[1] * 1.25, *c[2:]) for c in C], 1, .13, insts=('va', 'va', 'vn'), ranges=[(53, 65), (57, 69), (62, 74)], bass=None, shape=(.2, 1, .3)); balance(s.M(None), dict(pno=0, va=-15, vn=-16)); return s
def kakera(k):
    """道中で鳴らす、節のかけら（四つ）。どれも3〜8音で終わり、同じ物は続けて出さない"""
    d = T[k]; bt = d['bt']; A, B = mel(d['A'])[0], mel(d['B'])[0]; C, D = chd(d['Ac'])[0], chd(d['Bc'])[0]
    def cut(L, a, z, H): return [(x[0] - a, x[1], x[2]) for x in L if a <= x[0] < z], next(c for c in H if c[0] <= a < c[0] + c[1])
    return [cut(A, 0, bt, C), cut(A, 2 * bt, 3 * bt, C), cut(B, 4 * bt, 5 * bt, D), cut(A, 6 * bt, 7 * bt, C)]
def michi(k):
    """道中：間を空けて、かけらだけ。長い音の後は黙る"""
    d = T[k]; sp = 60 / (d['bpm'] * .7); s = K(k, int(46 / sp), bpm=d['bpm'] * .7, wet=.8, rub=.0); t = 1.
    for i, (L, c) in enumerate(kakera(k)):
        s.uta([(x[0] * 1.15, x[1] * 2, x[2] + (12 if i == 2 and max(y[2] for y in L) < 80 else 0)) for x in L], t, .3 - .03 * (i % 2), rel=4.); D = s.deg(c, 41); s.p(t + (0 if i % 2 else 1.5), 6, D[0], .2, rel=4.); s.p(t + (.7 if i % 2 else 2.2), 6, D[3], .15, rel=4.); t += L[-1][0] * 1.15 + 9. / sp
    balance(s.M(None), dict(pno=0)); return s
def kakera8(k, i):
    """ゲームの中で一つずつ鳴らす、八つのかけら"""
    d = T[k]; bt = d['bt']; A, B = mel(d['A'])[0], mel(d['B'])[0]; C, D = chd(d['Ac'])[0], chd(d['Bc'])[0]; L0, H, m, oc = [(A, C, 0, 0), (A, C, 2, 0), (B, D, 0, 0), (A, C, 6, 0), (B, D, 4, -12 if k in 'AC' else 0), (A, C, 4, 12 if k == 'D' else 0), (B, D, 6, 0), (A, C, 0, -12 if k != 'D' else 12)][i]
    a, z = m * bt, (m + (2 if i in (3, 6) else 1)) * bt; L = [(x[0] - a, x[1], x[2] + oc) for x in L0 if a <= x[0] < z]; c = next(c for c in H if c[0] <= a < c[0] + c[1]); s = K(k, int(L[-1][0] * 1.15 + 6), bpm=d['bpm'] * .7, wet=.8, rub=0, seed=30 + i)
    s.uta([(x[0] * 1.15, x[1] * 2, x[2]) for x in L], .1, .3, rel=4.); q = s.deg(c, 41); u = 0 if i % 2 else 1.5; s.p(.1 + u, 6, q[0], .2, rel=4.); s.p(.1 + u + .7, 6, q[3], .15, rel=4.); i in (2, 5) and s.p(.1 + u + 1.4, 5, q[4], .13, rel=4.); balance(s.M(None), dict(pno=0)); return s
def ikusa(k):
    """強敵：同じ節を、刻みの上で短く鳴らす。輪になる"""
    d = T[k]; bt = d['bt']; n = 8 * bt; f = {'A': 1.62, 'B': 1.7, 'C': 1.4, 'D': 2.1, 'E': 1.42}[k]; s = K(k, 2 * bt + 2 * n, bpm=d['bpm'] * f, room='forge', wet=.34, rub=0.); t0 = 2 * bt; Ac, Bc = s.Ac, s.Bc; pt = [-1, 0, 0, 2, 0, 0, 2, 0] if bt == 4 else [-1, 0, 2, 0, 0, 2]; ac = [1.2, .6, .7, 1, .6, .7, 1, .6] if bt == 4 else [1.2, .6, .8, 1., .6, .8]
    s.ost('vc_sp', [(0, 2 * bt, *Ac[0][2:])], pt, .5, 0, .6, lo=36, acc=ac)
    for C, a, L in ((Ac, t0, s.A), (Bc, t0 + n, s.B)):
        hi = a > t0; s.ost('vc_sp', C, pt, .5, a, .68, lo=36, acc=ac); s.ost('va_sp', C, [2, 3, 2, 4, 2, 3, 4, 3] if bt == 4 else [2, 3, 4, 2, 3, 4], .5, a, .5, lo=48, acc=ac); s.bass(C, a, .6); s.line('hn', L, a, .8, k=-12, leg=.8); s.line('tb', _ten(C, 50), a, .6, leg=.8); s.line('vn', L, a, .8 if hi else .6, leg=.8); hi and s.pad(C, a, .6, insts=('va', 'va', 'vn'), ranges=RNG4[1:], bass=None, thick=True)
        s.arp9(C, a, .5, d['ost'], 36, .62, ped=False)
        for i in range(8): s.drum('taiko', ('X..x..x.' if i % 4 < 3 else 'X.xx.xXx') if bt == 4 else ('X..x.o' if i % 4 < 3 else 'X.xXxx'), 1, a + i * bt, .5, .78 if hi else .66)
        s.M(None).hit('crash' if hi else 'gong', s.t(a), .5, .8)
    s.drum('taiko', 'X...x...X..x.xXX' if bt == 4 else 'X..x..X.xXXX', 1, 0, .5, .7); balance(s.M(None), dict(pno=-4, vc=-3, va=-5, vn=-2, hn=-1, tb=-6, cb=-6, perc=-4)); return s
if __name__ == '__main__':
    os.makedirs('out', exist_ok=True); k = sys.argv[1]
    for n in sys.argv[2:]:
        s = kakera8(k, int(n[1])) if n[0] == 'f' else dict(hon=hon, dai=dai, michi=michi, ikusa=ikusa)[n](k); M = s.M(None); M.loop = False; enka(s); y = finish(M.render(), dict(hon=-17, dai=-21, michi=-23, ikusa=-15).get(n, -23)); q = len(y); e = np.sqrt(uniform_filter1d((y ** 2).mean(1), 4800)); z = np.nonzero(e > 1e-3)[0][-1] + SR if len(e) else q; y = y[:min(q, z)]; f = min(len(y) // 4, int(2.5 * SR)); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
        w = f'out/{k}_{n}'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', w + '.mp3'], input=y.astype(np.float32).tobytes(), check=True); np.save(w + '.npy', y[::8].mean(1).astype(np.float16)); print(k, n, round(len(y) / SR, 1), '秒 頭', round(float(np.abs(y).max()), 2), 'LUFS', round(float(lufs(y)), 1), {b: round(20 * np.log10(g), 1) for b, g in M.gain.items()}, flush=True)
