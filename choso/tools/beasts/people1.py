"""働く人々・一：鈴鳴らし、弔い女、壺かぶり、泥被り、葦刈り、投網打ち、鎚打ち、灰掻き、素潜り女"""
from people import *
F3 = lambda v: list(map(float, v))
def ringer():
    """霧鐘の子（小柄な鈴鳴らし）。両手の鈴、耳を塞いだ厚い布の結び目、首に外した舌の束"""
    s = Person(pitch=16, hip=.90, k=.94, fat=(.90, 1, .88), neck=6, head=-4, feet=((.13, .07), (-.13, -.05)), legth=.86, shoe='straw', hem=.36, box=((-.42, .36, -.36), (.42, 1.7, .46))); g = s.g; hs = []
    for n in 'LR': a = s.arm(n, (.33, .80, .20), (0, -.25, 1), curl=1.35, thick=.86, k=.94); hs.append(a)
    s.robe(hem=.42, flare=.27, folds=9, ragged=.05); s.sleeves(end=.70, wide=.075); s.belt(n=3, r=.010); s.wraps(('GL', 'GR'), t0=.1, t1=.85)
    # 耳を塞ぐ布：頭をぐるりと巻き、両耳に大きな結び瘤
    s.hair(line=.02); s.band(1.600, .034, 'cloth_c', (0, -.09)); h0, u = s.hu()
    for sd in (1, -1): e = s.hf((sd * .092, 1.585, .012)); p = g.part('knot%d' % (sd > 0), 'cloth_c', ['head']); g.add(p, lambda q: ell(q, e, (.030, .044, .040)) + .006 * np.sin(q[1] * 120 + q[2] * 70), *bb(e, r=.09), k=.008); [g.add(p, lambda q: path(q, bez(e, e + A(sd * .05, .01 - .05 * j, -.02), e + A(sd * (.045 + .02 * j), -.13 - .03 * j, -.01 - .03 * j), 7), np.linspace(.010, .021, 7), .004, .3, (sd, 0, .3)), *bb(e, r=.24), k=.005) for j in range(2)]
    F0 = g.d.copy(); hw = g.part('wind', 'cloth_c', ['head'])
    for i, (tl, y, wd, ph) in enumerate(((.30, 1.625, .030, 0.), (-.42, 1.585, .027, 1.2), (.55, 1.545, .024, 2.6), (-.20, 1.660, .024, 4.))):
        nn = nrm(u[1] + u[0] * tl * np.cos(ph) + u[2] * tl * np.sin(ph) * .6); e = s.hf((0, y, .02)); shell(g, hw, s.F, h0 - .2, h0 + .2, lambda q: .010 + .0042 * i + .0030 * np.sin(sum((q[j] - e[j]) * nn[j] for j in range(3)) * 260 + 3 * noise(q, 9)), .0040, lambda q: np.abs(sum((q[j] - e[j]) * nn[j] for j in range(3)) + .004 * noise(q, 14)) - wd * .95)
    # 首の紐に、外した鈴の舌
    n0 = s.Jn['neck']; cd = g.part('cord', ROPE, ['chest']); P = on(g.d.copy(), g, [n0 + s.R @ A(x, y, z) for x, y, z in ((.075, .02, -.05), (.085, -.03, .06), (.05, -.12, .13), (0, -.16, .14), (-.05, -.12, .13), (-.085, -.03, .06), (-.075, .02, -.05), (.075, .02, -.05))], .012); rope(g, cd, P, .0052, 110); cp = g.part('clap', 'bronze', ['chest'])
    for i in range(5): c = P[2] * (1 - i / 4) + P[4] * i / 4 + A(0, -.03 - .02 * np.sin(i / 4 * pi), .02); g.add(cp, lambda q: np.minimum(rcone(q, c + A(0, .03, 0), c - A(0, .035, 0), .0045, .006), L(q[0] - c[0], q[1] - c[1] + .045, q[2] - c[2]) - .0135), *bb(c, r=.08))
    for i, a in enumerate(hs): # 手の鈴
        G, up = a['G'], a['up']; b = s.tool(a, G + up * .06, G - up * .30, r=.12, h=.0042); w = b.part('hand' + str(i), WOOD, [a['nm'] + 'c']); b.add(w, lambda q: rcone(q, G + up * .065, G - up * .085, .017, .0145) + .002 * np.sin((q[1]) * 160), *bb(G, r=.12)); m = b.part('bell' + str(i), 'bronze', [a['nm'] + 'c']); c = G - up * .255; bellshape(b, m, c, .175, .092, .0055, up); rope(b, b.part('bt' + str(i), ROPE, [a['nm'] + 'c']), ringpts(c + up * .150, up, .046, 12), .0055, 110); b.add(m, lambda q: np.minimum(rcone(q, c + up * .12, c - up * .008, .004, .006), L(*[q[j] - (c - up * .012)[j] for j in range(3)]) - .018), *bb(c, r=.15)); s.g.layers[-1].dens = 1.4
        M = axes(up); [b.add(m, lambda q: (lambda z: np.maximum(np.abs(L(z[0], z[2]) - .083 + z[1] * .17) - .0085, np.abs(z[1] - y) - .0035))(loc(q, c, M)), *bb(c, r=.2), k=.003) for y in (.012, .10)]
    return s.out(lambda t: dress(t, (.30, .305, .285), cloth_=dict(cloth_a=(.105, .115, .108), cloth_c=(.205, .185, .140), cloth_b=(.14, .13, .105)), col=dict(bronze=(.33, .235, .10)), seed=3), 21000, 1536, dict(haft=[F3(hs[1]['G']), F3(hs[1]['G'] - hs[1]['up'] * .26)]))
def mourner():
    """弔い女。頭から床まで垂れる白布と、五尺の引き裾。左の腕に、髪だけ残った包み。右手に骨の櫛"""
    s = Person(pitch=14, hip=.955, k=1., fat=(.90, 1, .88), neck=16, head=8, feet=((.10, .04), (-.10, -.02)), legth=.9, hem=.0, box=((-.52, -.03, -.62), (.52, 1.80, .52)), h=.0066); g = s.g
    r = s.arm('R', (.20, 1.12, .36), (-.55, -.1, 1), curl=.95, thick=.80); l = s.arm('L', (.16, 1.02, .30), (-1, .05, .55), palm=(-.35, .5, -.75), curl=.9, thick=.80)
    s.robe(hem=.015, flare=.40, folds=17, ragged=.02, back=.10, amp=1.15); s.sleeves(end=.92, wide=.14); s.belt(n=1, r=.016, mat='cloth_c')
    # 頭から背へ落ちる白布（顔は影の奥）
    p = g.part('veil', 'cloth_w', ['head', 'neck', 'chest']); h0, u = s.hu(); Jn = s.Jn; c = h0 + A(0, .03, 0)
    def veil(q):
        an = np.arctan2(q[0], q[2] - h0[2]); y = q[1]; t = np.clip((c[1] - y) / .62, 0, 1); a = ell(q, c + A(0, -.005, .0), (.122, .150, .142)); sk = L(q[0] / (.125 + .135 * t ** .8), (q[2] - (h0[2] * (1 - t) + (Jn['chest'][2] + .01) * t)) / (.140 + .075 * t)) - 1; sk = np.maximum(sk * .16, np.maximum(y - c[1], c[1] - .60 - .03 * np.sin(an * 7) - .10 * (np.cos(an) < 0) - y)); d = smin(a, sk, .03) - (.004 + .016 * t) * np.sin(an * 13 + 1.6 * np.sin(an * 3)) - .008 * noise(q, 7); face = np.maximum(np.abs(an) - (.40 + .30 * t), h0[1] + .085 - .0 - y) if 0 else np.maximum(np.abs(an) - (.46 + .22 * t), y - h0[1] - .075); return np.maximum(np.abs(d) - .0072, -face * .10)
    g.add(p, veil, c - A(.34, .74, .36), c + A(.34, .20, .36)); s.longhair(.52, 60, face=.12)
    # 引き裾：四節の幅広い布。床を引く
    y0 = Jn['spine'][1] + .02; top = A(0, y0, Jn['spine'][2] - .20); tr = g.sub(top, top + A(0, -.90, -.35), top + A(0, -1.0, -1.0), r=.40, h=.0085); tp = tr.part('train', 'cloth_w', ['tr1', 'tr2', 'tr3', 'tr4']); Q = np.array([top, top + A(0, -.40, -.16), top + A(0, -.80, -.38), top + A(0, y0 * -1 + .04, -.78), top + A(0, -y0 + .035, -1.22)]); 
    def train(q):
        d = None; acc = 0
        for i in range(4):
            a, b = Q[i], Q[i + 1]; M = axes(b - a, (0, .5, 1)); Ln = np.linalg.norm(b - a); z = loc(q, a, M); t = np.clip(z[1] / Ln, 0, 1); T_ = (i + t) / 4; w = .17 + .17 * T_; e = np.maximum(np.maximum(np.abs(z[2] + (.010 + .022 * T_) * np.sin(z[0] / w * 11 + i * 0)) - .0075, np.abs(z[0]) - w - .02 * np.sin(T_ * 40)), np.maximum(-z[1] - .01, z[1] - Ln - .01 - (.05 * np.sin(z[0] * 30) if i == 3 else 0))); d = e if d is None else np.minimum(d, e)
        return d * .8
    tr.add(tp, train, tr.lo, tr.lo + tr.h * (tr.n - 1)); [s.J.update({f'tr{i+1}': tuple(Q[i])}) or s.T.update({f'tr{i+1}': tuple(Q[i + 1])}) or s.par.update({f'tr{i+1}': f'tr{i}' if i else 'body'}) for i in range(4)]; s.soft += [f'tr{i+1}' for i in range(4)]
    # 櫛：背の丸い骨の櫛
    G, hd, up = r['G'], r['hd'], r['up']; M = np.stack([up, hd, np.cross(up, hd)]); cb = s.tool(r, G, G + hd * .14, r=.12, h=.0036); cm_ = cb.part('comb', 'bone', ['A0Rc']); cc = G + hd * .055; cb.add(cm_, lambda q: (lambda z: np.maximum(np.maximum(np.abs(z[2]) - .0052, np.maximum(-z[1], L(z[0], z[1] * 1.3 + .02) - .085)), -np.maximum(np.maximum(np.abs((z[0] * 1.0 + .05) % .0125 - .00625) - .0030, .042 - z[1] if 0 else z[1] - .030), .0 - z[1] - .02)))(loc(q, cc, M)) * .85, *bb(cc, r=.13))
    # 腕の包み：白布に巻いた頭と、床まで届く髪
    B = l['G'] + A(.02, .09, .07); bd = g.sub(B, B - A(0, .62, 0), r=.17, h=.0052); bp = bd.part('bundle', 'cloth_c', ['A0Lc']); bd.add(bp, lambda q: ell(q, B, (.098, .118, .105)) + .006 * np.sin(q[1] * 95 + q[0] * 50) + .006 * noise(q, 16), *bb(B, r=.18)); rope(bd, bd.part('btie', ROPE, ['A0Lc']), on(bd.d.copy(), bd, ringpts(B + A(0, -.05, 0), (0, 1, .2), .10, 16), .006), .006, 100); hp = bd.part('bhair', HAIR, ['bh1', 'bh2', 'bh3']); R = np.random.default_rng(9)
    for i in range(46): a = R.uniform(-pi, pi); o = B + A(np.sin(a) * .075, .055 * R.random(), .02 + np.cos(a) * .075); ln = R.uniform(.35, .60); e = o + A(np.sin(a) * .04 + R.normal(0, .012), -ln, np.cos(a) * .03 + .03); bd.add(hp, lambda q: path(q, bez(o, o + A(np.sin(a) * .06, -.06, np.cos(a) * .06), e, 7), np.linspace(.0085, .0030, 7), .002), *bb(o, e, r=.05), k=.004)
    for i in range(3): s.J[f'bh{i+1}'] = tuple(B - A(0, .05 + .18 * i, -.03)); s.T[f'bh{i+1}'] = tuple(B - A(0, .23 + .18 * i, -.03)); s.par[f'bh{i+1}'] = f'bh{i}' if i else 'A0Lc'
    s.soft += ['bh1', 'bh2', 'bh3']
    def ex(t, n1, n2, n3):
        w = t.m('cloth_w', 'train', 'veil'); cloth(t, w, (.235, .225, .200), 6., .3, 4); t.lay(w * ss(.45, .0, t.P[:, 1] + n1 * .25) * .8, (.085, .080, .066), .8); st = ss(.02, .0, np.abs(t.noise(2.2, 3, 90) - .05)); t.lay(w * st * .35, (.16, .125, .08), .85); t.lay(t.m('bone'), np.array([.46, .41, .30]) * (1 + .3 * n2[:, None]), .42)
    return s.out(lambda t: dress(t, (.33, .335, .325), cloth_=dict(cloth_a=(.055, .058, .066), cloth_c=(.165, .150, .120)), mud=.18, extra=ex), 26000, 1536, dict(haft=[F3(G), F3(G + hd * .16)]))
def _pot(g, p, c, R_, seed=0, th=.013):
    """素焼きの壺：口は下（首）、胴は丸く張り、底が天。紐の跡と、ろくろの筋"""
    prof = lambda y: np.interp(y, [-.27, -.235, -.21, -.17, -.10, 0, .10, .19, .245, .262], [.165, .158, .128, .135, .205, .252, .250, .195, .125, .0]); 
    g.add(p, lambda q: np.maximum(L(q[0] - c[0], q[2] - c[2]) - .128 * R_, np.abs(q[1] - c[1] - .252) - .010), c + A(-.2, .2, -.2), c + A(.2, .3, .2), k=.008)
    def f(q): y = q[1] - c[1]; r = L(q[0] - c[0], (q[2] - c[2])); an = np.arctan2(q[0] - c[0], q[2] - c[2]); b = np.abs(r - prof(y) * R_ - .0035 * np.sin(y * 260) - .004 * np.sin(an * 3 + y * 8)) * .72 - th; return np.maximum(np.maximum(b, -.275 - y), y - .268)
    g.add(p, f, c - .34, c + .34)
def ashi_tsubo():
    """壺かぶり。肩まで隠れる素焼きの壺（骨 pot、割れると外れる）。下から、蝋で耳を塞いだ顔と、割れ残った縁の首輪"""
    s = Person(pitch=20, hip=.93, k=1.0, fat=(1.10, 1, 1.06), neck=2, head=-14, belly=.12, feet=((.17, .10), (-.17, -.08)), legth=1.12, hem=.52); g = s.g
    s.arm('R', (.27, 1.04, .46), (.12, .02, 1), palm=(0, -1, 0), curl=.28, spread=.55, thick=1.12, k=1.03); s.arm('L', (.25, 1.12, .43), (.05, .12, 1), palm=(0, -1, 0), curl=.22, spread=.6, thick=1.12, k=1.03)
    s.trousers('cloth_b', end=.42); s.gaunt(.6); s.belt(n=4, r=.012); s.flap('apron', 1, 0, .15, .40, mat='sack'); s.flap('tail', -1, .02, .12, .32, mat='sack'); s.sash('L', r=.014)
    # 顔：耳に蝋
    for sd in (1, -1): e = s.hf((sd * .078, 1.575, .015)); p = g.part('wax%d' % (sd > 0), 'wax', ['head']); g.add(p, lambda q: ell(q, e, (.024, .034, .030)) + .004 * noise(q, 40), *bb(e, r=.07), k=.004)
    n0 = s.Jn['neck']; C = s.hf((0, 1.60, .015)); C = C + A(0, .02, 0); pt = g.sub(C, r=.36, h=.0060); pp = pt.part('pot', 'clay', ['pot']); _pot(pt, pp, C, 1.0); s.J['pot'] = tuple(C - A(0, .2, 0)); s.T['pot'] = tuple(C + A(0, .25, 0)); s.par['pot'] = 'head'
    # 壺の口を縛る縄と、墨で書いた目ひとつ。胴を走る継ぎ（漆で継いだ跡）
    rope(pt, pt.part('potrope', ROPE, ['pot']), ringpts(C - A(0, .208, 0), (0, 1, 0), .150, 26, 1, wob=.002), .0115, 60); rope(pt, pt.part('potrope2', ROPE, ['pot']), ringpts(C - A(0, .190, 0), (0, 1, .04), .150, 26, 1, wob=.002, seed=4), .0105, 60)
    [pt.add(pt.part('ear%d' % (sd > 0), 'clay', ['pot']), lambda q: (lambda z: L(L(z[0], z[1]) - .038, z[2]) - .013)([q[0] - C[0] - sd * .235, q[1] - C[1] - .09, q[2] - C[2]]), *bb(C + A(sd * .24, .09, 0), r=.07), k=.010) for sd in (1, -1)]
    # 割れ残りの縁：首輪のように肩へ載る。割れ口は鋭い
    rc = C - A(0, .205, -.0); rg = g.sub(rc, r=.24, h=.0055); rp = rg.part('rim', 'clay', ['rim']); 
    def rim(q): y = q[1] - rc[1]; an = np.arctan2(q[0] - rc[0], q[2] - rc[2]); e = .045 + .055 * np.abs(np.sin(an * 2.5 + 1)) + .030 * np.abs(np.sin(an * 7)); r = L(q[0] - rc[0], q[2] - rc[2]); return np.maximum(np.abs(r - np.interp(y, [-.06, -.03, .0, .05, .12], [.160, .152, .124, .150, .200])) - .012, np.maximum(-.062 - y, (y - e) * .7))
    rg.add(rp, rim, rc - .23, rc + .23); s.J['rim'] = tuple(rc); s.T['rim'] = tuple(rc + A(0, .1, 0)); s.par['rim'] = 'neck'
    n1_ = s.Jn['neck']; [rope(g, g.part('pad%d' % i, 'straw', ['chest']), on(g.d.copy(), g, ringpts(n1_ + A(0, .012 - .026 * i, -.004), s.R @ A(0, 1, .1), .115 + .022 * i, 24, .92), .012), .0165, 34) for i in range(3)]
    for i, a in enumerate((-1.35, 1.0, 1.45)): o = on(g.d.copy(), g, [s.Jn['hips'] + A(np.sin(a) * .24, .02 - .03 * i, np.cos(a) * .22)], .018)[0]; nn = nrm(A(np.sin(a), .1, np.cos(a))); M = axes(A(0, 1, 0), nn); g.add(g.part('shard%d' % i, 'clay', ['hips']), lambda q: (lambda z: np.maximum(np.abs(z[2] + z[0] ** 2 * 2) - .0055, np.maximum(np.abs(z[0]) - .045 + .25 * z[1], np.abs(z[1] + .1 * z[0]) - .048)))(loc(q, o, M)) * .8, *bb(o, r=.08)); rope(g, g.part('ss%d' % i, ROPE, ['hips']), np.array([o + A(0, .045, 0), o + A(0, .10, -.0) - nn * .008]), .004, 100)
    def ex(t, n1, n2, n3):
        q = t.P - C; an = np.arctan2(q[:, 0], q[:, 2]); w = t.m('pot', 'ear0', 'ear1'); t.lay(w * ss(.10, .30, q[:, 1] + n1 * .12) * .8, (.075, .062, .048), .42); dr = ss(.05, .0, np.abs(t.noise(3, 2, 71))) * ss(.2, .0, q[:, 1]); t.lay(w * dr * .5, (.22, .20, .165), .9); t.lay(w * ss(.0, .3, t.noise(6, 4, 72)) * .65, (.050, .040, .032), .7); t.lay(w * ss(.1, .32, t.noise(4, 4, 73) + .25 * t.up) * .7, (.055, .070, .032), .9)
        eye = np.abs(np.hypot(an * .235, (q[:, 1] - .03) * 1.5) - .055 - n2 * .004) - .0075; pu = np.hypot(an * .235, q[:, 1] - .03) - .017 - n2 * .004; ink = ss(.004, -.002, np.minimum(eye, pu)); t.lay(w * ink * .92, (.016, .013, .012), .62); cr = ss(.006, .0, np.abs(an - 1.0 + .25 * np.sin(q[:, 1] * 22) + n1 * .5) * .235); t.lay(w * cr, (.12, .028, .014), .28, 0, cr * .0012); t.lay(t.m('wax'), np.array([.40, .33, .18]) * (1 + .3 * n2[:, None]), .34)
        rm = t.m('rim'); e = t.P[:, 1] - rc[1]; t.lay(rm * ss(.03, .08, e) * np.clip(-t.cav * 3, 0, 1), (.42, .26, .16), .7)
    return s.out(lambda t: dress(t, (.265, .235, .205), (.115, .085, .095), cloth_=dict(cloth_b=(.085, .078, .062)), col=dict(clay=(.155, .082, .050)), seed=7, extra=ex), 22000, 1536, dict(segs=dict(P=['pot', F3(C - A(0, .1, 0)), F3(C + A(0, .26, .05))])))
def ashi_doro():
    """泥被り。片肩だけ盛り上がった土の人。頭は胸へ沈み、口だけが空を向く。胸を斜めに一本の罅、背に抜けない葦"""
    s = Person(pitch=22, hip=.86, k=1.02, fat=(1.34, .96, 1.42), belly=.35, neck=-4, head=-58, feet=((.22, .10), (-.20, -.10)), toe=.45, legth=1.55, h=.0072, box=((-.60, .30, -.56), (.60, 1.85, .60))); g = s.g
    s.arm('R', (.44, .74, .30), (0, -.8, 1), palm=(1, 0, -.2), curl=.35, spread=.7, thick=1.72, k=1.16); s.arm('L', (.36, .84, .26), (0, -.9, 1), curl=.3, spread=.6, thick=1.30, k=1.04)
    m = g.part('mud', 'mudskin', ['hips', 'body', 'chest', 'neck']); Jn = s.Jn; c = Jn['chest']; lo, hi = g.lo, g.lo + g.h * (g.n - 1); lump = lambda q: .020 * noise(q, 4) + .014 * noise(q, 9) + .006 * noise(q, 24)
    for p0, r in ((Jn['armR'] + A(-.02, .05, -.04), (.21, .20, .22)), (Jn['armL'] + A(.01, .0, -.02), (.145, .13, .16)), (c + A(0, .03, -.13), (.26, .25, .16)), (Jn['spine'] + A(.02, -.04, .05), (.225, .20, .20)), (Jn['hips'] + A(0, -.06, 0), (.225, .17, .20))): g.add(m, lambda q: ell(q, p0, r) - lump(q), p0 - A(*r) * 1.35, p0 + A(*r) * 1.35, k=.075)
    g.bump(lambda q: lump(q) * .8 + .010 * np.maximum(0, np.sin(q[1] * 60 + 5 * noise(q, 3))) ** 3, lo, hi)
    for i, nm in enumerate(s.arms + s.legs): lg = (s.AG.get(nm) or s.LG[nm[-1]])[0]; lg.bump(lambda q: .012 * noise(q, 7) + .007 * noise(q, 18) + .007 * np.maximum(0, np.sin(q[1] * 75 + i + 4 * noise(q, 4))) ** 3 + (.018 * ss(.30, .06, q[1]) if nm[0] == 'G' else 0), lg.lo, lg.lo + lg.h * (lg.n - 1))
    fc, h0 = s.hf((0, 1.545, .080)), s.hf((0, 1.60, .02)); fw = nrm(s.hf((0, 1.56, .2)) - s.hf((0, 1.56, .0))); g.add(m, lambda q: ell(q, h0, (.128, .125, .130)) - .020 * noise(q, 8) - .010 * noise(q, 20), *bb(h0, r=.21), k=.04); g.add(m, lambda q: ell(q, s.hf((0, 1.655, .075)), (.085, .045, .060)) - .012 * noise(q, 14), *bb(h0, r=.22), k=.03); mo = fc + fw * .045; g.cut(lambda q: ell(q, mo, (.044, .058, .070)) + .010 * noise(q, 25), *bb(mo, r=.12)); [g.add(m, lambda q: rcone(q, mo + A(np.sin(a) * .050, 0, 0) + np.cos(a) * .060 * nrm(np.cross(fw, (1, 0, 0))), mo + A(np.sin(a) * .040, -.02, 0) + np.cos(a) * .045 * nrm(np.cross(fw, (1, 0, 0))) - fw * .03, .010, .006), *bb(mo, r=.13), k=.012) for a in np.linspace(0, 5.6, 9)]
    # 胸の罅（濡れた奥）
    P = on(g.d.copy(), g, [c + A(-.20, .10, .22), c + A(-.12, .04, .24), c + A(-.05, .05, .25), c + A(.02, -.04, .25), c + A(.09, -.05, .24), c + A(.15, -.14, .20)], 0); g.cut(lambda q: path(q, P, [.004, .013, .018, .020, .014, .005], .004, 1.) + .004 * noise(q, 30), *bb(*P, r=.05)); s.crack = P
    R = np.random.default_rng(4); rd = g.sub(c + A(-.2, .0, -.25), c + A(.15, .75, -.45), r=.14, h=.0062); rp = rd.part('reed', 'reed', ['chest'])
    for i in range(15): o = c + A(R.uniform(-.24, .16), R.uniform(-.05, .12), -.20); e = o + A(R.normal(0, .10), R.uniform(.30, .72), -R.uniform(.05, .28)); md = (o + e) / 2 + A(R.normal(0, .03), .03, -.04); rd.add(rp, lambda q: path(q, bez(o, md, e, 7), np.linspace(.0085, .0062, 7)), *bb(o, md, e, r=.03)); (rd.add(rp, lambda q: rcone(q, e - (e - md) * .3, e, .016, .009), *bb(e, r=.14)) if i % 3 == 0 else None)
    # 貝と銭
    for i in range(12): q0 = on(g.d.copy(), g, [c + A(R.uniform(-.25, .25), R.uniform(-.35, .2), .25)], .002)[0]; g.add(g.part('coin%d' % i, 'bronze', ['chest', 'body', 'hips']), lambda q: (lambda z: np.maximum(np.maximum(L(z[0], z[2]) - .017, np.abs(z[1]) - .003), .0045 - np.maximum(np.abs(z[0]), np.abs(z[2]))))(loc(q, q0, axes(A(R.normal(0, .4), R.normal(0, .4), 1)))), *bb(q0, r=.03))
    def paint(t):
        dress(t, (.13, .108, .080), (.07, .055, .042), seed=9, mud=.9, dirt=(.095, .075, .052)); n1, n2, n3 = t.noise(4, 4, 2), t.noise(16, 4, 3), t.noise(60, 3, 4); w = t.m(SKIN, 'mudskin'); c1, h1, r1 = t.tex('mud', 1.5, (.115, .090, .062), .7, 1.4); t.lay(w, c1 * (.7 + .8 * ss(-.3, .3, n1))[:, None], np.clip(.52 + .35 * n1, .2, .9), 0, h1 * .005 + n2 * .002)
        # 乾いた罅の網：二つの細胞模様の差で
        k = np.abs(t.noise(9, 2, 41)) + .5 * np.abs(t.noise(21, 2, 42)); cr = ss(.075, .015, k) * ss(-.15, .15, n1); t.lay(w * cr, (.030, .023, .017), .4, 0, -cr * .0032); t.lay(w * np.clip(-t.cav * 2, 0, 1) * (1 - cr) * .6, (.27, .225, .165), .93); d = np.min([np.linalg.norm(t.P - (P[i] * (1 - u) + P[i + 1] * u), axis=1) for i in range(5) for u in (0, .33, .66)], 0); t.lay(w * ss(.050, .012, d), (.055, .020, .016), .12); fc = np.linalg.norm(t.P - mo, axis=1); t.lay(w * ss(.05, .02, fc) * .9, (.05, .022, .020), .15); t.col *= (.6 + .4 * t.ao)[:, None]
    return s.out(paint, 22000, 1536)
def _scythe(s, a, Lh, back, blade, bw=.034, mat=IRON, drop=0., bend=.35, both=False):
    """長柄の鎌：柄は up、刃は hd 側へ弧を描く"""
    G, hd, up = a['G'], a['hd'], a['up']; top = G + up * Lh; sd = np.cross(hd, up); g = s.tool(a, G - up * back, top, top + hd * blade, r=.09, h=.0056); w = g.part('haft', WOOD, ['A0Rc']); K = [G - up * back, G - up * back * .3 + hd * .012, G + up * Lh * .5 - hd * .012, top]; g.add(w, lambda q: path(q, K, [.0165, .018, .0175, .016], .01) + .002 * noise(q, 18), *bb(*K, r=.05)); b = g.part('blade', mat, ['A0Rc']); Q = bez(top - up * .02, top + up * bend * blade * .55 + hd * blade * .55, top - up * blade * (.35 + drop) + hd * blade, 15)
    def bl(q):
        d = None
        for i in range(14):
            A0, B0 = Q[i], Q[i + 1]; dd = nrm(B0 - A0); nn = np.cross(sd, dd); z = [sum((q[j] - A0[j]) * v[j] for j in range(3)) for v in (dd, nn, sd)]; Ln = np.linalg.norm(B0 - A0); t = (i + np.clip(z[0] / Ln, 0, 1)) / 14; wd = bw * (1 - t ** 3) * np.interp(t, [0, .15, 1], [.7, 1, 1]); e = np.maximum(np.maximum(np.abs(z[2]) - (.0075 * np.clip((z[1] + wd) / (2 * wd + 1e-4), 0, 1) + .0022), np.abs(z[1]) - wd), np.maximum(-z[0] - .006, z[0] - Ln - .006)); d = e if d is None else np.minimum(d, e)
        return d * .85
    g.add(b, bl, *bb(*Q, r=.08)); lw = g.part('lash', ROPE, ['A0Rc']); [rope(g, lw, ringpts(top - up * (.03 + .011 * i), up, .022, 10), .0055, 110) for i in range(8)]; [rope(g, lw, ringpts(G + up * (.06 * j + .010 * i), up, .021, 10), .0048, 110) for j in (-1, 1) for i in range(4)]; g.dens = 1.2
    return [F3(top - up * .05), F3(Q[-2])]
def reedknight():
    """葦刈り。頭より高い葦束を背負い、葦の蓑に沈む細長い人。刃こぼれした長柄の鎌"""
    s = Person(pitch=24, hip=.98, k=1.10, fat=(.92, 1.0, .90), neck=-8, head=-6, feet=((.17, .18), (-.17, -.16)), legk=1.02, legth=.92, shoe='straw', hem=.40, box=((-.46, .38, -.50), (.46, 1.95, .56))); g = s.g
    r = s.arm('R', (.32, .98, .42), (-.25, -.25, 1), curl=1.3, k=1.02); l = s.arm('L', (.10, 1.06, .52), (-.5, -.1, 1), palm=(-.3, -.9, 0), curl=1.0, k=1.02)
    s.trousers('cloth_b', end=.7); s.shirt('cloth_a'); s.sleeves(end=.55, wide=.035); s.wraps(('AL', 'AR', 'GL', 'GR'), t0=.45, t1=.92); s.belt(n=3, r=.012); s.cowl('cloth_b', drape=.09, face=(.050, .040)); s.kasa(.255, high=.085, slope=.62)
    # 蓑：肩から腰へ、葦の葉を重ねる
    Jn = s.Jn; mn = g.part('mino', 'reed', ['chest', 'body', 'hips']); F0 = s.F; shell(g, mn, F0, g.lo, g.lo + g.h * (g.n - 1), lambda q: .022 + .010 * np.abs(np.sin(np.arctan2(q[0], q[2]) * 19 + 2 * noise(q, 4))) + .012 * ((q[1] * 7.0) % 1), .0075, lambda q: np.maximum(q[1] - Jn['neck'][1] - .005, Jn['hips'][1] - .10 + .045 * np.abs(np.sin(np.arctan2(q[0], q[2]) * 19)) - q[1]), .004)
    # 葦束：背から頭上へ。穂先が開く
    c = Jn['spine'] + s.R @ A(0, .02, -.17); ax = nrm(s.R @ A(.08, 1, -.10)); rd = g.sub(c - ax * .45, c + ax * 1.28, r=.42, h=.0085); rp = rd.part('reeds', 'reed', ['taba']); hp = rd.part('ears', 'straw', ['taba']); s.J['taba'] = tuple(c); s.T['taba'] = tuple(c + ax * .5); s.par['taba'] = 'chest'; R = np.random.default_rng(3); M = axes(ax); rd.dens = 1.1
    for i in range(110): a = R.uniform(0, 2 * pi); q0 = R.random() ** .5; o = c - ax * R.uniform(.30, .44) + (M[0] * np.cos(a) + M[2] * np.sin(a)) * .105 * q0; md = c + ax * .25 + (M[0] * np.cos(a) + M[2] * np.sin(a)) * .085 * q0; e = c + ax * R.uniform(.70, 1.18) + (M[0] * np.cos(a) + M[2] * np.sin(a)) * (.08 + .26 * q0 * R.uniform(.5, 1.1)); rd.add(rp, lambda q: path(q, [o, md, (md + e) / 2 + ax * .02, e], [.0090, .0100, .0082, .0066]), *bb(o, md, e, r=.03)); (rd.add(hp, lambda q: rcone(q, e - nrm(e - md) * .13, e, .019, .006) + .004 * noise(q, 60), *bb(e, r=.16)) if i % 3 == 0 else None)
    for t in (-.16, .20): [rope(rd, rd.part('tie%d%d' % (t > 0, j), ROPE, ['taba']), ringpts(c + ax * (t + .016 * j), ax, .106 + .004 * j, 22, 1, wob=.003, seed=j), .0105, 60) for j in range(2)]
    for n in 'LR': s.sash(n, r=.012)
    h = _scythe(s, r, .78, .62, .52); return s.out(lambda t: dress(t, (.225, .215, .175), (.095, .085, .080), cloth_=dict(cloth_a=(.090, .100, .068), cloth_b=(.065, .070, .055)), seed=11, mud=.75), 26000, 1536, dict(segs=dict(B=['A0Rc', F3(r['G']), F3(r['G'] - r['up'] * .62)]), haft=h, two=F3(r['G'] + r['up'] * .36), axis=F3(r['up'])))
def _net(g, p, top, ax, L_, r0, r1, seed, n=26, fold=.03):
    """垂れた網の束：編み目の筋を持つ、襞のある布"""
    M = axes(ax, (0, 0, 1))
    def f(q): z = loc(q, top, M); t = np.clip(z[1] / L_, 0, 1); an = np.arctan2(z[0], z[2]); r = r0 + (r1 - r0) * t ** .8 + fold * t * np.sin(an * 7 + seed + 2 * np.sin(an * 2)) + .012 * np.sin(t * 9 + an * 2) * t; u = an * n / 2; v_ = t * L_ / .034 * pi; cord = np.minimum(np.abs(np.sin(u + v_ * .5)), np.abs(np.sin(u - v_ * .5))); d = np.abs(L(z[0], z[2]) - r) - .0075; return np.maximum(np.maximum(d + .0045 * ss(.10, .35, cord), z[1] - L_), -z[1]) * .7
    g.add(p, f, *bb(top, top + nrm(ax) * L_, r=max(r0, r1) + fold + .04))
def netter():
    """投網打ち。右肩に丸く垂れた網（骨 net、投げると消える）。鉛の錘が裾に並び、腰に短い銛。髪で繕った網"""
    s = Person(pitch=12, hip=.945, k=1.04, fat=(1.08, 1, 1.02), neck=4, head=-4, feet=((.18, .10), (-.18, -.12)), legth=1.04, shoe=None, hem=.56, box=((-.52, .52, -.42), (.52, 1.85, .46))); g = s.g
    r = s.arm('R', (.32, .98, .26), (0, -1, .22), curl=1.3, thick=1.10); l = s.arm('L', (.30, 1.00, .22), (0, -.6, 1), curl=.8, thick=1.06); s.shirt('cloth_a', y0=s.Jn['spine'][1] - .06); s.sleeves(('L',), end=-.05, wide=.03); s.belt(n=4, r=.0115); s.flap('fl', 1, .02, .12, .30, mat='cloth_b'); s.flap('bk', -1, 0, .13, .26, mat='cloth_b'); s.g.add(s.g.part('loin', 'cloth_b', ['hips']), lambda q: ell(q, s.Jn['hips'] + A(0, -.02, 0), (.185, .13, .155)), *bb(s.Jn['hips'], r=.24), k=.01)
    s.hair(line=.01, bun=True); s.band(1.632, .020, 'cloth_c'); s.wraps(('AR', 'GL'), 'cloth_c', .30, .85)
    # 肩の網：前と後ろへ振り分け、右の肩で束ねる
    S = s.Jn['armR'] + A(-.01, .085, 0); nt = g.sub(S + A(0, .05, .26), S - A(.03, .74, .30), r=.20, h=.0062); np_ = nt.part('net', 'net', ['net']); nt.dens = 1.25; 
    for z, L_, sd in ((1, .60, 0), (-1, .72, 2)): _net(nt, np_, S + A(0, .045, z * .025), (-.06, -1, z * .26), L_, .050, .135, sd)
    for j in range(5): rope(nt, np_, bez(S + A(.05 - .02 * j, -.02, .16), S + A(.03 - .02 * j, .115, 0), S + A(.05 - .02 * j, -.02, -.16), 9), .0095, 60); 
    ld = nt.part('lead', 'lead', ['net'])
    for z, L_ in ((1, .60), (-1, .72)):
        e = S + A(0, .045, z * .025) + nrm(A(-.06, -1, z * .26)) * L_
        for i in range(12): a = i / 12 * 2 * pi; c = e + A(np.cos(a) * .14, .004 * np.sin(i * 3), np.sin(a) * .14); nt.add(ld, lambda q: rcone(q, c + A(0, .016, 0), c - A(0, .022, 0), .0105, .013), *bb(c, r=.05))
    s.J['net'] = tuple(S); s.T['net'] = tuple(S - A(0, .4, 0)); s.par['net'] = 'chest'
    # 手繰り綱：右手から腰へ。銛は右手（骨 spear、普段は腰）
    G, up, hd = r['G'], r['hd'], r['up']; sp = g.sub(G - hd * .55, G + hd * .86, r=.07, h=.0052); w = sp.part('spear', WOOD, ['spear']); a0, a1 = G - hd * .52, G + hd * .58; sp.add(w, lambda q: rcone(q, a0, a1, .0135, .0145) + .0015 * noise(q, 20), *bb(a0, a1, r=.04)); ir = sp.part('barb', IRON, ['spear']); a2 = G + hd * .84; sp.add(ir, lambda q: np.minimum(rcone(q, a1 - hd * .06, a2, .0165, .0015), np.minimum(*[rcone(q, a2 - hd * .07, a2 - hd * .15 + up * x, .009, .002) for x in (.045, -.045)])), *bb(a1 - hd * .06, a2, r=.07), k=.004); [rope(sp, sp.part('sl%d' % i, ROPE, ['spear']), ringpts(a1 - hd * (.02 + .011 * i), hd, .019, 10), .005, 110) for i in range(5)]; s.J['spear'] = tuple(G); s.T['spear'] = tuple(a2); s.par['spear'] = 'A0Rc'
    def ex(t, n1, n2, n3): t.lay(t.m('lead'), np.array([.155, .160, .165]) * (1 + .5 * n2[:, None]), .45, .75); w = t.m('net'); t.lay(w * np.clip(t.cav2 * 2 + .1, 0, 1) * .7, (.030, .026, .020), .8); t.lay(w * ss(.1, .3, n1) * .55, (.035, .028, .024), .5)
    return s.out(lambda t: dress(t, (.245, .200, .160), (.105, .080, .080), cloth_=dict(cloth_a=(.060, .082, .098), cloth_b=(.135, .120, .095), cloth_c=(.150, .125, .090)), col=dict(net=(.165, .140, .100)), seed=13, extra=ex), 26000, 1536, dict(held=['spear'], haft=[F3(a1 - hd * .2), F3(a2)]))
def hammerer():
    """鎚打ち。右腕だけが倍の太さ。革の前掛けは火傷の穴だらけ、頭は濡れ布で縛り、鎚は人の胴ほど"""
    s = Person(pitch=17, hip=.94, k=1.10, fat=(1.22, 1, 1.18), neck=10, head=-6, belly=.18, feet=((.22, .16), (-.22, -.14)), legth=1.18, shoe='leather', hem=.46, box=((-.56, .42, -.42), (.56, 1.98, .54)), h=.0064); g = s.g
    g.add(s.tr, lambda q: ell(q, s.Jn['armR'] + A(-.03, .03, -.01), (.150, .145, .150)), *bb(s.Jn['armR'], r=.24), k=.07)
    r = s.arm('R', (.44, .88, .30), (0, -.45, 1), curl=1.25, thick=1.78, k=1.10); l = s.arm('L', (.30, .98, .30), (0, -.2, 1), curl=.9, thick=1.02, k=.98); s.trousers('cloth_b', end=.55, amp=1.2); s.belt(n=3, r=.015, mat='leather'); s.gaunt(.5)
    # 革の前掛け：胸から膝へ
    ap = g.part('bib', 'leather', ['chest', 'body']); shell(g, ap, s.F, g.lo, g.lo + g.h * (g.n - 1), lambda q: .014 + .006 * noise(q, 8), .0072, lambda q: np.maximum(np.maximum(np.abs(q[0]) - (.13 + .35 * np.clip(s.Jn['chest'][1] + .02 - q[1], 0, .2)), q[1] - s.Jn['chest'][1] - .10), np.maximum(s.Jn['spine'][1] - .05 - q[1], s.Jn['chest'][2] - q[2])), .003); s.flap('apron', 1, 0, .20, .50, mat='leather'); s.sash('L', 'leather', .012, tw=1); s.sash('R', 'leather', .012, tw=1)
    s.cowl('cloth_c', drape=.05, face=(.050, .034)); s.band(1.632, .022, 'cloth_b'); s.wraps(('AR',), 'leather', .42, .90, .010, 7); s.wraps(('AL',), 'cloth_c', .2, .92)
    # 鎚：両端の潰れた鉄塊。柄は短く太い
    G, hd, up = r['G'], r['hd'], r['up']; sd = np.cross(hd, up); c = G + up * .52; M = np.stack([hd, up, sd]); hm = s.tool(r, G - up * .24, c + hd * .26, c - hd * .26, r=.15, h=.0062); w = hm.part('haft', WOOD, ['A0Rc']); hm.add(w, lambda q: rcone(q, G - up * .22, c + up * .12, .024, .027) + .002 * noise(q, 16), *bb(G - up * .22, c + up * .12, r=.05)); hh = hm.part('hammer', IRON, ['A0Rc'])
    hm.add(hh, lambda q: (lambda z: smin(box(z, (0, 0, 0), (.20, .080, .080), .022), np.minimum(box(z, (.20, 0, 0), (.035, .098, .098), .026), box(z, (-.20, 0, 0), (.035, .092, .092), .026)), .02) + .006 * noise(q, 13) + .004 * noise(q, 33))(loc(q, c, M)), *bb(c, r=.34)); [hm.add(hm.part('hoop%d' % i, IRON, ['A0Rc']), lambda q: (lambda z: np.maximum(box(z, (x, 0, 0), (.012, .089, .089), .012), -box(z, (x, 0, 0), (.03, .078, .078), .012)))(loc(q, c, M)), *bb(c, r=.3), k=.003) for i, x in enumerate((-.10, .10))]; [rope(hm, hm.part('hl%d' % i, 'leather', ['A0Rc']), ringpts(G + up * (-.10 + .022 * i), up, .029, 12), .009, 1) for i in range(10)]
    def ex(t, n1, n2, n3):
        q = t.P - c; x = np.abs(q @ hd); w = t.m('hammer', 'hoop0', 'hoop1'); t.lay(w * ss(.195, .235, x), np.array([.36, .345, .33]) * (1 + .4 * n2[:, None]), .27, .95); t.lay(w * ss(.15, .2, x) * ss(.235, .2, x) * ss(.0, .25, n1) * .7, (.10, .055, .11), .35, .8); b = t.m(SKIN) * ss(.0, .5, (t.P[:, 0] < -.16) * 1.) ; brn = ss(.10, .24, t.noise(26, 3, 61)); t.lay(b * brn * .7, (.17, .055, .045), .42, 0, -brn * .001); sm = t.m(SKIN, 'leather', 'cloth_b', 'cloth_c') * ss(-.05, .35, n1) * .5; t.lay(sm, (.030, .026, .024), .8); ho = ss(.30, .36, t.noise(17, 2, 88)) * t.m('apron', 'bib'); t.lay(ho, (.012, .009, .008), .9, 0, -ho * .003)
    return s.out(lambda t: dress(t, (.235, .165, .125), (.115, .070, .065), cloth_=dict(cloth_b=(.060, .052, .048), cloth_c=(.060, .052, .045)), col=dict(iron=(.10, .092, .090), leather=(.060, .036, .022)), seed=17, dirt=(.045, .040, .038), extra=ex), 25000, 1536, dict(haft=[F3(c - hd * .12), F3(c + hd * .24)]))
def ashghoul():
    """灰掻き。灰で固まった背の瘤（伏せると、それだけが灰の山に見える）。口に灰除けの面、長い指、背負い籠の骨"""
    s = Person(pitch=46, hip=.80, k=1.02, fat=(.92, 1.02, .84), neck=-24, head=-26, feet=((.20, .16), (-.20, -.14)), toe=.4, legth=.88, hem=.40, box=((-.46, .38, -.62), (.46, 1.62, .74))); g = s.g
    s.arm('R', (.32, .46, .62), (0, -.7, 1), palm=(.4, -.6, -.5), curl=.55, spread=.7, thick=.96, k=1.12); s.arm('L', (.30, .52, .58), (0, -.7, 1), palm=(-.4, -.6, -.5), curl=.5, spread=.7, thick=.96, k=1.12); s.gaunt(1.4); s.trousers('cloth_b', end=.35, amp=1.3); s.belt(n=3, r=.012); s.wraps(('AL', 'AR'), 'cloth_c', .25, .95); s.wraps(('GL', 'GR'), 'cloth_c', .3, .95)
    Jn = s.Jn; c = Jn['chest'] + s.R @ A(0, -.10, -.15); ash = g.part('hump', 'ash', ['chest', 'body']); lum = lambda q: .030 * noise(q, 4) + .018 * noise(q, 10) + .007 * noise(q, 28)
    for o, r in ((A(0, 0, 0), (.31, .20, .33)), (A(.13, .06, -.12), (.17, .13, .17)), (A(-.12, .08, .12), (.18, .13, .18)), (A(0, .10, .02), (.17, .11, .20))): g.add(ash, lambda q: ell(q, c + o, r) - lum(q), c + o - A(*r) * 1.3, c + o + A(*r) * 1.3, k=.05)
    # 灰から突き出た、焼け残りの木と骨
    R = np.random.default_rng(8); ch = g.sub(c + A(0, .12, 0), r=.42, h=.0062); cp = ch.part('chars', 'charwood', ['chest'])
    for i in range(12): o = c + A(R.uniform(-.2, .2), .10, R.uniform(-.22, .20)); e = o + A(R.normal(0, .10), R.uniform(.10, .26), R.normal(-.02, .10)); rr = R.uniform(.012, .026); ch.add(cp, lambda q: np.maximum(rcone(q, o, e, rr, rr * .75) + .004 * noise(q, 26), -9), *bb(o, e, r=.06))
    s.cowl('cloth_c', drape=.06, face=(.052, .030)); m = s.hf((0, 1.545, .095)); h0, u = s.hu(); mk = g.part('mask2', 'leather', ['head']); g.add(mk, lambda q: smin(ell(q, m, (.052, .046, .040)), np.minimum(*[rcone(q, m + u[2] * .025 + u[0] * x, m + u[2] * .068 + u[0] * x * 1.35 - u[1] * .012, .021, .024) for x in (.024, -.024)]), .012), *bb(m, r=.13), k=.004); [g.cut(lambda q: rcone(q, m + u[2] * .050 + u[0] * x * 1.2, m + u[2] * .09 + u[0] * x * 1.4 - u[1] * .014, .016, .018), *bb(m + u[2] * .08, r=.09)) for x in (.024, -.024)]
    def ex(t, n1, n2, n3):
        w = t.m('hump'); a, h1, r1 = t.tex('mud', 2.6, (.150, .143, .136), .15, 1.2); t.lay(w, a * (.75 + .6 * ss(-.3, .3, n1))[:, None], .96, 0, h1 * .003 + n3 * .001); t.lay(w * ss(.14, .3, t.noise(13, 3, 31)) * .8, (.050, .046, .044), .9); up = np.clip(t.N[:, 1] * 1.1 + n1 * .8 - .05, 0, 1) * (1 - w) * (1 - .8 * t.m('charwood')); t.lay(up * .72, np.array([.185, .178, .168]) * (1 + .3 * n3[:, None]), .97, 0, n3 * .0012); em = ss(.20, .28, t.noise(19, 3, 55)) * t.m('charwood', 'hump') * np.clip(t.cav2 * 3, 0, 1); t.lay(em, (.62, .13, .02), .7)
    return s.out(lambda t: dress(t, (.165, .150, .140), (.080, .062, .062), cloth_=dict(cloth_b=(.060, .056, .052), cloth_c=(.115, .105, .095)), col=dict(leather=(.040, .030, .025)), seed=19, dirt=(.16, .15, .14), mud=.35, extra=ex), 24000, 1536)
def ama():
    """素潜り女。白い磯手拭いに濡れた磯着、腰に桶（骨 oke、掴みで手へ移る）、身の丈を超す細い銛、足に重り"""
    s = Person(pitch=20, hip=.90, k=.97, fat=(.90, 1, .88), neck=-4, head=-10, feet=((.15, .20), (-.15, -.16)), legth=.94, hem=.52); g = s.g
    r = s.arm('R', (.27, .92, .16), (0, -1, .12), curl=1.35, thick=.94); l = s.arm('L', (.16, 1.00, .46), (-.5, -.75, .4), palm=(-.6, .2, -.6), curl=1.2, thick=.94); s.shirt('cloth_w1', off=.009, amp=.8); s.sleeves(end=-.02, wide=.030, mat='cloth_w1', off=.010); s.trousers('cloth_w1', off=.011, end=-.12, amp=.8); s.belt(n=4, r=.010); s.wraps(('GL', 'GR'), 'cloth_b', .35, .8)
    s.cowl('cloth_w1', off=.008, face=(.056, .062), drape=.045, amp=.7); s.band(1.640, .018, 'cloth_c'); s.longhair(.44, 34, face=2.3)
    # 綱と重り
    s.sash('R', r=.0095, tw=70); Jn = s.Jn; B0 = Jn['hips'] + A(0, .06, 0); w = g.part('wt', 'lead', ['hips']); P = on(g.d.copy(), g, ringpts(B0 + A(0, .035, 0), (0, 1, .1), .24, 14), .018)
    for i, c in enumerate(P[:-1]):
        if i in (2, 3, 4): continue
        g.add(w, lambda q: box([q[0] - c[0], q[1] - c[1], q[2] - c[2]], (0, 0, 0), (.019, .032, .019), .010) + .003 * noise(q, 30), *bb(c, r=.06))
    # 桶：杉板と竹の箍
    c = B0 + A(.222, -.03, -.09); ax = nrm(A(.10, 1, -.05)); k = g.sub(c, r=.27, h=.0056); pp = k.part('oke', WOOD, ['oke']); M = axes(ax); k.add(pp, lambda q: (lambda z, an: np.maximum(np.maximum(np.abs(L(z[0], z[2]) - (.135 + .10 * z[1]) - .0025 * np.abs(np.sin(an * 9))) - .0085, np.abs(z[1]) - .115), -9) if 0 else np.minimum(np.maximum(np.abs(L(z[0], z[2]) - (.135 + .10 * z[1]) - .0022 * np.abs(np.sin(an * 9))) - .0085, np.abs(z[1]) - .115), np.maximum(L(z[0], z[2]) - .13, np.abs(z[1] + .085) - .008)))(*(lambda z: (z, np.arctan2(z[0], z[2])))(loc(q, c, M))), *bb(c, r=.24)); [rope(k, k.part('hoop%d' % (y > 0), 'straw', ['oke']), ringpts(c + ax * y, ax, .146 + .10 * y, 26), .0085, 90) for y in (-.065, .055)]; s.J['oke'] = tuple(c); s.T['oke'] = tuple(c + ax * .15); s.par['oke'] = 'hips'
    G, up, hd = r['G'], r['hd'], r['up']; a0, a1, a2 = G - hd * .72, G + hd * .98, G + hd * 1.22; sp = s.tool(r, a0, a2, r=.05, h=.0050); w = sp.part('pole', WOOD, ['A0Rc']); sp.add(w, lambda q: rcone(q, a0, a1, .0105, .0115), *bb(a0, a1, r=.03)); ir = sp.part('tine', IRON, ['A0Rc']); [sp.add(ir, lambda q: path(q, [a1 - hd * .05 + up * x * .008, a1 + hd * .05 + up * x * .026, a2 + up * x * .024], [.0075, .0062, .0016]), *bb(a1 - hd * .05, a2, r=.05)) for x in (1, -1)]; [rope(sp, sp.part('l%d' % i, ROPE, ['A0Rc']), ringpts(a1 - hd * (.045 - .010 * i), hd, .015, 9), .0045, 110) for i in range(6)]; sp.dens = 1.3
    def ex(t, n1, n2, n3): w = t.m('cloth_w1'); cloth(t, w, (.225, .220, .195), 7., .3, 3); wt = ss(-.1, .25, n1 + .2 * n2); t.lay(w * wt * .55, (.125, .108, .088), .28); t.lay(t.m('lead'), np.array([.13, .125, .12]) * (1 + .5 * n2[:, None]), .5, .5); t.lay(t.m('hoop0', 'hoop1'), (.24, .20, .10), .6)
    return s.out(lambda t: dress(t, (.285, .240, .200), (.12, .095, .10), cloth_=dict(cloth_b=(.115, .11, .10), cloth_c=(.22, .055, .045)), col=dict(wood=(.21, .145, .085)), seed=23, wet=.6, mud=.2, extra=ex), 23000, 1536, dict(haft=[F3(G + hd * .5), F3(a2)], two=F3(G + hd * .40), axis=F3(hd)))
