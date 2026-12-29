# 野の武器と盾：python3 buki.py <project_soul の写し> [名…]　→ shisan/assets/tenkuu_no/w・i と js/tenkuu/no_m.js
#  造形・書き出し・詰め・絵は神々の係の道具（../kami/kata.py・tsume.py・e.py）をそのまま借り、式だけをここに書く。手は原点、柄は y、刃は +x、盾の面は +x
#  質：0 鋼 1 鉄 2 青銅 3 木 4 革 5 縄 6 骨 9 硝子 11 布 14 石（+48＝研いだ刃）
import sys, os, json
HERE9 = os.path.dirname(os.path.abspath(__file__)); K9 = os.path.join(HERE9, '../kami'); sys.path.insert(0, K9); MINE = os.path.join(HERE9, '../../shisan/assets/tenkuu_no/'); NAMES = sys.argv[2:]; sys.argv = [sys.argv[0], sys.argv[1]]
G9 = {'__file__': os.path.join(K9, 'kata.py'), '__name__': 'kata9'}; exec(compile(open(os.path.join(K9, 'kata.py')).read(), 'kata.py', 'exec'), G9)
for f in ('buki.py', 'soubi.py'): exec(compile(open(os.path.join(K9, f)).read(), f, 'exec'), G9)
G9['DST'] = MINE; [os.makedirs(MINE + d, exist_ok=True) for d in 'wi']
np, mn, mx, ab, clip, hyp, sin, cos, pi = (G9[k] for k in 'np mn mx ab clip hyp sin cos pi'.split()); cap, box, ell, tor, cyl, sm, rot, fold, curve, ns, maki, L3, nigiri = (G9[k] for k in 'cap box ell tor cyl sm rot fold curve ns maki L3 _nigiri'.split())
def ita(p, L, w, t, se=0.):  # 曲がった刃：線 L（x,y）に沿う、幅 w・厚み t の板。刃は進む向きの左（se：峰を片側へ寄せる）
    L = np.asarray(L, float); w = np.broadcast_to(w, (len(L),)); d = 9.
    for i in range(len(L) - 1):
        a, b = L[i], L[i + 1]; e = b - a; l = np.hypot(*e); e = e / l; u = clip(((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]) / l, 0, 1); dx = p[0] - a[0] - e[0] * u * l; dy = p[1] - a[1] - e[1] * u * l; s = dx * -e[1] + dy * e[0]; r = hyp(dx, dy); W = w[i] + (w[i + 1] - w[i]) * u
        d = mn(d, mx(r - W, ab(p[2]) - .0009 - t * clip((W + s * np.sign(se)) / (2 * W + 1e-6), 0, 1) if se else mx(r - W, ab(p[2]) - .0009 - t * clip(1 - r / (W + 1e-6), 0, 1))))
    return d * .7
nuno = lambda p, c, w, h, z=0., t=.0042: mx(mx(ab(p[2] - z - .016 * sin((p[1] - c[1]) * 21 + p[0] * 9)) - t, ab(p[0] - c[0] - .016 * sin((p[1] - c[1]) * 15)) - w * (1 - .22 * clip((c[1] - p[1]) / h, -1, 1))), ab(p[1] - c[1]) - h + .035 * ab(sin(p[0] * 60 + 1))) * .6
def no_hinomi():  # 眼磨きの長棹：又になった鉄の先で、割れた眼の硝子を咥える。硝子の先が穂
    e = lambda p: cap(p, (0, -.90, 0), (0, 1.66, 0), .0175, .0140) + .0010 * sin(p[1] * 80 + p[0] * 60)
    def ko(p):
        d = 9.
        for s in (1, -1): d = mn(d, curve(p, [(0, 1.62, 0), (s * .060, 1.70, 0), (s * .118, 1.80, 0), (s * .112, 1.915, 0), (s * .070, 1.965, .0)], [.0165, .0145, .0125, .0100, .0060]))
        return mn(d, mn(cyl(p, (0, 1.62, 0), .0235, .040), mn(cyl(p, (0, 1.10, 0), .0205, .010), cap(p, (0, -.90, 0), (0, -1.00, 0), .0215, .004))))
    def me(p): x, y, z = p; Y = y - 1.83; r = hyp(x, Y); k = clip((y - 1.86) / .42, 0, 1); w = .098 * (1 - k ** 1.35) + .0008; saki = mx(mx(ab(x + .012 * sin(y * 26)) - w, ab(z) - .0010 - .017 * clip(1 - ab(x) / (w + 1e-5), 0, 1)), mx(1.86 - y, y - 2.28)); mar = mx(r - .104, ab(z) - .0235 * np.sqrt(clip(1 - (r / .108) ** 2, 0, 1)) - .001); return mn(mar, saki) * .7
    himo = lambda p: mn(maki(p, 1.50, 1.585, .0165, .0052, 7), nuno(p, (.045, 1.33), .030, .17, .012))
    return ([[-.16, -1.02, -.05], [.16, 2.31, .05]], .0068, [(e, 3), (ko, 1), (me, 9), (himo, 11), (lambda p: maki(p, -.32, .30, .0168, .0046, 34), 5)], 5600)
def no_oogama():  # 刈り頭の継ぎ鎌：折れた鎌を二枚、峰で重ねて縄で縛った
    L9 = [(0, -.86, 0), (0, -.30, 0), (.012, .30, 0), (-.020, .86, 0), (.004, 1.26, 0)]
    e = lambda p: curve(p, L9, [.0190, .0200, .0190, .0180, .0195]) + .0016 * sin(p[1] * 64 + 8 * p[2])
    t = np.linspace(0, 1, 12); A = np.stack([-.03 + .50 * t, 1.250 + .125 * sin(t * 2.3) - .10 * t ** 2], 1); B = np.stack([.33 + .42 * t, 1.330 - .06 * t - .37 * t ** 2.0], 1)
    ha1 = lambda p: ita([p[0], p[1], p[2] - .006], A, .046 * (1 - .28 * t ** 3), .0105, 1); ha2 = lambda p: ita([p[0], p[1], p[2] + .006], B, .044 * (1 - t ** 2.4) ** .8 + .0012, .0105, 1)
    nawa = lambda p: mn(mn(maki([p[1] * .985 - 1.335 + .0, p[0], p[2]], .335, .435, .044, .0060, 7) * .8, 9.), maki(p, 1.13, 1.23, .0230, .0060, 7))
    tetsu = lambda p: mn(box(p, (.004, 1.262, 0), (.030, .046, .025), .007), mn(cap(p, (0, -.86, 0), (0, -.94, 0), .0225, .012), mn(L3(p, (.36, 1.355, .014)) - .0105, L3(p, (.42, 1.348, .014)) - .0105)))
    tori = lambda p: mn(cap(p, (.012, .30, 0), (.112, .335, 0), .0140, .0150), cap(p, (0, -.10, 0), (-.100, -.070, 0), .0140, .0150))
    wara = lambda p: curve(p, [(0, 1.14, .022), (-.030, 1.05, .034), (-.022, .95, .030), (-.040, .86, .026)], [.0105, .0095, .0070, .0020])
    return ([[-.13, -.96, -.06], [.80, 1.48, .06]], .0082, [(e, 3), (ha1, 49), (ha2, 48), (nawa, 5), (tetsu, 1), (tori, 3), (wara, 5), (lambda p: maki(p, -.30, .06, .0195, .0050, 26), 5)], 6200)
def no_kagekui():  # 影測りの大杭：四つ角の柱に、一日ぶんの刻み。鉄の沓を先に向けた
    def e(p): x, y, z = p; k = clip((y + .70) / 2.3, 0, 1); a = .0205 + .0135 * k; q = [ab(x), ab(z)]; kiz = clip(1 - ab(((y - .52) / .118 + .5) % 1 - .5) * .118 / .0070, 0, 1) * (y > .50) * (y < 1.58) * (x > .0) * .0085; d = mx(mx(q[0], q[1]) - a, (q[0] + q[1]) * .7071 - a * 1.22) + kiz; return mx(d, mx(-.72 - y, y - 1.66)) * .8 + .0012 * ns(x * 60, y * 14, z * 60)
    def saki(p): x, y, z = p; k = clip((y - 1.60) / .56, 0, 1); a = .0400 * (1 - k) ** .8 + .0010; q = mx(ab(x), ab(z)); d = mx(mx(q - a, (ab(x) + ab(z)) * .7071 - a * 1.16), mx(1.56 - y, y - 2.16)) * .72; return mn(d, mn(box(p, (0, 1.565, 0), (.0415, .017, .0415), .006), mn(box(p, (0, .455, 0), (.0325, .014, .0325), .005), cap(p, (0, -.70, 0), (0, -.80, 0), .026, .006))))
    omori = lambda p: mn(curve(p, [(0, 1.545, .043), (.012, 1.42, .056), (.010, 1.24, .060)], [.0032, .0030, .0030]), mn(ell(p, (.010, 1.205, .060), (.0155, .034, .0155)), tor(p, (.0105, 1.243, .060), .0065, .0028, 2)))
    himo = lambda p: mn(maki(p, 1.500, 1.548, .0415, .0048, 4), nuno([p[2], p[1], p[0]], (-.050, .36), .024, .16, .020))
    return ([[-.06, -.82, -.10], [.07, 2.19, .10]], .0074, [(e, 3), (saki, 1), (omori, 2), (himo, 11), (lambda p: maki(p, -.28, .28, .0262, .0056, 26), 5)], 5600)
def no_oohari():  # 織り手の大針：帆を縫う針。目に糸が通ったまま、糸巻きを柄にした
    def hari(p): x, y, z = p; k = clip((y - .08) / 1.10, 0, 1); a = .0205 * (1 - k ** 2.6) ** .7 + .0009; b = .0125 * (1 - k ** 2.2) ** .7 + .0008; d = (np.sqrt((x / a) ** 2 + (z / b) ** 2) - 1) * mn(a, b); d = mx(d, mx(.02 - y, y - 1.18)); d = mx(d, .0060 - .5 * hyp(x, 0) - 9 * (ab(z) < 0)) if 0 else d; return mx(d, -(np.sqrt((x / .0068) ** 2 + ((y - .215) / .056) ** 2) - 1) * .0068) * .8
    def maru(p): return mn(mn(cyl(p, (0, .045, 0), .052, .0085), cyl(p, (0, -.165, 0), .044, .0085)), cap(p, (0, -.19, 0), (0, .06, 0), .0165)) + .0010 * sin(p[0] * 120)
    ito = lambda p: mn(maki(p, -.150, .032, .0210, .0062, 15), curve(p, [(.020, .020, .012), (.040, .11, .020), (.012, .205, .013), (-.004, .225, 0), (-.030, .20, -.016), (-.052, .06, -.024), (-.066, -.10, -.018), (-.058, -.27, -.006), (-.070, -.38, .004)], [.0044, .0040, .0040, .0040, .0038, .0036, .0034, .0032, .0012]))
    return ([[-.09, -.40, -.06], [.07, 1.20, .06]], .0056, [(hari, 48), (maru, 3), (ito, 11), (lambda p: cyl(p, (0, -.183, 0), .0225, .010), 2)], 5200)
def no_narizuchi():  # 鳴り茸の槌：干した茸の傘を、石突きの太い柄に据えた
    Y0 = .60
    def kasa(p): x, y, z = p; r = hyp(x, z); a = np.arctan2(x, z); y9 = y - Y0 + .012 * sin(a * 3 + 1) * clip(r / .13, 0, 1); d = (np.sqrt((r / .148) ** 2 + (y9 / .118) ** 2) - 1) * .118; d = mx(d, -(np.sqrt((r / .131) ** 2 + ((y9 + .030) / .100) ** 2) - 1) * .100); return mx(d, -.030 - y9 - .010 * sin(a * 5)) * .75 - .0035 * clip(1 - L3([((a * 2.2 + y * 9) % 1) - .5, ((y * 13) % 1) - .5, 0 * x]) / .26, 0, 1)
    def hida(p): x, y, z = p; q = fold([x, y - Y0, z], 26); r = q[2]; top = .068 * np.sqrt(clip(1 - (r / .134) ** 2, 0, 1)); return mx(mx(ab(q[0]) - .0024, mx(q[1] - top, -.022 - q[1] + .10 * clip(.05 - r, 0, 1))), mx(r - .130, .022 - r)) * .8
    e = lambda p: curve(p, [(0, -.24, 0), (.006, .10, 0), (-.004, .40, 0), (0, .64, 0)], [.0205, .0190, .0200, .0290]) + .0018 * sin(np.arctan2(p[0], p[2]) * 9 + p[1] * 8)
    himo = lambda p: mn(maki(p, .385, .455, .0215, .0060, 5), curve(p, [(.020, .42, .010), (.060, .35, .026), (.052, .26, .030)], [.0050, .0046, .0040]))
    suzu = lambda p: mn(mx(L3(p, (.052, .232, .030)) - .0230, -(L3(p, (.052, .222, .030)) - .0165)), mn(cyl(p, (0, -.25, 0), .0275, .020), L3(p, (.052, .214, .030)) - .0080))
    return ([[-.17, -.29, -.17], [.17, .74, .17]], .0064, [(kasa, 6), (hida, 6), (e, 3), (himo, 5), (suzu, 2), (lambda p: maki(p, -.19, .13, .0200, .0048, 19), 4)], 6800)
def no_wari():  # 石切りの割り槌：楔を三本打ったまま割れ残った石
    e = lambda p: cap(p, (0, -.58, 0), (0, 1.10, 0), .0260, .0300) + .0020 * sin(p[1] * 46 + 5 * p[0]) + .0010 * ns(p[0] * 40, p[1] * 8, p[2] * 40)
    def ishi(p): x, y, z = p; q = rot(p, 2, .06, (0, .92, 0)); d = box(q, (.018, .92, 0), (.205, .125, .118), .012); d = mx(d, (q[0] * .55 + (q[1] - .92) * .83) - .172); d = mx(d, (-q[0] * .80 - (q[1] - .92) * .60 + ab(z) * .2) - .205); d = d + .020 * mx(0, ns(x * 13, y * 13 + 3, z * 13) - .56) - .0035 * clip(1 - ab(((x * .9 + y * .35) / .030) % 1 - .5) / .22, 0, 1) * (z > 0); return mx(d, -mx(ab(x - .105 - .02 * sin(y * 30)) - .0075, .905 - y)) * .8
    def kusa(p):
        d = 9.
        for z0 in (-.070, .0, .070): x, y, z = p; h = clip((y - .90) / .20, 0, 1); d = mn(d, mx(mx(ab(x - .105) - .004 - .017 * h, ab(z - z0) - .0180), mx(.90 - y, y - 1.100 - .012 * cos(z0 * 40))) * .8)
        return d
    nawa = lambda p: mn(mn(tor(rot(p, 2, .06, (0, .92, 0)), (-.052, .92, 0), .0, .0, 0) + 9., mn(mx(ab(mx(ab(p[1] - .92) - .125, ab(p[2]) - .118) - .008) - .0105 * np.sqrt(clip(1 - (ab(((p[0] + .10) / .030) % 1 - .5) * .030 / .0135) ** 2, 0, 1)), hyp(0, ab(((p[0] + .10) / .030) % 1 - .5) * .030) - .0118) + 9 * (ab(p[0] + .075) > .040), maki(p, .690, .800, .0335, .0072, 7))), 9.)
    tetsu = lambda p: mn(cyl(p, (0, -.57, 0), .035, .024), cap(p, (0, -.59, 0), (0, -.67, 0), .024, .005))
    return ([[-.24, -.69, -.16], [.26, 1.20, .16]], .0098, [(e, 3), (ishi, 14), (kusa, 1), (nawa, 5), (tetsu, 1), (lambda p: maki(p, -.36, .24, .0275, .0058, 30), 4)], 6800)
def no_makigusari():  # 鎖番の巻き鎖：巻き取りの柄と、岩に掛ける鉤
    y0, n, st = .22, 13, .080
    e = lambda p: cap(p, (0, -.19, 0), (0, .17, 0), .0190, .0175)
    def kusa(p): i = np.clip(np.round((p[1] - y0 - .04) / st), 0, n - 1); y = p[1] - y0 - .04 - i * st; g = i % 2 == 0; u = np.where(g, p[0], p[2]); w = np.where(g, p[2], p[0]); s = ab(y) - .0255; return hyp(hyp(u, mx(s, 0)) - .0200, w) - .0082
    Y1 = y0 + n * st + .05
    def kagi(p):
        d = 9.
        for a in (0, 2 * pi / 3, 4 * pi / 3): q = rot(p, 1, a); d = mn(d, curve(q, [(0, Y1 + .02, 0), (0, Y1 + .125, .012), (0, Y1 + .165, .055), (0, Y1 + .125, .108), (0, Y1 + .068, .122)], [.0150, .0145, .0135, .0105, .0018]))
        return mn(d, mn(ell(p, (0, Y1 + .02, 0), (.024, .038, .024)), tor(p, (0, Y1 - .034, 0), .0175, .0070, 2)))
    def waku(p): d = 9.; return mn(mn(tor(p, (0, .195, 0), .017, .0062, 2), cyl(p, (0, .172, 0), .024, .013)), mn(mn(cyl(p, (0, -.192, 0), .0245, .010), cap(p, (0, -.192, 0), (.062, -.200, 0), .0080)), cap(p, (.062, -.200, 0), (.062, -.262, 0), .0105, .0120)))
    return ([[-.15, -.29, -.15], [.15, Y1 + .21, .15]], .0068, [(e, 3), (kusa, 1), (kagi, 1), (waku, 2), (lambda p: maki(p, -.15, .13, .0185, .0045, 17), 4)], 8000, None, .24)
def no_kazakiri():  # 風切り骨の弓：かもめの翼の骨を、関節ごと縛り合わせた
    lo, hi = .92, .92; t = np.linspace(-1, 1, 33); Y = t * .94; f = lambda a: .034 - .175 * ab(a) ** 1.8 + .075 * clip(ab(a) - .80, 0, 1) * 5 * ab(a); L9 = np.stack([f(t) + .010 * ab(sin(t * 7.4)), Y, 0 * t], -1); r = .0190 - .0105 * ab(t) ** 1.2
    hone = lambda p: curve([p[0], p[1], p[2] * .84], L9, r) + .0010 * sin(p[1] * 70)
    def fushi(p):
        d = 9.
        for i in (4, 10, 22, 28): d = mn(d, mn(ell(p, L9[i] + np.array([.004, .018, 0]), (r[i] + .008, .024, r[i] + .007)), ell(p, L9[i] + np.array([-.002, -.020, 0]), (r[i] + .006, .021, r[i] + .008))))
        return d
    def nawa(p):
        d = 9.
        for i in (4, 10, 22, 28): q = [p[0] - L9[i][0], p[1] - L9[i][1], p[2]]; d = mn(d, maki(q, -.016, .016, r[i] + .009, .0040, 4))
        return d
    def hane(p):
        d = 9.
        for i, a, l in ((28, .55, .17), (29, .35, .15), (30, .15, .12), (4, -.55, .17), (3, -.35, .15)): c = L9[i]; q = [p[0] - c[0] - .006, p[1] - c[1], p[2]]; u = q[0] * cos(a) + q[1] * sin(a); v = -q[0] * sin(a) + q[1] * cos(a); w = .020 * sin(clip(u / l * .9 + .08, 0, 1) * pi) ** .6 + .0005; d = mn(d, mx(mx(ab(v) - w, ab(q[2]) - .0034), mx(-u, u - l)) * .7)
        return d
    return ([[-.20, -1.00, -.045], [.24, 1.06, .045]], .0066, [(hone, 6), (fushi, 6), (nawa, 5), (hane, 11), (lambda p: cap(p, (.034, -.085, 0), (.034, .085, 0), .0245), 4)], 5600, (float(f(np.array(.93))) - .012, .87))
def no_tate_do():  # 日返しの小盾：打たれて窪んだ銅板。真ん中だけ磨いてある
    def T(p): return hyp(p[1], p[2]), np.arctan2(p[2], p[1]), p[0] - .052
    def men(p): r, a, x = T(p); R = .425 + .006 * sin(a * 3) - .030 * clip(1 - ab(((a - .9 + pi) % (2 * pi)) - pi) / .13, 0, 1); z = .050 * (1 - (r / .43) ** 2) - .020 * np.exp(-((p[1] - .12) ** 2 + (p[2] + .15) ** 2) / .0040) - .016 * np.exp(-((p[1] + .19) ** 2 + (p[2] - .08) ** 2) / .0030) + .0022 * sin(r * 95) * (r > .17); return mx(ab(x - z) - .0062, r - R) * .8
    fuchi = lambda p: (lambda r, a, x: hyp(r - .418, x + .001) - .0125 - .002 * sin(a * 40))(*T(p))
    migaki = lambda p: (lambda r, a, x: mx(ab(x - .052 * (1 - (r / .43) ** 2) - .0065) - .0032, r - .150))(*T(p))
    def tetsu(p):
        d = _n(p)
        for a in (.35, 2.10, 3.70, 5.20): d = mn(d, L3(p, (.060, cos(a) * .375, sin(a) * .375)) - .0150)
        return d
    _n = nigiri(.112); nawa = lambda p: mn(curve(p, [(.058, .375 * cos(.35), .375 * sin(.35)), (.050, .405, .128), (.044, .446, .112), (.040, .470, .080), (.040, .474, .044), (.044, .455, .014), (.052, .420, .002)], .0085), 9.)
    return ([[-.03, -.46, -.46], [.14, .50, .46]], .0084, [(men, 2), (fuchi, 2), (migaki, 12), (tetsu, 1), (nawa, 5)], 6600)
def no_tate_kasa():  # 日傘の盾：畳めなくなった日傘。骨は竹、布は三枚だけ張り替えた
    n = 14
    def T(p): r = hyp(p[1], p[2]); a = np.arctan2(p[2], p[1]); return r, a, p[0] - .150 + .165 * (r / .50) ** 1.25
    def nu(p): r, a, x = T(p); s = 2 * pi / n; b = (a + s / 2) % s - s / 2; i = np.round(a / s); R = .492 - .030 * cos(b * n / 2) ** 2 * 0 - .024 * (1 - (ab(b) / (s / 2)) ** 2); yab = .055 * (i % 5 == 2) * clip(1 - ab(b) / .10, 0, 1); return mx(ab(x + .010 * (1 - (b / (s / 2)) ** 2) * clip(r / .3, 0, 1)) - .0082, r - R + yab) * .8
    def hone(p): r, a, x = T(p); s = 2 * pi / n; b = (a + s / 2) % s - s / 2; return mn(mx(hyp(r * sin(b), x - .006) - .0092, mx(r - .515, .02 - r)), hyp(r - .250, x + .015) - .0080) * .85
    def ro(p): return mn(cap(p, (.135, 0, 0), (.205, 0, 0), .026, .012), mn(cap(p, (.0, 0, 0), (.150, 0, 0), .0140), nigiri(.105)(p)))
    ito = lambda p: (lambda r, a, x: mn(hyp(r - .385, x - .0070) - .0062, hyp(r - .140, x - .0070) - .0062))(*T(p))
    return ([[-.06, -.53, -.53], [.22, .53, .53]], .0072, [(nu, 11), (hone, 3), (ro, 3), (ito, 5)], 8800)
SOUBI9 = {k: v for k, v in list(globals().items()) if k.startswith('no_') and callable(v)}
if __name__ == '__main__':
    import tsume, e as ikon; from PIL import Image
    for k in NAMES or SOUBI9:
        G9['buki'](k, *SOUBI9[k]()); f = MINE + 'w/' + k; b = open(f + '.bin', 'rb').read(); j = json.load(open(f + '.json')); q, v2 = tsume.tsumeru(b, j['v'], j['i'], False); j['v'] = v2; open(f + '.bin', 'wb').write(q); json.dump(j, open(f + '.json', 'w'))
    ikon.D = MINE; R = [(k, ikon.draw(k)) for k in NAMES or SOUBI9]; s = Image.new('RGB', (3 * 390, -(-len(R) // 3) * 200), (30, 30, 33)); [s.paste(r, (i % 3 * 390, i // 3 * 200), r) for i, (k, r) in enumerate(R)]; s.save('/home/user/w/buki.png')
    M = {f[:-5]: json.load(open(MINE + 'w/' + f)) for f in sorted(os.listdir(MINE + 'w')) if f.endswith('.json')}; open(os.path.join(HERE9, '../../js/tenkuu/no_m.js'), 'w').write('// 野の武器と盾の形の数（katachi/tenkuu_no/buki.py が書く。手で直さない）\nexport const M9 = {\n' + ''.join(f'  {k}: {json.dumps(v)},\n' for k, v in M.items()) + '};\n')
