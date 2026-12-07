# face.py：顔の部品を数値で組む（凪の採用案・比べた案・表情、ボスの顔）。docs/94 §4.1・§6
import math
from svg import sym, smooth, uid
from palette import c
import nagi


def eye_p(v, x, y, sx, w=1.65, top=1.12, bot=-1.0, lid=0.0, tilt=0.0, iris=(1.02, 1.25), cols=None, horizon=True,
          sparkle=1, lash=0.34, lower='outer', pupil=(0.43, 0.6), droop=0.0):
    """一つの目。sx：+1＝遊び手から見て右の目。lid：上まぶたの閉じ（0〜1）。tilt：目尻の上げ下げ（cm）。droop：目尻を下げる"""
    cols = cols or (c('n_iris', 1), c('n_iris', 0), c('n_iris', 2), c('n_iris', 3), c('n_horizon'))
    tt = top * (1 - lid)
    def E(a, b):
        # a：目頭(−)→目尻(+)、b：上下。目尻ほど tilt と droop を足す
        u = (a + w) / (2 * w)
        return (x + sx * a, y + b + (tilt - droop) * u * u)
    shape = [E(-w, 0.05), E(-0.6 * w / 1.65, tt), E(0.65 * w / 1.65, tt + 0.05), E(w, 0.38 * (1 - lid)), E(w * 0.85, -0.32), E(0.2, bot), E(-0.95 * w / 1.65, bot + 0.2)]
    if lid >= 0.92:
        v.line([E(-w, 0.0), E(0, -0.25), E(w, 0.0)], c('n_hair', 3), lash)
        return
    v.blob(shape, '#fbf8f4', None, 0)
    v.blob([shape[0], shape[1], shape[2], shape[3], E(0.9 * w / 1.65, 0.45 * (1 - lid) - 0.1), E(-0.6 * w / 1.65, 0.45 * (1 - lid) - 0.1)], '#dcd6e6', None)
    cid = uid('f')
    v.cv.add(f'<clipPath id="{cid}"><path d="{smooth(v.pts(shape), True)}"/></clipPath><g clip-path="url(#{cid})">')
    ix = x + sx * 0.05
    rx, ry = iris
    v.ellipse(ix, y - 0.05, rx, ry, cols[0])
    v.ellipse(ix, y + ry * 0.31, rx, ry * 0.66, cols[1], op=0.95)
    v.ellipse(ix, y - ry * 0.5, rx * 0.86, ry * 0.37, cols[2], op=0.95)
    v.ellipse(ix, y - 0.05, pupil[0], pupil[1], cols[3])
    if horizon:
        v.line([(ix - rx * 0.78, y - ry * 0.46), (ix + rx * 0.78, y - ry * 0.46)], cols[4], 0.13, smooth_=False)
    if sparkle >= 1:
        v.ellipse(ix - sx * rx * 0.4, y + ry * 0.34, 0.27, 0.31, '#ffffff')
    if sparkle >= 2:
        v.ellipse(ix + sx * rx * 0.35, y - ry * 0.35, 0.18, 0.18, '#ffffff')
        v.ellipse(ix + sx * rx * 0.1, y + ry * 0.55, 0.12, 0.12, '#ffffff')
        v.line([(ix - rx * 0.6, y + ry * 0.1), (ix - rx * 0.2, y + ry * 0.5)], '#ffffff', 0.12, op=0.8)
    v.cv.add('</g>')
    v.line([E(-w - 0.05, -0.05), shape[1], shape[2], E(w + 0.15, 0.45 * (1 - lid)), E(w + 0.45, 0.66 * (1 - lid) + 0.0)], c('n_hair', 3), lash)
    v.line([E(w - 0.1, 0.32 * (1 - lid)), E(w + 0.35, 0.12)], c('n_hair', 3), lash * 0.5)
    if lower == 'outer':
        v.line([E(0.45, bot + 0.02), E(1.25 * w / 1.65, -0.64)], c('n_skin', 3), 0.13)
    elif lower == 'full':
        v.line([E(-0.9, bot + 0.25), E(0.2, bot), E(w * 0.9, -0.4)], c('n_skin', 3), 0.13)
    v.line([E(-0.5, tt + 0.55), E(0.7, tt + 0.6), E(1.45 * w / 1.65, 0.98 * (1 - lid) + 0.05)], c('n_skin', 3), 0.1, op=0.7)


def brow(v, sx, inner=(1.3, 148.1), mid=(3.2, 148.45), outer=(5.0, 148.25), w=0.32, col=None, op=0.9):
    v.line([(sx * inner[0], inner[1]), (sx * mid[0], mid[1]), (sx * outer[0], outer[1])], col or c('n_hair'), w, op=op)


def mouth(v, kind='neutral'):
    k3 = c('n_skin', 3)
    if kind == 'neutral':
        v.line([(-1.1, 137.95), (-0.3, 137.8), (0.45, 137.82), (1.15, 138.0)], k3, 0.19)
        v.line([(-0.42, 137.2), (0.46, 137.2)], c('n_skin', 1), 0.2)
    elif kind == 'tight':
        v.line([(-1.0, 137.9), (0, 137.75), (1.0, 137.9)], k3, 0.24)
    elif kind == 'grit':
        v.blob([(-1.4, 138.1), (0, 138.25), (1.4, 138.1), (1.1, 137.2), (0, 137.0), (-1.1, 137.2)], '#7a3a46', k3, 0.14)
        v.poly([(-1.1, 137.95), (1.1, 137.95), (1.0, 137.6), (-1.0, 137.6)], '#f6f2ec', None)
    elif kind == 'soft':
        v.line([(-0.95, 137.9), (0, 137.7), (0.95, 137.92)], k3, 0.17)
    elif kind == 'smile':
        v.line([(-1.2, 138.1), (-0.4, 137.75), (0.5, 137.75), (1.25, 138.15)], k3, 0.2)


def nose(v):
    v.poly([(0.05, 142.4), (0.5, 140.75), (0.0, 140.6)], c('n_skin', 1), None)
    v.line([(-0.22, 140.68), (0.32, 140.62)], c('n_skin', 3), 0.12)


def nagi_face(v, eyes=None, brows=None, mouth_kind='neutral', blush=False):
    """凪の頭（正面）を、目・眉・口を差し替えて描く"""
    m = nagi.M('color')
    v.blob(sym([(0, 160.0), (4.6, 159.5), (7.4, 157.2), (8.4, 152.6), (8.3, 147.5), (7.8, 142.5), (7.0, 139.5)]), c('n_hair', 1), c('n_hair', 3), nagi.LW)
    for sx in (-1, 1):
        v.blob([(sx * 6.9, 146.2), (sx * 8.2, 146.0), (sx * 8.35, 143.4), (sx * 7.6, 141.6), (sx * 6.8, 142.2)], c('n_skin'), c('n_skin', 3), nagi.LI)
    v.blob([(-4.3, 136.5), (4.3, 136.5), (4.6, 129.5), (-4.6, 129.5)], c('n_skin'), c('n_skin', 3), nagi.LW)
    v.blob([(-4.3, 135.6), (4.3, 135.6), (4.6, 131), (-4.6, 131)], c('n_skin', 1), None)
    v.blob(nagi.FACE, c('n_skin'), c('n_skin', 3), nagi.LW * 0.85, t=0.5)
    v.blob([(7.05, 147.0), (6.9, 143.5), (6.35, 140.7), (5.1, 138.2), (3.25, 135.5), (4.3, 136.9), (5.5, 139.6), (6.0, 143.0), (6.2, 147.0)], c('n_skin', 1), None)
    for sx in (-1, 1):   # 目の下の血色（薄く。炎天では強める＝ docs/94 §5）
        v.ellipse(sx * 4.1, 142.9, 1.8, 0.6, '#eaa59a', op=0.16)
    if blush:
        for sx in (-1, 1):
            v.ellipse(sx * 4.4, 141.6, 1.6, 0.7, '#e89a8e', op=0.35)
    for sx in (-1, 1):
        (eyes or (lambda v_, x, y, s: eye_p(v_, x, y, s)))(v, sx * 3.15, nagi.EYE_Y, sx)
    nagi.hair_front(v, m)
    for sx in (-1, 1):
        (brows or (lambda v_, s: brow(v_, s)))(v, sx)
    nose(v)
    mouth(v, mouth_kind)
    nagi.scarf_wrap(v, m)


# ── 比べた 4 案（docs/94 §4.1.1）──
def opt_A(v, x, y, sx):   # 大きな丸い目（量産の顔。今の VRoid 見本に近い）
    eye_p(v, x, y + 0.2, sx, w=1.95, top=1.75, bot=-1.55, iris=(1.32, 1.75), sparkle=2, lower='full', pupil=(0.5, 0.75),
          cols=('#8a6a3c', '#5a3e22', '#e0b25c', '#2a1a10', '#ffffff'), horizon=False, lash=0.42)


def opt_B(v, x, y, sx):   # 切れ長の細い目
    eye_p(v, x, y, sx, w=1.85, top=0.7, bot=-0.55, tilt=0.45, iris=(0.85, 0.9), lower='outer', pupil=(0.35, 0.45), horizon=False, lash=0.36)


def opt_C(v, x, y, sx):   # 採用：中くらいのアーモンド＋水平線
    eye_p(v, x, y, sx)


def opt_D(v, x, y, sx):   # 下がり目
    eye_p(v, x, y, sx, w=1.7, top=1.3, bot=-1.05, droop=0.55, iris=(1.08, 1.3), lower='full', horizon=False, sparkle=1)


def brow_D(v, sx):
    brow(v, sx, inner=(1.2, 148.5), mid=(3.0, 148.4), outer=(5.0, 147.6), w=0.55)


def brow_B(v, sx):
    brow(v, sx, inner=(1.4, 147.9), mid=(3.2, 148.4), outer=(5.2, 148.7), w=0.26)


def brow_A(v, sx):
    brow(v, sx, inner=(1.6, 148.9), mid=(3.2, 149.3), outer=(4.8, 149.0), w=0.22, op=0.7)


# ── 表情（採用の顔）──
EXPR = {
    '平常（待機・滑走）': dict(eyes=None, brows=None, mouth_kind='neutral'),
    '構え（予兆を読む）': dict(eyes=lambda v, x, y, s: eye_p(v, x, y, s, lid=0.28, tilt=0.12), brows=lambda v, s: brow(v, s, inner=(1.2, 147.5), mid=(3.1, 148.1), outer=(5.0, 148.3), w=0.36), mouth_kind='tight'),
    '被弾（斬られ）': dict(eyes=lambda v, x, y, s: eye_p(v, x, y, s, lid=0.95), brows=lambda v, s: brow(v, s, inner=(1.2, 148.9), mid=(3.1, 148.2), outer=(5.0, 147.9), w=0.36), mouth_kind='grit'),
    '残心（とどめの後）': dict(eyes=lambda v, x, y, s: eye_p(v, x, y - 0.1, s, lid=0.5, iris=(1.02, 1.25)), brows=lambda v, s: brow(v, s, inner=(1.3, 148.2), mid=(3.2, 148.4), outer=(5.0, 148.1), w=0.3), mouth_kind='soft'),
}
