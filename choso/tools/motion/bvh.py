"""CMU 動作捕捉（BVH）を読み、潮葬の21骨へ移す。
骨の向きは「立ちT字の姿勢からの回転」で移す。標準の姿勢の違い（腕の角度など）は骨の向きの差で埋める。
使い方は build.py を見る。元データの置き場は環境変数 CMU_BVH。"""
import json, os, re, numpy as np
from scipy.spatial.transform import Rotation as R
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '../../game')
CMU = os.environ.get('CMU_BVH', '/tmp/claude-0/s/678062605581/scratchpad/motion/dl/cmu/bvh')
UNIT = 0.0254 / 0.45          # CMU の長さの単位 → m
RIG = json.load(open(os.path.join(GAME, 'assets/chars/player.json')))
BONES = RIG['bones']; J = {k: np.array(v) for k, v in RIG['joints'].items()}
PAR = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
for s in 'LR': PAR.update({'clav' + s: 'chest', 'arm' + s: 'clav' + s, 'fore' + s: 'arm' + s, 'hand' + s: 'fore' + s, 'thigh' + s: 'hips', 'shin' + s: 'thigh' + s, 'foot' + s: 'shin' + s, 'toe' + s: 'foot' + s})
PI = [BONES.index(PAR[b]) if PAR[b] else -1 for b in BONES]; BI = {b: i for i, b in enumerate(BONES)}
OFF = np.array([J[b] - (J[PAR[b]] if PAR[b] else 0) for b in BONES])
LEG = np.linalg.norm(J['shinL'] - J['thighL']) + np.linalg.norm(J['footL'] - J['shinL'])
SRC = {'hips': 'Hips', 'spine': 'Spine', 'chest': 'Spine1', 'neck': 'Neck1', 'head': 'Head'}
for s, n in (('L', 'Left'), ('R', 'Right')): SRC.update({'clav' + s: n + 'Shoulder', 'arm' + s: n + 'Arm', 'fore' + s: n + 'ForeArm', 'hand' + s: n + 'Hand', 'thigh' + s: n + 'UpLeg', 'shin' + s: n + 'Leg', 'foot' + s: n + 'Foot', 'toe' + s: n + 'ToeBase'})
CH = {'arm': 'fore', 'fore': 'hand', 'thigh': 'shin', 'shin': 'foot'}

HALF = {'143', '141', '139_10'}  # 元は毎秒60コマなのに120と書かれている物（歩調と落ちる速さから判断。docs/24）
def load(name):
    p = f'{CMU}/{name}.bvh'; tx = open(p).read(); h, m = tx.split('MOTION'); names, par, off, ends = [], [], [], {}; st = []; end = False
    for ln in h.splitlines():
        t = ln.split()
        if not t: continue
        if t[0] in ('ROOT', 'JOINT'): names.append(t[1]); par.append(st[-1] if st else -1); off.append(None); cur = len(names) - 1
        elif t[0] == 'End': end = True
        elif t[0] == '{': st.append(-9 if end else cur)
        elif t[0] == '}':
            if st.pop() == -9: end = False
        elif t[0] == 'OFFSET':
            if end: ends[cur] = np.array(list(map(float, t[1:])))
            else: off[cur] = np.array(list(map(float, t[1:])))
    L = m.strip().splitlines(); dt = float(L[1].split()[-1]) * (2 if name in HALF or name.split('_')[0] in HALF else 1); D = np.array([list(map(float, l.split())) for l in L[2:]])
    n = len(names); F = len(D); pos = D[:, :3]; E = D[:, 3:].reshape(F, n, 3); G = np.zeros((F, n, 3, 3)); P = np.zeros((F, n, 3))
    lr = R.from_euler('ZYX', E.reshape(-1, 3), degrees=True).as_matrix().reshape(F, n, 3, 3)
    for i in range(n):
        if par[i] < 0: G[:, i] = lr[:, i]; P[:, i] = pos + off[i]
        else: G[:, i] = G[:, par[i]] @ lr[:, i]; P[:, i] = P[:, par[i]] + G[:, par[i]] @ off[i]
    return {'names': names, 'G': G, 'P': P * UNIT, 'dt': dt, 'ix': {a: i for i, a in enumerate(names)}}

def align(a, b):  # a を b へ重ねる最小の回転
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); d = a @ b; s = np.linalg.norm(c)
    return np.eye(3) if s < 1e-8 else R.from_rotvec(c / s * np.arctan2(s, d)).as_matrix()

def retarget(name, fps=60):
    """戻り値：rot[F,21,3,3]（世界の向き）、hip[F,3]（m、潮葬の脚の長さへ合わせた縮尺）、fps"""
    b = load(name); ix = b['ix']; G, P = b['G'], b['P']; G0, P0 = G[0], P[0]; step = max(1, round(1 / b['dt'] / fps)); G = G[1::step]; P = P[1::step]
    leg = np.linalg.norm(P0[ix['LeftLeg']] - P0[ix['LeftUpLeg']]) + np.linalg.norm(P0[ix['LeftFoot']] - P0[ix['LeftLeg']]); k = LEG / leg; F = len(G); O = np.zeros((F, 21, 3, 3))
    for i, bn in enumerate(BONES):
        s = ix[SRC[bn]]; A = np.eye(3); base = bn[:-1]
        if bn[-1] in 'LR' and base in CH:
            d = P0[ix[SRC[CH[base] + bn[-1]]]] - P0[s]; A = align(J[CH[base] + bn[-1]] - J[bn], d)
        elif base in ('hand',): d = P0[ix[SRC['hand' + bn[-1]]]] - P0[ix[SRC['fore' + bn[-1]]]]; A = align(J[bn] - J['fore' + bn[-1]], d)
        elif base == 'foot':   # つま先の向き（水平）だけを合わせる。足裏は標準の姿勢で水平とみなす
            d = P0[ix[SRC['toe' + bn[-1]]]] - P0[s]; t = J['toe' + bn[-1]] - J[bn]; A = align(np.array([t[0], 0, t[2]]), np.array([d[0], 0, d[2]]))
        elif base == 'toe': A = align(np.array([J[bn][0] - J['foot' + bn[-1]][0], 0, J[bn][2] - J['foot' + bn[-1]][2]]), (P0[s] - P0[ix[SRC['foot' + bn[-1]]]]) * np.array([1, 0, 1]))
        if base in ('arm', 'fore', 'hand'):  # 骨の軸まわりのねじれを char.js の肘の決まりにそろえる（T字の姿勢との差は一定で、上腕30度・前腕28度）
            r = J['fore' + bn[-1]] - J[bn] if base == 'arm' else J['hand' + bn[-1]] - J['fore' + bn[-1]]; A = A @ R.from_rotvec(r / np.linalg.norm(r) * np.radians((30 if base == 'arm' else 28) * (-1 if bn[-1] == 'L' else 1))).as_matrix()
        O[:, i] = G[:, s] @ G0[s].T @ A
    # 潮葬の脚の付け根が、元の人の脚の付け根（縮尺後）に来るように腰を置く
    th = (P[:, ix['LeftUpLeg']] + P[:, ix['RightUpLeg']]) / 2 * k; mid = (J['thighL'] + J['thighR']) / 2 - J['hips']; hip = th - np.einsum('fij,j->fi', O[:, 0], mid)
    return {'rot': O, 'hip': hip, 'fps': 1 / (b['dt'] * step), 'k': k, 'src': P * k, 'ix': ix}

def fk(rot, hip):
    F = len(rot); P = np.zeros((F, 21, 3)); P[:, 0] = hip
    for i in range(1, 21): P[:, i] = P[:, PI[i]] + np.einsum('fij,j->fi', rot[:, PI[i]], OFF[i])
    return P
