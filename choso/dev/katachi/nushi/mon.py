# 門の主「天鎖しのガルドラム」（docs/98 §4）：この者自身が門。背に二つの門塔、頭の上で折れた弓形。小さな頭は落とし格子の奥。扉の重さを支える太い胴と脚
#  python3 mon.py [-m 画の頭] / -w（扉と閂）
from nu import *
ISHI, KIN, KURO, TETSU, HIK, NUNO, NAWA = 51, 52, 53, 55, 18, 4, 3
ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k; J = base.rig(); CH = bone(chest=1); SP = bone(chest=.55, spine=.45); HP = bone(hips=1)
def futoru(b, k, ke=()):  # 手足と胴を、骨の芯のまわりに太らせる
    v, G = b['v'].copy(), b['G']; g = lambda *n: G[:, [BN.index(x) for x in n]].sum(1)
    for n in 'LR':
        for x, a, c, f in (('arm', 'arm', 'fore', 1.55), ('fore', 'fore', 'hand', 1.55), ('thigh', 'thigh', 'shin', 1.45), ('shin', 'shin', 'foot', 1.55)):
            A, C = J[a + n], J[c + n]; ax = nz(C - A); m = g(x + n); p = v - A; r = p - np.outer(p @ ax, ax); v += r * (m * (f - 1) * k)[:, None]
        h = J['hand' + n]; m = g('hand' + n); v += (v - h) * (m * .50 * k)[:, None]; f = J['foot' + n]; m = g('foot' + n, 'toe' + n); v += (v - f * [1, 0, 1]) * (m * .55 * k)[:, None] * [1, .8, 1]
    t = g('chest', 'spine', 'hips', 'clavL', 'clavR'); v += v * [1, 0, 1] * (t * .26 * k)[:, None]; return v
def make():
    K = Kata(); I9 = Itakin(K, TETSU, TETSU); b = tatsu(lv=1, grip=(.024, .030)); v, q, G = futoru(b, 1.), b['q'], b['G']; g = lambda *n: G[:, [BN.index(x) for x in n]].sum(1)
    # 下の体：綿入れと革の手。見える所だけ
    mk = (g('head', 'neck') < .3) & (v[:, 1] > .10); n = vnorm(v, tri(q)); v2 = v + n * (.010 * ridge(v[:, 1] * 16 + .4 * noise(v, 5., 1), .7))[:, None]; qq, p, W = kiru(q, mk & (g('handL', 'handR') < .5) & ~((g('chest', 'spine', 'clavL', 'clavR') > .55) & (np.abs(v[:, 0]) < .22)), v2, G); K.gen((p, tri(qq)), 9000, NUNO, W, az=60, wear=40, ao=.8)
    for s in 'LR': qq, p, W = kiru(q, g('hand' + s) > .5, v, G); K.gen((p, tri(qq)), 3000, 46, W)
    def wan(A, C, ref, r0, r1, t0, t1, f0, f1, fuku=0., oku=None, ov=(1, 1)):  # 骨 A→C のまわりの板。角 f は ref から（度）
        ax = nz(C - A); L = np.linalg.norm(C - A); X = nz(np.asarray(ref, float) - ax * (np.asarray(ref, float) @ ax)); Y = np.cross(ax, X)
        def P(U, Vv): f = np.deg2rad(f0 + (f1 - f0) * U); t = t0 + (t1 - t0) * Vv; r = r0 + (r1 - r0) * Vv + fuku * sin(PI * Vv); r = r + (oku(U, Vv) if oku else 0); return A + ax * (t * L)[..., None] + (X * (cos(f) * ov[0])[..., None] + Y * (sin(f) * ov[1])[..., None]) * r[..., None]
        return P
    # ---- 胴：樽のような胸板。前は丸窓で抜け、奥に光。背は一枚
    def dou(y0, y1, rx, rz, a0, a1, fk=0., zf=0.):
        def P(U, Vv): a = np.deg2rad(a0 + (a1 - a0) * U); y = y0 + (y1 - y0) * Vv; k = np.interp(Vv, np.linspace(0, 1, len(rx)), rx); m = np.interp(Vv, np.linspace(0, 1, len(rz)), rz); e = .82; c, s = cos(a), sin(a); r = (np.abs(c) ** (2 / e) + np.abs(s) ** (2 / e)) ** (-e / 2); keel = fk * np.exp(-(s / .16) ** 2) * (c > 0) * sin(PI * clip(Vv * 1.1, 0, 1)); return np.stack([s * r * k, y, c * r * m + keel + zf], -1)
        return P
    H9 = V(0, 1.315, 0); Pm = dou(1.560, 1.165, [.205, .292, .312, .285], [.140, .215, .235, .215], -86, 86, .012)
    U, Vv = np.meshgrid(np.linspace(0, 1, 121), np.linspace(0, 1, 81)); M9 = Pm(U, Vv); N9 = nz(np.cross(np.gradient(M9, axis=0), np.gradient(M9, axis=1))); d = np.hypot(M9[..., 0], M9[..., 1] - H9[1]); an = np.arctan2(M9[..., 0], M9[..., 1] - H9[1]); hi = .012 * ss(.135, .128, d) - .006 * (np.abs(((an * 14 / (2 * PI)) % 1) - .5) < .12) * ss(.10, .105, d) * ss(.130, .126, d) + .010 * (np.abs(np.abs(M9[..., 0]) - .205) < .010) + .010 * (np.abs(M9[..., 1] - 1.475 + .10 * np.abs(M9[..., 0])) < .010) * (np.abs(M9[..., 0]) < .205) + .0024 * noise(M9, 30., 3) + .0012 * noise(M9, 70., 4); M9 = M9 + N9 * hi[..., None]; p, i, _ = bane(M9, .016); kp = np.hypot(p[:, 0], p[:, 1] - H9[1]) > .082; kp |= p[:, 2] < 0; k3 = kp[i].all(1); K.gen((p, i[k3]), 8200, TETSU, CH)
    zc = .222; a = np.arange(48) / 48 * 2 * PI; ring = lambda r, z: np.stack([sin(a) * r, H9[1] + cos(a) * r, 0 * a + z], 1); K.add(tube(ring(.088, zc + .016), .0125, 8, closed=True, up=(0, 0, 1)), KIN, CH); K.add(tube(ring(.128, zc + .010), .0060, 6, closed=True, up=(0, 0, 1)), KIN, CH); K.add(grid(np.stack([ring(.082, zc + .004), ring(.074, zc - .05), ring(.066, zc - .10)]), wrap=True, flip=True), KURO, CH); c9 = np.stack([ring(r, .150 - .4 * r * r) for r in (.070, .045, .02, .001)]); K.add(grid(c9, wrap=True), HIK, CH, ao=1.)
    for x in (-.051, -.017, .017, .051): h = np.sqrt(.084 ** 2 - x * x); K.add(tube([[x, H9[1] - h, zc + .012], [x, H9[1], zc + .018], [x, H9[1] + h, zc + .012]], .0062, 6), TETSU, CH)
    for y in (-.032, .032): h = np.sqrt(.084 ** 2 - y * y); K.add(tube([[-h, H9[1] + y, zc + .010], [0, H9[1] + y, zc + .016], [h, H9[1] + y, zc + .010]], .0052, 6), TETSU, CH)
    I9(dou(1.545, 1.150, [.200, .290, .310, .285], [.150, .205, .215, .200], 92, 268), CH, 46, 22, sd=9, byou=9, n=3000)
    for j, (y0, y1, r0, r1) in enumerate(((1.185, 1.095, .288, .276), (1.115, 1.030, .280, .272), (1.050, .960, .278, .290))): W = bone(chest=[.5, .15, 0][j], spine=[.5, .75, .35][j], hips=[0, .10, .65][j]); I9(dou(y0, y1, [r0, r1], [r0 * .74, r1 * .76], 0, 360 * 71 / 72), W, 72, 7, closed=True, sd=20 + j, byou=16, br=.0065, hs=(0, 1, 0, 0))
    K.add(tube([[sin(x) * .296, .962, cos(x) * .226] for x in a], .017, 8, closed=True), KIN, HP)
    # ---- 首の囲い：高い襟が頭を半ば隠す
    I9(dou(1.700, 1.520, [.172, .190, .238], [.150, .165, .190], 38, 322, zf=-.006), CH, 60, 14, th=.014, sd=31, byou=13, n=2600, kin=KIN)
    # ---- 兜：桶の兜に落とし格子。奥は闇
    HD = bone(head=1); C = V(0, 1.735, .028)
    def kabu(p): x, y, z = (p - C).T; r = np.sqrt((x / .110) ** 2 + (z / .132) ** 2); kd = clip((y - .055) / .095, 0, 1); o = (r - np.sqrt(np.maximum(1 - kd ** 2, .0001))) * .112; o = np.maximum(o, np.maximum(y - .150, -.150 - y)); i = np.maximum((r - np.sqrt(np.maximum(1 - (clip((y - .050) / .085, 0, 1)) ** 2, .0001))) * .112 + .013, y - .132); w = np.maximum(np.abs(x) - .070 - .02 * (y + .02), np.maximum(y - .045 + 2.2 * x * x, -.115 - y + .5 * np.abs(x))); w = np.maximum(w, -z); kr = .010 * np.exp(-(x / .012) ** 2) * (y > .04) + .007 * np.exp(-((y - .052 + 2.2 * x * x) / .009) ** 2) * (z > -.02); return np.maximum(np.maximum(o - kr, -i), -w) + .0010 * noise(p, 60., 5)
    K.add(sdf(kabu, C - .19, C + .19, .0044, 5600), TETSU, HD, mamoru=1); K.add(sdf(lambda p: ell(p, C + V(0, -.01, -.008), (.088, .125, .098)), C - .15, C + .15, .012, 400), KURO, HD, ao=.15)
    for x in np.linspace(-.060, .060, 7): z = C[2] + .132 * np.sqrt(1 - (x / .110) ** 2) - .004; yt = .046 - 2.2 * x * x; K.add(tube([[x, C[1] + yt, z], [x, C[1] - .03, z + .004], [x, C[1] - .108 + .4 * abs(x), z - .004], [x, C[1] - .128 + .4 * abs(x), z - .010]], [.0062, .0062, .0066, .0008], 6), TETSU, HD)
    for y, h in ((.012, .064), (-.040, .072), (-.085, .066)): X = np.linspace(-h, h, 11); K.add(tube(np.stack([X, 0 * X + C[1] + y, C[2] + .132 * np.sqrt(1 - (X / .110) ** 2) - .008], 1), .0048, 6), TETSU, HD)
    for x in (.027, -.027): K.add(sdf(lambda p: ell(p, C + V(x, -.004, .092), (.0105, .0060, .006)), C + V(x, -.004, .092) - .014, C + V(x, -.004, .092) + .014, .003, 60), HIK, HD)
    # ---- 門塔：背の架台から二本。切り石の段、胸壁、矢狭間。頭の上へ弓形が伸び、真ん中で折れている
    TW = bone(chest=1)
    for s in (1, -1):
        cx, cz, tp = s * .420, -.265, (2.080 if s > 0 else 2.000)
        def tou(p, s=s, cx=cx, cz=cz, tp=tp):
            x, y, z = p.T; x = x - cx; z = z - cz; a = np.arctan2(x, z); r = np.hypot(x, z) * (cos(((a + PI / 8) % (PI / 4)) - PI / 8)); R = .128 + .022 * ss(1.50, 1.36, y) + .030 * ss(tp - .17, tp - .11, y) + .010 * (np.abs(y - 1.52) < .014); ro = np.floor((y - .02) / .082); me = np.minimum(np.abs(((y - .02) / .082) % 1 - .0), np.abs(((y - .02) / .082) % 1 - 1)) * .082; tt = ((a / (PI / 4) + .5 * (ro % 2)) % 1); mv = np.minimum(tt, 1 - tt) * (PI / 4) * R; j = .0065 * np.exp(-(np.minimum(me, mv) / .0042) ** 2) * (y < tp - .11); st = .006 * noise(np.stack([ro * 7.1, np.floor(a / (PI / 4) + .5 * (ro % 2)) * 3.3, 0 * y + s], 1), 1.3, 7); d = r - R + j + st + .003 * noise(p, 26., 8) + .0014 * noise(p, 70., 9); d = np.maximum(d, np.maximum(y - tp, 1.145 - y)); hz = np.maximum(np.abs(((a / (PI / 4)) % 1) - .5) * (PI / 4) * .155 - .022, tp - .055 - y); d = np.maximum(d, -hz); d = np.maximum(d, -np.maximum(r - .116, tp - .085 - y)); ya = np.maximum(np.abs(((a / (PI / 2)) + .5) % 1 - .5) * (PI / 2) * .1 - .0085, np.abs(y - 1.70) - .062); d = np.maximum(d, -np.maximum(ya, .095 - r)); return np.maximum(d, -(np.linalg.norm(p - V(cx + s * .12, tp + .01, cz + .07), axis=1) - .085 - .02 * noise(p, 20., 12))) * .85
        K.add(sdf(tou, (cx - .190, 1.13, cz - .190), (cx + .190, tp + .01, cz + .190), .0068, 10500), ISHI, TW, aw=2)
        for y in (1.545, 1.330): x = np.arange(17) / 16 * 2 * PI; K.add(tube(np.stack([cx + sin(x[:-1]) * .150 * (1.04 if y > 1.5 else 1.10), 0 * x[:-1] + y, cz + cos(x[:-1]) * .150 * (1.04 if y > 1.5 else 1.10)], 1), .0095, 6, closed=True), KIN, TW)
        # 弓形の石：くさび石を並べる
        cen = V(0, 2.0, cz); Rr = .415; n9 = 7 if s > 0 else 3
        for i in range(n9):
            t0, t1 = [PI / 2 - (i + e) * .205 for e in (.02, .98)]; tm = (t0 + t1) / 2; o = V(s * cos(tm), sin(tm), 0) if 0 else V(s * sin(tm), cos(tm), 0); c = cen + V(s * sin(tm) * Rr, cos(tm) * Rr * 1.0, 0); tg = V(s * cos(tm), -sin(tm), 0); Rm = np.stack([tg, o, V(0, 0, 1)], 1); sz = V(.0415, .060 + .014 * (i % 2 == 0), .072 + .010 * (i % 2 == 0))
            def ishi(p, c=c, Rm=Rm, sz=sz, i=i, n9=n9): l = (p - c) @ Rm; w = l.copy(); w[:, 0] = l[:, 0] / (1 + l[:, 1] / Rr); d = boxd(w, 0 * c, sz, .008) + .003 * noise(p, 24., 60 + i) + .0014 * noise(p, 65., 61); d = d + .005 * (np.abs(np.abs(l[:, 2]) - .045) < .005) * (np.abs(l[:, 1]) < 1); return d if i < n9 - 1 else np.maximum(d, l[:, 0] * -s * 0 + (-l[:, 0] if 1 else 0) * s * 0 + l @ nz(V(-.8, .5, .2)) - .012 + .02 * noise(p, 18., 63))
            K.add(sdf(ishi, c - .125, c + .125, .0085, 760), ISHI, TW, aw=2)
    # 二つの塔をつなぐ、門の石積みと、鉄の帯
    def seki(p):
        x, y, z = p.T; ro = np.floor((y - .01) / .082); me = np.minimum(((y - .01) / .082) % 1, 1 - ((y - .01) / .082) % 1) * .082; tt = (x / .125 + .5 * (ro % 2)) % 1; mv = np.minimum(tt, 1 - tt) * .125; st = .007 * noise(np.stack([ro * 7.1, np.floor(x / .125 + .5 * (ro % 2)) * 3.3, 0 * y], 1), 1.3, 17); d = boxd(p, V(0, 1.375, -.285), V(.345, .175 , .060), .012); d = np.maximum(d, y - 1.53 + .55 * np.maximum(0, .16 - np.abs(x))); return d + .0065 * np.exp(-(np.minimum(me, mv) / .0042) ** 2) + st + .003 * noise(p, 26., 18) + .0014 * noise(p, 70., 19)
    K.add(sdf(seki, (-.36, 1.18, -.37), (.36, 1.58, -.20), .0072, 7000), ISHI, TW, aw=2)
    for s in (1, -1): I9(lambda U, Vv: np.stack([s * (.17 + .05 * (U if s < 0 else 1 - U)), 1.60 - .42 * Vv, -.352 + 0 * U + .0 * Vv], -1)[:, ::-1] if 0 else np.stack([s * .195 + .030 * (1 - 2 * U), 1.555 - .37 * Vv, -.362 + 0 * U], -1), TW, 5, 12, th=.02, sd=50 + s, byou=0); [K.add(tama9([s * .195, y, -.362], [0, 0, -1], .013), KIN, TW) for y in (1.50, 1.40, 1.30, 1.22)]
    # 塔から塔へ、頭の後ろを渡る鎖。肩から胸の丸窓へ下がる鎖
    x = np.linspace(-1, 1, 25); K.add(kusari(np.stack([x * .32, 1.82 + .02 * x - .16 * (1 - x * x), -.20 - .03 * (1 - x * x)], 1), .0090, .058), TETSU, TW)
    for s in (1, -1): t = np.linspace(0, 1, 16); K.add(kusari(np.stack([s * (.255 - .165 * t), 1.545 - .165 * t - .030 * sin(PI * t), .165 + .075 * t + .028 * sin(PI * t)], 1), .0070, .044), KIN, CH); K.add(tama9([s * .255, 1.545, .165], [0, .3, 1], .020), KIN, CH)
    # ---- 肩：三枚重ねの大きな鉄。腕に付く
    for n, s in (('L', 1), ('R', -1)):
        A, F, Hd = J['arm' + n], J['fore' + n], J['hand' + n]; ax = nz(F - A); up = nz(V(s * .75, .75, 0)); Wa = bone(**{'arm' + n: .72, 'clav' + n: .28}); Wb = bone(**{'arm' + n: 1}); Wf = bone(**{'fore' + n: 1})
        for j, (t0, t1, r0, r1, sp) in enumerate(((-.30, .22, .140, .196, 118), (.08, .42, .172, .184, 104), (.30, .62, .154, .162, 92))): f0, f1 = (-sp, sp) if s > 0 else (-sp, sp); I9(wan(A, F, up, r0, r1, t0, t1, f0, f1, .022 if j == 0 else .006, ov=(1.05, 1.16)), Wa if j == 0 else Wb, 40, 14, th=.014, sd=70 + j, byou=9 if j else 7, br=.0095, n=1900, kin=[KIN, TETSU, KIN][j])
        I9(wan(F, Hd, V(s, .3, 0), .108, .086, .06, .86, -150, 150, .014), Wf, 38, 20, th=.012, sd=80, byou=-8, n=1900); 
        for t in (.22, .50, .74): x = np.linspace(-2.6, 2.6, 24); P = wan(F, Hd, V(s, .3, 0), .1175 - .022 * t, .1175 - .022 * t, t, t, -150, 150, 0.); K.add(tube(P(np.linspace(0, 1, 24), np.zeros(24)), .0070, 6), KIN, Wf)
        c = F + V(s * .035, .010, -.050); K.add(sdf(lambda p: np.maximum(ell(p, c, (.080, .085, .060)), -ell(p, c, (.066, .071, .046))) + .008 * np.exp(-((p[:, 1] - c[1]) / .01) ** 2) * -1, c - .10, c + .10, .009, 1300), TETSU, bone(**{'fore' + n: .5, 'arm' + n: .5}))
        h = Hd; hd = nz(Hd - F); nn = nz(np.cross(hd, V(0, 0, 1))) * s; I9(wan(Hd - hd * .01, Hd + hd * .13, -nn, .075, .062, 0, 1, -62, 62, .008), bone(**{'hand' + n: 1}), 16, 9, th=.009, sd=88, byou=4, br=.006, heri=.005)
        # 脚：腿の草摺、膝、すね、足の甲
        T, S, Ft, To = J['thigh' + n], J['shin' + n], J['foot' + n], J['toe' + n]; Ws = bone(**{'shin' + n: 1}); fr = V(s * .18, 0, 1); I9(wan(T, S, fr, .140, .116, .40, .92, -110, 110, .010), bone(**{'thigh' + n: 1}), 34, 14, th=.012, sd=90, byou=7, n=1300); I9(wan(S, Ft, fr, .112, .088, .10, .93, -150, 150, .026, ov=(1.05, 1.)), Ws, 40, 22, th=.013, sd=92, byou=-9, n=2200); I9(wan(S, Ft, fr, .142, .124, .16, .80, -26, 26, .010, ov=(1.03, 1.)), Ws, 12, 18, th=.016, sd=93, byou=0)
        c = S + V(s * .012, .015, .070); K.add(sdf(lambda p: np.maximum(ell(p, c, (.090, .098, .072)), -(p[:, 2] - c[2] + .012)) - .010 * np.exp(-((np.abs(p[:, 0] - c[0])) / .012) ** 2) + .001 * noise(p, 50., 3), c - .115, c + .115, .0085, 1500), TETSU, bone(**{'shin' + n: .55, 'thigh' + n: .45})); K.add(tama9(c + V(0, 0, .080), V(0, 0, 1), .022, k=10), KIN, bone(**{'shin' + n: .55, 'thigh' + n: .45}))
        ft = np.array([Ft + V(0, .012, -.075), Ft + V(0, .03, .02), Ft + V(s * .006, -.005, .10), To + V(s * .004, .022, .035), To + V(s * .006, .008, .105)]); r = [.074, .092, .094, .092, .060]
        def kutsu(p, ft=ft, r=r, Ft=Ft, To=To): d = np.min([seg(p, ft[i], ft[i + 1])[0] - (r[i] + (r[i + 1] - r[i]) * seg(p, ft[i], ft[i + 1])[1]) for i in range(4)], 0); z = p[:, 2]; d = d - .016 * ((z * 15) % 1) * (z > Ft[2] - .01); d = np.maximum(d, z - To[2] - .125 + .5 * np.abs(p[:, 0] - To[0])); return np.maximum(d, -(p[:, 1] - .004)) + .001 * noise(p, 55., 6)
        K.add(sdf(kutsu, Ft + V(-.14, -.09, -.18), Ft + V(.14, .14, .36), .0085, 2300), TETSU, lambda P, Ft=Ft, n=n: (lambda k: bone(**{'foot' + n: 1}) * (1 - k) + bone(**{'toe' + n: 1}) * k)(ss(Ft[2] + .10, Ft[2] + .16, P[:, 2:3])), mamoru=1)
    # ---- 腰：長い前垂れと背の垂れ、脇の草摺。揺れの骨
    def koshi(a, y, of): r = .298 + .13 * (1. - y) + of; return np.stack([sin(a) * r, y + 0 * a, cos(a) * r * .84 - .004], -1)
    for a0, wd, L0, sd in ((0., .40, .86, 1), (PI, .60, .80, 2)):
        yk = .22 if sd == 1 else 1.   # 前は、閉じた扉を突き抜けないよう、ほとんど揺らさない
        U, Vv = np.meshgrid(np.linspace(-1, 1, 60), np.linspace(0, 1, 110)); y = .985 - L0 * Vv; aa = a0 + U * wd * (1 - .16 * Vv); P0 = np.stack([U * 2, Vv * 2, 0 * U + sd], -1); f9 = .020 * Vv * (ridge(U * 2.6 + .5 * noise(P0, 1.6, 101), .7) - .5) + .002 * noise(P0, 16., 102); P = koshi(aa, y, .020 + f9); lim = .90 + .10 * noise(np.stack([U * 3, 0 * U, 0 * U + sd], -1), 1.5, 103) + .05 * noise(np.stack([U * 11, 0 * U, 0 * U], -1), 1.5, 104); p, i = grid(P); k = (Vv < lim).ravel()[i].all(1); hol = (noise(P0, 5., 105).ravel()[i] > .62).any(1) & (Vv.ravel()[i] > .5).all(1); k &= ~hol; u, inv = np.unique(i[k], return_inverse=True); K.gen((p[u], inv.reshape(-1, 3)), 4600, NUNO, lambda Q, yk=yk: wYu(Q, .97, yk), az=80, wear=70)
        for e in (-1, 1): y = .98 - L0 * np.linspace(0, .84, 26); K.add(tube(koshi(a0 + e * .93 * wd * (1 - .16 * np.linspace(0, .84, 26)), y, .026), .0065, 5), KIN, lambda Q, yk=yk: wYu(Q, .97, yk))
    for i in range(6):
        a0 = [.82, 1.42, 2.02, -.82, -1.42, -2.02][i]
        for j in range(3): I9(lambda U, Vv: koshi(a0 + (U - .5) * .60 * (1 if 1 else 0), .985 - .135 * j - .165 * Vv, .036 + .010 * j + .012 * Vv), lambda Q: wYu(Q, .97, .75), 14, 8, th=.011, sd=110 + i * 3 + j, byou=3, br=.0075, heri=.0055, hs=(0, 1, 1, 1))
    for s, a0 in ((1, .52), (-1, -.52)):   # 腰の鍵束と鎖
        t = np.linspace(0, 1, 12); L = koshi(0 * t + a0, .97 - .30 * t, .052 + .02 * t); K.add(kusari(L, .0060, .038), KIN, lambda Q: wYu(Q, .97)); e = L[-1]
        for d in (-.018, .016): K.add(tube([e + [d, 0, 0], e + [d * 1.6, -.05, .004], e + [d * 2, -.155, .006]], .0055, 6), TETSU, lambda Q: wYu(Q, .97)); K.add(tube([e + [d * 2 - .004, -.145, .006], e + [d * 2 + .026, -.147, .006]], .0060, 5), TETSU, lambda Q: wYu(Q, .97)); K.add(tube([e + [d * 2 - .004, -.120, .006], e + [d * 2 + .020, -.121, .006]], .0055, 5), TETSU, lambda Q: wYu(Q, .97))
    return K
# ================= 扉と閂（質：1 鉄 2 青銅 7 白い石 12 金） =================
def tobira():  # 二枚を閉じると、真ん中で一つの大きな錠になる。内の縁は +x
    W, H = .50, 1.205; S = lambda e0, e1, x: ss(e0, e1, x)
    def taka(x, y):  # 表の浮き彫りの高さ
        r = np.hypot(x - .5, y - .03); a = np.arctan2(x - .5, y - .03); h = 0 * x; u = W - np.abs(x); top = np.where(y > H - W, W - np.hypot(x * .98, y - (H - W)), u); fu = np.minimum(np.minimum(top, u), y + 1.18); w = np.where(fu < .085, 1., 0.); h = np.maximum(h, .030 * S(.085, .078, fu) - .010 * (np.abs(fu - .043) < .006))
        d = r < .435; h = np.where(d, 0, h); ita = np.abs(((x + .5) / .128) % 1 - .5) * 2; h = np.where(~d & (fu > .085), -.010 * S(.90, .97, ita) + .003 * noise(np.stack([x * 1., y * .16, 0 * x], -1), 60., 3), h)
        h = h + .046 * S(.435, .425, r) - .016 * (np.abs(r - .395) < .010) - .020 * S(.345, .338, r) + .016 * S(.225, .218, r) - .010 * (np.abs(r - .200) < .006); sj = np.abs(((a * 24 / (2 * PI)) % 1) - .5) * 2; h = h + .018 * S(.62, .50, sj) * S(.235, .245, r) * S(.335, .325, r) * (1 - .4 * (r - .24) / .1); kg = np.minimum(np.hypot(x - .5, y - .075) - .055, np.maximum(np.abs(x - .5) - .024 - .10 * np.maximum(0, .03 - y) * .3, np.maximum(y - .075, -.10 - y))); h = np.where(kg < 0, -.030, h); h = h + .010 * S(.016, .006, np.abs(kg)) * (kg > 0)
        for y0 in (.62, -.62): h = np.where((np.abs(y - y0) < .062) & (fu > .02) & ~d, .036 - .008 * (np.abs(np.abs(y - y0) - .045) < .005), h)
        return h + .0022 * noise(np.stack([x, y, 0 * x], -1), 24., 5)
    def ura(x, y):  # 裏：三本の横桟、筋交い、鉄の帯
        h = 0 * x; sj = np.abs((y + .58) - (x + .40) * 1.42) / 1.74
        for y1 in (-.62, .62): h = np.maximum(h, .030 * S(.082, .070, np.abs(y - y1)) + .008 * (np.abs(y - y1) < .024))
        h = np.maximum(h, .024 * S(.058, .048, sj) * (np.abs(y) < .60)); return h + .002 * noise(np.stack([x * .5, y * 2, 0 * x], -1), 24., 9)
    def f(p): x, y, z = p.T; o = np.maximum(np.abs(x) - W, np.maximum(-1.18 - y, np.where(y > H - W, np.hypot(x * .98, y - (H - W)) - W, -9))); return np.maximum(o, np.maximum(z - .034 - taka(x, y), -z - .034 + .010 * (np.abs(((x + .5) / .128) % 1 - .5) > .44) - ura(x, y))) * .7
    p, i = sdf(f, (-.52, -1.20, -.092), (.52, 1.235, .125), .0098, 6400); x, y, z = p.T; r = np.hypot(x - .5, y - .03); fu = np.minimum(np.where(y > H - W, W - np.hypot(x * .98, y - (H - W)), W - np.abs(x)), y + 1.18); m = np.where((r < .435) & (z > .02), np.where((np.abs(r - .395) < .014) | (r > .235) & (r < .335), 12, 1), np.where(((fu < .085) | (np.abs(np.abs(y) - .62) < .062)) & (z > .02) | (z < -.066) & (np.abs(np.abs(y) - .62) < .030), 1, 7)); K = Kata(); B = bone(hips=1)
    # 側面だけは別の面として鉄で巻く：点ごとの質のままだと、木と鉄の境が側面で三角のぎざぎざに割れた
    i = np.asarray(i); nf = nz(np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]])); yoko = (np.abs(nf[:, 2]) < .55) & (fu[i].max(1) < .022)
    def wake(q): j, k = np.unique(q, return_inverse=True); return j, k.reshape(-1, 3)
    j, k = wake(i[yoko]); K.add((p[j], k), 1, B); j, k = wake(i[~yoko]); K.add((p[j], k), m[j], B)
    for y0 in (.62, -.62): [K.add(tama9([x0, y0, .070], [0, 0, 1], .026, .8, 8), 2, B) for x0 in (-.42, -.26, -.10, .06, .22)]
    for y0 in (-1.0, -.82, -.30, -.12, .06, .24, .80): K.add(tama9([-.457, y0, .063], [0, 0, 1], .021, .8, 7), 2, B)
    for y0 in (.62, -.62): [K.add(tama9([x0, y0, -.070], [0, 0, -1], .024, .8, 6), 2, B) for x0 in (-.40, -.13, .13, .40)]
    for y0 in (.62, -.62): K.add(tube([[-.49, y0 - .09, .0], [-.49, y0 + .09, .0]], .034, 10), 1, B)
    D9 = K.buki("tobira", rays=30, far=.12); "-m" in sys.argv and miru(D9, sys.argv[-1], [((0, 0, 0), .25, .05, 4.6), ((0, 0, 0), 3.4, .05, 4.6), ((.3, .05, .05), .4, .1, 1.8)], W=420, HH=600)
def kannuki():  # 門を閉ざしていた閂。先は大きな鍵の歯
    K = Kata(); B = bone(hips=1); f = lambda p: boxd(p, V(0, .70, 0), V(.050, 1.33, .050), .012) + .006 * np.exp(-(np.minimum((p[:, 1] / .21) % 1, 1 - (p[:, 1] / .21) % 1) * .21 / .006) ** 2) + .0035 * noise(p * [1, .3, 1], 30., 3) + .0015 * noise(p, 70., 4); K.add(sdf(f, (-.07, -.66, -.07), (.07, 2.06, .07), .0088, 2300), 7, B)
    for y, t, w in ((2.02, .055, .078), (1.62, .030, .066), (1.22, .030, .066), (.66, .030, .066), (.26, .026, .064), (-.26, .026, .064), (-.58, .060, .074)): g = lambda p: boxd(p, V(0, y, 0), V(w, t, w), .010) - .004 * (np.abs(np.abs(p[:, 1] - y) - t + .012) < .006) + .0015 * noise(p, 60., 5); K.add(sdf(g, (-.09, y - t - .01, -.09), (.09, y + t + .01, .09), .0075, 420), 12 if t > .04 else 1, B); [K.add(tama9(V(sin(a) * (w + .001), y, cos(a) * (w + .001)), [sin(a), 0, cos(a)], .016, .8, 6), 12, B) for a in (0, PI / 2, PI, -PI / 2)]
    def ha(p):
        x, y, z = p.T; d = np.maximum(np.maximum(np.abs(x) - .070 * clip((2.40 - y) / .22, 0, 1) - .002, np.abs(z) - .040 + .6 * np.maximum(0, y - 2.33)), np.maximum(2.05 - y, y - 2.405))
        for y0, L, h in ((1.96, .200, .034), (1.86, .150, .022), (1.77, .205, .030)): d = np.minimum(d, boxd(p, V(L / 2, y0, 0), V(L / 2, h, .030), .006))
        return np.minimum(d, boxd(p, V(-.10, 1.86, 0), V(.095, .050, .024), .006)) + .0015 * noise(p, 55., 7)
    K.add(sdf(ha, (-.215, 1.72, -.05), (.215, 2.42, .05), .0072, 2400), 1, B); t = np.linspace(-.18, .16, 60); K.add(tube(np.stack([cos(t * 190) * .058, t, sin(t * 190) * .058], 1), .0095, 5, up=(0, 1, 0)), 4, B); K.buki('kannuki9', rays=30, far=.12)
if __name__ == '__main__':
    if '-w' in sys.argv: tobira(); kannuki(); sys.exit()
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; K.yosan(78500); d = K.out('tk_mon', dict(yu=1, hide=[]), rays=30, far=.28); m and miru(d, m, eval(os.environ.get('V9', '[((0,1.05,0),.35,.02,3.9),((0,1.05,0),3.5,.1,3.9),((0,1.62,.05),.35,.05,1.5)]')), W=560, HH=760)
