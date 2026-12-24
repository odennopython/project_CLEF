"""楽器の録音の束（bank）が作業場に無い時、要る一本だけを元の録音から切り出す。16bit で置く（元の3分の1の場所）。
使い方：import moto を、orch / score より先に書く。"""
import os, re, glob, numpy as np
import samples as S, orch
W = S.W; PATH = {}; _c = {}
def _find(f):  # 'vc__xxx.npy' → 元の wav
    k = f.split('__')[0]
    if k not in PATH:
        fs = []
        if k in S.PITCHED: d = S.PITCHED[k][0]; d = f'{S.L_}/{d[2:]}' if d[:2] == 'L:' else f'{S.V}/{d}'; fs = glob.glob(glob.escape(d) + '/*.wav')
        else:
            for p in S.PERC[k]: fs += glob.glob((S.L_ + '/' + p[2:] if p[:2] == 'L:' else S.V + '/' + p) + '.wav')
        PATH[k] = {f'{k}__{os.path.basename(q)[:-4].replace("#", "s").replace(" ", "_")}.npy': q for q in fs}
    return PATH[k][f], k
def smp(f):
    if f in _c: return _c[f]
    p = f'{W}/bank/{f}'
    if not os.path.exists(p):
        q, k = _find(f); x = S.load(q); pit = k in S.PITCHED; i, _ = S.onset(x) if pit else S.onset(x, .03); n = (8 if S.PITCHED[k][1] == 's' else 5) if pit else 12; x = x[i:i + int(S.SR * n)]; g = max(1e-6, float(np.abs(x).max())); np.savez(p + '.t.npz', x=np.round(x / g * 32767).astype(np.int16), g=g); os.replace(p + '.t.npz', p)
    z = np.load(p, allow_pickle=False); y = z['x'].astype(np.float32) * (float(z['g']) / 32767)
    while len(_c) > 220: _c.pop(next(iter(_c)))
    _c[f] = y; return y
orch.smp = smp
import score; score.smp = smp
