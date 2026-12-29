# 神々の武器・盾・置き物。手は原点、柄は y、刃は +x、盾と扉の面は +z（遊び手の盾は +x）
def maki(p, y0, y1, R, r, n): a = np.arctan2(p[2], p[0]) / (2 * pi); t = (p[1] - y0) / (y1 - y0) * n - a; k = t - np.round(t); return mx(hyp(hyp(p[0], p[2]) - R, k * (y1 - y0) / n) - r, mx(y0 - p[1], p[1] - y1))
def tobira():  # 門番の盾：門の扉の片割れ
    W, H = .50, 1.18
    def soto(p): x, y, z = p; return mx(ab(x) - W, mx(-H - y, np.where(y > H - W * .9, hyp(ab(x) * .98, y - (H - W * .9)) - W * 1.0, -9)))
    def ita(p): x, y, z = p; d = mx(soto(p) + .016, ab(z) - .035); return d + .018 * (mn(ab(ab(x) - .22) - .012, 9) < 0) * (z > 0)
    def waku(p): x, y, z = p; d = mx(ab(soto(p) + .035) - .035, ab(z - .012) - .050); return mn(d, mx(soto(p) + .02, mx(mn(ab(y + .42), ab(y - .30)) - .045, ab(z - .010) - .052)))
    def byou(p):
        d = 9.
        for y in (-1.02, -.72, -.42, -.06, .30, .66):
            for x in (-.425, .425): d = mn(d, L3(p, (x, y, .055)) - .034)
        for x in (-.21, 0, .21):
            for y in (-.42, .30): d = mn(d, L3(p, (x, y, .058)) - .026)
        return d
    def wa(p): return mn(mn(tor(p, (0, -.07, .105), .135, .022, 2), ell(p, (0, .085, .075), (.055, .055, .05))), mn(cap(p, (0, .085, .06), (0, .085, .12), .024), L3(p, (0, -.205, .108)) - .032))
    def suji(p):  # 上の段：細い窓が一筋。庇が付く
        x, y, z = p; X = ab(x); return mn(box(p, (0, .640 + 0 * y, .046), (.330, .016, .030), .004), mn(box(p, (0, .565, .044), (.330, .012, .022), .004), box([X, y, z], (.330, .602, .044), (.014, .052, .022), .004)))
    return ([[-.56, -1.24, -.08], [.56, 1.30, .18]], .0125, [(ita, 7), (waku, 12), (byou, 12), (wa, 2), (suji, 12), (lambda p: mn(cap(p, (-.16, -.16, -.10), (-.16, .16, -.10), .018), mn(cap(p, (-.16, -.16, -.10), (-.16, -.19, -.03), .016), cap(p, (-.16, .16, -.10), (-.16, .19, -.03), .016))), 1)], 11000)
def kagihoko():  # 門番の得物：鍵の頭を持つ鉾
    e = lambda p: cap(p, (0, -.86, 0), (0, 1.30, 0), .021, .019)
    def atama(p):
        x, y, z = p; b = box(p, (0, 1.42, 0), (.040, .20, .034), .012); h = 9.
        for y0, l, t in ((1.30, .20, .026), (1.375, .13, .022), (1.445, .23, .028), (1.525, .16, .022)): h = mn(h, box(p, (.03 + l / 2, y0, 0), (l / 2, t, .026), .008))
        s = box(p, (.205, 1.375, 0), (.024, .105, .024), .008); return mn(b, mn(h, s))
    def tate(p): return mn(cap(p, (0, 1.60, 0), (0, 1.90, 0), .034, .003), mn(ell(p, (-.02, 1.40, 0), (.115, .075, .05)), cap(p, (-.05, 1.40, 0), (-.20, 1.40, 0), .044, .010)))
    def wa(p): return mn(mn(tor(p, (0, -.97, 0), .092, .020, 2), tor(p, (.0, -1.075, 0), .040, .012, 2)), mn(cyl(p, (0, -.86, 0), .032, .03), mn(cyl(p, (0, 1.22, 0), .034, .035), mn(cyl(p, (0, .34, 0), .030, .020), cyl(p, (0, -.36, 0), .030, .020)))))
    return ([[-.26, -1.15, -.07], [.32, 1.94, .07]], .0088, [(e, 7), (atama, 1), (tate, 0), (wa, 12), (lambda p: maki(p, -.33, .31, .024, .006, 30), 4)], 7600)
def kannuki9():  # 門の主の得物：門を閉ざしていた閂
    def bou(p): x, y, z = p; return box(p, (0, .72, 0), (.052, 1.34, .052), .012) + .008 * (ab(((y / .16) % 1) - .5) < .06)
    def tan(p):
        d = 9.
        for y, t in ((2.02, .12), (1.30, .035), (.62, .035), (.24, .030), (-.24, .030), (-.56, .09)): d = mn(d, box(p, (0, y, 0), (.074, t, .074), .014))
        for y in (1.96, 2.08):
            for a in range(4): q = rot(p, 1, a * pi / 2); d = mn(d, L3(q, (0, y, .074)) - .020)
        return d
    def saki(p): x, y, z = p; q = ab(x) + ab(z); return mx((q - .098 * clip((2.36 - y) / .24, 0, 1)) * .6, 2.12 - y)
    def tsume(p): return mn(mn(box(p, (.12, 1.66, 0), (.080, .050, .036), .010), box(p, (.185, 1.60, 0), (.024, .115, .036), .010)), mn(box(p, (-.12, 1.66, 0), (.080, .050, .036), .010), box(p, (-.185, 1.60, 0), (.024, .115, .036), .010)))
    return ([[-.24, -.70, -.12], [.24, 2.42, .12]], .0100, [(bou, 7), (tan, 12), (saki, 12), (tsume, 12), (lambda p: maki(p, -.20, .20, .060, .010, 13), 4)], 7600)
def rin():  # 祈り手の日除け：煤で黒くした薄い石に十二の骨。骨の先から、灯の籠が下がる（面の法線は z、骨の先が -z へ垂れる）
    zz = lambda r: -.20 * (r / .60) ** 2
    def ita(p): x, y, z = p; r = hyp(x, y); a = np.arctan2(x, y); e = ab(sin(a * 6)); da = ab(((a - 2.1 + pi) % (2 * pi)) - pi); return mx(ab(z - zz(r)) - .0088, r - .575 * (1 - .09 * e - .30 * clip(1 - da / .30, 0, 1))) * .8
    def f12(p): a = np.arctan2(p[0], p[1]); s = pi / 6; b = (a + s / 2) % s - s / 2; r = hyp(p[0], p[1]); return [r * sin(b), r * cos(b), p[2]]
    def hone(p): q = f12(p); return mn(mn(cap(q, (0, .03, .012), (0, .32, zz(.32) + .012), .0115, .0095), cap(q, (0, .32, zz(.32) + .012), (0, .615, zz(.615) + .010), .0095, .0060)), ell(p, (0, 0, .010), (.045, .045, .034)))
    def kago(p): q = f12(p); z0 = zz(.61) - .02; d = cap(q, (0, .61, z0 + .03), (0, .61, z0 - .05), .0075); r = hyp(q[0], q[1] - .61); return mn(d, mn(mx(r - .032 + .3 * clip(q[2] - z0 + .06, 0, 1), ab(q[2] - z0 + .052) - .007), mn(mx(r - .028, ab(q[2] - z0 + .118) - .006), mx(ab(r - .025) - .003, mx(ab(q[2] - z0 + .085) - .032, .0045 - ab(q[0]) * 1.) * 1.))))
    return ([[-.67, -.67, -.36], [.67, .67, .06]], .0088, [(ita, 1), (hone, 7), (kago, 1)], 9000)

def nagayumi():  # 射手の弓：床に立てて引く。弦の掛かりは (0, ±.985, -.215)
    t = np.linspace(-1, 1, 25); z = .075 - .29 * ab(t) ** 2.2 + .035 * (ab(t) > .93) * (ab(t) - .93) * 14; L9 = np.stack([0 * t, t * 1.0, z], -1); r = .020 - .011 * ab(t) ** 1.5
    def yumi(p): return curve([p[0] * 1.35, p[1], p[2]], L9 * [1.35, 1, 1], r)
    def tuka(p): return mn(cap(p, (0, -.10, .072), (0, .10, .072), .027), 9.)
    def kazari(p):
        d = 9.
        for s in (1, -1):
            for a in (.30, .62, .88): zz = .075 - .29 * a ** 2.2; d = mn(d, ell(rot(p, 0, s * .9 * a, (0, s * a, zz)), (0, s * a, zz), (.027, .012, .024)))
            y0 = s * .40; d = mn(d, curve(p, [(0, s * .16, .075), (0, s * .24, .150), (0, s * .37, .175), (0, s * .50, .120)], [.013, .011, .008, .002])); d = mn(d, curve(p, [(0, s * 1.0, -.205), (0, s * 1.06, -.200), (0, s * 1.09, -.165)], [.011, .009, .002]))
        return d
    return ([[-.05, -1.13, -.27], [.05, 1.13, .21]], .0078, [(yumi, 7), (kazari, 12), (tuka, 4)], 5200)
def nagaya():  # 長い矢
    def e(p): return cap(p, (0, 0, 0), (0, 1.20, 0), .0085)
    def yajiri(p): x, y, z = p; w = clip((1.40 - y) / .20, 0, 1); return mx(mx(ab(x) - .034 * w, ab(z) - .009 * w), 1.18 - y) * .8
    def ha(p): a = np.arctan2(p[0], p[2]); s = 2 * pi / 3; b = (a + s / 2) % s - s / 2; r = hyp(p[0], p[2]); return mx(mx(ab(r * sin(b)) - .0042, r * cos(b) - .046), ab(p[1] - .13) - .10 + .5 * r)
    return ([[-.06, -.02, -.06], [.06, 1.42, .06]], .0070, [(e, 6), (yajiri, 12), (ha, 7)], 2200)
def rinto():  # 舞い手の輪刀：内に握り。外の縁が研いである
    def wa(p): r = hyp(p[0], p[1] - .155); return mx(ab(p[2]) - .015 * clip((.292 - r) / .045, 0, 1) - .0006, ab(r - .262) - .030) * .7
    def uti(p): return mn(tor(p, (0, .155, 0), .230, .010, 2), 9.)
    def nig(p): return mn(cap(p, (-.165, 0, 0), (.165, 0, 0), .0145), 9.)
    def eda(p):
        d = mn(cap(p, (.150, 0, 0), (.178, .004, 0), .015), cap(p, (-.150, 0, 0), (-.178, .004, 0), .015))
        for a in (.0, 1.05, -1.05): d = mn(d, cap(p, (sin(a) * .29, .155 + cos(a) * .29, 0), (sin(a + .10) * .375, .155 + cos(a + .10) * .375, 0), .018, .001))
        return d
    return ([[-.40, -.16, -.03], [.40, .60, .03]], .0072, [(wa, 48), (uti, 12), (eda, 12), (nig, 4)], 4200)
def maisuso():  # 舞い手の裾：回ると開く。真ん中が軸（遊びの側で横に広げて回す）
    def suso9(p):
        x, y, z = p; a = np.arctan2(x, z); r = hyp(x, z); h = clip(-y / .62, 0, 1); R = .150 + .40 * h ** .85; n = 14; hd = .034 * h * sin(a * n); ys = -.62 + .045 * ab(sin(a * n * .5)); return mx(mx(ab(r - R - hd) - .0115, y - .0), ys - y) * .62
    def heri(p): a = np.arctan2(p[0], p[2]); r = hyp(p[0], p[2]); n = 14; h = clip(-p[1] / .62, 0, 1); return mx(ab(r - .550 - .034 * sin(a * n)) - .014, ab(p[1] + .600 - .045 * ab(sin(a * n * .5))) - .014) * .7
    return ([[-.62, -.66, -.62], [.62, .03, .62]], .0125, [(suso9, 7), (heri, 12), (lambda p: tor(p, (0, -.008, 0), .158, .014, 1), 12)], 11000)
def _hane(p, o, a, L, w, t=.0050):  # 一枚の羽：根もと o、向き a（y から x へ）、長さ L
    q = [p[0] - o[0], p[1] - o[1]]; u, v_ = q[0] * sin(a) + q[1] * cos(a), q[0] * cos(a) - q[1] * sin(a); k = clip(u / L, 0, 1); W = w * (.55 + .45 * sin(clip(k * 1.35, 0, 1) * pi * .5)) * np.sqrt(clip((1 - k) / .16, 0, 1)) ; return mx(mx(ab(v_ + .02 * k * k * L) - W, mx(-u, u - L)), ab(p[2] - o[2] - .03 * (v_ / w) ** 2 * .3) - t * (1 + 1.6 * clip(1 - ab(v_) / .007, 0, 1))) * .75
def tsubasa_a():  # 翼の内：肩から肘。二段の羽
    P = [((.05 + .115 * i, -.01, .016 * (i % 2)), pi + .10 - .020 * i, .50 + .024 * i, .074) for i in range(6)]; Q9 = [((.05 + .115 * i, .02, .036 + .014 * (i % 2)), pi + .10 - .020 * i, .22, .070) for i in range(6)]
    f = lambda L9: (lambda p: __import__('functools').reduce(mn, [_hane(p, *q) for q in L9])); hone9 = lambda p: curve(p, [(0, 0, .02), (.25, .055, .035), (.55, .050, .030), (.74, .010, .020)], [.040, .036, .030, .032])
    return ([[-.06, -.68, -.03], [.84, .12, .10]], .0095, [(f(P), 7), (f(Q9), 7), (hone9, 12)], 7600)
def tsubasa_b():  # 翼の外：肘から先。長い羽が扇に開く
    P = [((.03 + .080 * i, -.012 * i, .014 * (i % 2)), pi - .02 - .300 * i, .60 + .100 * i - .0064 * i * i, .072) for i in range(6)]; Q9 = [((.02 + .084 * i, .015 - .006 * i, .034 + .012 * (i % 2)), pi - .02 - .270 * i, .25, .066) for i in range(6)]
    f = lambda L9: (lambda p: __import__('functools').reduce(mn, [_hane(p, *q) for q in L9])); hone9 = lambda p: curve(p, [(0, 0, .02), (.18, .035, .032), (.40, .000, .026), (.50, -.06, .016)], [.033, .029, .020, .006])
    return ([[-.06, -.86, -.03], [1.36, .12, .10]], .0105, [(f(P), 7), (f(Q9), 7), (hone9, 12)], 8200)
def tenso():  # 翼の者の槍：細い穂と、羽の根もと
    e = lambda p: cap(p, (0, -.92, 0), (0, 1.28, 0), .0165, .015)
    def ho(p): x, y, z = p; k = clip((y - 1.30) / .56, 0, 1); w = .046 * sin(clip(k * .93 + .07, 0, 1) * pi) ** .75 + .001; return mx(mx(ab(x) - w, ab(z) - .013 * clip(1 - ab(x) / w, 0, 1) - .0008), ab(y - 1.58) - .29) * .7
    def kaz(p):
        d = mn(cap(p, (0, 1.24, 0), (0, 1.33, 0), .026, .018), mn(cap(p, (0, -.92, 0), (0, -1.02, 0), .024, .004), cyl(p, (0, .24, 0), .023, .012)))
        for s in (1, -1):
            for i in range(3): d = mn(d, curve([p[0], p[1], p[2] * 1.8], [(s * .015, 1.27 - .03 * i, 0), (s * (.075 + .02 * i), 1.30 - .035 * i, 0), (s * (.135 + .025 * i), 1.40 - .05 * i, 0)], [.014, .011, .001]))
        return d
    return ([[-.24, -1.05, -.05], [.24, 1.90, .05]], .0078, [(e, 7), (ho, 48), (kaz, 12), (lambda p: maki(p, -.20, .20, .018, .005, 24), 4)], 5200)
def oreba():  # 石像の得物：折れた柱
    def h(p): x, y, z = p; a = np.arctan2(x, z); r = hyp(x, z); R = .092 - .012 * clip((y + .3) / 1.6, 0, 1); d = r - R + .0085 * ab(cos(a * 8)) ** 3; ue = y - 1.22 - .05 * sin(x * 30) - .06 * ns(x * 14, 3., z * 14); return mx(mx(d, ue), -.34 - y) * .8 + .002 * (ns(x * 40, y * 40, z * 40) - .5)
    def dai(p): return mn(tor(p, (0, -.35, 0), .088, .030, 1), mn(cyl(p, (0, -.35, 0), .092, .030), box(p, (0, -.42, 0), (.125, .035, .125), .008)))
    return ([[-.14, -.47, -.14], [.14, 1.34, .14]], .0098, [(h, 7), (dai, 7)], 5200)
def kyochuu():  # 巨人の得物：金の輪の嵌まる柱
    def h(p): x, y, z = p; a = np.arctan2(x, z); r = hyp(x, z); R = .062 + .060 * clip((y + .4) / 1.7, 0, 1); return mx(mx(r - R + .008 * ab(cos(a * 7)) ** 3, y - 1.42), -.55 - y) * .85
    def wa(p):
        d = 9.
        for y in (-.50, -.14, .16, .56, .98, 1.38): R = .066 + .060 * clip((y + .4) / 1.7, 0, 1); d = mn(d, cyl(p, (0, y, 0), R + .010, .024))
        return d
    def kashira(p): return mn(box(p, (0, 1.50, 0), (.185, .045, .185), .010), mx(hyp(p[0], p[2]) - .125 - .09 * clip((p[1] - 1.40) / .08, 0, 1), ab(p[1] - 1.435) - .035))
    return ([[-.21, -.58, -.21], [.21, 1.58, .21]], .0115, [(h, 7), (kashira, 7), (wa, 12)], 6000)
def tategami():  # 番獣の鬣：日の輪に並ぶ刃。真ん中が首、前が +z
    def ha9(n, R0, L, w, z0, off):
        def f(p): a = np.arctan2(p[0], p[1]) + off; s = 2 * pi / n; b = (a + s / 2) % s - s / 2; r = hyp(p[0], p[1]); q9 = np.floor((a + s / 2) / s) % n; h9 = (sin(q9 * 12.9898 + w * 977) * 43758.5453) % 1; L9 = L * np.where(h9 < .14, .30, .62 + .85 * h9) * (1 + .28 * clip(p[1] / np.maximum(r, .05), -1, 1)); z9 = .75 + .55 * ((h9 * 7) % 1); u, v_ = r * cos(b) - R0, r * sin(b); k = clip(u / L9, 0, 1); W = w * (.5 + .5 * sin(clip(k * 1.5, 0, 1) * pi * .5)) * clip((1 - k) / .42, 0, 1) ** .7; return mx(mx(ab(v_) - W, mx(-u, u - L9)), ab(p[2] - z0 + z9 * u + .5 * u * u) - .006 - .009 * clip(1 - ab(v_) / (w * .5), 0, 1)) * .7
        return f
    return ([[-.50, -.50, -.50], [.50, .54, .10]], .0098, [(ha9(15, .125, .235, .038, .02, 0.), 7), (ha9(15, .125, .175, .034, .05, .209), 12), (lambda p: tor(p, (0, 0, .045), .128, .017, 2), 12)], 7600)

def nichirin():  # 聖女の背の日輪：黒い円盤と、金の縁の炎。面は +z
    def ban(p): return mx(hyp(p[0], p[1]) - .420, ab(p[2]) - .012 - .020 * clip(1 - hyp(p[0], p[1]) / .42, 0, 1) ** .5)
    def fuchi(p): return tor(p, (0, 0, 0), .425, .016, 2)
    def honoo(p):
        a = np.arctan2(p[0], p[1]); n = 24; s = 2 * pi / n; i = np.round(a / s); b = a - i * s; r = hyp(p[0], p[1]); L = np.where(i % 2 == 0, .185, .115); u = (r - .43) / L; w = .030 * clip(1 - u, 0, 1) ** .8; return mx(mx(ab(r * sin(b) - .018 * sin(u * 5) * (i % 2 == 0)) - w, ab(p[2]) - .008), mx(.42 - r, u - 1)) * .7
    return ([[-.64, -.64, -.05], [.64, .64, .05]], .0088, [(ban, 8), (fuchi, 12), (honoo, 12)], 8000)
def mikaduki():  # 聖女の得物：三日月の長柄
    e = lambda p: cap(p, (0, -1.02, 0), (0, 1.26, 0), .0170, .0155)
    def tsuki(p): x, y, z = p; r = hyp(x - .02, y - 1.52); r2 = hyp(x + .115, y - 1.52); d = mx(r - .300, -(r2 - .275)); return mx(d, ab(z) - .013 * clip(-d / .035, 0, 1) - .0008) * .7
    def kaz(p): return mn(mn(cap(p, (0, 1.22, 0), (0, 1.34, 0), .027, .020), curve(p, [(0, 1.28, 0), (.08, 1.34, 0), (.16, 1.42, 0), (.235, 1.50, 0)], [.020, .017, .016, .020])), mn(mn(cyl(p, (0, .30, 0), .025, .014), cyl(p, (0, -.40, 0), .025, .014)), mn(tor(p, (0, -1.09, 0), .058, .011, 2), 9.)))
    return ([[-.32, -1.18, -.05], [.36, 1.86, .05]], .0082, [(e, 7), (tsuki, 48), (kaz, 12), (lambda p: maki(p, -.36, .26, .0185, .005, 34), 4)], 5600)
def _te(yubi, oya, kou=(.185, .056, .205)):  # 石の手：甲は +y、指は +z、親指は +x。yubi は指ごとの節の曲がり
    def f(p):
        d = box(p, (0, 0, -.05), kou, .060); d = sm(d, ell(p, (.09, -.03, -.12), (.12, .075, .15)), .05); d = sm(d, cap(p, (0, .01, -.24), (0, .03, -.62), .108, .125), .07); d = mx(d, -(p[2] + .43 + .26 * (ns(p[0] * 13 + 2, p[1] * 13, 0 * p[2]) - .5) + .55 * p[0])); d = mx(d, -cap(p, (0, .03, -.33), (0, .03, -.80), .060, .086))  # 手首の先は、像から折れた割れ口
        for i, q in enumerate(yubi):
            x = .150 - .100 * i; L = (.215, .245, .232, .185)[i]; pos = np.array([x, .012, .14 + .012 * (1 - ab(i - 1.2))]); an = 0; r = .043 - .004 * (i == 3)
            for j, b_ in enumerate(q): an += b_; d = sm(d, ell(p, tuple(pos + np.array([0, .018, 0])), (r * 1.16, r * .92, r * 1.10)), .020); n_ = pos + np.array([(x * .16) * (1 - j * .4) * .3, -sin(an), cos(an)]) * L * (1, .66, .50)[j]; d = sm(d, cap(p, pos, n_, r, r * .84), .012); u_ = (n_ - pos) / np.linalg.norm(n_ - pos); pos = n_; r *= .86
            d = mn(d, curve(p, [tuple(pos - u_ * .035 + [0, r * .55, 0]), tuple(pos + u_ * .030 + [0, r * .45, 0]), tuple(pos + u_ * .085 - [0, r * .15, 0])], [r * .62, r * .46, .004]))
        pos = np.array([.195, -.02, -.08])
        for j, (dx, dy, dz) in enumerate(oya): n_ = pos + np.array([dx, dy, dz]); d = sm(d, cap(p, pos, n_, .056 - .012 * j, .044 - .010 * j), .025); u_ = (n_ - pos) / np.linalg.norm(n_ - pos); pos = n_
        n_ = pos + u_ * .085; d = sm(d, ell(p, tuple(pos), (.040, .036, .040)), .015); d = sm(d, cap(p, pos, n_, .034, .026), .012); d = mn(d, curve(p, [tuple(n_ - u_ * .03 + [0, .014, 0]), tuple(n_ + u_ * .03 + [0, .012, 0]), tuple(n_ + u_ * .085 - [0, .004, 0])], [.020, .015, .003]))
        suji = .010 * np.exp(-((((p[0] + .20) / .10) % 1 - .5) / .16) ** 2) * clip((p[1] - .02) / .04, 0, 1) * clip((.16 - p[2]) / .08, 0, 1); return d - suji + .006 * (ns(p[0] * 22, p[1] * 22, p[2] * 22) - .5) + .012 * (ns(p[0] * 5 + 3, p[1] * 5, p[2] * 5) > .74)
    return ([[-.36, -.44, -.60], [.52, .20, .74]], .0150, [(f, 7)], 6000)
def te_hira(): return _te([(.10, .12, .10)] * 4, [(.09, -.02, .10), (.05, -.01, .11)])
def te_kobushi(): return _te([(1.35, 1.45, 1.0)] * 4, [(.03, -.08, .12), (-.13, -.05, .07)])
def te_yubi(): return _te([(.02, .05, .05), (1.4, 1.45, 1.0), (1.4, 1.45, 1.0), (1.4, 1.45, 1.0)], [(.01, -.09, .11), (-.13, -.03, .06)])
def kouhai9():  # 神の光背：細い輪を重ね、外へ開く筋。面は +z
    def wa(p): return mn(mn(tor(p, (0, 0, 0), .46, .012, 2), tor(p, (0, 0, .02), .62, .008, 2)), mn(tor(p, (0, 0, .04), .80, .010, 2), tor(p, (0, 0, 0), .30, .007, 2)))
    def suji(p):
        a = np.arctan2(p[0], p[1]); n = 48; s = 2 * pi / n; i = np.round(a / s); b = a - i * s; r = hyp(p[0], p[1]); R1 = np.where(i % 4 == 0, 1.02, np.where(i % 2 == 0, .80, .62)); return mx(hyp(r * sin(b), p[2] - .05 * (r - .46)) - .0062 * clip((R1 + .03 - r) / .2, .25, 1), mx(.30 - r, r - R1))
    def tama9(p): a = np.arctan2(p[0], p[1]); n = 12; s = 2 * pi / n; i = np.round(a / s); b = a - i * s; r = hyp(p[0], p[1]); return np.sqrt((r * sin(b)) ** 2 + (r * cos(b) - 1.03) ** 2 + (p[2] - .03) ** 2) - .022
    return ([[-1.08, -1.08, -.04], [1.08, 1.08, .09]], .0105, [(wa, 12), (suji, 12), (tama9, 7)], 12000)
def kamitsurugi():  # 神の剣：刃の中が光の筋で抜けている
    def ha(p): x, y, z = p; w = .066 * clip((1.98 - y) / .30, 0, 1) ** .7; d = mx(ab(x) - w, ab(z) - .013 * clip((w - ab(x)) / .035, 0, 1) - .0008); return mx(mx(d, .10 - y), -box(p, (0, .92, 0), (.0085, .66, .05), .004)) * .75
    def tuka(p): return mn(cap(p, (0, -.24, 0), (0, .08, 0), .017), 9.)
    def tuba(p):
        d = mn(L3(p, (0, -.27, 0)) - .034, box(p, (0, .095, 0), (.045, .030, .026), .010))
        for s in (1, -1): d = mn(d, curve(p, [(s * .03, .095, 0), (s * .13, .110, 0), (s * .21, .165, 0), (s * .235, .240, 0)], [.022, .017, .013, .003]))
        return d
    return ([[-.27, -.33, -.05], [.27, 2.02, .05]], .0076, [(ha, 48), (tuka, 4), (tuba, 12), (lambda p: box(p, (0, .92, 0), (.0060, .655, .004), .002), 15)], 5200)
def shirotsurugi():  # 中に居た者の剣：飾りのない一振り
    def ha(p): x, y, z = p; w = .027 * clip((1.14 - y) / .14, 0, 1) ** .6 * (1 - .12 * y); return mx(mx(ab(x) - w, ab(z) - .0078 * clip((w - ab(x)) / .020, 0, 1) - .0006), .05 - y) * .75
    def tuba(p): return mn(box(p, (0, .045, 0), (.092, .012, .014), .006), mn(ell(p, (0, -.215, 0), (.024, .017, .020)), cyl(p, (0, -.19, 0), .015, .006)))
    return ([[-.12, -.25, -.04], [.12, 1.17, .04]], .0062, [(ha, 48), (tuba, 12), (lambda p: cap(p, (0, -.19, 0), (0, .04, 0), .0135), 4), (lambda p: maki(p, -.17, .02, .0135, .0042, 13), 11)], 4200)
BUKI = {'tobira': tobira, 'kagihoko': kagihoko, 'kannuki9': kannuki9, 'rin': rin, 'nagayumi': nagayumi, 'nagaya': nagaya, 'rinto': rinto, 'maisuso': maisuso, 'tsubasa_a': tsubasa_a, 'tsubasa_b': tsubasa_b, 'tenso': tenso, 'oreba': oreba, 'kyochuu': kyochuu, 'tategami': tategami, 'nichirin': nichirin, 'mikaduki': mikaduki, 'te_hira': te_hira, 'te_kobushi': te_kobushi, 'te_yubi': te_yubi, 'kouhai9': kouhai9, 'kamitsurugi': kamitsurugi, 'shirotsurugi': shirotsurugi}
