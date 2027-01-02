# 土地ごとの兵（docs/80）。兵の体に着せる。元の鉄の笠・肩布・腰布は外し、頭と背の荷も一体で作る
HK4 = {**dict.fromkeys('ono mizusao yakigama tsuraraya moriuchi'.split(), 'naga'), **dict.fromkeys('junrei hama kaihori okuri yumi sato souken kagefumi karamochi machi machi_kesu machi_nuno'.split(), 'suashi'), **dict.fromkeys('shiokaki ashigakure haimaki yukikaki'.split(), 'ita')}   # 足の型（docs/96 §11）。残りは鉄の靴
def moto(m, *h, mo=4, ku='nuno', ka='maki'):
    import inspect; na = inspect.stack()[1].function[4:]; m.hide = ['kasa', 'kata', 'zubon', 'himo', 'kai', 'atama']; momo(m, mo); ashi4(m, 'hadaka' if ku == 'hadaka' else HK4.get(na, 'tetsu'), 5 if ku == 'ke' and na in HK4 else None); sodeguchi(m); katasaki(m); kaina(m, ka); kubimaki(m); hiza(m)
    'atama' in h or kage9(m, ura='tetsu' in h)
HD = lambda P: (lambda k: HEAD * k + bone(neck=1) * (1 - k))(ss(1.55, 1.61, P[:, 1])[:, None])
def hachimaki(m, mat=4, y=1.755, h=.017, kami=1):  # 髪と鉢巻
    f0 = lambda p: ell(p, (0, 1.728, .004), (.088, .098, .108))
    if kami: m.sdf(lambda p: mx(mx(f0(p) - .0045 * ab(sin(np.arctan2(p[0], p[2]) * 19 + p[1] * 22)) - .004 * ns(p[0] * 50, p[1] * 26, p[2] * 50), -(f0(p) + .010)), mx(1.752 - .9 * clip(.055 - p[2], 0, .13) - p[1], -1 + 0 * p[0])), (-.115, 1.60, -.13), (.115, 1.85, .13), .0070, 37, HEAD, 1700, uv=lambda V: np.stack([np.arctan2(V[:, 0], V[:, 2]) * .1, V[:, 1]], 1))
    m.sdf(lambda p: mx(ab(f0(p) - .006 - .0015 * sin(p[1] * 300)) - .0045, ab(p[1] - y - .12 * p[2]) - h), (-.12, y - .06, -.14), (.12, y + .06, .14), .0062, mat, HEAD, 900); himo(m, [[.03, y - .012, -.118], [.05, y - .06, -.150], [.06, y - .15, -.165]], .014, mat, HEAD, n=6); himo(m, [[.01, y - .012, -.118], [.005, y - .05, -.155], [-.02, y - .12, -.172]], .012, mat, HEAD, n=6)
def seoi(m, mat=3, r=.0095, z=-.20, y0=1.30):  # 荷を背負う革帯：背の帯から肩を越え、前の帯まで。衣の面に沿わせる
    for q in (1, -1): kawaobi(m, (q * .112, 1.4), (q * .112, 1.0), w=.0125, mat=44, kane=0)
def orime(m, l=.50, w=.30, mat=4, a0=0, **k): tare(m, a0, l=l, w=w, mat=mat, **{**dict(sake=.16, off=.034, flare=.07, hida=.014, n=12, rows=9), **k})
def G_h_shiokaki(m):  # 塩掻き：背の塩箱、笠、折れた前掛け
    moto(m, mo=43, ku='wara', ka='sode'); kasa(m, R=.31, h=.125, y=1.880, tilt=.07); eri(m, 6, r1=.195, r0=.080, dan=2, rows=8, step=.014, hida=0, off=.016, kobu=.010, thick=.012)
    m.sdf(lambda p: mn(mx(box(p, (0, 1.300, -.275), (.165, .200, .100), .006), -box(p, (0, 1.36, -.275), (.150, .185, .085), .004)), mn(mn(box(p, (0, 1.455, -.275), (.172, .011, .107), .003), box(p, (0, 1.150, -.275), (.172, .011, .107), .003)), mn(box([ab(p[0]), p[1], p[2]], (.105, 1.300, -.275), (.011, .205, .108), .003), 9.)) + .0040 * g1(((p[0] + .021) % .042) - .021, .0035)), (-.19, 1.08, -.40), (.19, 1.52, -.155), .0100, 33, CH, 2200, am3=2, uv=lambda V: np.stack([(V[:, 0] + V[:, 2]) * .9, V[:, 1]], 1)); [m.sdf(lambda p: mx(box(p, (0, y9, -.275), (.176, .015, .111), .003), -box(p, (0, y9, -.275), (.164, .03, .099), .003)), (-.19, y9 - .03, -.40), (.19, y9 + .03, -.155), .0085, 7, CH, 420) for y9 in (1.215, 1.390)]; m.sdf(lambda p: (p[1] - 1.475 - .045 * exp(-((p[0] / .09) ** 2 + ((p[2] + .275) / .06) ** 2)) - .012 * ns(p[0] * 40, 1, p[2] * 40)) * .8 if 0 else mx((p[1] - 1.455 - .060 * exp(-((p[0] / .09) ** 2 + ((p[2] + .275) / .06) ** 2)) - .014 * ns(p[0] * 38, 1, p[2] * 38)) * .8, box(p, (0, 1.44, -.275), (.148, .10, .083))), (-.16, 1.34, -.37), (.16, 1.55, -.18), .0095, 38, CH, 900)
    dou(m, mat=4, rows=2, off=.022, step=.004, trim=None, kata=None); obi(m, 1.255, .0105, off=.034, maki=2); hakama(m, .36, sake=.24, nh=13, hida=.016, flare=.15, off=.030); obi(m, 1.0, .015, maki=2, musubi=1, W=WB); k_(m, mat=4, rows=6, trim=3); s_(m, mat=6, rows=3, off=.020, trim=3, knee=0)
def G_h_karamochi(m):  # 殻持ち：背に大きな帆立、肩に小さな帆立。胸は重ねた殻
    moto(m, mo=42, ka='sode'); zz = -float(uchiD(np.array([[0, 1.25, -.012]]), np.array([[0, 0, -1.]]), .012, .30, .05)[0]) - .012
    kai(m, [0, 1.075, zz + .02], [0, 0, -1], [0, 1, -.06], .47, CH, N=15, fuka=.20, cap9=3400, th=.017, h=.0125); m.sdf(lambda p: mx(ell(p, (0, 1.10, zz - .05), (.045, .035, .035)), 0 * p[0] - 1), (-.06, 1.05, zz - .10), (.06, 1.15, zz), .010, 28, CH, 200)
    hachi(m, 28, r=(.112, .126, .130), suji=26, sr=-.0045, hisa=.0, mae=1.738, yoko=1.690, trim=3, cap9=2600); kai(m, [0, 1.752, .128], [0, .25, 1], [0, 1, -.35], .085, HEAD, N=9, fuka=.20, cap9=900, th=.007)
    dou(m, mat=4, rows=2, trim=None); eri(m, 4, r1=.165, nh=7, hida=.009, sake=.2); W = WD
    for r9, y, n in ((0, 1.325, 3), (1, 1.215, 4), (2, 1.105, 3)):
        for i in range(n): a = (i - (n - 1) / 2) * .62; z = float(uchiD(np.array([[0, y, -.012]]), np.array([[sin(a), 0, cos(a)]]), .028, .3, .05)[0]); kai(m, [sin(a) * z, y + .062, cos(a) * z - .012], [sin(a), .22, cos(a)], [0, -1, 0], .118, W, N=8, fuka=.20, cap9=560, th=.008, kake=(i + r9) % 2 * .8)
    for s, q in (('L', 1), ('R', -1)): kai(m, [q * .150, 1.555, -.012], [q * .75, .65, 0], [q * .72, -.80, 0], .200, SH(s), N=11, fuka=.24, cap9=1300, th=.011)
    orime(m, l=.34, w=.24); hakama(m, .30, sake=.3, flare=.07); obi(m, 1.0, .014, maki=2, musubi=-1); k_(m, mat=4, rows=5, trim=3); s_(m, mat=4, rows=5, trim=3, knee=0); seoi(m, z=zz)
def G_h_moriuchi(m):  # 銛投げ：髪に鉢巻、肩から斜めに掛けた縄の束
    HL = JT['handL']; dL = nz(HL - JT['foreL']); cL = HL + dL * .072; [m.tube(cL + np.stack([0 * b9 + .010 * (o - 1.5), -.085 + .092 * cos(b9 + .2 * o), .074 * sin(b9 + .2 * o)], -1), .0072, 3, bone(handL=1), k=5, closed=True) for o in range(4) for b9 in (np.arange(22) / 22 * 2 * PI,)]
    moto(m, mo=4, ka='ke'); hotai(m); kago(m, c=(.02, 1.17, -.265), R=.118, H=.34, ire=0, himo9=0); kegawa(m, R=.036, r1=.200, dan=2); hachimaki(m); eri(m, 4, r1=.150, nh=6, hida=.008, sake=.2)
    kawaobi(m, (-.14, 1.36), (.15, 1.14), kane=.4); [m.tube(np.stack([-.205 - .012 * o + .018 * sin(b9 * 3 + o), .930 + (.105 - .006 * o) * cos(b9), .055 + (.075 - .004 * o) * sin(b9)], -1), .0098, 3, bone(hips=.7, thighR=.3), k=7, closed=True) for o in range(4) for b9 in (np.arange(26) / 26 * 2 * PI,)]; m.tube([[-.175, 1.055, .06], [-.225, 1.045, .055], [-.255, 1.020, .055], [-.215, .990, .055], [-.17, 1.00, .058]], .0080, 3, bone(hips=.8, thighR=.2), k=6)   # 腰に束ねた銛縄
    for x, b, l in ((-.035, -.15, .62), (.015, -.02, .72), (.065, .12, .64)):  # 背の予備の銛
        d = nz(np.array([sin(b), cos(b), -.04])); p0 = np.array([x, 1.36, -.262]); m.tube([p0 - d * .42, p0, p0 + d * l], .0105, 27, CH, k=6); t = p0 + d * l; c9 = nz(np.cross(d, [0, 0, 1]))
        def ho(p): D = [p[i] - t[i] for i in range(3)]; u = sum(D[i] * d[i] for i in range(3)); v = ab(sum(D[i] * c9[i] for i in range(3))); w = ab(D[2]); return mn(mx(v - .032 * (1 - u / .17), mx(w - .006, mx(-u - .01, u - .17))), mx(ab(v - .022 - .5 * clip(.05 - u, 0, .1)) - .007, mx(w - .005, ab(u + .015) - .045))) * .8
        m.sdf(ho, t - .19, t + .19, .0072, 7, CH, 500)
    0 and m.sdf(lambda p: ell(p, (.02, 1.235, -.235), (.150, .105, .080)) - .010 * ab(sin(p[0] * 60 + p[1] * 40)) - .010 * ab(sin(p[0] * 50 - p[1] * 55)), (-.17, 1.10, -.35), (.21, 1.37, -.12), .0125, 3, CH, 1700); None; seoi(m, z=-.18)  # 背に丸めた網と浮き
    kawaobi(m, (-.16, 1.08), (.16, 1.08), kane=.6, off=.036); dou(m, mat=4, rows=1, off=.024, step=.002, trim=None, kata=None); d_(m, ('R',), mat=12, rows=4, l=.20, w=1.2, off=.022, flare=.03, trim=None); tare(m, 1.5, l=.32, w=.20, n=9); tare(m, -1.5, l=.32, w=.20, n=9); tare(m, PI, l=.32, w=.28, n=9); orime(m, l=.30, w=.20); obi(m, 1.0, .015, maki=3, musubi=1); k_(m, mat=4, rows=6, trim=3); s_(m, mat=4, rows=6, trim=3, knee=0)
def ashitaba(m):  # 葦束の頭巾：頭に葦の束を立てて括り、裾は肩まで垂らす。藪に伏せれば葦にしか見えない
    m.sdf(lambda p: mx(mx(sm(ell(p, (0, 1.735, -.006), (.112, .118, .126)), cap(p, (0, 1.80, -.01), (0, 1.90, -.02), .080, .050), .04), -ell(p, (0, 1.672, .150), (.086, .098, .122))), 1.60 - p[1]), (-.14, 1.58, -.15), (.14, 1.96, .14), .0110, 44, HEAD, 900, am3=2)
    for y, r, a1, l in ((1.690, .122, 2.05, .135), (1.750, .122, 2.05, .120), (1.812, .108, 3.14, .110), (1.862, .082, 3.14, .095)):
        a = np.linspace(-a1, a1, 44) + (0 if a1 > 3 else PI); fusa(m, np.stack([sin(a) * r * .98, 0 * a + y, cos(a) * r * 1.06 - .006], -1), .0068, 6, HEAD, n=int(150 * a1 / 3.14), l=l, hiro=.55, sage=.9, k=4)
    maku9 = np.arange(30) / 30 * 2 * PI; [m.tube(np.stack([sin(maku9) * .060, 0 * maku9 + y, cos(maku9) * .060 - .016], -1), .0085, 3, HEAD, k=6, closed=True) for y in (1.905, 1.921)]
    q = np.random.RandomState(8)
    for i in range(46): a = q.rand() * 6.28; r = .050 * np.sqrt(q.rand()); l = .16 + .20 * q.rand(); d = nz(np.array([sin(a) * (.15 + r * 5), 1, cos(a) * (.15 + r * 5) - 1.35])); p = np.array([sin(a) * r, 1.900, cos(a) * r - .016]); m.tube([p, p + d * l * .6, p + d * l + [sin(a) * .03, -.02, cos(a) * .03]], [.0062, .0056, .0010], 6, HEAD, k=4)
    for i in range(84):  # 顔の簾：額から胸まで垂れる葦。目の窓は見せない（かかしに見えた）。片目の所だけ、隙間が黒い
        a = -1.75 + 3.5 * (i + q.rand()) / 84; g9 = ab(a - .24) < .085; l = (.10 if g9 else .27) + .13 * q.rand() ** 1.4; u = np.linspace(0, 1, 4); r = .128 + .010 * (i % 3) + (.030 + .035 * q.rand()) * u ** 1.4; b9 = a + (q.rand() - .5) * .16 * u; m.tube(np.stack([sin(b9) * r, 1.812 - .012 * (i % 3) - l * u, cos(b9) * r * 1.08 - .004], -1), [.0078, .0074, .0060, .0012], 6, HEAD, k=4)
def G_h_ashigakure(m):  # 葦隠れ：深い笠と、裾まで届く葦の蓑
    moto(m, mo=43, ku='wara', ka='maki'); itamen(m); ashitaba(m); eri(m, 6, r1=.245, r0=.080, dan=4, rows=12, step=.016, hida=0, off=.018, kobu=.010, thick=.014, kob=1.7, zen=.30)
    kusazuri(m, 9, mat=6, rows=2, l=.32, flare=.10, step=.018, trim=None, gapf=.0); hakama(m, .22, mat=6, flare=.05, sake=.4, hida=.006) if 0 else None; obi(m, 1.0, .015, maki=2, musubi=1); obi(m, 1.16, .011, off=.030, maki=1); dou(m, mat=4, rows=1, off=.014, trim=None, kata=None); dou(m, mat=6, rows=5, off=.020, step=.012, trim=None, kata=None); s_(m, mat=43, rows=2, off=.020, trim=3, knee=0); k_(m, mat=43, rows=2, off=.020, trim=3)
    for y0, l, R9 in ((1.00, .54, .232), (1.03, .42, .258)):  # 前の蓑：膝の下まで。開いた股を隠し、しゃがむと葦の束に見える
        a = np.linspace(-1.5, 1.5, 34); fusa(m, np.stack([sin(a) * R9 * 1.10, 0 * a + y0, cos(a) * R9 * .94 + .012], -1), .0125, 6, suso(1.02, .16), n=74, l=l, hiro=.26, sage=1., seed=int(l * 100), k=4)
    q = np.random.RandomState(2)
    for i in range(16): a = PI + (q.rand() - .5) * 1.7; r = .15 + .05 * q.rand(); p = np.array([sin(a) * r, 1.42 + .05 * q.rand(), cos(a) * r * .85 - .03]); d = nz(np.array([sin(a) * .30 + (q.rand() - .5) * .25, 1, cos(a) * .42])); l = .34 + .26 * q.rand(); m.tube([p - d * .10, p + d * l * .6, p + d * l + [0, -.02, -.03]], [.0095, .0085, .0020], 6, CH, k=5)   # 背に挿した葦
    for r9, (y0, l, R, n9) in enumerate(((1.02, .52, .205, 44), (1.20, .46, .215, 44), (1.38, .40, .215, 40))):  # 背の長い蓑：膝の裏まで三段
        a = np.linspace(1.35, 2 * PI - 1.35, 40); fusa(m, np.stack([sin(a) * R * 1.12, 0 * a + y0, cos(a) * R - .030], -1), .0120, 6, WD if r9 < 2 else WK, n=n9 * 2, l=l, hiro=.40, sage=1., seed=r9 + 4, k=4)
def oke(m):  # 淦（あか）汲みの桶を逆さにかぶる：十四枚の側板、二本の箍、底板、目の切れ込み
    c = (0, 0, .012); n = 14
    def f(p):
        x, y, z = p[0], p[1], p[2] - c[2]; r = hyp(x, z); a = np.arctan2(x, z); t = (y - 1.60) / .30; R = .146 - .018 * t; u = (a / (2 * PI / n) + .5) % 1 - .5; k = np.floor(a / (2 * PI / n) + .5); R = R * cos(PI / n) / cos(u * 2 * PI / n) * .5 + R * .5 + .0034 * sin(k * 2.7); mz = .0065 * g1(ab(u) - .5, .055)
        d = r - R + mz; d = mx(d, -(r - R + .015)); d = mn(d, mx(r - R + .004, ab(y - 1.868) - .010)); top = 1.900 + .006 * sin(k * 3.1); bot = 1.600 + .012 * sin(k * 1.9 + 1) + .030 * (k == 3) + .012 * ab(sin(k * 5.)); d = mx(mx(d, y - top), bot - y)
        d = mx(d, -mx(mx(ab(x + .012 + .010 * (y - 1.7)) - .0215 - .003 * sin(y * 90), ab(y - 1.700) - .088 - .010 * ns(x * 90, 1, 2)), .03 - z)); d = mx(d, -mx(1.880 - y - .9 * (x - .055), .02 - ab(x)));  # 正面の板が一枚抜け、頭の上も一枚折れている
        return mx(d, -mx(mx(ab(x + .055 + .02 * sin(y * 50)) - .0022, 1.79 - y), .03 - z))
    n0 = len(m.P); m.sdf(f, (-.18, 1.585, -.17), (.18, 1.915, .20), .0068, 33, HEAD, 5200, am3=2, uv=lambda V: np.stack([np.arctan2(V[:, 0], V[:, 2]) * .16, V[:, 1]], 1))
    for y, w in ((1.655, .0105), (1.835, .0095)): m.sdf(lambda p: (lambda r, a: mx(ab(r - (.146 - .018 * (y - 1.60) / .30) - .004) - .0055, ab(p[1] - y) - w - .0015 * sin(a * 40)))(hyp(p[0], p[2] - c[2]), np.arctan2(p[0], p[2] - c[2])), (-.18, y - .02, -.17), (.18, y + .02, .20), .0068, 7, HEAD, 900, am3=2)
    for i in range(15):  # 縁に掛かったまま乾かない藻（取っ手は滑稽に見えたので外した）
        a = (.62 + i * .19) if i < 9 else (-.70 - (i - 9) * .24); R9 = .148; p = np.array([sin(a) * R9, 1.628 + .02 * (i % 3), .012 + cos(a) * R9]); l = .13 + .12 * ((i * 7) % 5) / 4; o = np.array([sin(a), 0, cos(a)]); nagare(m, [p + o * .004, p + o * .018 - [0, l * .5, 0], p + o * .012 - [0, l, 0]], 1.0, 5, HEAD, seed=i, n=3, hiro=.014, r=.0075)
    for k in range(n0, len(m.P)): V = m.P[k]; a, y, x = .16, V[:, 1] - 1.62, V[:, 0]; m.P[k] = np.stack([x * cos(a) + y * sin(a), 1.62 + y * cos(a) - x * sin(a) - .10 * V[:, 2], V[:, 2]], -1)   # 横へ傾き、前へ俯く
def G_h_mizusao(m):  # 水棹：船板の胴と、濡れた一続きの腰布
    moto(m, 'atama', mo=43, ka='sode'); zu(m); me9(m); oke(m); kago(m, c=(0, 1.26, -.330), R=.130, H=.46, ire=0); eri(m, 4, r1=.150, nh=7, hida=.009, sake=.15); dou(m, mat=10, rows=4, off=.022, step=.012, trim=None, kata=3); hakama(m, .64, sake=.20, nh=15, hida=.020, flare=.11); obi(m, 1.0, .015, maki=3, musubi=1); s_(m, mat=4, rows=5, off=.020, trim=3, knee=0); k_(m, mat=4, rows=6, trim=3)
    futoi(m, -.85, 2.35, 1.47, 1.05, .040, 3); oosode(m, 'L', mat=10, l=.27, w=1.15, off=.040, flare=.055, rows=3, trim=None, kake=.16); tare(m, -.7, l=.62, w=.13, mat=43, sake=.35, flare=.12, off=.052)
def G_h_hatamochi(m):  # 旗持ち：真鍮の胴、襞の入った赤い袴
    moto(m, 'tetsu', mo=4, ku='tetsu', ka='kusari'); menpo(m, 1, 'taira', off=.021, trim=2); hachi(m, 1, suji=16, sr=.003, hisa=.036); [tsuno9(m, [[q * .055, 1.775, .105], [q * .110, 1.815, .125], [q * .155, 1.885, .105], [q * .160, 1.955, .055]], .0175, 11, wa=1, k=8, n=10) for q in (1, -1)]; shikoro(m, 1, rows=2, l=.10, fl=.06)
    tatewari(m, 1.30, 1.02); ategane(m, .09, 1.18, .042, .046, mat=1, seed=2); dou(m, mat=1, rows=2, off=.020, step=.010); eri(m, 5, r1=.190, r0=.080, dan=2, rows=8, step=.014, kobu=.020, sake=.25, hida=.006); hakama(m, .62, sake=.14, nh=15, hida=.022, flare=.12); obi(m, 1.0, .012, mat=2, maki=1); d_(m, mat=1, rows=2, l=.15, w=1.0); k_(m, mat=1); s_(m, mat=4, rows=5, trim=None, knee=0)
def G_h_souken(m):  # 双剣：口を覆い、細い革の胴。結い上げた髪
    moto(m, 'tetsu', mo=4, ku='nuno', ka='maki'); menpo(m, 1, 'taira', off=.021); hachimaki(m, y=1.760); m.tube([[0, 1.815, -.070], [0, 1.850, -.115], [0, 1.830, -.170], [.01, 1.74, -.195], [.02, 1.63, -.185]], [.022, .027, .028, .020, .002], 37, HEAD, k=9); kan(m, 1.832, .024, .0055, mat=2, z=-.082, tilt=.02)
    dou(m, mat=1, rows=6, off=.020, step=.006, trim=None); [obi(m, y, .009, mat=43, maki=1) for y in (1.02, 1.10, 1.18)]; eri(m, 4, r1=.140, nh=6, hida=.006, sake=.1); d_(m, mat=1, rows=2, l=.13, w=.95, off=.022); k_(m, mat=1, rows=3, off=.012); s_(m, mat=4, rows=5, trim=2, knee=0); [tare(m, a, l=l, w=.13, sake=.3, flare=.09) for a, l in ((2.2, .50), (-2.2, .50), (PI, .44))]; tare(m, 0, l=.30, w=.13, sake=.2)
def G_h_roban(m):  # 炉番：頭は小さな竈。前掛けは焦げた革、背に火の箱
    moto(m, 'kasa', 'kata', 'zubon', 'himo', 'kai', 'atama', mo=44, ku='tetsu', ka='sode'); m.tube([[0, 1.44, -.02], [0, 1.60, .0]], .062, 21, NEK, k=12)
    def f(p):  # 竈：角の丸い胴、開いた口、短い煙出し
        x, y, z = p; d = box(p, (0, 1.705, .010), (.128, .128, .128), .045); d = d - .004 * exp(-((y - 1.800) / .006) ** 2) - .004 * exp(-((y - 1.605) / .006) ** 2); d = mx(d, -box(p, (0, 1.700, .010), (.112, .114, .112), .035)); mado = box(p, (0, 1.690, .14), (.074, .046, .06), .014); ko = mx(mado, -mn(ab(((x + .0125) % .025) - .0125) - .0045, 9)); d = mx(d, -ko); en = mx(hyp(x, z + .02) - .052, ab(y - 1.865) - .055); en = mn(en, mx(hyp(x, z + .02) - .062, ab(y - 1.905) - .010)); d = mn(d, mx(en, -(hyp(x, z + .02) - .040))); fu = mx(ab(mado) - .010, ab(z - .140) - .006); return mx(mn(d, fu), 1.572 - y) - .0015 * ns(x * 60, y * 60, z * 60)
    m.sdf(f, (-.15, 1.56, -.14), (.15, 1.935, .165), .0085, 7, HEAD, 5200, am3=2); m.sdf(lambda p: ell(p, (0, 1.655, .060), (.090, .040, .036)) - .010 * ns(p[0] * 60, p[1] * 60, p[2] * 60), (-.10, 1.60, .01), (.10, 1.73, .11), .010, 8, HEAD, 500, kage=.2); m.sdf(lambda p: ell(p, (0, 1.700, .062), (.088, .052, .020)), (-.10, 1.64, .03), (.10, 1.76, .09), .012, 18, HEAD, 200, kage=0)
    ategane(m, .08, 1.26, .046, .040, mat=8, seed=4, off=.040); dou(m, mat=4, rows=2, off=.024, trim=None); eri(m, 4, r1=.215, r0=.100, nh=5, off=.018, dan=2, step=.010, thick=.010, y0=1.59); orime(m, l=.60, w=.36, off=.052, hida=.016, sake=.16); hakama(m, .50, sake=.22, nh=13, hida=.020, flare=.10); d_(m, ('R',), mat=1, rows=3, l=.30, w=1.40, off=.034, flare=.06, step=.018); d_(m, ('L',), mat=4, rows=2, l=.20); obi(m, 1.0, .018, mat=4, maki=1); k_(m, mat=4, rows=2, off=.020, trim=None); s_(m, mat=1, off=.014)
    m.sdf(lambda p: mx(mn(box(p, (0, 1.30, -.265), (.150, .170, .080), .018), mn(box(p, (0, 1.475, -.265), (.165, .014, .095), .006), box(p, (0, 1.130, -.265), (.165, .014, .095), .006))), -mx(box(p, (0, 1.28, -.36), (.090, .085, .06), .010), -mn(ab(((p[0] + .015) % .030) - .015) - .0055, 9))), (-.18, 1.10, -.38), (.18, 1.51, -.17), .0105, 7, CH, 2200, am3=2); m.sdf(lambda p: box(p, (0, 1.27, -.305), (.085, .075, .012), .01), (-.10, 1.18, -.33), (.10, 1.36, -.28), .014, 18, CH, 200, kage=0)
def tengai(m):  # 天蓋：竹で編んだ深い籠をかぶり、顔は編み目の奥。縁は縄で巻き、頂に灰が積もる
    def f(p):
        x, y, z = p[0], p[1], p[2] - .012; r = hyp(x, z); a = np.arctan2(x, z); t = (y - 1.612) / .300; R = .182 - .046 * clip(t, 0, 1.2) ** 1.5; i9 = np.floor(a / (2 * PI) * 34); v = y / .0135; e = ((i9 + np.floor(v)) % 2) * 2 - 1; am = .0045 * e * ab(sin(a / 2 * 34)) ** .6 * ab(sin(v * PI)) ** .6
        d = r - R - am; d = mx(d, -(r - R + .012)); d = mx(d, 1.612 - y); d = sx(d, y - 1.900 - .030 * (1 - (r / .14) ** 2), .010); ka = mx(mx(r - .13, y - 1.915), 1.895 - y); d = mn(d, ka)
        ko = mx(mx(ab(y - 1.700 - .08 * ab(x)) - .0125, ab(x) - .072), .03 - z); return sx(d, -ko, .003)
    m.sdf(f, (-.205, 1.555, -.195), (.205, 1.945, .215), .0068, 6, HEAD, 9000, am3=2, uv=lambda V: np.stack([np.arctan2(V[:, 0], V[:, 2]) * .15, V[:, 1]], 1)); kan(m, 1.614, .184, .0105, mat=3, z=.012, n=44); kan(m, 1.880, .142, .0080, mat=3, z=.012, n=36)
    m.sdf(lambda p: mx(p[1] - 1.925 - .026 * exp(-((p[0] ** 2 + p[2] ** 2) / .005)) - .008 * ns(p[0] * 45, 1, p[2] * 45), mx(hyp(p[0], p[2] - .012) - .125 - .012 * ns(p[0] * 30, 2, p[2] * 30), 1.90 - p[1])), (-.15, 1.89, -.13), (.15, 1.97, .16), .0095, 39, HEAD, 520)
def haibon(m):  # 灰の盆：首から二本の縄で腰の前に吊る。灰の山と、消え残りの熾
    c = np.array([0, 1.075, .292]); m.sdf(lambda p: mn(mx(box(p, c, (.150, .036, .082), .006), -box(p, c + [0, .022, 0], (.138, .036, .070), .004)), mn(mx(box(p, c + [0, .032, 0], (.158, .007, .090), .003), -box(p, c + [0, .032, 0], (.138, .02, .070), .003)), box([ab(p[0]), p[1], p[2]], c + [.120, -.010, 0], (.010, .034, .088), .003))), c - [.18, .06, .11], c + [.18, .06, .11], .0085, 27, WB, 1500, am3=2)
    h = lambda p: c[1] + .010 + .050 * exp(-(((p[0] + .03) / .075) ** 2 + ((p[2] - c[2]) / .05) ** 2)) + .008 * ns(p[0] * 40, 1, p[2] * 40); m.sdf(lambda p: mx((p[1] - h(p)) * .8, box(p, c + [0, .02, 0], (.139, .06, .071), .003)), c - [.15, .05, .08], c + [.15, .10, .08], .0090, 39, WB, 620)
    [m.sdf(lambda p: box(p, c + np.array(o), (.024, .015, .019), .006) - .003 * ns(p[0] * 90, p[1] * 90, p[2] * 90), c + np.array(o) - .034, c + np.array(o) + .034,   .0070, 49, WB, 190, kage=.3) for o in ((.055, .024, .015), (.085, .020, -.025), (.030, .030, .040), (-.095, .022, .030))]
    for q in (1, -1): m.tube([[q * .100, 1.560, .130], [q * .118, 1.470, .205], [q * .132, 1.300, .275], [q * .140, 1.112, .322]], .0080, 3, lambda P: WB(np.clip(P, -9, [9, 1.30, 9])), k=6); m.tube([[q * .140, 1.112, .322], [q * .146, 1.085, .330]], .012, 3, WB, k=6)
def G_h_haimaki(m):  # 灰撒き：頭から膝まで一枚の外套。口元を巻き、背に灰籠
    moto(m, mo=43, ka='sode'); tengai(m); maki(m, 4, r=.026, n=2, y=1.520, R=.108); haibon(m)
    def W(P): x = P[:, :1]; k = clip((ab(x) - .10) / .12, 0, 1) * clip((P[:, 1:2] - 1.05) / .25, 0, 1) * .75; b = WD(P); y = ss(1.0, .80, P[:, 1])[:, None] * .75; L = clip(.5 + x / .20, 0, 1); b = b * (1 - y) + (bone(thighL=1) * L + bone(thighR=1) * (1 - L)) * y; return b * (1 - k) + (bone(clavL=.45, armL=.55) * (x > 0) + bone(clavR=.45, armR=.55) * (x <= 0)) * k
    def pos(U, V, of):  # 前だけ開く。肩から落ち、襞は下ほど深い
        hi = -.05 + .20 * ss(.55, 1, V); a = PI + (U - .5) * 2 * (PI - hi); t = V; r = .088 + .150 * clip(t / .20, 0, 1) ** .60 * (1 + .42 * ab(sin(a)) ** 1.5) * .80 + .085 * clip((t - .2) / .8, 0, 1) ** .9; y = 1.590 - .02 * clip(t / .1, 0, 1) - .085 * clip(t / .20, 0, 1) ** 1.6 - .86 * clip((t - .16) / .84, 0, 1) * (1 - .17 * saku(U * 6.2832, 2.)); h = (.050 * (ab(sin(a * 4.5 + .5 * sin(a * 3 + 1))) - .6) + .012 * sin(a * 21 + V * 4)) * ss(.08, .60, t); return np.stack([sin(a) * (r + h) * 1.02, y, cos(a) * (r + h) * .88 - .012], -1) + np.stack([sin(a), 0 * a, cos(a)], -1) * np.asarray(of)[..., None]
    ita(m, pos, 1, 60, 4, W, step=.0, per=14, trim=None, top=False, thick=.007); [m.sdf(lambda p: ell(p, (q * .040, 1.545, .085), (.016, .016, .009)), (q * .040 - .02, 1.52, .07), (q * .040 + .02, 1.57, .10), .0055, 2, CH, 120) for q in (1, -1)]; m.tube([[-.040, 1.545, .094], [0, 1.530, .104], [.040, 1.545, .094]], .0045, 2, CH, k=5)
    eri(m, 4, r1=.245, r0=.092, dan=2, rows=9, step=.012, sake=.45, hida=.014, nh=7, off=.040, zen=.30, kob=1.5, y0=1.590)
    dou(m, mat=4, rows=2, off=.020, trim=None, kata=None); hakama(m, .34, sake=.25, flare=.05); obi(m, 1.0, .012, maki=2, musubi=1); s_(m, mat=4, rows=5, trim=3, knee=0); k_(m, mat=4, rows=6, trim=3); tubo(m); m.sdf(lambda p: mx(hyp(p[0], p[2] + .400) - .100, ab(p[1] - 1.800 - .030 * exp(-((p[0] ** 2 + (p[2] + .4) ** 2) / .004))) - .012) - .010 * ns(p[0] * 45, 1, p[2] * 45), (-.12, 1.76, -.52), (.12, 1.86, -.28), .011, 18, CH, 380, kage=0); [m.tube(np.array([[q * .10, 1.40, -.30], [q * .13, 1.500, -.20], [q * .150, 1.560, -.03], [q * .115, 1.500, .125], [q * .05, 1.42, .175], [0, 1.395, .185]]), .0095, 3, WK, k=6) for q in (1, -1)]
def tubo(m):  # 灰の甕：縄で背負い、口から灰がこぼれる
    c = np.array([0, 1.520, -.400]); PR = np.array([(-.27, .085), (-.25, .100), (-.10, .185), (.05, .205), (.16, .165), (.205, .115), (.225, .110), (.250, .135), (.262, .135)])
    m.sdf(lambda p: (lambda r, y: mx(mx((r - np.interp(y, PR[:, 0], PR[:, 1]) - .003 * sin(y * 210)) * .82, mx(-.27 - y, y - .262)), -mx((r - np.interp(y, PR[:, 0], PR[:, 1]) + .014) * .82, .19 - y)))(hyp(p[0] - c[0], p[2] - c[2]) + .004 * ns(p[0] * 20, p[1] * 20, p[2] * 20), p[1] - c[1]), c - [.23, .29, .23], c + [.23, .28, .17], .0125, 46, CH, 2600, am3=2)
    m.sdf(lambda p: mx((p[1] - c[1] - .235 - .070 * exp(-(((p[0]) / .08) ** 2 + ((p[2] - c[2]) / .08) ** 2))) * .8 - .010 * ns(p[0] * 40, p[1] * 40, p[2] * 40), hyp(p[0], p[2] - c[2]) - .124), c + [-.14, .16, -.14], c + [.14, .32, .14], .011, 39, CH, 700); m.sdf(lambda p: cap(p, c + [.10, .24, .06], c + [.165, .02, .085], .045, .022) - .012 * ns(p[0] * 45, p[1] * 30, p[2] * 45), c + [.02, -.05, -.02], c + [.24, .31, .16], .011, 39, CH, 500)
    for y, R in ((1.58, .212), (1.44, .200), (1.74, .118)): kan(m, y, R, .0115, mat=3, W=CH, z=c[2])
    for a in np.arange(6) / 6 * 2 * PI + .3: m.tube([[sin(a) * r + c[0], c[1] + y, cos(a) * r + c[2]] for y, r in ((.21, .122), (.10, .197), (0, .206), (-.10, .194), (-.24, .112))], .0095, 3, CH, k=6)
def kago(m, c=(0, 1.26, -.335), R=.135, H=.36, ire=1, himo9=1):  # 編み籠：縦横の竹
    c = np.array(c, float); n = 14
    for i in range(n): a = i / n * 2 * PI; m.tube([c + [sin(a) * R * .72, -H / 2, cos(a) * R * .60], c + [sin(a) * R * .95, 0, cos(a) * R * .80], c + [sin(a) * R, H / 2, cos(a) * R * .85]], .0062, 27, CH, k=5)
    b = np.arange(28) / 28 * 2 * PI; [m.tube(np.stack([c[0] + sin(b) * R * w * (1 + .035 * cos(b * 14 + (j % 2) * PI)), 0 * b + c[1] + (t - .5) * H, c[2] + cos(b) * R * w * .84 * (1 + .035 * cos(b * 14 + (j % 2) * PI))], -1), .0085 if t < .97 else .0125, 27, CH, k=5, closed=True) for j, (t, w) in enumerate(((.02, .74), (.17, .82), (.33, .89), (.50, .95), (.67, .98), (.83, 1.0), (.99, 1.02)))]
    if ire: m.sdf(lambda p: mx(ell(p, c + [0, H * .38, 0], (R * .95, .075, R * .80)) - .012 * ns(p[0] * 45, p[1] * 45, p[2] * 45), 0 * p[0] - 1), c + [-R, H * .1, -R], c + [R, H * .70, R], .012, 39, CH, 500)
    if himo9: seoi(m, z=c[2] + R * .75, y0=1.28)
def G_h_yakigama(m):  # 窯焼き：焼けた鉄の笠と、割れ目の光る胴
    moto(m, 'tetsu', mo=44, ku='tetsu', ka='kusari'); menpo(m, 7, 'taira', off=.021); m.sdf(lambda p: (lambda r: mx(mx((p[1] - (1.930 - .55 * r - .10 * r * r * 3 + .010 * sin(np.arctan2(p[0], p[2]) * 5))) / 1.25, ((1.918 - .55 * r - .10 * r * r * 3 + .010 * sin(np.arctan2(p[0], p[2]) * 5)) - p[1]) / 1.25), r - .300 - .012 * sin(np.arctan2(p[0], p[2]) * 7 + 1) - .008 * sin(np.arctan2(p[0], p[2]) * 17)))(hyp(p[0], p[2] - .012)), (-.33, 1.67, -.32), (.33, 1.95, .345), .0115, 8, HEAD, 3600, am3=2); [tama(m, [q * .036, 1.700, .118], .0085, 15, HEAD, n=9, k=6) for q in (1, -1)]; ago_o(m, mat=4)
    dou(m, mat=8, rows=3, off=.020, step=.013, trim=None); eri(m, 4, r1=.165, nh=7, hida=.008, sake=.3); d_(m, mat=8, rows=3, l=.22, w=1.15, off=.028, flare=.05); hakama(m, .48, sake=.30, nh=13, hida=.018); k_(m, mat=7, off=.012); obi(m, 1.0, .013, mat=4, maki=2, musubi=1); s_(m, mat=4, rows=5, trim=3, knee=0)
def G_h_kagite(m):  # 鉤手：錆びた面と、鱗の胴。肩に鉤縄
    moto(m, 'tetsu', ku='tetsu', ka='uroko'); katasaki(m, 12); menpo(m, 1, 'taira', off=.021); m.sdf(lambda p: mx(ab(p[0]) - .006 - .002 * ab(sin((p[1] * 1.3 + p[2]) * 120)), mx(hyp((p[1] - 1.735) / 1.0, (p[2] + .040) / 1.15) - .196 + .016 * ab(sin(np.arctan2(p[1] - 1.735, p[2] + .04) * 9)), mx(1.80 + .5 * (p[2]) - p[1] - .06 * (p[2] < -.05), p[2] - .085))), (-.02, 1.68, -.31), (.02, 1.99, .12), .0070, 12, HEAD, 1300); hachimaki(m, kami=0);  dou(m, mat=12, rows=7, off=.018); eri(m, 4, r1=.155, nh=7, hida=.009, sake=.25); d_(m, mat=12, rows=4, l=.22, w=1.2, off=.026, flare=.05); kusazuri(m, 6, mat=12, rows=4, l=.32, flare=.05); obi(m, 1.0, .014, maki=2, musubi=1); s_(m, mat=12, rows=4, knee=0); k_(m, mat=4, rows=6, trim=3)
    for o in range(0): a = np.arange(36) / 36 * 2 * PI; P, _ = rin(1.250 + .150 * sin(a - .75) + (o - 1) * .021, .032, 36); m.tube(P, .0105, 3, WD, k=6, closed=True)
    m.sdf(lambda p: curve(p, [[.150, 1.02, .165], [.155, .94, .190], [.150, .885, .200], [.122, .860, .205], [.098, .880, .203], [.094, .915, .200]], [.009, .009, .0095, .0095, .0070, .0015], .005), (.07, .84, .14), (.18, 1.04, .225), .0062, 7, HP, 500)
def ishikabuto(m):  # 石の兜：割ったままの岩塊をくり抜いた物。縄を十字に掛け、目の所だけ横に欠いてある
    q = np.random.RandomState(12).randn(15, 3); q = q / np.linalg.norm(q, axis=1)[:, None]; c = np.array([0, 1.735, .008])
    def f(p, naka=1):
        d = [(p[0] - c[0]) / .98, (p[1] - c[1]) / 1.16, (p[2] - c[2]) / 1.08]; e = -9.; [e := mx(e, sum(d[i] * v[i] for i in range(3)) - (.128 + .016 * ((j * 7) % 4) / 3)) for j, v in enumerate(q)]; r = np.sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2); e = sx(e, r - .172, .02); e = e - .0045 * ns(p[0] * 38, p[1] * 38, p[2] * 38) - .0018 * ns(p[0] * 120, p[1] * 120, p[2] * 120)
        if not naka: return e
        e = mx(e, -(r - .112)); e = mx(e, 1.580 + .012 * ns(p[0] * 30, 3, p[2] * 30) - p[1]); return sx(e, -mx(mx(ab(p[1] - 1.698 - .12 * p[0]) - .0125 - .004 * ns(p[0] * 70, 1, 2), ab(p[0] + .004) - .066), .03 - p[2]), .003)
    m.sdf(f, (-.18, 1.585, -.18), (.18, 1.93, .20), .0072, 40, HEAD, 5200, am3=2)
    def nawa(d0, n=40):  # 岩の表に沿う縄
        L = []
        for d in d0(np.linspace(0, 1, n, endpoint=False)):
            t = np.linspace(.09, .22, 60); v = np.asarray(f((c[None] + d[None] * t[:, None]).T, 0)); L.append(c + d * (t[np.argmax(v > 0)] + .004))
        L = np.array(L); return np.stack([smooth(L[None, :, i], 1, True)[0] for i in range(3)], -1)
    m.tube(nawa(lambda t: np.stack([sin(t * 2 * PI), 0 * t + .30, cos(t * 2 * PI)], -1) / np.sqrt(1.09)), .0105, 3, HEAD, k=7, closed=True)
    P = nawa(lambda t: np.stack([cos(t * 2 * PI) * .98, sin(t * 2 * PI), 0 * t - .20], -1) / 1.02); m.tube(P[P[:, 1] > 1.62], .0105, 3, HEAD, k=7)
def G_h_ishikatsugi(m):  # 石担ぎ：縄を掛けた岩を背負う
    moto(m, 'tetsu', mo=5, ku='ke', ka='maki'); ishikabuto(m); c = np.array([0, 1.350, -.330]); q9 = np.random.RandomState(5).randn(13, 3); q9 = q9 / np.linalg.norm(q9, axis=1)[:, None]
    def iwa(p): d = [(p[0] - c[0]) / 1.0, (p[1] - c[1]) / 1.12, (p[2] - c[2]) / .74]; e = -9.; r = np.sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2); [e := mx(e, sum(d[i] * v[i] for i in range(3)) - .215 - .035 * (j % 3) / 2) for j, v in enumerate(q9)]; return sx(e, r - .285, .03) * .74 - .008 * ns(p[0] * 22, p[1] * 22, p[2] * 22) - .003 * ns(p[0] * 70, p[1] * 70, p[2] * 70)
    m.sdf(iwa, c - [.32, .36, .24], c + [.32, .36, .175], .0155, 40, CH, 3000)
    def nawa(ax, k):  # 岩の表に沿う縄
        a = np.arange(40) / 40 * 2 * PI; D = np.stack([sin(a), cos(a), 0 * a + 0], -1) if ax == 0 else np.stack([sin(a), 0 * a, cos(a)], -1) if ax == 1 else np.stack([0 * a, sin(a), cos(a)], -1); o = c + np.array(k); t = np.linspace(.02, .38, 90); v = np.stack([np.asarray(iwa([(o + D * x)[:, i] for i in range(3)])) for x in t]); r = t[np.argmax(v > .010, 0)]; m.tube(o + D * smooth(r[None], 2, True)[0][:, None], .0115, 3, CH, k=6, closed=True)
    nawa(1, (0, .08, 0)); nawa(1, (0, -.10, 0)); nawa(2, (.085, 0, 0)); nawa(2, (-.085, 0, 0))
    eri(m, 5, r1=.180, r0=.080, dan=2, rows=8, step=.014, kobu=.018, sake=.3, hida=.007); ategane(m, .0, 1.24, .060, .046, mat=44, seed=3, byou=0, off=.036); kawaobi(m, (-.13, 1.20), (.13, 1.20), off=.034); dou(m, mat=4, rows=1, off=.024, step=.002, trim=3, kata=None); obi(m, .985, .018, maki=1); obi(m, 1.06, .018, maki=2, musubi=1); hakama(m, .36, mat=5, sake=.32, flare=.09, hida=.012); k_(m, mat=5, off=.020, trim=3); s_(m, mat=5, off=.020, trim=3, knee=0); s9 = None
def kabutowa9(m, q): a = np.arange(16) / 16 * 2 * PI; [m.tube(np.stack([q * (.062 + .005 * o) + cos(a) * .024, 1.796 + .008 * o + sin(a) * .010, .073 + .003 * o + sin(a) * .022], -1), .0050, 3, HEAD, k=5, closed=True) for o in range(3)]
def G_h_kagefumi(m):  # 影踏み：深い笠、細く締めた黒布。後ろへ長い二本の布
    moto(m, mo=4, ka='maki'); kimen(m, 35, 'kami'); [(tsuno9(m, [[q * .058, 1.790, .070], [q * .092, 1.835, .088], [q * .112, 1.905, .072], [q * .098, 1.980, .030]], .0215, 28, k=9, n=14, wa=.7), kabutowa9(m, q)) for q in (1, -1)]; dou(m, mat=4, rows=5, off=.020, step=.005, trim=None, kata=None); maki(m, 4, r=.028, n=2, y=1.520); [himo(m, [[q * .03, 1.50, -.12], [q * .06, 1.42, -.21], [q * .10, 1.25, -.27], [q * .13, 1.05, -.31], [q * .15, .80, -.36]], .042, 4, bone(chest=.6, spine=.4), n=14, hida=.010, sake=.12) for q in (1, -1)]
    hakama(m, .28, sake=.35, flare=.05, hida=.010); k_(m, mat=4, rows=7, trim=3); s_(m, mat=4, rows=7, trim=3, knee=0); obi(m, 1.0, .010, mat=3, maki=3, musubi=-1); d_(m, ('L',), mat=1, rows=3, l=.17, w=1.0, off=.022)
def G_h_hyouzuchi(m):  # 氷槌：毛皮の襟と厚い鉄。兜の右だけに氷が張る
    moto(m, 'tetsu', mo=4, ku='tetsu', ka='kusari'); hachi(m, 1, suji=10, sr=.004, hisa=.036); shikoro(m, 1, rows=2, l=.10, fl=.06, trim=None); q = np.random.RandomState(3)
    for i in range(7): a = (i - 3) * .30; l = [.06, .10, .14, .21, .16, .09, .06][i]; d = nz(np.array([sin(a) * .75, 1, cos(a) * .55])); p = np.array([sin(a) * .098, 1.768 + .015 * (i % 2), .008 + cos(a) * .110]); tsuno9(m, [p - d * .025, p + d * l * .5, p + d * l], .020 + .05 * l, 22, k=6, n=6, wa=.6)
    menpo(m, 1, 'taira', off=.021); kawaobi(m, (-.17, 1.13), (.17, 1.13), kane=.6, off=.050); ategane(m, .075, 1.22, .050, .040, seed=7, off=.050); dou(m, mat=1, rows=2, off=.026, step=.014); kegawa(m, R=.045, r1=.225, dan=3); d_(m, mat=1, rows=2, l=.24, w=1.35, off=.040, flare=.07, step=.020); hakama(m, .38, mat=5, sake=.32, flare=.09, off=.034); obi(m, 1.0, .018, mat=4, maki=2, musubi=1); s_(m, mat=1, off=.013); k_(m, mat=5, off=.015, trim=3)
def koorimen(m):  # 顔の左半分を氷が覆い、顎から氷柱になって垂れる
    m.sdf(lambda p: (lambda d: mx(mx(ab(d - .034) - .010 - .009 * ns(p[0] * 34, p[1] * 34, p[2] * 34), .004 + .022 * ns(p[1] * 22, 3, 1) - p[0]), mx(mx(1.590 + .02 * ns(p[0] * 40, 1, p[2] * 40) - p[1], p[1] - 1.800 - .02 * ns(p[0] * 30, 5, p[2] * 30)), -.02 - p[2])))(_kao(p, 0)), (-.03, 1.55, -.05), (.17, 1.84, .22), .0066, 22, HEAD, 2000, am3=1)
    for x, z, l in ((.018, .128, .075), (.044, .118, .115), (.070, .095, .065), (.090, .060, .095), (.100, .025, .055)): tsuno9(m, [[x, 1.612, z], [x + .003, 1.612 - l * .5, z + .004], [x + .002, 1.612 - l, z + .010]], .0135, 22, k=6, n=7, wa=.7)
def G_h_tsuraraya(m):  # 氷柱槍：傷だらけの鉄の胴に、毛の裾
    moto(m, 'tetsu', mo=4, ku='ke', ka='kusari'); koorimen(m); menpo(m, 1, 'taira', off=.021); [tsuno9(m, [[q * (.17 + .035 * i), 1.545 - .012 * i, .0 - .02 * i], [q * (.20 + .045 * i), 1.62 - .02 * i + .02 * (i % 2), -.02 - .02 * i], [q * (.215 + .06 * i), 1.72 - .04 * i + .03 * (i % 2), -.03 - .03 * i]], .022 - .003 * i, 22, W=SH('L' if q > 0 else 'R'), k=6, n=6, wa=.6) for q in (1, -1) for i in range(3)]; [m.sdf(lambda p: ell(p, (q * .200, 1.540, -.015), (.066, .012, .058)) - .013 * ns(p[0] * 45, p[1] * 45, p[2] * 45), (min(q * .12, q * .29), 1.51, -.09), (max(q * .12, q * .29), 1.59, .06), .0095, 22, SH('L' if q > 0 else 'R'), 420) for q in (1, -1)]; hachi(m, 1, r=(.110, .136, .128), saki=.035, hisa=.030, suji=4, sr=.004); shikoro(m, 1, rows=3, l=.12, fl=.05, trim=None); dou(m, mat=1, rows=6, off=.018, step=.008, trim=None); eri(m, 5, r1=.165, r0=.082, dan=2, rows=8, step=.012, kobu=.020, sake=.25); kusazuri(m, 7, mat=1, rows=4, l=.30, flare=.05, step=.009, trim=None); d_(m, mat=1, rows=4, l=.22, w=1.05, off=.024, step=.010, trim=None); obi(m, 1.0, .011, maki=2, musubi=1); hakama(m, .36, sake=.25, off=.018, flare=.05); s_(m, mat=5, off=.020, trim=3, knee=0); k_(m, mat=4, rows=6, trim=3)
def kezukin(m):  # 毛皮の頭巾：下地の上に毛の房を五段。枝角を二本、額の骨から立てる
    m.sdf(lambda p: mx(mx(sm(ell(p, (0, 1.732, -.008), (.106, .114, .122)), cap(p, (0, 1.60, -.045), (0, 1.52, -.050), .098, .110), .05), -ell(p, (0, 1.665, .150), (.082, .100, .125))), 1.50 - p[1]), (-.14, 1.48, -.19), (.14, 1.87, .13), .0105, 44, HD, 1100, am3=2)
    for y, r, a1, l in ((1.600, .118, 2.05, .085), (1.665, .116, 2.0, .085), (1.725, .114, 1.95, .080), (1.780, .100, 3.14, .070), (1.828, .066, 3.14, .060)):
        a = np.linspace(-a1, a1, 44) + (0 if a1 > 3 else PI); fusa(m, np.stack([sin(a) * r * .96, 0 * a + y, cos(a) * r * 1.06 - .008], -1), .015, 5, HEAD, n=int(150 * r / .11 * a1 / 3.14), l=l, hiro=.9, sage=.75)
    for q in (1, -1):
        L = np.array([[.078, 1.800, .035], [.140, 1.862, .015], [.215, 1.915, -.015], [.262, 2.000, -.020], [.250, 2.100, .020]]) * [q, 1, 1]; tsuno9(m, L, .0170, 11, k=8, n=16, wa=.4)
        for a, b_, r in ((L[1], [.165, 1.905, .115], .0110), (L[2], [.315, 1.950, .045], .0100), (L[3], [.335, 2.060, -.035], .0085)): b_ = np.array(b_) * [q, 1, 1]; tsuno9(m, [a, (a + b_) / 2 + [0, -.008, 0], b_, b_ + [0, .030, .004]], r, 11, k=7, n=8)
def G_h_yukikaki(m):  # 雪掻き：笠と藁蓑、毛の裾、藁の沓
    moto(m, mo=5, ku='wara', ka='ke'); kezukin(m); hotai(m); kegawa(m, R=.040, r1=.235, dan=3); kawaobi(m, (-.15, 1.20), (.16, 1.12), kane=.6, off=.046); dou(m, mat=5, rows=3, off=.026, step=.016, trim=None, kata=None); hakama(m, .40, mat=5, sake=.30, flare=.10); s_(m, mat=5, rows=2, off=.014, trim=3, knee=0); k_(m, mat=5, off=.020, trim=3); obi(m, 1.0, .015, maki=3, musubi=-1)
# ---- 一番多く会う六種（docs/100・docs/80）。前は六種とも「鍔の帽子と前掛け」で、遠目の影が同じだった。役目から来る大きな形を一つずつ
def ita9(m, L, w, th, mat, W, seed=0, uchi9=(0, 1, 0), hs9=.0098, cap9=700):  # 反った船板：芯の線 L、幅 w、厚み th。端は折れて欠け、木目の溝が走る
    from scipy.interpolate import CubicSpline
    L = np.asarray(L, float); t = np.linspace(0, 1, len(L)); u = np.linspace(0, 1, 34); C = CubicSpline(t, L)(u); T9 = nz(np.gradient(C, axis=0)); N = nz(np.asarray(uchi9, float) - T9 * (T9 @ np.asarray(uchi9, float))[:, None]); B = np.cross(T9, N); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; from scipy.spatial import cKDTree as KD; K = KD(C)
    def f(p):
        sh = np.broadcast(*p).shape; P = np.stack([np.broadcast_to(np.asarray(q, float), sh).ravel() for q in p], -1); i = K.query(P)[1]; D = P - C[i]; a = (D * T9[i]).sum(1); b = (D * B[i]).sum(1); n = (D * N[i]).sum(1); x = s[i] + a
        kake = .020 * ab(sin(b * 90 + seed)) + .016 * ns(b * 70, seed, 1); d = mx(mx(ab(b) - w + .004 * ns(x * 18, seed, 3), ab(n) - th + .0022 * ab(sin(b * 210 + 2 * sin(x * 9 + seed)))), mx(-x + kake * .6, x - s[-1] + kake)); return d.reshape(sh)
    m.sdf(f, C.min(0) - w - .02, C.max(0) + w + .02, hs9, mat, W, cap9, am3=2)
    for k in (4, 29):
        for q in (1, -1): c = C[k] + B[k] * q * w * .55 + N[k] * th; m.sdf(lambda p: ell(p, c, (.0105, .0105, .0105)), c - .018, c + .018, .0070, 7, W, 60)
def nawa9(m, L, r, W, mat=3, k=6): m.tube(np.asarray(L, float), r, mat, W, k=k)
def G_h_ono(m):  # 船壊し：折れた船板を片肩に担いだまま括り付け、顔も板で塞ぐ
    moto(m, 'atama', mo=43, ku='nuno', ka='maki'); zu(m); zukin(m, 44, off=.014, hida=.004, cap9=1500); WL = lambda P: CH * .62 + SH('L')(P) * .38 if callable(SH('L')) else CH * .62 + SH('L') * .38
    for i, (a, y, z, l) in enumerate(((.05, 1.575, .115, .40), (.09, 1.610, -.015, .56), (.03, 1.580, -.150, .47))):  # 肩の船板三枚：首から外へ、先が反り上がる
        ita9(m, [[.085, y - .010, z], [.085 + l * .38, y + .035, z * 1.05], [.085 + l * .75, y - .010 + a, z * 1.10], [.085 + l, y - .095 + a * 2, z * 1.15]], .066, .0165, 10, WL, seed=i * 2.1, cap9=900, uchi9=((0, .70, .72), (0, .95, .30), (0, .72, -.70))[i])
    for A9, r9, s9 in (([[.02, 1.02, -.205], [.08, 1.26, -.215], [.16, 1.54, -.215], [.25, 1.80, -.165], [.275, 2.02, -.050], [.215, 2.15, .075]], .040, 1), ([[-.04, 1.04, -.200], [-.09, 1.28, -.212], [-.15, 1.52, -.215], [-.22, 1.72, -.225], [-.215, 1.86, -.150]], .032, 5)):  # 背に負う船の肋材：頭の上まで反り上がる
        ita9(m, A9, r9, r9 * .72, 10, CH, seed=s9, uchi9=(0, 0, -1), hs9=.0105, cap9=1300)
    for y, z in ((1.16, -.235), (1.36, -.262)): b = np.linspace(0, 2 * PI, 40, endpoint=False); m.tube(np.stack([.16 * sin(b), y + .02 * sin(b), z + .046 * cos(b)], -1), .0125, 3, CH, k=6, closed=True)
    for x, y in ((.150, 1.610), (.360, 1.640)): b = np.linspace(0, 2 * PI, 30, endpoint=False); m.tube(np.stack([x + 0 * b, y + .010 + .042 * sin(b), -.018 + .205 * cos(b)], -1), .0110, 3, WL, k=6, closed=True)
    for q, h9, x in ((1, 1.850, .037), (-1, 1.815, -.037)): ita9(m, [[x * 1.02, 1.585 - .01 * q, .108], [x, 1.690, .150], [x * .96, h9, .120]], .0365, .0115, 10, HEAD, seed=q + 3, uchi9=(0, 0, 1), hs9=.0072, cap9=620)
    m.sdf(lambda p: box(p, (0, 1.712, .150), (.066, .0085, .022), .004), (-.08, 1.69, .12), (.08, 1.735, .18), .0058, 53, HEAD, 260, kage=.1)  # 目の隙間
    for y, r in ((1.768, .108), (1.640, .100)): b = np.linspace(0, 2 * PI, 36, endpoint=False); m.tube(np.stack([sin(b) * r * .94, y + .010 * cos(b * 2), cos(b) * (r + .012 + .024 * clip(cos(b), 0, 1) ** 2) + .002], -1), .0085, 3, HEAD, k=6, closed=True)
    futoi(m, -.75, .95, 1.42, 1.06, .020, 3); dou(m, mat=44, rows=2, off=.022, trim=None, kata=None); eri(m, 4, r1=.185, r0=.080, dan=2, rows=8, step=.012, sake=.35, hida=.010); orime(m, l=.52, w=.34, mat=44, sake=.25); hakama(m, .40, sake=.34, nh=13, hida=.018, flare=.11); obi(m, 1.0, .017, maki=3, musubi=-1); k_(m, mat=44, rows=3, trim=3); s_(m, mat=4, rows=6, off=.018, trim=3, knee=0); d_(m, ('R',), mat=44, rows=2, l=.17, w=1.1, off=.020)
def G_h_yari(m):  # 番人：古い車の輪をかぶり、縁から縄を簾に垂らす。脛までの重い長衣
    moto(m, 'atama', mo=4, ku='tetsu', ka='sode'); zu(m); me9(m); n0 = len(m.P); R = .168; b = np.linspace(0, 2 * PI, 44, endpoint=False)
    m.sdf(lambda p: mx(ab(hyp(p[0], p[2] - .010) - R + .012) - .021, ab(p[1] - 1.838 - .004 * sin(np.arctan2(p[0], p[2]) * 7)) - .020), (-.27, 1.80, -.26), (.27, 1.88, .28), .0092, 10, HEAD, 1700, am3=2)
    for i in range(5): a = i / 5 * 2 * PI + .3; m.tube([[sin(a) * .03, 1.862, .010 + cos(a) * .03], [sin(a) * .10, 1.852, .010 + cos(a) * .10], [sin(a) * .162, 1.838, .010 + cos(a) * .162]], .0135, 10, HEAD, k=6)
    m.sdf(lambda p: mn(ell(p, (0, 1.862, .010), (.056, .038, .056)), mx(hyp(p[0], p[2] - .010) - .024, ab(p[1] - 1.895) - .030)), (-.07, 1.81, -.06), (.07, 1.94, .08), .0085, 7, HEAD, 500)
    m.sdf(lambda p: mx(ell(p, (0, 1.765, .004), (.116, .090, .126)), 1.72 - p[1]), (-.13, 1.70, -.14), (.13, 1.87, .14), .0105, 4, HEAD, 700); kan(m, 1.838, R + .012, .0070, mat=7, z=.010, n=44)
    q = np.random.RandomState(6)
    for i in range(54):  # 縄の簾：前だけ短く、間が少し開く
        a = i / 54 * 2 * PI + (q.rand() - .5) * .05; f9 = cos(a); l = (.20 if f9 > .55 else .30) + .42 * q.rand() ** 1.5
        if q.rand() < .16 or 2.0 < a < 2.5: continue
        r0 = R - .012; p = np.array([sin(a) * r0, 1.822, .010 + f9 * r0]); u = np.linspace(0, 1, 6); fu9 = .10 * u ** 1.6 * (l / .5); m.tube(np.stack([sin(a) * (r0 - .012 * sin(u * 3) + .012 * u + fu9) + .006 * sin(u * 9 + i), 1.822 - l * u, .010 + f9 * (r0 - .012 * sin(u * 3) + .012 * u + fu9) + .006 * cos(u * 8 + i)], -1), np.array([.0086, .0084, .0080, .0084, .0100, .0040]), 3, HEAD, k=5)
        if i % 3 == 0: c = np.array([sin(a) * r0, 1.822 - l * .93, .010 + f9 * r0]); m.sdf(lambda p: ell(p, c, (.0135, .016, .0135)), c - .024, c + .024, .0085, 3, HEAD, 60)
    for k in range(n0, len(m.P)): V = m.P[k]; m.P[k] = np.stack([V[:, 0], V[:, 1] + .20 * V[:, 0] * ss(1.72, 1.80, V[:, 1]) + (.16 * V[:, 2] - .010) * ss(1.72, 1.80, V[:, 1]), V[:, 2]], -1)   # 輪は片側へ傾き、後ろが高い
    dou(m, mat=1, rows=5, off=.022, step=.010, trim=None, kata=None); eri(m, 4, r1=.205, r0=.082, dan=2, rows=8, step=.014, sake=.18, hida=.010); senaka(m, 4, a=1.05, naga=.66, sake=.22, off=.044, flare=.16, hida=.018); hakama(m, .70, sake=.18, nh=15, hida=.024, flare=.17, off=.040, wari=.24); obi(m, 1.0, .018, mat=44, maki=2, musubi=1); kawaobi(m, (.15, 1.36), (-.14, 1.08), kane=.6); d_(m, mat=1, rows=3, l=.20, w=1.15, off=.026, flare=.04); k_(m, mat=1, off=.012); s_(m, mat=1, off=.012, trim=None, knee=0)
def hane9(m, C, d, l, w, mat, W, n9=7):  # 羽一枚：中の筋が高く、先が丸い薄い板
    C, d = np.asarray(C, float), nz(np.asarray(d, float)); o = nz(np.array([C[0], .02, C[2] + .01])); s = nz(np.cross(d, o)); o = np.cross(s, d); V, U = np.meshgrid(np.linspace(0, 1, n9), np.linspace(-1, 1, 5), indexing='ij'); e = w * np.sqrt(np.clip(1 - (2 * V - .9).clip(0) ** 2 / 1.25, 0, 1)) * (.45 + .55 * ss(0, .3, V)); P = C + d * (l * V)[..., None] + s * (U * e)[..., None] + o * (.010 * (1 - U * U) + .028 * V * (1 - V) * 2 + .012 * V)[..., None]; m.grid(P, np.stack([U * w, V * l], -1), [mat, 60, 170, 2], W, .9); m.grid(P - o * .003, np.stack([U * w, V * l], -1), [mat, 30, 60, 2], W, .35, flip=True)
def G_h_yumi(m):  # 鵜の射手：長い嘴の頭巾、左の肩から背へ片側だけの濡れ羽、背に高い矢籠
    moto(m, 'atama', mo=44, ku='nuno', ka='maki'); zu(m); me9(m); nunomen(m, 4)
    def zu9(p):  # 嘴：頭巾の庇が前へ長く伸び、先が下を向く
        d = sm(ell(p, (0, 1.735, -.012), (.110, .124, .128)), cap(p, (0, 1.62, -.045), (0, 1.52, -.050), .092, .104), .05); k = curve([ab(p[0]) * .92, p[1], p[2]], [[0, 1.800, .060], [0, 1.795, .150], [0, 1.758, .245], [0, 1.672, .300]], [.070, .046, .026, .005], .03); d = sm(d, k, .035); d = sm(d, ell(p, (0, 1.700, -.012), (.132, .062, .062)), .03); return mx(mx(d - .0022 * sin(p[1] * 130 + p[2] * 70), -ell(p, (0, 1.672, .115), (.076, .082, .110))), 1.50 - p[1])
    m.sdf(zu9, (-.14, 1.48, -.18), (.14, 1.90, .34), .0092, 44, HD, 2400, am3=2)
    q = np.random.RandomState(4)
    for r9, (y0, l, n9) in enumerate(((1.170, .50, 13), (1.290, .42, 14), (1.400, .34, 13), (1.495, .27, 11), (1.560, .19, 8))):  # 羽：左の肩から背の右端まで
        for i in range(n9):
            a = .62 + (i + .5 * (r9 % 2)) / n9 * 3.35; R = (.245, .240, .225, .185, .110)[r9]; k = 1 + .42 * ab(sin(a)) * (r9 > 1); c = [sin(a) * R * k, y0 + .02 * q.rand() - .055 * ab(sin(a)) * (r9 < 4), cos(a) * R * .92 - .020]; hane9(m, c, [sin(a) * (.42 + .26 * q.rand()), -1, cos(a) * (.42 + .26 * q.rand())], l * (.80 + .45 * q.rand()), .050 + .016 * q.rand(), 5, WK if r9 > 1 else WD)
    c0 = np.array([-.085, 1.26, -.225]); d = nz(np.array([-.26, 1, -.06]))  # 矢籠：右の肩の上へ高く出る
    m.sdf(lambda p: (lambda u, r: mx(mx(r - .062 - .004 * sin(u * 70), -(r - .052) if 0 else -9 + 0 * r), ab(u) - .235))(*(lambda D: (lambda u: (u, np.sqrt(sum((D[i] - u * d[i]) ** 2 for i in range(3)))))(sum(D[i] * d[i] for i in range(3))))([p[i] - c0[i] for i in range(3)])), c0 - [.16, .27, .10], c0 + [.16, .27, .10], .0105, 44, CH, 900, am3=2)
    for i in range(11):
        o = np.array([(q.rand() - .5) * .085, 0, (q.rand() - .5) * .075]); p0 = c0 + d * .18 + o; l = .22 + .10 * q.rand(); e = nz(d + o * 1.6); p1 = p0 + e * l; m.tube([p0, p1], .0042, 27, CH, k=5)
        for g in range(3): t = g * 2.09 + i; s9 = nz(np.cross(e, [sin(t), .1, cos(t)])); P = np.array([[p1 - e * .085, p1 - e * .080 + s9 * .017], [p1 - e * .04, p1 - e * .045 + s9 * .022], [p1, p1 - e * .012 + s9 * .015]]); m.grid(P, np.zeros((3, 2, 2)), [11, 40, 120, 2], CH, .9)
    dou(m, mat=44, rows=4, off=.020, step=.007, trim=None, kata=None); kawaobi(m, (.14, 1.36), (-.15, 1.08), kane=.6); tare(m, .55, l=.44, w=.12, mat=4, sake=.3, flare=.08); tare(m, -.55, l=.44, w=.12, mat=4, sake=.3, flare=.08); hakama(m, .34, sake=.40, nh=13, hida=.016, flare=.09); obi(m, 1.0, .013, mat=44, maki=2, musubi=1); [obi(m, y, .008, mat=43, maki=1) for y in (1.08, 1.15)]; k_(m, mat=44, rows=4, trim=3); s_(m, mat=4, rows=7, off=.016, trim=3, knee=0); kote(m, 'L', mat=44, rows=2, off=.018)
def G_h_moyai(m):  # 舫い杭：係船柱そのものの兜、首に三重の錨鎖、船底の鉄を切った大袖
    moto(m, 'atama', mo=4, ku='tetsu', ka='kusari'); zu(m); n0 = len(m.P)
    def kui(p):  # 杭：太い胴、張り出した笠の縁、低い頂
        x, y, z = p[0], p[1], p[2] - .010; r = hyp(x, z); a = np.arctan2(x, z); R = np.interp(y, [1.50, 1.60, 1.70, 1.745, 1.765, 1.795, 1.835, 1.865], [.148, .134, .122, .124, .152, .156, .128, .070]); d = (r - R) * .72 - .0025 * ns(x * 34, y * 34, z * 34); d = mx(d, -(r - R + .016) * .8); d = mx(mx(d, (y - 1.862 + .10 * x + .02 * z + .010 * ns(x * 40, 2, z * 40)) * .9), 1.555 - y); return sx(d, -mx(mx(ab(y - 1.722 - .05 * ab(x)) - .0165, ab(x) - .098), .03 - z), .003)
    m.sdf(kui, (-.20, 1.54, -.19), (.20, 1.92, .21), .0072, 1, HEAD, 6200, am3=2); m.sdf(lambda p: ell(p, (0, 1.70, .02), (.112, .10, .105)), (-.12, 1.60, -.09), (.12, 1.80, .13), .013, 53, HEAD, 260, kage=.1)
    for i in range(10): a = i / 10 * 2 * PI + .31; c = np.array([sin(a) * .154, 1.780, .010 + cos(a) * .154]); m.sdf(lambda p: ell(p, c, (.013, .013, .013)), c - .02, c + .02, .0075, 7, HEAD, 70)
    for q in range(n0, len(m.P)): V = m.P[q]; k = ss(1.50, 1.66, V[:, 1]); a = .20 * k; y, z = V[:, 1] - 1.56, V[:, 2]; m.P[q] = np.stack([V[:, 0] * (1 - .10 * k), 1.56 + (y * cos(a) - z * sin(a)) - .030 * k, z * cos(a) + y * sin(a) + .038 * k], -1)   # 頭を前へ落とし、肩へ沈める
    for j, (y, R, z0) in enumerate(((1.535, .205, 0), (1.490, .238, .010), (1.578, .165, 0))):  # 錨鎖：互い違いの輪。前が垂れる
        n = int(2 * PI * R / .062); n += n % 2
        for i in range(n):
            a = i / n * 2 * PI; f = clip(cos(a), 0, 1); c = np.array([sin(a) * R * 1.10, y - .060 * f ** 2 * (1 + j * .3) - .022 * ab(sin(a)) ** 2 + .010, cos(a) * R * .92 + z0]); t = nz(np.array([cos(a), 0, -sin(a)])); o = nz(np.array([sin(a), .55, cos(a)])); s9 = np.cross(t, o) if i % 2 else o; b = np.linspace(0, 2 * PI, 14, endpoint=False); m.tube(c + t * (.045 * cos(b))[:, None] + s9 * (.027 * sin(b))[:, None], .0118, 7, WK, k=6, closed=True)
    for s in 'LR': oosode(m, s, mat=1, l=.40 if s == 'L' else .25, w=1.30, off=.026, flare=.030, rows=3, up=.085, trim=2, kake=.10)
    dou(m, mat=1, rows=4, off=.022, step=.012, trim=2, kata=None); ategane(m, .07, 1.24, .062, .050, seed=5, off=.046); ategane(m, -.09, 1.12, .044, .040, seed=8, off=.046); kusazuri(m, 7, mat=1, rows=3, l=.25, flare=.035, step=.010, trim=2); [tare(m, a9, l=l9, w=.055, mat=4, sake=.55, flare=.04, off=.050) for a9, l9 in ((-.34, .46), (.02, .56), (.36, .40))]; hakama(m, .50, sake=.50, nh=19, hida=.024, flare=.05, off=.028, wari=.5); obi(m, 1.0, .022, maki=3, musubi=1); s_(m, mat=1, rows=2, off=.018, trim=2); k_(m, mat=1, rows=2, off=.018)
def G_h_sato(m):  # 住人：頭から肩を一枚の大きな肩掛けで包み、胸で結ぶ。長い前掛け
    moto(m, 'atama', mo=43, ku='wara', ka='maki'); zu(m)
    def nuno9(U, V, of):  # 顔布：額の紐から顎の下まで垂れる一枚。鼻の所が浮き、裾が裂ける
        x = (U - .5) * 2; v = V * (1 - .16 * hsh(np.floor(U * 7), 3.)); z = .128 + .012 * (1 - x * x) + .010 * np.exp(-((V - .5) / .22) ** 2 - (x / .30) ** 2) - .078 * x * x + .0050 * sin(x * 9 + 2 * V) * V; return np.stack([x * (.066 + .010 * V), 1.788 - .235 * v, z + of], -1)
    ita(m, nuno9, 1, 14, 43, HEAD, step=0., per=14, trim=None, thick=.005, top=False); m.tube([[-.098, 1.775, .050], [-.066, 1.788, .078], [0, 1.792, .146], [.066, 1.788, .078], [.098, 1.775, .050]], .0070, 3, HEAD, k=6)
    def kaburi(p):  # 頬かむり：額に庇のように張り、顎の下へ寄る
        d = sm(ell(p, (0, 1.738, -.010), (.112, .122, .130)), cap(p, (0, 1.62, -.050), (0, 1.50, -.060), .098, .125), .06); d = d - .0050 * ab(sin(p[1] * 46 + ab(p[0]) * 60 + p[2] * 34)) ** 2; return mx(mx(d, -mx(ell(p, (0, 1.680, .135), (.074, .092, .118)), 0 * p[0] - 1)), 1.47 - p[1])
    m.sdf(kaburi, (-.15, 1.45, -.21), (.15, 1.88, .15), .0092, 4, HD, 2200, am3=2); m.sdf(lambda p: sm(ell(p, (0, 1.565, .098), (.030, .024, .024)), sm(cap(p, (.02, 1.56, .11), (.075, 1.50, .150), .010, .020), cap(p, (-.02, 1.56, .11), (-.060, 1.49, .155), .010, .018), .01), .01), (-.10, 1.45, .06), (.11, 1.61, .19), .0080, 4, HD, 400)
    eri(m, 43, r1=.285, r0=.090, dan=2, rows=12, step=.018, hida=.017, nh=8, sake=.38, off=.024, zen=.30, kob=1.35, thick=.010); dou(m, mat=4, rows=1, off=.018, trim=None, kata=None); orime(m, l=.50, w=.24, mat=44, off=.046, hida=.018, sake=.40); hakama(m, .54, mat=43, sake=.46, nh=21, hida=.028, flare=.08, wari=.7); obi(m, 1.0, .015, maki=2, musubi=1); obi(m, 1.09, .010, mat=43, maki=1); s_(m, mat=6, rows=4, off=.018, trim=3, knee=0); k_(m, mat=4, rows=5, trim=3)
def G_h_hitsugi(m):  # 棺守：棺の釘を冠に打った筒の兜。鎖の胴に、破れた長い陣羽織
    moto(m, 'atama', mo=4, ku='tetsu', ka='kusari'); zu(m)
    def tsutsu9(p):
        x, y, z = p[0], p[1], p[2] - .010; r = hyp(x, z * .94); R = np.interp(y, [1.56, 1.62, 1.72, 1.82, 1.90, 1.955], [.140, .130, .126, .122, .110, .060]); d = (r - R) * .8 - .010 * clip(1 - ab(x) / .030, 0, 1) * (z > 0) - .002 * ns(x * 30, y * 30, z * 30); d = mx(d, -(r - R + .014)); d = mx(mx(d, y - 1.950 + .5 * r * r), 1.575 + .035 * ab(x) / .1 - y); d = sx(d, -mx(mx(ab(y - 1.735 + .10 * ab(x)) - .0095, mx(ab(x) - .082, .012 - ab(x))), .03 - z), .002)
        for q in (1, -1): d = mx(d, -mx(hyp(mx(ab(x - q * .045) - .012, 0), y - 1.665 + .0) - .004, .03 - z)); d = mx(d, -mx(hyp(mx(ab(x - q * .040) - .010, 0), y - 1.643) - .004, .03 - z))
        return d
    m.sdf(tsutsu9, (-.16, 1.555, -.15), (.16, 1.96, .17), .0072, 1, HEAD, 5200, am3=2); m.sdf(lambda p: ell(p, (0, 1.70, .02), (.104, .10, .098)), (-.11, 1.60, -.09), (.11, 1.80, .13), .013, 53, HEAD, 260, kage=.1); kan(m, 1.832, .127, .0125, mat=7, z=.010, n=40); kan(m, 1.592, .141, .0090, mat=7, z=.010, n=40)
    q = np.random.RandomState(9)
    for i in range(9):  # 釘：長さも向きも揃わない
        a = i / 9 * 2 * PI + .17 * (q.rand() - .5); d = nz(np.array([sin(a), .75 + .5 * q.rand(), cos(a)])); p = np.array([sin(a) * .118, 1.832, .010 + cos(a) * .118]); l = .150 + .120 * q.rand(); e = p + d * l; m.tube([p, p + d * l * .5, e], [.0095, .0082, .0070], 7, HEAD, k=5); m.sdf(lambda x: (lambda u, r: mx(ab(u) - .0045, r - .0195))(sum((x[i9] - e[i9]) * d[i9] for i9 in range(3)), np.sqrt(sum((x[i9] - e[i9]) ** 2 for i9 in range(3)))), e - .026, e + .026, .0066, 7, HEAD, 110)
    dou(m, mat=1, rows=7, off=.022, step=.008, trim=None, kata=None); nodowa(m, 1, rows=2, r1=.190); oosode(m, 'R', mat=1, l=.27, w=1.25, off=.034, flare=.060, rows=2, trim=2); d_(m, ('L',), mat=1, rows=4, l=.22, w=1.15, off=.024); tare(m, 0, l=.66, w=.15, mat=4, sake=.30, flare=.10, off=.050); senaka(m, 4, a=.95, naga=.64, sake=.32, off=.044, flare=.15, hida=.016); hakama(m, .52, mat=5, sake=.22, nh=13, hida=.016, flare=.10); obi(m, 1.0, .017, mat=44, maki=2, musubi=1); futoi(m, .8, -.8, 1.40, 1.06, .012, 3); k_(m, mat=1, rows=2, off=.014); s_(m, mat=1, rows=2, off=.014, trim=2)
def G_h_hama(m):  # 浜に居る者（始まりの島で最初に会う、骸を引く墓掘り。docs/105）：左の腕だけが長過ぎる。拳のあった所が二つ目の肘になり、指が砂へ届く。背は丸く、背骨が布越しに浮く。顔は濡れた藻の下
    moto(m, 'atama', mo=43, ku='hadaka', ka='sode'); H9, F9 = np.asarray(JT['handL'], float), np.asarray(JT['foreL'], float); dl = nz(H9 - F9); HL9 = bone(handL=1); q9 = np.random.RandomState(21); z9 = np.array([0, 0, 1.]); e9 = nz(np.cross(dl, z9)); z9 = np.cross(e9, dl)
    W9 = H9 + dl * .335 + z9 * .030; m.sdf(lambda p: sm(sm(cap(p, H9 - dl * .03, H9 + dl * .10, .052, .046), curve(p, [list(H9 + dl * .08), list(H9 + dl * .20 + z9 * .022), list(W9)], [.042, .040, .030], .02), .03), cap(p, H9 + dl * .13 + e9 * .012, W9 + e9 * .010, .020, .020), .012) - .004 * ns(p[0] * 40, p[1] * 40, p[2] * 40), np.minimum(H9, W9) - .16, np.maximum(H9, W9) + .16, .0090, 54, HL9, 1100)   # 二本目の前腕：骨が二本、皮の下に見える
    P9 = W9 + dl * .085; m.sdf(lambda p: sm(cap(p, W9, P9, .032, .048), cap(p, W9 + dl * .05 + e9 * .032, P9 + dl * .03 - e9 * .034, .026, .026), .03), P9 - .16, P9 + .16, .0088, 54, HL9, 600)
    for x, l, sp, r in ((.048, .27, .20, .0165), (.017, .31, .05, .0170), (-.015, .295, -.10, .0165), (-.044, .24, -.27, .0140), (.040, .19, .75, .0170)):   # 長い指。節が太く、先は黒い爪
        b = P9 + e9 * x + dl * (.035 if x != .040 else -.030); d = dl * cos(sp) + e9 * sin(sp); L = [b, b + d * l * .22, b + d * l * .45 + z9 * .006, b + d * l * .60 + z9 * .020, b + d * l * .76 + z9 * .045, b + d * l * .90 + z9 * .078]; m.tube(L, [r * 1.05, r * .85, r * 1.18, r * .78, r * 1.0, r * .60], 54, HL9, k=7); t = L[-1]; g = nz(L[-1] - L[-2]); m.tube([t - g * .006, t + g * .022, t + g * .046 + z9 * .008], [r * .62, r * .48, .0015], 29, HL9, k=5)
    WF = lambda P: (lambda k: bone(foreL=1) * (1 - k) + HL9 * k)(ss(-.05, .03, (np.asarray(P) - H9) @ dl)[:, None]); m.sdf(lambda p: sm(cap(p, F9 - dl * .01, H9 + dl * .03, .046, .047), ell(p, H9, (.058, .058, .058)), .03) - .005 * ns(p[0] * 34, p[1] * 34, p[2] * 34), np.minimum(F9, H9) - .10, np.maximum(F9, H9) + .10, .0092, 54, WF, 800)   # 肘から先は、継ぎ目の無い一続きの皮（紐で縛ると、手袋に見えた）
    for i in range(9): a = i / 9 * 2 * PI; o = e9 * cos(a) + z9 * sin(a); m.tube([F9 - dl * .03 + o * .062, F9 + dl * .05 + o * .060, F9 + dl * (.09 + .07 * q9.rand()) + o * .058], [.016, .015, .002], 43, bone(foreL=1), k=4)   # 破れた袖口
    m.sdf(lambda p: sm(ell(p, (.030, 1.420, -.150), (.190, .165, .105)), ell(p, (.105, 1.520, -.085), (.105, .085, .090)), .07) - .012 * mx(0, sin(p[1] * 82)) * np.exp(-(p[0] / .030) ** 2) * (p[2] < -.1) * 2.2 - .006 * ab(sin(p[0] * 34 + 2.2 * sin(p[1] * 13))), (-.22, 1.20, -.30), (.26, 1.66, .06), .0118, 43, lambda P: CH * 1., 2200, am3=2)   # 丸い背。左が高い。背骨の節
    for i in range(9): y = 1.555 - .040 * i; c = np.array([.020, y, -.262 + .9 * (y - 1.42) ** 2 * 2.2]); m.sdf(lambda p: ell(p, c, (.017, .013, .016)), c - .026, c + .026, .0075, 28, CH, 70)
    zu(m); m.sdf(lambda p: mx(sm(ell(p, (0, 1.735, -.010), (.097, .108, .115)), cap(p, (.02, 1.66, -.05), (.05, 1.55, -.06), .092, .110), .06) - .006 * ab(sin(p[0] * 60 + p[1] * 22)), 1.50 - p[1]), (-.14, 1.48, -.20), (.18, 1.88, .15), .0100, 53, HD, 900, am3=2)
    for i in range(210):   # 濡れて束になった髪：太さも長さも不揃い、間から闇が見える。先だけに藻が絡む
        t9 = i % 21; a = -3.1 + 6.2 * (t9 + .5) / 21 + (q9.rand() - .5) * .20; ta = np.sin(t9 * 12.9) * .5 + .5; l = .20 + .26 * ta + .10 * q9.rand(); u = np.linspace(0, 1, 5); r = .100 + .012 * q9.rand() + (.018 + .045 * (ab(a) > 1.3)) * u; c = -3.1 + 6.2 * (t9 + .5) / 21; b = a + (c - a) * u * .9; r9 = .0032 + .0040 * q9.rand(); Lh = np.stack([sin(b) * r, 1.800 - .02 * q9.rand() - l * u, cos(b) * r * 1.10 - .006 + .008 * sin(u * 6 + t9)], -1)
        m.tube(np.concatenate([[[.018 + sin(a) * .020, 1.858, cos(a) * .020 - .020], [sin(a) * .074, 1.846, cos(a) * .080 - .014]], Lh]), r9 * np.array([1., 1.2, 1.2, 1.1, 1., .8, .15]), 37 if i % 9 else 42, HD, k=3)
    eri(m, 43, r1=.215, r0=.085, dan=1, rows=9, step=.012, hida=.014, nh=7, sake=.60, off=.030, zen=.1, kob=1.4); senaka(m, 43, a=1.15, naga=.52, sake=.55, off=.050, flare=.10, hida=.020); dou(m, mat=43, rows=1, off=.016, trim=None, kata=None); hakama(m, .50, mat=43, sake=.70, nh=11, hida=.020, flare=.05, off=.024, wari=.25); obi(m, 1.0, .013, mat=3, maki=3, musubi=1)
    for P, A in zip(m.P, m.A):   # 腕は死んだ肌。指の先ほど黒い
        k = A[:, 0] == 54; A[k, 3] = 0; A[k, 2] = 1 + 62 * ss(.10, .62, (P[k] - H9) @ dl)
def fuji9(m, V, N, W, q, mura, ko=10, h=.11, r0=.010, r1=.017):  # ふじつぼの群れ
    for c in q.choice(len(V), mura, replace=False):
        k = np.flatnonzero(np.linalg.norm(V - V[c], axis=1) < h)
        for i in q.choice(k, min(ko, len(k)), replace=False): r = r0 + r1 * q.rand() ** 2; m.tube([V[i] - N[i] * .006, V[i] + N[i] * r * .9, V[i] + N[i] * r * 1.5], [r, r * .80, r * .42], 28, W, k=6)
def G_h_kaihori(m):  # 貝を掘る者（始まりの島の干潟。docs/105）：しゃがむと、背が潮だまりの岩に見える。藻とふじつぼの付いた一枚の重い殻を、頭から腰まで負う。動いて初めて、人と分かる
    moto(m, 'atama', mo=43, ku='hadaka', ka='sode'); zu(m); m.sdf(lambda p: ell(p, (0, 1.70, .03), (.100, .11, .100)), (-.12, 1.58, -.09), (.12, 1.83, .15), .012, 53, HEAD, 300, kage=.1); q9 = np.random.RandomState(33)
    def iwa(p):
        x, y, z = p; d = sm(ell(p, (.02, 1.40, -.130), (.315, .400, .235)), ell(p, (-.03, 1.740, -.065), (.190, .160, .205)), .12); d = sm(d, ell(p, (.13, 1.56, -.16), (.17, .17, .17)), .08); n = ns(x * 7 + 3, y * 7, z * 7); d = d - .070 * (n - .4) - .026 * ns(x * 19, y * 19 + 4, z * 19) - .009 * ns(x * 47, y * 47, z * 47); d = mx(d, -(mx(ell(p, (0, 1.36, .075), (.250, .60, .245)), -9 + 0 * x)))   # 前は体の分だけ空く
        return mx(d, 1.03 + .06 * ns(x * 9, 3, z * 9) - y)
    WI = lambda P: (lambda k: CH * k + bone(spine=1) * (1 - k))(ss(1.12, 1.34, P[:, 1])[:, None]); m.sdf(iwa, (-.42, .96, -.50), (.44, 2.00, .24), .0165, 4, WI, 5200, am3=2); V9 = m.P[-1].copy(); N9 = nz(V9 - np.array([0, 1.42, -.02])); so = np.flatnonzero((N9[:, 2] < .35) & (np.linalg.norm((V9 - [.0, 1.42, -.02]) / [.30, .46, .30], axis=1) > .95)); fuji9(m, V9[so], N9[so], WI, q9, 13)
    for i in range(95):   # 垂れる藻：裾は床まで
        a = PI + (q9.rand() - .5) * 4.6; y0 = q9.choice([1.90, 1.62, 1.36, 1.12], p=[.24, .22, .26, .28]); R = np.interp(y0, [1.1, 1.36, 1.62, 1.9], [.27, .31, .27, .15]); l = .20 + .34 * q9.rand(); u = np.linspace(0, 1, 5); p = np.stack([sin(a) * (R + .035 * u), y0 - l * u, cos(a) * (R * .92 + .03 * u) - .05 + .014 * sin(u * 6 + i)], -1); m.tube(p, [.011, .015, .014, .010, .002], 42 if i % 5 else 3, WI, k=4)
    hakama(m, .66, mat=43, sake=.60, nh=13, hida=.026, flare=.16, off=.034, wari=.2); hakama(m, .48, mat=4, sake=.5, nh=12, hida=.016, flare=.06, off=.022); dou(m, mat=43, rows=1, off=.018, trim=None, kata=None); obi(m, 1.0, .014, mat=3, maki=3, musubi=1)
def G_h_okuri(m):  # 送りの頭（始まりの島の送り場）：棺を担ぐ棒だけが、まだ肩に残っている。綱はみな切れた。鎧も兜も無い、疲れた長身の男。怖さでなく、哀れさ
    moto(m, 'atama', mo=43, ku='hadaka', ka='sode'); kao(m, me=0); q9 = np.random.RandomState(9)
    m.sdf(lambda p: mx(mx(sm(ell(p, (0, 1.745, -.014), (.100, .112, .118)), cap(p, (0, 1.63, -.060), (0, 1.50, -.075), .080, .115), .06) - .004 * ab(sin(p[1] * 40 + ab(p[0]) * 40)), -ell(p, (0, 1.655, .150), (.082, .112, .125))), 1.47 - p[1]), (-.15, 1.45, -.24), (.15, 1.88, .15), .0092, 4, HD, 2000, am3=2)   # 肩へ落ちた頭巾。額と顔は見せる
    for i in range(60):   # 顎から胸まで垂れた、濡れて束になった白い髭。口ひげは作らない（箒に見えた）
        a = (q9.rand() - .5) * 1.9; u = np.linspace(0, 1, 6); l = (.24 - .10 * ab(a)) * (.7 + .5 * q9.rand()); y0 = 1.612 + .030 * ab(a) ** 1.5; m.tube(np.stack([sin(a) * (.060 - .034 * u) + .010 * sin(i * 2.4) * u, y0 - l * u, .040 + .062 * cos(a) + .020 * u - .030 * u ** 2], -1), np.array([.0030, .0042, .0040, .0034, .0024, .0004]) * (.8 + .6 * q9.rand()), 37, HEAD, k=3)
    B = np.array([[-.62, 1.575, -.150], [-.30, 1.560, -.142], [0, 1.548, -.138], [.30, 1.530, -.142], [.60, 1.500, -.152]]); m.tube(B, [.036, .042, .044, .042, .035], 10, CH, k=9)   # 担ぎ棒：片方へ傾く
    for x, l, k9 in ((-.43, .66, 0), (-.29, .30, 1), (.31, .50, 0), (.45, .84, 1)):   # 切れた綱：棒に斜めに二度掛け、下は切れてほつれる（揃えて巻くと、紙の芯に見えた）
        c = np.array([x, np.interp(x, B[:, 0], B[:, 1]), np.interp(x, B[:, 0], B[:, 2])]); a = np.linspace(0, 4 * PI, 34); m.tube(np.stack([c[0] + .060 * sin(a * .5 + x * 7), c[1] + .049 * cos(a), c[2] + .049 * sin(a)], -1), .0105, 3, CH, k=6); u = np.linspace(0, 1, 7); L = np.stack([c[0] + .02 * sin(u * 4 + x * 9), c[1] - .04 - l * u, c[2] - .045 + .02 * sin(u * 5)], -1); m.tube(L, .0145, 3, CH, k=6)
        for j in range(7): e = L[-1]; d = np.array([(q9.rand() - .5) * .05, -.05 - .07 * q9.rand(), (q9.rand() - .5) * .05]); m.tube([e + [0, .01, 0], e + d * .5, e + d], [.0060, .0050, .0008], 3, CH, k=4)
    for s in 'LR':   # 掌に食い込んだまま残る綱の切れ端
        H9, F9 = np.asarray(JT['hand' + s], float), np.asarray(JT['fore' + s], float); dl = nz(H9 - F9); x9 = nz(np.cross(dl, [0, 0, 1.])); y9 = np.cross(x9, dl); W = bone(**{'hand' + s: 1})
        for o in range(3): a = np.linspace(0, 2 * PI, 18); m.tube([H9 + dl * (.045 + .020 * o) + (x9 * cos(t) + y9 * sin(t)) * .050 for t in a], .0085, 3, W, k=5)
    eri(m, 4, r1=.205, r0=.086, dan=1, rows=9, step=.012, hida=.012, nh=8, sake=.35, off=.026, zen=.3, kob=1.4); dou(m, mat=4, rows=1, off=.018, trim=None, kata=None); senaka(m, 4, a=1.05, naga=.72, sake=.45, off=.044, flare=.10, hida=.018); hakama(m, .82, mat=4, sake=.34, nh=17, hida=.024, flare=.10, off=.036, wari=.30); hakama(m, .56, mat=43, sake=.45, nh=12, hida=.016, flare=.05, off=.022); obi(m, 1.0, .016, mat=3, maki=4, musubi=1)
def G_h_junrei(m):  # 裸足の巡礼（docs/105）：鳴らさない者。口を布で縛り、足に布を巻く。背の笈に、包んで黙らせた鐘を下げて運ぶ
    moto(m, 'atama', mo=43, ku='hadaka', ka='sode'); kao(m, me=0)
    def zu9(p):  # 目を伏せる深い頭巾：額の布が目の上まで垂れ、先は後ろへ折れて落ちる
        d = sm(ell(p, (0, 1.742, -.012), (.108, .120, .128)), cap(p, (0, 1.62, -.050), (0, 1.50, -.060), .096, .122), .06); d = sm(d, curve(p, [[0, 1.83, -.06], [.01, 1.86, -.15], [.03, 1.78, -.215], [.04, 1.64, -.215]], [.064, .046, .034, .016], .02), .04); d = d - .0045 * ab(sin(p[1] * 42 + ab(p[0]) * 52 + p[2] * 30)) ** 2; return mx(mx(d, -ell(p, (0, 1.632, .150), (.068, .058, .115))), 1.47 - p[1])
    m.sdf(zu9, (-.15, 1.45, -.27), (.15, 1.90, .15), .0092, 4, HD, 2300, am3=2)
    def kuchi9(p): x, y, z = p; d = _kao(p, 0) - .0125 - .0030 * sin(y * 190 + 1.2 * sin(x * 30 + z * 8)); return mx(mx(d, -(d + .012)), ab(y - 1.628 - .10 * ab(x) * (z > 0)) - .044)   # 口を縛る布：幾重にも回して食い込む
    m.sdf(kuchi9, (-.12, 1.58, -.12), (.12, 1.71, .17), .0060, 43, HEAD, 1500, am3=2)
    [himo(m, [[q * .02, 1.635, -.118], [q * .045, 1.56, -.200], [q * .060, 1.36, -.235], [q * .075, 1.12, -.255], [q * .080, .86 + .10 * (q > 0), -.275]], .021, 43, lambda P: (lambda k: HEAD * k + CH * (1 - k))(ss(1.48, 1.60, P[:, 1])[:, None]), n=14, hida=.007, sake=.25) for q in (1, -1)]
    for q in (1, -1): m.tube([[q * .125, .985, -.225], [q * .122, 1.35, -.245], [q * .100, 1.72, -.250], [q * .060, 2.02, -.235]], .0125, 10, CH, k=6)   # 笈の枠：頭より高い、細い梯子
    for y, w in ((1.06, .124), (1.36, .122), (1.66, .106), (1.92, .076)): m.tube([[-w - .02, y, -.246], [0, y + .008, -.254], [w + .02, y, -.246]], .0105, 10, CH, k=6)
    m.tube([[-.085, 2.00, -.236], [0, 2.075, -.232], [.085, 2.00, -.236]], .0120, 10, CH, k=6); q9 = np.random.RandomState(12)
    for i, (x, y, r) in enumerate(((.004, 1.500, .178), (-.052, 1.880, .044), (.050, 1.865, .038))):  # 包んだ鐘：形は鐘だが、布が巻かれ、紐で縛られている
        c = np.array([x, y, -.300 - max(0, r - .06) * .95]); m.sdf(lambda p: (lambda h, R: mx(R - r * np.interp(h, [-1.25, -1.0, -.6, .2, .7, 1.0], [.86, 1.10, .92, .72, .52, .14]) - .0045 * sin(h * 11 + 5 * np.arctan2(p[0] - c[0], p[2] - c[2])), ab(h + .10) - 1.12) * .8)((p[1] - c[1]) / r, hyp(p[0] - c[0], p[2] - c[2])), c - [r * 1.3, r * 1.35, r * 1.3], c + [r * 1.3, r * 1.15, r * 1.3], .0085, 11 if i % 2 else 43, CH, 420, am3=2)
        a = np.arange(16) / 16 * 2 * PI; m.tube(c + np.stack([cos(a) * r * .74, 0 * a + r * .12, sin(a) * r * .74], -1), .0052, 3, CH, k=5, closed=True); m.tube([c + [0, r * .9, 0], c + [0, r * 1.5, .030], [x, y + r * 1.7, -.250]], .0050, 3, CH, k=5)
    eri(m, 4, r1=.235, r0=.088, dan=2, rows=10, step=.014, hida=.012, nh=8, sake=.30, off=.024, zen=.35, kob=1.35); dou(m, mat=4, rows=1, off=.020, trim=None, kata=None); hakama(m, .74, mat=4, sake=.20, nh=17, hida=.024, flare=.13, off=.038, wari=.34); hakama(m, .50, mat=43, sake=.45, nh=12, hida=.016, flare=.06, off=.022); obi(m, 1.0, .014, maki=3, musubi=1); seoi(m); k_(m, mat=43, rows=6, trim=3)
def G_h_machi(m, kata='to'):  # kata：to 灯を守る者（革の庇）・ke 灯を消して回る者（深い頭巾と、肘までの肩掛け）・nu 洗い物を取り込む者（髪を布で結び、肩は軽い）。被り物で分ける（同じだと、六人とも同じ制服の兵に見えた）
    nuno = kata == 'nu'  #  # 都の下の街の人（docs/118）：石工の街で、継いで使って暮らす。煤けた布を頭から肩へ、石の粉を被った厚い前掛け、継ぎの当たった膝。襟に一点だけ褪せた藍
    moto(m, 'atama', mo=44, ku='ita', ka='sode'); m.sdf(lambda p: sm(_kao(p), cap(p, (0, 1.46, -.022), (0, 1.640, .002), .060, .054), .022), (-.10, 1.50, -.10), (.10, 1.83, .15), .0052, 54, HD, 2800, wear=20, am3=3, kage=.30)   # 灯と煤で焼けた顔
    def kaburi9(p):  # 頭から首の後ろへ掛けた布。顔は出す。右へ片寄せて結ぶ
        d = sm(ell(p, (0, 1.744, -.012), (.110, .116, .128)), cap(p, (0, 1.62, -.052), (0, 1.50, -.066), .098, .128), .06); d = d - .0048 * ab(sin(p[1] * 38 + ab(p[0] + .03) * 44 + p[2] * 30)) ** 2 - .0025 * ns(p[0] * 22, p[1] * 22, p[2] * 22); return mx(mx(d, -ell(p, (.002, 1.676, .135), (.079, .100, .112))), 1.47 - p[1])
    if kata == 'to':
        m.sdf(kaburi9, (-.15, 1.45, -.22), (.15, 1.89, .15), .0090, 66, HD, 2300, am3=2); m.sdf(lambda p: sm(ell(p, (-.078, 1.560, .092), (.026, .022, .024)), sm(cap(p, (-.085, 1.555, .098), (-.120, 1.475, .125), .009, .020), cap(p, (-.070, 1.552, .102), (-.066, 1.455, .150), .009, .018), .01), .01), (-.155, 1.43, .05), (-.03, 1.60, .185), .0078, 66, HD, 420)
    elif kata == 'ke':
        def zu8(p):  # 顔に影を落とす、前へ出た頭巾。後ろは袋になって垂れる
            d = sm(ell(p, (0, 1.742, .004), (.118, .126, .140)), cap(p, (0, 1.62, -.050), (0, 1.50, -.060), .100, .128), .06); d = sm(d, curve(p, [[0, 1.80, -.09], [.02, 1.76, -.175], [.03, 1.64, -.215]], [.062, .050, .020], .02), .05); d = d - .0050 * ab(sin(p[1] * 36 + ab(p[0]) * 46 + p[2] * 28)) ** 2; return mx(mx(mx(d, -ell(p, (0, 1.672, .170), (.076, .098, .115))), -ell(p, (0, 1.700, .030), (.100, .112, .108))), 1.47 - p[1])
        m.sdf(zu8, (-.155, 1.45, -.27), (.155, 1.90, .175), .0090, 43, HD, 2700, am3=2)
    else: hachimaki(m, mat=43, y=1.772, h=.026); kubimaki(m, 44)
    eri(m, dict(to=66, ke=43, nu=44)[kata], r1=dict(to=.235, ke=.345, nu=.190)[kata], r0=.090, dan=1, rows=12, step=.016, hida=.015, nh=7, sake=.12, off=.026, zen=.16, kob=1.32, thick=.010)   # 肩へ落ちる煤けた布
    def eri9(p):  # 襟もとの藍：煤けた布の上で結んだ、細い一枚。ここだけ色がある
        x, y, z = p; a = np.arctan2(x, z + .010); r = hyp(x, z + .010); y0 = 1.512 - .062 * clip(cos(a), 0, 1) ** 2 + .010 * cos(a * 2); return mx(ab(r - (.118 + .034 * clip(cos(a), 0, 1) + (1.53 - y) * .55)) - .0085 - .002 * sin(a * 9), ab(y - y0) - .024)
    m.sdf(eri9, (-.20, 1.38, -.20), (.20, 1.58, .22), .0082, 71, CH, 1100, am3=2); m.sdf(lambda p: sm(ell(p, (.018, 1.440, .178), (.022, .018, .018)), sm(cap(p, (.022, 1.436, .182), (.050, 1.350, .196), .008, .017), cap(p, (.010, 1.436, .182), (-.012, 1.375, .200), .008, .015), .01), .01), (-.05, 1.32, .14), (.09, 1.47, .23), .0072, 71, CH, 420)
    def hisashi9(p):  # 煤と石の粉を除ける、厚い革の庇と頭の帯。布だけを輪で留めると、実在の民族の被り物に見えた
        x, y, z = p[0], p[1], p[2] + .012; return mx(mx(ab(y - 1.776 + .62 * (z - .10) + 5.5 * x * x) - .0052, hyp(x * 1.25, z - .085) - .100), .088 - z)   # 前だけの庇。縁をぐるりと回すと、鍔付きの兜に見えた
    if kata == 'to': m.sdf(hisashi9, (-.135, 1.66, -.155), (.135, 1.84, .185), .0064, 46, HEAD, 1100, am3=2)
    dou(m, mat=44, rows=1, off=.018, trim=None, kata=None); hakama(m, .40, mat=44, sake=.05, nh=13, hida=.018, flare=.06, off=.026)
    # 前掛け：胸から脛まで一枚。石の粉で白茶け、裾が磨り減る。胸当ては首から紐で吊る
    def mune9(U, V, of): x = (U - .5) * 2; y = 1.370 - .400 * V; w = (.098 + .060 * V); X = x * w; z = _hyou9(X, y); return np.stack([X, y, z + .012 + .004 * sin(x * 7 + 3 * V) * V + of], -1)
    def _hyou9(X, y): sh = np.broadcast_shapes(np.shape(X), np.shape(y)); X, y = np.broadcast_to(X, sh), np.broadcast_to(y, sh); c = np.stack([0 * y, y, -.012 + 0 * y], -1); d = nz(np.stack([X, 0 * X, np.sqrt(mx(.17 ** 2 - X ** 2, .0025))], -1)); r = uchi(c.reshape(-1, 3), d.reshape(-1, 3), .030, .29, .05).reshape(sh); return -.012 + d[..., 2] * r
    ita(m, mune9, 1, 16, 66, WD, step=0., per=3, trim=None, thick=.010, top=True); orime(m, l=.47, w=.225, mat=66, off=.052, hida=.010, sake=.07, flare=.055, rows=12, n=16)
    for q in (1, -1): kawaobi(m, (q * .090, 1.36), (q * .060, 1.0), w=.0105, mat=44, kane=0)
    obi(m, 1.0, .0150, mat=3, off=.050, maki=2, musubi=1)
    # 膝：色の違う布を重ねて縫った継ぎ。左は二枚、右は一枚。縫い目の糸が見える
    for s, e in (('L', 1), ('R', -1)):
        K9, T9, F9 = (np.asarray(JT[n + s], float) for n in ('shin', 'thigh', 'foot')); W9 = lambda P, s=s, y0=K9[1]: (lambda k: bone(**{'thigh' + s: 1}) * k + bone(**{'shin' + s: 1}) * (1 - k))(ss(y0 - .05, y0 + .05, P[:, 1])[:, None])
        def ashi9(y, K9=K9, T9=T9, F9=F9): return np.array([np.interp(y, [F9[1], K9[1], T9[1]], [F9[i], K9[i], T9[i]]) for i in (0, 2)])
        for (dy, w, h, mt, rr, o9) in ((.006, .070, .082, 46, .10, .004), (-.078, .050, .052, 43, -.18, .010))[:2 if e > 0 else 1]:
            cy = K9[1] + dy; R9 = .104 + o9
            def tsugi(p, cy=cy, w=w, h=h, rr=rr, R9=R9): a = ashi9(p[1]); x, z = p[0] - a[0], p[2] - a[1]; r = hyp(x, z); u, v9 = np.arctan2(x, z) * R9, p[1] - cy; u, v9 = u * cos(rr) + v9 * sin(rr), v9 * cos(rr) - u * sin(rr); return mx(mx(mx(ab(r - R9 + .004) - .0115 - .0016 * ns(p[0] * 50, p[1] * 50, p[2] * 50), ab(u) - w - .004 * sin(v9 * 60)), ab(v9) - h - .004 * sin(u * 70)), -z)
            a0 = ashi9(cy); m.sdf(tsugi, (a0[0] - .115, cy - h - .045, a0[1] - .01), (a0[0] + .115, cy + h + .045, a0[1] + .125), .0072, mt, W9, 620, am3=2)
            for k in range(13):   # 縫い目
                t = k / 13 * 4; i, f = int(t), (t % 1) * 2 - 1; u, v9 = ((f * w, h), (w, -f * h), (-f * w, -h), (-w, f * h))[i]; du, dv = ((0, 1), (1, 0), (0, -1), (-1, 0))[i]; q9 = []
                for z9 in (-.009, .009): uu, vv = (u + du * z9) * cos(rr) - (v9 + dv * z9) * sin(rr), (v9 + dv * z9) * cos(rr) + (u + du * z9) * sin(rr); a1 = ashi9(cy + vv); q9.append([a1[0] + sin(uu / R9) * (R9 + .0085), cy + vv, a1[1] + cos(uu / R9) * (R9 + .0085)])
                m.tube([q9[0], (np.array(q9[0]) + q9[1]) / 2 + [0, 0, .003], q9[1]], .0026, 3, W9, k=4)
    # 腰の右：楔と鑿を差した革の巻き。石工の街の者
    for i, (x, l, mt) in enumerate(((-.205, .15, 7), (-.222, .11, 27), (-.232, .17, 7))): z = .062 - .050 * i; m.tube([[x, 1.020, z], [x - .010, .960, z], [x - .016, 1.02 - l, z]], [.0125, .0120, .0050 if mt == 7 else .010], mt, HP, k=6)
    m.sdf(lambda p: box(p, (-.222, .935, .012), (.020, .050, .078), .012) - .003 * ns(p[0] * 40, p[1] * 40, p[2] * 40), (-.262, .86, -.09), (-.185, 1.01, .115), .0085, 44, HP, 500, am3=2)
    k_(m, mat=44, rows=5, trim=3)
    if nuno:  # 左の腕に、取り込んだ布を三枚掛けている
        F9, H9 = np.asarray(JT['foreL'], float), np.asarray(JT['handL'], float); ax = nz(H9 - F9); W = bone(foreL=1); dn = np.array([0, -.42, -1.]); dn = nz(dn - ax * (dn @ ax)); sd = nz(np.cross(ax, dn))
        for i, (t0, w, l0, l1, mt) in enumerate(((.16, .150, .40, .52, 43), (.48, .135, .56, .38, 43), (.78, .120, .36, .46, 43))):
            def kake(U, V, of, t0=t0, w=w, l0=l0, l1=l1, i=i):
                s9 = (V - .5) * 2; L9 = np.where(s9 > 0, l1, l0); d = ab(s9) * L9; r = .058 + .006 * i; k = clip(d / (r * 1.45), 0, 1); th = k * 1.50; c = F9 + ax * np.asarray(t0 * np.linalg.norm(H9 - F9) + (U - .5) * w * (1 + .25 * d / .4) + .010 * sin(d * 18 + i * 2))[..., None]; hi = .012 * sin(U * 14 + i + 3 * d) * ss(.02, .25, d)
                return c + -dn * (r * cos(th) - mx(d - r * 1.45, 0))[..., None] + sd * (np.sign(s9) * (r * sin(th)) + hi + .010 * np.sign(s9) * d)[..., None] + (sd * np.sign(s9)[..., None] * sin(th)[..., None] + -dn * cos(th)[..., None]) * np.asarray(of)[..., None]
            ita(m, kake, 1, 9, mt, W, step=0., per=26, trim=None, thick=.007, top=True)
def G_h_machi_kesu(m): G_h_machi(m, 'ke')
def G_h_machi_nuno(m): G_h_machi(m, 'nu')
