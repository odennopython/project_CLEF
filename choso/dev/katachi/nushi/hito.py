# 神の殻から出る人（docs/98 §14）：俯いた、痩せた人。左の半分には神の石がまだ残り、右の半分は濡れた前髪が隠す。見えるのは口元だけ
#  python3 hito.py [-m 画の頭]　→ assets/kami/yo/tk_hito.*
from nu import *
from geo import smooth, hemmed, cut_iso
ISHI, KIN, KURO, HADA, NUNO = 51, 52, 53, 54, 4
rg = np.random.default_rng(5); ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k; J_ = lambda n: BN.index(n)
def make():
    K = Kata(); b = tatsu(grip=(.0142, .030), slim=.50); v, q, G, T, J = b['v'], b['q'], b['G'], b['T'], b['J']; g = lambda *n: G[:, [J_(x) for x in n]].sum(1); M, t = T['head']
    # 頭：下地を彫り直してから、姿勢へ写す
    hd = g('head') + g('neck'); p = face.sculpt(b['v0'], q, dict(gaunt=.62, brow=-.5, droop=.55, worry=.55, bag=.35, neck=1.0, nose=-.35, scale=dict(jaw=-.07))); w = ss(.35, .9, g('head'))[:, None]; v = v * (1 - w) + (p @ M.T + t) * w; al = g('armL', 'foreL', 'handL'); ar = g('armR', 'foreR', 'handR')
    ude = lambda n: clip(((v - J['fore' + n]) @ nz(J['hand' + n] - J['fore' + n])) / .268, -1, 2)
    def hada(mk, n, **k): qq, p, W = kiru(q, mk, v, G); K.gen((p, tri(qq)), n, HADA, W, aw=3, **k)
    hada((hd > .5) & (v[:, 2] > -.02) & (np.abs(v[:, 0]) < .082) & (v[:, 1] > 1.52), 11000); hada((hd > .25) & (v[:, 1] < 1.56) & (v[:, 1] > 1.40) & (np.abs(v[:, 0]) < .17), 2600); hada((g('chest', 'clavL', 'clavR') > .4) & (v[:, 1] > 1.18) & (v[:, 2] > 0) & (np.abs(v[:, 0]) < .13) & (v[:, 1] < 1.52), 1500)
    for n in 'LR': hada((g('fore' + n, 'hand' + n) > .6) & (ude(n) > .30), 6200); hada((g('thigh' + n, 'shin' + n, 'foot' + n, 'toe' + n) > .6) & (v[:, 1] < .66), 4600)
    # 右の目：白目と、暗い瞳
    for nm, s in (('eyeR', -1),):
        e = np.load(base.C + nm + '.npz'); b0 = np.load(base.C + 'body0.npz')['v']; c0 = (b0[:, 0].min() + b0[:, 0].max()) / 2; ev = e['v'].astype(float) - [c0, 0, 0]; c = ev.mean(0); W = bone(head=1); K.add(((ev) @ M.T + t, tri(e['q'])), 35, W); r = np.linalg.norm(ev - c, axis=1).max(); d = nz(V(.04, -.03, 1)); x = nz(np.cross(V(0, 1, 0), d)); y = np.cross(d, x); an = np.arange(16) / 16 * 2 * PI; R = [np.array([c + (d * cos(h) + (x * cos(a) + y * sin(a)) * sin(h)) * (r + .0003) for a in an]) for h in (.02, .13, .235, .235, .40, .56)]; [K.add((lambda P, I: (P @ M.T + t, I))(*grid(np.stack(R[a:b]), wrap=True, flip=True)), m, W, wear=60) for a, b, m in ((0, 3, 29), (3, 6, 52))]
    # 左の半分に残った、石の顔。割れ口は厚く、金の筋が入る
    x, y, z = p.T; hv0 = p @ M.T + t; jag = .010 * noise(p, 45., 61) + .006 * noise(p, 110., 62); fc = np.minimum.reduce([x - .006 - .22 * (1.571 - y) * .4 + jag + .012 * ss(1.60, 1.66, y), (z - .030 + .02 * noise(p, 40., 63)), (y - 1.478 + jag), (1.668 - y + 1.5 * jag), (.072 - x), (g('head') - .7) * .1]); sm = smooth(p, q, 3); nn = vnorm(sm, tri(q)); nn = nz(smooth(nn, q, 4)); eye = np.exp(-(((x - .033) / .017) ** 2 + ((y - 1.571) / .011) ** 2)); of = .0075 + .0065 * eye - .0030 * np.exp(-(((x - .033) / .020) ** 2 + ((y - 1.567 - .10 * (x - .033) ** 2 * 60) / .0022) ** 2)) + .0009 * noise(p, 160., 64) - .0028 * ss(.05, .0, np.abs(noise(p, 32., 65) + .25 * noise(p, 80., 66))); sm = np.where((eye > .02)[:, None], smooth(p, q, 14, pin=eye < .02), p); xx, qq, _, G2 = cut_iso((sm + nn * of[:, None]) @ M.T + t, q, fc, G); xx, qq, G2 = hemmed(xx, qq, G2, t=.0085, lip=.003, r=.0012); K.gen((xx, tri(qq)), 7600, ISHI, bone(head=1), aw=2)
    # 髪：白く長い。背へ落ち、毛先は揺れの骨へ
    hv, hq = p @ M.T + t, q; mk = (g('head') > .8) & ((p[:, 1] > 1.633 + .010 * noise(p, 45., 71) - .012 * ss(.02, .06, np.abs(p[:, 0]))) | (p[:, 2] < .025)) & (p[:, 1] > 1.50) & ~((np.abs(p[:, 0]) > .070) & (p[:, 1] < 1.60)); qq, sp = kiru(q, mk, hv); n = vnorm(sp, tri(qq)); cq, ci = karu(sp + n * .0022, tri(qq), 2600); K.add((cq, ci), HADA, bone(head=1), aw=2, ao=.42, U=np.stack([np.arctan2(cq[:, 0], cq[:, 2] - .02) * .11, cq[:, 1]], 1))
    from scipy.spatial import cKDTree; tr = BVHTree.FromPolygons(hv.tolist(), tri(kiru(q, hd > .4)[0]).tolist()) if 0 else BVHTree.FromPolygons(sp.tolist(), tri(qq).tolist()); C = M @ V(0, 1.60, .005) + t
    def fusa(a, h, L, w0, seed, mae=0):  # 髪の房：頭の丸みに沿って落ち、肩から背へ
        d = V(sin(a) * cos(h), sin(h), cos(a) * cos(h)); h0 = tr.ray_cast((C + d * .3).tolist(), (-d).tolist(), .3)[0]; p0 = (V(*h0) if h0 is not None else C + d * .11) + d * .005; P = [p0]; lf = .006 + .010 * np.random.default_rng(seed).random(); o = nz(V(sin(a), 0, cos(a))); k = 26; r9 = np.random.default_rng(seed); ph = r9.uniform(0, 6); o = nz(V(np.sign(sin(a)), 0, .02 + .12 * abs(cos(a)))) if mae else o
        for i in range(k):
            x = P[-1]; g_ = V(0, -1, 0); r_ = x - C; if_ = x[1] > C[1] - .06; tg = nz(g_ - nz(r_) * (g_ @ nz(r_)) + o * (.95 * ss(C[1] + .02, C[1] + .10, x[1]) if mae else .10)) if if_ else nz(V(o[0] * .10 + .10 * sin(i * .5 + ph), -1, o[2] * .10 + .05 * cos(i * .4 + ph) - (.10 if o[2] < .3 and not mae else -.06))); x = x + tg * L / k
            if if_:
                q0, n0 = tr.find_nearest(x.tolist())[:2]; q0, n0 = V(*q0), V(*n0); n0 = n0 if n0 @ (q0 - C) > 0 else -n0; x = q0 + n0 * lf * min(1, .3 + i * .15) if np.linalg.norm(x - q0) < .03 else x
            else: rr = np.hypot(x[0] / 1.45, x[2] + .01); m = .118 + .05 * ss(1.55, 1.44, x[1]); x = x if rr > m or x[1] > 1.56 else V(x[0] * m / rr, x[1], (x[2] + .01) * m / rr - .01)
            if x[1] < 1.56: m9 = .150 if mae else .120; x[0] = clip(x[0], -m9, m9)
            P.append(x)
        P = np.array(P); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; s = np.linspace(0, 1, len(P)); T_ = nz(np.gradient(P, axis=0)); N = nz(P - C * [1, 0, 1] - V(0, 1, 0) * P[:, 1:2]); X_ = nz(np.cross(T_, N)); wd = w0 * (np.minimum(1, s * 8 + .3) * (1 - s ** 3 * .92)); u = np.linspace(-1, 1, 5); Q = P[:, None] + X_[:, None] * (u[None, :, None] * wd[:, None, None]) + N[:, None] * (.30 * (1 - u ** 2)[None, :, None] * wd[:, None, None]); Ug = np.stack([np.broadcast_to(u * w0 + seed * .37, Q.shape[:2]), np.broadcast_to(s[:, None] * L, Q.shape[:2])], -1).reshape(-1, 2)
        def wh(R): k1 = ss(1.62, 1.52, R[:, 1:2]); k2 = ss(1.46, 1.16, R[:, 1:2]) * .55; bk = (R[:, 2:3] < .03) * 1.; return bone(head=1) * (1 - k1) + (bone(chest=1) * (1 - k2) + (bone(yu18=1) * bk + bone(yu19=1) * (1 - bk)) * k2) * k1
        K.add(grid(Q), HADA, wh, aw=2, ao=.42, U=Ug, kage=int(seed % 3 == 0))
    trf = BVHTree.FromPolygons(hv.tolist(), tri(q).tolist())
    def maegami(x0, ye, w0, seed):  # 濡れた前髪：頭頂から額を越えて真っすぐ落ち、目の前に垂れる。顔の丸みには沿わない
        r9 = np.random.default_rng(seed); ye = (M @ V(x0, ye + .008, .09) + t)[1]; a0 = x0 / .085; P = []; zm = -1.; lf = .0045 + .009 * r9.random(); ph = r9.uniform(0, 6)
        for h9 in np.linspace(r9.uniform(1.15, 1.45), .42, 12): d = V(sin(a0 * (1.0 - .25 * h9)) * cos(h9), sin(h9), cos(a0 * (1. - .25 * h9)) * cos(h9)); q0 = trf.ray_cast((C + d * .3).tolist(), (-d).tolist(), .3)[0]; q0 = V(*q0) if q0 is not None else C + d * .11; P.append(q0 + d * lf)
        x1, y1, zm = P[-1]
        for y in np.linspace(y1 - .008, ye, 15): u = (y1 - y) / max(y1 - ye, .01); x = x1 + (x0 * .72 - x1) * u * .8 + .0025 * sin(u * 5 + ph); hh = trf.ray_cast([x, y, .4], [0, 0, -1], .5)[0]; zs = hh[2] if hh is not None else -1; zm = max(zm - .0008, zs + lf * .8); P.append(V(x, y, zm))
        P = np.array(P); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; s = np.linspace(0, 1, len(P)); T_ = nz(np.gradient(P, axis=0)); N = nz(P - C * [1, 0, 1] - V(0, 1, 0) * P[:, 1:2]); X_ = nz(np.cross(T_, N)); wd = w0 * np.minimum(1, s * 6 + .3) * (1 - s ** 2.2 * .94); u = np.linspace(-1, 1, 3); Q = P[:, None] + X_[:, None] * (u[None, :, None] * wd[:, None, None]) + N[:, None] * (.35 * (1 - u ** 2)[None, :, None] * wd[:, None, None]); K.add(grid(Q), HADA, bone(head=1), aw=2, U=np.stack([np.broadcast_to(u * w0 + seed * .37, Q.shape[:2]), np.broadcast_to(s[:, None] * .2, Q.shape[:2])], -1).reshape(-1, 2), kage=int(seed % 4 == 0), mamoru=1)
    for i in range(34): c9 = [-.070, -.063, -.055, -.014, -.006, .002][i % 6]; maegami(c9 + rg.normal(0, .0045), 1.556 - .020 * [1.8, .9, .3, 1.6, .5, 1.0][i % 6] + rg.normal(0, .006), rg.uniform(.0022, .0052), 200 + i)
    for i in range(46): a = PI + rg.uniform(-2.05, 2.05); fusa(a, rg.uniform(.15, 1.35), rg.uniform(.42, .74), rg.uniform(.010, .020), 100 + i)
    for i in range(34): sg = [-1, 1][i % 2]; fusa(sg * rg.uniform(.05, 1.2), rg.uniform(1.02, 1.50), rg.uniform(.34, .66), rg.uniform(.006, .014), 200 + i, mae=1)
    # 衣：上は体に沿い、袖は前腕で裂ける。胸元は開く
    sv = smooth(v, q, 40); sn = nz(smooth(vnorm(sv, tri(q)), q, 6)); tr9 = g('chest', 'spine', 'hips', 'clavL', 'clavR', 'thighL', 'thighR'); ub = al + ar; fc = np.minimum.reduce([(tr9 + ub - .5) * .1, sv[:, 1] - .935, (.30 - hd) * .1, np.where(sv[:, 2] > 0, np.abs(sv[:, 0] + .004) - .058 * ss(1.22, 1.46, sv[:, 1]), .1), (.1 - g('handL', 'handR')) * .1])
    for n in 'LR': fc = np.where(g('fore' + n, 'hand' + n) > .4, np.minimum(fc, (.52 + .16 * noise(v, 22., 7) + .08 * noise(v, 60., 8) - ude(n)) * .26), fc)
    kt = ridge(sv[:, 1] * 15 + 1.2 * np.abs(sv[:, 0]) * 8 + .9 * noise(sv, 7., 11), .6); kd = ridge(np.arctan2(sv[:, 0], sv[:, 2]) * 7 + noise(sv, 6., 12), .6); wst = np.exp(-((sv[:, 1] - 1.05) / .10) ** 2); of = .012 + .012 * kt * (.35 + ub) + .010 * kd * (1 - ub) * (.4 + wst) + .010 * ub * ss(-.4, .4, np.maximum(ude('L') * (al > .4), ude('R') * (ar > .4))) + .0015 * noise(sv, 60., 13); x, q2, _, G2 = cut_iso(sv + sn * of[:, None], q, fc, G); x, q2, G2 = hemmed(x, q2, G2, t=.004, lip=.010, r=.0015); K.gen((x, tri(q2)), 15000, NUNO, G2, az=90, wear=40)
    # 腰の縄と、裾：裂けた長い衣。揺れの骨
    an = np.arange(96) / 96 * 2 * PI
    def suso(a, V9, of=0.): y = 1.030 - .82 * V9; P0 = np.stack([sin(a), y * 1.4, cos(a)], -1); f1 = ridge(a * 15 / (2 * PI) + (.35 * noise(P0, 2.2, 21) + .2 * noise(P0, 5., 22)) * (1 + V9), .6); r = .146 + .13 * V9 ** .8 + (.006 + .040 * V9) * (f1 - .4) + .016 * V9 * ridge(a * 34 / (2 * PI) + noise(P0, 4., 23), .7) + .002 * noise(P0, 22., 24) + of; return np.stack([sin(a) * r * 1.12, y, cos(a) * r * .92 - .008], -1)
    A, V9 = np.meshgrid(np.arange(300) / 300 * 2 * PI, np.linspace(0, 1, 110)); P = suso(A, V9); pp, ii = grid(P, wrap=True); vv = V9.ravel(); aa = A.ravel(); P0 = np.stack([sin(aa) * 3, 0 * aa, cos(aa) * 3], 1); lim = .80 + .16 * noise(P0, 1.5, 31) + .10 * noise(P0, 5., 32) + .05 * noise(P0, 16., 33); sl = np.abs(noise(np.stack([sin(aa) * 4, vv * .4, cos(aa) * 4], 1), 1.8, 35)); keep = (vv < lim) & ~((sl < .022) & (vv > .45)); K9 = keep[ii].all(1); u, inv = np.unique(ii[K9], return_inverse=True); K.gen((pp[u], inv.reshape(-1, 3)), 15000, NUNO, wYu, az=90, wear=70)
    for y, r in ((1.010, .0095), (.993, .0095), (.976, .0085)): K.add(tube(suso(an, 0 * an, .012) * [1, 0, 1] + np.stack([0 * an, y + .006 * sin(an * 2), 0 * an], 1), r, 6, closed=True), 3, bone(hips=1))
    for x0, L0 in ((.035, .34), (.052, .27)): s = np.linspace(0, 1, 14); K.add(tube(np.stack([x0 + .012 * s, 1.0 - L0 * s, .158 + .055 * s], 1), np.r_[np.full(12, .0075), .012, .004], 6), 3, wYu)
    # 左の肩に残った殻：割れた石の衣と、垂れた金の縁
    for lo, hi, of, sd, cap in ((-.10, .62, .030, 41, 5200), (.35, 1.25, .024, 47, 2600)):
        e = nz(J['foreL'] - J['armL']); tt = ((v - J['armL']) @ e) / np.linalg.norm(J['foreL'] - J['armL']); fc = np.minimum.reduce([(g('armL', 'clavL', 'chest') - .8) * .1, (al + g('clavL') - .28) * .1, (tt - lo - .10 * noise(v, 18., sd)) * .25, (hi + .16 * noise(v, 16., sd + 1) - tt) * .25, v[:, 0] - .070, sv[:, 1] - 1.18]); h9 = ridge(tt * 1.5 + 1.1 * noise(sv, 4., sd + 3) + 3 * sv[:, 1], .6); x, q2, _, G2 = cut_iso(sv + sn * (of + .012 * h9 + .003 * noise(sv, 50., sd + 4))[:, None], q, fc, G); x, q2, G2 = hemmed(x, q2, G2, t=.013, lip=.004, r=.0025); K.gen((x, tri(q2)), cap, ISHI, G2, aw=2)
    # 顔の石の半分に、まだ一本だけ、溺れた者の手が掛かっている。腕は折れて、背へ垂れる
    hp, hi = te('L', [(.42, .50, .32), (.40, .52, .34), (.44, .56, .36), (.50, .62, .42)], hiraki=.45, oya=(-.1, .35, .2), ude=.05, tekubi=-.45); Y = nz(V(-.62, .06, .78)); Z = nz(V(.80, .10, .58)); Z = nz(Z - Y * (Z @ Y)); X = np.cross(Y, Z); q9 = (hp * 1.12) @ np.stack([X, Y, Z], 0) + V(.112, 1.566, .010) + Z * .030 + V(.006, 0, .012); yb = clip((-hp[:, 1] - .01) / .16, 0, 1.3)[:, None]; q9 = q9 + V(.01, -.05, -.02) * yb ** 1.8; q9 = q9 @ M.T + t; K.add(karu(q9, tri(hi), 3200), HADA, bone(head=1), aw=0)
    pv = V(0, 1.475, -.004); 
    for d in K.L:   # 俯く：顎を胸へ。重みと同じ割合で、首からなだらかに
        P = d['P']; hw = d['W'][:, BN.index('head')] if np.ndim(d['W']) == 2 else np.full(len(P), d['W'][BN.index('head')]); k = np.maximum(ss(1.43, 1.56, P[:, 1]) * (np.hypot(P[:, 0], P[:, 2]) < .20), hw) * (P[:, 1] > 1.40); Q = P.copy()
        for a9 in range(4): c9, s9 = cos(0.24 / 4 * k), sin(0.24 / 4 * k); y, z = Q[:, 1] - pv[1], Q[:, 2] - pv[2]; Q[:, 1] = pv[1] + y * c9 - z * s9; Q[:, 2] = pv[2] + y * s9 + z * c9
        d['P'] = Q
    return K
if __name__ == '__main__':
    K = make(); K.yosan(108000, 90); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; d = K.out('tk_hito', dict(yu=1, hide=[]), rays=30, far=.16); m and miru(d, m, eval(os.environ.get('V9', '[((0,.95,0),.35,.02,3.4),((0,.95,0),3.4,.1,3.4),((0,1.68,.05),.15,-.02,.75)]')), W=560, HH=760)
