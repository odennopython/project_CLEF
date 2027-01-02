# 泣く王の巨像（六体とも同じ王。姿勢と壊れ方だけが違う）：python3 zou_ou.py <組んだ形> <ashi|oto|shio|kuro|sake|shimo> [-m 画の頭] [-w]
from zou_mae import *; from scipy.spatial import cKDTree
SW = (1.62, 1.62)   # 焼いた外套を残す角（左、右）。像ごとに CF の sw で替える
# S 首の付け根、G 足もとの真ん中、te 剣を突く手の置き場、hiza 立てた膝 [腰, 膝, 足]、age 掲げた腕 [肘, 手]、n 体の三角、kao 顔の違い、kake 欠け、kiba 落ちた牙、ware 顔の半分が欠けて中が空
KEN = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'zou_ken.json')))
def yoko(id, v): a = MUKI[id]; return V(v[0] * cos(a) - v[2] * sin(a), v[1], v[0] * sin(a) + v[2] * cos(a))
CF = dict(
    ashi=dict(S=(-4.9, 30., -2.8), G=(-4.2, 0, -3.6), te=(-5.7, 21.4, 7.3), n=9100, kiba=((-1.4, -1.5, 12.0), (.3, 9.5, 14.6))),
    oto=dict(S=(-.4, 47.4, -.4), G=(-.3, 0, -1.2), n=13500, kiba=((3.2, -1.5, 15.2), (4.6, 9.5, 17.4)), seed=11),
    shio=dict(S=(-.2, 30.4, 2.0), G=(0, 0, 1.6), n=10500, hiza=((2.5, 14, 3), (6.6, 14.2, 15.2), (6.6, -5, 16.6)), seed=7, sw=(1.2, 1.2)),
    kuro=dict(S=(3.0, 32.8, 4.2), G=(2.6, 0, 3.4), n=10500, hiza=((5.5, 15, 5), (9.6, 15.0, 17.), (9.4, -5, 18.6)), seed=3, sw=(1.2, 1.2), ude9=1),
    sake=dict(S=(-1.4, 47.6, -1.4), G=(-.6, 0, -1.0), n=14500, age=((-15.0, 50.8, 2.6), (-10.6, 59.6, 4.2)), seed=9, sw=(.95, 1.62)),
    shimo=dict(S=(7.3, 25.0, 4.6), G=(6.2, 0, 3.0), n=9000, age=((-4.8, 29.0, 8.8), (2.6, 41.0, 14.0)), sugaru=dict(c0=(2.6, 43.0, 13.4), tip=(4.25, -9., 24.3), hiji=(15.2, 15.6, 10.6), unazuki=.36), hiza=((9.0, 8.5, 4.), (11.4, 9.0, 9.4), (11.6, -5, 10.6)), seed=13, sw=(.9, 1.5)))
def make(D, id):
    global SW; c9 = CF[id]; SW = c9.get('sw', SW); S9 = V(*c9['S']); A0 = V(-4.9, 30., -2.8); H0 = S9[1]; age = c9.get('age'); ware = c9.get('ware'); K9 = KEN[id]; K0 = yoko(id, K9[9:12]); TE = V(*c9['te']) if 'te' in c9 else S9 + V(.9, -9.6, 9.0) if age else K0 + V(-.6, 0, -1.2)
    if age:   # 握り拳：柄に直角。手首は、拳の中ほどから掌の付け根まで戻った所
        bd = nz(yoko(id, K9[3:6])); eh = nz(K0 - V(*age[0])); Yh = nz(eh - bd * (eh @ bd) + bd * .25); Zh = np.cross(bd, Yh); hk = 46.; tek = K0 - Yh * hk * .088 + Zh * hk * .030; te2 = S9 + V(8.9, -17.5, 4.2)
    sg = c9.get('sugaru'); hl = 4.
    if sg:   # 逆さに突き立てた剣：右手は柄を、左手は刃の縁に指を掛ける。剣は手前へ傾き、先は雪の中
        hl = 7.4; c_ = V(*sg['c0']); bd = nz(V(*sg['tip']) - c_); up9 = -bd; gx9 = V(.93, -.05, .36); gx9 = nz(gx9 - bd * (gx9 @ bd)); gc = c_ + bd * 2.6; K0 = c_; eh = nz(gc - V(*age[0])); Yh = nz(eh - up9 * (eh @ up9) + up9 * .1); Zh = np.cross(up9, Yh); tek = gc - Yh * hk * .088 + Zh * hk * .030
        gL = c_ + bd * 21.5 + gx9 * 1.5; eL = nz(gL - V(*sg['hiji'])); YL = V(-.50, 0, .86); YL = nz(YL - up9 * (YL @ up9)); ZL = np.cross(up9, YL); te2 = gL - YL * hk * .088 + ZL * hk * .022
    h = atari(D, id); o, R = atama(id)
    if sg: a9 = sg['unazuki']; R = np.stack([R[0], R[1] * cos(a9) + R[2] * sin(a9), R[2] * cos(a9) - R[1] * sin(a9)])   # うなだれる
    w = lambda p: p @ R + o   # 頭の座標（右・上・前、m）→ 像
    NB = noboru(id, h); FP = ashimoto(h); zb = c9['G'][2] + 2.1; DN = dan(h, id, lambda x, z: np.maximum(np.minimum(S9[0] + 8.1 - x, x - S9[0] + 8.1), z - zb), H0); HE = cKDTree(heri(id, SW)[:, [0, 2]]); DF = dan(h, id, lambda x, z: np.minimum(HE.query(np.stack([x, z], 1))[0] - 2.2, 9) + 20 * (z > c9['G'][2] + 6), H0 + 1.5); L = []; put = lambda PI_, n, nuno=0, nm='', h9=None: L.append((PI_, n, nuno, nm))
    # ---- 顔：老いて痩せ、眉を寄せた人の顔。33 倍
    k = 37.; fo = V(0, 2.25, .6); p, q = kao(dict(gaunt=1., age=1.3, worry=1.9, droop=1.3, bag=1.2, brow=2.2, nose=1.6, neck=.4, open=.0, seed=c9.get('seed', 5), scale=dict(jaw=-.02, cheek=.05)), lv=2); I = tri(q)
    pass
    SJ = []   # 涙の通り道（頭の下地の x,y）
    for s in (-1, 1):
        for x0, x1, x2, wd, y9 in ((.027, .030, .035, .0042, -.118), (.043, .051, .049, .0026, -.085)): t = np.linspace(0, 1, 18); SJ.append((np.stack([s * np.interp(t, (0, .4, 1), (x0, x1, x2)) + .0012 * sin(t * 11 + s), -.012 + (y9 + .012) * t], 1), wd))
    def mizo(q): return np.max([np.exp(-(np.min([seg(q[:, :2], a, b)[0] for a, b in zip(l[:-1], l[1:])], 0) / wd) ** 2) for l, wd in SJ], 0) * (q[:, 2] > .03)
    p = p - vnorm(p, I) * (.0042 * mizo(p))[:, None]
    K = (p[:, 2] > .020) & (p[:, 1] < .062) & (p[:, 1] > -.150) & (np.abs(p[:, 0]) < .0745); I = I[K[I].all(1)]; u, iv = np.unique(I, return_inverse=True); p, I = p[u], iv.reshape(-1, 3); F = w(p * k + fo)
    ken9 = (lambda q: kakera(q, fo + V(.9, 1.2, 0), (.86, .42, .1), 0, 61)) if ware else (lambda q: np.full(len(q), -9.))   # 顔の半分が欠けた像：頭の座標で、正の側を落とす
    IF = I[(ken9((F - o) @ R.T) < 0)[I].all(1)]; put((F, IF), 3800, 0, '顔')
    for s in ((-1,) if ware else (-1, 1)): e = sdf(lambda P: ell(P, (s * .0325 * k, .0 * k, .0775 * k) + fo, V(.0145, .0135, .0135) * k), V(-3, -2, 0) + fo, V(3, 2, 5) + fo, .12, 160); put((w(e[0]), e[1]), 160, 0, '目')
    tr = BVHTree.FromPolygons(p.tolist(), I.tolist())
    def men(x, y, d=0.): r = tr.ray_cast((x, y, .3), (0, 0, -1), .4); return (V(*r[0]) + V(0, 0, d)) * k + fo if r[0] is not None else None
    # ---- 涙：目頭と目尻から頬を伝い、髭へ入る、盛り上がった筋
    NA = [w(np.array([v for v in (men(a, b, .001) for a, b in l) if v is not None])) for l, _ in (SJ[:2] if ware else SJ)]; NURE.extend(NA)
    # ---- 髭：口ひげが分かれ、顎から胸へ、水のように波打って落ちる
    CH = w((V(0, -.085, .083) * k + fo)[None])[0]
    def hige(P):   # 顎を包み、胸の上へ前に反って垂れる。六つの房に分かれ、先は巻く
        y = CH[1] - P[:, 1]; t = clip(y / 11.5, 0, 1); cx = CH[0] + .25 + .55 * t + .35 * sin(t * 6); cz = CH[2] - .5 + 2.3 * sin(clip(t * 1.25, 0, 1) * PI / 2); x = P[:, 0] - cx; z = P[:, 2] - cz; rx = np.interp(t, (0, .12, .4, .75, 1), (2.45, 2.75, 2.45, 1.5, .25)); rz = np.interp(t, (0, .2, .7, 1), (1.7, 1.9, 1.3, .3)); q = np.hypot(x / rx, z / rz); d = (q - 1) * np.minimum(rx, rz)
        a = np.arctan2(x / rx, z / rz + .3); nami = a * 1.35 + .42 * sin(y * .85 + 1.2 * np.sign(x) * ss(0, .6, np.abs(x))) * np.sign(x + .01) * ss(0, .8, np.abs(x)) + .10 * sin(y * 2.1); d = d - .85 * (ridge(nami, .7) - .55) * ss(0, .25, t + .1) - .30 * (ridge(nami * 2.9 + .3 + .25 * sin(y * 1.3), .7) - .5); d = np.maximum(d, np.maximum(-1.9 - y + .55 * np.abs(x), y - 11.5)) * .8
        pp = ((P - o) @ R.T - fo) / k
        for s in (-1, 1):   # 口ひげ：鼻の下で分かれ、髭へ流れ込む
            Lm = [(s * .003, -.045, .116), (s * .017, -.050, .113), (s * .034, -.066, .100), (s * .046, -.094, .092), (s * .050, -.128, .090)]; m = np.full(len(P), 9.)
            Lm = [((men(a, b) - fo) / k + V(0, 0, c)) if men(a, b) is not None else V(a, b, .07) for a, b, c in ((s * .004, -.0480, .006), (s * .016, -.053, .005), (s * .031, -.065, .004), (s * .043, -.085, .004), (s * .050, -.118, .008))]
            for i, (a9, b9) in enumerate(zip(Lm[:-1], Lm[1:])): dd, tt = seg(pp, a9, b9); m = np.minimum(m, dd - np.interp(i + tt, range(5), (.007, .0115, .0125, .0115, .006)))
            d = smin(d, (m - .0016 * sin(pp[:, 1] * 300 + s * pp[:, 0] * 420)) * k, .15)
            for a9, b9, r0, r1 in (((s * .066, -.012, .020), (s * .062, -.070, .040), .007, .014), ((s * .062, -.070, .040), (s * .030, -.118, .074), .014, .018)): dd, tt = seg(pp, a9, b9); d = smin(d, (dd - r0 - (r1 - r0) * tt - .0035 * (ridge(pp[:, 0] * s * 55 + pp[:, 1] * 22 + .6 * sin(pp[:, 1] * 90)) - .5)) * k, .5)   # 頬髭
        return np.maximum(d, ken9((P - o) @ R.T))
    e = sdf(hige, CH + V(-4, -12, -5), CH + V(4, 5, 5), .15); put(e, 1700, 0, '髭')
    # 目の水の線（js/tenkuu/zou_michi.js の ZOU_ME へ写す）：頬の筋の上を通り、片方は髭を伝って手まで
    bt = BVHTree.FromPolygons(e[0].tolist(), e[1].tolist()); a9 = MUKI[id]; A9 = np.array(ATAMA[id]); mk = (A9[6:9] * .040 - A9[3:6] * .030) * (id != 'kuro'); out = []
    for j, q in enumerate((NA[0],) if ware else (NA[0], NA[2])):
        q = q + R[2] * .42; q = np.concatenate([men(s9 * .024, -.010, .006)[None] for s9 in (((-1, 1)[j]),)]) if 0 else q; q = q[::2][:-1]
        if j == 0:
            y = np.arange(q[-1][1] - .8, H0 - 9.5, -1.6); x = q[-1][0] + (CH[0] + .6 - q[-1][0]) * np.linspace(0, 1, len(y)); q = np.concatenate([q, [np.array(r) + V(0, 0, .25) for r in (bt.ray_cast((x1, y1, 20), (0, 0, -1), 40)[0] for x1, y1 in zip(x, y)) if r is not None]])
        q = np.stack([q[:, 0] * cos(a9) + q[:, 2] * sin(a9), q[:, 1], -q[:, 0] * sin(a9) + q[:, 2] * cos(a9)], 1) - mk; out.append(','.join('%.1f' % v for v in q.ravel()))
    print('目の水 %s: { a: %s, me' % (id, MUKI[id]) + ': [[' + '],['.join(out) + ']] }')
    # ---- 冠：厚い輪に、五つの高い牙。一つは折れている
    def kan(P):
        x, y, z = (P - V(0, 4.6, .45)).T / .90; an = np.arctan2(x, z); r = np.hypot(x, z / 1.14); u = an / (2 * PI) * 7; i = np.round(u); f = np.abs(u - i) * 2; H = np.where(i == 2, 1.3 + .5 * sin(an * 40), np.where(np.abs(i) == 1, 3.9, 4.6)); top = 1.25 + H * np.maximum(clip(1 - f * 1.05, 0, 1) ** 1.7, .26 * clip(1 - np.abs(f - 1.) * 3.2, 0, 1) ** .6); fl = .10 * np.maximum(y, 0) ** 1.2; d = np.abs(r - 3.95 - fl) - .40 * (1 - .11 * clip(y, 0, 6)); d = np.maximum(d, np.maximum(y - top, -.35 - y) * .8)
        for yb, rb in ((-.1, .36), (1.25, .24)): d = smin(d, np.hypot(r - 4.28 - .06 * yb, y - yb) - rb, .12)
        for j in range(-3, 4): a = j / 7 * 2 * PI; c = V(sin(a) * 4.36, .6, cos(a) * 4.36 * 1.14); d = np.minimum(d, np.abs(np.stack([x, y, z], 1) - c).sum(1) * .577 - .36)
        return np.maximum(d * .9, ken9(P) * .8 - 1.2)
    e = sdf(kan, V(-6.4, 3.8, -6.6), V(6.4, 11.6, 7.2), .14); put((w(e[0]), e[1]), 1900, 0, '冠')
    # ---- 髪と頭布：こめかみから肩へ落ちる厚い布。顔を額縁のように囲む
    def zukin(P):
        x, y, z = (P - V(0, 1.6, .25)).T; d = ell(np.stack([x, y, z], 1), (0, .8, -.2), (4.0, 5.0, 4.5)); t = clip(-y / 9, 0, 1); rr = 3.7 + 2.9 * t ** 1.4; c = np.hypot(x / rr, (z + .5) / (3.9 + 1.3 * t)); d = smin(d, np.maximum((c - 1) * 3.6, np.maximum(y - 1.5, -9.5 - y)), .8)
        an = np.arctan2(x, z + .5); d = d - .30 * (ridge(an * 3.1 + .35 * sin(y * .5 + an * 2) + .2) - .5) * ss(3.5, 0., y); n = np.maximum(np.hypot(x / (2.45 + 1.0 * t), (z - 5.4) / 6.2) - 1, (y - 4.2) * .3) * 3.; d = np.maximum(d, -n)
        if 'ude9' in c9: d = np.maximum(np.maximum(d, -smin(d * 1. + .75, np.maximum(d + .75, 0), .01) if 0 else -(ell(np.stack([x, y, z], 1), (0, .8, -.2), (3.3, 4.3, 3.8)))), ken9(P) * .8)
        N9 = NB(w(P), d, .5); return np.where(w(P)[:, 1] > o[1] + 2, d, N9) if 'ude9' in c9 else N9
    e = sdf(zukin, V(-7, -9, -7), V(7, 7.5, 6.5), .2); put((w(e[0]), e[1]), 1500, 1, '頭布')
    # ---- 体：床まで落ちる衣。襞は胸の下から足もとまで一続き
    G, S0 = c9['G'], c9['S']; sm = lambda P: jiku(P, G, S0)
    def koromo(P):
        c = sm(P); x, y, z = (P - c).T; t = clip(y / H0, 0, 1); rx = 6.9 + (1 - t) * (H0 - 30) * .06 - .5 * sin(PI * t) + .2 * ss(.75, .95, t); rz = 8.6 - 1.6 * t - 2.6 * ss(.62, 1., t); an = np.arctan2(x / rx, z / rz); r = np.hypot(x / rx, z / rz); dr = an + .10 * sin(y * .16 + an * 3) + .05 * noise(np.stack([an * 4, y * .09, 0 * y], 1), 1., 3); g = ridge(dr * 3.6 + .1, .62); g2 = ridge(dr * 8.3 + .4 * sin(y * .11), .8); dep = .30 + .95 * ss(.85, .25, t)
        d = (r - 1) * 6.2 - dep * (g - .62) - .22 * (g2 - .5); d = np.maximum(d, np.maximum(y - H0 - .2, -y - 6)); b = np.abs(y - H0 + 12.8 - .6 * cos(an * 1.5) - .05 * x) - .85; d = smin(d, np.maximum((r - 1.045) * 6.2, b), .25); return d
    # 外套：両肩から前を開いて床まで。縁は厚く折れ返る
    def gaitou(P):
        c = sm(P) + V(0, 0, 0); x, y, z = (P - c).T; t = clip(y / (H0 + 1), 0, 1); rx = 8.7 + (1 - t) * (H0 - 30) * .06 + 1.0 * (1 - t) ** 1.5 - 1.6 * ss(.90, 1., t); rz = 8.9 - 1.6 * t - 2.2 * ss(.62, 1., t); an = np.arctan2(x / rx, z / rz); r = np.hypot(x / rx, z / rz); aa = np.abs(an); dr = an + .07 * sin(y * .13 + an * 2); g = ridge(dr * 3.3 + .25 * np.sign(x), .6); dep = .35 + .9 * ss(1, .4, t)
        op = .62 - .10 * t + .05 * sin(y * .33 + np.sign(x)) ; d = np.abs((r - 1.05) * 7.4 - dep * (g - .6)) - .62; he = (op - aa) * 7.5; d = -smin(-d, -he, .35); fu = np.hypot((r - 1.07) * 7.4, (aa - op - .06) * 7.5) - .78; d = smin(d, fu, .3); d = np.maximum(d, np.maximum(y - H0 - 1 + .07 * (x * x) ** .9, -y - 6))
        return d
    def kata(P):   # 肩：僧帽のように首から落ち、丸く張る
        c = V(*S0); a = smin(ell(P, c + V(6.0, -2.4, .2), (3.3, 3.2, 4.0)), ell(P, c + V(-6.0, -2.4, .2), (3.3, 3.2, 4.0)), 1.); b = ell(P, c + V(0, -1.6, -.4), (7.6, 2.9, 4.3)); return smin(a, b, 1.4)
    def sode(P):   # 袖：肩から肘、肘から手首。口は広く、布が重く垂れる。前腕の下に深い襞
        d = np.full(len(P), 99.)
        for s in (-1, 1):
            a, b, c = S9 + V(s * 6.7, -2.8, 1.2), S9 + V(s * 7.0, -9.6, 5.0 + 1.2 * ('hiza' in c9)), TE + V(s * 2.9, .5, -.7); up = age and (s < 0 or sg)
            if up: b, c = (V(*age[0]), tek) if s < 0 else (V(*sg['hiji']), te2)
            elif age: b, c = S9 + V(8.3, -9.8, .6), te2
            d1, t1 = seg(P, a, b); d2, t2 = seg(P, b, c); m = smin(d1 - 2.5 + (.05 if up else .3) * t1, d2 - 2.35 + .85 * t2 - .55 * ss(.80, .97, t2) - .30 * (ridge(t2 * 4.5 + .6 * np.arctan2(P[:, 2] - b[2], P[:, 0] - b[0]), .7) - .5) if sg else (np.minimum(d2 - 2.3 + .70 * t2, np.maximum(d2 - 2.7 - .9 * ss(.05, .42, t2) + .30 * (ridge(t2 * 5 + .5 * np.arctan2(P[:, 2] - b[2], P[:, 0] - b[0]), .7) - .5), np.maximum((t2 - .40 + .04 * sin(P[:, 0] * 1.5)) * 11, -(d2 - 1.9 - .9 * ss(.2, .42, t2)) * ss(.24, .30, t2) - 9 * (t2 < .24)))) if up else d2 - 2.1 + .35 * t2), .7); m = m - .34 * (ridge(P[:, 1] * .36 + .10 * s * P[:, 0] + .25 * sin(P[:, 2] * .8), .6) - .5) * ss(H0 - 2, H0 - 5, P[:, 1])
            b9, c0_ = (b, a) if up else (b, c); l = P - b9; e = nz((c0_ - b9) * [1, 0, 1]); u = l @ e; L9 = np.linalg.norm((c0_ - b9) * [1, 0, 1]); v = clip(u / L9, 0, 1.15); yc = b9[1] + (c0_[1] - b9[1]) * v; v = 1 - v if up else v; n = np.cross(V(0, 1, 0), e); wl = .55 * sin(u * 2.3 + .12 * P[:, 1]); tl = (11.5 * ss(1.15, -.1, v) + 1.5) if up else 2.2 + 7.6 * ss(0., .55, v) * (1 - .30 * ss(.7, 1.1, v)); dn = np.abs(l @ n + wl * ss(0, 4, yc - P[:, 1])) - 1.15 + .35 * ss(0, 6, yc - P[:, 1]); q = np.maximum(dn, np.maximum(np.maximum(P[:, 1] - yc, yc - tl - P[:, 1]), np.maximum(-.6 - u, u - L9 * .97)))
            if age and not up: d = np.minimum(d, smin(d1 - 2.6 + .3 * t1, d2 - 2.3 - .5 * t2 - .35 * (ridge(t2 * 3 + .6 * np.arctan2(P[:, 2] - c[2], P[:, 0] - c[0]), .7) - .5), .6)); continue
            d = np.minimum(d, smin(m, q + (.5 * (ridge(u * .42 + .2 * sin(P[:, 1] * .2), .7) - .5) if up else 0), .45))
        return d
    FU = heri(id, SW); ft = cKDTree(FU)
    def fuchi(P): dd = np.full(len(P), 9.); g = ft.query(P, distance_upper_bound=3.)[0]; k = np.isfinite(g); dd[k] = g[k]; return dd - .52 - .16 * noise(P, .5, 77)   # 薄い布の縁を、石の厚みで巻く
    sh = S9 - A0; KAKE = [((-12.6, 29.2, -1.), (-.80, .62, .25), 21), ((4.3, 10.5, 2.6), (.80, .15, .55), 24)]
    HIBI = [[(-9.9, 16.5, .2), (-8.8, 13.5, .9), (-9.2, 8., .6), (-8.4, 3.5, .2)], [(2.2, 29., .3), (.6, 25., .8), (1.5, 21., .9), (.2, 14.5, .6), (.9, 9., .15)]]
    def karada9(P):
        d = koromo(P)
        if 'hiza' in c9:   # 立てた膝：衣が腿から張って、膝から床へ落ちる
            a, b, c = [V(*v) for v in c9['hiza']]; d1, t1 = seg(P, a, b); d2, t2 = seg(P, b, c); g = ridge(np.arctan2(P[:, 0] - b[0], P[:, 2] - b[2] + 3) * 2.6 + .1 * sin(P[:, 1] * .4), .65); d = smin(d, smin(d1 - 4.3 + .7 * t1, d2 - 3.6 - .9 * t2 - .7 * (g - .6) * ss(0, .25, t2), 1.2), 1.4); d3, t3 = seg(P, S9 + V(-4.2, -14, 1.5), V(S9[0] - 5.2, 3.6, c9['hiza'][1][2] - 6.5)); d = smin(d, d3 - 4.0 + .2 * t3 - .5 * (ridge(P[:, 0] * .42 + .1 * P[:, 1], .7) - .5), 1.6)
        d = smin(d, kata(P), .8); d = smin(d, gaitou(P), .15); d = smin(d, sode(P), .12); d = smin(np.minimum(d, DF(P)) if id != 'ashi' else d, fuchi(P), .3)
        for c, n, sd in (KAKE[1:] if age else KAKE[:1] if "hiza" in c9 else KAKE): d = np.maximum(d, kakera(P, V(*c) + sh, n, 0, sd))
        for i, l in enumerate([[(a + sh[0], b + sh[1], c) for a, b, c in l] for l in (HIBI[:1] if 'hiza' in c9 else HIBI)]): d = np.maximum(d, hibi(P, l, .34, 30 + i * 5, S9[2] - 1.2))
        return NB(P, smin(DN(P), np.maximum(d + .10 * noise(P, 1.1, 8), FP(P) - .7 - (9 * ss(.9, .1, sode(P)) if sg else 0)), .5))
    ya = np.arange(-24, 24, .5); HX, HZ = np.meshgrid(ya, ya, indexing='ij'); hh = h(HX, HZ) > 2.5; hh &= HZ > c9['G'][2] - 9.4; lo = V(min(S9[0] - 10.2, HX[hh].min() if id != "ashi" else -15), -3.2, c9['G'][2] - 9.4); hi = V(max(S9[0] + 10.9, HX[hh].max() + .6), max(H0 + 2.6, age[1][1] + 3 if age else 0), (c9['hiza'][1][2] + 5.5) if 'hiza' in c9 else S9[2] + 13.3)
    if age: lo[0] = min(lo[0], age[0][0] - 3.4); hi[2] = max(hi[2], age[1][2] + 3.4)
    if sg: hi[0], hi[2] = max(hi[0], sg['hiji'][0] + 3.6), max(hi[2], te2[2] + 2.5)
    e = sdf(karada9, lo, hi, .29 if H0 > 40 else .27); put(e, c9['n'], 1, '体')
    cm, hm = (lo + hi) / 2, (hi - lo) / 2
    def soto(P): d = fuchi(P); q = np.maximum(np.abs(P[:, 0] - cm[0]) - hm[0], np.abs(P[:, 2] - cm[2]) - hm[2]); return np.maximum(d, -q - .6)   # 体の箱より外へ流れた裾の縁
    e = sdf(soto, (-25, -1, -25), (25, H0 + 1, 10), .36); put(e, 1500, 1, '縁')
    # ---- 手：剣の柄の上に、重ねた両手（人の手の下地）
    def te9(s, ox, oy, oz):   # 太い指を四本揃えて柄頭へ掛けた手。甲の筋・節・爪まで
        def f(P):
            q = P - TE - V(ox, oy, oz); W9 = V(s * 2.9, .75, -1.9); d = np.full(len(P), 9.); g = np.full(len(P), 9.)
            for i, x in enumerate(np.array([-1.5, -.5, .5, 1.5]) * .80):
                u = i if s < 0 else 3 - i; L9 = (1.9, 2.25, 2.35, 2.0)[u]; k0 = V(x, 1.42 - .10 * (x + .2 * s) ** 2, 1.9); k1 = k0 + V(-s * .04, -.55, .95); k2 = k1 + V(-s * .06, -L9 * .58, .12); k3 = k2 + V(-s * .03, -L9 * .42, -.22)
                d0, t0 = seg(q, W9 + V(0, 0, x * .35), k0); d = smin(d, d0 - .62 + .12 * t0, .35); m = np.full(len(P), 9.)
                for a, b, r0, r1 in ((k0, k1, .48, .40), (k1, k2, .43, .33), (k2, k3, .36, .22)): e, t = seg(q, a, b); m = smin(m, e - r0 - (r1 - r0) * t, .06)
                m = smin(m, np.linalg.norm(q - k1 - V(0, .05, .05), axis=1) - .47, .06); m = smin(m, np.linalg.norm(q - k2 - V(0, .05, .03), axis=1) - .39, .05); m = smin(m, np.linalg.norm(q - k0 - V(0, .1, 0), axis=1) - .58, .12); g = smin(g, m, .05)
            e, t = seg(q, W9 * .6 + V(0, .1, .4), V(-s * -2.0, .55, 1.9)); th = e - .58 + .1 * t; e, t = seg(q, V(s * 2.0, .55, 1.9), V(s * 1.9, -.75, 2.5)); th = smin(th, e - .46 + .08 * t, .1)
            return smin(smin(d, g, .22), th, .2)
        return f
    for a in (() if age else ((-1, -.35, .45, .25), (1, .75, -.55, -.15))): c = TE + V(*a[1:]); e = sdf(te9(*a), c + V(-4.2, -3.2, -3.4), c + V(4.2, 3, 4.4), .13); put(e, 1000, 0, '手')
    bd = bd if sg else nz(yoko(id, K9[3:6])) if age else V(0, -1, 0); gx = gx9 if sg else V(.90, 0, .44) if not age else yoko(id, K9[:3]); gx = nz(gx - bd * (gx @ bd)); gz = np.cross(gx, -bd); c0 = K0 if age else TE + V(.1, 0, 1.0); NG = float(np.linalg.norm(V(*sg['tip']) - c_)) if sg else 37. if age else (c0[1] + 1.5) / -bd[1]; kx = 1.25 if age else 1.
    if age:
        for n, mage, oya, org, Y, Z in (('R', [(1.30, 1.55, .95), (1.38, 1.60, 1.0), (1.42, 1.62, 1.0), (1.75, 1.75, 1.2)], (.35, .75, .5), tek, Yh, Zh), ('L', [(.35, .50, .30), (.42, .55, .35), (.48, .60, .35), (.52, .62, .35)], (.05, .25, .15), te2, nz(te2 - S9 - V(8.3, -9.8, .6) + V(0, -3, .5)), None)):
            if sg and n == 'L': mage, oya, Y, Z = [(1.10, 1.40, .80), (1.14, 1.42, .82), (1.18, 1.44, .85), (1.22, 1.46, .88)], (.25, .55, .40), YL, ZL
            p, I = te(n, mage, hiraki=.02 if n == 'R' else .10, oya=oya, ude=.04, lv=1, tekubi=0.)
            print('手の幅', n, np.percentile(p[:, 0], (0, 1, 5, 50, 95, 99, 100)).round(3))
            if n == 'R': lo9 = -.034; p = p.copy(); k9 = (p[:, 1] > .03) & (p[:, 0] < lo9); p[k9, 0] = lo9 + (p[k9, 0] - lo9) * .22   # 垂れた小指を、拳の内へ畳む
            if Z is None: Z = nz(V(.95, 0, .30)); Z = nz(Z - Y * (Z @ Y))
            X = np.cross(Y, Z); M = np.stack([X, Y, Z]); p = (p + vnorm(p, I) * .0016) * hk
            put((p @ M + org, I), 1100, 0, '手')
    def ken(P):   # 柄頭の玉・柄・端の広がった鍔・真ん中に溝のある広い刃
        l = P - c0; x, y, z = l @ gx, -(l @ bd), l @ gz; x, y, z = x / kx, y, z / kx; ax = np.abs(x); d = np.maximum(np.hypot(x, z) - .72 - .08 * sin(y * 7), np.maximum(y - .4, -hl - .2 - y)); d = np.minimum(d, ell(np.stack([x, y, z], 1), (0, .25, 0), (1.55, 1.1, 1.3)))
        gh = .50 + .55 * ss(3.4, 5.6, ax); g = np.maximum(np.maximum(np.abs(y + hl) - gh, np.abs(z) - .8 + .05 * ax), ax - 5.7); g = smin(g, ell(np.stack([x, y, z], 1), (0, -hl, 0), (1.7, 1.25, 1.15)), .3)
        t = -y - hl; wd = 2.05 - min(.035, .9 / NG) * t; b = np.maximum(np.abs(z) * 1.25 + ax * .46 - wd * .46, np.maximum(-t, y + hl)); b = np.maximum(b + .10, ax - wd + .34); b = b if sg else np.maximum(b, -np.maximum(np.maximum(ax - .42, .30 - np.abs(z)), t - 15)); b = np.maximum(b, -NG - y); b = np.maximum(b, (ax * 1.9 + (-NG - y) + .2) * .5) if age else b; return np.minimum(np.minimum(d, g), b) + (.0 if sg else .03) * noise(P, 1.3, 4)
    Q9 = np.array([c0 - bd * 2, c0 + bd * (NG + .5)]); e = sdf(ken, np.maximum(Q9.min(0) - [6.5, 2, 6.5], [-99, -7. if sg else -.5, -99]), Q9.max(0) + [6.5, 2, 6.5], .17 if H0 < 31 and not age else .19); put(e, 2500 if sg else 1900 if age else 1300, 0, '剣')
    # ---- 足もとに、冠から落ちて刺さった牙（当たりの地図には、ここに前から壁がある）
    if 'kiba' in c9:
        ka, kb = [V(*v) for v in c9['kiba']]
        def kiba(P): d, t = seg(P, ka, kb); an = np.arctan2(P[:, 0] - (ka + kb)[0] / 2, P[:, 2] - (ka + kb)[2] / 2); return (d - 1.75 * (1 - t) ** .8 - .05 + .12 * sin(an * 4)) * .8 + .18 * noise(P, .8, 41)
        e = sdf(kiba, np.minimum(ka, kb) * [1, 0, 1] - [3.5, 0, 3], np.maximum(ka, kb) + [3.5, 1.5, 3], .22); put(e, 260, 0, '牙')
    return L
def jougai(L, h):  # 当たりからのはみ出しと、頂の高さの差を数える
    for (P, I), n, nu, nm in L: H = h(P[:, 0], P[:, 2]); o = P[:, 1] - H; k = (o > .5); print('%-4s 点 %6d 三角 %6d  はみ出し %.1f%%  最大 %.1f  x %.1f..%.1f y %.1f..%.1f z %.1f..%.1f' % (nm, len(P), len(I), k.mean() * 100, o.max(), *[f(P[:, i]) for i in range(3) for f in (np.min, np.max)]))
if __name__ == '__main__':
    D, id = sys.argv[1:3]; L = make(D, id); jougai(L, atari(D, id)); yaku(id, L, D, sys.argv[3:])
