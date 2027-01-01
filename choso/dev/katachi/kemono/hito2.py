"""人の敵の着る物の作り直し（docs/83 §人）： CHOSO_BEASTS=<作業場> CHOSO_HERO=<人体> python3 hito2.py <出す所> 名前… [--draft]
 彫る道具は choso/tools/beasts。骨の名前・位置・数、三角の上限、絵の大きさ（1024）は元のまま。元の彫りの文を一部だけ差し替えて使う（差し替える文が見つからなければ止まる）"""
import sys, os, inspect
H_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H_ + '/../../../tools/beasts')
import core, human, people, people1
from people import *
F3 = people1.F3
def kae(fn, *R):
    s = inspect.getsource(fn)
    for a, b in R:
        assert s.count(a) == 1, (fn.__name__, s.count(a), a[:60]); s = s.replace(a, b)
    d = dict(vars(people1)); d.update(vars(sys.modules[fn.__module__])); d.update(globals()); exec(s, d); return d[fn.__name__]
def shiwa(al, an, z):
    """股引の皺：揃った輪にしない。膝の近くと裾だけに斜めの皺を寄せ、間は縦の弛み"""
    k = np.exp(-((al + .01) / .075) ** 2) + .8 * ss(.10, .24, al); e = np.sin(al * 96 + 2.4 * np.sin(an + .8) + 3 * noise(z, 6)); return (.0052 * np.sign(e) * np.abs(e) ** 1.4) * k * ss(-.25, .25, noise(z, 9) + .2 * np.cos(an + 2.4)) + .0060 * np.sin(an * 3 + al * 7 + 2 * noise(z, 3)) + .0045 * np.sin(an * 7 - al * 16) + .003 * noise(z, 18)
def mino(g, nm, mat, bones, wa, su, n=44, seed=0, w=.026, uchi=True, k=.004, usui=.34, nami=.05):
    """腰蓑・肩蓑：上の輪 wa=(中心, 横, 前後) から下の輪 su へ、先の細る束を一本ずつ垂らす。uchi は透けないための内張り"""
    R = np.random.default_rng(seed); p = g.part(nm, mat, bones); (c0, x0, z0), (c1, x1, z1) = wa, su; c0, c1 = A(*c0), A(*c1); H = c0[1] - c1[1]
    if uchi:
        def f(q): t = np.clip((c0[1] - q[1]) / H, 0, 1); cx, cz = c0[0] + (c1[0] - c0[0]) * t, c0[2] + (c1[2] - c0[2]) * t; b = t ** .8; rx_, rz_ = x0 + (x1 - x0) * b, z0 + (z1 - z0) * b; e = (L((q[0] - cx) / rx_, (q[2] - cz) / rz_) - 1) * np.minimum(rx_, rz_); return np.maximum(np.abs(e + .012) - .0062, np.maximum(q[1] - c0[1], c1[1] + H * .22 + .02 * np.sin(np.arctan2(q[0] - cx, q[2] - cz) * 19) - q[1])) * .8
        g.add(p, f, A(c1[0] - x1 - .05, c1[1], min(c0[2] - z0, c1[2] - z1) - .05), A(c1[0] + x1 + .05, c0[1] + .02, max(c0[2] + z0, c1[2] + z1) + .05))
    for i in range(n):
        a = (i + R.uniform(-.3, .3)) / n * 2 * pi; an = a + R.normal(0, nami); ou = nrm(A(np.sin(a), .25, np.cos(a))); ln = R.uniform(.80, 1.10); r = lambda t, a_, e=0.: c0 + (c1 - c0) * t + A(np.sin(a_) * (x0 + (x1 - x0) * t ** .8 + e), 0, np.cos(a_) * (z0 + (z1 - z0) * t ** .8 + e))
        e_ = R.uniform(0, .014); Q = np.array([r(0, a, .002), r(.28 * ln, a, e_ + .006), r(.62 * ln, (a + an) / 2, e_ + .004), r(.88 * ln, an, e_), r(ln, an + R.normal(0, .02), e_ - .006)]); w_ = w * R.uniform(.7, 1.2)
        g.add(p, lambda q: path(q, Q, np.array([.55, 1., 1.05, .75, .12]) * w_, .003, usui, tuple(ou)) + .0016 * np.sin(np.arctan2(q[0], q[2] - c0[2]) * 260), *bb(*Q, r=w_ * 1.5), k=k)
    return p
# ==== 投網打ち：裸の腰と脚を、藁の腰蓑と、膝下までの股引で覆う。頭は頬かむり。腰の後ろに、縄で吊った浮き玉
def netter():
    return kae(people1.netter,
        ("s.shirt('cloth_a', y0=s.Jn['spine'][1] - .06); s.sleeves(end=-.42, wide=.03)", "momohiki(s); s.shirt('cloth_a', amp=1.5); s.sleeves(end=-.30, wide=.045); koshimino(s)"),
        ("s.flap('bk', -1, 0, .13, .26, mat='cloth_b'); s.g.add(s.g.part('loin', 'cloth_b', ['hips']), lambda q: ell(q, s.Jn['hips'] + A(0, -.02, 0), (.185, .13, .155)), *bb(s.Jn['hips'], r=.24), k=.01)", "s.flap('bk', -1, 0, .13, .26, mat='cloth_b'); ukidama(s)"),
        ("s.hair(line=.01, bun=True); s.band(1.632, .020, 'cloth_c'); s.wraps(('AR', 'GL'), 'cloth_c', .30, .85)", "bikukaburi(s); s.wraps(('AR', 'AL'), 'cloth_c', .20, .88); s.wraps(('GL', 'GR'), 'cloth_c', .60, .93)"),
        ("cloth_b=(.135, .120, .095)", "cloth_b=(.040, .031, .024)"),
        ("cloth_a=(.060, .082, .098)", "cloth_a=(.066, .077, .084)"),
        ("col=dict(net=(.165, .140, .100))", "col=dict(net=(.165, .140, .100), straw=(.215, .165, .090), clay=(.060, .105, .085))"),
        ("t.lay(t.m('lead')", "oku = np.maximum(t.m(SKIN, HAIR) * ss(1.42, 1.46, t.P[:, 1]), t.m('kuu')); t.lay(oku, (.0025, .0025, .003), 1., 0); t.lay(t.m('uki'), np.array([.185, .135, .085]) * (1 + .7 * n1[:, None]) * (1 - .5 * ss(.1, .4, n2))[:, None], .86, 0); t.lay(t.m('koshi1', 'koshi2') * ss(-.05, .3, n1) * .55, (.060, .048, .030), .9); t.lay(t.m('lead')"),
        ("26000, 1536", "25990, 2048"))()
def momohiki(s):
    """継ぎの当たった太い股引：膝の下まで。横の皺は膝の裏と裾へ寄り、裾はほつれる"""
    for n in 'LR':
        lg, FF, q, nm = s.LG[n]; a, b, c = A(*q['a']), A(*q['b']), A(*q['c']); u = nrm(c - b); Ln = np.linalg.norm(c - b); p = lg.part('trous' + n, 'cloth_b', [nm + 'a', nm + 'b']); al = lambda z: sum((z[i] - b[i]) * u[i] for i in range(3)); an = lambda z: np.arctan2(z[0] - b[0], z[2] - b[2])
        shell(lg, p, FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda z: .024 + .016 * ss(-.05, .20, al(z)) + shiwa(al(z), an(z), z), .0066, lambda z: al(z) - Ln * .56 + .030 * np.sin(an(z) * 7 + 2 * np.sin(an(z) * 3)), .003)
    g = s.g; p = g.part('trousT', 'cloth_b', ['hips', 'G0La', 'G0Ra']); hy = s.Jn['hips'][1]; shell(g, p, s.skin(), g.lo, g.lo + g.h * (g.n - 1), lambda z: .018 + .006 * np.sin(z[1] * 40 + z[0] * 30), .0065, lambda z: np.maximum(z[1] - hy - .10, hy - .16 - z[1]), .004)
def bikukaburi(s):
    """竹の魚籠を頭から被る：平たい底が上、胴が張り、首で締まって口の縁が肩の上で開く。前は割れて、奥は空。
    被り物が布だと、縞＝病者・ターバン、無地＝ヒジャブ、裂いた裾＝おかっぱ。黒い網だと、縮れ髪の黒い顔に見えた（どれも不可）"""
    g0 = s.g; h0, u = s.hu(); H = ['head']; g0.add(g0.part('kuu', 'charwood', H), lambda q: (lambda z: ell(z, A(0, -.010, -.008), (.096, .124, .112)))(s.hl(q)), *bb(h0, r=.26), k=.0)
    g = g0.sub(h0 + A(0, .20, 0), h0 - A(0, .26, 0), h0 + A(0, .05, -.45), r=.24, h=.0054); g.dens = 1.2; p = g.part('biku', 'basket', H); rb = np.random.default_rng(5); wp = lambda x, y, z: h0 + (u[0] * x + u[1] * y + u[2] * z) * s.k
    # 筌：口が肩の上へ漏斗に広がり、尻は後ろへ寝て、竹の先を束ねて結ぶ（首で窄まる籠は、袋を被せられた捕虜に見えた。真上へは尖らせない）
    J9 = np.array([[-.175, .010], [-.060, .006], [.055, .000], [.082, -.090], [.062, -.205], [.016, -.320]]); R9 = [.214, .156, .146, .120, .076, .030]; S9 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(J9, axis=0), axis=1))]
    def jiku(z):
        D, Sx, An = np.full(np.shape(z[0]), 9.), np.zeros(np.shape(z[0])), np.zeros(np.shape(z[0]))
        for k in range(5):
            d = J9[k + 1] - J9[k]; ln = np.linalg.norm(d); d = d / ln; v1, v2 = z[1] - J9[k][0], z[2] - J9[k][1]; t = v1 * d[0] + v2 * d[1]; tc = np.clip(t, 0 if k else -.2, ln); n_ = -v1 * d[1] + v2 * d[0]; a_ = t - tc; e = np.sqrt(z[0] ** 2 + (n_ / 1.06) ** 2 + a_ ** 2) - np.interp(S9[k] + tc, S9, R9); m = e < D; D, Sx, An = np.where(m, e, D), np.where(m, S9[k] + tc, Sx), np.where(m, np.arctan2(z[0], n_), An)
        return D, Sx, An
    def f(q):
        z = s.hl(q); e, sx, a = jiku(z); y = sx - .185; n = 15; yk = sx / .0155; gy = np.where(np.floor(yk) % 2 > 0, 1., -1.); ami = .0052 * gy * np.cos(a * n) + .0036 * np.cos(2 * pi * yk) + .005 * np.sin(a * 3 + 1)
        kabe = np.maximum(np.maximum(np.abs(e - ami) - .0066, -sx), sx - S9[-1]); fuchi = L(e - .002, sx - .004) - .0115
        kiba = np.abs((a * 3.6 + .3) - np.floor(a * 3.6 + .3) - .5) * 2   # 縦の竹が折れ残って、上下に牙のように並ぶ
        ue = .052 - .050 * kiba ** .7 * (.7 + .3 * np.sin(a * 5)) - .050 * np.abs(a) ** 2; sita = -.104 + .046 * (1 - kiba) ** .7 + .060 * np.abs(a) ** 2; ware = np.maximum(np.maximum(y - ue, sita - y), (np.abs(a) - .98) * .12)
        return np.maximum(np.minimum(kabe, fuchi), -ware) * .7
    g.add(p, f, g.lo, g.lo + g.h * (g.n - 1), k=.0)
    for i in range(13): a = i / 13 * 2 * pi; o = wp(np.sin(a) * .026, .016 + np.cos(a) * .024, -.300); e = wp(np.sin(a) * rb.uniform(.045, .085), -.035 + np.cos(a) * rb.uniform(.04, .075), -.300 - rb.uniform(.07, .13)); g.add(p, lambda q: path(q, [o, (o + e) / 2 + u[2] * .004, e], [.0075, .0070, .0035]), *bb(o, e, r=.02))
    ax = nrm(-u[1] * .36 - u[2]); [rope(g, g.part('kukuri', ROPE, H), ringpts(wp(0, .022 - .005 * j, -.283 - .014 * j), ax, .034, 14), .0085, 60) for j in range(3)]
    for x, y, z9, ln in ((.150, -.02, -.02, .055), (.158, -.05, .035, .045), (-.150, .0, -.05, .050)):   # 目に挟んだ小魚の干物
        c = wp(x + .012 * np.sign(x), y - ln, z9); g.add(g.part('hoshi', 'paper', H), lambda q: (lambda z: np.minimum(ell(z, A(0, 0, 0), (.0065, ln * .72, .013)), ell(z, A(0, -ln * .85, 0), (.004, .012, .014))))([sum((q[i] - c[i]) * w[i] for i in range(3)) for w in u]), *bb(c, r=.08))
def ashizura(s):
    """葦の顔：頭頂で括った葦が、顔の前まで垂れる。割れ目の奥は空。菅笠と黒い顔は、二人とも、聞かれる前に『ベトナム戦争の映画の農民』と言った"""
    g0 = s.g; h0, u = s.hu(); R = np.random.default_rng(17); H = ['head']; g0.add(g0.part('kuu', 'charwood', H), lambda q: (lambda z: ell(z, A(0, .005, .008), (.100, .142, .128)))(s.hl(q)), *bb(h0, r=.22), k=.0)
    g = g0.sub(h0 + A(0, .30, 0), h0 - A(0, .32, 0), r=.30, h=.0062); g.dens = 1.2; p = g.part('kao', 'reed', H); wp = lambda x, y, z: h0 + (u[0] * x + u[1] * y + u[2] * z) * s.k
    for i in range(62):
        a = (i + R.uniform(-.35, .35)) / 62 * 2 * pi; a = (a + pi) % (2 * pi) - pi; mae = np.cos(a) > .2; a += .16 * np.sign(a) * np.exp(-(a / .30) ** 2); ln = R.uniform(.19, .31) if mae else R.uniform(.24, .33); w = R.uniform(.013, .022); f = lambda r0, y, d=0.: wp(np.sin(a + d) * r0, y, np.cos(a + d) * r0 * 1.14 + .004)
        Q = [f(.022, .168), f(.088, .128), f(.122 + R.uniform(0, .010), .040), f(.136 + R.uniform(0, .014), -.060, R.normal(0, .05)), f(.150 + R.uniform(0, .035), .05 - ln, R.normal(0, .10))]; ou = tuple(u[0] * np.sin(a) + u[2] * np.cos(a)); g.add(p, lambda q: path(q, Q, np.array([.7, 1., 1.05, .9, .25]) * w, .003, .34, ou), *bb(*Q, r=.03), k=.003)
    for i in range(17): a = R.uniform(0, 2 * pi); o = wp(0, .150, .004); e = wp(np.sin(a) * R.uniform(.03, .11), R.uniform(.23, .30), np.cos(a) * R.uniform(.03, .11) - .03); g.add(p, lambda q: path(q, [o, (o + e) / 2 + u[1] * .02, e], [.010, .009, .003]), *bb(o, e, r=.03))
    rope(g, g.part('kukuri', ROPE, H), ringpts(wp(0, .158, .004), u[1], .034, 14), .0100, 60)
def hoikamuri(s, mat='cloth_c', hige=True):
    """頬かむり：頭の後ろへ余りが垂れ、額と頬に折り返しの縁、顎で結ぶ。顔は開き、髭と前髪が見える"""
    s.hair(line=.0, bun=False); g = s.g; p = g.part('hoika', mat, ['head', 'neck']); h0, u = s.hu(); n0 = s.Jn['neck']
    kao = lambda z: (np.sqrt((z[0] / .066) ** 2 + ((z[1] + .022) / .082) ** 2) - 1) * .066 # 顔の窓からの隔たり
    m = lambda q: (lambda z: np.where(z[2] > .012, .004 - kao(z), -.01))(s.hl(q)); hd = lambda q: (lambda z: .017 + .009 * np.sin(z[1] * 62 + 5 * z[2] * 9 + 2.4 * np.sin(z[0] * 30)) * ss(.03, -.03, z[2]) + .004 * np.sin(z[1] * 130 - z[2] * 90) + .010 * np.exp(-(np.where(z[2] > .012, kao(z), 1.) / .013) ** 2) + .004 * noise(q, 15))(s.hl(q))
    shell(g, p, s.F, h0 - .36, h0 + .26, hd, .0066, lambda q: np.maximum(m(q), n0[1] - .035 + .018 * np.sin(np.arctan2(q[0], q[2]) * 5) - q[1]), .004)
    B = s.hf((0, 1.615, -.085)); g.add(p, lambda q: ell(q, B + A(0, .012, -.030), (.062, .058, .055)) + .010 * np.sin(q[1] * 90 + q[0] * 45) + .008 * noise(q, 13), *bb(B, r=.13), k=.022); kn = s.hf((0, 1.478, .088)); g.add(p, lambda q: ell(q, kn, (.020, .017, .017)), *bb(kn, r=.05), k=.006)
    for x in (1, -1): g.add(p, lambda q: path(q, bez(kn, kn + A(x * .035, -.005, .025), kn + A(x * .050, -.085, .018), 6), np.linspace(.010, .019, 6), .003, .3, (0, .2, 1)), *bb(kn, r=.13), k=.004)
    if hige: s.beard(.085, 34, HAIR)
def koshimino(s):
    y = s.Jn['spine'][1] - .035; z = s.Jn['hips'][2]; g = s.g.sub(A(0, y, z), A(0, .60, z + .06), r=.40, h=.0062); g.dens = 1.15; B = ['hips', 'G0La', 'G0Ra']
    mino(g, 'koshi1', 'straw', B, ((0, y - .01, z + .015), .168, .150), ((0, .600, z + .07), .285, .285), 40, 3, .030); mino(g, 'koshi2', 'straw', B, ((0, y + .012, z + .012), .176, .158), ((0, .790, z + .05), .262, .250), 34, 5, .026, uchi=False)
def ukidama(s):
    y = s.Jn['spine'][1] - .03
    for x, d, r in ((.115, .17, .058), (.205, .10, .046), (.02, .23, .050)):
        o = A(x, y, s.Jn['spine'][2] - .175); c = o + A(x * .25, -d, -.085); q9 = s.g.sub(o, c, r=.09, h=.0048); p = q9.part('uki%d' % int(d * 100), 'uki', ['hips']); q9.add(p, lambda q: L(*[q[i] - c[i] for i in range(3)]) - r, *bb(c, r=r * 1.4)); t = q9.part('ut%d' % int(d * 100), ROPE, ['hips'])
        for m in ((1, 0, 0), (0, 0, 1), (.6, 1, .5)): rope(q9, t, ringpts(c, m, r + .002, 12), .0058, 110)
        rope(q9, t, bez(o, (o + c) / 2 + A(0, .03, -.03), c + A(0, r, 0), 6), .0070, 90)
def kaburi(s, mat='cloth_c'):
    """頭から離れて、裾が肩へ開く厚い頭巾。返り＝頭の周りの隔たりの式"""
    s.hair(line=.0, bun=False); g = s.g; p = g.part('hoika', mat, ['head', 'neck']); h0, u = s.hu()
    R = lambda y: np.interp(y, [-.190, -.130, -.070, -.010, .050, .095, .130, .150], [.166, .134, .115, .112, .108, .088, .052, .004])
    def e9(z, mae=1.14): an = np.arctan2(z[0], z[2] + .012); r = R(z[1]); return np.maximum((L(z[0] / r, (z[2] + .012) / (r * mae)) - 1) * r * .85, z[1] - .140), an
    def f(q):
        z = s.hl(q); e, an = e9(z); lo = ss(-.03, -.15, z[1]); e = e - (.010 * np.sin(an * 5 + 2 * np.sin(an * 2 + 1)) + .005 * np.sin(an * 11)) * lo - .006 * np.exp(-(z[0] / .008) ** 2) * (z[1] > .02) - .004 * noise(q, 12); mado = np.where(z[2] > 0, .004 - (np.sqrt((z[0] / .072) ** 2 + ((z[1] + .035) / .092) ** 2) - 1) * .07, -.01)
        return np.maximum(np.maximum(np.abs(e) - .0072, mado), -.172 + .020 * np.sin(an * 4 + 1) + .008 * np.sin(an * 13) - z[1]) * .8
    g.add(p, f, *bb(h0, r=.30), k=.003); return e9
def hiyoke(s):
    """鍛冶の厚い頭巾（頭から離れて、裾が肩へ開く）と、額から鼻までの一枚の曲げ鉄（細い目穴）。
    縞の布と結び目の頬かむりは、病者・ターバン・毛糸の帽子と言われた。頭に張り付く革の頭巾は、耳の形を拾って茶色い肌の禿げた人に見えた"""
    e9 = kaburi(s); g = s.g; h0, u = s.hu(); m = g.part('menita', IRON, ['head'])
    def men(q):
        z = s.hl(q); e, an = e9([z[0], z[1] * .35 + .012, z[2]], 1.36); ana = np.maximum(np.abs(z[1] - .002 + .10 * np.abs(z[0])) - .0080, np.abs(np.abs(z[0]) - .036) - .025); hen = np.maximum(np.abs(z[0]) - .092 + .25 * np.maximum(-z[1], 0), np.maximum(z[1] - .082 + .9 * z[0] ** 2 * 8, -.058 - .022 * np.exp(-(z[0] / .022) ** 2) - z[1]))
        return np.maximum(np.maximum(np.abs(e - .012 - .004 * np.exp(-(z[0] / .010) ** 2)) - .0050, np.maximum(hen, -ana)), .02 - z[2]) * .8
    g.add(m, men, *bb(h0, r=.24), k=.0); s.beard(.085, 30, HAIR)
# ==== 鎚打ち：肌に見えた太い股引を黒く厚い物へ替え、腰から腿の後ろを、焼け焦げた革と布の腰巻で覆う
def hammerer():
    return kae(people1.hammerer,
        ("s.trousers('cloth_b', end=.55, amp=1.2)", "s.shirt('cloth_b', off=.010, amp=.9); momohiki(s); koshimaki(s)"),
        ("s.cowl('cloth_c', drape=.05, face=(.050, .034))", "hiyoke(s)"),
        ("s.wraps(('AR',), 'leather', .42, .90, .010, 7)", "s.wraps(('AR',), 'leather', .42, .90, .010, 7); s.wraps(('GL', 'GR'), 'cloth_c', .58, .93)"),
        ("ho = ss(.30, .36, t.noise(17, 2, 88)) * t.m('apron', 'bib')", "kao = t.m(SKIN) * ss(1.44, 1.50, t.P[:, 1]); t.lay(kao * .75, np.array([.300, .280, .255]) * (1 + .4 * n2[:, None]), .8); t.lay(t.m('trousL', 'trousR', 'trousT'), t.col * .42, .88); t.lay(t.m('koshimaki') * ss(-.02, .25, n1) * .6, (.026, .020, .016), .8); ho = ss(.30, .36, t.noise(17, 2, 88)) * t.m('apron', 'bib', 'koshimaki')"),
        ("s.band(1.632, .022, 'cloth_b'); ", ""), ("cloth_c=(.060, .052, .045)", "cloth_c=(.130, .122, .110)"), ("(.235, .165, .125), (.115, .070, .065)", "(.330, .300, .270), (.140, .110, .105)"),
        ("brn = ss(.10, .24, t.noise(26, 3, 61))", "brn = ss(.16, .30, t.noise(26, 3, 61)) * .7"),
        ("25000, 1536", "24980, 2048"))()
def koshimaki(s):
    y0 = s.Jn['spine'][1] - .02; z0 = s.Jn['hips'][2]; y1 = .56; g = s.g.sub(A(0, y0, z0), A(0, y1, z0), r=.42, h=.0066); g.dens = 1.1; p = g.part('koshimaki', 'leather', ['hips', 'G0La', 'G0Ra'])
    def f(q):
        t = np.clip((y0 - q[1]) / (y0 - y1), 0, 1); zc = z0 + .012 + .03 * t; a = np.arctan2(q[0], q[2] - zc); rx_, rz_ = np.interp(t, [0, .25, 1], [.196, .232, .300]), np.interp(t, [0, .25, 1], [.176, .212, .280]); e = (L(q[0] / rx_, (q[2] - zc) / rz_) - 1) * np.minimum(rx_, rz_); fo = (np.sin(a * 6 + 2.2 * np.sin(a * 2 + 1)) * .7 + np.sin(a * 14 + 3 * np.sin(a * 3)) * .3) * (.004 + .020 * t) + .006 * noise(q, 9)
        return np.maximum(np.abs(e - fo) - .0070, np.maximum(np.maximum(q[1] - y0, y1 + .10 * ss(1.9, 1.0, np.abs(a)) + .040 * noise([a * 3, a * 0, a * 0], 2.1) + .014 * np.sin(a * 27) - q[1]), .55 + .25 * t - np.abs(a))) * .8 # 前は開く（革の前掛けが垂れる）
    g.add(p, f, A(-.40, .44, z0 - .40), A(.40, y0 + .01, z0 + .40))
# ==== 葦刈り：体に貼り付いて筋肉に見えた蓑を、肩から腿まで垂れる本物の蓑（葦の葉の束を三段）へ
def reedknight():
    return kae(people1.reedknight,
        ("s.trousers('cloth_b', end=.7)", "momohiki(s)"), ("s.cowl('cloth_b', drape=.09, face=(.050, .040))", "ashizura(s)"), ("; s.kasa(.255, high=.085, slope=.62)", ""),
        ("Jn = s.Jn; mn = g.part('mino', 'reed', ['chest', 'body', 'hips']); F0 = s.F; shell(g, mn, F0, g.lo, g.lo + g.h * (g.n - 1), lambda q: .022 + .010 * np.abs(np.sin(np.arctan2(q[0], q[2]) * 19 + 2 * noise(q, 4))) + .012 * ((q[1] * 7.0) % 1), .0075, lambda q: np.maximum(q[1] - Jn['neck'][1] - .005, Jn['hips'][1] - .10 + .045 * np.abs(np.sin(np.arctan2(q[0], q[2]) * 19)) - q[1]), .004)", "Jn = s.Jn; yoshimino(s)"),
        ("cloth_a=(.090, .100, .068), cloth_b=(.065, .070, .055)", "cloth_a=(.060, .062, .050), cloth_b=(.050, .046, .038)), col=dict(reed=(.200, .172, .100), straw=(.215, .170, .100)"),
        ("26000, 1536", "25970, 2048"))()
def yoshimino(s):
    Jn = s.Jn; n0, c0, sp, hp = Jn['neck'], Jn['chest'], Jn['spine'], Jn['hips']; g = s.g.sub(n0 + A(0, .02, 0), hp - A(0, .20, 0), r=.42, h=.0066); g.dens = 1.25
    mino(g, 'yo3', 'reed', ['hips', 'body', 'G0La', 'G0Ra'], (tuple(sp + A(0, .02, 0)), .185, .165), (tuple(hp + A(0, -.30, .05)), .285, .270), 38, 21, .024, nami=.07)
    mino(g, 'yo2', 'reed', ['chest', 'body', 'hips'], (tuple(c0 + A(0, .02, .02)), .200, .185), (tuple(hp + A(0, -.02, .075)), .280, .275), 38, 22, .025, uchi=False, nami=.07)
    mino(g, 'yo1', 'straw', ['chest', 'neck'], (tuple(n0 + A(0, .020, .010)), .090, .100), (tuple(sp + A(0, .02, .085)), .305, .275), 42, 23, .028, nami=.07)
# ==== 纜切り：裸に見えた腿と尻を、厚い股引と、鋲を打った革の草摺（腰の横と後ろ）で覆う
def headsman():
    return kae(human.headsman,
        ("leg=True, h=.0058, host=g); legs.append(nm);", "leg=True, h=.0058, host=g); legs.append(nm); futomomo(lg, FF, q, nm);"),
        ("hc_ + A(0, -.215, .135), .082, .066, .8, (0, 0, 1))", "hc_ + A(0, -.120, .098), .082, .078, .8, (0, 0, 1))"),
        ("    sm = g.part('hoodseam'", "    kuchinuno(g, hc_); sm = g.part('hoodseam'") if False else ("    # 首の鎖：太い環。前へ一筋垂れる", "    kuchinuno(g, hc_); dosime(g, F, Jn)\n    # 首の鎖：太い環。前へ一筋垂れる"),
        ("    bg = g.part('bells', 'brass', ['hips'])", "    kusazuri(g, Jn, yb)\n    bg = g.part('bells', 'brass', ['hips'])"),
        ("t.lay(ir, ci,", "ft = ss(.16, .10, t.P[:, 1]); t.lay(w * ft, (.050, .042, .034), .85); t.lay(t.m('ashinaka'), (.13, .10, .062), .9); t.lay(ir, ci,") if False else ("br = t.m('brass');", "ft = ss(.17, .11, t.P[:, 1]) * t.m(SKIN); t.lay(ft, np.array([.062, .052, .042]) * (1 + .6 * n2[:, None]), .88); t.lay(t.m('dosime', 'kuchi'), c * 0 + np.array([.040, .028, .021]) * (1 + .9 * n1[:, None]), .72); br = t.m('brass');"),
        ("tris=30000, tex=2048", "tris=29400, tex=2048"))()
def dosime(g, F, Jn):
    """胴締め：背の下の筋の盛り上がりを、三段の幅広い革帯と肩からの革で隠す"""
    hi = g.lo + g.h * (g.n - 1); y0 = Jn['hips'][1] + .10; p = g.part('dosime', 'hide', ['body', 'chest', 'hips'])
    shell(g, p, F, g.lo, hi, lambda q: .017 + .007 * np.abs(np.sin((q[1] - y0) * pi / .062)) + .003 * noise(q, 12), .0072, lambda q: np.maximum(y0 - q[1], q[1] - y0 - .200 - .012 * np.sin(np.arctan2(q[0], q[2]) * 4)), .003)
    shell(g, p, F, g.lo, hi, lambda q: .013 + .006 * noise(q, 7) + .004 * np.sin(q[1] * 60 + q[0] * 15), .0068, lambda q: np.maximum(np.maximum(y0 + .15 - q[1], q[1] - Jn['neck'][1] + .02), np.maximum(q[2] - Jn['chest'][2] + .02, np.abs(q[0]) - .150 - .35 * np.clip(q[1] - y0 - .20, 0, .3))), .003)
def kuchinuno(g, hc_):
    """覆面の口もと：膨らんだ先をやめ、裂けた革の短い帯を並べる"""
    p = g.part('kuchi', 'hide', ['head']); R = np.random.default_rng(3)
    for i in range(9):
        x = (i - 4) * .021; o = hc_ + A(x, -.105 + .05 * abs(x) / .08, .178 - 2.2 * x * x); ln = R.uniform(.045, .125); e = o + A(x * .15 + R.normal(0, .006), -ln, -.012 + R.normal(0, .008)); g.add(p, lambda q: path(q, [o, (o + e) / 2 + A(0, 0, .010), e], [.013, .014, .004], .002, .38, (0, 0, 1)), *bb(o, e, r=.03), k=.002)

def futomomo(lg, FF, q, nm):
    b, c = A(*q['b']), A(*q['c']); u = nrm(c - b); Ln = np.linalg.norm(c - b); al = lambda z: sum((z[i] - b[i]) * u[i] for i in range(3)); an = lambda z: np.arctan2(z[0] - b[0], z[2] - b[2])
    shell(lg, lg.part('momo' + nm, 'hide', [nm + 'a', nm + 'b']), FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda z: .020 + 1.25 * shiwa(al(z), an(z), z), .0066, lambda z: al(z) - Ln * .38 + .018 * np.sin(an(z) * 5), .003)
def kusazuri(g0, Jn, yb):
    y0, y1, z0 = yb - .02, .555, Jn['hips'][2]; g = g0.sub(A(0, y0, z0), A(0, y1, z0), r=.50, h=.0066); g.dens = 1.05; p = g.part('kusa', 'hide', ['hips', 'G0La', 'G0Ra']); n = 11; st = g.part('byou', 'brass', ['hips', 'G0La', 'G0Ra']); rr = lambda t: (np.interp(t, [0, .25, 1], [.258, .288, .322]), np.interp(t, [0, .25, 1], [.255, .278, .300]))
    for i in range(n): # 一枚ずつの革。端が重なり、裾は不揃い
        a0 = (.62 + (2 * pi - 1.24) * (i + .5) / n); w = (2 * pi - 1.24) / n * .60; yb_ = y1 + .015 + [.02, .15, .05, .11, .01, -.03, .0, .06, .17, .04, .12][i]; lift = .010 * (i % 2)
        def f(q):
            t = np.clip((y0 - q[1]) / (y0 - y1), 0, 1); rx_, rz_ = rr(t); a = np.arctan2(q[0] / rx_, (q[2] - z0 - .01) / rz_); da = np.arctan2(np.sin(a - a0), np.cos(a - a0)); e = (L(q[0] / rx_, (q[2] - z0 - .01) / rz_) - 1) * np.minimum(rx_, rz_) - lift - .012 * np.cos(da / w * 1.5) - .012 * np.sin(t * 5 + i) * t - .004 * noise(q, 9); return np.maximum(np.maximum(np.abs(e) - .0074, (np.abs(da) - w) * .30), np.maximum(q[1] - y0, yb_ + .030 * (da / w) ** 2 - q[1])) * .8
        c = A(np.sin(a0) * .33, (y0 + y1) / 2, z0 + np.cos(a0) * .32); g.add(p, f, c - A(.20, .26, .20), c + A(.20, .26, .20), k=.002)
        for t in (.42, .62, .82):
            for sg in (-.55, .55): rx_, rz_ = rr(t); a = a0 + sg * w; y = y0 - (y0 - y1) * t; k = 1 + (lift + .016) / .31; o = A(np.sin(a) * rx_ * k, y, z0 + .01 + np.cos(a) * rz_ * k); g.add(st, lambda q: L(*[q[j] - o[j] for j in range(3)]) - .0125, *bb(o, r=.02), k=.002)
# ==== ④（表現）の洗いで出せないとされた三体（12/31。docs/83 §④）
def maki_nuno(g0, nm, mat, bones, y0, y1, z0, up, dn, mae=0., seed=0, hiki=.05, ragged=.040, dz=.03, h=.0066):
    """腰から垂れる一枚の布。up=(横,前後)の上の輪 → dn の裾。mae は前の開き（0 なら閉じる）"""
    g = g0.sub(A(0, y0, z0), A(0, y1, z0 + dz), r=max(dn) + .08, h=h); g.dens = 1.05; p = g.part(nm, mat, bones)
    def f(q):
        t = np.clip((y0 - q[1]) / (y0 - y1), 0, 1); zc = z0 + dz * t; b = t ** .75; rx_, rz_ = up[0] + (dn[0] - up[0]) * b, up[1] + (dn[1] - up[1]) * b; a = np.arctan2(q[0] / rx_, (q[2] - zc) / rz_); e = (L(q[0] / rx_, (q[2] - zc) / rz_) - 1) * np.minimum(rx_, rz_); fo = (np.sin(a * 6 + 2.4 * np.sin(a * 2 + seed) + t) * .6 + np.sin(a * 13 + 3 * np.sin(a * 3 + seed)) * .35) * (.004 + .024 * t) + .007 * noise(q, 8)
        d = np.maximum(np.abs(e - fo) - .0070, np.maximum(q[1] - y0 - .008 * np.sin(a * 5), y1 + hiki * np.sin(a + seed) + ragged * noise([a * 3, a * 0, a * 0], 2.1) + .014 * np.sin(a * 27 + 2 * np.sin(a * 5)) - q[1])); return (np.maximum(d, mae + .25 * t - np.abs(a)) if mae else d) * .8
    g.add(p, f, A(-dn[0] - .07, y1 - .12, z0 - dn[1] - .07), A(dn[0] + .07, y0 + .02, z0 + dz + dn[1] + .07)); return p
# 素潜り女：肌と同じ色で尻が裸に見えた磯着の下に、藍の長い腰巻と股引。頭は白い手拭いだけ（赤い鉢巻は、縄の髪と槍と並ぶと部族の型に見えた）
def ama():
    return kae(people1.ama,
        ("s.shirt('cloth_w1', off=.009, amp=.8); s.sleeves(end=-.30, wide=.030, mat='cloth_w1', off=.010);", "s.shirt('cloth_d', off=.021, amp=1.5); s.sleeves(end=.42, wide=.045, mat='cloth_d', off=.014); [s.sash(n, 'cloth_w1', .015, tw=1) for n in 'LR'];"),
        ("s.trousers('cloth_w1', off=.011, end=-.12, amp=.8)", "momohiki(s); maki_nuno(s.g, 'koshi', 'cloth_d', ['hips', 'G0La', 'G0Ra', 'G0Lb', 'G0Rb'], s.Jn['spine'][1] - .01, .46, s.Jn['hips'][2], (.160, .145), (.275, .270), seed=1); maki_nuno(s.g, 'maeka', 'cloth_w1', ['hips', 'G0La', 'G0Ra'], s.Jn['spine'][1] + .005, .70, s.Jn['hips'][2], (.170, .155), (.240, .235), seed=3, hiki=.09)"),
        ("s.longhair(.44, 34, face=2.3)", "s.longhair(.44, 90, face=2.5)"),
        ("s.cowl('cloth_w1', off=.008, face=(.056, .062), drape=.045, amp=.7)", "hoikamuri(s, 'cloth_w1', False)"),
        ("cloth_b=(.115, .11, .10), cloth_c=(.22, .055, .045)", "cloth_b=(.115, .11, .10), cloth_c=(.200, .195, .175), cloth_d=(.034, .041, .054)"),
        ("(.285, .240, .200), (.12, .095, .10)", "(.300, .295, .275), (.12, .105, .12)"),
        ("t.lay(t.m('lead')", "t.lay(t.m('trousL', 'trousR', 'trousT'), t.col * .35, .86); t.lay(t.m('lead')"),
        ("23000, 1536", "22980, 2048"))()
# 臼背負い：むき出しの尻と腿を、粉まみれの野良袴と長い腰巻で覆う。腰の粉袋は平たく
def millback():
    return kae(human.millback,
        ("leg=True, h=.0060, host=g); legs.append(nm);", "leg=True, h=.0060, host=g); legs.append(nm); nobakama(lg, FF, q, nm);"),
        ("    bc = on(F, g, [Jn['hips'] + A(.30, .02, .10)], .07)[0]", "    maki_nuno(g, 'ushiro', CLOTH, ['hips', 'G0La', 'G0Ra'], Jn['hips'][1] + .13, .50, Jn['hips'][2] + .03, (.262, .270), (.400, .360), mae=.42, seed=2, dz=0., h=.0072); maki_nuno(g, 'uwa', 'sack', ['hips', 'G0La', 'G0Ra'], Jn['hips'][1] + .145, .74, Jn['hips'][2] + .03, (.274, .282), (.370, .345), mae=.70, seed=5, dz=0., h=.0072)\n    bc = on(F, g, [Jn['hips'] + A(.42, -.02, .16)], .10)[0]"),
        ("ell(p, bc, (.105, .135, .095))", "ell(p, bc, (.060, .125, .095))"),
        ("tris=32000, tex=2048", "tris=%d, tex=2048" % MILL_TRI))()
MILL_TRI = 31500
def nobakama(lg, FF, q, nm):
    b, c = A(*q['b']), A(*q['c']); u = nrm(c - b); Ln = np.linalg.norm(c - b); al = lambda z: sum((z[i] - b[i]) * u[i] for i in range(3)); an = lambda z: np.arctan2(z[0] - b[0], z[2] - b[2])
    shell(lg, lg.part('nob' + nm, 'sack', [nm + 'a', nm + 'b']), FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda z: .024 + .010 * ss(0, .2, al(z)) + 1.3 * shiwa(al(z), an(z), z), .0068, lambda z: al(z) - Ln * .70 + .012 * np.sin(an(z) * 5), .003)
# 手繰り：裸の四つん這いと、股から垂れる一本の棒に見えた。破れた帆布を背から被せて胴と腰を隠し、尾の綱は幾筋も引きずる綱の束へ。腕は布で巻く
def handcrawler():
    return kae(human.handcrawler,
        ("g = Sculpt(v.min(0) - .10, v.max(0) + (.10, .13, .12), h)", "g = Sculpt(np.minimum(v.min(0) - .10, (-.42, .24, -.62)), np.maximum(v.max(0) + (.10, .13, .12), (.42, 1.10, .5)), h)"),
        ("    # 腕六本。", "    hobune(g, F, Jn, J, T, s0, dn)\n    # 腕六本。"),
        ("if (i + (s > 0)) % 2: a0", "if True: a0"),
        ("- Ln * .72) - .062)", "- Ln * .55) - Ln * .36); udenuno(lg, FF, nm, J, T)"),
        ("cloth(t, t.m(CLOTH), (.052, .070, .098), 5.5)", "cloth(t, t.m(CLOTH), (.105, .100, .088), 5.5); cloth(t, t.m('ho'), (.120, .108, .086), 4., .8, 12); n9 = t.noise(5, 4, 71); t.lay(t.m('ho') * ss(.0, .3, n9) * .6, (.040, .036, .032), .85); t.lay(t.m('ho') * ss(.62, .34, t.P[:, 1] + .1 * n9) * .7, (.034, .032, .030), .6)"),
        ("tris=26000, tex=2048", "tris=%d, tex=2048" % TE_TRI))()
TE_TRI = 25600
def udenuno(lg, FF, nm, J, T):
    a, b = A(*J[nm + 'a']), A(*J[nm + 'b']); u = nrm(b - a); Ln = np.linalg.norm(b - a); al = lambda p: sum((p[z] - a[z]) * u[z] for z in range(3)); pl = lg.part('sode' + nm, 'ho', [nm + 'a']); shell(lg, pl, FF, np.minimum(a, b) - .12, np.maximum(a, b) + .12, lambda p: .010 + .006 * np.sin(al(p) * 60 + p[0] * 25 + 2 * noise(p, 5)) + .003 * noise(p, 15), .0052, lambda p: np.maximum(.30 * Ln - al(p) + .012 * np.sin(p[0] * 60 + p[2] * 50), al(p) - Ln * .96))
def hobune(g, F, Jn, J, T, s0, dn):
    up = nrm(Jn['neck'] - Jn['hips']); LN = np.linalg.norm(Jn['neck'] - Jn['hips']); sl, p = g._sub(g.lo, g.lo + g.h * (g.n - 1)); hp = Jn['hips']; a = sum((p[i] - hp[i]) * up[i] for i in range(3)); cy = hp[1] + np.clip(a, -.3, LN) * up[1]; v = p[1] - cy; fl = np.clip(-v, 0, .5) * .30
    th = np.arctan2(p[0], a - LN * .35); X, Z_ = .205 + fl, LN * .5 + .26 + fl; e = ((np.abs(p[0]) / X) ** 3 + (np.abs(a - LN * .5 + .13) / Z_) ** 3) ** (1 / 3.) - 1; fo = (np.sin(th * 9 + 2.4 * np.sin(th * 2 + 1)) * .6 + np.sin(th * 21 + 3 * np.sin(th * 4)) * .3) * (.006 + .075 * fl) + .008 * noise(p, 7)
    pr = smax(e * .20 - fo, v - .085 - .5 * np.clip(a, 0, 1) * 0, .05); S = smin(F[sl] - .020 - .006 * noise(p, 9) - .005 * np.sin(a * 40 + p[0] * 20), pr, .06); hem = .395 + .050 * np.sin(th * 2 + .6) + .045 * noise([th * 3, th * 0, th * 0], 2.1) + .018 * np.sin(th * 31 + 2 * np.sin(th * 7))
    d = np.maximum(np.abs(S) - .0075, np.maximum(hem - p[1], a - LN * .90 - .02 * np.sin(p[0] * 40))).astype(np.float32) * .8; pid = g.part('ho', 'ho', ['body', 'hips']); o = g.d[sl]; g.id[sl] = np.where(d < o, pid, g.id[sl]); g.d[sl] = np.minimum(o, d); g.own.add(pid)
    tn = g.part('makiduna', ROPE, ['body']); F1 = g.d.copy() # 背に負った、太い舫い綱の輪
    for i in range(4): c = hp + up * LN * (.50 + .02 * i) + A(0, .115 + .036 * i, 0); rope(g, tn, ringpts(c, (.05 * (i % 2), 1, -.35), .150 - .010 * i, 22, 1.25, wob=.006, seed=i + 40), .0215, 42)
    for k in (.22, .74): rope(g, tn, on(F1, g, [hp + up * LN * k + A(np.sin(x) * .3, np.cos(x) * .26, 0) for x in np.linspace(-1.9, 1.9, 16)], .010), .0110, 60)
    R = np.random.default_rng(8); hk = g.sub(s0, s0 + dn * .85 - A(0, .45, 0), r=.34, h=.0062); hb = hk.part('hikizuna', ROPE, ['hips', 'tail1', 'tail2', 'tail3']) # 引きずる綱の束
    for i in range(13):
        x = (i - 6) / 6; o = s0 + A(x * .17, .03 - .05 * x * x, .02); m = o + A(x * .06 + R.normal(0, .02), -.10, -.17 - R.random() * .06); e = o + A(x * .13 + R.normal(0, .04), -o[1] + s0[1] * 0 + .05, -.34 - R.random() * .26); rope(hk, hb, bez(o, m, e, 9), R.uniform(.010, .0175), 60)
# ==== 鰻鐘：つやのある筒に見えた胴を、鋸の背びれ・棘の列・藤壺・食い込んだ綱で割り、艶を落とす
def eelbell():
    import chain
    d = kae(chain.eelbell,
        ("[.10, .15, .125, .105, .085, .0]) * (1 + .13 * np.sin(z * 31) + .10 * noise([z * 0 + 1, z * 0, z], 9))", "[.10, .17, .19, .18, .15, .05]) * (1 + .22 * np.sin(z * 31) + .10 * np.sign(np.sin(z * 47)) + .45 * noise([z * 0 + 1, z * 0, z], 9))"),
        ("(.06, .75, .85), .010); an", "(.06, .79, .95), .010); an"),
        ("* ss(1.1, .9, z) * .0045", "* ss(1.1, .9, z) * .0"),
        ("    # 鰓穴\n", "    togenami(g, sk, B, Z, HH, WW, y0)\n    # 鰓穴\n"))()
    p0 = d['paint']
    def paint(t):
        p0(t); w = t.m('trunk', 'head', 'jaw', 'fin'); n1, n2 = t.noise(3, 3, 5), t.noise(14, 3, 6); t.ro[:] = np.where(w > .5, np.maximum(t.ro, .52 + .2 * n2), t.ro); t.lay(t.m('trunk') * ss(.0, .3, n1) * .55, np.array([.085, .078, .058]) * (1 + n2[:, None]), .85); t.lay(t.m('kai'), np.array([.33, .31, .26]) * (.6 + .6 * n2[:, None]), .88); c, h, r = t.tex('hessian_230', 8., (.13, .105, .07), .5); t.lay(t.m('kuikomi'), c, .9, 0, h * .0012)
    d['paint'] = paint; d['tris'] = EEL_TRI; return d
EEL_TRI = 23960
def togenami(g, sk, B, Z, HH, WW, y0):
    R = np.random.default_rng(21); on_ = lambda z, a, k=1.: A(np.sin(a) * np.interp(z, Z, WW) * k, y0 + np.cos(a) * np.interp(z, Z, HH) * k, z)
    for sd in (1, -1):
        for a0, st, ln0 in ((.55, .135, .085), (1.15, .165, .070)): # 背から脇へ、後ろへ寝た棘が二列ずつ
            for z in np.arange(-4.6, .66, st): a = sd * (a0 + R.normal(0, .06)); z_ = z + R.normal(0, .02); o = on_(z_, a, .97); ln = ln0 * R.uniform(.6, 1.35) * np.interp(z, [-4.6, -3, 0], [.5, .9, 1.]); d = nrm(o - A(0, y0, z_)) * .8 + A(0, 0, -.75); g.add(sk, lambda q: rcone(q, o, o + d * ln, .030, .003), *bb(o, r=.17), k=.020)
    k = g.part('kai', 'wood', B)
    for i in range(70): z = R.choice([-.1, -.75, -1.6, -2.4, .35]) + R.normal(0, .16); a = R.uniform(-1.9, 1.9); o = on_(z, a, .99); d = nrm(o - A(0, y0, z)); w = R.uniform(.016, .034); g.add(k, lambda q: np.maximum(rcone(q, o - d * .006, o + d * w * 1.1, w, w * .5), -rcone(q, o + d * w * .6, o + d * w * 2, w * .28, w * .42)), *bb(o, r=w * 2.6), k=.004)
    kn = g.part('kuikomi', ROPE, B)
    for z, tl in ((.42, .05), (.37, -.04), (-.42, .10), (-1.72, .08), (-1.78, -.05), (-2.25, .12)): t = np.linspace(0, 2 * pi, 21); rope(g, kn, np.stack([np.sin(t) * (np.interp(z, Z, WW) + .006), y0 + np.cos(t) * (np.interp(z, Z, HH) + .006), z + tl * np.sin(t + z)], 1), .0125, 60)
# ==== 灰掻き：怯んだ時に腰と腿が裸に見えた。焦げた上着、黒い股引、尻まで下がる焼け穴だらけの腰布。頭は顔の開いた頬かむりに灰除けの面
def ashghoul():
    return kae(people1.ashghoul,
        ("s.trousers('cloth_b', end=.35, amp=1.3)", "s.shirt('cloth_d', off=.013, amp=1.2); s.sleeves(end=.15, wide=.03, mat='cloth_d', off=.012); momohiki(s); maki_nuno(s.g, 'koshi', 'cloth_d', ['hips', 'G0La', 'G0Ra'], s.Jn['hips'][1] + .10, .36, s.Jn['hips'][2] - .01, (.180, .185), (.290, .300), seed=4, ragged=.07)"),
        ("s.cowl('cloth_c', drape=.06, face=(.052, .030))", "hoikamuri(s, 'cloth_c', False)"),
        ("cloth_c=(.115, .105, .095)", "cloth_c=(.135, .125, .112), cloth_d=(.044, .037, .032)"), ("cloth_b=(.060, .056, .052)", "cloth_b=(.046, .042, .038)"),
        ("24000, 1536", "%d, 2048" % ASH_TRI))()
ASH_TRI = 23970
# ==== 泥被り：等間隔の横の輪（包帯巻きに見えた）をやめ、上から下へ流れ落ちる泥に。膝まで垂れる泥の裾、腕から落ちる雫、空へ開いた穴だけの頭
def nagare_doro(q, s=1.):
    """縦に流れた泥の筋：高さの方向へ引き伸ばした雑音の稜。所々で溜まって膨らむ"""
    w = [q[0] + .02 * noise(q, 5), q[1] * .16, q[2]]; a = 1 - np.abs(noise(w, 15)) * 2.2; b = 1 - np.abs(noise([c + 7.7 for c in w], 34)) * 2.2
    return (.017 * np.clip(a, -.4, 1) + .007 * np.clip(b, -.4, 1) + .014 * noise(q, 6)) * s
def doro_suso(g0, m, y0, y1, z0, up, dn, bones):
    g = g0.sub(A(0, y0, z0), A(0, y1, z0), r=max(dn) + .10, h=.0072); p = g.part('suso', 'mudskin', bones)
    def f(q):
        t = np.clip((y0 - q[1]) / (y0 - y1), 0, 1.2); b = t ** .7; rx_, rz_ = up[0] + (dn[0] - up[0]) * b, up[1] + (dn[1] - up[1]) * b; a = np.arctan2(q[0] / rx_, (q[2] - z0) / rz_); e = (L(q[0] / rx_, (q[2] - z0) / rz_) - 1) * np.minimum(rx_, rz_)
        k = np.abs(np.sin(a * 4.5 + 1.1 * np.sin(a * 2 + 1))) ** 1.6; k2 = np.abs(np.sin(a * 11 + 2 * np.sin(a * 3))) ** 2; mae = np.exp(-(a / .95) ** 4); k = k * (1 - mae) + mae * (.55 + .30 * np.abs(np.sin(a * 6.5 + .8))); yb = y1 + .13 * mae; fo = .034 * t * k + .012 * k2 + nagare_doro(q, .6) - .085 * ss(.24, .0, t)
        return np.maximum(np.abs(e - fo) - .011 * (1.25 - .5 * t), np.maximum(q[1] - y0, yb + .34 * (1 - k) * (y0 - y1) + .07 * (1 - k2) - q[1])) * .72
    g.add(p, f, A(-dn[0] - .09, y1 - .03, z0 - dn[1] - .09), A(dn[0] + .09, y0 + .02, z0 + dn[1] + .09))
def shizuku(s, nm, i0, seed):
    """前腕と肘から落ちかけた泥の雫"""
    lg = s.AG[nm][0]; R = np.random.default_rng(seed); J = s.J; a, b, c = [A(*J[nm + k]) for k in 'abc']; pid = {k: lg.part('shi' + nm + k, 'mudskin', [nm + k]) for k in 'ab'}
    for i in range(9):
        t = (i + .5) / 9; k = 'a' if t < .4 else 'b'; o = a + (b - a) * (.35 + t * 1.6) if k == 'a' else b + (c - b) * ((t - .4) / .6 * .85); ln = R.uniform(.07, .17) * (1.2 if .3 < t < .65 else .9); o = o + A(R.normal(0, .012), -.02, R.normal(0, .012)); e = o - A(0, .04 + ln, 0)
        lg.add(pid[k], lambda q: np.minimum(rcone(q, o, e, .034, .009), ell(q, e, (.013, .020, .013))), *bb(o, e, r=.06), k=.022)
    # 肘から手首へ張る泥の幕：手を握った影にしない。裾は不揃いの雫
    u = nrm(c - b); Ln = np.linalg.norm(c - b); sd = nrm(np.cross(u, (0, 1, 0)))
    def f(q):
        v = [q[i] - b[i] for i in range(3)]; w = v[0] * sd[0] + v[2] * sd[2]; hz = L(u[0], u[2]) + 1e-6; x = (v[0] * u[0] + v[2] * u[2]) / hz / (Ln * hz); y = b[1] + np.clip(x, 0, 1.15) * (c[1] - b[1]) - q[1]; dp = .19 + .055 * np.sin(x * 9 + seed) + .05 * np.abs(np.sin(x * 21 + seed)) + .03 * noise(q, 14)
        return np.maximum(np.abs(w - .014 * np.sin(x * 14 + y * 6)) - (.026 - .075 * np.clip(y, 0, .22)), np.maximum(np.maximum(-.05 - x, x - 1.12) * Ln * hz, np.maximum(-y - .01, y - dp))) * .75
    lg.add(pid['b'], f, np.maximum(np.minimum(b, c) - A(.10, .32, .10), lg.lo), np.minimum(np.maximum(b, c) + A(.10, .03, .10), lg.lo + lg.h * (lg.n - 1)), k=.02)
def ashi_doro():
    return kae(people1.ashi_doro,
        ("g.bump(lambda q: lump(q) * .8 + .010 * np.maximum(0, np.sin(q[1] * 60 + 5 * noise(q, 3))) ** 3, lo, hi)", "doro_suso(g, m, Jn['hips'][1] + .13, .25, Jn['hips'][2] + .075, (.20, .235), (.31, .375), ['hips', 'G0La', 'G0Ra']); g.bump(lambda q: lump(q) * .5 + nagare_doro(q), lo, hi)"),
        ("lg.bump(lambda q: .012 * noise(q, 7) + .007 * noise(q, 18) + .007 * np.maximum(0, np.sin(q[1] * 75 + i + 4 * noise(q, 4))) ** 3 +", "(shizuku(s, nm, i, 5 + i) if nm in s.arms else None); lg.bump(lambda q: .010 * noise(q, 7) + nagare_doro(q, .62) +"),
        ("(.21, .20, .22)", "(.225, .205, .235)"),
        # 頭：嘴に見えた口元を泥で埋め、胸へ沈んだ塊の上に、深い穴を一つ
        ("ell(q, h0, (.128, .125, .130)) - .020 * noise(q, 8) - .010 * noise(q, 20), *bb(h0, r=.21), k=.04)", "ell(q, h0 + fw * .035, (.150, .150, .165)) - .022 * noise(q, 7) - nagare_doro(q, .7), *bb(h0, r=.30), k=.07); g.add(m, lambda q: rcone(q, c + A(0, .10, .02), h0, .20, .13) - .02 * noise(q, 6), *bb(c, h0, r=.30), k=.09)"),
        ("ell(q, s.hf((0, 1.655, .075)), (.085, .045, .060))", "ell(q, s.hf((0, 1.665, .100)), (.110, .050, .075))"),
        ("mo = fc + fw * .045; g.cut(lambda q: ell(q, mo, (.044, .058, .070))", "mo = fc + fw * .130; g.cut(lambda q: np.minimum(ell(q, mo, (.082, .104, .100)), rcone(q, mo, mo - fw * .13, .078, .045))"),
        ("np.sin(a) * .050, 0, 0) + np.cos(a) * .060", "np.sin(a) * .090, 0, 0) + np.cos(a) * .108"), ("np.sin(a) * .040, -.02, 0) + np.cos(a) * .045", "np.sin(a) * (.050 + .018 * np.sin(a * 5)), -.03, 0) + np.cos(a) * (.040 + .020 * np.sin(a * 7))"), (".010, .006), *bb(mo, r=.13), k=.012)", ".017, .0045), *bb(mo, r=.20), k=.020)"),
        ("ss(.05, .02, fc) * .9, (.05, .022, .020), .15)", "ss(.155, .115, fc) * .55, (.300, .255, .190), .85); t.lay(t.m('suso', 'shi*') * .72, (.030, .025, .019), .36); t.lay(w * ss(.100, .070, fc) * .97, (.006, .005, .005), .30)"),
        ("c1 * (.7 + .8 * ss(-.3, .3, n1))[:, None], np.clip(.52 + .35 * n1, .2, .9)", "c1 * (.34 + .50 * ss(-.3, .3, n1))[:, None], np.clip(.40 + .30 * n1, .20, .75)"), ("* (1 - cr) * .6, (.27, .225, .165)", "* (1 - cr) * .22, (.20, .165, .12)"),
        ("s.out(paint, 22000, 1536)", "s.out(paint, 21950, 2048)"))()
# ==== 背合わせの塩引き：二人で一枚の袋布の長い裾をはき、袖・脚絆・足袋で肌を覆う（藁の腰蓑と裸足は、審査で「部族の戯画」に見えたのでやめた）。首の間に塩の俵を担ぐ。前の者は口を、後ろの者は目を巻かれている
def backpullers():
    return kae(human.backpullers,
        ("lo = g.part('loin', CLOTH, ['body']); loin(g, lo, F0, A(0, .95, 0), .86, 1.035); by = g.part('belt', ROPE, ['body'])\n    for i in range(3): rope(g, by, on(g.d.copy(), g, ringpts(A(0, 1.035 + .016 * i, 0), A(.03 * i, 1, 0), .22, 26, 1.1, wob=.003, seed=i), .006), .0085, 80)", "futari(g, FS, F0, legs)"),
        ("legs.append(nm)\n", "legs.append(nm); kyahan(lg, FF, q, nm)\n"),
        ("arms.append(nm); G =", "arms.append(nm); sode(lg, FF, q, nm); G ="),
        ("A(0, 1.02, sz * .245), (0, -1, sz * .10), .085, .40)", "A(0, 1.02, sz * .288), (0, -1, sz * .22), .115, .46)"),
        ("(.150, .108, .084), (.085, .060, .062), 3, .2)", "(.200, .190, .176), (.090, .082, .092), 3, .3)"),
        ("    for m, (F, hf, Jn, pt) in enumerate(FS): # 肋と背骨が浮く", "    maki(g, FS)\n    for m, (F, hf, Jn, pt) in enumerate(FS): # 肋と背骨が浮く"),
        ("t.lay(t.m('stitch')", "nuno(t, sl, n1, n2); t.lay(t.m('stitch')"),
        ("tris=30000, tex=2048", "tris=29300, tex=2048"))()
def kyahan(lg, FF, q, nm):
    b, c = A(*q['b']), A(*q['c']); u = nrm(c - b); Ln = np.linalg.norm(c - b); al = lambda z: sum((z[i] - b[i]) * u[i] for i in range(3)); hi = lg.lo + lg.h * (lg.n - 1); an = lambda z: np.arctan2(z[0] - b[0], z[2] - b[2])
    shell(lg, lg.part('momo' + nm, 'kon', [nm + 'a', nm + 'b']), FF, lg.lo, hi, lambda z: .017 + shiwa(al(z), an(z), z), .0062, lambda z: al(z) - Ln * .52, .003)
    shell(lg, lg.part('kya' + nm, 'sack', [nm + 'b']), FF, lg.lo, hi, lambda z: .009 + .0042 * np.sin(al(z) / Ln * 62 + an(z)), .0052, lambda z: np.abs(al(z) - Ln * .73) - Ln * .24, .002)
    shell(lg, lg.part('tabi' + nm, 'kon', [nm + 'c', nm + 'f']), FF, lg.lo, hi, lambda z: .007 + .002 * noise(z, 16), .0052, lambda z: Ln * .93 - al(z), .002)
def sode(lg, FF, q, nm):
    b, c = A(*q['b']), A(*q['c']); u = nrm(c - b); Ln = np.linalg.norm(c - b); al = lambda z: sum((z[i] - b[i]) * u[i] for i in range(3)); an = lambda z: np.arctan2(z[0] - b[0], z[1] - b[1])
    shell(lg, lg.part('sode' + nm, 'kon', [nm + 'a', nm + 'b']), FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda z: .014 + .012 * ss(-.05, Ln * .5, al(z)) + .006 * np.sin(al(z) * 78 + 1.5 * noise(z, 5) + an(z)) + .004 * noise(z, 15), .0060, lambda z: al(z) - Ln * .52 + .020 * np.sin(an(z) * 5 + 2), .003)
    shell(lg, lg.part('kote' + nm, 'sack', [nm + 'b']), FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda z: .007 + .003 * np.sin(al(z) / Ln * 60 + an(z)), .0046, lambda z: np.abs(al(z) - Ln * .74) - Ln * .18, .002)
def futari(g, FS, F0, legs):
    hi = g.lo + g.h * (g.n - 1); B = ['body'] + [n + 'a' for n in legs]
    for m, (F, hf, Jn, pt) in enumerate(FS): # 袖の無い袋布の上着。脇は粗く切れている
        sz = 1 - 2 * m; x = '2' if m else ''; p = g.part('koro' + x, 'kon', ['body', 'chest' + x]); ny = Jn['neck'][1]
        shell(g, p, F, g.lo, hi, lambda q: .015 + .007 * np.sin(np.abs(q[0]) * 52 - q[1] * 26 + 1.2 * np.sin(q[1] * 9 + m) + 1.3 * noise(q, 3)) * ss(1.44, 1.34, q[1]) + .010 * ss(1.25, 1.08, q[1]) + .005 * noise(q, 12), .0074, lambda q: np.maximum(np.maximum(q[1] - ny + .004 + .55 * np.clip(q[2] * sz - .16 - .9 * np.abs(q[0]), 0, .1), .93 - q[1]), np.abs(q[0]) - .205 - .012 * np.sin(q[1] * 60)), .004)
    # 四本の脚を一つに包む裾。継ぎの当たった袋布を二重に
    s = g.sub(A(0, 1.04, 0), A(0, .34, 0), r=.52, h=.0070); s.dens = 1.1; p = s.part('suso', 'sack', B); y0, y1 = 1.04, .345
    def f(q):
        t = np.clip((y0 - q[1]) / (y0 - y1), 0, 1); a = np.arctan2(q[0], q[2]); rx_, rz_ = np.interp(t, [0, .3, 1], [.180, .220, .290]), np.interp(t, [0, .3, 1], [.245, .295, .405]); e = (L(q[0] / rx_, q[2] / rz_) - 1) * np.minimum(rx_, rz_); fo = (np.sin(a * 9 + 2.2 * np.sin(a * 2 + 1) + t * 1.2) * .6 + np.sin(a * 17 + 3 * np.sin(a * 3)) * .35) * (.004 + .022 * t) + .008 * noise(q, 8)
        return np.maximum(np.abs(e - fo) - .0068, np.maximum(q[1] - y0, y1 + .055 * noise([a * 2.6, a * 0, a * 0], 2.3) + .020 * np.sin(a * 29 + 2 * np.sin(a * 5)) - q[1])) * .8
    s.add(p, f, A(-.40, .26, -.54), A(.40, 1.05, .54)); u2 = s.part('uwa', 'sack2', B)
    def f2(q): # 上の一枚：斜めに裂けた短い裾
        t = np.clip((y0 - q[1]) / (y0 - y1), 0, 1); a = np.arctan2(q[0], q[2]); rx_, rz_ = np.interp(t, [0, .3, 1], [.194, .242, .318]), np.interp(t, [0, .3, 1], [.260, .318, .432]); e = (L(q[0] / rx_, q[2] / rz_) - 1) * np.minimum(rx_, rz_); fo = (np.sin(a * 8 + 2.6 * np.sin(a * 2 + 2) + t) * .6 + np.sin(a * 19 + 3 * np.sin(a * 3 + 1)) * .3) * (.004 + .020 * t) + .007 * noise(q, 9)
        return np.maximum(np.abs(e - fo) - .0066, np.maximum(q[1] - y0 - .01, .70 + .13 * np.sin(a + .7) + .045 * noise([a * 3, a * 0, a * 0], 2.1) + .018 * np.sin(a * 31 + 2 * np.sin(a * 6)) - q[1])) * .8
    s.add(u2, f2, A(-.42, .48, -.54), A(.42, 1.06, .54))
    by = g.part('belt', ROPE, ['body']); Fb = np.minimum(g.d, 9.) # 注連縄ほどの太さの縄で、二人を腰で縛る
    for i in range(2): rope(g, by, on(Fb, g, ringpts(A(0, 1.036 + .040 * i, 0), A(.05 * (1 - 2 * i), 1, 0), .24, 28, 1.15, wob=.004, seed=i), .026), .0215, 44)
    # 首の間の俵
    c = A(0, 1.548, 0); r, h2 = .112, .300; w = g.sub(c - A(h2 + .06, 0, 0), c + A(h2 + .06, 0, 0), r=.17, h=.0056); w.dens = .9; tw = w.part('tawara', 'straw', ['body']); an = lambda q: np.arctan2(q[1] - c[1], q[2] - c[2])
    w.add(tw, lambda q: np.maximum(L(q[1] - c[1], q[2] - c[2]) - r * (1 - .10 * (np.abs(q[0]) / h2) ** 3) - .0045 * np.sin(an(q) * 30 + 2 * np.sin(q[0] * 9)) + .012 * np.exp(-(((np.abs(q[0]) - .150) / .016) ** 2)) + .012 * np.exp(-((q[0] / .016) ** 2)), np.abs(q[0]) - h2 - .010 * np.sin(an(q) * 11)) * .8, w.lo, w.lo + w.h * (w.n - 1)); tr = w.part('tnawa', ROPE, ['body'])
    for x in (-.150, 0, .150): [rope(w, tr, ringpts(c + A(x + (j - .5) * .021, 0, 0), (1, 0, 0), r - .002, 20), .0105, 70) for j in range(2)]
    for x in (1, -1): # 端は編んだ蓋。縄を十字に掛ける
        o = c + A(x * (h2 - .004), 0, 0); w.add(tw, lambda q: np.maximum(L(q[1] - o[1], q[2] - o[2]) - r * .97 - .003 * noise(q, 20), np.abs(q[0] - o[0]) - .013 - .003 * np.sin(L(q[1] - o[1], q[2] - o[2]) * 330)) * .8, *bb(o, r=r * 1.2), k=.004)
        for a in (.6, .6 + pi / 2): d = A(0, np.sin(a), np.cos(a)) * r * .96; rope(w, tr, np.array([o - d + A(-x * .05, 0, 0), o - d * .8 + A(x * .018, 0, 0), o + A(x * .021, 0, 0), o + d * .8 + A(x * .018, 0, 0), o + d + A(-x * .05, 0, 0)]), .0085, 70)
def maki(g, FS):
    for m, (F, hf, Jn, pt) in enumerate(FS):
        x = '2' if m else ''; h0 = hf((0, 1.6, 0)); u = [nrm(hf(q) - h0) for q in ((1, 1.6, 0), (0, 2.6, 0), (0, 1.6, 1))]; hl = lambda p: [sum((p[i] - h0[i]) * w[i] for i in range(3)) for w in u]; p = g.part('maki' + x, 'sack', ['head' + x, 'neck' + x])
        for i, (yy, wd, tl) in enumerate(((-.052, .026, .22), (-.086, .024, -.30), (-.122, .024, .16)) if m == 0 else ((.030, .024, .25), (.004, .022, -.28), (.052, .018, .10))): shell(g, p, F, h0 - .24, h0 + .22, lambda q: .009 + .0035 * i + .0028 * np.sin(q[1] * 210 + q[0] * 40), .0046, lambda q: (lambda z: np.abs(z[1] - yy - tl * z[0] * .5 + .004 * noise(q, 13)) - wd)(hl(q)), .002)
        kn = hf((.030 if m == 0 else -.02, 1.555 if m == 0 else 1.63, -.095)); [g.add(p, lambda q: path(q, bez(kn, kn + (h0 - hf((0, 1.6, .06))) * .7 + A(xx, .0, 0), kn + (h0 - hf((0, 1.6, .05))) + A(xx * 2., -.13, 0), 6), np.linspace(.012, .022, 6), .004, .3, tuple(-u[2])), *bb(kn, r=.19), k=.004) for xx in (.022, -.020)]
def nuno(t, sl, n1, n2):
    w = t.m('kon'); cloth(t, w, (.044, .047, .054), 5.5, .7, 9); t.lay(w * np.clip(sl - .15, 0, 1) * .55, (.42, .41, .39), .9)
    w = t.m('sack2'); cloth(t, w, (.105, .088, .066), 5., .8, 15); t.lay(w * np.clip(sl - .2, 0, 1) * .6, (.44, .43, .40), .9)
    w = t.m('sack'); cloth(t, w, (.175, .155, .120), 5., .6, 5); t.lay(w * ss(.0, .3, n1) * .45, (.060, .048, .034), .9); w = t.m('straw'); c, h, r = t.tex('thatch', 2.8, (.185, .155, .100), .5, 1.2); t.lay(w, c * (.45 + .55 * t.ao)[:, None], .88, 0, h * .0022); t.lay(w * ss(.05, .35, n1) * .5, (.070, .054, .034), .9); t.lay(t.m('sack', 'straw') * np.clip(sl - .25, 0, 1) * .75, (.50, .49, .46), .8)
# ==== 弔い女：波板に見えた裾と引き裾を、不揃いの襞へ。袖は肘から落ちる袂。頭の布は胸まで重なり、髪が膝へ届く
def mourner():
    return kae(people1.mourner,
        ("s.robe(hem=.015, flare=.40, folds=17, ragged=.02, back=.10, amp=1.15); s.sleeves(end=.92, wide=.14)", "koromo(s); tamoto(s)"),
        ("- (.004 + .016 * t) * np.sin(an * 13 + 1.6 * np.sin(an * 3)) - .008 * noise(q, 7)", "- (.005 + .018 * t) * (np.sin(an * 5 + 2.4 * np.sin(an * 2 + .6)) * .7 + np.sin(an * 13 + 3.1 * np.sin(an * 3)) * .45) - .016 * noise(q, 6) - .007 * np.sin(y * 70 + 3 * np.sin(an * 2)) * np.exp(-(t / .30) ** 2)"),
        ("L(q[0] / (.125 + .135 * t ** .8)", "L(q[0] / (.125 + .185 * t ** .75)"), ("/ (.140 + .075 * t)) - 1", "/ (.140 + .110 * t)) - 1"), ("c[1] - .60 - .03 * np.sin(an * 7) - .10 * (np.cos(an) < 0) - y", "c[1] - .60 - .05 * np.sin(an * 5 + 1) - .022 * np.sin(an * 23) - .10 * ss(.3, -.3, np.cos(an)) - y"),
        ("np.abs(z[2] + (.010 + .022 * T_) * np.sin(z[0] / w * 11 + i * 0)) - .0075", "np.abs(z[2] + (.006 + .014 * T_) * (np.sin(z[0] / w * 5 + 2.2 * np.sin(z[0] / w * 2.1 + .5)) + .6 * np.sin(z[0] / w * 13 + 2 * np.sin(z[0] / w * 3)))) - .0068"),
        ("np.abs(z[0]) - w - .02 * np.sin(T_ * 40)", "np.abs(z[0]) - w * (1 - .25 * T_) - .030 * np.sin(T_ * 31 + 1.7 * np.sin(T_ * 13))"),
        ("z[1] - Ln - .01 - (.05 * np.sin(z[0] * 30) if i == 3 else 0)", "z[1] - Ln - .01 - (.10 * np.sin(z[0] * 37 + 2 * np.sin(z[0] * 21)) if i == 3 else 0)"),
        ("26000, 1536", "25990, 2048"))()
def koromo(s):
    g = s.g; Jn = s.Jn; wy = Jn['spine'][1]; hem = .015; p = g.part('robe', 'cloth_a', ['chest', 'body', 'hips', 'G0La', 'G0Ra', 'G0Lb', 'G0Rb']); hz, wz = Jn['hips'][2], Jn['spine'][2]
    s.hide_legs(wy - .10, hem + .13); shell(g, p, s.skin(), g.lo, g.lo + g.h * (g.n - 1), lambda q: .013 + .006 * np.sin(q[1] * 34 + q[0] * 26 + 3 * noise(q, 3)) + .005 * noise(q, 12), .0068, lambda q: np.maximum(q[1] - Jn['neck'][1] - .01, wy - .05 - q[1]), .004)
    def sk(q):
        y = q[1]; t = np.clip((wy - y) / (wy - hem), 0, 1); zc = wz + (hz * .6 + .02 - wz) * ss(0, .5, t) - .10 * t; rx_ = np.interp(t, [0, .22, .7, 1], [.176, .205, .290, .370]); rz_ = np.interp(t, [0, .22, .7, 1], [.152, .176, .270, .360]); a = np.arctan2(q[0] / rx_, (q[2] - zc) / rz_)
        fo = (np.sin(a * 6 + 2.6 * np.sin(a * 2 + 1) + t * 1.1) * .50 + np.sin(a * 13 + 3.2 * np.sin(a * 3 + 2) - t * .8) * .38 + np.sin(a * 27 + 4 * np.sin(a * 4)) * .14) * (.005 + .036 * t) + .008 * noise([a * 2.4, y * 3, a * 0], 1.7) * t; e = (L(q[0] / rx_, (q[2] - zc) / rz_) - 1) * np.minimum(rx_, rz_) - fo
        return np.maximum(np.abs(e) * .8 - .0070, np.maximum(y - wy, hem + .035 * noise([a * 3, a * 0, a * 0], 2.1) - y))
    g.add(p, sk, (-.46, max(hem - .05, g.lo[1]), hz - .60), (.46, wy + .01, hz + .50), k=.012); s.robe_ = p
def tamoto(s):
    s.sleeves(end=.90, wide=.055)
    for n, sd in (('L', 1), ('R', -1)): # 袂：前腕の下へ垂れる、口の開いた袋。先は破れる
        lg, FF, q, nm = s.AG['A0' + n]; b, c = A(*q['b']), A(*q['c']); u = nrm(c - b); a0, a1 = b + (c - b) * .02, b + (c - b) * .88; dn = nrm(A(0, -1, 0) + u * u[1]); sidev = np.cross(u, dn); Ln = np.linalg.norm(a1 - a0); k9 = s.g.sub(a0 + A(0, .06, 0), a1 + A(0, .06, 0), a0 - A(0, .34, 0), a1 - A(0, .40, 0), r=.09, h=.0060); p = k9.part('tamoto' + n, 'cloth_a', [nm + 'b'])
        def f(z):
            v = [z[i] - a0[i] for i in range(3)]; x = sum(v[i] * u[i] for i in range(3)) / Ln; y = sum(v[i] * dn[i] for i in range(3)); w = sum(v[i] * sidev[i] for i in range(3)); xc = np.clip(x, 0, 1); dp = .15 + .20 * xc + .030 * np.sin(x * 9 + sd) + .014 * np.sin(x * 31); t = np.clip(y / dp, 0, 1); hw = .056 * (1 - t) ** .7 + .012; wv = (.010 + .016 * t) * np.sin(x * 7 + t * 2.5 + sd) + .006 * np.sin(x * 19 + t * 4)
            top = np.sqrt(np.minimum(y, 0) ** 2 + w ** 2) - .062; e = np.where(y < 0, top, np.abs(w - wv) - hw); return np.maximum(np.abs(e) - .0062, np.maximum(np.maximum(-x, x - 1) * Ln - .004, y - dp)) * .75
        k9.add(p, f, k9.lo, k9.lo + k9.h * (k9.n - 1))
if __name__ == '__main__':
    import numpy as np; dr = '--draft' in sys.argv; a = [x for x in sys.argv[1:] if x[0] != '-']; out = a[0]; os.makedirs(out, exist_ok=True)
    for n in a[1:]:
        d = globals()[n](); core.bake('c_' + n, d, out, dr)
        if not dr: # 2048 で焼いて 1024 へ縮める（向きは縮めた後に長さを戻す）。h/ は半分
            from PIL import Image
            os.makedirs(out + '/h', exist_ok=True)
            for m, q1, q2 in (('color', 86, 82), ('orm', 82, 80), ('normal', 86, 82)):
                f = f'{out}/c_{n}_{m}.webp'; im = np.asarray(Image.open(f).convert('RGB'), np.float32) / 255
                def chijimu(i, T): r = i.shape[0] // T; i = i.reshape(T, r, T, r, 3).mean((1, 3)); v = i * 2 - 1; return (v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6)) * .5 + .5 if m == 'normal' else i
                sv = lambda i, f, q: Image.fromarray((np.clip(i, 0, 1) * 255 + .5).astype(np.uint8)).save(f, quality=q, method=6)
                sv(chijimu(im, 1024), f, q1); sv(chijimu(im, 512), f'{out}/h/c_{n}_{m}.webp', q2)
