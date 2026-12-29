# 二十四揃い（docs/80）。主人公の体に着せる。前は +z、左手は +x、頭の芯 (0,1.70,.01)、足もと 0
def tama(m, p, r, mat, W, n=14, k=8, uv=None): t = np.linspace(.02, .98, k) * PI; suri(m, [(r * sin(x), p[1] + r * cos(x)) for x in t], mat, W, n=n, c=(p[0], p[2]), inn=False)
def moto(m, *h): m.hide = list(h) or ['zukin', 'koshi', 'mune']
def tsuno9(m, L, r0, mat, W=None, n=14, k=9, wa=0, h=.010): # 角・棘：根元が太く、先へ細る。wa は輪の段
    L = np.asarray(L, float); t = np.linspace(0, 1, len(L)); u = np.linspace(0, 1, n); from scipy.interpolate import CubicSpline; q = CubicSpline(t, L)(u) if len(L) > 2 else np.stack([np.interp(u, t, L[:, i]) for i in range(3)], -1); r = r0 * (1 - u) ** .75 + .0008; r = r * (1 + wa * .10 * sin(u * n * 2.4)); m.tube(q, r, mat, HEAD if W is None else W, k=k)
def G_noubi(m):  # 野火：焼け焦げた具足。右の袖が無く、角が一本折れている
    moto(m); zu(m); me9(m); menpo(m, 7, 'ara', trim=2); hachi(m, 1, suji=16, hisa=.036); shikoro(m, 0, rows=4, l=.13, fl=.080, kaeshi=.03); nodowa(m, 0, rows=3)
    dou(m, mat=0, rows=7); obi(m, 1.0, .010, musubi=1, maki=2); sode(m, 'L', rows=6, l=.26, w=1.15); kusazuri(m, 7, rows=4); k_(m); s_(m)
    tsuno9(m, [[.045, 1.775, .115], [.085, 1.825, .150], [.125, 1.895, .150], [.140, 1.975, .115], [.125, 2.045, .070]], .0165, 2, wa=1); m.sdf(lambda p: mx(curve(p, [[-.045, 1.775, .115], [-.072, 1.808, .140], [-.092, 1.845, .152]], [.0165, .0150, .0135]), .7 * (p[1] - 1.836) + .5 * (p[0] + .09) + .004 * sin(p[0] * 700) + .003 * sin(p[2] * 900)), (-.12, 1.75, .09), (-.02, 1.87, .18), .0045, 2, HEAD, 700)
    saya(m)
def G_hikishio(m):  # 引潮：目を布で巻き、昆布が頭頂から厚く垂れる。胴に破れた網と藤壺、左の肩に巻き貝
    moto(m); kao(m, me=0); zukin(m, 4)
    def f(p): x, y, z = p; d = _kao(p, 0) - .0125 - .0025 * sin((y + .16 * x) * 300); return mx(mx(d, -(d + .009)), ab(y - 1.697 - .10 * x) - .022)
    m.sdf(f, (-.12, 1.655, -.12), (.12, 1.745, .16), .006, 4, HEAD, 1500, am3=2)
    m.sdf(lambda p: mx(ell(p, (0, 1.732, .004), (.106, .118, .122)) - .006 * ns(p[0] * 60, p[1] * 40, p[2] * 60) - .004 * sin(np.arctan2(p[0], p[2] + .02) * 13 + p[1] * 40), 1.727 - .9 * clip(.05 - p[2], 0, .12) - p[1]), (-.13, 1.60, -.14), (.13, 1.875, .15), .0075, 42, HEAD, 1900)   # 頭に載った藻の塊
    q = np.random.RandomState(4); W = lambda P: (lambda k: HEAD * k + WK(P) * (1 - k))(ss(1.42, 1.60, P[:, 1])[:, None])
    for i in range(23):
        a = -3.0 + 6.0 * i / 22; sa = sin(a); c = cos(a); mae = ab(a) < .62
        if mae and i % 2: continue
        l = [.05, .15, .07, .11][i // 2 % 4] if mae else .34 + .24 * q.rand(); w = .016 if mae else .024 + .014 * q.rand(); t = np.linspace(0, 1, 8); rr = .124 + (0 if mae else .085 + .03 * q.rand()) * ss(.30, 1, t) + .008 * sin(t * 9 + i); L = np.stack([sa * rr, 1.788 - l * t, .008 + c * rr], -1); himo(m, np.concatenate([[[sa * .02, 1.853, .006 + c * .022], [sa * .080, 1.838, .008 + c * .088]], L]), w, 42, W, n=14, hida=.007, sake=.30, thick=.006)
    makigai(m, [.180, 1.555, .075], .078, SH('L')); eri(m, 4, r1=.185, nh=7, hida=.010, sake=.25, zen=.25)
    dou(m, mat=4, rows=3, step=.006, trim=3); hakama(m, .56, sake=.30)
    for d in (1, -1):
        for i in range(12): t = np.linspace(0, .55 + .45 * q.rand(), 11); a = i / 12 * 2 * PI + d * t * 1.7; y = 1.455 - .46 * t; f9 = ab(cos(a)); y = mn(y, 1.345 + .115 * ss(.28, .80, f9)); c = np.stack([0 * y, y, -.012 + 0 * y], -1); e = np.stack([sin(a), 0 * a, cos(a)], -1); r = smooth(uchiD(c, e, .032 + .003 * d, .30, .05)[None], 3)[0]; m.tube(c + e * r[:, None], .0038, 3, WD, k=4)
    L = []
    for i in range(16): a = -.75 + .75 * q.rand(); y = 1.10 + .16 * q.rand(); o = np.array([sin(a), .15, cos(a)]); r = float(uchiD(np.array([[0, y, -.012]]), np.array([[sin(a), 0, cos(a)]]), .028, .3, .05)[0]); L.append((np.array([sin(a) * r, y, cos(a) * r - .012]), o, .011 + .011 * q.rand()))
    fujitsubo(m, L, WD, 5); obi(m, 1.02, .013, maki=3, musubi=-1); k_(m, mat=4, rows=6, trim=None); s_(m, mat=4, rows=6, trim=None, knee=0); saya(m)
def makigai(m, c, R, W, mat=28):  # 巻き貝：本物と同じ螺旋。口は前の外へ開く
    c = np.array(c, float); t = np.linspace(0, 3.4, 90); e = np.exp(-.52 * t); a = 2 * PI * t + .6; x = c[0] + R * 1.9 * (1 - e) * .55; L = np.stack([x, c[1] + R * .55 * cos(a) * e + R * .75 * (1 - e) * .5, c[2] + R * .55 * sin(a) * e], -1); r = R * .56 * e + .0015
    T9 = nz(np.gradient(L, axis=0)); k = 18; ax = np.array([1., .3, 0]); X = nz(np.cross(T9, ax)); Y = nz(np.cross(X, T9)); u = np.arange(k) / k * 2 * PI; sr = 1 + .085 * cos(t * 46)[:, None]; P = L[:, None] + (X[:, None] * cos(u)[None, :, None] + Y[:, None] * sin(u)[None, :, None]) * (r[:, None] * sr)[..., None]; m.grid(P, np.stack([np.broadcast_to(u / 6.28 * .1, P.shape[:2]), np.broadcast_to((t * .23)[:, None], P.shape[:2])], -1), [mat, 100, 90, 0], W, .72 + .28 * cos(u)[None] * 0 + np.zeros(P.shape[:2]), wrap=True, flip=True)
def G_enrai(m):  # 遠雷：広い笠の下の素顔。軽い胴だけ
    moto(m); kao(m); zukin(m, 4); maki(m, 4, r=.026, n=2, y=1.515); kasa(m, R=.35, h=.105, y=1.875, tilt=.16); tare9(m); dou(m, mat=1, rows=3, step=.006); obi(m, 1.0, .011, musubi=1, maki=2); sode(m, 'L', mat=1, rows=3, l=.15, w=.9); kusazuri(m, 6, rows=3, l=.17, flare=.03); k_(m, rows=4); s_(m, rows=3, knee=0); tare(m, 2.6, l=.52, w=.12, sake=.3); tare(m, -2.4, l=.44, w=.10, sake=.3); saya(m)
def tare9(m):  # 笠の内側に掛けた布：縁より内で吊り、笠の裏の傾きに沿って落とす
    def pos(U, V, of): a = PI + (U - .5) * 2 * 1.85; r = .235 + .055 * V + .010 * sin(a * 11 + V * 2) * ss(0, .4, V); y0 = 1.875 - .105 * (.235 / .35) ** .86 - .016 - .16 * cos(a) * .235; k = .22 * hsh(np.floor(U * 9), 1.) + .10 * hsh(np.floor(U * 27), 5.); return np.stack([sin(a) * r, y0 - .235 * V * (1 - k), cos(a) * r + .012], -1) + np.stack([sin(a), 0 * a, cos(a)], -1) * np.asarray(of)[..., None]
    ita(m, pos, 1, 44, 4, HEAD, step=0., per=8, trim=None, thick=.004, top=False)
def G_shimogitsune(m):  # 霜狼：狼の頭を額から鼻先まで被る。毛皮の襟と、背に回した尾
    moto(m); zu(m); ookami(m)
    dou(m, mat=4, rows=5, step=.009, trim=None); obi(m, 1.0, .015, maki=2, musubi=1); kegawa(m, R=.040, r1=.215, dan=4); kusazuri(m, 5, mat=5, rows=1, l=.26, flare=.05, off=.035, gapf=.02, trim=None); k_(m, mat=5, off=.016, trim=3); s_(m, mat=5, off=.018, trim=3, knee=0); sode(m, 'R', mat=5, rows=2, l=.18, w=1.1, trim=None, step=.014)
    L = [[.13, 1.05, -.16], [.17, .93, -.22], [.18, .80, -.245], [.165, .66, -.23], [.145, .54, -.19]]; fusa(m, L, .022, 5, bone(hips=.6, thighL=.4), n=70, l=.10, hiro=.9, sage=.9, k=4)
def ookami(m):
    def f(p):
        x, y, z = p; q = [ab(x), y, z]; d = sm(ell(p, (0, 1.738, .000), (.098, .098, .112)), ell(p, (0, 1.752, .070), (.066, .046, .062)), .03)   # 頭と額
        hana = sm(box(p, (0, 1.706, .165), (.022, .016, .062), .015), cap(p, (0, 1.722, .120), (0, 1.713, .222), .024, .013), .012); d = sm(d, hana, .022)   # 額から段を付けて落ちる、四角い鼻面
        d = sm(d, cap(q, (.027, 1.697, .130), (.014, 1.690, .220), .015, .011), .010); d = sm(d, ell(p, (0, 1.708, .232), (.0145, .0115, .010)), .004)
        d = sm(d, cap(q, (.022, 1.757, .108), (.062, 1.770, .066), .011, .009), .012); d = sm(d, ell(q, (.082, 1.700, .040), (.036, .046, .040)), .03)   # 眉と頬の毛
        w = ab(((ab(x) * 1.0 + y * .55 - z * .35) / .021) % 1 - .5) * 2; d = d - .0022 * w * ss(.13, .02, z) - .0022 * ns(x * 120, y * 60 + z * 60, z * 40)
        d = sx(d, -ell(q, (.0385, 1.737, .128), (.0150, .0090, .018)), .005); d = sx(d, -ell(q, (.0070, 1.7070, .243), (.0034, .0030, .006)), .002); d = sx(d, -cap(q, (.016, 1.682, .232), (.036, 1.692, .120), .0030, .0016), .003)
        d = sm(d, _kao(p, 0) - .010, .015); d = mx(d, -(_kao(p, 0) - .003)); return mx(d, 1.678 - .9 * clip(.105 - z, 0, .10) - y)
    m.sdf(f, (-.14, 1.60, -.14), (.14, 1.86, .26), .0062, 5, HEAD, 5000, am3=1, uv=lambda V: np.stack([np.arctan2(V[:, 0], V[:, 1] - 1.700) * .11, .3 - V[:, 2] * .9], 1))
    m.sdf(lambda p: sx(ell(p, (0, 1.7085, .2345), (.0165, .0125, .0125)), -ell([ab(p[0]), p[1], p[2]], (.0080, 1.7070, .247), (.0040, .0036, .007)), .002), (-.022, 1.69, .215), (.022, 1.727, .252), .0036, 29, HEAD, 360)
    def ago(p):  # 下顎
        x, y, z = p; d = cap(p, (0, 1.632, .090), (0, 1.645, .208), .026, .0135); return mx(mx(d, y - (1.646 + .10 * (z - .09))), -(_kao(p, 0) - .003))
    m.sdf(ago, (-.04, 1.60, .05), (.04, 1.69, .23), .0056, 5, HEAD, 700, uv=lambda V: np.stack([V[:, 0], .3 - V[:, 2]], 1))
    for q in (1, -1):
        def e(p): x, y, z = p[0] * q, p[1], (p[2] + .004) * 1.55; d = cap([x, y, z], (.063, 1.808, 0), (.090, 1.915, -.01), .038, .005); return mx(d * .6, -cap([x, y, z - .030], (.064, 1.812, 0), (.090, 1.905, 0), .024, .002) * .6)
        m.sdf(e, (min(q * .02, q * .14), 1.77, -.04), (max(q * .02, q * .14), 1.94, .035), .0054, 5, HEAD, 760, uv=lambda V: np.stack([V[:, 0], V[:, 1] * .7], 1)); tama(m, [q * .0370, 1.7365, .1120], .0125, 15, HEAD, n=10, k=6); tama(m, [q * .0378, 1.7365, .1205], .0058, 29, HEAD, n=8, k=5)
        [m.tube([[q * x, y, z], [q * x * 1.02, y - l, z + .002]], [.0042, .0006], 11, HEAD, k=6) for x, y, z, l in ((.0135, 1.688, .222, .024), (.018, 1.686, .200, .011), (.0215, 1.686, .182, .010), (.025, 1.686, .163, .010), (.006, 1.690, .231, .008))]; [m.tube([[q * x, y, z], [q * x, y + l, z + .003]], [.0036, .0006], 11, HEAD, k=5) for x, y, z, l in ((.0085, 1.652, .206, .020), (.013, 1.652, .186, .011), (.016, 1.650, .168, .010))]
    eri(m, 5, r1=.150, r0=.096, y0=1.650, off=.03, dan=2, rows=8, step=.016, sake=.35, kobu=.014, hida=.007, nh=12, kob=1.9, W=lambda P: (lambda k: HEAD * k + CH * (1 - k))(ss(1.52, 1.64, P[:, 1])[:, None]))
def hane(m, p, d, sita, L, w, W, seed=0, sori=.03, mat=30):  # 羽一枚：軸の左右に薄い面。sita は反る向き
    p = np.array(p, float); d = nz(np.array(d, float)); s = nz(np.cross(d, sita)); u9 = nz(np.cross(s, d)); t = np.linspace(0, 1, 9); u = np.array([-1, -.5, 0, .5, 1.]); T9, U9 = np.meshgrid(t, u, indexing='ij'); ha = w * (sin(clip(T9 * 1.02 + .03, 0, 1) ** .62 * PI)) ** .55 * np.where(U9 < 0, .72, 1.0); P = p + d * (L * T9)[..., None] + s * (U9 * ha)[..., None] + u9 * (sori * T9 ** 2 - .16 * ha * U9 ** 2)[..., None]; m.grid(P, np.stack([U9, T9], -1), np.stack([0 * T9 + mat, 60 + 0 * T9, 0 * T9 + (seed * 47) % 255, 0 * T9], -1).reshape(-1, 4), W, .60 + .40 * T9); m.tube(p + d * (L * t[:7])[:, None] + u9 * (sori * t[:7] ** 2)[:, None], np.linspace(.0032, .0010, 7), 11, W, k=4)
def G_kamome(m):  # 鴎羽：嘴の鋭い鳥の兜。目は深い切れ込み。背に畳んだ風切り羽
    moto(m); zu(m, mat=21)
    def f(p):
        x, y, z = p; X = ab(x); q = [X, y, z]; d = ell(p, (0, 1.724, -.004), (.100, .112, .130)); d = sm(d, ell(p, (0, 1.660, .010), (.084, .085, .096)), .03); d = sm(d, _kao(p, 0) - .013, .02); d = sm(d, cap(p, (0, 1.752, .070), (0, 1.712, .150), .036, .022), .03)
        d = sm(d, cap(q, (.010, 1.757, .132), (.082, 1.776, .050), .0085, .0100), .008); d = sx(d, -cap(q, (.026, 1.733, .150), (.066, 1.745, .108), .0085, .0060), .003)   # 怒った眉と、切れ上がる目
        s9 = hyp(x * 1.1, z - .14); d = d - .0050 * (((s9 / .026) + .35 * ab(sin(np.arctan2(x, y - 1.70) * 11))) % 1) * ss(.085, .030, z); d = mx(d, -sm(d + .013, _kao(p, 0) - .004, .004) if 0 else -(d + .012)); return mx(d, 1.592 + .30 * clip(.03 - z, 0, .1) - y)
    m.sdf(f, (-.12, 1.57, -.155), (.12, 1.86, .19), .0066, 31, HEAD, 5200, am3=1); m.sdf(lambda p: ell(p, (0, 1.715, .02), (.075, .085, .078)), (-.09, 1.61, -.07), (.09, 1.82, .12), .016, 21, HEAD, 300)
    def hashi(p):
        x, y, z = p; L = [[0, 1.728, .135], [0, 1.728, .185], [0, 1.716, .232], [0, 1.688, .262], [0, 1.648, .268]]; d = curve([x * 1.35, y, z], L, [.0310, .0250, .0180, .0105, .0008], .006); d = sm(d, .8 * ab(x) + (y - 1.754 + .28 * (z - .135)) if 0 else d, .001); s_ = cap([x * 1.2, y, z], (0, 1.690, .125), (0, 1.682, .212), .0200, .0060); return mn(d, s_)
    m.sdf(hashi, (-.04, 1.64, .10), (.04, 1.768, .28), .0044, 29, HEAD, 1700); [tama(m, [q * .045, 1.7385, .110], .0085, 15, HEAD, n=8, k=5) for q in (1, -1)]
    for i in range(7): a = (i - 3) * .20; hane(m, [sin(a) * .05, 1.800 + .022 * cos(a), -.030], [sin(a) * .75, .42, -1], [0, 1, .4], .17 - .012 * ab(i - 3), .020, HEAD, seed=i * 5, sori=-.02)   # 後ろへ流れる冠羽
    dou(m, mat=4, rows=3, trim=2, step=.008); obi(m, 1.0, .010, mat=2); eri(m, 13, r1=.215, r0=.090, y0=1.590, dan=4, rows=8, step=.012, kobu=.018, hida=0, off=.014); kusazuri(m, 6, mat=13, rows=4, l=.30, flare=.08, step=.013, trim=None, gapf=.0); k_(m, mat=4, rows=3); s_(m, mat=4, rows=3); d_(m, mat=13, rows=4, l=.24, w=1.2, off=.024, flare=.04, step=.012, trim=None)
    for s, q in (('L', 1), ('R', -1)):
        for i in range(10): e = .62 + .72 * i / 9; hane(m, [q * (.190 - .012 * i), 1.440 + .008 * i, -.095 - .010 * i], [q * cos(e) * .95, sin(e), -.30 - .06 * i / 9], [0, .10, 1.], .46 - .16 * ab(i / 9 - .35) - .05 * (i % 3 == 1), .036, bone(chest=.7, **{'clav' + s: .3}), seed=i * 3 + (q > 0), sori=.05)
def G_konoe(m):  # 白銀：三日月の前立と、左右のそろった大きな肩
    moto(m); zu(m); me9(m); menpo(m, 1, 'taira', trim=2); hachi(m, 1, suji=24, sr=.0018, hisa=.034); shikoro(m, 1, rows=3, l=.115, fl=.060, kaeshi=.03); nodowa(m, 1, rows=2, step=.008)
    A = np.linspace(-PI / 2 - 1.95, -PI / 2 + 1.95, 23)[::-1]; e = sin(np.linspace(0, PI, 23)) * .021 + .001; c = np.stack([cos(A), sin(A)], -1); maedate(m, [list(map(tuple, c * (.108 - e)[:, None])), list(map(tuple, c * (.108 + e)[:, None]))], np.array([0, 1.900, .150]), rx=-.22, th=.010); m.sdf(lambda p: sm(cap(p, (0, 1.752, .134), (0, 1.800, .158), .011, .008), ell(p, (0, 1.762, .142), (.024, .012, .010)), .008), (-.03, 1.735, .11), (.03, 1.82, .175), .005, 2, HEAD, 500)
    dou(m, mat=1, rows=2, step=.010, saki=.016); obi(m, 1.0, .012, mat=4, maki=2, musubi=1); d_(m, mat=1, rows=3, l=.21, w=1.25, off=.026, flare=.045, step=.011); d_(m, mat=1, rows=1, l=.10, w=1.0, off=.050, up=.06, flare=.02); kusazuri(m, 7, mat=1, rows=3, l=.26, y=1.0, off=.026, step=.009); k_(m); s_(m)
def G_taruhi(m):  # 垂氷：白糸の具足。兜の鉢から氷柱が生える
    moto(m); zu(m); me9(m); menpo(m, 1, 'taira', trim=2); hachi(m, 1, hisa=.034, saki=.02); shikoro(m, 0, rows=5, l=.15, fl=.060, kaeshi=.03); nodowa(m, 0, rows=3)
    q = np.random.RandomState(11)
    for i in range(13):  # 太い根もとが鉢に食い込み、隣どうしが溶けてつながる
        a = -1.9 + 3.8 * i / 12 + (q.rand() - .5) * .16; l = [.07, .11, .06, .16, .10, .20, .13, .23, .09, .17, .08, .12, .06][i]; o = .30 + .22 * q.rand(); d = nz(np.array([sin(a) * o * 1.3, 1., cos(a) * o * .9 + (q.rand() - .5) * .2])); p0 = np.array([sin(a) * .094, 1.772 + .010 * cos(a), .008 + cos(a) * .108]); r = .020 + .010 * (l > .12)
        tsuno9(m, [p0 - d * .02, p0 + d * l * .45 + [0, 0, .004], p0 + d * l], r, 22, k=7, wa=.8, n=8); [tsuno9(m, [p0 - d * .01 + [sin(b) * .016, -.006, cos(b) * .016], p0 + d * l * .32 + [sin(b) * .024, 0, cos(b) * .024]], r * .55, 22, k=6, n=5) for b in (a - 1.3, a + 1.4)]
    dou(m, mat=0, rows=8, step=.005); obi(m, 1.0, .009, mat=3, maki=2, musubi=1); d_(m, rows=4, l=.17, w=.95, flare=.02); kusazuri(m, 5, rows=5, l=.33, flare=.07, gapf=.06); k_(m, off=.008); s_(m, off=.009); tare(m, 0, l=.46, w=.13, sake=.2); saya(m)
def G_rofu(m):  # 炉守り：炉の扉を面にし、背に二本の煙突
    moto(m); zu(m, mat=4)
    def f(p):  # 鉄の扉：格子の奥に熾火
        x, y, z = p; d = _kao(p, 0) - .016; d = sm(d, box(p, (0, 1.672, .085), (.062, .072, .040), .030), .02); d = mx(d, -(d + .010)); d = mx(mx(d, .012 - z), 1.588 - y); d = mx(d, y - 1.752); mado = box(p, (0, 1.668, .13), (.040, .040, .08), .012); ko = mx(mado, -mn(ab(((x + .0085) % .017) - .0085) - .0036, ab(y - 1.668) - .0040)); return mx(d, -ko)
    m.sdf(f, (-.105, 1.57, -.01), (.105, 1.77, .16), .0052, 7, HEAD, 3000, am3=2); m.sdf(lambda p: box(p, (0, 1.668, .094), (.045, .046, .012), .012), (-.06, 1.60, .07), (.06, 1.73, .12), .009, 8, HEAD, 400, kage=.2); m.sdf(lambda p: mx(ell(p, (0, 1.660, .098), (.040, .030, .016)), 0 * p[0] - 1), (-.05, 1.62, .07), (.05, 1.70, .125), .008, 18, HEAD, 300, kage=0)
    for x, y in ((-.052, 1.735), (.052, 1.735), (-.050, 1.602), (.050, 1.602)): m.sdf(lambda p: ell(p, (x, y, .112), (.0075, .0075, .009)), (x - .012, y - .012, .098), (x + .012, y + .012, .125), .0040, 2, HEAD, 100)
    hachi(m, 7, mae=1.748, hisa=.022, suji=8, sr=.003); eri(m, 4, r1=.215, r0=.090, y0=1.60, dan=2, step=.010, nh=5, off=.02, thick=.010)
    dou(m, mat=4, rows=2, trim=None); d_(m, ('R',), mat=8, rows=2, l=.24, w=1.2, off=.030, flare=.05, step=.014); d_(m, ('L',), mat=4, rows=2, l=.18); obi(m, 1.0, .017, mat=4, maki=1); tare(m, 0, mat=4, l=.58, w=.28, off=.036, hida=.006, n=12); kusazuri(m, 5, mat=4, rows=2, l=.24, skip=(2,)); k_(m, mat=8, off=.014); s_(m, mat=1)
    for x, yt in ((-.105, 2.02), (.115, 1.90)):  # 口は開いた筒。中は煤と熾
        f2 = lambda p: (lambda r: mn(mx(mx(r - .040, .032 - r), mx(yt - .80 - p[1], p[1] - yt)), mn(mx(mx(r - .047, .032 - r), ab(p[1] - yt + .012) - .010), mx(mx(r - .045, .034 - r), ab(p[1] - 1.50) - .008))))(hyp(p[0] - x, p[2] + .222) + .0012 * ns(p[0] * 60, p[1] * 40, p[2] * 60)); m.sdf(f2, (x - .06, 1.21, -.28), (x + .06, yt + .01, -.16), .0085, 8, CH, 1500); suri(m, [(.002, yt - .055), (.033, yt - .055)], 18, CH, n=12, c=(x, -.222), inn=False); suri(m, [(.0325, yt - .004), (.0325, yt - .060)], 21, CH, n=14, c=(x, -.222), inn=False)
    m.sdf(lambda p: box(p, (0, 1.30, -.215), (.150, .110, .050), .022), (-.17, 1.17, -.28), (.17, 1.43, -.15), .014, 7, CH, 900); [himo(m, [[q * .10, 1.40, -.19], [q * .118, 1.50, -.07], [q * .118, 1.485, .07], [q * .115, 1.36, .155], [q * .13, 1.22, .150]], .018, 4, WK, n=14, hida=0, sake=0, thick=.007) for q in (1, -1)]
def G_kujira(m):  # 鯨骨：背から胸へ回る肋と、下顎の骨を頬に渡した兜
    moto(m); kao(m); zukin(m, 4)
    def ha(p): x, y, z = p; X = ab(x); return -.007 * g1(x, .010) * ss(1.72, 1.80, y) + .010 * g1(X - .062, .022) * g1(z - .062, .05) * g1(y - 1.772, .020) - .003 * ns(x * 40, y * 40, z * 40) - .016 * g1(X - .040, .016) * g1(y - 1.772, .013) * (z > 0) - .006 * g1(y - 1.742, .008) * ab(sin(np.arctan2(x, z) * 17)) * (z > .02)
    hachi(m, 11, r=(.112, .127, .140), mae=1.732, yoko=1.690, usi=1.640, hisa=0, trim=None, kubomi=lambda p: -ha(p), atu=.013); 
    def ago(p):  # 左右の下顎の骨：こめかみから顎の先へ、一続きで先細り
        q = [ab(p[0]), p[1], p[2]]; d = curve(q, [[.112, 1.745, -.005], [.118, 1.705, .045], [.104, 1.655, .098], [.066, 1.612, .140], [.012, 1.590, .160]], [.0200, .0165, .0130, .0115, .0130], .012); return sm(d, ell(q, (.110, 1.752, -.004), (.022, .030, .030)), .012) - .0016 * ns(p[0] * 60, p[1] * 60, p[2] * 60)
    m.sdf(ago, (-.15, 1.56, -.05), (.15, 1.80, .185), .0066, 11, HEAD, 1700); [m.sdf(lambda p: tor(rot(p, 2, q * .5, (q * .114, 1.742, .002)), (q * .114, 1.742, .002), .0265, .0045, 1), (q * .114 - .045, 1.70, -.045), (q * .114 + .045, 1.785, .05), .0050, 3, HEAD, 500) for q in (1, -1)]
    dou(m, mat=4, rows=3, trim=None); eri(m, 4, r1=.150, nh=7, hida=.008, sake=.2)
    for i in range(6):  # 肋：背骨から始まり、脇で太く、胸骨へ先細り
        y0 = 1.425 - .062 * i; h = 3.02 if i < 4 else [2.30, 1.70][i - 4]; a = np.linspace(3.02, 3.02 - h + .04, 21); t = np.linspace(0, 1, 21); yy = y0 - .070 * sin(t * PI * .72) + .052 * t ** 2 - (.02 * t if i > 3 else 0); c = np.stack([0 * a, yy, 0 * a - .012], -1); d = np.stack([sin(a), 0 * a, cos(a)], -1); q9 = smooth(uchiD(c, d, .030, .29, .05)[None], 5)[0]; P = c + d * q9[:, None]; r = np.interp(t, [0, .10, .45, .85, 1.], [.0130, .0115, .0140, .0095, .0030 if i > 3 else .0085])
        for q in (1, -1): m.tube(P * [q, 1, 1], r, 11, WD, k=8, flat=.72, up=[0, 1, .01])
    m.sdf(lambda p: curve([p[0], p[1], p[2] + 0 * p[0]], [[0, y, float(uchiD(np.array([[0, y, -.012]]), np.array([[0, 0, 1.]]), .032, .30, .05)[0]) - .012] for y in (1.440, 1.385, 1.320, 1.255, 1.185)], [.020, .0145, .0165, .0140, .0060], .012) - .0015 * ns(p[0] * 70, p[1] * 70, 3), (-.035, 1.16, .05), (.035, 1.47, .25), .0066, 11, WD, 1100)
    for i, y in enumerate(np.arange(1.03, 1.47, .055)): z = -float(uchiD(np.array([[0, y, -.012]]), np.array([[0, 0, -1.]]), .022, .30, .05)[0]) - .016; m.sdf(lambda p: sm(ell(p, (0, y, z), (.024, .021, .020)), cap(p, (0, y + .004, z), (0, y - .018, z - .032), .010, .004), .010), (-.03, y - .035, z - .045), (.03, y + .03, z + .03), .0080, 11, WD, 260)
    obi(m, 1.0, .014, maki=2, musubi=1); d_(m, mat=11, rows=2, l=.17, w=1.0, off=.026, step=.012, trim=None); hakama(m, .40, sake=.25); k_(m, mat=11, trim=3); s_(m, mat=11, trim=3)
def kimen(m, mat=27, cap9=3400, kuchi=1):  # 彫った木の面：面取りした頬、切れ長の目の穴、結んだ口
    def f(p):
        x, y, z = p; X = ab(x); q = [X, y, z]; d = _kao(p, 0) - .012; d = sm(d, ell(q, (.040, 1.660, .098), (.026, .020, .018)), .010); d = sm(d, hana(p, .132, .160), .003); d = sm(d, cap(q, (.012, 1.727, .124), (.060, 1.735, .092), .0085, .006), .006); d = sx(d, .62 * X + .78 * z - .1275, .004); d = mx(d, -(d + .010)); d = sx(d, -cap(q, (.0185, 1.697, .13), (.050, 1.704, .100), .0078, .0050), .003); d = sx(d, -cap(q, (0, 1.6385, .14), (.034, 1.628, .114), .0052, .0030), .002) if kuchi else d; return mx(mx(d, .012 - z), 1.580 - y)
    m.sdf(f, (-.11, 1.57, -.0), (.11, 1.80, .17), .0054, mat, HEAD, cap9, am3=2); m.sdf(lambda p: mx(mx(_kao(p, 0) - .0035, -(_kao(p, 0) + .004)), mx(.05 - p[2], ab(p[1] - 1.67) - .05)), (-.08, 1.60, .03), (.08, 1.74, .14), .010, 21, HEAD, 500)
def G_moraiki(m):  # 葦葺き：深い藁笠と蓑、木の面
    moto(m); zu(m); kimen(m); kasa(m, R=.245, h=.20, y=1.935, tilt=.05); ago_o(m, r=.0045)
    dou(m, mat=6, rows=5, step=.012, trim=None, kata=3); eri(m, 6, r1=.225, r0=.080, dan=3, rows=9, step=.016, hida=0, off=.018, kobu=.012, thick=.012); obi(m, 1.0, .013, maki=3, musubi=1); d_(m, mat=6, rows=3, l=.24, w=1.35, flare=.07, step=.016, off=.026, trim=None); kusazuri(m, 8, mat=6, rows=3, l=.36, flare=.09, step=.016, trim=None, gapf=.02); s_(m, mat=4, rows=4, knee=0, trim=3); k_(m, mat=4, rows=4, trim=3)
    r = np.random.RandomState(5)
    for i in range(16): z = -.225 - .05 * r.rand(); o = (r.rand() - .5) * .20; a = .62 + (r.rand() - .5) * .22; L = .62 + .24 * r.rand(); c = np.array([.02 + o * .6, 1.42 - o * .6, z]); d = np.array([sin(a), cos(a), 0]); m.tube([c - d * L * .5, c + [.006, -.008, 0], c + d * L * .5], [.011 + .006 * r.rand(), .012, .005], 27, CH, k=6)
    for k in (-.15, .15): c = np.array([.02 + k * .58, 1.42 + k * .81, -.250]); a = np.arange(14) / 14 * 2 * PI; m.tube(c + np.stack([-cos(a) * .105 * .81, cos(a) * .105 * .58, sin(a) * .050], -1), .010, 3, CH, k=6, closed=True)
    [m.tube([[q * .095, 1.35, -.235], [q * .110, 1.475, -.10], [q * .110, 1.50, .03], [q * .118, 1.36, .165], [q * .10, 1.25, -.0 + .175]], .009, 3, WK, k=6) for q in (1, -1)]
def G_todai(m):  # 灯台守：潜り兜の上に灯室
    moto(m); c = (0, 1.712, .012); R = .136
    f = lambda p: mx(mx(mx(L3(p, c) - R, -(L3(p, c) - R + .010)), 1.602 - p[1]), .072 - hyp(p[0], p[1] - 1.702) if 0 else -mx(hyp(p[0], p[1] - 1.702) - .066, -p[2]))
    m.sdf(f, (-.15, 1.59, -.14), (.15, 1.86, .16), .0072, 2, HEAD, 3000, am3=2); z9 = lambda r: c[2] + np.sqrt(R * R - r * r)
    m.sdf(lambda p: mn(tor(p, (0, 1.702, z9(.066) + .004), .070, .0125, 2), mx(mx(ab(hyp(p[0], p[1] - 1.702) - .066) - .008, ab(p[2] - z9(.066) + .012) - .022), -1 + 0 * p[0])), (-.095, 1.61, .09), (.095, 1.80, .165), .0060, 2, HEAD, 1900)
    [m.sdf(lambda p: ell(p, (sin(a) * .070, 1.702 + cos(a) * .070, z9(.066) + .016), (.0055, .0055, .006)), (sin(a) * .070 - .009, 1.702 + cos(a) * .070 - .009, z9(.066) + .004), (sin(a) * .070 + .009, 1.702 + cos(a) * .070 + .009, z9(.066) + .026), .0040, 2, HEAD, 60) for a in np.arange(8) / 8 * 2 * PI + .39]
    r = np.linspace(.002, .060, 6); suri(m, [(q, 0) for q in r], 22, HEAD, n=20, inn=False) if 0 else m.sdf(lambda p: mx(ell(p, (0, 1.702, .098), (.066, .066, .044)), .116 - p[2]), (-.07, 1.63, .11), (.07, 1.775, .15), .0070, 22, HEAD, 700, kage=.3, am3=2)   # 丸窓の硝子：前へふくらむ
    [m.tube([[x, 1.702 - np.sqrt(.066 ** 2 - x * x), .134], [x, 1.702, .152], [x, 1.702 + np.sqrt(.066 ** 2 - x * x), .134]], .0042, 2, HEAD, k=6) for x in (-.026, .026)]
    # 灯室：兜から立つ台・硝子・柱・屋根・頂の輪を、一続きで
    y = 1.842; m.sdf(lambda p: (lambda r, h: mn(sm(mx(r - .072 + 1.1 * clip(h, 0, .02), ab(h - .000) - .014), mx(r - .056, ab(h - .016) - .010), .010), mn(mx(r - .064, ab(h - .118) - .0055), mx(mx(r - .060 + .95 * (h - .118), .118 - h), h - .180))))(hyp(p[0], p[2] - .008), p[1] - y), (-.085, y - .03, -.08), (.085, y + .19, .095), .0062, 2, HEAD, 2400); m.sdf(lambda p: mx(hyp(p[0], p[2] - .008) - .036, ab(p[1] - y - .068) - .046), (-.045, y + .01, -.04), (.045, y + .125, .055), .0080, 15, HEAD, 420, kage=0)
    [m.tube([[sin(a) * .052, y + .016, .008 + cos(a) * .052], [sin(a) * .052, y + .118, .008 + cos(a) * .052]], .0050, 2, HEAD, k=6) for a in np.arange(6) / 6 * 2 * PI + .5]; [kabutowa(m, np.stack([sin(np.arange(24) / 24 * 2 * PI) * .053, 0 * np.arange(24) + y + h, .008 + cos(np.arange(24) / 24 * 2 * PI) * .053], -1)[np.r_[0:24, 0]], .0032, 2) for h in (.050, .086)]; a = np.arange(16) / 16 * 2 * PI; m.tube(np.stack([sin(a) * .013, y + .194 + cos(a) * .013, 0 * a + .008], -1), .0042, 2, HEAD, k=6, closed=True)
    [m.tube([[q * .060, y - .006, .008], [q * .098, y - .040, .008], [q * .128, y - .110, .010]], [.0065, .0060, .0085], 2, HEAD, k=6) for q in (1, -1)]   # 台を兜の脇で支える腕金
    dou(m, mat=4, rows=2, trim=2); eri(m, 2, r1=.205, r0=.118, y0=1.606, dan=2, step=.010, hida=0, off=.026, thick=.010, trim=2, kob=1.0); kan(m, 1.604, .124, .0095, mat=2, W=NEK); obi(m, 1.0, .015, mat=4); d_(m, mat=2, rows=2, l=.14, w=1.0, off=.028); kusazuri(m, 5, mat=4, rows=2, l=.26, trim=2); k_(m, mat=4, rows=3); s_(m, mat=2, rows=1)
def L3(p, c): return np.sqrt((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2)
def G_ryuurin(m):  # 竜鱗：細かい鱗と、白い角
    moto(m); zu(m); me9(m); menpo(m, 7, 'ara'); hachi(m, 12, mae=1.738, hisa=.030, hmat=7); shikoro(m, 12, rows=4, l=.14, kaeshi=.02); nodowa(m, 12, rows=3, r1=.18)
    dou(m, mat=12, rows=9, step=.006); obi(m, 1.0, .013, mat=4); d_(m, mat=12, rows=5, l=.23, w=1.15, flare=.045, off=.026); kusazuri(m, 7, mat=12, rows=5, l=.30); k_(m, mat=12, rows=4); s_(m, mat=12, rows=4)
    for s in 'LR':
        q = 1 if s == 'L' else -1; tsuno9(m, [[q * .060, 1.780, .070], [q * .105, 1.835, .040], [q * .140, 1.895, -.045], [q * .150, 1.965, -.135]], .0215, 11, wa=1, k=10); W = bone(**{'arm' + s: .62, 'clav' + s: .38})
        for i in range(3): x = .178 + .055 * i; y = 1.540 - .055 * i; tsuno9(m, [[q * x, y - .02, -.01], [q * (x + .035), y + .035, -.02], [q * (x + .055), y + .085, -.045]], .0165 - .002 * i, 11, W=W, n=8, k=8)
    for i in range(6): tsuno9(m, [[0, 1.46 - .07 * i, -.13], [0, 1.475 - .07 * i, -.185], [0, 1.49 - .07 * i, -.235 + .008 * i]], .020, 11, W=WD, n=7, k=7)
def G_nanazao(m):  # 船板の具足：背に七本の櫂。舫い綱を襷に巻く
    moto(m); zu(m); me9(m); nunomen(m, 4); hachi(m, 7, r=(.114, .108, .132), mae=1.742, yoko=1.700, usi=1.690, hisa=.050, suji=0); maki(m, 4, r=.030, n=2, y=1.515, tare9=1)
    dou(m, mat=10, rows=5, off=.024, step=.012, trim=None, kata=3); obi(m, 1.0, .016, maki=3, musubi=-1); d_(m, ('L',), mat=10, rows=4, l=.27, w=1.2, off=.030, flare=.05, step=.014, trim=3); d_(m, ('R',), mat=10, rows=2, l=.15, off=.028, step=.013, trim=3); kusazuri(m, 7, mat=10, rows=3, l=.27, step=.012, trim=None); k_(m, mat=4, rows=5, trim=3); s_(m, mat=10, rows=1, trim=3)
    for o9 in (0, .027): a = np.arange(48) / 48 * 2 * PI; P, _ = rin(1.235 + .165 * sin(a + .55) + o9, .036); m.tube(P, .0125, 3, WD, k=7, closed=True)
    for i in range(7):
        a = (i - 3) * .335; d = nz(np.array([sin(a), cos(a), -.06])); c9 = nz(np.cross(d, [0, 0, 1])); p = np.array([sin(a) * .03, 1.24, -.225 - .012 * (i % 2)]); L = .68 - .035 * ab(i - 3); u = np.linspace(0, 1, 15); w = np.interp(u, [0, .52, .60, .70, .92, 1.], [.0125, .0125, .030, .046, .055, .044]); th = np.interp(u, [0, .52, .62, 1.], [.0125, .0125, .0085, .0040]); Y = nz(np.cross(c9, d)); k = 10; b = np.arange(k) / k * 2 * PI; C0 = p - d * .10 + d * ((L + .10) * u)[:, None]; P = C0[:, None] + c9 * (np.sign(cos(b)) * ab(cos(b)) ** .7 * w[:, None])[..., None] + Y * (np.sign(sin(b)) * ab(sin(b)) ** .8 * (th[:, None] + .004 * (1 - ab(cos(b)))))[..., None]
        for x in (0,): m.grid(P, np.stack([np.broadcast_to(b * .01, P.shape[:2]), np.broadcast_to(u[:, None], P.shape[:2])], -1), np.stack([0 * P[..., 0] + 33, np.broadcast_to(60 + 170 * ab(cos(b)) ** 6, P.shape[:2]), np.broadcast_to(u[:, None] * 255, P.shape[:2]), 0 * P[..., 0] + 1], -1).reshape(-1, 4), CH, wrap=True); E = P[-1]; m.grid(np.stack([E, np.repeat(E.mean(0)[None], k, 0)]), np.zeros((2, k, 2)) + [0, 1.], [33, 200, 255, 1], CH, wrap=True)
    m.tube([[-.13, 1.36, -.235], [0, 1.40, -.262], [.13, 1.36, -.235]], .013, 3, CH, k=6); m.tube([[-.10, 1.26, -.235], [0, 1.28, -.262], [.10, 1.26, -.235]], .013, 3, CH, k=6); [m.tube([[q * .12, 1.35, -.235], [q * .112, 1.475, -.10], [q * .110, 1.50, .03], [q * .118, 1.36, .165]], .010, 3, WK, k=6) for q in (1, -1)]
def G_mumei(m):  # 名乗らず：黒一色。前立の鏡が割れている
    moto(m); zu(m); me9(m); menpo(m, 7, 'taira'); hachi(m, 7, suji=8, sr=.004, hisa=.038, mae=1.733); shikoro(m, 0, rows=5, l=.155, fl=.105, kaeshi=.03); nodowa(m, 0, rows=3, r1=.185)
    c = np.array([0, 1.893, .176]); T9 = lambda p: rot(p, 0, .20, tuple(c)); m.sdf(lambda p: (lambda q: mx(hyp(q[0], q[1] - c[1]) - .066, ab(q[2] - c[2]) - .006))(T9(p)), c - .08, c + .08, .0062, 25, HEAD, 1300, kage=.3, am3=1); m.sdf(lambda p: (lambda q: mn(tor(q, c, .0705, .0072, 2), mn(cap(q, c + [-.078, 0, -.002], c + [-.066, 0, 0], .009), cap(q, c + [.066, 0, -.002], c + [.078, 0, -.002], .009))))(T9(p)), c - .095, c + .095, .0058, 2, HEAD, 1900)
    m.sdf(lambda p: mn(curve([ab(p[0]), p[1], p[2]], [[.020, 1.752, .128], [.046, 1.790, .150], [.058, 1.836, .162]], [.0085, .0070, .0060], .006), sm(cap(p, (0, 1.750, .130), (0, 1.822, .158), .012, .008), ell(p, (0, 1.757, .136), (.034, .012, .010)), .008)), (-.08, 1.735, .10), (.08, 1.85, .19), .0056, 2, HEAD, 1100)   # 鉢から立つ金具
    dou(m, mat=0, rows=6, trim=7); obi(m, 1.0, .010, mat=4, maki=2, musubi=1); d_(m, mat=0, rows=6, l=.36, w=1.45, off=.036, flare=.09, up=.075, trim=2); kusazuri(m, 6, rows=3, l=.22, trim=7); k_(m, trim=7); s_(m, trim=7)
def G_kaerazu(m):  # 孵らず：頭まで一つの卵の殻。片側が欠けて、中の闇から目が覗く。割れは奥だけが光る
    moto(m); zu(m, mat=21); tama(m, [-.031, 1.694, .108], .0125, 36, HEAD, n=12, k=8); e = lambda p: (lambda k: ell([p[0] * k, p[1], (p[2] - .016) * k + .016], (0, 1.722, .016), (.118, .162, .138)))(1 + .9 * clip(p[1] - 1.75, 0, .2))
    R1 = [(-.030, 1.700, .034), (-.056, 1.738, .026), (-.020, 1.668, .022), (-.072, 1.704, .020)]
    def kake(p):  # 欠け：角ばった破片を抜いた形
        x, y, z = p; d = 9.
        for T in ([(-.082, 1.716), (-.052, 1.762), (-.016, 1.744), (.010, 1.700), (-.012, 1.668), (-.060, 1.676)], [(-.030, 1.735), (-.004, 1.778), (.012, 1.752), (.000, 1.716)], [(-.040, 1.690), (-.046, 1.640), (-.018, 1.652), (-.008, 1.690)]):   # 尖った角の破片を三枚抜く
            c = np.mean(T, 0); e9 = -9.
            for (a, b_), (a2, b2) in zip(T, T[1:] + T[:1]): n9 = np.array([b2 - b_, a - a2]); n9 = n9 / np.hypot(*n9); n9 = n9 if (np.array([a, b_]) - c) @ n9 > 0 else -n9; e9 = mx(e9, (x - a) * n9[0] + (y - b_) * n9[1])
            d = mn(d, e9)
        return mx(d, .03 - z)
    WR = [[(-.012, 1.722), (.014, 1.744), (.008, 1.772), (.036, 1.790), (.032, 1.822), (.054, 1.842)], [(.014, 1.744), (.046, 1.738), (.066, 1.752)], [(-.012, 1.672), (.018, 1.660), (.026, 1.634), (.052, 1.622)], [(-.060, 1.752), (-.056, 1.790), (-.030, 1.812), (-.034, 1.846)], [(.018, 1.660), (.050, 1.672), (.078, 1.662)]]
    def wa(p):
        P = [p[0], p[1], 0 * p[0]]; d = 9.
        for L in WR: n = len(L); d = mn(d, curve(P, [[*q, 0] for q in L], np.linspace(.0042, .0016, n)))
        return mx(d, .02 - p[2])
    m.sdf(lambda p: mx(mx(mx(mx(e(p), -(e(p) + .011)), 1.590 - p[1]), -kake(p)), -mx(wa(p), -(e(p) + .0065))), (-.13, 1.58, -.14), (.13, 1.90, .17), .0052, 14, HEAD, 6500, am3=1)
    dou(m, mat=14, rows=3, off=.022, step=.014, trim=None); eri(m, 14, r1=.190, r0=.080, y0=1.592, dan=2, rows=8, step=.012, hida=0, sake=.22, off=.018, thick=.010); obi(m, 1.0, .011, mat=4, maki=2, musubi=1); d_(m, ('L',), mat=14, rows=3, l=.24, w=1.30, off=.034, flare=.06, step=.016, trim=None); d_(m, ('R',), mat=14, rows=1, l=.10, w=1.0, off=.028, trim=None); kusazuri(m, 5, mat=14, rows=2, l=.26, step=.014, flare=.08, trim=None, skip=(1,)); k_(m, mat=14, off=.012, trim=None); s_(m, mat=14, off=.012, trim=None)
    L = [[-.10, 1.40], [-.055, 1.375], [-.070, 1.335], [-.020, 1.305], [-.035, 1.255], [.015, 1.225], [.005, 1.175], [.035, 1.13]]; q = np.array([[x, y, float(uchiD(np.array([[x, y, -.012]]), np.array([[0, 0, 1.]]), .024, .30, .05)[0]) - .002] for x, y in L]); m.tube(q, [.0010, .003, .0034, .0040, .0040, .0034, .0026, .0006], 18, WD, k=6)
def fujitsubo(m, P9, W, seed=7):  # 藤壺：縦の稜のある火口形。口は暗い
    r = np.random.RandomState(seed)
    for p, o, R in P9:
        p = np.array(p, float); o = nz(np.array(o, float)); x = nz(np.cross(o, [.1, 1, .2])); y9 = np.cross(o, x); k = 14; a = np.arange(k) / k * 2 * PI + r.rand() * 6; rr = lambda s: s * (1 + .13 * (np.arange(k) % 2 * 2 - 1)); H = R * (1.0 + .4 * r.rand()); L = [(rr(R), -.004), (rr(R * .80), H * .55), (rr(R * .50), H), (rr(R * .34), H * .96), (rr(R * .30), H * .45)]; G9 = np.stack([p + o * h + (x * cos(a)[:, None] + y9 * sin(a)[:, None]) * q[:, None] for q, h in L]); m.grid(G9, np.stack([np.broadcast_to(a * .02, G9.shape[:2]), np.broadcast_to(np.linspace(0, 1, 5)[:, None], G9.shape[:2])], -1), np.stack([np.full(G9.shape[:2], 34), np.broadcast_to(np.array([60, 90, 230, 120, 0])[:, None], G9.shape[:2]), np.full(G9.shape[:2], 100), np.zeros(G9.shape[:2])], -1).reshape(-1, 4), W, np.array([.55, .9, 1, .5, .12])[:, None], wrap=True, flip=True)
def G_sabi(m):  # 錆びた近衛の具足：平たい鍬形の片方だけが残る。左の兜と肩に藤壺
    moto(m); zu(m); me9(m); menpo(m, 1, 'ago'); hachi(m, 1, suji=16, trim=None, hisa=.034, mae=1.732); shikoro(m, 1, rows=3, l=.12, fl=.065, trim=None); nunomen(m, 4, ue=1.690, off=.005, cap9=1800) if 0 else None
    def kuwa(p):  # 鍬形：平たい板。左は根もとから、右は途中で折れる
        x, y, z = p; X = ab(x); z9 = z - .150 + .12 * (y - 1.80); d = curve([X, y, 0 * x], [[.012, 1.768, 0], [.055, 1.800, 0], [.092, 1.862, 0], [.104, 1.935, 0], [.090, 2.010, 0]], [.014, .0175, .0190, .0215, .0060], .01); d = mx(d, ab(z9) - .0035); d = mx(d, np.where(x < 0, .5 * (y - 1.822) - .4 * (X - .06), -1.)); return mx(d, -(hyp(X - .100, y - 1.945) - .0075) if 1 else d) * .9
    m.sdf(kuwa, (-.14, 1.75, .11), (.14, 2.03, .17), .0056, 1, HEAD, 1900, am3=2); m.sdf(lambda p: ell(p, (0, 1.768, .146), (.022, .020, .012)), (-.03, 1.74, .12), (.03, 1.80, .17), .006, 1, HEAD, 260)
    r = np.random.RandomState(9); L = []
    for i in range(20): a = .55 + 1.75 * r.rand(); e9 = -.05 + .75 * r.rand(); o = np.array([sin(a) * cos(e9), sin(e9), cos(a) * cos(e9)]); L.append((np.array(HK) + o * [.110, .124, .128], o, .0075 + .0085 * r.rand()))
    fujitsubo(m, L, HEAD); L = []
    for i in range(17): a = .2 + 1.0 * r.rand(); q = (r.rand() - .5) * 1.6; o = nz(np.array([cos(a), sin(a) + .3, q * .8])); p = np.array([.184, 1.440, -.012]) + o * .118; L.append((p, o, .010 + .009 * r.rand()))
    fujitsubo(m, L, bone(armL=.62, clavL=.38), 3); nodowa(m, 1, rows=2, step=.008, trim=None, sake=.10)
    dou(m, mat=1, rows=3, step=.011, trim=None); obi(m, 1.0, .015, maki=2, musubi=1); obi(m, 1.235, .011, maki=2, off=.030); d_(m, ('L',), mat=1, rows=4, l=.23, w=1.2, off=.026, flare=.05, step=.012); kusazuri(m, 7, mat=1, rows=2, l=.23, step=.011, skip=(1, 4)); hakama(m, .36, sake=.4, flare=.05, off=.020); k_(m, ('L',)); k_(m, ('R',), mat=4, rows=4, trim=3); s_(m, ('R',)); s_(m, ('L',), mat=4, rows=4, trim=3, knee=0)

def G_ami(m):  # 網元：漁網を重ねて着る。硝子の浮き玉を縄で肩に結ぶ
    moto(m); zu(m); me9(m); nunomen(m, 4); kasa(m, R=.225, h=.095, y=1.885, tilt=.07); ago_o(m, r=.0040)
    dou(m, mat=4, rows=2, trim=None); maki(m, 4, r=.027, n=3, y=1.500, tare9=-1); obi(m, 1.0, .016, maki=2, musubi=1); k_(m, mat=4, rows=5, trim=3); s_(m, mat=4, rows=5, trim=3, knee=0); kusazuri(m, 5, mat=4, rows=1, l=.34, flare=.05, trim=3, gapf=.02)
    for d in (1, -1):
        for i in range(17):
            t = np.linspace(0, 1, 13); a = i / 17 * 2 * PI + d * t * 1.55; y = 1.500 - .525 * t; f = ab(cos(a)); y = mn(y, 1.355 + .145 * ss(.28, .80, f)); c = np.stack([0 * y, y, -.012 + 0 * y], -1); e = np.stack([sin(a), 0 * a, cos(a)], -1); r = smooth(uchiD(c, e, .030 + .003 * d, .30, .05)[None], 3)[0]; m.tube(c + e * r[:, None], .0034, 3, WD, k=4)
    for i in range(13):  # 裾の錘：帯から吊る
        a = i / 13 * 2 * PI + .1; P, _ = rin(.97, .040, 13); p = P[i]; m.tube([p + [0, .015, 0], p - [0, .022, 0]], .0030, 3, HP, k=4); m.sdf(lambda q: mx(cap(q, p - [0, .024, 0], p - [0, .050, 0], .0095, .0125), -hyp(q[0] - p[0], q[2] - p[2]) + .0030), p - [.018, .068, .018], p + [.018, -.008, .018], .0058, 7, HP, 110)
    for o in (0, .085): a = np.arange(44) / 44 * 2 * PI; P, _ = rin(1.235 + .160 * sin(a - .9) + o * .32, .036, 44); m.tube(P, .0115, 3, WD, k=6, closed=True)
    def uki(c, R, W, tura):  # 浮き玉：丸い硝子に、縄の網を掛け、肩の縄まで結ぶ
        c = np.array(c, float); tama(m, c, R, 22, W, n=18, k=11); m.A[-1][:, 3] = 3; t = np.linspace(0, PI, 11)
        for i in range(6): b = i / 6 * 2 * PI; m.tube(np.stack([c[0] + sin(t) * cos(b) * (R + .002), c[1] + cos(t) * (R + .002), c[2] + sin(t) * sin(b) * (R + .002)], -1), .0036, 3, W, k=5)
        for h in (.45, -.35): b = np.arange(18) / 18 * 2 * PI; r = np.sqrt(1 - h * h) * (R + .002); m.tube(np.stack([c[0] + sin(b) * r, 0 * b + c[1] + h * R, c[2] + cos(b) * r], -1), .0036, 3, W, k=5, closed=True)
        m.sdf(lambda p: ell(p, c + [0, R + .006, 0], (.012, .012, .012)), c + [-.02, R - .012, -.02], c + [.02, R + .024, .02], .006, 3, W, 120); m.tube([c + [0, R + .004, 0], (c + [0, R, 0]) * .5 + np.array(tura) * .5 + [0, .012, 0], tura], .0062, 3, W, k=6)
    uki([.155, 1.375, .235], .064, WD, [.130, 1.525, .075]); uki([.235, 1.300, .190], .048, WD, [.140, 1.520, .060]); uki([-.075, 1.330, -.225], .058, CH, [-.115, 1.505, -.060]); m.tube([[.150, 1.525, .035], [.170, 1.520, -.010], [.150, 1.520, -.055], [.120, 1.515, -.010], [.150, 1.525, .035]], .0085, 3, SH('L'), k=6)
def G_hasu(m):  # 蓮守：大きな蓮の葉を笠に。若い素顔、藁の襟
    wv = lambda q: (lambda A, T9: (.030 * sin(A * 3 + q) + .016 * sin(A * 7 + q * 2)) * T9 ** 2 + .040 * T9 ** 3)
    moto(m); kao(m); zukin(m, 4, hida=.003); nunomen(m, 6, ue=1.676, off=.011); eri(m, 6, r1=.180, r0=.078, dan=2, rows=8, step=.014, hida=0, off=.018, kobu=.010, thick=.012)
    dou(m, mat=6, rows=4, step=.012, trim=None, kata=3); obi(m, 1.0, .013, maki=2, musubi=1); k_(m, mat=3, rows=5, trim=3); s_(m, mat=6, rows=4, trim=3, knee=0)
    def ha(c, R, W, tilt, q, hen=None, n=48, nk=9):  # 葉：芯の窪みから縁へ波打つ
        t = np.linspace(0, 1, nk); A, T9 = np.meshgrid(np.arange(n) / n * 2 * PI, t); r = R * T9 + .003; y = .035 * T9 ** .5 - .105 * T9 ** 1.7 + wv(q)(A, T9) * (R / .385) - .022 * exp(-(T9 / .10) ** 2); k = 1 - .10 * exp(-((ab(A - 3.4) - 0) / .06) ** 2) * T9 ** 3 - .05 * hsh(np.floor(A * 9), q) * T9 ** 4; x = sin(A) * r * k; z = cos(A) * r * k; P = np.stack([x, y - z * tilt, z], -1); P = P if hen is None else hen(P); P = P + np.array(c); U = np.stack([A * .10, T9 * .98 + .01], -1); m.grid(P, U, np.stack([0 * A + 26, 50 + 90 * T9 ** 4, T9 * 250, 0 * A + 1], -1).reshape(-1, 4), W, wrap=True); m.grid(P - [0, .006, 0], U, [26, 20, 0, 1], W, .45 + .25 * T9, wrap=True, flip=True); [m.tube(P[1:, i][:, :] - [0, .008, 0], np.linspace(.0050, .0014, nk - 1), 26, W, k=5) for i in range(0, n, 4)]; return P
    ha([0, 1.858, .012], .375, HEAD, .10, .4); m.tube([[0, 1.845, .012], [.004, 1.885, .008], [.020, 1.940, -.012], [.055, 1.975, -.034]], [.014, .0095, .0085, .0100], 26, HEAD, k=8); ago_o(m, r=.0036)
    for s, q in (('L', 1), ('R', -1)): ha([q * .150, 1.535, .0], .150, SH(s), 0, q + 2., hen=lambda P: np.stack([P[..., 0] + q * .045, P[..., 1] - .55 * clip(P[..., 0] * q + .045, 0, 1) - 1.5 * clip(P[..., 0] * q, 0, 1) ** 2 - 1.5 * P[..., 2] ** 2, P[..., 2] * 1.05 - .01], -1), n=32, nk=7)
    for i in range(7): tare(m, i / 7 * 2 * PI, mat=26, l=.46 + .05 * (i % 2), w=.17, flare=.10, sake=.38, n=8)
    m.tube([[-.05, 1.02, .17], [-.06, .93, .20], [-.055, .83, .215]], [.007, .006, .008], 26, HP); suri(m, [(.030, .838), (.034, .826), (.028, .806), (.010, .780)], 26, HP, n=14, c=(-.055, .215), inn=False)
def G_torikago(m):  # 籠番：頭を丸ごと入れた鳥籠。中の面がそのまま見える
    moto(m); kao(m, me=0, cap9=1200); zukin(m, 4); kimen9(m)
    R = lambda y: .176 * np.sqrt(clip(1 - (mx(0, y - 1.74) / .300) ** 2, 0, 1)); y = np.concatenate([np.linspace(1.578, 1.74, 4), 1.74 + .300 * sin(np.linspace(.15, PI / 2, 8))])
    for i in range(12): a = (i + .5) / 12 * 2 * PI; m.tube(np.stack([sin(a) * R(y), y, cos(a) * R(y) + .010], -1), .0052, 2, HEAD, k=6)
    for yy, q in ((1.578, .010), (1.752, .0062), (1.93, .0062)): kan(m, yy, R(np.array(yy)) + .002, q, mat=2, z=.010, n=36)
    a = np.arange(16) / 16 * 2 * PI; m.tube(np.stack([sin(a) * .030, 2.070 + cos(a) * .030, 0 * a + .010], -1), .0070, 2, HEAD, k=6, closed=True); m.sdf(lambda p: ell(p, (0, 2.036, .010), (.018, .012, .018)), (-.025, 2.02, -.015), (.025, 2.055, .035), .007, 2, HEAD, 160); [m.tube([[sin(b) * .176, 1.578, .010 + cos(b) * .176], [sin(b) * .13, 1.560, cos(b) * .13], [sin(b) * .085, 1.565, cos(b) * .08 - .004]], .0060, 2, HEAD, k=6) for b in (.8, 2.3, -.8, -2.3)]
    dou(m, mat=4, rows=3, trim=None); maki(m, 4, r=.024, n=2, y=1.500, R=.104); obi(m, 1.0, .012, mat=4, maki=2, musubi=1); obi(m, 1.10, .008, mat=2, maki=1)
    tori(m, [.0, 1.335, float(uchiD(np.array([[0, 1.30, -.012]]), np.array([[0, 0, 1.]]), .055, .3, .05)[0]) - .012], WD); P, _ = rin(1.275, .030); m.tube(P, .0062, 3, WD, k=6, closed=True); [m.tube([P[i % 48] + [0, .002, 0], P[i % 48] * [1.04, 1, 1.04] - [0, .05, 0]], .0042, 2, WD, k=5) for i in (6, 42)]
    [m.sdf(lambda p: mn(tor(p, c9 := P[i % 48] * [1.05, 1, 1.05] - [0, .070, 0], .015, .0035, 2), cap(p, c9 - [0, .018, 0], c9 - [0, .062, 0], .0040)), P[i % 48] * [1.05, 1, 1.05] - [.03, .15, .03], P[i % 48] * [1.05, 1, 1.05] + [.03, -.04, .03], .0055, 2, WD, 260) for i in (6, 42)]   # 鍵
    d_(m, mat=7, rows=3, l=.18, w=1.0); kusazuri(m, 6, mat=4, rows=2, l=.30, trim=3); k_(m, mat=7, rows=2); s_(m, mat=7)
def kimen9(m):  # 籠番の面：紙を貼った白い丸い面。目は細い横の切れ目
    def f(p): x, y, z = p; X = ab(x); q = [X, y, z]; d = ell(p, (0, 1.692, .035), (.089, .114, .108)); d = sm(d, hana(p, .136, .152), .006); d = mx(d, -(d + .007)); d = sx(d, -cap(q, (.018, 1.704, .15), (.047, 1.7005, .11), .0030, .0024), .003); d = sx(d, -cap(q, (0, 1.6455, .16), (.012, 1.6465, .13), .0026, .0020), .002); return mx(d, .020 - z)
    m.sdf(f, (-.10, 1.57, .01), (.10, 1.82, .16), .0052, 35, HEAD, 2200, am3=2)
def G_tsurigane(m):  # 釣鐘守：小さな鐘を頭にかぶる。覗き穴は厚みのある一筋
    moto(m); PR = np.array([(1.556, .222), (1.575, .214), (1.620, .196), (1.69, .183), (1.76, .176), (1.83, .168), (1.885, .156), (1.930, .130), (1.958, .094), (1.970, .050), (1.974, .0)])
    def f(p, naka=1):
        x, y, z = p; r = hyp(x, z - .020); R = np.interp(y, PR[:, 0], PR[:, 1]); d = (r - R) * .86; d = mx(d, y - 1.974 + .10 * r ** 2 * 8)
        for y9, w, h in ((1.905, .0055, .0055), (1.868, .0045, .0050), (1.660, .0055, .0060), (1.638, .0045, .0050), (1.570, .012, .0065)): d = d - h * exp(-((y - y9) / w) ** 2)
        a = np.arctan2(x, z - .020); b = ab(((a / (PI / 2) + .5) % 1) - .5) * (PI / 2) * r; d = d - .0045 * (exp(-((b - 0) / .0045) ** 2) + 0) * ss(1.668, 1.676, y) * ss(1.862, 1.855, y)   # 縦の帯
        ch = [ab(((a / (PI / 8) + .5) % 1) - .5) * (PI / 8) * r, y]; d = sm(d, np.sqrt(ch[0] ** 2 + (ab(((y - 1.822) / .030 + .5) % 1 - .5) * .030) ** 2 + (r - R) ** 2) - .0085, .004) if 0 else d
        d = mx(d, -((r - R + .014) * .86)) if naka else d; d = mx(d, 1.556 - y); d = sx(d, -mx(box([x, y, z], (0, 1.728, .20), (.076, .0088, .12), .006), -z), .003); return d
    m.sdf(f, (-.24, 1.545, -.215), (.24, 1.985, .255), .0088, 2, HEAD, 6200, am3=2); m.sdf(lambda p: mx(ab(hyp(p[0], p[2] - .020) - .150) - .004, mx(ab(p[1] - 1.728) - .045, .05 - p[2])), (-.16, 1.67, .02), (.16, 1.79, .19), .012, 21, HEAD, 300)
    a = np.linspace(0, PI, 11); m.tube(np.stack([cos(a) * .030, 1.965 + sin(a) * .052, 0 * a + .020], -1), .0105, 2, HEAD, k=8)
    zu(m); dou(m, mat=4, rows=3, trim=None); eri(m, 4, r1=.20, r0=.085, nh=7, hida=.011, dan=2, step=.008, off=.018); obi(m, 1.0, .014, maki=2, musubi=1); hakama(m, .52, off=.022, sake=.12, flare=.09); [tare(m, a0, l=l, w=w, hida=.012, sake=.10) for a0, l, w in ((0, .60, .16), (1.25, .56, .15), (-1.25, .56, .15), (PI, .58, .16))]; k_(m, mat=4, rows=4, trim=3); s_(m, mat=4, rows=4, trim=3, knee=0); d_(m, mat=2, rows=2, l=.16, w=1.0, off=.028)
    for x, y in ((-.10, .90), (.0, .87), (.10, .90)): suri(m, [(.003, y), (.013, y - .008), (.018, y - .030), (.026, y - .052)], 2, bone(hips=.7, thighL=.15, thighR=.15), n=14, c=(x, .222 - .4 * x * x)); m.tube([[x, y - .002, .222 - .4 * x * x], [x * .97, .985, .185 - .4 * x * x]], .0036, 3, HP, k=5)
def hagu(m, c, R, n, W, ax, th=.014, mat=2, ha=.12, eda=5):  # 歯車：輪・歯・輻・軸を、一つの式で
    c = np.array(c, float); ax = nz(np.array(ax, float)); u = nz(np.cross([.02, 1, .01], ax)); v = np.cross(ax, u)
    def f(p):
        d = [p[i] - c[i] for i in range(3)]; X = sum(d[i] * u[i] for i in range(3)); Y = sum(d[i] * v[i] for i in range(3)); Z = sum(d[i] * ax[i] for i in range(3)); r = hyp(X, Y); a = np.arctan2(X, Y); s = 2 * PI / n; b = ab(((a / s + .5) % 1) - .5) * s * r; wa = mx(r - R * (1 - ha), R * (1 - ha) - R * .13 - r); t = mx(mx(b - R * PI / n * .56 + .30 * (r - R * (1 - ha)), r - R), R * (1 - ha) - .01 - r); g = 2 * PI / eda; e = ab(((a / g + .5) % 1) - .5) * g; sp = mx(mx(r * sin(mn(e, 1.5)) - R * .045 - .002, r - R * .85), -r); hu = r - R * .17; return mn(mx(mn(mn(wa, t), sp), ab(Z) - th / 2), mx(mx(hu, -(r - R * .055)), ab(Z) - th * .85)) * .9
    e = (ab(u) + ab(v)) * R * 1.02 + ab(ax) * th * 1.4 + .008; m.sdf(f, c - e, c + e, max(.0050, R * .030), mat, W, int(700 + 1700 * min(1, R / .24)), am3=2)
def G_haguruma9(m):  # 時計守：背の軸に大きな歯車。片目は拡大鏡
    moto(m); zu(m); me9(m); menpo(m, 1, 'taira', trim=2); hachi(m, 1, suji=12, sr=.0025, hisa=.026, mae=1.738); eri(m, 4, r1=.185, r0=.080, nh=6, hida=.006, dan=2, step=.008)
    m.sdf(lambda p: (lambda q: mn(mx(mx(q[0] - .023, .0185 - q[0]), ab(q[1] - .012) - .014), mx(mx(q[0] - .0265, .019 - q[0]), ab(q[1] - .024) - .0035)))((hyp(p[0] - .032, p[1] - 1.6975), p[2] - .120)), (.0, 1.665, .10), (.065, 1.73, .155), .0042, 2, HEAD, 700); m.sdf(lambda p: ell(p, (.032, 1.6975, .138), (.0195, .0195, .006)), (.005, 1.67, .12), (.06, 1.725, .15), .0050, 22, HEAD, 220, am3=2, kage=.2); m.tube([[.055, 1.700, .122], [.090, 1.712, .075], [.112, 1.722, .015], [.095, 1.735, -.075]], .0055, 4, HEAD, k=6)
    dou(m, mat=1, rows=2, step=.010); obi(m, 1.0, .012, mat=4, maki=2, musubi=1); d_(m, ('R',), mat=1, rows=3, l=.21, w=1.1, off=.026); d_(m, ('L',), mat=4, rows=2, l=.17); kusazuri(m, 6, mat=4, rows=2, l=.33, trim=2); tare(m, PI, l=.50, w=.14); k_(m); s_(m)
    z0 = -float(uchiD(np.array([[0, 1.34, -.012]]), np.array([[0, 0, -1.]]), .02, .3, .05)[0]) - .012   # 背の歯車箱から立つ柱が、大歯車の軸を支える
    m.sdf(lambda p: mn(box(p, (0, 1.315, z0 - .028), (.090, .110, .030), .014), mn(mx(box(p, (0, 1.565, z0 - .050), (.017, .260, .011), .005), -1 + 0 * p[0]), mn(cyl(p, (0, 1.800, z0 - .050), .030, .026, 2), mn(cap(p, (-.075, 1.40, z0 - .03), (0, 1.60, z0 - .050), .0085), cap(p, (.075, 1.40, z0 - .03), (0, 1.60, z0 - .050), .0085))))), (-.11, 1.19, z0 - .10), (.11, 1.84, z0 + .02), .0082, 7, CH, 1700, am3=2); hagu(m, [0, 1.800, z0 - .088], .238, 18, CH, [0, 0, 1], th=.018, eda=6); m.tube([[0, 1.800, z0 - .05], [0, 1.800, z0 - .112]], .011, 7, CH, k=10); hagu(m, [.118, 1.560, z0 - .082], .092, 11, CH, [0, 0, 1], th=.016, mat=7); hagu(m, [-.072, 1.315, z0 - .070], .125, 14, CH, [0, 0, 1], th=.016); m.tube([[.118, 1.560, z0 - .10], [.100, 1.50, z0 - .045], [.070, 1.42, z0 - .03]], .010, 7, CH, k=7)
    c = np.array([-.070, 1.300, float(uchiD(np.array([[-.07, 1.30, -.012]]), np.array([[0, 0, 1.]]), .030, .3, .05)[0]) - .006]); m.sdf(lambda p: mn(cyl(p, c - [0, 0, .004], .058, .008, 2), tor(p, c + [0, 0, .006], .058, .0072, 2)), c - .075, c + .075, .0066, 2, WD, 800); tama(m, [9, 9, 9], .001, 2, WD) if 0 else suri(m, [(.002, 0), (.052, 0)], 11, WD, n=4) if 0 else None; m.sdf(lambda p: cyl(p, c + [0, 0, .006], .051, .0035, 2), c - .06, c + .06, .009, 35, WD, 200); m.tube([c + [0, 0, .013], c + [0, .036, .012]], .0030, 7, WD, k=5); m.tube([c + [0, 0, .013], c + [.026, -.012, .012]], .0034, 7, WD, k=5); [m.tube([c + [sin(b) * .040, cos(b) * .040, .0115], c + [sin(b) * .047, cos(b) * .047, .0115]], .0020, 7, WD, k=4) for b in np.arange(12) / 12 * 2 * PI]
def rou(m, p, h, r, W, seed=0):  # 蝋燭：溶けて垂れた筋、焦げた芯、炎
    p = np.array(p, float); q = np.random.RandomState(seed); D = [(q.rand() * 6.28, .30 + .55 * q.rand(), .30 + .25 * q.rand()) for _ in range(5)]
    def f(P): x, y, z = P[0] - p[0], P[1] - p[1], P[2] - p[2]; d = mx(hyp(x, z) - r * (1.10 - .10 * clip(y / h, 0, 1)), mx(-y - .012, y - h)); d = sm(d, ell([x, y, z], (0, -.004, 0), (r * 1.9, r * .75, r * 1.9)), r * .5); [d := sm(d, cap([x, y, z], (sin(a) * r, h * .97, cos(a) * r), (sin(a) * r * 1.12, h * (1 - l), cos(a) * r * 1.12), r * w * .7, r * w), r * .3) for a, l, w in D]; return mx(d, -ell([x, y, z], (0, h + r * .2, 0), (r * .72, r * .55, r * .72)))
    m.sdf(f, p + [-r * 2.2, -.022, -r * 2.2], p + [r * 2.2, h + .006, r * 2.2], r * .42, 23, W, 280, kage=.7); t = p + [0, h, 0]; m.tube([t - [0, .006, 0], t + [.0008, .010, 0]], .0014, 21, W, k=4); m.tube([t + [0, .004, 0], t + [0, .013, 0], t + [.001, .026, 0], t + [.002, .041, 0], t + [.001, .058, 0], t + [.004, .078, 0]], [.0025, .0070, .0092, .0076, .0042, .0004], 15, W, k=8)
def G_rousoku(m):  # 燭持ち：蝋の垂れた面。冠は四本の腕金で兜に載る
    moto(m); zu(m)
    def f(p):  # 溶けた蝋の面：目は閉じ、口は無い
        x, y, z = p; X = ab(x); q = [X, y, z]; d = _kao(p, 0) - .009; d = sm(d, ell(q, (.031, 1.693, .098), (.016, .010, .013)), .006); d = sx(d, -cap(q, (.018, 1.6885, .125), (.044, 1.690, .100), .0014, .0010), .003); u = 1.594 + .030 * sin(x * 95 + 1) * sin(x * 41) - .012; d = sm(d, mx(ab(d) - .004, 1), .001) if 0 else d
        for x0, y1, w in ((-.052, 1.560, .0095), (-.026, 1.585, .0075), (.004, 1.548, .0100), (.034, 1.578, .0080), (.058, 1.555, .0085)): zz = .118 - 6.5 * x0 * x0; d = sm(d, cap(p, (x0 * .9, 1.735, zz - .004), (x0, y1, zz - .012), w * .55, w), .010)
        d = mx(d, -(_kao(p, 0) + .001)); return mx(mx(d, .004 - z), y - 1.752)
    m.sdf(f, (-.105, 1.53, -.005), (.105, 1.765, .165), .0054, 23, HEAD, 2400, am3=2); hachi(m, 4, mae=1.742, hisa=0, yoko=1.655, usi=1.60, r=(.112, .122, .130), atu=.010); eri(m, 4, r1=.215, r0=.088, dan=2, step=.010, nh=6, hida=.010, off=.018, y0=1.600)
    y = 1.832; R = .142; m.sdf(lambda p: mx(ab(hyp(p[0], p[2] - .012) - R) - .0165, ab(p[1] - y) - .0050), (-.17, y - .012, -.16), (.17, y + .012, .18), .0068, 2, HEAD, 1300); kan(m, y - .006, R + .015, .0052, mat=2, n=40); kan(m, y - .006, R - .015, .0040, mat=2, n=36)
    [m.tube([[sin(b) * R, y - .004, .012 + cos(b) * R], [sin(b) * .134, y - .040, .012 + cos(b) * .140], [sin(b) * .108, y - .062, .010 + cos(b) * .118]], [.0060, .0065, .0105], 2, HEAD, k=7) for b in (.52, -.52, 1.57, -1.57, 2.6, -2.6)]
    for i in range(7): b = (i - 3) * .62; rou(m, [sin(b) * R, y + .014, cos(b) * R + .012], [.13, .09, .11, .16, .10, .12, .08][i], .0135, HEAD, i)
    m.sdf(lambda p: sm(mx(ab(ell(p, (0, 1.712, .008), (.114, .126, .133))) - .0045, -(p[1] - (1.800 + .018 * sin(np.arctan2(p[0], p[2]) * 5) + .026 * sin(np.arctan2(p[0], p[2]) * 11 + 1)))), mx(ab(hyp(p[0], p[2] - .012) - R) - .012, ab(p[1] - y - .006) - .005), .02), (-.17, 1.74, -.17), (.17, 1.86, .19), .0072, 23, HEAD, 1400)   # 輪から兜へ流れ落ちた蝋
    dou(m, mat=4, rows=3, trim=2); obi(m, 1.0, .012, mat=3, maki=2, musubi=1); hakama(m, .64, sake=.08, nh=13, hida=.018, flare=.13); tare(m, 0, l=.62, w=.18, off=.052, hida=.006, trim=2); k_(m, mat=4, rows=2); s_(m, mat=4, rows=3, knee=0); d_(m, mat=4, rows=2, l=.24, w=1.2, flare=.06)
    for s, q in (('L', 1), ('R', -1)): m.sdf(lambda p: sm(sm(ell(p, (q * .195, 1.512, .005), (.070, .017, .062)), cap(p, (q * .225, 1.505, .045), (q * .250, 1.420, .062), .012, .009), .015), sm(cap(p, (q * .245, 1.500, -.01), (q * .285, 1.425, -.012), .011, .010), cap(p, (q * .17, 1.51, .05), (q * .165, 1.43, .125), .011, .008), .01), .014), (min(q * .10, q * .32), 1.40, -.08), (max(q * .10, q * .32), 1.54, .14), .0090, 23, SH(s), 700); [rou(m, [q * x, y9, z], h, .0150, SH(s), int(x * 999)) for x, y9, z, h in ((.170, 1.528, .040, .10), (.205, 1.526, -.030, .14), (.238, 1.516, .018, .07))]
def G_kabutogani(m):  # 兜蟹：馬蹄の甲羅を頭に、棘のある腹を背に、剣尾を垂らす
    moto(m); zu(m); me9(m); nunomen(m, 4, ue=1.686)
    def kou(p):  # 前へ張り出した馬蹄形。左右の角は後ろへ尖り、三本の稜が走る
        x, y, z = p; X = ab(x); zf = z + .010; Z9 = np.where(zf > 0, zf / .262, zf / .200); w = .232 + .020 * ss(0, -.15, zf); r = (ab(X / w) ** 2.3 + ab(Z9) ** 2.3) ** (1 / 2.3); H = 1.725 + .180 * clip(1 - r ** 2.5, 0, 1) ** .80 + .012 * clip(1 - r, 0, 1); H = H + .012 * exp(-(X / .010) ** 2) * ss(1., .75, r) * (1 + .5 * sin(z * 130)) + .016 * exp(-((X - .105 - .10 * clip(-zf, -.05, .2)) / .013) ** 2) * ss(.98, .7, r) - .010 * exp(-((X - .055) / .025) ** 2) * ss(.95, .5, r); s = 1 + 1.6 * ss(.45, 1., r); d = mx((y - H) / s, (H - .014 * s - y) / s); d = mx(d, (r - 1) * .19); return d
    m.sdf(kou, (-.27, 1.69, -.235), (.27, 1.95, .275), .0080, 24, HEAD, 5200, am3=2); th = np.linspace(0, 2 * PI, 72, endpoint=False); pw = lambda c: np.sign(c) * ab(c) ** (2 / 2.3); X = pw(sin(th)); Z = pw(cos(th)); zz = np.where(Z > 0, Z * .262, Z * .200) - .010; m.tube(np.stack([X * (.232 + .020 * ss(0, -.15, zz + .010)), 1.722 + 0 * th, zz], -1), .0085, 24, HEAD, k=7, closed=True)
    for q in (1, -1): tsuno9(m, [[q * .215, 1.722, -.09], [q * .250, 1.712, -.175], [q * .235, 1.700, -.265]], .020, 24, k=8, n=8); m.sdf(lambda p: ell(p, (q * .122, 1.858, .055), (.015, .017, .030)), (q * .122 - .025, 1.83, .015), (q * .122 + .025, 1.885, .095), .0062, 29, HEAD, 300); m.sdf(lambda p: tor([(p[0] - q * .122) * 1.9, p[1], p[2]], (0, 1.850, .055), .0305, .0060, 1), (q * .122 - .028, 1.835, .01), (q * .122 + .028, 1.865, .10), .0052, 24, HEAD, 420)
    def hara(p):  # 背の腹甲：段の継ぎ目と、脇の動く棘
        x, y, z = p; X = ab(x); t = (1.62 - y) / .34; w = .135 - .055 * clip(t, 0, 1) ** 1.4; zs = -.155 - .040 * sin(clip(t, 0, 1) * PI) + .10 * (X / .16) ** 2 * .35; d = mx(ab(z - zs) - .010, X - w); d = mx(d, ab(y - 1.45) - .170); return d - .0045 * (1 - (((1.62 - y) / .048) % 1)) * 1.0 - .008 * exp(-(X / .012) ** 2)
    m.sdf(hara, (-.16, 1.25, -.24), (.16, 1.64, -.09), .0085, 24, CH, 1900, am3=2); [tsuno9(m, [[q * (.118 - .007 * i), 1.585 - .050 * i, -.150], [q * (.165 - .006 * i), 1.565 - .050 * i, -.190], [q * (.188 - .006 * i), 1.520 - .050 * i, -.225]], .0115, 24, W=CH, n=6, k=6) for i in range(6) for q in (1, -1)]; tsuno9(m, [[0, 1.30, -.175], [0, 1.22, -.225], [.01, 1.05, -.280], [.015, .80, -.320], [.01, .50, -.335]], .026, 24, W=bone(chest=.45, spine=.55), n=16, k=8)
    dou(m, mat=24, rows=4, trim=None, step=.012); eri(m, 4, r1=.150, nh=7); obi(m, 1.0, .012, mat=4, maki=2, musubi=1); d_(m, mat=24, rows=4, l=.24, w=1.2, off=.028, flare=.05, step=.012, trim=None); kusazuri(m, 7, mat=24, rows=3, l=.27, step=.011, trim=None); k_(m, mat=24, rows=4, trim=None); s_(m, mat=24, rows=3, trim=None)
def G_warabocchi(m):  # 雪囲い：頭から肩まで藁で包む。顔だけが開いている
    moto(m); kao(m); zukin(m, 4); maki(m, 4, r=.024, n=2, y=1.525, R=.090)
    dou(m, mat=6, rows=4, off=.026, step=.016, trim=None, kata=None); obi(m, 1.0, .015, maki=2, musubi=1); obi(m, 1.20, .012, off=.030); kusazuri(m, 6, mat=6, rows=2, l=.42, flare=.11, step=.020, trim=None, gapf=.0, off=.040); k_(m, mat=6, rows=3, off=.016, trim=3); s_(m, mat=6, rows=4, off=.020, trim=3, knee=0)
    def pos(U, V, of): a = PI + (U - .5) * 2 * (PI - .50 + .42 * clip((V - .55) / .3, 0, 1)); y = 2.085 - .70 * V; r = .012 + .165 * clip(V / .42, 0, 1) ** .62 + .145 * clip((V - .50) / .50, 0, 1) ** 1.25; return np.stack([sin(a) * r * 1.10, y + .02 * cos(a), cos(a) * r * .98 - .004], -1) + np.stack([sin(a), 0 * a, cos(a)], -1) * np.asarray(of)[..., None]
    W = lambda P: (lambda k: HEAD * k + bone(neck=.3, chest=.5, clavL=.1, clavR=.1) * (1 - k))(clip((P[:, 1] - 1.50) / .12, 0, 1)[:, None]); ita(m, pos, 6, 38, 6, W, step=.020, per=2, trim=None, top=False, thick=.016); [m.tube(pos(np.full((12, 1), e), np.linspace(.16, .80, 12)[:, None], np.full((12, 1), .012))[:, 0], .011, 3, W, k=6) for e in (0., 1.)]
    u = np.linspace(0, 1, 26)[:, None]; m.tube(pos(u, np.full(u.shape, .60), np.full(u.shape, .026))[:, 0], .012, 3, W, k=6); m.tube([[0, 2.06, 0], [.01, 2.14, -.01], [.05, 2.19, -.03]], [.020, .014, .004], 3, HEAD, k=7)
