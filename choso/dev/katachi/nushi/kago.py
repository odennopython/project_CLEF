# 火孕みのガグラード（docs/98 §13）：のちの名は声預かりのゾルムンド（docs/114）。腹は鉄の帯を締めた大きな炉で、預かった声が赤く灯る。背に、声を預けた土の漏斗が三本、割れた鐘と素焼きの小さな鐘を負う。頭には、割れた鐘を伏せて被る
#  python3 kago.py [-m 画の頭]　（骨は giant。腕が長い）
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
    # ================= 胴：炉の腹。前の真ん中に焚き口、放射の亀裂
    Cf = V(0, 1.085, .185); Kd = nz(V(0, .52, 1)); X9 = V(1, 0, 0); Y9 = np.cross(Kd, X9); fr = Cf + Kd * .385   # 炉の口はみぞおちの高さで、少し上を向く（低く前へ突き出すと、嫌な所が光って見えた）
    def do_(P):
        x, y, z = P.T; h = ell(P, Cf, V(.410, .365, .420)); s = smin(ell(P, V(0, 1.42, -.08), V(.330, .240, .250)), ell(P, V(0, 1.55, -.12), V(.230, .175, .190)), .10)
        for n, e in (('L', 1), ('R', -1)): s = smin(s, seg(P, V(e * .15, 1.52, -.03), J['arm' + n] + V(e * .02, .01, 0))[0] - .165, .09); s = smin(s, ell(P, V(e * .135, 1.385, .165), V(.155, .120, .105)), .05)
        s = smin(s, ell(P, V(0, .97, -.03), V(.290, .170, .220)), .08); d = smin(h, s, .045); l = P - fr; r = np.hypot(l @ X9, l @ Y9); d = np.maximum(d, -np.maximum(r - .158, .10 - np.abs(0 * r) - .0 - (l @ Kd) - .24)) ; d = d + .004 * np.abs(noise(P, 7., 6)) + .006 * noise(P, 12., 7) + .003 * noise(P, 36., 8)
        a = np.arctan2(l @ X9, l @ Y9); w = np.abs(noise(np.stack([a * 2.2 + .5 * noise(P, 6., 9), 0 * a, r * 2.], 1), 1.5, 10)); c2 = np.abs(noise(P, 6.5, 11)); return d + .016 * ss(.05, .0, w) * ss(.55, .15, r) * (z > .05) + .010 * ss(.030, .0, c2)
    K.add(sdf(do_, (-.50, .74, -.44), (.50, 1.80, .70), .0080, 25000), SAKA, wB, aw=4)
    # 腕と脚：腕は肘から先が炭。脚は柱
    n9 = vnorm(v, tri(q)); cr = np.abs(noise(v, 8., 21)); vv = v + n9 * (.010 * noise(v, 9., 22) + .004 * noise(v, 30., 23) - .010 * ss(.035, .0, cr))[:, None]
    for n in 'LR': qq, x, W = kiru(q, g('arm' + n, 'fore' + n, 'hand' + n) > .35, vv, G); K.gen((x, tri(qq)), 10500, SAKA, W, aw=4); qq, x, W = kiru(q, (g('thigh' + n, 'shin' + n, 'foot' + n, 'toe' + n) > .35) & (v[:, 1] < .92), vv, G); K.gen((x, tri(qq)), 5000, SAKA, W, aw=4)
    # ================= 焚き口：二重の鉄の輪、格子、奥の火
    a = np.arange(48) / 48 * 2 * PI; ring = lambda r, z: fr + (X9 * sin(a)[:, None] + Y9 * cos(a)[:, None]) * r + Kd * z
    K.add(tube(ring(.192, -.034), .030, 8, closed=True, up=Kd), TETSU, SP); K.add(tube(ring(.158, .002), .017, 7, closed=True, up=Kd), KIN, SP); K.add(grid(np.stack([ring(.158, .0), ring(.150, -.08), ring(.135, -.16), ring(.001, -.17)]), wrap=True, flip=True), HIK, SP, ao=1.)
    for i in range(12): h = i / 12 * 2 * PI; K.add(tama9(fr + (X9 * sin(h) + Y9 * cos(h)) * .194 + Kd * -.006, Kd, .0165, .7, 7), KIN, SP)
    for x in (-.105, -.063, -.021, .021, .063, .105): h = np.sqrt(.158 ** 2 - x * x); K.add(tube([fr + X9 * x + Y9 * y + Kd * (.004 + .014 * (1 - (y / h) ** 2)) for y in np.linspace(-h, h, 7)], .0088, 6), TETSU, SP)
    for y in (-.075, 0, .075): h = np.sqrt(.158 ** 2 - y * y); K.add(tube([fr + Y9 * y + X9 * x + Kd * (.006 + .014 * (1 - (x / h) ** 2)) for x in np.linspace(-h, h, 7)], .0075, 6), TETSU, SP)
    for i in range(26): p = fr + X9 * rg.uniform(-.115, .115) + Y9 * rg.uniform(-.130, -.02) - Kd * rg.uniform(.03, .11); r9 = rg.uniform(.020, .040); K.add(sdf(lambda Q: ell(Q, p, V(r9, r9 * .8, r9)) + .008 * noise(Q, 45., i), p - r9 * 1.5, p + r9 * 1.5, .009, 110), OKI, SP, ao=1.)
    # 焚き口から溢れて固まった鉄
    tr = BVHTree.FromPolygons(K.L[0]['P'].tolist(), K.L[0]['I'].tolist())
    def mae(x, y, of=0.): h = tr.ray_cast([float(x), float(y), .95], [0, 0, -1], 1.4)[0]; return V(x, y, (h[2] if h is not None else .2) + of)
    for x0, L, r in ((.03, .30, .024), (-.045, .20, .018), (.078, .15, .015), (-.09, .11, .013)): yy = np.linspace(fr[1] - .175, fr[1] - .175 - L * .7, 14); K.add(tube([mae(x0 + .010 * sin(y * 40), y, .004) for y in yy], r * (.8 + .5 * np.linspace(0, 1, 14) ** 3 + .1 * sin(np.linspace(0, 14, 14))), 8), SAKA, SP, aw=3)
    # 鉄の帯：腹を締める三本。鋲と、留めの楔
    for y0, tl in ((1.300, -.10), (1.185, .0), (.900, .06)):
        n = 72; h9 = np.arange(n) / n * 2 * PI; L = []
        for t in h9: d = V(sin(t), 0, cos(t)); o = V(0, y0 + tl * cos(t) * .5, .02); c = tr.ray_cast((o + d * .9).tolist(), (-d).tolist(), .9)[0]; L.append(V(*c) if c is not None else o + d * .35)
        L = np.array(L); L = (np.roll(L, 1, 0) + L + np.roll(L, -1, 0)) / 3; N = nz(L - V(0, 1, .02) * [0, 1, 1] - V(0, 1, 0) * (L[:, 1:2] - 1)); N[:, 1] = 0; N = nz(N); k = np.stack([L + N * a_ + V(0, 1, 0) * b_ for a_, b_ in ((-.02, -.034), (.010, -.036), (.016, -.030), (.015, .030), (.009, .036), (-.02, .034))]); dc = np.linalg.norm(L - fr, axis=1); ok = dc > .215; I = grid(k, wrap=True); q9 = I[1] if np.einsum('i,i', np.cross(k[3, 1] - k[2, 1], k[2, 2] - k[2, 1]), N[1]) < 0 else I[1][:, ::-1]; mk = np.tile(ok, 6); q9 = q9[mk[q9].all(1)]; u9, iv = np.unique(q9, return_inverse=True); K.add((I[0][u9], iv.reshape(-1, 3)), TETSU, wB); [K.add(tama9(L[j] + N[j] * .015, N[j], .012, .7, 6), KIN, wB(L[j][None])[0]) for j in range(0, n, 4) if ok[j]]
    # ================= 頭：伏せた割れ鐘。割れ目の奥に、腹と同じ火が一つ。下に、焼けた口
    b0 = b['v0']; p = face.sculpt(b0, q, dict(gaunt=.3, age=1., brow=1.2, droop=1., bag=1., nose=1.3, jowl=1., open=.026, scale=dict(jaw=.22, cheek=.18))); Hc = V(0, 1.650, .200); hv = (p - V(0, 1.545, .02)) * [1.42, 1.28, 1.36] @ rotv(V(1, 0, 0), .22).T + Hc; qq, x = kiru(q, (b['G'][:, BN.index('head')] > .5) & (p[:, 1] > 1.43), hv); K.gen((x, tri(qq)), 6000, SAKA, HD, aw=4); mc = (V(0, 1.502, .072) - V(0, 1.545, .02)) * 1.32 @ rotv(V(1, 0, 0), .22).T + Hc; K.add(sdf(lambda P: ell(P, mc, V(.036, .022, .026)), mc - .045, mc + .045, .006, 260), HIK, HD, ao=1.)
    C = Hc + V(0, .048, .004); TL = rotv(V(1, 0, 0), .16) @ rotv(V(0, 0, 1), -.07)
    def rutsubo(P):  # 伏せた割れ鐘：裾が反り、肩が丸い。前に縦の割れ（平たい頂の坩堝は、バケツに見えた）
        l = (P - C) @ TL; x, y, z = l.T; r = np.hypot(x, z); an = np.arctan2(x, z); R = np.interp(y, [-.125, -.105, -.070, .0, .09, .165, .215, .245, .262], [.246, .238, .208, .184, .170, .152, .116, .066, .004]); ka = .030 * np.abs(noise(np.stack([cos(an) * 2, 0 * an, sin(an) * 2], 1), 1.5, 31)) + .050 * np.exp(-((an + 1.5) / .30) ** 2); d = np.maximum(r - R, -.125 - y + ka); d = np.maximum(d, -np.maximum(r - R + .024, y - .200)); w = np.abs(x - .030 - .020 * noise(np.stack([0 * y, y, 0 * y], 1), 16., 33)) - .034 * ss(.135, -.05, y); d = np.maximum(d, -np.maximum(np.maximum(w, -z), y - .130)); return d * .8 - .0055 * ((np.abs(y + .078) < .006) | (np.abs(y + .050) < .004) | (np.abs(y - .150) < .005)) + .0025 * noise(P, 24., 32)
    K.add(sdf(rutsubo, C - V(.28, .18, .28), C + V(.28, .30, .28), .0070, 5600), TETSU, HD)
    ah = np.linspace(-.35, PI + .35, 13); K.add(tube(C + np.stack([cos(ah) * .050, .268 + sin(ah) * .046, 0 * ah], 1) @ TL.T, .0165, 7), TETSU, HD)   # 竜頭の代わりの、ただの吊り輪
    o = C + V(.036, .005, .140) @ TL.T; K.add(sdf(lambda P: ell((P - o) @ TL + o, o, V(.046, .095, .016)), o - .12, o + .12, .009, 300), HIK, HD, ao=1.)   # 割れ目の奥の火
    for t, L, r9 in ((-.42, .085, .014), (-.22, .050, .011), (.95, .110, .015), (1.20, .060, .011), (-1.9, .075, .013)): o = C + V(sin(t) * .228, -.100, cos(t) * .228) @ TL.T; q = np.linspace(0, 1, 8); K.add(tube(o + V(-sin(t) * .02, -1, -cos(t) * .02) * (q * L)[:, None], r9 * np.array([1.5, 1.05, .8, .7, .7, .85, 1.05, .15]), 7), SAKA, HD, aw=3)

    # ================= 背の三本：浜の人々が一言を預けた、土の漏斗（前は煉瓦の煙突。炉と煙突は使わない。docs/114）。太く重い筒の口だけが開き、縁は厚く欠けている（薄く大きく開くと、ラッパか茸に見えた）。奥は暗い
    for m9, ((x0, y0, z0), (dx, dz), L, r0) in enumerate((((.170, 1.50, -.27), (.42, -.28), .90, .098), ((-.215, 1.46, -.27), (-.86, -.20), .66, .090), ((.0, 1.40, -.34), (.02, -.36), 1.04, .100))):
        o = V(x0, y0, z0); d = nz(V(dx, 1, dz)); X = nz(np.cross(d, V(0, 0, 1))); Yy = np.cross(X, d); R9 = lambda t, r0=r0: r0 * np.interp(t, [0, .10, .45, .66, .80, .91, 1.], [1.20, 1.0, 1.02, 1.12, 1.34, 1.66, 1.98])
        def rou(P, o=o, d=d, X=X, Yy=Yy, L=L, R9=R9, m9=m9): l = P - o; y = l @ d; x, z = l @ X, l @ Yy; r = np.hypot(x, z); an = np.arctan2(x, z); t = clip(y / L, 0, 1); R = R9(t) * (1 + .030 * sin(an * 2 + m9)) + .0016 * sin(y * 2 * PI / .060 + .8 * sin(an + m9)) + .003 * noise(P, 9., 44 + m9); ka = np.exp(-(((an - .9 + m9 * 2.1 + PI) % (2 * PI) - PI) / .42) ** 2) * .060 + .016 * np.abs(noise(np.stack([cos(an) * 1.6, 0 * an + m9, sin(an) * 1.6], 1), 1.4, 43 + m9)); e = np.maximum(r - R, np.maximum(-.05 - y, y - L + ka)); return np.maximum(e, -np.maximum(r - R + .034, L * .42 - y)) * .72
        e9 = o + d * L; lo, hi = np.minimum(o, e9) - .27, np.maximum(o, e9) + .27; K.add(sdf(rou, lo, hi, .0090, 5200), RENGA, CH, aw=2); h = np.arange(24) / 24 * 2 * PI
        for t in (.60, .84): K.add(tube(o + d * (t * L) + (X * cos(h)[:, None] + Yy * sin(h)[:, None]) * (R9(t) + .006), .0125, 6, closed=True, up=d, flat=.6), TETSU, CH); [K.add(tama9(o + d * (t * L) + (X * cos(q) + Yy * sin(q)) * (R9(t) + .016), X * cos(q) + Yy * sin(q), .0125, .7, 6), KIN, CH) for q in np.arange(6) / 6 * 2 * PI]   # 割れを締める鉄の箍
        for t in (.06, .36): [K.add(tube(o + d * (t * L + q * .017) + (X * cos(h)[:, None] + Yy * sin(h)[:, None]) * (R9(t) + .010), .0095, 5, closed=True, up=d), NAWA, CH) for q in (-1, 0, 1)]
        K.add(grid(np.stack([o + d * (L * .46) + (X * cos(h)[:, None] + Yy * sin(h)[:, None]) * q for q in (R9(.46) * .96, .001)]), wrap=True, flip=True), SMI, CH, ao=.35)
    # ================= 負う物：割れた鐘を仰向けに。縁から、声の入った素焼きの小さな鐘が六つ下がる（前は布の包み三つで、赤子に見えた）
    c = V(.02, 1.215, -.520); T9 = rotv(V(1, 0, 0), -.50) @ rotv(V(0, 0, 1), .10); h = np.arange(56) / 56 * 2 * PI
    def kane(P): l = (P - c) @ T9; x, y, z = l.T; r = np.hypot(x, z); R = np.interp(y, [-.20, -.185, -.15, -.05, .05, .12, .165, .195], [.06, .115, .145, .148, .160, .192, .245, .275]); d = np.maximum(r - R, np.maximum(-.19 - y, y - .195)); d = np.maximum(d, -np.maximum(r - R + .032, -.14 - y)); a = np.arctan2(x, -z); w = np.abs(a - .35 - .10 * noise(l * [0, 1, 0], 16., 51)) * r - .009 * ss(-.10, .2, y); return np.maximum(d, -np.maximum(w, -.10 - y)) * .8 - .006 * (np.abs(y - .13) < .006) - .006 * (np.abs(y + .06) < .006) + .0015 * noise(P, 30., 52)
    K.add(sdf(kane, c - .29, c + .29, .0078, 5200), TETSU, CH)
    for a9 in (0, PI / 2, PI / 4): K.add(tube(c + np.stack([.052 * np.cos(h[:29] * 1.) * cos(a9), -.20 - .058 * sin(h[:29]), .052 * np.cos(h[:29]) * sin(a9)], 1) @ T9.T, .014, 6), KIN, CH)
    for i, (a9, k9, L9) in enumerate(((.35, .95, .10), (1.25, 1.10, .15), (2.05, .90, .09), (2.75, 1.15, .17), (3.65, 1.0, .11), (4.55, 1.05, .14))):
        e9 = c + V(sin(a9) * .272, .185, cos(a9) * .272) @ T9.T; n9_ = nz(V(sin(a9), 0, cos(a9)) @ T9.T * [1, 0, 1]); o = e9 + n9_ * .030 - V(0, L9 + .105 * k9, 0); ax = nz(V(0, 1, 0) + n9_ * (-.10 + .05 * (i % 3))); X = nz(np.cross(ax, V(0, 0, 1))); Yy = np.cross(X, ax)
        K.add(tube([e9 - n9_ * .02 + V(0, -.02, 0), e9 + V(0, .012, 0), e9 + n9_ * .026 + V(0, -.02, 0), o + ax * .115 * k9], .0060, 5), NAWA, CH)
        def suyaki(P, o=o, ax=ax, X=X, Yy=Yy, k9=k9, i=i): l = (P - o) / k9; y = l @ ax; x1, z1 = l @ X, l @ Yy; r = np.hypot(x1, z1); an = np.arctan2(x1, z1); R = np.interp(y, [-.070, -.058, -.030, .020, .050, .068, .076], [.088, .074, .058, .052, .045, .029, .004]) * (1 + .03 * sin(an * 2 + i)); e = np.maximum(r - R, -.070 - y); e = np.maximum(e, -np.maximum(r - R + .011, y - .046)); e = np.minimum(e, np.hypot(np.hypot(x1, y - .094) - .021, z1) - .0085); return e * k9 * .7 - .0022 * (np.abs(y + .036) < .005) + .0012 * noise(P, 40., 53 + i)
        K.add(sdf(suyaki, o - .15, o + .16, .0070, 1100), RENGA, CH, az=30, aw=2); K.add(tube([o + ax * .03, o - ax * .075 * k9], .0055, 5), TETSU, CH); K.add(tama9(o - ax * .074 * k9, -ax, .017, 1., 8), TETSU, CH)
    for s in (1, -1): K.add(kusari(np.stack([c + V(s * .245, .17, .0) @ T9.T, V(s * .30, 1.50, -.38), V(s * .285, 1.60, -.20), V(s * .24, 1.68, -.02)]), .0135, .078), TETSU, CH)
    # ================= 前掛け：焼け焦げた厚い革。道具が下がる
    U, k = np.meshgrid(np.linspace(-1, 1, 90), np.linspace(0, 1, 70)); P0 = np.stack([U * 2, k * 2, 0 * U], -1); aa = U * (1.05 + .1 * k); f9 = ridge(U * 2.6 + .5 * noise(P0, 1.3, 61) * (1 + k), .6) - .45; r = .330 + .055 * k + (.006 + .034 * k) * f9 + .006 * noise(P0, 6., 62); P = np.stack([sin(aa) * r * 1.04, .905 - .56 * k, cos(aa) * r * .92 + .055 - .05 * k], -1); lim = .90 + .12 * noise(P0 * [2, 0, 1], 1.4, 63) + .05 * noise(P0 * [8, 0, 1], 1.4, 64); an = noise(P0, 2.1, 65); mk = (k <= lim) & ~((an > .52) & (k > .35)); a_, i_, m = bane(P, .014); f = (m * P * [1, 0, 1]).sum() > 0; a_, i_ = (a_, i_) if f else bane(P[:, ::-1], .014)[:2]; mk = np.tile((mk if f else mk[:, ::-1]).ravel(), 2); i_ = i_[mk[i_].all(1)]; u9, iv = np.unique(i_, return_inverse=True); K.gen((a_[u9], iv.reshape(-1, 3)), 5000, KAWA, lambda R: wYu(R, .88, .8), wear=60)
    U, k = np.meshgrid(np.linspace(0, 1, 130), np.linspace(0, 1, 70)); aa = 1.0 + (2 * PI - 2.0) * U; P0 = np.stack([sin(aa), k * 1.2, cos(aa)], -1); f9 = ridge(aa * 9 / (2 * PI) + .6 * noise(P0, 1.6, 71) * (1 + k), .55) - .45; r = .305 + .07 * k + (.008 + .045 * k) * f9; P = np.stack([sin(aa) * r * 1.05, .900 - .62 * k, cos(aa) * r * .92 + .02 + .20 * k ** 1.3 * np.minimum(0, cos(aa))], -1); lim = .88 + .13 * noise(P0 * [1, 0, 1], 3.6, 72) + .07 * noise(P0 * [1, 0, 1], 12., 73); a_, i_, m = bane(P, .010); f = (m * P * [1, 0, 1]).sum() > 0; a_, i_ = (a_, i_) if f else bane(P[:, ::-1], .010)[:2]; mk = np.tile(((k <= lim) if f else (k <= lim)[:, ::-1]).ravel(), 2); i_ = i_[mk[i_].all(1)]; u9, iv = np.unique(i_, return_inverse=True); K.gen((a_[u9], iv.reshape(-1, 3)), 5500, NUNO, lambda R: wYu(R, .88, .8), wear=60, az=60)
    a = np.arange(60) / 60 * 2 * PI
    for j in range(3): h = a * 24 + j * 2.094; C1 = np.stack([sin(a) * .335, 0 * a + .905, cos(a) * .305 + .040], 1); K.add(tube(C1 + nz(C1 * [1, 0, 1]) * (cos(h) * .015)[:, None] + V(0, 1, 0) * (sin(h) * .015)[:, None], .015, 5, closed=True), NAWA, HP, az=60)
    Wq = lambda R: wYu(R, .88, .7)   # 火鋏と柄杓
    for s in (1, -1): K.add(tube([[.27 + s * .016, .90, .20], [.285 + s * .030, .72, .22], [.29 + s * .010, .60, .225], [.29 + s * .030, .50, .225], [.29 + s * .004, .42, .225]], .0095, 6), TETSU, Wq)
    K.add(tube([[-.27, .92, .20], [-.29, .70, .225], [-.295, .52, .230]], .0105, 7), TETSU, Wq); o = V(-.297, .47, .245); K.add(sdf(lambda Q: np.maximum(np.maximum(ell(Q, o, (.058, .055, .058)), -ell(Q, o, (.047, .044, .047))), Q[:, 1] - o[1] - .012), o - .07, o + .07, .0075, 600), TETSU, Wq)
    # 手首：鎖の切れた鉄の環。足首：鉄の枷
    for n, s in (('L', 1), ('R', -1)):
        for A0, A1, t, r, W in ((J['fore' + n], J['hand' + n], .70, .118, bone(**{'fore' + n: 1})), (J['shin' + n], J['foot' + n], .80, .108, bone(**{'shin' + n: 1}))):
            ax = nz(A1 - A0); c = A0 + (A1 - A0) * t; X = nz(np.cross(ax, V(.1, 0, 1))); Yy = np.cross(ax, X); h = np.arange(30) / 30 * 2 * PI; [K.add(tube(c + ax * z + (X * cos(h)[:, None] + Yy * sin(h)[:, None]) * r, r9, 7, closed=True, up=ax), TETSU, W) for z, r9 in ((-.030, .014), (0, .021), (.030, .014))]
    return K
if __name__ == '__main__':
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; [d.update(wear=60) for d in K.L if d['wear'] is None and d['mat'][0] == TETSU]; K.yosan(101000); d = K.out('tk_kago', dict(yu=1, hide=[]), rays=30, far=.28); m and miru(d, m, eval(os.environ.get('V9', '[((0,1.05,0),.4,.02,4.6),((0,1.05,0),3.6,.1,4.6),((0,1.50,.1),.35,.02,2.2)]')), W=560, HH=760)
