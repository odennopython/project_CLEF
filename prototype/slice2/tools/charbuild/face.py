# face.py：凪の顔（docs/95 §9）。頭の肌（head.build＝的の曲線の断面から組んだ網）＋目・眉・口の部品を 1 つの物に（材質 2 つ：Face_00_SKIN・EYE_00）。
#   目：肌の目の開きは穴（head.py の輪 0）。奥に白目の板（肌より 1.3mm 奥）と虹彩の板（0.65mm 奥、目の骨に重み＝視線を動かせる）。
#       上まぶたの太い線・二重の線・下まつ毛は「睫毛の板」（肌の 0.3mm 上の平らな格子。絵は eye_art.py の原画を目の平面へ投げる）。
#   瞬き・まぶたの上下：まぶたの場（eye_field）で、肌の目の環・睫毛の板を同じ動きで動かす。上の縁 → 閉じた線、下の縁 → 閉じた線。
#   眉：細い帯の板。口：短い線の格子（表情・口の形で格子を動かす）。鼻：肌の絵に小さな点（陰の楔は光の向きで変わるので、顔の陰の地図 js/face_th.js が描く）。
#   単位は cm（target.py と同じ）で組み、物へ入れる時に形の座標（m）へ。
import numpy as np
from PIL import Image
import bpy
from tex import mesh_obj, set_weights, normalize_limit
from mesh import g2b
import target as TG
import head as headm
import eye_art as EA

CM = TG.CM2M
SKIN = (0.875, 0.705, 0.625)     # 肌（顔・体で同じ。sRGB 0〜1）。見本 B の肌の絵を nagi.js が明るくした色 (223,179,158) と同じ段（5 の章）
BLUSH = (0.965, 0.50, 0.53)      # 目の下の血色（docs/94 §4.2 の #eaa59a を 4 周目に桃へ寄せた #f68087）を 34%。#eaa59a は肌との差が小さく、絵の上で見えなかった
LAYER_K = dict(eye_white=0.93, eye_lash=1.0, iris=0.7, brow=0.6)   # 原画の色 → 絵の色（ゲームの光で明るく見える分）

# ── 部品の絵の置き場（512² の 1 枚）──
ATLAS = {'lash': (0, 0, 256, 192), 'white': (0, 192, 256, 192), 'iris': (256, 192, 192, 192), 'brow': (256, 0, 256, 74), 'mouth': (256, 80, 256, 112)}


def bleed(a):
    """透明な画素の色を、いちばん近い不透明な画素の色で埋める（3 周目：透明の所が白のままで、ミップマップで瞳が藤色・睫毛が茶に薄まっていた）。"""
    from scipy import ndimage
    solid = a[..., 3] > 127
    if solid.all() or not solid.any(): return a
    idx = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    b = a.copy(); b[..., :3] = a[idx[0], idx[1], :3]; return b


def parts_atlas():
    L = EA.layers(); A = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
    for key, name in (('lash', 'eye_lash'), ('white', 'eye_white'), ('iris', 'iris'), ('brow', 'brow')):
        x, y, w, h = ATLAS[key]; im = Image.open(L[name]).convert('RGBA').resize((w, h), Image.LANCZOS)
        a = np.asarray(im).astype(float); a[..., :3] *= LAYER_K[name]
        if key == 'white': a[..., 3] = 255
        a = bleed(a)
        A.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), (x, y))
    x, y, w, h = ATLAS['mouth']; A.paste(mouth_texture(w, h), (x, y))
    return A


def uv_in(key, X, Y, frame):
    """平面の (X, Y)（cm）→ 置き場 key の UV。frame＝(x0, x1, y0, y1)。"""
    x, y, w, h = ATLAS[key]; x0, x1, y0, y1 = frame
    u = (x + (X - x0) / (x1 - x0) * w) / 512; v = 1 - (y + (y1 - Y) / (y1 - y0) * h) / 512
    return np.stack([u, v], -1)


def grid(x0, x1, y0, y1, nx, ny):
    X, Y = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny)); P = np.stack([X.ravel(), Y.ravel()], 1)
    F = [[i * nx + j, i * nx + j + 1, (i + 1) * nx + j + 1, (i + 1) * nx + j] for i in range(ny - 1) for j in range(nx - 1)]
    return P, F


# ── まぶたの場：中立の (x, y)（凪の左目、cm）→ 表情 st での (dx, dy) ──
_UP = TG.path(TG.EYE_UP, 200); _LO = TG.path(TG.EYE_LO, 200)
X_IN, X_OUT = _UP[0, 0], _UP[-1, 0]
def _uy(x): return np.interp(x, _UP[:, 0], _UP[:, 1])
def _ly(x): return np.interp(x, _LO[:, 0], _LO[:, 1])


def eye_field(P, st):
    """st：close（閉じる 0〜1）、lid（上まぶたを下ろす量。負で上げる）、low（下まぶたを上げる量）、arc（閉じた線の反り、+＝上へ凸）、mid（閉じる高さ＝下の縁から開きの何割）。"""
    P = np.asarray(P, float); x = np.clip(P[:, 0], X_IN, X_OUT); y = P[:, 1]
    Uy, Ly = _uy(x), _ly(x); u = (x - X_IN) / (X_OUT - X_IN)
    cl = st.get('close', 0.0); lid = st.get('lid', 0.0); low = st.get('low', 0.0); arc = st.get('arc', -0.06); mid = st.get('mid', 0.3)
    Cy = Ly + (Uy - Ly) * mid + arc * np.sin(np.pi * u)
    up_k = max(cl, lid) if lid >= 0 else lid
    du = (Cy - Uy) * up_k; dl = (Cy - Ly) * max(cl, low)
    fu = lambda d: 1 - np.clip((d - 0.32) / 0.6, 0, 1)
    fl = lambda d: 1 - np.clip(d / 0.6, 0, 1)
    s = np.clip((y - Ly) / np.maximum(Uy - Ly, 1e-3), 0, 1)
    dy = np.where(y >= Uy, du * fu(y - Uy), np.where(y <= Ly, dl * fl(Ly - y), dl * (1 - s) + du * s))
    # 5 周目：閉じる時は上の縁より上（太い睫毛の帯）を縁へ寄せて薄くする（4 周目の太い睫毛が、閉じると黒い塊になった）
    d = np.clip(y - Uy, 0, None); sq = -cl * 0.6 * np.minimum(d, 0.9) * (1 - np.clip((d - 0.9) / 0.45, 0, 1))
    dy = dy + np.where(y >= Uy, sq, 0.0)
    xo = P[:, 0]; hk = np.clip(1 - (X_IN - xo) / 0.5, 0, 1) * np.clip(1 - (xo - X_OUT) / 0.9, 0, 1)   # 目頭・目尻の外で消す
    return np.stack([np.zeros_like(dy), dy * hk], 1)


def brow_field(P, st):
    P = np.asarray(P, float); a, c = EA.BROW['inner'][0], EA.BROW['tail'][0]; u = np.clip((P[:, 0] - a) / (c - a), 0, 1)
    dy = st.get('up', 0.0) + st.get('inner', 0.0) * (1 - u) ** 1.5 + st.get('tail', 0.0) * u ** 1.5; dx = st.get('pinch', 0.0) * (1 - u) ** 2
    return np.stack([dx, dy], 1)


# ── 口：短い線（幅 2.0cm）の格子。行＝(上の線の 2 行, 中 5 行, 下の線 2 行) ──
MOUTH = dict(c=(0.0, TG.Y_MOUTH), half=1.0, col_line=(0.30, 0.13, 0.15), col_in=(0.42, 0.12, 0.14), teeth=(0.97, 0.96, 0.94), tongue=(0.84, 0.44, 0.44))
MU = np.linspace(0, 1, 11); MROWS = [('top', 1.0), ('top', 0.0), ('in', 0.0), ('in', 0.25), ('in', 0.5), ('in', 0.75), ('in', 1.0), ('bot', 0.0), ('bot', 1.0)]
def mouth_xy(st):
    """st：open（開き cm）、wide（横の倍率）、smile（口角を上げる cm）、round（丸さ 0〜1）。"""
    cx, cy = MOUTH['c']; hw = MOUTH['half'] * st.get('wide', 1.0); op = st.get('open', 0); sml = st.get('smile', 0.05); rnd = st.get('round', 0)
    out = np.zeros((len(MROWS), len(MU), 2))
    for j, u in enumerate(MU):
        t = u * 2 - 1; x = cx + t * hw
        mid = cy + sml * t * t - 0.04 * (1 - t * t)
        prof = (1 - t * t) ** (0.5 + 0.6 * rnd)
        top = mid + op * 0.22 * prof; bot = mid - op * prof
        lw = 0.040 * (1 - 0.75 * abs(t) ** 2) + 0.010
        for i, (kind, k) in enumerate(MROWS):
            y = top + lw * k if kind == 'top' else bot - lw * 0.55 * k if kind == 'bot' else top + (bot - top) * k
            out[i, j] = (x, y)
    return out.reshape(-1, 2)


def mouth_texture(W=256, H=112):
    ss = 3; w, h = W * ss, H * ss; u = (np.arange(w) + 0.5) / w; v = (np.arange(h) + 0.5) / h
    U, Vv = np.meshgrid(u, v); r = Vv * (len(MROWS) - 1)
    sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    img = np.zeros((h, w, 4)); M = MOUTH; t = U * 2 - 1
    line = (r <= 1.0) | (r >= 7.0)
    lineA = np.where(r <= 1.0, sm(0.0, 0.3, r), 0.0) * sm(1.0, 0.7, np.abs(t))   # 下唇の線は描かない（口は一本の線）
    inner = (r > 1.0) & (r < 7.0); kk = (r - 2) / 4
    ic = np.array(M['col_in'])[None, None] * np.ones((h, w, 1))
    teeth = sm(0.3, 0.12, kk) * sm(0.85, 0.6, np.abs(t)); ic = ic * (1 - teeth[..., None]) + np.array(M['teeth'])[None, None] * teeth[..., None]
    tongue = sm(0.55, 0.85, kk) * sm(0.7, 0.4, np.abs(t)); ic = ic * (1 - tongue[..., None]) + np.array(M['tongue'])[None, None] * tongue[..., None]
    img[..., :3] = np.where(line[..., None], np.array(M['col_line'])[None, None], ic)
    img[..., 3] = np.where(line, lineA, np.where(inner, sm(1.0, 0.94, np.abs(t)), 0))
    return Image.fromarray((np.clip(img[::-1], 0, 1) * 255).astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)


# ── 肌の絵：UV の三角形を塗り、画素ごとの本当の位置で絵の中身を決める ──
def raster_uv(UV, Vcm, F, S):
    """UV の上の各画素に写る面の位置（cm）。戻り値 (S,S,3) と覆いの (S,S)。"""
    P = np.full((S, S, 3), np.nan)
    tris = [(f[0], f[k], f[k + 1]) for f in F for k in range(1, len(f) - 1)]
    for a, b, c in tris:
        q = UV[[a, b, c]] * S; q[:, 1] = S - q[:, 1]
        x0, y0 = np.floor(q.min(0)).astype(int); x1, y1 = np.ceil(q.max(0)).astype(int)
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, S - 1), min(y1, S - 1)
        if x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(d) < 1e-12: continue
        wa = ((q[1, 1] - q[2, 1]) * (X - q[2, 0]) + (q[2, 0] - q[1, 0]) * (Y - q[2, 1])) / d
        wb = ((q[2, 1] - q[0, 1]) * (X - q[2, 0]) + (q[0, 0] - q[2, 0]) * (Y - q[2, 1])) / d; wc = 1 - wa - wb
        m = (wa > -0.02) & (wb > -0.02) & (wc > -0.02)
        pos = wa[..., None] * Vcm[a] + wb[..., None] * Vcm[b] + wc[..., None] * Vcm[c]
        sub = P[y0:y1 + 1, x0:x1 + 1]; sub[m] = pos[m]
    cov = ~np.isnan(P[..., 0])
    from scipy import ndimage
    ii = ndimage.distance_transform_edt(~cov, return_distances=False, return_indices=True); P = P[tuple(ii)]   # 縁の外へ広げる（にじみ止め）
    return P, cov


def face_skin_texture(H, S=512):
    P, cov = raster_uv(H['UV'], H['Vcm'], H['F'], S); X, Y, Z = P[..., 0], P[..., 1], P[..., 2]
    sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    img = np.ones((S, S, 4)); img[..., :3] = np.array(SKIN)
    front = sm(1.0, 3.0, Z)
    for sx in (1, -1):   # 目の下の血色 16%（横長の楕円、縁はぼかす）
        d = np.sqrt(((X - sx * 3.95) / 2.0) ** 2 + ((Y - 142.85) / 0.85) ** 2)
        k = (sm(1.0, 0.0, d) ** 1.1 * 0.34 * front)[..., None]
        img[..., :3] = img[..., :3] * (1 - k) + np.array(BLUSH) * k
    # 鼻：鼻先の下の小さな点（短い線。陰の楔は顔の陰の地図に任せる）
    # 4 周目：鼻の下の短い線（幅 0.5・太さ 0.07cm、光の側へ少し寄る）と、口の位置の淡い線（口の部品の線の下敷き。開いた口は部品が覆う）
    xs = (X + 0.1) / 0.36; tip = sm(1.0, 0.5, np.abs(xs)) * np.exp(-((Y - (TG.Y_NOSE - 0.3) - 0.05 * xs) / 0.06) ** 2) * front
    k = np.clip(tip * 0.95, 0, 0.9)[..., None]; img[..., :3] = img[..., :3] * (1 - k) + (np.array(SKIN) * np.array([0.5, 0.34, 0.36])) * k
    xm = X / 0.85; ml = sm(1.0, 0.6, np.abs(xm)) * np.exp(-((Y - TG.Y_MOUTH - 0.05 * xm ** 2) / 0.05) ** 2) * front
    k = np.clip(ml * 0.45, 0, 0.45)[..., None]; img[..., :3] = img[..., :3] * (1 - k) + (np.array(SKIN) * np.array([0.62, 0.4, 0.42])) * k
    # 目の環のすぐ外にごく淡い赤み（目のまわりが白く抜けない）
    for sx in (1, -1):
        d = np.sqrt(((X - sx * 3.6) / 2.5) ** 2 + ((Y - 145.3) / 1.3) ** 2)
        k = (sm(1.05, 0.75, d) * 0.07 * front)[..., None]; img[..., :3] = img[..., :3] * (1 - k) + np.array(BLUSH) * k
    # 4 周目：raster_uv は既に行 0＝v=1（絵の上）。前は [::-1] でもう一度返していて、頬の赤み・鼻の線が顔の上下逆の所（髪の下）へ載り見えなかった
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8), 'RGBA')


# ── 表情（VRM 1.0 の名）→ (目, 眉, 口) の state ──
EXPR = {
    'blink': ({'close': 1}, {'up': -0.06}, None),
    'blinkLeft': ('L', {'close': 1}), 'blinkRight': ('R', {'close': 1}),
    'happy': ({'close': 1, 'mid': 0.55, 'arc': 0.22}, {'up': 0.1, 'inner': 0.06}, {'smile': 0.22, 'open': 0.16, 'wide': 1.1}),
    # docs/94 §4.2：構え＝angry（まぶた 28% 下げ・眉頭を下げる・口を結ぶ）、被弾＝sad（目を閉じ歯を見せる）、残心＝relaxed（まぶた半分・口を緩める）
    'angry': ({'lid': 0.28, 'low': 0.12}, {'inner': -0.62, 'up': -0.02, 'pinch': -0.2, 'tail': 0.14}, {'smile': -0.06, 'wide': 0.85}),   # 5 周目：眉頭を倍下げ、寄せ、眉尻を上げる（動きが小さく怒りが読めなかった）
    'sad': ({'close': 1, 'mid': 0.4, 'arc': -0.16}, {'inner': 0.28, 'up': -0.05}, {'open': 0.36, 'wide': 1.12, 'smile': -0.08}),
    'relaxed': ({'lid': 0.5, 'low': 0.06}, {'up': 0.02}, {'smile': 0.08, 'open': 0.05}),
    'surprised': ({'lid': -0.16}, {'up': 0.3}, {'open': 0.42, 'wide': 0.72, 'round': 1}),
    'aa': (None, None, {'open': 0.7, 'wide': 0.95}), 'ih': (None, None, {'open': 0.26, 'wide': 1.12}), 'ou': (None, None, {'open': 0.42, 'wide': 0.6, 'round': 1}),
    'ee': (None, None, {'open': 0.3, 'wide': 1.18, 'smile': 0.11}), 'oh': (None, None, {'open': 0.6, 'wide': 0.72, 'round': 1}),
}


def proxy_normals(V):
    """陰を一枚のきれいな形にする代理の法線（GGXrd の転写）：頭を包む楕円体の法線。"""
    c = np.array([0.0, 146.0, -0.8]); r = np.array([7.7, 11.2, 9.6])
    n = (V - c) / r ** 2; return n / np.linalg.norm(n, axis=1, keepdims=True)


def make_face(H, T, arm):
    """顔の肌＋目・眉・口を 1 つの物に。戻り値 [物]。H＝head.build()。"""
    mats = [T.material('Face_00_SKIN', face_skin_texture(H)), T.material('EYE_00', parts_atlas())]
    zon = headm.z_on
    V = [H['Vcm']]; F = [list(f) for f in H['F']]; UV = [H['UV']]; MI = [0] * len(F); n0 = len(H['Vcm'])
    spans = []   # (種類, 側, 始め, 数, 中立の xy（凪の左の向き）, 浮かせる量)
    def add(kind, side, P2, Fq, uv, off, mi=1):
        nonlocal n0
        P = P2 * np.array([side, 1]); z = zon(P[:, 0], P[:, 1]) + off
        V.append(np.stack([P[:, 0], P[:, 1], z], 1)); UV.append(uv)
        F.extend([[n0 + k for k in (q[::-1] if side < 0 else q)] for q in Fq]); MI.extend([mi] * len(Fq))
        spans.append((kind, side, n0, len(P2), P2, off)); n0 += len(P2)
    fr = EA.EYE_FR
    for side in (1, -1):
        P, Fq = grid(1.35, 5.65, 144.0, 146.7, 9, 6); add('white', side, P, Fq, uv_in('white', P[:, 0], P[:, 1], fr), -0.13)
        cx, cy = EA.IRIS_C; R = EA.IRIS_FR
        P, Fq = grid(cx - R, cx + R, cy - R, cy + R, 6, 6)
        Pm = P.copy(); Pm[:, 0] = cx + (P[:, 0] - cx) * side   # 虹彩の絵は鏡にしない（光は両目とも同じ側）
        add('iris', side, P, Fq, uv_in('iris', Pm[:, 0] - cx, Pm[:, 1] - cy, (-R, R, -R, R)), -0.065)
        P, Fq = grid(fr[0] + 0.25, fr[1], fr[2] + 0.1, fr[3] - 0.05, 18, 13); add('lash', side, P, Fq, uv_in('lash', P[:, 0], P[:, 1], fr), 0.16)   # 3 周目：0.03 では目のくぼみ（凹）で肌の網の弦が前へ出て、睫毛が肌と奥行きを争った
        bf = EA.BROW_FR; P, Fq = grid(bf[0] + 0.3, bf[1] - 0.3, bf[2], bf[3], 10, 3); add('brow', side, P, Fq, uv_in('brow', P[:, 0], P[:, 1], bf), 0.1)
    P = mouth_xy({}); R_, C_ = len(MROWS), len(MU)
    Fq = [[i * C_ + j, i * C_ + j + 1, (i + 1) * C_ + j + 1, (i + 1) * C_ + j][::-1] for i in range(R_ - 1) for j in range(C_ - 1)]
    x, y, w, h = ATLAS['mouth']; uv = np.array([((x + j / (C_ - 1) * w) / 512, 1 - (y + i / (R_ - 1) * h) / 512) for i in range(R_) for j in range(C_)])
    add('mouth', 1, P, Fq, uv, 0.08)
    Vc = np.concatenate(V); UVc = np.concatenate(UV)
    ob = mesh_obj('Face', Vc * CM, F, mats[0], arm, UVc)
    ob.data.materials.append(mats[1])
    for p, m in zip(ob.data.polygons, MI): p.material_index = m
    # 法線：肌は代理（楕円体）を混ぜる。顔の前で 0.75、横・後ろで 0（髪の下）。部品は肌の法線に揃える（陰が肌と同じになる）
    nskin = len(H['Vcm']); Vs = H['Vcm']; me = ob.data
    vn = np.array([v.normal[:] for v in me.vertices])
    pn = g2b(proxy_normals(Vs)); pn /= np.linalg.norm(pn, axis=1, keepdims=True)
    k = (np.clip((Vs[:, 2] - 1.0) / 3.0, 0, 1) * 0.75 * np.clip((Vs[:, 1] - 135.4) / 1.2, 0, 1))[:, None]
    nn = vn.copy(); nn[:nskin] = vn[:nskin] * (1 - k) + pn * k
    pp = g2b(proxy_normals(Vc[nskin:])); nn[nskin:] = pp * 0.75 + np.array([0, -1, 0]) * 0.25   # 部品：前向き（Blender の −y）寄りの代理
    nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    try:
        me.normals_split_custom_set_from_vertices([tuple(n) for n in nn])
    except Exception as e:
        print('[face] custom normals failed', e)
    W = {'head': np.ones(len(Vc)), 'leftEye': np.zeros(len(Vc)), 'rightEye': np.zeros(len(Vc))}
    for kind, side, s0, cnt, P2, off in spans:
        if kind == 'iris': W['head'][s0:s0 + cnt] = 0; W['leftEye' if side > 0 else 'rightEye'][s0:s0 + cnt] = 1
    set_weights(ob, W); normalize_limit(ob)
    ob.shape_key_add(name='Basis')
    rings = H['rings']
    for name, ex in EXPR.items():
        sk = ob.shape_key_add(name=name, from_mix=False); co = Vc.copy()
        def eye_state(side):
            if name in ('blinkLeft', 'blinkRight'): return ex[1] if (name == 'blinkLeft') == (side > 0) else None
            return ex[0]
        single = name in ('blinkLeft', 'blinkRight')
        for si, side in enumerate((1, -1)):
            st = eye_state(side)
            if not st: continue
            idx = np.concatenate([np.array(r) for r in rings[si]])
            P2 = Vc[idx, :2] * np.array([side, 1]); Pn = (P2 + eye_field(P2, st)) * np.array([side, 1])
            co[idx, 0], co[idx, 1] = Pn[:, 0], Pn[:, 1]; co[idx, 2] = zon(Pn[:, 0], Pn[:, 1])
        for kind, side, s0, cnt, P2, off in spans:
            if kind == 'lash':
                st = eye_state(side)
                if not st: continue
                Pn = (P2 + eye_field(P2, st)) * np.array([side, 1])
            elif kind == 'brow':
                st = None if single else ex[1]
                if not st: continue
                Pn = (P2 + brow_field(P2, st)) * np.array([side, 1])
            elif kind == 'mouth':
                st = None if single else ex[2]
                if not st: continue
                Pn = mouth_xy(st)
            else: continue
            co[s0:s0 + cnt] = np.stack([Pn[:, 0], Pn[:, 1], zon(Pn[:, 0], Pn[:, 1]) + off], 1)
        sk.data.foreach_set('co', g2b(co * CM).reshape(-1))
    return [ob]


def eye_bone_pos(side=1):
    """目の骨：虹彩の中心の 1.5cm 奥（形の座標 m）。"""
    cx, cy = EA.IRIS_C; z = headm.z_on(np.array([cx]), np.array([cy]))[0] - 1.5
    return (side * cx * CM, cy * CM, z * CM)


def expressions(ext, objs):
    ob = objs[0]; E = ext.vrm1.expressions.preset
    for name in EXPR:
        e = getattr(E, {'blinkLeft': 'blink_left', 'blinkRight': 'blink_right'}.get(name, name))
        b = e.morph_target_binds.add(); b.node.mesh_object_name = ob.name; b.index = name; b.weight = 1.0
        if name in ('blink', 'blinkLeft', 'blinkRight', 'aa', 'ih', 'ou', 'ee', 'oh'): continue
        e.override_blink = 'block' if name != 'relaxed' else 'blend'; e.override_mouth = 'blend'
