# 剣の技だけを焼き直し、写しの player.{json,bin} に差し込む：python yaki.py <写し> <名…>（--kuraberu：今の束と同じかだけを見る）
import sys, os, json, numpy as np
C = sys.argv[1]; KU = '--kuraberu' in sys.argv; NM = [a for a in sys.argv[2:] if a[0] != '-']
os.environ['CHOSO_GAME'] = os.path.abspath(C + '/game'); sys.path.insert(0, os.environ.get('MOTION', os.path.dirname(os.path.abspath(__file__)) + '/t/m'))
import attacks; from attacks import *; from scipy.spatial.transform import Rotation as R
from clip import local, runs
if os.environ.get('KATA'): import kata; kata.sandan(*map(float, os.environ['KATA'].split(',')))
P = os.path.abspath(C + '/game/assets/anim/player'); assert KU or not os.path.islink(C + '/game/assets/anim') and not os.path.islink(P + '.bin'), '束が本物への近道のまま'
j = json.load(open(P + '.json')); B = open(P + '.bin', 'rb').read(); out = {}
for n in NM:
    c = bake(A[n]); L = local(c['rot']); q = np.stack([R.from_matrix(L[:, i]).as_quat() for i in range(21)], 1)
    for i in range(1, len(q)): f = (q[i] * q[i - 1]).sum(-1) < 0; q[i][f] *= -1
    a = np.c_[np.round(q.reshape(len(q), 84) * 32767), np.round(c['hip'] * 1e4)].astype('<i2'); iv = [[[int(x), int(y)] for x, y in runs(c['C'][:, i])] for i in (0, 1)]
    if KU:
        o = j['clips'][n]; old = np.frombuffer(B, '<i2', o['n'] * 87, o['o']).reshape(-1, 87); print(n, o['n'], len(a), '差の最大', int(np.abs(old.astype(int) - a.astype(int)).max()) if old.shape == a.shape else '長さ違い', iv == o['c']); continue
    out[n] = (a, iv)
if not KU:
    blob = b''; cl = {}
    for n in NM: j['clips'].setdefault(n.replace('l', 'k'), {})
    out = {n.replace('l', 'k'): v for n, v in out.items()}  # 新しい一振りは k1〜k3。元の l1〜l3 は、ほかの武器がまだ使う
    for n, c in j['clips'].items():
        if n in out: a, iv = out[n]; d = a.tobytes(); c = {'fps': 60.0, **c, 'n': len(a), 'c': iv}
        else: d = B[c['o']:c['o'] + c['n'] * 174]
        cl[n] = {**c, 'o': len(blob)}; blob += d
    json.dump({'bones': j['bones'], 'clips': cl}, open(P + '.json', 'w'), separators=(',', ':')); open(P + '.bin', 'wb').write(blob); print('焼いた', NM, len(blob) // 1024, 'KB')
