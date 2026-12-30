# 神の殻から出る人（docs/98 §12）：見ていて、投げなかった人。俯いて、濡れた前髪の影で目は見えない。胸には投げなかった縄の束。左の手首も縄に絡んで伸ばせない。右の目から涙
#  python3 hito.py [-m 画の頭]　→ assets/kami/yo/tk_hito.*
from nu import *
from geo import smooth, hemmed, cut_iso
ISHI, KIN, KURO, HADA, NUNO = 51, 52, 53, 54, 4
CH9, SP9 = bone(chest=1), bone(chest=.4, spine=.6); rg = np.random.default_rng(5); ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k; J_ = lambda n: BN.index(n)
def make():
    K = Kata(); b = tatsu(grip=(.0142, .030), slim=.50); v, q, G, T, J = b['v'], b['q'], b['G'], b['T'], b['J']; g = lambda *n: G[:, [J_(x) for x in n]].sum(1); M, t = T['head']
    # 頭：下地を彫り直してから、姿勢へ写す
    hd = g('head') + g('neck'); p = face.sculpt(b['v0'], q, dict(gaunt=.70, brow=.25, droop=.75, worry=1.5, bag=.75, neck=1.0, nose=-.20, age=.32, open=.0065, scale=dict(jaw=-.06, cheek=.03))); w = ss(.35, .9, g('head'))[:, None]; v = v * (1 - w) + (p @ M.T + t) * w; al = g('armL', 'foreL', 'handL'); ar = g('armR', 'foreR', 'handR')
    ude = lambda n: clip(((v - J['fore' + n]) @ nz(J['hand' + n] - J['fore' + n])) / .268, -1, 2)
    def hada(mk, n, **k): qq, p, W = kiru(q, mk, v, G); K.gen((p, tri(qq)), n, HADA, W, aw=3, **k)
    hada((hd > .5) & (v[:, 2] > -.02) & (np.abs(v[:, 0]) < .082) & (v[:, 1] > 1.52), 11000); hada((hd > .25) & (v[:, 1] < 1.56) & (v[:, 1] > 1.40) & (np.abs(v[:, 0]) < .17), 2600); hada((g('chest', 'clavL', 'clavR') > .4) & (v[:, 1] > 1.18) & (v[:, 2] > 0) & (np.abs(v[:, 0]) < .13) & (v[:, 1] < 1.52), 1500)
    for n in 'LR': hada((g('fore' + n, 'hand' + n) > .6) & (ude(n) > .30), 6200); hada((g('thigh' + n, 'shin' + n, 'foot' + n, 'toe' + n) > .6) & (v[:, 1] < .66), 4600)
    # 目：白目と、暗い瞳
    for nm, s in (('eyeR', -1), ('eyeL', 1)):
        e = np.load(base.C + nm + '.npz'); b0 = np.load(base.C + 'body0.npz')['v']; c0 = (b0[:, 0].min() + b0[:, 0].max()) / 2; ev = e['v'].astype(float) - [c0, 0, 0]; c = ev.mean(0); W = bone(head=1); K.add(((ev) @ M.T + t, tri(e['q'])), 35, W); r = np.linalg.norm(ev - c, axis=1).max(); d = nz(V(.04, -.03, 1)); x = nz(np.cross(V(0, 1, 0), d)); y = np.cross(d, x); an = np.arange(16) / 16 * 2 * PI; R = [np.array([c + (d * cos(h) + (x * cos(a) + y * sin(a)) * sin(h)) * (r + .0003) for a in an]) for h in (.02, .13, .235, .235, .40, .56)]; [K.add((lambda P, I: (P @ M.T + t, I))(*grid(np.stack(R[a:b]), wrap=True, flip=True)), m, W, wear=60) for a, b, m in ((0, 3, 29), (3, 6, 52))]
    tb = BVHTree.FromPolygons(hv9.tolist(), tri(q).tolist()) if (hv9 := p @ M.T + t) is not None else None; L = []   # 右の目から顎へ、一筋の涙
    for y in np.linspace(1.560, 1.468, 18): c = M @ V(-.026 - .010 * sin((1.56 - y) * 26) - .10 * max(0, 1.52 - y), y, .0) + t; h9 = tb.ray_cast((c + V(0, 0, .4)).tolist(), [0, 0, -1], .5)[0]; h9 is not None and L.append(V(*h9) + V(0, 0, .0002))
    K.add(tube(L, np.r_[np.linspace(.0008, .0011, len(L) - 2), .0019, .0008], 6, up=(1, 0, 0)), 22, bone(head=1), wear=0, ao=1., aw=2)
    # 髪：濡れて束になった前髪が、両の目を隠す
    hv, hq = p @ M.T + t, q; mk = (g('head') > .8) & ((p[:, 1] > 1.633 + .010 * noise(p, 45., 71) - .012 * ss(.02, .06, np.abs(p[:, 0]))) | (p[:, 2] < .025)) & (p[:, 1] > 1.50) & ~((np.abs(p[:, 0]) > .070) & (p[:, 1] < 1.60)); qq, sp = kiru(q, mk, hv); n = vnorm(sp, tri(qq)); cq, ci = karu(sp + n * .0022, tri(qq), 2600); K.add((cq, ci), HADA, bone(head=1), aw=2, ao=.42, U=np.stack([np.arctan2(cq[:, 0], cq[:, 2] - .02) * .11, cq[:, 1]], 1))
    from scipy.spatial import cKDTree; tr = BVHTree.FromPolygons(hv.tolist(), tri(kiru(q, hd > .4)[0]).tolist()) if 0 else BVHTree.FromPolygons(sp.tolist(), tri(qq).tolist()); C = M @ V(0, 1.60, .005) + t
    def fusa(a, h, L, w0, seed, mae=0):  # 髪の房：頭の丸みに沿って落ち、肩から背へ
        d = V(sin(a) * cos(h), sin(h), cos(a) * cos(h)); h0 = tr.ray_cast((C + d * .3).tolist(), (-d).tolist(), .3)[0]; p0 = (V(*h0) if h0 is not None else C + d * .11) + d * .005; P = [p0]; lf = .006 + .010 * np.random.default_rng(seed).random(); o = nz(V(sin(a), 0, cos(a))); k = 26; r9 = np.random.default_rng(seed); ph = r9.uniform(0, 6); o = nz(V(np.sign(sin(a)), 0, .02 + .12 * abs(cos(a)))) if mae == 1 else o
        for i in range(k):
            x = P[-1]; g_ = V(0, -1, 0); r_ = x - C; if_ = x[1] > C[1] - .06; tg = nz(g_ - nz(r_) * (g_ @ nz(r_)) + o * (.95 * ss(C[1] + .02, C[1] + .10, x[1]) if mae == 1 else .35 if mae else .10)) if if_ else nz(V(o[0] * .10 + .10 * sin(i * .5 + ph), -1, o[2] * .10 + .05 * cos(i * .4 + ph) - (.10 if o[2] < .3 and not mae else -.06))); x = x + tg * L / k
            if if_:
                q0, n0 = tr.find_nearest(x.tolist())[:2]; q0, n0 = V(*q0), V(*n0); n0 = n0 if n0 @ (q0 - C) > 0 else -n0; x = q0 + n0 * lf * min(1, .3 + i * .15) if np.linalg.norm(x - q0) < .03 else x
            else: rr = np.hypot(x[0] / 1.45, x[2] + .01); m = .118 + .05 * ss(1.55, 1.44, x[1]); x = x if rr > m or x[1] > 1.56 else V(x[0] * m / rr, x[1], (x[2] + .01) * m / rr - .01)
            if x[1] < 1.56: m9 = .150 if mae else .120; x[0] = clip(x[0], -m9, m9)
            P.append(x)
        P = np.array(P); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; s = np.linspace(0, 1, len(P)); T_ = nz(np.gradient(P, axis=0)); N = nz(P - C * [1, 0, 1] - V(0, 1, 0) * P[:, 1:2]); X_ = nz(np.cross(T_, N)); wd = w0 * (np.minimum(1, s * 8 + .3) * (1 - s ** 3 * .92)); u = np.linspace(-1, 1, 3); Q = P[:, None] + X_[:, None] * (u[None, :, None] * wd[:, None, None]) + N[:, None] * (.30 * (1 - u ** 2)[None, :, None] * wd[:, None, None]); Ug = np.stack([np.broadcast_to(u * w0 + seed * .37, Q.shape[:2]), np.broadcast_to(s[:, None] * L, Q.shape[:2])], -1).reshape(-1, 2)
        def wh(R): k1 = ss(1.62, 1.52, R[:, 1:2]); k2 = ss(1.46, 1.16, R[:, 1:2]) * .55; bk = (R[:, 2:3] < .03) * 1.; return bone(head=1) * (1 - k1) + (bone(chest=1) * (1 - k2) + (bone(yu18=1) * bk + bone(yu19=1) * (1 - bk)) * k2) * k1
        K.add(grid(Q), HADA, wh, aw=2, U=Ug, kage=int(seed % 4 == 0), mamoru=1)
    for i in range(120): a = PI + rg.uniform(-2.2, 2.2); fusa(a, rg.uniform(.10, 1.45), rg.uniform(.07, .20), rg.uniform(.0026, .0062), 100 + i)
    trf = BVHTree.FromPolygons(hv.tolist(), tri(q).tolist())
    def maegami(x0, ye, w0, seed):  # 濡れた前髪：頭頂から額を越えて真っすぐ落ち、目の前に垂れる。顔の丸みには沿わない
        r9 = np.random.default_rng(seed); ye = (M @ V(x0, ye + .008, .09) + t)[1]; a0 = x0 / .085; P = []; zm = -1.; lf = .0045 + .009 * r9.random(); ph = r9.uniform(0, 6)
        for h9 in np.linspace(r9.uniform(1.15, 1.45), .42, 12): d = V(sin(a0 * (1.0 - .25 * h9)) * cos(h9), sin(h9), cos(a0 * (1. - .25 * h9)) * cos(h9)); q0 = trf.ray_cast((C + d * .3).tolist(), (-d).tolist(), .3)[0]; q0 = V(*q0) if q0 is not None else C + d * .11; P.append(q0 + d * lf)
        x1, y1, zm = P[-1]
        for y in np.linspace(y1 - .008, ye, 15): u = (y1 - y) / max(y1 - ye, .01); x = x1 + (x0 * .72 - x1) * u * .8 + .0025 * sin(u * 5 + ph); hh = trf.ray_cast([x, y, .4], [0, 0, -1], .5)[0]; zs = hh[2] if hh is not None else -1; zm = max(zm - .0008, zs + lf * .8); P.append(V(x, y, zm))
        P = np.array(P); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; s = np.linspace(0, 1, len(P)); T_ = nz(np.gradient(P, axis=0)); N = nz(P - C * [1, 0, 1] - V(0, 1, 0) * P[:, 1:2]); X_ = nz(np.cross(T_, N)); wd = w0 * np.minimum(1, s * 6 + .3) * (1 - s ** 2.2 * .94); u = np.linspace(-1, 1, 3); Q = P[:, None] + X_[:, None] * (u[None, :, None] * wd[:, None, None]) + N[:, None] * (.35 * (1 - u ** 2)[None, :, None] * wd[:, None, None]); K.add(grid(Q), HADA, bone(head=1), aw=2, U=np.stack([np.broadcast_to(u * w0 + seed * .37, Q.shape[:2]), np.broadcast_to(s[:, None] * .2, Q.shape[:2])], -1).reshape(-1, 2), kage=int(seed % 4 == 0), mamoru=1)
    for i in range(105): c9 = [-.055, -.036, -.019, -.004, .013, .030, .050, .066][i % 8]; maegami(c9 + rg.normal(0, .0045), 1.556 - .020 * [0, .9, .2, 1.6, .4, 1.1, -.3, .6][i % 8] + rg.normal(0, .006), rg.uniform(.0022, .0052), 200 + i)
    for i in range(46): sg = [-1, 1][i % 2]; fusa(sg * rg.uniform(.9, 1.7), rg.uniform(.6, 1.35), rg.uniform(.20, .32), rg.uniform(.0022, .0052), 400 + i, mae=2)
    # 衣：上は体に沿い、袖は前腕で裂ける。胸元は開く
    sv = smooth(v, q, 40); sn = nz(smooth(vnorm(sv, tri(q)), q, 6)); tr9 = g('chest', 'spine', 'hips', 'clavL', 'clavR', 'thighL', 'thighR'); ub = al + ar; fc = np.minimum.reduce([(tr9 + ub - .5) * .1, sv[:, 1] - .935, (.30 - hd) * .1, np.where(sv[:, 2] > 0, np.abs(sv[:, 0] + .004) - .020 * ss(1.40, 1.50, sv[:, 1]), .1), (.1 - g('handL', 'handR')) * .1])
    for n in 'LR': fc = np.where(g('fore' + n, 'hand' + n) > .4, np.minimum(fc, (.52 + .16 * noise(v, 22., 7) + .08 * noise(v, 60., 8) - ude(n)) * .26), fc)
    kt = ridge(sv[:, 1] * 15 + 1.2 * np.abs(sv[:, 0]) * 8 + .9 * noise(sv, 7., 11), .6); kd = ridge(np.arctan2(sv[:, 0], sv[:, 2]) * 7 + noise(sv, 6., 12), .6); wst = np.exp(-((sv[:, 1] - 1.05) / .10) ** 2); of = .012 + .012 * kt * (.35 + ub) + .010 * kd * (1 - ub) * (.4 + wst) + .010 * ub * ss(-.4, .4, np.maximum(ude('L') * (al > .4), ude('R') * (ar > .4))) + .0015 * noise(sv, 60., 13); x, q2, _, G2 = cut_iso(sv + sn * of[:, None], q, fc, G); x, q2, G2 = hemmed(x, q2, G2, t=.004, lip=.010, r=.0015); K.gen((x, tri(q2)), 15000, NUNO, G2, az=90, wear=40)
    ti = np.minimum(v[:, 1] - (.26 + .05 * noise(v, 14., 81) + .03 * noise(v, 45., 82) + .10 * (v[:, 0] > 0)), .1); x, q2, _, G2 = cut_iso(sv + sn * (.012 + .012 * ridge(sv[:, 1] * 12 + 5 * sv[:, 0] + noise(sv, 6., 83), .6))[:, None], q, np.minimum.reduce([ti, 1.0 - sv[:, 1], (g('thighL', 'thighR', 'shinL', 'shinR', 'hips') - .5) * .1]), G); x, q2, G2 = hemmed(x, q2, G2, t=.004, lip=.008, r=.0015); K.gen((x, tri(q2)), 5200, NUNO, G2, az=30, wear=40)   # 裂けた下衣
    # 腰の縄と、裾：裂けた長い衣。揺れの骨
    an = np.arange(96) / 96 * 2 * PI
    def suso(a, V9, of=0.): y = 1.030 - .50 * V9; P0 = np.stack([sin(a), y * 1.4, cos(a)], -1); f1 = ridge(a * 15 / (2 * PI) + (.35 * noise(P0, 2.2, 21) + .2 * noise(P0, 5., 22)) * (1 + V9), .6); r = .146 + .13 * V9 ** .8 + (.006 + .040 * V9) * (f1 - .4) + .016 * V9 * ridge(a * 34 / (2 * PI) + noise(P0, 4., 23), .7) + .002 * noise(P0, 22., 24) + of; return np.stack([sin(a) * r * 1.12, y, cos(a) * r * .92 - .008], -1)
    A, V9 = np.meshgrid(np.arange(300) / 300 * 2 * PI, np.linspace(0, 1, 110)); P = suso(A, V9); pp, ii = grid(P, wrap=True); vv = V9.ravel(); aa = A.ravel(); P0 = np.stack([sin(aa) * 3, 0 * aa, cos(aa) * 3], 1); lim = .72 + .26 * noise(P0, 1.5, 31) + .10 * noise(P0, 5., 32) + .05 * noise(P0, 16., 33); sl = np.abs(noise(np.stack([sin(aa) * 4, vv * .4, cos(aa) * 4], 1), 1.8, 35)); keep = (vv < lim) & ~((sl < .022) & (vv > .45)); K9 = keep[ii].all(1); u, inv = np.unique(ii[K9], return_inverse=True); K.gen((pp[u], inv.reshape(-1, 3)), 15000, NUNO, wYu, az=90, wear=70)
    for y, r in ((1.010, .0095), (.993, .0095), (.976, .0085)): K.add(tube(suso(an, 0 * an, .012) * [1, 0, 1] + np.stack([0 * an, y + .006 * sin(an * 2), 0 * an], 1), r, 6, closed=True), 3, bone(hips=1))
    for x0, L0 in ((.035, .34), (.052, .27)): s = np.linspace(0, 1, 14); K.add(tube(np.stack([x0 + .012 * s, 1.0 - L0 * s, .158 + .055 * s], 1), np.r_[np.full(12, .0075), .012, .004], 6), 3, wYu)
    # 肩から斜めに掛けた、投げなかった縄の束。端に木の浮き。左の手首まで絡んで、伸ばせない
    bt = BVHTree.FromPolygons(np.concatenate([d['P'] for d in K.L[-6:]] + [v]).tolist(), np.concatenate([d['I'] + o for d, o in zip(K.L[-6:], np.r_[0, np.cumsum([len(d['P']) for d in K.L[-6:]])[:-1]])] + [tri(q) + sum(len(d['P']) for d in K.L[-6:])]).tolist()); ax9 = nz(V(.62, .78, .02)); X9 = nz(np.cross(ax9, V(0, 0, 1))); Y9 = np.cross(ax9, X9)
    def nawa(C, r, m, W): C = np.asarray(C); T9 = nz(np.gradient(C, axis=0)); a_ = nz(np.cross(T9, V(.13, .3, .95))); b_ = np.cross(T9, a_); h_ = np.linspace(0, m, len(C)); [K.add(tube(C + a_ * (cos(h_ + j * 2.094) * r)[:, None] + b_ * (sin(h_ + j * 2.094) * r)[:, None], r * 1.06, 5), 3, W, az=60) for j in range(3)]
    for k9 in range(5):
        o9 = V(.0, 1.235 + .016 * k9, -.005 - .008 * k9); C9 = []
        for x9 in np.linspace(0, 2 * PI, 90): d9 = X9 * cos(x9) + Y9 * sin(x9); h9 = bt.ray_cast((o9 + d9 * .6).tolist(), (-d9).tolist(), .6)[0]; C9.append(V(*h9) + d9 * (.010 + .012 * (k9 % 2)) if h9 is not None else o9 + d9 * .2)
        C9 = np.array(C9); C9[1:-1] = (C9[:-2] + 2 * C9[1:-1] + C9[2:]) / 4; nawa(C9, .0062, 150, lambda R: (lambda z: SP9 * (1 - z) + CH9 * z)(ss(1.10, 1.25, R[:, 1:2])))
    F9, H9_ = J['foreL'], J['handL']; e9 = nz(H9_ - F9); a_ = nz(np.cross(e9, V(0, 0, 1))); b_ = np.cross(e9, a_); s9_ = np.linspace(0, 1, 110); nawa(F9 + e9 * (.10 + .175 * s9_)[:, None] + (a_ * cos(s9_ * 44)[:, None] + b_ * sin(s9_ * 44)[:, None]) * (.046 - .010 * s9_)[:, None], .0046, 240, bone(foreL=1))
    s9_ = np.linspace(0, 1, 60)[:, None]; p0_, p1_ = F9 + e9 * .27 + V(0, -.03, 0), V(.185, 1.04, .10); nawa(p0_ * (1 - s9_) + p1_ * s9_ + V(0, -.16, .03) * sin(PI * s9_), .0052, 90, lambda R: (lambda z: bone(foreL=1) * z + bone(hips=1) * (1 - z))(ss(.22, .42, R[:, :1])))
    cu = V(-.205, .860, .045); du = nz(V(-.10, -1, .05)); yy9 = np.array([-1, -.94, -.6, 0, .6, .94, 1.]); K.add(tube(cu + du * (yy9 * .085)[:, None], np.array([.008, .030, .043, .047, .043, .030, .008]), 14), 64, wYu, wear=90); [K.add(tube(cu + du * (z9 * .085) + (nz(np.cross(du, V(0, 0, 1))) * cos(h9)[:, None] + np.cross(du, nz(np.cross(du, V(0, 0, 1)))) * sin(h9)[:, None]) * .047, .0052, 5, closed=True, up=du), 55, wYu) for z9 in (-.45, .45) for h9 in (np.arange(18) / 18 * 2 * PI,)]; nawa(np.stack([np.linspace(-.17, cu[0] + .008, 14), np.linspace(1.03, cu[1] + .08, 14), np.linspace(.07, cu[2], 14)], 1), .0050, 26, wYu)
    pv = V(0, 1.475, -.004); 
    for d in K.L:   # 俯く：顎を胸へ。重みと同じ割合で、首からなだらかに
        P = d['P']; hw = d['W'][:, BN.index('head')] if np.ndim(d['W']) == 2 else np.full(len(P), d['W'][BN.index('head')]); k = np.maximum(ss(1.43, 1.56, P[:, 1]) * (np.hypot(P[:, 0], P[:, 2]) < .20), hw) * (P[:, 1] > 1.40); Q = P.copy()
        for a9 in range(4): c9, s9 = cos(.60 / 4 * k), sin(.60 / 4 * k); y, z = Q[:, 1] - pv[1], Q[:, 2] - pv[2]; Q[:, 1] = pv[1] + y * c9 - z * s9; Q[:, 2] = pv[2] + y * s9 + z * c9
        d['P'] = Q
    return K
if __name__ == '__main__':
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; K.yosan(108000, 90); d = K.out('tk_hito', dict(yu=1, hide=[]), rays=30, far=.16); m and miru(d, m, eval(os.environ.get('V9', '[((0,.95,0),.35,.02,3.4),((0,.95,0),3.4,.1,3.4),((0,1.68,.05),.15,-.02,.75)]')), W=560, HH=760)
