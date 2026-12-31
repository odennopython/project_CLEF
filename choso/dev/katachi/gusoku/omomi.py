# 重みの付け直し（docs/96 §3）：①固い物（鉄・骨・漆・木）は一枚一骨 ②腰から下がる物・大袖・背の荷は揺れの骨（js/yure.js の SUJI・HOKA と同じ置き方）
#  python3 omomi.py [名,名…]　元の重みは MOTO の commit から読む（何度流しても同じ）。kata.py で形を作り直した時は「--ima」で今の資産から
import sys, io, subprocess
from yomi import *
from scipy.spatial import cKDTree
MOTO = 'cc88ea5b'; MOTO9 = {**dict.fromkeys(SOROI, '731ac1655b'), 'sabi': '049c0c9d13', **dict.fromkeys('h_shiokaki h_karamochi h_moriuchi h_ashigakure h_mizusao h_hatamochi h_souken h_roban h_haimaki h_yakigama h_kagite h_ishikatsugi h_kagefumi h_hyouzuchi h_tsuraraya h_yukikaki h_ono h_yari h_yumi h_moyai h_sato h_hitsugi h_junrei'.split(), 'f10357040d'), 'h_yari': 'd73c0b7965', 'h_junrei': 'd73c0b7965', 'h_ashigakure': '34aa3acf0c', 'h_yumi': '34aa3acf0c', **dict.fromkeys('h_hama h_kaihori h_okuri'.split(), '425e0f91dd'), 'honuno': 'a18bdb7284'}; KATAI = {0, 1, 2, 7, 8, 9, 10, 11, 12, 14, 16, 17, 18, 22, 23, 24, 25, 27, 28, 29, 33, 34, 35, 40, 41}
# MOTO9：作り直した組は、kata.py が書いたままの形を commit して、その番号を入れる。GARA：腿と袖の仕立て（0 縫い目と当て布 1 刺し子 2 紐で締める 3 革の前当て）
GARA = dict(sabi=3, moraiki=2, kujira=0, kamome=1, rofu=3, ami=0, hasu=2, tsurigane=1, rousoku=1, torikago=3, haguruma9=3, kabutogani=2, warabocchi=2, konoe=1, nanazao=0, todai=0, noubi=2, taruhi=3, enrai=2, hikishio=0, mumei=1, ryuurin=3, kaerazu=0)
# 体の芯の三つの型（docs/96 §10）：omo 広い肩と厚い脛・karu 締まった腰と細い脚・nuno 間。値は 肩の張り, 腰の締め, ふくらはぎ・前腕の張り, 肩当ての大きさ
SHIN9 = dict(omo=(.075, .020, .20, 1.10), karu=(.030, .085, .08, 1.0), nuno=(.045, .045, .13, 1.0)); KATA9 = {**dict.fromkeys('sabi konoe noubi rofu kabutogani haguruma9 todai ryuurin tsurigane nanazao'.split(), 'omo'), **dict.fromkeys('enrai mumei hikishio ami hasu kamome torikago kaerazu'.split(), 'karu')}
AN = np.arange(8) * np.pi / 4; YO0 = 21; YOSE = .85; SODE = {'L': 37, 'R': 38}; SE, MAE = 39, 40
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def suji(P):  # 布：まわりは隣り合う二筋、上下は 腰→上の節→下の節
    a = np.arctan2(P[:, 0] / .165, P[:, 2] / .135) / (np.pi / 4) % 8; k = np.floor(a).astype(int) % 8; t = a - np.floor(a); t = t * t * (3 - 2 * t) * .5 + t * .5; y = P[:, 1]; up = ss(1.0, .90, y); lo = ss(.775, .655, y); W = np.zeros((len(P), 41)); r = np.arange(len(P))
    for kk, w in ((k, 1 - t), ((k + 1) % 8, t)): np.add.at(W, (r, YO0 + kk * 2), w * up * (1 - lo)); np.add.at(W, (r, YO0 + kk * 2 + 1), w * up * lo)
    W[:, 0] += 1 - up; m = W.max(1); g = m > .98; W[g] *= .98; W[g, YO0 + ((k[g] + 1) % 8) * 2] += .02; return W   # 布は、必ず二本より多い骨に（一本だけの点は固い板として、脚の外へ押し出さない）
def tume(W):  # 四本に絞って 255 へ
    o = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, o, 1); w = w / w.sum(1, keepdims=True); q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1); o = np.where(q > 0, o, 0); return o.astype(np.uint8), q.astype(np.uint8)
def hirogari(P, a, b):  # 芯 a-b のまわりを、どれだけ囲んでいるか（度）
    a, b = np.array(a), np.array(b); d = (b - a) / np.linalg.norm(b - a); u = np.cross(d, [0, 0, 1.]); u /= np.linalg.norm(u); v = np.cross(d, u); h = P - a; an = np.sort(np.degrees(np.arctan2(h @ v, h @ u))); g = np.diff(np.r_[an, an[0] + 360]); return 360 - g.max()
def komono(p, K, I, n0, gara, na, SA9=[]):
    """遊ぶ距離で点に見える小さな物を、組ごとに四つ：緒の結び目（垂れ二本）、大きな鋲、鉄の環、ほつれた当て布。いちばん外の面に載せ、そこの点と同じ重みで動かす"""
    q = np.random.RandomState(sum(ord(c_) * (i_ + 3) for i_, c_ in enumerate(na)) % 99991); V, F, M, S9, W9 = [], [], [], [], []; P0 = p[:n0]; idn = K['am'][:n0, 0]; T = cKDTree(P0); nv = [len(p)]
    def oku(v, f, m, si, sw, uv=None): V.append(v); F.append(np.asarray(f) + nv[0]); nv[0] += len(v); M.append(np.tile(np.array(m, np.uint8), (len(v), 1))); S9.append(np.tile(si, (len(v), 1))); W9.append(np.tile(sw, (len(v), 1)))
    def kuda(L, rad, k=6):  # 線に沿う管
        L = np.asarray(L, float); t = np.gradient(L, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; u = np.cross(t, [.3, .2, 1.]); u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-9; w = np.cross(t, u); a = np.arange(k) / k * 2 * np.pi; rad = np.broadcast_to(rad, len(L)); v = (L[:, None] + rad[:, None, None] * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None])).reshape(-1, 3)
        f = [[i * k + j, i * k + (j + 1) % k, (i + 1) * k + j] for i in range(len(L) - 1) for j in range(k)] + [[(i + 1) * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k] for i in range(len(L) - 1) for j in range(k)]; return v, f
    basho = [(.45, 1.36, 0), (-.62, 1.20, 1), (.95, 1.03, 0), (-.30, 1.02, 2), (.10, 1.40, 1), (2.6, 1.28, 0), (-2.4, 1.05, 2)]; q.shuffle(basho); basho = basho[:4]; syu = [0, 1, 3, 2]
    for (a, y, _), k9 in zip(basho, syu):
        a = a + (q.rand() - .5) * .35; y = y + (q.rand() - .5) * .06; d = np.array([np.sin(a), 0, np.cos(a)]); h = P0 - [0, y, -.01]; al = h @ d; lat = np.linalg.norm(h - al[:, None] * d, axis=1); m = (lat < .022) & (al > .05) & (al < .30) & (np.abs(P0[:, 0]) < .24) & ~np.isin(idn, [9, 21, 5, 30, 13, 15]); m[SA9] = 0
        if m.sum() < 2: continue
        i = np.flatnonzero(m)[al[m].argmax()]; o = P0[i] - 0 * d; nn = d; sx = np.cross([0, 1, 0], nn); up = np.array([0, 1., 0]); si, sw = K['si'][i], K['sw'][i]; pt = lambda x_, y_, z_: o + sx * x_ + up * y_ + nn * z_
        if k9 == 0:  # 結び目
            for s in (1, -1): t = np.linspace(0, 1, 7); L = np.array([pt(s * .030 * np.sin(np.pi * u) * (1 - .1 * u), .016 * np.sin(2 * np.pi * u) * s * .6 + .010 * np.sin(np.pi * u), .010 + .006 * np.sin(np.pi * u)) for u in t]); oku(*kuda(L, .0062), [3, 120, 0, 0], si, sw); L = np.array([pt(s * (.004 + .020 * u), -.010 - (.075 + .03 * (s > 0)) * u, .009 + .004 * np.sin(3 * u)) for u in t]); oku(*kuda(L, np.r_[np.full(6, .0052), .0080]), [3, 120, 0, 0], si, sw)
            oku(*kuda([pt(0, .010, .010), pt(0, .002, .018), pt(0, -.010, .010)], [.007, .012, .007], 7), [3, 120, 0, 0], si, sw)
        elif k9 in (1, 2):  # 鋲の打った座金／鉄の環
            if k9 == 1: a9 = np.arange(10) / 10 * 2 * np.pi; R9 = [(.021, .002), (.020, .006), (.012, .0075), (.010, .013), (.004, .0165)]; v = np.array([pt(np.sin(b) * r_, np.cos(b) * r_, z_) for r_, z_ in R9 for b in a9]); f = [[i * 10 + j, (i + 1) * 10 + j, i * 10 + (j + 1) % 10] for i in range(4) for j in range(10)] + [[(i + 1) * 10 + j, (i + 1) * 10 + (j + 1) % 10, i * 10 + (j + 1) % 10] for i in range(4) for j in range(10)]; oku(v, f, [2 if q.rand() < .5 else 7, 200, 0, 2], si, sw)
            else: t = np.linspace(0, 2 * np.pi, 13); oku(*kuda([pt(np.sin(b) * .021, -.020 + np.cos(b) * .021, .009 + .004 * np.cos(b)) for b in t], .0042), [7, 180, 0, 2], si, sw); oku(*kuda([pt(0, .016, .004), pt(0, .004, .014), pt(0, -.004, .006)], .0075, 5), [44, 150, 0, 0], si, sw)
        else:  # ほつれた当て布：四角と、縁から出る糸
            w, hh = .030 + .012 * q.rand(), .026 + .010 * q.rand(); g_ = np.linspace(-1, 1, 5); v = np.array([pt(x_ * w + .004 * np.sin(y_ * 7 + a), y_ * hh + .004 * np.sin(x_ * 9), .0055 - .003 * (x_ * x_ + y_ * y_) / 2 - 3.2 * (x_ * w) ** 2) for y_ in g_ for x_ in g_]); f = [[i * 5 + j, i * 5 + j + 1, i * 5 + j + 5] for i in range(4) for j in range(4)] + [[i * 5 + j + 5, i * 5 + j + 1, i * 5 + j + 6] for i in range(4) for j in range(4)]; oku(v, f, [46, 210, 0, 0], si, sw)
            for z_ in range(5): x_ = -w + 2 * w * (z_ + .5) / 5; oku(*kuda([pt(x_, -hh + .002, .004), pt(x_ + .003, -hh - .010, .006), pt(x_ + .005 * (q.rand() - .5), -hh - .016 - .014 * q.rand(), .004)], [.0022, .0018, .0008], 3), [3, 160, 0, 0], si, sw)
    if not V: return p, K, I
    v = np.concatenate(V); f = np.concatenate(F); m = len(v); nn = np.zeros((nv[0], 3)); al = np.r_[p, v]; fn = np.cross(al[f[:, 1]] - al[f[:, 0]], al[f[:, 2]] - al[f[:, 0]]); [np.add.at(nn, f[:, k], fn) for k in range(3)]; nn = nn[len(p):]; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
    K['uv'] = np.r_[K['uv'], np.c_[v[:, 0] * 4 + .3, v[:, 1] * 4].astype(np.float16)]; K['nao'] = np.r_[K['nao'], np.c_[np.round(nn * 126), np.full(m, 112)].astype(np.int8)]; K['am'] = np.r_[K['am'], np.concatenate(M)]; K['si'] = np.r_[K['si'], np.concatenate(S9)]; K['sw'] = np.r_[K['sw'], np.concatenate(W9)]; return al, K, np.r_[I, f]
def nikuzuke(r, gara=0, na9=''):
    """主人公の具足だけ：①腰のくびれを太らせる ②腿と二の腕の無地の筒を細かく割り、膝と股・肘に寄る襞と、膝上の膨らみを本当の形で起こす（質は 50 番）"""
    p = r['p'].copy(); g = lambda x, w: np.exp(-(x / w) ** 2); W = np.zeros((len(p), 21)); [np.add.at(W, (np.arange(len(p)), r['si'][:, k]), r['sw'][:, k] / 255.) for k in range(4)]
    tr = W[:, :3].sum(1) + W[:, [9, 17]].sum(1) * (p[:, 1] > .80); f = np.clip(tr, 0, 1) * np.where(p[:, 1] > 1.10, g(p[:, 1] - 1.10, .125), g(p[:, 1] - 1.10, .19)); ka9, ko9, ha9, so9 = SHIN9[KATA9.get(na9, 'nuno')]; mune = np.clip(tr, 0, 1) * g(p[:, 1] - 1.37, .13); kosi = np.clip(tr, 0, 1) * g(p[:, 1] - 1.085, .085); near = np.hypot(p[:, 0], p[:, 2]) < .27
    p[:, 0] *= 1 + ka9 * mune + (.030 * f - ko9 * kosi) * near; p[:, 2] = p[:, 2] * (1 + ka9 * .9 * mune * near + (.055 * f - ko9 * .8 * kosi) * near)   # 胸を張り、腰を締める
    for s_, q_ in (('L', 1), ('R', -1)):  # 肩当て・袖は、張った胸の分だけ外へ
        wa = np.clip(W[:, BI['arm' + s_]] * 1.5, 0, 1) * ss(1.18, 1.36, p[:, 1]); p[:, 0] += q_ * wa * ka9 * .24; A = np.array(J0['arm' + s_]); hd = wa * np.isin(r['am'][:, 0], [0, 1, 2, 7, 8, 12, 24]); p += (p - A) * (hd * (so9 - 1))[:, None]
        for a_, b_ in (('fore', 'hand'), ('shin', 'foot')):  # 前腕と脛：上三分の一が張り、手首と足首で締まる
            A, B = np.array(J0[a_ + s_]), np.array(J0[b_ + s_]); d = B - A; l = np.linalg.norm(d); d /= l; h = p - A; tt = (h @ d) / l; v = h - (h @ d)[:, None] * d; rr = np.linalg.norm(v, axis=1); f9 = np.clip(W[:, BI[a_ + s_]] * 1.2, 0, 1) * (rr < .17) * (g(tt - .30, .20) * ha9 * 1.25 - g(tt - .82, .14) * .10); p += v * f9[:, None]
    for s_ in "LR":   # 腿は一割半、すねは一割絞る（太く短い脚に見えていた）
        for a_, b_, k_, t0, t1 in (('thigh', 'shin', .15, .10, .86), ('shin', 'foot', .06, .10, .86)):
            A, B = np.array(J0[a_ + s_]), np.array(J0[b_ + s_]); d = B - A; l = np.linalg.norm(d); d /= l; h = p - A; tt = (h @ d) / l; v = h - (h @ d)[:, None] * d; rr = np.linalg.norm(v, axis=1); wt = W[:, BI[a_ + s_]] if a_ == 'shin' else W[:, BI['thigh' + s_]] * (W[:, 0] < .03)
            f = k_ * np.clip(wt * 1.3, 0, 1) * ss(t0 - .12, t0 + .12, tt) * ss(t1 + .14, t1 - .10, tt) * (rr < .16); p -= v * f[:, None]
    ka = np.isin(r['am'][:, 0], list(KATAI)); c = tsunagi(r['p'], r['i']); K = {k: r[k] for k in ('uv', 'nao', 'am', 'si', 'sw')}; I = r['i']; SAYA_ = np.unique(I[r['j']['parts']['saya'][0] // 3:sum(r['j']['parts']['saya']) // 3]) if 'saya' in r['j'].get('parts', {}) else []; tc = c[I[:, 0]]; nn = K['nao'][:, :3] / 127.   # tc：三角の塊の番号（割って足した三角は -1）
    for j in np.unique(c): x = np.flatnonzero(c == j); f4 = np.isin(r['am'][x, 0], [4, 43]); K['am'][x[f4], 2] = (int(j) * 97 + 41) % 200 + 20   # 布は塊ごとに褪せを変える（一色に見せない）
    for j in np.unique(c):
        x = np.flatnonzero(c == j); 
        if len(x) < 150 or len(x) > 700 or ka[x].mean() > .1 or not np.isin(r['am'][x, 0], [4, 43, 44, 46]).mean() > .9: continue
        s_ = 'L' if p[x, 0].mean() > 0 else 'R'; w = W[x].mean(0); asi = w[BI['thigh' + s_]] > .6; ude = w[BI['arm' + s_]] > .6
        if not (asi or ude): continue
        A, B = (np.array(J0[('thigh' if asi else 'arm') + s_]), np.array(J0[('shin' if asi else 'fore') + s_])); d = B - A; l = np.linalg.norm(d); d /= l
        if hirogari(p[x], A, B) < 270 or np.ptp((p[x] - A) @ d) < .22: continue
        t = tc == j; T_ = I[t]; I = I[~t]; tc = tc[~t]
        for _ in range(1):  # 辺の真ん中で割る（同じ所の点は、同じ所へ割れる）
            e = np.sort(np.r_[T_[:, [0, 1]], T_[:, [1, 2]], T_[:, [2, 0]]], 1); u, iv = np.unique(e, axis=0, return_inverse=True); iv = iv.ravel() + len(p); m = len(T_); ab, bc, ca = iv[:m], iv[m:2 * m], iv[2 * m:]; p = np.r_[p, (p[u[:, 0]] + p[u[:, 1]]) / 2]; nn = np.r_[nn, nn[u[:, 0]] + nn[u[:, 1]]]
            for k in K: K[k] = np.r_[K[k], K[k][u[:, 0]] if k in ('am', 'si', 'sw') else ((K[k][u[:, 0]].astype(float) + K[k][u[:, 1]]) / 2).astype(K[k].dtype)]
            q = np.zeros((len(u), 21)); a0 = len(p) - len(u)
            for k in range(4):
                for z in (0, 1): np.add.at(q, (np.arange(len(u)), K['si'][u[:, z], k]), K['sw'][u[:, z], k] / 510.)
            K['si'][a0:], K['sw'][a0:] = tume(np.pad(q, ((0, 0), (0, 20)))); T_ = np.r_[np.c_[T_[:, 0], ab, ca], np.c_[ab, T_[:, 1], bc], np.c_[ca, bc, T_[:, 2]], np.c_[ab, bc, ca]]
        x = np.unique(T_); h = p[x] - A; tt = (h @ d) / l; v = h - (h @ d)[:, None] * d; rr = np.linalg.norm(v, axis=1, keepdims=True); v = v / np.maximum(rr, 1e-6); e1 = np.cross(d, [0, 0, 1.]); e1 /= np.linalg.norm(e1); an = np.arctan2(v @ np.cross(d, e1), v @ e1); sd = 1.7 if s_ == 'L' else 4.1
        y = lambda ph: np.abs(np.sin(ph)) ** 1.6 * 2 - 1; hi = 1. if asi else .72   # 尾根が細く、谷が広い襞
# 膝当て・肘当ての帯（下の 2 割）では布を内へ引く。膝（肘）の裏に寄って前へ扇に開く皺＋裾を絞った袋の膨らみ。縦の筋は付けない（筋肉に見える）
        ur = np.pi if asi else 0.; fa = np.cos(an - ur); ph = tt * 8.5 + .85 * fa + .30 * np.sin(an * 2 + sd) + .18 * np.sin(an * 5 + sd * 2)
        o = .0068 * hi * y(np.pi * ph) * (g(tt - .93, .24) * (.55 + .45 * fa) + .35 * g(tt - .10, .16)) + .0042 * hi * y(np.pi * (tt * 3.1 + an / np.pi * 1.0 + sd)) * g(tt - .48, .24) + .005 * hi * g(tt - .64, .14); o = o + ((.0085 * np.abs(np.sin(np.pi * (tt - .06) / .20)) - .0060) * hi * (tt < .74) if gara == 2 else 0); hz = ss(.74, .84, tt); o = o * (1 - hz) + (np.minimum(o, 0) * .5 - .0075) * hz; en = np.clip(np.minimum(tt - tt.min(), tt.max() - tt) / .07, 0, 1); p[x] += v * (o * en)[:, None]; K['am'][x, 0] = 50; K['am'][x, 2] = gara * 60; K['am'][x, 3] = 0 if asi else 1; K['uv'][x] = np.c_[an / 6.2832 + .5, tt].astype(np.float16); sm = np.zeros((len(p), 3)); fn = np.cross(p[T_[:, 1]] - p[T_[:, 0]], p[T_[:, 2]] - p[T_[:, 0]]); [np.add.at(sm, T_[:, k], fn) for k in range(3)]
        ke = np.unique(np.round(p[x] / 1e-4).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); S9 = np.zeros((ke.max() + 1, 3)); np.add.at(S9, ke, sm[x]); q = S9[ke]; q /= np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-9); sg = np.sign((q * nn[x]).sum()); K['nao'][x, :3] = np.round(q * sg * 126).astype(np.int8); K['nao'][x, 3] = np.clip(K['nao'][x, 3] * .55 + 58 + 2200 * (o - .013 * hi * g(tt - .72, .15)), 25, 127).astype(np.int8); I = np.r_[I, T_]; tc = np.r_[tc, np.full(len(T_), -1)]
    # 胴着：胴の内側を、胸から腰まで切れ目なくつなぐ布の筒。段が開いても、中が空洞に見えない（三角 480）
    NA, YS = 24, np.linspace(1.40, .90, 11); pt = p[:len(tr)]; mt = (tr > .6) & (pt[:, 1] > .86) & (pt[:, 1] < 1.44); q = pt[mt]; aq = np.arctan2(q[:, 0], q[:, 2]); rq = np.hypot(q[:, 0], q[:, 2]); R = np.full((len(YS), NA), np.nan); an = np.arange(NA) / NA * 2 * np.pi
    for a_, y_ in enumerate(YS):
        for b_ in range(NA):
            m = (np.abs(q[:, 1] - y_) < .045) & (np.abs((aq - an[b_] + np.pi) % (2 * np.pi) - np.pi) < .24)
            if m.any(): R[a_, b_] = np.percentile(rq[m], 4)
    base = 1 / np.sqrt((np.sin(an) / .150) ** 2 + (np.cos(an) / .112) ** 2); R = np.where(np.isnan(R), base, np.clip(R - .010, base * .80, base * 1.25))
    for _ in range(2): R = (R * 2 + np.roll(R, 1, 1) + np.roll(R, -1, 1)) / 4; R[1:-1] = (R[1:-1] * 2 + R[:-2] + R[2:]) / 4
    G9 = np.stack([np.sin(an) * R, np.repeat(YS[:, None], NA, 1), np.cos(an) * R], -1).reshape(-1, 3); n0_ = len(p); w9 = np.zeros((len(G9), 41)); yy = G9[:, 1]; w9[:, 2] = ss(1.14, 1.30, yy); w9[:, 0] = ss(1.12, .97, yy); w9[:, 1] = 1 - w9[:, 0] - w9[:, 2]; s9, q9 = tume(np.maximum(w9, 0)); k = np.arange(len(YS) - 1)[:, None] * NA + np.arange(NA); k2 = np.arange(len(YS) - 1)[:, None] * NA + (np.arange(NA) + 1) % NA; F9 = np.r_[np.c_[k.ravel(), (k + NA).ravel(), k2.ravel()], np.c_[k2.ravel(), (k + NA).ravel(), (k2 + NA).ravel()]] + n0_
    ng = G9 * [1, 0, 1]; ng /= np.linalg.norm(ng, axis=1, keepdims=True); p = np.r_[p, G9]; K['uv'] = np.r_[K['uv'], np.c_[np.tile(an / 6.2832, len(YS)), np.repeat(np.linspace(0, 1, len(YS)), NA)].astype(np.float16)]; K['nao'] = np.r_[K['nao'], np.c_[np.round(ng * 126), np.full(len(G9), 88)].astype(np.int8)]; K['am'] = np.r_[K['am'], np.tile(np.array([4, 0, 0, 0], np.uint8), (len(G9), 1))]; K['si'] = np.r_[K['si'], s9]; K['sw'] = np.r_[K['sw'], q9]; I = np.r_[I, F9]; r['tsutsu'] = n0_
    p, K, I = komono(p, K, I, len(tr), gara, na9, np.asarray(SAYA_, int))
    if 'saya' in r['j'].get('parts', {}):   # 鞘は索引の終わりに置く決まり（yoroi.js が、始まりより後ろを描かない）
        P_ = r['j']['parts']['saya']; S_ = np.isin(I[:, 0], SAYA_) & np.isin(I[:, 1], SAYA_); I = np.r_[I[~S_], I[S_]]; P_[0] = int((~S_).sum() * 3); P_[1] = int(S_.sum() * 3)
    lo = p.min(0) - 1e-4; sz = np.ptp(p, axis=0) + 2e-4; r['j']['lo'] = [round(float(z), 6) for z in lo]; r['j']['sz'] = [round(float(z), 6) for z in sz]; r.update(K); r['q'] = np.zeros((len(p), 4), np.uint16); r['q'][:, :3] = np.round((p - lo) / sz * 65535); r['p'] = p; r['i'] = I; return r
def omomi(r, yu=True, am=None, momo9=None):
    p = r['p']; c0 = c = tsunagi(p, r['i']); n = len(p); W = np.zeros((n, 41)); [np.add.at(W, (np.arange(n), r['si'][:, k]), r['sw'][:, k] / 255.) for k in range(4)]; am = r['am'] if am is None else am; ids = am[:, 0]; ka = np.isin(ids, list(KATAI)); O = W.copy(); c = c0 * 2 + ka.astype(int); cs = np.unique(c); # 布と鉄がつながった塊は、鉄だけを一枚に分ける
    X = {j: np.flatnonzero(c == j) for j in cs}
    B = {n_: i for n_, i in BI.items()}; info = {}
    for j in cs:
        x = X[j]; w = O[x].mean(0); lo, hi = p[x].min(0), p[x].max(0); m = p[x].mean(0); kat = ka[x].mean() > .5; leg = w[B['thighL']] + w[B['thighR']]; kind = None; sm = max(w[B['thighL']], w[B['thighR']]) / max(leg, 1e-6)
        s = 'L' if m[0] > 0 else 'R'; maku = hirogari(p[x], J0['thigh' + s], J0['shin' + s]) if sm > .8 and len(x) > 8 else 0
        if yu and hi[1] < 1.08 and lo[1] < .93 and (leg > .20 or w[0] > .5 and lo[1] < .88) and w[0] > .025 and w[B['shinL']] + w[B['shinR']] < .45 and not (maku > 215) and hi[1] > .60: kind = 'koshi'
        elif w[B['armL']] + w[B['armR']] > .6 and hi[1] < 1.56 and lo[1] > 1.02 and len(x) > 8 and hirogari(p[x], J0['arm' + s], J0['fore' + s]) < 200 and kat and yu: kind = 'sode'
        elif yu and not kat and w[B['chest']] + w[B['spine']] + w[0] + w[B['clavL']] + w[B['clavR']] > .85 and (m[2] < -.185 or m[2] > .20) and hi[1] - lo[1] > .06 and hi[0] - lo[0] < .30: kind = 'se' if m[2] < 0 else 'mae'
        info[j] = (kind, kat, w, m, hi - lo, len(x))
    # 大きい塊から決め、薄い縁・紐・鋲は、いちばん近い大きい塊に合わせる
    def koma(j): k, kat, w, m, sz, nn = info[j]; return sz[1] < .035 and nn < 60 or np.sort(sz)[1] < .045
    big = [j for j in cs if not koma(j)]; sml = [j for j in cs if koma(j)]; done = {}
    def kataku(j):  # 一枚一骨
        k, kat, w, m, sz, nn = info[j]; x = X[j]
        if k == 'koshi': a = int(np.round(np.arctan2(m[0] / .165, m[2] / .135) / (np.pi / 4))) % 8; b = YO0 + a * 2 + (1 if p[x, 1].max() < .74 else 0)
        elif k == 'sode': b = SODE['L' if m[0] > 0 else 'R']
        else:
            v = w.copy()
            for s in 'LR': v[B['shin' + s]] += v[B['thigh' + s]] * (abs(v[B['shin' + s]] - v[B['thigh' + s]]) < .3) * 1.; v[B['fore' + s]] += v[B['arm' + s]] * (abs(v[B['fore' + s]] - v[B['arm' + s]]) < .3) * 1.; v[B['chest']] += v[B['clav' + s]] * .8 * (abs(m[0]) < .09)
            if v[B['footL']] + v[B['footR']] > .4: return
            b = int(v.argmax())
            if b == B['spine'] and p[x, 1].min() < 1.0 and p[x, 1].max() < 1.10: b = B['hips']   # 腰の輪は腰布と一緒に回る（背骨に付けると、境に黒い隙間が開く）
        W[x] = 0; W[x, b] = 1
    for j in big:
        k, kat, w, m, sz, nn = info[j]; x = X[j]; wide = k == 'koshi' and hirogari(p[x], [0, 1, 0], [0, 0, 0]) > 100
        if (ids[x] == 9).mean() > .5 and k: W[x] = 0; W[x, 0] = 1   # 鞘は腰に固く
        elif k == 'koshi' and kat and wide and p[x, 1].max() > .90 and p[x, 1].min() > .80: W[x] = 0; W[x, 0] = 1   # 腰をひと回りする鉄の輪は、腰に固く
        elif k == 'koshi' and (not kat or wide): W[x] = suji(p[x])
        elif k == 'mae' or k == 'se': b = MAE if k == 'mae' else SE; t = ss(p[x, 1].max(), p[x, 1].max() - .16, p[x, 1])[:, None]; W[x] = O[x] * (1 - t); W[x, b] += t[:, 0]
        elif kat: kataku(j)
    for j in cs:
        k, kat, w, m, sz, nn = info[j]; x = X[j]
        if yu and k is None and not kat and w[B['spine']] + w[0] + w[B['chest']] > .8 and p[x, 1].min() < 1.02: t = ss(1.10, 1.00, p[x, 1])[:, None]; W[x] *= 1 - t; W[x, 0] += t[:, 0]
    if big and sml:
        y = np.concatenate([X[j] for j in big]); T = cKDTree(p[y])
        for j in sml:
            k, kat, w, m, sz, nn = info[j]; x = X[j]; d, q = T.query(p[x]); 
            if d.min() > .035: 
                if k == 'koshi': W[x] = suji(p[x])
                elif kat: kataku(j)
                continue
            ww = W[y[q]]
            if not kat and max(sz) > .10: W[x] = ww if k != 'koshi' else suji(p[x]) if hirogari(p[x], [0, 1, 0], [0, 0, 0]) > 100 else ww; continue
            v = ww.mean(0); b = int(v.argmax()); W[x] = 0
            if v[b] > .75 or kat and k != 'koshi': W[x, b] = 1
            else: W[x] = v / v.sum()   # 布に付いた鋲や輪：全部の点を同じ重みで
    # 大袖の縁の筋・下がる氷柱・鋲は、必ずその袖と同じ骨に（別に動くと、縁だけが宙に残る）
    if yu:
        for s_ in 'LR':
            sd = [j for j in cs if info[j][0] == 'sode' and (info[j][3][0] > 0) == (s_ == 'L')]
            if not sd: continue
            Ts = cKDTree(p[np.concatenate([X[j] for j in sd])]); A_, F_ = np.array(J0['arm' + s_]), np.array(J0['fore' + s_]); e_ = (F_ - A_) / np.linalg.norm(F_ - A_)
            for j in cs:
                k, kat, w, m, sz, nn = info[j]; x = X[j]
                if k == 'sode' or not kat or w[B['arm' + s_]] < .45: continue
                h_ = p[x] - A_; r_ = np.linalg.norm(h_ - (h_ @ e_)[:, None] * e_, axis=1); d_ = Ts.query(p[x])[0]
                if np.median(r_) > .100 and d_.min() < .030 and hirogari(p[x], A_, F_) < 215: W[x] = 0; W[x, SODE[s_]] = 1
    # 鉄のすぐ上下の布・縄は、その鉄と一緒に動く（別々に動くと刺さる）。境は布の面に沿ってならす
    from scipy.sparse import coo_matrix
    kt = np.array([info[j][1] for j in cs]); kd = {j: info[j][0] for j in cs}; hard = np.isin(c, cs[kt]); soft = ~hard; fo = O[:, [B['footL'], B['footR'], B['toeL'], B['toeR'], B['head']]].sum(1) > .5
    if yu is not None and hard.sum() > 50 and soft.any():
        hv = np.flatnonzero(hard); sv = np.flatnonzero(soft & ~fo); d, q = cKDTree(p[hv]).query(p[sv], k=4); w4 = 1 / (d + .004) ** 2; T_ = (W[hv[q]] * w4[..., None]).sum(1) / w4.sum(1)[:, None]; k = (ss(.040, .014, d[:, 0]) * YOSE)[:, None]; W1 = W.copy(); W1[sv] = W[sv] * (1 - k) + T_ * k
        u, inv = np.unique(np.round(p / 2e-4).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); f = inv[r['i']]; m = len(u); e = np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]; G = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (m, m)).tocsr(); G.data[:] = 1; de = np.maximum(1, np.asarray(G.sum(1)).ravel())
        Wu = np.zeros((m, 41)); nu = np.bincount(inv, minlength=m); np.add.at(Wu, inv, W1); Wu /= np.maximum(nu, 1)[:, None]
        for _ in range(3): Wu = .5 * Wu + .5 * (G @ Wu) / de[:, None]
        W[sv] = Wu[inv[sv]]
    # 塊ごとに、三角と点の向きを外向きへそろえる（袖・腕・脛・前立ては両方そろって内向きだった。両面で描くので光は合うが、裏張りと上向きの粉の判定が逆になる）
    I = r['i']; tc = c0[I[:, 0]]; nf = r['nao'][:, :3].astype(float); ura = 0
    ST = [('hips', 'chest'), ('chest', 'head')] + [(a + s_, b_ + s_) for s_ in 'LR' for a, b_ in (('arm', 'fore'), ('fore', 'hand'), ('thigh', 'shin'), ('shin', 'foot'))]; SA = np.array([J0[a] for a, _ in ST]); SB = np.array([J0[b_] for _, b_ in ST]); SB[1] = [0, 1.75, .01]; SD = SB - SA
    for q in np.unique(tc):
        t = np.flatnonzero(tc == q); x = np.unique(I[t]); P = p[I[t]]; key = np.unique(np.round(p[x] / 2e-4).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); mp = np.zeros(n, int); mp[x] = key; f = mp[I[t]]; e = np.sort(np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]], 1); e = e[e[:, 0] != e[:, 1]]; cn = np.unique(e, axis=0, return_counts=True)[1]; fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); m = P.mean(1)
        if (cn == 1).mean() < .01: g = ((m - m.mean(0)) * fn).sum() < 0   # 閉じた塊：中身の体積の符号
        else:
            h = m[:, None] - SA; tt = np.clip((h * SD).sum(2) / (SD * SD).sum(1), 0, 1); v = h - tt[..., None] * SD; k_ = np.linalg.norm(v, axis=2).argmin(1); k_[:] = np.bincount(k_).argmax(); v = v[np.arange(len(m)), k_]; g = (v * fn).sum() < 0
        if g: I[t] = I[t][:, [0, 2, 1]]; r['nao'][x, :3] = np.clip(-r['nao'][x, :3].astype(int), -127, 127); ura += len(t)
    r['i'] = I; r['ura'] = ura / len(I)
    if 'tsutsu' in r: z = r.pop('tsutsu'); W[z:z + 264] = O[z:z + 264]
    r['si'], r['sw'] = tume(W); r['yu'] = bool((r['si'][r['sw'] > 0] >= 21).any()); return r, info
if __name__ == '__main__':
    A = [a for a in sys.argv[1:] if a[:2] != '--']; L = A[0].split(',') if A else SOROI + [f[:-5] for f in sorted(os.listdir(YO)) if f[:2] == 'h_' and f.endswith('.json')]; T = os.environ.get('GU_TMP', '/tmp/gu_moto') + '/'; os.makedirs(T, exist_ok=True)
    for na in L:
        d = YO
        if '--ima' not in sys.argv:
            d = T
            for e in ('.json', '.bin'): open(T + na + e, 'wb').write(subprocess.run(['git', 'show', f'{MOTO9.get(na, MOTO)}:choso/dev/shisan/assets/yoroi/{na}{e}'], cwd=H, capture_output=True, check=True).stdout)
        r = yoroi(na, d); sono = na.startswith('h_') or na == 'honuno'; r = r if sono else nikuzuke(r, GARA.get(na, 0), na); r, info = omomi(r, not sono); na == 'honuno' and r['j'].update(hs=[[51351, 8448], [60759, 6872]], hide=[]); r['j'].pop('yu', 0)
        if r['yu']: r['j']['yu'] = 1
        kaku(na, r); u = {}
        for k, kat, *_ in info.values(): u[k] = u.get(k, 0) + 1
        print(na, u, '内向きだった三角 %.0f%%' % (100 * r['ura']))
