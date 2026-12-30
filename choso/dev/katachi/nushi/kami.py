# 都の神「見殺しの神」（docs/98 §2）：両の目を、後ろから伸びた二本の手が塞いでいる石の神。裾からは、助けを求めた人の腕が、人の大きさで伸びる
#  python3 kami.py [-m 画の頭]　→ assets/kami/yo/tk_kami.*
from nu import *
ISHI, KIN, KURO = 51, 52, 53   # 彫った石、彫った金、奥の闇
rg = np.random.default_rng(7)
ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k          # 丸い山と、鋭い谷
def omega(a): return (a + PI) % (2 * PI) - PI
# ---- 衣：腰から裾へ。太い管の襞が、下で二つに分かれる ----
Y0, Y1 = 1.02, .012
def koromo(a, v, of=0.):
    a, v = np.broadcast_arrays(np.asarray(a, float), np.asarray(v, float)); y = Y0 + (Y1 - Y0) * v; ush = clip(-cos(a), 0, 1) ** 1.5; mae = clip(cos(a), 0, 1)
    r = .198 + .235 * v ** .95 + .115 * v ** 5 + ush * (.05 * v + .24 * v ** 4); P0 = np.stack([sin(a), y * 1.3, cos(a)], -1)
    dr = .22 * noise(P0, 1.7, 3) + .10 * noise(P0, 4., 5); n = 17; t = a * n / (2 * PI) + dr * (1 + 1.6 * v); k0 = np.floor(t); h = np.mod(sin(k0 * 12.99) * 43758.5, 1); f1 = ridge(t, .55) * (.55 + .6 * h); f2 = ridge(2 * t + .25 + .3 * noise(P0, 3., 9), .6) * ss(.30, .75, v)
    d = (.012 + .072 * v ** .8) * (f1 - .5) + .020 * f2 * v; d = d + .0045 * noise(P0, 14., 11) * v + .0016 * noise(P0, 45., 12)
    hz = .035 * np.exp(-((v - .30) / .16) ** 2) * mae ** 3; r = r + d + hz + of; return np.stack([sin(a) * r * 1.04, y + .010 * f1 * (v > .97), cos(a) * r - .012], -1)
def uchi9(f, A, Vv, of):  # 襞のいちばん浅い所より内側を通る裏
    c = V(0, 0, -.012); Q = np.stack([f(A + q, Vv) - c for q in np.linspace(-.20, .20, 9)]); R = np.hypot(Q[..., 0], Q[..., 2]).min(0) - of; q0 = f(A, Vv) - c; return q0 * [[[1, 0, 1]]] / np.hypot(q0[..., 0], q0[..., 2])[..., None] * R[..., None] + q0 * [[[0, 1, 0]]] + c
def wK(P): k = clip((.92 - P[:, 1:2]) / .5, 0, 1) * .42; L = clip(.5 + P[:, :1] / .3, 0, 1); return bone(hips=1) * (1 - k) + (bone(thighL=1) * L + bone(thighR=1) * (1 - L)) * k
# ---- 肩から腰までの掛け布：胸は、肩から肩へ垂れる弓の襞。脇と背は縦 ----
def mantoP(a, v, of=0.):
    a, v = np.broadcast_arrays(np.asarray(a, float), np.asarray(v, float)); c, s = cos(a), sin(a); ush = clip(-c, 0, 1)
    rx = np.interp(v, [0, .10, .24, .40, .70, 1], [.118, .205, .350, .415, .480, .560]); rz = np.interp(v, [0, .10, .24, .40, .70, 1], [.120, .150, .200, .245, .300, .355]); y = np.interp(v, [0, .10, .24, .40, .70, 1], [1.592, 1.562, 1.512, 1.410, 1.165, .955]) - .60 * ush ** 1.3 * v ** 1.6 - .16 * np.exp(-(s / .30) ** 2) * (c > 0) * v ** 2 + .03 * np.abs(s) ** 3 * v ** 2
    x0 = s * rx; P0 = np.stack([s, y * 1.5, c], -1); fm = np.exp(-(x0 / .27) ** 4) * ss(.05, .5, c); t = ((1.60 - y + .52 * np.abs(x0 / .34) ** 1.5) / .125) ** 1.12 + .55 * noise(P0, 1.5, 21) + .16 * noise(P0, 4.5, 22); tk = np.floor(t); hk = np.mod(sin(tk * 78.2) * 43758.5, 1); yumi = np.mod(t, 1); yumi = (yumi ** .95 * (1 - yumi) ** .50 * 2.35) * fm * ss(.02, .15, v) * (.55 + .75 * hk) + .30 * ridge(2.7 * t + noise(P0, 3., 8), .6) * fm * ss(.2, .5, v)
    t2 = a * 13 / PI + (.25 * noise(P0, 2., 23) + .15 * noise(P0, 5., 24)) * (1 + v); tate = ridge(t2, .55) * (1 - .92 * fm); d = .040 * yumi + (.006 + .044 * v) * (tate - .4) * ss(.05, .3, v) + .003 * noise(P0, 15., 25) + .0014 * noise(P0, 47., 26) + of
    r = 1 + 0 * v; return np.stack([s * (rx + d), y + .012 * yumi - .05 * d, c * (rz + d) - .012 - .06 * ush * v ** 2], -1)
def wM(P):
    k = clip((np.abs(P[:, :1]) - .13) / .17, 0, 1); k = k * k * (3 - 2 * k) * .80 * ss(.90, 1.2, P[:, 1:2]); L = (P[:, :1] > 0) * 1.; lo = ss(1.20, .95, P[:, 1:2]) * .5
    return (bone(chest=1) * (1 - lo) + bone(spine=.6, hips=.4) * lo) * (1 - k) + (bone(clavL=.35, armL=.65) * L + bone(clavR=.35, armR=.65) * (1 - L)) * k
HEAD = bone(head=1); TILT = rotv(V(1, 0, 0), .20); HC = V(0, 1.60, .0)
atama = lambda p: (np.asarray(p) - HC) @ TILT.T + HC   # 頭は、うつむいている
def make():
    K = Kata(); nu, nv = 420, 130; A, Vv = np.meshgrid(np.arange(nu) / nu * 2 * PI, np.linspace(0, 1, nv) ** .92); K.gen(grid(koromo(A, Vv), wrap=True), 13500, ISHI, wK); nu = 236; A2, V2 = np.meshgrid(np.arange(72) / 72 * 2 * PI, np.linspace(0, 1, 8)); q = uchi9(koromo, A2, V2, .014); K.add(grid(q, wrap=True, flip=True), KURO, wK)
    lipo = lambda f, a, v, o: np.stack([f(a, v + 0 * a, o0) for o0 in o]); a = np.arange(nu) / nu * 2 * PI; K.add(grid(np.stack([koromo(a, 1. + 0 * a), koromo(a, 1. + 0 * a, -.016), koromo(a, .985 + 0 * a, -.024)]), wrap=True), ISHI, wK)
    for v0, v1, h in ((.915, .965, .0065), (.888, .900, .0085)):   # 裾の金の帯
        n = 640; a = np.arange(n) / n * 2 * PI; vv = np.array([v0, v0, v0 * .8 + v1 * .2, (v0 + v1) / 2, v0 * .2 + v1 * .8, v1, v1]); pt = np.abs(((a * 58 / (2 * PI)) % 1) - .5) * 2; hh = np.stack([0 * a - .004, 0 * a + h, 0 * a + h, 0 * a + h * (.55 if v1 - v0 > .03 else 1) + (.004 * (pt > .45) if v1 - v0 > .03 else 0), 0 * a + h, 0 * a + h, 0 * a - .004]); K.gen(grid(np.stack([koromo(a, 0 * a + vv[i], hh[i]) for i in range(7)][::1] if v1 - v0 > .03 else [koromo(a, 0 * a + vv[i], hh[i]) for i in (0, 1, 5, 6)]), wrap=True), 3600 if v1 - v0 > .03 else 1500, KIN, wK)
    # 前へ垂れる長い帯：日の輪と、祈る手の浮き彫り
    nu, nv = 41, 300; U, Vv = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); y = 1.0 - .93 * Vv; vk = clip((Y0 - y) / (Y0 - Y1), 0, 1); wd = .078 + .030 * Vv; base_ = koromo(0 * vk, vk); zf = np.maximum.accumulate(np.max([koromo(0 * vk + q, vk)[..., 2] for q in (-.22, -.12, 0, .12, .22)], 0), 0) + .030
    cel = Vv * 7.; ci = np.floor(cel); cy = (cel % 1 - .5) * .93 / 7; cx = U * wd; rr = np.hypot(cx, cy); an = np.arctan2(cx, cy); hi = .010 * ss(.052, .046, rr) - .008 * ss(.030, .026, rr) * ss(.012, .016, rr) + .006 * ss(.014, .010, rr); hi = hi + .006 * (np.abs(((an * 16 / (2 * PI)) % 1) - .5) > .25) * ss(.046, .043, rr) * ss(.029, .032, rr); hi = np.maximum(hi, .010 * ss(.80, .84, np.abs(U)) - .004 * (np.abs(np.abs(U) - .92) < .04)); P = np.stack([cx, y, zf + hi - .05 * np.abs(U) ** 4 * 0 + .006 * sin(Vv * 7)], -1)
    wO = lambda P: (lambda k, m: bone(hips=1) * (1 - k) + (bone(yu0=1) * (1 - m) + bone(yu1=1) * m) * k)(ss(.98, .86, P[:, 1:2]), ss(.80, .62, P[:, 1:2])); K.gen(grid(P), 4600, KIN, wO, kage=0); B = P.copy(); B[..., 2] = zf - .030; K.add(grid(B[::12, ::-8]), KURO, wO, kage=0); [K.add(tube(P[::5, i], .0075, 6), KIN, wO, kage=0) for i in (0, -1)]; K.add(tube(P[-1], .010, 6), KIN, wO)
    for i in range(9): x = (i - 4) / 4 * .098; z0 = zf[-1, 20]; K.add(tube([[x, .072, z0], [x * 1.03, .045, z0 + .002], [x * 1.05, .018, z0 + .003]], [.004, .009, .003], 6), KIN, wO)
    # 掛け布
    nu, nv = 520, 200; A, Vv = np.meshgrid(np.arange(nu) / nu * 2 * PI, np.linspace(0, 1, nv)); from scipy.ndimage import gaussian_filter1d as gf; M9 = mantoP(A, Vv); M9 = gf(gf(M9, 1.3, 0, mode='nearest'), 1.6, 1, mode='wrap'); K.gen(grid(M9, wrap=True), 12500, ISHI, wM); a = A[0, ::5]; o1 = 0 * a + 1; K.add(grid(np.stack([mantoP(a, o1), mantoP(a, o1, -.014), uchi9(mantoP, a[None], o1[None] * .97, .008)[0], uchi9(mantoP, a[None], o1[None] * .7, .008)[0]]), wrap=True), KURO, wM); n = 400; a = np.arange(n) / n * 2 * PI
    K.gen(grid(np.stack([mantoP(a, 0 * a + v, h) for v, h in ((.925, -.003), (.925, .007), (.945, .008), (.955, .0035), (.965, .008), (.985, .007), (.985, -.003))]), wrap=True), 2400, KIN, wM)
    # 頭：顔、塞ぐ手、涙、頭巾
    p, q = kao(dict(gaunt=.75, brow=-.4, droop=.8, neck=.9, nose=-.3, scale=dict(jaw=-.08, cheek=-.02)), lv=2); FS9, C9 = 1.46, V(0, 1.712, -.040); T9 = lambda p: atama(p * FS9 + C9); m = (np.abs(p[:, 0]) < .085) & (p[:, 2] > -.02) & (p[:, 1] > -.20); kq = m[q].all(1); u, inv = np.unique(q[kq], return_inverse=True); fp, fi = karu(T9(p[u]), tri(inv.reshape(-1, 4)), 5200); wH = lambda P: (lambda k: HEAD * k + bone(neck=.6, chest=.4) * (1 - k))(ss(1.50, 1.60, P[:, 1:2])); K.add((fp, fi), ISHI, wH, aw=2); T = BVHTree.FromPolygons(fp.tolist(), fi.tolist())
    nq = vnorm(p, tri(q)); e = np.sqrt((p[:, 0] / .067) ** 2 + ((p[:, 1] + .024) / (.092 + .03 * (p[:, 1] < -.024))) ** 2); w9 = np.where(p[:, 2] > .045, ss(.96, 1.10, e), 1.); cz = np.where(p[:, 1] > -.10, 1., 1 + .5 * ss(-.10, -.18, p[:, 1])); an = np.arctan2(p[:, 0], p[:, 1] + .02); fd = ridge(an * 11 / PI + .6 * noise(p, 20., 51) + .8 * (p[:, 2] / .1), .6); c9 = p * np.stack([np.where(np.abs(p[:, 0]) > .073, .073 / np.maximum(np.abs(p[:, 0]), 1e-6), 1.), 0 * an + 1, 0 * an + 1], 1) + nq * (.0065 + .0055 * fd)[:, None]; mk = (w9 > .5) & (p[:, 1] > -.125); kq = mk[q].all(1); u, inv = np.unique(q[kq], return_inverse=True); K.gen((T9(c9[u]), tri(inv.reshape(-1, 4))), 3000, ISHI, wH)
    omote = lambda x, y: (lambda h: V(*h[0]) if h[0] is not None else None)(T.ray_cast(atama(V(x, y, .0) * 1 + C9 + V(0, 0, .6)).tolist(), (V(0, 0, -1) @ TILT.T).tolist(), 1.))
    for n, s in (('L', 1), ('R', -1)):
        up = .010 if s > 0 else -.004; hp, hi = te(n, [(.34, .34, .20), (.30, .36, .22), (.30, .40, .24), (.34, .44, .26)], hiraki=.25 if s > 0 else .45, oya=(-.1, .25, .2), ude=.02, tekubi=-.5); Y = nz(V(-s * .90, .10 - .10 * (s < 0), .40)); Z = nz(V(s * .42, .04, .90)); Z = nz(Z - Y * (Z @ Y)); X = np.cross(Y, Z) * s; F = np.stack([X, Y, Z], 1); w = V(s * .160, .006 + up, .170 + (.016 if s < 0 else 0)); hp = (hp * 1.34) @ F.T + w + C9; K.add(karu(atama(hp), hi[:, ::s], 2500), ISHI, HEAD, aw=2)
        for j, (x0, y1, r) in enumerate(((.040, -.150, .0040), (.054, -.118, .0030), (.028, -.096, .0026))):   # 金の涙
            L = []
            for y in np.linspace(-.036, y1 * 1.12, 26): h = omote(s * (x0 * 1.1 + .006 * sin(y * 60 + j) + .10 * max(0, -.07 - y)), y); h is not None and L.append(h + V(0, 0, .0006))
            if len(L) > 5: L = np.array(L); rr = r * (.75 + .25 * sin(np.linspace(0, 9 + j, len(L)))) ; rr[-3:] *= [1.5, 1.7, .9]; K.add(tube(L, rr, 7, up=(1, 0, 0)), KIN, HEAD)
    def kb(y): return np.where(y > 1.70, clip((2.000 - y) / .300, 0, 1) ** .47, 1 - .10 * ss(1.70, 1.50, y))
    def zukin(p):
        x, y, z = p.T; k = kb(y) + 1e-3; a = np.arctan2(x, -z - .02); fd = .010 * ridge(a * 2.6 + .5 + .25 * noise(p, 6., 31), .6) * ss(1.96, 1.84, y) + .002 * noise(p, 30., 32); o = (np.sqrt((x / (.176 * k)) ** 2 + ((z + .02) / (.205 * k ** .8)) ** 2) - 1) *   .18 * k; ki = kb(y + .030) + 1e-3; i = (np.sqrt((x / (.158 * ki)) ** 2 + ((z + .02) / (.187 * ki ** .8)) ** 2) - 1) * .18 * ki + .02 * (y > 1.962); z1 = .192 + .10 * (y - 1.70) - .30 * ss(1.64, 1.50, y) * .35; hd = .001
        out = np.where(z > -.02, np.maximum(np.abs(x) / (.176 * k) - 1, -1) * .20 * k, o) - fd; inn = np.where(z > -.02, (np.abs(x) / (.158 * ki) - 1) * .18 * ki + .02 * (y > 1.962), i); return np.maximum(np.maximum(np.maximum(out, -inn), z - z1), 1.495 - y) * .8
    zp, zi = sdf(zukin, (-.24, 1.48, -.27), (.24, 2.06, .25), .0052, 5200); K.add((atama(zp), zi), ISHI, wH)
    y = np.concatenate([np.linspace(1.545, 1.93, 34), 2. - .07 * np.linspace(1, .001, 14)[1:] ** 2.2]); zr = .194 + .10 * (y - 1.70) - .105 * ss(1.64, 1.50, y); xr = .167 * kb(y); R = np.concatenate([np.stack([xr, y, zr], 1), np.stack([-xr, y, zr], 1)[::-1]]); K.add((lambda t: (atama(t[0]), t[1]))(tube(R, .0115, 8)), KIN, wH); R2 = R * [.90, .985, 1] + [0, .018, -.004]; K.add((lambda t: (atama(t[0]), t[1]))(tube(R2, .0055, 6)), KIN, wH)
    for i in range(2, len(R) - 1, 3):   # 縁に並ぶ、小さな芯
        c = R[i]; d = nz(V(c[0], (c[1] - 1.70) * .8 if c[1] > 1.70 else 0, 0)); K.add((lambda t: (atama(t[0]), t[1]))(tube([c - d * .004, c + d * .006, c + d * .013, c + d * .017], [.004, .0095, .0085, .001], 6)), KIN, HEAD)
    # 袖：肩から手の先まで一枚。口は大きく垂れる
    from nu import base as b9; J = b9.rig()
    for n in 'LR':
        a0, f0, h0 = J['arm' + n], J['fore' + n], J['hand' + n] - nz(J['hand' + n] - J['fore' + n]) * .03; E = np.array([a0 - (f0 - a0) * .16, a0, a0 + (f0 - a0) * .5, f0, f0 + (h0 - f0) * .5, h0]); sk = [0, .2, .42, .62, .82, 1.]; nv, nu = 88, 120; t = np.linspace(0, 1, nv); c = np.stack([np.interp(t, sk, E[:, i]) for i in range(3)], 1); c[1:-1] = (c[:-2] + 2 * c[1:-1] + c[2:]) / 4; ax = nz(np.gradient(c, axis=0)); u = nz(np.cross(ax, V(0, 0, 1))); w = np.cross(ax, u); TT, AA = np.meshgrid(t, np.arange(nu) / nu * 2 * PI, indexing='ij'); D = u[:, None] * cos(AA)[..., None] + w[:, None] * sin(AA)[..., None]; dn = clip(-D[..., 1], 0, 1)
        def sode(of, TT=TT, AA=AA, c=c, D=D, dn=dn): P0 = np.stack([cos(AA), sin(AA), TT * 5], -1); mw = ridge(TT * 9 + .8 * cos(AA) + .5 * noise(P0, 1.4, 41), .6) * np.exp(-((TT - .60) / .16) ** 2); R = np.interp(TT, sk, [.070, .082, .078, .088, .118, .160]) + dn ** 2 * .22 * clip((TT - .50) / .5, 0, 1) ** 1.6 + .020 * (ridge(AA * 9 / PI + .5 * noise(P0, 1.5, 42), .55) - .4) * ss(.2, 1., TT) + .016 * mw + .002 * noise(P0, 9., 43) + of; return c[:, None] + D * R[..., None]
        kf = ss(.50, .74, TT.reshape(-1, 1)); kc = clip((.24 - TT.reshape(-1, 1)) / .24, 0, 1) * .55; Wq = bone(**{'fore' + n: 1}) * kf + (bone(**{'arm' + n: 1}) * (1 - kc) + bone(**{'clav' + n: 1}) * kc) * (1 - kf); P = sode(0.); fl = np.einsum('i,i', np.cross(P[5, 1] - P[5, 0], P[6, 0] - P[5, 0]), D[5, 0]) > 0; K.gen(grid(P, wrap=True, flip=bool(fl)), 3000, ISHI, Wq); K.add(grid(sode(-.034)[48::6, ::4], wrap=True, flip=not fl), KURO, Wq.reshape(nv, nu, 41)[48::6, ::4].reshape(-1, 41)); wf = bone(**{'fore' + n: 1})
        Lp = [P[-1] - D[-1] * .030, P[-1] + D[-1] * .009, P[-5] + D[-5] * .010, P[-9] + D[-9] * .009, P[-9] - D[-9] * .030]; K.add(grid(np.stack(Lp[::-1])[:, ::2], wrap=True, flip=bool(fl)), KIN, wf)
    # 助けを求めた人の腕。人の一倍半ほど
    kata = []
    for i in range(9): n = 'LR'[i % 2]; g = rg.uniform(.05, .5, (4, 3)) * [1, 1.3, .9]; kata.append(karu(*te(n, g, hiraki=rg.uniform(.3, 1.1), oya=(-.2, rg.uniform(0, .4), .2), ude=.92, lv=1, tekubi=rg.uniform(-.5, .3)), 250))
    basho = []
    for i in range(400):
        v = rg.beta(1.6, 1.0); a = rg.normal(0, 1.25) if i % 3 else rg.uniform(-PI, PI)
        if i % 4 == 0: v = rg.uniform(.05, .95); a = -.95 + 1.35 * (1 - v) + rg.normal(0, .13)
        if abs(omega(a)) < .34 and v < .96: continue
        p = koromo(a, v)
        if all(np.linalg.norm(p - b[2]) > .062 + .02 * (1 - v) for b in basho): basho.append((a, v, p))
        if len(basho) >= 62: break
    for i, (a, v, p) in enumerate(basho):
        hp, hi = kata[i % 9]; o = V(sin(a), 0, cos(a)); Y = nz(V(0, 1, 0) * rg.uniform(.75, 1.2) + o * rg.uniform(.35, .75) + V(rg.normal(0, .22), 0, rg.normal(0, .22))); Z = nz(o * rg.choice([1, -1]) + V(*rg.normal(0, .3, 3))); Z = nz(Z - Y * (Z @ Y)); X = np.cross(Y, Z) * (1 if i % 2 == 0 else -1); k = rg.uniform(.44, .68); ne = hp[:, 1].min(); q = ((hp - V(0, ne, 0)) * k) @ np.stack([X, Y, Z], 0) + p - o * .050 - Y * .03; W = wK(p[None]); K.add((q, hi[:, ::(1 if i % 2 == 0 else -1)]), ISHI, W, aw=2)
    return K
# ================= 置き物：宙の手・袖の先の手と、光背（質：7 白い石 12 金） =================
def ishi_te(mage, oya, na, seed):  # 甲は +y、指は +z、親指は +x。手首の先は、像から折れた割れ口。割れ目に金
    p, i = te('R', mage, hiraki=.35, oya=oya, ude=.20, lv=2, tekubi=.0); k = 5.9; P = p[:, [0, 2, 1]] * k * [1.08, 1.12, 1.] + [0, 0, -.30]; i = i[:, ::-1]; n = vnorm(P, i)
    h = np.abs(noise(P * [1, 1.4, 1], 2.6, seed) + .20 * noise(P, 7., seed + 1)); o = ss(.022, .0, h) * ss(-.05, .25, noise(P, 1.7, seed + 5) + .2); ke = ss(.52, .66, noise(P, 4.2, seed + 7)); P = P - n * (.016 * o + .020 * ke + .0012 * noise(P, 26., seed + 3))[:, None]
    P[:, 2] = np.maximum(P[:, 2], -.46 - .45 * P[:, 0] + .10 * noise(P[:, [0, 1, 1]], 9., seed + 6)); q, j = karu(P, i, 6100); from scipy.spatial import cKDTree; o2 = o[cKDTree(P).query(q)[1]]; K = Kata(); K.add((q, j), np.where(o2 > .55, 12, 7), bone(hips=1)); K.buki(na, rays=32, far=.4)
def kouhai():  # 光背：尖った弓を並べた金の輪と、長短の刃。一か所が欠け落ちている
    K = Kata(); B = bone(hips=1); ke = lambda a: 3.55 < a % (2 * PI) < 4.45; pt = lambda a, r, z=0.: V(sin(a) * r, cos(a) * r, z); wa = lambda R, a0, a1, n: np.array([pt(a, R) for a in np.linspace(a0, a1, n)])
    K.add(tube(wa(.40, 0, 2 * PI * 95 / 96, 96), .020, 6, closed=True, flat=.8), 7, B); K.add(tube(wa(.435, 0, 2 * PI * 95 / 96, 96), .0085, 5, closed=True), 12, B); K.add(tube(wa(.365, 0, 2 * PI * 95 / 96, 96), .0060, 5, closed=True), 12, B); K.add(tube(wa(.79, 4.47 - 2 * PI, 3.52, 110), .0165, 6, flat=1.3), 12, B); K.add(tube(wa(.755, 4.50 - 2 * PI, 3.40, 100), .0065, 5), 12, B); n = 24
    for i in range(n):
        a = i * 2 * PI / n; d = 2 * PI / n
        if not ke(a + d / 2):   # 尖った弓と、中の三つ葉
            t = np.linspace(0, 1, 9); f = lambda s: np.array([pt(a + d / 2 + s * d / 2 * (1 - x ** 2.2), .435 + .315 * x, .004) for x in t]); K.add(tube(f(1), .0085, 5), 12, B); K.add(tube(f(-1), .0085, 5), 12, B); c = pt(a + d / 2, .555, .004); K.add(tube(np.array([c + V(sin(x), cos(x), 0) * .026 for x in np.arange(8) / 8 * 2 * PI]), .0055, 4, closed=True), 12, B)
        if ke(a): continue
        L = (.42 if i % 4 == 0 else .29 if i % 2 == 0 else .15) * (.45 if i in (5, 18) else 1); r0 = .80; x = V(cos(a), -sin(a), 0); w = .030 if i % 2 == 0 else .018; z = V(0, 0, 1); s0 = [0, .12, .62, 1.]; ww = [.55, 1., .72, .02]; S = [np.stack([pt(a, r0 + L * u) + x * w * q, pt(a, r0 + L * u) + z * .012 * q ** .5, pt(a, r0 + L * u) - x * w * q, pt(a, r0 + L * u) - z * .012 * q ** .5]) for u, q in zip(s0, ww)]; K.add(grid(np.stack(S), wrap=True), 12, B)
        K.add(tube([pt(a, .77, .0), pt(a, .77, .034)], [.024, .012], 7), 7, B)
    K.buki('kouhai9', rays=24, far=.2)
def okimono(): ishi_te([(.06, .16, .10), (.02, .14, .10), (.05, .18, .12), (.10, .24, .16)], (-.15, .15, .15), 'te_hira', 3); ishi_te([(1.35, 1.5, .9)] * 4, (.35, .7, .8), 'te_kobushi', 11); ishi_te([(.02, .08, .06), (1.25, 1.5, .9), (1.3, 1.5, .9), (1.35, 1.5, .9)], (.3, .6, .7), 'te_yubi', 19); kouhai()
if __name__ == '__main__':
    if '-w' in sys.argv: okimono(); sys.exit()
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; d = K.out('tk_kami', dict(yu=1, hide=[]), rays=32); m and miru(d, m, eval(os.environ.get('V9', '[((0,.95,0),.35,.02,3.6),((0,.95,0),3.4,.1,3.6),((0,1.68,.08),.3,-.08,1.15)]')), W=560, HH=760)
