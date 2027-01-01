# 還らずの提督グラスヴェン（docs/98 §9）：山の上で凍った艦隊の長。船ごと凍った吹雪の一瞬のまま止まっている——軍旗も外套の裾も、風に千切れかけた形で固まり、割れた舵輪を背負って歩く
#  python3 tei.py [-m 画の頭] / -w（折れた帆柱）
from nu import *
from geo import smooth, hemmed, cut_iso
KIN, KURO, HADA, NUNO, HO, KOORI, KI, NAWA, TETSU, HIK, FUJI, KAWA = 52, 53, 54, 57, 58, 61, 64, 3, 55, 18, 34, 66
HD, CH, HP, SP = bone(head=1), bone(chest=1), bone(hips=1), bone(chest=.5, spine=.5)
ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k; rg = np.random.default_rng(23); KZ = nz(V(.86, .10, -.50))   # 凍った時の風の向き（体の左後ろへ）
def make():
    K = Kata(); b = tatsu(grip=(.024, .030)); v, q, G, T, J = b['v'], b['q'], b['G'], b['T'], b['J']; g = lambda *n: G[:, [BN.index(x) for x in n]].sum(1); M, t = T['head']; hd = g('head', 'neck'); H9 = lambda x, y, z=.1: M @ V(x, y, z) + t
    def turara(p, L, r, W, k=6, d=None, sd=0):  # 氷柱：節くれて、先は針
        s = np.array([0, .10, .28, .48, .68, .86, 1.]); n = np.array([1.25, 1.0, .86, .60, .42, .20, .02]) * (1 + .16 * sin(s * 23 + sd * 1.7)); d = nz(V(0, -1, 0) if d is None else d); c = np.asarray(p, float) + d * L * s[:, None] + V(1, 0, .6) * (.010 * L * sin(s * 7 + sd))[:, None]; K.add(tube(c, r * n, k), KOORI, W, wear=90)
    # ================= 顔：凍え死んだ老人。目は落ち、頬は削げ、口は号令の途中で開いたまま
    p = face.sculpt(b['v0'], q, dict(gaunt=1.0, age=1.0, brow=.9, droop=.5, bag=.7, neck=.6, nose=.5, open=.012, scale=dict(jaw=-.05, cheek=.02))); w = ss(.35, .9, g('head'))[:, None]; v = v * (1 - w) + (p @ M.T + t) * w; hv = v
    qq, x, W = kiru(q, (hd > .5) & (v[:, 2] > -.02) & (v[:, 1] > 1.53), v, G); K.gen((x, tri(qq)), 9000, HADA, W, wear=60, aw=0)
    for nm in ('eyeL', 'eyeR'):  # 白く濁った目
        e = np.load(base.C + nm + '.npz'); b0 = np.load(base.C + 'body0.npz')['v']; c0 = (b0[:, 0].min() + b0[:, 0].max()) / 2; ev = e['v'].astype(float) - [c0, 0, 0]; K.gen((ev @ M.T + t, tri(e['q'])), 220, 35, HD)
    ey, my, cy = H9(0, 1.571)[1], H9(0, 1.503)[1], H9(0, 1.450)[1]; tr = BVHTree.FromPolygons(v[:].tolist(), tri(q).tolist())
    def omo(x, y): h = tr.ray_cast([float(x), float(y), .6], [0, 0, -1], 1.)[0]; return V(*h) if h is not None else V(x, y, .08)
    # 髭：口のまわりから胸まで。風に吹かれた向きのまま凍った束。先は氷柱
    for i in range(130):
        a = rg.uniform(-1, 1); up = rg.random(); x0 = a * .058; y0 = my - .012 - .040 * up - .012 * (1 - abs(a)) if i > 26 else my + .011 - .004 * abs(a) * 3; x0 = x0 if i > 26 else a * .036; o = omo(x0, y0); L = rg.uniform(.22, .56) * (1 - .45 * abs(a)) if i > 26 else rg.uniform(.07, .15); s = np.linspace(0, 1, 9)
        c = o + np.stack([x0 * .5 * s + (.26 * L + .04) * s ** 1.6, -L * s * (1 - .10 * s), (.024 + .085 * sin(PI * clip(s * 1.15, 0, 1)) - .01 * s)], 1) + V(0, 0, 1) * (.006 * sin(s * 9 + i))[:, None]; r0 = rg.uniform(.0060, .0118) * (1 if i > 26 else .8); m = 7 if i % 3 == 0 else 9
        P, I = tube(c, r0 * np.array([.7, 1.1, 1.2, 1.12, 1., .82, .60, .34, .04]), 6, flat=.8); K.add((P, I), HADA, HD, aw=2, U=np.stack([np.tile(np.r_[np.arange(6)] / 6 * .05 + i * .013, 9)[:len(P)], np.repeat(s, 6)[:len(P)] * L], 1), wear=70)
        if i % 3 == 0: turara(c[6], rg.uniform(.05, .11), r0 * .95, HD, 5, V(.25, -1, 0), i)
    # ================= 帽子：横に張った大きな二角帽。転覆した船の腹の形。前と後ろの二枚の鍔、縁に金の組紐、霜と氷柱
    c = H9(0, 1.566, .0); cz = .022; TL = rotv(V(0, 0, 1), -.09) @ rotv(V(1, 0, 0), .10); bo = lambda P: (P - c) @ TL.T + c + V(0, .004, 0)
    def tsuba(S, U, of=0.):  # S：前 +1 後ろ -1。U,V：横 -1〜1、縦 0〜1（下から）
        def P(u, k):
            u = (u * 2 - 1); X = .440 * np.sign(u) * np.abs(u) ** .92; top = .190 * np.maximum(1 - np.abs(u) ** 2.0, 0) ** .9 + .028 * np.exp(-(u / .20) ** 2) + .012; bot = -.020 - .125 * np.abs(u) ** 2.0 + (.010 if S < 0 else 0); hz = np.sqrt(np.maximum(1 - (X / .446) ** 2, 0)); y = bot + (top + bot * 0 + .085 * 0 - bot - .125 * np.abs(u) ** 2.0) * k
            z = S * (.132 * hz ** 1.3 * (1 - .50 * k ** 1.5) + .018 * sin(PI * k) + of) + .006 * S * sin(u * 9 + S) * k; return np.stack([X, y, z + cz], -1) + V(c[0], c[1], c[2] - .012)
        return P
    for S in (1, -1):
        U, k = np.meshgrid(np.linspace(.004, .996, 90), np.linspace(0, 1, 30)); P = tsuba(S, 0)(U, k); P = P + .0035 * noise(P, 13., 3)[..., None] * V(0, 0, 1); P = bo(P); P = P[:, ::-1] if S > 0 else P; a, i, _ = bane(P if np.cross(P[1, 0] - P[0, 0], P[0, 1] - P[0, 0])[2] * S > 0 else P[:, ::-1], .012); K.gen((a, i), 3000, NUNO, HD, wear=60)
        u = np.linspace(.004, .996, 60); K.add(tube(bo(tsuba(S, 0, .004)(u, 0 * u + .985)), .0105, 6), KIN, HD); u = np.linspace(.05, .95, 44); K.add(tube(bo(tsuba(S, 0, .004)(u, 0 * u + .87)), .0045, 5), KIN, HD)
        for j in range(26):
            u0 = rg.uniform(.02, .98); L = rg.uniform(.03, .10) * (1.5 if abs(u0 - .5) > .36 else 1.); p0 = bo(tsuba(S, 0)(np.array(u0), np.array(.01))); L = L if not (S > 0 and abs(u0 - .5) < .11) else L * .55; turara(p0, L, .0048 + .05 * L, HD, 5, None, j)
        for j in range(15):  # 上の縁に積もった霜の塊
            u0 = rg.uniform(.06, .94); p0 = bo(tsuba(S, 0)(np.array(u0), np.array(.97))); r9 = rg.uniform(.016, .034); K.add(sdf(lambda Q: ell(Q, p0, V(r9 * 1.5, r9 * .45, r9 * .8)) + .010 * noise(Q, 42., j), p0 - r9 * 2, p0 + r9 * 2, .008, 110), KOORI, HD)
    a = np.arange(40) / 40 * 2 * PI; K.gen(grid(np.stack([np.stack([c[0] + sin(a) * r * .95, 0 * a + c[1] + y, c[2] - .004 + cos(a) * r * 1.14], 1) for y, r in ((-.050, .104), (.02, .110), (.08, .100), (.12, .070), (.135, .01))]), wrap=True, flip=True), 400, NUNO, HD)
    p0 = bo(tsuba(1, 0, .010)(np.array(.62), np.array(.60))); K.add(tama9(p0, V(.1, .1, 1), .034, .35, 14), KIN, HD); [K.add(tube([p0 + V(sin(h), cos(h), .1) * .020, p0 + V(sin(h), cos(h), 0) * .048], [.0075, .0010], 5), KIN, HD) for h in np.arange(12) / 12 * 2 * PI]
    K.add(tube([p0, p0 * .6 + bo(tsuba(1, 0, .012)(np.array(.66), np.array(.99))) * .4 + V(0, 0, .008), bo(tsuba(1, 0, .006)(np.array(.67), np.array(1.0)))], .0085, 6), KIN, HD)
    # ================= 外套の胴：厚い羅紗。前は大きな折り返し、二列の釦
    sv = smooth(v, q, 30); s1 = smooth(v, q, 220); w9 = (ss(.2, .8, g('chest', 'spine', 'hips', 'clavL', 'clavR')) * .85 + .45 * g('armL', 'armR', 'foreL', 'foreR'))[:, None]; sv = sv * (1 - w9) + s1 * w9; sn = nz(smooth(vnorm(sv, tri(q)), q, 6)); ua, ub = g('armL', 'foreL'), g('armR', 'foreR'); ar = ua + ub; ude = lambda n: clip(((v - J['fore' + n]) @ nz(J['hand' + n] - J['fore' + n])) / .268, -1, 2)
    fc = np.minimum.reduce([sv[:, 1] - .955 + .6 * ss(.4, .7, g('thighL', 'thighR')) * .0, (.35 - hd) * .1, (.3 - g('handL', 'handR')) * .1, 1.52 - sv[:, 1]]); kd = ridge(np.arctan2(sv[:, 0], sv[:, 2]) * 7 / PI + .5 * noise(sv, 6., 12), .6); kt = ridge(sv[:, 1] * 13 + 7 * np.abs(sv[:, 0]) + .9 * noise(sv, 6., 11), .6); of = .036 + .009 * kt * (.3 + ar) + .010 * kd * (1 - ar) * ss(1.35, 1.1, sv[:, 1]) + .020 * np.exp(-((sv[:, 1] - 1.36) / .10) ** 2) * (1 - ar) + .010 * ar
    x, q2, _, G2 = cut_iso(sv + sn * of[:, None], q, fc, G); x, q2, G2 = hemmed(x, q2, G2, t=.006, lip=.010, r=.002); K.gen((x, tri(q2)), 11000, NUNO, G2, wear=50)
    bt = BVHTree.FromPolygons(x.tolist(), tri(q2).tolist())
    def mae(x, y, of=.006): h = bt.ray_cast([float(x), float(y), .6], [0, 0, -1], 1.)[0]; return (V(*h) if h is not None else V(x, y, .12)) + V(0, 0, of)
    for s in (1, -1):  # 折り返し：胸から開いて、先が凍って跳ねる
        U, k = np.meshgrid(np.linspace(0, 1, 9), np.linspace(0, 1, 24)); P = np.zeros((24, 9, 3))
        for i in range(24):
            y = 1.495 - .46 * i / 23; wd = .030 + .085 * sin(PI * clip((1 - i / 23) * .85 + .10, 0, 1)) ** .8
            for j in range(9): xx = .012 + wd * j / 8 + .028 * (1 - i / 23); o = mae(s * xx, y); P[i, j] = o + V(s * .010, 0, .050) * (j / 8) ** 2 * (.4 + .6 * sin(PI * i / 23)) * (1.3 if s > 0 else .7) + V(0, 0, .004)
        P = P if s > 0 else P[:, ::-1]; a, i, _ = bane(P[::-1], .008); K.gen((a, i), 900, NUNO, CH, aw=2, wear=70); K.add(tube(P[:, 8 if s > 0 else 0], .0062, 5), KIN, CH)
        for y in np.linspace(1.44, 1.07, 6): o = mae(s * (.130 - .05 * (1.44 - y)), y, .0); K.add(tama9(o, V(s * .3, 0, 1), .0170, .7, 9), KIN, SP); 
        for y in np.linspace(1.44, 1.07, 6): o = mae(s * (.130 - .05 * (1.44 - y)), y, .002); e = mae(s * (.185 - .05 * (1.44 - y)), y + .004, .003); K.add(tube([o, (o + e) / 2 + V(0, .002, .003), e], .0055, 5), KIN, SP)
    # 襟：耳まで立つ。左だけ風で開く
    U, k = np.meshgrid(np.linspace(0, 1, 60), np.linspace(0, 1, 14)); A = (.42 + (2 * PI - .84) * U); r = .098 + .055 * k + .020 * k * sin(A * 3 + 1) + .035 * k * clip(sin(A), 0, 1); P = np.stack([sin(A) * r * 1.10, 1.485 + (.165 + .02 * sin(A)) * k * 1.0 - .012 * cos(A) - .05 * clip(cos(A), 0, 1) * k, -.012 + cos(A) * r], -1); a, i, n9 = bane(P, .010); a, i = (a, i) if (n9.reshape(-1, 3) * (P - V(0, 1.5, -.012)).reshape(-1, 3) * [1, 0, 1]).sum() > 0 else bane(P[:, ::-1], .010)[:2]; K.gen((a, i), 1700, NUNO, bone(chest=.85, neck=.15), wear=60); K.add(tube(P[-1], .0070, 5), KIN, bone(chest=.85, neck=.15))
    for i in range(9): h = P[2 + i % 3, 3 + 6 * i]; 
    U, k = np.meshgrid(np.linspace(-1, 1, 16), np.linspace(0, 1, 14)); P = np.stack([U * (.034 + .030 * k), 1.515 - .20 * k, .085 + .062 * ss(0, .5, k) + .012 * ridge(k * 4.5 + .2 * U, .7) - .030 * U ** 2], -1); K.gen(grid(P), 420, HO, CH, wear=60)   # 首布
    U, k = np.meshgrid(np.linspace(-1, 1, 44), np.linspace(0, 1, 34)); yy = 1.46 - .60 * k; P = np.stack([U * (.055 + .080 * ss(0, .45, k) - .010 * k + .02 * ss(.75, 1, k)), yy - .05 * np.abs(U) * ss(.7, 1, k), .118 + .050 * sin(PI * clip(k * 1.25, 0, 1)) - .075 * U ** 2 + .0 * k + .004 * ridge(k * 13 + U, .7) + .035 * ss(.75, 1, k)], -1); a, i, n9 = bane(P, .008); a, i = (a, i) if n9[..., 2].mean() > 0 else bane(P[:, ::-1], .008)[:2]; K.gen((a, i), 1500, HO, SP, wear=60); [K.add(tama9(V(.0, y, .172 - .5 * (y - 1.2) ** 2), V(0, 0, 1), .0105, .7, 8), KIN, SP) for y in np.linspace(1.36, 1.06, 6)]
    # ================= 袖口：大きな折り返しと、手
    for n, s in (('L', 1), ('R', -1)):
        F, Hn = J['fore' + n], J['hand' + n]; ax = nz(Hn - F); L = np.linalg.norm(Hn - F); X = nz(np.cross(ax, V(0, 0, 1))); Y = np.cross(ax, X); U, k = np.meshgrid(np.arange(40) / 40, np.linspace(0, 1, 12)); a = U * 2 * PI; r = np.interp(k, [0, .12, .6, 1], [.062, .088, .100, .106]) + .004 * sin(a * 3 + 5 * k); P = F + ax * ((.42 + .44 * k) * L)[..., None] + (X * cos(a)[..., None] + Y * sin(a)[..., None]) * r[..., None]; f = (np.cross(P[1, 0] - P[0, 0], P[0, 1] - P[0, 0]) @ (P[0, 0] - F - ax * .42 * L)) > 0; Wf = bone(**{'fore' + n: 1}); P = P if f else P[:, ::-1]; a9, i9, _ = bane(P, .010, True); K.gen((a9, i9), 1100, NUNO, Wf, wear=60); [K.add(tube(P[j], rr, 6, closed=True), KIN, Wf) for j, rr in ((-1, .0075), (3, .0045))]
        for j in range(8): turara(P[-1, (j * 5 + 2) % 40], rg.uniform(.03, .085), .0062, Wf, 5, ax * .5 + V(0, -.8, 0), j)
        qq, y, W = kiru(q, g('hand' + n) > .4, v + vnorm(v, tri(q)) * .004, G); K.gen((y, tri(qq)), 3400, KAWA, W)
        # 肩章：大きな板と、氷柱に変わった房
        A0 = J['arm' + n]; Wa = bone(**{'clav' + n: .62, 'arm' + n: .38}); e0 = V(s * .285, 1.535, -.012); an = np.linspace(-PI, PI, 34)[:-1]
        def ita(Q): l = Q - V(s * .215, 1.552, -.012); l = l @ rotv(V(0, 0, 1), s * -.12).T if 0 else l; y = l[:, 1] + .22 * np.maximum(0, s * l[:, 0]) ** 1.2; d = np.maximum(np.minimum(np.hypot(np.maximum(s * l[:, 0] - .055, 0) , l[:, 2]) - .098, 9), np.abs(l[:, 2]) - .062 - .040 * ss(-.02, .06, s * l[:, 0])); d = np.maximum(d, -s * l[:, 0] - .110); return np.maximum(d, np.abs(y) - .013 - .008 * (np.abs(d + .010) < .007)) * .8
        o = V(s * .23, 1.54, -.012); K.add(sdf(ita, o - V(.19, .09, .13), o + V(.19, .09, .13), .0062, 1500), KIN, Wa)
        for j in range(17):
            h = (j / 16 - .5) * 3.5; o = V(s * (.268 + .100 * cos(h)), 1.540 - .036 * cos(h) - .005, -.012 + .100 * sin(h)); L = rg.uniform(.10, .15) + .09 * cos(h) * rg.random(); turara(o, L, .0125, Wa, 6, V(s * .22 * cos(h), -1, .12 * sin(h)), j + 3)
    # ================= 裾：前の開いた長い外套。左後ろへ煽られて、そのまま凍った
    U, k = np.meshgrid(np.linspace(0, 1, 210), np.linspace(0, 1, 90)); A = np.deg2rad(32 + 296 * U); P0 = np.stack([sin(A) * 1.0, k * 1.3, cos(A)], -1); hh = (sin(A) * KZ[0] + cos(A) * KZ[2]); r = .185 + .17 * k ** 1.1 + .20 * k ** 1.7 * clip(hh, -.25, 1); f9 = ridge(A * 9 / (2 * PI) + .5 * noise(P0, 1.4, 21) * (1 + k), .55) - .45; r = r + (.010 + .062 * k ** .9) * f9 + .012 * k * noise(P0, 7., 22); L = .80 - .13 * clip(hh, 0, 1) + .05 * noise(P0 * [1, 0, 1], 2.4, 23)
    P = np.stack([sin(A) * r * 1.06, 1.015 - L * k + .13 * k ** 2.4 * clip(hh, 0, 1) * (1 + .6 * sin(A * 5)), cos(A) * r * .96 - .006], -1) + KZ * (.13 * k ** 1.8)[..., None]; P = P + .0035 * noise(P, 17., 24)[..., None]; lim = .93 + .09 * noise(P0 * [1, 0, 1], 3.4, 25) + .06 * noise(P0 * [1, 0, 1], 11., 26); wK = lambda R: wYu(R, .96, .22); a, i, n9 = bane(P, .011); mk = np.tile((k <= lim).ravel(), 2); F9 = (n9 * P * [1, 0, 1]).sum() > 0; a, i, n9 = (a, i, n9) if F9 else bane(P[:, ::-1], .011); mk = mk if F9 else np.tile((k <= lim)[:, ::-1].ravel(), 2)
    i = i[mk[i].all(1)]; u9, iv = np.unique(i, return_inverse=True); K.gen((a[u9], iv.reshape(-1, 3)), 17000, NUNO, wK, wear=60)
    for e in (0, -1): kk = np.linspace(0, 85, 30).astype(int); K.add(tube(P[kk, e] + V(0, 0, .003), .0085, 6), KIN, wK)
    for j in range(46): c9 = rg.integers(3, 207); r9 = int(clip(lim[0, c9], 0, 1) * 87) - 1; o = P[r9, c9]; turara(o, rg.uniform(.035, .13), rg.uniform(.007, .012), wK, 5, None, j)
    a = np.arange(56) / 56 * 2 * PI; [K.add(tube(np.stack([sin(a) * .190, 0 * a + y, cos(a) * .165 - .004], 1), r9, 7, closed=True), m, bone(hips=.6, spine=.4), aw=2) for y, r9, m in ((1.030, .011, KIN), (1.004, .020, KAWA), (.978, .011, KIN))]; o = V(0, 1.004, .180); K.add(sdf(lambda Q: np.maximum(np.maximum(np.abs(Q[:, 0]) - .050, np.abs(Q[:, 1] - o[1]) - .040), np.maximum(np.abs(Q[:, 2] - o[2]) - .010, -np.maximum(np.abs(Q[:, 0]) - .034, np.abs(Q[:, 1] - o[1]) - .025))), o - .06, o + .06, .005, 260), KIN, HP)
    # ================= 軍旗：左の肩に留まり、左後ろへ煽られたまま凍った。裂けて、下に氷柱
    nu, nv = 150, 80; U, k = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); P0 = np.stack([U * 3, k * 2, 0 * U], -1); o0 = V(.085, 1.545, -.115); o1 = V(.250, 1.10, -.195); e = nz(V(.90, .16, -.52)); nr = nz(np.cross(e, V(0, 1, 0))); wv = .085 * U ** .8 * sin(U * 8.5 + k * 1.6 + .6) + .040 * U * sin(U * 17 + 3 - k * 2.4) + .025 * ridge(k * 4 + .6 * noise(P0, 1.2, 31) + U, .6) * (1 - .4 * U); L = 1.02 + .10 * sin(k * 4); P = o0 + (o1 - o0) * k[..., None] * 1.0 + e * (U * L)[..., None] + V(0, 1, 0) * (.10 * U - .20 * U ** 2 - .16 * U * k + .05 * sin(U * 6 + 1) * U)[..., None] + nr * wv[..., None]; P = P + .003 * noise(P, 20., 32)[..., None] + nr * (.006 * (np.abs((k * 5) % 1 - .5) > .46) + .004 * noise(P0, 9., 36))[..., None]
    lim = 1 - (.13 + .11 * noise(np.stack([k[:, 0] * 9, 0 * k[:, 0], 0 * k[:, 0]], 1), 1., 33) + .09 * np.abs(sin(k[:, 0] * 14 + 1)))[:, None]; ana = noise(P0, 1.7, 34) + .35 * noise(P0, 5., 35); mk = (U < lim) & ~((ana > .56) & (U > .25)); a, i, n9 = bane(P, .009); mk = np.tile(mk.ravel(), 2); i = i[mk[i].all(1)]; u9, iv = np.unique(i, return_inverse=True); K.gen((a[u9], iv.reshape(-1, 3)), 12000, HO, bone(chest=.9, clavL=.1), wear=60, az=np.zeros(1)[0]); wF = bone(chest=.9, clavL=.1)
    K.add(tube(P[0, ::5][U[0, ::5] < lim[0]] + V(0, .003, 0), .0085, 6), NAWA, wF, az=200)
    for j in range(24): c9 = rg.integers(8, int(nu * .8)); o = P[-2, c9]; (U[0, c9] < lim[-2, 0]) and turara(o, rg.uniform(.05, .17), rg.uniform(.007, .013), wF, 5, None, j)
    for j in range(9): c9 = 14 + j * 11; o = P[1, c9]; r9 = .020 + .012 * rg.random(); K.add(sdf(lambda Q: ell(Q, o, V(r9 * 2., r9 * .7, r9)) + .010 * noise(Q, 40., j), o - r9 * 2.3, o + r9 * 2.3, .010, 90), KOORI, wF)
    K.add(tama9(V(.115, 1.525, -.085) + V(.03, .02, 0), V(.5, .7, .1), .040, .5, 14), KIN, CH)
    # ================= 舵輪：右の肩へ傾けて背負う。八本の取っ手、輪の右下は割れ落ち、氷が咬んでいる
    C = V(-.135, 1.475, -.262); R9 = rotv(V(1, 0, 0), .10) @ rotv(V(0, 1, 0), .22) @ rotv(V(0, 0, 1), .16); wo = lambda Q: np.asarray(Q) @ R9.T + C; Rr = .455; gap = (3.75, 4.75); on = lambda h: not (gap[0] < h % (2 * PI) < gap[1])
    def rin(Q):
        l = (Q - C) @ R9; r = np.hypot(l[:, 0], l[:, 1]); h = np.arctan2(l[:, 0], l[:, 1]) % (2 * PI); d = np.maximum(np.abs(r - Rr) - .040, np.abs(l[:, 2]) - .030); d = np.maximum(d, -(np.abs(np.abs(r - Rr) - .020) - .0025) * 0 - (.0045 - np.abs(np.abs(r - Rr) - .022)) * -1 * 0 + d); se = np.abs(((h * 8 / (2 * PI)) % 1) - .5) * 2; d = d + .004 * (se < .03); gp = np.maximum(gap[0] + .06 * noise(Q, 22., 41) - h, h - gap[1] - .06 * noise(Q, 25., 42)) * r; return np.maximum(d, -gp) + .0016 * noise(Q * [1, 1, 1], 40., 43)
    K.add(sdf(rin, C - .58, C + .58, .0098, 6500), KI, CH, wear=None)
    for rr, zz, r0 in ((Rr - .034, .031, .0062), (Rr + .034, .031, .0062), (Rr, .032, .0045)):
        h = np.linspace(gap[1] + .08, gap[0] + 2 * PI - .08, 90); K.add(tube(wo(np.stack([sin(h) * rr, cos(h) * rr, 0 * h - zz], 1)), r0, 5), KIN, CH)
    for i in range(8):
        h = i / 8 * 2 * PI + .20; d = V(sin(h), cos(h), 0); L = 1. if on(h) else .60; s = np.array([.07, .11, .16, .20, .25, .30, .36, .40, .455, .50, .52, .56, .61, .645, .655]); r = np.array([.024, .026, .017, .024, .027, .021, .017, .022, .024, .024, .014, .021, .024, .017, .003]); m = s <= .66 * L; K.add(tube(wo(d * s[m][:, None]), r[m], 9), KI, CH)
        if on(h): K.add(tube(wo(d * np.array([.495, .515])[:, None]), .027, 9), KIN, CH)
        for j in range(3 if on(h) else 0): ss_ = rg.uniform(.15, .62); turara(wo(d * ss_), rg.uniform(.04, .16), .0085, CH, 5, None, i * 3 + j)
    K.add(sdf(lambda Q: (lambda l: np.maximum(np.hypot(l[:, 0], l[:, 1]) - .088 + .010 * (np.abs(np.abs(l[:, 2]) - .02) < .006), np.abs(l[:, 2]) - .048 + .20 * np.hypot(l[:, 0], l[:, 1])))((Q - C) @ R9), C - .11, C + .11, .0070, 700), KIN, CH)
    # 欠けた所を咬む氷の塊。背から右の脇へ
    ks = [(wo(V(sin(h) * Rr, cos(h) * Rr, 0)) + rg.normal(0, .02, 3), rg.uniform(.050, .085)) for h in np.linspace(3.55, 4.95, 7)] + [(V(-.17, 1.28, -.20), .10), (V(-.05, 1.35, -.19), .10), (V(-.24, 1.40, -.18), .075)]
    def kata9(Q):
        d = np.full(len(Q), 9.)
        for (o, r) in ks: n0 = np.round(noise(Q, 9., 5) * 3) / 3; d = smin(d, np.linalg.norm((Q - o) * [1, .85, 1.1], axis=1) - r, .035)
        return d + .020 * np.abs(noise(Q, 17., 51)) + .008 * noise(Q, 45., 52)
    K.add(sdf(kata9, (-.72, .92, -.46), (.12, 1.55, -.04), .0125, 3600), KOORI, CH, wear=60)
    for i in range(13): o, r = ks[i % 7]; turara(o + rg.normal(0, .03, 3) - V(0, r * .6, 0), rg.uniform(.10, .26), rg.uniform(.011, .020), CH, 6, None, i)
    # 担い縄：胸で斜めに交わる二本と、結び目
    for s in (1, -1):
        L = [V(s * .150, 1.545, -.12)]; ys = np.linspace(1.535, 1.10, 13); xs = np.linspace(s * .165, -s * .165, 13)
        for x9, y9 in zip(xs, ys): L.append(mae(x9, y9, .013) if abs(x9) < .17 else V(x9, y9, .1))
        L.append(V(-s * .205, 1.09, -.05)); L = np.array(L); t9 = np.linspace(0, 1, 90); idx = np.linspace(0, 1, len(L)); C9 = np.stack([np.interp(t9, idx, L[:, i]) for i in range(3)], 1); fr = nz(np.cross(np.gradient(C9, axis=0), V(0, .2, 1))); fu = np.cross(nz(np.gradient(C9, axis=0)), fr)
        for j in range(3): h = t9 * 62 + j * 2.094; K.add(tube(C9 + fr * (cos(h) * .0090)[:, None] + fu * (sin(h) * .0090)[:, None], .0088, 5), NAWA, SP, az=200)
    # ================= 長靴
    rg9 = np.random.default_rng(61)
    for n, s in (('L', 1), ('R', -1)):
        S, Ft, To, Th = J['shin' + n], J['foot' + n], J['toe' + n], J['thigh' + n]; qq, y, W = kiru(q, (v[:, 1] < 1.0) & (v[:, 1] > .40) & (v[:, 0] * s > -.012) & (g('thigh' + n, 'shin' + n, 'hips') > .5), sv * .6 + v * .4 + sn * (.020 + .020 * ridge(v[:, 1] * 11 + 6 * v[:, 0] + noise(v, 5., 4), .7) * ss(.95, .8, v[:, 1]))[:, None], G); K.gen((y, tri(qq)), 2300, NUNO, W)
        ax = nz(Ft - S); Lx = np.linalg.norm(Ft - S); U, k = np.meshgrid(np.arange(36) / 36, np.linspace(0, 1, 18)); a = U * 2 * PI; r = np.interp(k, [0, .10, .16, .30, .55, .85, 1.], [.099, .096, .086, .084, .076, .058, .060]) + .005 * ridge(k * 7 + .3 * sin(a), .7) * (k > .3); P = S + V(0, .035, 0) + ax * (k * (Lx + .02))[..., None] + np.stack([sin(a) * r, 0 * a, cos(a) * r + .004], -1); f = (np.cross(P[1, 0] - P[0, 0], P[0, 1] - P[0, 0]) @ (P[0, 0] - S) * V(1, 0, 1)).sum() > 0; P = P if f else P[:, ::-1]; a9, i9, _ = bane(P, .008, True); Ws = bone(**{'shin' + n: 1}); K.gen((a9, i9), 1500, TETSU, Ws, aw=2, wear=70, ao=.6); K.add(tube(P[0], .0075, 6, closed=True), KIN, Ws)
        for j9 in (7, 14): K.add(tube(P[j9][::2] + nz(P[j9][::2] - P[j9].mean(0)) * .004, .0062, 5, closed=True), KIN, Ws)  # 鉄の脛当てと帯金。茶色の革の筒一色だと、裾の間から棒が一本下がって見えた（伏せた審査）
        for m9 in range(9): u9 = rg9.integers(36); turara(P[rg9.integers(1, 10), u9] * 1., rg9.uniform(.07, .17), rg9.uniform(.008, .014), Ws, 5, None, m9)
        ft = np.array([Ft + V(0, .012, -.052), Ft + V(0, .03, .02), Ft + V(s * .004, -.012, .09), To + V(s * .002, .010, .020), To + V(s * .002, .004, .085)]); r = [.048, .058, .056, .050, .034]
        def kutsu(p): d = np.min([seg(p, ft[i], ft[i + 1])[0] - (r[i] + (r[i + 1] - r[i]) * seg(p, ft[i], ft[i + 1])[1]) for i in range(4)], 0); return np.maximum(d, -(p[:, 1] - .004)) - .010 * (p[:, 1] < .022) + .0012 * noise(p, 50., 6)
        K.add(sdf(kutsu, Ft + V(-.09, -.09, -.13), Ft + V(.09, .12, .28), .0080, 1300), TETSU, lambda P, Ft=Ft, n=n: (lambda k: bone(**{'foot' + n: 1}) * (1 - k) + bone(**{'toe' + n: 1}) * k)(ss(Ft[2] + .10, Ft[2] + .16, P[:, 2:3])), aw=2, wear=0, ao=.6)
    # 腰の角灯：火はとうに消えて、氷の中
    o = V(.235, .80, .040); Wq = lambda R: wYu(R, .96, .5); K.add(kusari(np.stack([np.linspace(.195, o[0], 6), np.linspace(.99, .885, 6), 0 * np.linspace(0, 1, 6) + o[2]], 1), .0050, .030), KIN, Wq)
    for y, r in ((.875, .030), (.858, .052), (.735, .050), (.722, .042)): a = np.arange(6) / 6 * 2 * PI; K.add(tube(np.stack([o[0] + sin(a) * r, 0 * a + y, o[2] + cos(a) * r], 1), .0072, 5, closed=True), KIN, Wq)
    for i in range(6): a = i / 6 * 2 * PI; K.add(tube([[o[0] + sin(a) * r, y, o[2] + cos(a) * r] for y, r in ((.888, .012), (.858, .052), (.735, .050))], .0052, 5), KIN, Wq)
    K.add(sdf(lambda Q: np.maximum(np.hypot(Q[:, 0] - o[0], Q[:, 2] - o[2]) - .040, np.abs(Q[:, 1] - o[1]) - .055) + .006 * noise(Q, 40., 9), o - .075, o + .075, .010, 260), KOORI, Wq)
    return K
def hobashira():  # 折れた帆柱。桁の残り、鉄の輪、千切れた帆と綱。上の半分は氷に呑まれ、片刃の氷の大刃になった（丈と柄の太さは前の帆柱と同じ）
    K = Kata(); B = bone(hips=1); MOKU, TE, NA, KO = 3, 1, 5, 7
    f = lambda p: np.hypot(p[:, 0] - .006 * sin(p[:, 1] * 3), p[:, 2]) - (.052 - .006 * np.abs(p[:, 1] - .3) * .6) - .0035 * noise(p * [1, .10, 1], 46., 3) - .004 * noise(p, 9., 4); g = lambda p: np.maximum(f(p), np.maximum(-1.05 - p[:, 1] - .05 * noise(p * [1, 0, 1], 30., 5), p[:, 1] - 1.62 - .22 * np.abs(noise(p * [1, 0, 1], 26., 6))))
    K.add(sdf(g, (-.075, -1.12, -.075), (.075, 1.90, .075), .0090, 4600), MOKU, B)
    for y in (-1.0, -.62, -.30, .34, .70, 1.02): K.add(sdf(lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - .054) - .010, np.abs(p[:, 1] - y) - .026) + .002 * noise(p, 60., 7), (-.08, y - .04, -.08), (.08, y + .04, .08), .0072, 460), TE, B); [K.add(tama9([sin(a) * .062, y, cos(a) * .062], [sin(a), 0, cos(a)], .010, .7, 6), TE, B) for a in np.arange(5) / 5 * 2 * PI]
    t = np.linspace(-.22, .24, 80); K.add(tube(np.stack([cos(t * 150) * .056, t, sin(t * 150) * .056], 1), .0095, 5, up=(0, 1, 0)), NA, B)   # 握り
    yk = nz(V(1, .10, .0)); h = lambda p: np.maximum(np.linalg.norm(np.cross(p - V(0, 1.16, 0), yk), axis=1) - .030 - .003 * noise(p * [.15, 1, 1], 50., 8), np.abs((p - V(0, 1.16, 0)) @ yk + .02) - .27 - .05 * noise(p * [0, 1, 1], 60., 9)); K.add(sdf(h, (-.36, 1.04, -.06), (.36, 1.28, .06), .0080, 1300), MOKU, B)
    for s in (1, -1): x = np.linspace(-1, 1, 14); K.add(tube(np.stack([x * .062, 1.16 + s * x * .060, np.sqrt(np.maximum(.0045 - (x * .02) ** 2, 0)) * 1.0 + 0 * x], 1), .010, 5), NA, B); K.add(tube(np.stack([x * .062, 1.16 + s * x * .060, -.067 + 0 * x], 1), .010, 5), NA, B)
    # 氷の刃：割れた面で出来た片刃。背は帆柱、刃は +x
    rg = np.random.default_rng(4); L = [(nz(V(rg.normal(0, 1), rg.normal(0, .35), rg.choice([-1, 1]) * rg.uniform(.9, 1.6))), rg.uniform(-.006, .012)) for _ in range(46)]
    def ha(p):
        x, y, z = p.T; k = clip((y - 1.22) / 1.34, 0, 1); hx = (.050 + .235 * sin(PI * clip(k * .86 + .12, 0, 1)) ** .8) * (1 - k ** 5) + .014 * np.round(noise(p * [0, 1, 0], 10., 11) * 2) / 2; bx = -.075 * (1 - k ** 2) - .012 * np.abs(noise(p * [0, 1, 0], 8., 12)); mid = (hx + bx) / 2; u = clip((hx - x) / (hx - bx), 0, 1); th = .064 * u ** .75 * (1 - .55 * k) + .001; d = np.maximum(np.maximum(x - hx, bx - x), np.abs(z) - th); d = np.maximum(d, np.maximum(1.20 - .5 * np.maximum(0, x) - y, y - 2.555)); c = np.round(noise(p * [1, .6, 1.2], 10., 13) * 3) / 3; return (d + .012 * np.abs(noise(p, 13., 14)) * u ** .3 + .008 * c * u ** .5) * .6
    K.add(sdf(ha, (-.14, 1.12, -.09), (.36, 2.58, .09), .0085, 5200), KO, B, wear=120)
    for i in range(16): y = rg.uniform(.95, 1.9); L9 = rg.uniform(.05, .16); s = np.array([0, .2, .5, .8, 1.]); K.add(tube(V(rg.uniform(-.07, .05), y, rg.choice([-1, 1]) * .045) + V(0, -1, 0) * (s * L9)[:, None], np.array([1.2, 1, .7, .35, .03]) * rg.uniform(.010, .017), 5), KO, B)
    U, k = np.meshgrid(np.linspace(0, 1, 34), np.linspace(0, 1, 26)); P = np.stack([-.05 - .24 * U, 1.13 - (.42 - .20 * U + .05 * sin(U * 17)) * k, .030 * sin(U * 9 + k * 3) * k + .02], -1); a, i, _ = bane(P, .008); K.gen((a, i), 1100, 11, B)
    K.yosan(11000, 150); K.buki('hobashira', rays=30, far=.12)
if __name__ == '__main__':
    if '-w' in sys.argv: hobashira(); sys.exit()
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; K.yosan(98000); d = K.out('tk_tei', dict(yu=1, hide=[]), rays=30, far=.28); m and miru(d, m, eval(os.environ.get('V9', '[((.1,1.0,0),.35,.02,4.2),((.1,1.0,0),3.5,.1,4.2),((0,1.66,.05),.35,.02,1.5)]')), W=560, HH=760)
