# 都の祈り手と弓の裾に、揺れの骨を付ける（docs/98 §15）：腰から下がる布だけ、重みを js/yure.js の八筋へ付け直す。形・質・点の数は変えない
#  python3 suso_yu.py [名…] [--miru]　元の形は MOTO の commit から読む（何度流しても同じ）
import sys, os, json, subprocess, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H, '../gusoku'), os.path.join(H, '../kami')]
A = [a for a in sys.argv[1:] if a[:2] != '--']; MI = '--miru' in sys.argv; sys.argv = sys.argv[:1]
from yomi import BN, BI, tsunagi, J0; from omomi import suji, tume, hirogari; import tsume
MOTO = '3f5c7e10'; D = 'choso/dev/shisan/assets/kami/yo/'; R = subprocess.run(['git', 'rev-parse', '--show-toplevel'], cwd=H, capture_output=True, text=True).stdout.strip() + '/'
for n in A or ['tk_inori', 'tk_yumi']:
    g = lambda e: subprocess.run(['git', 'show', f'{MOTO}:{D}{n}{e}'], cwd=H, capture_output=True, check=True).stdout
    j = json.loads(g('.json')); b = bytearray(tsume.hodoku(g('.bin'))); v = j['v']; P = np.frombuffer(b, np.float32, v * 3).reshape(-1, 3).astype(float); am = np.frombuffer(b, np.uint8, v * 4, v * 24).reshape(-1, 4); si = np.frombuffer(b, np.uint8, v * 4, v * 28).reshape(-1, 4); sw = np.frombuffer(b, np.uint8, v * 4, v * 32).reshape(-1, 4); I = np.frombuffer(b, np.uint16, j['i'], v * 36).reshape(-1, 3)
    W = np.zeros((v, 41)); [np.add.at(W, (np.arange(v), si[:, k]), sw[:, k] / 255.) for k in range(4)]; c = tsunagi(P, I); W2 = W.copy(); m9 = 0
    for q in np.unique(c):
        x = np.flatnonzero(c == q); w = W[x].mean(0); y0, y1 = P[x, 1].min(), P[x, 1].max(); s = 'L' if P[x, 0].mean() > 0 else 'R'; asi = w[[BI[k + s_] for k in ('shin', 'foot', 'toe') for s_ in 'LR']].sum(); koshi = w[[BI[k] for k in ('hips', 'thighL', 'thighR', 'spine')]].sum(); maku = hirogari(P[x], J0['thigh' + s], J0['shin' + s]) if len(x) > 8 else 0; ok = y0 < .86 and y1 < 1.12 and koshi > .55 and asi < .42 and not (maku > 215 and hirogari(P[x], [0, 1, 0], [0, 0, 0]) < 200)
        if MI and len(x) > 60 and y0 < .95: print(n, len(x), '材', np.bincount(am[x, 0]).argmax(), 'y %.2f〜%.2f' % (y0, y1), 'つける' if ok else '-', {BN[i] if i < 21 else i: round(float(w[i]), 2) for i in np.argsort(-w)[:4]})
        if ok:
            if np.ptp(P[x], axis=0).max() < .09: W2[x] = suji(P[x].mean(0)[None])   # 金具・玉：形を崩さず、まるごと一つの重みで
            else: W2[x] = suji(P[x])
            m9 += len(x)
    ix, wb = tume(W2); b[v * 28:v * 32] = ix.tobytes(); b[v * 32:v * 36] = wb.tobytes(); z, v2 = tsume.tsumeru(bytes(b), v, j['i'], True); j['v'] = v2; j['yu'] = 1; open(R + D + n + '.bin', 'wb').write(z); json.dump(j, open(R + D + n + '.json', 'w')); print(n, '点', v, '揺れに付けた点', m9)
