"""裏の道の「満ち腹」を彫って焼く： CHOSO_BEASTS=<作業場（cache/ tex/ py/）> python3 michibara.py <出す所> [draft]
 溺れた名残を喰い過ぎて、動けなくなった者。仰向けに倒れ、腹だけが膨れて、皮が張って薄い。口は空へ開き、片腕で自分の腹を抱え、片腕は落ち、膝は立ったまま。
 （初めはうつ伏せに腹を背負う形だった。横からは亀に見えたので、どこから見ても人の輪郭が出る仰向けに起こし直した。docs/126）
 骨：body（動かない根）、hara（腹。息と割れ）、mune（胸）、atama（頭）、udeL・udeR（腕。手は腹に乗り、息と一緒に動く）、ashi（下敷きの脚）。体は js/rigs/hara.js、置く所は docs/126"""
import sys, os
H_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H_ + '/../../../tools/beasts')
import core
from core import *
HARA, MI, KUCHI, TSUME = 'hara', 'mi', 'kuchi', 'tsume'
C0 = A(0, .50, -.16); R0 = A(.86, .60, .98)
def hara_d(p):
    """腹：下ほど広く、地に押されて潰れる。片側へ少し流れている"""
    x, z = p[0] - C0[0], p[2] - C0[2]; t = np.clip(p[1] / .90, 0, 1.6); an = np.arctan2(x, z); w = 1 + .05 * np.sin(an * 3 + .8) + .03 * np.sin(an * 5 + 2.1)   # 水を入れた袋：両脇へ垂れて地に着く。縁は作らない
    rho = L((x + .16 * t * t - .05) / (.69 * w), (z + .05 * t) / (.68 * w)); tare = .055 * np.exp(-((p[1] - .20 - .10 * np.sin(an * 2)) / .16) ** 2) * (.5 + .5 * np.cos(2 * an - 3.1))
    return (np.maximum(rho - tare, 0) ** 2.25 + t ** 2.1 + 1e-9) ** .46 * .58 - .58

def michibara():
    h = .0125; B = ['body', 'hara', 'mune', 'atama', 'udeL', 'udeR', 'ashi']
    J = dict(body=(0, .05, -.16), hara=(0, .30, -.16), mune=(0, .22, .62), atama=(0, .17, 1.20), udeL=(.27, .22, .96), udeR=(-.27, .22, .96), ashi=(0, .12, -.62))
    T = dict(body=(0, .05, .1), hara=(0, .62, -.16), mune=(0, .20, 1.02), atama=(.03, .17, 1.52), udeL=(.60, .66, .50), udeR=(-.95, .05, 1.20), ashi=(0, .30, -1.4)); par = dict(hara='body', mune='body', atama='mune', udeL='mune', udeR='mune', ashi='body')
    g = Sculpt((-1.16, -.08, -1.30), (1.16, 1.22, 1.34), h); R = np.random.default_rng(7); all_ = (g.lo, g.lo + h * (g.n - 1))
    hr = g.part('hara', HARA, ['hara', 'body', 'mune'])
    g.add(hr, lambda p: smax(hara_d(p), -p[1] - .03, .05), *all_)
    # 胸：肋の浮いた、痩せた胴。仰向け。腹へ引かれて肋の縁が開いている
    mn = g.part('mune', MI, ['mune', 'hara']); g.add(mn, lambda p: path(p, [A(0, .30, .36), A(0, .225, .70), A(0, .19, 1.02)], [.31, .245, .17], .05, .74), (-.5, -.08, 0), (.5, .75, 1.3), k=.09)
    for s in (-1, 1): g.add(mn, lambda p: rcone(p, (s * .03, .30, 1.05), (s * .29, .235, .98), .050, .070), (-.45, .0, .8), (.45, .5, 1.25), k=.05)   # 鎖骨と肩
    g.bump(lambda q: .017 * np.clip(np.sin((q[2] - .30 * np.abs(q[0]) - .5) * 74), -.6, 1) * ss(.05, .12, np.abs(q[0])) * ss(.50, .62, q[2]) * ss(1.00, .92, q[2]), (-.45, .0, .45), (.45, .7, 1.05), [mn])
    g.add(mn, lambda p: rcone(p, (0, .445, .66), (0, .345, .98), .020, .024), (-.1, .2, .5), (.1, .6, 1.1), k=.04)   # 胸の骨
    for s in (-1, 1): g.add(mn, lambda p: rcone(p, (s * .10, .16, -.62), (s * .27, .20, -.68), .15, .135), (-.6, -.08, -1.1), (.6, .6, -.3), k=.08)   # 腰
    # 張った皮の皺：地に着く所に寄り、前の付け根から放射に引かれる。血の道が枝分かれして浮く
    g.bump(lambda q: -.012 * np.clip(np.sin(q[1] * 62 + 4 * noise(q, 3)), 0, 1) ** 2 * ss(.34, .10, q[1]) + .010 * fbm(q, 2.2, 2), *all_, [hr])
    g.bump(lambda q: -.010 * np.clip(np.sin(np.arctan2(q[0], q[1] - .42) * 17 + 2 * noise(q, 4)), 0, 1) ** 2 * ss(.38, .66, q[2]), *all_, [hr])
    vn = []
    for a0, z0 in ((.5, .55), (-.55, .45), (1.15, .15), (-1.2, .05), (.15, .25), (-.1, -.75), (.8, -.55), (-.85, -.6)):
        a, z, da, dz = a0, z0, R.normal(0, .5), -np.sign(z0 + .1) * 1.
        for br in range(3):
            pts, aa, zz, ta = [], a, z, da + (br - 1) * .8
            for i in range(11):
                r = g.surf(C0 + A(np.sin(aa) * 1.6, np.cos(aa) * 1.25, zz - C0[2]), (-np.sin(aa), -np.cos(aa) * .78, 0), only=[hr]); aa += ta * .075 + R.normal(0, .022); zz += dz * .055
                if r is not None: pts.append(r[0] - r[1] * .003)
            if len(pts) > 3: vn.append(pts); k = len(pts) // 2; a, z = a + ta * .075 * 4, z + dz * .055 * 4
    vp = g.part('suji', HARA, ['hara', 'body', 'mune'])
    for pts in vn: g.add(vp, lambda p: path(p, pts, np.linspace(.019, .007, len(pts)), .004), *bb(*pts, r=.05), k=.020)
    # 臍：裏返って出ている
    r = g.surf((.10, 1.6, .18), (0, -1, 0)); g.add(hr, lambda p: ell(p, r[0] + A(0, .004, 0), (.040, .026, .036)), *bb(r[0], r=.12), k=.03); g.bump(lambda q: -.020 * np.exp(-((q[0] - r[0][0]) ** 2 + (q[2] - r[0][2]) ** 2) / .00022), *bb(r[0], r=.1), [hr])
    # 首と頭：頬を地に付けて横を向く。開いた口
    hg = g.sub((.0, .20, 1.00), (.06, .16, 1.46), r=.28, h=.0080); hg.dens = 2.2; kb = hg.part('kubi', MI, ['mune', 'atama']); hg.add(kb, lambda p: path(p, bez((0, .22, 1.00), (0, .25, 1.12), (.02, .18, 1.22), 6), [.112, .094, .082, .076, .074, .076], .01), *bb((0, .22, 1.0), (.02, .18, 1.22), r=.2))
    for s in (-1, 1): hg.add(kb, lambda p: rcone(p, (s * .045, .315, 1.04), (.015 + s * .045, .225, 1.22), .018, .015), *bb((s * .05, .32, 1.04), (.05, .22, 1.22), r=.1), k=.02)
    fz = nrm(A(.42, .88, .10)); fy = A(.06, .02, 1.); fy = nrm(fy - fz * (fy @ fz)); M = np.stack([np.cross(fy, fz), fy, fz]) * 1.18; c = A(.030, .165, 1.345); F = lambda p: loc(p, c, M / 1.3924); hb = bb(c, r=.27); hd = hg.part('atama', MI, ['atama'])
    hg.add(hd, lambda p: (lambda q: ell(q, (0, .020, -.015), (.096, .112, .122)))(F(p)), *hb, k=.03)
    hg.add(hd, lambda p: (lambda q: ell(q, (0, -.050, .060), (.064, .066, .066)))(F(p)), *hb, k=.035)          # 顔の下
    hg.add(hd, lambda p: (lambda q: rcone(q, (-.048, .022, .090), (.048, .022, .090), .020, .020))(F(p)), *hb, k=.022)   # 眉の骨
    for s in (-1, 1): hg.add(hd, lambda p: (lambda q: ell(q, (s * .060, -.020, .068), (.024, .017, .030)))(F(p)), *hb, k=.02); hg.add(hd, lambda p: (lambda q: ell(q, (s * .094, .000, -.005), (.013, .030, .020)))(F(p)), *hb, k=.012)   # 頬骨、耳
    hg.add(hd, lambda p: (lambda q: rcone(q, (0, .012, .108), (0, -.024, .130), .011, .016))(F(p)), *hb, k=.014)
    hg.add(hd, lambda p: (lambda q: path(q, [(-.050, -.085, .020), (-.030, -.128, .078), (.030, -.128, .078), (.050, -.085, .020)], [.018, .019, .019, .018], .01))(F(p)), *hb, k=.022)   # 落ちた顎
    for s in (-1, 1): hg.cut(lambda p: (lambda q: ell(q, (s * .037, .000, .108), (.027, .020, .030)))(F(p)), *hb)
    hg.cut(lambda p: (lambda q: ell(q, (0, -.080, .098), (.036, .038, .056)))(F(p)), *hb)
    ey = hg.part('me', KUCHI, ['atama']); [hg.add(ey, lambda p: (lambda q: ell(q, (s * .037, -.001, .088), (.018, .013, .016)))(F(p)), *hb) for s in (-1, 1)]
    # 腕：腹を抱える。細く、手は腹の上に開く
    for s, n in ((1, 'L'), (-1, 'R')):
        ot = s < 0; sh, el, wr = A(s * .29, .235, .98), (A(-.62, .085, 1.10) if ot else A(.74, .15, .74)), None; r = g.surf((.50, 1.6, .22), (-.16, -1, -.08)); wr = r[0] + r[1] * .030; r = (A(-.90, .012, 1.02), nrm(A(.05, 1, -.05)), 0) if ot else r; wr = r[0] + r[1] * .030; ag = g.sub(sh, el, wr, r=.24, h=.0085); ag.dens = 1.7; ap = ag.part('ude' + n, MI, ['ude' + n, 'hara'] if 0 else ['ude' + n])
        ag.add(ap, lambda p: path(p, [sh, sh + (el - sh) * .30 + A(0, .018, 0), sh + (el - sh) * .70 + A(0, .012, 0), el], [.072, .068, .050, .042], .03), *bb(sh, el, r=.1)); ag.add(ap, lambda p: ell(p, el + nrm(el - (sh + wr) * .5) * .010, (.040, .046, .040)), *bb(el, r=.1), k=.02); ag.add(ap, lambda p: path(p, [el, el + (wr - el) * .28 + A(s * .014, .006, .010), el + (wr - el) * .66 + A(s * .008, 0, .004), wr], [.042, .056, .038, .026], .03), *bb(el, wr, r=.1), k=.02)
        nn = r[1]; fw = nrm(A(-.80, .0, -.35)) if ot else nrm(A(-.80, .30, -.30)); fw = nrm(fw - nn * (fw @ nn)); sd = np.cross(nn, fw); pm = wr + fw * .070 - nn * .006; ag.add(ap, lambda p: rcone(p, wr, pm, .027, .040, .5, nn), *bb(wr, pm, r=.1), k=.02); tg = ag.part('tsume' + n, TSUME, ['ude' + n])
        for i, (o, ln, an) in enumerate(((-.034, .085, -.30), (-.012, .104, -.08), (.012, .100, .10), (.034, .082, .30), (-.030, .060, -1.05))):
            b = pm + sd * o + fw * (.022 if i < 4 else -.035); d = nrm(fw * np.cos(an) + sd * np.sin(an)); m_ = b + d * ln * .5 + nn * .016; e = b + d * ln; q = g.surf(e + nn * .2, -nn); e = q[0] + nn * .008 if q is not None and np.linalg.norm(q[0] - e) < .09 else e - nn * .01
            ag.add(ap, lambda p: path(p, [b, m_, e], [.0125, .0115, .0085], .004), *bb(b, m_, e, r=.05), k=.008); ag.add(tg, lambda p: rcone(p, e, e + d * .014, .0078, .003, .6, nn), *bb(e, r=.05))
    # 脚：膝が立ったまま。片方は外へ倒れかけている
    for s in (-1, 1):
        hp, kn, an, to = (A(-.24, .20, -.66), A(-.34, .70, -.98), A(-.36, .075, -1.30), A(-.40, .045, -1.50)) if s < 0 else (A(.24, .20, -.66), A(.66, .44, -1.02), A(.52, .070, -1.36), A(.62, .045, -1.54)); lg = g.sub(hp, kn, an, to, r=.18, h=.0095); lg.dens = 1.3; lp = lg.part('ashi%d' % s, MI, ['ashi']); lg.add(lp, lambda p: path(p, [hp, hp + (kn - hp) * .45, kn], [.125, .098, .064], .02), *bb(hp, kn, r=.16)); lg.add(lp, lambda p: ell(p, kn + A(0, .008, 0), (.066, .060, .062)), *bb(kn, r=.1), k=.03)
        lg.add(lp, lambda p: path(p, [kn, kn + (an - kn) * .30 + A(0, 0, .018), an], [.060, .072, .038], .02), *bb(kn, an, r=.12), k=.02); lg.add(lp, lambda p: path(p, [an + A(0, -.01, .05), an, to], [.044, .052, .036], .01, .7), *bb(an, to, r=.1), k=.02)
        for i in range(5): b = to + A((i - 2) * .025, -.004, .004 * abs(i - 2)); e = b + nrm(to - an) * (.050 - .006 * i * (1 if s > 0 else -1) * .5); lg.add(lp, lambda p: rcone(p, b, e, .0165, .0125), *bb(b, e, r=.04), k=.008)
    def paint(t):
        n1, n2, n3 = t.noise(2.2, 4), t.noise(9, 3, 2), t.noise(40, 3, 3); y = t.P[:, 1]; c, hh, r = t.tex('mud', 2.1, (.215, .200, .170), .35, 1.1); w = np.ones(t.n, np.float32); t.lay(w, c * (.80 + .55 * n1[:, None]), .58 - .10 * hh, 0, hh * .0020 + n3 * .0008)
        b = t.m(HARA); up = ss(.35, .95, y + .10 * n1); c2, h2, _ = t.tex('bone', 1.6, (.330, .310, .262), .30, .8); t.lay(b * (.25 + .62 * up), c2 * (1 + .22 * n2[:, None]), .36, 0, n3 * .0004)                                  # 張った所：薄く、滑らか
        t.lay(t.m('suji') * .25, np.array([.150, .140, .135]), .40); t.lay(b * np.clip(t.cav2 * 2.2 - .05, 0, 1) * .8, np.array([.085, .075, .060]), .62)
        t.lay(t.m(MI) * np.clip(-t.cav2 * 2, 0, 1) * .45, np.array([.330, .305, .260]), .50); t.lay(t.m('me'), np.array([.030, .028, .026]), .18); t.lay(t.m(TSUME), np.array([.10, .085, .065]), .42)
        t.lay(t.m(MI) * .60, c * .50, .66, 0, hh * .0020); bo = t.m(MI) * np.clip(-t.cav * 1.6 - .10, 0, 1) * ss(-.2, .5, t.N[:, 1]); t.lay(bo * .55, (.36, .33, .27), .5); t.lay(t.m('suji') * .26, (.085, .090, .088), .36)   # 身は泥に汚れて暗く、骨の張りと、張った皮だけが明るい
        ao9 = ss(.10, .55, t.noise(3.1, 3, 9)) * b; t.lay(ao9 * .50, c2 * np.array([.96, .70, .60]), .34); t.lay(ss(.25, .65, t.noise(5.2, 3, 12)) * b * .40, c2 * np.array([.62, .66, .50]), .38); t.lay(t.m(MI) * ss(.05, .5, t.noise(4.3, 3, 15)) * .45, c * np.array([.62, .50, .46]), .55)   # 鬱血と、腐りかけの斑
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
