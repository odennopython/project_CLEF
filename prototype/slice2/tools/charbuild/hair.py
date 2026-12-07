# hair.py：髪＝厚みのある束（板ではない）。束ごとに「根（頭皮の上の角度）→ 先」の芯の曲線を引き、頭の距離の場で頭にめり込まないよう外へ押し出し、
# 輪切り（外が膨らみ内が平らなレンズ形、左右の縁は薄い）を芯に沿って並べる。幅は頭の面に沿う向き（瓦のように重なる）。
# 束の下に頭皮の殻（暗い髪の色）を敷いて、束の隙間を「奥」に見せる。揺れ物（VRM の spring bone）は横の房・ポニーテール・前髪の一部に。
import uuid
import numpy as np
from PIL import Image
import bpy
import head as headm
from sdf import grad, project, smax, mc
from tex import mesh_obj, set_weights, normalize_limit
from mesh import SCALE

HC = np.array([0.0, 1.418, -0.015])   # 頭の中心（頭蓋の楕円体）
D = np.pi / 180
STYLE = dict(   # docs/94 §4.3：基調 #2a2d4a、陰 #1c1d33、くぼみ #15162a、光 #5a6390（黒にしない）
    col_root=(0.110, 0.114, 0.200), col_mid=(0.165, 0.176, 0.290), col_tip=(0.200, 0.212, 0.340), col_cap=(0.082, 0.086, 0.165), col_hi=(0.353, 0.388, 0.565),
    tie=np.array([0.0, 1.456, -0.100]),
    k=0.68,   # 絵の色＝設計の色 × 0.68（cloth.TEX_K と同じ理由）   # 結び 152.4〜154.6cm（形の座標＝÷1.054）
)


VOL = 0.0042   # 5 周目：髪の全体を頭の面から 4.4mm 外へ（頭の輪郭を約 6% 大きく。統括の指示「横と後ろが薄い」）


def hsdf(p):
    return headm.head_sdf(np.atleast_2d(p)) - VOL


def scalp(az, el, off=0.0):
    """角度（az：正面 0・左（+x）が正、el：上が正）→ 頭の面の点（off だけ外）と外向きの法線。"""
    d = np.array([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)])
    p = HC + d * 0.2
    for _ in range(40):
        p = p - d * hsdf(p)[0] * 0.9
    n = grad(hsdf, p[None])[0]; n /= np.linalg.norm(n)
    return p + n * off, n


def bez(P, t):
    P = np.asarray(P, float); t = np.asarray(t)[:, None]
    return (1 - t) ** 3 * P[0] + 3 * (1 - t) ** 2 * t * P[1] + 3 * (1 - t) * t * t * P[2] + t ** 3 * P[3]


def push_out(C, margin):
    """芯の点を、頭の面から margin（点ごと）以上外へ。"""
    C = C.copy(); margin = np.broadcast_to(margin, (len(C),))
    for _ in range(8):
        d = hsdf(C) - margin; m = d < 0
        if not m.any(): break
        g = grad(hsdf, C[m]); g /= np.linalg.norm(g, axis=1, keepdims=True)
        C[m] -= d[m, None] * g
    return C


def smooth_curve(C, it=2):
    for _ in range(it):
        C[1:-1] = C[1:-1] * 0.5 + (C[:-2] + C[2:]) * 0.25
    return C


class Clump:
    def __init__(self, root, tip, width, thick, mid=None, n=10, hook=0.0, taper=1.4, lift=0.006, layer=0.0, bone=None, inset=0.006, wprof=None, bulge=1.0, inner=False):
        """root：(az, el)。tip：先の点。mid：途中で通る点（None なら根の法線の向きへ膨らむ弧）。width・thick：根の幅と厚み（m）。
        hook：先の横への曲がり（幅の向き）。layer：重なりの高さ（頭からの余白に足す）。bone：揺れ物の鎖の名前（None＝頭に固定）。"""
        self.__dict__.update({k: v for k, v in locals().items() if k != 'self'})


def core(c):
    p0, n0 = scalp(*c.root, off=-c.inset)
    tip = np.asarray(c.tip, float)
    if c.mid is not None:
        m = np.asarray(c.mid, float); P = [p0, p0 + n0 * c.lift + (m - p0) * 0.6, m + (tip - p0) * 0.15, tip]
    else:
        P = [p0, p0 + n0 * (0.02 + c.lift) + (tip - p0) * 0.2, tip + (p0 + n0 * 0.03 - tip) * 0.4 * c.bulge, tip]
    t = np.linspace(0, 1, c.n + 1)
    C = bez(P, t)
    margin = 0.0045 + c.thick * 0.5 + c.layer * np.clip(t * 4, 0, 1)
    margin = np.where(t < 0.06, -0.01, margin)
    C = push_out(C, margin); C = smooth_curve(C, 3); C = push_out(C, margin)
    return C, t


def clump_mesh(c, NS=6):
    C, t = core(c)
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    N = grad(hsdf, C); N /= np.linalg.norm(N, axis=1, keepdims=True)
    N = N - T * np.einsum('ij,ij->i', N, T)[:, None]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    B = np.cross(T, N)
    wp = c.wprof or (lambda u: (1 - 0.93 * (np.clip((u - 0.45) / 0.55, 0, 1) ** c.taper)) * (0.85 + 0.15 * np.sin(np.pi * min(1, u * 1.6))))
    ring = [(-1.0, 0.0), (-0.5, 1.0), (0.5, 1.0), (1.0, 0.0), (0.5, -0.6), (-0.5, -0.6)]
    V = []; UV = []
    for i, u in enumerate(t):
        w = max(c.width * wp(u) * 0.5, 0.0008); th = max(c.thick * (1 - 0.8 * u ** 1.3) * 0.5, 0.0006)
        ctr = C[i] + B[i] * c.hook * u ** 2.5
        for k, (a, b) in enumerate(ring):
            V.append(ctr + B[i] * a * w + N[i] * b * th); UV.append((k / NS, u * 0.98))
    V = np.array(V); R = len(t); F = []
    for i in range(R - 1):
        for k in range(NS):
            a = i * NS + k; b = i * NS + (k + 1) % NS; F.append([a, b, b + NS, a + NS])
    tipp = C[-1] + B[-1] * c.hook + T[-1] * 0.0015   # 先は丸く閉じる（尖らせない）
    V = np.vstack([V, tipp[None]]); UV.append((0.5, 1.0)); ti = len(V) - 1
    for k in range(NS):
        a = (R - 1) * NS + k; b = (R - 1) * NS + (k + 1) % NS; F.append([a, b, ti])
    # 根も閉じる（頭の中なので見えないが、輪郭線の殻が開かないように）
    V = np.vstack([V, C[:1]]); UV.append((0.5, 0.0)); ri = len(V) - 1
    for k in range(NS): F.append([(k + 1) % NS, k, ri])
    return V, F, np.array(UV), C, t


def hair_texture(W=64, H=256):
    """v＝根(0)→先(1)。根は暗く先は明るく、細い筋。u は輪切りの周り（外側 u≈0.25 に艶の帯）。"""
    S = STYLE; v = (np.arange(H) + 0.5) / H; u = (np.arange(W) + 0.5) / W
    U, Vv = np.meshgrid(u, v)
    c0, c1, c2 = (np.array(S[k]) * S['k'] for k in ('col_root', 'col_mid', 'col_tip'))
    k1 = np.clip(Vv / 0.3, 0, 1)[..., None]; k2 = (np.clip((Vv - 0.3) / 0.7, 0, 1) ** 1.2)[..., None]
    col = c0 * (1 - k1) + c1 * k1; col = col * (1 - k2) + c2 * k2
    # 房ごとに切れた短い光（外側の面、根から 22〜38%）。一本の輪にしない（光の輪はシェーダーも足す）
    outer = np.clip(1 - np.abs(U - 0.25) / 0.15, 0, 1)
    band = np.clip(1 - np.abs(Vv - 0.30) / 0.08, 0, 1) ** 0.7 * outer
    col = col * (1 - band[..., None] * 0.7) + np.array(S['col_hi']) * S['k'] * band[..., None] * 0.7
    col[(U > 0.86) & (U < 0.92)] = np.array(S['col_cap']) * S['k'] * 1.15   # 奥の層の房（くぼみの色）
    col[(U > 0.92) & (Vv < 0.04)] = (0.93, 0.90, 0.84)   # 元結の生成り（tie_ring の UV）
    img = np.ones((H, W, 4)); img[..., :3] = np.clip(col, 0, 1)
    return Image.fromarray((img[::-1] * 255).astype(np.uint8), 'RGBA')


def layout():
    """docs/94 §4.3：前髪 9 房（分け目は凪の左 x=+1.4cm、房は凪の右＝−x へ流れ、眉の上で止まる）、耳の前の横の房 2（凪の左が 1.2cm 長い）、
    横と後ろは高い位置の結び目へ引く。"""
    L = []
    # 前髪は 4 周目から一枚の殻（bang_shell）。房の列は額の上に隙間の暗さが並び、切り紙に見えた
    # 顔の横の房（耳の前、顎まで。凪の左＝+x が 1.2cm 長い）。先は少し −x（風下ではなく流れの向き）へ
    for sx in (1, -1):
        # 6 周目（統括「横顔で一枚の大きな板に見える」）：下の縁を長さの違う 4 本に割り、前ほど厚く後ろほど薄く（厚み 2.2→1.5cm の段）
        for j, (ty, tz, w, ex, th) in enumerate([(1.262 - (0.011 if sx > 0 else 0), 0.032, 0.058, 0.066, 0.022), (1.286 - (0.011 if sx > 0 else 0), 0.010, 0.054, 0.078, 0.019),
                                                 (1.302, -0.012, 0.05, 0.084, 0.017), (1.320, -0.030, 0.046, 0.088, 0.015)]):
            tip = np.array([sx * ex, ty, tz]); root = (sx * (50 + j * 11) * D, 48 * D)
            L.append(Clump(root, tip, w, th, mid=(sx * (ex + 0.006), 1.39, tz + 0.012), n=10, hook=-0.004, lift=0.003, layer=0.0018 * j,
                           bone='Side%s%d' % ('L' if sx > 0 else 'R', j) if j < 2 else None))
        # 5 周目：耳を覆う房（耳の上から下へ、顎の線の高さまで）。横顔で頭の後ろが薄かった
        for j, (az, tz) in enumerate([(92, -0.012), (106, -0.036), (120, -0.06)]):
            tip = np.array([sx * (0.08 - 0.004 * j), 1.326 + 0.011 * j, tz])   # 6 周目：耳の房も長さを違える
            L.append(Clump((sx * az * D, 40 * D), tip, 0.062, 0.019, mid=(sx * (0.086 - 0.004 * j), 1.372, tz + 0.004), n=6, hook=-0.003, lift=0.004, layer=0.003 + 0.0015 * j))
    # 頭を覆う：生え際の周りから結び目へ
    Tie = STYLE['tie']
    for k in range(14):
        az = (64 + k * 18) * D
        if az > np.pi: az -= 2 * np.pi
        el = 6 * D if abs(az) < 112 * D else -16 * D
        L.append(Clump((az, el), Tie + np.array([np.sin(az) * 0.008, -0.002, 0.008]), 0.056, 0.011, n=8, taper=2.5, lift=0.0, layer=0.0012 * (k % 3), inset=0.003,
                       wprof=lambda u: 1.0 - 0.6 * u, bulge=0.4))
    for a in (-34, -14, 8, 28):
        L.append(Clump((a * D, 70 * D), Tie + np.array([a * 0.0003, 0.006, 0.008]), 0.06, 0.011, n=8, taper=2.5, layer=0.0035, wprof=lambda u: 1.0 - 0.55 * u, bulge=0.3))
    return L


def scalp_v(az, el, off):
    """scalp の配列版：角度の配列 → 頭の面の点（off だけ外。off も配列でよい）。"""
    az = np.asarray(az, float); el = np.asarray(el, float); off = np.broadcast_to(np.asarray(off, float), az.shape)
    d = np.stack([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)], -1).reshape(-1, 3)
    p = HC + d * 0.2
    for _ in range(40):
        p = p - d * hsdf(p)[:, None] * 0.9
    n = grad(hsdf, p); n /= np.linalg.norm(n, axis=1, keepdims=True)
    return (p + n * off.reshape(-1, 1)).reshape(az.shape + (3,))


# 前髪の殻（4 周目、統括の指示）：生え際（頭頂の房の下）から眉まで一枚で覆い、下の縁だけを割る。
#   束の幅（度、凪の左 +x → 右 −x）、先の高さ（cm）、束の間の切れ込みの高さ（cm）、先の形（p：大きいほど先が平ら＝重い前髪）。
# 5 周目（統括「三角の歯の列は安い」）：重い前髪へ。先は眉の高さ（148.0〜148.35）でほぼ揃え、割れは前髪の長さ（約 4.4cm）の 1/4 以内。
#   細い束を 2 本（幅 6°、先は尖る）入れ、その両脇の細く深い切れ込みから額が少しのぞく。外の 2 本はこめかみで目の横まで下りる。
BANG = dict(widths=[10, 13, 6, 15, 12, 16, 6, 14, 12, 10],
            tips=[146.8, 148.2, 147.95, 148.3, 148.15, 148.35, 148.0, 148.2, 148.3, 146.4],
            notches=[148.85, 149.35, 149.35, 148.95, 148.9, 149.4, 149.4, 148.9, 148.85],
            p=[3.2, 4.0, 1.0, 4.4, 3.6, 4.4, 1.0, 4.0, 3.6, 3.2],   # 5 周目の 2 回目：先をさらに平らに（丸い波＝レースの縁に見えた）
            el0=74.0, lean=[0.6, 0.58, 0.55, 0.6, 0.55, 0.62, 0.55, 0.58, 0.55, 0.5], split={}, NS=4, NU=7)


def bang_edge_cm(az_deg):
    """前髪の下の縁の高さ（cm）を、角度ごとに（束の先は尖り、切れ込みは鋭い）。"""
    B = BANG; w = np.array(B['widths'], float); a0 = w.sum() / 2; edges = a0 - np.concatenate([[0], np.cumsum(w)])
    out = np.zeros_like(az_deg, dtype=float)
    for i in range(len(w)):
        hi, lo = edges[i], edges[i + 1]; m = (az_deg <= hi + 1e-9) & (az_deg >= lo - 1e-9)
        sp = (hi - az_deg[m]) / (hi - lo); c = B['lean'][i]
        nl = B['notches'][i - 1] if i > 0 else B['tips'][i] + 1.0; nr = B['notches'][i] if i < len(w) - 1 else B['tips'][i] + 1.0
        r = np.where(sp < c, (c - sp) / c, (sp - c) / (1 - c)); n = np.where(sp < c, nl, nr)
        out[m] = B['tips'][i] + (n - B['tips'][i]) * r ** B['p'][i]   # p が大きいと先は平らで、切れ込みは細い V（重い前髪）。細い束は p=1 で尖る
        if i in B['split']:   # 幅の広い束は、先の手前で小さく割れる（深さ cm）
            q, dep = B['split'][i]; out[m] += dep * np.clip(1 - np.abs(sp - q) / 0.09, 0, 1) ** 1.3
    return out


def bang_shell():
    B = BANG; w = np.array(B['widths'], float); a0 = w.sum() / 2; edges = a0 - np.concatenate([[0], np.cumsum(w)])
    cols = []
    for i in range(len(w)):
        ss = sorted(set(np.round(np.r_[np.linspace(0, 1, B['NS'] + 1), B['lean'][i], [B['split'][i][0]] if i in B['split'] else []], 4)))
        if i > 0: ss = ss[1:]
        cols += [edges[i] - (edges[i] - edges[i + 1]) * x for x in ss]
    azd = np.array(cols); NA = len(azd); NU = B['NU']
    y_edge = bang_edge_cm(azd) / 100.0 / SCALE
    az = azd * D; el0 = B['el0'] * D
    u = np.linspace(0, 1, NU + 1)
    off_o = lambda uu: -0.002 + 0.0085 * np.clip(uu / 0.25, 0, 1) ** 0.7 * (1 - 0.35 * uu)   # 根は頭頂の房の下に埋め、前で 5〜8mm 浮かせる
    th = lambda uu: 0.0045 * (1 - uu) + 0.0032 * uu
    # 列ごとに、下の縁の高さに届く仰角を二分で探す
    lo = np.full(NA, -40 * D); hi = np.full(NA, el0)
    for _ in range(26):
        mid = (lo + hi) / 2; y = scalp_v(az, mid, off_o(1.0))[:, 1]
        hi = np.where(y < y_edge, hi, mid); lo = np.where(y < y_edge, mid, lo)
    el1 = (lo + hi) / 2
    A, U = np.meshgrid(az, u, indexing='ij'); E = el0 + (el1[:, None] - el0) * U ** 0.9
    O = scalp_v(A, E, off_o(U)); I = scalp_v(A, E, off_o(U) - th(U))
    # 列ごとの輪（外の面を根→先、内の面を先→根）。輪どうしを四角で結び、両端は扇で閉じる
    R = np.concatenate([O, I[:, ::-1]], 1); L = R.shape[1]
    uvo = np.stack([np.full(NU + 1, 0.25), u * 0.98], 1); uvi = np.stack([np.full(NU + 1, 0.89), u[::-1] * 0.98], 1); uvr = np.concatenate([uvo, uvi])
    V = R.reshape(-1, 3); UV = np.tile(uvr, (NA, 1)); F = []
    for j in range(NA - 1):
        for k in range(L):
            a = j * L + k; b = j * L + (k + 1) % L; F.append([a, b, b + L, a + L])
    for j, flip in ((0, False), (NA - 1, True)):
        c = R[j].mean(0); V = np.vstack([V, c]); UV = np.vstack([UV, [0.5, 0.5]]); ci = len(V) - 1
        for k in range(L):
            f = [j * L + k, j * L + (k + 1) % L, ci]; F.append(f[::-1] if flip else f)
    # 向き：外の面の真ん中の四角の法線が頭の外を向くように
    j, k = NA // 2, NU // 2; f = F[j * L + k]; n = np.cross(V[f[1]] - V[f[0]], V[f[3]] - V[f[0]])
    if n @ (V[f[0]] - HC) < 0: F = [ff[::-1] for ff in F]
    return V, F, UV


def ponytail():
    """結びから一度上へ跳ね（頂 157.6cm）、風下（凪の左＝+x）へ流れて先は (7.0, 111)cm。頭の輪郭の外へ出る。"""
    Tie = STYLE['tie']; out = []
    tip = np.array([0.066, 1.053, -0.085])
    # 6 周目：動きの中で 5 本が離れて細い針に見えた（k_guard・k_ollie_a）。間を 0.6 倍に寄せ、太さを 1.25 倍・厚み 2.8→3.4cm にして一つの束に
    for k, (dx, dz, sc, w) in enumerate([(0, 0, 1.0, 0.075), (-0.0096, 0.0036, 0.86, 0.053), (0.0108, -0.0024, 0.92, 0.055), (-0.0048, -0.0084, 0.74, 0.048), (0.006, 0.0072, 0.80, 0.045)]):
        P0 = Tie + np.array([dx * 0.3, 0.004, -0.010])
        P1 = P0 + np.array([dx * 0.8, 0.075, -0.07])
        P3 = P0 + (tip - P0) * sc + np.array([dx * 1.8, 0, dz])
        P2 = np.array([P3[0] * 0.5 + dx, P0[1] - 0.06, -0.24 + dz])
        out.append(([P0, P1, P2, P3], w, 0.034))
    return out


def tube(P, w, th, n=12, NS=6):
    t = np.linspace(0, 1, n + 1); C = bez(P, t)
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    B = np.cross(T, np.array([1.0, 0, 0])); B /= np.linalg.norm(B, axis=1, keepdims=True); N = np.cross(B, T)
    V = []; UV = []
    for i, u in enumerate(t):
        ww = w * (0.5 + 0.5 * np.sin(np.pi * min(1, 0.2 + u * 0.9))) * (1 - u ** 2.2) * 0.5 + 0.0008; hh = th * (1 - 0.8 * u) * 0.5 + 0.0006
        for k in range(NS):
            a = k / NS * 2 * np.pi; V.append(C[i] + N[i] * np.cos(a) * ww + B[i] * np.sin(a) * hh); UV.append((k / NS, u * 0.98))
    F = []
    for i in range(n):
        for k in range(NS):
            a = i * NS + k; b = i * NS + (k + 1) % NS; F.append([a, b, b + NS, a + NS])
    V.append(C[-1] + T[-1] * 0.006); UV.append((0.5, 1)); ti = len(V) - 1
    for k in range(NS): F.append([n * NS + k, n * NS + (k + 1) % NS, ti])
    V.append(C[0]); UV.append((0.5, 0)); ri = len(V) - 1
    for k in range(NS): F.append([(k + 1) % NS, k, ri])
    return np.array(V), F, np.array(UV), C, t


def tie_ring():
    """結び目の輪（生成りの元結）。"""
    Tie = STYLE['tie'] + np.array([0, 0.004, -0.014]); n = 10; m = 5; R = 0.017; r = 0.0055
    ax = np.array([0, 0.45, -1.0]); ax /= np.linalg.norm(ax); u = np.cross(ax, [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(ax, u)
    V = []; F = []
    for i in range(n):
        a = i / n * 2 * np.pi; c = Tie + (u * np.cos(a) + v * np.sin(a)) * R; e = u * np.cos(a) + v * np.sin(a)
        for j in range(m):
            b = j / m * 2 * np.pi; V.append(c + (e * np.cos(b) + ax * np.sin(b)) * r)
    for i in range(n):
        for j in range(m):
            a = i * m + j; b = i * m + (j + 1) % m; c = ((i + 1) % n) * m + (j + 1) % m; d = ((i + 1) % n) * m + j; F.append([a, b, c, d])
    return np.array(V), F


def cap_mesh():
    """頭皮の殻：頭の場を 3.5mm 膨らませ、生え際より上だけ。"""
    def hairline(p):
        q = p - HC; az = np.abs(np.arctan2(q[:, 0], q[:, 2]))   # 0＝前
        y0 = np.where(az < 0.6, 1.446, np.where(az < 1.35, 1.446 - (az - 0.6) / 0.75 * 0.07, 1.376 - (az - 1.35) / 1.8 * 0.02))
        return y0 - p[:, 1]
    f = lambda p: smax(hsdf(p) - 0.0035, hairline(p), 0.004)
    v, t = mc(f, (-0.1, 1.33, -0.13), (0.1, 1.52, 0.1), 0.0025, band=True)
    from mesh import new_obj, quad_remesh, get_v, faces_of
    ob = new_obj('cap', v, t); quad_remesh(ob, 340, voxel=0.003, sym=True); V = get_v(ob); F = faces_of(ob); bpy.data.objects.remove(ob)
    return project(f, V, 4), F


# ── 揺れ物の骨 ──
CHAINS = {}
def extra_bones():
    bones = []; CHAINS.clear()
    P = ponytail()[0][0]; C = bez(P, np.linspace(0, 1, 6))
    names = ['J_Sec_Hair_Pony%d' % i for i in range(5)]; CHAINS['pony'] = (names, C)
    for i, n in enumerate(names): bones.append((n, 'head' if i == 0 else names[i - 1], C[i], C[i + 1]))
    for c in layout():
        if not c.bone: continue
        Cc, t = core(c)
        fr = (0.5,) if c.bone.startswith('Bang') else (0.2, 0.45, 0.7)
        idx = [int(len(Cc) * f) for f in fr] + [len(Cc) - 1]
        names = ['J_Sec_Hair_%s_%d' % (c.bone, i) for i in range(len(fr))]; CHAINS[c.bone] = (names, Cc[idx])
        for i, n in enumerate(names): bones.append((n, 'head' if i == 0 else names[i - 1], Cc[idx[i]], Cc[idx[i + 1]]))
    return bones


def chain_weights(n_v, tv, key, start=0.2):
    """芯に沿った位置 t（0〜1）から、頭→鎖の骨へ重みを配る（start までは頭）。"""
    names, _ = CHAINS[key]; n = len(names); W = {'head': np.zeros(n_v)}
    for nm in names: W[nm] = np.zeros(n_v)
    for i, t in enumerate(tv):
        x = (t - start) / (1 - start) * n
        if x <= 0: W['head'][i] = 1; continue
        if x < 0.5: W['head'][i] = 1 - x * 2; W[names[0]][i] = x * 2; continue
        k = min(n - 1, int(x - 0.5)); f = min(1, x - 0.5 - k)
        if k + 1 < n: W[names[k]][i] = 1 - f; W[names[k + 1]][i] = f
        else: W[names[k]][i] = 1
    return W


def make_hair(T, arm):
    S = STYLE
    mat = T.material('HAIR_00', hair_texture())
    capmat = T.material('HAIR_01', Image.new('RGBA', (8, 8), tuple(int(c * 255 * S['k']) for c in S['col_cap']) + (255,)))
    parts = []
    for c in layout():
        V, F, UV, C, t = clump_mesh(c)
        w = chain_weights(len(V), UV[:, 1], c.bone, 0.15) if c.bone else {'head': np.ones(len(V))}
        if c.inner: UV = np.stack([np.full(len(UV), 0.89), UV[:, 1]], 1)
        parts.append((V, F, UV, w))
    V, F, UV = bang_shell(); parts.append((V, F, UV, {'head': np.ones(len(V))}))
    for P, w_, th in ponytail():
        V, F, UV, C, t = tube(P, w_, th, n=12)
        parts.append((V, F, UV, chain_weights(len(V), UV[:, 1], 'pony', 0.0)))
    V, F = tie_ring(); parts.append((V, F, np.tile([[0.96, 0.02]], (len(V), 1)), {'head': np.ones(len(V))}))
    allV = []; allF = []; allUV = []; n0 = 0; Wl = []
    for V, F, UV, w in parts:
        allV.append(V); allF += [[i + n0 for i in f] for f in F]; allUV.append(UV); Wl.append((n0, len(V), w)); n0 += len(V)
    W = {}
    for s, n, w in Wl:
        for k, v in w.items():
            W.setdefault(k, np.zeros(n0))[s:s + n] += v
    ob = mesh_obj('Hair', np.concatenate(allV), allF, mat, arm, np.concatenate(allUV))
    set_weights(ob, W); normalize_limit(ob)
    CV, CF = cap_mesh()
    cob = mesh_obj('HairCap', CV, CF, capmat, arm); set_weights(cob, {'head': np.ones(len(CV))}); normalize_limit(cob)
    return [ob, cob]


def _uuid(o):
    if not getattr(o, 'uuid', ''): o.uuid = uuid.uuid4().hex
    return o.uuid


def springs(ext, arm):
    sb = ext.spring_bone1
    # 当たり（glTF の骨の座標で、骨の頭からのずれ）：頭・首・胸・肩
    cols = []
    for bone, off, r in [('head', (0, 0.075, -0.01), 0.088), ('neck', (0, 0.03, 0), 0.045), ('upperChest', (0, 0.02, -0.03), 0.1), ('chest', (0, 0.0, -0.035), 0.1),
                         ('leftUpperArm', (0, 0, 0), 0.045), ('rightUpperArm', (0, 0, 0), 0.045)]:
        c = sb.colliders.add(); c.node.bone_name = bone; c.shape_type = 'Sphere'; c.shape.sphere.radius = r * SCALE; c.shape.sphere.offset = tuple(np.array(off) * SCALE); cols.append(_uuid(c))
    g = sb.collider_groups.add(); g.vrm_name = 'body'; _uuid(g)
    for u in cols:
        r = g.colliders.add(); r.collider_uuid = u
    for key, (names, C) in CHAINS.items():
        s = sb.springs.add(); s.vrm_name = key
        for n in names:
            j = s.joints.add(); j.node.bone_name = n
            j.stiffness = 0.55 if key == 'pony' else 1.2; j.drag_force = 0.4; j.gravity_power = 0.25 if key == 'pony' else 0.05; j.hit_radius = 0.012 * SCALE
        cr = s.collider_groups.add(); cr.collider_group_uuid = g.uuid
