"""甲殻：蟹・宿借・大具足・高脚。脚は節ごとに固い殻で、関節は殻が殻へ入り込む"""
from core import *
SHELL, FLESH, SALT, EYE, BARN, TIP, HAIR = 'shell', 'flesh', 'salt', 'eye', 'barn', 'tip', 'hair'

def segment(g, pid, a, b, ra, rb, up, flat=.62, ridge=0., seed=0, socket=True, k=.012):
    """殻の節：縦に平たく、根もとは関節に入り、先で口が開く。稜に沿って低い溝"""
    a, b = A(*a), A(*b); d = nrm(b - a); u = nrm(A(*up) - d * (A(*up) @ d)); w = np.cross(d, u); ln = np.linalg.norm(b - a); M = np.stack([w, d, u])
    def f(p):
        q = loc(p, a, M); t = np.clip(q[1] / ln, 0, 1); r = ra + (rb - ra) * t; r = r * (1 + .22 * np.sin(np.clip(t * 1.05, 0, 1) * pi) - .30 * ss(.12, 0, t) + .10 * ss(.88, 1, t)); c = np.clip(q[1], ra * .2, ln - rb * .15)
        e = L(q[0] / flat, q[2]) ; n = (np.abs(q[0] / flat) ** 2.5 + np.abs(q[2]) ** 2.5 + 1e-12) ** (1 / 2.5); dd = np.maximum(n - r, 0) * 0 + (n - r) * flat ** .5; cap_ = np.abs(q[1] - ln / 2) - ln / 2 + .0; dd = smax(dd, cap_, r.min() * .5 + .004)
        return dd + ridge * .5 * np.exp(-((np.abs(q[0] / flat) - r * .55) / (r * .13)) ** 2) * ss(.08, .2, t) * ss(.97, .85, t)
    g.add(pid, f, *bb(a, b, r=max(ra, rb) * 1.7), k=k)
def ball(g, pid, c, r, k=.0): g.add(pid, lambda p: L(*[p[i] - c[i] for i in range(3)]) - r, *bb(c, r=r + .03), k=k)
def spine(g, pid, c, d, ln, r, k=.004):
    c = A(*c); g.add(pid, lambda p: rcone(p, c - nrm(d) * r * .5, c + nrm(d) * ln, r, r * .12), *bb(c, c + nrm(d) * ln, r=r + .02), k=k)

def crab_leg(J, s, i, hip, az, R, H, side):
    """脚一本の関節。R=(膝,足首,先)の外への距離、H=同じく高さ"""
    d = A(s * np.cos(az), 0, np.sin(az)); h = A(*hip); o = [h]
    for r, y in zip(R, H): o.append(A(h[0], 0, h[2]) + d * r + A(0, y, 0))
    for k, q in zip('abc', o): J[f'L{side}{i}{k}'] = tuple(q)
    return o, d

def claw(g, J, tails, s, side, P, size, mats, seed, teeth=7, rough=.0):
    """鋏：腕・手首・掌・動く指。掌は厚い楕円の箱、指の内側に不揃いの臼歯。戻り値は部位番号"""
    sh, el, wr, tip = [A(*q) for q in P]; n = f'C{side}'; J[n + 'a'] = tuple(sh); J[n + 'b'] = tuple(el); J[n + 'c'] = tuple(wr); d = nrm(tip - wr); Ln = np.linalg.norm(tip - wr); up = A(0, 1, 0); g0 = g; g = g0.sub(sh, el, r=.16 * size, h=g0.h * .9); up = nrm(up - d * (up @ d)); w = np.cross(d, up) # w=厚みの向き
    a = g.part(n + 'arm', mats, [n + 'a']); segment(g, a, sh, el, .055 * size, .082 * size, (0, 1, 0), .72, .010, k=.01); ball(g, a, sh, .062 * size, .02)
    for t in (.35, .6, .82): spine(g, a, sh + (el - sh) * t + A(0, .070 * size, 0), (s * .1, 1, .3), .035 * size, .014 * size)
    g = g0.sub(el, wr, r=.17 * size, h=g0.h * .9); b = g.part(n + 'wrist', mats, [n + 'b']); mid = (el + wr) / 2; g.add(b, lambda p: ell(p, mid, A(.082, .080, .088) * size), *bb(mid, r=.13 * size), k=0); [spine(g, b, mid + A(-s * .055 * size, .045 * size * q, .02), (-s * 1, .5 * q, .4), .045 * size, .017 * size) for q in (1, .1)]
    gh = g = g0.sub(wr, tip, r=.24 * size, h=g0.h * .8); gf = g0.sub(wr, tip, r=.26 * size, h=g0.h * .75); M = np.stack([w, d, up]); h0 = .132 * size; c = g.part(n + 'hand', mats, [n + 'c'])
    def hand(p):
        q = loc(p, wr, M); t = q[1] / Ln; y = np.clip(t, 0, 1); hh = h0 * (.52 + .62 * np.sin(np.clip(y * 1.9 + .12, 0, 1.75)) ** .9) ; hh = np.where(y < .52, hh, hh); th = .60 * hh * (1 - .25 * y)
        z = q[2] + .03 * size * np.sin(y * 3); F = ((np.abs(q[0]) / np.maximum(th, .004)) ** 2.3 + (np.abs(z) / np.maximum(hh, .004)) ** 2.3 + 1e-9) ** (1 / 2.3) - 1; dd = F * th * .85; return smax(smax(dd, q[1] - Ln * .56, .03 * size), -q[1] - .005, .03 * size)
    g.add(c, hand, *bb(wr, tip, r=h0 * 1.9), k=0)
    # 動かない指（下）と動く指（上）
    def finger(sgn, top):
        b0 = wr + d * Ln * .46 + up * h0 * (.46 if top else -.44); b1 = wr + d * Ln * .80 + up * h0 * (1.22 if top else -.86); b2 = tip + up * h0 * (.02 if top else -.10); return bez(b0, b1, b2, 9)
    fx = finger(0, 0); rr = np.linspace(.58, .08, 9) ** .95 * h0 * .74; g.add(c, lambda p: path(p, fx, rr, .01 * size, .72, w), *bb(*fx, r=h0), k=.03 * size); mv = finger(0, 1); J[n + 'd'] = tuple(mv[0]); g = gf; e = g.part(n + 'finger', mats, [n + 'd']); r2 = np.linspace(.52, .07, 9) ** .95 * h0 * .68; g.add(e, lambda p: path(p, mv, r2, .008 * size, .74, w), *bb(*mv, r=h0), k=0); ball(g, e, mv[0], h0 * .40, .015)
    R = np.random.default_rng(seed)
    for F, pid, sg, rad in ((fx, c, 1, rr), (mv, e, -1, r2)):
        for i in range(1, teeth):
            t = i / teeth * 7.4; j = int(t); q = F[j] + (F[min(j + 1, 8)] - F[j]) * (t - j); s_ = rad[j] * R.uniform(.34, .62) * (1.35 if i % 3 == 1 else .8); o = q + up * sg * rad[j] * .78; (gh if pid == c else gf).add(pid, lambda p: ell(p, o, A(s_ * .8, s_, s_ * .9)), *bb(o, r=s_ + .02), k=.006 * size)
    tails[n + 'a'] = tuple(el); tails[n + 'b'] = tuple(wr); tails[n + 'c'] = tuple(tip); tails[n + 'd'] = tuple(b := mv[-1]); return gh, gf

def carapace(h, a, b, ct, cb, y0, front=.0, wide=.12, n=2.35, lobes=1.):
    """甲：前が広い。胃・心・鰓の膨らみと、その間の溝"""
    def f(p):
        x, y, z = p[0], p[1] - y0, p[2]; aa = a * (1 + wide * np.clip(z / b, -1, 1) - .10 * ss(.55, 1, z / b)); X = np.abs(x) / aa; Z = np.abs(z - front) / b; c = np.where(y > 0, ct, cb); k = ((X ** n + Z ** n + 1e-9) ** (2.15 / n) + (np.abs(y) / c) ** 2.15 + 1e-9) ** (1 / 2.15) - 1; d = field(k, h)
        G = lambda cx, cz, sx, sz: np.exp(-((np.abs(x) - cx * a) / (sx * a)) ** 2 - ((z - cz * b) / (sz * b)) ** 2); u = ss(0, .10 * ct, y)
        bul = .034 * G(0, .34, .26, .30) + .028 * G(0, -.42, .20, .22) + .034 * G(.56, -.10, .26, .42) + .018 * G(.34, .66, .13, .16); gro = .020 * np.exp(-((np.abs(x) - a * (.30 + .10 * np.sin(z / b * 3))) / (.045 * a)) ** 2) * ss(-.85, -.5, z / b) * ss(.75, .4, z / b) + .018 * np.exp(-((z + b * .10 - .12 * b * (np.abs(x) / a) * 2) / (.055 * b)) ** 2) * ss(.62, .4, np.abs(x) / a)
        return d - (bul - gro) * u * lobes * (a / .58)
    return f

def saltcrab():
    """塩負い蟹。甲幅1.2m。鋏は左が大きい。背に岩塩の山"""
    h = .0056; g = Sculpt((-1.42, -.03, -.98), (1.42, 1.36, 1.22), h); J = {}; par = {}; T = {}; y0 = .52; J['body'] = (0, y0, 0); T['body'] = (0, y0, .3); a, b = .58, .43
    top = g.part('carapace', SHELL, ['body']); g.add(top, carapace(h, a, b, .235, .15, y0), (-.80, y0 - .24, -.60), (.80, y0 + .34, .60))
    # 前と横の縁の棘
    for s in (1, -1):
        for i, t in enumerate(np.linspace(.42, 1.42, 7)): c = A(s * np.sin(t) * a * 1.08, y0 + .012, np.cos(t) * b * .97); spine(g, top, c, (s * np.sin(t), .10, np.cos(t) * .9 + .25), .050 + .022 * (i > 3), .026, .012)
        for x in (.055, .13): spine(g, top, (s * x, y0 + .035, b * .97), (s * .15, .05, 1), .045, .020, .010)
    # 目のくぼみと柄
    for s, n in ((1, 'L'), (-1, 'R')):
        c = A(s * .205, y0 + .045, b * .955); g.cut(lambda p: ell(p, c, (.066, .040, .06)), *bb(c, r=.1)); e0 = A(s * .15, y0 + .040, b * .88); e1 = A(s * .225, y0 + .115, b * 1.05); J['eye' + n] = tuple(e0); T['eye' + n] = tuple(e1); q = g.part('stalk' + n, SHELL, ['eye' + n]); ge = g.sub(e0, e1, r=.07, h=h * .5); ge.dens = 3.; ge.add(q, lambda p: rcone(p, e0, e1, .017, .021), *bb(e0, e1, r=.05), k=.006); w = g.part('eye' + n, EYE, ['eye' + n]); ge.add(w, lambda p: ell(p, e1 + A(s * .004, .012, .010), (.028, .034, .027)), *bb(e1, r=.06))
    # 腹の節と口の扉（顎脚）
    ab = g.part('belly', SHELL, ['body']); g.add(ab, lambda p: ell(p, (0, y0 - .075, b * .52), (.33, .105, .215)), (-.42, y0 - .24, 0), (.42, y0 + .08, .55), k=.035)
    for s in (1, -1): g.add(ab, lambda p: ell(p, (s * .27, y0 - .06, b * .62), (.13, .070, .13)), *bb((s * .27, y0 - .06, b * .6), r=.2), k=.03)
    for i in range(6): z = -.34 + i * .105; w = .20 - .022 * i; g.add(ab, lambda p: ell(p, (0, y0 - .125 + .01 * i, z), (w, .040, .062)), (-.26, y0 - .2, z - .1), (.26, y0 - .05, z + .1), k=.004)
    for s, n in ((1, 'L'), (-1, 'R')):
        c = A(s * .049, y0 - .078, b * 1.000); J['mx' + n] = (s * .108, y0 - .08, b * .90); g0 = g; g = g0.sub(c, r=.15, h=h * .5); g.dens = 3.5; T['mx' + n] = tuple(c); q = g.part('mouth' + n, SHELL, ['mx' + n]); 
        def door(p):
            x, y, z = (p[0] - c[0]) * s, p[1] - c[1], p[2] - c[2]; w = .054 * (1 - .28 * ss(-.02, .080, y) - .34 * ss(-.02, -.095, y)); r_ = ((np.abs(x) / w) ** 2.6 + (np.abs(y) / .082) ** 2.6) ** (1 / 2.6) - 1; sh = np.abs(z - .010 + 6.5 * x * x + 3.2 * y * y + .006 * np.exp(-((x - .010) / .007) ** 2) - .0035 * np.sin(y * 70) * ss(.03, -.02, y)) - .008; return smax(r_ * .036, sh, .010)
        g.add(q, door, *bb(c, r=.12)); m0 = c + A(s * .006, .072, .004); PP = bez(m0, m0 + A(-s * .030, .030, .040), m0 + A(-s * .040, -.050, .046), 7); g.add(q, lambda p: path(p, PP, np.linspace(.0155, .0065, 7), .004, .7), *bb(*PP, r=.03), k=.005)
        for j in range(9): b0 = PP[2 + j // 2] ; e1 = b0 + A(-s * .022, -.020 - .002 * j, .012 + .002 * (j % 3)); g.add(q, lambda p: rcone(p, b0, e1, .0030, .0014), *bb(b0, e1, r=.012), k=.002)
        g = g0
        P = bez(A(s * .092, y0 + .030, b * .97), A(s * .11, y0 + .13, b + .13), A(s * .24, y0 + .22, b + .30), 8); J['ant' + n] = tuple(P[0]); T['ant' + n] = tuple(P[-1]); g = g0.sub(*P, r=.05, h=h * .7); q = g.part('ant' + n, TIP, ['ant' + n]); g.add(q, lambda p: path(p, P, np.linspace(.0120, .0058, 8)), *bb(*P, r=.03), k=.003); g = g0
        [par.__setitem__(k + n, 'body') for k in ('eye', 'mx', 'ant')]
    # 歩く脚 4対
    LG = {}; HD = {}
    for s, n in ((1, 'L'), (-1, 'R')):
        for i, az in enumerate(np.radians([40, 12, -16, -47])):
            o, d = crab_leg(J, s, i, (s * np.cos(az) * a * .80, y0 - .055, np.sin(az) * b * .86), az, (.36, .660, .800), (.745, .300, .0), n); up = np.cross(d, A(0, 1, 0)); L_ = f'L{n}{i}'; kz = 1 - .08 * abs(i - 1.4)
            ga = g.sub(o[0], o[1], r=.12); gb = g.sub(o[1], o[2], r=.11); gc = g.sub(o[2], o[3], r=.10, h=h * .75); LG[L_] = (ga, gb, gc); pa = g.part(L_ + 'a', SHELL, [L_ + 'a']); segment(ga, pa, o[0], o[1], .048 * kz, .064 * kz, (0, 1, 0), .62, .012, k=.0); ball(ga, pa, o[0], .058 * kz, .012); ax = nrm(o[1] - o[0]); nv = nrm(np.cross(np.cross(ax, A(0, 1, 0)), ax))
            for t in (.3, .5, .7, .88): spine(ga, pa, o[0] + (o[1] - o[0]) * t + nv * .060 * kz, nv + ax * .6, .032, .012)
            pb = g.part(L_ + 'b', SHELL, [L_ + 'b']); k0 = nrm(o[2] - o[1]); cp = o[1] + k0 * .10; segment(gb, pb, o[1], cp, .062 * kz, .058 * kz, d, .66, .006, k=.0); segment(gb, pb, cp - k0 * .012, o[2], .053 * kz, .040 * kz, d, .52, .012, k=.004); ball(gb, pb, o[1], .052 * kz, .01)
            pc = g.part(L_ + 'c', TIP, [L_ + 'c']); Q = bez(o[2], o[2] + d * .075 - A(0, .16, 0), o[3], 8); gc.add(pc, lambda p: path(p, Q, np.array([.036, .037, .034, .029, .023, .017, .011, .006]) * kz, .004, .7, up), *bb(*Q, r=.06), k=0)
            par[L_ + 'a'] = 'body'; par[L_ + 'b'] = L_ + 'a'; par[L_ + 'c'] = L_ + 'b'; T[L_ + 'a'] = tuple(o[1]); T[L_ + 'b'] = tuple(o[2]); T[L_ + 'c'] = tuple(o[3])
    # 鋏
    for s, n, sz, P in ((1, 'L', 1.28, ((.36, y0 - .01, .30), (.76, y0 + .05, .44), (.84, y0 + .02, .62), (.44, y0 - .12, 1.22))), (-1, 'R', .86, ((-.35, y0 - .01, .31), (-.68, y0 + .03, .48), (-.72, y0 + .0, .62), (-.38, y0 - .10, 1.06)))):
        HD[n] = claw(g, J, T, s, n, P, sz, SHELL, 3 + s, 9 if s > 0 else 8); m = f'C{n}'; par.update({m + 'a': 'body', m + 'b': m + 'a', m + 'c': m + 'b', m + 'd': m + 'c'})
    # 粒、藤壺、塩
    ids = {p[0]: i for i, p in enumerate(g.parts)}; shell = [i for i, p in enumerate(g.parts) if p[1] == SHELL]
    def gran(q): n = noise([q[0], q[1], q[2]], 46); m = noise([q[0] + 5, q[1], q[2] + 3], 21); return .0034 * np.clip(n * 1.8 - .25, 0, 1) + .0042 * np.clip(m * 2 - .45, 0, 1) + .003 * fbm([q[0], q[1], q[2]], 6, 2)
    for q in g.layers: q.bump(gran, q.lo, q.lo + q.h * (q.n - 1), shell)
    R0 = lambda x, z, y=1.3: (lambda R: ((R.uniform(-x, x), y, R.uniform(*z)), (R.normal(0, .1), -1, R.normal(0, .1))))
    sa = g.part('salt', SALT, ['body']); C = lambda p: ((p[0] / .40) ** 2 + ((p[2] + .06) / .29) ** 2)
    crust = lambda p: smax(np.abs(p[1] - (y0 + .245 - .25 * (p[0] ** 2 + (p[2] + .05) ** 2) * 1.6 + .030 * fbm(p, 5, 3))) - .048 * (1 - .6 * np.clip(C(p), 0, 1)), (C(p) - .82 - .5 * fbm([p[0] + 3, p[1] * 0, p[2]], 5, 3)) * .20, .02) - .010 * fbm(p, 13, 3) - .004 * np.abs(noise(p, 34)); g.add(sa, crust, (-.55, y0 + .02, -.50), (.55, y0 + .42, .32), k=.010)
    pts = scatter(g, 4, 210, lambda R: ((lambda t, r: (np.cos(t) * r * .42, 1.3, np.sin(t) * r * .30 - .05))(R.uniform(0, 6.3), R.random() ** .6), (0, -1, 0)), [sa, top]); halite(g, sa, [(c - n_ * .010, n_, q) for c, n_, q in pts], 5, (.007, .030), n=(3, 8)); big = scatter(g, 14, 16, lambda R: ((R.uniform(-.30, .30), 1.3, R.uniform(-.24, .14)), (0, -1, 0)), [sa], .07); halite(g, sa, [(c - n_ * .020, n_, q) for c, n_, q in big], 15, (.026, .058), n=(2, 4), k=.006)
    pts = scatter(g, 9, 26, lambda R: ((R.uniform(-.7, .7), 1.3, R.uniform(-.55, .3)), (0, -1, 0)), [top]); halite(g, sa, pts, 6, (.008, .026), n=(1, 4))
    ba = g.part('barn', BARN, ['body']); pts = [];
    for k in range(9): c0 = np.random.default_rng(40 + k); cx = c0.uniform(-.55, .55); cz = c0.uniform(.02, .38); pts += scatter(g, 50 + k, 7, lambda R: ((cx + R.normal(0, .045), 1.3, cz + R.normal(0, .04)), (0, -1, 0)), [top], .016)
    barnacles(g, ba, pts, 8, (.011, .027))
    for i, (q, nm) in enumerate(((HD['L'][0], 'CLhand'), (HD['R'][0], 'CRhand'), (LG['LL1'][1], 'LL1b'), (LG['LR2'][1], 'LR2b'), (LG['LL2'][0], 'LL2a'), (LG['LR0'][0], 'LR0a'))):
        c0 = (q.lo + q.h * q.n / 2); ex = q.h * q.n / 2; bone = g.parts[ids[nm]][2][0]; R_ = np.random.default_rng(80 + i); mid = c0 + ex * R_.uniform(-.3, .3, 3); src = lambda R: (A(mid[0] + R.normal(0, .05), c0[1] + ex[1] - .01, mid[2] + R.normal(0, .05)), (0, -1, 0))
        pp = scatter(q, 70 + i, 8, src, [ids[nm]], .015); bn = g.part('barn' + nm, BARN, [bone]); barnacles(q, bn, pp, 9 + i, (.008, .02)); pp = scatter(q, 170 + i, 7, src, [ids[nm]], .01); sn = g.part('salt' + nm, SALT, [bone]); halite(q, sn, pp, 19 + i, (.005, .018), n=(2, 5))
    def paint(t):
        n1 = t.noise(3.5); n2 = t.noise(14, 3, 1); n3 = t.noise(60, 2, 2); up = np.clip(t.N[:, 1], -1, 1); sh = t.m(SHELL); tip = t.m(TIP); bn = t.m(BARN); sl = t.m(SALT); ey = t.m(EYE)
        c, hh, r = t.tex('coral_gravel', 2.6, (.105, .034, .020), .35, .8); c2, h2, _ = t.tex('lichen_rock', 3.2, (.060, .030, .026), .4, .7); w = np.clip(.5 + n1 * 1.6, 0, 1)[:, None]; col = c * (1 - w) + c2 * w; belly = ss(-.15, -.7, up)[:, None]; col = col * (1 - belly) + np.array([.30, .215, .15]) * (.75 + .5 * hh[:, None]) * belly
        spot = ss(.18, .34, n2)[:, None]; col = col * (1 - .55 * spot) + np.array([.23, .105, .055]) * .55 * spot; t.lay(sh, col, .40 + .30 * r - .10 * w[:, 0], 0, hh * .0016 + h2 * .0007 + n3 * .0004)
        ct, ht, rt = t.tex('shell_floor_01', 5., (.030, .021, .018), .5); tp = t.P[:, 1]; t.lay(tip, ct + np.array([.10, .045, .022]) * ss(.14, .34, tp)[:, None], .30 + .2 * rt, 0, ht * .0006)
        claws = t.m('CLfinger', 'CRfinger', 'CLhand', 'CRhand') * ss(.88, 1.02, t.P[:, 2] + n2 * .05); t.lay(claws * .85, np.array([.035, .024, .021]) * (1 + n3[:, None]), .28); tee = t.m('CLfinger', 'CRfinger', 'CLhand', 'CRhand') * np.clip(-t.cav2 * 2.4 - .5, 0, 1) * ss(.86, .95, t.P[:, 2]); t.lay(tee * .8, (.50, .43, .33), .35)
        edge = np.clip(-t.cav * 2.2 - .25, 0, 1) * sh; t.lay(edge * .5, np.array([.34, .19, .11]) * (.8 + .4 * hh[:, None]), .42)
        cb, hb, rb = t.tex('coral_stone_wall', 7., (.40, .36, .29), .5); t.lay(bn, cb * (.7 + .3 * ss(-.4, .3, up))[:, None], .75, 0, hb * .001); t.lay(np.clip(t.cav2 * 2.4 - .2, 0, 1) * bn, (.05, .045, .038), .8)
        cs, hs, rs = t.tex('salt', 1.7, (.70, .69, .665), .5, 1.0); t.lay(sl, cs * (.62 + .38 * t.ao)[:, None] * (1 + .35 * n2[:, None]), .26 + .4 * rs, 0, hs * .0014); t.lay(sl * np.clip(n1 * 2 + .1, 0, .7), np.array([.34, .235, .17]) * (.7 + .6 * hs[:, None]), .5); t.lay(sl * np.clip(t.cav2 * 2 - .1, 0, 1), (.42, .33, .26), .6)
        # 塩が凹みに白く残り、藻と泥が下へ溜まる
        dust = np.clip(t.cav2 * 1.8 + n2 * .9 - .15 + .35 * ss(.3, .9, up), 0, 1) * (1 - sl) * (1 - ey) * ss(.25, .55, t.P[:, 1]); t.lay(dust * .72, np.array([.60, .57, .52]) * (.8 + .3 * hh[:, None]), .78, None, hs * .0009)
        mud = ss(.42, .05, t.P[:, 1] + n1 * .22) * (1 - tip * .35); cm, hm, _ = t.tex('mud', 1.6, (.11, .088, .066)); t.lay(mud * .75, cm, .68, None, hm * .0016)
        alg = np.clip(n1 * 2.2 - .35, 0, 1) * ss(.1, -.4, up) * sh; t.lay(alg * .55, (.035, .042, .020), .5)
        t.lay(np.clip(t.cav2 * 2.6 - .35, 0, 1) * (1 - sl) * .7, (.022, .014, .011), .6); t.lay(ey, np.array([.008, .007, .009]), .06); t.col *= (.62 + .38 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=20000, tex=2048, alias=dict(head='mxL', chest='body', hips='body', handR='CRc', handL='CLc'), info=dict(kind='crab', legs=[f'L{n}{i}' for i in range(4) for n in 'LR'], claws=['CR', 'CL']))

def leg3(g, J, T, par, nm, hip, az, R, H, w, seg, tipw, flat=.62, hs=(.9, .9, .75), root='body'):
    """汎用の脚。seg(層, 部位, 始, 終, 太さ始, 太さ終, 上) で節の形を変える"""
    s = 1 if hip[0] >= 0 else -1; d = A(s * np.cos(az), 0, np.sin(az)); h0 = A(*hip); o = [h0] + [A(h0[0], 0, h0[2]) + d * r + A(0, y, 0) for r, y in zip(R, H)]; L_ = []
    for i, k in enumerate('abc'):
        q = g.sub(o[i], o[i + 1], r=w[i] * 2.2 + .03, h=g.h * hs[i]); pid = q.part(nm + k, SHELL if i < 2 else TIP, [nm + k]); seg(q, pid, o[i], o[i + 1], w[i], w[i + 1] if i < 2 else tipw, i, d); J[nm + k] = tuple(o[i]); T[nm + k] = tuple(o[i + 1]); par[nm + k] = root if i == 0 else nm + 'abc'[i - 1]; L_.append(q)
    return L_, o, d
def _hard(q, pid, a, b, ra, rb, i, d):
    if i == 2: n = nrm(b - a); Q = bez(a, (a + b) / 2 + d * .04 * np.linalg.norm(b - a), b, 8); q.add(pid, lambda p: path(p, Q, np.linspace(ra, rb, 8), .004, .7, tuple(np.cross(d, (0, 1, 0)))), *bb(*Q, r=ra + .03), k=0); return
    segment(q, pid, a, b, ra, rb, (0, 1, 0) if i == 0 else tuple(d), .64, .010, k=0); ball(q, pid, a, ra * .98, .01)
def slabs(g, pid, pts, seed, r=(.03, .09), k=.006, mat=None):
    """割れた鉱滓：薄い板と稜の立った塊"""
    R = np.random.default_rng(seed)
    for c, n, _ in pts:
        s = R.uniform(*r); M = axes(nrm(n + R.normal(0, .55, 3)), R.normal(0, 1, 3)); hh = s * A(R.uniform(.6, 1.2), R.uniform(.35, .9), R.uniform(.5, 1)); c = c + n * s * .10; pl = [(nrm(R.normal(0, 1, 3)), R.uniform(.55, .85) * s) for _ in range(4)]
        def f(p): q = loc(p, c, M); e = box(q, (0, 0, 0), hh, .002); [None for _ in ()]; return np.maximum.reduce([e] + [sum(q[i] * u[i] for i in range(3)) - w for u, w in pl])
        g.add(pid, f, *bb(c, r=s * 1.9), k=k)
def slagcrab():
    """鉱滓蟹。背に熱い滓を塗り重ねた、低く幅広い蟹。黒い硝子の板の隙間が赤い。鋏は槌のように厚い"""
    h = .0056; g = Sculpt((-.80, .12, -.62), (.80, 1.02, .66), h); J, T, par = {}, {}, {}; y0 = .46; J['body'] = (0, y0, 0); T['body'] = (0, y0, .3); a, b = .54, .45; top = g.part('carapace', SHELL, ['body']); g.add(top, carapace(h, a, b, .19, .15, y0, wide=.05, n=2.7, lobes=.7), (-.75, y0 - .24, -.62), (.75, y0 + .30, .62)); ab = g.part('belly', FLESH, ['body']); g.add(ab, lambda p: ell(p, (0, y0 - .06, b * .5), (.34, .11, .24)), (-.45, y0 - .24, -.1), (.45, y0 + .1, .6), k=.04)
    R0 = lambda R: ((R.uniform(-.55, .55), 1.0, R.uniform(-.48, .36)), (R.normal(0, .1), -1, R.normal(0, .1))); sl = g.part('slag', 'slag', ['body']); g.add(sl, lambda p: smax(np.abs(p[1] - (y0 + .215 - .55 * p[0] ** 2 - .50 * (p[2] + .04) ** 2 + .05 * fbm(p, 4, 3))) - .035, (p[0] / .56) ** 2 + ((p[2] + .05) / .46) ** 2 - .92 - .5 * fbm([p[0], p[1] * 0, p[2]], 4, 2), .03), (-.7, y0, -.6), (.7, y0 + .4, .5), k=.008); slabs(g, sl, scatter(g, 3, 70, R0, [sl, top]), 4, (.035, .105)); big = scatter(g, 8, 13, lambda R: ((R.uniform(-.34, .34), 1.0, R.uniform(-.34, .12)), (0, -1, 0)), [sl], .12); slabs(g, sl, big, 9, (.10, .17)); 
    for s, n in ((1, 'L'), (-1, 'R')):
        e0 = A(s * .13, y0 + .02, b * .90); e1 = A(s * .165, y0 + .075, b * 1.06); J['eye' + n] = tuple(e0); T['eye' + n] = tuple(e1); par['eye' + n] = 'body'; ge = g.sub(e0, e1, r=.06, h=h * .5); ge.dens = 2.6; ge.add(ge.part('stalk' + n, SHELL, ['eye' + n]), lambda p: rcone(p, e0, e1, .022, .024), *bb(e0, e1, r=.05), k=.004); ge.add(ge.part('eye' + n, EYE, ['eye' + n]), lambda p: ell(p, e1 + A(0, .006, .008), (.024, .022, .024)), *bb(e1, r=.05))
        c = A(s * .052, y0 - .075, b * 1.03); J['mx' + n] = (s * .11, y0 - .07, b * .92); T['mx' + n] = tuple(c); par['mx' + n] = 'body'; gm = g.sub(c, r=.13, h=h * .55); gm.dens = 2.6; q = gm.part('mouth' + n, SHELL, ['mx' + n]); gm.add(q, lambda p: smax(np.abs(p[2] - c[2] + 5 * (p[0] - c[0]) ** 2 + 3 * (p[1] - c[1]) ** 2) - .010, (((p[0] - c[0]) / .052) ** 4 + ((p[1] - c[1]) / .072) ** 4 - 1) * .02, .006), *bb(c, r=.11))
        for i, az in enumerate(np.radians([34, 6, -22, -50])): leg3(g, J, T, par, f'L{n}{i}', (s * np.cos(az) * a * .82, y0 - .05, np.sin(az) * b * .86), az, (.30, .56, .67), (.62, .24, 0), (.062, .070, .043), _hard, .009)
        P = ((s * .33, y0 - .01, .30), (s * .66, y0 + .03, .44), (s * .72, y0 - .01, .62), (s * .34, y0 - .10, 1.10)); hd, fg = claw(g, J, T, s, n, P, 1.14, SHELL, 12 + s, 5); m = f'C{n}'; par.update({m + 'a': 'body', m + 'b': m + 'a', m + 'c': m + 'b', m + 'd': m + 'c'}); hs = hd.part('slagh' + n, 'slag', [m + 'c']); c0 = hd.lo + hd.h * hd.n / 2; ids = [i for i, p in enumerate(g.parts) if p[0] == m + 'hand']; slabs(hd, hs, scatter(hd, 20 + s, 22, lambda R: (A(s * .55 + R.normal(0, .09), c0[1] + .5, .80 + R.normal(0, .12)), (0, -1, 0)), ids), 21 + s, (.025, .075))
    shell_ = [i for i, p in enumerate(g.parts) if p[1] == SHELL]; bm = lambda q: .004 * np.clip(noise(q, 30) * 1.7 - .2, 0, 1) - .004 * ss(.06, 0, np.abs(noise(q, 5)))
    for q in g.layers: q.bump(bm, q.lo, q.lo + q.h * (q.n - 1), shell_)
    def paint(t):
        n1, n2, n3 = t.noise(3, 4), t.noise(13, 4, 2), t.noise(48, 3, 3); sh, sl = t.m(SHELL, TIP), t.m('slag'); c, hh, r = t.tex('dark_rock', 2.4, (.030, .026, .025), .4, 1.2); t.lay(sh, c * (1 + .7 * n2[:, None]), .42 + .2 * r, 0, hh * .002 + n3 * .0010); t.lay(sh * ss(.0, .35, n1 + .3 * n2) * .7, np.array([.105, .038, .022]) * (.7 + .6 * hh[:, None]), .5); t.lay(sh * np.clip(-t.cav * 2.2 - .2, 0, 1) * .6, (.15, .085, .055), .45); c2, h2, r2 = t.tex('basalt', 2.2, (.022, .021, .023), .5, 1.2); t.lay(sl, c2, .12 + .5 * ss(-.15, .3, n2), 0, h2 * .0016 + n3 * .0004); t.lay(sl * np.clip(-t.cav * 1.8 - .1, 0, 1), (.085, .080, .078), .16); ho = np.clip(t.cav2 * 2.6 - .25, 0, 1) * (sl + sh * .5 * ss(y0, y0 + .15, t.P[:, 1])) * ss(-.25, .15, n1 + .25); t.lay(ho, np.array([.85, .13, .018]) * (.55 + .7 * ho[:, None]), .8); t.lay(ss(.55, 1., ho) * .6, (1., .34, .06), .85); fl = t.m(FLESH, EYE); t.lay(t.m(FLESH), np.array([.16, .075, .055]) * (1 + .5 * n2[:, None]), .4, 0, n3 * .001); t.lay(t.m(EYE), (.010, .006, .005), .06); ash = np.clip(ss(.3, .9, t.N[:, 1]) * .6 + n2 - .35, 0, 1) * (1 - ho); t.lay(ash * .45, (.17, .16, .155), .95); tee = t.m('CLfinger', 'CRfinger', 'CLhand', 'CRhand') * np.clip(-t.cav2 * 2.2 - .5, 0, 1) * ss(.8, .92, t.P[:, 2]); t.lay(tee * .7, (.30, .26, .22), .35); t.col *= (.5 + .5 * np.maximum(t.ao, ho))[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=21000, tex=2048, alias=dict(head='mxL', chest='body', hips='body', handR='CRc', handL='CLc'), info=dict(kind='crab', legs=[f'L{n}{i}' for i in range(4) for n in 'LR'], claws=['CR', 'CL']))

def _spin(q, pid, a, b, ra, rb, i, d):
    """細い脚：節の膨らみと、並んだ剛毛"""
    n = nrm(b - a); Ln = np.linalg.norm(b - a); q.add(pid, lambda p: (lambda r: L(r[0], r[2]) - np.interp(np.clip(r[1] / Ln, 0, 1), [0, .06, .2, .5, .9, 1.], [ra * 1.25, ra * 1.05, ra * .92, ra * .85, max(rb, ra * .5) * 1.0, rb * .9]) + np.maximum(np.abs(r[1] - Ln / 2) - Ln / 2, 0) * 1.2)(loc(p, a, axes(n))), *bb(a, b, r=ra * 1.6), k=0)
    R = np.random.default_rng(int(abs(a[0] * 911 + b[2] * 373)) % 9999); M = axes(n)
    for j in range(int(Ln / .030)): t = R.uniform(.05, .95); an = R.uniform(0, 6.28); o = a + n * Ln * t; u = nrm(M[0] * np.cos(an) + M[2] * np.sin(an) + n * .8); r0 = ra * .85; q.add(pid, lambda p: rcone(p, o + u * r0 * .5, o + u * (r0 + R.uniform(.02, .045)), .0036, .0014), *bb(o, r=r0 + .07), k=.002)
def rimeweaver():
    """霜蜘蛛。胴1.3m、脚を張ると5m。氷の粒を負った腹、八つの眼、帆を繕う前脚の鉤"""
    h = .0060; g = Sculpt((-.46, .62, -.98), (.46, 1.60, .52), h); J, T, par = {}, {}, {}; y0 = 1.02; J['body'] = (0, y0, 0); T['body'] = (0, y0, .3); ce = g.part('ceph', SHELL, ['body']); g.add(ce, lambda p: smin(ell(p, (0, y0, .02), (.215, .150, .25)), ell(p, (0, y0 + .045, .22), (.140, .110, .15)), .06) + .010 * np.exp(-(p[0] / .02) ** 2) * (p[1] > y0) * ss(.2, -.1, p[2]), (-.4, y0 - .3, -.35), (.4, y0 + .3, .5)); J['abd'] = (0, y0 + .02, -.22); T['abd'] = (0, y0 + .10, -.70); par['abd'] = 'body'; ga = g.sub((0, y0 + .12, -.55), r=.46, h=h); ap = ga.part('abdomen', FLESH, ['abd']); ga.add(ap, lambda p: smin(ell(p, (0, y0 + .13, -.58), (.265, .245, .355)), rcone(p, (0, y0 + .02, -.18), (0, y0 + .06, -.32), .045, .085), .05) + .016 * fbm(p, 5, 3) - .008 * np.sin((p[2] + .3 * p[1]) * 42) * ss(y0 + .1, y0 + .3, p[1]), ga.lo, ga.lo + ga.h * (ga.n - 1)); [ga.add(ap, lambda p: rcone(p, (s * .035, y0 + .02, -.90), (s * .055, y0 - .02, -1.0), .024, .010), *bb((s * .04, y0, -.95), r=.1), k=.02) for s in (1, -1)]
    ic = ga.part('rime', SALT, ['abd']); pts = scatter(ga, 5, 85, lambda R: ((R.normal(0, .14), y0 + .8, -.58 + R.normal(0, .19)), (0, -1, 0)), [ap]); R = np.random.default_rng(6)
    for c, n, _ in pts: u = nrm(n + R.normal(0, .35, 3) + A(0, .25, -.15)); ln = R.uniform(.03, .13) * (1.2 if R.random() < .3 else .7); ga.add(ic, lambda p: (lambda q: np.maximum(np.maximum(np.abs(q[0]), np.abs(q[0] * .5 + q[2] * .866)) * 1., np.abs(q[0] * .5 - q[2] * .866)) - .017 * np.clip(1.05 - q[1] / ln, 0, 1) + np.maximum(-q[1] - .01, 0))(loc(p, c, axes(u))) * .8, *bb(c, c + u * ln, r=.03), k=.003)
    ey = g.part('eyes', EYE, ['body'])
    for x, y, z, r in ((.030, .105, .335, .026), (.082, .098, .305, .018), (.055, .060, .352, .015), (.105, .058, .310, .013)):
        for s in (1, -1): g.add(ey, lambda p: L(p[0] - s * x, p[1] - y0 - y, p[2] - z) - r, *bb((s * x, y0 + y, z), r=.05), k=.001)
    for s, n in ((1, 'L'), (-1, 'R')):
        c0 = A(s * .052, y0 - .01, .33); J['mx' + n] = tuple(c0); c1 = c0 + A(s * .012, -.115, .07); T['mx' + n] = tuple(c1 + A(-s * .02, -.10, -.02)); par['mx' + n] = 'body'; gm = g.sub(c0, c1 + A(0, -.1, 0), r=.08, h=h * .6); gm.dens = 2.; q = gm.part('chel' + n, SHELL, ['mx' + n]); gm.add(q, lambda p: rcone(p, c0, c1, .044, .036), *bb(c0, c1, r=.07)); F = bez(c1 + A(s * .01, -.01, .015), c1 + A(s * .02, -.07, .05), c1 + A(-s * .035, -.115, -.01), 7); gm.add(gm.part('fang' + n, TIP, ['mx' + n]), lambda p: path(p, F, np.linspace(.016, .0022, 7), .003), *bb(*F, r=.03), k=.003)
        for i, az in enumerate(np.radians([62, 24, -18, -56])): lg = (1.18, 1.0, .96, 1.12)[i]; leg3(g, J, T, par, f'L{n}{i}', (s * np.cos(az) * .17, y0 - .03, np.sin(az) * .22), az, (.72 * lg, 1.42 * lg, 1.78 * lg), (1.78, .82, 0), (.040, .031, .023), _spin, .0055, hs=(.8, .75, .65))
    for q in g.layers: q.bump(lambda p: .0022 * np.clip(noise(p, 44) * 1.6, 0, 1), q.lo, q.lo + q.h * (q.n - 1), [i for i, p in enumerate(g.parts) if p[1] == SHELL])
    def paint(t):
        n1, n2, n3 = t.noise(3, 4), t.noise(12, 4, 2), t.noise(48, 3, 3); w = t.m(SHELL, TIP); c, hh, r = t.tex('seaside_rock', 2.2, (.046, .045, .050), .6, 1.2); t.lay(w, c * (1 + .8 * n2[:, None]), .40 + .2 * r, 0, hh * .0016 + n3 * .0008); a = t.m(FLESH); c2, h2, _ = t.tex('leather_white', 3., (.105, .108, .118), .4, 1.3); st = np.sin((t.P[:, 2] + .3 * t.P[:, 1]) * 42 + n2 * 3); t.lay(a, c2 * (.75 + .5 * ss(-.4, .6, st))[:, None] * (1 + .6 * n1[:, None]), .5, 0, h2 * .0016 + n3 * .0012); bd = np.sin(np.linalg.norm(t.P[:, [0, 2]], axis=1) * 23); t.lay(t.m('L*') * ss(.3, .8, bd) * .5, (.15, .145, .14), .5); i = t.m(SALT); t.lay(i, np.array([.50, .60, .68]) * (.8 + .5 * n2[:, None]), .10, 0, n3 * .0003); fr = np.clip(ss(.1, .9, t.N[:, 1]) * .8 + n2 * 1.3 + n1 * .6 - .35, 0, 1) * (1 - t.m(EYE)); t.lay(fr * .85, np.array([.62, .68, .74]) * (.85 + .3 * n3[:, None]), .62, 0, n3 * .0016); t.lay(t.m(EYE), (.010, .013, .020), .04); t.lay(t.m('fang*'), (.040, .014, .010), .15); t.lay(np.clip(t.cav2 * 2 - .2, 0, 1) * .6, (.014, .014, .018), .5); t.col *= (.5 + .5 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=22000, tex=2048, alias=dict(head='mxL', chest='body', hips='abd', handR='LR0c', handL='LL0c'), info=dict(kind='crab', legs=[f'L{n}{i}' for i in range(4) for n in 'LR'], claws=[]))

def tickroller():
    """大具足。体長1.7m。背板十一枚が瓦のように重なり、丸まると岩。脚は十四本、尾は扇"""
    h = .0062; g = Sculpt((-.58, .02, -.99), (.58, .80, .98), h); J, T, par = {}, {}, {}; y0 = .33; N = 11; J['body'] = (0, y0, .05); T['body'] = (0, y0, .3); zs = np.linspace(.66, -.70, N); bones = []; und = g.part('under', FLESH, ['body']); wz = lambda z: .46 * np.sqrt(np.clip(1 - (np.abs(z + .02) / 1.02) ** 2.6, 0.02, 1)); R = np.random.default_rng(3); LY = []
    for i, z0 in enumerate(zs):
        b = f'p{i}'; bones.append(b); J[b] = (0, y0 + .04, z0 + .05); T[b] = (0, y0 + .04, z0 - .09); par[b] = 'body'; w = wz(z0); hh = .34 * (w / .46) ** .7; q = g.sub((0, y0 + .1, z0), r=.05, h=h); q.lo = A(-w - .07, .03, z0 - .20); q.n = np.ceil((A(w + .07, y0 + hh + .08, z0 + .13) - q.lo) / q.h).astype(int) + 1; q.d = np.full(q.n, 9., np.float32); q.id = np.zeros(q.n, np.int16); pid = q.part('plate' + str(i), SHELL, [b])
        def f(p, z0=z0, w=w, hh=hh): x = np.abs(p[0]); u = (z0 + .08 - p[2]) / .19; a = np.clip(x / w, 0, 1.2); arch = y0 - .02 + hh * np.sqrt(np.clip(1 - a ** 2.4, 0, 1)) - .015 + .022 * u; rad = field(((x / w) ** 2.4 + (np.clip(p[1] - y0 + .02, 0, 9) / (hh + .022 * u)) ** 2.4 + 1e-9) ** (1 / 2.4) - 1, h) * 1.; low = y0 - .115 - .13 * np.clip(u, 0, 1.1) ** 1.5 - p[1] - .02 * np.sin(np.clip(u, 0, 1) * pi); return np.maximum(np.maximum(np.abs(rad) - .013, np.abs(u - .5 - .16 * a ** 3) * .19 - .105), low)
        q.add(pid, f, q.lo, q.lo + q.h * (q.n - 1)); q.add(q.part('meat' + str(i), FLESH, [b]), lambda p: ell(p, (0, y0 + .02, z0 - .01), (w * .82, hh * .72, .085)), q.lo, q.lo + q.h * (q.n - 1), k=.004); LY.append((q, pid)); q.bump(lambda p: .0045 * np.clip(noise(p, 28) * 1.8 - .3, 0, 1) + .006 * fbm(p, 6, 2) - .006 * ss(.05, 0, np.abs(noise(p, 4))), q.lo, q.lo + q.h * (q.n - 1), [pid])
    hd = g.sub((0, y0 + .02, .84), r=.32, h=h * .8); hd.dens = 1.8; hp = hd.part('head', SHELL, ['head']); J['head'] = (0, y0 + .02, .72); T['head'] = (0, y0, .98); par['head'] = 'p0'; hd.add(hp, lambda p: smax(ell(p, (0, y0 + .03, .78), (.24, .165, .17)) + .010 * np.exp(-((p[1] - y0 + .020 + .5 * p[0] ** 2) / .010) ** 2) + .008 * np.exp(-((np.abs(p[0]) - .062) / .010) ** 2) * (p[1] < y0 + .02), y0 - .11 - p[1], .02), hd.lo, hd.lo + hd.h * (hd.n - 1)); ey = hd.part('eye', EYE, ['head']); an = []
    for s, n in ((1, 'L'), (-1, 'R')):
        hd.add(ey, lambda p: ell(rot(p, (s * .176, y0 + .062, .872), 1, s * 44), (s * .176, y0 + .062, .872), (.088, .038, .034)), *bb((s * .176, y0 + .06, .872), r=.12)); hd.add(hp, lambda p: ell(rot(p, (s * .176, y0 + .062, .862), 1, s * 44), (s * .176, y0 + .062, .862), (.104, .054, .034)), *bb((s * .176, y0 + .06, .87), r=.13), k=.012); hd.add(hp, lambda p: ell(p, (s * .055, y0 - .070, .885), (.040, .055, .045)), *bb((s * .055, y0 - .07, .88), r=.08), k=.01); P = bez((s * .10, y0 - .005, .90), (s * .26, y0 + .10, 1.08), (s * .56, y0 - .06, 1.24), 10); ag = g.sub(*P, r=.05, h=h * .8); J['ant' + n] = tuple(P[0]); T['ant' + n] = tuple(P[-1]); par['ant' + n] = 'head'; ag.add(ag.part('ant' + n, TIP, ['ant' + n]), lambda p: path(p, P, np.linspace(.019, .006, 10)) + .0018 * np.sin((p[0] * s + p[2]) * 230), *bb(*P, r=.04))
        for i in range(7): az = np.radians(46 - i * 15.5); z = .56 - i * .165; leg3(g, J, T, par, f'L{n}{i}', (s * wz(z) * .70, y0 - .07, z), az, (.16, .26, .31), (.245, .10, 0), (.036, .033, .023), _hard, .006, hs=(.85, .85, .7), root=f'p{min(N-1, int(round((.66 - z) / .136)))}')
    tl = g.sub((0, y0 - .02, -.88), r=.30, h=h); J['tail'] = (0, y0, -.74); T['tail'] = (0, y0 - .05, -1.0); par['tail'] = f'p{N-1}'; tp = tl.part('tail', SHELL, ['tail'])
    for x, az in ((0, 0), (.13, 28), (-.13, -28), (.20, 52), (-.20, -52)): d = A(-np.sin(np.radians(az)) * -1, -.18, -np.cos(np.radians(az))); d = nrm(d); c = A(x * .6, y0 - .015, -.76); tl.add(tp, lambda p: (lambda q: smax(np.abs(q[2] + .5 * q[0] ** 2) - .012, L(q[0] / .078, (q[1] - .10) / .155) * .078 - .078, .006))(loc(p, c, axes(d, (0, 1, 0)))), *bb(c, c + d * .27, r=.12), k=.003)
    J['mxL'] = (.04, y0 - .06, .86); T['mxL'] = (.04, y0 - .1, .9); par['mxL'] = 'head'
    ba = [i for q, i in LY]; 
    for i in (2, 4, 5, 8): q, pid = LY[i]; bn = q.part(f'barn{i}', BARN, [f'p{i}']); barnacles(q, bn, scatter(q, 30 + i, 9, lambda R: ((.12 * (-1) ** i + R.normal(0, .05), .79, zs[i] - .04 + R.normal(0, .03)), (0, -1, 0)), [pid], .014), 8 + i, (.010, .024))
    def paint(t):
        n1, n2, n3 = t.noise(2.5, 4), t.noise(11, 4, 2), t.noise(44, 3, 3); w = t.m(SHELL); c, hh, r = t.tex('coral_gravel', 2.0, (.125, .105, .100), .35, 1.1); c2, h2, _ = t.tex('seaside_rock', 2.0, (.070, .062, .068), .6); m = ss(-.1, .15, n1)[:, None]; t.lay(w, c * m + c2 * (1 - m), .44 + .2 * r, 0, hh * .0024 + n3 * .001); t.lay(w * np.clip(-t.cav * 2 - .1, 0, 1) * .7, (.30, .25, .215), .45); t.lay(w * ss(.0, .3, n2) * .4, (.085, .048, .055), .4); f = t.m(FLESH); t.lay(f, np.array([.135, .105, .092]) * (1 + .7 * n2[:, None]), .30, 0, n3 * .0016 + n2 * .002); t.lay(t.m(TIP), np.array([.185, .145, .12]) * (1 + .4 * n3[:, None]), .4); t.lay(t.m(EYE), np.array([.022, .024, .018]) * (1 + .6 * np.sin(t.P[:, 0] * 700) * np.sin(t.P[:, 1] * 700))[:, None], .12); cb, hb, _ = t.tex('coral_stone_wall', 7., (.38, .35, .29), .5); t.lay(t.m(BARN), cb, .75); md = np.clip(ss(.30, .05, t.P[:, 1]) * .8 + np.clip(t.cav2 * 1.6, 0, 1) * .8 + n2 * .5 - .1, 0, 1); cm, hm, _ = t.tex('mud', 1.8, (.085, .074, .060)); t.lay(md * .75, cm, .72, None, hm * .002); t.lay(np.clip(t.cav2 * 2.2 - .35, 0, 1) * .7, (.018, .013, .012), .6); t.col *= (.5 + .5 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=26000, tex=2048, alias=dict(head='head', chest='body', hips=f'p{N-3}', handR='LR0c', handL='LL0c'), info=dict(kind='roller', legs=[f'L{n}{i}' for i in range(7) for n in 'LR'], claws=[], plates=bones))

def bellcrab():
    """鐘負い蟹 十二紋（主）。割れ鐘を甲に負い、鐘の肌に十二の紋。片側の二か所に罅。蟹そのものは苔と泥の色"""
    d = saltcrab(); g, J, T, par, pt0 = d['g'], d['J'], d['tails'], d['par'], d['paint']; y0 = .52; sa = [i for i, p in enumerate(g.parts) if p[0] == 'salt'][0]; h = g.h; g.d[g.id == sa] = 9.  # 塩の山は使わない
    top = [i for i, p in enumerate(g.parts) if p[0] == 'carapace'][0]; g.add(top, carapace(h, .58, .43, .215, .15, y0), (-.80, y0 - .24, -.60), (.80, y0 + .34, .60)); bl = g.sub((0, y0 + .5, -.16), r=.66, h=.0072); bl.dens = 1.5; bp = bl.part('bell', 'bronze', ['bell']); J['bell'] = (0, y0 + .14, -.05); T['bell'] = (0, y0 + .7, -.4); par['bell'] = 'body'; ax = nrm((.10, .62, -.78)); o = A(0, y0 + .11, .16); M = axes(ax, (0, 0, 1)); Hb = .86
    prof = lambda t: np.interp(t, [0, .03, .08, .16, .3, .5, .7, .84, .93, 1.], [.435, .440, .415, .385, .355, .335, .318, .275, .185, .02])
    def bell(p): q = loc(p, o, M); t = q[1] / Hb; r = L(q[0], q[2]); a = np.arctan2(q[0], q[2]); e = r - prof(np.clip(t, 0, 1)) - .006 * (np.exp(-((t - .13) / .010) ** 2) + np.exp(-((t - .17) / .010) ** 2) + np.exp(-((t - .60) / .010) ** 2) + np.exp(-((t - .64) / .010) ** 2) + np.exp(-((t - .80) / .010) ** 2)); s = np.maximum(np.maximum(np.abs(e + .017) - .017, -t * Hb), (t - 1.0) * Hb); return s * .9
    bl.add(bp, bell, bl.lo, bl.lo + bl.h * (bl.n - 1)); c = o + ax * (Hb + .035); bl.add(bp, lambda p: L(L((p[0] - c[0]), np.maximum(np.abs(sum((p[i] - c[i]) * ax[i] for i in range(3))) - .02, 0)) - .062, sum((p[i] - c[i]) * M[2][i] for i in range(3))) - .024, *bb(c, r=.14), k=.01); R = np.random.default_rng(3)
    for i in range(12): # 十二の紋：乳と、浮き彫りの輪
        a = i / 12 * 2 * pi; t = .39; r = prof(t); n = M[0] * np.sin(a) + M[2] * np.cos(a); c = o + ax * t * Hb + n * (r + .002); bl.add(bp, lambda p: (lambda q: np.maximum(np.abs(L(q[0], q[2]) - .052) - .006, np.abs(q[1]) - .008))(loc(p, c, axes(n, ax))), *bb(c, r=.08), k=.004); bl.add(bp, lambda p: ell(loc(p, c, axes(n, ax)), (0, 0, 0), (.020, .016, .020)), *bb(c, r=.05), k=.003)
        for j in range(3): u = R.normal(0, .02, 2); q0 = c + M[1] * u[0] * .8 + np.cross(n, ax) * u[1]; bl.add(bp, lambda p: rcone(p, q0 - ax * .012, q0 + np.cross(n, ax) * .02 * (-1) ** j, .0045, .004), *bb(q0, r=.05), k=.002)
    cr = lambda P_, w: bl.cut(lambda p: path(p, P_, np.linspace(w, w * .15, len(P_)), .002), *bb(*P_, r=.04)); an = 1.75; nn = lambda a, t: o + ax * t * Hb + (M[0] * np.sin(a) + M[2] * np.cos(a)) * prof(t)
    cr([nn(an + .10 * np.sin(i * 2.1), .0 + .075 * i) for i in range(8)], .016); cr([nn(an + .14 + .10 * i, .24 + .02 * i) for i in range(5)], .010); cr([nn(-1.25 + .07 * np.sin(i * 1.7), .02 + .06 * i) for i in range(6)], .012); bl.cut(lambda p: ell(p, nn(an - .05, .0), (.085, .09, .07)) + .015 * noise(p, 14), *bb(nn(an, 0), r=.16)); bl.bump(lambda q: .003 * fbm(q, 9, 3) - .003 * np.clip(noise(q, 26) * 2 - .8, 0, 1), bl.lo, bl.lo + bl.h * (bl.n - 1), [bp])
    lp = g.part('strap', 'ropeb', ['body']); from human import rope as _rope, on as _on
    for z in (-.30, .10): P = np.stack([np.sin(np.linspace(-1.5, 1.5, 15)) * .56, y0 + .02 + np.cos(np.linspace(-1.5, 1.5, 15)) * .20, np.full(15, z)], 1); _rope(g, lp, _on(g.d.copy(), g, P, .012), .016, 46)
    bb_ = bl.part('barnb', BARN, ['bell']); barnacles(bl, bb_, scatter(bl, 41, 34, lambda R: (o + ax * R.uniform(.02, .3) + A(-.8, .5, -.3) * R.uniform(.7, 1.1) + R.normal(0, .12, 3), nrm(A(.8, -.5, .1))), [bp], .02), 42, (.012, .032))
    def paint(t):
        pt0(t); n1, n2, n3 = t.noise(2.2, 4, 40), t.noise(9, 4, 41), t.noise(40, 3, 42); w = t.m(SHELL, TIP); t.col = np.where(w[:, None] > 0, t.col * np.array([.42, .62, .62]) + np.array([.004, .009, .006]), t.col); ms = np.clip(ss(.2, .9, t.N[:, 1]) + n2 * 1.1 - .35, 0, 1) * w; cm, hm, _ = t.tex('mossy_rock', 3.2, (.040, .052, .018), .9); t.lay(ms * .8, cm, .9, None, hm * .003); b = t.m('bronze'); c, hh, r = t.tex('rusty_metal_04', 1.8, (.135, .094, .044), .5, 1.1); t.lay(b, c, .36 + .3 * (1 - r), .85, hh * .0012 + n3 * .0005); q = (t.P - o) @ M.T; run = t.noise(3, 3, 44) + .5 * np.sin(np.arctan2(q[:, 0], q[:, 2]) * 23); vg = np.clip(.45 + n1 * 1.4 + .30 * run + 1.3 * t.cav2, 0, 1); t.lay(b * vg, np.array([.075, .185, .145]) * (.65 + .8 * hh[:, None]), .82, .08, hh * .002 + n2 * .001); t.lay(b * np.clip(-t.cav * 2.4 - .15, 0, 1), (.42, .30, .13), .28, .95); t.lay(b * np.clip(t.cav2 * 3 - .7, 0, 1), (.010, .012, .010), .8, 0); cb, hb, _ = t.tex('coral_stone_wall', 7., (.36, .33, .27), .5); t.lay(t.m('barnb'), cb * (.5 + .5 * t.ao)[:, None], .78, 0); c, hh, r = t.tex('hessian_230', 7., (.12, .105, .065), .5); t.lay(t.m('ropeb'), c * (.4 + .6 * t.ao)[:, None], .88, 0, hh * .0012)
    d.update(paint=paint, tris=28000); return d
def emptybell():
    """場に置く空の鐘（主が入り直す先）。蟹の鐘と同じ形を、口を下に伏せる"""
    d = bellcrab(); g = d['g']; bl = next(q for q in g.layers if any(g.parts[i][0] == 'bell' for i in q.own)); J = d['J']; g2 = bl; g2.layers = [g2]; return dict(g=g2, J=dict(body=(0, .66, -.05), bell=J['bell']), par=dict(bell='body'), tails=dict(body=(0, .8, 0), bell=d['tails']['bell']), paint=d['paint'], tris=5200, tex=1024, alias=dict(head='bell', chest='bell', hips='body', handR='body', handL='body'), info=dict(kind='prop'))
