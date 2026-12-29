# 兵と具足の形の道具（docs/80）。../yoroi.py の段板の道具に、距離の式からの造形（神々の係の kami/kata.py と同じ考え）、顔・面・兜・襟の共通の土台を足した物
#  使い方：python3 kata.py <project_soul の写し> 名…（名が無ければ全部）。h_ で始まる名は兵の体、ほかは主人公の体。並行に動かしてよい
#  書く先は ../../shisan/assets/yoroi/。形式3：位置 u16x4（lo・sz で戻す）, uv 半精度x2, 向きと陰 i8x4, 質 u8x4, 骨 u8x4, 重み u8x4, 索引 u16。json の hide は、着ている間に描かない体の三角
import sys, os, json, re, numpy as np
from skimage.measure import marching_cubes
import fast_simplification as FS
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); PS = os.path.abspath(sys.argv[1]); ARG = sys.argv[2:]; DST = os.path.join(HERE, '../../shisan/assets/yoroi/'); TMP = os.environ.get('GU_TMP', '/tmp/gu_kata/'); HEI = '--hei' in ARG; ARG = [a for a in ARG if a != '--hei']
os.makedirs(TMP + 'nana/yo', exist_ok=True)
# 体の部品（三角の始まり, 数）：zukin 頭巾と元の兜、mune 元の胸当て、koshi 腰から膝の垂れ、kasa 兵の鉄の笠、kata 兵の肩布、zubon 兵の腰布、himo 兵の襷と飾り緒、kai 兵の腹の藤壺
KAKU = {'kutsu': [[9349, 2216], [18670, 252]] if HEI else [[17107, 1412], [27242, 1412]], 'zukin': [[28654, 1498], [30968, 3376]], 'koshi': [[34856, 1828]], 'mune': [[3299, 1676]], 'kasa': [[7843, 920], [17109, 441]], 'kata': [[14934, 914], [8763, 586]], 'zubon': [[13746, 1188]], 'atama': [[0, 2496], [2496, 669], [8515, 248]], 'ita': [[4975, 3384], [9075, 1417], [19211, 1417], [13978, 1916], [24113, 1916], [34344, 512], [36684, 1416], [18519, 692], [8383, 692]], 'himo': [[13440, 306], [12864, 576]], 'kai': [[16290, 819], [17550, 1120]]}
src = open(os.path.join(HERE, '../yoroi.py')).read()
def kae(a, b):
    global src
    assert a in src, a; src = src.replace(a, b)
kae("S='/tmp/claude-0/s/678062605581/scratchpad/omoi/'", f"S={TMP!r}"); kae("S+f'hm/assets/chars/", f"{PS + '/assets/chars/'!r}+f'"); kae("exec(open(S+'nana/yoroi_sets.py').read())", ''); kae("MOTO='soldier' if '--hei' in sys.argv else 'player'", f"MOTO={'soldier' if HEI else 'player'!r}")
kae('W,np.array([[.9,.5]]),flip=False)','W,np.array([[.42,.18]]),flip=False)'); kae("bone(**{'arm'+side:.62,'clav'+side:.38})","bone(**{'arm'+side:.46,'clav'+side:.54})")
kae('n=cols; t=np.linspace(0,1,8); a=np.arange(n)/n*2*PI;','n=cols; t=np.linspace(0,1,8); a=np.arange(n)/n*2*PI+PI;')
# 隠す部品を抜いた体から距離の場を作る（襟や兜が、消えた頭巾の分だけ浮くのを防ぐ）
kae("if MOTO=='player': BP=shita(BP)", "BP0,BN0,SI0,SW0=BP,BN,SI,SW; KQ=np.ones(len(BI),bool)\nfor k_ in (('zukin','koshi','mune','ita') if MOTO=='player' else ('kasa','kata','zubon','himo','kai','atama')):\n    for a_,c_ in KAKU[k_]: KQ[a_:a_+c_]=False\nVQ=np.unique(BI[KQ]); BP=BP[VQ]; BN=BN[VQ]; SI=SI[VQ]; SW=SW[VQ]"); kae("field_{MOTO}3.npy", "field_{MOTO}g7.npy")
# 横の目盛りを段の中でそろえる：裾の広がりで、毛や縅が斜めに寝るのを防ぐ
kae("np.linalg.norm(np.diff(P,axis=1),axis=2),1)],1); U=", "np.linalg.norm(np.diff(P,axis=1),axis=2),1)],1); ln=np.broadcast_to(ln.mean(0),ln.shape).copy(); U=")
sys.argv = [sys.argv[0]]; exec(src)
t9 = open(os.path.join(HERE, '../yoroi_sets.py')).read(); keep = []; on = 0
for l in t9.split('\n'):
    if re.match(r'(def (k_|s_|d_|suri|tama|yaiba|hinowa|mikazuki|tori)\b|arc=|SH=)', l): on = 1; keep.append(l)
    elif re.match(r'\S', l): on = 0
    elif on: keep.append(l)
exec('\n'.join(keep))
# ================= 距離の式 =================
sin, cos, pi, hyp = np.sin, np.cos, np.pi, np.hypot; mn = np.minimum; mx = np.maximum; ab = np.abs; clip = np.clip; exp = np.exp
g1 = lambda x, w: np.exp(-(x / w) ** 2)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(clip((x - a) / (b - a), 0, 1))
def cap(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb; a = np.array(a, float); b = np.array(b, float); d = b - a; t = clip(sum((p[i] - a[i]) * d[i] for i in range(3)) / max(1e-9, (d * d).sum()), 0, 1); return np.sqrt(sum((p[i] - a[i] - d[i] * t) ** 2 for i in range(3))) - (ra + (rb - ra) * t)
def box(p, c, r, e=0.): q = [ab(p[i] - c[i]) - r[i] + e for i in range(3)]; return np.sqrt(sum(mx(x, 0) ** 2 for x in q)) + mn(mx(mx(q[0], q[1]), q[2]), 0) - e
def ell(p, c, r):
    k0 = np.sqrt(sum(((p[i] - c[i]) / r[i]) ** 2 for i in range(3))); k1 = np.sqrt(sum(((p[i] - c[i]) / r[i] ** 2) ** 2 for i in range(3))); return np.where(k0 < .25, (k0 - 1) * min(r), k0 * (k0 - 1) / mx(k1, 1e-6))
def tor(p, c, R, r, ax=2): u = [p[i] - c[i] for i in range(3)]; w = u.pop(ax); return hyp(hyp(*u) - R, w) - r
def cyl(p, c, r, h, ax=1): u = [p[i] - c[i] for i in range(3)]; w = u.pop(ax); return mx(hyp(*u) - r, ab(w) - h)
def sm(a, b, k=.02): h = clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def sx(a, b, k=.01): return -sm(-a, -b, k)   # なめらかな共通部分。引く時は sx(a,-b)
def rot(p, ax, a, c=(0, 0, 0)):
    q = [p[i] - c[i] for i in range(3)]; i, j = [(1, 2), (2, 0), (0, 1)][ax]; ca, sa = cos(a), sin(a); u, v = q[i] * ca + q[j] * sa, -q[i] * sa + q[j] * ca; q[i], q[j] = u, v; return [q[k] + c[k] for k in range(3)]
def curve(p, L, r, k=0):
    L = np.asarray(L, float); r = np.broadcast_to(r, (len(L),)); d = 9.
    for i in range(len(L) - 1): e = cap(p, L[i], L[i + 1], r[i], r[i + 1]); d = mn(d, e) if not k or i == 0 else sm(d, e, k)
    return d
def ns(x, y, z):
    f = lambda t: t * t * (3 - 2 * t); X, Y, Z = np.broadcast_arrays(x, y, z); i, j, k = np.floor(X), np.floor(Y), np.floor(Z); u, v, w = f(X - i), f(Y - j), f(Z - k); h = lambda a, b, c: (lambda s: s - np.floor(s))(sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453); g = lambda a, b, t: a + (b - a) * t
    return g(g(g(h(i, j, k), h(i + 1, j, k), u), g(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), g(g(h(i, j, k + 1), h(i + 1, j, k + 1), u), g(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w)
def mesh(f, lo, hi, h, cap9=None):
    lo, hi = np.array(lo, float), np.array(hi, float); N = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(N[i]) * h for i in range(3)]; G = np.meshgrid(*ax, indexing='ij'); F = np.broadcast_to(np.asarray(f(G), float), N).copy()
    for a in range(3): s = [slice(None)] * 3; s[a] = 0; F[tuple(s)] = mx(F[tuple(s)], h); s[a] = -1; F[tuple(s)] = mx(F[tuple(s)], h)
    if F.min() >= 0: raise SystemExit('形が無い')
    V, I, _, _ = marching_cubes(F, 0., spacing=(h, h, h)); V = V + lo; e = h * .4; g = lambda d: np.asarray(f([V[:, i] + d[i] for i in range(3)]), float); n = lambda: nz(np.stack([g((e, 0, 0)) - g((-e, 0, 0)), g((0, e, 0)) - g((0, -e, 0)), g((0, 0, e)) - g((0, 0, -e))], 1))
    if cap9 and len(I) > cap9: V, I = FS.simplify(V.astype(np.float32), I.astype(np.int32), target_count=cap9, agg=4); V = V.astype(float)
    k = n(); fn = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]); I = I[:, ::-1] if np.einsum('ij,ij->i', fn, k[I[:, 0]]).sum() < 0 else I; return V, I, k
def sdf(s, f, lo, hi, h, mat, W, cap9=4000, wear=70, am3=1, uv=None, kage=1.):  # 式の形を、骨に付ける。陰は式そのものから取る。面の向きも式から取る（面の角張りが出ない）
    V, I, n = mesh(f, lo, hi, h, cap9); ao = 0
    for t in (.012, .03, .06): ao = ao + clip(np.asarray(f([V[:, i] + n[:, i] * t for i in range(3)])) / (t * .8), 0, 1)
    ao = 1 - kage * (.75 - .75 * ao / 3); rd = clip(-np.asarray(f([V[:, i] - n[:, i] * .010 for i in range(3)])) / .010, 0, 1); u = np.where(ab(n[:, 2]) >= ab(n[:, 0]), V[:, 0], V[:, 2]); U = np.stack([u, 0 * u + .35], 1) if uv is None else uv(V); k = s.n; s.add(V, U, np.stack([0 * u + (mat(V) if callable(mat) else mat), wear + 150 * (1 - rd) ** 1.5, 0 * u + 100, 0 * u + am3], 1), W, I, ao); s.muki.append((k, n))
class Me(Me):
    def __init__(s): super().__init__(); s.muki = []; s.hide = []; s.ato = []
    def ugoka(s, i0, f):  # i0 番目から後に積んだ形を動かす
        for i in range(i0, len(s.P)): s.P[i] = f(s.P[i])
    sdf = sdf
    def out(s, name):
        if s.ato: s.S5 = [np.concatenate(s.P), np.concatenate(s.I), np.concatenate(s.W)]; [f() for f in s.ato]
        if getattr(s, 'S9', 0): saya_(s)
        P = np.concatenate(s.P) + [0, 10 if name[:2] == 'w_' else 0, 0]; I = np.concatenate(s.I); U = np.concatenate(s.U); A = np.concatenate(s.A); W = np.concatenate(s.W); ao = np.concatenate(s.ao); fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); nn = np.zeros_like(P)
        for k in range(3): np.add.at(nn, I[:, k], fn)
        nn = nz(nn)
        for a, q in s.muki: nn[a:a + len(q)] = q
        n = len(P); ix = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, ix, 1); w = w / w.sum(1, keepdims=True); wb = np.round(w * 255).astype(int); wb[:, 0] += 255 - wb.sum(1); assert n < 65536, n
        d = np.where(P[:, 1] > 1.52, 1., dist(P + nn * .05) / .05); ao = clip(ao * (.70 + .30 * clip(d * .9 + .15, 0, 1)), 0, 1); lo = P.min(0); sz = P.max(0) - lo
        buf = np.concatenate([np.round((P - lo) / sz * 65535), np.zeros((n, 1))], 1).astype(np.uint16).tobytes() + U.astype(np.float16).tobytes() + np.concatenate([np.round(nn * 127), np.round(ao * 127)[:, None]], 1).astype(np.int8).tobytes() + np.round(A).clip(0, 255).astype(np.uint8).tobytes() + ix.astype(np.uint8).tobytes() + wb.astype(np.uint8).tobytes() + I.astype(np.uint16).tobytes()
        hide = sorted(sum((KAKU[k] for k in s.hide), [])); import zlib; z9 = zlib.compressobj(9, 8, -15); buf = z9.compress(buf) + z9.flush(); open(DST + name + '.bin', 'wb').write(buf); json.dump({'fmt': 3, 'z': 1, 'v': n, 'i': int(I.size), 'lo': [float(x) for x in lo], 'sz': [float(x) for x in sz], 'hide': hide, 'parts': s.parts}, open(DST + name + '.json', 'w'), separators=(',', ':')); print(name, '点', n, '三角', len(I), len(buf) // 1024, 'KB', flush=True)
# 胴だけの距離の場：腕を抜く（帯や胴の板が、下げた腕に当たって輪に広がるのを防ぐ）
def _dou9():  # 向きを付けない離れ。外から内へ寄せるだけなので、開いた皮の縁でも狂わない。元の胸当ては隠すが、胴の太さはそれに合わせる
    f = TMP + f'nana/yo/dou_{MOTO}5.npy'
    try: return np.load(f)
    except Exception: pass
    q9 = np.ones(len(BI), bool)
    for k_ in (('zukin', 'koshi', 'ita') if MOTO == 'player' else ('kasa', 'kata', 'zubon', 'himo', 'kai')):
        for a_, c_ in KAKU[k_]: q9[a_:a_ + c_] = False
    v = np.unique(BI[q9]); P, I9, W9 = BP0[v], SI0[v], SW0[v]; om = lambda n: (W9 * np.isin(I9, [B[x] for x in n])).sum(1)
    q = (om(['foreL', 'foreR', 'handL', 'handR']) < 100) & (om(['head']) < 100) & ~((om(['armL', 'armR']) > 128) & (P[:, 1] < 1.385)); P = P[q]
    g = np.stack(np.meshgrid(*[LO[i] + np.arange(NN[i]) * H for i in range(3)], indexing='ij'), -1).reshape(-1, 3); D = cKDTree(P).query(g, workers=4)[0].reshape(NN); D = gaussian_filter(mx9(D - .004, 0), .8).astype(np.float32); np.save(f, D); return D
mx9 = np.maximum; FDD = _dou9(); FD0 = FD
def karada(fn):  # 胴だけの場で測る
    def g(*a, **k):
        global FD; o = FD; FD = FDD
        try: return fn(*a, **k)
        finally: FD = o
    return g
uchiD = karada(uchi)   # 胴に載せる飾りは、これで測る
# ================= 骨の重み =================
CH = bone(chest=1); NEK = bone(neck=.6, chest=.4); HP = bone(hips=1)
def WD(P): y = P[:, 1]; k = clip((y - 1.10) / .18, 0, 1)[:, None]; h = clip((1.06 - y) / .10, 0, 1)[:, None] * .6; return CH * k * (1 - h) + bone(spine=1) * (1 - k) * (1 - h) + HP * h   # 胴の板と同じ重み。帯・縄・飾りはこれで胴と一緒に動く
_T = cKDTree(BP); _Wf = np.zeros((len(BP), 21)); [np.add.at(_Wf, (np.arange(len(BP)), SI[:, j]), SW[:, j] / 255.) for j in range(4)]
def WB(P): d, i = _T.query(P, k=16); q = 1 / (d + .02) ** 2; w = (_Wf[i] * q[..., None]).sum(1); return w / w.sum(1, keepdims=True)   # 体の肌と同じ重み（近い16点の均し）
def WK(P): x = P[:, :1]; k = clip((ab(x) - .085) / .11, 0, 1) * .85 * clip((P[:, 1:2] - 1.18) / .12, 0, 1); return WD(P) * (1 - k) + (bone(clavL=.6, armL=.4) * (x > 0) + bone(clavR=.6, armR=.4) * (x <= 0)) * k   # 肩に掛かる布：内は胸、外は肩
def suso(y, k0=.92, d=.13):
    def W(P): k = (clip((y - P[:, 1]) / d, 0, 1) * k0)[:, None]; L = ss(-.055, .055, P[:, :1]); s = ss(.62, .40, P[:, 1:2]) * .55; return HP * (1 - k) + ((bone(thighL=1) * (1 - s) + bone(shinL=1) * s) * L + (bone(thighR=1) * (1 - s) + bone(shinR=1) * s) * (1 - L)) * k   # 膝より下は脛にも付ける（板のまま前へ跳ねない）
    return W
# ================= 胴と帯（../yoroi.py の物を置き換える） =================
@karada
def rin(y, off, n=48, k=3):  # 高さ y の胴まわりの輪（y は数か列）
    a = np.arange(n) / n * 2 * PI; d = np.stack([sin(a), 0 * a, cos(a)], -1); y = np.broadcast_to(y, (n,)); c = np.stack([0 * a, y, 0 * a - .012], -1); q = uchi(c, d, off, .30, .05); q = smooth(q[None], k, True)[0]; return c + d * q[:, None], a
@karada
def dou(m, mat=0, rows=6, cols=40, off=.020, y0=.985, yt=1.475, ys=1.345, trim=2, step=.007, bulge=0., kata=4, eri9=.022, saki=None):
    saki = saki if saki is not None else (.012 if mat in (0, 1, 8, 12, 24) else .004)
    """胴：前と後ろは鎖骨の下まで上がり、脇は低い。saki：前の稜"""
    def pos(U, V, of):
        a = (U - .5) * 2 * PI; f = ab(cos(a)); top = ys + (yt - ys) * ss(.28, .80, f) - eri9 * np.exp(-((a / .42) ** 2)); y = mn(yt + (y0 - yt) * V, top); c = np.stack([0 * y, y, -.012 + 0 * y], -1); d = np.stack([sin(a), 0 * a, cos(a)], -1); s = y.shape; rm = .235 + .03 * ab(cos(a)); r = uchi(c.reshape(-1, 3), d.reshape(-1, 3), off, rm.reshape(-1), .05).reshape(s); r = smooth(mx(smooth(r, 12, True), r), 3, True) + .002 if min(s) > 2 else r; r = r - (.012 * np.exp(-((y - 1.33) / .10) ** 2) + .016 * np.exp(-((y - 1.09) / .07) ** 2)) * (1 if MOTO == 'player' else .55) if min(s) > 2 else r; r = r + bulge * np.exp(-((y - 1.27) / .12) ** 2) * clip(cos(a), 0, 1) + saki * np.exp(-(a / .16) ** 2) * ss(1.0, 1.2, y); return c + d * (r + of)[..., None]
    ita(m, pos, rows, cols, mat, WD, step=step, trim=trim, wrap=True, per=max(2, int(np.ceil((yt - y0) / rows / .042)))); 
    if kata is not None: katahimo(m, kata, off)
    return pos
@karada
def katahimo(m, mat=4, off=.02, w=.024, x0=.108):  # 肩で胴を吊る帯。体に沿わせ、両端は胴の板の下へ入れる
    for s in (-1, 1):
        def pos(U, V, of): f = 1.05 - 2.10 * V; x = s * (x0 + w * (U * 2 - 1)); c = np.stack([x, 1.30 + 0 * x, -.012 + 0 * x], -1); d = np.stack([0 * x, cos(f), sin(f)], -1); sh = x.shape; r = uchi(c.reshape(-1, 3), d.reshape(-1, 3), off * .45, .29, .05, .003).reshape(sh); r = smooth(r, 3) if min(sh) > 2 else r; r = r - .045 * ss(1.445, 1.375, 1.30 + cos(f) * r); return c + d * (r + of)[..., None]
        ita(m, pos, 1, 3, mat, WK, step=.001, per=16, trim=None, thick=.008)
def obi(m, y=1.0, r=.011, mat=3, off=.016, W=None, nami=0., n=40, maki=1, musubi=0):  # 帯・縄：胴の上に載る。maki：巻く数、musubi：結び目と垂れ
    W = W or WD; L = []
    for i in range(maki):
        a = np.arange(n) / n * 2 * PI; P, _ = rin(y - i * r * 1.75 + nami * sin(a + 1), off, n); m.tube(P, r * (1 - .06 * i), mat, W, k=7, closed=True); L.append(P)
    if musubi:
        i = int(n * (.055 if musubi > 0 else .945)); p = L[0][i] + [0, -r, 0]; o = nz(np.array([p[0], 0, p[2] + .012])); t = nz(np.cross([0, 1, 0], o)); W2 = suso(y, .80, .2)
        m.tube([p + o * r * .4 + t * r * 1.5 + [0, r * 1.7, 0], p + o * r * 1.9 + t * r * .8, p + o * r * 2.1 - t * r * .8, p + o * r * .4 - t * r * 1.5 - [0, r * 2.4, 0]], r * .95, mat, W, k=7)
        for s, l in ((1, .17), (-1, .12)): q = np.linspace(0, 1, 7); m.tube(p + o * r * 1.5 + np.stack([t[0] * s * (.012 + .02 * q) + o[0] * .020 * q, -l * q - .01, t[2] * s * (.012 + .02 * q) + o[2] * .020 * q], -1), np.r_[np.full(6, r * .72), r * 1.05], mat, W2, k=6)
def saku(a, s=0.):  # 裾の裂け（0〜1）。角張った段で切らず、なだらかな波に細かいほつれを足す
    return clip(.42 + .26 * sin(a * 4.3 + 1.3 + s) + .17 * sin(a * 9.7 + .7 + 2 * s) + .11 * sin(a * 23 + 3 * s) + .06 * sin(a * 61 + s), 0, 1) ** 1.3
@karada
def tare(m, a0, l=.40, w=.10, y=.985, mat=4, off=.034, flare=.030, rows=8, hida=.012, sake=.0, n=8, y9=None, W=None, trim=None):  # 垂れ布：襞と、裂けた裾
    def pos(U, V, of):
        a = a0 + (U - .5) * w / .17; k = sake * saku(U * w * 14 + a0 * 3, a0); yy = y - l * V * (1 - k); c = np.stack([0 * yy, yy, -.012 + 0 * yy], -1); d = np.stack([sin(a), 0 * a, cos(a)], -1); c1 = c.copy(); c1[..., 1] = mx(yy, .90); sh = yy.shape; r = uchi(c1.reshape(-1, 3), d.reshape(-1, 3), off, .29, .05).reshape(sh); r = smooth(r, 3) if min(sh) > 2 else r; return c + d * (r + flare * V ** 1.2 + hida * 1.5 * (.25 + .75 * V) * ss(0, .2, V) * (1.1 * (1 - 2 * ab(sin(U * w * 38 + a0 * 7 + .35 * sin(V * 4))) ** 1.5) + .22 * sin(U * w * 120 + 2 + V * 3)) + of)[..., None]
    ita(m, pos, 1, n, mat, W or suso(y), step=.0, per=rows, trim=trim, thick=.004, top=False)
@karada
def hakama(m, l=.52, mat=4, n=88, y=.995, flare=.10, off=.034, hida=.016, nh=17, sake=.10, rows=10, wari=None, W=None):  # ひと続きの腰布。襞は上から始まり、裾は裂けて不揃い。wari：前を割る半角
    a1 = PI if wari is None else PI - wari / 2
    def pos(U, V, of):
        a = (PI if wari else 0) + (U - .5) * 2 * a1; q = saku(U * 2 * PI * (1 if wari is None else .9), nh * .37); q = q * 1.0; yy = y - l * V * (1 - sake * q); c = np.stack([0 * yy, yy, -.012 + 0 * yy], -1); d = np.stack([sin(a), 0 * a, cos(a)], -1); c1 = c.copy(); c1[..., 1] = mx(yy, .90); sh = yy.shape; r = uchi(c1.reshape(-1, 3), d.reshape(-1, 3), off, .29, .05).reshape(sh); r = smooth(r, 4, wari is None) if min(sh) > 2 else r; N9 = round(nh * .75); h = (.5 + .9 * V) * 1.5 * (1 - 1.7 * ab(sin(a * N9 / 2 + .55 * sin(a * 3 + 1) + .22 * sin(V * 3.2 + a * 2))) ** 1.6) + .16 * sin(a * N9 * 2 + 2 * sin(a) + V * 5); return c + d * (r + (flare * (.72 + .28 * sin(a * 2 + 1.1))) * V ** 1.15 + hida * h * ss(0, .35, V) + of)[..., None]
    ita(m, pos, 1, n, mat, W or suso(y), step=.0, per=rows, trim=None, thick=.006, wrap=wari is None, top=False)
# 胸の型：同じ丸い一枚板にしないための、載せ物（どれも胴の表に沿わせる）
def _omo(x, y, off):  # 胴の前の表（x, y は列）
    a = np.arctan2(x, .19) * (1 + 1.1 * clip(ab(x) - .16, 0, .2) / .2); c = np.stack([0 * y, y, 0 * y - .012], -1); d = np.stack([sin(a), 0 * a, cos(a)], -1); r = uchiD(c, d, off, .30, .05); return c + d * smooth(np.asarray(r)[None], 2)[0][:, None], d
def omote(m, c, d, ue=.10):  # 出来上がった衣の、いちばん外の面へ線を落とす（out の時に呼ぶ）。返り：点と、そこの衣の重み。衣と同じに動くので、浮かず、沈まない
    P, I, W = m.S5
    if not hasattr(m, 'T5'): ude = [B[k + s_] for s_ in 'LR' for k in ('arm', 'fore', 'hand')] + [B['head']]; ok = (W[I][:, :, ude].sum(2).max(1) < .30) & (P[I][:, :, 1].min(1) > .80); m.T5 = I[ok]
    T = m.T5; A = P[T[:, 0]]; E1 = P[T[:, 1]] - A; E2 = P[T[:, 2]] - A; c = np.asarray(c, float); d = nz(np.asarray(d, float)); b0 = uchi(c, d, .004, .30, .05); ue = np.broadcast_to(ue, (len(c),)); R = np.zeros(len(c)); Wo = np.zeros((len(c), W.shape[1]))
    for i in range(len(c)):
        h = np.cross(d[i], E2); a = (E1 * h).sum(1); a = np.where(ab(a) < 1e-12, 1e-12, a); s_ = c[i] - A; u = (s_ * h).sum(1) / a; q = np.cross(s_, E1); v = (q * d[i]).sum(1) / a; t = (E2 * q).sum(1) / a; ok = (u >= -.001) & (v >= -.001) & (u + v <= 1.001) & (t > b0[i] - .01) & (t < b0[i] + ue[i])
        if ok.any(): k = np.argmax(np.where(ok, t, -1)); R[i] = t[k]; Wo[i] = W[T[k, 0]] * (1 - u[k] - v[k]) + W[T[k, 1]] * u[k] + W[T[k, 2]] * v[k]
        else: R[i] = b0[i] + .02; j = np.argmin(((P - (c[i] + d[i] * R[i])) ** 2).sum(1)); Wo[i] = W[j]
    return R, Wo
def nameru(R, W, wrap, n=2):  # 線の凸凹をならす。へこみだけを埋め、沈めない。一点だけ飛び出した所は、隣の並みへ戻す
    from scipy.ndimage import median_filter
    M9 = median_filter(R, 7, mode='wrap' if wrap else 'nearest'); R = mn(R, M9 + .010); W = np.stack([median_filter(W[:, i], 5, mode='wrap' if wrap else 'nearest') for i in range(W.shape[1])], 1); W = W / mx(W.sum(1, keepdims=True), 1e-6)
    for _ in range(n): Q = (np.roll(R, 1) + R * 2 + np.roll(R, -1)) / 4; Q = Q if wrap else np.r_[R[0], Q[1:-1], R[-1]]; R = mx(R, Q)
    from scipy.ndimage import gaussian_filter1d
    R = mx(gaussian_filter1d(R, 1.6, mode='wrap' if wrap else 'nearest'), R - .002)
    for _ in range(14): Q = (np.roll(W, 1, 0) + W * 2 + np.roll(W, -1, 0)) / 4; W = Q if wrap else np.concatenate([W[:1], Q[1:-1], W[-1:]])
    return R, W
def haru(m, c, d, r, mat, closed=False, k=6, saki=None, ue=.10):  # 衣の上へ縄を張る。saki：最後に足す点（と重み）
    def f():
        R, W = nameru(*omote(m, c, d, ue), closed); L = np.asarray(c) + nz(np.asarray(d, float)) * (R + r * .85)[:, None]
        if saki is not None: L = np.concatenate([L, saki[0]]); W = np.concatenate([W, np.broadcast_to(saki[1](saki[0]) if callable(saki[1]) else saki[1], (len(saki[0]), W.shape[1]))])
        W9 = np.concatenate([W, W[:1]]) if closed else W; m.tube(L, r, mat, lambda P: np.repeat(W9, len(P) // len(W9), 0), k=k, closed=closed)
    m.ato.append(f)
def obikawa(m, P, d, w, mat, W, n9, kane, wrap):  # 革帯の実体：P 芯, d 外向き。ふちの丸い平たい帯と、角い留め具
    T9 = nz(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if wrap else nz(np.gradient(P, axis=0)); d = nz(d - T9 * np.sum(d * T9, -1, keepdims=True)); s = nz(np.cross(T9, d)); k = np.array([-1, -.55, .55, 1]); h = np.array([-.003, .0025, .0025, -.003]); n = len(P); t = np.linspace(0, 1, n)
    G9 = P[:, None] + s[:, None] * (k * w)[None, :, None] + d[:, None] * h[None, :, None]
    if wrap: G9 = np.concatenate([G9, G9[:1]]); t = np.linspace(0, 1, n + 1)
    m.grid(G9, np.stack([np.broadcast_to(k * w, G9.shape[:2]), np.broadcast_to((t * n9)[:, None] * .3, G9.shape[:2])], -1), np.stack([0 * G9[..., 0] + mat, np.broadcast_to(np.array([200, 60, 60, 200.]), G9.shape[:2]), 0 * G9[..., 0] + 120, 0 * G9[..., 0] + 1], -1).reshape(-1, 4), W, .95, flip=True); m.grid(G9, np.zeros(G9.shape[:2] + (2,)), [mat, 60, 0, 1], W, .5)
    if kane is not None: i = kane; q, T8, s8, d8 = P[i], T9[i], s[i], d[i]; L = [q + s8 * w * 1.35 * a + T8 * .017 * b + d8 * .006 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; m.tube(np.array(L), .0036, 2, W, k=5, closed=True); m.tube([q - s8 * w * .2 + T8 * .017 + d8 * .006, q - s8 * w * .2 - T8 * .015 + d8 * .009], .0026, 2, W, k=5)
def suji(x0, a0=-1.45, a1=1.30, n=26):  # 肩を越える筋：背の帯から肩、胸、前の帯まで。芯と向きの列
    q = np.sign(x0) or 1; X = ab(x0); f = np.linspace(a0, a1, n); c = np.stack([0 * f + q * X, 1.30 + 0 * f, -.012 + 0 * f], -1); d = np.stack([0 * f, cos(f), sin(f)], -1); y1 = np.linspace(1.00, 1.27, 8); y2 = np.linspace(1.30, .985, 10); g = lambda y, z: (np.stack([0 * y + q * X * .25, y, 0 * y - .012], -1), nz(np.stack([0 * y + q * X * .75, 0 * y, 0 * y + z], -1)))
    (c1, d1), (c2, d2) = g(y1, -.15), g(y2, .15); return np.concatenate([c1, c, c2]), np.concatenate([d1, d, d2])
def narasu(P, n=7):  # 折れ目をならす。両端は動かさない
    P = P.copy()
    for _ in range(n): P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25
    return P
def kawaobi(m, A, B9, w=.017, mat=44, off=0, kane=.5, n=18):  # 革帯。A と B9（x, y）を通る。斜めと横は体を一周、縦は肩を越えて背の帯まで。出来上がった衣の面へ沿わせる
    if ab(B9[0] - A[0]) > .10:
        a1, a2 = np.arctan2(A[0], .19), np.arctan2(B9[0], .19); c1 = clip((A[1] - B9[1]) / (sin(a1) - sin(a2)), -.115, .115); c0 = clip((A[1] + B9[1]) / 2 - c1 * (sin(a1) + sin(a2)) / 2, 1.0 + ab(c1), 1.345 - ab(c1)); a = np.arange(60) / 60 * 2 * PI; c = np.stack([0 * a, c0 + c1 * sin(a), 0 * a - .012], -1); d = np.stack([sin(a), 0 * a, cos(a)], -1); ka = a1 + (a2 - a1) * kane; wr = 1; ki = int(round((ka % (2 * PI)) / (2 * PI) * 60)) % 60 if kane else None
    else: c, d = suji((np.sign(A[0]) or 1) * max(ab(A[0]), .105)); wr = 0; ki = len(c) - 5 if kane else None
    def f():
        ue = .10 if wr else np.where((ab(c[:, 1] - 1.30) < 1e-9) & (d[:, 1] > .62), .052, .11); R, W = omote(m, c, d, ue)
        if not wr:  # 縦の帯は、両の縁でも衣の高さを測る（胸の丸みに内側の縁が沈まない）
            for e in (-.8, .8): R = mx(R, mn(omote(m, c + [e * w, 0, 0], d, ue)[0], R + .012))
        R, W = nameru(R, W, wr); W9 = np.concatenate([W, W[:1]]) if wr else W; P = c + d * (R + (.0065 if wr else .0095))[:, None]; P = P if wr else narasu(P); T = lambda V: np.repeat(W9, len(V) // len(W9), 0) if len(V) % len(W9) == 0 and len(V) >= len(W9) else np.broadcast_to(W[ki or 0], (len(V), W.shape[1])); obikawa(m, P, d if wr else nz(P - np.stack([0 * P[:, 0], mn(P[:, 1], 1.36), 0 * P[:, 0] - .012], -1)), w, mat, T, 9 if wr else 5, ki, wr)
    m.ato.append(f)
def ategane(m, x, y, w, h, mat=7, off=.050, seed=0, byou=1):  # 当て金：形の揃わない鉄の継ぎ当てを鋲で打つ
    q = np.random.RandomState(seed); P, d = _omo(np.array([x, x]), np.array([y, y]), off); p = P[0]; d = nz(d[0]); s = nz(np.cross([0, 1, 0], d)); u = np.cross(d, s); th = (q.rand() - .5) * .35; s, u = s * cos(th) + u * sin(th), u * cos(th) - s * sin(th); r = .5 + .25 * q.rand(4)
    def f(P9): D = [P9[i] - p[i] for i in range(3)]; a = sum(D[i] * s[i] for i in range(3)); b_ = sum(D[i] * u[i] for i in range(3)); c = sum(D[i] * d[i] for i in range(3)) + 1.9 * a * a + .3 * b_ * b_; e = mx(ab(a) - w, ab(b_) - h); [e := mx(e, (sa * a / w + sb * b_ / h - 1 - r[i]) * min(w, h) * .7) for i, (sa, sb) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1)))]; e = mx(e, ab(c) - .0052); return mn(e, mx(np.sqrt((ab(a) - w * .72) ** 2 + (ab(b_) - h * .72) ** 2 + (c - .004) ** 2) - .0068, -1 + 0 * a)) if byou else e
    R = max(w, h) * 1.3 + .02; m.sdf(f, p - R, p + R, .0062, mat, WD, 620, am3=2)
def gofu(m, x, y, l=.13, w=.026, off=.056, n=1, seed=0):  # 護符：墨の字の掠れた紙札。裾が反り、端が破れる
    for i in range(n): t = np.linspace(0, 1, 9); xx = x + (i - (n - 1) / 2) * w * 2.2; P, d = _omo(xx + .010 * t * ((i + seed) % 2 * 2 - 1), y - l * (1 - .25 * ((i * 7 + seed) % 3) / 2) * t, off); P = P + d * (.030 * t ** 2.2 + .006 * sin(t * 5 + i))[:, None]; s = nz(np.cross([0, 1, 0], d)); k = np.linspace(-1, 1, 5); G9 = P[:, None] + s[:, None] * (k * w)[None, :, None] - np.array([0, 1, 0]) * (hsh(np.floor(k * 9), i + seed) * .018)[None, :, None] * (t[:, None] > .95)[..., None]; U = np.stack([np.broadcast_to(k, G9.shape[:2]), np.broadcast_to(t[:, None], G9.shape[:2])], -1); m.grid(G9, U, [47, 60, 40 * i + seed * 20, 1], WD, .95, flip=True); m.grid(G9, U, [47, 60, 40 * i, 1], WD, .5)
def tatewari(m, y0=1.42, y1=1.03, off=.034, r=.0075, mat=2):  # 前の合わせ目：縦の筋金と鋲
    y = np.linspace(y0, y1, 14); P, d = _omo(0 * y, y, off); m.tube(P, r, mat, WD, k=7, flat=1.8); [m.sdf(lambda p: ell(p, P[i] + d[i] * .006, (.0095, .0095, .0070)), P[i] - .018, P[i] + .018, .0050, mat, WD, 70) for i in range(1, 14, 3)]
# 腕と脛：上下の口をすぼめて体へ付ける（空の筒にしない）
def tsutsu(m, a, b_, wt, t0, t1, fr, half, off, mat, rows, cols, trim, rmax, step=.004, r0=.012, flare=0., wrap=True, wf=None, shibo=1., shiwa=0., per=None):
    A, Bq = JT[a], JT[b_]; ax = nz(Bq - A); L = np.linalg.norm(Bq - A); fr = nz(np.array(fr) - ax * np.dot(fr, ax)); sd = np.cross(ax, fr)
    def pos(U, V, of):
        an = (U - .5) * 2 * (PI if wrap else half); t = (t0 + (t1 - t0) * V) * L; c = A + ax * t[..., None]; d = fr * cos(an)[..., None] + sd * sin(an)[..., None]; sh = t.shape; k = 1 - shibo * (1 - ss(0, .10, V) * ss(1., .93, V)); r = soto(c.reshape(-1, 3), d.reshape(-1, 3), .001, rmax, r0, .003).reshape(sh); r = smooth(r, 4, wrap) if min(sh) > 2 else r; sw = shiwa * (sin(V * 23 + 1.7 * sin(an + 1) + an) * .55 + .45 * sin(V * 41 + 2.2 * sin(an * 2 + 2))) * (.35 + .65 * V) * ss(0, .1, V); return c + d * (r + off * k + sw + flare * (1 - V) ** 2 * k + of * (.25 + .75 * k))[..., None]
    ita(m, pos, rows, cols, mat, wf or bone(**{wt: 1}), step=step, trim=trim, wrap=wrap, per=per or max(3, int(14 / rows)), thick=.006)
def momo(m, mat=4, off=.024):  # 股引：斑の出る素の腿を布で覆う
    for s in 'LR': tsutsu(m, 'thigh' + s, 'shin' + s, 'thigh' + s, .04, 1.06, [0, 0, 1], PI, off, mat, 1, 16, None, .125, wf=lambda P, s=s: (lambda k: bone(**{'thigh' + s: 1}) * (1 - k) + bone(**{'shin' + s: 1}) * k)((ss(.58, .47, P[:, 1]) * .6)[:, None]), shibo=.8, shiwa=.0065, per=20)
def kutsu(m, ka='nuno', mat=None):  # 元の靴は隠す（突き抜けて、全員が同じ長靴に見えていた）
    m.hide = m.hide + ['kutsu']; kutsu_(m, ka, mat)
    for s in 'LR':
        F9 = JT['foot' + s]; T = JT['toe' + s]; ax = nz((T - F9) * [1, 0, 1]); sd = np.array([ax[2], 0, -ax[0]]); a = np.arange(26) / 26 * 2 * PI; W = lambda P, s=s: (lambda k: bone(**{'foot' + s: 1}) * (1 - k) + bone(**{'toe' + s: 1}) * k)(ss(.085, .135, P[:, 2])[:, None] * .8); L = lambda X, Y, Z: F9 * [1, 0, 1] + sd * np.asarray(X)[..., None] + ax * np.asarray(Z)[..., None] + np.array([0, 1, 0]) * np.asarray(Y)[..., None]
        if ka == 'nuno':  # 布の足袋に草鞋：藁の底と、甲で交わる緒
            m.sdf(lambda p: (lambda X, Z: mx(sm(hyp(X, Z - .118) - .073, hyp(X, Z + .015) - .062, .08), ab(p[1] - .012) - .013) - .003 * ab(sin(Z * 170 + ab(X) * 90)))(*(sum((p[i] - F9[i]) * v[i] for i in (0, 2)) for v in (sd, ax))), L(0, 0, .05) - [.14, .01, .16], L(0, .03, .05) + [.14, 0, .16], .0095, 6, W, 420, am3=2)
            def g(X, Y, Z): d = sm(ell([X, Y, Z], (0, .036, .125), (.056, .044, .088)), ell([X, Y, Z], (0, .046, -.018), (.047, .058, .058)), .05); d = sm(d, cap([X, Y, Z], (0, .05, .0), (0, .175, -.004), .054, .060), .04); return sm(d, cap([X, Y, Z], (0, .108, .012), (0, .062, .105), .054, .044), .03)
            def noru(X, Y, Z, dx, dy, dz): u = np.linspace(.02, .13, 70)[:, None]; d = g(X + dx * u, Y + dy * u, Z + dz * u); r = u[np.argmax(d > .0065, 0), 0]; return L(X + dx * r, Y + dy * r, Z + dz * r)   # 足の表へ沿わせる
            for z0, z1 in ((.125, .045), (.045, .125), (.060, .010)): t = np.linspace(-1.45, 1.45, 15); o = 0 * t; m.tube(noru(o, o + .030, z0 + (z1 - z0) * (t + 1.45) / 2.9, sin(t), cos(t), o), .0062, 3, W, k=5)
            for y9 in (.112, .128): m.tube(noru(0 * a, 0 * a + y9, 0 * a, cos(a), 0 * a, sin(a)), .0062, 3, W, k=5, closed=True)
        elif ka in ('wara', 'ke'): fusa(m, L(cos(a) * .054, 0 * a + .185, sin(a) * .055 - .002), .0060 if ka == 'wara' else .0085, 6 if ka == 'wara' else 5, bone(**{'foot' + s: .4, 'shin' + s: .6}), n=44, l=.105, hiro=.55, sage=.9)
def kutsu_(m, ka='nuno', mat=None):  # 履物：nuno 布巻き・wara 藁沓・ke 毛皮・tetsu 鉄の甲。元の靴を丸ごと包む
    mat = mat or {'nuno': 4, 'wara': 6, 'ke': 5, 'tetsu': 1}[ka]
    for s in 'LR':
        q = 1 if s == 'L' else -1; F = JT['foot' + s]; T = JT['toe' + s]; ax = nz((T - F) * [1, 0, 1]); sd = np.array([ax[2], 0, -ax[0]])
        def f(p, s=s):
            X = sum((p[i] - F[i]) * sd[i] for i in (0, 2)); Z = sum((p[i] - F[i]) * ax[i] for i in (0, 2)); y = p[1]
            d = sm(ell([X, y, Z], (0, .036, .125), (.056, .044, .088)), ell([X, y, Z], (0, .046, -.018), (.047, .058, .058)), .05); d = sm(d, cap([X, y, Z], (0, .05, .0), (0, .175, -.004), .054, .060), .04); d = sm(d, cap([X, y, Z], (0, .108, .012), (0, .062, .105), .054, .044), .03)
            if ka == 'nuno': d = d - .0030 * sin(y * 150 + Z * 95 + 1.2 * sin(X * 40))
            elif ka == 'wara': d = d - .0035 * ab(sin(Z * 105 + ab(X) * 60)) - .002 * ns(X * 90, y * 90, Z * 90)
            elif ka == 'ke': d = d - .006 * ns(X * 60, y * 28, Z * 60) - .004
            else: d = d - .0045 * (((Z * 1.0 - y * .55 + 1) / .030) % 1) * ss(.0, .03, Z + .02)
            return mx(mx(d, .003 - y), y - .150 - .008 * ns(X * 60, 1, Z * 60))
        m.sdf(f, np.array([min(F[0], T[0]) - .085, -.005, F[2] - .09]), np.array([max(F[0], T[0]) + .085, .17, T[2] + .125]), .0105, mat, lambda P, s=s: (lambda k: bone(**{'foot' + s: 1}) * (1 - k) + bone(**{'toe' + s: 1}) * k)(ss(.085, .135, P[:, 2])[:, None] * .8), 620, am3=2)
HIJI = 4
def hiza(m, mat=4):  # 膝：脛当ての口と股引の間を布で埋める
    for s in 'LR': K = JT['shin' + s]; m.sdf(lambda p: cap(p, K + [0, .045, 0], K + [0, -.060, 0], .069, .062) - .0028 * sin(p[1] * 170 + p[0] * 60), K - .135, K + .125, .0115, mat, bone(**{'shin' + s: .5, 'thigh' + s: .5}), 340, am3=2)
def sodeguchi(m, mat=4, off=.015):  # 腕の布：肩から肘の先まで
    for s in 'LR': F9 = JT['fore' + s]; m.sdf(lambda p: ell(p, F9, (.066, .066, .064)) - .003 * sin((p[1] + p[0] * .5) * 190), F9 - .085, F9 + .085, .0115, HIJI, bone(**{'arm' + s: .5, 'fore' + s: .5}), 320, am3=2)   # 肘
    for s in 'LR': q = 1 if s == 'L' else -1; tsutsu(m, 'arm' + s, 'fore' + s, 'arm' + s, -.02, 1.10, [0, 0, 1], PI, off, mat, 1, 14, None, .100, wf=lambda P, s=s: (lambda k: bone(**{'arm' + s: 1}) * (1 - k) + bone(**{'fore' + s: 1}) * k)((ss(.78, 1.10, (P - JT['arm' + s]) @ (JT['fore' + s] - JT['arm' + s]) / ((JT['fore' + s] - JT['arm' + s]) @ (JT['fore' + s] - JT['arm' + s]))) * .8)[:, None]), shibo=.7, shiwa=.0055, per=18)
def kubimaki(m, mat=4):  # 首を襟まで塞ぐ布。兜と襟の間に闇を見せない
    m.sdf(lambda p: cap(p, (0, 1.475, -.024), (0, 1.612, .006), .083, .072) - .0032 * sin(p[1] * 175 + p[0] * 34 + 1.3 * sin(p[2] * 30)), (-.105, 1.45, -.125), (.105, 1.632, .10), .0088, mat, lambda P: (lambda k: HEAD * k + bone(neck=1) * (1 - k))(ss(1.55, 1.61, P[:, 1])[:, None]), 620, am3=2)
def kaina(m, ka='maki'):  # 腕の作り分け：maki 布に紐、sode 大きな袖、kusari 重ねた鉄、ke 毛皮、wara 藁
    for s in 'LR': H9 = JT['hand' + s]; F9 = JT['fore' + s]; dd = nz(H9 - F9); m.sdf(lambda p: cap(p, H9 - dd * .055, H9 + dd * .012, .034, .031) - .0022 * sin((p[1] - p[0] * (1 if s == 'L' else -1)) * 260), H9 - .10, H9 + .06, .0085, {'ke': 5, 'wara': 4}.get(ka, 4), lambda P, s=s: (lambda k: bone(**{'fore' + s: 1}) * (1 - k) + bone(**{'hand' + s: 1}) * k)(ss(-.03, .02, (P - H9) @ dd)[:, None]), 260, am3=2)   # 手首の布：曲げても細らない
    if ka == 'maki': return himomaki(m)
    mat, rows, off, st = {'sode': (4, 1, .031, .004), 'kusari': (1, 6, .022, .009), 'ke': (5, 2, .026, .008), 'wara': (6, 3, .026, .010), 'uroko': (12, 6, .022, .007)}[ka]
    for s in 'LR': tsutsu(m, 'arm' + s, 'fore' + s, 'arm' + s, .02, 1.16 if ka in ('ke', 'wara') else .92, [0, 0, 1], PI, off, mat, rows, 14, None, .110, step=st, wf=lambda P, s=s: (lambda k: bone(**{'arm' + s: 1}) * (1 - k) + bone(**{'fore' + s: 1}) * k)((ss(.80, 1.10, (P - JT['arm' + s]) @ (JT['fore' + s] - JT['arm' + s]) / ((JT['fore' + s] - JT['arm' + s]) @ (JT['fore' + s] - JT['arm' + s]))) * .8)[:, None]), shibo=.45, shiwa=.0075 if ka == 'sode' else 0., flare=0, per=18 if rows == 1 else None)
def himomaki(m):  # 二の腕と腿に巻いた細い紐。無地の筒に見せない
    for s in 'LR':
        for a, b_, t0, t1, n9 in (('arm', 'fore', .30, .78, 3), ('thigh', 'shin', .48, .84, 3)):
            A, Bq = JT[a + s], JT[b_ + s]; ax = nz(Bq - A); L = np.linalg.norm(Bq - A); f = nz(np.array([0, 0, 1.]) - ax * ax[2]); sd = np.cross(ax, f)
            for dr in (1,): t = np.linspace(0, 1, 66); an = dr * t * n9 * 2 * PI + (1 if s == 'L' else 2); c = A + ax * ((t0 + (t1 - t0) * t) * L)[:, None]; d = f * cos(an)[:, None] + sd * sin(an)[:, None]; r = smooth(soto(c, d, .001, .125 if a == 'thigh' else .10, .012, .003)[None], 2)[0]; m.tube(c + d * (r + (.0265 if a == 'thigh' else .0205))[:, None], .0052, 43, bone(**{a + s: 1}), k=4)
def kote(m, side, mat=1, rows=1, off=.010, half=2.2, trim=2): s = 1 if side == 'L' else -1; tsutsu(m, 'fore' + side, 'hand' + side, 'fore' + side, .08, .90, [s * .8, .6, 0], half, off, mat, rows, 12, trim, .047)
def suneate(m, side, mat=1, rows=1, off=.011, half=1.75, trim=2, knee=1, t0=.10, saki=.0):
    A = [0, 0, 1]; tsutsu(m, 'shin' + side, 'foot' + side, 'shin' + side, t0, .84, A, half, off, mat, rows, 14, trim, .088)
    if knee:  # 膝の皿：腿と脛の間で半分ずつ動く
        K = JT['shin' + side]; W = bone(**{'shin' + side: .5, 'thigh' + side: .5}); sgn = 1
        f = lambda p: mx(mx(ell(p, (K[0], K[1] + .004, K[2] + .012), (.066, .070, .072)), -ell(p, (K[0], K[1] + .004, K[2] + .008), (.058, .064, .064))), .022 + K[2] - p[2] - .10 * ab(p[1] - K[1]))
        m.sdf(f, K - .09, K + .095, .0085, mat, W, 340); 
        if trim is not None: m.sdf(lambda p: mx(ab(ell(p, (K[0], K[1] + .004, K[2] + .012), (.067, .071, .073))) - .0045, ab(.024 + K[2] - p[2] - .10 * ab(p[1] - K[1])) - .005), K - .09, K + .095, .0065, trim, W, 260)
# ================= 頭：顔・面・兜 =================
def _kao(p, naka=1):  # 顔の式。naka=0 は目と口の窪みの無い、面の下地
    x, y, z = p; X = ab(x); q = [X, y, z]
    d = sm(ell(p, (0, 1.722, .016), (.077, .097, .097)), ell(p, (0, 1.640, .052), (.055, .060, .056)), .035); d = sm(d, ell(q, (.044, 1.668, .080), (.022, .017, .022)), .022); d = sm(d, cap(q, (.008, 1.712, .111), (.046, 1.711, .090), .0085, .007), .014); d = sm(d, ell(p, (0, 1.602, .088), (.021, .016, .018)), .020)
    n = sm(cap(p, (0, 1.706, .112), (0, 1.673, .129), .0060, .0086), ell(q, (.0095, 1.669, .122), (.0072, .0062, .0095)), .007); d = sm(d, n, .012) if naka else d
    if naka:
        d = sx(d, -ell(q, (.0305, 1.695, .121), (.0175, .0105, .017)), .010); d = sm(d, mx(ell(q, (.0305, 1.694, .0935), (.0165, .0135, .0155)), 1.6965 - y), .003); d = sm(d, mx(ell(q, (.0305, 1.694, .0930), (.0160, .0130, .0150)), y - 1.6890), .003)  # 上と下のまぶた
        d = sm(d, ell(p, (0, 1.6455, .1045), (.0225, .0055, .0125)), .006); d = sm(d, ell(p, (0, 1.6335, .1025), (.0185, .0062, .0125)), .006); d = sx(d, -cap(q, (0, 1.6400, .1185), (.021, 1.6385, .108), .0022, .0016), .003); d = sx(d, -cap(q, (.0165, 1.664, .117), (.0315, 1.641, .100), .0014, .0010), .009)  # 唇・口の線・頬の皺
        d = sm(d, ell(q, (.0785, 1.690, .008), (.0085, .028, .016)), .008)
    return d
if 0:
    _kao0 = _kao
    def _kao(p, naka=1): S9 = np.broadcast(*p).shape; q = np.stack([np.broadcast_to(np.asarray(v, float), S9).ravel() for v in p], -1); return mn(_kao0(p, naka), dist(q).reshape(S9) - .005)
def kao(m, me=1, kubi=1, cap9=2800):  # 素顔
    f = lambda p: sm(_kao(p), cap(p, (0, 1.46, -.022), (0, 1.640, .002), .060, .054), .022); m.sdf(f, (-.10, 1.50, -.10), (.10, 1.83, .15), .0052, 20, HEAD if not kubi else (lambda P: (lambda k: HEAD * k + bone(neck=1) * (1 - k))(ss(1.55, 1.61, P[:, 1])[:, None])), cap9, wear=40, am3=2)
    if me: me9(m)
def me9(m): [m.sdf(lambda p: ell(rot([p[0] * q, p[1], p[2]], 2, .16, (.030, 1.695, 0)), (.030, 1.695, .1015), (.0130, .0046, .0085)), (min(q * .010, q * .050), 1.680, .085), (max(q * .010, q * .050), 1.710, .115), .0036, 36, HEAD, 120, kage=0) for q in (1, -1)]
def kage9(m, nuno=4, ue=None, men9=1, me=1, off=.0125, cap9=4200, ura=0):  # ura：頬当ての下に着る薄い口元。覆面：頭巾と口元の布を一つの塊から彫り、目の所だけ奥まで抜く。薄い皮を重ねない（横を向いた時に食い合って破れるため）
    zu(m); me and me9(m)
    def f(p):
        x, y, z = p; t = y + .26 * x + .10 * z; k = ss(1.700, 1.680, y); d = (_kao(p, 0) + .0045 * k if ura else sm(sm(_kao(p, 0), ell(p, (0, 1.640, .045), (.064, .066, .070)), .03), cap(p, (0, 1.706, .110), (0, 1.674, .124), .005, .008), .022)) - off - (.0008 if ura else .0030) * k * sin(t * 215 + 1.1 * sin(x * 34 + 1)) - .0026 * (1 - k) * sin(y * 130 + z * 70 + 2 * sin(x * 21))
        d = sm(d, cap(p, (0, 1.48, -.022), (0, 1.620, .000), .062, .055), .012)
        return mx(sx(d, -mx(ell([ab(x) * .985, y - .10 * ab(x), z], (0, 1.694, .135), (.066, .0205, .110)), .035 - z), .004), 1.515 - y)
    m.sdf(f, (-.115, 1.50, -.125), (.115, 1.86, .165), .0062, nuno, lambda P: (lambda k: HEAD * k + bone(neck=1) * (1 - k))(ss(1.55, 1.61, P[:, 1])[:, None]), cap9, am3=2)
def katasaki(m, mat=4):  # 肩の付け根を塞ぐ布。腕を上げても脇が抜けない
    for s in 'LR': A = JT['arm' + s]; q = 1 if s == 'L' else -1; m.sdf(lambda p: sm(ell(p, A + [q * .004, -.004, 0], (.071, .075, .073)), cap(p, A + [-q * .050, .010, 0], A + [-q * .075, -.10, 0], .050, .046), .03), A - .16, A + .13, .0125, mat, bone(**{'clav' + s: .45, 'arm' + s: .40, 'chest': .15}), 420, am3=2)
def zu(m, cap9=800, mat=21):  # 面の下の、布の頭巾と首（見えるのは隙間だけ）
    m.sdf(lambda p: sm(_kao(p, 0) - .001, cap(p, (0, 1.46, -.022), (0, 1.640, .002), .062, .056), .03), (-.10, 1.50, -.11), (.10, 1.84, .15), .0105, mat, lambda P: (lambda k: HEAD * k + bone(neck=1) * (1 - k))(ss(1.55, 1.61, P[:, 1])[:, None]), cap9, wear=20)
def zukin(m, mat=4, off=.010, hida=.0025, cap9=1600, ue=None):  # 頭にぴったり巻いた布。顔だけ開く
    def f(p): x, y, z = p; d = _kao(p, 0) - off - hida * sin(y * 150 + x * 60 + 3 * sin(z * 22 + x * 9)); d = mx(d, -(d + .008)); d = sx(d, -ell(p, (0, 1.698, .135), (.071, .044, .098)), .005); return mx(d, 1.555 - y)
    m.sdf(f, (-.115, 1.54, -.12), (.115, 1.87, .16), .0072, mat, HEAD, cap9, am3=2)
def nunomen(m, mat=4, ue=1.680, off=.0070, cap9=2600):  # 面：布で口元を巻く。斜めの巻き目と、鼻の高まり
    def f(p):
        x, y, z = p; t = y + .26 * x + .10 * z; w = (t / .0300) % 1.0; d = sm(sm(_kao(p, 0), ell(p, (0, 1.640, .045), (.064, .066, .070)), .03), cap(p, (0, 1.706, .110), (0, 1.674, .124), .005, .008), .022) - off - .0022 * sin(t * 215 + 1.1 * sin(x * 34 + 1)) - .0010 * sin(t * 480 + 2 * sin(x * 40)) * ss(.0, .04, ab(x)); d = mx(d, -(d + .0085)); u = ue + .012 * g1(x, .018) - .10 * clip(.03 - z, 0, 1) * .3; return mx(mx(d, y - u - .003 * sin(x * 60)), 1.560 - y)
    m.sdf(f, (-.105, 1.55, -.11), (.105, 1.72, .16), .0056, mat, HEAD, cap9, am3=2)
def hana(p, z0=.124, z1=.148, w=.62):  # 面の鼻筋：平らな二面が稜で合う。団子にしない
    x, y, z = p; zr = z0 + (z1 - z0) * clip((1.710 - y) / .044, 0, 1); return mx(mx((ab(x) + (z - zr) * w) / 1.18, 1.6655 - y - .35 * (z - zr)), mx(y - 1.722, .09 - z))
def hotai(m, mat=11):  # 骨の目庇：横一筋の細い穴だけの、削った骨の板
    m.sdf(lambda p: (lambda d: sx(mx(mx(mx(d, -(d + .011)), ab(p[1] - 1.700 - .15 * ab(p[0])) - .030 + .10 * clip(ab(p[0]) - .06, 0, .1)), .000 - p[2]), -mx(mx(ab(p[1] - 1.6955 - .10 * ab(p[0])) - .0080 * np.sqrt(clip(1 - (p[0] / .068) ** 2, 0, 1)), ab(p[0]) - .066), .03 - p[2]), .002) - .0010 * ns(p[0] * 90, p[1] * 90, 2))(_kao(p, 0) - .025), (-.125, 1.655, -.01), (.125, 1.755, .18), .0052, mat, HEAD, 1500, am3=2); a9 = np.arange(30) / 30 * 2 * PI; m.tube(np.stack([sin(a9) * .1005, 1.722 + .010 * cos(a9), .006 + cos(a9) * .110], -1)[5:26], .0058, 3, HEAD, k=5)
def menpo(m, mat=7, ka='ara', off=.010, trim=None, cap9=2400, ha=1, hige=0):  # 面：鉄の頬当て。ara 皺と歯、taira 息の穴だけ、ago 顎だけ
    y1 = {'ara': 1.688, 'taira': 1.686, 'ago': 1.648}[ka]
    def g(p):
        x, y, z = p; X = ab(x); d = _kao(p, 0) - off; d = sm(d, ell([X, y, z], (.047, 1.664, .094), (.024, .018, .020)), .016); d = sm(d, ell(p, (0, 1.602, .106), (.026, .017, .020)), .016)
        if ka == 'ara': d = sm(d, hana(p, .128, .156), .004); s = ab(((hyp(X - .004, y - 1.650) / .0095) % 1) - .5) * 2; d = d - .0032 * (1 - s) * g1(X - .050, .022) * g1(y - 1.668, .030); d = d - .0022 * g1(ab(y - 1.637 + 3.2 * X * X) - .021, .0035) * g1(X, .034)
        elif ka == 'taira': d = sm(sm(d, hana(p, .127, .150), .004), cap([X, y, z], (.020, 1.700, .118), (.064, 1.670, .088), .005, .004), .010); d = sm(d, mx(X * .92 + (z - .1585 + .34 * (1.668 - y)) * .62, mx(y - 1.672, 1.588 - y)), .005); d = d + .0022 * g1(y - 1.664 + .55 * X, .0035) * g1(X - .040, .020)
        else: d = d - .003 * g1(y - 1.640, .004)
        return d
    def f(p):
        x, y, z = p; X = ab(x); d = g(p); d = mx(d, -(d + .0075)); u = y1 + (.020 * g1(x, .013) - .006 * g1(X - .032, .016) if ka != 'ago' else -.004 * g1(x, .02)) + .12 * clip(.045 - z, 0, 1) * (1 if ka != 'ago' else .2); d = sx(d, y - u, .003); d = mx(d, 1.584 + .16 * clip(.06 - z, 0, 1) - y); d = mx(d, .004 - z)
        if ka == 'ara' and ha and 0: d = sx(d, -mx(mx(ab(((x + .0055) % .011) - .0055) - .0019, X - .0290), mx(ab(y - 1.637 + 3.2 * X * X) - .0135 * (1 - X / .060), .07 - z)), .0015)   # 縦の息抜き。歯や唇は付けない
        if ka == 'taira': t9 = y - 1.628 + .42 * X; d = sx(d, -mx(mx(ab(((t9 + .0055) % .011) - .0055) - .0020, ab(t9 - .0055) - .0165), mx(ab(X - .031) - .0125, .05 - z)), .001)
        return d
    m.sdf(f, (-.105, 1.565, -.01), (.105, 1.725, .185), .0050, mat, HEAD, cap9, am3=2)
    if ka == 'ara' and ha: m.sdf(lambda p: mn(mx(ab(p[0]) - .024, box([((p[0] + .0035) % .007) - .0035, p[1], p[2] + 8 * p[0] ** 2], (0, 1.6455, .121), (.0028, .0050, .006), .0015)), mx(ab(p[0]) - .021, box([((p[0]) % .007) - .0035, p[1], p[2] + 8 * p[0] ** 2], (0, 1.6350, .119), (.0028, .0045, .006), .0015))), (-.032, 1.622, .095), (.032, 1.656, .135), .0024, 11, HEAD, 460)
    if trim is not None: X = np.linspace(-.078, .078, 25); fuchi(m, f, [(x, y1 + (.020 * g1(x, .013) - .006 * g1(ab(x) - .032, .016)) - .001) for x in X], trim)
def fuchi(m, f, XY, mat, r=.0028, z1=.18):  # 式の表に沿う細い縁
    L = []
    for x, y in XY:
        z = np.linspace(z1, .02, 81); v = np.asarray(f([0 * z + x, 0 * z + y, z])); i = np.argmax(v < 0)
        if v[i] < 0: L.append([x, y, z[i]])
    if len(L) > 3: L = np.array(L); L[1:-1] = (L[:-2] + L[1:-1] * 2 + L[2:]) / 4; m.tube(L, r, mat, HEAD, k=6)
HK = (0, 1.712, .008)
def hachi(m, mat=1, r=(.110, .124, .128), c=HK, mae=1.735, yoko=1.690, usi=1.665, suji=0, sr=.0022, saki=0., hisa=.036, trim=2, cap9=2200, atu=.008, kubomi=None, h=.0066, hmat=None, iro=None):
    """兜の鉢：卵の殻を、額・脇・後ろで違う高さに切る。suji 筋の数、saki 先の尖り、hisa 眉庇の長さ、kubomi(p) 足し引きの式"""
    def e(p):
        x, y, z = p; q = [(p[i] - c[i]) for i in range(3)]; a = np.arctan2(q[0], q[2]); el = clip(hyp(q[0], q[2]) / .10, 0, 1); d = ell([x, y - saki * exp(-(hyp(q[0], q[2]) / .034)) * (q[1] > 0), z], c, r)
        if suji: d = d - sr * (ab(cos(a * suji / 2)) ** 14) * el
        if kubomi: d = d + kubomi(p)
        return d
    def sita(p): a = np.arctan2(p[0] - c[0], p[2] - c[2]); k = cos(a); return np.where(k > 0, yoko + (mae - yoko) * ss(.25, .85, k), yoko + (usi - yoko) * ss(0., .8, -k))
    f0 = lambda p: mx(mx(e(p), -(e(p) + atu)), sita(p) - p[1])
    m.sdf(f0, (c[0] - r[0] - .02, yoko - .05, c[2] - r[2] - .02), (c[0] + r[0] + .02, c[1] + r[1] + .03 + saki, c[2] + r[2] + .02), h, mat, HEAD, cap9, am3=2 if not suji else 1)
    a = np.arange(56) / 56 * 2 * PI; k = cos(a); y = np.where(k > 0, yoko + (mae - yoko) * ss(.25, .85, k), yoko + (usi - yoko) * ss(0., .8, -k)); t = np.sqrt(mx(0, 1 - ((y - c[1]) / r[1]) ** 2)); L = np.stack([c[0] + sin(a) * r[0] * t, y, c[2] + k * r[2] * t], -1); R9 = L
    if hisa:  # 眉庇
        n = 21; t = np.linspace(-1.02, 1.02, n); w = np.linspace(0, 1, 5); T9, W9 = np.meshgrid(t, w); q = np.sqrt(mx(0, 1 - ((mae - c[1]) / r[1]) ** 2)); l = hisa * (1 - (ab(T9) / 1.02) ** 3) * W9; Y = np.interp(ab(T9), [0, .5, 1.02], [mae, mae - .002, mae - .012]) + .004 - l * .55 - .002; P = np.stack([c[0] + sin(T9) * (r[0] * q + l), Y, c[2] + cos(T9) * (r[2] * q + l)], -1); U = np.stack([T9 * .12, W9 * .9 + .05], -1); hm = hmat if hmat is not None else mat; m.grid(P, U, [hm, 110, 200, 1], HEAD, .95); m.grid(P - [0, .006, 0], U, [hm, 30, 0, 1], HEAD, .25, flip=True)
        if trim is not None: m.tube(P[-1] - [0, .003, 0], .0040, trim, HEAD, k=6)
    if trim is not None: m.tube(R9, .0046, trim, HEAD, k=6, closed=True)
    return e
def shikoro(m, mat=0, rows=4, l=.12, fl=.075, half=2.1, cols=24, trim=2, y0=1.700, r0=.112, step=.006, kaeshi=0):  # しころ：首の後ろと脇を守る段。前の端を少し外へ返す
    def pos(U, V, of): a = PI + (U - .5) * 2 * half; d = np.stack([sin(a), 0 * a, cos(a)], -1); r = (r0 + .012 * ab(cos(a))) + fl * V ** .85 + of; r = r + kaeshi * ss(.42, .5, ab(U - .5)) * (1 - V) ** .5; return np.stack([0 * a, y0 - l * V * (1 - .10 * ab(cos(a))), .008 + 0 * a], -1) + d * r[..., None]
    ita(m, pos, rows, cols, mat, lambda P: bone(head=.85, neck=.15), step=step, trim=trim)
def kabutowa(m, L, r=.005, mat=3, k=6): m.tube(L, r, mat, HEAD, k=k)
def ago_o(m, mat=3, r=.0040, y=1.77, x=.095):  # 顎の緒：頬の表に沿わせ、顎の下で結ぶ
    for s in (-1, 1):
        L = [[s * x, y, .020]]
        for yy, a in ((1.725, 1.25), (1.690, 1.12), (1.655, 1.00), (1.625, .82), (1.600, .55), (1.586, .25), (1.582, 0.)):
            t = np.linspace(.02, .20, 181); d = np.array([sin(a) * s, 0, cos(a)]); o = np.array([0, yy, .020]); v = _kao([o[i] + d[i] * t for i in range(3)], 0); L.append(o + d * (t[np.argmax(v > .0175 + r)]))
        L = np.array(L); L[1:-1] = (L[:-2] + 2 * L[1:-1] + L[2:]) / 4; m.tube(L, r, mat, HEAD, k=6)
    e = L[-1] + [0, -.004, 0]; m.sdf(lambda p: sm(tor(p, e + [0, -.006, .002], .008, .0045, 2), cap(p, e - [0, .010, 0], e - [-.004, .038, -.003], .0040, .0050), .004), e - [.022, .055, .018], e + [.022, .012, .018], .0028, mat, HEAD, 360)
_kasa9 = kasa
def kasa(m, R=.31, h=.135, y=1.90, **k): _kasa9(m, R=R, h=h + .018, y=y + .004, **k); a = np.arange(30) / 30 * 2 * PI; m.sdf(lambda p: mx(ab(hyp(p[0], p[2] - .012) - .104) - .010, ab(p[1] - (1.800)) - .014), (-.125, 1.78, -.115), (.125, 1.82, .14), .0088, 4, HEAD, 420)   # 深くかぶる。内に当て布の輪
# ================= 首まわり：襟 =================
def orosu(x, z, off, y0=1.64, dy=.004):  # 上から体へ下ろす。表から off だけ離れた高さ
    p = np.stack([x, 0 * x + y0, z], -1); done = np.zeros(len(p), bool)
    for _ in range(150): v = dist(p); done |= (v < off); p[~done, 1] -= dy
    return p[:, 1]
@karada
def eri(m, mat=4, r1=.17, r0=.066, off=.034, hida=.006, nh=9, n=48, rows=8, y0=1.585, kob=1.35, zen=.42, sake=0., thick=.006, W=None, dan=1, step=0., am3=0, kobu=0., za=.92, trim=None):
    """首から肩へ掛かる一続きの襟。体の上に落として沿わせる（肩から先は、傾き kob で垂れる）。zen：前だけ長くする。dan：段の数"""
    R = lambda a, V: (r0 + (r1 * (1 + .30 * ab(sin(a)) ** 1.3 + zen * clip(cos(a), 0, 1) ** 2) - r0) * V)
    a = np.arange(n) / n * 2 * PI; t = np.linspace(0, 1, 26); A, T9 = np.meshgrid(a, t); r = R(A, T9); x, z = sin(A) * r, cos(A) * r * za - .010; y = orosu(x.ravel(), z.ravel(), off, y0).reshape(A.shape); y[0] = y0
    for i in range(1, len(t)): y[i] = mx(y[i], y[i - 1] - kob * (r[i] - r[i - 1]) - .001)
    y = smooth(y, 6, True); from scipy.interpolate import RegularGridInterpolator as RG; Y9 = RG((t, np.r_[a, 2 * PI]), np.concatenate([y, y[:, :1]], 1))
    def pos(U, V, of):
        a = (U * 2 * PI + PI) % (2 * PI); q = 1 - sake * saku(U * 6.2832, 4.) * ss(.6, 1, V); Vq = clip(V * q, 0, 1); r = R(a, Vq); yy = Y9(np.stack([Vq, a], -1)); h = hida * (sin(a * nh + 1.3 * sin(a * 2) + V * 1.5) + .45 * sin(a * nh * 2.3 + 2)) * ss(.02, .5, V) + kobu * sin(clip(V, 0, 1) * PI) ** .7; nx = np.stack([sin(a) * .55, 0 * a + .83, cos(a) * .55], -1); return np.stack([sin(a) * r, yy, cos(a) * r * za - .010], -1) + nx * (h + np.asarray(of))[..., None]
    ita(m, pos, dan, n, mat, W or (lambda P: (lambda k: WK(P) * (1 - k) + bone(neck=1) * k)(ss(1.545, 1.585, P[:, 1])[:, None])), step=step, per=max(2, rows // dan), trim=trim, thick=thick, wrap=True, top=False, am3=am3)
    return pos
def maki(m, mat=4, r=.030, n=3, y=1.500, R=.098, tare9=0, kata=0, W=None, cap9=2600, ne=0):  # 首巻き：ねじれた布の輪を重ねる。tare9：前か後ろへ垂らす端
    def f(p):
        x, y1, z = p; d = 9.
        for i in range(n):
            t = i / max(1, n - 1) if n > 1 else 0; a = np.arctan2(x, z + .010); q = [x / 1.10, y1 - (y + .046 * t + .010 * sin(a + i * 2.2) + .020 * cos(a) * (-1 if i % 2 else -.4)), z + .010 - .010]; rr = r * (1 - .16 * t) * (1 + .10 * sin(a * 3 + i * 2)); k = hyp(hyp(q[0], q[2]) - (R + .014 * (1 - t)), q[1] * 1.12); ph = np.arctan2(q[1], hyp(q[0], q[2]) - R); d = sm(d, k - rr - .0032 * sin(ph * 4 + a * 7 + i) - .0014 * sin(ph * 9 - a * 13), .006)
        return d
    m.sdf(f, (-.19, y - .075, -.18), (.19, y + .13, .18), .0078, mat, W or (lambda P: bone(chest=.45, neck=.55)), cap9, am3=2)
    if tare9: s = tare9; himo(m, [[s * .055, y - .010, .115], [s * .070, y - .07, .165], [s * .080, y - .17, .178], [s * .085, y - .26, .180]], .034, mat, WD)
def himo(m, L, w, mat, W, n=9, hida=.004, sake=.10, thick=.004):  # 線に沿って垂れる帯布
    L = np.asarray(L, float); t = np.linspace(0, 1, len(L)); q = lambda v: np.stack([np.interp(v, t, L[:, i]) for i in range(3)], -1)
    def pos(U, V, of): v = V * (1 - sake * hsh(np.floor(U * 6), L[0, 0] * 9)); c = q(v); o = nz(np.stack([c[..., 0] * .6, 0 * v, c[..., 2]], -1)); s = np.stack([o[..., 2], 0 * v, -o[..., 0]], -1); return c + s * ((U - .5) * 2 * w * (.8 + .3 * V))[..., None] + o * (hida * sin(U * 9 + V * 5) + np.asarray(of))[..., None]
    ita(m, pos, 1, 6, mat, W, step=0., per=n, trim=None, thick=thick, top=False)
def nodowa(m, mat=0, rows=4, trim=2, r1=.175, off=.012, step=.005, **k): kan(m, 1.578, .072, .0055, mat=4, W=bone(neck=1), z=-.004); return eri(m, mat, r1=r1, r0=.072, off=off, hida=0, dan=rows, rows=rows * 3, step=step, trim=trim, kob=1.1, y0=1.580, **k)
def hyou(f, x, y, z1=.30, z0=.0):  # 式の表の z
    z = np.linspace(z1, z0, 200); v = np.asarray(f([0 * z + x, 0 * z + y, z])); i = np.argmax(v < 0); return z[i]
def fusa(m, L, r, mat, W, n=26, l=.07, seed=1, k=4, hiro=.6, sage=.8):  # 毛・藁の房：線 L に沿って、外と下へ向く細い束を並べる
    q = np.random.RandomState(seed); L = np.asarray(L, float); t = np.linspace(0, 1, len(L)); c0 = L.mean(0)
    for i in range(n): v = (i + q.rand()) / n; p = np.array([np.interp(v, t, L[:, j]) for j in range(3)]); o = nz((p - c0) * [1, 0, 1]) ; d = nz(o * hiro + [0, -sage, 0] + (q.rand(3) - .5) * .5); e = l * (.7 + .6 * q.rand()); m.tube([p - d * .01, p + d * e * .45, p + d * e + [0, -.15 * e, 0]], [r, r * .85, r * .10], mat, W, k=k)
def kegawa(m, mat=5, R=.030, r1=.20, y0=1.575, sake=.22, dan=3, off=.012, seed=1, n=48, **k): return eri(m, mat, r1=r1, r0=.080, off=off, hida=.007, nh=13, dan=dan, rows=dan * 3, step=.016, kobu=R, sake=sake, thick=.014, y0=y0, n=n, kob=1.2, **k)
if __name__ == '__main__':
    _ku9 = karada(kusazuri)
    def kusazuri(m, plates=7, mat=0, rows=4, l=.27, y=.985, flare=.055, off=.030, **k): _ku9(m, plates, mat, rows, l, y, flare, off, **k); hakama(m, l * .98, mat=6 if mat == 6 else 4, n=48, y=y, flare=flare * .82, off=off - .014, hida=.005, sake=.10, rows=6)   # 板の割れ目から背景が抜けないよう、下に布を一枚
    exec(open(os.path.join(HERE, 'soroi.py')).read()); HEI and [globals().pop(k) for k in list(globals()) if k.startswith('G_')] and exec(open(os.path.join(HERE, 'hei.py')).read()); ARG and ARG[0][:2] == 'w_' and exec(open(os.path.join(HERE, 'emono.py')).read()); T9 = {k[2:]: v for k, v in list(globals().items()) if k.startswith('G_') and callable(v)}
    if os.environ.get('KAZU'):  # どの部品が何三角使っているか
        import inspect, collections; C9 = collections.Counter(); ad = Me.add
        def add(s, *a, **k): n0 = sum(len(i) for i in s.I); ad(s, *a, **k); C9['/'.join(q.function for q in inspect.stack()[1:6] if q.function not in ('grid', '<module>', 'ita', 'sdf'))[:40]] += len(s.I[-1])
        Me.add = add
    for k in (ARG or T9): m = Me(); T9[k](m); m.out(k); os.environ.get('KAZU') and print(C9.most_common(14))
