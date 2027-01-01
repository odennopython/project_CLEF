# 声預かりのゾルムンド（docs/114）：浜の人々の一言を、漏れた鉄ごと体で受けた火の番。体は継いだ鋳鉄、胸から腹へ斜めに裂けた湯口、頭に伏せた割れ鐘、背に割れた土の型の片割れ。二枚の間が、鐘の形に空く
#  python3 zoru.py [-m 画の頭]　（骨は giant。腕が長い。丸い窓・格子・鋲の輪は使わない：『バイオショック』のビッグダディに似る）
from nu import *
from geo import smooth, hemmed, cut_iso
KIN, KURO, HADA, SAKA, TETSU, KAWA, NUNO, HIK, OKI, RENGA, NAWA, SMI = 52, 53, 54, 65, 55, 66, 4, 18, 49, 67, 3, 39
HD, CH, HP, SP = bone(head=1), bone(chest=1), bone(hips=1), bone(chest=.45, spine=.55); ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k; rg = np.random.default_rng(53)
JG = {k: V(*x) for k, x in dict(hips=(0, 1, 0), spine=(0, 1.14, -.004), chest=(0, 1.32, -.01), neck=(0, 1.535, .075), head=(0, 1.59, .145)).items()}
for k, x in dict(clav=(.07, 1.5, .01), arm=(.29, 1.48, .005), fore=(.5, 1.13, 0), hand=(.64, .795, .04), thigh=(.125, .952, .004), shin=(.15, .512, .012), foot=(.16, .09, -.016), toe=(.174, .026, .112)).items():
    for n, s in (('L', 1), ('R', -1)): JG[k + n] = V(s * x[0], x[1], x[2])
def make():
    from scipy.spatial import cKDTree
    K = Kata(); b = tatsu(lv=2, grip=(.034, .034)); q, G = b['q'], b['G']; g = lambda *n: G[:, [BN.index(x) for x in n]].sum(1); v = utsusu(b, JG, dict(arm=2.0, fore=2.35, hand=2.05, thigh=1.85, shin=1.95, foot=1.95, toe=1.95, clav=1.3)); kd9 = cKDTree(v[::3]); G3 = G[::3]; J = JG
    def wB(P):
        d, i = kd9.query(np.asarray(P), 24); w = 1 / (d + .02) ** 2; W = (G3[i] * w[..., None]).sum(1) / w.sum(1)[:, None]; ix = [BN.index(x + n) for x in ('arm', 'fore', 'hand', 'thigh', 'shin') for n in 'LR'] + [BN.index('head'), BN.index('neck')]; c = P[:, 1]; core = ss(.40, .28, np.abs(P[:, 0]))[:, None]; m = W[:, ix].sum(1, keepdims=True) * core; W[:, ix] *= 1 - core;  W[:, BN.index('chest')] += m[:, 0] * ss(1.15, 1.32, c); W[:, BN.index('spine')] += m[:, 0] * ss(1.32, 1.15, c) * ss(.98, 1.1, c); W[:, 0] += m[:, 0] * ss(1.1, .98, c); 
        for n in 'LR':  # 腋の下の胴は、腕に引かれない
            ia = [BN.index(x + n) for x in ('fore', 'hand')]; m = W[:, ia].sum(1); W[:, ia] = 0; ia = BN.index('arm' + n); f9 = ss(.27, .37, np.abs(P[:, 0])) * ss(1.24, 1.38, P[:, 1]); m = m + W[:, ia] * (1 - f9); W[:, ia] *= f9; W[:, BN.index('chest')] += m
        return W / W.sum(1, keepdims=True)
    MG9 = rotv(V(0, 0, 1), .20) @ rotv(V(1, 0, 0), .15) @ np.diag([1., 1.22, 1.])   # 板の目：少し傾いた箱形。境が真っ直ぐになる（丸い割れだと、溶岩の岩に見えた）
    # ================= 胴：炉の腹。前の真ん中に焚き口、放射の亀裂
    Cf = V(0, 1.085, .185); fr = V(0, 1.24, .55)
    ku = np.array([[-.215, 1.600], [-.165, 1.540], [-.180, 1.470], [-.100, 1.405], [-.080, 1.358], [-.010, 1.325], [-.015, 1.282], [.045, 1.240], [.060, 1.200]]); kw = np.array([.004, .026, .034, .050, .060, .056, .046, .030, .003])   # 湯口の道（x, y）と幅の半分
    def wari(x, y):  # 裂け目の縁までの遠さ（負＝中）
        o = np.full(np.shape(x), 9.)
        for a_, b_, w0, w1 in zip(ku[:-1], ku[1:], kw[:-1], kw[1:]): e = b_ - a_; t = clip(((x - a_[0]) * e[0] + (y - a_[1]) * e[1]) / (e @ e), 0, 1); o = np.minimum(o, np.hypot(x - a_[0] - t * e[0], y - a_[1] - t * e[1]) - (w0 + (w1 - w0) * t))
        return o
    def ita(u, y, dy, n, seed):  # 鋳鉄の板を段に張った面：u 角度、y 高さ。返り＝面を外へ出す量（平たい板、重ねの段、継ぎ目、鎹、欠け）
        rw = np.floor(y / dy); fy = y / dy - rw; c9 = 2 * np.pi / n; u9 = u / c9 + .5 * (rw % 2); k9 = np.floor(u9); fu = u9 - k9
        rn = np.modf(np.abs(sin(((k9 % n) * 12.99 + rw * 78.2 + seed) * 1.0) * 43758.5))[0]; eu = np.minimum(fu, 1 - fu) * c9; return rn, fy, fu, eu, 1 / cos((fu - .5) * c9) - 1, c9
    def iwa(seed):  # 胴：七枚ずつ五段。下の縁が次の段に被さり、継ぎ目を鎹で留める
        def f(P, h):
            R = .33; x9, z9 = P[:, 0], P[:, 2] + .02; y9 = P[:, 1] + .10 * x9 + .005 * noise(P, 3., seed); u = np.arctan2(x9, z9) + .17; dy = .158
            rn, fy, fu, eu, ko, c9 = ita(u, y9 - .74, dy, 7, seed); o = R * ko - .012 + .030 * (1 - fy) - .012 * ss(.035, .0, fy) + .016 * (rn - .5)
            o = o - .018 * ss(.007, .0, eu * R) * ss(.02, .06, fy)   # 縦の継ぎ目
            sx = np.where(fu < .5, fu, fu - 1) * c9 * R; f1 = np.where(fu < .5, np.floor(u / c9 + .5 * (np.floor((y9 - .74) / dy) % 2)), np.floor(u / c9 + .5 * (np.floor((y9 - .74) / dy) % 2)) + 1) % 7; h1 = np.modf(np.abs(sin(f1 * 3.7 + np.floor((y9 - .74) / dy) * 9.1)) * 437.)[0]
            sy = (fy - .36 - .34 * h1) * dy + sx * (h1 - .5) * .8; ba = np.maximum(np.abs(sx) - .046, np.abs(sy) - .0095 - .012 * ss(.026, .046, np.abs(sx))); o = np.where((h1 > .28) & (np.abs(u) > .95), np.maximum(o, o * .5 + .021 * ss(.006, -.002, ba)), o)   # 鎹：割れ目を跨ぐ、両端の張った鉄（鋲の輪は『バイオショック』に似るので使わない）
            o = o - .020 * ss(.80, .86, rn) * ss(.16, .04, fy + .9 * np.abs(fu - .5) + .05 * noise(P, 22., seed + 2)) - .005 * ss(.55, .75, noise(P, 26., seed + 3))   # 縁の欠けと、鋳肌の荒れ
            return np.where(np.abs(h) < .10, h - o, h)
        return f
    def maku(v_, f_, n, seed):  # 表の上に、ほどよく散った種を撒く
        nn_ = nz(vnorm(v_, f_)); g_ = np.random.default_rng(seed); c_ = [int(g_.integers(len(v_)))]; d_ = np.linalg.norm(v_ - v_[c_[0]], axis=1)
        for _ in range(n - 1): w_ = d_ * g_.uniform(.55, 1., len(v_)); k_ = int(w_.argmax()); c_.append(k_); d_ = np.minimum(d_, np.linalg.norm(v_ - v_[k_], axis=1))
        return v_[c_], nn_[c_]
    def maku_m(v_, q_, m_, n, seed): ix = np.nonzero(m_)[0]; nn_ = nz(vnorm(v_, tri(q_))); g_ = np.random.default_rng(seed); P_ = v_[ix]; c_ = [0]; d_ = np.linalg.norm(P_ - P_[0], axis=1); [(c_.append(int((d_ * g_.uniform(.55, 1., len(P_))).argmax())), d_.__setitem__(slice(None), np.minimum(d_, np.linalg.norm(P_ - P_[c_[-1]], axis=1)))) for _ in range(n - 1)]; return P_[c_], nn_[ix][c_]
    oya = [None]
    def do_(P):
        x, y, z = P.T; h = ell(P, V(0, 1.13, .110), V(.366, .275, .318)); s = smin(ell(P, V(0, 1.42, -.08), V(.330, .240, .250)), ell(P, V(0, 1.55, -.12), V(.230, .175, .190)), .10)
        for n, e in (('L', 1), ('R', -1)): s = smin(s, seg(P, V(e * .15, 1.52, -.03), J['arm' + n] + V(e * .02, .01, 0))[0] - .165, .09); s = smin(s, ell(P, V(e * .135, 1.385, .165), V(.155, .120, .105)), .05)
        s = smin(s, ell(P, V(0, .97, -.03), V(.290, .170, .220)), .08); d = smin(h, s, .045); d = d if oya[0] is None else oya[0](P, d) + .0015 * noise(P, 46., 8); q = wari(x, y) + .010 * noise(P, 14., 9) + .006 * noise(P, 34., 10)
        d = np.where(z > .05, np.maximum(d - .020 * np.exp(-((q - .016) / .016) ** 2), -np.maximum(q, -.105 - d)), d); return d * .8
    oya[0] = iwa(61)
    K.add(sdf(do_, (-.50, .74, -.44), (.50, 1.80, .70), .0075, 30000), SAKA, wB, aw=4)
    # 腕と脚：腕は肘から先が炭。脚は柱
    n9 = vnorm(v, tri(q)); cr = np.abs(noise(v, 8., 21)); vv = v + n9 * (.003 * noise(v, 30., 23))[:, None]
    for n, e in (('L', 1), ('R', -1)):
        for ks, n9_, sd in ((('arm', 'fore'), 30, 71), (('thigh', 'shin'), 24, 75)):
            w = ss(.40, .80, g(*[k_ + n for k_ in ks])); A9 = J[ks[0] + n]; E9 = J[dict(arm='hand', thigh='foot')[ks[0]] + n]; L9 = np.linalg.norm(E9 - A9); ax9 = (E9 - A9) / L9; M9_ = J[ks[1] + n]   # 腕と脛：六角の筒を段に継ぐ
            up = (v - A9) @ ax9 < (M9_ - A9) @ ax9; c0 = np.where(up[:, None], A9, M9_); d0 = np.where(up[:, None], nz(M9_ - A9), nz(E9 - M9_)); r9 = v - c0; r9 = r9 - (r9 * d0).sum(1)[:, None] * d0; rr = np.linalg.norm(r9, axis=1)
            e1 = nz(np.cross(ax9, V(0, 0, 1) if abs(ax9[2]) < .8 else V(1, 0, 0))); e2 = np.cross(ax9, e1); rn, _, fu, eu, ko, c9 = ita(np.arctan2(r9 @ e1, r9 @ e2), np.where(up, .3, 1.3), 1., 5, sd); fy = np.where(up, (r9 * 0 + v - A9) @ ax9 / ((M9_ - A9) @ ax9), (v - M9_) @ ax9 / ((E9 - M9_) @ ax9))
            o9 = np.minimum(rr, .12) * ko * .9 - .010 + .006 * (rn - .5) + .034 * ss(.62, .93, fy) * ss(1.03, .97, fy) - .012 * ss(.010, .0, eu * rr) * ss(.02, .10, fy); vv = vv + n9 * (o9 * w)[:, None]   # 節ごとに一本の長い筒。口が鐘の裾のように開く（細かい輪にすると『ミシュラン』『ダンゴムシ』と言われた）
    for n in 'LR': qq, x, W = kiru(q, g('arm' + n, 'fore' + n, 'hand' + n) > .35, vv, G); K.gen((x, tri(qq)), 11500, SAKA, W, aw=4); qq, x, W = kiru(q, (g('thigh' + n, 'shin' + n, 'foot' + n, 'toe' + n) > .35) & (v[:, 1] < .92), vv, G); K.gen((x, tri(qq)), 5000, SAKA, W, aw=4)
    # ================= 湯口の奥：揺れる鉄の面。縁から垂れて固まった鉄
    tr = BVHTree.FromPolygons(K.L[0]['P'].tolist(), K.L[0]['I'].tolist())
    def mae(x, y, of=0.): h = tr.ray_cast([float(x), float(y), 1.1], [0, 0, -1], 1.6)[0]; return V(x, y, (h[2] if h is not None else .2) + of)
    t9 = np.linspace(0, 8, 41); cx, cy, cw = (np.interp(t9, np.arange(9), q) for q in (ku[:, 0], ku[:, 1], kw)); dx, dy = np.gradient(cx), np.gradient(cy); nl = np.hypot(dx, dy); nx, ny = -dy / nl, dx / nl; s9 = np.linspace(-1, 1, 7)
    zo = np.array([mae(x, y)[2] for x, y in zip(cx, cy)]); zo = np.convolve(np.pad(zo, 3, 'edge'), np.ones(7) / 7, 'valid')
    G9 = np.stack([np.stack([cx + nx * u * (cw + .012), cy + ny * u * (cw + .012), zo + .020 - .016 * u * u + .008 * sin(t9 * 5 + u * 2)], 1) for u in s9]); K.add(grid(G9, flip=True), HIK, SP, ao=1.)
    for k9, L, r9 in ((3.3, .055, .012),):   # 下の縁からだけ、真っ直ぐ短く垂れる（多く絡ませると、小さな人に見えた）
        x0 = np.interp(k9, np.arange(9), ku[:, 0]) - np.interp(k9, np.arange(9), kw) - .026; y0 = np.interp(k9, np.arange(9), ku[:, 1]) - .012; yy = np.linspace(y0, y0 - L, 14); q8 = np.array([mae(x0, y, .004)[2] for y in yy]); q8 = np.maximum.accumulate(np.convolve(np.pad(q8, 2, 'edge'), np.ones(5) / 5, 'valid')[::-1])[::-1] * .5 + q8 * .5; K.add(tube(np.stack([0 * yy + x0, yy, q8], 1), r9 * (1.25 - .55 * np.linspace(0, 1, 14) + .55 * np.linspace(0, 1, 14) ** 5), 8), SAKA, SP, aw=3)
    # ================= 頭：伏せた割れ鐘。割れ目の奥に、腹と同じ火が一つ。下に、焼けた口
    b0 = b['v0']; p = face.sculpt(b0, q, dict(gaunt=.3, age=1., brow=1.2, droop=1., bag=1., nose=1.3, jowl=1., open=.026, scale=dict(jaw=.22, cheek=.18))); Hc = V(0, 1.650, .200); hv = (p - V(0, 1.545, .02)) * [1.42, 1.28, 1.36] @ rotv(V(1, 0, 0), .22).T + Hc; qq, x = kiru(q, (b['G'][:, BN.index('head')] > .5) & (p[:, 1] > 1.43), hv); K.gen((x, tri(qq)), 6000, SAKA, HD, aw=4); mc = (V(0, 1.502, .072) - V(0, 1.545, .02)) * 1.32 @ rotv(V(1, 0, 0), .22).T + Hc; K.add(sdf(lambda P: ell(P, mc, V(.036, .022, .026)), mc - .045, mc + .045, .006, 260), HIK, HD, ao=1.)
    C = Hc + V(0, .048, .004); TL = rotv(V(1, 0, 0), .16) @ rotv(V(0, 0, 1), -.07)
    def rutsubo(P):  # 伏せた割れ鐘：裾が反り、肩が丸い。前に縦の割れ（平たい頂の坩堝は、バケツに見えた）
        l = (P - C) @ TL; x, y, z = l.T; r = np.hypot(x, z); an = np.arctan2(x, z); R = np.interp(y, [-.125, -.105, -.070, .0, .09, .165, .205, .228, .238], [.246, .238, .208, .184, .170, .154, .132, .104, .004]); ka = .030 * np.abs(noise(np.stack([cos(an) * 2, 0 * an, sin(an) * 2], 1), 1.5, 31)) + .050 * np.exp(-((an + 1.5) / .30) ** 2); d = np.maximum(r - R, -.125 - y + ka); d = np.maximum(d, -np.maximum(r - R + .024, y - .200)); w = np.abs(x - .030 - .020 * noise(np.stack([0 * y, y, 0 * y], 1), 16., 33)) - .034 * ss(.135, -.05, y); d = np.maximum(d, -np.maximum(np.maximum(w, -z), y - .130)); return d * .8 - .0055 * ((np.abs(y + .078) < .006) | (np.abs(y + .050) < .004) | (np.abs(y - .150) < .005) | (np.abs(y - .186) < .004)) + .0025 * noise(P, 24., 32)
    K.add(sdf(rutsubo, C - V(.28, .18, .28), C + V(.28, .30, .28), .0070, 5600), TETSU, HD)
    # 吊り手：二本の耳に横木を通す（丸い輪一つだと、深く伏せた時に斜めから乳首に見えた）。横木は片方が折れて短い
    for s9 in (-1, 1): K.add(tube(C + np.array([[s9 * .074, .222, 0], [s9 * .066, .262, 0], [s9 * .062, .300, 0], [s9 * .060, .338, 0]]) @ TL.T, [.026, .021, .019, .016], 7), TETSU, HD)
    K.add(tube(C + np.array([[-.190, .300, .004], [-.185, .300, .004], [-.060, .303, 0], [.060, .306, 0], [.128, .309, -.003], [.133, .312, -.003]]) @ TL.T, [.012, .0235, .0215, .0215, .0235, .009], 6), TETSU, HD)
    for x9 in (-.150, .096): a9 = np.arange(12) / 12 * 2 * PI; K.add(tube(C + np.stack([0 * a9 + x9, .304 + sin(a9) * .027, cos(a9) * .027], 1) @ TL.T, .0075, 5, closed=True), TETSU, HD)
    o = C + V(.036, .005, .140) @ TL.T; K.add(sdf(lambda P: ell((P - o) @ TL + o, o, V(.046, .095, .016)), o - .12, o + .12, .009, 300), HIK, HD, ao=1.)   # 割れ目の奥の火
    for t, L, r9 in ((-.42, .085, .014), (-.22, .050, .011), (.95, .110, .015), (1.20, .060, .011), (-1.9, .075, .013)): o = C + V(sin(t) * .228, -.100, cos(t) * .228) @ TL.T; q = np.linspace(0, 1, 8); K.add(tube(o + V(-sin(t) * .02, -1, -cos(t) * .02) * (q * L)[:, None], r9 * np.array([1.5, 1.05, .8, .7, .7, .85, 1.05, .15]), 7), SAKA, HD, aw=3)

    # ================= 背：割れた鋳型の片割れ二枚。突き固めた土の段と、鉄の帯。間が、鐘の形に空く（山の上の型と同じ形。docs/114）
    MY, MW, MT_ = [1.66, 1.70, 1.76, 1.84, 1.96, 2.12, 2.28, 2.38, 2.45, 2.475, 2.485, 2.525], [.545, .530, .440, .375, .340, .325, .305, .255, .160, .060, .045, .040], .085
    Tm = rotv(V(1, 0, 0), -.10); om = V(0, 1.45, -.50)   # 頭の鐘が、鐘の形の空の裾に収まる高さ（.2 上げると、台が頭の後ろに来て弱い）
    def mado(x, y): return np.where((y > 1.655) & (y < 2.525), np.abs(x) - np.interp(y, MY, MW), .05 + np.maximum(1.655 - y, y - 2.525))   # 鐘の形の空き（負＝空）
    def soto(x, y, e):  # 外の形：下は広く、肩が段になって狭まる。左は頂まで、右は割れて低い
        st = np.select([y < 1.20, y < 1.72, y < 2.18, y < 2.50], [.800, .765, .700, .610], .470); top = np.where(e > 0, 2.72 - .05 * np.floor(np.abs(x) * 7) / 2, 2.60 - 1.05 * clip(np.abs(x) - .40, 0, 1) - .06 * np.floor(np.abs(x) * 9) / 2); return np.maximum(np.abs(x) - st, np.maximum(y - top, .90 + .05 * np.floor(np.abs(x) * 6 + e) % .1 - y))
    for e in (1, -1):
        To = Tm @ rotv(V(0, 0, 1), -e * .006) @ rotv(V(0, 1, 0), -e * .10)
        def kata9(P, e=e, To=To):
            l = (P - om) @ To + V(0, 1.45, 0); x, y, z = l.T; yy9 = y + .016 * noise(np.stack([x, y * .3, 0 * z], 1), 3.5, 90) + .006 * noise(np.stack([x, y, 0 * z], 1), 15., 89); ro = np.floor(yy9 / .046); f = np.abs(yy9 / .046 - ro - .5) * 2; ka = .030 * noise(np.stack([x, y, 0 * z], 1), 9., 91) + .014 * noise(P, 26., 92); d2 = np.maximum(soto(x, y, e) + np.abs(ka) * .9, -mado(x, y) + .006 * noise(P, 40., 93)); d2 = np.maximum(d2, -(x * e) + .005 + .014 * noise(np.stack([0 * y, y, 0 * y], 1), 7., 94)); dz = np.abs(z) - MT_ - .007 * sin(ro * 5.3 + e) + .005 * f ** 5 + .010 * noise(P, 7., 95) + .007 * noise(P, 26., 96) + .022 * ss(.45, .75, noise(P, 5., 97)); hu = .016 * ss(.050, .030, np.abs(d2 + .045)) * (mado(x, y) < .09); return np.maximum(d2, dz - hu) * .75
        K.add(sdf(kata9, V(-.95, .80, -.95), V(.95, 2.88, -.14), .0125, 9500), RENGA, CH, aw=5)
        for y0, x0, x1 in ((1.12, .03, .795), (1.50, .03, .775), (2.02, .345, .710)):   # 割れを締める鉄の帯（平たい）
            xs = np.linspace(x0, x1, 9); pf = [(-.030, MT_ + .006), (-.024, MT_ + .022), (.024, MT_ + .022), (.030, MT_ + .006)]; path = np.r_[[(x, 1) for x in xs], [(x1 + .020, .5), (x1 + .020, -.5)], [(x, -1) for x in xs[::-1]]]
            G8 = np.stack([np.stack([path[:, 0] * e + (path[:, 1] == 0) * 0, 0 * path[:, 0] + y0 + b_, np.where(np.abs(path[:, 1]) == 1, path[:, 1] * c_, path[:, 1] * 2 * c_)], 1) for b_, c_ in pf]); G8 = (G8 - V(0, 1.45, 0)) @ To.T + om; gg = grid(G8, flip=e < 0); K.add(gg, TETSU, CH)
    # 肩に掛ける縄と、型の下から下がる素焼きの鐘
    for s in (1, -1):   # 型を肩の後ろへ括る、短い縄三巻き
        for d9 in (-.045, 0, .045): a_ = np.linspace(0, 2 * PI, 21)[:-1]; K.add(tube(np.stack([0 * a_ + s * .25 + d9, 1.585 + .060 * sin(a_), -.34 + .13 * cos(a_)], 1), .019, 6, closed=True, up=V(1, 0, 0)), NAWA, CH, az=40)
    for i, (x9, k9, L9) in enumerate(((-.62, 1.0, .10), (-.42, 1.15, .16), (-.17, .92, .09), (.20, 1.05, .14), (.45, .95, .08), (.66, 1.12, .17))):
        e9 = om + V(x9, -.50, -.03); o = e9 - V(0, L9 + .105 * k9, 0); ax = nz(V(.06 * (i % 3 - 1), 1, .05)); X = nz(np.cross(ax, V(0, 0, 1))); Yy = np.cross(X, ax); K.add(tube([e9 + V(0, .06, 0), e9, o + ax * .115 * k9], .0060, 5), NAWA, CH)
        def suyaki(P, o=o, ax=ax, X=X, Yy=Yy, k9=k9, i=i): l = (P - o) / k9; y = l @ ax; x1, z1 = l @ X, l @ Yy; r = np.hypot(x1, z1); an = np.arctan2(x1, z1); R = np.interp(y, [-.070, -.058, -.030, .020, .050, .068, .076], [.088, .074, .058, .052, .045, .029, .004]) * (1 + .03 * sin(an * 2 + i)); e = np.maximum(r - R, -.070 - y); e = np.maximum(e, -np.maximum(r - R + .011, y - .046)); e = np.minimum(e, np.hypot(np.hypot(x1, y - .094) - .021, z1) - .0085); return e * k9 * .7 - .0022 * (np.abs(y + .036) < .005) + .0012 * noise(P, 40., 53 + i)
        K.add(sdf(suyaki, o - .15, o + .16, .0070, 1000), RENGA, CH, az=30, aw=2); K.add(tube([o + ax * .03, o - ax * .075 * k9], .0055, 5), TETSU, CH); K.add(tama9(o - ax * .074 * k9, -ax, .017, 1., 8), TETSU, CH)
    # ================= 前掛け：焼け焦げた厚い革。道具が下がる
    U, k = np.meshgrid(np.linspace(-1, 1, 150), np.linspace(0, 1, 60)); P0 = np.stack([U * 2, k * 2, 0 * U], -1); aa = U * (1.05 + .1 * k); f9 = ridge(U * 3.7 + .31 + .55 * k + .5 * noise(P0, 1.3, 61) * (1 + k), .9) - .5; r = .330 + .055 * k + (.003 + .015 * k) * f9 + .006 * noise(P0, 6., 62); P = np.stack([sin(aa) * r * 1.04, .905 - .40 * k, cos(aa) * r * .92 + .055 - .05 * k], -1); lim = .90 + .12 * noise(P0 * [2, 0, 1], 1.4, 63) + .05 * noise(P0 * [8, 0, 1], 1.4, 64); an = noise(P0, 2.1, 65); mk = (k <= lim) & ~np.any([np.abs(U - u0 - .05 * sin(k * 5 + j0)) < (.012 + .050 * k) * (k > .10 + .05 * (j0 % 3)) for j0, u0 in enumerate((-.66, -.24, .20, .62))], axis=0); a_, i_, m = bane(P, .014); f = (m * P * [1, 0, 1]).sum() > 0; a_, i_ = (a_, i_) if f else bane(P[:, ::-1], .014)[:2]; mk = np.tile((mk if f else mk[:, ::-1]).ravel(), 2); i_ = i_[mk[i_].all(1)]; u9, iv = np.unique(i_, return_inverse=True); K.gen((a_[u9], iv.reshape(-1, 3)), 5000, KAWA, lambda R: wYu(R, .88, .8), wear=60)
    U, k = np.meshgrid(np.linspace(0, 1, 260), np.linspace(0, 1, 60)); aa = 1.0 + (2 * PI - 2.0) * U; P0 = np.stack([sin(aa), k * 1.2, cos(aa)], -1); jb = U * 11 + .18 * sin(k * 4 + U * 23); f9 = jb - np.floor(jb) - .5; sr9 = (np.abs(np.abs(f9) - .5) < (.035 + .085 * k) * (k > .08)); r = .312 + .085 * k + .030 * k * sin(np.floor(jb) * 2.4) + .012 * (.25 - f9 ** 2); P = np.stack([sin(aa) * r * 1.05, .900 - .36 * k, cos(aa) * r * .92 + .02 + .07 * k * np.minimum(0, cos(aa))], -1); lim = .88 + .13 * noise(P0 * [1, 0, 1], 3.6, 72) + .07 * noise(P0 * [1, 0, 1], 12., 73); a_, i_, m = bane(P, .010); f = (m * P * [1, 0, 1]).sum() > 0; a_, i_ = (a_, i_) if f else bane(P[:, ::-1], .010)[:2]; mb = (k <= lim) & ~sr9; mk = np.tile((mb if f else mb[:, ::-1]).ravel(), 2); i_ = i_[mk[i_].all(1)]; u9, iv = np.unique(i_, return_inverse=True); K.gen((a_[u9], iv.reshape(-1, 3)), 5500, KAWA, lambda R: wYu(R, .88, .8), wear=60, az=60)
    a = np.arange(60) / 60 * 2 * PI
    for j in range(3): h = a * 24 + j * 2.094; C1 = np.stack([sin(a) * .335, 0 * a + .905, cos(a) * .305 + .040], 1); K.add(tube(C1 + nz(C1 * [1, 0, 1]) * (cos(h) * .015)[:, None] + V(0, 1, 0) * (sin(h) * .015)[:, None], .015, 5, closed=True), NAWA, HP, az=60)
    Wq = HP   # 火鋏と柄杓：腰の真横に短く（前に長く吊ると、膝をついた時に脚の間へ椀が下がった）
    for s in (1, -1): K.add(tube([[.365, .90, .02 + s * .016], [.385, .77, .02 + s * .030], [.390, .68, .02 + s * .010], [.392, .61, .02 + s * .030], [.392, .55, .02 + s * .004]], .0095, 6), TETSU, Wq)
    K.add(tube([[-.365, .92, .02], [-.392, .76, .02], [-.398, .66, .02]], .0105, 7), TETSU, Wq); o = V(-.402, .615, .030); K.add(sdf(lambda Q: np.maximum(np.maximum(ell(Q, o, (.058, .055, .058)), -ell(Q, o, (.047, .044, .047))), Q[:, 1] - o[1] - .012), o - .07, o + .07, .0075, 600), TETSU, Wq)
    return K
def toribe():  # 取鍋：溶けた鉄を汲む長柄の鍋（得物。r138 で技と合わせて持たせる。まだどこからも読まない）。握りは原点、柄は y
    K = Kata(); B = bone(hips=1); TE, TN, NA, HI_ = 1, 0, 5, 15; C = V(.120, 1.66, 0); A_ = nz(V(.90, .43, 0)); U_ = np.cross(V(0, 0, 1), A_); M = np.stack([A_, U_, V(0, 0, 1)], 1)
    lo = lambda P: (P - C) @ M
    K.add(sdf(lambda p: np.maximum(np.hypot(p[:, 0] - .010 * sin(p[:, 1] * 1.9), p[:, 2]) - (.036 + .006 * ss(.9, 1.30, p[:, 1])) - .003 * noise(p, 14., 4), np.maximum(-1.10 - p[:, 1], p[:, 1] - 1.36)), (-.07, -1.13, -.07), (.07, 1.40, .07), .0085, 2600), TE, B)
    for y in (-.98, .44, .86, 1.20): K.add(sdf(lambda p: np.maximum(np.hypot(p[:, 0] - .010 * sin(p[:, 1] * 1.9), p[:, 2]) - .050, np.abs(p[:, 1] - y) - .026) + .002 * noise(p, 60., 7), (-.08, y - .04, -.08), (.08, y + .04, .08), .0075, 300), TN, B)
    t = np.linspace(-.30, .30, 96); K.add(tube(np.stack([cos(t * 150) * .042, t, sin(t * 150) * .042], 1), .0095, 5, up=(0, 1, 0)), NA, B)
    K.add(tube([[-.010, -1.06, -.175], [-.004, -1.09, -.08], [0, -1.10, 0], [0, -1.09, .09], [.006, -1.05, .165]], [.016, .026, .030, .026, .018], 8), TE, B)   # 柄の尻：傾けるための横の取っ手
    # 鍋：口が前へ開く。縁は欠け、片側が注ぎ口に引き出される。厚い壁、内は焼けた殻
    def nabe(P):
        x, y, z = lo(P).T; an = np.arctan2(z, y); r = np.hypot(y, z); de = np.exp(-((an - .25) / .26) ** 2); R = np.interp(x, [-.255, -.235, -.190, -.10, .03, .17, .22], [.004, .100, .160, .205, .228, .236, .240]) * (1 + .05 * sin(an * 3 + 1)) + .085 * de * ss(.05, .19, x); ka = .030 * np.abs(noise(np.stack([cos(an) * 2.2, sin(an) * 2.2, 0 * an], 1), 1.7, 31)) + .085 * np.exp(-((an + 2.2) / .34) ** 2)
        d = np.maximum(r - R, x - .175 + ka - .03 * de); d = np.maximum(d, -np.maximum(r - R + .034, -.195 - x)); return d * .8 - .006 * (np.abs(x + .060) < .010) + .004 * noise(P, 16., 32) + .002 * noise(P, 50., 33)
    K.add(sdf(nabe, C - .36, C + .36, .0095, 4200), TE, B)
    K.add(sdf(lambda P: (lambda l: np.maximum(np.hypot(l[:, 1], l[:, 2]) - .176, np.abs(l[:, 0] + .100 + .020 * noise(P, 9., 41) + .05 * (l[:, 1] + .05)) - .020))(lo(P)), C - .26, C + .26, .0100, 800), HI_, B)   # 冷えきらない鉄の残り
    # 抱える輪と、二股の腕
    a = np.arange(48) / 48 * 2 * PI; K.add(tube(C + np.stack([0 * a - .018, cos(a) * .247, sin(a) * .247], 1) @ M.T, .0205, 7, closed=True, up=A_), TN, B)
    for s9 in (-1, 1):
        K.add(tube([[0, 1.28, s9 * .012], [-.012, 1.36, s9 * .085], [.004, 1.46, s9 * .190], [.055, 1.57, s9 * .252], [C[0] - .010, C[1] - .004, s9 * .272]], [.030, .030, .027, .025, .030], 8), TN, B); K.add(tama9(V(C[0] - .010, C[1] - .004, s9 * .285), V(0, 0, s9), .040, .8), TE, B)
    K.add(tube([[-.005, 1.30, 0], [-.10, 1.40, 0], [-.205, 1.56, 0], [-.235, 1.72, 0], [-.185, 1.845, 0], [-.095, 1.880, 0]], [.030, .029, .026, .022, .016, .003], 7), TN, B)   # 背の鉤：滓を掻き出す
    # 溢れて固まった鉄：縁から外の面を伝い、柄の方へ垂れる
    for an, L, r9 in ((-2.9, .26, .020), (-2.5, .17, .015), (2.75, .33, .023), (2.3, .15, .014), (-.9, .12, .013), (.95, .19, .016)):
        q = np.linspace(0, 1, 9); x9 = .120 - q * L; R9 = np.interp(x9, [-.255, -.190, -.10, .03, .17], [.10, .160, .205, .228, .236]) + .012; aa = an + .10 * sin(q * 4 + an); P9 = C + np.stack([x9, cos(aa) * R9, sin(aa) * R9], 1) @ M.T; K.add(tube(P9, r9 * np.array([.15, 1.35, 1.1, .9, .8, .85, 1.05, 1.2, .1]), 6), TE, B)
    K.add(kusari(np.array([[-.03, 1.20, .05], [-.06, 1.02, .075], [-.055, .88, .07]]), .0075, .050), TN, B)
    for d in K.L:  # 主の丈に合わせて、頭を 1.5 倍、柄を 1.35 倍太く
        P = d['P']; k = ss(1.18, 1.34, P[:, 1])[:, None]; P2 = (P - V(0, 1.28, 0)) * 1.5 + V(0, 1.28, 0); d['P'] = P * V(1.35, 1, 1.35) * (1 - k) + P2 * k
    K.yosan(10500, 150); d = K.buki('toribe', rays=30, far=.12); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; m and miru(d, m, [((0, .45, 0), .0, .05, 6.4), ((0, .45, 0), 1.2, .1, 6.4), ((.12, 1.78, 0), .9, .25, 3.0), ((.12, 1.78, 0), 3.6, .1, 3.0)], W=440, HH=760)
if __name__ == '__main__':
    if '-w' in sys.argv: toribe(); sys.exit()
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; [d.update(wear=60) for d in K.L if d['wear'] is None and d['mat'][0] == TETSU]; K.yosan(101000); d = K.out('tk_zoru', dict(yu=1, hide=[]), rays=30, far=.28); m and miru(d, m, eval(os.environ.get('V9', '[((0,1.05,0),.4,.02,4.6),((0,1.05,0),3.6,.1,4.6),((0,1.50,.1),.35,.02,2.2)]')), W=560, HH=760)
