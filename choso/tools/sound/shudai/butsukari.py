"""譜面の点検：同時に鳴る音の、短二度・短九度・長七度（下が根でない時）が 0.45秒より長く重なる所を数える。音は作らない"""
import sys, shudai as Z, orch, numpy as np
L = []
def note(s, inst, t, dur, p, vel=.5, g=1., bus=None, **k): L.append((t, t + max(dur, .1), round(p), inst, vel))
orch.Mix.note = note; orch.Mix.hit = lambda *a, **k: None; orch.Mix.put = lambda *a, **k: None; Z.balance = lambda *a, **k: None
def voice(*a, **k): return np.zeros((10, 2), np.float32)
Z.voice = orch.voice = voice; import score; score.voice = voice; score.bell = lambda *a, **k: np.zeros((10, 2), np.float32)
N = 'C C# D Eb E F F# G Ab A Bb B'.split(); nm = lambda p: N[p % 12] + str(p // 12 - 1)
for k in (sys.argv[1:] or 'ABCDE'):
    for f in ('hon', 'ikusa'):
        L.clear(); s = getattr(Z, f)(k); E = sorted(L); C = {}
        for i, a in enumerate(E):
            for b in E[i + 1:]:
                if b[0] >= a[1]: 
                    if b[0] > a[1] + 3: break
                    continue
                o = min(a[1], b[1]) - max(a[0], b[0]); d = abs(a[2] - b[2]); 
                if o < .45 or d % 12 not in (1, 11) or d > 25: continue
                lo, hi = (a, b) if a[2] < b[2] else (b, a); w = 'たん九度' if d % 12 == 1 else '長七'
                if w == '長七' and lo[2] < 60 and lo[3] in ('cb', 'vc', 'pno', 'harp2'): continue   # 低い根の上の長七度は、和音の色
                key = (round(max(a[0], b[0]) / s.spb / s.bt), nm(lo[2]), nm(hi[2])); q = C.setdefault(key, [0, set()]); q[0] = max(q[0], o); q[1] |= {lo[3], hi[3]}
        T = sorted(C.items(), key=lambda q: -q[1][0]); print(k, f, '音', len(L), 'ぶつかり', len(T), '｜'.join(f"{a}小節 {b}-{c} {v[0]:.1f}秒 {'/'.join(sorted(v[1]))}" for (a, b, c), v in T[:9]))
