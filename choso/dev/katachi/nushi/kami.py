# 都の神「見殺しの神」（docs/98 §14）：見ていて、助けなかった神。溺れた者たちの手が、後ろから伸びて、その顔を塞いでいる。指の間から、濡れた片目だけがこちらを見る（大技の前と崩れた時に光る。js/tenkuu/kami_nushi.js の meHikaru）
#  背には、沈んだ小舟の殻が、舳先を上にして立つ。手はその中から伸びる。体は濡れた暗い緞帳。前の裾が縦に裂け、中の暗がりから、腕の束が床を掴んで体を運ぶ。右の肩から、投げなかった縄の束を床へ引きずる。光輪・頭巾・金は使わない
#  python3 kami.py [-m 画の頭]　→ assets/kami/yo/tk_kami.*
from nu import *
HADA9, KIN, KURO, NUNO, NAWA, HIK, IWA, FUNE = 54, 52, 53, 56, 3, 18, 29, 69   # 溺れた者の死んだ肌（aw 0）、燻した銀、奥の闇、濡れた緞帳、縄、目の光、神の黒い石
rg = np.random.default_rng(7)
ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k          # 丸い山と、鋭い谷
def omega(a): return (a + PI) % (2 * PI) - PI
# ---- 衣：腰から裾へ。太い管の襞が、下で二つに分かれる ----
Y0, Y1 = 1.02, .012
def koromo(a, v, of=0.):
    a, v = np.broadcast_arrays(np.asarray(a, float), np.asarray(v, float)); y = Y0 + (Y1 - Y0) * v; ush = clip(-cos(a), 0, 1) ** 1.5; mae = clip(cos(a), 0, 1)
    r = .198 + .235 * v ** .95 + .115 * v ** 5 + ush * (.05 * v + .24 * v ** 4); P0 = np.stack([sin(a), y * 1.3, cos(a)], -1)
    dr = .22 * noise(P0, 1.7, 3) + .10 * noise(P0, 4., 5); n = 17; t = a * n / (2 * PI) + dr * (1 + 1.6 * v); k0 = np.floor(t); h = np.mod(sin(k0 * 12.99) * 43758.5, 1); f1 = ridge(t, .55) * (.55 + .6 * h); f2 = ridge(2 * t + .25 + .3 * noise(P0, 3., 9), .6) * ss(.30, .75, v)
    d = (.012 + .072 * v ** .8) * (f1 - .5) + .020 * f2 * v; d = d + .0045 * noise(P0, 14., 11) * v + .0016 * noise(P0, 45., 12)
    hz = .035 * np.exp(-((v - .30) / .16) ** 2) * mae ** 3; r = r + d + hz + of; return np.stack([sin(a) * r * 1.04, y + .010 * f1 * (v > .97), cos(a) * r - .012], -1)
def uchi9(f, A, Vv, of):  # 襞のいちばん浅い所より内側を通る裏
    c = V(0, 0, -.012); Q = np.stack([f(A + q, Vv) - c for q in np.linspace(-.20, .20, 9)]); R = np.hypot(Q[..., 0], Q[..., 2]).min(0) - of; q0 = f(A, Vv) - c; return q0 * [[[1, 0, 1]]] / np.hypot(q0[..., 0], q0[..., 2])[..., None] * R[..., None] + q0 * [[[0, 1, 0]]] + c
def sake9(v): return .012 + .60 * ss(.16, .80, v) ** 1.15 + .05 * noise(np.stack([np.asarray(v, float) * 4, 0 * np.asarray(v, float), 0 * np.asarray(v, float)], -1), 1.7, 6)   # 前の裂け目の半分の角度
def wK(P): k = clip((.92 - P[:, 1:2]) / .5, 0, 1) * .42; L = clip(.5 + P[:, :1] / .3, 0, 1); return bone(hips=1) * (1 - k) + (bone(thighL=1) * L + bone(thighR=1) * (1 - L)) * k
# ---- 肩から腰までの掛け布：胸は、肩から肩へ垂れる弓の襞。脇と背は縦 ----
def mantoP(a, v, of=0.):
    a, v = np.broadcast_arrays(np.asarray(a, float), np.asarray(v, float)); c, s = cos(a), sin(a); ush = clip(-c, 0, 1)
    rx = np.interp(v, [0, .10, .24, .40, .70, 1], [.118, .205, .350, .415, .480, .560]); rz = np.interp(v, [0, .10, .24, .40, .70, 1], [.120, .150, .200, .245, .300, .355]); y = np.interp(v, [0, .10, .24, .40, .70, 1], [1.592, 1.562, 1.512, 1.410, 1.165, .955]) - .60 * ush ** 1.3 * v ** 1.6 - .16 * np.exp(-(s / .30) ** 2) * (c > 0) * v ** 2 + .03 * np.abs(s) ** 3 * v ** 2
    x0 = s * rx; P0 = np.stack([s, y * 1.5, c], -1); fm = np.exp(-(x0 / .27) ** 4) * ss(.05, .5, c); t = ((1.60 - y + .52 * np.abs(x0 / .34) ** 1.5) / .125) ** 1.12 + .55 * noise(P0, 1.5, 21) + .16 * noise(P0, 4.5, 22); tk = np.floor(t); hk = np.mod(sin(tk * 78.2) * 43758.5, 1); yumi = np.mod(t, 1); yumi = (yumi ** .95 * (1 - yumi) ** .50 * 2.35) * fm * ss(.02, .15, v) * (.55 + .75 * hk) + .30 * ridge(2.7 * t + noise(P0, 3., 8), .6) * fm * ss(.2, .5, v)
    t2 = a * 13 / PI + (.25 * noise(P0, 2., 23) + .15 * noise(P0, 5., 24)) * (1 + v); tate = ridge(t2, .55) * (1 - .92 * fm); d = .040 * yumi + (.006 + .044 * v) * (tate - .4) * ss(.05, .3, v) + .003 * noise(P0, 15., 25) + .0014 * noise(P0, 47., 26) + of
    r = 1 + 0 * v; return np.stack([s * (rx + d), y + .012 * yumi - .05 * d, c * (rz + d) - .012 - .06 * ush * v ** 2], -1)
def wM(P):
    k = clip((np.abs(P[:, :1]) - .13) / .17, 0, 1); k = k * k * (3 - 2 * k) * .80 * ss(.90, 1.2, P[:, 1:2]); L = (P[:, :1] > 0) * 1.; lo = ss(1.20, .95, P[:, 1:2]) * .5
    return (bone(chest=1) * (1 - lo) + bone(spine=.6, hips=.4) * lo) * (1 - k) + (bone(clavL=.35, armL=.65) * L + bone(clavR=.35, armR=.65) * (1 - L)) * k
HEAD = bone(head=1); TILT = rotv(V(1, 0, 0), .20); HC = V(0, 1.60, .0)
atama = lambda p: (np.asarray(p) - HC) @ TILT.T + HC   # 頭は、うつむいている
def make():
    NW = []; K = Kata(); nu, nv = 420, 130; U, Vv = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv) ** .92); e = np.maximum(sake9(Vv), .01); A = e + (2 * PI - 2 * e) * U; jag = .05 * noise(np.stack([sin(A) * 2, 0 * A, cos(A) * 2], -1), 2.2, 77) + .03 * noise(np.stack([sin(A) * 2, 0 * A, cos(A) * 2], -1), 9., 78); P = koromo(A, np.minimum(Vv, 1.)); P[..., 1] += np.maximum(jag, -.0) * ss(.80, 1., Vv); K.gen(grid(P), 15000, NUNO, wK, wear=60, aw=3)
    for q in (0, -1):   # 裂けた縁：内へ厚く返る
        E = P[:, q]; sg = 1 if q == 0 else -1; o = nz(E * [1, 0, 1]); t9 = np.stack([o[:, 2], 0 * o[:, 0], -o[:, 0]], 1) * sg; K.gen(grid(np.stack([E, E + o * .007 - t9 * .004, E - o * .012 - t9 * .007, E - o * .040 + t9 * .004, E - o * .085 + t9 * .035], 1), flip=q == 0), 2400, NUNO, wK, wear=60, aw=3)
    A2, V2 = np.meshgrid(np.arange(48) / 48 * 2 * PI, np.linspace(0, 1, 24)); c = V(0, 0, -.012); Q = koromo(A2, V2); K.add(grid((Q - c) * [.60, 1, .52] + c - V(0, 0, .05), wrap=True), KURO, wK, ao=.15, kage=0); Q = koromo(A[::9, ::6], Vv[::9, ::6]); K.add(grid((Q - c) * [.93, 1, .93] + c, flip=True), KURO, wK, ao=.3)
    # 裂け目の中から、腕の束が床を掴む
    kata9 = [karu(*te('LR'[i % 2], [(g0, g0 * 1.5, g0) for g0 in rg.uniform(.10, .55, 4)], hiraki=rg.uniform(.4, 1.0), oya=(-.2, rg.uniform(.1, .5), .2), ude=.92, lv=1, tekubi=-.75), 420) for i in range(6)]
    for i, (x, y, z, dx, dy, dz, k9) in enumerate(((-.10, .40, .16, -.30, -.72, .62, 1.55), (.12, .44, .17, .34, -.74, .58, 1.65), (.01, .50, .10, .05, -.70, .72, 1.80), (-.17, .30, .14, -.62, -.55, .56, 1.40), (.19, .28, .13, .66, -.52, .54, 1.35), (-.05, .27, .20, -.12, -.52, .85, 1.30), (.07, .24, .21, .20, -.46, .86, 1.25), (.04, .36, .22, -.30, -.60, .74, 1.45), (-.06, .56, .08, .24, -.52, .82, 1.45))):
        hp, hi = kata9[i % 6]; sg = 1 if i % 2 == 0 else -1; Y = nz(V(dx, dy, dz)); Z = nz(V(0, 1, .25) + V(*rg.normal(0, .15, 3))); Z = nz(Z - Y * (Z @ Y)); X = np.cross(Y, Z) * sg; q = ((hp - V(0, hp[:, 1].min(), 0)) * k9 * 1.14) @ np.stack([X, Y, Z], 0) + V(x, y, z) - Y * .12 - V(x * .25, .03, .07); q[:, 1] = np.maximum(q[:, 1], .008 + .012 * (np.arange(len(q)) % 2 == 0)); K.add((q, hi[:, ::sg]), HADA9, wK(V(x, .5, z)[None]), aw=0)
    # 掛け布
    nu, nv = 520, 200; A, Vv = np.meshgrid(np.arange(nu) / nu * 2 * PI, np.linspace(0, 1, nv)); from scipy.ndimage import gaussian_filter1d as gf; M9 = mantoP(A, Vv); M9 = gf(gf(M9, 1.3, 0, mode='nearest'), 1.6, 1, mode='wrap'); K.gen(grid(M9, wrap=True), 12500, NUNO, wM, wear=60, aw=3); a = A[0, ::5]; o1 = 0 * a + 1; K.add(grid(np.stack([mantoP(a, o1), mantoP(a, o1, -.014), uchi9(mantoP, a[None], o1[None] * .97, .008)[0], uchi9(mantoP, a[None], o1[None] * .7, .008)[0]]), wrap=True), KURO, wM)
    # 頭：俯いて前へ突き出した、黒い石の顔。後ろから来た他人の手が、目と口を塞ぐ
    p, q = kao(dict(gaunt=.95, brow=-.2, droop=.8, neck=.9, nose=-.2, scale=dict(jaw=-.06, cheek=-.04)), lv=2); FS9, C9 = 1.50, V(0, 1.690, .095); T9 = lambda p: atama(p * FS9 + C9); wH = lambda P: (lambda k: HEAD * k + bone(neck=.6, chest=.4) * (1 - k))(ss(1.42, 1.56, P[:, 1:2])); n9 = vnorm(p, tri(q)); cr = np.abs(noise(p, 13., 22)); ue = ss(.04, .10, p[:, 1]) + ss(-.02, -.08, p[:, 2]); dp = p + n9 * (.0016 * noise(p, 60., 3) - .0045 * ss(.022, 0, cr) + .0030 * np.minimum(ue, 1) * ridge(np.arctan2(p[:, 0], p[:, 1] + .05) * 6 + 2 * noise(p, 12., 4), .6))[:, None]; ew = np.sqrt((p[:, 0] / .056) ** 2 + ((p[:, 1] + .022) / .092) ** 2) + .16 * noise(p * [1, 1, 0], 34., 91) + .07 * noise(p * [1, 1, 0], 95., 92); ana = ss(1.02, .90, ew) * (p[:, 2] > .0); dp = dp * [1, 1.10, 1] - np.stack([p[:, 0] * .25 * ana, 0 * ana, ana * (.030 + clip(p[:, 2] + .012, 0, .2) * .92)], 1) + n9 * (.0035 * np.exp(-((ew - 1.06) / .07) ** 2) * (p[:, 2] > .0))[:, None]   # 面が割れて、中は空洞。縁だけが残る
    m = p[:, 1] > -.17; kq = m[q].all(1); u, inv = np.unique(q[kq], return_inverse=True); fp, fi = karu(T9(dp[u]), tri(inv.reshape(-1, 4)), 9000); from scipy.spatial import cKDTree; an9 = ana[u][cKDTree(T9(dp[u])).query(fp)[1]]; K.add((fp, fi), np.where(an9 > .45, KURO, IWA), wH, wear=90); T = BVHTree.FromPolygons(fp.tolist(), fi.tolist())
    f = lambda P: np.minimum(seg(P, V(0, 1.44, -.03), V(0, 1.60, .10))[0] - .098 + .010 * ridge(np.arctan2(P[:, 0], P[:, 2]) * 3 + 3 * P[:, 1], .6), 9.) + .003 * noise(P, 30., 9); K.add(sdf(f, (-.16, 1.34, -.16), (.16, 1.72, .24), .0095, 1500), IWA, wH, wear=90)
    # 空洞の奥に、濡れた目が一つ
    r = .046; ec = T9(V(-.006, .004, .030)); K.add(sdf(lambda p: np.linalg.norm(p - ec, axis=1) - r, ec - .054, ec + .054, .0062, 800), HIK, HEAD, ao=1., aw=2, kage=0); d9 = nz(V(.0, .10, 1)); X = nz(np.cross(V(0, 1, 0), d9)); Yy = np.cross(d9, X); aa = np.arange(20) / 20 * 2 * PI
    for h0, h1, mt in ((.02, .24, IWA), (.24, .66, HIK), (.66, .74, IWA)): K.add(grid(np.stack([ec + (d9 * cos(h) + (X * cos(aa)[:, None] + Yy * sin(aa)[:, None]) * sin(h)) * (r + .0005) for h in (h0, (h0 + h1) / 2, h1)]), wrap=True, flip=True), mt, HEAD, ao=1., kage=0)
    def mageru(h, k9, Fr, w, E, O):  # 手首から先はそのまま、前腕を肘 E まで伸ばす。二の腕は、肘の玉と先の太い管で、掛け布の下へ
        Wp = atama(w + C9)[None][0]; Fw = Fr @ TILT.T if 0 else np.stack([TILT @ Fr[:, i] for i in range(3)], 1); y = h[:, 1] * k9; y0 = -.030; L0 = y0 - y.min(); s = clip((y0 - y) / L0, 0, 1); A = Wp + Fw[:, 1] * y0; h = h.copy(); hk = s > .02; [h.__setitem__((slice(None), q), h[:, q] - np.polyval(np.polyfit(s[hk], h[hk, q], 2), s) * ss(.0, .45, s)) for q in (0, 2)]; C = np.array([A, A - Fw[:, 1] * .05, (A - Fw[:, 1] * .05) * .5 + np.asarray(E) * .5, E]); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; tt = np.linspace(0, t[-1], 60); Q = np.stack([np.interp(tt, t, C[:, i]) for i in range(3)], 1)
        for _ in range(7): Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
        D = nz(np.gradient(Q, axis=0)); D[0] = -Fw[:, 1]; X = [Fw[:, 0]]; 
        for i in range(1, 60): X.append(nz(X[-1] - D[i] * (X[-1] @ D[i])))
        X = np.array(X); Zz = np.cross(X, -D) * np.sign(np.linalg.det(np.stack([Fw[:, 0], Fw[:, 1], Fw[:, 2]], 1))); u = s * 59; i0 = np.minimum(u.astype(int), 58); f_ = (u - i0)[:, None]; lp = lambda M: M[i0] * (1 - f_) + M[i0 + 1] * f_; futo = 1 - .40 * ss(.02, .30, s) + .16 * np.exp(-((s - .46) / .16) ** 2); rr = np.hypot(h[:, 0], h[:, 2]) * k9 * futo; mageru.r = np.interp(np.linspace(0, 1, 60), np.linspace(.03, .83, 9), [float(np.mean(rr[(s > a - .05) & (s < a + .05)])) for a in np.linspace(.03, .83, 9)]); mageru.q = Q; far = lp(Q) + (lp(X) * h[:, :1] + lp(Zz) * h[:, 2:3]) * (k9 * futo)[:, None]; near = Wp + (h * k9) @ Fw.T; return np.where((s > 0)[:, None], far, near), s
    # 二本の手は骨 37・38 に付く。ふだんは顔を塞ぎ、大技の前に、前へ下りて開く（kami_nushi.js の teAkeru）
    for s, w, Y, Z, k9, g9, hr, E9, O9, B9 in ((1, (.225, .030, .170), (-.90, .10, .40), (.42, .10, .90), 2.10, (.38, .42, .24), .80, (.43, 1.64, -.06), ((.24, 1.56, -.20), (.12, 1.40, -.16)), 'yu16'),
                               (-1, (-.222, -.145, .190), (.90, .16, .36), (-.40, -.12, .90), 2.00, (.42, .50, .30), .30, (-.44, 1.48, -.02), ((-.24, 1.50, -.18), (-.12, 1.36, -.16)), 'yu17')):
        n = 'L' if s > 0 else 'R'; hp, hi = te(n, [(g9[0] * a9, g9[1] * a9, g9[2] * a9) for a9 in (.9, .95, 1.1, 1.25)], hiraki=hr, oya=(-.1, .30, .2), ude=.80, tekubi=-.35); h0 = te(n, [(0, 0, 0)] * 4, hiraki=0., oya=(0, 0, 0), ude=.80, tekubi=0.)[0]; nh = vnorm(hp, tri(hi)); fy = h0[:, 1]; yb = ss(.085, .110, fy); hp = hp + nh * (-.0014 - .0016 * yb - .0014 * ss(.168, .185, fy) + .0021 * sum(np.exp(-((fy - q) / .0080) ** 2) * g_ for q, g_ in ((.098, 1.3), (.139, 1.), (.166, .5))) + .0016 * ridge(h0[:, 0] / .0215 + .1, 1.4) * ss(.0, .03, fy) * ss(.100, .085, fy) * (h0[:, 2] * np.sign((nh[:, 2] * h0[:, 2]).sum() + 1e-9) > 0) + .0030 * np.exp(-((fy + .012) / .012) ** 2) * (np.abs(h0[:, 0]) > .016))[:, None]   # 痩せて、節と筋が立つ
        Y = nz(V(*Y)); Z = V(*Z); Z = nz(Z - Y * (Z @ Y)); X = np.cross(Y, Z) * s; hp, sw = mageru(hp, k9, np.stack([X, Y, Z], 1), V(*w), E9, O9); s0_ = sw; sw = ss(.25, .85, sw)[:, None]; W9 = np.tile(bone(**{B9: 1.}), (len(sw), 1)) if B9 else HEAD * (1 - sw) + bone(chest=1) * sw; pk, ik = karu(hp, hi[(s0_[hi] < .84).all(1)][:, ::s], 4600); from scipy.spatial import cKDTree; j9 = cKDTree(hp).query(pk)[1]; z9, r9_ = te_shirushi(n, .80, 1); assert len(z9) == len(hp); K.add((pk, ik), HADA9, W9[j9], aw=0, az=z9[j9], U=np.stack([r9_[j9], 0 * r9_[j9]], 1), mamoru=1)
        O9 = [np.asarray(q, float) for q in O9]; Cn = np.array([E9] + O9, float); t9 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Cn, axis=0), axis=1))]; tt = np.linspace(0, t9[-1], 26); Q9 = np.stack([np.interp(tt, t9, Cn[:, q]) for q in range(3)], 1)
        for _ in range(3): Q9[1:-1] = (Q9[:-2] + 2 * Q9[1:-1] + Q9[2:]) / 4
        kf9 = k9 / 1.6; e9 = nz(np.asarray(E9, float) - Q9[4]); Rk = np.interp(tt / t9[-1], [0, .06, .18, .45, .75, 1], [.030, .036, .031, .040, .041, .046]) * kf9
        pk = V(*E9); MQ, MR = mageru.q[42:], mageru.r[42:] * np.linspace(1.05, .96, 18); fa = atama(V(*w) + C9); sd = lambda P: smin(smin(np.min([np.linalg.norm(P - q, axis=1) - rr for q, rr in zip(np.repeat(Q9, 1, 0), Rk)], 0), np.linalg.norm(P - pk - e9 * .016, axis=1) - .040 * kf9, .018), np.min([np.linalg.norm(P - q, axis=1) - rr for q, rr in zip(MQ, MR)], 0), .014) + .0045 * noise(P, 11., 5) - .010 * kf9 * np.exp(-((np.linalg.norm(P - pk - e9 * .040, axis=1)) / .020) ** 2) + .0012 * noise(P, 45., 6)
        lo9 = np.minimum(Q9.min(0), np.minimum(pk, MQ.min(0))) - .12; hi9 = np.maximum(Q9.max(0), np.maximum(pk, MQ.max(0))) + .12; K.add(sdf(sd, lo9, hi9, .0082, 1300), HADA9, bone(**{B9: 1.}) if B9 else bone(chest=1), aw=0, kage=0)
    # 背負う舟：沈んだ小舟の殻が、舳先を上にして背を囲む。鎧張りの板、肋、折れた艫。溺れた者は、この中から手を伸ばす
    B_ = bone(chest=1); FY0, FY1 = .62, 2.86; TF = rotv(V(1, 0, 0), .07)
    haba = lambda u: .535 * clip(1 - np.abs((u - .34) / .66) ** 2.3 * (u > .34), 0, 1) ** .80 * (1 - .20 * clip((.34 - u) / .34, 0, 1) ** 2); fuka = lambda u: .46 * (haba(u) / .535) ** .55
    def fn(u, v, of=0.):   # u 艫→舳先、v 左の舷 -1 → 右の舷 1
        u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); a = v * PI / 2; nt = 6.5; q = np.abs(v) * nt; dan = .017 * (1 - np.mod(q + .5, 1)); w = haba(u); d = fuka(u); x = np.sign(sin(a)) * np.abs(sin(a)) ** .82 * (w + dan + of); z = -np.abs(cos(a)) ** .90 * (d + dan + of); P = np.stack([x, FY0 + (FY1 - FY0) * u + .02 * cos(a), z - .02 + .62 * clip(u - .55, 0, 1) ** 2 + .10 * clip(.35 - u, 0, 1)], -1); return (P - V(0, 1.4, 0)) @ TF.T + V(0, 1.4, -.045)
    nu, nv = 230, 150; U, Vv = np.meshgrid(np.linspace(0, .995, nu), np.linspace(-1, 1, nv), indexing='ij'); ita = np.floor(np.abs(Vv) * 6.5 + .5) * np.sign(Vv); hh = np.mod(sin(ita * 12.99 + 3.1) * 43758.5, 1); g9 = noise(np.stack([Vv * 40, U * 3.5, ita], -1).reshape(-1, 3), 1., 71).reshape(U.shape); P = fn(U, Vv, .0030 * g9 + .0016 * noise(np.stack([Vv * 8, U * 60, 0 * U], -1).reshape(-1, 3), 1., 72).reshape(U.shape)); ori = .03 + .17 * hh + .05 * noise(np.stack([Vv * 26, ita, 0 * U], -1).reshape(-1, 3), 1., 73).reshape(U.shape); ana = ((ita == 3) & (U > .52) & (U < .70 + .02 * g9)) | ((ita == -4) & (U > .30) & (U < .43 + .02 * g9)) | ((ita == -1) & (U > .74) & (U < .82)) | ((ita == 5) & (U > .40) & (U < .66 + .04 * g9)) | ((ita == -2) & (U > .14) & (U < .37 + .04 * g9)); mk = (U > ori) & ~ana
    nunoban(K, P, .020, mk, 11500, FUNE, B_, wear=25); from scipy.spatial import cKDTree; gu, gv = np.meshgrid(np.linspace(0, .995, 500), np.linspace(-1, 1, 420), indexing='ij'); KF = cKDTree(fn(gu, gv).reshape(-1, 3)); gu, gv = gu.ravel(), gv.ravel(); n0 = len(K.L) - 1
    def shizumu(u, v): return ss(.50, .38, np.abs(v) + .12 * v * (u - .2) + .10 * np.maximum(u - .55, 0) + .05 * noise(np.stack([v * 5, u * 7, 0 * u], -1), 1., 91))   # 喫水線より下（竜骨の側）。傾いて沈んでいたので左右で違う
    r5 = np.random.default_rng(15)
    for v0, u0, u1, h9 in ((5 / 6.5, .39, .57, .20), (-2 / 6.5, .13, .33, -.17)):   # 片端の釘だけで残り、外れて浮いた板
        u = np.linspace(u0, u1, 16); w9 = np.linspace(-.46, .46, 6) / 6.5; Uu, Ww = np.meshgrid(u, w9, indexing='ij'); t9 = (Uu - u0) / (u1 - u0); t9 = t9 if h9 > 0 else 1 - t9; Uu = Uu + (.020 * noise(np.stack([Ww * 160, 0 * Ww, 0 * Ww + v0], -1), 1., 5)) * (t9 > .93); Q = fn(Uu, v0 + Ww + .10 * t9 ** 1.5 * h9, .020 + abs(h9) * t9 ** 1.6); D = fn(Uu, v0 + Ww, .05) - fn(Uu, v0 + Ww, 0.); D = nz(D); nunoban(K, Q, .017, np.ones(Q.shape[:2], bool), 300, FUNE, B_, soto=D.reshape(-1, 3).mean(0), wear=90)
    q = 0
    while q < 120:   # ふじつぼ：喫水線の下に、群れて付く
        u9, v9 = r5.uniform(.10, .92), r5.uniform(-.5, .5)
        if shizumu(np.array([u9]), np.array([v9]))[0] < .6 or noise(np.array([[v9 * 9, u9 * 11, 3.]]), 1., 8)[0] < .02: continue
        c9 = fn(u9, v9, .012); o9 = nz(fn(u9, v9, .05) - fn(u9, v9, 0.)); K.add(tube(np.stack([c9 - o9 * .004, c9 + o9 * .010, c9 + o9 * .017, c9 + o9 * .010]), np.array([1.25, .95, .60, .30]) * r5.uniform(.010, .022), 6), 28, B_, wear=60, mamoru=1); q += 1
    for i in range(46):   # 藻：竜骨と板の隙から垂れる
        u9, v9 = r5.uniform(.22, .90), r5.uniform(-.52, .52); a9 = fn(u9, v9, .018); o9 = nz(fn(u9, v9, .05) - fn(u9, v9, 0.)); l9 = r5.uniform(.10, .34); t = np.linspace(0, 1, 7)[:, None]; K.add(tube(a9 + o9 * (.020 * sin(t * PI) + .004) - V(0, 1, 0) * l9 * t + V(.012, 0, .012) * sin(t * 7 + i), np.linspace(.0085, .0022, 7) * r5.uniform(.7, 1.3), 4), FUNE, B_, wear=20, aw=20, kage=0, mamoru=1)
    for u9 in np.linspace(.12, .90, 9): v9 = np.linspace(-1, 1, 34); K.add(tube(fn(0 * v9 + u9, v9, -.030), .0150 * (.6 + .4 * haba(u9) / .535), 6), FUNE, B_, wear=60)   # 肋
    for s9 in (1, -1): u9 = np.linspace(.10, .992, 50); K.add(tube(fn(u9, 0 * u9 + s9, .004), .0200, 7), FUNE, B_, wear=80)   # 舷
    u9 = np.linspace(.16, .995, 40); K.add(tube(np.concatenate([fn(u9, 0 * u9, .022), fn(.995, 0., 0.)[None] + V(0, .06, .01), fn(.995, 0., 0.)[None] + V(0, .15, .045)]), np.r_[np.full(40, .024), .026, .012], 7), FUNE, B_, wear=80)   # 竜骨と、折れ残った舳先
    for u9 in np.linspace(.16, .88, 10):   # 板を留める鋲
        for v9 in np.arange(-6, 7) / 6.5: K.add(tama9(fn(u9, v9 * .985, .016), nz(fn(u9, v9 * .985, .05) - fn(u9, v9 * .985, 0.)), .0085, .6, 5), KIN, B_)
    for d in K.L[n0:]:   # 舟の木に、板の番号・高さと、沈んでいた深さを載せる（錆の垂れ・藻・ふじつぼは、これを見て式が描く）
        if d['mat'][0] != FUNE or d['aw'][0] == 20: continue
        j9 = KF.query(d['P'])[1]; d['U'] = np.stack([gv[j9] * 6.5, gu[j9]], 1); d['aw'] = 10 + 10 * shizumu(gu[j9], gv[j9])
    # 舷にしがみつく手
    for i, (s9, u9, k9) in enumerate(((1, .50, 1.75), (-1, .37, 1.60), (-1, .66, 1.85))):   # 舷の外から縁を掴む手先だけ。腕の切り株が貼り物に見えたので、手首から先は舟の外の陰へ
        n = 'LR'[i % 2]; hp, hi = te(n, [(.75 + rg.uniform(-.12, .12), 1.0, .6) for _ in range(4)], hiraki=rg.uniform(.3, .7), oya=(.1, .5, .3), ude=.16, lv=1, tekubi=-.3); e9 = fn(u9, float(s9), 0.); so = nz(e9 * [1, 0, 0] + V(0, 0, .25)); Y = nz(V(-s9 * .30, .30, .90)); Z = nz(V(s9 * .95, .10, .25)); Z = nz(Z - Y * (Z @ Y)); sg = 1 if n == 'L' else -1; X = np.cross(Y, Z) * sg; q = (hp * k9) @ np.stack([X, Y, Z], 0) + e9 + V(s9 * .040, -.03, -.150); d9 = clip(-hp[:, 1] * k9 + .010, 0, 1); q = q + d9[:, None] * V(-s9 * 1.05, 0, .25) + (q - (q[hp[:, 1] < .0].mean(0))) * (-.45 * ss(.0, .06, d9))[:, None]; K.add(karu(q, hi[:, ::sg], 1200), HADA9, B_, aw=0)
    for a9, b9 in ((fn(.52, .96, -.03), V(.20, 1.50, .05)), (fn(.50, -.96, -.03), V(-.20, 1.50, .05)), (fn(.30, .97, -.03), V(.33, 1.16, .20)), (fn(.28, -.97, -.03), V(-.33, 1.16, .20))): t = np.linspace(0, 1, 40)[:, None]; C = a9 * (1 - t) + b9 * t - V(0, .05, 0) * sin(PI * t); NW.append(C)
    # 投げなかった救いの縄：右の肩から床へ落ち、後ろへ引きずる重い束
    from scipy.interpolate import make_interp_spline as SP; r9 = np.random.default_rng(4)
    def nawa(C, r, W, k=5): C = np.asarray(C); L = np.linalg.norm(np.diff(C, axis=0), axis=1).sum(); T9_ = nz(np.gradient(C, axis=0)); a_ = nz(np.cross(T9_, V(.13, .3, .95))); b_ = np.cross(T9_, a_); h_ = np.linspace(0, L / (r * 7.) * 2 * PI, len(C)); [K.add(tube(C + a_ * (cos(h_ + j * 2.094) * r)[:, None] + b_ * (sin(h_ + j * 2.094) * r)[:, None], r * 1.10, k), NAWA, W, az=60, mamoru=1) for j in range(3)]
    [nawa(C, .0105, B_) for C in NW]
    wN = lambda P: (lambda k: wM(P) * k + wK(P) * (1 - k))(ss(.92, 1.12, P[:, 1:2]))
    for j in range(7):
        g_ = lambda a, v, o: mantoP(np.array([a]), np.array([v]), o)[0]; h_ = lambda a, v, o: koromo(np.array([a]), np.array([v]), o)[0]; q9 = r9.uniform(-1, 1, 8); lo = .030 + .030 * (j % 2); a0 = -1.12 + .06 * (j - 3)
        C = [g_(-2.5 + .05 * j, .80 - .03 * j, .035), g_(-2.2, .45, .030 + .02 * (j % 2)), g_(-1.75 + .02 * j, .22, .030 + .030 * (j % 2)), g_(a0 - .15, .20 + .01 * j, .034 + .028 * (j % 2)), g_(a0, .46, lo + .02), g_(a0 + .05 * q9[0], .86, lo + .02), h_(a0 + .10 * q9[1], .46, lo + .05), h_(a0 + .12 * q9[2], .80, lo + .04), V(-.62 - .05 * q9[3], .040 + .022 * (j % 3), .20 - .06 * j), V(-.80 - .06 * q9[4], .030 + .020 * (j % 2), -.10 - .03 * j), V(-.74 + .05 * q9[5], .030, -.55 - .05 * j), V(-.48 + .16 * q9[6], .026 + .018 * (j % 3), -1.0 - .10 * j)]
        C = np.array(C); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; nawa(SP(t, C, k=3)(np.linspace(0, t[-1], 150)), .0125, wN)
    for c9, d9 in ((h_(-1.10, .44, .12), nz(V(.10, -1, .10))), (V(-.72, .095, -.72), nz(V(.5, .02, -.8)))):   # 木の浮き
        y = np.array([-1, -.94, -.6, 0, .6, .94, 1.]); K.add(tube(c9 + d9 * (y * .115)[:, None], np.array([.010, .040, .058, .064, .058, .040, .010]), 14), 64, wK, wear=90); q1 = nz(np.cross(d9, V(.1, .2, 1))); q2 = np.cross(d9, q1); h = np.arange(18) / 18 * 2 * PI; [K.add(tube(c9 + d9 * z9 * .115 + (q1 * cos(h)[:, None] + q2 * sin(h)[:, None]) * .064, .0068, 5, closed=True, up=d9), 55, wK) for z9 in (-.45, .45)]
    # 袖：肩から手の先まで一枚。口は大きく垂れる
    from nu import base as b9; J = b9.rig()
    for n in 'LR':
        a0, f0, h0 = J['arm' + n], J['fore' + n], J['hand' + n] - nz(J['hand' + n] - J['fore' + n]) * .03; E = np.array([a0 - (f0 - a0) * .16, a0, a0 + (f0 - a0) * .5, f0, f0 + (h0 - f0) * .5, h0]); sk = [0, .2, .42, .62, .82, 1.]; nv, nu = 88, 120; t = np.linspace(0, 1, nv); c = np.stack([np.interp(t, sk, E[:, i]) for i in range(3)], 1); c[1:-1] = (c[:-2] + 2 * c[1:-1] + c[2:]) / 4; ax = nz(np.gradient(c, axis=0)); u = nz(np.cross(ax, V(0, 0, 1))); w = np.cross(ax, u); TT, AA = np.meshgrid(t, np.arange(nu) / nu * 2 * PI, indexing='ij'); D = u[:, None] * cos(AA)[..., None] + w[:, None] * sin(AA)[..., None]; dn = clip(-D[..., 1], 0, 1)
        def sode(of, TT=TT, AA=AA, c=c, D=D, dn=dn): P0 = np.stack([cos(AA), sin(AA), TT * 5], -1); mw = ridge(TT * 9 + .8 * cos(AA) + .5 * noise(P0, 1.4, 41), .6) * np.exp(-((TT - .60) / .16) ** 2); R = np.interp(TT, sk, [.070, .082, .078, .088, .118, .160]) + dn ** 2 * .22 * clip((TT - .50) / .5, 0, 1) ** 1.6 + .020 * (ridge(AA * 9 / PI + .5 * noise(P0, 1.5, 42), .55) - .4) * ss(.2, 1., TT) + .016 * mw + .002 * noise(P0, 9., 43) + of; return c[:, None] + D * R[..., None]
        kf = ss(.50, .74, TT.reshape(-1, 1)); kc = clip((.24 - TT.reshape(-1, 1)) / .24, 0, 1) * .55; Wq = bone(**{'fore' + n: 1}) * kf + (bone(**{'arm' + n: 1}) * (1 - kc) + bone(**{'clav' + n: 1}) * kc) * (1 - kf); P = sode(0.); fl = np.einsum('i,i', np.cross(P[5, 1] - P[5, 0], P[6, 0] - P[5, 0]), D[5, 0]) > 0; K.gen(grid(P, wrap=True, flip=bool(fl)), 3000, NUNO, Wq, wear=60, aw=3); K.add(grid(sode(-.034)[48::6, ::4], wrap=True, flip=not fl), KURO, Wq.reshape(nv, nu, 41)[48::6, ::4].reshape(-1, 41)); wf = bone(**{'fore' + n: 1})
        K.add(grid(np.stack([P[-1] - D[-1] * .034, P[-1] - D[-1] * .010, P[-1]]), wrap=True, flip=bool(fl)), NUNO, wf, wear=60, aw=3)
    # 助けを求めた人の腕。人の一倍半ほど
    kata = []
    for i in range(9): n = 'LR'[i % 2]; g = rg.uniform(.05, .5, (4, 3)) * [1, 1.3, .9]; kata.append(karu(*te(n, g, hiraki=rg.uniform(.3, 1.1), oya=(-.2, rg.uniform(0, .4), .2), ude=.92, lv=1, tekubi=rg.uniform(-.5, .3)), 250))
    basho = []
    for i in range(400):
        v = 1 - .45 * rg.random() ** 1.8; a = [-1.05, -1.35, -.85, .95][i % 4] + rg.normal(0, .15)
        if abs(omega(a)) < sake9(v) + .05: continue
        p = koromo(a, v)
        if all(np.linalg.norm(p - b[2]) > .062 + .02 * (1 - v) for b in basho): basho.append((a, v, p))
        if len(basho) >= 5: break
    for i, (a, v, p) in enumerate(basho):
        hp, hi = kata[i % 9]; o = V(sin(a), 0, cos(a)); Y = nz(V(0, 1, 0) * rg.uniform(.75, 1.2) + o * rg.uniform(.35, .75) + V(rg.normal(0, .22), 0, rg.normal(0, .22))); Z = nz(o * rg.choice([1, -1]) + V(*rg.normal(0, .3, 3))); Z = nz(Z - Y * (Z @ Y)); X = np.cross(Y, Z) * (1 if i % 2 == 0 else -1); k = rg.uniform(.55, 1.15); ne = hp[:, 1].min(); q = ((hp - V(0, ne, 0)) * k) @ np.stack([X, Y, Z], 0) + p - o * .050 - Y * .03; W = wK(p[None]); K.add((q, hi[:, ::(1 if i % 2 == 0 else -1)]), HADA9, W, aw=0)
    for d in K.L:
        if d['mat'][0] == HADA9: d['az'] = np.maximum(d['az'], 1.)   # みな水にふやけている
    return K
# ================= 置き物：宙の手・袖の先の手と、光背（質：7 白い石 12 金） =================
def futa(P, i, dan=5):  # 開いた縁（腕の端）を、真ん中へ寄る輪で塞ぐ。手首の割れ口を後ろから見ると、中が空の筒だった
    E = np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]]); S = set(map(tuple, E.tolist())); nx = {b: a for a, b in S if (b, a) not in S}; P = list(map(np.asarray, P)); T = [i]
    while nx:
        s0, b = nx.popitem(); L = [s0]
        while b != s0 and b in nx: L.append(b); b = nx.pop(b)
        if len(L) < 3: continue
        Q = np.array([P[q] for q in L]); c = Q.mean(0); m = len(L); mae = np.array(L)
        for d in range(1, dan): o = len(P); P.extend(c + (Q - c) * (1 - d / dan)); ima = np.arange(o, o + m); a2, b2 = np.roll(mae, -1), np.roll(ima, -1); T += [np.stack([mae, a2, ima], 1), np.stack([a2, b2, ima], 1)]; mae = ima
        P.append(c); T.append(np.stack([mae, np.roll(mae, -1), np.full(m, len(P) - 1)], 1)); print('塞いだ縁', m, '点 場所', c.round(2))
    return np.array(P), np.concatenate(T)
def ishi_te(mage, oya, na, seed):  # 甲は +y、指は +z、親指は +x。手首の先は、像から折れた割れ口。割れ目に金
    p, i = te('R', mage, hiraki=.35, oya=oya, ude=.20, lv=2, tekubi=.0); k = 5.9; P = p[:, [0, 2, 1]] * k * [1.08, 1.12, 1.] + [0, 0, -.30]; i = i[:, ::-1]; P, i = futa(P, i); n = vnorm(P, i)
    h = np.abs(noise(P * [1, 1.4, 1], 2.6, seed) + .20 * noise(P, 7., seed + 1)); o = ss(.022, .0, h) * ss(-.05, .25, noise(P, 1.7, seed + 5) + .2); ke = ss(.52, .66, noise(P, 4.2, seed + 7)); P = P - n * (.016 * o + .020 * ke + .0012 * noise(P, 26., seed + 3))[:, None]
    P[:, 2] = np.maximum(P[:, 2], -.46 - .45 * P[:, 0] + .10 * noise(P[:, [0, 1, 1]], 9., seed + 6)); q, j = karu(P, i, 6100); from scipy.spatial import cKDTree; o2 = o[cKDTree(P).query(q)[1]]; K = Kata(); K.add((q, j), np.where(o2 > .55, 1, 8), bone(hips=1)); K.buki(na, rays=32, far=.4)
def okimono(): ishi_te([(.06, .16, .10), (.02, .14, .10), (.05, .18, .12), (.10, .24, .16)], (-.15, .15, .15), 'te_hira', 3); ishi_te([(1.35, 1.5, .9)] * 4, (.35, .7, .8), 'te_kobushi', 11); ishi_te([(.02, .08, .06), (1.25, 1.5, .9), (1.3, 1.5, .9), (1.35, 1.5, .9)], (.3, .6, .7), 'te_yubi', 19)
if __name__ == '__main__':
    if '-w' in sys.argv: okimono(); sys.exit()
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; K.yosan(119000, 90); d = K.out('tk_kami', dict(yu=1, hide=[]), rays=32); m and miru(d, m, eval(os.environ.get('V9', '[((0,1.5,0),.35,.02,5.8),((0,1.5,0),2.3,.1,5.8),((0,1.64,.2),.15,-.02,1.5)]')), W=560, HH=760)
