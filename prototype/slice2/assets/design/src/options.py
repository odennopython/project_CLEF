# options.py：凪のシルエット案（マフラー・刀・板）を背面で比べる（docs/94 §4.6）。
# 遊びの画面では凪は「背の斜め後ろ」から 150px 前後で見える（shots/maneki_play_6.jpg）。だから比べるのは背面。
import math
from svg import lerp
from palette import c
import nagi
from nagi import M, LW, LI


def band(v, m, pts, w0, w1):
    L, R = [], []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(n - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; ln_ = math.hypot(dx, dy) or 1
        w = (w0 + (w1 - w0) * i / (n - 1)) / 2
        L.append((x - dy / ln_ * w, y + dx / ln_ * w)); R.append((x + dy / ln_ * w, y - dx / ln_ * w))
    v.poly(L + list(reversed(R)), m.f('n_scarf'), m.l('n_scarf'), LW)
    if not m.S:
        v.line(pts, c('n_scarf', 1), w1 * 0.3, op=0.7)


def board_end(v, m):
    """足の下の板。motion.js では +x が進む向き＝体の左、+z が体の正面。背の斜め後ろから見ると板は横に長く見える。
    長さ 80.6、厚み 1.2、ノーズとテールの反り 2.2、トラック高 5.4、車輪 53mm"""
    L = 40.3
    v.blob([(-L, 1.0), (-L + 3, -0.2), (-L + 8, -0.8), (L - 8, -0.8), (L - 3, -0.2), (L, 1.0), (L, 2.2), (L - 3, 1.0), (-L + 8, 0.4), (-L + 3, 1.0), (-L, 2.2)],
           m.f('n_deck'), m.l('n_deck'), LI, t=0.3)
    if not m.S:
        v.line([(-L + 3, 1.5), (-L + 8, 0.7), (L - 8, 0.7), (L - 3, 1.5)], c('n_grip'), 0.35)
    for bx in (-22.8, 22.8):
        v.poly([(bx - 4, -0.8), (bx + 4, -0.8), (bx + 2.2, -3.4), (bx - 2.2, -3.4)], m.f('n_truck'), m.l('n_truck'), LI)
        v.ellipse(bx, -5.6, 2.65, 2.65, m.f('n_wheel'), m.l('n_wheel'), LI)


def body(v, m, sleeves=False):
    """背面の体（刀・マフラーの尾なし）。v は mirror=True"""
    nagi.legs_front(v, m, back=True)
    nagi.pants(v, m, back=True)
    nagi.tee_hem(v, m, back=True)
    nagi.jacket_body(v, m, back=True)
    if sleeves:
        # 案 4：羽織の袂（幅 30cm、手首から 35cm 垂れる）を両腕に
        for sx in (-1, 1):
            nm = 'n_white' if sx < 0 else 'n_jacket'
            v.poly([(sx * 17.6, 126.0), (sx * 34.0, 118.0), (sx * 36.0, 72.0), (sx * 24.0, 70.0), (sx * 21.0, 100.0)], m.f(nm), m.l(nm), LW)
        for sx in (-1, 1):
            nagi.hand(v, m, (sx * 25.0, 79.6), (sx * 26.6, 64.8), thumb=-1 if sx < 0 else 1)
    else:
        nagi.arm(v, m, -1, back=True)
        nagi.arm(v, m, 1, back=True)
    v.blob([(-4.3, 137.5), (4.3, 137.5), (4.6, 129.5), (-4.6, 129.5)], m.f('n_skin'), m.l('n_skin'), LW)
    nagi.head_front(v, m, back=True)
    nagi.scarf_wrap(v, m, back=True)


def S1(v, mode='color'):
    """案 1（docs/87 の今の形）：背の箱（風鈴を入れる）＋左右に同じ長さの二本の尾、刀は腰に横"""
    m = M(mode)
    body(v, m)
    v.poly([(-13.0, 138.0), (13.0, 138.0), (13.5, 98.0), (-13.5, 98.0)], m.f('n_tag'), m.l('n_tag'), LW)
    if not m.S:
        v.poly([(-13.0, 138.0), (13.0, 138.0), (13.0, 134.0), (-13.0, 134.0)], c('n_tag', 1), None)
    v.poly([(-24.0, 95.0), (22.0, 99.0), (22.2, 96.4), (-24.0, 92.6)], m.f('n_saya'), m.l('n_saya'), LW)
    for sx in (-1, 1):
        band(v, m, [(sx * 3.0, 132.0), (sx * 8.0, 118.0), (sx * 12.0, 104.0), (sx * 16.0, 90.0), (sx * 20.0, 78.0)], 7.0, 9.0)


def S2(v, mode='color'):
    """案 2：刀は左の腰（落とし差し）、マフラーは一本の尾"""
    m = M(mode)
    body(v, m)
    v.poly([(10.0, 97.0), (13.0, 98.0), (26.0, 62.0), (23.4, 61.0)], m.f('n_saya'), m.l('n_saya'), LW)
    band(v, m, [(5.6, 131.0), (10.0, 121.0), (15.0, 107.0), (21.0, 93.0), (27.5, 80.0), (34.6, 68.0)], 7.5, 10.5)


def S3(v, mode='color'):
    """案 3（採用）：刀は背に 28°、柄は右の頭の横、こじりに風鈴。二本の尾は長さを違え、同じ向きへ"""
    nagi.back(v, mode)


def S4(v, mode='color'):
    """案 4：羽織の大きな袂＋短いマフラー（尾 40cm）、刀は背"""
    m = M(mode)
    body(v, m, sleeves=True)
    nagi.saya(v, m, back=True)
    band(v, m, [(5.6, 131.0), (8.0, 122.0), (11.0, 112.0), (14.0, 101.0)], 7.0, 8.5)


OPTS = [('案1 背の箱＋二本の対の尾', S1), ('案2 腰の刀＋一本の尾', S2), ('案3（採用）背の刀 28°＋長短の尾', S3), ('案4 大きな袂＋短い尾', S4)]
