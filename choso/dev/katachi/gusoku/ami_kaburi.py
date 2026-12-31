"""忘れ村の漁師の妻（体 ami）の被り物：三つに割れて外れる塩の網（crust_1〜3）を、同じ三角のまま形と色だけ直す（docs/80 §漁師の妻）。
使い方：python3 ami_kaburi.py <project_soul の写し>　→ dev/shisan/assets/chars/ami*.bin・ami_color.webp（組み立ての時に上へ重なる）
前：耳の横で左右へ 33cm 張り出し、絵が白く縮れていて、白髪のかつらに見えた。後：頭に沿い、背へ長く引く濡れた網。前は手元の仕事の上で切れる"""
import json, sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import cKDTree
SRC = sys.argv[1] + '/assets/chars/'; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../shisan/assets/chars/'); PI = np.pi
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
UV, ASI = [], []
for s in ('', '_l1', '_l2'):
    j = json.load(open(SRC + f'ami{s}.json')); b = bytearray(open(SRC + f'ami{s}.bin', 'rb').read()); n, ni = j['verts'], j['index']; lo, sz = np.array(j['lo']), np.array(j['sz'])
    q = np.frombuffer(b, np.uint16, n * 4).reshape(-1, 4).copy(); p = lo + q[:, :3] / 65535 * sz; uv = np.frombuffer(b, np.uint16, n * 2, n * 8).reshape(-1, 2) / 65535; N = np.frombuffer(b, np.int8, n * 4, n * 12).reshape(-1, 4).copy()
    sk = np.frombuffer(b, np.uint8, n * 4, n * 16).reshape(-1, 4).copy(); sw = np.frombuffer(b, np.uint8, n * 4, n * 20).reshape(-1, 4).copy(); I = np.frombuffer(b, np.uint16, ni, n * 24).astype(int); B = {k: i for i, k in enumerate(j['bones'])}
    T = np.concatenate([I[a:a + c] for k, (a, c) in j['parts'].items() if 'crust' in k]).reshape(-1, 3); C = np.unique(T); body = np.unique(I[:j['parts']['crust_1'][0]]); UV.append((uv, T)); T0 = I[:j['parts']['crust_1'][0]].reshape(-1, 3); ASI.append((uv, T0[p[T0][:, :, 1].max(1) < .20]))
    P = p[C]; _, w = np.unique(np.round(P, 4), axis=0, return_inverse=True); w = w.ravel(); m = w.max() + 1; mp = np.zeros(n, int); mp[C] = w; F = mp[T]; X = np.stack([np.bincount(w, P[:, k]) / np.bincount(w) for k in range(3)], 1)
    cz = lambda y: -.005 + .035 * ss(1.50, 1.66, y); pol = lambda V: (np.arctan2(V[:, 0], V[:, 2] - cz(V[:, 1])), np.hypot(V[:, 0], V[:, 2] - cz(V[:, 1])))
    E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0)   # 縮れを均す
    for f in (.5, -.52) * (6 if not s else 3):
        A = np.zeros_like(X); c = np.zeros(m); np.add.at(A, E[:, 0], X[E[:, 1]]); np.add.at(A, E[:, 1], X[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); X = X + f * (A / np.maximum(c, 1)[:, None] - X)
    a, r = pol(X); y = X[:, 1]; bk = ss(.35, -.75, np.cos(a))                                       # 背 1、前 0
    t = np.clip((1.62 - y) / (1.62 - 1.16), 0, 1.1); yb = 1.62 - (1.62 - (1.20 - .52 * bk + .05 * np.sin(a * 3 + 1))) * t ** 1.05; Y = np.where(y < 1.62, yb, y)
    k = np.interp(y, [1.16, 1.30, 1.44, 1.56, 1.66, 1.84], [.80, .80, .72, .66, .80, .97]); R = r * k; R = R + bk * .05 * t ** 1.5
    R = R + (.013 * np.abs(np.sin(a * 5.5 + 1.2 * np.sin(a * 2) + .8)) ** .7 - .006) * ss(1.62, 1.40, y) * (1 + 2.2 * bk)             # 重みで落ちた縦の襞
    V = np.stack([np.sin(a) * R, Y, cz(Y) + np.cos(a) * R], 1)
    Q = p[body]; ok = (np.abs(Q[:, 0]) < .30) & (Q[:, 1] > .5); Q = Q[ok]; qa, qr = pol(Q); W9 = lambda aa, yy: np.stack([np.cos(aa) * .16, np.sin(aa) * .16, yy], 1); kd = cKDTree(W9(qa, Q[:, 1])); va, vr = pol(V)   # 体の外へ出す
    d, i = kd.query(W9(va, V[:, 1]), k=14); need = np.where(d < .06, qr[i], 0).max(1) + .012; e = np.maximum(vr, need); V2 = V.copy(); V2[:, 0] = np.sin(va) * e; V2[:, 2] = cz(V[:, 1]) + np.cos(va) * e
    c0 = np.array([0, 1.655, .020]); H = p[body]; H = H[H[:, 1] > 1.58] - c0; hl = np.linalg.norm(H, axis=1); u = V - c0; ul = np.linalg.norm(u, axis=1); d, i = cKDTree(H / hl[:, None]).query(u / ul[:, None], k=20)   # 頭は球の向きに出す（横だけに押すと、頂きが輪に広がって、缶の蓋になった）
    nl = np.maximum(ul, np.where(d < .22, hl[i], 0).max(1) + .014); u = u / ul[:, None]; nl = np.where(u[:, 1] > .3, np.minimum(nl, (1.837 - c0[1]) / np.maximum(u[:, 1], .3)), nl); m9 = ss(1.60, 1.68, V[:, 1])[:, None]; V = V2 * (1 - m9) + (c0 + u * nl[:, None]) * m9
    G = V[F]; g = np.cross(G[:, 1] - G[:, 0], G[:, 2] - G[:, 0]); M = np.zeros_like(V); [np.add.at(M, F[:, k], g) for k in range(3)]; M /= np.linalg.norm(M, axis=1)[:, None] + 1e-12
    old = N[C, :3] / 127.; new = M[w]; flip = np.sign((old * new).sum(1)); flip[flip == 0] = 1; N[C, :3] = np.round(new * flip[:, None] * 127)
    p[C] = V[w]; q[C, :3] = np.clip(np.round((p[C] - lo) / sz * 65535), 0, 65535)
    yy = p[C, 1]; h = ss(1.50, 1.60, yy); c = ss(1.02, 1.25, yy) * (1 - h); u = np.clip(1 - h - c, 0, 1); hp = u * ss(1.08, .85, yy); wt = np.stack([h, c, u - hp, hp], 1); wi = np.floor(wt / wt.sum(1, keepdims=True) * 255).astype(int); wi[np.arange(len(C)), wi.argmax(1)] += 255 - wi.sum(1); sk[C] = [B['head'], B['chest'], B['spine'], B['hips']]; sw[C] = wi
    for arr, o in ((q, 0), (N, n * 12), (sk, n * 16), (sw, n * 20)): z = arr.tobytes(); b[o:o + len(z)] = z
    open(OUT + f'ami{s}.bin', 'wb').write(b); print(s or '元', len(T), '三角', V.min(0).round(2), V.max(0).round(2))
im = Image.open(SRC + 'ami_color.webp').convert('RGB'); S = im.size[0]; mk = Image.new('L', im.size); D = ImageDraw.Draw(mk)
for uv, T in UV: [D.polygon([(uv[i][0] * S, (1 - uv[i][1]) * S) for i in t], fill=255, outline=255) for t in T]
mk = np.asarray(mk.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.7)))[..., None] / 255.; c = np.asarray(im) / 255.; L = c.mean(-1, keepdims=True); k = ss(.22, .80, L)
net = np.array([.150, .142, .128]) * (1 - k) + np.array([.500, .475, .420]) * k                     # 白く縮れた塩 → 樽の渋で染めた濡れ網。結び目だけ明るい
ma = Image.new('L', im.size); D = ImageDraw.Draw(ma)
for uv, T in ASI: [D.polygon([(uv[i][0] * S, (1 - uv[i][1]) * S) for i in t], fill=255, outline=255) for t in T]
ma = np.asarray(ma.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.7)))[..., None] / 255.; c = c * (1 - ma) + c * np.array([.40, .33, .26]) * ma   # 裸足は泥の色（真っ白で、石膏に見えた）
o = Image.fromarray(np.uint8(np.clip(c * (1 - mk) + net * mk, 0, 1) * 255)); o.save(OUT + 'ami_color.webp', quality=92, method=6); os.makedirs(OUT + 'h', exist_ok=True); o.resize(Image.open(SRC + 'h/ami_color.webp').size, Image.LANCZOS).save(OUT + 'h/ami_color.webp', quality=90, method=6)   # 遠く用の小さい写しも
