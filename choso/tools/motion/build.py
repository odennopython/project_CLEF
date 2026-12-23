"""動きの束を焼く：python build.py  → game/assets/anim/player.{json,bin}
1コマ＝21骨の局所の向き（四元数 int16×4）＋腰の位置（int16×3、0.1mm）＝174バイト。根の道は json に置く。"""
import os, json; from clip import *; import cycles, shots
try: import attacks
except ImportError: attacks = None
OUT = os.path.join(GAME, 'assets/anim'); os.makedirs(OUT, exist_ok=True); clips, blob, off = {}, [], 0
def add(name, rot, hip, C, fps, **k):
    global off; assert name not in clips, name + ' が二つある'; L = local(rot); q = np.stack([R.from_matrix(L[:, i]).as_quat() for i in range(21)], 1)
    for i in range(1, len(q)): f = (q[i] * q[i - 1]).sum(-1) < 0; q[i][f] *= -1
    a = np.c_[np.round(q.reshape(len(q), 84) * 32767), np.round(hip * 1e4)].astype('<i2'); b = a.tobytes(); iv = [[[int(x), int(y)] for x, y in runs(C[:, i])] for i in (0, 1)]; clips[name] = {'n': len(q), 'fps': round(float(fps), 3), 'o': off, 'c': iv, **k}; blob.append(b); off += len(b)
for n, a in cycles.CYC.items():
    c = cycles.cycle(*a); add(n, c['rot'], c['hip'], c['C'], cycles.N / c['T'], loop=1, v=round(float(c['v']), 3), T=round(float(c['T']), 4), dir=c['dir'])
for n, a in shots.SHOT.items():
    c = shots.shot(**a); add(n, c['rot'], c['hip'], c['C'], c['fps'], root=np.round(c['root'], 4).tolist(), **a.get('meta', {}))
if attacks: attacks.build(add)
import caps; caps.build(add)
json.dump({'bones': BONES, 'clips': clips}, open(OUT + '/player.json', 'w'), separators=(',', ':')); open(OUT + '/player.bin', 'wb').write(b''.join(blob)); print(len(clips), '動き', round(off / 1024), 'KB', round(os.path.getsize(OUT + '/player.json') / 1024), 'KB(json)')
