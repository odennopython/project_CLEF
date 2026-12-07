# target_svg.py：target.py の曲線から、頭の的の画（正面・真横・3/4）を SVG に描く。python3 tools/charbuild/target_svg.py out.svg
#   正面・真横は曲線そのもの（FRONT・PROFILE_F/B・JAW）。3/4 は面（target.surface）を投げた影絵の輪郭（skimage の等値線）。
#   目・眉・鼻・口・耳・首（体の首）も同じ寸法で置く（見え隠れは奥行きの絵で判定）。
import sys, os
import numpy as np
from skimage import measure
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import target as T

PX = 20.0   # 1cm の画素


def grid(nt=1400, ny=1100):
    ys = np.linspace(T.Y_CHIN, T.Y_TOP, ny); ts = np.linspace(-np.pi, np.pi, nt)
    Y, Tt = np.meshgrid(ys, ts, indexing='ij'); return T.surface(Y, Tt)


def z_on(x, y):
    """前の面の上の (x, y) の z。"""
    x = np.asarray(x, float); y = np.asarray(y, float)
    t = np.arcsin(np.clip(np.abs(x) / T.hw(y), 0, 1) ** (T.nf(y) / 2)) * np.sign(x)
    return T.surface(y, t)[..., 2]


def neck_pts():
    """体の首（body.py の round cone：y 1.215→1.335、半径 0.0345→0.0315、中心 z −0.012→−0.004）を cm で。"""
    out = []
    for y in np.linspace(128.0, 141.0, 260):
        k = (y / 100 / T.CM2M / 100 - 1.215) / 0.12; k = np.clip((y * T.CM2M - 1.215) / 0.12, 0, 1)
        r = (0.0345 + (0.0315 - 0.0345) * k) / T.CM2M; zc = (-0.012 + 0.008 * k) / T.CM2M
        for a in np.linspace(-np.pi, np.pi, 400, endpoint=False): out.append((r * np.sin(a), y, zc + r * np.cos(a)))
    return np.array(out)


def ear_pts():
    """耳（髪でほぼ隠れる）：耳の前の縁 z −0.6、高さ 141.4〜145.6。凪の左、板に近い楕円の殻。"""
    out = []
    for a in np.linspace(0, 2 * np.pi, 300, endpoint=False):
        for r in np.linspace(0, 1, 60):
            yy = 143.55 + 2.15 * r * np.sin(a); zz = -1.85 + 1.25 * r * np.cos(a) * (1 - 0.25 * np.sin(a))
            out.append((T.hw(yy) - 0.35 + 0.55 * r * (0.6 + 0.4 * np.cos(a)), yy, zz))
    P = np.array(out); return np.concatenate([P, P * np.array([-1, 1, 1])])


def view(P, yaw):
    """正射影：yaw だけ y 軸まわりに回して（+ で凪の左が手前へ）、画面の (u, v, 奥行き＝手前が大)。"""
    c, s = np.cos(yaw), np.sin(yaw)
    x = P[..., 0] * c + P[..., 2] * s; z = -P[..., 0] * s + P[..., 2] * c
    return x, -P[..., 1], z


def raster(parts, yaw, res=4):
    """部品の点群 [(P, id)] を投げて、奥行きの絵と id の絵（手前のもの）を作る。"""
    W = H = 30 * res * 10
    Z = np.full((H, W), -1e9); I = np.zeros((H, W), int)
    from scipy import ndimage
    for P, k in parts:
        u, v, d = view(P.reshape(-1, 3), yaw)
        iu = ((u + 15) * res * 10).astype(int); iv = ((v + T.Y_TOP + 2) * res * 10).astype(int)
        ok = (iu >= 0) & (iu < W) & (iv >= 0) & (iv < H)
        Zk = np.full((H, W), -1e9); np.maximum.at(Zk, (iv[ok], iu[ok]), d[ok])
        Zk = ndimage.grey_dilation(Zk, size=5)
        m = Zk > Z; Z[m] = Zk[m]; I[m] = k
    return Z, I, res


def contours(M, ox, oy, res, minlen=20):
    from scipy import ndimage
    M = ndimage.binary_opening(M, iterations=1)
    out = []
    for c in measure.find_contours(M.astype(float), 0.5):
        if len(c) < minlen: continue
        out.append([(ox + (p[1] / (res * 10) - 15) * PX, oy + (p[0] / (res * 10) - T.Y_TOP - 2) * PX) for p in c[::2]])
    return out


def visible(Pf, yaw, depth, eps=0.25):
    Zf, _, res = depth; u, v, d = view(Pf, yaw)
    iu = np.clip(((u + 15) * res * 10).astype(int), 0, Zf.shape[1] - 1); iv = np.clip(((v + T.Y_TOP + 2) * res * 10).astype(int), 0, Zf.shape[0] - 1)
    return d >= Zf[iv, iu] - eps


def poly(pts, closed=True, **a):
    s = 'M' + ' L'.join('%.2f,%.2f' % p for p in pts) + (' Z' if closed else '')
    at = ' '.join('%s="%s"' % (k.replace('_', '-'), v) for k, v in a.items())
    return '<path d="%s" %s/>' % (s, at)


def scr(P, yaw, ox, oy):
    u, v, d = view(np.asarray(P, float), yaw); return [(ox + uu * PX, oy + vv * PX) for uu, vv in zip(u, v)]


def features():
    """顔の部品の 3D の線：[(点の列 (N,3), 太さ, 色, 閉じる)]。凪の左右。"""
    F = []
    for sx in (1, -1):
        up = T.path(T.EYE_UP, 40); lo = T.path(T.EYE_LO, 40)
        for C, w, col in ((up, 2.6, '#121225'), (lo[int(len(lo) * 0.62):], 1.2, '#5a4050')):
            x = C[:, 0] * sx; y = C[:, 1]; F.append((np.stack([x, y, z_on(x, y) + 0.05], 1), w, col, False))
        # 虹彩（縦長の楕円 1.5×1.85、上を瞼が少し隠す）
        a = np.linspace(0, 2 * np.pi, 40); x = sx * (T.EYE_X + 0.07 + 0.84 * np.cos(a)); y = 145.33 + 1.0 * np.sin(a); keep = (y < 146.4) & (y > 144.2)
        F.append((np.stack([x[keep], y[keep], z_on(x[keep], y[keep]) + 0.04], 1), 1.4, '#3e5683', False))
        # 眉：細い、ほぼ水平でわずかに山、毛先を払う
        bx = np.linspace(1.4, 6.15, 30); by = 147.5 + 0.4 * np.sin(np.clip((bx - 1.4) / 4.75, 0, 1) * np.pi * 0.85) - 0.15 * ((bx - 1.4) / 4.75) ** 3
        F.append((np.stack([sx * bx, by, z_on(sx * bx, by) + 0.05], 1), 1.6, '#2a2d4a', False))
    # 口：短い線（幅 2.4）
    mx = np.linspace(-1.0, 1.0, 20); my = T.Y_MOUTH + 0.06 * (mx / 1.2) ** 2
    F.append((np.stack([mx, my, np.array([T.zf(T.Y_MOUTH)] * 20) - 0.12 + 0 * mx], 1), 1.3, '#8a4e57', False))
    return F


def main(out):
    P = grid(); N = neck_pts(); E = ear_pts()
    W, H = 1700, 760; s = ['<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">' % (W, H, W, H), '<rect width="100%%" height="100%%" fill="#f4efe6"/>']
    s.append('<text x="30" y="40" font-family="IPAGothic, sans-serif" font-size="24" fill="#18112e" font-weight="bold">凪の頭の的（docs/95 §9）：正面・3/4・真横</text>')
    s.append('<text x="30" y="64" font-family="IPAGothic, sans-serif" font-size="13" fill="#6e6a85">頭頂 157.25・目 145.25（幅 3.85）・鼻先 %.2f・口 %.2f・顎 %.2f（cm、docs/94 の 133.7 から上げた）。顔幅 14.9（目）、こめかみ 15.2、奥行き 18.8。卵形の頭蓋、頬から顎へ滑らかな V、顎先は幅 2cm 弱、首は体の首（6.6〜7.2cm）</text>' % (T.Y_NOSE, T.Y_MOUTH, T.Y_CHIN))
    panels = [('正面', 0.0, 300), ('3/4（35°）', np.radians(35), 850), ('真横', np.radians(90), 1390)]
    oy = 110 + T.Y_TOP * PX
    for name, yaw, ox in panels:
        for yy, lab in ((T.Y_TOP, '頭頂'), (T.Y_BROW, '眉'), (T.Y_EYE, '目'), (T.Y_NOSE, '鼻先'), (T.Y_MOUTH, '口'), (T.Y_CHIN, '顎')):
            s.append('<line x1="%.1f" x2="%.1f" y1="%.1f" y2="%.1f" stroke="#c9bfdc" stroke-dasharray="4,4"/>' % (ox - 250, ox + 250, oy - yy * PX, oy - yy * PX))
            s.append('<text x="%.1f" y="%.1f" font-family="IPAGothic, sans-serif" font-size="10" fill="#7a68b0" text-anchor="end">%s</text>' % (ox - 252, oy - yy * PX + 3, lab))
        depth = raster([(P, 1), (N, 2), (E, 3)], yaw); Z, I, res = depth
        for k, fill in ((2, '#ecc9b6'), (1, '#f4d9c6'), (3, '#f1d2c0')):
            for c in contours(I == k, ox, oy, res): s.append(poly(c, fill=fill, stroke='none'))
        for k in (1, 2, 3):
            for c in contours(I == k, ox, oy, res): s.append(poly(c, fill='none', stroke='#8a4e57', stroke_width=2.2, stroke_linejoin='round'))
        for C, w, col, cl in features():
            vis = visible(C, yaw, depth) & (I[np.clip(((view(C, yaw)[1] + T.Y_TOP + 2) * res * 10).astype(int), 0, I.shape[0] - 1), np.clip(((view(C, yaw)[0] + 15) * res * 10).astype(int), 0, I.shape[1] - 1)] == 1)
            seg = []
            for p, v in zip(scr(C, yaw, ox, oy), vis):
                if v: seg.append(p)
                elif len(seg) > 1: s.append(poly(seg, False, fill='none', stroke=col, stroke_width=w, stroke_linecap='round')); seg = []
                else: seg = []
            if len(seg) > 1: s.append(poly(seg, False, fill='none', stroke=col, stroke_width=w, stroke_linecap='round'))
        s.append('<text x="%d" y="%d" font-family="IPAGothic, sans-serif" font-size="16" fill="#18112e" text-anchor="middle">%s</text>' % (ox, H - 24, name))
    # 正面に docs/94 の設計の顔の輪郭（薄い紫の破線）を重ねる
    s.append('</svg>'); open(out, 'w').write('\n'.join(s))


if __name__ == '__main__':
    main(sys.argv[1])
