"""柔らかい体と、小さな虫"""
from core import *
SKIN, PAP, MOUTH, SHELL, LEG, EYE = 'skin', 'pap', 'mouth', 'shell', 'leg', 'eye'
def slug():
    """苦汁海鼠。長さ1.9m。疣足の列、背の瘤、口のまわりの枝触手、塩の粉"""
    h = .0088; r0 = .30; Lb = 1.62; zh = .30; J, T, par = {}, {}, {}; n = 9; zs = np.linspace(zh - .06, -Lb + .16, n + 1); B = [f's{i}' for i in range(n)]
    for i in range(n): J[f's{i}'] = (0, r0, zs[i]); T[f's{i}'] = (0, r0, zs[i + 1]); par[f's{i}'] = 'body'
    J.update(body=(0, r0, zs[3]), head=(0, r0, zh - .04)); T.update(body=(0, r0, zs[4]), head=(0, r0, zh + .3)); par['head'] = 's0'; g = Sculpt((-.52, -.06, -Lb - .06), (.52, .82, zh + .12), h); sk = g.part('trunk', SKIN, B)
    Z = [-Lb, -Lb + .10, -Lb + .4, -1.0, -.5, 0, .2, zh]; W = [.05, .17, .26, .33, .335, .29, .235, .15]; HH = [.05, .15, .24, .295, .30, .26, .215, .14]
    def f(p): z = p[2]; w, hh = np.interp(z, Z, W), np.interp(z, Z, HH); y = p[1] - r0 + .03; k = np.where(y < 0, .74, 1.); a = ((np.abs(p[0]) / w) ** 2.2 + (np.abs(y) / (hh * k)) ** 2.2 + 1e-9) ** (1 / 2.2); return smax(smax((a - 1) * np.minimum(w, hh) * .9, z - zh, .05), -Lb - z, .03)
    g.add(sk, f, g.lo, g.lo + h * (g.n - 1)); g.bump(lambda q: -.012 * np.clip(np.sin(q[2] * 38 + 2.5 * noise(q, 3)), 0, 1) ** 3 + .016 * fbm(q, 4, 3), g.lo, g.lo + h * (g.n - 1), [sk])
    # 背の瘤：根もとの広い、先の尖った疣。五列、互い違い
    pp = g.part('papilla', PAP, B); R = np.random.default_rng(2)
    for row, a in enumerate((-1.25, -.72, -.24, .24, .72, 1.25)):
        for i in range(13):
            z = zh - .16 - (i + .5 * (row % 2)) * .128 + R.normal(0, .014); r = g.surf((np.sin(a) * .75, r0 - .03 + np.cos(a) * .75, z), (-np.sin(a), -np.cos(a), 0))
            if r is None: continue
            c, nn, _ = r; ln = R.uniform(.035, .085) * (1.25 if abs(a) > 1 else 1); tip = c + nrm(nn + A(0, .1, -.35)) * ln; g.add(pp, lambda p: rcone(p, c - nn * .02, tip, .034 + ln * .15, .0065, k=.7), *bb(c, tip, r=.08), k=.030)
    ft = g.part('feet', PAP, B)
    for s in (-1, 0, 1):
        for i in range(34): z = zh - .18 - i * .046 + R.normal(0, .006); x = s * .13 + R.normal(0, .014); g.add(ft, lambda p: rcone(p, (x, r0 - .22, z), (x + s * .014, .010, z), .013, .016), (x - .05, -.02, z - .05), (x + .05, r0 - .12, z + .05), k=.008)
    # 口：十二本の枝触手
    mg = g.sub((0, r0, zh - .05), (0, r0 - .10, zh + .22), r=.26, h=.0060); mg.dens = 2.4; mp = mg.part('mouth', MOUTH, ['head']); mg.add(mp, lambda p: L(L(p[0], p[1] - r0 + .035) - .088, p[2] - zh + .005) - .030, (-.2, r0 - .24, zh - .1), (.2, r0 + .16, zh + .1)); mg.add(mp, lambda p: ell(p, (0, r0 - .035, zh - .03), (.09, .09, .05)), (-.2, r0 - .24, zh - .1), (.2, r0 + .16, zh + .1), k=.02); mg.cut(lambda p: ell(p, (0, r0 - .035, zh + .015), (.032, .040, .05)), (-.1, r0 - .15, zh - .1), (.1, r0 + .1, zh + .1)); tn = mg.part('tent', MOUTH, ['head'])
    for i in range(12):
        a = i / 12 * 2 * pi + .2; d = A(np.sin(a), np.cos(a), 0); b0 = A(0, r0 - .035, zh + .005) + d * .085; b1 = b0 + d * .050 + A(0, 0, .075); b2 = b0 + d * (.105 + .03 * R.random()) + A(0, -.02, .10); mg.add(tn, lambda p: path(p, bez(b0, b1, b2, 6), [.019, .017, .015, .013, .011, .009], .004), *bb(b0, b1, b2, r=.04), k=.012)
        for j in range(7): q = nrm(d * R.uniform(.2, 1) + R.normal(0, .6, 3) + A(0, 0, .3)); m = b1 + (b2 - b1) * R.uniform(.3, 1); e = m + q * R.uniform(.022, .042); mg.add(tn, lambda p: rcone(p, m, e, .0085, .0060), *bb(m, e, r=.03), k=.006); mg.add(tn, lambda p: L(*[p[z] - e[z] for z in range(3)]) - .0095, *bb(e, r=.03), k=.006)
    def paint(t):
        n1, n2, n3 = t.noise(3, 4), t.noise(12, 3, 2), t.noise(45, 3, 3); c, hh, r = t.tex('brown_leather', 3.4, (.030, .021, .020), .5, 1.3); y = t.P[:, 1]; w = t.m(SKIN, PAP); be = ss(.16, .06, y); t.lay(w, c * (1 + .9 * n1[:, None]), .16 + .22 * ss(-.2, .3, n2), 0, hh * .0016 + n3 * .0012); sp = ss(.12, .26, n2 + .2 * n1); t.lay(w * sp * .6, np.array([.085, .050, .036]) * (.8 + .5 * hh[:, None]), .22); t.lay(w * be * .8, np.array([.155, .090, .070]) * (1 + .5 * n3[:, None]), .2); tip = t.m('papilla') * ss(.1, .7, -t.cav2 * 2.4); t.lay(t.m('papilla') * .6, np.array([.060, .034, .028]) * (1 + .6 * n2[:, None]), .2); t.lay(tip * .7, (.150, .098, .070), .22)
        m = t.m(MOUTH); t.lay(m, np.array([.130, .062, .050]) * (1 + .7 * n3[:, None]), .16, 0, n3 * .0012); t.lay(m * np.clip(-t.cav2 * 2, 0, 1) * .6, (.24, .175, .125), .2); cs, hs, _ = t.tex('salt', 2.2, (.66, .65, .62), .4); sl = np.clip(ss(.25, .9, t.N[:, 1]) * .7 + n2 * 1.3 + .6 * t.cav2 - .55, 0, 1) * w; t.lay(sl * .85, cs, .8, 0, hs * .003); t.lay(np.clip(t.cav2 * 2 - .2, 0, 1) * .7, (.010, .006, .006), .2); t.col *= (.5 + .5 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=22000, tex=2048, sharp=4, smooth=6, alias=dict(chest='s3', hips='s6', handR='head', handL='s5'), info=dict(kind='slug', spine=B, len=Lb + zh, y=r0, z=[float(z) for z in zs]))
def funamushi():
    """舟虫。実物の比で彫り（長さ1.0として）、群れで何十匹も描く。平たい七節の背板、長い触角、二叉の尾"""
    h = .0088; g = Sculpt((-.62, -.02, -1.05), (.62, .34, 1.0), h); J = dict(body=(0, .13, 0)); T = dict(body=(0, .13, .3)); bn = ['body']; sh = g.part('plates', SHELL, bn); R = np.random.default_rng(1)
    ws = lambda z: .235 * np.sqrt(np.clip(1 - (np.abs(z - .02) / .56) ** 2.5, 0, 1)) + .01
    for i in range(13):
        big = i < 7; z0 = .40 - i * .105 if big else .40 - 7 * .105 - (i - 7) * .052; L_ = .115 if big else .062; w = ws(z0) * (1 if big else .84 - (i - 7) * .055); y = .150 - .018 * abs(i - 3) * .3
        def f(p, z0=z0, L_=L_, w=w, y=y): x = np.abs(p[0]); u = (p[2] - z0) / L_; arch = y - .105 * (x / w) ** 2.2 - .014 * u; e = np.maximum(x - w * (1 - .03 * u), np.abs(p[2] - z0 + .085 * (x / w) ** 3 * (1 if big else 1.5)) - L_ * .60); return np.maximum(np.abs(p[1] - arch) - .011, e) * .8
        g.add(sh, f, (-w - .05, 0, z0 - L_ * 1.9), (w + .05, .25, z0 + L_), k=.003)
    g.add(sh, lambda p: ell(p, (0, .085, .02), (.17, .055, .47)), (-.25, 0, -.6), (.25, .2, .6), k=.01); g.add(sh, lambda p: ell(p, (0, .125, .485), (.115, .062, .075)), (-.2, 0, .35), (.2, .25, .6), k=.008); ey = g.part('eyes', EYE, bn)
    for s in (1, -1):
        g.add(ey, lambda p: ell(p, (s * .092, .138, .492), (.030, .034, .040)), *bb((s * .09, .13, .49), r=.06)); an = g.part('ant', LEG, bn); P = bez((s * .06, .12, .54), (s * .17, .17, .70), (s * .46, .05, .92), 9); g.add(an, lambda p: path(p, P, np.linspace(.013, .0065, 9)), *bb(*P, r=.04), k=.004); lg = g.part('legs', LEG, bn); U = [(s * .055, .06, -.60), (s * .085, .055, -.75), (s * .10, .035, -.98)]; g.add(lg, lambda p: path(p, U, [.017, .011, .006], .004), *bb(*U, r=.04), k=.006); U2 = [U[1], (s * .055, .035, -.93)]; g.add(lg, lambda p: path(p, U2, [.010, .006]), *bb(*U2, r=.04), k=.004)
        for i in range(7): z = .36 - i * .115; dz = (.10 - i * .05); K = [(s * .16, .075, z), (s * (.30 + .03 * np.sin(i)), .115, z + dz * .6), (s * (.44 + .03 * np.sin(i * 2)), .050, z + dz * 1.6), (s * (.52 + .03 * np.sin(i * 2)), -.004, z + dz * 2.1)]; g.add(lg, lambda p: path(p, K, [.021, .018, .0135, .0065], .004), *bb(*K, r=.05), k=.004)
    def paint(t):
        n1, n2, n3 = t.noise(5, 3), t.noise(18, 3, 2), t.noise(50, 2, 3); c, hh, r = t.tex('seaside_rock', 1.6, (.060, .056, .046), .8, 1.2); s = t.m(SHELL); t.lay(s, c, .34 + .2 * r, 0, hh * .003 + n3 * .001); x = np.abs(t.P[:, 0]); t.lay(s * ss(.0, .3, n2) * .7, np.array([.135, .125, .095]) * (1 + .6 * n3[:, None]), .4); t.lay(s * ss(.045, .0, x) * .5, (.030, .026, .020), .35); t.lay(s * np.clip(-t.cav * 1.6, 0, 1) * .7, (.21, .185, .13), .5); l = t.m(LEG); t.lay(l, np.array([.175, .135, .085]) * (1 + .5 * n2[:, None]), .38); t.lay(l * ss(.03, .0, np.abs(np.sin(t.P[:, 0] * 22))) * .8, (.045, .032, .022), .4); t.lay(t.m(EYE), (.008, .008, .009), .08); t.lay(np.clip(t.cav2 * 2 - .1, 0, 1) * .8, (.010, .009, .007), .6); t.col *= (.45 + .55 * t.ao)[:, None]
    return dict(g=g, J=J, par={}, tails=T, paint=paint, tris=3000, tex=512, smooth=0, alias=dict(chest='body', hips='body', head='body', handR='body', handL='body'), info=dict(kind='bug'))
