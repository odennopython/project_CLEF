"""動作の下ごしらえ：床合わせ・接地の判定・足の固定（逆算）・周期の切り出し・左右の反転・束への書き出しに使う部品"""
import numpy as np
from bvh import *
from scipy.ndimage import gaussian_filter1d as gf
from scipy.spatial.transform import Rotation as R, Slerp
MIR = [BI[b[:-1] + ('R' if b[-1] == 'L' else 'L')] if b[-1] in 'LR' and b not in ('R',) and b[:-1] in ('clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe') else BI[b] for b in BONES]
Sx = np.diag([-1., 1, 1]); TOE_Y = J['toeL'][1]; ANK_Y = J['footL'][1]
yawm = lambda a: R.from_rotvec(np.multiply.outer(a, [0., 1, 0])).as_matrix()
def mirror(rot, hip): return Sx @ rot[:, MIR] @ Sx, hip * np.array([-1, 1, 1])
def fixrot(m): return R.from_matrix(m.reshape(-1, 3, 3)).as_matrix().reshape(m.shape)
def local(rot): o = rot.copy(); [o.__setitem__((slice(None), i), np.transpose(rot[:, PI[i]], (0, 2, 1)) @ rot[:, i]) for i in range(1, 21)]; return o
def world(loc):
    o = loc.copy()
    for i in range(1, 21): o[:, i] = o[:, PI[i]] @ loc[:, i]
    return o
def smooth_rot(rot, s):  # 向きの列をならす（行列の平均→直交化）
    m = gf(rot, s, axis=0, mode='nearest'); u, _, v = np.linalg.svd(m); return u @ v
def ik(rot, hip, s, ankle, foot=None):
    """脚 s を、くるぶしが ankle[F,3] に来るよう曲げ直す。膝の向きは元の動きの面を保つ"""
    a, b, c = BI['thigh' + s], BI['shin' + s], BI['foot' + s]; P = fk(rot, hip); A, K, E = P[:, a], P[:, b], P[:, c]; l1, l2 = np.linalg.norm(OFF[b]), np.linalg.norm(OFF[c]); d = ankle - A; L = np.clip(np.linalg.norm(d, axis=1), .25, (l1 + l2) * .9985); d /= np.linalg.norm(d, axis=1)[:, None]
    e0 = E - A; e0 /= np.linalg.norm(e0, axis=1)[:, None]; out = rot.copy()
    pole = K - A; pole = pole - (pole * e0).sum(1)[:, None] * e0; fw = rot[:, a] @ np.array([0, 0, 1.]); fw = fw - (fw * e0).sum(1)[:, None] * e0; pn = np.linalg.norm(pole, axis=1)[:, None]; w = np.clip(pn / .06, 0, 1); pole = pole / (pn + 1e-9) * w + fw / np.linalg.norm(fw, axis=1)[:, None] * (1 - w) * .6
    dq = np.array([align(e0[i], d[i]) for i in range(len(d))]); pole = np.einsum('fij,fj->fi', dq, pole); pole = pole - (pole * d).sum(1)[:, None] * d; pole /= np.linalg.norm(pole, axis=1)[:, None]
    ca = np.clip((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1); kn = A + (d * ca[:, None] + pole * np.sqrt(1 - ca * ca)[:, None]) * l1; an = A + d * L[:, None]
    for i in range(len(d)):
        u0 = K[i] - A[i]; out[i, a] = align(u0, kn[i] - A[i]) @ rot[i, a]; v0 = E[i] - K[i]; out[i, b] = align(v0, an[i] - kn[i]) @ rot[i, b]
    if foot is not None: out[:, c] = foot
    return out
def contacts(rot, hip, fps, vmax=.55, hmax=.05):
    """足先と踵の低さと速さから、左右の接地を決める"""
    P = fk(rot, hip); C = np.zeros((len(rot), 2), bool); 
    for k, s in enumerate('LR'):
        t = gf(P[:, BI['toe' + s]], 1.2, axis=0); h = gf(P[:, BI['foot' + s]], 1.2, axis=0); vt = np.linalg.norm(np.gradient(t, axis=0), axis=1) * fps; vh = np.linalg.norm(np.gradient(h, axis=0), axis=1) * fps; ft = np.percentile(t[:, 1], 4); fh = np.percentile(h[:, 1], 4)
        c = ((t[:, 1] < ft + hmax) & (vt < vmax)) | ((h[:, 1] < fh + hmax) & (vh < vmax)); c = c.astype(int)
        for v, n in ((0, 3), (1, 4)):  # 短い穴と短い接地を消す
            i = 0
            while i < len(c):
                j = i
                while j < len(c) and c[j] == c[i]: j += 1
                if c[i] == v and j - i < n and i > 0 and j < len(c): c[i:j] = 1 - v
                i = j
        C[:, k] = c > 0
    return C
def runs(c):
    o, i = [], 0
    while i < len(c):
        if c[i]:
            j = i
            while j < len(c) and c[j]: j += 1
            o.append((i, j)); i = j
        else: i += 1
    return o
HEEL = np.array([0, -(ANK_Y - .012), -.055])
def low(P, rot, s):  # 足裏の一番低い所の、標準の立ち方からの高さ（踵とつま先の付け根の低い方）
    f, t = BI['foot' + s], BI['toe' + s]; h = P[:, f] + np.einsum('fij,j->fi', rot[:, f], HEEL); return np.minimum(P[:, t, 1] - TOE_Y, h[:, 1] - .012)
def lock(rot, hip, C, vel=None, clear=.024):
    """接地の間、つま先の付け根を1点に止め、足裏を床の高さに置く。vel[F,2] は周期の動作で床が後ろへ流れる速さ（1コマあたり）。
    戻り値の C は、つま先まで着いている間（踵だけの間は除く）"""
    rot = rot.copy(); hip = hip.copy(); n = len(rot); C = C.copy()
    for k, s in enumerate('LR'):
        f, t = BI['foot' + s], BI['toe' + s]; P = fk(rot, hip); T = P[:, t]; D = np.zeros((n, 3)); foot = rot[:, f].copy(); lw = low(P, rot, s); r = runs(C[:, k])
        for a, b in r:
            q = T[a:b].copy(); D[a:b, 1] = -lw[a:b]; flat = (q[:, 1] + D[a:b, 1]) < TOE_Y + .018
            if not flat.any(): flat[:] = True
            i0, i1 = np.argmax(flat), len(flat) - np.argmax(flat[::-1]); C[a:a + i0, k] = False; C[a + i1:b, k] = False
            base = np.zeros((b - a, 2)) if vel is None else np.cumsum(vel[a:b], axis=0); m = q[:, [0, 2]] - base; aim = m[i0:i1].mean(0); d = aim + base - q[:, [0, 2]]; d[:i0] = d[i0]; d[i1:] = d[i1 - 1]; D[a:b, 0] = d[:, 0]; D[a:b, 2] = d[:, 1]
        D2 = D.copy()
        for i in range(n):  # 離れている間は、前後の接地の直しをなめらかにつなぎ、つま先が床を擦らない高さを保つ
            p = [x for x in r if x[1] <= i]; q = [x for x in r if x[0] > i]
            if any(a <= i < b for a, b in r): continue
            u = 0 if not p else 1 if not q else (i - p[-1][1] + 1) / (q[0][0] - p[-1][1] + 1); e = u * u * (3 - 2 * u); D2[i] = (D[p[-1][1] - 1] * (1 - e) if p else 0) + (D[q[0][0]] * (e if p else 1) if q else 0); D2[i, 1] = max(D2[i, 1], clear * (np.sin(np.pi * u) ** .6 if p and q else min(1, ((q[0][0] - i) if q else (i - p[-1][1] + 1) if p else 9) / 6)) - lw[i])
        tg = T + D2; ank = tg - np.einsum('fij,j->fi', foot, OFF[t]); rot = ik(rot, hip, s, ank, foot)
    return rot, hip, C
def heading(rot, hip, fps, sig=.12):
    f = rot[:, 0] @ np.array([0, 0, 1.]); ch = rot[:, 2] @ np.array([0, 0, 1.]); f = f + ch; return gf(np.unwrap(np.arctan2(f[:, 0], f[:, 2])), sig * fps, mode='nearest')
def posture(rot, off):  # {骨: (x,y,z) 度} を骨の局所の向きへ足す
    L = local(rot)
    for b, e in off.items(): L[:, BI[b]] = L[:, BI[b]] @ R.from_euler('xyz', e, degrees=True).as_matrix()
    return world(L)
def resample(rot, hip, C, t):
    n = len(rot); x = np.arange(n); L = local(rot); O = np.zeros((len(t), 21, 3, 3))
    for i in range(21): O[:, i] = Slerp(x, R.from_matrix(L[:, i]))(np.clip(t, 0, n - 1)).as_matrix()
    h = np.stack([np.interp(t, x, hip[:, k]) for k in range(3)], 1); return world(O), h, C[np.clip(np.round(t).astype(int), 0, n - 1)] if C is not None else None
def turn(rot, hip, a, c=(0, 0)):  # 全体を縦軸で回す
    m = yawm(a); r = m @ rot; r[:, 1:] = m @ rot[:, 1:]; h = hip - np.array([c[0], 0, c[1]]); return r, h @ m.T
