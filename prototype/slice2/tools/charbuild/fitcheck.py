# fitcheck.py：頭のメッシュ（head.build）の影絵を、的（target.surface）の影絵と比べる（docs/95 §9）。
#   python3 tools/charbuild/fitcheck.py [out.png]：正面・3/4・真横で IoU と、輪郭のいちばん大きいずれ（mm）を出し、重ねた画を描く（赤＝的、青＝メッシュ）。
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import target as T, head

RES = 40   # 1cm の画素


def proj(P, yaw):
    c, s = np.cos(yaw), np.sin(yaw); return np.stack([P[:, 0] * c + P[:, 2] * s, -P[:, 1]], 1)


def mask_tris(P2, tris, W=1200, H=1100):
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    Q = (P2 + np.array([15, T.Y_TOP + 1.0])) * RES
    for t in tris: d.polygon([tuple(Q[k]) for k in t], fill=255)
    return np.asarray(im) > 127


def target_mask(yaw):
    ys = np.linspace(T.Y_CHIN, T.Y_TOP, 500); ts = np.linspace(-np.pi, np.pi, 720)
    Y, Tt = np.meshgrid(ys, ts, indexing='ij'); S = T.surface(Y, Tt)
    tris = []; nT = len(ts)
    for i in range(len(ys) - 1):
        for j in range(nT - 1):
            a = i * nT + j; tris += [(a, a + 1, a + nT + 1), (a, a + nT + 1, a + nT)]
    return mask_tris(proj(S.reshape(-1, 3), yaw), tris)


def tri(F):
    return [(f[0], f[k], f[k + 1]) for f in F for k in range(1, len(f) - 1)]


def edge_dist(A, B):
    """A の輪郭の各点から B の輪郭までの距離（cm）の最大。"""
    ea = A ^ ndimage.binary_erosion(A); eb = B ^ ndimage.binary_erosion(B)
    dt = ndimage.distance_transform_edt(~eb)
    return dt[ea].max() / RES * 10, np.percentile(dt[ea], 95) / RES * 10


def main(out=None):
    H = head.build(); V = H['Vcm']; F = tri(H['F'])
    res = {}; ims = []
    for name, yaw in (('front', 0.0), ('q35', np.radians(35)), ('side', np.radians(90))):
        A = target_mask(yaw); B = ndimage.binary_fill_holes(mask_tris(proj(V, yaw), F))
        iou = (A & B).sum() / (A | B).sum(); m1, p1 = edge_dist(B, A); m2, p2 = edge_dist(A, B)
        res[name] = dict(iou=round(float(iou), 4), max_mm=round(float(max(m1, m2)), 2), p95_mm=round(float(max(p1, p2)), 2))
        im = np.full(A.shape + (3,), 244, np.uint8)
        im[A ^ ndimage.binary_erosion(A, iterations=2)] = (210, 40, 40); im[B ^ ndimage.binary_erosion(B, iterations=1)] = (30, 60, 200)
        ims.append(Image.fromarray(im))
    if out:
        W = sum(i.width for i in ims); sh = Image.new('RGB', (W, ims[0].height), (255, 255, 255)); x = 0
        for i in ims: sh.paste(i, (x, 0)); x += i.width
        sh.resize((W // 2, ims[0].height // 2), Image.LANCZOS).save(out)
    print(dict(res, mesh=H['info']))
    return res


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
