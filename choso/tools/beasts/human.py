"""人の体から作る獣。実物に近い人体（Blender Studio Human Base Meshes, CC0）を手足ごとに姿勢を付け、距離場へ起こして彫り直す"""
import os
from core import *
H = os.environ.get('CHOSO_HERO', '/tmp/claude-0/s/678062605581/scratchpad/hero') + '/c/'
SKIN, CLOTH, ROPE, HAIR, WET, NAIL, WOOD, IRON, BARN = 'skin', 'cloth', 'rope', 'hair', 'wet', 'nail', 'wood', 'iron', 'barn'
SRC = dict(hips=(0, .955, -.005), spine=(0, 1.06, -.01), chest=(0, 1.22, -.02), neck=(0, 1.425, -.012), head=(0, 1.512, .022), htop=(0, 1.684, .03), arm=(.163, 1.352, -.010), fore=(.292, 1.088, -.006), hand=(.378, .878, .062), kn=(.419, .796, .111), thigh=(.086, .886, .012), shin=(.134, .468, -.012), foot=(.170, .072, -.058), toe=(.236, .016, .062))
_B = {}
def base(lv=2):
    if lv not in _B:
        z = np.load(H + f'body{lv}.npz'); v = z['v'].astype(float); b0 = np.load(H + 'body0.npz')['v']; v[:, 0] -= (b0[:, 0].min() + b0[:, 0].max()) / 2; q = z['q']; W = np.load(H + f'bw{lv}.npy').astype(np.float32); names = [str(x) for x in np.load(H + 'bwn.npy')]; f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); _B[lv] = (v, f, W, names)
    return _B[lv]
def wsum(W, names, *ks): return W[:, [i for i, n in enumerate(names) if any(n == k or (k.endswith('*') and n.startswith(k[:-1])) for k in ks)]].sum(1)
def fr3(d, r): d = nrm(d); r = np.asarray(r, float); r = nrm(r - d * (r @ d)); return np.stack([d, r, np.cross(d, r)], 1)
def bendpt(S, W, A_, B_, pole):
    """二節の間の点（肘・膝）"""
    S, W = A(*S), A(*W); d = W - S; Ln = np.linalg.norm(d); u = d / Ln; Ln = min(Ln, (A_ + B_) * .998); c = np.clip((A_ ** 2 + Ln ** 2 - B_ ** 2) / (2 * A_ * Ln), -1, 1); p = A(*pole); p = nrm(p - u * (p @ u)); return S + u * A_ * c + p * A_ * np.sqrt(1 - c * c), S + u * Ln
FINGERS = ('index', 'middle', 'ring', 'little')
def limb(side, S, E, W, hd, palm, k=1., thick=1., curl=.1, spread=.0, leg=False):
    """腕（脚）一本を、肩 S・肘 E・手首 W・手の向き hd・掌の向き palm に合わせた面と、骨の位置を返す。k は長さ、thick は太さ"""
    v, f, Wt, nm = base(); s = 1 if side == 'L' else -1; m = A(s, 1, 1); J = {n: A(*SRC[n]) * (m if n in ('arm', 'fore', 'hand', 'kn', 'thigh', 'shin', 'foot', 'toe') else 1) for n in SRC}
    a, b, c, e = ('thigh', 'shin', 'foot', 'toe') if leg else ('arm', 'fore', 'hand', 'kn'); ks = [a + side, b + side, c + side] + ([e + side] if leg else [f_ + '*' for f_ in FINGERS] + ['thumb*']); T = [A(*S), A(*E), A(*W)]
    sel = wsum(Wt, nm, *([a + side, b + side, c + side, e + side] if leg else [a + side, b + side, c + side] + [f'{q}{i}{side}' for q in FINGERS + ('thumb',) for i in range(3)])); g0 = (sel > .02) & (v[:, 0] * s > .02) & ((v[:, 1] < 1.02) if leg else True)
    h0 = np.cross(J[b] - J[a], J[c] - J[b]); h1 = np.cross(T[1] - T[0], T[2] - T[1]); h0 = h0 if np.linalg.norm(h0) > 1e-4 else A(1, 0, 0)
    if np.linalg.norm(h1) < 1e-4: h1 = np.cross(T[1] - T[0], A(*palm))
    R1 = fr3(T[1] - T[0], h1) @ fr3(J[b] - J[a], h0).T; R2 = fr3(T[2] - T[1], h1) @ fr3(J[c] - J[b], h0).T
    # 手の向き：甲の法線は、人差し指と小指の付け根の並びから
    if leg: d0 = J['toe'] - J['foot']; d0[1] = 0; n0 = A(0, -1, 0)
    else: d0 = A(.419, .796, .111) * m - J['hand']; ac = (A(.410, .805, .130) - A(.411, .786, .062)) * m; n0 = np.cross(d0, ac) * s
    R3 = fr3(A(*hd), A(*palm)) @ fr3(d0, n0).T; kk = np.linalg.norm(T[1] - T[0]) / np.linalg.norm(J[b] - J[a]), np.linalg.norm(T[2] - T[1]) / np.linalg.norm(J[c] - J[b])
    def seg(P, o, d, R, t, kl): u = nrm(d); q = P - o; al = q @ u; pr = q - al[:, None] * u; return (al[:, None] * u * kl + pr * k * thick) @ R.T + t
    wa, wb, wc = wsum(Wt, nm, a + side), wsum(Wt, nm, b + side), wsum(Wt, nm, *([c + side, e + side] if leg else [c + side] + [f'{q}{i}{side}' for q in FINGERS + ('thumb',) for i in range(3)])); wr = np.maximum(0, 1 - wa - wb - wc); P = seg(v, J[a], J[b] - J[a], R1, T[0], kk[0]) * (wa + wr)[:, None] + seg(v, J[b], J[c] - J[b], R2, T[1], kk[1]) * wb[:, None]
    Hv = v - J[c]; Hv = Hv.copy()
    if not leg and (curl or spread):
        for q, fn in enumerate(FINGERS):
            for i in range(3):
                jb = [(.410, .805, .130), (.419, .796, .111), (.419, .789, .088), (.411, .786, .062)][q] if i == 0 else {0: ((.420, .783, .148), (.420, .760, .160)), 1: ((.430, .769, .123), (.432, .739, .136)), 2: ((.430, .759, .098), (.428, .733, .106)), 3: ((.419, .764, .066), (.420, .744, .072))}[q][i - 1]
                w = wsum(Wt, nm, *[f'{fn}{j}{side}' for j in range(i, 3)])[:, None]; o = A(*jb) * m - J[c]; ax = nrm(np.cross(d0, n0)); an = curl * (.6 if i == 0 else 1.); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); Rr = np.eye(3) + np.sin(an) * K + (1 - np.cos(an)) * K @ K
                if i == 0 and spread: n1 = nrm(n0); an2 = spread * (q - 1.4) * -.5 * s; K2 = np.array([[0, -n1[2], n1[1]], [n1[2], 0, -n1[0]], [-n1[1], n1[0], 0]]); Rr = Rr @ (np.eye(3) + np.sin(an2) * K2 + (1 - np.cos(an2)) * K2 @ K2)
                Hv = Hv + ((Hv - o) @ Rr.T + o - Hv) * w
    P += ((Hv * k * thick ** .5) @ R3.T + T[2]) * wc[:, None]
    # 肩から先だけを残し、付け根は一点へ畳んで閉じる
    t = ((v - J[a]) @ nrm(J[b] - J[a])); off = ~g0 | ((wa + wb + wc) < .66) | (t < -.035); P[off] = T[0] - nrm(T[1] - T[0]) * .020 * k; ff = f[~(off[f].all(1))]; u, i = np.unique(ff, return_inverse=True); tip = T[2] + nrm(A(*hd)) * k * (.27 if leg else .19); kn = T[2] + R3 @ ((A(.419, .792, .100) * m - J['hand']) if not leg else (J['toe'] - J['foot'])) * k
    return P[u], i.reshape(-1, 3), dict(a=T[0], b=T[1], c=T[2], f=kn, tip=tip)
def trunk(R, t, k=1., fat=(1, 1, 1), neck=None, head=None, arms=True, legs=True, belly=0.):
    """胴と頭。R=胴の向き(3x3) t=胸骨の下(0,1.22,-.02)の行き先。neck/head は体に対する追加の回転(3x3)。腕と脚は付け根で閉じる"""
    v, f, Wt, nm = base(); v = v.copy(); o = A(*SRC['chest']); kp = np.ones(len(v), bool)
    for s, n in ((1, 'L'), (-1, 'R')):
        m = A(s, 1, 1); a = A(*SRC['arm']) * m; b = A(*SRC['fore']) * m; w = wsum(Wt, nm, 'arm' + n, 'fore' + n, 'hand' + n, *[f'{q}{i}{n}' for q in FINGERS + ('thumb',) for i in range(3)]); far = (w > .5) & (((v - a) @ nrm(b - a)) > .05); v[far] = a + nrm(b - a) * .085
        a = A(*SRC['thigh']) * m; b = A(*SRC['shin']) * m; w = wsum(Wt, nm, 'thigh' + n, 'shin' + n, 'foot' + n, 'toe' + n); far = (w > .5) & (((v - a) @ nrm(b - a)) > .04); v[far] = a + nrm(b - a) * .07
    if belly: c = A(0, 1.06, .06); g = np.exp(-((v - c) ** 2 / A(.12, .12, .10) ** 2).sum(1)); v += (v - A(0, 1.06, -.04)) * g[:, None] * belly
    P = v * 1.; wn, wh = wsum(Wt, nm, 'neck')[:, None], wsum(Wt, nm, 'head')[:, None]; Rn = np.eye(3) if neck is None else neck; Rh = Rn @ (np.eye(3) if head is None else head); jn, jh = A(*SRC['neck']), A(*SRC['head']); jh2 = (jh - jn) @ Rn.T + jn; P = v * (1 - wn - wh) + ((v - jn) @ Rn.T + jn) * wn + ((v - jh) @ Rh.T + jh2) * wh
    F = A(*fat); go = lambda p: ((np.asarray(p) - o) * F * k) @ np.asarray(R).T + A(*t); Jn = {n: go(A(*SRC[n])) for n in ('hips', 'spine', 'chest', 'neck')}; Jn['head'] = go(jh2); Jn['htop'] = go((A(*SRC['htop']) - jh) @ Rh.T + jh2); hf = lambda p: go((A(*p) - jh) @ Rh.T + jh2)
    for s, n in ((1, 'L'), (-1, 'R')): Jn['arm' + n] = go(A(*SRC['arm']) * A(s, 1, 1)); Jn['thigh' + n] = go(A(*SRC['thigh']) * A(s, 1, 1))
    g = go(P); ok = f[(np.linalg.norm(np.cross(g[f[:, 1]] - g[f[:, 0]], g[f[:, 2]] - g[f[:, 0]]), axis=1) > 1e-10)]; u, i = np.unique(ok, return_inverse=True); return g[u], i.reshape(-1, 3), Jn, hf
def mesh_add(g, pid, v, f, k=0., grow=0., clip=None, dens=.45):
    """閉じた面を彫刻の層へ混ぜる。面の近くは点と法線から、遠くは塗り分けと距離変換で"""
    from scipy.spatial import cKDTree; from scipy.ndimage import label, binary_dilation, distance_transform_edt as edt
    h = g.h; tr = v[f]; n = np.cross(tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0]); ar = np.linalg.norm(n, axis=1) / 2; vn = np.zeros_like(v)
    for i in range(3): np.add.at(vn, f[:, i], n)
    vn = nrm(vn); kk = np.floor(ar / (h * h * dens) + .5).astype(int); R = np.random.default_rng(1); ix = np.repeat(np.arange(len(f)), kk); r = R.random((len(ix), 2)); q = np.sqrt(r[:, :1]); w = np.concatenate([1 - q, q * (1 - r[:, 1:]), q * r[:, 1:]], 1); P = np.concatenate([v, (tr[ix] * w[..., None]).sum(1)]); N = np.concatenate([vn, nrm((vn[f[ix]] * w[..., None]).sum(1))])
    I = np.round((P - g.lo) / h).astype(int); ok = ((I >= 1) & (I < g.n - 1)).all(1); band = np.zeros(g.n, bool); I = I[ok]; band[I[:, 0], I[:, 1], I[:, 2]] = 1; band = binary_dilation(band, iterations=4); C = np.argwhere(band); X = C * h + g.lo; D, J = cKDTree(P).query(X, k=5, workers=2); w = 1 / (D + h * .4) ** 2; w /= w.sum(1, keepdims=True); sd = ((X[:, None] - P[J]) * N[J]).sum(-1); sg = (np.sign(sd) * w).sum(1); near = (sd * w).sum(1); d = np.where(D[:, 0] < h * 2.2, near, np.where(sg > 0, 1, -1) * D[:, 0])
    F = np.full(g.n, 9., np.float32); F[band] = d; lb, m = label(~band); F[lb == lb[0, 0, 0]] = 9; ins = ~band & (lb != lb[0, 0, 0]) & (lb > 0); e = edt(~band).astype(np.float32) * h; F[~band & ~ins] = e[~band & ~ins] + h * 3.5; F[ins] = -e[ins] - h * 3.5; F = F - grow
    if clip is not None: _, p = g._sub(g.lo, g.lo + h * (g.n - 1)); F = smax(F, clip(p).astype(np.float32), .012)
    o = g.d; g.own.add(pid); g.id = np.where(F < o, pid, g.id).astype(np.int16); g.d = (smin(o, F, k) if k else np.minimum(o, F)).astype(np.float32); return F
def shell(g, pid, F, lo, hi, off, th, mask, k=0):
    """体に沿う布や帯。F は mesh_add の戻り値、mask(p) が負の所だけ"""
    sl, p = g._sub(lo, hi); d = np.maximum(np.abs(F[sl] - off(p) if callable(off) else F[sl] - off) - th, mask(p)).astype(np.float32); o = g.d[sl]; g.id[sl] = np.where(d < o, pid, g.id[sl]); g.d[sl] = smin(o, d, k) if k else np.minimum(o, d); g.own.add(pid)
def rope(g, pid, P, r, tw=60, k=.003, strands=3):
    """縒った縄を折れ線に沿わせる"""
    P = np.asarray(P, float); s0 = 0
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; Ln = np.linalg.norm(b - a); M = axes(b - a, (.3, .2, 1))
        def f(p, s0=s0): q = loc(p, a, M); t = np.clip(q[1], 0, Ln); an = np.arctan2(q[0], q[2]); return (L(q[0], q[1] - t, q[2]) - r * (1 + .16 * np.cos(an * strands + (s0 + t) * tw)))
        g.add(pid, f, *bb(a, b, r=r * 2), k=k); s0 += Ln
def ringpts(c, n, r, m=16, sq=1., ph=0., wob=0., seed=0):
    M = axes(n); R = np.random.default_rng(seed); t = np.linspace(0, 2 * pi, m + 1); w = R.normal(0, wob, m); w = np.r_[w, w[0]]; return np.array([c + M[0] * np.cos(a + ph) * r + M[2] * np.sin(a + ph) * r * sq + M[1] * q for a, q in zip(t, w)])
def on(F, g, P, off=0., it=6):
    """点を F の面から off の所へ寄せる"""
    P = np.array(P, float); sm = lambda q: map_coordinates(F, np.clip((q - g.lo) / g.h, 0, np.array(g.n) - 1).T, order=1); E = np.eye(3) * g.h
    for _ in range(it): d = sm(P) - off; G = nrm(np.stack([sm(P + E[i]) - sm(P - E[i]) for i in range(3)], 1) + 1e-9); P = P - G * np.clip(d, -.05, .05)[:, None]
    return P
def flesh(t, w, tone=(.27, .285, .27), livid=(.125, .105, .135), seed=0, wet=.35):
    """水に長く浸かった肌：白くふやけた高い所、紫の低い所、網目の血管、擦れた赤"""
    n1, n2, n3 = t.noise(4, 3, seed), t.noise(15, 3, seed + 1), t.noise(70, 2, seed + 2); c, h, r = t.tex('leather_white', 3.2, tone, .25, 1.4); a = ss(-.05, .32, n1 + .35 * (.6 - t.ao)); c = c * (1 - a[:, None]) + np.array(livid) * (.8 + .4 * h[:, None]) * a[:, None]
    v = np.abs(t.noise(11, 2, seed + 5) + .3 * n2); v = ss(.045, .0, v) * ss(-.1, .2, t.noise(5, 2, seed + 8)); c = c * (1 - .38 * v[:, None]) + np.array([.07, .085, .11]) * .38 * v[:, None]; red = ss(.18, .4, t.noise(8, 3, seed + 11)) * .5 + np.clip(-t.cav2 * 1.6 - .25, 0, .5); c = c * (1 - .5 * red[:, None]) + np.array([.24, .095, .075]) * .5 * red[:, None]
    grn = ss(.22, .42, t.noise(3, 3, seed + 15)); c = c * (1 - .4 * grn[:, None]) + np.array([.10, .11, .06]) * .4 * grn[:, None]; t.lay(w, c, np.clip(.46 + .3 * (r - .5) - .16 * ss(.0, .3, n2) * wet * 2, .2, .8), 0, h * .0007 + n3 * .0005 + n2 * .0012); t.lay(w * np.clip(t.cav2 * 2.2 - .12, 0, 1) * .75, (.050, .032, .030), .5)
def cloth(t, w, tint=(.085, .10, .115), scale=5., wear=.5, seed=0):
    c, h, r = t.tex('hessian_230', scale, tint, .35, 1.1); n = t.noise(6, 4, seed + 21); c = c * (.75 + .6 * ss(-.3, .3, n))[:, None]; t.lay(w, c, .86, 0, h * .0011 + n * .0016); t.lay(w * np.clip(-t.cav * 2 - .1, 0, 1) * wear, np.array(tint) * 2.4 + .02, .92); t.lay(w * np.clip(t.cav2 * 2, 0, 1) * .7, np.array(tint) * .25, .8)
def arm_part(g0, J, T, par, nm, root, side, S, W, hd, palm, k=1., thick=1., pole=(0, 1, 0), curl=.1, spread=0, h=None, jo=0., leg=False, host=None):
    """関節四つ（a 上腕 b 前腕 c 手 f 指）の腕を一層で起こす。戻り値は層と、面の距離"""
    ln = (.483, .446) if leg else (.294, .235); E, W = bendpt(S, W, ln[0] * k * 1., ln[1] * k * 1., pole); v, f, q = limb(side, S, E, W, hd, palm, k, thick, curl, spread, leg); g = g0.sub(*v[::50], r=.05 * k + .02, h=h); p = g.part(nm, SKIN, [nm + 'a', nm + 'b', nm + 'c', nm + 'f']); u0 = nrm(E - A(*S)); al = lambda q: sum((q[i] - S[i]) * u0[i] for i in range(3)); c1 = (.16 if leg else .115) * k
    if host is not None: ph = host.part(nm + 'root', SKIN, [root, nm + 'a']); mesh_add(host, ph, v, f, k=.035, clip=lambda q: al(q) - c1 - .03 * k)
    F = mesh_add(g, p, v, f, clip=None if host is None else (lambda q: np.maximum(c1 - .03 * k - al(q), -9)))
    if host is not None: _, q_ = g._sub(g.lo, g.lo + g.h * (g.n - 1)); g.d = g.d + (.0045 * ss(c1 + .035 * k, c1, al(q_))).astype(np.float32)
    for x in 'abcf': J[nm + x] = tuple(q[x])
    T[nm + 'a'], T[nm + 'b'], T[nm + 'c'], T[nm + 'f'] = tuple(E), tuple(W), tuple(q['f']), tuple(q['tip']); par.update({nm + 'a': root, nm + 'b': nm + 'a', nm + 'c': nm + 'b', nm + 'f': nm + 'c'}); return g, F, q

def handcrawler():
    """手繰り：脚の無い胴を、継ぎ足した六本の腕で運ぶ。綱を引き上げ続けた者"""
    h = .0052; J, T, par = {}, {}, {}; rx = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); y0 = .74
    v, f, Jn, hf = trunk(rx(np.radians(70)), (0, y0, .10), 1.12, (1.0, 1.0, .96), rx(np.radians(-34)), rx(np.radians(-30))); g = Sculpt(v.min(0) - .10, v.max(0) + (.10, .13, .12), h); b = g.part('trunk', SKIN, ['hips', 'body', 'neck', 'head']); F = mesh_add(g, b, v, f)
    J.update(body=tuple(Jn['chest']), hips=tuple(Jn['hips']), neck=tuple(Jn['neck']), head=tuple(Jn['head'])); T.update(body=tuple(Jn['neck']), hips=tuple(Jn['hips'] + nrm(Jn['hips'] - Jn['chest']) * .12), neck=tuple(Jn['head']), head=tuple(Jn['htop'])); par.update(hips='body', neck='body', head='neck')
    # 痩せ：肋の間が落ち、背骨が立つ
    up = nrm(Jn['neck'] - Jn['hips']); bk = A(0, 1, 0); 
    def gaunt(q):
        s = (q[0] - Jn['hips'][0]) * up[0] + (q[1] - Jn['hips'][1]) * up[1] + (q[2] - Jn['hips'][2]) * up[2]; x = np.abs(q[0]); rib = np.sin(s * 2 * pi / .040 + x * 9) * ss(.05, .09, x) * ss(.20, .12, x - .02) * ss(.13, .20, s) * ss(.52, .42, s); ver = np.exp(-(x / .013) ** 2) * (.5 + .5 * np.sin(s * 2 * pi / .036)) * ss(.0, .06, s) * ss(.60, .5, s) * (q[1] > y0 + .02); return .0050 * rib + .010 * ver - .012 * np.exp(-((x - .085) / .03) ** 2) * ss(.02, .1, s) * ss(.2, .12, s)
    g.bump(gaunt, g.lo, g.lo + h * (g.n - 1), [b])
    # 目隠しの濡れ布と、結び目の垂れ
    e = hf((0, 1.578, .13)); ax = nrm(hf((0, 1.70, .045)) - hf((0, 1.50, .015))); cl_ = g.part('blind', CLOTH, ['head']); band = lambda p: np.abs((p[0] - e[0]) * ax[0] + (p[1] - e[1]) * ax[1] + (p[2] - e[2]) * ax[2] + .010 * np.sin(p[0] * 40)) - .030; shell(g, cl_, F, e - .22, e + .22, lambda p: .006 + .003 * np.sin((p[1] + p[2]) * 210 + p[0] * 25), .0045, band)
    kn = hf((.02, 1.63, -.085)); 
    for i, dx in enumerate((-.03, .035)): Q = bez(kn, kn + A(dx, .05, -.05), kn + A(dx * 2.2, -.14 - .05 * i, -.10), 7); g.add(cl_, lambda p: path(p, Q, np.linspace(.013, .019, 7), .004, .3, (0, .3, 1)), *bb(*Q, r=.04), k=.004)
    # 腰の断ち口：縛った布袋に、垂れる背骨と綱
    hp = Jn['hips']; dn = nrm(hp - Jn['chest']); sk = g.part('stump', CLOTH, ['hips']); s0 = hp + dn * .05
    def sack(p): q = loc(p, s0, axes(dn)); t = np.clip(q[1] / .24, 0, 1); a = np.arctan2(q[0], q[2]); r = .150 * (1 - .62 * t ** 1.6) + .008 * np.sin(a * 9 + t * 5) * (1 - t * .3) + .012 * np.sin(a * 4 + 1); return smax(L(q[0] * .86, q[2] * 1.12) - r, np.abs(q[1] - .09) - .13, .03) * .8
    g.add(sk, sack, *bb(s0, s0 + dn * .26, r=.22), k=.006); rp = g.part('tie', ROPE, ['hips'])
    for t, r in ((.06, .150), (.075, .146), (.15, .104)): rope(g, rp, on(g.d.copy(), g, ringpts(s0 + dn * t, dn, r, 18, .9, seed=int(t * 100), wob=.004), .006), .0095, 60)
    tail = g.sub(s0 + dn * .16, s0 + dn * .75 - A(0, .30, 0), r=.10); tp = tail.part('tail', ROPE, ['tail1', 'tail2', 'tail3']); Q = bez(s0 + dn * .18, s0 + dn * .42 - A(0, .06, 0), s0 + dn * .72 - A(0, .27, 0), 12); rope(tail, tp, Q, .019, 46)
    for i in range(5): R_ = np.random.default_rng(i); e1 = Q[-1] + A(R_.normal(0, .04), -.03, -.08 + R_.normal(0, .03)); tail.add(tp, lambda p: rcone(p, Q[-1], e1, .009, .003), *bb(Q[-1], e1, r=.02), k=.004)
    J.update(tail1=tuple(Q[0]), tail2=tuple(Q[4]), tail3=tuple(Q[8])); T.update(tail1=tuple(Q[4]), tail2=tuple(Q[8]), tail3=tuple(Q[-1])); par.update(tail1='hips', tail2='tail1', tail3='tail2')
    # 腕六本。前の二本は長く、胴の中ほどと腰に継いだ腕は太さも齢も違う
    sp = lambda t: Jn['hips'] + (Jn['neck'] - Jn['hips']) * t; SE = g.part('seam', ROPE, ['body']); arms = []
    for i, (t, wx, wy, hx, hz, k, th) in enumerate(((None, 0, 0, .50, .92, 1.30, 1.0), (.42, .155, .0, .74, .10, 1.42, .92), (.02, .125, .02, .56, -.58, 1.34, 1.08))):
        for s, n in ((1, 'L'), (-1, 'R')):
            S = Jn['arm' + n] if t is None else sp(t) + A(s * wx, wy, 0); fw = A(s * .28, 0, 1.) if i == 0 else A(s * 1, 0, .35) if i == 1 else A(s * .8, 0, -.45); W = A(s * hx, .085, hz); nm = f'A{i}{n}'; lg, FF, q = arm_part(g, J, T, par, nm, 'body' if i < 2 else 'hips', n if i != 1 else ('R' if n == 'L' else 'L'), S, W, nrm(fw), (0, -1, 0), k * (1 + .04 * s * (i - 1)), th, (s * .55, 1, -.1 if i == 0 else 0), .16, .5, h=.0050, host=g if t is None else None); arms.append(nm)
            # 継ぎ目：肉の土手と、粗い縫い
            if t is not None: d = nrm(A(*T[nm + 'a']) - S); c = S + d * .055; g.add(b, lambda p: ell(p, S - d * .01, (.062, .066, .070)), *bb(S, r=.12), k=.045)
            d = nrm(A(*T[nm + 'a']) - S); c = S + d * (.085 if t is not None else .10); rr = on(FF, lg, ringpts(c, d, .062, 20, 1, wob=.004, seed=i), .001); sm = lg.part('stitch' + nm, ROPE, [nm + 'a']); M = axes(d)
            for j in range(0, 20): o = rr[j]; z = d * .017 * (1 if j % 2 else .8); g2 = on(FF, lg, np.stack([o - z, o - z * .3, o + z * .3, o + z]), .0035); lg.add(sm, lambda p: path(p, g2, [.0030, .0044, .0044, .0030]), *bb(*g2, r=.02), k=.001)
            nlp = lg.part('band' + nm, CLOTH, [nm + 'b'])
            if (i + (s > 0)) % 2: a0, a1 = A(*J[nm + 'b']), A(*J[nm + 'c']); u = nrm(a1 - a0); Ln = np.linalg.norm(a1 - a0); shell(lg, nlp, FF, np.minimum(a0, a1) - .1, np.maximum(a0, a1) + .1, lambda p: .005 + .0025 * np.sin((sum((p[z] - a0[z]) * u[z] for z in range(3))) * 230 + p[0] * 60), .004, lambda p: np.abs(sum((p[z] - a0[z]) * u[z] for z in range(3)) - Ln * .72) - .062)
    # 濡れた髪：頭から前へ垂れる束。三節の骨で揺れる
    hr = g.sub(hf((0, 1.70, .03)), hf((0, 1.35, .28)) - A(0, .16, 0), r=.20, h=.0040); hr.dens = 1.6; hp_ = hr.part('hair', HAIR, ['hair1', 'hair2', 'hair3']); cap_ = g.part('scalp', HAIR, ['head']); R = np.random.default_rng(5); top = hf((0, 1.70, .02)); hu = [nrm(hf(q) - hf((0, 1.6, 0))) for q in ((1, 1.6, 0), (0, 2.6, 0), (0, 1.6, 1))]; h0 = hf((0, 1.6, 0))
    def line(p): q = [sum((p[i] - h0[i]) * u[i] for i in range(3)) / 1.12 for u in hu]; return (.030 + .055 * ss(-.02, .085, q[2]) - .075 * ss(.02, -.07, q[2]) + .010 * np.sin(q[0] * 90)) - q[1]
    shell(g, cap_, F, h0 - .24, h0 + .24, lambda p: .006 + .0028 * np.sin(np.arctan2(p[0] - top[0], p[2] - top[2]) * 34 + fbm(p, 18, 2) * 5), .006, line, .002)
    for i in range(110):
        a = R.uniform(.45, 2.9) * R.choice([-1, 1]); p0 = hf((np.sin(a) * .083, 1.632 + .02 * R.random(), .012 + np.cos(a) * .088)); ou = nrm(p0 - hf((0, 1.61, .01))); Lh = R.uniform(.20, .50) * (1 if abs(a) < 2 else .7); st0 = hf((np.sin(a) * .03, 1.69, .01 + np.cos(a) * .03)); wv = A(R.normal(0, .012), 0, R.normal(0, .012)); Q = np.concatenate([bez(st0, st0 * .4 + p0 * .6 + ou * .030, p0 + ou * .010, 5), bez(p0 + ou * .012, p0 + ou * .024 + wv - A(0, Lh * .4, 0), p0 + ou * .008 - wv + A(0, -Lh, 0), 6)[1:]]); r0 = R.uniform(.0050, .0090); (hr.add(hp_, lambda p: path(p, Q, np.r_[np.linspace(r0 * .7, r0, 4), np.linspace(r0, r0 * .30, 6)], .002), *bb(*Q, r=.03), k=.004))
    hc = nrm(hf((0, 1.60, .16)) - hf((0, 1.60, .02))); q0 = hf((0, 1.65, .07)); J.update(hair1=tuple(q0), hair2=tuple(q0 + hc * .05 - A(0, .13, 0)), hair3=tuple(q0 + hc * .06 - A(0, .27, 0))); T.update(hair1=J['hair2'], hair2=J['hair3'], hair3=tuple(q0 + hc * .06 - A(0, .42, 0))); par.update(hair1='head', hair2='hair1', hair3='hair2')
    def paint(t):
        w = t.m(SKIN); flesh(t, w, (.285, .300, .285), (.125, .105, .135), 0); 
        for i, (tone, sd) in enumerate((((.235, .235, .215), 31), ((.31, .325, .325), 47), ((.165, .150, .135), 63))): flesh(t, t.m(f'A{i}L', f'A{i}R'), tone, (.13, .095, .11), sd)
        hand = np.zeros(t.n, np.float32)
        for nm in arms: q = A(*T[nm + 'c']); hand = np.maximum(hand, t.m(nm) * ss(.17, .06, np.linalg.norm(t.P - q, axis=1)))
        n = t.noise(22, 3, 4); t.lay(hand * (.35 + .5 * ss(-.1, .3, n)), (.15, .058, .044), .5); t.lay(hand * ss(.06, .0, t.P[:, 1] + n * .03) * .8, (.045, .034, .028), .7)
        cloth(t, t.m(CLOTH), (.052, .070, .098), 5.5); rw = t.m(ROPE); c, hh, r = t.tex('hessian_230', 9., (.20, .155, .098), .5); t.lay(rw, c * (.5 + .5 * t.ao)[:, None], .85, 0, hh * .0012); t.lay(t.m('stitch*'), (.055, .038, .03), .6)
        hw = t.m(HAIR); st = np.sin(t.P[:, 0] * 900 + t.P[:, 1] * 60 + t.noise(30, 2) * 14); t.lay(hw, np.array([.020, .017, .015]) * (1 + .5 * st[:, None]), .34, 0, st * .0004); sl = np.clip(t.N[:, 1] * .8 + t.noise(9, 3, 7), 0, 1) * .25; t.lay(sl * w, (.42, .41, .38), .7); t.col *= (.55 + .45 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=26000, tex=2048, sharp=8, smooth=4, alias=dict(chest='body', handR='A0Rc', handL='A0Lc'), info=dict(kind='hands', legs=arms, soft=['tail1', 'tail2', 'tail3', 'hair1', 'hair2', 'hair3']))

# ---------- 二人・巨きな者・根付き ----------
def grip_rest(s, side_down=.35):
    """武器を握る手の向き：手は前、掌は内。柄の向き（親指の側）も返す"""
    hd = nrm(A(0, -side_down, 1)); palm = A(-s, 0, 0); return hd, palm, -s * np.cross(hd, palm)
def loin(g, pid, F, hips, y0, y1): shell(g, pid, F, hips - A(.35, .35, .35), hips + A(.35, .3, .35), lambda p: .007 + .004 * np.sin(p[1] * 150 + p[0] * 40 + p[2] * 25), .005, lambda p: np.maximum(p[1] - y1 - .012 * np.sin(p[0] * 20), y0 + .05 * np.abs(p[0]) * 4 - p[1]) * .8, .002)
def flap(g0, J, T, par, nm, root, top, dn, w, L_, tint=0, h=.005):
    """垂れ布。三節の骨で揺れる"""
    g = g0.sub(top, top + A(*dn) * L_, r=w * .7 + .04, h=h); p = g.part(nm, CLOTH, [nm + '1', nm + '2', nm + '3']); d = nrm(dn); M = axes(d, (0, 0, 1))
    def f(q): r = loc(q, top, M); t = r[1] / L_; ww = w * (1 + .10 * t) + .006 * np.sin(t * 40); return np.maximum(np.maximum(np.abs(r[2] + .012 * np.sin(r[0] / w * 5 + t * 3) * np.clip(t * 2, 0, 1)) - .0055, np.abs(r[0]) - ww), np.maximum(-r[1], r[1] - L_ - .02 * noise([r[0] * 1., r[0] * 0, r[0] * 0], 40))) * .8
    g.add(p, f, *bb(top, top + d * L_, r=w * 1.2 + .03)); 
    for i in range(3): J[f'{nm}{i+1}'] = tuple(top + d * L_ * i / 3); T[f'{nm}{i+1}'] = tuple(top + d * L_ * (i + 1) / 3); par[f'{nm}{i+1}'] = f'{nm}{i}' if i else root
    return [f'{nm}{i+1}' for i in range(3)]
def stitches(g, pid, F, P, d, ln, r=.0045):
    P = on(F, g, P, .001)
    for j, o in enumerate(P): z = nrm(d) * ln * (.8 + .4 * ((j * 7) % 3) / 2); q = on(F, g, np.stack([o - z, o - z * .35, o + z * .35, o + z]), r * 1.1); g.add(pid, lambda p: path(p, q, [r * .7, r, r, r * .7]), *bb(*q, r=.02), k=.001)

def backpullers():
    """背合わせの塩引き：背で縫われた二人。脚四本、腕四本。右手に塩切り鎌、左手に一本の曳き綱"""
    h = .0054; J, T, par = {}, {}, {}; Yr = np.diag([-1., 1, -1]); rx = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); th = np.radians(9); g = None; soft = []; arms = []; legs = []
    J['body'] = (0, .98, 0); T['body'] = (0, 1.2, 0); FS = []
    for m, (Rm, sz) in enumerate(((np.eye(3), 1), (Yr, -1))):
        sfx = '' if m == 0 else '2'; R = Rm @ rx(th); v, f, Jn, hf = trunk(R, Rm @ A(0, 1.245, .118), 1.0, (.97, 1, .93), rx(np.radians(8 if m == 0 else 24)), rx(np.radians(-6 if m == 0 else 10)))
        if g is None: g = Sculpt((-.44, .66, -.42), (.44, 1.86, .42), h)
        bn = ['body', 'chest' + sfx, 'neck' + sfx, 'head' + sfx]; pt = g.part('trunk' + sfx, SKIN, bn); F = mesh_add(g, pt, v, f, .020); FS.append((F, hf, Jn, pt)); J.update({'chest' + sfx: tuple(Jn['spine']), 'neck' + sfx: tuple(Jn['neck']), 'head' + sfx: tuple(Jn['head'])}); T.update({'chest' + sfx: tuple(Jn['neck']), 'neck' + sfx: tuple(Jn['head']), 'head' + sfx: tuple(Jn['htop'])}); par.update({'chest' + sfx: 'body', 'neck' + sfx: 'chest' + sfx, 'head' + sfx: 'neck' + sfx})
        for s, n in ((1, 'L'), (-1, 'R')):
            sx = s * sz; nm = f'G{m}{n}'; Sg = A(*Jn['thigh' + n]); W_ = A(sx * .150, .092, sz * .155); lg, FF, q = arm_part(g, J, T, par, nm, 'body', n, Sg, W_, (sx * .22, -.02, sz), (0, -1, 0), 1.0, 1.02, (sx * .25, 0, sz), leg=True, h=.0056, host=g); legs.append(nm)
            for a_, r_ in ((.80, .060), (.62, .056)): c0, c1 = A(*J[nm + 'b']), A(*J[nm + 'c']); c = c0 + (c1 - c0) * a_; pr = lg.part(f'wrap{nm}{int(a_*100)}', ROPE, [nm + 'b']); rope(lg, pr, on(FF, lg, ringpts(c, c1 - c0, r_, 14, wob=.006, seed=legs.index(nm) + int(a_ * 10)), .004), .0065, 90)
            nm = f'A{m}{n}'; Sg = A(*Jn['arm' + n]); tool = n == 'R'; hd, pl, up = (lambda q: (Rm @ q[0], Rm @ q[1], Rm @ q[2]))(grip_rest(s, .25 if tool else .7)); W_ = Rm @ (A(s * (.27 if tool else .20), 1.10 if tool else .98, .42 if tool else .36)); lg, FF, q = arm_part(g, J, T, par, nm, 'chest' + sfx, n, Sg, W_, hd, pl, 1.0, 1.0, tuple(Rm @ A(s * .8, -1, -.2)), 1.25, 0, h=.0046, host=g); arms.append(nm); G = A(*q['c']) + hd * .085 + nrm(pl) * .024
            if tool: # 塩切り鎌：短い柄に、厚い三日月
                tg = lg.sub(G - up * .16, G + up * .46 + hd * .40, r=.09, h=.0040); lg.layers.remove(tg); g.layers.append(tg); w = tg.part('haft' + nm, WOOD, [nm + 'c']); tg.add(w, lambda p: rcone(p, G - up * .15, G + up * .40, .0155, .0185) + .0012 * np.sin(p[1] * 180), *bb(G - up * .16, G + up * .42, r=.05)); bl = tg.part('blade' + nm, IRON, [nm + 'c']); t0 = G + up * .385; P = bez(t0 - hd * .03, t0 + hd * .20 + up * .10, t0 + hd * .40 - up * .10, 13, t0 + hd * .36 - up * .20) if 0 else bez(t0 - hd * .03 + up * .01, t0 + hd * .26 + up * .12, t0 + hd * .38 - up * .13, 13); wd = np.array([.022, .030, .034, .037, .039, .040, .040, .038, .035, .030, .024, .016, .004]); sd = np.cross(hd, up)
                def blade(p):
                    d = None
                    for i in range(12): a, b = P[i], P[i + 1]; dd = b - a; tt = np.clip(sum((p[j] - a[j]) * dd[j] for j in range(3)) / (dd @ dd), 0, 1); q_ = [p[j] - a[j] - tt * dd[j] for j in range(3)]; ww = wd[i] + (wd[i + 1] - wd[i]) * tt; z = sum(q_[j] * sd[j] for j in range(3)); r = np.sqrt(np.maximum(sum(c * c for c in q_) - z * z, 0)); e = np.maximum(r - ww, np.abs(z) - .0055 * (1.15 - r / ww)) * .8; d = e if d is None else np.minimum(d, e)
                    return d
                tg.add(bl, blade, *bb(*P, r=.06)); wr = tg.part('lash' + nm, ROPE, [nm + 'c']); [rope(tg, wr, ringpts(t0 - up * (.012 + .011 * i), up, .0225, 10), .0052, 120) for i in range(6)]
    # 背の縫い目：両脇に太い糸。腰布と、塩を曳く綱
    F0 = np.minimum(FS[0][0], FS[1][0]); st = g.part('stitch', ROPE, ['body', 'chest'])
    for s in (1, -1): P = np.array([[s * .20, y, .01 * np.sin(y * 40)] for y in np.linspace(.98, 1.44, 15)]); stitches(g, st, F0, P, (0, .25, 1), .040, .0055)
    lo = g.part('loin', CLOTH, ['body']); loin(g, lo, F0, A(0, .95, 0), .86, 1.035); by = g.part('belt', ROPE, ['body'])
    for i in range(3): rope(g, by, on(g.d.copy(), g, ringpts(A(0, 1.035 + .016 * i, 0), A(.03 * i, 1, 0), .22, 26, 1.1, wob=.003, seed=i), .006), .0085, 80)
    for m, (F, hf, Jn, pt) in enumerate(FS):
        sz = 1 - 2 * m; soft += flap(g, J, T, par, 'flapA' if m == 0 else 'flapB', 'body', A(0, 1.02, sz * .245), (0, -1, sz * .10), .085, .40); hr = g.part('hair' + str(m), HAIR, ['head' + ('2' if m else '')]); hu = [nrm(hf(q) - hf((0, 1.6, 0))) for q in ((1, 1.6, 0), (0, 2.6, 0), (0, 1.6, 1))]; h0 = hf((0, 1.6, 0)); line = lambda p, hu=hu, h0=h0: (lambda q: (.036 + .050 * ss(-.02, .085, q[2]) - .085 * ss(.02, -.07, q[2]) + .008 * np.sin(q[0] * 110)) - q[1])([sum((p[i] - h0[i]) * u[i] for i in range(3)) for u in hu]); shell(g, hr, F, h0 - .2, h0 + .2, lambda p: .005 + .003 * np.sin(np.arctan2(p[0] - h0[0], p[2] - h0[2]) * 40 + fbm(p, 20, 2) * 6), .0055, line, .002)
        kn = hf((0, 1.655, -.085)); g.add(hr, lambda p: ell(p, kn, (.034, .030, .034)) + .003 * np.sin(p[0] * 300 + p[1] * 120), *bb(kn, r=.06), k=.008); sh = g.part('sash' + str(m), ROPE, ['chest' + ('2' if m else '')]); sp_ = [Jn['armR'] * .55 + Jn['neck'] * .45 + A(0, .03, sz * .06), Jn['chest'] + A(-sz * .05, .05, sz * .14), Jn['spine'] + A(sz * .10, .0, sz * .13), Jn['hips'] + A(sz * .19, .09, sz * .05)]; pp = np.concatenate([bez(sp_[0], sp_[1], sp_[2], 9), [sp_[3]]]); rope(g, sh, on(F0, g, pp, .012), .0145, 52)
    
    for m, (F, hf, Jn, pt) in enumerate(FS): # 肋と背骨が浮く
        sz = 1 - 2 * m; rb = lambda q: (.0042 * np.sin((q[1] - np.abs(q[0]) * .55) * 2 * pi / .042) * ss(.03, .08, np.abs(q[0])) * ss(1.10, 1.16, q[1]) * ss(1.38, 1.30, q[1]) - .010 * np.exp(-((q[1] - 1.075) / .05) ** 2 - (q[0] / .12) ** 2) * ss(.0, .1, q[2] * sz)); g.bump(rb, g.lo, g.lo + h * (g.n - 1), [pt])

    def paint(t):
        w = t.m(SKIN); flesh(t, w, (.150, .108, .084), (.085, .060, .062), 3, .2); flesh(t, w * (t.P[:, 2] < 0), (.190, .180, .168), (.085, .078, .090), 22, .3); n1, n2 = t.noise(7, 4, 8), t.noise(26, 3, 9); cs, hs, rs = t.tex('salt', 2.2, (.66, .65, .62), .4); sl = np.clip(ss(.55, .05, t.P[:, 1] + n1 * .25) * .9 + ss(1.38, 1.5, t.P[:, 1] + n1 * .1) * ss(0, .5, t.N[:, 1]) * .8 + np.clip(t.cav2 * 1.5, 0, .4) + n2 * .9 + n1 * .8 - .12 - .45 * ss(1.50, 1.58, t.P[:, 1]), 0, 1); t.lay(sl * w * .92, cs * (.7 + .3 * t.ao)[:, None], .75, 0, hs * .0016 + n2 * .0008)
        cloth(t, t.m(CLOTH), (.055, .072, .098), 5.5); t.lay(t.m(CLOTH) * np.clip(sl + .15, 0, 1) * .7, (.52, .51, .48), .9); c, hh, r = t.tex('hessian_230', 9., (.22, .175, .115), .5); t.lay(t.m(ROPE), c * (.45 + .55 * t.ao)[:, None], .88, 0, hh * .0012); t.lay(t.m('stitch'), (.075, .05, .035), .7); st_ = np.sin(t.P[:, 0] * 700 + t.noise(30, 2) * 14); t.lay(t.m(HAIR), np.array([.030, .026, .023]) * (1 + .4 * st_[:, None]), .5, 0, st_ * .0004); t.lay(t.m(HAIR) * ss(.1, .4, n2) * .5, (.4, .39, .36), .8)
        wd = t.m(WOOD); c, hh, r = t.tex('wood', (12., 3., 12.), (.15, .10, .062)); t.lay(wd, c, .62, 0, hh * .001); ir = t.m(IRON); ci, hi, ri = t.tex('rusty_metal_04', 5, (.16, .13, .115), .7, 1.2); t.lay(ir, ci, .42 + .4 * (1 - ri), .75, hi * .0006); t.lay(ir * np.clip(-t.cav * 3 - .1, 0, 1), (.50, .49, .47), .22, .95); t.lay(ir * np.clip(n1 * 2 - .1, 0, .7), (.30, .28, .25), .85, .1); t.col *= (.5 + .5 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=30000, tex=2048, sharp=8, smooth=4, alias=dict(chest='chest', hips='body', handR='A0Rc', handL='A0Lc'), info=dict(kind='twin', legs=legs, arms=['A0R', 'A0L', 'A1R', 'A1L'], back=['A1R', 'A1L'], soft=soft))

def headsman():
    """纜切り（headsman）。人の丈で彫り、2倍に使う。腹の張った厚い胴、短い首、革の頭巾、首の鎖、腰の鈴の列、右手に幅広の斧"""
    h = .0058; J, T, par = {}, {}, {}; rx = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); v, f, Jn, hf = trunk(rx(np.radians(14)), (0, 1.235, .04), 1.02, (1.24, 1.0, 1.34), rx(np.radians(20)), rx(np.radians(-14)), belly=.42); hx0 = A(*Jn['head']); v = np.where(((v - hx0) @ A(0, 1, 0) > -.02)[:, None] & (np.linalg.norm(v - hx0, axis=1) < .26)[:, None], hx0 + (v - hx0) * A(.80, .92, .80), v); g = Sculpt((-.52, .62, -.42), (.52, 1.90, .56), h); tr = g.part('trunk', SKIN, ['hips', 'body', 'chest', 'neck', 'head']); F = mesh_add(g, tr, v, f)
    J.update(body=tuple(Jn['spine']), hips=tuple(Jn['hips'] + A(0, .04, 0)), chest=tuple((Jn['spine'] + Jn['chest']) / 2), neck=tuple(Jn['neck']), head=tuple(Jn['head'])); T.update(body=J['chest'], hips=tuple(Jn['hips'] - A(0, .1, 0)), chest=tuple(Jn['neck']), neck=tuple(Jn['head']), head=tuple(Jn['htop'])); par.update(hips='body', chest='body', neck='chest', head='neck'); legs, arms, soft = [], [], []
    for s, n in ((1, 'L'), (-1, 'R')):
        nm = 'G0' + n; lg, FF, q = arm_part(g, J, T, par, nm, 'hips', n, A(*Jn['thigh' + n]) + A(s * .015, .02, 0), A(s * .205, .092, .03 + .03 * s), (s * .30, -.02, 1), (0, -1, 0), 1.0, 1.42, (s * .30, 0, 1), leg=True, h=.0058, host=g); legs.append(nm); c0, c1 = A(*J[nm + 'b']), A(*J[nm + 'c']); Ln = np.linalg.norm(c1 - c0); u = nrm(c1 - c0); wr = lg.part('gaiter' + n, CLOTH, [nm + 'b']); shell(lg, wr, FF, np.minimum(c0, c1) - .16, np.maximum(c0, c1) + .16, lambda p: .008 + .004 * np.sin(sum((p[z] - c0[z]) * u[z] for z in range(3)) * 120 + p[0] * 40), .0055, lambda p: np.abs(sum((p[z] - c0[z]) * u[z] for z in range(3)) - Ln * .60) - Ln * .30)
        rp = lg.part('gtie' + n, ROPE, [nm + 'b']); [rope(lg, rp, on(FF, lg, ringpts(c0 + u * Ln * t, u, .08, 16, wob=.008, seed=i), .017), .0062, 80) for i, t in enumerate((.36, .50, .64, .78))]
        nm = 'A0' + n; axe = n == 'R'; hd, pl, up = grip_rest(s, .85 if axe else .9); W_ = A(s * (.40 if axe else .37), .96 if axe else .93, .24); lg, FF, q = arm_part(g, J, T, par, nm, 'chest', n, A(*Jn['arm' + n]), W_, hd, pl, 1.06, 1.42, (s * .7, -.3, -1), 1.15 if axe else .55, 0, h=.0052, host=g); arms.append(nm); c0, c1 = A(*J[nm + 'b']), A(*J[nm + 'c']); Ln = np.linalg.norm(c1 - c0); u = nrm(c1 - c0); cf = lg.part('cuff' + n, CLOTH if s > 0 else 'hide', [nm + 'b']); shell(lg, cf, FF, np.minimum(c0, c1) - .12, np.maximum(c0, c1) + .12, lambda p: .009 + (.004 * np.sin(sum((p[z] - c0[z]) * u[z] for z in range(3)) * 170)), .0055, lambda p: np.abs(sum((p[z] - c0[z]) * u[z] for z in range(3)) - Ln * .62) - Ln * .26)
        if axe:
            G = A(*q['c']) + hd * .100 + nrm(pl) * .034; sd = np.cross(hd, up); tg = g.sub(G - up * .30, G + up * .86 + hd * .38, G + up * .86 - hd * .2, r=.10, h=.0052); w = tg.part('haft', WOOD, [nm + 'c']); tg.add(w, lambda p: rcone(p, G - up * .28, G + up * .86, .0225, .027) + .002 * noise(p, 14), *bb(G - up * .3, G + up * .9, r=.07)); bl = tg.part('blade', IRON, [nm + 'c']); hc = G + up * .74; M = np.stack([hd, up, sd])
            def head(p):
                q_ = loc(p, hc, M); x, y, z = q_; tx = np.clip((x + .02) / .36, 0, 1); top = np.interp(tx, [0, .25, .6, 1], [.060, .070, .125, .205]); bot = np.interp(tx, [0, .25, .6, 1], [-.060, -.075, -.170, -.300]); arc = .345 - .55 * (y + .045) ** 2; body_ = np.maximum(np.maximum(y - top, bot - y), np.maximum(-.05 - x, x - arc)); thk = np.interp(x, [-.05, .03, .16, .33, .36], [.034, .032, .015, .006, .0025]); return np.maximum(body_, np.abs(z) - thk) * .8
            tg.add(bl, head, hc - .42, hc + .42); pk = tg.part('poll', IRON, [nm + 'c']); tg.add(pk, lambda p: box(loc(p, hc - hd * .075, M), (0, 0, 0), (.040, .050, .030), .008), *bb(hc - hd * .08, r=.10), k=.006); lw = tg.part('lash', ROPE, [nm + 'c']); [rope(tg, lw, ringpts(hc - up * (.095 + .0135 * i), up, .031, 11), .0065, 100) for i in range(7)]; [rope(tg, lw, ringpts(G - up * (.10 - .0125 * i) if i < 5 else G + up * (.11 + .0125 * (i - 5)), up, .027, 10), .0060, 100) for i in range(10)]
    # 頭巾：肩まで落ちる革。目の所だけ細く開く
    e = hf((0, 1.578, .13)); e = hx0 + (e - hx0) * A(.8, .92, .8); hd_ = g.part('hood', 'hide', ['head', 'neck', 'chest']); hc_ = hx0 + A(0, .055, .012)
    def hood(p):
        an = np.arctan2(p[0], p[2] - hc_[2]); y = p[1] - hc_[1]; r0 = ell(p, hc_ + A(0, 0, .004), (.122, .172, .150)); fc = rcone(p, hc_ + A(0, -.02, .075), hc_ + A(0, -.215, .135), .082, .066, .8, (0, 0, 1)); nk = smax(rcone(p, hc_ - A(0, .10, .01), Jn['neck'] - A(0, .06, -.01), .118, .262, .82), Jn['neck'][1] - .125 + .030 * np.sin(an * 5 + .6) + .012 * np.sin(an * 13) - p[1], .02); d = smin(smin(r0, fc, .05), nk, .05)
        w = np.sin(an * 11 + 2.2 * noise(p, 5)) * ss(.05, -.12, y) * .014 + np.abs(noise([p[0] * 1.2, p[1] * .5, p[2] * 1.2], 16)) * .014 + .010 * fbm(p, 7, 3) + .010 * np.exp(-((y + .150) / .016) ** 2) * -1 + .008 * np.sin(y * 62 + 3 * noise(p, 4)) * np.exp(-((np.abs(an) - 1.25) / .5) ** 2) + .004 * np.exp(-(np.abs(p[0]) / .006) ** 2) * (y > -.05); return np.abs(d - w) - .0062
    g.add(hd_, hood, hc_ - A(.36, .44, .34), hc_ + A(.36, .24, .36), k=.0); tq = g.part('hoodtie', ROPE, ['neck']); [rope(g, tq, on(g.d.copy(), g, ringpts(hc_ + A(0, -.150 - .013 * i, .010), (0, 1, .15), .13, 20, 1.05, wob=.002, seed=i), .004), .0075, 90) for i in range(2)]; g.cut(lambda p: ell(p, e + A(0, .006, .02), (.080, .0125, .07)) - .002 * np.sin(p[0] * 90), *bb(e, r=.12)); sm = g.part('hoodseam', ROPE, ['head']); Q = np.array([hc_ + A(0, np.cos(a) * .178, np.sin(a) * .158) for a in np.linspace(-1.1, 1.0, 17)]); 
    for q_ in Q: g.add(sm, lambda p: rcone(p, q_ - A(.012, 0, 0), q_ + A(.012, .004, 0), .0036, .0036), *bb(q_, r=.03), k=.001)
    # 首の鎖：太い環。前へ一筋垂れる
    ch = g.part('chain', IRON, ['neck', 'chest']); cp = Jn['neck'] + A(0, -.035, .015); P = ringpts(cp, (0, 1, .35), .175, 22, .95); P = on(g.d.copy(), g, P, .014)
    def link(G_, pid, c, d, i, r=.024, w=.0068): M = axes(d, (0, 1, 0) if i % 2 else (1, .2, 0)); G_.add(pid, lambda p: (lambda q: L(L(q[0], np.maximum(np.abs(q[1]) - r * .55, 0)) - r * .62, q[2]) - w)(loc(p, c, M)), *bb(c, r=r * 1.7))
    for i in range(22): link(g, ch, (P[i] + P[i + 1]) / 2, P[i + 1] - P[i], i)
    cg = g.sub(P[5], P[5] - A(0, .46, -.05), r=.06, h=.0046); c2 = cg.part('chain2', IRON, ['ch1', 'ch2', 'ch3']); t0 = on(g.d.copy(), g, [cp + A(0, -.02, .22)], .02)[0]
    cg.lo = np.minimum(t0, t0 - A(0, .48, -.03)) - .06; cg.n = np.ceil((np.maximum(t0, t0 - A(0, .48, -.03)) + .06 - cg.lo) / cg.h).astype(int) + 1; cg.d = np.full(cg.n, 9., np.float32); cg.id = np.zeros(cg.n, np.int16)
    for i in range(11): link(cg, c2, t0 - A(0, .042 * i, -.002 * i), (0, 1, 0), i)
    for i in range(3): J[f'ch{i+1}'] = tuple(t0 - A(0, .155 * i, 0)); T[f'ch{i+1}'] = tuple(t0 - A(0, .155 * (i + 1), 0)); par[f'ch{i+1}'] = f'ch{i}' if i else 'chest'
    soft += ['ch1', 'ch2', 'ch3']
    # 前掛けの革、腰布、鈴の帯
    lo = g.part('loin', CLOTH, ['hips']); loin(g, lo, F, Jn['hips'] + A(0, .02, 0), Jn['hips'][1] - .13, Jn['hips'][1] + .10); by = g.part('belt', ROPE, ['hips']); yb = Jn['hips'][1] + .095
    for i in range(3): rope(g, by, on(g.d.copy(), g, ringpts(A(0, yb + .019 * i, .02), (0, 1, .12), .27, 30, 1.05, wob=.003, seed=i), .007), .0105, 70)
    for nm_, zz, wd, L_ in (('apron', 1, .155, .50), ('tailc', -1, .13, .42)): top = on(F, g, [A(0, yb - .005, zz * .4)], .022)[0]; soft += flap(g, J, T, par, nm_, 'hips', top, (0, -1, zz * .06), wd, L_, h=.0054)
    bg = g.part('bells', 'brass', ['hips']); rb = on(g.d.copy(), g, ringpts(A(0, yb - .035, .02), (0, 1, .12), .29, 15, 1.05), .020)
    for i, c in enumerate(rb[:-1]):
        if abs(c[0]) < .09 and c[2] > 0: continue
        s_ = .030 * (1 + .25 * np.sin(i * 5)); g.add(bg, lambda p: np.maximum(np.abs(L(p[0] - c[0], (p[1] - c[1]) * .92, p[2] - c[2]) - s_) - .0032, -(np.maximum(np.abs(p[0] - c[0]) - .0035, p[1] - c[1] + s_ * .2))), *bb(c, r=.05)); g.add(bg, lambda p: L(L(p[0] - c[0], p[1] - c[1] - s_ * 1.25) - .008, p[2] - c[2]) - .003, *bb(c, r=.06))
    def paint(t):
        w = t.m(SKIN); flesh(t, w, (.205, .180, .160), (.105, .070, .078), 5, .3); n1, n2 = t.noise(5, 4, 8), t.noise(24, 3, 9); scar = ss(.035, .0, np.abs(t.noise(3.5, 2, 33))) * ss(.0, .2, t.noise(2, 2, 34)); t.lay(w * scar * .7, (.36, .24, .21), .35, 0, scar * .002); cloth(t, t.m(CLOTH), (.050, .062, .080), 5.); c, hh, r = t.tex('brown_leather', 3.2, (.034, .022, .016), .6, 1.3); hi = t.m('hide', 'apron', 'cuffR'); t.lay(hi, c * (1 + .7 * n1[:, None]), .74 + .2 * r - .1 * n2, 0, hh * .0016 + n2 * .0022 + n1 * .002 + np.abs(t.noise(18, 3, 77)) * -.0035); t.lay(hi * np.clip(-t.cav * 2.2 - .1, 0, 1) * .7, (.105, .072, .046), .42); t.lay(hi * ss(.05, .35, n1 + .3 * n2) * .45, (.16, .15, .135), .85); t.lay(hi * ss(-.1, .2, t.noise(9, 3, 51)) * .4, (.018, .012, .010), .3)
        c, hh, r = t.tex('hessian_230', 8., (.17, .135, .085), .5); t.lay(t.m(ROPE), c * (.45 + .55 * t.ao)[:, None], .88, 0, hh * .0012); c, hh, r = t.tex('wood', (9., 2.4, 9.), (.115, .075, .045)); t.lay(t.m(WOOD), c, .6, 0, hh * .0016); ir = t.m(IRON); ci, hi_, ri = t.tex('rusty_metal_04', 4, (.13, .105, .092), .8, 1.2); t.lay(ir, ci, .44 + .35 * (1 - ri), .8, hi_ * .0008); bl = t.m('blade'); q = [((t.P - hc) @ hd), ((t.P - hc) @ up)]; ed = ss(.055, .0, .345 - .55 * (q[1] + .045) ** 2 - q[0]); t.lay(bl * ed, np.array([.46, .45, .43]) * (1 + .25 * n2[:, None]), .20, 1., n2 * .0003); t.lay(bl * ss(.05, .35, n1) * (1 - ed) * .6, (.20, .085, .04), .85, .1, n2 * .001)
        br = t.m('brass'); t.lay(br, np.array([.34, .23, .085]) * (1 + .4 * n2[:, None]), .36, .9); t.lay(br * np.clip(t.cav2 * 2 + n1, 0, 1) * .8, (.05, .12, .085), .75, .1); t.lay(np.clip(t.cav2 * 2 - .2, 0, 1) * .6, (.015, .012, .010), .7); t.col *= (.5 + .5 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=30000, tex=2048, sharp=8, smooth=4, alias=dict(handR='A0Rc', handL='A0Lc'), info=dict(kind='giant', palms=dict(A0R=[1, 0, 0], A0L=[-1, 0, 0]), legs=legs, arms=['A0R', 'A0L'], soft=soft, haft=[list(map(float, G - up * .1)), list(map(float, G + up * .86 + hd * .30))]))

def rootman():
    """根付き。5.2mの枯れ木。幹のうろに、木に抱かれた人の胸から上。三本の大枝が腕になり、先の小枝が指になる"""
    h = .0135; J, T, par = {}, {}, {}; g = Sculpt((-1.15, -.10, -1.15), (1.15, 4.35, 1.15), h); wd = g.part('trunk', WOOD, ['base', 'body', 'chest', 'crown']); BK = lambda y: (.10 * np.sin(y * 1.15 + .4), -.06 * np.sin(y * .9))
    def tr(p):
        y = p[1]; cx, cz = BK(y); x, z = p[0] - cx, p[2] - cz; a = np.arctan2(x, z) + y * .32; r0 = np.interp(y, [-.1, .12, .45, 1.0, 1.7, 2.3, 2.9, 3.5, 4.2], [.80, .62, .50, .44, .47, .46, .37, .27, .15]); lob = .16 * np.sin(a * 5 + 1.1) * ss(1.3, .0, y) + .065 * np.sin(a * 3 + 2.) + .034 * np.sin(a * 9 + y * 1.7) + .020 * np.sin(a * 17 + y * 2.3 + 2 * noise(p, 1.4)); return (L(x, z) - r0 * (1 + lob * 1.5) - .05 * fbm(p, 1.5, 3)) * .8
    g.add(wd, tr, (-1.1, -.1, -1.1), (1.1, 4.3, 1.1)); g.cut(lambda p: 4.02 + .35 * noise([p[0], p[1] * 0, p[2]], 4) + p[0] * .5 - p[1], (-1, 3.4, -1), (1, 4.35, 1))
    # うろ：前に開いた縦長の口。縁は巻き込んだ木肌
    uc = A(.02, 1.86, .30); g.add(wd, lambda p: ell(p, uc, (.37, .62, .30)) + .02 * noise(p, 3), uc - .8, uc + .8, k=.12); g.cut(lambda p: ell(p, uc + A(0, 0, .06), (.265, .505, .36)) + .025 * noise(p, 4), uc - .8, uc + .8)
    J.update(base=(0, 0, 0), body=(0, .75, 0), chest=(BK(2.0)[0], 2.05, 0), crown=(BK(3.1)[0], 3.1, 0)); T.update(base=(0, .75, 0), body=(0, 2.05, 0), chest=(BK(3.1)[0], 3.1, 0), crown=(BK(4.1)[0], 4.1, 0)); par.update(base='body', chest='body', crown='chest')
    # 根：放射に走り、地を掴む
    R = np.random.default_rng(3)
    for i in range(9): a = i / 9 * 2 * pi + R.normal(0, .15); d = A(np.sin(a), 0, np.cos(a)); L_ = R.uniform(.75, 1.05); sd = A(d[2], 0, -d[0]) * R.normal(0, .25); P = bez(d * .38 + A(0, .42, 0), d * .60 * L_ + A(0, .16, 0) + sd, d * 1.05 * L_ + A(0, -.05, 0) + sd * 1.5, 9); r0 = R.uniform(.10, .15); g.add(wd, lambda p: path(p, P, np.linspace(r0, .035, 9), .03) + .008 * noise(p, 9), *bb(*P, r=.2), k=.12)
    # 折れ残りの小枝
    for i in range(7): y = R.uniform(2.6, 3.9); a = R.uniform(0, 6.28); cx, cz = BK(y); d = nrm((np.sin(a), R.uniform(.2, .8), np.cos(a))); o = A(cx, y, cz) + d * .16; e = o + d * R.uniform(.25, .5); g.add(wd, lambda p: rcone(p, o, e, .062, .030) + .006 * noise(p, 14), *bb(o, e, r=.12), k=.05); g.cut(lambda p: (lambda q: -(q[1]) + .03 * np.sin(q[0] * 90) + .02 * np.sin(q[2] * 120))(loc(p, e - d * .05, axes(d))), *bb(e, r=.09))
    # 抱かれた人
    rx = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); v, f, Jn, hf = trunk(rx(np.radians(6)), uc + A(0, -.10, -.02), 1.12, (1, 1, 1), rx(np.radians(26)), rx(np.radians(12))); hg = g.sub(uc - A(.30, .62, .22), uc + A(.30, .50, .34), r=.02, h=.0062); hg.dens = 2.2; sk = hg.part('man', SKIN, ['chest', 'neck', 'head']); F = mesh_add(hg, sk, v, f); J.update(neck=tuple(Jn['neck']), head=tuple(Jn['head'])); T.update(neck=tuple(Jn['head']), head=tuple(Jn['htop'])); par.update(neck='chest', head='neck')
    vn = hg.part('vein', WOOD, ['chest']); vh = hg.part('veinh', WOOD, ['head'])
    for i in range(13): a = R.uniform(-1.3, 1.3); s = np.sign(a); p0 = uc + A(s * .27, R.uniform(-.45, .35), .02); p2 = uc + A(R.uniform(-.10, .10), R.uniform(-.40, .10), .16); P = on(F, hg, bez(p0, (p0 + p2) / 2 + A(0, .08, .12), p2, 9), .008); P[0] = p0; r0 = R.uniform(.012, .024); hg.add(vn, lambda p: path(p, P, np.linspace(r0, r0 * .35, 9), .006) + .002 * noise(p, 40), *bb(*P, r=.05), k=.008)
    for i in range(4): s = 1 if i % 2 else -1; P = on(F, hg, bez(hf((s * .09, 1.66, .0)), hf((s * .075, 1.60 - .02 * i, .10)), hf((s * .03, 1.53 + .015 * i, .125)), 8), .004); hg.add(vh, lambda p: path(p, P, np.linspace(.0095, .0035, 8), .004), *bb(*P, r=.03), k=.005)
    # 大枝三本：a 上腕の太枝 b 先の枝 c 掌の節と、指になる小枝五本
    arms = []
    for k, (nm, S0, E0, W0, hd) in enumerate((('B0', A(-.24, 2.86, .06), A(-1.10, 3.50, .34), A(-1.62, 2.72, .98), A(-.35, -.55, .85)), ('B1', A(.30, 2.98, .02), A(1.18, 3.46, .16), A(1.66, 2.62, .72), A(.30, -.6, .80)), ('B2', A(.02, 3.24, -.14), A(.36, 4.24, -.62), A(.52, 4.40, .42), A(0, -.25, 1)))):
        hd = nrm(hd); arms.append(nm); bg = g.sub(S0, E0, W0, W0 + hd * .75, r=.36, h=.0115); wp = bg.part(nm, WOOD, [nm + 'a', nm + 'b', nm + 'c']); r1 = (.175, .185, .150)[k]; md = (S0 + E0) / 2 + A(0, .10, 0); P = np.concatenate([bez(S0 - nrm(E0 - S0) * .16, md, E0, 9), bez(E0, (E0 + W0) / 2 + A(np.sign(W0[0]) * .10, .06, .05), W0, 9)[1:]]); rr = np.interp(np.linspace(0, 1, 17), [0, .25, .5, .75, 1], [r1 * 1.15, r1 * .85, r1 * .80, r1 * .56, r1 * .50])
        bg.add(wp, lambda p: path(p, P, rr, .03) - .012 * np.sin(np.arctan2(p[0] - P[8][0], p[2] - P[8][2]) * 6 + p[1] * 7) + .022 * noise(p, 5) + .010 * noise(p, 12), bg.lo, bg.lo + bg.h * (bg.n - 1)); bg.add(wp, lambda p: ell(p, E0, (r1 * 1.05, r1 * 1.1, r1)) + .015 * noise(p, 8), *bb(E0, r=r1 * 1.5), k=.06); bg.add(wp, lambda p: ell(p, W0 + hd * .05, (.13, .12, .14)) + .014 * noise(p, 10), *bb(W0, r=.24), k=.05); sd = nrm(np.cross(hd, (0, 1, 0))); up = np.cross(sd, hd)
        for q in range(5): an = (q - 2) * .33; d1 = nrm(hd * np.cos(an) + sd * np.sin(an) + up * .10); k0 = W0 + d1 * .12; k1 = k0 + d1 * R.uniform(.24, .32) + up * .06; k2 = k1 + nrm(d1 - up * .7) * R.uniform(.20, .30); k3 = k2 + nrm(d1 - up * 1.2) * R.uniform(.12, .22); fg = bg; fg.add(wp, lambda p: path(p, [k0, k1, k2, k3], [.048, .036, .024, .007], .012) + .006 * noise(p, 18), *bb(k0, k1, k2, k3, r=.10), k=.03); fg.add(wp, lambda p: L(*[p[i] - k1[i] for i in range(3)]) - .046, *bb(k1, r=.09), k=.02)
        for q in range(6 + 2 * (k == 2)): t = R.uniform(.25, .95); i0 = int(t * 15); c = P[i0]; d1 = nrm(R.normal(0, 1, 3) + A(0, .5, 0)); e1 = c + d1 * R.uniform(.22, .55); m1 = (c + e1) / 2 + R.normal(0, .05, 3); bg.add(wp, lambda p: path(p, bez(c, m1, e1, 6), np.linspace(rr[i0] * .42, .008, 6), .01) + .004 * noise(p, 18), *bb(c, m1, e1, r=.1), k=.03)
        J.update({nm + 'a': tuple(S0), nm + 'b': tuple(E0), nm + 'c': tuple(W0)}); T.update({nm + 'a': tuple(E0), nm + 'b': tuple(W0), nm + 'c': tuple(W0 + hd * .62)}); par.update({nm + 'a': 'crown', nm + 'b': nm + 'a', nm + 'c': nm + 'b'})
    # 幹の皺と裂け目、垂れる苔と蔓
    crack = lambda q: -.020 * ss(.06, .0, np.abs(noise([q[0] * 6, q[1] * 1.1, q[2] * 6], 1.0))) - .010 * ss(.05, .0, np.abs(noise([q[0] * 15, q[1] * 2.4, q[2] * 15], 1.0))) + .012 * fbm([q[0], q[1] * .3, q[2]], 9, 3)
    for q in g.layers:
        if q is not hg: q.bump(crack, q.lo, q.lo + q.h * (q.n - 1))
    soft = []; mo = []
    for i, (tp, L_) in enumerate(((A(-.72, 3.24, .23), .62), (A(.95, 3.40, .12), .75), (A(.38, 3.95, -.35), .55))): mg = g.sub(tp, tp - A(0, L_, 0), r=.12, h=.0085); nm = f'moss{i}'; mp = mg.part(nm, HAIR, [f'{nm}{j+1}' for j in range(3)]); 
    
    for i, (tp, L_) in enumerate(((A(-.72, 3.24, .23), .62), (A(.95, 3.40, .12), .75), (A(.38, 3.95, -.35), .55))):
        nm = 'moss' + 'abc'[i]; mg = g.sub(tp, tp - A(0, L_, 0), r=.13, h=.0085); mp = mg.part(nm, HAIR, [f'{nm}{j+1}' for j in range(3)])
        for q in range(16): o = tp + A(R.normal(0, .045), .02, R.normal(0, .045)); e = o + A(R.normal(0, .04), -L_ * R.uniform(.45, 1), R.normal(0, .04)); mg.add(mp, lambda p: path(p, bez(o, (o + e) / 2 + R.normal(0, .02, 3) * 0, e, 6), [.012, .017, .018, .016, .012, .006], .006) + .005 * noise(p, 40), *bb(o, e, r=.05), k=.01)
        for j in range(3): J[f'{nm}{j+1}'] = tuple(tp - A(0, L_ * j / 3, 0)); T[f'{nm}{j+1}'] = tuple(tp - A(0, L_ * (j + 1) / 3, 0)); par[f'{nm}{j+1}'] = f'{nm}{j}' if j else (arms[i] + 'a'); soft.append(f'{nm}{j+1}')
    g.layers = [q for q in g.layers if (q.d < 0).any()]
    def paint(t):
        w = t.m(WOOD); n1, n2, n3 = t.noise(1.2, 4), t.noise(6, 4, 2), t.noise(24, 3, 4); c, hh, r = t.tex('bark_willow_02', (.9, .55, .9), (.105, .088, .070), .7, 1.15); c2, h2, _ = t.tex('tree_bark_03', (1.3, .7, 1.3), (.085, .080, .064), .5, 1.1); m = ss(-.1, .2, n1)[:, None]; t.lay(w, c * (1 - m) + c2 * m, .82, 0, hh * .009 * (1 - m[:, 0]) + h2 * .007 * m[:, 0] + n3 * .002); wet = ss(1.3, .1, t.P[:, 1] + n1 * .6); t.lay(w * wet * .6, c * .32, .42); t.lay(w * np.clip(t.cav2 * 2 - .1, 0, 1) * .85, (.012, .010, .008), .8); bare = ss(.12, .32, t.noise(1.8, 3, 9)) * ss(-.1, .3, n2); t.lay(w * bare * .55, np.array([.30, .27, .225]) * (.7 + .5 * hh[:, None]), .7)
        ms = np.clip(ss(.05, .75, t.N[:, 1]) + ss(.7, .0, t.P[:, 1]) * .5 - .35 + n2 * 1.1, 0, 1); cm, hm, _ = t.tex('mossy_rock', 3., (.060, .075, .022), .9); t.lay(w * ms * .8, cm, .95, None, hm * .006 + n3 * .004); q = (t.P - uc) / A(.30, .55, .34); ins = ss(1.12, .9, np.linalg.norm(q, axis=1)) * w * (t.P[:, 2] > uc[2] - .3); t.lay(ins * .85, np.array([.085, .030, .022]) * (.6 + .9 * hh[:, None]), .30, 0, hh * .004); s = t.m(SKIN); flesh(t, s, (.215, .215, .165), (.105, .105, .075), 4, .4); bk = ss(-.05, .25, t.noise(7, 4, 12) + ss(.25, -.35, t.P[:, 1] - uc[1]) * .5); c3, h3, _ = t.tex('bark_willow_02', (2.6, 1.6, 2.6), (.10, .082, .062)); t.lay(s * bk, c3, .75, 0, h3 * .004); hs = t.m(HAIR); t.lay(hs, np.array([.075, .085, .040]) * (1 + 1.1 * n3[:, None]), .95, 0, n3 * .004); t.col *= (.42 + .58 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=32000, tex=2048, sc=2.2, sharp=5, smooth=5, alias=dict(hips='body', handR='B0c', handL='B1c'), info=dict(kind='hands', legs=[], arms=arms, soft=soft))

def tiderider():
    """流れ追いの乗り手（馬は別の体）。鞍の面を y=0 に置く。菅笠と蓑、藍の股引、右手に 3.3m の鉤竿、左手に綱"""
    h = .0056; J, T, par = {}, {}, {}; rx = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); v, f, Jn, hf = trunk(rx(np.radians(10)), (0, .385, .035), 1.0, (1.03, 1, 1.05), rx(np.radians(10)), rx(np.radians(-8))); g = Sculpt((-.42, -.16, -.36), (.42, .98, .42), h); tr = g.part('trunk', CLOTH, ['body', 'chest', 'neck']); F = mesh_add(g, tr, v, f, .010, clip=lambda p: p[1] - Jn['neck'][1] - .02); sk = g.part('face', SKIN, ['neck', 'head']); F2 = mesh_add(g, sk, v, f, 0, clip=lambda p: Jn['neck'][1] - .03 - p[1])
    J.update(body=tuple(Jn['hips']), chest=tuple(Jn['spine']), neck=tuple(Jn['neck']), head=tuple(Jn['head'])); T.update(body=tuple(Jn['spine']), chest=tuple(Jn['neck']), neck=tuple(Jn['head']), head=tuple(Jn['htop'])); par.update(chest='body', neck='chest', head='neck'); arms, soft = [], []
    folds = lambda q: .006 * np.sin(q[1] * 46 + q[0] * 22 + 4 * noise(q, 4)) * ss(.0, .3, q[1]) + .004 * noise(q, 20); g.bump(folds, g.lo, g.lo + h * (g.n - 1), [tr])
    for s, n in ((1, 'L'), (-1, 'R')): # 跨いだ脚：動かさない（鞍と一緒に揺れる）
        Sg = A(*Jn['thigh' + n]); vv, ff, q = limb(n, Sg, *bendpt(Sg, A(s * .305, -.735, .10), .483, .446, (s * .5, .2, 1)), (s * .22, -.05, 1), (0, -1, 0), 1.0, 1.06, leg=True); lg = g.sub(*vv[::60], r=.05, h=.0056); p = lg.part('leg' + n, CLOTH, ['body']); FF = mesh_add(lg, p, vv, ff, .009); lg.bump(lambda q: .0045 * np.sin(q[1] * 70 + q[2] * 40) + .003 * noise(q, 24), lg.lo, lg.lo + lg.h * (lg.n - 1), [p]); c0, c1 = A(*q['b']), A(*q['c']); u = nrm(c1 - c0); gt = lg.part('gait' + n, 'straw', ['body']); shell(lg, gt, FF, np.minimum(c0, c1) - .1, np.maximum(c0, c1) + .1, lambda p: .010 + .003 * np.sin(np.arctan2(p[0] - c0[0], p[2] - c0[2]) * 44), .005, lambda p: np.abs(sum((p[z] - c0[z]) * u[z] for z in range(3)) - .25) - .13); wr = lg.part('gtie' + n, ROPE, ['body']); [rope(lg, wr, on(FF, lg, ringpts(c0 + u * t, u, .07, 14), .019), .0055, 90) for t in (.16, .25, .34)]; sd = lg.part('sandal' + n, 'straw', ['body']); a0, a1 = A(*q['c']) + A(0, -.085, -.07), A(*q['tip']) + A(0, -.03, 0); lg.add(sd, lambda p: rcone(p, a0, a1, .043, .047, .26, (0, 1, 0)) + .002 * np.sin(p[2] * 260), *bb(a0, a1, r=.08), k=.003)
    for s, n in ((1, 'L'), (-1, 'R')):
        nm = 'A0' + n; pole = n == 'R'; hd = nrm(A(-s * .95, -.05, .30)) if pole else nrm(A(0, -.45, 1)); pl = A(0, -1, 0) if pole else A(-s, 0, 0); W_ = A(s * (.33 if pole else .16), .30 if pole else .22, .20 if pole else .36); lg, FF, q = arm_part(g, J, T, par, nm, 'chest', n, A(*Jn['arm' + n]), W_, hd, pl, 1., 1.04, (s * 1.2, -.35, -.6) if pole else (s * .9, -.6, -.5), 1.25, 0, h=.0050); arms.append(nm); c0, c1 = A(*J[nm + 'a']), A(*J[nm + 'c']); m = A(*J[nm + 'b']); sl = lg.part('sleeve' + n, CLOTH, [nm + 'a', nm + 'b']); d1, d2 = nrm(m - c0), nrm(c1 - m); Ln2 = np.linalg.norm(c1 - m); shell(lg, sl, FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda p: .012 + .005 * np.sin((p[1] + p[2]) * 60 + p[0] * 40), .006, lambda p: sum((p[z] - m[z]) * d2[z] for z in range(3)) - Ln2 * .62)
        if pole: # 鉤竿：槍のように前へ、先に手鉤
            ax = nrm(np.cross(hd, pl)); ax = ax * np.sign(ax[2]); up = A(0, 1, 0); G = A(*q['c']) + hd * .085 + nrm(pl) * .024; a, b = G - ax * 1.15, G + ax * 2.15; tg = g.sub(a, b, r=.07, h=.0070); w = tg.part('pole', WOOD, [nm + 'c']); tg.add(w, lambda p: rcone(p, a, b, .0195, .0155) + .0022 * np.exp(-((((p[2] - a[2]) % .41) - .2) / .012) ** 2) * -1, *bb(a, b, r=.05)); hg = g.sub(b - ax * .16, b + ax * .34, r=.20, h=.0045); ir = hg.part('hook', IRON, [nm + 'c']); hg.add(ir, lambda p: rcone(p, b - ax * .14, b + ax * .02, .021, .018), *bb(b, r=.2)); hg.add(ir, lambda p: path(p, [b, b + ax * .18, b + ax * .32], [.0135, .0105, .0020], .003), *bb(b, b + ax * .33, r=.04), k=.006); Q = bez(b + ax * .03, b + ax * .16 - up * .13, b - ax * .05 - up * .17, 9); hg.add(ir, lambda p: path(p, Q, [.013, .0125, .012, .0115, .0105, .0095, .008, .005, .0018], .003), *bb(*Q, r=.04), k=.006); wp = hg.part('lash', ROPE, [nm + 'c']); [rope(hg, wp, ringpts(b - ax * (.145 - .011 * i), ax, .0225, 10), .0052, 120) for i in range(5)]; hp = [list(map(float, b - ax * .5)), list(map(float, b + ax * .32))]
        else: cl_ = lg.part('coil', ROPE, [nm + 'c']); G = A(*q['c']) + hd * .08 + nrm(pl) * .02; [rope(lg, cl_, ringpts(G + A(0, -.075, .0) + A(.008 * i - .016, 0, .004 * i), (1, .15 * i - .2, .1), .072, 16, 1.25), .0068, 80) for i in range(5)]
    # 蓑：藁束を段々に重ねた外套。肩から腿まで
    mn = g.sub((-.44, -.16, -.38), (.44, .74, .30), r=.04, h=.0066); mn.dens = 1.7; st = mn.part('mino', 'straw', ['chest', 'body']); R = np.random.default_rng(4); nk = Jn['neck']
    for row, (y0, rx_, rz_, L_, m) in enumerate(((nk[1] - .015, .100, .095, .20, 52), (nk[1] - .055, .205, .135, .30, 58), (nk[1] - .17, .245, .165, .34, 60), (nk[1] - .32, .250, .185, .36, 56))):
        for i in range(m):
            a = (i + .5 * (row % 2)) / m * 2 * pi + R.normal(0, .025); fr = np.cos(a)
            if fr > (.93, .86, .80, .74)[row]: continue
            d = nrm(A(np.sin(a) * rx_, 0, fr * rz_)); o = A(np.sin(a) * rx_, y0 - .05 * (row == 1) * abs(np.sin(a)), nk[2] - .02 + fr * rz_); out = .115 * abs(np.sin(a)) + .05 if row == 0 else .045 + .03 * R.random(); e = o + d * out - A(0, L_ * R.uniform(.85, 1.15), 0); mid_ = o + d * out * .95 - A(0, L_ * .28, 0); w = R.uniform(.0125, .0185); mn.add(st, lambda p: path(p, bez(o, mid_, e, 5), [w * .7, w, w * 1.05, w * .85, w * .25], .003, .42, tuple(d)) + .0022 * np.sin(np.arctan2(p[0], p[2]) * 190), *bb(o, mid_, e, r=.04), k=.004)
    rope(g, g.part('collar', ROPE, ['chest']), on(np.minimum(F, F2), g, ringpts(nk + A(0, -.015, .0), (0, 1, .25), .12, 20, .95), .014), .0105, 70)
    # 菅笠：浅い円錐。骨と、編み目の輪
    top = hf((0, 1.735, .01)); hu = nrm(hf((0, 1.70, .02)) - hf((0, 1.5, .012))); ks = g.sub(top, r=.34, h=.0052); kp = ks.part('kasa', 'straw', ['head']); M = axes(hu, (0, 0, 1))
    def kasa(p): q = loc(p, top, M); r = L(q[0], q[2]); a = np.arctan2(q[0], q[2]); y = q[1] - (.055 - .50 * r + .10 * r * r) - .0035 * np.sin(r * 520) - .004 * np.cos(a * 24); brk = .285 - .012 * np.sin(a * 5 + 1) - .05 * np.exp(-((a - 1.9) / .13) ** 2); return np.maximum(np.abs(y) - .0052, r - brk) * .8
    ks.add(kp, kasa, ks.lo, ks.lo + ks.h * (ks.n - 1)); cd = g.part('chin', ROPE, ['head'])
    for s in (1, -1): P = on(F2, g, [hf((s * .078, 1.64, .03)), hf((s * .070, 1.55, .05)), hf((s * .035, 1.485, .085)), hf((0, 1.470, .095))], .006); rope(g, cd, P, .0045, 120)
    # 顔の下半分を覆う手拭い
    e = hf((0, 1.545, .1)); ax = hu; tw = g.part('mask', CLOTH, ['head']); shell(g, tw, F2, e - .2, e + .2, lambda p: .006 + .003 * np.sin((p[1]) * 200 + p[0] * 30), .0045, lambda p: np.abs((p[0] - e[0]) * ax[0] + (p[1] - e[1]) * ax[1] + (p[2] - e[2]) * ax[2]) - .036)
    soft += flap(g, J, T, par, 'tailA', 'body', A(0, .16, -.20), (0, -1, -.45), .15, .46)
    def paint(t):
        n1, n2, n3 = t.noise(6, 4), t.noise(22, 3, 2), t.noise(60, 2, 3); flesh(t, t.m(SKIN), (.245, .235, .21), (.12, .10, .115), 6); cloth(t, t.m(CLOTH), (.030, .043, .070), 5.5); t.lay(t.m('mask'), np.array([.20, .185, .155]) * (1 + .5 * n2[:, None]), .9); t.lay(t.m(CLOTH) * ss(.02, .3, n1) * .45, (.115, .135, .165), .9); wt = ss(.0, -.6, t.P[:, 1] + n1 * .15); t.lay(t.m('leg*', 'gait*', 'sandal*') * wt * .7, (.040, .036, .030), .4); s = t.m('straw'); c, hh, r = t.tex('thatch', 2.6, (.27, .205, .115), .55, 1.1); an = np.arctan2(t.P[:, 0], t.P[:, 2]); fib = np.sin(an * 210 + t.P[:, 1] * 30 + 5 * n2); t.lay(s, c * (1 + .28 * fib)[:, None] * (.7 + .5 * ss(-.3, .3, n1))[:, None], .86, 0, hh * .002 + fib * .0008); k = t.m('kasa'); q = [(t.P - top) @ M[i] for i in range(3)]; rr = np.hypot(q[0], q[2]); wv = np.sin(rr * 520) * np.sin(np.arctan2(q[0], q[2]) * 150); t.lay(k, np.array([.30, .235, .135]) * (.8 + .35 * wv + .5 * n1)[:, None], .7, 0, wv * .0009); t.lay(k * ss(.0, .3, n1 + .2 * n2) * .5, (.115, .085, .050), .8); t.lay(s * np.clip(t.cav2 * 2, 0, 1) * .7, (.045, .030, .016), .9)
        c, hh, r = t.tex('hessian_230', 9., (.21, .165, .10), .5); t.lay(t.m(ROPE), c * (.45 + .55 * t.ao)[:, None], .88, 0, hh * .001); c, hh, r = t.tex('wood', (10., 10., 1.6), (.165, .115, .068)); t.lay(t.m(WOOD), c, .5, 0, hh * .001); ci, hi, ri = t.tex('rusty_metal_04', 5, (.15, .12, .105), .8, 1.2); ir = t.m(IRON); t.lay(ir, ci, .42 + .4 * (1 - ri), .75, hi * .0006); t.lay(ir * np.clip(-t.cav * 2 - .05, 0, 1), (.42, .41, .39), .25, .95); t.lay(np.clip(t.cav2 * 2 - .2, 0, 1) * .5, (.012, .011, .010), .7); t.col *= (.48 + .52 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=26000, tex=2048, sharp=8, smooth=4, alias=dict(hips='body', handR='A0Rc', handL='A0Lc'), info=dict(kind='hands', legs=[], arms=['A0R', 'A0L'], soft=soft, haft=hp))

def _stone(g, pid, c, ax, r, th, seed, top=False):
    """石臼一枚。面の目立て（放射の溝）と、欠けた縁"""
    M = axes(ax, (0, 0, 1)); R = np.random.default_rng(seed); ch = [(R.uniform(0, 6.28), R.uniform(.03, .07)) for _ in range(4)]
    def f(p):
        q = loc(p, c, M); rr = L(q[0], q[2]); a = np.arctan2(q[0], q[2]); e = rr - r - .006 * fbm(p, 9, 3) + sum(d * np.exp(-(np.arctan2(np.sin(a - c_), np.cos(a - c_)) / .13) ** 2) * .55 for c_, d in ch); y = np.abs(q[1]) - th / 2; gr = .007 * ss(.35, .8, np.cos(np.arctan2(np.sin(a * 1), np.cos(a * 1)) * 8 + rr * 9)) * ss(.08, .16, rr); d = smax(e, y + gr, .014)
        if top: d = np.maximum(d, -(np.maximum(L(q[0] - r * .32, q[2]) - .038, -(q[1] + .0) - th)))
        return np.maximum(d, -(rr - .030)) * .9
    g.add(pid, f, *bb(c, r=r * 1.35), k=.0)
def millback():
    """臼背負い（主）。前へ折れた太い老人が、背に二枚の石臼を負う。上の一枚は骨 mill で回る。右手に立杵、腰に粉袋"""
    h = .0060; J, T, par = {}, {}, {}; rx = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); pit = np.radians(36); Rt = rx(pit); v, f, Jn, hf = trunk(Rt, (0, 1.10, .10), 1.0, (1.18, .96, 1.20), rx(np.radians(-20)), rx(np.radians(-22)), belly=.30); g = Sculpt((-.54, .58, -.46), (.54, 1.72, .74), h); tr = g.part('trunk', SKIN, ['hips', 'body', 'chest', 'neck', 'head']); F = mesh_add(g, tr, v, f)
    J.update(body=tuple(Jn['spine']), hips=tuple(Jn['hips'] + A(0, .03, .01)), chest=tuple((Jn['spine'] + Jn['chest']) / 2), neck=tuple(Jn['neck']), head=tuple(Jn['head'])); T.update(body=J['chest'], hips=tuple(Jn['hips'] - A(0, .1, 0)), chest=tuple(Jn['neck']), neck=tuple(Jn['head']), head=tuple(Jn['htop'])); par.update(hips='body', chest='body', neck='chest', head='neck'); legs, arms, soft = [], [], []
    for s, n in ((1, 'L'), (-1, 'R')):
        nm = 'G0' + n; lg, FF, q = arm_part(g, J, T, par, nm, 'hips', n, A(*Jn['thigh' + n]) + A(s * .02, .01, 0), A(s * .235, .092, .10 + .05 * s), (s * .40, -.02, 1), (0, -1, 0), .97, 1.34, (s * .45, 0, 1), leg=True, h=.0060, host=g); legs.append(nm); c0, c1 = A(*J[nm + 'b']), A(*J[nm + 'c']); u = nrm(c1 - c0); rp = lg.part('gtie' + n, 'straw', [nm + 'b']); [rope(lg, rp, on(FF, lg, ringpts(c0 + u * np.linalg.norm(c1 - c0) * t, u, .08, 16, wob=.004, seed=i), .008), .0095, 60) for i, t in enumerate((.74, .79, .84, .89))]; sd = lg.part('waraji' + n, 'straw', [nm + 'c']); a0, a1 = A(*q['c']) + A(0, -.086, -.075), A(*q['tip']) + A(0, -.035, 0); lg.add(sd, lambda p: rcone(p, a0, a1, .056, .062, .24, (0, 1, 0)) + .003 * np.sin(p[2] * 200), *bb(a0, a1, r=.09), k=.004)
        nm = 'A0' + n; ps = n == 'R'; hd, pl, up = grip_rest(s, .55); W_ = A(s * (.40 if ps else .30), .84 if ps else .86, .52 if ps else .56); lg, FF, q = arm_part(g, J, T, par, nm, 'chest', n, A(*Jn['arm' + n]), W_, hd, pl, 1.10, 1.36, (s * .9, .1, -.6), 1.15 if ps else .45, 0, h=.0054, host=g); arms.append(nm); c0, c1 = A(*J[nm + 'b']), A(*J[nm + 'c']); u = nrm(c1 - c0); Ln = np.linalg.norm(c1 - c0); sl = lg.part('sleeve' + n, CLOTH, [nm + 'a', nm + 'b']); shell(lg, sl, FF, lg.lo, lg.lo + lg.h * (lg.n - 1), lambda p: .014 + .008 * np.sin((p[1] + p[2]) * 42 + p[0] * 30), .0065, lambda p: sum((p[z] - c0[z]) * u[z] for z in range(3)) - Ln * .18 - .02 * np.sin(p[0] * 40))
        if ps: # 立杵：両端の太い、腰のくびれた一本
            G = A(*q['c']) + hd * .094 + nrm(pl) * .030; tg = g.sub(G - up * .62, G + up * .74, r=.13, h=.0060); w = tg.part('kine', WOOD, [nm + 'c']); ln = 1.36; b0 = G - up * .62; tg.add(w, lambda p: (lambda q_: np.maximum(L(q_[0], q_[2]) - np.interp(q_[1] / ln, [0, .02, .10, .26, .42, .50, .58, .74, .90, .98, 1.], [.060, .074, .078, .070, .030, .027, .030, .070, .080, .076, .062]) - .003 * noise([p[0] * 3, p[1], p[2] * 3], 12), np.abs(q_[1] - ln / 2) - ln / 2))(loc(p, b0, axes(up))) * .85, *bb(b0, b0 + up * ln, r=.12)); [rope(tg, tg.part(f'kr{i}', ROPE, [nm + 'c']), ringpts(G + up * t, up, .031, 11), .0062, 100) for i, t in enumerate((-.05, -.037, -.024, .024, .037, .05))]
            hf_ = [list(map(float, G + up * .1)), list(map(float, G + up * .72))]
    # 背の臼二枚：軸は背の面に垂直。荷縄で負う
    nb = Rt @ A(0, .10, -1); nb = nrm(nb + A(0, .30, 0)); c1 = Jn['chest'] + Rt @ A(0, -.02, -.235); sg = g.sub(c1, r=.62, h=.0085); lo = sg.part('mill0', 'stone', ['chest']); _stone(sg, lo, c1, nb, .43, .15, 3); up_ = g.sub(c1 + nb * .16, r=.60, h=.0085); mp = up_.part('mill1', 'stone', ['mill']); cm = c1 + nb * .162; _stone(up_, mp, cm, nb, .415, .15, 9, True); J['mill'] = tuple(cm); T['mill'] = tuple(cm + nb * .2); par['mill'] = 'chest'; M = axes(nb, (0, 0, 1)); hw = up_.part('handle', WOOD, ['mill']); hc = cm + M[0] * .30; up_.add(hw, lambda p: rcone(p, hc, hc + nb * .30, .026, .021) + .002 * noise(p, 30), *bb(hc, hc + nb * .3, r=.05)); ax_ = sg.part('axle', WOOD, ['chest']); sg.add(ax_, lambda p: rcone(p, c1, c1 + nb * .29, .026, .024), *bb(c1, c1 + nb * .3, r=.05)); g.layers.append(up_) if up_ not in g.layers else None
    st = g.part('straps', ROPE, ['chest', 'body']); F0 = g.d.copy()
    for s in (1, -1):
        for j in range(3): P = [Jn['arm' + 'LR'[s < 0]] * .52 + Jn['neck'] * .48 + Rt @ A(s * .012 * j, .06, .02), Jn['chest'] + Rt @ A(s * (.135 + .014 * j), .06, .16), Jn['spine'] + Rt @ A(s * (.15 + .012 * j), -.02, .15), Jn['spine'] + Rt @ A(s * .235, -.04, -.02)]; rope(g, st, on(F0, g, np.concatenate([bez(P[0], P[1], P[2], 9), P[3:]]), .010), .0125, 50)
    # 仕事着、鉢巻き、前掛け、粉袋
    lo2 = g.part('loin', CLOTH, ['hips', 'body']); loin(g, lo2, F, Jn['hips'] + A(0, .03, .02), Jn['hips'][1] - .20, Jn['hips'][1] + .13); by = g.part('belt', ROPE, ['hips']); [rope(g, by, on(g.d.copy(), g, ringpts(Jn['hips'] + A(0, .11 + .02 * i, .03), (0, 1, .4), .27, 28, 1.05, wob=.003, seed=i), .007), .011, 64) for i in range(2)]; top = on(F, g, [Jn['hips'] + A(0, .10, .35)], .024)[0]; soft += flap(g, J, T, par, 'apron', 'hips', top, (0, -1, .08), .17, .46, h=.0056); e = hf((0, 1.635, .10)); hu = nrm(hf((0, 1.70, .03)) - hf((0, 1.50, .015))); hb = g.part('band', CLOTH, ['head']); shell(g, hb, F, e - .22, e + .22, lambda p: .007 + .004 * np.sin(p[0] * 60 + p[1] * 80), .006, lambda p: np.abs((p[0] - e[0]) * hu[0] + (p[1] - e[1]) * hu[1] + (p[2] - e[2]) * hu[2]) - .024); kn = hf((.0, 1.64, .125)); [g.add(hb, lambda p: rcone(p, kn, kn + A(s * .055, .030, .012), .014, .020, .5), *bb(kn, r=.1), k=.006) for s in (1, -1)]
    bc = on(F, g, [Jn['hips'] + A(.30, .02, .10)], .07)[0] - A(0, .10, 0); bg = g.part('bag', 'sack', ['hips']); g.add(bg, lambda p: smin(ell(p, bc, (.105, .135, .095)), rcone(p, bc + A(0, .10, 0), bc + A(0, .185, 0), .036, .058), .04) + .007 * np.sin(np.arctan2(p[0] - bc[0], p[2] - bc[2]) * 9) * ss(.0, .14, p[1] - bc[1]) + .006 * noise(p, 14), *bb(bc, r=.24), k=.0); rope(g, g.part('bagt', ROPE, ['hips']), ringpts(bc + A(0, .125, 0), (0, 1, 0), .043, 12), .0075, 90)
    # 粉よけの布が両目を覆う。口は口髭の下
    e2 = hf((0, 1.560, .10)); shell(g, g.part('blind', CLOTH, ['head']), F, e2 - .22, e2 + .22, lambda p: .010 + .004 * np.sin((p[1] * hu[1] + p[2] * hu[2]) * 190 + p[0] * 20), .0062, lambda p: np.abs((p[0] - e2[0]) * hu[0] + (p[1] - e2[1]) * hu[1] + (p[2] - e2[2]) * hu[2]) - .052)
    ms = g.sub(hf((0, 1.52, .13)), r=.13, h=.0046); mp = ms.part('mous', HAIR, ['head']); R = np.random.default_rng(16)
    for i in range(70): x = R.uniform(-.040, .040); o = hf((x, 1.541 + R.uniform(-.004, .006), .118 - 3.2 * x * x)); e1 = o + A(x * .9 + R.normal(0, .006), -R.uniform(.060, .125), R.uniform(.002, .016)); ms.add(mp, lambda p: path(p, bez(o, (o + e1) / 2 + A(0, .012, .016), e1, 6), [.0050, .0072, .0068, .0056, .0040, .0016], .002), *bb(o, e1, r=.03), k=.003)
    # 髭と、老いた皺
    bd = g.sub(hf((0, 1.50, .11)), hf((0, 1.30, .16)), r=.13, h=.0046); bp = bd.part('beard', HAIR, ['head']); R = np.random.default_rng(6)
    for i in range(64): a = R.uniform(-1.25, 1.25); o = hf((np.sin(a) * .060, 1.505 + .025 * abs(np.sin(a)), .035 + np.cos(a) * .070)); ln = R.uniform(.09, .24) * (1.1 - .5 * abs(a) / 1.25); e1 = o + A(R.normal(0, .016), -ln, R.normal(.012, .014)); bd.add(bp, lambda p: path(p, bez(o, (o + e1) / 2 + A(0, 0, .018), e1, 6), [.0062, .0074, .0068, .0055, .0040, .0016], .002), *bb(o, e1, r=.03), k=.003)
    g.bump(lambda q: -.0045 * np.clip(np.sin((q[1] * 1.1 - q[2] * .7) * 95 + 4 * noise(q, 6)), 0, 1) ** 2 + .003 * noise(q, 15), g.lo, g.lo + h * (g.n - 1), [tr])
    def paint(t):
        n1, n2, n3 = t.noise(4, 4), t.noise(18, 4, 2), t.noise(55, 3, 3); w = t.m(SKIN); flesh(t, w, (.215, .155, .120), (.125, .080, .075), 9, .25); cloth(t, t.m(CLOTH), (.075, .058, .044), 5.); c, hh, r = t.tex('hessian_230', 4.2, (.26, .225, .165), .5); t.lay(t.m('sack'), c, .9, 0, hh * .0024); c, hh, r = t.tex('seaside_rock', 1.8, (.165, .160, .150), .5, 1.1); sn = t.m('stone'); t.lay(sn, c * (1 + .6 * n1[:, None]), .82, 0, hh * .004 + n2 * .002); t.lay(sn * np.clip(-t.cav * 1.8, 0, 1) * .6, (.30, .29, .27), .75); t.lay(sn * ss(.05, .3, n1 + .2 * t.N[:, 1]) * .5, (.055, .062, .030), .9)
        c, hh, r = t.tex('wood', 4., (.125, .082, .050)); t.lay(t.m(WOOD), c, .55, 0, hh * .002); c, hh, r = t.tex('hessian_230', 7., (.19, .15, .095), .5); t.lay(t.m(ROPE), c * (.45 + .55 * t.ao)[:, None], .88, 0, hh * .0014); c, hh, r = t.tex('thatch', 3., (.25, .195, .115), .5); t.lay(t.m('straw'), c, .88, 0, hh * .002); st_ = np.sin(t.P[:, 0] * 800 + t.noise(30, 2) * 12); t.lay(t.m(HAIR), np.array([.30, .285, .255]) * (1 + .4 * st_[:, None]), .7, 0, st_ * .0006)
        fl = np.clip(ss(.15, .9, t.N[:, 1]) * .75 + .8 * t.cav2 + n2 * .9 + n1 * .7 - .45, 0, 1); t.lay(fl * .78, np.array([.62, .595, .54]) * (.85 + .2 * n3[:, None]), .97, 0, n3 * .0012); md = ss(.42, .0, t.P[:, 1] + n1 * .15); cm_, hm, _ = t.tex('mud', 1.8, (.075, .062, .045)); t.lay(md * .7, cm_, .6, None, hm * .002); t.lay(np.clip(t.cav2 * 2 - .3, 0, 1) * .5, (.030, .022, .018), .8); t.col *= (.5 + .5 * t.ao)[:, None]
    return dict(g=g, J=J, par=par, tails=T, paint=paint, tris=32000, tex=2048, sharp=8, smooth=4, alias=dict(handR='A0Rc', handL='A0Lc'), info=dict(kind='giant', palms=dict(A0R=[1, 0, 0], A0L=[-1, 0, 0]), legs=legs, arms=['A0R', 'A0L'], soft=soft, haft=hf_, axis=[float(x) for x in nb]))
def millstone():
    """床を転がる上臼"""
    g = Sculpt((-.55, -.16, -.55), (.55, .16, .55), .0085); p = g.part('mill1', 'stone', ['body']); _stone(g, p, A(0, 0, 0), (0, 1, 0), .415, .15, 9, True); d = dict(J=dict(body=(0, 0, 0)), par={}, tails=dict(body=(0, .2, 0)))
    def paint(t): n1, n2 = t.noise(4, 4), t.noise(18, 4, 2); c, hh, r = t.tex('seaside_rock', 1.8, (.165, .160, .150), .5, 1.1); t.lay(np.ones(t.n), c * (1 + .6 * n1[:, None]), .82, 0, hh * .004 + n2 * .002); t.lay(np.clip(-t.cav * 1.8, 0, 1) * .6, (.30, .29, .27), .75); fl = np.clip(ss(.2, .9, np.abs(t.N[:, 1])) * .6 + n2 * .9 - .2, 0, 1); t.lay(fl * .7, (.60, .58, .53), .95); t.col *= (.5 + .5 * t.ao)[:, None]
    return dict(g=g, paint=paint, tris=2400, tex=1024, alias=dict(head='body', chest='body', hips='body', handR='body', handL='body'), info=dict(kind='prop'), **d)
