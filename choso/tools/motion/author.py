"""技を書く道具。各部の鍵を別々の時刻に打ち、角の無い曲線でつなぎ、足は世界に置いて、全身を逆算する。
座標：x＝左が正、y＝上、z＝前。体の道（本番の mv）に沿って進む体から見た姿勢へ直して焼く。"""
from clip import *
FPS = 60; W_OFF = .068; ST = dict(hx=0, hy=-.045, hz=0, yaw=-.42, pit=.03, rol=0, tw=.12, ln=.07, sd=0, Rx=-.25, Ry=-.36, Rz=.27, Lx=.28, Ly=-.40, Lz=.16, two=0, hh=0, hp=0); SB = np.array([.12, .42, .85]); FL = (.13, .20, .05); FR = (-.16, -.20, -.35)  # 構え（ST.player と同じ）
def curve(keys, t):  # 不等間隔の Catmull-Rom（端の速さは0）
    k = sorted(keys, key=lambda a: a[0]); T = np.array([a[0] for a in k], float); V = np.array([a[1] for a in k], float); V = V.reshape(len(T), -1); n = len(T)
    if n == 1: return np.repeat(V, len(t), 0)
    M = np.zeros_like(V)
    for i in range(1, n - 1): h0, h1 = T[i] - T[i - 1], T[i + 1] - T[i]; d0, d1 = (V[i] - V[i - 1]) / h0, (V[i + 1] - V[i]) / h1; m = (d0 * h1 + d1 * h0) / (h0 + h1); same = d0 * d1 > 0; M[i] = np.where(same, np.sign(m) * np.minimum(np.abs(m), 3 * np.minimum(np.abs(d0), np.abs(d1))), m * .0)
    o = np.zeros((len(t), V.shape[1])); j = np.clip(np.searchsorted(T, t, 'right') - 1, 0, n - 2); h = T[j + 1] - T[j]; u = np.clip((t - T[j]) / h, 0, 1)[:, None]; h = h[:, None]; return (2 * u**3 - 3 * u**2 + 1) * V[j] + (u**3 - 2 * u**2 + u) * h * M[j] + (-2 * u**3 + 3 * u**2) * V[j + 1] + (u**3 - u**2) * h * M[j + 1]
def dirs(keys, t):  # 刃の向き：単位ベクトルをなめらかに
    k = sorted(keys, key=lambda a: a[0]); T = np.array([a[0] for a in k], float); V = np.array([np.array(a[1], float) / np.linalg.norm(a[1]) for a in k]); n = len(T); M = np.zeros_like(V)
    for i in range(1, n - 1): M[i] = (V[i + 1] - V[i - 1]) / (T[i + 1] - T[i - 1])
    j = np.clip(np.searchsorted(T, t, 'right') - 1, 0, n - 2); h = (T[j + 1] - T[j])[:, None]; u = np.clip((t - T[j]) / h[:, 0], 0, 1)[:, None]; o = (2 * u**3 - 3 * u**2 + 1) * V[j] + (u**3 - 2 * u**2 + u) * h * M[j] + (-2 * u**3 + 3 * u**2) * V[j + 1] + (u**3 - u**2) * h * M[j + 1]; return o / np.linalg.norm(o, axis=1)[:, None]
def basis(d, h):
    a = d / np.linalg.norm(d); c = h - a * (h @ a); c = c / (np.linalg.norm(c) + 1e-9); return np.stack([a, np.cross(c, a), c], 1)
E3 = lambda y, x, z: R.from_euler('YXZ', [y, x, z]).as_matrix()
rd = {s: J['hand' + s] - J['fore' + s] for s in 'LR'}; RH = {s: basis(np.array([0, 0, 1.]), rd[s]).T for s in 'LR'}; rdn = {s: rd[s] / np.linalg.norm(rd[s]) for s in 'LR'}; rn = np.cross(rdn['R'], [0, 0, 1.]) * -1; rn /= np.linalg.norm(rn); GRIP = rdn['R'] * W_OFF - rn * .024
RA = {s: basis(J['fore' + s] - J['arm' + s], np.cross(J['fore' + s] - J['arm' + s], [0, 0, 1.])).T for s in 'LR'}; RF = {s: basis(rd[s], np.cross(rd[s], [0, 0, 1.])).T for s in 'LR'}
def arm(P, G, s, T, pole, L):  # 肩から手首まで
    a = P[BI['arm' + s]]; l1, l2 = np.linalg.norm(OFF[BI['fore' + s]]), np.linalg.norm(OFF[BI['hand' + s]]); d = T - a; D = np.linalg.norm(d); d /= D; D = np.clip(D, .12, (l1 + l2) * .985); pole = pole - d * (pole @ d); pole /= np.linalg.norm(pole); ca = np.clip((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1); e = a + (d * ca + pole * np.sqrt(1 - ca * ca)) * l1; h = a + d * D
    u, lo = e - a, h - e; hin = np.cross(u, -pole)  # ねじれは char.js の limb と同じ決まり
    return basis(u, hin) @ RA[s], basis(lo, hin) @ RF[s], e, h
def bake(o):
    """o: len, mv=[(始,終,距離)…], tr={名:[(t,v)…]}, B=[(t,(x,y,z))…], L/R=[(離れる,着く,x,z,向き,高さ)…], end=構えへ戻るか"""
    n = int(round(o['len'] * FPS)) + 1; t = np.arange(n) / FPS; g = {}
    path = np.zeros(n)
    for a, b, d in o.get('mv', []): path += np.clip((t - a) / (b - a), 0, 1) * d
    for k, v0 in ST.items():
        ks = list(o['tr'].get(k, [])); start = o.get('from', {}).get(k, v0)
        if not ks or ks[0][0] > 0: ks = [(0, start)] + ks
        if o.get('end', 1) and ks[-1][0] < o['len']: ks.append((o['len'], v0 + (path[-1] * np.cos(o.get('dir', 0)) if k == 'hz' else path[-1] * np.sin(o.get('dir', 0)) if k == 'hx' else 0)))
        g[k] = curve(ks, t)[:, 0]
    kb = list(o['B']); sb = o.get('fromB', SB); kb = ([(0, sb)] if kb[0][0] > 0 else []) + kb + ([(o['len'], SB)] if o.get('end', 1) else []); B = dirs(kb, t); rot = np.zeros((n, 21, 3, 3)); hip = np.zeros((n, 3)); C = np.ones((n, 2), bool); feet = {}
    for k, s in enumerate('LR'):
        x, z, yw = o.get('foot', (FL, FR))[k]; X = np.zeros((n, 5)); X[:] = [x, z, yw, 0, 0]; px, pz, py = x, z, yw
        for st in o.get(s, []):
            a, b, nx, nz, ny = st[:5]; hgt = st[5] if len(st) > 5 else .07; u = np.clip((t - a) / (b - a), 0, 1); e = u * u * (3 - 2 * u); m = t >= a; X[m, 0] = px + (nx - px) * e[m]; X[m, 1] = pz + (nz - pz) * e[m]; X[m, 2] = py + (ny - py) * e[m]; X[m, 3] = hgt * np.sin(np.pi * u[m]) ** .8; X[m, 4] = (.50 * np.sin(np.pi * np.clip(u[m] * 1.5, 0, 1)) ** 2 - .22 * np.sin(np.pi * np.clip(u[m] * 2 - 1, 0, 1)) ** 2); C[(t > a) & (t < b - 1e-6), k] = False; px, pz, py = nx, nz, ny
        if s + 'p' in o['tr']: X[:, 4] += curve(o['tr'][s + 'p'], t)[:, 0]
        feet[s] = X
    pc = {}; swv = []; twl = []
    def grip(b, lo, s):  # 刃と前腕がほぼ一直線の時は、前のコマの向きを引き継いで手首がくるりと返るのを防ぐ
        c = lo - b * (lo @ b); w = np.clip((np.linalg.norm(c) - .22) / .55, 0, 1); c = c / (np.linalg.norm(c) + 1e-9)
        if s in pc: p = pc[s] - b * (pc[s] @ b); p /= np.linalg.norm(p) + 1e-9; c = c * w + p * (1 - w) * (1 if w > .02 or c @ p > 0 else 1)
        c /= np.linalg.norm(c) + 1e-9; pc[s] = c; return c
    for i in range(n):
        q = {k: g[k][i] for k in g}; G = np.zeros((21, 3, 3)); P = np.zeros((21, 3)); P[0] = [q['hx'], 1 + q['hy'], q['hz']]; G[0] = E3(q['yaw'], q['pit'], q['rol'])
        def put(b, m): k = BI[b]; p = PI[k]; P[k] = P[p] + G[p] @ OFF[k]; G[k] = m
        put('spine', G[0] @ E3(q['tw'] * .42, q['ln'] * .45, q['sd'] * .45)); put('chest', G[1] @ E3(q['tw'] * .58, q['ln'] * .55, q['sd'] * .55)); c = R.from_matrix(G[2]).as_euler('YXZ'); hy, hp = q['hh'], q['hp']
        ny = c[0] + np.clip(hy - c[0], -1.45, 1.45); put('neck', E3(c[0] + (ny - c[0]) * .45, c[1] * .55 + hp * .4, c[2] * .5)); put('head', E3(ny, c[1] * .20 + hp, c[2] * .15)); ch, cp = G[2], P[2]
        for s in 'RL':
            sg = 1 if s == 'L' else -1; T = cp + ch @ np.array([q[s + 'x'], q[s + 'y'], q[s + 'z']])
            if s == 'L' and q['two'] > .01: gw = P[BI['handR']] + G[BI['handR']] @ GRIP - B[i] * .24; sh = cp + ch @ (J['armL'] - J['chest']); gw = gw - (gw - sh) / np.linalg.norm(gw - sh) * .075; T = T + (gw - T) * q['two']
            up = np.clip((T - (cp + ch @ (J['arm' + s] - J['chest']))) @ np.array([0, 1, 0]) * .9 + .1, -.1, .75); fwd = np.clip((np.linalg.inv(ch) @ (T - cp))[2] - .30, 0, .35); put('clav' + s, ch @ R.from_euler('zy', [sg * up * .32, -sg * fwd * .9]).as_matrix()); k = BI['arm' + s]; P[k] = P[PI[k]] + G[PI[k]] @ OFF[k]; pole = ch @ np.array([sg * .75, -1, -.55])
            if s == 'R':  # 肘の張り方（肩から手への軸まわりの回り）を、手首のねじれが小さくなるように選ぶ
                a0 = P[k]; dd = (T - a0) / np.linalg.norm(T - a0); best = None
                for ph in np.arange(-90, 91, 10) * (1 - .5 * min(1, q['two'] * 1.4)):
                    pp = R.from_rotvec(dd * np.radians(ph)).as_matrix() @ pole; A, F, e, h = arm(P, G, s, T, pp, 0); lo = (h - e) / np.linalg.norm(h - e); cc = lo - B[i] * (lo @ B[i]); H = basis(B[i], cc / (np.linalg.norm(cc) + 1e-9)) @ RH['R']; rv = R.from_matrix(F.T @ H).as_quat(); tw = np.degrees(2 * np.arctan2(rv[:3] @ rdn['R'], rv[3])); tw = (tw + 180) % 360 - 180; hi = max(0, (e - a0)[1] - .10) * 260
                    cost = max(0, abs(tw) - 45) ** 2 + (ph * .32) ** 2 + (hi) ** 2 + (((ph - swv[-1]) * .55) ** 2 if swv else 0)
                    if best is None or cost < best[0]: best = (cost, ph)
                swv.append(best[1]); sw = swv[-1] if len(swv) < 3 else np.mean(swv[-3:]); pole = R.from_rotvec(dd * np.radians(sw)).as_matrix() @ pole
            A, F, e, h = arm(P, G, s, T, pole, 0); G[k] = A; k2 = BI['fore' + s]; P[k2] = P[k] + A @ OFF[k2]; G[k2] = F; k3 = BI['hand' + s]; P[k3] = P[k2] + F @ OFF[k3]; lo = (P[k3] - P[k2]); lo /= np.linalg.norm(lo)
            if s == 'R':
                G[k3] = basis(B[i], grip(B[i], lo, 'R')) @ RH['R']; rv = R.from_matrix(F.T @ G[k3]).as_quat(); tw = 2 * np.arctan2(rv[:3] @ rdn['R'], rv[3]); tw = (tw + np.pi) % (2 * np.pi) - np.pi; tw = tw if not twl else twl[-1] + (tw - twl[-1] + np.pi) % (2 * np.pi) - np.pi; twl.append(tw); G[k2] = F @ R.from_rotvec(rdn['R'] * tw * .5).as_matrix()  # ねじれの半分は前腕が受け持つ（回内・回外）
            else:
                G[k3] = F
                if q['two'] > .01: H = basis(B[i], grip(B[i], lo, 'L')) @ RH['L']; rv = R.from_matrix(F.T @ H).as_rotvec(); G[k3] = F @ R.from_rotvec(rv * q['two']).as_matrix()
        rot[i] = G; hip[i] = P[0]
    # 足：つま先の付け根を世界に置き、届かなければ踵を上げ、まだなら腰を落とす
    L1 = LEG * .996; dropv = np.zeros(n); foot = {}
    for s in 'LR':
        f, tt, th = BI['foot' + s], BI['toe' + s], BI['thigh' + s]; X = feet[s]; F0 = np.zeros((n, 3, 3)); ank = np.zeros((n, 3)); toe = np.zeros((n, 3))
        av = np.zeros(n)
        def at(i, a):
            x, z, yw, up, pt = X[i]; base = E3(yw, 0, 0); tp = np.array([x, 0, z]) + base @ np.array([J['toe' + s][0] - J['foot' + s][0], 0, J['toe' + s][2] - J['foot' + s][2]]); tp[1] = TOE_Y + up; m = E3(yw, a, 0); return tp, m, tp - m @ OFF[tt], hip[i] + rot[i, 0] @ OFF[th]
        for i in range(n):
            a = X[i, 4]
            for _ in range(40):
                tp, m, an, hj = at(i, a)
                if np.linalg.norm(an - hj) <= L1 or a > .95 or tp[2] > hj[2] + .12: break  # 踵を上げるのは後ろに残った足だけ
                a += .03
            av[i] = a
        av = gf(av, 1.3, mode='nearest')
        for i in range(n):
            tp, m, an, hj = at(i, av[i]); hz = np.hypot(*(an - hj)[[0, 2]]); dd = an - hj; far = np.linalg.norm(dd); on = C[i, 'LR'.index(s)]
            if on: dropv[i] = max(dropv[i], hj[1] - an[1] - np.sqrt(max(.04, L1 * L1 - hz * hz)))
            elif far > L1: an = hj + dd * L1 / far; tp = an + m @ OFF[tt]  # 浮いている足は腰を落とさず、届く所まで
            F0[i] = m; ank[i] = an; toe[i] = tp
        foot[s] = (ank, F0, tt)
    hip[:, 1] -= gf(np.maximum(dropv, 0), 1.2)
    rot[:, BI['clavL']]  # 腰を動かしても胴と腕は一緒に動く（向きは同じ）
    for s in 'LR': ank, F0, tt = foot[s]; k = BI['thigh' + s]; rot[:, k] = rot[:, 0]; rot[:, BI['shin' + s]] = rot[:, 0]; rot[:, BI['foot' + s]] = F0; r2 = rot.copy(); r2[:, k] = rot[:, 0] @ R.from_euler('x', -.2).as_matrix(); r2[:, BI['shin' + s]] = rot[:, 0] @ R.from_euler('x', .3).as_matrix(); r2 = ik(r2, hip, s, ank, F0); rot[:, k] = r2[:, k]; rot[:, BI['shin' + s]] = r2[:, BI['shin' + s]]; pt = np.arcsin(np.clip(-F0[:, 1, 2], -1, 1)); rot[:, tt] = F0 @ R.from_rotvec(np.c_[-np.clip(pt, 0, 1) * .95, 0 * pt, 0 * pt]).as_matrix()
    # 刃筋：振りの速い間だけ、手首を刃の軸まわりに返して、刃を進む向きへ立てる（返しは40度まで）
    k = BI['handR']; bl = rot[:, k] @ np.array([0, 0, 1.]); mid = fk(rot, hip)[:, k] + bl * .8; vv = gf(np.gradient(mid, axis=0), 1.2, axis=0) * FPS; sp = np.linalg.norm(vv, axis=1); ed = rot[:, k] @ rdn['R']; vp = vv - (vv * bl).sum(1)[:, None] * bl; vp /= np.linalg.norm(vp, axis=1)[:, None] + 1e-6; sg = np.sign((ed * vp).sum(1)); sg[sg == 0] = 1; vp *= sg[:, None]; an = np.arctan2((np.cross(ed, vp) * bl).sum(1), (ed * vp).sum(1)) * np.clip((sp - 5) / 6, 0, 1); an = gf(np.clip(an, -.75, .75), 2.0); tw = R.from_rotvec(bl * an[:, None]).as_matrix(); rot[:, k] = tw @ rot[:, k]; two = g['two']; k = BI['handL']; rot[:, k] = R.from_rotvec(bl * (an * two)[:, None]).as_matrix() @ rot[:, k]
    La = local(rot)  # 手首と前腕の急な返りをならす
    for b in ('foreR', 'handR', 'handL'): La[:, BI[b]] = smooth_rot(La[:, BI[b]], 1.1)
    rot = world(La); whip = hip.copy(); hip = hip.copy(); da = o.get('dir', 0); hip[:, 2] -= path * np.cos(da); hip[:, 0] -= path * np.sin(da); return {'rot': rot, 'hip': hip, 'C': C, 'fps': FPS, 'whip': whip, 't': t, 'path': path, 'B': B, 'tw': np.degrees(twl), 'sw': swv}
def flip(o):  # 左右を入れ替えた技（剣は右手のまま）
    n = {**o, 'L': [(a[0], a[1], -a[2] - .03, a[3], -a[4], *a[5:]) for a in o['R']], 'R': [(a[0], a[1], -a[2] - .03, a[3], -a[4] - .4, *a[5:]) for a in o['L']], 'dir': -o.get('dir', 0)}; tr = {}
    for k, v in o['tr'].items():
        if k in ('hx', 'rol', 'sd', 'hh'): tr[k] = [(t, -x) for t, x in v]
        elif k in ('yaw', 'tw'): tr[k] = [(t, ST[k] - (x - ST[k])) for t, x in v]
        elif k[0] in 'RL' and k[1:] in 'xyz': m = 'LR'['LR'.index(k[0]) ^ 1] + k[1]; tr[m] = [(t, -x if k[1] == 'x' else x) for t, x in v]
        else: tr[k] = v
    n['tr'] = tr; return n
def show(c, hit=None):  # 一覧画像へ渡す形（世界の座標）
    import look; D = look.dump(c['rot'], c['whip'], FPS, 0); P = fk(c['rot'], c['whip']); h = BI['handR']
    for i, f in enumerate(D['frames']): g = P[i, h] + c['rot'][i, h] @ GRIP; b = c['rot'][i, h] @ np.array([0, 0, 1.]); f.update(grip=g.tolist(), tip=(g + b * 1.272).tolist(), edge=(c['rot'][i, h] @ rdn['R']).tolist(), hit=int(bool(hit) and hit[0] <= c['t'][i] <= hit[1]), pos=[0, 0, float(c['path'][i]) if c.get('dir') is None else 0])
    return D
