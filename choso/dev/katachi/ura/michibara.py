"""裏の道の「満ち腹」を彫って焼く： CHOSO_BEASTS=<作業場（cache/ tex/ py/）> python3 michibara.py <出す所> [draft]
 溺れた名残を喰い過ぎて、動けなくなった者。腹だけが膨れ、皮が張って薄い。頭は地に付き、細い腕が自分の腹を抱えている。
 骨：body（動かない根）、hara（腹。息と割れ）、mune（胸）、atama（頭）、udeL・udeR（腕。手は腹に乗り、息と一緒に動く）、ashi（下敷きの脚）。体は js/rigs/hara.js、置く所は docs/126"""
import sys, os
H_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H_ + '/../../../tools/beasts')
import core
from core import *
HARA, MI, KUCHI, TSUME = 'hara', 'mi', 'kuchi', 'tsume'
C0 = A(0, .50, -.16); R0 = A(.86, .60, .98)
def hara_d(p):
    """腹：下ほど広く、地に押されて潰れる。片側へ少し流れている"""
    x, z = p[0] - C0[0], p[2] - C0[2]; t = np.clip(p[1] / 1.07, 0, 1.6); lean = .10 * t; an = np.arctan2(x, z); w = 1 + .045 * np.sin(an * 3 + .8) + .03 * np.sin(an * 5 + 2.1)   # 水を入れた袋：裾がいちばん広く、まん丸でない
    rho = L((x + lean) / (.93 * w), (z - .04 * t) / (1.02 * w)); ya = .035 * np.sin(an * 2 + .5) + .02 * np.sin(an * 7); am = .55 + .45 * np.sin(an * 2 - 1.1) * np.sin(an + .4); roll = am * (.045 * np.exp(-((p[1] - .12 - ya) / .075) ** 2) - .034 * np.exp(-((p[1] - .25 - ya) / .05) ** 2)) + .018 * np.exp(-((p[1] - .40 - ya * 2) / .09) ** 2) * (1 - am)   # 裾の一巻きの弛み
    return (np.maximum(rho - roll, 0) ** 2.15 + t ** 2.0 + 1e-9) ** .48 * .62 - .62
def michibara():
    h = .0125; B = ['body', 'hara', 'mune', 'atama', 'udeL', 'udeR', 'ashi']
    J = dict(body=(0, .05, -.16), hara=(0, .30, -.16), mune=(0, .34, .70), atama=(.06, .24, 1.16), udeL=(.24, .40, .88), udeR=(-.24, .40, .88), ashi=(0, .12, -.90))
    T = dict(body=(0, .05, .1), hara=(0, .62, -.16), mune=(.02, .30, 1.02), atama=(.16, .15, 1.44), udeL=(.66, .62, .60), udeR=(-.66, .56, .56), ashi=(0, .07, -1.5)); par = dict(hara='body', mune='body', atama='mune', udeL='mune', udeR='mune', ashi='body')
    g = Sculpt((-1.16, -.08, -1.30), (1.16, 1.22, 1.28), h); R = np.random.default_rng(7); all_ = (g.lo, g.lo + h * (g.n - 1))
    hr = g.part('hara', HARA, ['hara', 'body', 'mune'])
    g.add(hr, lambda p: smax(hara_d(p), -p[1] - .03, .05), *all_)
    # 胸：肋の浮いた、痩せた胴。腹から前へ引き出されている
    mn = g.part('mune', MI, ['mune', 'hara']); g.add(mn, lambda p: path(p, [A(0, .46, .50), A(0, .40, .78), A(.01, .335, .98)], [.30, .215, .165], .05, .82), (-.45, -.05, .1), (.45, .85, 1.25), k=.10)
    for s in (-1, 1): g.add(mn, lambda p: rcone(p, (s * .03, .47, .96), (s * .27, .42, .88), .055, .062), (-.4, .2, .7), (.4, .7, 1.15), k=.06)   # 鎖骨と肩
    g.bump(lambda q: .013 * np.clip(np.sin((q[2] + .22 * np.abs(q[0]) - .5) * 70), -.5, 1) * ss(.10, .20, np.abs(q[0])) * ss(.52, .62, q[2]) * ss(.98, .90, q[2]), (-.4, .05, .5), (.4, .7, 1.0), [mn])
    for i in range(5): g.add(mn, lambda p: ell(p, (0, .665 - i * .030, .60 + i * .088), (.022, .026, .030)), (-.1, .3, .5), (.1, .8, 1.1), k=.025)   # 背骨の節
    # 張った皮の皺：地に着く所に寄り、前の付け根から放射に引かれる。血の道が枝分かれして浮く
    g.bump(lambda q: -.012 * np.clip(np.sin(q[1] * 62 + 4 * noise(q, 3)), 0, 1) ** 2 * ss(.34, .10, q[1]) + .010 * fbm(q, 2.2, 2), *all_, [hr])
    g.bump(lambda q: -.010 * np.clip(np.sin(np.arctan2(q[0], q[1] - .42) * 17 + 2 * noise(q, 4)), 0, 1) ** 2 * ss(.38, .66, q[2]), *all_, [hr])
    vn = []
    for a0, z0 in ((.5, .55), (-.55, .45), (1.15, .15), (-1.2, .05), (.15, .25), (-.1, -.75), (.8, -.55), (-.85, -.6)):
        a, z, da, dz = a0, z0, R.normal(0, .5), -np.sign(z0 + .1) * 1.
        for br in range(3):
            pts, aa, zz, ta = [], a, z, da + (br - 1) * .8
            for i in range(11):
                r = g.surf(C0 + A(np.sin(aa) * 1.6, np.cos(aa) * 1.25, zz - C0[2]), (-np.sin(aa), -np.cos(aa) * .78, 0), only=[hr]); aa += ta * .075 + R.normal(0, .05); zz += dz * .055
                if r is not None: pts.append(r[0] - r[1] * .003)
            if len(pts) > 3: vn.append(pts); k = len(pts) // 2; a, z = a + ta * .075 * 4, z + dz * .055 * 4
    vp = g.part('suji', HARA, ['hara', 'body', 'mune'])
    for pts in vn: g.add(vp, lambda p: path(p, pts, np.linspace(.019, .007, len(pts)), .004), *bb(*pts, r=.05), k=.020)
    # 臍：裏返って出ている
    r = g.surf((.10, 1.6, .18), (0, -1, 0)); g.add(hr, lambda p: ell(p, r[0] + A(0, .004, 0), (.040, .026, .036)), *bb(r[0], r=.12), k=.03); g.bump(lambda q: -.020 * np.exp(-((q[0] - r[0][0]) ** 2 + (q[2] - r[0][2]) ** 2) / .00022), *bb(r[0], r=.1), [hr])
    # 首と頭：頬を地に付けて横を向く。開いた口
    hg = g.sub((.0, .30, .92), (.10, .10, 1.40), r=.26, h=.0075); hg.dens = 2.2; kb = hg.part('kubi', MI, ['mune', 'atama']); hg.add(kb, lambda p: path(p, bez((.0, .36, .92), (.02, .33, 1.06), (.06, .215, 1.17), 6), [.095, .078, .068, .062, .062, .066], .01), *bb((0, .36, .92), (.06, .2, 1.17), r=.2))
    for s in (-1, 1): hg.add(kb, lambda p: rcone(p, (s * .055, .40, .95), (.055 + s * .04, .25, 1.15), .016, .014), *bb((s * .05, .4, .95), (.05, .25, 1.15), r=.1), k=.02)
    M = np.stack([nrm(A(.80, .58, -.16)), nrm(A(-.56, .80, .22)), np.zeros(3)]); M[1] = nrm(M[1] - M[0] * (M[0] @ M[1])); M[2] = np.cross(M[0], M[1]); c = A(.085, .175, 1.245); F = lambda p: loc(p, c, M); W_ = lambda x, y, z: c + M.T @ A(x, y, z); hb = bb(c, r=.25); hd = hg.part('atama', MI, ['atama'])
    hg.add(hd, lambda p: (lambda q: ell(q, (0, .020, -.015), (.096, .112, .122)))(F(p)), *hb, k=.03)
    hg.add(hd, lambda p: (lambda q: ell(q, (0, -.050, .060), (.064, .066, .066)))(F(p)), *hb, k=.035)          # 顔の下
    hg.add(hd, lambda p: (lambda q: rcone(q, (-.048, .022, .090), (.048, .022, .090), .020, .020))(F(p)), *hb, k=.022)   # 眉の骨
    for s in (-1, 1): hg.add(hd, lambda p: (lambda q: ell(q, (s * .060, -.020, .068), (.024, .017, .030)))(F(p)), *hb, k=.02); hg.add(hd, lambda p: (lambda q: ell(q, (s * .094, .000, -.005), (.013, .030, .020)))(F(p)), *hb, k=.012)   # 頬骨、耳
    hg.add(hd, lambda p: (lambda q: rcone(q, (0, .012, .108), (0, -.024, .130), .011, .016))(F(p)), *hb, k=.014)
    hg.add(hd, lambda p: (lambda q: path(q, [(-.050, -.085, .020), (-.030, -.128, .078), (.030, -.128, .078), (.050, -.085, .020)], [.018, .019, .019, .018], .01))(F(p)), *hb, k=.022)   # 落ちた顎
    for s in (-1, 1): hg.cut(lambda p: (lambda q: ell(q, (s * .037, .000, .108), (.022, .015, .024)))(F(p)), *hb)
    hg.cut(lambda p: (lambda q: ell(q, (0, -.080, .098), (.030, .030, .052)))(F(p)), *hb)
    ey = hg.part('me', KUCHI, ['atama']); [hg.add(ey, lambda p: (lambda q: ell(q, (s * .037, -.001, .088), (.018, .013, .016)))(F(p)), *hb) for s in (-1, 1)]
    # 腕：腹を抱える。細く、手は腹の上に開く
    for s, n in ((1, 'L'), (-1, 'R')):
        sh, el, wr = A(s * .27, .42, .88), A(s * .70, .21 + .03 * s, .92), None; r = g.surf((s * .70, 1.5, .42 - .07 * s), (-s * .22, -1, -.12)); wr = r[0] + r[1] * .030; ag = g.sub(sh, el, wr, r=.20, h=.0085); ag.dens = 1.7; ap = ag.part('ude' + n, MI, ['ude' + n, 'hara'] if 0 else ['ude' + n])
        ag.add(ap, lambda p: path(p, [sh, sh + (el - sh) * .35, el], [.056, .050, .036], .01), *bb(sh, el, r=.1)); ag.add(ap, lambda p: ell(p, el, (.043, .043, .043)), *bb(el, r=.1), k=.02); ag.add(ap, lambda p: path(p, [el, el + (wr - el) * .3, wr], [.038, .041, .025], .01), *bb(el, wr, r=.1), k=.02)
        nn = r[1]; fw = nrm(A(-s * .55, .30, -.62)); fw = nrm(fw - nn * (fw @ nn)); sd = np.cross(nn, fw); pm = wr + fw * .070 - nn * .006; ag.add(ap, lambda p: rcone(p, wr, pm, .027, .040, .5, nn), *bb(wr, pm, r=.1), k=.02); tg = ag.part('tsume' + n, TSUME, ['ude' + n])
        for i, (o, ln, an) in enumerate(((-.034, .085, -.30), (-.012, .104, -.08), (.012, .100, .10), (.034, .082, .30), (-.030, .060, -1.05))):
            b = pm + sd * o + fw * (.022 if i < 4 else -.035); d = nrm(fw * np.cos(an) + sd * np.sin(an)); m_ = b + d * ln * .5 + nn * .016; e = b + d * ln; q = g.surf(e + nn * .2, -nn); e = q[0] + nn * .008 if q is not None and np.linalg.norm(q[0] - e) < .09 else e - nn * .01
            ag.add(ap, lambda p: path(p, [b, m_, e], [.0125, .0115, .0085], .004), *bb(b, m_, e, r=.05), k=.008); ag.add(tg, lambda p: rcone(p, e, e + d * .014, .0078, .003, .6, nn), *bb(e, r=.05))
    # 脚：腹の下敷きになった、細い脛と足だけが後ろへ出る
    for s in (-1, 1):
        kn, an, to = A(s * .40, .14, -.96), A(s * .50 + .06, .065, -1.38), A(s * .62 + .09, .045, -1.52); lg = g.sub(kn, an, to, r=.16, h=.0085); lp = lg.part('ashi%d' % s, MI, ['ashi']); lg.add(lp, lambda p: path(p, [kn, kn + (an - kn) * .35, an], [.060, .052, .032], .01), *bb(kn, an, r=.1)); lg.add(lp, lambda p: path(p, [an + A(0, -.01, .03), an, to], [.034, .040, .026], .01, .7), *bb(an, to, r=.1), k=.02)
        for i in range(5): b = to + A((i - 2) * .019, -.004, .004 * abs(i - 2)); e = b + nrm(to - an) * (.050 - .006 * i * (1 if s > 0 else -1) * .5); lg.add(lp, lambda p: rcone(p, b, e, .0125, .0095), *bb(b, e, r=.04), k=.008)
    def paint(t):
        n1, n2, n3 = t.noise(2.2, 4), t.noise(9, 3, 2), t.noise(40, 3, 3); y = t.P[:, 1]; c, hh, r = t.tex('mud', 2.1, (.215, .200, .170), .35, 1.1); w = np.ones(t.n, np.float32); t.lay(w, c * (.80 + .55 * n1[:, None]), .58 - .10 * hh, 0, hh * .0020 + n3 * .0008)
        b = t.m(HARA); up = ss(.35, .95, y + .10 * n1); c2, h2, _ = t.tex('bone', 1.6, (.330, .310, .262), .30, .8); t.lay(b * (.25 + .62 * up), c2 * (1 + .22 * n2[:, None]), .36, 0, n3 * .0004)                                  # 張った所：薄く、滑らか
        t.lay(t.m('suji') * .55, np.array([.150, .140, .135]), .40); t.lay(b * np.clip(t.cav2 * 2.2 - .05, 0, 1) * .8, np.array([.085, .075, .060]), .62)
        t.lay(t.m(MI) * np.clip(-t.cav2 * 2, 0, 1) * .45, np.array([.330, .305, .260]), .50); t.lay(t.m('me'), np.array([.030, .028, .026]), .18); t.lay(t.m(TSUME), np.array([.10, .085, .065]), .42)
        gr = ss(.20, .02, y + .06 * n2); cm, hm, _ = t.tex('peat', 1.9, (.090, .078, .060), .6, 1.3); t.lay(gr * .92, cm, .78, 0, hm * .0030); dr = ss(.10, .35, n2 + .5 * n1) * ss(.9, .2, y); t.lay(dr * .5, cm * 1.3, .74, 0, hm * .002)   # 裾は土に埋もれ、泥が跳ねている
        t.lay(np.clip(t.cav2 * 2 - .2, 0, 1) * .55, (.030, .026, .022), .6); t.col *= (.45 + .55 * t.ao)[:, None]
    def weights(v, f, lp, parts, bones):
        """腹と胸は近さから。手は腕の骨だけ（腕ごと息に乗せる）"""
        return core.auto_weights(v, f, lp, parts, J, par, T, bones, 5., 6)
    return dict(g=g, J=J, par=par, tails=T, paint=paint, weights=weights, tris=11000, tex=1024, alias=dict(chest='hara', hips='body', handR='udeR', handL='udeL'), info=dict(kind='michibara', hara=[float(x) for x in (*C0, *R0)]))
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); dr = len(sys.argv) > 2
    from PIL import Image
    core.bake('c_michibara', michibara(), out, dr)
    if not dr:
        os.makedirs(out + '/h', exist_ok=True)
        for k, q in (('color', 82), ('normal', 74), ('orm', 72)): f = f'{out}/c_michibara_{k}.webp'; a = Image.open(f).convert('RGB'); a.save(f, quality=q, method=6); a.resize((512, 512), Image.LANCZOS).save(f'{out}/h/c_michibara_{k}.webp', quality=80, method=6)
