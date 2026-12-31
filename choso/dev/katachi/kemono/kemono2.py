"""獣と人でない敵の作り直し（docs/83）： CHOSO_BEASTS=<作業場> python3 kemono2.py <出す所> 名前…
 彫る道具は choso/tools/beasts。羽と毛の房はここでは彫らず（遊びの中で ueru.js が札を植える）、体の輪郭と、写真の毛皮・皮・殻だけを焼く。骨の名前と、頭・足・翼の骨の位置は元のまま（動きと当たりを変えない）"""
import sys, os
H_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H_ + '/../../../tools/beasts')
import core, quads, birds, wing, more, softs, arthro
from more import *
from quads import *
from birds import *
from softs import *
from core import _trip
nashi = lambda *a, **k: []
for m in (birds, wing, more): m.vane = nashi
Beast.tufts = nashi
MEN = 11500
# ---- 写真の毛皮。毛の流れ f に沿って貼る
def nagare(t, name, f, scale, off=0.):
    f = nrm(A(*f)); b1 = nrm(np.cross(f, (0, 1, 0) if abs(f[1]) < .8 else (0, 0, 1))); b2 = np.cross(b1, f); M = np.stack([b1, -f, b2]).astype(np.float32); return _trip((t.P @ M.T).astype(np.float32), (t.Nl @ M.T).astype(np.float32), photo(name)[0], float(scale), float(scale), float(scale), float(off))
def kegawa(t, scale=4.2, flows=None, sat=.55, con=1.25, base=(0, -.28, -1)):
    """部位ごとに流れを変えて毛皮を貼る → 色の比, 高さ, 粗さ"""
    fl = [(None, base)] + (flows if flows is not None else [(('FL*', 'FR*', 'HL*', 'HR*', 'sk*'), (0, -1, -.22)), (('neck',), (0, -.55, -1)), (('skull', 'mand', 'ear*'), (0, .10, -1))]); o = None
    for k, (ns, f) in enumerate(fl):
        a = nagare(t, 'kegawa', f, scale, k * .31)
        if o is None: o = a
        else: w = t.m(*ns)[:, None] > .5; o = np.where(w, a, o)
    r = np.maximum(o[:, :3], 1e-4) / photo('kegawa')[1]; g = r.mean(1, keepdims=True); return np.maximum(g + (r - g) * sat, 0) ** con, o[:, 3], o[:, 4]
def pelt2(t, base, back, belly=None, seed=0, streak=1., wet=.0, frost=0., mats=(FUR,), mud=.25, dirt=(.075, .062, .045), eye=(.42, .44, .36), glow=None, scale=4.2):
    """毛皮：濃淡と一本ずつの筋は写真。背・腹・顔の色分けだけを上から掛ける"""
    n1, n2 = t.noise(4, 3, seed), t.noise(17, 3, seed + 1); w = t.m(*mats); P = t.P; c, h, r = kegawa(t, scale); do = t.m('trunk', 'neck') > .5; lo, hi = np.percentile(P[do, 1], [6, 90]); u9 = np.where(do, .25 * t.up + .75 * (2 * np.clip((P[:, 1] - lo) / (hi - lo), 0, 1.1) - 1), .35 * t.up - .1)  # 背と腹の色は、面の向きでなく体の中の高さで分ける（膨らみごとに色が切れない）
    up = ss(-.35, .85, u9 + .25 * n1); b = np.array(base) * (1 - up[:, None] * .7) + np.array(back) * up[:, None] * .7
    if belly is not None: dn = ss(-.45, -1., u9 + .15 * n1); b = b * (1 - dn[:, None] * .65) + np.array(belly) * dn[:, None] * .65
    t.lay(w, b * c, np.clip(r + .06 - .42 * wet, .25, .97), 0, h * .0030 * streak); t.lay(w * np.clip(t.cav2 * 1.6, 0, 1) * .6, np.array(base) * .30 * c, .9)
    if frost: f = np.clip(ss(.25, .85, t.up) * .8 + n1 * .5 - .1, 0, 1) * ss(.35, .75, h) * frost * (t.m(EYEM, NOSE, GUM) < .5); t.lay(f, (.42, .46, .50), .66)
    lc, lh, _ = t.tex('brown_leather', 14., (.026, .021, .020), .2, 1.3); t.lay(t.m(NOSE), lc, .30, 0, lh * .0008); lc, lh, _ = t.tex('leather_red_03', 9., (.20, .060, .058), .7, 1.3); t.lay(t.m(GUM), lc, .28, 0, lh * .0008); lc, lh, _ = t.tex('worn_rock_natural_01', 6., (.42, .35, .23), .5, 1.2); t.lay(t.m(TOOTH), lc, .34); t.lay(t.m(TOOTH) * np.clip(t.cav2 * 3, 0, 1), (.10, .06, .035), .5); lc, lh, _ = t.tex('bark_willow_02', (14., 5., 14.), (.050, .042, .036), .4, 1.2); t.lay(t.m(HORN, HOOF), lc, .42, 0, lh * .0007); t.lay(t.m(EYEM), eye, .06)
    if mud > 0: md = ss(mud, .0, P[:, 1] + n1 * .15) * .6; t.lay(md, np.array(dirt) * c, .75)
quads.pelt = more.pelt = softs.pelt = pelt2
def quill2(t, body, flight, tip=None, seed=0, wet=.0, eye=(.05, .05, .05), bill=(.10, .085, .07), leg=(.10, .09, .07), tl=None, tipk=.55):
    n1, n2, n3 = t.noise(4, 3, seed), t.noise(16, 3, seed + 2), t.noise(60, 2, seed + 4); c, h, r = kegawa(t, 6., [(('neck', 'skull'), (0, -1, -.25)), (('GL*', 'GR*'), (0, -1, -.1))], .25, 1.1, (0, -.55, -.85)); dn = ss(.3, -.7, t.up); t.lay(t.m(PLUME, FLIGHT), np.array(body) * c * (1 + .45 * dn)[:, None] * (1 + .25 * n1)[:, None], np.clip(.86 - .4 * wet, .3, .95), 0, h * .0016)
    lc, lh, _ = t.tex('fabric_leather_02', (11., 26., 11.), leg, .35, 1.6); t.lay(t.m(WEB), lc, .52, 0, lh * .0016 + .0010 * np.abs(np.sin(t.P[:, 1] * 330 + 1.5 * n2))); lc, lh, _ = t.tex('worn_rock_natural_01', (5., 5., 2.), bill, .6, 1.5); t.lay(t.m(BILL), lc, .34, 0, lh * .0004); t.lay(t.m(EYE), eye, .05); return n1, n2, n3
for m in (birds, more, wing): m.quill = quill2
def hada(t, w, tone, fuka, scale=9., amp=.0022):
    """毛の無い皮：革の写真の皺。溝に色が沈む"""
    c, h, r = t.tex('fabric_leather_02', scale, tone, .45, 1.7); n1 = t.noise(6, 3, 31); t.lay(w, c * (1 + .5 * n1[:, None]), np.clip(.50 + .2 * (r - .5), .3, .7), 0, h * amp); t.lay(w * np.clip(t.cav2 * 2.4, 0, 1) * .85, np.array(fuka) * c, .6); t.lay(w * np.clip(-t.cav * 1.6 - .1, 0, 1) * .5, np.array(tone) * 1.5, .42)
def ell_(g, p, c, r, k): g.add(p, lambda q: ell(q, A(*c), A(*r)), *bb(A(*c), r=max(r) * 1.35), k=k)

# ==== 獺：首は頭と同じ太さ。頭は平たく鼻先は短く広い。背は丸く、尾は付け根が太い
def ashi_kawauso():
    s = Beast(zs=.27, zh=-.27, hs=.33, hh=.35, cr=(.086, .091), br=(.089, .088), pr=(.095, .096), w=.074, wh=.078, head=(.37, .47), nr=(.074, .066), lw=.84, tail=(6, .50, (-.28, -1), .050), toe=.050, pawr=1.15, toes=5, elbow=.50, knee=.62, hock=.30, h=.0052); g = s.g; H = s.H
    ell_(g, s.tr, (0, .300, -.05), (.078, .070, .20), .06); ell_(g, s.tr, (0, .285, -.30), (.082, .078, .13), .06); [ell_(g, s.tr, (x * .070, .262, z), r, .045) for x in (1, -1) for z, r in ((.245, (.042, .080, .072)), (-.245, (.030, .062, .100)))]; g.add(s.tr, lambda q: rcone(q, A(0, .258, -.24), A(0, .262, -.56), .092, .038, 1., (0, 1, 0)), A(-.14, .10, -.66), A(.14, .40, -.12), k=.07); ell_(g, s.tr, (0, .285, -.12), (.094, .088, .20), .06)
    hg = g.sub(H + A(0, .02, -.04), H + A(0, 0, .16), r=.10, h=.0034); hg.dens = 2.6; p = hg.part('skull', FUR, ['head']); E = lambda c, r, k=.02: ell_(hg, p, H + A(*c), r, k)
    E((0, .008, -.030), (.066, .056, .060)); E((0, .014, .022), (.061, .041, .058), .03); E((0, .004, .068), (.042, .029, .038), .025); [E((x * .021, -.004, .092), (.022, .019, .022), .012) for x in (1, -1)]; [E((x * .040, -.008, .030), (.026, .030, .038), .02) for x in (1, -1)]; E((0, .012, .100), (.017, .013, .016), .012)
    ns = hg.part('nose', NOSE, ['head']); ell_(hg, ns, H + A(0, .013, .117), (.0125, .0088, .0070), .003); [hg.cut(lambda q: ell(q, H + A(x * .0062, .0115, .1235), (.0028, .0024, .005)), *bb(H + A(0, .01, .12), r=.02)) for x in (1, -1)]
    for x in (1, -1): e = H + A(x * .0335, .0290, .066); hg.cut(lambda q: ell(q, e + A(x * .002, 0, .002), (.0075, .0066, .0082)), *bb(e, r=.02)); hg.add(p, lambda q: rcone(q, e + A(x * .001, .0075, -.009), e + A(0, .0066, .009), .0042, .0030), *bb(e, r=.03), k=.005); ey = hg.part('eye', EYEM, ['head']); hg.add(ey, lambda q: L(q[0] - e[0] + x * .0016, q[1] - e[1], q[2] - e[2]) - .0088, *bb(e, r=.02)); ea = H + A(x * .055, .026, -.004); ell_(hg, p, ea, (.0085, .0125, .0125), .006); hg.cut(lambda q: ell(q, ea + A(x * .006, 0, .007), (.004, .0065, .006)), *bb(ea, r=.03))
    jg = g.sub(H + A(0, -.02, .02), H + A(0, -.02, .10), r=.05, h=.0034); jg.dens = 2.; jg.add(jg.part('mand', FUR, ['jaw']), lambda q: rcone(q, H + A(0, -.028, .010), H + A(0, -.022, .092), .036, .016, .62, (0, 1, 0)), *bb(H + A(0, -.02, 0), H + A(0, -.02, .1), r=.05)); jt = jg.part('teeth', TOOTH, ['jaw']); [jg.add(jt, lambda q: rcone(q, H + A(x * .010, -.014, .096), H + A(x * .010, .003, .098), .0032, .0008), *bb(H + A(0, 0, .1), r=.03)) for x in (1, -1)]; s.J['jaw'] = tuple(H + A(0, -.014, .03)); s.T['jaw'] = tuple(H + A(0, -.018, .11)); s.par['jaw'] = 'head'; s.T['head'] = tuple(H + A(0, .0, .13)); s.hp = p
    lt = g.sub(H + A(0, -.02, .10), r=.10, h=.0040); lp = lt.part('loot', 'bronze', ['loot']); s.J['loot'] = tuple(H + A(0, -.01, .10)); s.T['loot'] = tuple(H + A(0, -.1, .1)); s.par['loot'] = 'head'; [lt.add(lp, lambda q: (lambda z: np.maximum(np.maximum(L(z[0], z[2]) - .020, np.abs(z[1]) - .0032), .0055 - np.maximum(np.abs(z[0]), np.abs(z[2]))))(loc(q, c, axes(n))), *bb(c, r=.035)) for c, n in ((H + A(.044, -.035, .100), (1, .2, .3)), (H + A(.050, -.052, .098), (1, -.1, .2)), (H + A(-.044, -.036, .102), (1, .3, -.2)))]; rope(lt, lt.part('lcord', ROPE, ['loot']), [H + A(-.046, -.028, .102), H + A(-.02, -.012, .104), H + A(.02, -.012, .104), H + A(.046, -.026, .10), H + A(.052, -.07, .098)], .0034, 140)
    for n in ('FL', 'FR', 'HL', 'HR'): d, tp = A(*s.J[n + 'd']), A(*s.T[n + 'd']); g.add(g.part(n + 'web', NOSE, [n + 'd']), lambda q: ell(q, d * .35 + tp * .65 - A(0, .004, 0), (.040, .0055, .032)), *bb(d, tp, r=.05), k=.004)
    def paint(t): pelt2(t, (.066, .043, .028), (.040, .027, .019), (.21, .165, .118), 11, wet=.45, eye=(.010, .008, .007), mud=.05, scale=6.5); th = np.linalg.norm((t.P - (H + A(0, -.055, .02))) * (1, 1, .55), axis=1); c, h, r = kegawa(t, 7.); t.lay(t.m(FUR) * ss(.100, .045, th) * .8, np.array([.25, .205, .150]) * c, .55); t.lay(t.m('bronze'), (.36, .25, .095), .28, .9); t.lay(t.m(ROPE), (.12, .035, .028), .8); t.col *= (.5 + .5 * t.ao)[:, None]
    y = [[*(H + A(x * .036, .029, .068)).round(4), .016] for x in (1, -1)] + [[*(H + A(0, .008, .118)).round(4),   .024]] + [[*(H + A(0, -.004, .098)).round(4), .018]]
    hg_ = [[*(H + A(x * .036, -.006, .094)).round(4), x] for x in (1, -1)]; d = s.out(paint, MEN, 1024, dict(yoke=y, hige=hg_)); d.update(sharp=4, smooth=12); n_, m_, b_ = g.parts[s.tr]; g.parts[s.tr] = (n_, m_, list(b_) + ['tail1', 'tail2']); return d

# ==== 骸啄み：禿鷲の立ち方。肩が高く背が丸い。首は細く皺が寄り、付け根に羽の襟。頭は小さく、眉の稜と鉤の嘴
def hage(s, base, k0, amp=.0040):
    nb_, nd = s.nb, s.nd; ax_ = lambda q: sum((q[i] - nb_[i]) * nd[i] for i in range(3)); s.ng.bump(lambda q: (amp * np.sin(ax_(q) * 230 + 5 * noise(q, 14)) + amp * .7 * noise([q[0] * 2, q[1], q[2] * 2], 40)) * ss(k0, k0 + .06, ax_(q)), s.ng.lo, s.ng.lo + s.ng.h * (s.ng.n - 1), [s.np_])
def bonegull():
    s = Bird(hip=.50, ax=(0, .48, .88), r=.86, ln=.62, neck=(.40, .058, .026, (0, .92, .40)), span=1.02, tail=(.26, .024, 9, .55), leg=(.36, .0145), seed=11, tipk=1.05, thigh=1.15); g = s.g; ax, bc = s.ax, s.bc
    ell_(g, s.b, bc + ax * .16 + A(0, .060, -.02), (.125, .095, .150), .06); ell_(g, s.b, bc + ax * .13 + A(0, -.045, .03), (.110, .110, .130), .05); ell_(g, s.b, s.nb + A(0, .0, .0), (.088, .072, .088), .05); g.add(s.b, lambda q: rcone(q, bc - ax * .16, s.s0 - ax * .10, .100, .034, .72, (0, 1, 0)), *bb(bc, s.s0 - ax * .1, r=.14), k=.05)
    hc = s.nc + A(0, .026, .030); hg = s.head((.037, .040, .058), bl=.150, br=.0235, drop=.046, eye=.0088); p = s.hp; b0 = s.b0; ell_(hg, p, hc + A(0, .012, -.030), (.033, .034, .040), .02); [hg.add(p, lambda q: rcone(q, hc + A(x * .030, .024, .000), hc + A(x * .021, .019, .052), .0085, .0055), *bb(hc, r=.09), k=.008) for x in (1, -1)]; bl_ = hg.part('bill', BILL, ['head']); ell_(hg, bl_, b0 + A(0, .012, .018), (.0205, .017, .036), .012); [hg.cut(lambda q: ell(q, b0 + A(x * .019, .012, .030), (.006, .0045, .0105)), *bb(b0, r=.06)) for x in (1, -1)]; hage(s, None, .10); hg.bump(lambda q: .0020 * noise([q[0] * 1.5, q[1] * 2.6, q[2]], 62) + .0016 * noise(q, 30), hg.lo, hg.lo + hg.h * (hg.n - 1), [p])
    kn = s.nb + s.nd * s.NL * .52; s.ng.add(s.ng.part('bump', SKINY, ['neck2', 'neck3']), lambda q: ell(q, kn + A(.008, .004, -.010), (.036, .032, .035)) - .003 * noise(q, 34), *bb(kn, r=.09), k=.02)
    bt = b0 + A(0, -.018, .120); cg = s.g.sub(bt, bt - A(0, .20, -.02), r=.06, h=.0042); cp = cg.part('rag', 'cloth_c', ['rg1', 'rg2']); cg.add(cp, lambda q: path(q, bez(bt, bt + A(.02, -.08, .02), bt + A(-.01, -.20, .0), 8), np.linspace(.012, .030, 8), .004, .2, (.4, 0, 1)) + .003 * np.sin(q[0] * 130), *bb(bt, bt - A(0, .2, 0), r=.06)); s.J['rg1'] = tuple(bt); s.J['rg2'] = tuple(bt - A(0, .1, 0)); s.T['rg1'] = s.J['rg2']; s.T['rg2'] = tuple(bt - A(0, .2, 0)); s.par.update(rg1='jaw', rg2='rg1'); s.soft += ['rg1', 'rg2']
    def paint(t):
        n1, n2, n3 = quill2(t, (.105, .092, .074), (.06, .054, .046), None, 3, eye=(.16, .10, .035), bill=(.120, .098, .075), leg=(.150, .115, .100)); al = (t.P - s.nb) @ s.nd; sk = np.maximum(t.m('skull', SKINY), t.m('neck') * ss(.07, .13, al + .025 * n1)); hada(t, sk, (.235, .125, .105), (.060, .030, .032), 8.); hd = t.m('skull') * ss(-.01, .05, t.P[:, 1] - hc[1] + .02 * n2); t.lay(hd * .55, (.13, .085, .085), .5); d = t.P[:, 2] - b0[2]; t.lay(t.m(BILL) * ss(.07, .13, d) * .85, (.030, .025, .024), .28); t.lay(t.m('skull', BILL) * ss(.10, .03, np.linalg.norm(t.P - b0 - A(0, -.02, .02), axis=1)) * ss(-.05, .25, n1 + n2 * .5) * .7, (.075, .018, .012), .35); cloth(t, t.m('cloth_c'), (.085, .078, .064), 6.); t.col *= (.52 + .48 * t.ao)[:, None]
    return s.out(paint, MEN, 1024)

# ==== 立ち鷺：細い首、短剣の嘴、長い脛と節の立つ踵。胴は細長い涙形
def heron():
    s = Bird(hip=1.36, ax=(0, .52, .85), r=.92, ln=.72, neck=(.86, .052, .026, (0, .86, .50)), nn=6, span=1.16, chord=1.05, tail=(.24, .032, 8, .28), leg=(1.14, .0165), seed=71, thigh=1.0, h=.0064); g = s.g; ax, bc = s.ax, s.bc; ell_(g, s.b, bc + ax * .20 + A(0, .02, 0), (.105, .100, .150), .06); g.add(s.b, lambda q: rcone(q, bc - ax * .16, s.s0 - ax * .12, .105, .030, .72, (0, 1, 0)), *bb(bc, s.s0 - ax * .12, r=.14), k=.05); ell_(g, s.b, s.nb, (.070, .075, .085), .05)
    s.ng.add(s.np_, lambda q: rcone(q, s.nb - s.nd * .02, s.nb + s.nd * .22, .066, .036), *bb(s.nb, s.nb + s.nd * .22, r=.1), k=.04); hg = s.head((.034, .034, .072), bl=.44, br=.0195, drop=.004, eye=.0098); hc = s.hc; ell_(hg, s.hp, hc + A(0, -.004, .050), (.024, .023, .040), .02)
    for x, n in ((1, 'L'), (-1, 'R')): K_, F_ = A(*s.J[f'G{n}b']), A(*s.J[f'G{n}c']); lg = [q for q in s.g.layers if any(s.g.parts[i][0] == f'G{n}tarsus' for i in q.own)][0]; pid = [i for i, z in enumerate(s.g.parts) if z[0] == f'G{n}tarsus'][0]; ell_(lg, pid, K_, (.0225, .034, .0245), .02); ell_(lg, pid, F_ + A(0, .012, 0), (.021, .020, .022), .015)
    def paint(t):
        n1, n2, n3 = quill2(t, (.155, .155, .152), (.10, .10, .10), None, 23, eye=(.46, .33, .04), bill=(.200, .140, .055), leg=(.105, .098, .060)); w = t.m('neck', 'skull'); c, h, r = kegawa(t, 7., [], .2, 1.1, (0, -1, -.3)); t.lay(w, np.array([.30, .295, .275]) * c, .82, 0, h * .0012); t.lay(t.m('neck') * ss(.014, .006, np.abs(np.abs(t.P[:, 0]) - .014 - .004 * n2)) * ss(.0, .3, t.N[:, 2]) * ss(-.1, .15, n3) * .85, (.022, .022, .025), .7); hd = t.m('skull') * ss(.006, .016, t.P[:, 1] - hc[1]) * ss(.018, .026, np.abs(t.P[:, 0]) + (t.P[:, 2] < hc[2] - .02) * .02); t.lay(hd * .95, np.array([.018, .018, .021]) * c, .6); al = ss(.9, .3, t.P[:, 1] + n1 * .4) * ss(-.1, .3, n1); t.lay(t.m(WEB) * al * .5, (.060, .078, .034), .8); t.lay(t.m(BILL) * ss(.10, .34, t.P[:, 2] - s.b0[2]) * .8, (.05, .030, .020), .30); t.col *= (.52 + .48 * t.ao)[:, None]
    y = [[*(hc + A(x * .03, .012, .03)).round(4), .02] for x in (1, -1)]
    return s.out(paint, MEN, 1024, dict(yoke=y))

# ==== 骨蟹：脚は、平たい長節・短い腕節・先細りの前節と指節。鋏の腕も玉でなく、面で継ぐ
def fushi(q, pid, a, b, ra, rb, i, d):
    a, b = A(*a), A(*b); ln = np.linalg.norm(b - a); n = nrm(b - a); up = (0, 1, 0) if i == 0 else tuple(d)
    if i == 2: Q = bez(a, (a + b) / 2 + A(*d) * .05 * ln, b, 9); q.add(pid, lambda p: path(p, Q, np.interp(np.linspace(0, 1, 9), [0, .10, .45, .50, .56, 1], [ra * .72, ra * 1.02, ra * .80, ra * .62, ra * .72, rb]), .003, .52, tuple(np.cross(A(*d), (0, 1, 0)))), *bb(*Q, r=ra + .03)); return
    segment(q, pid, a + n * ln * .02, b, ra * (1.0 if i else .92), rb * 1.05, up, .50, .012, k=0); u = nrm(A(*up) - n * (A(*up) @ n)); q.add(pid, lambda p: rcone(p, a - n * ra * .2, a + n * ln * .12, ra * .62, ra * .55, .8, tuple(u)), *bb(a, b, r=ra * 2), k=.006); [q.add(pid, lambda p: rcone(p, o, o + (n * .8 + u * .7) * ra * .55, ra * .16, ra * .03), *bb(o, r=ra * 1.6), k=.004) for o in [a + n * ln * z + u * ra * .92 for z in (.30, .48, .66, .84)]]
def kani():
    s0, b0, ell0 = softs._hard, arthro.ball, softs.ell; softs._hard = fushi
    def ude(q, c, r):  # 腕の付け根の玉（.052,.050,.058）だけ、角のある腕節に替える
        if tuple(np.round(r, 3)) == (.052, .050, .058): z = [np.abs(q[i] - c[i]) / r[i] / .86 for i in range(3)]; return ((z[0] ** 3.2 + z[1] ** 3.2 + z[2] ** 3.2 + 1e-9) ** (1 / 3.2) - 1) * .045
        return ell0(q, c, r)
    softs.ell = ude
    try: d = softs.kani()
    finally: softs._hard, softs.ell = s0, ell0
    ph = d['paint']
    def paint(t):
        ph(t); keep = t.ao; n1, n2 = t.noise(5, 4), t.noise(20, 3, 2); sh = t.m('shell', 'tip', SHELL, TIP); c, h, r = t.tex('kara', (4.5, 3.4, 4.5), (.150, .078, .044), .9, 1.35); dn = ss(.1, -.6, t.up)[:, None]; c = c * (1 - .75 * dn) + dn * .75 * np.array([.30, .24, .165]) * (.6 + .8 * h[:, None]); t.lay(sh, c, np.clip(.46 + .12 * n2, .3, .7), 0, h * .0016); t.lay(sh * np.clip(t.cav2 * 2.2, 0, 1) * .8, (.028, .020, .016), .8); t.lay(sh * np.clip(-t.cav * 1.8 - .1, 0, 1) * .55, (.27, .17, .10), .4); b_ = t.m('bone'); c, h, r = t.tex('worn_rock_natural_01', 5., (.34, .29, .205), .5, 1.5); t.lay(b_, c, .58, 0, h * .0010); t.lay(b_ * np.clip(t.cav2 * 2.4 + n1 * .5, 0, 1) * .9, (.075, .052, .034), .75); t.lay(ss(.14, .0, t.P[:, 1] + n1 * .06) * .5, (.060, .050, .038), .7); t.col *= (.5 + .5 * t.ao)[:, None]
    d.update(paint=paint, tris=15500, tex=1024); return d

def _men(f, n=MEN, tex=1024):
    def g(): d = f(); d['tris'] = n; d['tex'] = tex; return d
    return g
def frostwolf():
    cn = quads.canine; quads.canine = lambda s, k=1., L_=.155, **o: cn(s, k * 1.04, .118, wd=1.10, **o)
    try: d = quads.frostwolf()
    finally: quads.canine = cn
    d.update(tris=MEN, tex=1024, smooth=9); H = A(*d['J']['head']); [ell_(d['g'], [i for i, z in enumerate(d['g'].parts) if z[0] == n][0], (A(*d['J'][n + 'a']) * .35 + A(*d['J'][n + 'b']) * .65 + A(0, 0, -.045)), (.036, .075, .055), .04) for n in ('HL', 'HR')]; d['info']['yoke'] = [[*(H + A(x * .0435, .030, .096)).round(4), .022] for x in (1, -1)] + [[*(H + A(0, -.008, z)).round(4), .040] for z in (.19, .225, .26)]; ph = d['paint']
    def paint(t): ph(t); c, h, r = kegawa(t); n = t.noise(5, 3, 4); f = ss(.55, .95, t.P[:, 1] + .10 * n + .06 * t.up); t.lay(t.m(FUR) * f * .72, np.array([.185, .200, .215]) * c, .8, 0, h * .003); mz = ss(.05, -.02, t.P[:, 1] - H[1]) * ss(.02, .10, t.P[:, 2] - H[2]); t.lay(t.m(FUR) * mz * .7, np.array([.24, .235, .225]) * c, .8)
    def paint2(t):  # 灰と黒の二色だけ。写真の茶は抜く
        paint(t); c, h, r = kegawa(t, sat=0.); n = t.noise(5, 3, 4); k = ss(.62, .84, t.P[:, 1] + .05 * n) * t.m('trunk', 'neck') + ss(.0, .5, t.up) * t.m('tail') * .7; k = np.clip(k, 0, 1)[:, None]; t.lay(t.m(FUR) * (1 - t.m('skull', 'mand')), (np.array([.098, .101, .106]) * (1 - k) + np.array([.026, .027, .030]) * k) * c * (.6 + .4 * t.ao)[:, None], .82, 0, h * .003)
    ph2 = paint2
    def paint3(t): ph2(t); c, h, r = kegawa(t); z = ss(-.02, .20, t.P[:, 2] - H[2])[:, None]; u = ss(-.3, .5, t.up)[:, None]; c, h, r = kegawa(t, sat=0.); t.lay(t.m(FUR) * t.m('skull', 'mand', 'ear*') * .92, ((np.array([.085, .090, .097]) * u + np.array([.170, .172, .172]) * (1 - u)) * (1 - .25 * z)) * c, .8, 0, h * .003)
    d['paint'] = paint3; return d
def cindergoat():
    B0 = Beast.__init__; Beast.__init__ = lambda s, **o: B0(s, **{**o, 'cr': (.150, .245), 'br': (.138, .200), 'pr': (.112, .165), 'nr': (.135, .088), 'sag': .035})
    try: d = quads.cindergoat()
    finally: Beast.__init__ = B0
    g = d['g']; ell_(g, 0, A(*d['J']['chest']) + A(0, .150, .13), (.105, .130, .170), .08); d.update(tris=MEN, tex=1024); H = A(*d['J']['head']); c0 = H + A(0, .02, .03); fw = nrm(A(0, -.52, 1)); ph = d['paint']; d['info']['yoke'] = [[*(c0 + A(x * (.030 + .022 + .075 * t + .055 * t * t), .052 + .135 * np.sin(t * 3.9), -.01 - .14 * (1 - np.cos(t * 3.9)) * .95)).round(4), .056] for x in (1, -1) for t in np.linspace(.06, 1, 12)] + [[*(c0 + A(x * .052, .008, .040)).round(4), .022] for x in (1, -1)] + [[*(c0 + fw * z).round(4), .042] for z in (.19, .24)]
    def paint(t):
        ph(t); c, h, r = kegawa(t, 6.); n = t.noise(9, 3, 8); lo = ss(.42, .16, t.P[:, 1] + .05 * n); t.lay(t.m(FUR) * lo * .92, np.array([.050, .043, .037]) * c, .85); t.lay(t.m(HOOF) * .9, np.array([.034, .029, .025]) * (1 + .5 * n[:, None]), .45); mz = ss(.13, .05, np.linalg.norm(t.P - (c0 + fw * .235), axis=1)); t.lay(t.m(FUR) * mz * .85, np.array([.115, .102, .088]) * c, .8); lc, lh, _ = t.tex('brown_leather', 14., (.030, .025, .023), .2, 1.3); t.lay(t.m(NOSE), lc, .35, 0, lh * .0008); s_ = ss(.09, .02, t.P[:, 1] + .03 * n) * ss(-.1, .3, n); t.lay(s_ * .6, (.40, .39, .36), .9)
    d['paint'] = paint; return d
emberbird = _men(birds.emberbird); cagebird = _men(birds.cagebird, 13000); 
# ==== 鵜：首の付け根から肩、腿の上までを一続きの胴に
import inspect
def _u(src, L):
    for a, b in L: assert src.count(a) >= 1, a; src = src.replace(a, b)
    return src
exec(_u(inspect.getsource(wing.cormorant), [('def cormorant', 'def _u_moto'), ('(.047, .050, .078)', '(.0335, .0355, .076)'), ('(.040, .044, .058)', '(.0325, .0360, .062)'), ('.043, .040), *bb(nc, hc', '.034, .031), *bb(nc, hc'), ('.055, .043), *bb(nb_, nc', '.041, .030), *bb(nb_, nc'), ('.080, .053), *bb(nb_', '.070, .042), *bb(nb_'), ('[.023, .0165, .0125, .0110, .0035]', '[.0205, .0132, .0098, .0092, .0030]'), ('b0 = hc + A(0, .004, .060)', 'b0 = hc + A(0, -.003, .054)'), ('A(s * .036, .013, .030)', 'A(s * .0265, .0105, .034)'), ('- .0125) - .0045', '- .0092) - .0034'), ('- .0125, *bb(e, r=.03))', '- .0092, *bb(e, r=.03))'), ('(.026, .026, .060)', '(.0118, .0128, .052)'), ('.22, .185, .115', '.105, .088, .062'), ('[.018, .0125, .009, .004]', '[.0145, .0098, .0072, .0032]'), ('(.42, .40, .36), .6)', '(.200, .180, .150), .6)'), ('hc[1] + .013, hc[2] + .030', 'hc[1] + .0105, hc[2] + .034'), ('ss(.055, .02, np.linalg.norm(t.P - (hc + A(0, -.012, .048)), axis=1) - .012)', 'ss(.030, .010, np.linalg.norm((t.P - (hc + A(0, -.016, .050))) * (1, 1, .7), axis=1))'), ('.33, .20, .045', '.20, .115, .030'), ('- .062)) * (t.P', '- .050)) * (t.P')]), wing.__dict__)
def cormorant():
    d = wing._u_moto(); d.update(tris=MEN, tex=1024); g = d['g']; J = d['J']; ax = nrm((0, .80, .60)); bc = A(*J['body']); nb_ = A(*J['neck1']); nd = nrm((0, .93, .37)); b = 0; hc = A(*J['head']) + A(0, .028, .035)
    g.add(b, lambda q: rcone(q, nb_ - nd * .16 - A(0, 0, .01), nb_ + nd * .05, .120, .050), *bb(nb_ - nd * .16, nb_ + nd * .05, r=.16), k=.05); ell_(g, b, bc + ax * .17 + A(0, .02, -.045), (.150, .120, .120), .07); ell_(g, b, bc + ax * .06 + A(0, -.03, .055), (.128, .150, .110), .06); g.add(b, lambda q: rcone(q, bc - ax * .18, bc - ax * .43, .125, .045, .80, (0, .6, -.8)), *bb(bc, bc - ax * .45, r=.16), k=.06)
    for n, x in (('L', 1), ('R', -1)):
        H1, K1 = A(*J[f'G{n}a']), A(*J[f'G{n}b']); ell_(g, b, H1 + A(x * .004, -.020, -.010), (.080, .135, .105), .06); lg = [q for q in g.layers if any(g.parts[i][0] == f'G{n}thigh' for i in q.own)][0]; pid = [i for i, z in enumerate(g.parts) if z[0] == f'G{n}thigh'][0]; lg.add(pid, lambda q: rcone(q, H1, H1 * .12 + K1 * .88, .094, .034), *bb(H1, K1, r=.12), k=.02)
    ng = [q for q in g.layers if any(g.parts[i][0] == 'neck' for i in q.own)][0]; pid = [i for i, z in enumerate(g.parts) if z[0] == 'neck'][0]; ng.add(pid, lambda q: rcone(q, nb_ - nd * .13, nb_ + nd * .13, .082, .040), *bb(nb_ - nd * .13, nb_ + nd * .13, r=.12), k=.04); ph = d['paint']
    def paint(t):
        ph(t); c, h, r = kegawa(t, 6., [(('neck', 'skull'), (0, -1, -.25)), (('GL*', 'GR*'), (0, -1, -.1))], .25, 1.1, (0, -.7, -.7)); n1 = t.noise(4, 3, 9); fa = np.linalg.norm(t.P - (hc + A(0, -.012, .048)), axis=1) < .034; w = t.m(PLUME) * (1 - fa * t.m('skull')); br = ss(.25, -.3, t.up)[:, None]; t.lay(w, (np.array([.026, .030, .029]) * (1 - br) + np.array([.060, .052, .040]) * br) * c * (1 + .4 * n1[:, None]), .50, 0, h * .0016); lc, lh, _ = t.tex('fabric_leather_02', 14., (.150, .085, .026), .5, 1.6); t.lay(t.m(wing.SKINY), lc, .42, 0, lh * .0016); lc, lh, _ = t.tex('fabric_leather_02', (11., 26., 11.), (.040, .038, .034), .3, 1.6); t.lay(t.m(WEB), lc, .42, 0, lh * .0016); t.col *= (.6 + .4 * t.ao)[:, None]
    d['paint'] = paint; d['info']['yoke'] = [[*(hc + A(x * .036, .013, .030)).round(4), .020] for x in (1, -1)]; return d
# ==== 頭足類の肌：革の写真の皺と、濡れた艶
import molluscs
from molluscs import M_, tent, L_2, SUCK, EYEB, eyep
def wetmeat2(t, tone, dark, seed=0, suck=(.42, .30, .25), gloss=.18, pap=.0):
    n1, n2, n3 = t.noise(4, 4, seed), t.noise(16, 4, seed + 1), t.noise(55, 3, seed + 2); w = t.m(MEAT); up = ss(-.3, .5, t.up + .4 * n1)[:, None]; c, h, r = t.tex('fabric_leather_02', 6., (1, 1, 1), .25, 1.9); c2, h2, _ = t.tex('coral_gravel', 5., (1, 1, 1), .4, 1.2, .3); b = (np.array(tone) * (1 - up) + np.array(dark) * up) * c * (.55 + .45 * c2); t.lay(w, b, np.clip(gloss + .30 * h2, .10, .6), 0, h * .0022 + h2 * .0010); t.lay(w * np.clip(t.cav2 * 2, 0, 1) * .7, np.array(dark) * .5 * c, gloss); t.lay(t.m(SUCK), np.array(suck) * (.6 + .5 * c2), .22); t.lay(t.m(SUCK) * np.clip(t.cav2 * 3, 0, 1), np.array(suck) * .30, .3); return n1, n2, n3
tent0 = tent
def tent(*a, h=None, **k): return tent0(*a[:7], a[7] * 1.7, *a[8:], h=(h or .0058) * .66, **k)
molluscs.tent = tent  # 腕は細かい升で彫る（先まで吸盤と肌が続く。管の継ぎ足しは要らない）
molluscs.wetmeat = softs.wetmeat = more.wetmeat = wetmeat2
# ==== 墨吐き：立ち上がった大蛸。後ろへ垂れた外套（頭）が頭巾に見え、腕の間の膜が裾に見える。膜は腕へ続く
def furukizu(g, b, P):
    """古い蛸：何度も銛を打たれた袋。皮の角、折れた銛、食い込んだ綱（12/31。のっぺりした筒に見えたので、袋を後ろへ低く垂らし、輪郭を角と銛で割った）"""
    R = np.random.default_rng(12); C = [P[2], P[3], P[3] + A(.12, .01, .0), P[3] + A(-.13, -.03, -.03), P[4]]; B_ = [.180, .175, .155, .150, .150]; g.bump(lambda q: .016 * np.abs(noise(q, 11)) * ss(1.02, 1.16, q[1]) + .010 * np.clip(noise(q, 26), 0, 1) * ss(1.02, 1.16, q[1]), g.lo, g.lo + g.h * (g.n - 1), [b])
    for i in range(64): # 皮の角：背の側ほど長い
        k = i % 5; a = R.uniform(-1.9, 1.9); d = nrm(A(np.sin(a), np.cos(a) * .8, R.uniform(-1.0, .30))); o = C[k] + d * (B_[k] * .90); ln = R.uniform(.045, .125) * (.6 + .5 * max(0, d[1])); g.add(b, lambda q: rcone(q, o, o + d * ln + A(0, .012, -.012), .021, .0035), *bb(o, r=.13), k=.016)
    ir = g.part('mori', IRON, ['hoodb']); wd = g.part('moriE', 'wood', ['hoodb']); rp = g.part('morina', ROPE, ['hoodb'])
    for (x, y, z), L_, w in (((.50, .80, -.42), .40, 1), ((-.62, .74, -.10), .33, 1), ((-.20, .86, -.66), .46, 1), ((.80, .52, .02), .19, 0)): # 折れた銛。柄は途中まで
        d = nrm(A(x, y, z)); o = P[3] + A(0, -.02, .04) + d * .150; g.add(ir, lambda q: rcone(q, o - d * .02, o + d * .095, .010, .0135), *bb(o, r=.14)); m = o + d * .085; e = o + d * L_
        if w: g.add(wd, lambda q: rcone(q, m, e, .0165, .0150) + .0015 * noise(q, 30), *bb(m, e, r=.03)); g.add(wd, lambda q: rcone(q, e - d * .01, e + d * .035 + A(.012, 0, .006), .0125, .002), *bb(e, r=.06), k=.004)
        rope(g, rp, ringpts(m + d * .012, d, .0185, 8), .0062, 100)
    kai = g.part('kai', 'wood', ['hoodb']) # 背に張り付いた藤壺の塊と、破れた網の切れ端
    F8 = g.d.copy()
    for i in range(26):
        a = R.uniform(-1.3, 1.3); y = R.uniform(1.08, 1.40); o = on(F8, g, [A(np.sin(a) * .30, y, -.22 - np.cos(a) * .24)], .002)[0]; d = nrm(o - A(0, y - .04, -.16)); w_ = R.uniform(.016, .032); g.add(kai, lambda q: np.maximum(rcone(q, o - d * .006, o + d * w_ * 1.1, w_, w_ * .55), -rcone(q, o + d * w_ * .6, o + d * w_ * 2., w_ * .30, w_ * .42)), *bb(o, r=w_ * 2.6), k=.004)
    for i in range(9): # 網の縄：斜めに交わる
        sg = 1 if i % 2 else -1; T_ = np.linspace(-1.15, 1.15, 12); U = np.array([A(np.sin(t) * .34, 1.24 + sg * t * .13 + (i - 4) * .040, -.20 - np.cos(t) * .30) for t in T_]); rope(g, rp, on(F8, g, U, .008), .0060, 90)
    for i in range(58): # 胴のまわり：藤壺と角を不規則に流して、筒の輪郭を割る（目のまわりは空ける）
        a = R.uniform(-pi, pi); y = R.uniform(.86, 1.30); o = on(F8, g, [A(np.sin(a) * .34, y, np.cos(a) * .32)], .000)[0]; d = nrm(o - A(0, y, -.02))
        if abs(y - 1.205) < .06 and o[2] > .02 and abs(abs(o[0]) - .138) < .075: continue
        if i % 3: w_ = R.uniform(.014, .034); g.add(kai, lambda q: np.maximum(rcone(q, o - d * .006, o + d * w_ * 1.2, w_, w_ * .5), -rcone(q, o + d * w_ * .7, o + d * w_ * 2.2, w_ * .28, w_ * .42)), *bb(o, r=w_ * 2.8), k=.004)
        else: ln = R.uniform(.05, .115); g.add(b, lambda q: rcone(q, o - d * .01, o + d * ln + A(0, -.03, 0), .030, .004), *bb(o, r=.16), k=.018)
    for i in range(15): # 頭から腕の付け根へ垂れる、破れた網の綱。所々で体から離れてたるむ
        a = -pi + 2 * pi * (i + R.uniform(-.3, .3)) / 15; y1 = R.uniform(.60, .92)
        if abs(a) < .75 and i % 2: continue
        U = [A(np.sin(a + .16 * np.sin(k * 1.3 + i)) * .36, y, np.cos(a + .16 * np.sin(k * 1.3 + i)) * .34 - (.14 if y > 1.2 else .02)) for k, y in enumerate(np.linspace(1.34, y1, 9))]; U = on(F8, g, U, .010); U += nrm(U * (1, 0, 1)) * (.030 * np.abs(np.sin(np.arange(9) * 1.1 + i)))[:, None]; rope(g, rp, U, R.uniform(.0065, .0110), 80)
    for i in range(24): # 額の丸み：前へ向いた角の列と藤壺
        a = R.uniform(-1.35, 1.35); e_ = R.uniform(.25, 1.25); d = nrm(A(np.sin(a) * np.cos(e_), np.sin(e_), np.cos(a) * np.cos(e_))); o = on(F8, g, [A(.02, 1.33, -.09) + d * .24], .000)[0]
        if o[1] < 1.27: continue
        ln = R.uniform(.06, .13); g.add(b, lambda q: rcone(q, o - d * .012, o + d * ln + A(0, .02, -.02), .034, .004), *bb(o, r=.18), k=.022)
    for i in range(6): sg = 1 if i % 2 else -1; T_ = np.linspace(-1.3, 1.3, 12); U = np.array([A(np.sin(t) * .32, 1.36 + sg * t * .07 + (i - 2.5) * .035, -.08 + np.cos(t) * .30) for t in T_]); rope(g, rp, on(F8, g, U, .010), .0072, 90)
    for h_ in (.98, 1.12): V = on(F8, g, ringpts(A(0, h_, -.02), (.12, 1, .10), .34, 26, 1., wob=.030, seed=int(h_ * 100)), .012); rope(g, rp, V, .0075, 80)
    F9 = g.d.copy(); Q = on(F9, g, ringpts(C[1] + A(0, -.01, .01), (.25, 1, .55), .22, 22, 1., wob=.012, seed=4), .000); rope(g, rp, Q, .0120, 60); Q2 = on(F9, g, ringpts(C[2], (.1, .45, 1), .22, 22, 1., wob=.010, seed=6), .000); rope(g, rp, Q2, .0110, 60) # 肉に食い込んだ綱
def sumi():
    s = M_((-.70, .58, -.70), (.70, 1.90, .70), .0078); g = s.g; J, T, par = s.J, s.T, s.par; J['body'] = (0, .92, 0); T['body'] = (0, 1.3, 0); J['hoodb'] = (0, 1.26, -.02); T['hoodb'] = (0, 1.70, .05); par['hoodb'] = 'body'; J['sac'] = (0, 1.22, -.16); T['sac'] = (0, 1.05, -.30); par['sac'] = 'body'; b = g.part('mantle', MEAT, ['body', 'hoodb'])
    aa = [(i + .5) / 8 * 2 * pi for i in range(8)]; Z = lambda y: np.interp(y, [.5, .95, 1.25, 1.45], [.0, -.01, -.01, .02])
    def web(q):  # 腕の間の膜：腕の所は張り出し、間は深くえぐれて垂れる
        y = q[1]; x, z = q[0], q[2] - Z(y); an = np.arctan2(x, z); r = L_2(x, z); w = np.cos((an - aa[0]) * 8); e = np.clip((1.02 - y) / .45, 0, 1); rr = np.interp(y, [.45, .60, .75, .90, 1.05, 1.20, 1.34, 1.46], [.150, .155, .175, .188, .188, .176, .150, .118]) * (1 + e * (.20 * w - .12) + .030 * np.sin(an * 3 + y * 7) + .020 * np.sin(an * 13 + y * 11 + 2 * np.sin(an * 2))); lo = .715 + 0 * w; t = .016 + .10 * ss(.72, .95, y); return np.maximum(np.maximum(r - rr, (rr - t) - r) * .62, np.maximum(lo - y, y - 1.14))
    for a in aa: q0, q1 = A(np.sin(a) * .125, 1.10, np.cos(a) * .120), A(np.sin(a) * .185, .79, np.cos(a) * .180); Q_ = bez(q0, A(np.sin(a) * .185, .96, np.cos(a) * .175), q1, 7); g.add(b, lambda q: path(q, Q_, np.linspace(.050, .092, 7), .01), *bb(*Q_, r=.15), k=.07)
    g.add(b, web, (-.51, .42, -.51), (.51, 1.20, .49))
    # 腕の間の膜：彫る時は腕が横へ伸びているので、膜も傘のように開いて彫り、腕の骨へ付ける。腕が垂れると裾になる
    wb = g.part('web', MEAT, ['body'] + [f'T{i}{k}' for i in range(8) for k in range(4)])
    def maku(q): r = L_2(q[0], q[2]); an = np.arctan2(q[0], q[2]); w = .5 + .5 * np.cos((an - aa[0]) * 8); R_ = .385 + .30 * w ** 1.6 + .018 * np.sin(an * 5 + 1); y0 = .785 - .10 * (r - .15) - .030 * (1 - w) * ss(.15, .4, r) + .010 * np.sin(r * 38 + an * 3); return np.maximum(np.maximum(np.abs(q[1] - y0) - (.013 + .030 * ss(.34, .16, r)), r - R_), .06 - r) * .75
    g.add(wb, maku, (-.69, .66, -.69), (.69, .87, .69), k=.07)
    ell_(g, b, (0, 1.10, .020), (.185, .130, .175), .07)
    P = [A(0, 1.10, .00), A(.010, 1.26, -.03), A(.030, 1.36, -.12), A(.050, 1.39, -.24), A(-.03, 1.26, -.34)]; g.add(b, lambda q: path(q, P[:3], [.170, .172, .180], .07), *bb(*P[:3], r=.24), k=.10); [g.add(b, lambda q: ell(q, A(*c), A(*e)), A(*c) - A(*e) * 1.2, A(*c) + A(*e) * 1.2, k=.09) for c, e in (((.055, 1.385, -.20), (.250, .165, .200)), ((-.130, 1.300, -.26), (.150, .130, .150)), ((.150, 1.255, -.30), (.150, .140, .135)), ((-.020, 1.200, -.34), (.150, .120, .100)))]; furukizu(g, b, P)  # 頭の袋：目は腕のすぐ上、その上が袋（本物の並び）。後ろへ傾いて頭巾に見える
    g.bump(lambda q: .012 * noise([q[0] * 1.2, q[1] * .55, q[2] * 1.2], 9) + .0055 * np.abs(noise([q[0], q[1] * .5, q[2]], 24)) + .0032 * np.clip(noise(q, 44), 0, 1), g.lo, g.lo + g.h * (g.n - 1), [b])
    fc = g.sub((0, 1.17, .10), r=.24, h=.0050); fc.dens = 2.; fm = fc.part('facem', MEAT, ['hoodb']); s.eyes = [(A(sd * .138, 1.205, .128), nrm(A(sd * .66, .14, .74)), .0430) for sd in (1, -1)]
    for c, d, r in s.eyes: M = axes((0, 1, 0), -d); fc.add(fm, lambda q: ell(q, c - d * r * .7, (r * 1.75, r * 1.6, r * 1.75)), *bb(c, r=.08), k=.02); fc.add(fm, lambda q: rcone(q, c + A(0, r * 1.10, 0) - d * r * .5, c + A(0, r * 3.4, 0) + d * r * 1.0, r * .62, r * .10), *bb(c, r=.14), k=.014); fc.cut(lambda q: (lambda z: ell(z, (0, 0, r * 1.1), (r * 1.2, r * .66, r)))(loc(q, c, M)), *bb(c, r=.06)); fc.add(fc.part('eyeb', EYEB, ['hoodb']), lambda q: L(*[q[i] - (c + d * r * .1)[i] for i in range(3)]) - r * .92, *bb(c, r=.05))
    sf = g.part('siph', MEAT, ['hoodb', 'body']); Q = bez(A(.150, 1.05, .04), A(.235, 1.06, .09), A(.250, 1.00, .15), 7); g.add(sf, lambda q: path(q, Q, np.linspace(.036, .024, 7), .006), *bb(*Q, r=.06), k=.02); g.cut(lambda q: L(*[q[i] - (Q[-1] + A(.004, -.008, .008))[i] for i in range(3)]) - .017, *bb(Q[-1], r=.04))  # 水を吐く管は首の脇
    sg = g.sub((0, 1.12, -.24), r=.22, h=.0062); sg.add(sg.part('sacp', MEAT, ['sac']), lambda q: ell(q, (0, 1.07, -.150), (.120, .070, .050)) - .010 * noise(q, 9) - .004 * noise(q, 28), (-.18, .90, -.42), (.18, 1.30, -.05))
    for i in range(8): a = aa[i]; d = A(np.sin(a), -.10, np.cos(a)); o = A(np.sin(a) * .150, .775, np.cos(a) * .135); TB, _, _ = tent(s, f'T{i}', 'body', o, d, 1.02 + .08 * np.sin(i * 1.7), .096, .006, 7, h=.0058, flat=.66); s.arms.append(TB)
    def paint(t): wetmeat2(t, (.070, .062, .070), (.026, .024, .031), 13, (.170, .140, .130), .42); n1 = t.noise(3, 3, 31); c, h, r = t.tex('coral_gravel', 3.2, (.120, .108, .100), .6, 1.4); t.lay(t.m(MEAT) * ss(.05, .3, n1) * .55, c, .55); un = ss(-.1, -.6, t.up); t.lay(t.m('mantle') * un * .6, (.11, .095, .092), .5); t.lay(t.m(MEAT) * ss(.88, 1.02, t.P[:, 1]) * .55, np.array([.060, .056, .058]) * (1 + .8 * n1[:, None]), .74); t.lay(t.m('inksac'), np.array([.020, .017, .026]) * (.6 + .8 * h[:, None]), .10); eyep(t, s, (1.0, .80, .30)); c, hh, r = t.tex('hessian_230', 9., (.17, .14, .095), .5); t.lay(t.m(ROPE), c, .85, 0, hh * .0012); c, hh, r = t.tex('wood', (12., 3., 12.), (.17, .135, .095)); t.lay(t.m('wood'), c, .7, 0, hh * .001); t.lay(t.m('kai'), np.array([.34, .32, .28]) * (.6 + .6 * n1[:, None]), .85, 0, 0); c, hh, r = t.tex('rusty_metal_04', 5, (.12, .085, .065), .7, 1.2); t.lay(t.m(IRON), c, .55, .7, hh * .0006); t.col *= (.5 + .5 * t.ao)[:, None]
    return s.out(paint, 21480, 1024, dict(use=[0, 7, 1, 6], stance=.55), dict(head='hoodb'))
def _heru(m, k, n): f = getattr(m, k); globals()[k] = _men(f, n, 1024)
import soft, small, chain
for k, n in (('rimeweaver', 17000), ('saltcrab', 16500), ('crabhelm', 17500), ('belljelly', 21500), ('potocto', 21500)): [_heru(m, k, n) for m in (arthro, softs, soft, molluscs, more, small, chain) if hasattr(m, k)]
# ==== 大具足：丸まると背板の間が空いて中が空洞に見えた。各板の前縁を、一つ前の板の下へ .12 潜らせ、後ろの縁を厚くし、下の肉も広げる
exec(_u(inspect.getsource(arthro.tickroller), [('def tickroller', 'def _tick_moto'),
  # 脚の付け根の板：丸まった時に横の穴を塞ぐ
  ('LY.append((q, pid))', '[q.add(pid, lambda p, s=s, w=w, z0=z0: ell(p, (s * w * .87, y0 - .135, z0 - .01), (.075, .165, .085)) + .008 * np.abs(np.sin(p[1] * 70)), q.lo, q.lo + q.h * (q.n - 1), k=.012) for s in (1, -1)]; LY.append((q, pid))'),
  # 板の後ろの縁を寝かせ、丸まった時の段（笑う口に見えた）を詰める
  ('.022 * u; rad', '.022 * u - .020 * ss(.55, 1.05, u); rad'),
  # 腹：脚の爪を左右から組ませ、裏返った時の長い窪みを割る
  ("tl = g.sub((0, y0 - .02, -.88)", "[g.add(g.part(f'claw{i}', TIP, [f'p{i}']), lambda p, P=bez(A(s * .30, .20, zs[i] + .02), A(s * .20, .015 + .02 * (i % 2), zs[i] + .05), A(-s * .05, .085, zs[i] - .06 * s + .03), 7): path(p, P, np.linspace(.034, .007, 7)), *bb(A(.32, .2, zs[i]), A(-.32, .02, zs[i]), r=.08), k=.004) for i in range(1, N - 1) for s in (1, -1)]; tl = g.sub((0, y0 - .02, -.88)"),
  # 頭：丸い玉をやめ、低く幅のある兜に。中の稜、前へ突く角四本、横の段
  ('ell(p, (0, y0 + .03, .78), (.24, .165, .17))', '(np.maximum(np.maximum(np.abs(p[0]) * .50 + np.abs(p[2] - .78) * .90 - .200, (p[1] - y0) * .86 + np.abs(p[0]) * .40 + (p[2] - .78) * .52 - .135), y0 - .10 - p[1]) + .006 * noise(p, 16) - .016 * (((p[2] - .02 * np.cos(p[0] * 14)) * 17) % 1.))'),
  ("ey = hd.part('eye', EYE, ['head'])", "[hd.add(hp, lambda p, x=x, l=l, u=u: rcone(p, A(x, y0 + .045 + u, .80), A(x * 1.30, y0 + .055 + u * 1.7, .90 + l), .044, .005), *bb(A(x, y0 + .05, .80), A(x * 1.3, y0 + .1, .90 + l), r=.08), k=.014) for x, l, u in ((0, .17, .040), (.115, .11, .020), (-.115, .11, .020), (.24, .04, -.03), (-.24, .04, -.03))]; ey = hd.part('eye', EYE, ['head'])"),
  # 目：楕円の輪をやめ、庇の下の細い切れ目に。顎の丸い玉は横の板に
  ('(.088, .038, .034)', '(.080, .015, .036)'), ('(.104, .054, .034)', '(.112, .034, .036)'), ('(s * .055, y0 - .070, .885), (.040, .055, .045)', '(s * .040, y0 - .085, .860), (.110, .026, .060)'),
  # 尾：丸い扇を、後ろへ突く棘に
  ("L(q[0] / .078, (q[1] - .10) / .155) * .078 - .078", "(np.abs(q[0]) / .070 + np.clip(q[1], 0, 9) / .30 - 1) * .060"),
  ("q.part('meat' + str(i), FLESH, [b])", "q.part('meat' + str(i), SHELL if i in (0, N - 1) else FLESH, [b])"), ('def f(p, z0=z0, w=w, hh=hh): ', 'def f(p, z0=z0, w0=w, h0=hh, e=(.72 if i else .053)): '), ('a = np.clip(x / w, 0, 1.2)', 'a = np.clip(x / w0, 0, 1.2)'), ('arch = y0', 'mg = ss(.08, -.16, u); w = w0 * (1 - .055 * mg); hh = h0 - .018 * mg; arch = y0'), ('low = y0 - .115', 'low = y0 - .115 + .10 * mg'), ('np.abs(rad) - .013', 'np.abs(rad) - .013 - .007 * np.exp(-((u - .97) / .10) ** 2)'), ('np.abs(u - .5 - .16 * a ** 3) * .19 - .105', 'np.maximum(u - 1.053 - .16 * a ** 3, -e - u + .16 * a ** 3) * .19'), ('z0 + .13) - q.lo', 'z0 + .27) - q.lo'), ('lambda p: ell(p, (0, y0 + .02, z0 - .01), (w * .82, hh * .72, .085))', "lambda p, z0=z0, w=w, hh=hh, e=(-.012 if i == 0 else .012 if i == N - 1 else 0.): ell(p, (0, y0 + (.0 if e else .02), z0 - .01 + e), (w * (.93 if e else .88), hh * (.92 if e else .84), .085 if e else .115)) + (-.020 * ((p[1] * 11.5 + .25 * (p[0] / w) ** 2) % 1.) if e else 0)"), ('* (1 + .7 * n2[:, None]), .30, 0', '* (.62 + .5 * n2[:, None]), .62, 0')]), vars(arthro))
def tickroller(): d = arthro._tick_moto(); d.update(tris=25780, tex=1024); return d
# ==== 吊り蛭：枝から一本の縄が垂れる形は首吊りの木に見えた。縄も結び目もやめ、枝分かれした柳に群がる、長さの違う平たい蛭の束に。真ん中の束（r0..r11）だけが伸びて落ちて来る
def _hiru(g, p, P, r, k=.004, usu=1.75, fushi=150.):
    """平たい蛭一匹：両端が細く、節があり、先が曲がる"""
    sc = lambda v: A(v[0], v[1], v[2] * usu); Q = bez(sc(P[0]), sc(P[1]), sc(P[2]), 11) if len(P) == 3 else [sc(v) for v in P]; n = len(Q); t = np.linspace(0, 1, n); R = r * (.30 + .85 * np.sin(np.pi * np.clip(t * .92 + .06, 0, 1)) ** .7); R[-1] = r * .16
    lo = np.min([np.asarray(v) for v in P], 0) - r * 2.4; hi = np.max([np.asarray(v) for v in P], 0) + r * 2.4
    g.add(p, lambda q: (path([q[0], q[1], q[2] * usu], Q, R, .004) - .07 * r * np.sin((q[1] + q[0] * .4) * fushi)) * .62, lo, hi, k=k)
exec(_u(inspect.getsource(softs.leechrope), [('def leechrope', 'def _hiru_moto'),
  ("rope(g, p, Q, .0215, 42, strands=3)", "[_hiru(g, p, [A(.030 * np.sin(j * 2.1 + s0 * 1.9 + u * 2.2), y0 - u * ln, .026 * np.cos(j * 2.1 + s0 * 1.9 + u * 2.2)) for u in np.linspace(0, 1, 8)], .030 + .006 * ((s0 + j) % 2)) for j, (y0, ln) in enumerate(((.03, .95), (-.55, 1.0), (-1.20, .95), (-1.75, .92))) for s0 in range(3)]"),
  ("for i in range(30): y = R.uniform(-Lr, 0)", "for i in range(0): y = R.uniform(-Lr, 0)"),
  ("kn = g.part('knot', ROPE, ['r7']); [g.add(kn,", "kn = 0; [g.add(kn,"), ("k=.006) for i in range(3)]", "k=.006) for i in range(0)]"),
  ("p = g.part('rope', ROPE, B[:m + 1])", "p = g.part('rope', MEAT, B[:m + 1])"),
  # 先の口：赤い輪をやめ、開いた皿に歯
  ("[.020, .032, .044, .050, .038, .040]", "[.020, .034, .040, .034, .022, .012]"), ("q[2] * 1.15", "q[2] * 1.7"), ("L(L(q[0], q[2]) - .036, q[1] - c[1]) - .013", "L(L(q[0], q[2]) - .010, q[1] - c[1]) - .006"), ("ell(q, c - A(0, .008, 0), (.026, .040, .026))", "ell(q, c - A(0, .008, 0), (.010, .030, .010))"), ("np.sin(a) * .031, .004, np.cos(a) * .031", "np.sin(a) * .012, .012, np.cos(a) * .012"), ("np.sin(a) * .012, -.006, np.cos(a) * .012), .0058", "np.sin(a) * .020, -.022, np.cos(a) * .020), .0046"),
  ("lp = g.part('leech', MEAT, B[m:]);", "lp = g.part('leech', MEAT, B[m:]); [_hiru(g, g.part('mata%d' % j, MEAT, B[m:]), [A(.02 * np.cos(j * 2.1), -Lr + .06, .02 * np.sin(j * 2.1)), A(.062 * np.cos(j * 2.1 + .7), -Lr - La * .45 * f_, .062 * np.sin(j * 2.1 + .7)), A(.085 * np.cos(j * 2.1 + 1.5), -Lr - La * f_, .075 * np.sin(j * 2.1 + 1.5))], .026) for j, f_ in enumerate((.95, .72, .84))];"), ("(.26, .075, .065), .12)", "(.085, .040, .032), .30)"),
  # 木：逆 L 字をやめ、太い幹から何本も垂れる枝。束は枝にも群がる
  ("tr = g.sub((0, .1, 0), (1.35, -3.42, -.55), (-.35, .25, .1), r=.24, h=.0135)", "tr = g.sub((0, .1, 0), (1.45, -3.42, -.75), (-1.05, .50, .55), r=.24, h=.0135)"),
  ("(2, (.28, .30, -.20)), (3, (.22, .42, .08)), (4, (-.02, .40, -.24)))]", "(2, (.28, .30, -.20)), (3, (.34, .72, .28)), (4, (-.02, .46, -.44)))]; [tr.add(tp, lambda q: path(q, bez(A(*a), A(*b), A(*c_), 8), np.linspace(r0, .006, 8), .012), *bb(A(*a), A(*b), A(*c_), r=.10), k=.03) for a, b, c_, r0 in (((.50, -.06, -.10), (-.10, .62, .40), (-.62, -.62, .42), .044), ((.10, .07, -.01), (-.60, .46, -.10), (-.92, -.95, -.16), .036), ((.86, -.50, -.24), (.40, .30, -.72), (-.05, -1.02, -.62), .042), ((.50, -.06, -.10), (.62, .52, .42), (.52, -.80, .48), .036), ((-.25, .20, .05), (-.52, .22, .12), (-.44, -.42, .04), .018))]; hp = g.sub((0, .05, 0), (.56, -1.75, .30), (-.62, -1.75, -.32), r=.10, h=.0085); mp = hp.part('mure', MEAT, ['body']); [_hiru(hp, mp, [A(x, y, z), A(x + dx * .3, y - ln * .62, z + dz), A(x + dx, y - ln, z - dz * .5)], r_) for x, y, z, dx, dz, ln, r_ in ((.10, .06, -.02, .10, .05, 1.36, .036), (-.10, .10, .02, -.12, -.06, 1.22, .040), (-.20, .16, .05, .09, .07, 1.46, .034), (.20, .02, -.05, -.07, .08, 1.02, .038), (.30, -.02, -.07, .10, -.07, 1.30, .035), (-.05, .08, .05, .14, .10, .84, .036), (.04, .07, -.06, -.13, -.11, 1.50, .034), (-.32, .20, .06, -.10, .04, 1.10, .034), (.42, -.06, -.09, .06, .05, .95, .034), (-.42, .22, .08, -.05, -.05, .80, .032))]; [_hiru(hp, mp, [A(x - .06, y + .05, z + .05), A(x + .02, y + .09, z), A(x + .09, y - .02, z - .05)], .036) for x, y, z in ((.05, .06, -.01), (.22, .01, -.05), (-.15, .13, .03))]"),
]), _d := dict(globals(), **{k: v for k, v in vars(softs).items() if k[:2] != '__'}))
def leechrope(): d = _d['_hiru_moto'](); d.update(tris=11950, tex=1024); return d
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    from PIL import Image; os.makedirs(out + '/h', exist_ok=True)
    for n in sys.argv[2:]:
        core.bake('c_' + n, globals()[n](), out, False)
        for k, q in (('color', 82), ('normal', 74), ('orm', 72)): f = f'{out}/c_{n}_{k}.webp'; a = Image.open(f).convert('RGB'); (a.resize((768, 768), Image.LANCZOS) if k == 'orm' and a.width > 768 else a).save(f, quality=q, method=6); a.resize((512, 512), Image.LANCZOS).save(f'{out}/h/c_{n}_{k}.webp', quality=80, method=6)  # 先に読む半分の写し
