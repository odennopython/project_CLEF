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
    sh, el, wr, tip = [A(*q) for q in P]; n = f'C{side}'; J[n + 'a'] = tuple(sh); J[n + 'b'] = tuple(el); J[n + 'c'] = tuple(wr); d = nrm(tip - wr); Ln = np.linalg.norm(tip - wr); up = A(0, 1, 0); up = nrm(up - d * (up @ d)); w = np.cross(d, up) # w=厚みの向き
    a = g.part(n + 'arm', mats, [n + 'a']); segment(g, a, sh, el, .055 * size, .082 * size, (0, 1, 0), .72, .010, k=.01); ball(g, a, sh, .062 * size, .02)
    for t in (.35, .6, .82): spine(g, a, sh + (el - sh) * t + A(0, .070 * size, 0), (s * .1, 1, .3), .035 * size, .014 * size)
    b = g.part(n + 'wrist', mats, [n + 'b']); mid = (el + wr) / 2; g.add(b, lambda p: ell(p, mid, A(.082, .080, .088) * size), *bb(mid, r=.13 * size), k=0); [spine(g, b, mid + A(-s * .055 * size, .045 * size * q, .02), (-s * 1, .5 * q, .4), .045 * size, .017 * size) for q in (1, .1)]
    M = np.stack([w, d, up]); h0 = .132 * size; c = g.part(n + 'hand', mats, [n + 'c'])
    def hand(p):
        q = loc(p, wr, M); t = q[1] / Ln; y = np.clip(t, 0, 1); hh = h0 * (.52 + .62 * np.sin(np.clip(y * 1.9 + .12, 0, 1.75)) ** .9) ; hh = np.where(y < .52, hh, hh); th = .60 * hh * (1 - .25 * y)
        z = q[2] + .03 * size * np.sin(y * 3); F = ((np.abs(q[0]) / np.maximum(th, .004)) ** 2.3 + (np.abs(z) / np.maximum(hh, .004)) ** 2.3 + 1e-9) ** (1 / 2.3) - 1; dd = F * th * .85; return smax(smax(dd, q[1] - Ln * .56, .03 * size), -q[1] - .005, .03 * size)
    g.add(c, hand, *bb(wr, tip, r=h0 * 1.9), k=0)
    # 動かない指（下）と動く指（上）
    def finger(sgn, top):
        b0 = wr + d * Ln * .46 + up * h0 * (.46 if top else -.44); b1 = wr + d * Ln * .80 + up * h0 * (1.22 if top else -.86); b2 = tip + up * h0 * (.02 if top else -.10); return bez(b0, b1, b2, 9)
    fx = finger(0, 0); rr = np.linspace(.58, .08, 9) ** .95 * h0 * .74; g.add(c, lambda p: path(p, fx, rr, .01 * size, .72, w), *bb(*fx, r=h0), k=.03 * size); mv = finger(0, 1); J[n + 'd'] = tuple(mv[0]); e = g.part(n + 'finger', mats, [n + 'd']); r2 = np.linspace(.52, .07, 9) ** .95 * h0 * .68; g.add(e, lambda p: path(p, mv, r2, .008 * size, .74, w), *bb(*mv, r=h0), k=0); ball(g, e, mv[0], h0 * .40, .015)
    R = np.random.default_rng(seed)
    for F, pid, sg, rad in ((fx, c, 1, rr), (mv, e, -1, r2)):
        for i in range(1, teeth):
            t = i / teeth * 7.4; j = int(t); q = F[j] + (F[min(j + 1, 8)] - F[j]) * (t - j); s_ = rad[j] * R.uniform(.34, .62) * (1.35 if i % 3 == 1 else .8); o = q + up * sg * rad[j] * .78; g.add(pid, lambda p: ell(p, o, A(s_ * .8, s_, s_ * .9)), *bb(o, r=s_ + .02), k=.006 * size)
    tails[n + 'a'] = tuple(el); tails[n + 'b'] = tuple(wr); tails[n + 'c'] = tuple(tip); tails[n + 'd'] = tuple(b := mv[-1]); return a, b, c, e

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
        c = A(s * .205, y0 + .045, b * .955); g.cut(lambda p: ell(p, c, (.066, .040, .06)), *bb(c, r=.1)); e0 = A(s * .15, y0 + .040, b * .88); e1 = A(s * .225, y0 + .115, b * 1.05); J['eye' + n] = tuple(e0); T['eye' + n] = tuple(e1); q = g.part('stalk' + n, SHELL, ['eye' + n]); g.add(q, lambda p: rcone(p, e0, e1, .017, .021), *bb(e0, e1, r=.05), k=.006); w = g.part('eye' + n, EYE, ['eye' + n]); g.add(w, lambda p: ell(p, e1 + A(s * .004, .012, .010), (.028, .034, .027)), *bb(e1, r=.06))
    # 腹の節と口の扉（顎脚）
    ab = g.part('belly', SHELL, ['body'])
    for i in range(6): z = -.34 + i * .105; w = .20 - .022 * i; g.add(ab, lambda p: ell(p, (0, y0 - .125 + .01 * i, z), (w, .040, .062)), (-.26, y0 - .2, z - .1), (.26, y0 - .05, z + .1), k=.004)
    for s, n in ((1, 'L'), (-1, 'R')):
        c = A(s * .060, y0 - .058, b * .90); J['mx' + n] = (s * .115, y0 - .05, b * .80); T['mx' + n] = tuple(c); q = g.part('mouth' + n, SHELL, ['mx' + n]); 
        def door(p):
            x, y, z = (p[0] - c[0]) * s, p[1] - c[1], p[2] - c[2]; w = .050 * (1 - .35 * ss(-.02, .075, y) - .30 * ss(-.03, -.085, y)); r_ = np.sqrt((x / w) ** 4 + (y / .080) ** 4) ** .5 - 1; sh = np.abs(z - .010 + 4.2 * x * x + 2.2 * y * y + .010 * np.exp(-((x - .012) / .006) ** 2)) - .0065; return smax(r_ * .035, sh, .006)
        g.add(q, door, *bb(c, r=.12)); m0 = c + A(s * .006, .078, .006); PP = bez(m0, m0 + A(-s * .030, .030, .040), m0 + A(-s * .040, -.050, .046), 7); g.add(q, lambda p: path(p, PP, np.linspace(.0155, .0065, 7), .004, .7), *bb(*PP, r=.03), k=.005)
        for j in range(9): b0 = PP[2 + j // 2] ; e1 = b0 + A(-s * .022, -.020 - .002 * j, .012 + .002 * (j % 3)); g.add(q, lambda p: rcone(p, b0, e1, .0030, .0014), *bb(b0, e1, r=.012), k=.002)
        o0 = A(s * .150, y0 - .050, b * .86); o1 = A(s * .118, y0 + .012, b * 1.02); g.add(q, lambda p: rcone(p, o0, o1, .020, .009, .6), *bb(o0, o1, r=.03), k=.006)
        P = bez(c + A(s * .03, .09, .02), c + A(s * .05, .20, .16), c + A(s * .16, .27, .30), 8); J['ant' + n] = tuple(P[0]); T['ant' + n] = tuple(P[-1]); q = g.part('ant' + n, TIP, ['ant' + n]); g.add(q, lambda p: path(p, P, np.linspace(.0105, .0062, 8)), *bb(*P, r=.03), k=.003)
        [par.__setitem__(k + n, 'body') for k in ('eye', 'mx', 'ant')]
    # 歩く脚 4対
    for s, n in ((1, 'L'), (-1, 'R')):
        for i, az in enumerate(np.radians([40, 12, -16, -47])):
            o, d = crab_leg(J, s, i, (s * np.cos(az) * a * .80, y0 - .055, np.sin(az) * b * .86), az, (.36, .660, .800), (.745, .300, .0), n); up = np.cross(d, A(0, 1, 0)); L_ = f'L{n}{i}'; kz = 1 - .08 * abs(i - 1.4)
            pa = g.part(L_ + 'a', SHELL, [L_ + 'a']); segment(g, pa, o[0], o[1], .048 * kz, .064 * kz, (0, 1, 0), .62, .012, k=.0); ball(g, pa, o[0], .058 * kz, .012); ax = nrm(o[1] - o[0]); nv = nrm(np.cross(np.cross(ax, A(0, 1, 0)), ax))
            for t in (.3, .5, .7, .88): spine(g, pa, o[0] + (o[1] - o[0]) * t + nv * .060 * kz, nv + ax * .6, .032, .012)
            pb = g.part(L_ + 'b', SHELL, [L_ + 'b']); k0 = nrm(o[2] - o[1]); cp = o[1] + k0 * .10; segment(g, pb, o[1], cp, .062 * kz, .058 * kz, d, .66, .006, k=.0); segment(g, pb, cp - k0 * .012, o[2], .053 * kz, .040 * kz, d, .52, .012, k=.004); ball(g, pb, o[1], .052 * kz, .01)
            pc = g.part(L_ + 'c', TIP, [L_ + 'c']); Q = bez(o[2], o[2] + d * .075 - A(0, .16, 0), o[3], 8); g.add(pc, lambda p: path(p, Q, np.array([.036, .037, .034, .029, .023, .017, .011, .006]) * kz, .004, .7, up), *bb(*Q, r=.06), k=0)
            par[L_ + 'a'] = 'body'; par[L_ + 'b'] = L_ + 'a'; par[L_ + 'c'] = L_ + 'b'; T[L_ + 'a'] = tuple(o[1]); T[L_ + 'b'] = tuple(o[2]); T[L_ + 'c'] = tuple(o[3])
    # 鋏
    for s, n, sz, P in ((1, 'L', 1.28, ((.36, y0 - .01, .30), (.76, y0 + .05, .44), (.84, y0 + .02, .62), (.44, y0 - .12, 1.22))), (-1, 'R', .86, ((-.35, y0 - .01, .31), (-.68, y0 + .03, .48), (-.72, y0 + .0, .62), (-.38, y0 - .10, 1.06)))):
        claw(g, J, T, s, n, P, sz, SHELL, 3 + s, 9 if s > 0 else 8); m = f'C{n}'; par.update({m + 'a': 'body', m + 'b': m + 'a', m + 'c': m + 'b', m + 'd': m + 'c'})
    # 粒、藤壺、塩
    ids = {p[0]: i for i, p in enumerate(g.parts)}; shell = [i for i, p in enumerate(g.parts) if p[1] == SHELL]
    def gran(q): n = noise([q[0], q[1], q[2]], 46); m = noise([q[0] + 5, q[1], q[2] + 3], 21); return .0034 * np.clip(n * 1.8 - .25, 0, 1) + .0042 * np.clip(m * 2 - .45, 0, 1) + .003 * fbm([q[0], q[1], q[2]], 6, 2)
    g.bump(gran, (-1.4, 0, -.95), (1.4, 1.1, 1.2), shell)
    R0 = lambda x, z, y=1.3: (lambda R: ((R.uniform(-x, x), y, R.uniform(*z)), (R.normal(0, .1), -1, R.normal(0, .1))))
    sa = g.part('salt', SALT, ['body']); C = lambda p: ((p[0] / .40) ** 2 + ((p[2] + .06) / .29) ** 2)
    crust = lambda p: smax(np.abs(p[1] - (y0 + .245 - .25 * (p[0] ** 2 + (p[2] + .05) ** 2) * 1.6 + .030 * fbm(p, 5, 3))) - .048 * (1 - .6 * np.clip(C(p), 0, 1)), (C(p) - .82 - .5 * fbm([p[0] + 3, p[1] * 0, p[2]], 5, 3)) * .20, .02) - .010 * fbm(p, 13, 3) - .004 * np.abs(noise(p, 34)); g.add(sa, crust, (-.55, y0 + .02, -.50), (.55, y0 + .42, .32), k=.010)
    pts = scatter(g, 4, 210, lambda R: ((lambda t, r: (np.cos(t) * r * .42, 1.3, np.sin(t) * r * .30 - .05))(R.uniform(0, 6.3), R.random() ** .6), (0, -1, 0)), [sa, top]); halite(g, sa, [(c - n_ * .010, n_, q) for c, n_, q in pts], 5, (.007, .030), n=(3, 8)); big = scatter(g, 14, 16, lambda R: ((R.uniform(-.30, .30), 1.3, R.uniform(-.24, .14)), (0, -1, 0)), [sa], .07); halite(g, sa, [(c - n_ * .020, n_, q) for c, n_, q in big], 15, (.026, .058), n=(2, 4), k=.006)
    pts = scatter(g, 9, 26, lambda R: ((R.uniform(-.7, .7), 1.3, R.uniform(-.55, .3)), (0, -1, 0)), [top, ids['LL2a'], ids['LR1a'], ids['LL3a']]); halite(g, sa, pts, 6, (.008, .026), n=(1, 4))
    ba = g.part('barn', BARN, ['body']); pts = [];
    for k in range(9): c0 = np.random.default_rng(40 + k); cx = c0.uniform(-.55, .55); cz = c0.uniform(.02, .38); pts += scatter(g, 50 + k, 7, lambda R: ((cx + R.normal(0, .045), 1.3, cz + R.normal(0, .04)), (0, -1, 0)), [top], .016)
    barnacles(g, ba, pts, 8, (.011, .027))
    for nm, cen in (('CLhand', (.68, .95, .85)), ('CRhand', (-.58, .8, .8)), ('CLarm', (.55, .9, .4)), ('LL1b', (.95, .8, .1)), ('LR2b', (-.95, .8, -.2))):
        pp = scatter(g, 70 + len(nm), 9, lambda R: (A(*cen) + R.normal(0, .06, 3) * (1, 0, 1), (0, -1, 0)), [ids[nm]], .015); bn = g.part('barn' + nm, BARN, [g.parts[ids[nm]][2][0]]); barnacles(g, bn, pp, 9, (.008, .02))
    def paint(t):
        n1 = t.noise(3.5); n2 = t.noise(14, 3, 1); n3 = t.noise(60, 2, 2); up = np.clip(t.N[:, 1], -1, 1); sh = t.m(SHELL); tip = t.m(TIP); bn = t.m(BARN); sl = t.m(SALT); ey = t.m(EYE)
        c, hh, r = t.tex('coral_gravel', 2.6, (.105, .034, .020), .35, .8); c2, h2, _ = t.tex('lichen_rock', 3.2, (.060, .030, .026), .4, .7); w = np.clip(.5 + n1 * 1.6, 0, 1)[:, None]; col = c * (1 - w) + c2 * w; belly = ss(-.15, -.7, up)[:, None]; col = col * (1 - belly) + np.array([.30, .215, .15]) * (.75 + .5 * hh[:, None]) * belly
        spot = ss(.18, .34, n2)[:, None]; col = col * (1 - .55 * spot) + np.array([.23, .105, .055]) * .55 * spot; t.lay(sh, col, .40 + .30 * r - .10 * w[:, 0], 0, hh * .0016 + h2 * .0007 + n3 * .0004)
        ct, ht, rt = t.tex('shell_floor_01', 5., (.030, .021, .018), .5); tp = t.P[:, 1]; t.lay(tip, ct + np.array([.10, .045, .022]) * ss(.14, .34, tp)[:, None], .30 + .2 * rt, 0, ht * .0006)
        claws = t.m('CLfinger', 'CRfinger', 'CLhand', 'CRhand') * ss(.88, 1.02, t.P[:, 2] + n2 * .05); t.lay(claws * .85, np.array([.035, .024, .021]) * (1 + n3[:, None]), .28); tee = t.m('CLfinger', 'CRfinger', 'CLhand', 'CRhand') * np.clip(-t.cav2 * 2.4 - .5, 0, 1) * ss(.86, .95, t.P[:, 2]); t.lay(tee * .8, (.50, .43, .33), .35)
        edge = np.clip(-t.cav * 2.2 - .25, 0, 1) * sh; t.lay(edge * .5, np.array([.34, .19, .11]) * (.8 + .4 * hh[:, None]), .42)
        cb, hb, rb = t.tex('coral_stone_wall', 7., (.40, .36, .29), .5); t.lay(bn, cb * (.7 + .3 * ss(-.4, .3, up))[:, None], .75, 0, hb * .001); t.lay(np.clip(t.cav2 * 2.4 - .2, 0, 1) * bn, (.05, .045, .038), .8)
        cs, hs, rs = t.tex('salt', 1.7, (.60, .585, .555), .6, 1.1); t.lay(sl, cs * (.62 + .38 * t.ao)[:, None] * (1 + .35 * n2[:, None]), .26 + .4 * rs, 0, hs * .0014); t.lay(sl * np.clip(n1 * 2 + .1, 0, .7), np.array([.34, .235, .17]) * (.7 + .6 * hs[:, None]), .5); t.lay(sl * np.clip(t.cav2 * 2 - .1, 0, 1), (.42, .33, .26), .6)
        # 塩が凹みに白く残り、藻と泥が下へ溜まる
        dust = np.clip(t.cav2 * 1.8 + n2 * .9 - .15 + .35 * ss(.3, .9, up), 0, 1) * (1 - sl) * (1 - ey) * ss(.25, .55, t.P[:, 1]); t.lay(dust * .72, np.array([.60, .57, .52]) * (.8 + .3 * hh[:, None]), .78, None, hs * .0009)
        mud = ss(.42, .05, t.P[:, 1] + n1 * .22) * (1 - tip * .35); cm, hm, _ = t.tex('mud', 1.6, (.11, .088, .066)); t.lay(mud * .75, cm, .68, None, hm * .0016)
        alg = np.clip(n1 * 2.2 - .35, 0, 1) * ss(.1, -.4, up) * sh; t.lay(alg * .55, (.035, .042, .020), .5)
        t.lay(np.clip(t.cav2 * 2.6 - .35, 0, 1) * (1 - sl) * .7, (.022, .014, .011), .6); t.lay(ey, np.array([.008, .007, .009]), .06); t.col *= (.62 + .38 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=20000, tex=2048, alias=dict(head='mxL', chest='body', hips='body', handR='CRc', handL='CLc'), info=dict(kind='crab', legs=[f'L{n}{i}' for i in range(4) for n in 'LR'], claws=['CR', 'CL']))
