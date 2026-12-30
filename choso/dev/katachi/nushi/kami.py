# 都の神「見殺しの神」（docs/98 §12）：雨戸を閉めた窓が、そのまま顔。割れた桟の奥から、片目だけがこちらを見ている。体は、下ろした緞帳。背負う輪は、投げなかった救いの縄。裾からは、助けを求めた人の白い腕が伸びる
#  python3 kami.py [-m 画の頭]　→ assets/kami/yo/tk_kami.*
from nu import *
ISHI, KIN, KURO, NUNO, KI, NAWA, HIK, HADA9 = 51, 52, 53, 56, 69, 3, 18, 54   # 人の腕の白い石、燻した銀の金具、奥の闇、緞帳、黒塗りの木、縄、漏れる灯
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
    K = Kata(); nu, nv = 420, 130; A, Vv = np.meshgrid(np.arange(nu) / nu * 2 * PI, np.linspace(0, 1, nv) ** .92); K.gen(grid(koromo(A, Vv), wrap=True), 13500, NUNO, wK, wear=60, aw=2); nu = 236; A2, V2 = np.meshgrid(np.arange(72) / 72 * 2 * PI, np.linspace(0, 1, 8)); q = uchi9(koromo, A2, V2, .014); K.add(grid(q, wrap=True, flip=True), KURO, wK)
    lipo = lambda f, a, v, o: np.stack([f(a, v + 0 * a, o0) for o0 in o]); a = np.arange(nu) / nu * 2 * PI; K.add(grid(np.stack([koromo(a, 1. + 0 * a), koromo(a, 1. + 0 * a, -.016), koromo(a, .985 + 0 * a, -.024)]), wrap=True), NUNO, wK, wear=60, aw=2)
    for v0, v1, h in ((.915, .965, .0065), (.888, .900, .0085)):   # 裾の金の帯
        n = 640; a = np.arange(n) / n * 2 * PI; vv = np.array([v0, v0, v0 * .8 + v1 * .2, (v0 + v1) / 2, v0 * .2 + v1 * .8, v1, v1]); pt = np.abs(((a * 58 / (2 * PI)) % 1) - .5) * 2; hh = np.stack([0 * a - .004, 0 * a + h, 0 * a + h, 0 * a + h * (.55 if v1 - v0 > .03 else 1) + (.004 * (pt > .45) if v1 - v0 > .03 else 0), 0 * a + h, 0 * a + h, 0 * a - .004]); K.gen(grid(np.stack([koromo(a, 0 * a + vv[i], hh[i]) for i in range(7)][::1] if v1 - v0 > .03 else [koromo(a, 0 * a + vv[i], hh[i]) for i in (0, 1, 5, 6)]), wrap=True), 3600 if v1 - v0 > .03 else 1500, KIN, wK)
    # 前へ垂れる長い帯：日の輪と、祈る手の浮き彫り
    nu, nv = 41, 300; U, Vv = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); y = 1.0 - .93 * Vv; vk = clip((Y0 - y) / (Y0 - Y1), 0, 1); wd = .078 + .030 * Vv; base_ = koromo(0 * vk, vk); zf = np.maximum.accumulate(np.max([koromo(0 * vk + q, vk)[..., 2] for q in (-.22, -.12, 0, .12, .22)], 0), 0) + .030
    cel = Vv * 7.; ci = np.floor(cel); cy = (cel % 1 - .5) * .93 / 7; cx = U * wd; rr = np.hypot(cx, cy); an = np.arctan2(cx, cy); hi = .010 * ss(.052, .046, rr) - .008 * ss(.030, .026, rr) * ss(.012, .016, rr) + .006 * ss(.014, .010, rr); hi = hi + .006 * (np.abs(((an * 16 / (2 * PI)) % 1) - .5) > .25) * ss(.046, .043, rr) * ss(.029, .032, rr); hi = np.maximum(hi, .010 * ss(.80, .84, np.abs(U)) - .004 * (np.abs(np.abs(U) - .92) < .04)); P = np.stack([cx, y, zf + hi - .05 * np.abs(U) ** 4 * 0 + .006 * sin(Vv * 7)], -1)
    wO = lambda P: (lambda k, m: bone(hips=1) * (1 - k) + (bone(yu0=1) * (1 - m) + bone(yu1=1) * m) * k)(ss(.98, .86, P[:, 1:2]), ss(.80, .62, P[:, 1:2])); K.gen(grid(P), 4600, KIN, wO, kage=0); B = P.copy(); B[..., 2] = zf - .030; K.add(grid(B[::12, ::-8]), KURO, wO, kage=0); [K.add(tube(P[::5, i], .0075, 6), KIN, wO, kage=0) for i in (0, -1)]; K.add(tube(P[-1], .010, 6), KIN, wO)
    for i in range(9): x = (i - 4) / 4 * .098; z0 = zf[-1, 20]; K.add(tube([[x, .072, z0], [x * 1.03, .045, z0 + .002], [x * 1.05, .018, z0 + .003]], [.004, .009, .003], 6), KIN, wO)
    # 掛け布
    nu, nv = 520, 200; A, Vv = np.meshgrid(np.arange(nu) / nu * 2 * PI, np.linspace(0, 1, nv)); from scipy.ndimage import gaussian_filter1d as gf; M9 = mantoP(A, Vv); M9 = gf(gf(M9, 1.3, 0, mode='nearest'), 1.6, 1, mode='wrap'); K.gen(grid(M9, wrap=True), 12500, NUNO, wM, wear=60, aw=2); a = A[0, ::5]; o1 = 0 * a + 1; K.add(grid(np.stack([mantoP(a, o1), mantoP(a, o1, -.014), uchi9(mantoP, a[None], o1[None] * .97, .008)[0], uchi9(mantoP, a[None], o1[None] * .7, .008)[0]]), wrap=True), KURO, wM); n = 400; a = np.arange(n) / n * 2 * PI
    K.gen(grid(np.stack([mantoP(a, 0 * a + v, h) for v, h in ((.925, -.003), (.925, .007), (.945, .008), (.955, .0035), (.965, .008), (.985, .007), (.985, -.003))]), wrap=True), 2400, KIN, wM)
    # 頭：窓。迫り上がった枠と小さな屋根、閉じた鎧戸が二枚。合わせ目から灯が漏れ、右の割れた桟の奥に目
    w0, ys, yt = .132, 1.800, 1.545; yk = lambda x: ys + np.sqrt(np.maximum(w0 ** 2 - x ** 2, 0)) * 1.25; zf = .150; tk = lambda P: atama(P)
    def add(PI_, m, n=None, **k): P, I = PI_; (K.gen((tk(P), I), n, m, HEAD, **k) if n else K.add((tk(P), I), m, HEAD, **k))
    def waku(p): x, y, z = p.T; ax = np.abs(x); d = np.where(y > ys, np.hypot(x, (y - ys) / 1.25) - w0, np.maximum(ax - w0, yt - y)); f = np.maximum(np.abs(d - .019) - .021 - .004 * (np.abs(z - zf - .010) < .006), np.maximum(-z - .10, z - zf - .022)); return np.maximum(f, np.minimum(-d + .002, 9)) - .0035 * (np.abs(d - .020) < .004) * (z > zf) + .0012 * noise(p, 40., 31)
    add(sdf(waku, (-.19, 1.49, -.12), (.19, 2.04, .19), .0050, 6500), KI); add(sdf(lambda p: np.maximum(np.where(p[:, 1] > ys, np.hypot(p[:, 0], (p[:, 1] - ys) / 1.25) - w0 - .004, np.maximum(np.abs(p[:, 0]) - w0 - .004, yt - p[:, 1])), np.maximum(-p[:, 2] - .11, p[:, 2] + .060)), (-.16, 1.52, -.13), (.16, 2., -.03), .012, 700), KI)
    add(grid(np.array([[[x * w0, y, .02] for x in (-1, 1)] for y in (yt, 1.90)]), flip=True), KURO, ao=.4)
    rs = np.random.default_rng(3)
    for s in (1, -1):   # 鎧戸：枠と、傾いた桟
        f = lambda p: (lambda x, y, z: np.maximum(np.maximum(np.minimum.reduce([np.abs(x - .012), np.abs(x - w0 + .012), np.where(np.abs(y - 1.735) < .013, 0 * y, 9), np.abs(y - yt - .014) , np.abs(y - yk(x) + .015)]) - .0125, np.maximum(-x + .0060, np.maximum(x - w0 + .001, np.maximum(yt - y + .002, y - yk(x) + .001)))), np.abs(z - zf + .010) - .011))(p[:, 0] * s, p[:, 1], p[:, 2]) + .0010 * noise(p * [2, .3, 1], 40., 5); add(sdf(f, (-.14, 1.53, .11), (.14, 1.98, .17), .0045, 3000), KI)
        for i in range(18):
            y = yt + .036 + i * .0215; xm = np.sqrt(max(w0 ** 2 - (max(0, y - ys) / 1.25) ** 2, 0)) - .020
            if xm < .03 or abs(y - 1.735) < .016: continue
            x0, x1 = .022, xm; ware = s < 0 and i in (10, 11, 12)   # 割れた桟：ここから覗く
            for a, b9 in (((x0, x0 + .008), (x1 - .012, x1)) if ware else ((x0, x1),)):
                q = np.array([[a, -1], [b9, -1], [b9, 1], [a, 1]]); t = .5 + rs.normal(0, .05); P = np.array([[s * u, y + v * .0125 * cos(t) + (rs.normal(0, .003) if ware else 0), zf - .012 - v * .0125 * sin(t) + h] for h in (0, .0035) for u, v in q]); I = np.array([[0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6], [0, 4, 5], [0, 5, 1], [1, 5, 6], [1, 6, 2], [2, 6, 7], [2, 7, 3], [3, 7, 4], [3, 4, 0]]); c9 = P.mean(0); fl = np.einsum('ij,ij->i', np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), P[I].mean(1) - c9); I = np.where(fl[:, None] > 0, I, I[:, ::-1]); add((P[I].reshape(-1, 3), np.arange(36).reshape(-1, 3)), KI, wear=170, ao=1.)
        for y in (1.60, 1.86): add(tube([[s * (w0 + .012), y, zf + .016], [s * (w0 - .045), y, zf + .006], [s * (w0 - .062), y + .006, zf + .004]], [.0085, .0065, .003], 6), KIN)
    add(grid(np.array([[[x, y, zf - .030] for x in (-.0085, .0085)] for y in np.linspace(yt + .01, 1.955, 12)]), flip=True), HIK, ao=1., kage=0)   # 合わせ目の灯
    for s9, r9 in ((1, .0), (-1, .0)): add(sdf(lambda p: np.maximum(np.maximum(np.linalg.norm(p - V(-.070, yt + .2685, zf - .054), axis=1) - .0475, -(np.linalg.norm(p - V(-.070, yt + .2685, zf - .054), axis=1) - .0440)), -s9 * (p[:, 1] - yt - .2685) + (.021 if s9 > 0 else .017) - 2.2 * (p[:, 0] + .070) ** 2 * s9 * 0 - 4. * (p[:, 0] + .070) ** 2), V(-.125, yt + .215, .03), V(-.015, yt + .325, .16), .0050, 500), HADA9, wear=60)   # 上下の瞼
    ey = yt + .036 + 11. * .0215; e = V(-.070, ey - .004, zf - .054); add(sdf(lambda p: np.linalg.norm(p - e, axis=1) - .044, e - .054, e + .054, .0062, 900), 35, ao=1.)
    d9 = nz(V(.10, -.18, 1)); X = nz(np.cross(V(0, 1, 0), d9)); Yy = np.cross(d9, X); an = np.arange(20) / 20 * 2 * PI
    for h0, h1, m in ((.02, .24, 29), (.24, .52, HIK)): add(grid(np.stack([e + (d9 * cos(h) + (X * cos(an)[:, None] + Yy * sin(an)[:, None]) * sin(h)) * .0452 for h in (h0, (h0 + h1) / 2, h1)]), wrap=True, flip=True), m, ao=1.)
    for s in (1, -1):   # 切妻の小屋根と、垂れる雫飾り
        U, k = np.meshgrid(np.linspace(0, 1, 26), np.linspace(0, 1, 12)); P = np.stack([s * U * .225, 2.085 - .175 * U ** 1.15 + .010 * sin(U * 40) * 0, -.135 + .345 * k], -1); a_, i_, m9 = bane(P, .016); a_, i_ = (a_, i_) if m9[..., 1].mean() > 0 else bane(P[:, ::-1], .016)[:2]; add((a_, i_), KI); add(tube(P[-1] + V(0, .004, .004), .0085, 6), KIN)
        for i in range(8): u = .10 + .115 * i; o = V(s * u * .225, 2.085 - .175 * u ** 1.15 - .016, .205); add(tube([o, o + V(0, -.020, 0), o + V(0, -.034, 0), o + V(0, -.046, 0)], [.0045, .0060, .0085, .0008], 6), KIN)
    add(tube([[0, 2.075, .19], [0, 2.12, .19], [0, 2.16, .19], [0, 2.235, .19]], [.014, .020, .010, .001], 8), KIN)
    wH = lambda P: (lambda k: HEAD * k + bone(neck=.6, chest=.4) * (1 - k))(ss(1.50, 1.62, P[:, 1:2]))
    # 窓の両脇と後ろへ引いた緞帳：頭巾の代わり。房の付いた縄で括り、肩へ流れて外套に溶ける
    U, k = np.meshgrid(np.linspace(0, 1, 190), np.linspace(0, 1, 90)); A = .98 + (2 * PI - 1.96) * U; P0 = np.stack([sin(A), k * 2, cos(A)], -1); kb = np.exp(-((k - .62) / .13) ** 2); r = .190 + .030 * ss(0, .12, k) - .034 * kb + .115 * ss(.68, 1., k); f9 = ridge(A * 15 / (2 * PI) * 1.6 + .35 * noise(P0, 1.7, 51), .55) - .45; r = r + (.034 - .020 * kb) * f9 * ss(0, .15, k) + .002 * noise(P0, 12., 52); P = np.stack([sin(A) * r * (1 + .30 * ss(.7, 1, k)), 2.02 - .095 * np.abs(sin(A)) - .515 * k + .0 * f9, cos(A) * r * .92 - .02], -1); P9 = tk(P.reshape(-1, 3)).reshape(P.shape); nunoban(K, P9, .010, np.ones(P.shape[:2], bool), 11000, NUNO, wH, wear=60, aw=2)
    L = P9[56, 3:-3:2] + nz((P9[56, 3:-3:2] - tk(V(0, 1.7, -.02))) * [1, 0, 1]) * .010
    for j in range(3): h = np.linspace(0, 170, len(L)) + j * 2.094; K.add(tube(L + nz((L - V(0, 1.7, 0)) * [1, 0, 1]) * (cos(h) * .0085)[:, None] + V(0, 1, 0) * (sin(h) * .0085)[:, None], .0085, 5), NAWA, wH, az=60)
    for e9, s in ((L[0], 1), (L[-1], -1)):
        K.add(tube([e9, e9 + V(s * .004, -.03, .016), e9 + V(s * .006, -.055, .020), e9 + V(s * .006, -.075, .020)], [.008, .010, .017, .015], 8), NAWA, wH, az=60)
        for h in np.arange(12) / 12 * 2 * PI: K.add(tube([e9 + V(s * .006 + cos(h) * .012, -.072, .020 + sin(h) * .012), e9 + V(s * .006 + cos(h) * .017, -.150, .020 + sin(h) * .017)], [.0045, .0030], 4), NAWA, wH, az=60)
    # 袖：肩から手の先まで一枚。口は大きく垂れる
    from nu import base as b9; J = b9.rig()
    for n in 'LR':
        a0, f0, h0 = J['arm' + n], J['fore' + n], J['hand' + n] - nz(J['hand' + n] - J['fore' + n]) * .03; E = np.array([a0 - (f0 - a0) * .16, a0, a0 + (f0 - a0) * .5, f0, f0 + (h0 - f0) * .5, h0]); sk = [0, .2, .42, .62, .82, 1.]; nv, nu = 88, 120; t = np.linspace(0, 1, nv); c = np.stack([np.interp(t, sk, E[:, i]) for i in range(3)], 1); c[1:-1] = (c[:-2] + 2 * c[1:-1] + c[2:]) / 4; ax = nz(np.gradient(c, axis=0)); u = nz(np.cross(ax, V(0, 0, 1))); w = np.cross(ax, u); TT, AA = np.meshgrid(t, np.arange(nu) / nu * 2 * PI, indexing='ij'); D = u[:, None] * cos(AA)[..., None] + w[:, None] * sin(AA)[..., None]; dn = clip(-D[..., 1], 0, 1)
        def sode(of, TT=TT, AA=AA, c=c, D=D, dn=dn): P0 = np.stack([cos(AA), sin(AA), TT * 5], -1); mw = ridge(TT * 9 + .8 * cos(AA) + .5 * noise(P0, 1.4, 41), .6) * np.exp(-((TT - .60) / .16) ** 2); R = np.interp(TT, sk, [.070, .082, .078, .088, .118, .160]) + dn ** 2 * .22 * clip((TT - .50) / .5, 0, 1) ** 1.6 + .020 * (ridge(AA * 9 / PI + .5 * noise(P0, 1.5, 42), .55) - .4) * ss(.2, 1., TT) + .016 * mw + .002 * noise(P0, 9., 43) + of; return c[:, None] + D * R[..., None]
        kf = ss(.50, .74, TT.reshape(-1, 1)); kc = clip((.24 - TT.reshape(-1, 1)) / .24, 0, 1) * .55; Wq = bone(**{'fore' + n: 1}) * kf + (bone(**{'arm' + n: 1}) * (1 - kc) + bone(**{'clav' + n: 1}) * kc) * (1 - kf); P = sode(0.); fl = np.einsum('i,i', np.cross(P[5, 1] - P[5, 0], P[6, 0] - P[5, 0]), D[5, 0]) > 0; K.gen(grid(P, wrap=True, flip=bool(fl)), 3000, NUNO, Wq, wear=60, aw=2); K.add(grid(sode(-.034)[48::6, ::4], wrap=True, flip=not fl), KURO, Wq.reshape(nv, nu, 41)[48::6, ::4].reshape(-1, 41)); wf = bone(**{'fore' + n: 1})
        Lp = [P[-1] - D[-1] * .030, P[-1] + D[-1] * .009, P[-5] + D[-5] * .010, P[-9] + D[-9] * .009, P[-9] - D[-9] * .030]; K.add(grid(np.stack(Lp[::-1])[:, ::2], wrap=True, flip=bool(fl)), KIN, wf)
    # 助けを求めた人の腕。人の一倍半ほど
    kata = []
    for i in range(9): n = 'LR'[i % 2]; g = rg.uniform(.05, .5, (4, 3)) * [1, 1.3, .9]; kata.append(karu(*te(n, g, hiraki=rg.uniform(.3, 1.1), oya=(-.2, rg.uniform(0, .4), .2), ude=.92, lv=1, tekubi=rg.uniform(-.5, .3)), 250))
    basho = []
    for i in range(400):
        v = rg.beta(3.4, .9); a = rg.normal(0, 1.25) if i % 3 else rg.uniform(-PI, PI)
        if i % 7 == 0: v = rg.uniform(.05, .95); a = -.95 + 1.35 * (1 - v) + rg.normal(0, .13)
        if abs(omega(a)) < .34 and v < .96: continue
        p = koromo(a, v)
        if all(np.linalg.norm(p - b[2]) > .062 + .02 * (1 - v) for b in basho): basho.append((a, v, p))
        if len(basho) >= 62: break
    for i, (a, v, p) in enumerate(basho):
        hp, hi = kata[i % 9]; o = V(sin(a), 0, cos(a)); Y = nz(V(0, 1, 0) * rg.uniform(.75, 1.2) + o * rg.uniform(.35, .75) + V(rg.normal(0, .22), 0, rg.normal(0, .22))); Z = nz(o * rg.choice([1, -1]) + V(*rg.normal(0, .3, 3))); Z = nz(Z - Y * (Z @ Y)); X = np.cross(Y, Z) * (1 if i % 2 == 0 else -1); k = rg.choice([.50, .62, .80, 1.05], p=[.3, .35, .25, .10]); ne = hp[:, 1].min(); q = ((hp - V(0, ne, 0)) * k) @ np.stack([X, Y, Z], 0) + p - o * .050 - Y * .03; W = wK(p[None]); K.add((q, hi[:, ::(1 if i % 2 == 0 else -1)]), ISHI, W, aw=2)
    return K
# ================= 置き物：宙の手・袖の先の手と、光背（質：7 白い石 12 金） =================
def ishi_te(mage, oya, na, seed):  # 黒い石。甲は +y、指は +z、親指は +x。手首の先は、像から折れた割れ口。割れ目に鉄
    p, i = te('R', mage, hiraki=.35, oya=oya, ude=.20, lv=2, tekubi=.0); k = 5.9; P = p[:, [0, 2, 1]] * k * [1.08, 1.12, 1.] + [0, 0, -.30]; i = i[:, ::-1]; n = vnorm(P, i)
    h = np.abs(noise(P * [1, 1.4, 1], 2.6, seed) + .20 * noise(P, 7., seed + 1)); o = ss(.022, .0, h) * ss(-.05, .25, noise(P, 1.7, seed + 5) + .2); ke = ss(.52, .66, noise(P, 4.2, seed + 7)); P = P - n * (.016 * o + .020 * ke + .0012 * noise(P, 26., seed + 3))[:, None]
    P[:, 2] = np.maximum(P[:, 2], -.46 - .45 * P[:, 0] + .10 * noise(P[:, [0, 1, 1]], 9., seed + 6)); q, j = karu(P, i, 6100); from scipy.spatial import cKDTree; o2 = o[cKDTree(P).query(q)[1]]; K = Kata(); K.add((q, j), np.where(o2 > .55, 1, 8), bone(hips=1)); K.buki(na, rays=32, far=.4)
def kouhai():  # 背負う輪：投げなかった救いの縄。太い綱の巻き束を細い縄で括り、浮きと鉤が付いたまま
    K = Kata(); B = bone(hips=1); r9 = np.random.default_rng(12)
    for j in range(7):   # 綱の巻き。三つ撚り
        R = .50 + .046 * (j % 4) + (.022 if j > 3 else 0); z = .045 * (1 if j > 3 else -.4); n = 260; a = np.arange(n) / n * 2 * PI; rr = R * (1 + .020 * sin(a * 3 + j * 1.3) + .012 * sin(a * 7 + j)); C = np.stack([sin(a) * rr, cos(a) * rr, z + .014 * sin(a * 5 + j * 2)], 1); u = nz(C * [1, 1, 0]); m = int(R * 62)
        for q in range(3): h = a * m + q * 2.094; K.add(tube(C + u * (cos(h) * .0115)[:, None] + V(0, 0, 1) * (sin(h) * .0115)[:, None], .0125, 5, closed=True), 5, B)
    for a0 in (.35, 1.55, 2.60, 3.75, 4.95, 5.75):   # 括り縄
        d = V(sin(a0), cos(a0), 0); c = d * .572; t = np.linspace(0, 1, 60); h = t * 2 * PI * 6; s_ = V(cos(a0), -sin(a0), 0); K.add(tube(c + d * (cos(h) * .118)[:, None] + V(0, 0, 1) * (.018 + sin(h) * .075)[:, None] + s_ * ((t - .5) * .10)[:, None], .0105, 5), 5, B)
    for a0, L in ((.95, .155), (3.05, .165), (5.25, .150)):   # 木の浮き
        d = V(sin(a0), cos(a0), 0); s_ = V(cos(a0), -sin(a0), 0); c = d * .755; y = np.array([-1, -.94, -.6, 0, .6, .94, 1.]); K.add(tube(c + s_ * (y * L)[:, None], np.array([.014, .055, .080, .088, .080, .055, .014]), 12), 3, B); [K.add(tube(c + s_ * (q * L) + (d * cos(h)[:, None] + V(0, 0, 1) * sin(h)[:, None]) * .087, .0100, 5, closed=True, up=s_), 1, B) for q in (-.45, .45) for h in (np.arange(16) / 16 * 2 * PI,)]
    for a0 in (2.05, 4.35): d = V(sin(a0), cos(a0), 0); s_ = V(cos(a0), -sin(a0), 0); h = np.linspace(-.4, 3.6, 18); K.add(tube(d * .66 + d * (.10 + .075 * sin(h))[:, None] + s_ * (.075 * cos(h) - .06)[:, None], np.linspace(.017, .004, 18), 6), 1, B)   # 鉤
    K.yosan(12500, 150); K.buki('kouhai9', rays=24, far=.2)
def okimono(): ishi_te([(.06, .16, .10), (.02, .14, .10), (.05, .18, .12), (.10, .24, .16)], (-.15, .15, .15), 'te_hira', 3); ishi_te([(1.35, 1.5, .9)] * 4, (.35, .7, .8), 'te_kobushi', 11); ishi_te([(.02, .08, .06), (1.25, 1.5, .9), (1.3, 1.5, .9), (1.35, 1.5, .9)], (.3, .6, .7), 'te_yubi', 19); kouhai()
if __name__ == '__main__':
    if '-w' in sys.argv: okimono(); sys.exit()
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; d = K.out('tk_kami', dict(yu=1, hide=[]), rays=32); m and miru(d, m, eval(os.environ.get('V9', '[((0,.95,0),.35,.02,3.6),((0,.95,0),3.4,.1,3.6),((0,1.68,.08),.3,-.08,1.15)]')), W=560, HH=760)
