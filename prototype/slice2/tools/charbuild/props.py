# props.py：凪の小道具（docs/94 §4.4・§4.5・§8.4、assets/design/94_props.png・94_nagi_turnaround.png）。
#   背の刀（柄 23・鞘 63、背に 28°、柄頭は右の頭の横 (−19, 149)、こじり (21.4, 73.1)）、栗形から帯への下げ緒、こじりに舌の無い風鈴と短冊、
#   斜め掛けの帯（3cm、右肩→左の腰、調整の金具一つ）、左の腰の木の札（径 4.4、紋の焼き印）、紋の貼り（上着の背＝同色の刺繍、袴の腰板）。
# 口は add_props(arm, body_obj, params) -> [物] の一つ（docs/95 §8）。build.py からは cloth.dress_body の後（cloth.BODY が埋まった後）、
#   make_clothes の前でも後でも呼べる（重みは cloth.BODY の、隠れる肌を消す前の体から取る）。
# 座標は glTF の向き（+x＝凪の左、+z＝正面）、形の大きさ（見本 B の大きさ。書き出しで mesh.SCALE 倍）。設計の cm は cm() で直す。
# 材質は一つ（CLOTH_10_PROPS：nagi.js の kindOf で布＝0、輪郭線あり）。絵は 512×256 の一枚に部品ごとの区画を描き、紋の貼りだけ透明の抜き。
#   docs/94 §8.2 の METAL_00 は nagi.js の kindOf に金属（5）の分かれ目が無く布になるので、鍔・金具も同じ布の絵に描いた。
import numpy as np
from PIL import Image
from tex import mesh_obj, set_weights, normalize_limit
from mesh import SCALE, b2g
from sdf import grad

def cm(v): return v / 100.0 / SCALE
TEX_K = 0.68   # 絵の色＝設計の色×0.68（docs/95 §7、cloth.TEX_K と同じ）
def HEX(h, k=TEX_K): return tuple(int(int(h[i:i + 2], 16) * k) for i in (1, 3, 5))
C = dict(same=HEX('#ede6d6'), wrap=HEX('#2e3a6b'), horn=HEX('#e6dcc8'), iron=HEX('#3b3a45'), saya=HEX('#2b3352'), grain=HEX('#46507a'),
         strap=HEX('#30364f'), ecru=HEX('#eee8dc'), wood=HEX('#b98a5a'), burn=HEX('#5a3a22'), glass=HEX('#e4edf4', 0.80), glass_line=HEX('#2e3a8a'),
         tanzaku=HEX('#ede4d2'), metal=HEX('#9a9caa'), mon_jacket=HEX('#46589a'), koshi=HEX('#3e4560'), mon_koshi=HEX('#b9b6c8'))

# 寸法（設計の cm）
SWORD = dict(pommel=(-19.0, 149.0), angle=28.0, tsuka=23.0, saya=63.0, tsuba_r=3.7, tsuba_t=0.6)
FURIN = dict(r=3.25, h=3.4, cord=3.0, tanzaku=(2.3, 7.5), gap=6.5)
STRAP = dict(w=3.0, shoulder=(-10.0, 124.0), hip=(15.5, 94.0))
KOFUDA = dict(c=(12.4, 84.5), r=2.2, t=0.5)
MON_BACK = dict(c=(0.0, 123.0), r=2.6)
KOSHI = dict(y=(84.5, 94.5), w=(10.5, 13.0), mon_r=2.6)

# ── 絵（512×256）：区画 (x, y, w, h)、y は上から ──
TW, TH_ = 512, 256
R = dict(wrap=(0, 0, 256, 64), saya=(256, 0, 256, 64), strap=(0, 64, 256, 32), kofuda=(256, 64, 64, 64), mon_jacket=(320, 64, 64, 64),
         koshi=(384, 64, 64, 64), glass=(448, 64, 64, 64), horn=(0, 96, 32, 32), iron=(32, 96, 32, 32), ecru=(64, 96, 32, 32),
         tanzaku=(96, 96, 32, 32), metal=(128, 96, 32, 32), strap_edge=(160, 96, 32, 32))


def mon_mask(n, ss=4):
    """紋（docs/94 §4.5）：右上が切れた丸＋水平線＋丸の切れ目から入って水平線を切り、中心の手前で止まる斜線。94_props.png の比で。値は 0〜1、(n,n)、y は上が正。"""
    m = n * ss; t = (np.arange(m) + 0.5) / m * 2 - 1; X, Y = np.meshgrid(t, -t)
    r = np.hypot(X, Y); a = np.degrees(np.arctan2(Y, X))
    ring = (np.abs(r - 0.80) < 0.065) & ~((a > 20) & (a < 68))
    hline = (np.abs(Y) < 0.05) & (np.abs(X) < 0.80)
    P0, P1 = np.array([0.90, 0.86]), np.array([-0.27, -0.36]); d = P1 - P0; L = np.linalg.norm(d); d /= L
    q = np.stack([X - P0[0], Y - P0[1]], -1); s = q @ d; perp = np.abs(q[..., 0] * d[1] - q[..., 1] * d[0])
    diag = (perp < 0.06) & (s > 0) & (s < L)
    M = (ring | hline | diag).astype(float)
    return M.reshape(n, ss, n, ss).mean((1, 3))


def props_texture():
    img = np.zeros((TH_, TW, 4)); f = lambda c: np.array(c) / 255.0
    def fill(key, col, a=1.0):
        x, y, w, h = R[key]; img[y:y + h, x:x + w, :3] = f(col); img[y:y + h, x:x + w, 3] = a
    for k, c in (('horn', C['horn']), ('iron', C['iron']), ('ecru', C['ecru']), ('tanzaku', C['tanzaku']), ('metal', C['metal']), ('strap_edge', C['strap'])):
        fill(k, c)
    # 柄：u＝柄の長さ（柄頭→鍔）、v＝周り。藍の菱巻きに、白鮫の菱の窓が平の両面（v=0.25・0.75）に 7 つ
    x, y, w, h = R['wrap']; U, V = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
    pu = (U * 7) % 1 - 0.5; win = np.zeros_like(U, bool)
    for vc in (0.25, 0.75): win |= (np.abs(pu) / 0.40 + np.abs(V - vc) / 0.16) < 1
    cross = (np.abs(np.abs(pu) - 0.5) < 0.035)   # 巻きの重なりの細い影
    col = np.where(win[..., None], f(C['same']), f(C['wrap'])); col = np.where((cross & ~win)[..., None], f(C['wrap']) * 0.7, col)
    img[y:y + h, x:x + w, :3] = col; img[y:y + h, x:x + w, 3] = 1
    # 鞘：藍の石目塗り（粒）
    x, y, w, h = R['saya']; rng = np.random.default_rng(3); g = rng.random((h, w)) < 0.10
    img[y:y + h, x:x + w, :3] = np.where(g[..., None], f(C['grain']), f(C['saya'])); img[y:y + h, x:x + w, 3] = 1
    # 帯：u＝長さ、v＝幅。生成りの縁の縫い目（破線）
    x, y, w, h = R['strap']; U, V = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
    st = ((np.abs(V - 0.14) < 0.035) | (np.abs(V - 0.86) < 0.035)) & ((U * 64) % 1 < 0.6)
    img[y:y + h, x:x + w, :3] = np.where(st[..., None], f(C['ecru']), f(C['strap'])); img[y:y + h, x:x + w, 3] = 1
    # 木の札：木の地に紋の焼き印、縁を少し濃く
    x, y, w, h = R['kofuda']; M = mon_mask(w)
    U, V = np.meshgrid((np.arange(w) + 0.5) / w * 2 - 1, (np.arange(h) + 0.5) / h * 2 - 1); rr = np.hypot(U, V)
    M = np.pad(mon_mask(int(w * 0.72)), ((w - int(w * 0.72)) // 2,) * 2)[:h, :w]
    base = f(C['wood']) * (1 - 0.18 * np.clip((rr - 0.85) / 0.15, 0, 1))[..., None]
    img[y:y + h, x:x + w, :3] = base * (1 - M[..., None]) + f(C['burn']) * M[..., None]; img[y:y + h, x:x + w, 3] = 1
    # 上着の背の紋（同色の刺繍）：抜き
    x, y, w, h = R['mon_jacket']; M = mon_mask(w)
    img[y:y + h, x:x + w, :3] = f(C['mon_jacket']); img[y:y + h, x:x + w, 3] = (M > 0.5).astype(float)
    # 袴の腰板：台形の当て布に紋。u＝横、v＝縦（上が 0）。台形の外は抜き
    x, y, w, h = R['koshi']; U, V = np.meshgrid((np.arange(w) + 0.5) / w * 2 - 1, (np.arange(h) + 0.5) / h)
    half = KOSHI['w'][1] / KOSHI['w'][1] * (1 - V) + KOSHI['w'][0] / KOSHI['w'][1] * V
    inside = np.abs(U) < half * 0.98
    mr = KOSHI['mon_r'] * 2 / (KOSHI['y'][1] - KOSHI['y'][0]); n = int(h * mr * 1.25 / 1.0)
    Mk = np.zeros((h, w)); mm = mon_mask(n); oy = (h - n) // 2 + 2; ox = (w - n) // 2; Mk[oy:oy + n, ox:ox + n] = mm
    seam = inside & (np.abs(U) > half * 0.98 - 0.08) & ((V * 22) % 1 < 0.55)
    col = np.where((Mk > 0.5)[..., None], f(C['mon_koshi']), f(C['koshi'])); col = np.where(seam[..., None], f(C['koshi']) * 0.75, col)
    img[y:y + h, x:x + w, :3] = col; img[y:y + h, x:x + w, 3] = inside.astype(float)
    # 風鈴の硝子：u＝周り、v＝上(0)→下(1)。内の藍の水平線一本
    x, y, w, h = R['glass']; V = (np.arange(h) + 0.5) / h
    col = np.tile(f(C['glass'])[None, None], (h, w, 1)); col[np.abs(V - 0.62) < 0.05] = f(C['glass_line'])
    img[y:y + h, x:x + w, :3] = col; img[y:y + h, x:x + w, 3] = 1
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8), 'RGBA')


def ruv(key, u, v):
    """区画の中の (u,v)∈[0,1]（v は区画の上が 0）→ 絵の UV（glTF の v は上が 1）。縁を 1.5 画素詰める。"""
    x, y, w, h = R[key]; u = np.asarray(u, float); v = np.asarray(v, float)
    px = x + 1.5 + u * (w - 3); py = y + 1.5 + v * (h - 3)
    return np.stack([px / TW, 1 - py / TH_], -1)


# ── 形の道具 ──
class Mesh:
    def __init__(self): self.V, self.F, self.UV = [], [], []
    def n(self): return sum(len(v) for v in self.V)
    def add(self, V, F, UV):
        o = self.n(); self.V.append(np.asarray(V, float)); self.UV.append(np.asarray(UV, float)); self.F += [[o + i for i in f] for f in F]; return o
    def arrays(self): return np.concatenate(self.V), self.F, np.concatenate(self.UV)


def tube(M, P, A, B, ax1, ax2, key, nseg, u_along=None, cap0=False, cap1=False, phase=0.0):
    """芯 P (K,3)、断面の半径 A・B (K,)（ax1・ax2 の向き、(K,3)）。UV：u＝周り→区画の v、u_along＝区画の u。"""
    K = len(P); th = np.linspace(0, 2 * np.pi, nseg + 1) + phase
    V = []; UV = []
    ua = np.linspace(0, 1, K) if u_along is None else np.asarray(u_along)
    for i in range(K):
        for t in th:
            V.append(P[i] + ax1[i] * A[i] * np.cos(t) + ax2[i] * B[i] * np.sin(t)); UV.append(ruv(key, ua[i], ((t - phase) / (2 * np.pi)) % 1.0001))
    F = []; w = nseg + 1
    for i in range(K - 1):
        for j in range(nseg): F.append([i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j])
    o = M.add(V, F, UV)
    for cap, i, flip in ((cap0, 0, True), (cap1, K - 1, False)):
        if not cap: continue
        c = M.add([P[i]], [], [ruv(key, ua[i], 0.5)])
        ring = [o + i * w + j for j in range(nseg)]
        for j in range(nseg):
            a, b = ring[j], ring[(j + 1) % nseg]; M.F.append([a, c, b] if flip else [a, b, c])
    return o


def box(M, c, ex, ey, ez, key):
    """中心 c、半分の辺の向きの軸 ex・ey・ez（長さ込み）の箱。"""
    c = np.asarray(c, float); s = [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]
    V = [c + a * ex + b * ey + d * ez for a, b, d in s]
    F = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 4, 7, 3]]
    UV = [ruv(key, (a + 1) / 2, (b + 1) / 2) for a, b, d in s]; return M.add(V, F, UV)


def nrm(v): v = np.asarray(v, float); return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def surf_hit(f, P0, d, far=0.4, n=200):
    """P0 + d×far から P0 へ向かって進み、最初に場が負になる所（外から最初に当たる面）。P0・d は (N,3)。"""
    P0 = np.atleast_2d(P0); d = nrm(np.atleast_2d(d)); ts = np.linspace(far, 0, n)
    hit = np.full(len(P0), np.nan)
    prev = f(P0 + d * far)
    for k in range(1, n):
        cur = f(P0 + d * ts[k]); m = np.isnan(hit) & (prev > 0) & (cur <= 0)
        if m.any():   # 二分で詰める
            lo, hi = np.full(m.sum(), ts[k]), np.full(m.sum(), ts[k - 1])
            for _ in range(20):
                mid = (lo + hi) / 2; s = f(P0[m] + d[m] * mid[:, None]) > 0; hi = np.where(s, mid, hi); lo = np.where(s, lo, mid)
            hit[m] = (lo + hi) / 2
        prev = cur
    return P0 + d * hit[:, None]


# ── 重み ──
NO_ARM = ('UpperArm', 'LowerArm', 'Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little', 'Eye', 'J_Sec')
def body_table(body_obj, params):
    if 'body' in params: return params['body']
    try:
        import cloth
        if 'V' in cloth.BODY: return cloth.BODY['V'], cloth.BODY['names'], cloth.BODY['W']
    except Exception: pass
    from cloth import body_weights
    me = body_obj.data; co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co)
    names, W = body_weights(body_obj); return b2g(co.reshape(-1, 3)), names, W


def near_weights(BT, P, k=6, arms=False):
    BV, names, W = BT; W = W.copy()
    if not arms:
        for j, nm in enumerate(names):
            if any(s in nm for s in NO_ARM): W[:, j] = 0
    out = np.zeros((len(P), W.shape[1]))
    for i0 in range(0, len(P), 256):
        D = np.linalg.norm(P[i0:i0 + 256, None] - BV[None], axis=2); idx = np.argsort(D, 1)[:, :k]; d = np.take_along_axis(D, idx, 1)
        w = 1 / (d + 0.004) ** 2; w /= w.sum(1, keepdims=True); out[i0:i0 + 256] = np.einsum('ik,ikj->ij', w, W[idx])
    out /= out.sum(1, keepdims=True) + 1e-12
    return {nm: out[:, j] for j, nm in enumerate(names) if out[:, j].max() > 1e-3}


def rigid(n, W1):
    """骨の重みを全頂点で同じに（形が崩れない＝剛体。二つの骨の混ぜでも一つの形のまま動く）。W1：{骨: 重み}。"""
    return {k: np.full(n, v) for k, v in W1.items() if v > 1e-3}


def top_bones(Wd, i, k=2):
    w = sorted(((v[i], nm) for nm, v in Wd.items()), reverse=True)[:k]; s = sum(a for a, _ in w); return {nm: a / s for a, nm in w}


# ── 面の場（服の外側）──
def outer_sdf(params):
    fs = params.get('surfaces')
    if fs is None:
        import cloth, body
        fs = [cloth.jacket_solid, cloth.tee_solid, cloth.hakama_solid, body.body_sdf]
    return lambda p: np.min([f(p) for f in fs], axis=0)


# ── 部品 ──
def make_sword(M, S):
    """刀と鞘。戻り値：(こじりの端の点, 栗形の点, 刀の向き d, 幅の向き n1, 外の向き n2)。"""
    a = np.radians(SWORD['angle']); d = np.array([np.sin(a), -np.cos(a), 0.0]); n1 = np.array([np.cos(a), np.sin(a), 0.0])
    P0 = np.array([cm(SWORD['pommel'][0]), cm(SWORD['pommel'][1]), 0.0]); Ltot = cm(SWORD['tsuka'] + SWORD['saya'])
    # 背の面から離す：芯の z を一次の線にして、全長で服の面の後ろ（−z）に留める。隙間の和が最小の線を格子で探す
    s = np.linspace(0, Ltot, 40); XY = P0[None, :2] + s[:, None] * d[None, :2]
    zb = surf_hit(S, np.c_[XY, np.full(len(s), 0.3)], np.tile([0, 0, -1.0], (len(s), 1)), far=0.6, n=300)[:, 2]
    zb = np.where(np.isnan(zb), 0.3, zb)   # 体の外（柄頭の辺り）は縛らない
    clear = cm(1.35) + 0.004   # 鞘の厚みの半分＋隙間
    best = None
    for zt in np.linspace(-0.20, 0.05, 101):
        for zk in np.linspace(-0.25, 0.05, 121):
            z = zt + (zk - zt) * s / Ltot; gap = zb - clear - z
            if (gap < 0).any(): continue
            sc = gap[zb < 0.29].sum()
            if best is None or sc < best[0]: best = (sc, zt, zk)
    _, zt, zk = best
    P0[2] = zt; D = nrm(d + np.array([0, 0, (zk - zt) / Ltot]))
    n2 = nrm(np.array([0, 0, -1.0]) - D * D[2] * -1)   # 外の向き（背から離れる −z を D に直交させた）
    n1 = nrm(np.cross(n2, D)); n1 = n1 if n1[1] > 0 else -n1   # 幅の向き（上の側が +）
    at = lambda c: P0 + D * cm(c)
    seg = lambda c0, c1, a0, b0, a1, b1, key, ns, k=2, **kw: tube(M, np.array([at(c) for c in np.linspace(c0, c1, k)]), np.linspace(cm(a0), cm(a1), k), np.linspace(cm(b0), cm(b1), k),
                                                                np.tile(n1, (k, 1)), np.tile(n2, (k, 1)), key, ns, **kw)
    T, Sy = SWORD['tsuka'], SWORD['saya']
    seg(0.0, 1.4, 1.45, 1.15, 1.6, 1.25, 'horn', 8, cap0=True)                                  # 柄頭（水牛の角）
    tube(M, np.array([at(c) for c in (1.4, 12.0, 22.0)]), cm(np.array([1.6, 1.5, 1.6])), cm(np.array([1.25, 1.17, 1.25])), np.tile(n1, (3, 1)), np.tile(n2, (3, 1)), 'wrap', 8,
         u_along=[0, (12.0 - 1.4) / 20.6, 1])                                                       # 柄（白鮫に藍の菱巻き）
    seg(22.0, T, 1.65, 1.3, 1.65, 1.3, 'horn', 8)                                                 # 縁
    seg(T, T + SWORD['tsuba_t'], SWORD['tsuba_r'], SWORD['tsuba_r'] * 0.92, SWORD['tsuba_r'], SWORD['tsuba_r'] * 0.92, 'iron', 14, cap0=True, cap1=True)   # 丸鍔（鉄、飾りなし）
    T2 = T + SWORD['tsuba_t']
    seg(T2, T2 + 2.4, 1.55, 1.12, 1.55, 1.12, 'horn', 8, cap0=True)                               # 鯉口（角）
    tube(M, np.array([at(c) for c in (T2 + 2.4, T2 + 30, T + Sy - 1.4)]), cm(np.array([1.55, 1.48, 1.38])), cm(np.array([1.12, 1.05, 0.98])), np.tile(n1, (3, 1)), np.tile(n2, (3, 1)), 'saya', 8)   # 鞘（藍の石目塗り）
    k0 = T + Sy - 1.4; Pk = np.array([at(c) for c in (k0, k0 + 1.0, T + Sy)])
    tube(M, Pk, cm(np.array([1.4, 1.38, 1.0])), cm(np.array([1.0, 0.98, 0.7])), np.tile(n1, (3, 1)), np.tile(n2, (3, 1)), 'horn', 8, cap1=True)   # こじり（角）
    # 栗形：鯉口から 8cm、幅の向きの上（n1 の +）の側の小さな突起
    ck = at(T2 + 8.0) + n1 * cm(1.6)
    box(M, ck, D * cm(1.1), n1 * cm(0.35), n2 * cm(0.5), 'horn')
    return at(T + Sy), ck, D, n1, n2


def make_strap(M, S):
    """斜め掛けの帯：右肩の上と左の腰を通る斜めの平面で服の外の面を切った輪。戻り値：帯の点の列（下げ緒の結び先を探す用）と金具の位置。"""
    A = np.array([cm(STRAP['shoulder'][0]), cm(STRAP['shoulder'][1]), -0.012]); Bp = np.array([cm(STRAP['hip'][0]), cm(STRAP['hip'][1]), -0.006])
    e1 = nrm(Bp - A); e2 = np.array([0, 0, 1.0]); e2 = nrm(e2 - e1 * (e2 @ e1)); Cc = (A + Bp) / 2
    N = 44; ph = np.linspace(0, 2 * np.pi, N, endpoint=False)
    dirs = np.cos(ph)[:, None] * e1 + np.sin(ph)[:, None] * e2
    P = surf_hit(S, np.tile(Cc, (N, 1)), dirs, far=0.35, n=260)
    G = nrm(grad(S, P)); P = P + G * 0.0018
    T_ = nrm(np.roll(P, -1, 0) - np.roll(P, 1, 0)); Wd = nrm(np.cross(G, T_)); hw = cm(STRAP['w']) / 2; th = 0.0022
    V = []; UV = []; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[P, P[:1]], axis=0), axis=1))]; L /= L[-1]
    for i in range(N + 1):
        j = i % N; p, g, w = P[j], G[j], Wd[j]; u = L[i] * 6 % 1.0 if False else L[i] * 6
        V += [p - w * hw, p + w * hw, p + w * hw + g * th, p - w * hw + g * th]
        UV += [ruv('strap_edge', 0, 0), ruv('strap_edge', 1, 0), ruv('strap', (L[i] * 6) % 1, 1), ruv('strap', (L[i] * 6) % 1, 0)]
    F = []
    for i in range(N):
        a = i * 4; b = (i + 1) * 4
        F += [[a + 3, a + 2, b + 2, b + 3], [a + 2, a + 1, b + 1, b + 2], [a, a + 3, b + 3, b]]   # 表・二つの縁（裏は両面の材質で見える）
    o = M.add(V, F, UV)
    # 継ぎ目の UV の段を避けるため帯の u は 6 周で回す（区画の中は繰り返し）。調整の金具：胸の前（帯の上で z が最も前で y が 1.13 に近い所）
    front = np.argmin(np.where(P[:, 2] > 0, np.abs(P[:, 1] - 1.13), 9))
    p, g, w, t = P[front], G[front], Wd[front], T_[front]
    box(M, p + g * (th + 0.0025), t * cm(1.3), w * (hw + 0.002), g * 0.0022, 'metal')
    return P


def make_furin(M, K, D):
    """こじりの端 K から真下へ紐、舌の無い吹き硝子の鐘、その下に短冊。"""
    down = np.array([0, -1.0, 0]); top = K + D * 0.004 + down * cm(FURIN['cord']); x = np.array([1.0, 0, 0]); z = np.array([0, 0, 1.0])
    cord = lambda a, b, r=0.0012: tube(M, np.array([a, b]), np.full(2, r), np.full(2, r), np.tile(x, (2, 1)), np.tile(z, (2, 1)), 'ecru', 3)
    cord(K + D * 0.002, top)
    # 鐘：上の丸み→口（半径 3.25、高さ 3.4）。輪郭の曲線を回す
    prof = [(0.0, 0.0), (0.55, 0.06), (0.85, 0.25), (0.97, 0.55), (1.0, 0.85), (0.98, 1.0)]   # (半径の比, 高さの比)
    P = np.array([top + down * cm(FURIN['h']) * h for _, h in prof]); A = np.array([cm(FURIN['r']) * r for r, _ in prof]); A[0] = 1e-4
    tube(M, P, A, A, np.tile(x, (len(P), 1)), np.tile(z, (len(P), 1)), 'glass', 10, u_along=[h for _, h in prof])
    # 舌は無い。紐だけが鐘の中を通って短冊へ
    t0 = top + down * cm(FURIN['h'] + FURIN['gap'] - 3.0); cord(top, t0, 0.0009)
    w, h = FURIN['tanzaku']; c = t0 + down * cm(h / 2)
    box(M, c, x * cm(w / 2), down * -cm(h / 2), z * 0.0007, 'tanzaku')


def make_kofuda(M, S):
    """左の腰の木の札（径 4.4、厚み 0.5）。袴の前の面に沿わせ、腰の帯から紐で下げる。"""
    x0, y0 = cm(KOFUDA['c'][0]), cm(KOFUDA['c'][1])
    p = surf_hit(S, np.array([[x0, y0, 0.0]]), np.array([[0.25, 0, 1.0]]), far=0.3)[0]; g = nrm(grad(S, p[None])[0])
    up = np.array([0, 1.0, 0]); ax1 = nrm(np.cross(up, g)); ax2 = nrm(np.cross(g, ax1))
    c = p + g * cm(KOFUDA['t'] / 2 + 0.15); r = cm(KOFUDA['r']); n = 12; th = np.linspace(0, 2 * np.pi, n, endpoint=False)
    V = []; UV = []
    for side in (1, -1):
        for t in th:
            V.append(c + g * side * cm(KOFUDA['t'] / 2) + ax1 * r * np.cos(t) + ax2 * r * np.sin(t)); UV.append(ruv('kofuda', 0.5 + 0.5 * np.cos(t), 0.5 - 0.5 * np.sin(t)))
        V.append(c + g * side * cm(KOFUDA['t'] / 2)); UV.append(ruv('kofuda', 0.5, 0.5))
    F = []; f0, b0 = 0, n + 1
    for j in range(n):
        k = (j + 1) % n; F.append([f0 + j, f0 + k, f0 + n]); F.append([b0 + k, b0 + j, b0 + n]); F.append([f0 + k, f0 + j, b0 + j, b0 + k])
    o = M.add(V, F, UV)
    # 紐：札の上から腰の帯（y 99 の少し下）へ
    a = c + ax2 * r; b = surf_hit(S, np.array([[x0 - 0.004, cm(97.5), 0.0]]), np.array([[0.25, 0, 1.0]]), far=0.3)[0] + g * 0.002
    tube(M, np.array([a, b]), np.full(2, 0.0010), np.full(2, 0.0010), np.tile(ax1, (2, 1)), np.tile(g, (2, 1)), 'ecru', 3)
    return c


def decal(M, S, key, xs, ys, zdir, nx=6, ny=6, off=0.0012, shape=None):
    """服の面に貼る格子（紋・腰板）。xs・ys：横・縦の範囲（形の座標）、zdir：+1＝前から、−1＝背から。shape(u,v)->半幅の比（台形）。"""
    U, Vv = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny))   # Vv：0＝上
    half = shape(Vv) if shape else np.ones_like(Vv)
    X = (xs[0] + xs[1]) / 2 + (U - 0.5) * (xs[1] - xs[0]) * half; Y = ys[1] - Vv * (ys[1] - ys[0])
    P0 = np.c_[X.ravel(), Y.ravel(), np.zeros(X.size)]
    P = surf_hit(S, P0, np.tile([0, 0, float(zdir)], (len(P0), 1)), far=0.3); P = P + nrm(grad(S, P)) * off
    UV = ruv(key, (U.ravel() if zdir > 0 else 1 - U.ravel()), Vv.ravel())
    F = []
    for i in range(ny - 1):
        for j in range(nx - 1):
            a = i * nx + j; q = [a, a + 1, a + nx + 1, a + nx]; F.append(q[::-1] if zdir > 0 else q)
    return M.add(P, F, UV), len(P)


def add_props(arm, body_obj, params=None):
    """小道具を作って骨に付ける。arm：骨組み（rig.make_armature）、body_obj：体（bone heat の重み付き。cloth.dress_body の戻り値）。
    params（全部省略できる）：
      'T'        tex.Textures（材質を共有する時。無ければ新しく作る）
      'surfaces' 服の外の面の距離の場の list（既定：cloth の上着・T・袴と体）
      'body'     (V, 骨の名, 重み) の表（既定：cloth.BODY＝隠れる肌を消す前の体）
      'sword_bone' 刀・風鈴を付ける骨（既定 'chest'）
    戻り値：[物]（Props_Sword、Props_Strap、Props_Kofuda、Props_Mon）。"""
    import tex
    params = params or {}; T = params.get('T') or tex.Textures(); S = outer_sdf(params); BT = body_table(body_obj, params)
    mat = T.material('CLOTH_10_PROPS', props_texture())
    objs = []
    # 刀・風鈴：剛体（骨一本）
    M = Mesh(); K, ck, D, n1, n2 = make_sword(M, S); make_furin(M, K, D)
    strapP = make_strap(Mesh(), S)   # 下げ緒の結び先のために一度だけ（形は捨てる）
    tgt = strapP[np.argmin(np.linalg.norm(strapP - ck, axis=1))]
    tube(M, np.array([ck, (ck + tgt) / 2 + n2 * 0.006, tgt]), np.full(3, 0.0014), np.full(3, 0.0009), np.tile(n1, (3, 1)), np.tile(n2, (3, 1)), 'ecru', 3)   # 下げ緒：栗形→帯
    V, F, UV = M.arrays(); ob = mesh_obj('Props_Sword', V, F, mat, arm, UV); set_weights(ob, rigid(len(V), {params.get('sword_bone', 'chest'): 1.0})); normalize_limit(ob); objs.append(ob)
    # 帯：体の近い頂点から（腕は除く）
    M = Mesh(); make_strap(M, S); V, F, UV = M.arrays(); ob = mesh_obj('Props_Strap', V, F, mat, arm, UV); set_weights(ob, near_weights(BT, V)); normalize_limit(ob); objs.append(ob)
    # 木の札：中心の重みで剛体
    M = Mesh(); c = make_kofuda(M, S); V, F, UV = M.arrays()
    w0 = top_bones(near_weights(BT, c[None]), 0); ob = mesh_obj('Props_Kofuda', V, F, mat, arm, UV); set_weights(ob, rigid(len(V), w0)); normalize_limit(ob); objs.append(ob)
    # 紋の貼り：上着の背（同色の刺繍）と袴の腰板。服の面に沿って曲がるので頂点ごとの重み
    M = Mesh(); r = cm(MON_BACK['r']); cx, cy = cm(MON_BACK['c'][0]), cm(MON_BACK['c'][1])
    decal(M, S, 'mon_jacket', (cx - r, cx + r), (cy - r, cy + r), -1, 5, 5)
    y0, y1 = cm(KOSHI['y'][0]), cm(KOSHI['y'][1]); hw = cm(KOSHI['w'][1]) / 2
    decal(M, S, 'koshi', (-hw, hw), (y0, y1), -1, 6, 5, shape=lambda v: 1 - v * (1 - KOSHI['w'][0] / KOSHI['w'][1]))
    V, F, UV = M.arrays(); ob = mesh_obj('Props_Mon', V, F, mat, arm, UV); set_weights(ob, near_weights(BT, V)); normalize_limit(ob); objs.append(ob)
    for o in objs: o.data.calc_loop_triangles()
    print('props tris', {o.name: len(o.data.loop_triangles) for o in objs}, sum(len(o.data.loop_triangles) for o in objs))
    return objs
