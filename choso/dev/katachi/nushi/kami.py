# 都の神「見殺しの神」（docs/98 §14）：開かない幕。頭の天辺から床まで、一枚の濡れた緞帳がまっすぐ落ちる。頭も顔も肩も無い。前の合わせ目が、顔の高さでだけ指二本ぶん開き、内から黒い石の指が、それを閉じようと掛かっている。
#  奥の濡れた目は、大技の前と崩れた時だけ光る（js/tenkuu/kami_nushi.js の me9）。投げなかった縄の束は、肩から床へ引きずる。裾からは、助けを求めた人の白い腕
#  python3 kami.py [-m 画の頭]　→ assets/kami/yo/tk_kami.*
from nu import *
ISHI, KIN, KURO, NUNO, KI, NAWA, HIK, IWA = 51, 52, 53, 56, 69, 3, 18, 29   # 人の腕の白い石、燻した銀の金具、奥の闇、緞帳、黒塗りの木、縄、目の光、濡れた黒い石
rg = np.random.default_rng(7)
ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k          # 丸い山と、鋭い谷
def omega(a): return (a + PI) % (2 * PI) - PI
# ---- 幕：天辺から床まで一枚。v=0 が天辺、1 が床 ----
YT, Y1 = 2.40, .012
_v = [0, .10, .25, .45, .65, .82, .93, 1]; _rx = [.405, .408, .412, .420, .435, .462, .505, .565]; _rz = [.150, .162, .190, .240, .298, .356, .420, .500]   # 肩も首も無い。横に広い一枚の幕が、まっすぐ落ちる
def aki(y): return .0035 + .0360 * np.exp(-np.abs((y - 2.00) / .185) ** 2.6) + .006 * ss(.30, .0, y)   # 合わせ目の半分の幅。顔の所だけ開く
def maku(a, v, of=0., su=1.):
    from scipy.interpolate import PchipInterpolator as PC
    a, v = np.broadcast_arrays(np.asarray(a, float), np.asarray(v, float)); y = YT + (Y1 - YT) * v; ush = clip(-cos(a), 0, 1) ** 1.6; rx, rz = PC(_v, _rx)(v), PC(_v, _rz)(v) + ush * (.08 * v ** 2 + .32 * v ** 7); m = np.interp(v, [0, .5, 1], [3.0, 2.5, 2.1]); q = (np.abs(sin(a)) ** m + np.abs(cos(a)) ** m) ** (-1 / m)   # 角の丸い、平たい筒
    P0 = np.stack([sin(a), y * .9, cos(a)], -1); s9 = a + .16 * sin(2 * a); dr = .34 * noise(P0 * [1, .22, 1], 1.9, 3) + .14 * noise(P0 * [1, .3, 1], 5., 5); n = 29; t = s9 * n / (2 * PI) + dr * (.5 + 1.0 * v) + .32 * sin(3 * a + 1.); k0 = np.floor(t); h = np.mod(sin(k0 * 12.99) * 43758.5, 1); u = np.abs(np.mod(t, 1) - .5) * 2; f1 = (1 - u ** 2.6) * (.45 + .75 * h) - .10 * np.exp(-((u - .55) / .12) ** 2) * h   # 襞：山は細く、谷は深く鋭い。天辺から床まで切れない
    f2 = ridge(2.6 * t + .25 + .3 * noise(P0, 3., 9), .7) * ss(.35, .85, v); d = (.034 + .030 * v) * (f1 - .5) * su + .016 * f2 * v * su + .020 * noise(P0 * [1, 1.4, 1], 1.0, 14) * ss(.05, .4, v) + .0030 * noise(P0 * [1, .35, 1], 15., 11) + .0012 * noise(P0, 45., 12); e = np.abs(omega(a)); d = d * ss(.0, .12, e) + .010 * np.exp(-(e / .11) ** 2)
    kg = 7; tk = np.mod(a / (2 * PI) * kg * 2 + .5, 1); y = y - (.105 * (4 * tk * (1 - tk)) ** .8 + .016 * noise(P0 * [1, 0, 1], 3., 17) - .012 * f1) * ss(.13, 0, v) * su   # 天辺：もう無い鉤に、まだ吊られているように弛む
    return np.stack([sin(a) * q * (rx + d + of), y + .010 * f1 * (v > .985), cos(a) * q * (rz + d + of) - .012], -1)
def hashi(v):  # 縁の角度
    y = YT + (Y1 - YT) * v; return np.arcsin(clip(aki(y) / np.interp(v, _v, _rx), 0, .9))
HEAD = bone(head=1)
def wP(P):  # 天辺は頭、肩、胸、腰、床へ。境は長く取る（一枚の布に、折れ目を作らない）
    y = P[:, 1:2]; h = ss(1.35, 2.15, y) * .55; c = ss(1.02, 1.42, y); k = clip((.92 - y) / .5, 0, 1) * .42; L = clip(.5 + P[:, :1] / .3, 0, 1); lo = bone(hips=1) * (1 - k) + (bone(thighL=1) * L + bone(thighR=1) * (1 - L)) * k; return HEAD * h + (1 - h) * (bone(chest=1) * c + (1 - c) * lo)
def make():
    K = Kata(); nu, nv = 560, 330; U = np.linspace(0, 1, nu); Vv = np.linspace(0, 1, nv)[:, None] ** .95; e = hashi(Vv); A = e + (2 * PI - 2 * e) * U[None]; P = maku(A, Vv); K.gen(grid(P), 34000, NUNO, wP, wear=60, aw=3)
    for q in (0, -1):   # 合わせ目の縁：内へ折り返す厚み
        E = P[:, q]; s = 1 if q == 0 else -1; o = nz(E * [1, 0, 1]); R = np.stack([E, E + o * .006 - V(s, 0, 0) * .003, E - o * .012 - V(s, 0, 0) * .004, E - o * .030 + V(s, 0, 0) * .004, E - o * .060 + V(s, 0, 0) * .030], 1); K.gen(grid(R, flip=q == 0), 2600, NUNO, wP, wear=60, aw=3)
    A2, V2 = np.meshgrid(np.arange(48) / 48 * 2 * PI, np.linspace(.02, .985, 40)); Q = maku(A2, V2, su=0.); c = V(0, 0, -.012); Q = (Q - c) * [.70, 1, .70] + c; K.add(grid(Q, wrap=True), KURO, wP, ao=.2, kage=0)   # 中の闇：前から覗いて見える、奥の面
    an = A[0, ::3]; o1 = 0 * an + 1; K.add(grid(np.stack([maku(an, o1), maku(an, o1, -.016), maku(an, o1 * .99, -.040)])), NUNO, wP, wear=60, aw=3)
    at = A[0, ::2]; o0 = 0 * at; TP = [maku(at, o0), maku(at, o0, -.014), maku(at, o0 + .03, -.030), maku(at, o0 + .05, -.06, su=0.) * [.45, 1, .3], maku(at, o0 + .05, 0, su=0.) * [0, 1, 0] + V(0, 0, -.012)]; K.add(grid(np.stack(TP)[::-1]), KURO, wP, ao=.25)   # 天辺の口。中は闇
    for i in range(14):   # 鉤に掛かっていた輪だけが、弛みの山に残る
        a9 = (i + .5) / 14 * 2 * PI; 
        if i in (3, 9): continue
        p9 = maku(a9, 0.) + V(0, .018, 0); t9 = V(cos(a9), 0, -sin(a9)); K.add(tube(p9 + t9 * (cos(np.arange(16) / 16 * 2 * PI) * .026)[:, None] + V(0, 1, 0) * (sin(np.arange(16) / 16 * 2 * PI) * .030)[:, None], .0058, 6, closed=True, up=nz(np.cross(t9, V(0, 1, 0)))), KIN, wP)
    for v0, v1, h in ((.958, .975, .0075), (.981, .985, .0095)): n = 640; e0 = hashi(v0) + .02; a = np.linspace(e0, 2 * PI - e0, n); K.gen(grid(np.stack([maku(a, 0 * a + v, hh) for v, hh in ((v0, -.004), (v0, h), (v1, h), (v1, -.004))])), 2000, KIN, wP)   # 裾の重りの、燻した銀
    # 目：闇の奥に一つ。濡れた玉。光は yG（ふだんは零）
    ec = V(.020, 1.998, .098); r = .058; K.add(sdf(lambda p: np.linalg.norm(p - ec, axis=1) - r, ec - .068, ec + .068, .0060, 1000), HIK, HEAD, ao=1., aw=2, kage=0); d9 = nz(V(-.16, -.22, 1)); X = nz(np.cross(V(0, 1, 0), d9)); Yy = np.cross(d9, X); aa = np.arange(22) / 22 * 2 * PI
    for h0, h1, m, w in ((.02, .26, IWA, 1), (.26, .43, HIK, 1), (.43, .52, IWA, 1)): K.add(grid(np.stack([ec + (d9 * cos(h) + (X * cos(aa)[:, None] + Yy * sin(aa)[:, None]) * sin(h)) * (r + .0006) for h in (h0, (h0 + h1) / 2, h1)]), wrap=True, flip=True), m, HEAD, ao=1., aw=w, kage=0)
    # 内から掛かる、黒い石の指。両の縁を、内へ引き寄せる
    r9 = np.random.default_rng(4)
    for s, y0, dy, L9 in ((1, 1.868, .0320, (1.02, 1.34, 1.42, 1.16)), (-1, 2.130, .0310, (1.18, 1.44, 1.36, 1.00))):
        for i in range(4):
            y = y0 + dy * (i - 1.5) + r9.normal(0, .002); v = (y - YT) / (Y1 - YT); e = hashi(np.array([v]))[0]; g = lambda a, o: maku(np.array([a * s]), np.array([v]), o)[0] + V(0, 0, 0); E = g(e, 0.); w = L9[i]; dr9 = -.006 * (i - 1.5) * .4
            sg = (i - 1.5) * .0075 + r9.normal(0, .003); F = np.array([V(-s * .020, y - .020, E[2] - .120), V(-s * .010, y - .004, E[2] - .030), V(-s * .002, y + .003, E[2] + .017), g(e + .035, .030) + V(0, .004, 0), g(e + .06 + .150 * w, .033) + V(0, sg * .6, 0), g(e + .06 + .255 * w, .017) + V(0, sg - .008, 0), g(e + .06 + .330 * w, .001) + V(0, sg * 1.3 - .020, 0)])   # 付け根・二つの関節・先。節で折れる
            t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(F, axis=0), axis=1))]; tt = np.linspace(0, t[-1], 48); Q = np.stack([np.interp(tt, t, F[:, q]) for q in range(3)], 1)
            for _ in range(5): Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
            R = np.full(48, .0098); [R.__iadd__(b * np.exp(-((tt - t[q]) / w9) ** 2)) for q, b, w9 in ((3, .0052, .011), (4, .0042, .0095), (5, .0030, .0085))]; R *= np.interp(tt / t[-1], [0, .55, .85, .96, 1], [1.05, 1.02, .84, .56, .08]); u = tt / t[-1]
            K.gen((lambda PI_: (PI_[0] + .0014 * noise(PI_[0] * [1, 1, 1], 60., 8)[:, None], PI_[1]))(tube(Q, R, 14)), 620, IWA, HEAD, wear=120, ao=1., mamoru=1)
            n9 = nz(g(e + .06 + .32 * w, .06) - g(e + .06 + .32 * w, 0)); T9 = nz(Q[-3] - Q[-9]); B9 = np.cross(T9, n9); q = Q[-6] + n9 * .0062; K.add(grid(np.array([[q + T9 * a * .0120 + B9 * b * .0056 * (1 - .25 * a * a) - n9 * .0030 * b * b for b in (-1, -.4, .4, 1)] for a in (-1, -.3, .5, 1.05)])), KURO, HEAD, wear=160, mamoru=1)   # 爪
    # 投げなかった救いの縄：右の肩から床へ落ち、後ろへ引きずる重い束。木の浮きと鉤が付いたまま
    def nawa(C, r, W, k=5):
        C = np.asarray(C); L = np.linalg.norm(np.diff(C, axis=0), axis=1).sum(); T9 = nz(np.gradient(C, axis=0)); a_ = nz(np.cross(T9, V(.13, .3, .95))); b_ = np.cross(T9, a_); h_ = np.linspace(0, L / (r * 7.) * 2 * PI, len(C)); [K.add(tube(C + a_ * (cos(h_ + j * 2.094) * r)[:, None] + b_ * (sin(h_ + j * 2.094) * r)[:, None], r * 1.10, k), NAWA, W, az=60, mamoru=1) for j in range(3)]
    from scipy.interpolate import make_interp_spline as SP; hyou = lambda a, y, o: maku(np.array([a]), np.array([(y - YT) / (Y1 - YT)]), o, su=.6)[0]
    for j in range(7):
        q = r9.uniform(-1, 1, 8); a0 = -1.02 + .085 * (j - 3); lo = .050 + .030 * (j % 2)
        C = [hyou(-2.55 + .06 * j, .98 - .05 * j, .040), hyou(-2.30 + .05 * j, 1.28, .040 + .02 * (j % 2)), hyou(-1.95 + .03 * j, 1.505 + .012 * j, .032 + .022 * (j % 2)), hyou(a0 - .30, 1.560 + .010 * j, .030 + .024 * (j % 2)), hyou(a0, 1.36, lo), hyou(a0 + .10 * q[0], 1.05, lo + .012), hyou(a0 + .13 * q[1], .66, lo + .018), hyou(a0 + .14 * q[2], .28, lo + .028)]
        C += [V(-.60 - .05 * q[3], .045 + .022 * (j % 3), .26 - .06 * j), V(-.78 - .06 * q[4], .030 + .020 * (j % 2), -.05 - .03 * j), V(-.74 + .05 * q[5], .030, -.50 - .05 * j), V(-.50 + .16 * q[6], .026 + .018 * (j % 3), -.95 - .10 * j)] + ([V(-.30 + .3 * q[7], .024, -1.36 - .06 * j)] if j % 2 else [])
        C = np.array(C); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; nawa(SP(t, C, k=3)(np.linspace(0, t[-1], 150)), .0125, wP)
    for y9, a9 in ((1.16, -1.0), (.50, -1.0)):   # 束を括る縄
        o9 = hyou(a9, y9, .062); X9 = V(cos(a9), 0, -sin(a9)); Z9 = V(sin(a9), 0, cos(a9)); h = np.linspace(0, 2 * PI * 5, 90); K.add(tube(o9 + X9 * (cos(h) * .118)[:, None] + Z9 * (sin(h) * .055)[:, None] + V(0, 1, 0) * np.linspace(-.035, .035, 90)[:, None], .0085, 5), NAWA, wP, az=60)
    for c9, d9 in ((hyou(-.80, .80, .125), nz(V(.10, -1, .10))), (V(-.70, .095, -.72), nz(V(.5, .02, -.8))), (hyou(-1.42, .42, .130), nz(V(-.12, -1, .0)))):   # 木の浮き
        y = np.array([-1, -.94, -.6, 0, .6, .94, 1.]); K.add(tube(c9 + d9 * (y * .115)[:, None], np.array([.010, .040, .058, .064, .058, .040, .010]), 14), 64, wP, wear=90); q1 = nz(np.cross(d9, V(.1, .2, 1))); q2 = np.cross(d9, q1); h = np.arange(18) / 18 * 2 * PI; [K.add(tube(c9 + d9 * z9 * .115 + (q1 * cos(h)[:, None] + q2 * sin(h)[:, None]) * .064, .0068, 5, closed=True, up=d9), 55, wP) for z9 in (-.45, .45)]
    # 袖：肩から手の先まで一枚。口は大きく垂れる
    from nu import base as b9; J = b9.rig()
    for n in 'LR':
        a0, f0, h0 = J['arm' + n], J['fore' + n], J['hand' + n] - nz(J['hand' + n] - J['fore' + n]) * .03; E = np.array([a0 - (f0 - a0) * .16, a0, a0 + (f0 - a0) * .5, f0, f0 + (h0 - f0) * .5, h0]); sk = [0, .2, .42, .62, .82, 1.]; nv, nu = 88, 120; t = np.linspace(0, 1, nv); c = np.stack([np.interp(t, sk, E[:, i]) for i in range(3)], 1); c[1:-1] = (c[:-2] + 2 * c[1:-1] + c[2:]) / 4; ax = nz(np.gradient(c, axis=0)); u = nz(np.cross(ax, V(0, 0, 1))); w = np.cross(ax, u); TT, AA = np.meshgrid(t, np.arange(nu) / nu * 2 * PI, indexing='ij'); D = u[:, None] * cos(AA)[..., None] + w[:, None] * sin(AA)[..., None]; dn = clip(-D[..., 1], 0, 1)
        def sode(of, TT=TT, AA=AA, c=c, D=D, dn=dn): P0 = np.stack([cos(AA), sin(AA), TT * 5], -1); mw = ridge(TT * 9 + .8 * cos(AA) + .5 * noise(P0, 1.4, 41), .6) * np.exp(-((TT - .60) / .16) ** 2); R = np.interp(TT, sk, [.060, .078, .076, .084, .104, .132]) + dn ** 2 * .46 * clip((TT - .42) / .58, 0, 1) ** 1.5 + .020 * (ridge(AA * 9 / PI + .5 * noise(P0, 1.5, 42), .55) - .4) * ss(.2, 1., TT) + .016 * mw + .002 * noise(P0, 9., 43) + of; return c[:, None] + D * R[..., None]
        kf = ss(.50, .74, TT.reshape(-1, 1)); kc = clip((.24 - TT.reshape(-1, 1)) / .24, 0, 1) * .55; Wq = bone(**{'fore' + n: 1}) * kf + (bone(**{'arm' + n: 1}) * (1 - kc) + bone(**{'clav' + n: 1}) * kc) * (1 - kf); P = sode(0.); fl = np.einsum('i,i', np.cross(P[5, 1] - P[5, 0], P[6, 0] - P[5, 0]), D[5, 0]) > 0; K.gen(grid(P, wrap=True, flip=bool(fl)), 3000, NUNO, Wq, wear=60, aw=3); K.add(grid(sode(-.034)[48::6, ::4], wrap=True, flip=not fl), KURO, Wq.reshape(nv, nu, 41)[48::6, ::4].reshape(-1, 41)); wf = bone(**{'fore' + n: 1})
        K.add(grid(np.stack([P[-1] - D[-1] * .034, P[-1] - D[-1] * .010, P[-1]]), wrap=True, flip=bool(fl)), NUNO, wf, wear=60, aw=3)
    # 助けを求めた人の腕。人の一倍半ほど
    kata = []
    for i in range(9): n = 'LR'[i % 2]; g = rg.uniform(.05, .5, (4, 3)) * [1, 1.3, .9]; kata.append(karu(*te(n, g, hiraki=rg.uniform(.3, 1.1), oya=(-.2, rg.uniform(0, .4), .2), ude=.92, lv=1, tekubi=rg.uniform(-.5, .3)), 250))
    basho = []
    for i in range(400):
        v = rg.beta(3.4, .9); a = rg.normal(0, 1.25) if i % 3 else rg.uniform(-PI, PI)
        if i % 7 == 0: v = rg.uniform(.35, .95); a = -.95 + 1.35 * (1 - v) + rg.normal(0, .13)
        if abs(omega(a)) < .16 and v < .9 or -1.45 < omega(a) < -.65 and v < .93: continue
        p = maku(a, .42 + .58 * v)
        if all(np.linalg.norm(p - b[2]) > .062 + .02 * (1 - v) for b in basho): basho.append((a, v, p))
        if len(basho) >= 62: break
    for i, (a, v, p) in enumerate(basho):
        hp, hi = kata[i % 9]; o = V(sin(a), 0, cos(a)); Y = nz(V(0, 1, 0) * rg.uniform(.75, 1.2) + o * rg.uniform(.35, .75) + V(rg.normal(0, .22), 0, rg.normal(0, .22))); Z = nz(o * rg.choice([1, -1]) + V(*rg.normal(0, .3, 3))); Z = nz(Z - Y * (Z @ Y)); X = np.cross(Y, Z) * (1 if i % 2 == 0 else -1); k = rg.choice([.50, .62, .80, 1.05], p=[.3, .35, .25, .10]); ne = hp[:, 1].min(); q = ((hp - V(0, ne, 0)) * k) @ np.stack([X, Y, Z], 0) + p - o * .050 - Y * .03; W = wP(p[None]); K.add((q, hi[:, ::(1 if i % 2 == 0 else -1)]), ISHI, W, aw=2)
    return K
# ================= 置き物：宙の手・袖の先の手と、光背（質：7 白い石 12 金） =================
def ishi_te(mage, oya, na, seed):  # 黒い石。甲は +y、指は +z、親指は +x。手首の先は、像から折れた割れ口。割れ目に鉄
    p, i = te('R', mage, hiraki=.35, oya=oya, ude=.20, lv=2, tekubi=.0); k = 5.9; P = p[:, [0, 2, 1]] * k * [1.08, 1.12, 1.] + [0, 0, -.30]; i = i[:, ::-1]; n = vnorm(P, i)
    h = np.abs(noise(P * [1, 1.4, 1], 2.6, seed) + .20 * noise(P, 7., seed + 1)); o = ss(.022, .0, h) * ss(-.05, .25, noise(P, 1.7, seed + 5) + .2); ke = ss(.52, .66, noise(P, 4.2, seed + 7)); P = P - n * (.016 * o + .020 * ke + .0012 * noise(P, 26., seed + 3))[:, None]
    P[:, 2] = np.maximum(P[:, 2], -.46 - .45 * P[:, 0] + .10 * noise(P[:, [0, 1, 1]], 9., seed + 6)); q, j = karu(P, i, 6100); from scipy.spatial import cKDTree; o2 = o[cKDTree(P).query(q)[1]]; K = Kata(); K.add((q, j), np.where(o2 > .55, 1, 8), bone(hips=1)); K.buki(na, rays=32, far=.4)
def okimono(): ishi_te([(.06, .16, .10), (.02, .14, .10), (.05, .18, .12), (.10, .24, .16)], (-.15, .15, .15), 'te_hira', 3); ishi_te([(1.35, 1.5, .9)] * 4, (.35, .7, .8), 'te_kobushi', 11); ishi_te([(.02, .08, .06), (1.25, 1.5, .9), (1.3, 1.5, .9), (1.35, 1.5, .9)], (.3, .6, .7), 'te_yubi', 19)
if __name__ == '__main__':
    if '-w' in sys.argv: okimono(); sys.exit()
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; d = K.out('tk_kami', dict(yu=1, hide=[]), rays=32); m and miru(d, m, eval(os.environ.get('V9', '[((0,1.2,0),.35,.02,4.8),((0,1.2,0),2.2,.1,4.8),((0,2.0,.12),.15,-.04,1.0)]')), W=560, HH=760)
