# face.py：顔（肌のメッシュ＋描き込みの薄い板）と表情（blend shape）。
# 描き込み（目・眉・口）は「整えた帯」の板：板の格子は (u＝目頭→目尻, s＝下→上) の 2 次元で、位置は表情ごとの関数で決め、顔の面へ z の向きに落として 0.5mm 浮かせる。
#   絵は (u,s) の整えた空間に描く。ただし絵の中身（黒目の楕円など）は「本当の位置」で書き、中立の表情の写像で絵へ引き戻す＝黒目は本当に丸く、上の瞼で自然に欠ける。
#   まばたき＝開きの行をすべて閉じた線へ集め、まつ毛の帯は厚みを残す（閉じた目＝太い弧）。口は縁の行だけ厚みを持ち、中の行は閉じた時に 0（線だけ見える）。
# 顔の肌と描き込みは 1 つのメッシュ（材質 2 つ）にまとめる：VRM の見本と同じ作り。nagi.js は形の鍵（モーフ）を持つ部品を 1 つの顔へまとめるので、全部の部品が同じ鍵の並びを持つ必要がある。
import numpy as np
from PIL import Image
import bpy
from tex import mesh_obj, set_weights, normalize_limit
from mesh import g2b, activate
import head as headm
from sdf import project, grad

# ── 設計（m、glTF。左目＝+x。右は鏡）──
EYE = dict(
    u_x=(0.0142, 0.0458),                                         # 目頭・目尻の x
    U=[(0, 1.3752), (0.15, 1.3845), (0.4, 1.3897), (0.68, 1.3895), (0.9, 1.3858), (1.0, 1.3828)],   # 上の瞼（まつ毛の下の縁）
    L=[(0, 1.3745), (0.25, 1.3678), (0.5, 1.3662), (0.78, 1.3690), (1.0, 1.3805)],                       # 下の瞼
    lash=[(0, 0.0010), (0.15, 0.0026), (0.5, 0.0036), (0.85, 0.0042), (1.0, 0.0048)],                     # 上まつ毛の帯の厚み
    low=[(0, 0.0), (0.6, 0.0), (0.72, 0.0004), (0.92, 0.0006), (1.0, 0.0005)],                             # 下まつ毛
    crease_gap=0.0024, crease_w=0.00045, crease_u=(0.25, 0.9),                                           # 二重の線
    iris_c=(0.0302, 1.3776), iris_r=(0.0076, 0.0094),   # 目の中心 145.25cm（÷1.054）。3 周目に 3.4mm 下げ、少し大きく
    iris=dict(dark=(0.104, 0.132, 0.225), mid=(0.170, 0.236, 0.360), light=(0.343, 0.445, 0.538), ring=(0.057, 0.071, 0.132), horizon=(0.82, 0.85, 0.88)),   # docs/94 §4.2：#263052→#3e5683→#7da2c4、水平線 #e8f1f7 の ×0.7（ゲームの光で明るく見えるので。cloth.TEX_K）
    lash_col=(0.10, 0.09, 0.16), white=(0.984, 0.973, 0.957), white_shade=(0.863, 0.839, 0.902),   # 白目 #fbf8f4、上瞼の陰 #dcd6e6
)
BROW = dict(pts=[(0, 0.0115, 1.4050), (0.5, 0.0300, 1.4094), (1.0, 0.0490, 1.4064)], w=[(0, 0.0024), (0.3, 0.0022), (1.0, 0.0009)], col=(0.11, 0.11, 0.20))
MOUTH = dict(c=(0.0, 1.3265), half=0.0105, col_line=(0.36, 0.16, 0.16), col_in=(0.42, 0.10, 0.12), teeth=(0.98, 0.97, 0.95), tongue=(0.86, 0.42, 0.42))
SKIN = (0.83, 0.63, 0.545)   # 肌（顔・体で同じ）。sRGB 0〜1。見本 B の肌の絵（205,156,134）と同じ段に（明るい肌色は場面の HDR の光で白く光った）
BLUSH = (0.92, 0.55, 0.50)


def crv(pts, u):
    P = np.array(pts, float); return np.interp(u, P[:, 0], P[:, 1])


def onface(xy, off=0.0005):
    """(x,y) を顔の面へ落とす（前から z の向き）。浮かせる量 off。"""
    xy = np.asarray(xy, float)
    p = np.stack([xy[:, 0], xy[:, 1], np.full(len(xy), 0.12)], 1)
    f = headm.head_sdf
    for _ in range(40):   # z だけ動かして 0 へ
        d = f(p); p[:, 2] -= np.clip(d, -0.01, 0.02)
    for _ in range(4):
        d = f(p); g = grad(f, p); p[:, 2] -= d / np.where(np.abs(g[:, 2]) > 0.2, g[:, 2], 1)
    n = grad(f, p); n /= np.linalg.norm(n, axis=1, keepdims=True)
    return p + n * off


# ── 目：格子の行（s）と、表情ごとの写像 ──
NU = 14
U_COLS = np.concatenate([np.linspace(0, 1, NU), [1.08, 1.16]])   # 目尻の外へ 2 列（まつ毛の跳ね）
# 行の種類：('low', k) 下まつ毛の帯、('open', k) 開き、('lash', k) 上まつ毛の帯、('gap',) ('crease', k)
ROWS = [('low', 1.0), ('low', 0.0), ('open', 0.0), ('open', 0.2), ('open', 0.4), ('open', 0.6), ('open', 0.8), ('open', 1.0),
        ('lash', 0.5), ('lash', 1.0), ('gap', 0), ('crease', 0.0), ('crease', 1.0)]
TEX_S = np.linspace(0, 1, len(ROWS))   # 絵の中の行の高さ（v）：行ごとに等間隔
def eye_xy(state, side=1):
    """表情 state のときの格子の (x,y)。state：{'close': 0〜1（閉じる量）, 'arc': 閉じた線の反り（+＝上へ凸）, 'lid': 上瞼を下ろす量 0〜1, 'low_up': 下瞼を上げる量}"""
    E = EYE; x0, x1 = E['u_x']; out = np.zeros((len(ROWS), len(U_COLS), 2))
    cl = state.get('close', 0); arc = state.get('arc', -0.0012); lid = state.get('lid', 0); lu = state.get('low_up', 0)
    for j, u in enumerate(U_COLS):
        uc = min(u, 1.0); x = x0 + (x1 - x0) * u
        Uy = crv(E['U'], uc); Ly = crv(E['L'], uc)
        if u > 1: Uy = Ly = crv(E['U'], 1.0) + (u - 1) * 0.045; x = x1 + (u - 1) * 0.06   # 跳ね：外へ・少し上へ
        Ly2 = Ly + (Uy - Ly) * lu * 0.5
        Uy2 = Uy - (Uy - Ly2) * lid
        Cy = Ly + (Uy - Ly) * 0.32 + arc * np.sin(np.pi * uc)   # 閉じた線
        Uy3 = Uy2 + (Cy - Uy2) * cl; Ly3 = Ly2 + (Cy - Ly2) * cl
        T = crv(E['lash'], uc) * (1 - 0.25 * cl); Tl = crv(E['low'], uc)
        if u > 1: T *= max(0.0, 1 - (u - 1) / 0.17) * 1.0
        for i, (kind, k) in enumerate(ROWS):
            if kind == 'low': y = Ly3 - Tl * k - 0.0002 * k
            elif kind == 'open': y = Ly3 + (Uy3 - Ly3) * k
            elif kind == 'lash': y = Uy3 + T * k
            elif kind == 'gap': y = Uy3 + T + E['crease_gap'] * 0.5 * (1 - 0.4 * cl)
            else: y = Uy3 + T + E['crease_gap'] * (1 - 0.4 * cl) + E['crease_w'] * k
            out[i, j] = (x * side, y)
    return out


def eye_texture(W=256, H=256):
    """左目の絵（整えた空間）。中立の写像で、絵の各点の本当の位置を求めて、そこで目の中身を測る。"""
    E = EYE; ss = 3; w, h = W * ss, H * ss
    uu = (np.arange(w) + 0.5) / w; vv = (np.arange(h) + 0.5) / h   # vv：0＝絵の下
    # 列 u の値（U_COLS は等間隔でない）：絵の横は格子の列番号で等間隔
    ucol = np.interp(uu * (len(U_COLS) - 1), np.arange(len(U_COLS)), U_COLS)
    rowf = vv * (len(ROWS) - 1)
    G = eye_xy({})   # 中立の格子
    # 絵の点 → 本当の (x,y)：格子の双線形
    ci = np.clip(uu * (len(U_COLS) - 1), 0, len(U_COLS) - 1 - 1e-6); ri = np.clip(rowf, 0, len(ROWS) - 1 - 1e-6)
    c0 = ci.astype(int); r0 = ri.astype(int); fc = ci - c0; fr = ri - r0
    RR, CC = np.meshgrid(r0, c0, indexing='ij'); FR, FC = np.meshgrid(fr, fc, indexing='ij')
    P = (G[RR, CC] * ((1 - FR) * (1 - FC))[..., None] + G[RR + 1, CC] * (FR * (1 - FC))[..., None] + G[RR, CC + 1] * ((1 - FR) * FC)[..., None] + G[RR + 1, CC + 1] * (FR * FC)[..., None])
    X = P[..., 0]; Y = P[..., 1]
    kind = np.array([ROWS[min(int(r + 0.5), len(ROWS) - 1)][0] for r in rowf])[:, None] * np.ones((1, w), object)
    img = np.zeros((h, w, 4))
    sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    Ucol = np.broadcast_to(ucol[None, :], (h, w))
    # 開き（白目＋黒目）
    rr = np.broadcast_to(rowf[:, None], (h, w))
    open_m = (rr >= 2) & (rr <= 7)
    s_open = np.clip((rr - 2) / 5, 0, 1)
    white = np.array(E['white']) * (1 - sm(0.45, 1.0, s_open)[..., None] * 0) + 0
    sh = sm(0.55, 1.0, s_open)[..., None]
    col = np.array(E['white'])[None, None] * (1 - sh * 0.6) + np.array(E['white_shade'])[None, None] * sh * 0.6
    # 黒目（本当の位置の楕円）
    cx, cy = E['iris_c']; rx, ry = E['iris_r']
    ex = (X - cx) / rx; ey = (Y - cy) / ry; rad = np.sqrt(ex * ex + ey * ey)
    I = E['iris']; tgrad = sm(-0.9, 0.85, -ey)   # 上が暗く、下が明るい
    ic = np.array(I['dark'])[None, None] * (1 - tgrad[..., None]) + np.array(I['mid'])[None, None] * tgrad[..., None]
    lower = sm(0.1, 0.95, -ey) * sm(1.0, 0.55, rad)   # 下の明るい弧
    ic = ic * (1 - lower[..., None] * 0.85) + np.array(I['light'])[None, None] * lower[..., None] * 0.85
    # 筋（放射の細い線）
    ang = np.arctan2(ey, ex); streak = (0.5 + 0.5 * np.sin(ang * 23 + np.sin(ang * 7) * 2)) * sm(0.35, 0.8, rad) * 0.12
    ic = ic * (1 - streak[..., None])
    ring = sm(0.80, 0.97, rad)[..., None]; ic = ic * (1 - ring) + np.array(I['ring'])[None, None] * ring
    pup = sm(0.40, 0.32, np.sqrt((ex * 1.4) ** 2 + ((ey - 0.05) * 0.95) ** 2))[..., None]; ic = ic * (1 - pup * 0.95) + np.array(I['ring'])[None, None] * pup * 0.95   # 瞳孔 #151a30、縦長
    a_ir = sm(1.0, 0.975, rad)[..., None]
    col = col * (1 - a_ir) + ic * a_ir
    # 上瞼の影（黒目にも落ちる）
    lidsh = sm(0.62, 1.0, s_open)[..., None]
    col = col * (1 - lidsh * 0.38)
    # 光（左上の大きい楕円、右下の小さい点）
    def blob(px, py, sx, sy, rot=0.0):
        dx = (ex - px); dy = (ey - py); c, s = np.cos(rot), np.sin(rot); a = (dx * c + dy * s) / sx; b = (-dx * s + dy * c) / sy
        return sm(1.0, 0.75, np.sqrt(a * a + b * b))
    # 水平線：瞳の下 1/3 の細い横線（凪の印、docs/94 §4.2）。黒目の中だけ
    hz = sm(0.10, 0.0, np.abs(ey + 0.36)) * sm(0.93, 0.8, rad) * a_ir[..., 0]
    col = col * (1 - hz[..., None]) + np.array(I['horizon'])[None, None] * hz[..., None]
    hl = blob(-0.34, 0.46, 0.20, 0.18)   # 丸い光は一つ（瞳の上、光の側）
    col = col * (1 - hl[..., None]) + np.ones(3)[None, None] * hl[..., None]
    alpha = np.where(open_m, 1.0, 0.0)
    img[..., :3] = col; img[..., 3] = alpha
    # まつ毛の帯（上）・下まつ毛・二重の線
    lc = np.array(E['lash_col'])
    lash_m = (rr > 7) & (rr <= 9.0)
    # 帯の縁を柔らかく（行の中の位置）と、目頭側を細く消す
    edge = sm(9.0, 8.6, rr) * sm(0.0, 0.08, Ucol)
    # 跳ねの先を細く
    tipfade = np.where(Ucol > 1.0, sm(1.16, 1.02, Ucol), 1.0)
    la = np.where(lash_m, edge * tipfade, 0.0)
    # 帯の内側に少し赤みのある明るい線（まつ毛の帯の下の縁）
    inner = sm(7.0, 7.25, rr) * sm(7.6, 7.3, rr)
    lcol = lc[None, None] * (1 - inner[..., None] * 0.0)
    img[..., :3] = np.where(la[..., None] > 0, lcol * la[..., None] + img[..., :3] * (1 - la[..., None]) * (img[..., 3:4]), img[..., :3])
    img[..., 3] = np.maximum(img[..., 3], la)
    low_m = (rr <= 1.0)
    lowa = np.where(low_m, sm(0.0, 0.3, rr) * sm(0.35, 0.6, Ucol) * sm(1.0, 0.9, Ucol), 0.0) * 0.85
    img[..., :3] = np.where(lowa[..., None] > 0, lc[None, None] * 1.3, img[..., :3]); img[..., 3] = np.maximum(img[..., 3], lowa)
    cr_m = (rr >= 11)
    cra = np.where(cr_m, sm(E['crease_u'][0], E['crease_u'][0] + 0.15, Ucol) * sm(E['crease_u'][1], E['crease_u'][1] - 0.15, Ucol), 0.0) * 0.75
    img[..., :3] = np.where(cra[..., None] > 0, lc[None, None] * 1.6, img[..., :3]); img[..., 3] = np.maximum(img[..., 3], cra)
    im = Image.fromarray((np.clip(img[::-1], 0, 1) * 255).astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)
    return im


# ── 眉：曲線に沿った帯 ──
BU = np.linspace(0, 1, 9); BROWS = [0.0, 0.5, 1.0]
def brow_xy(state, side=1):
    P = np.array(BROW['pts']); inner_dy = state.get('inner', 0); all_dy = state.get('up', 0)
    out = np.zeros((len(BROWS), len(BU), 2))
    for j, u in enumerate(BU):
        x = np.interp(u, P[:, 0], P[:, 1]); y = np.interp(u, P[:, 0], P[:, 2]) + 0.0035 * np.sin(np.pi * u) * 0 + all_dy + inner_dy * (1 - u) ** 1.5
        w = crv(BROW['w'], u)
        for i, k in enumerate(BROWS): out[i, j] = (x * side, y + (k - 0.5) * w)
    return out


def brow_texture(W=256, H=64):
    ss = 3; w, h = W * ss, H * ss; u = (np.arange(w) + 0.5) / w; v = (np.arange(h) + 0.5) / h
    U, Vv = np.meshgrid(u, v)
    sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    a = sm(0.0, 0.15, U) * sm(1.0, 0.8, U) * sm(0.0, 0.2, Vv) * sm(1.0, 0.8, Vv)
    img = np.zeros((h, w, 4)); img[..., :3] = np.array(BROW['col']); img[..., 3] = a
    return Image.fromarray((img[::-1] * 255).astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)


# ── 口：縁の行（線）と中の行 ──
MU = np.linspace(0, 1, 11); MROWS = [('top', 1.0), ('top', 0.0), ('in', 0.0), ('in', 0.25), ('in', 0.5), ('in', 0.75), ('in', 1.0), ('bot', 0.0), ('bot', 1.0)]
def mouth_xy(state):
    """state：{'open': 開き m, 'wide': 横の倍率, 'smile': 口角を上げる m, 'round': 丸さ 0〜1, 'top_arc': 上唇の反り}"""
    cx, cy = MOUTH['c']; hw = MOUTH['half'] * state.get('wide', 1.0); op = state.get('open', 0); sml = state.get('smile', 0.0005); rnd = state.get('round', 0)
    out = np.zeros((len(MROWS), len(MU), 2))
    for j, u in enumerate(MU):
        t = u * 2 - 1; x = cx + t * hw
        mid = cy + sml * t * t - 0.0004 * (1 - t * t)   # 口角を上げると弧
        prof = (1 - t * t) ** (0.5 + 0.6 * rnd)
        top = mid + op * 0.22 * prof; bot = mid - op * prof
        lw = 0.00042 * (1 - 0.7 * abs(t) ** 2) + 0.0001
        for i, (kind, k) in enumerate(MROWS):
            if kind == 'top': y = top + lw * k
            elif kind == 'bot': y = bot - lw * 0.6 * k
            else: y = top + (bot - top) * k
            out[i, j] = (x, y)
    return out


def mouth_texture(W=256, H=128):
    ss = 3; w, h = W * ss, H * ss; u = (np.arange(w) + 0.5) / w; v = (np.arange(h) + 0.5) / h
    U, Vv = np.meshgrid(u, v); r = Vv * (len(MROWS) - 1)   # 行（0＝上の線の上の縁）
    sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    img = np.zeros((h, w, 4)); M = MOUTH
    line = (r <= 1.0) | (r >= 7.0)
    t = U * 2 - 1
    lineA = np.where(r <= 1.0, sm(0.0, 0.25, r), sm(8.0, 7.6, r) * 0.7) * sm(1.0, 0.82, np.abs(t))
    inner = (r > 1.0) & (r < 7.0); kk = (r - 2) / 4
    ic = np.array(M['col_in'])[None, None] * np.ones((h, w, 1))
    teeth = sm(0.25, 0.1, kk) * sm(0.85, 0.6, np.abs(t)); ic = ic * (1 - teeth[..., None]) + np.array(M['teeth'])[None, None] * teeth[..., None]
    tongue = sm(0.55, 0.85, kk) * sm(0.7, 0.4, np.abs(t)); ic = ic * (1 - tongue[..., None]) + np.array(M['tongue'])[None, None] * tongue[..., None]
    img[..., :3] = np.where(line[..., None], np.array(M['col_line'])[None, None], ic)
    img[..., 3] = np.where(line, lineA, np.where(inner, sm(1.0, 0.94, np.abs(t)), 0))
    return Image.fromarray((np.clip(img[::-1], 0, 1) * 255).astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)


# 顔の肌の UV：頭の周りの角度（前を広く取る）と高さ。前から投げた UV は頭の前と後ろが同じ所に重なり、nagi.js が顔の陰の
# しきい値の地図（位置から焼く）を描く時に後ろの頭の値で前の顔を塗りつぶしていた＝顔の陰が出なかった（3 周目に見つけた）
FU_P = 0.6; FY0, FY1 = 1.235, 1.525
def face_uv(V):
    az = np.arctan2(V[:, 0], V[:, 2] + 0.015) / np.pi
    return np.stack([0.5 + 0.5 * np.sign(az) * np.abs(az) ** FU_P, (V[:, 1] - FY0) / (FY1 - FY0)], 1)


def uv_to_xy(U, Vv):
    """絵の (u,v) → 顔の面の本当の (x,y)：その角度・高さで頭の場の 0 まで進む。"""
    t = 2 * U - 1; az = np.sign(t) * np.abs(t) ** (1 / FU_P) * np.pi; Y = FY0 + Vv * (FY1 - FY0)
    d = np.stack([np.sin(az), np.zeros_like(az), np.cos(az)], -1).reshape(-1, 3); c = np.stack([np.zeros_like(Y), Y, np.full_like(Y, -0.015)], -1).reshape(-1, 3)
    r = np.full(len(d), 0.11)
    for _ in range(30): r = r - headm.head_sdf(c + d * r[:, None]) * 0.9
    P = c + d * r[:, None]
    return P[:, 0].reshape(U.shape), Y


def face_skin_texture(S=512):
    """顔の肌：頭の周りの UV（face_uv）。絵の中身は本当の (x, y) で書く。頬の赤み・鼻の楔・鼻先の線。"""
    u = (np.arange(S) + 0.5) / S; v = (np.arange(S) + 0.5) / S
    U, Vv = np.meshgrid(u, v); X, Y = uv_to_xy(U, Vv)
    img = np.ones((S, S, 4)); img[..., :3] = np.array(SKIN)
    sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    for sx in (1, -1):
        d = np.sqrt(((X - sx * 0.038) / 0.021) ** 2 + ((Y - 1.358) / 0.0095) ** 2)
        b = sm(1.0, 0.0, d) ** 1.5 * 0.16                                   # 目の下の血色 16%（docs/94 §4.2。赤い楕円は照れの表情だけ）
        hatch = (np.sin((X * 0.9 - Y * 0.45) * 2 * np.pi / 0.0030) > 0.7) * sm(0.9, 0.4, d) * 0.10
        k = np.clip(b + hatch, 0, 0.26)[..., None]
        img[..., :3] = img[..., :3] * (1 - k) + np.array(BLUSH) * k
    # 鼻：線を描かず、凪の右（−x）の陰の楔一つと、鼻先の短い線一本（docs/94 §4.2）。楔は鼻筋の脇から鼻先へ細る三角
    SH = np.array(SKIN) * np.array([0.88, 0.80, 0.83])
    t = np.clip((1.378 - Y) / (1.378 - 1.3585), 0, 1); inside = (Y < 1.378) & (Y > 1.3585)
    xw = -0.0022 - 0.0058 * t; wedge = inside & (X < -0.0015) & (X > xw) & (X < -0.0015 - (1 - t) * 0.0)
    wa = (wedge * sm(0.0, 0.25, t) * sm(1.0, 0.85, t))[..., None] * 0.85
    img[..., :3] = img[..., :3] * (1 - wa) + SH * wa
    tip = (np.abs(Y - 1.3580) < 0.00045) & (np.abs(X + 0.0012) < 0.0026)
    img[tip, :3] = np.array(SKIN) * np.array([0.55, 0.40, 0.42])
    return Image.fromarray((img[::-1] * 255).astype(np.uint8), 'RGBA')


def grid_faces(R, C, off=0):
    F = []
    for i in range(R - 1):
        for j in range(C - 1):
            a = off + i * C + j; F.append([a, a + 1, a + C + 1, a + C])
    return F


# 部品の絵の置き場（512² の 1 枚：左上 256² 目、右上 256×64 眉、その下 256×128 口）
ATLAS = {'eye': (0, 0, 256, 256), 'brow': (256, 0, 256, 64), 'mouth': (256, 64, 256, 128)}
def parts_atlas():
    A = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
    A.paste(eye_texture(), (0, 0)); A.paste(brow_texture(), (256, 0)); A.paste(mouth_texture(), (256, 64))
    return A


def uv_of(key, R, C, flip=False):
    x, y, w, h = ATLAS[key]; uv = np.zeros((R * C, 2))
    for i in range(R):
        for j in range(C):
            uu = (x + (j / (C - 1)) * w) / 512; vv = 1 - (y + (1 - i / (R - 1)) * h) / 512   # 行 0＝絵の下
            uv[i * C + j] = (uu, vv)
    return uv


EXPR = {   # 表情の名 → (目の state, 眉の state, 口の state)。VRM 1.0 の名前
    'blink': ({'close': 1, 'arc': -0.0012}, {'up': -0.0008}, None),
    'blinkLeft': ('L', {'close': 1}), 'blinkRight': ('R', {'close': 1}),
    'happy': ({'close': 0.92, 'arc': 0.0042}, {'up': 0.0015, 'inner': 0.001}, {'smile': 0.0026, 'open': 0.0022, 'wide': 1.12}),
    # docs/94 §4.2 の表情を VRM の名へ：構え＝angry（瞼 28% 下げ・眉頭を下げ・口を結ぶ）、被弾＝sad（chars.js の hurt。目を閉じ歯を見せる）、残心＝relaxed（calm。瞼半分・口を緩める）
    'angry': ({'lid': 0.28, 'low_up': 0.15}, {'inner': -0.0035, 'up': -0.0004}, {'smile': -0.0008, 'wide': 0.88}),
    'sad': ({'close': 1, 'arc': -0.0022}, {'inner': 0.0035, 'up': -0.0006}, {'open': 0.0040, 'wide': 1.18, 'smile': -0.0010}),
    'relaxed': ({'lid': 0.5}, {'up': 0.0003}, {'smile': 0.0009, 'open': 0.0006}),
    'surprised': ({'lid': -0.12}, {'up': 0.0035}, {'open': 0.0045, 'wide': 0.75, 'round': 1}),
    'aa': (None, None, {'open': 0.0075, 'wide': 0.95}), 'ih': (None, None, {'open': 0.0028, 'wide': 1.15}), 'ou': (None, None, {'open': 0.0045, 'wide': 0.62, 'round': 1}),
    'ee': (None, None, {'open': 0.0032, 'wide': 1.2, 'smile': 0.0012}), 'oh': (None, None, {'open': 0.0065, 'wide': 0.75, 'round': 1}),
}


def make_face(HV, HF, T, arm):
    """顔の肌＋目・眉・口を 1 つの物に。戻り値 [物]。"""
    # 顔の肌：前からの UV
    uvH = face_uv(HV)
    parts = []   # (V, F, uv, 材質の番号, 状態ごとの関数)
    mats = [T.material('Face_00_SKIN', face_skin_texture()), T.material('EYE_00', parts_atlas())]
    # 部品の格子（中立）と、表情ごとの位置を作る関数
    gens = []
    for side in (1, -1):
        def ge(state, side=side):
            st = state[0] if isinstance(state, tuple) else state
            return eye_xy(st or {}, side).reshape(-1, 2)
        gens.append(('eye', side, len(ROWS), len(U_COLS), ge))
        gens.append(('brow', side, len(BROWS), len(BU), lambda st, side=side: brow_xy(st or {}, side).reshape(-1, 2)))
    gens.append(('mouth', 0, len(MROWS), len(MU), lambda st: mouth_xy(st or {}).reshape(-1, 2)))
    V = [HV]; F = [list(f) for f in HF]; UV = [uvH]; MI = [0] * len(HF); n0 = len(HV); spans = []
    for key, side, R, C, fn in gens:
        xy = fn({}); off = {'eye': 0.00055, 'brow': 0.0007, 'mouth': 0.0005}[key]
        P = onface(xy, off); uv = uv_of(key, R, C)
        if side < 0: uv = uv.copy()   # 右は同じ絵を鏡に（x を鏡にした格子なので、そのままの UV で鏡像になる）
        f = grid_faces(R, C, n0)
        if side < 0: f = [q[::-1] for q in f]
        V.append(P); UV.append(uv); F += f; MI += [1] * len(f); spans.append((key, side, n0, R * C, fn, off)); n0 += R * C
    V = np.concatenate(V); UV = np.concatenate(UV)
    ob = mesh_obj('Face', V, F, mats[0], arm, UV)
    ob.data.materials.append(mats[1])
    for p, m in zip(ob.data.polygons, MI): p.material_index = m
    # 頭の後ろの継ぎ目（u が 1→0 へ跨ぐ面）は、絵の右の端の細い帯へ寄せる。跨いだままだと面が絵の端から端まで伸び、
    # nagi.js の顔の陰の地図を焼く時に顔の上へ後ろ頭の値を横の帯で塗った（r4：鼻の高さで顔が上下に切れて陰った）
    uvd = ob.data.uv_layers['UVMap'].data
    for p, m in zip(ob.data.polygons, MI):
        if m: continue
        us = [uvd[l].uv[0] for l in p.loop_indices]
        if max(us) - min(us) > 0.5:
            for l in p.loop_indices:
                if uvd[l].uv[0] < 0.5: uvd[l].uv = (1.0, uvd[l].uv[1])
    # 重み：頭 1、首の付け根だけ首へ
    y = V[:, 1]; neckish = (np.hypot(V[:, 0], V[:, 2] + 0.015) < 0.05) & (y < 1.345) & (V[:, 2] < 0.035)
    wh = np.where(neckish, np.clip((y - 1.285) / 0.05, 0, 1), 1.0)
    set_weights(ob, {'head': wh, 'neck': 1 - wh}); normalize_limit(ob)
    # 表情
    ob.shape_key_add(name='Basis')
    for name, ex in EXPR.items():
        sk = ob.shape_key_add(name=name, from_mix=False); co = V.copy()
        for key, side, s0, cnt, fn, off in spans:
            if name in ('blinkLeft', 'blinkRight'):
                if key != 'eye' or (name == 'blinkLeft') != (side > 0): continue
                st = ex[1]
            else:
                st = ex[0] if key == 'eye' else ex[1] if key == 'brow' else ex[2]
            if st is None: continue
            co[s0:s0 + cnt] = onface(fn(st), off)
        sk.data.foreach_set('co', g2b(co).reshape(-1))
    return [ob]


def expressions(ext, objs):
    ob = objs[0]; E = ext.vrm1.expressions.preset
    for name in EXPR:
        e = getattr(E, {'blinkLeft': 'blink_left', 'blinkRight': 'blink_right'}.get(name, name))
        b = e.morph_target_binds.add(); b.node.mesh_object_name = ob.name; b.index = name; b.weight = 1.0
        if name in ('blink', 'blinkLeft', 'blinkRight'): pass
        elif name in ('aa', 'ih', 'ou', 'ee', 'oh'): pass
        else:
            e.override_blink = 'block' if name != 'relaxed' else 'blend'; e.override_mouth = 'blend'
