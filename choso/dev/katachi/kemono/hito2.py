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
    d = dict(vars(people1)); d.update(globals()); exec(s, d); return d[fn.__name__]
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
        ("s.hair(line=.01, bun=True); s.band(1.632, .020, 'cloth_c'); s.wraps(('AR', 'GL'), 'cloth_c', .30, .85)", "hoikamuri(s); s.wraps(('AR', 'AL'), 'cloth_c', .20, .88); s.wraps(('GL', 'GR'), 'cloth_c', .60, .93)"),
        ("cloth_b=(.135, .120, .095)", "cloth_b=(.040, .031, .024)"),
        ("cloth_a=(.060, .082, .098)", "cloth_a=(.066, .077, .084)"),
        ("col=dict(net=(.165, .140, .100))", "col=dict(net=(.165, .140, .100), straw=(.215, .165, .090), clay=(.060, .105, .085))"),
        ("t.lay(t.m('lead')", "t.lay(t.m('uki'), np.array([.050, .100, .078]) * (1 + .6 * n1[:, None]), .16, 0); t.lay(t.m('koshi1', 'koshi2') * ss(-.05, .3, n1) * .55, (.060, .048, .030), .9); t.lay(t.m('lead')"),
        ("26000, 1536", "25990, 2048"))()
def momohiki(s):
    """継ぎの当たった太い股引：膝の下まで。横の皺は膝の裏と裾へ寄り、裾はほつれる"""
    for n in 'LR':
        lg, FF, q, nm = s.LG[n]; a, b, c = A(*q['a']), A(*q['b']), A(*q['c']); u = nrm(c - b); Ln = np.linalg.norm(c - b); p = lg.part('trous' + n, 'cloth_b', [nm + 'a', nm + 'b']); al = lambda z: sum((z[i] - b[i]) * u[i] for i in range(3)); an = lambda z: np.arctan2(z[0] - b[0], z[2] - b[2])
        shell(lg, p, FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda z: .024 + .016 * ss(-.05, .20, al(z)) + shiwa(al(z), an(z), z), .0066, lambda z: al(z) - Ln * .56 + .030 * np.sin(an(z) * 7 + 2 * np.sin(an(z) * 3)), .003)
    g = s.g; p = g.part('trousT', 'cloth_b', ['hips', 'G0La', 'G0Ra']); hy = s.Jn['hips'][1]; shell(g, p, s.skin(), g.lo, g.lo + g.h * (g.n - 1), lambda z: .018 + .006 * np.sin(z[1] * 40 + z[0] * 30), .0065, lambda z: np.maximum(z[1] - hy - .10, hy - .16 - z[1]), .004)
def hoikamuri(s):
    """頬かむり：頭の後ろへ余りが垂れ、額と頬に折り返しの縁、顎で結ぶ。顔は開き、髭と前髪が見える"""
    s.hair(line=.0, bun=False); g = s.g; p = g.part('hoika', 'cloth_c', ['head', 'neck']); h0, u = s.hu(); n0 = s.Jn['neck']
    kao = lambda z: (np.sqrt((z[0] / .066) ** 2 + ((z[1] + .022) / .082) ** 2) - 1) * .066 # 顔の窓からの隔たり
    m = lambda q: (lambda z: np.where(z[2] > .012, .004 - kao(z), -.01))(s.hl(q)); hd = lambda q: (lambda z: .017 + .009 * np.sin(z[1] * 62 + 5 * z[2] * 9 + 2.4 * np.sin(z[0] * 30)) * ss(.03, -.03, z[2]) + .004 * np.sin(z[1] * 130 - z[2] * 90) + .010 * np.exp(-(np.where(z[2] > .012, kao(z), 1.) / .013) ** 2) + .004 * noise(q, 15))(s.hl(q))
    shell(g, p, s.F, h0 - .36, h0 + .26, hd, .0066, lambda q: np.maximum(m(q), n0[1] - .035 + .018 * np.sin(np.arctan2(q[0], q[2]) * 5) - q[1]), .004)
    B = s.hf((0, 1.615, -.085)); g.add(p, lambda q: ell(q, B + A(0, .012, -.030), (.062, .058, .055)) + .010 * np.sin(q[1] * 90 + q[0] * 45) + .008 * noise(q, 13), *bb(B, r=.13), k=.022); kn = s.hf((0, 1.478, .088)); g.add(p, lambda q: ell(q, kn, (.020, .017, .017)), *bb(kn, r=.05), k=.006)
    for x in (1, -1): g.add(p, lambda q: path(q, bez(kn, kn + A(x * .035, -.005, .025), kn + A(x * .050, -.085, .018), 6), np.linspace(.010, .019, 6), .003, .3, (0, .2, 1)), *bb(kn, r=.13), k=.004)
    s.beard(.085, 34, HAIR)
def koshimino(s):
    y = s.Jn['spine'][1] - .035; z = s.Jn['hips'][2]; g = s.g.sub(A(0, y, z), A(0, .60, z + .06), r=.40, h=.0062); g.dens = 1.15; B = ['hips', 'G0La', 'G0Ra']
    mino(g, 'koshi1', 'straw', B, ((0, y - .01, z + .015), .168, .150), ((0, .600, z + .07), .285, .285), 40, 3, .030); mino(g, 'koshi2', 'straw', B, ((0, y + .012, z + .012), .176, .158), ((0, .790, z + .05), .262, .250), 34, 5, .026, uchi=False)
def ukidama(s):
    y = s.Jn['spine'][1] - .03
    for x, d, r in ((.115, .17, .058), (.205, .10, .046), (.02, .23, .050)):
        o = A(x, y, s.Jn['spine'][2] - .175); c = o + A(x * .25, -d, -.085); q9 = s.g.sub(o, c, r=.09, h=.0048); p = q9.part('uki%d' % int(d * 100), 'uki', ['hips']); q9.add(p, lambda q: L(*[q[i] - c[i] for i in range(3)]) - r, *bb(c, r=r * 1.4)); t = q9.part('ut%d' % int(d * 100), ROPE, ['hips'])
        for m in ((1, 0, 0), (0, 0, 1), (.6, 1, .5)): rope(q9, t, ringpts(c, m, r + .002, 12), .0058, 110)
        rope(q9, t, bez(o, (o + c) / 2 + A(0, .03, -.03), c + A(0, r, 0), 6), .0070, 90)
# ==== 鎚打ち：肌に見えた太い股引を黒く厚い物へ替え、腰から腿の後ろを、焼け焦げた革と布の腰巻で覆う
def hammerer():
    return kae(people1.hammerer,
        ("s.trousers('cloth_b', end=.55, amp=1.2)", "momohiki(s); koshimaki(s)"),
        ("s.wraps(('AR',), 'leather', .42, .90, .010, 7)", "s.wraps(('AR',), 'leather', .42, .90, .010, 7); s.wraps(('GL', 'GR'), 'cloth_c', .58, .93)"),
        ("ho = ss(.30, .36, t.noise(17, 2, 88)) * t.m('apron', 'bib')", "t.lay(t.m('trousL', 'trousR', 'trousT'), t.col * .42, .88); t.lay(t.m('koshimaki') * ss(-.02, .25, n1) * .6, (.026, .020, .016), .8); ho = ss(.30, .36, t.noise(17, 2, 88)) * t.m('apron', 'bib', 'koshimaki')"),
        ("cloth_c=(.060, .052, .045)", "cloth_c=(.165, .150, .128)"),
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
        ("s.trousers('cloth_b', end=.7)", "momohiki(s)"),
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
        ("    bg = g.part('bells', 'brass', ['hips'])", "    kusazuri(g, Jn, yb)\n    bg = g.part('bells', 'brass', ['hips'])"),
        ("tris=30000, tex=2048", "tris=29500, tex=2048"))()
def futomomo(lg, FF, q, nm):
    b, c = A(*q['b']), A(*q['c']); u = nrm(c - b); Ln = np.linalg.norm(c - b); al = lambda z: sum((z[i] - b[i]) * u[i] for i in range(3)); an = lambda z: np.arctan2(z[0] - b[0], z[2] - b[2])
    shell(lg, lg.part('momo' + nm, 'hide', [nm + 'a', nm + 'b']), FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda z: .020 + 1.25 * shiwa(al(z), an(z), z), .0066, lambda z: al(z) - Ln * .38 + .018 * np.sin(an(z) * 5), .003)
def kusazuri(g0, Jn, yb):
    y0, y1, z0 = yb - .02, .555, Jn['hips'][2]; g = g0.sub(A(0, y0, z0), A(0, y1, z0), r=.50, h=.0066); g.dens = 1.05; p = g.part('kusa', 'hide', ['hips', 'G0La', 'G0Ra']); n = 11; st = g.part('byou', 'brass', ['hips', 'G0La', 'G0Ra']); rr = lambda t: (np.interp(t, [0, .25, 1], [.262, .310, .372]), np.interp(t, [0, .25, 1], [.262, .300, .352]))
    for i in range(n): # 一枚ずつの革。端が重なり、裾は不揃い
        a0 = (.62 + (2 * pi - 1.24) * (i + .5) / n); w = (2 * pi - 1.24) / n * .60; yb_ = y1 + .050 * np.sin(i * 2.3) + .055 * abs(np.cos(a0 / 2)); lift = .010 * (i % 2)
        def f(q):
            t = np.clip((y0 - q[1]) / (y0 - y1), 0, 1); rx_, rz_ = rr(t); a = np.arctan2(q[0] / rx_, (q[2] - z0 - .01) / rz_); da = np.arctan2(np.sin(a - a0), np.cos(a - a0)); e = (L(q[0] / rx_, (q[2] - z0 - .01) / rz_) - 1) * np.minimum(rx_, rz_) - lift - .012 * np.cos(da / w * 1.5) - .012 * np.sin(t * 5 + i) * t - .004 * noise(q, 9); return np.maximum(np.maximum(np.abs(e) - .0074, (np.abs(da) - w) * .30), np.maximum(q[1] - y0, yb_ + .030 * (da / w) ** 2 - q[1])) * .8
        c = A(np.sin(a0) * .33, (y0 + y1) / 2, z0 + np.cos(a0) * .32); g.add(p, f, c - A(.20, .26, .20), c + A(.20, .26, .20), k=.002)
        for t in (.42, .62, .82):
            for sg in (-.55, .55): rx_, rz_ = rr(t); a = a0 + sg * w; y = y0 - (y0 - y1) * t; k = 1 + (lift + .016) / .31; o = A(np.sin(a) * rx_ * k, y, z0 + .01 + np.cos(a) * rz_ * k); g.add(st, lambda q: L(*[q[j] - o[j] for j in range(3)]) - .0125, *bb(o, r=.02), k=.002)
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
