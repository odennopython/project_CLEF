# head_test.py：頭のメッシュだけを GLB に（体の首も添える）。python3 tools/charbuild/head_test.py out.glb → preview.js で CLAY=1 WIRE=1
import sys, os, glob, pickle
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import head
from glbio import write_glb
SCALE = 1.58 / 1.4985
def tri(F):
    out = []
    for f in F:
        for k in range(1, len(f) - 1): out.append([f[0], f[k], f[k + 1]])
    return np.array(out)
H = head.build(); print(H['info'])
M = [dict(name='Face_00_SKIN', v=H['V'] * SCALE, t=tri(H['F']), uv=H['UV'], color=(0.95, 0.82, 0.74))]
bc = sorted(glob.glob(os.environ.get('CB_CACHE', '/tmp/claude-0/cb/cache') + '/body_*.pkl'), key=os.path.getmtime)
if bc:
    BV, BF = pickle.load(open(bc[-1], 'rb')); BV = np.asarray(BV); T = tri(BF); keep = (BV[T].mean(1)[:, 1] > 1.18)
    M.append(dict(name='Body_00_SKIN', v=BV * SCALE, t=T[keep], color=(0.9, 0.78, 0.7)))
write_glb(sys.argv[1], M)
