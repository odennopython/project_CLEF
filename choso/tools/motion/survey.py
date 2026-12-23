"""候補の動作の速さ・向き・歩調を並べる：python survey.py 127_03 143_01 …"""
import sys, numpy as np
from bvh import *
from scipy.ndimage import gaussian_filter1d as gf
for n in sys.argv[1:]:
    try: a = retarget(n)
    except Exception as e: print(n, 'ERR', e); continue
    P = fk(a['rot'], a['hip']); f = a['fps']; v = np.gradient(gf(P[:, 0], 6, axis=0), axis=0) * f; sp = np.hypot(v[:, 0], v[:, 2]); h = a['rot'][:, 0][:, :, 2]; yaw = np.unwrap(np.arctan2(h[:, 0], h[:, 2])); mv = np.arctan2(v[:, 0], v[:, 2]); rel = np.degrees(np.angle(np.exp(1j * (mv - yaw))))
    k = max(1, len(sp) // 10); print(n, f'{len(sp)/f:.1f}s hy{P[:,0,1].min():.2f}-{P[:,0,1].max():.2f} toe{P[:,BI["toeL"],1].min():.3f}', 'v', ' '.join(f'{x:.1f}' for x in sp[::k]), '| yaw', ' '.join(f'{np.degrees(x-yaw[0]):.0f}' for x in yaw[::k]), '| rel', ' '.join(f'{x:.0f}' for x in rel[::k]))
