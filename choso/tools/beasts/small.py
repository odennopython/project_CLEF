"""小さい殻の者たち：兜宿り、骨蟹、壺蛸 ほか"""
from arthro import *
from people import *
F3 = lambda v: list(map(float, v))
def crabhelm():
    """兜宿り。沈んだ者の兜（面頬つき・片角折れ）を被った宿借り。兜は骨 helm、持ち上がると庇の下から目柄と鋏。腹は柔らかく裸"""
    k = 1.; g = Sculpt((-.24, .02, -.30), (.24, .62, .34), .0044); J, T, par = {}, {}, {}; y0 = .175; J['body'] = (0, y0, 0); T['body'] = (0, y0, .15); b = g.part('thorax', SHELL, ['body']); g.add(b, lambda p: ell(p, (0, y0, .03), (.098, .062, .115)), *bb((0, y0, .03), r=.16)); g.add(b, lambda p: ell(p, (0, y0 + .012, .105), (.066, .044, .058)), *bb((0, y0, .1), r=.10), k=.02)
    for i in range(3): g.bump(lambda p: -.004 * np.exp(-((p[2] - .02 - .035 * i) / .005) ** 2), A(-.12, y0, -.05), A(.12, y0 + .08, .16), [b])
    ab = g.part('belly', 'soft', ['ab1', 'ab2']); Q = bez(A(0, y0 + .005, -.04), A(.0, y0 + .02, -.20), A(.055, y0 + .11, -.20), 9); g.add(ab, lambda p: path(p, Q, np.interp(np.linspace(0, 1, 9), [0, .3, .7, 1], [.062, .078, .060, .022]), .02) + .0045 * np.sin(p[2] * 120 + p[1] * 90), *bb(*Q, r=.12), k=.02); J['ab1'] = tuple(Q[0]); J['ab2'] = tuple(Q[4]); T['ab1'] = tuple(Q[4]); T['ab2'] = tuple(Q[8]); par.update(ab1='body', ab2='ab1')
    legs = []
    for s, n in ((1, 'L'), (-1, 'R')):
        for i, (az, R_) in enumerate(((.62, 1.), (.02, 1.06), (-.58, .94))): nm = f'L{n}{i}'; legs.append(nm); leg3(g, J, T, par, nm, (s * .078, y0 - .012, .07 - .055 * i), az, (.10 * R_, .195 * R_, .245 * R_), (.262, .118, .0), (.0205, .0190, .0140), _hard, .0032, hs=(.75, .75, .62))
        e0, e1 = A(s * .026, y0 + .040, .135), A(s * .040, y0 + .092, .172); J['eye' + n] = tuple(e0); T['eye' + n] = tuple(e1); par['eye' + n] = 'body'; q = g.sub(e0, e1, r=.03, h=.0026); q.dens = 2.4; q.add(q.part('stalk' + n, SHELL, ['eye' + n]), lambda p: rcone(p, e0, e1, .0068, .0078), *bb(e0, e1, r=.03)); q.add(q.part('eye' + n, EYE, ['eye' + n]), lambda p: ell(p, e1 + A(0, .006, .004), (.0115, .0145, .0115)), *bb(e1, r=.03)); P = bez(A(s * .018, y0 + .02, .155), A(s * .06, y0 + .12, .25), A(s * .15, y0 + .10, .34), 9); J['ant' + n] = tuple(P[0]); T['ant' + n] = tuple(P[-1]); par['ant' + n] = 'body'; q = g.sub(*P, r=.02, h=.0034); q.add(q.part('ant' + n, TIP, ['ant' + n]), lambda p: path(p, P, np.linspace(.0052, .0030, 9)), *bb(*P, r=.02))
    for s, n, sz, tip in ((1, 'L', .46, .30), (-1, 'R', .30, .25)): P = ((s * .070, y0, .10), (s * .150, y0 + .020, .150), (s * .155, y0 - .005, .205), (s * .075, y0 - .040, tip + .05)); claw(g, J, T, s, n, P, sz, SHELL, 3 + s, 7); par.update({f'C{n}a': 'body', f'C{n}b': f'C{n}a', f'C{n}c': f'C{n}b', f'C{n}d': f'C{n}c'})
    # 兜：打ち出した鉢、筋、錣三段、折れた角、面頬。中は空洞
    C = A(0, .285, -.035); hg = g.sub(C, C + A(0, .12, .06), r=.27, h=.0044); hg.dens = 1.5; hp = hg.part('bowl', IRON, ['helm']); J['helm'] = (0, .25, -.03); T['helm'] = (0, .45, -.03); par['helm'] = 'body'; an = lambda p: np.arctan2(p[0] - C[0], p[2] - C[2])
    bowl = lambda p: np.maximum(np.abs(ell(p, C + A(0, .02, 0), (.150, .190, .172)) - .0025 * np.abs(np.sin(an(p) * 8)) ** 6 * 1.5) - .0060, C[1] + .004 - p[1]); hg.add(hp, bowl, C - A(.2, .02, .2), C + A(.2, .24, .2)); R = np.random.default_rng(3)
    for a in np.linspace(0, 2 * pi, 16, endpoint=False):
        P = [C + A(np.sin(a) * .150 * np.cos(e), .02 + .190 * np.sin(e), np.cos(a) * .172 * np.cos(e)) for e in np.linspace(.05, 1.42, 9)]; hg.add(hp, lambda p: path(p, P, np.full(9, .0052)), *bb(*P, r=.02), k=.003)
        for q in P[1:-1:2]: hg.add(hp, lambda p: ell(p, q * 1. + nrm(q - C) * .004, (.0062, .0062, .0062)), *bb(q, r=.02), k=.001)
    for j in range(3): # 錣：後ろと脇だけ
        y1, r0 = C[1] + .012 - .034 * j, .158 + .020 * j; hg.add(hg.part('neckg%d' % j, 'lacq', ['helm']), lambda p: np.maximum(np.maximum(np.abs(L(p[0] - C[0], (p[2] - C[2]) / 1.12) - r0 - (y1 - p[1]) * .42) - .0050, np.abs(p[1] - y1 + .012) - .021 - .0025 * np.sin(an(p) * 30)), np.cos(an(p)) - .20 - .25 * (j == 2) * (an(p) > 0)) * .85, C + A(-.27, -.14, -.28), C + A(.27, .04, .20))
        for a in np.arange(-pi + .3, pi - .3, .16):
            if np.cos(a + pi) < -.1 or 1:
                aa = a + pi; 
                if np.cos(aa) > .12: continue
                q = C + A(np.sin(aa) * (r0 + .010), y1 - C[1] + .002, np.cos(aa) * (r0 + .010) * 1.12); hg.add(hg.part('lace', ROPE, ['helm']) if a < -pi + .35 and j == 0 else [i for i, z in enumerate(g.parts) if z[0] == 'lace'][-1], lambda p: rcone(p, q, q - A(0, .020, 0) + nrm(A(np.sin(aa), 0, np.cos(aa))) * .008, .0042, .0042), *bb(q, r=.035), k=.001)
    vb = C + A(0, .030, .165); hg.add(hg.part('visor', 'lacq', ['helm']), lambda p: np.maximum(np.maximum(np.abs(p[1] - vb[1] + .22 * (p[2] - vb[2]) + 1.1 * p[0] ** 2) - .0055, L(p[0], p[2] - C[2]) - .245), np.maximum(.150 - L(p[0], (p[2] - C[2]) / 1.1), .55 - np.cos(an(p)))) * .85, *bb(vb, r=.17))
    for s, Lh in ((1, 1.), (-1, .42)): # 角：右は折れ
        P = bez(C + A(s * .055, .115, .150), C + A(s * .150, .150, .185), C + A(s * .215, .325, .150), 11); m = int(round(10 * Lh)) + 1; hg.add(hg.part('horn%d' % s, 'bronze', ['helm']), lambda p: path(p, P[:m], np.linspace(.0195, .0045 if s > 0 else .0135, m), .003, .42, (0, 0, 1)), *bb(*P[:m], r=.03), k=.002)
    hg.cut(lambda p: ell(p, C + A(-.095, .125, .075), (.030, .040, .040)) + .006 * noise(p, 40), *bb(C + A(-.095, .125, .075), r=.07)); bpts = scatter(hg, 5, 34, lambda R: (C + A(R.normal(.06, .06), .35, R.normal(-.05, .07)), (0, -1, 0)), [hp], .012); barnacles(hg, hg.part('barn', BARN, ['helm']), bpts, 8, (.006, .014), k=.002)
    g.bump(lambda q: .0018 * noise(q, 60) + .0016 * np.clip(noise(q, 34), 0, 1), g.lo, g.lo + g.h * (g.n - 1), [b])
    def paint(t):
        n1, n2, n3 = t.noise(7, 4), t.noise(28, 4, 2), t.noise(80, 3, 3); sh = t.m(SHELL, TIP); c, h, r = t.tex('leather_white', 6., (.175, .070, .042), .5, 1.2); t.lay(sh, c * (1 + .5 * n2[:, None]), .42, 0, h * .0006); t.lay(sh * ss(.1, -.5, t.up) * .6, (.30, .205, .145), .5); t.lay(t.m(TIP) * .7, (.055, .028, .024), .4); t.lay(sh * np.clip(-t.cav * 2 - .1, 0, 1) * .5, (.36, .20, .125), .4); flesh(t, t.m('soft'), (.30, .205, .175), (.17, .085, .09), 4, .5); t.lay(t.m(EYE), (.008, .008, .009), .05)
        ir = t.m(IRON); c, h, r = t.tex('rusty_metal_04', 6., (.085, .064, .052), .9, 1.2); t.lay(ir, c, .55, .55, h * .0010); t.lay(ir * np.clip(-t.cav * 2.4 - .1, 0, 1), (.30, .27, .24), .32, .85); t.lay(ir * ss(.0, .3, n1) * .6, (.155, .060, .026), .9, 0, n2 * .0006); lq = t.m('lacq'); t.lay(lq, np.array([.022, .017, .017]) * (1 + .5 * n2[:, None]), .28); t.lay(lq * ss(.05, .3, n1 + .4 * n2 - t.cav), (.115, .040, .022), .75, 0, -.0006); c, h, _ = t.tex('hessian_230', 14., (.120, .034, .030), .7); t.lay(t.m(ROPE), c, .85, 0, h * .0005); t.lay(t.m('bronze'), np.array([.30, .205, .075]) * (1 + .4 * n2[:, None]), .36, .85); t.lay(t.m('bronze') * ss(-.05, .3, n1 + t.cav2), (.055, .125, .095), .8, .1); c, h, _ = t.tex('coral_stone_wall', 9., (.30, .275, .225), .5); t.lay(t.m(BARN), c, .8)
        gr = np.clip(n1 * 2 + .4 * t.up - .25, 0, 1) * (ir + lq); t.lay(gr * .55, (.050, .062, .028), .7); t.lay(ss(.13, .0, t.P[:, 1] + n1 * .06) * .6, (.075, .060, .044), .7); t.col *= (.48 + .52 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=20000, tex=1536, alias=dict(head='eyeL', chest='body', hips='body', handR='CRc', handL='CLc'), info=dict(kind='crab', legs=legs, claws=['CR', 'CL'], segs=dict(H=['helm', F3(C + A(0, .10, .1)), F3(C + A(.12, .24, .20))])))
