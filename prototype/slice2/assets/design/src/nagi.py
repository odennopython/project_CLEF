# nagi.py：凪の三面図（正面・背・横）。寸法は docs/94 §4.3 の表と同じ値（cm）。
# 正面図：遊び手から見て左＝凪の右。背面図は View(mirror=True) で描く（遊び手から見て右＝凪の右）。
import math
from svg import sym, lerp, smooth
from palette import c

H = 158.0
HU = H / 6.5
CHIN = H - HU
EYE_Y = 145.25
ANG = math.radians(28)
UX, UY = math.sin(ANG), -math.cos(ANG)
KASHIRA = (-19.0, 149.0)
TSUBA_D, KOJIRI_D = 23.0, 86.0
LW, LI = 0.30, 0.16


def along(d):
    return (KASHIRA[0] + UX * d, KASHIRA[1] + UY * d)


class M:
    """色の引き方：mode が '#xxxxxx' なら影絵（全部その色、線・陰なし）"""
    def __init__(self, mode):
        self.S = mode.startswith('#'); self.mode = mode
    def f(self, n, i=0):
        return self.mode if self.S else c(n, i)
    def l(self, n):
        return None if self.S else c(n, 3)


# ───────────────────────── 部品（正面・背で共通）─────────────────────────
def legs_front(v, m, back=False):
    for sx in (-1, 1):
        # 靴下（くるぶしの上 20cm まで見える）
        sock = [(5.6, 21.0), (6.3, 14.0), (6.4, 8.6), (11.4, 8.6), (11.6, 14.0), (12.3, 21.0)]
        v.blob([(sx * x, y) for x, y in sock], m.f('n_sock'), m.l('n_sock'), LW, t=0.3)
        if not m.S:
            v.blob([(sx * 10.2, 20.5), (sx * 12.2, 20.6), (sx * 11.5, 13.5), (sx * 11.3, 8.8), (sx * 10.2, 8.8), (sx * 10.6, 14)] if sx > 0 else
                   [(sx * 10.2, 20.5), (sx * 12.2, 20.6), (sx * 11.5, 13.5), (sx * 11.3, 8.8), (sx * 10.2, 8.8), (sx * 10.6, 14)], c('n_sock', 1), None, op=0.8 if sx > 0 else 0.35)
            for yy in (18.6, 17.8):
                v.line([(sx * 5.9, yy), (sx * 12.1, yy)], c('n_sock', 1), 0.12)
        cx = sx * 9.0
        if back:
            shoe = [(cx - 5.4, 2.6), (cx - 5.5, 7.4), (cx - 3.6, 10.6), (cx, 11.0), (cx + 3.6, 10.6), (cx + 5.5, 7.4), (cx + 5.4, 2.6)]
        else:
            shoe = [(cx - 5.9, 2.6), (cx - 5.7, 6.6), (cx - 3.8, 9.6), (cx, 10.1), (cx + 3.8, 9.6), (cx + 5.7, 6.6), (cx + 5.9, 2.6)]
        v.blob(shoe, m.f('n_shoe'), m.l('n_shoe'), LW, t=0.4)
        v.blob([(cx - 6.1, 0.2), (cx - 6.0, 2.9), (cx + 6.0, 2.9), (cx + 6.1, 0.2), (cx, 0.0)], m.f('n_sole'), m.l('n_sole'), LW, t=0.2)
        if m.S:
            continue
        v.line([(cx - 6.0, 1.45), (cx + 6.0, 1.45)], c('n_sole', 1), 0.12)
        if back:
            v.poly([(cx - 1.6, 10.2), (cx + 1.6, 10.2), (cx + 1.4, 3.2), (cx - 1.4, 3.2)], c('n_shoe', 1), c('n_shoe', 3), LI)   # かかとの当て
            v.line([(cx - 0.9, 8.6), (cx + 0.9, 8.6)], c('n_jacket'), 0.25)
        else:
            v.blob([(cx - 1.5, 8.9), (cx + 1.5, 8.9), (cx + 1.3, 4.0), (cx - 1.3, 4.0)], c('n_shoe', 1), None)
            for yy in (5.0, 6.2, 7.4):
                v.line([(cx - 1.5, yy), (cx + 1.5, yy + 0.3)], c('n_jacket'), 0.3, cap='butt')
            v.blob([(cx + 3.2, 9.1), (cx + 5.6, 6.6), (cx + 5.8, 3.0), (cx + 4.2, 3.0), (cx + 4.0, 6.6)], c('n_shoe', 1), None)
            v.line([(cx - 5.4, 4.6), (cx - 2.2, 5.4)], c('n_shoe', 3), LI * 0.8)   # 側の切り替え（スエードの継ぎ）


def pants(v, m, back=False):
    """袴パンツ：ひざ下まで広がる直線の脚。前は二つの深いタック（袴のひだ）、脇あき、裾は 8 分丈"""
    for sx in (-1, 1):
        P = [(0.0, 99.0, 's'), (15.4, 99.0, 's'), (15.9, 90.0, 'c'), (16.1, 70.0, 'c'), (16.6, 45.0, 'c'), (17.0, 21.6, 's'),
             (9.0, 20.6, 'c'), (1.3, 21.6, 's'), (1.2, 45.0, 'c'), (0.8, 66.0, 'c'), (0.0, 71.0, 's')]
        v.shape([(sx * x, y, k) for x, y, k in P], m.f('n_hakama'), m.l('n_hakama'), LW)
        if m.S:
            continue
        # 陰：光は左上（遊び手から見て）。右の脚の外側と、脚の内側
        if sx > 0:
            v.shape([(12.8, 92.0, 's'), (15.9, 90.0, 'c'), (16.1, 70.0, 'c'), (16.6, 45.0, 'c'), (17.0, 21.6, 's'), (13.6, 21.0, 's'), (13.6, 45, 'c'), (13.3, 70, 'c')], c('n_hakama', 1), None)
        v.shape([(sx * 0.4, 70.0, 's'), (sx * 1.2, 45.0, 'c'), (sx * 1.3, 21.6, 's'), (sx * 3.8, 21.2, 's'), (sx * 3.4, 45.0, 'c'), (sx * 2.6, 64.0, 'c')], c('n_hakama', 1), None, op=0.85)
        if not back:
            # タック（袴の前ひだ）：腰から腿の中ほどまで深く、その下は布の山
            for x0, x1, x2 in ((4.8, 4.4, 4.0), (9.6, 10.2, 10.7)):
                v.poly([(sx * x0, 99), (sx * (x0 + 1.1), 99), (sx * (x1 + 0.9), 76), (sx * x1, 76)], c('n_hakama', 1), None)
                v.line([(sx * x0, 99), (sx * x1, 76), (sx * x2, 48)], c('n_hakama', 3), LI)
                v.line([(sx * x2, 48), (sx * (x2 + 0.3), 22)], c('n_hakama', 2), LI * 0.8, op=0.7)
            # 脇あき：生成りの裏がのぞく
            v.poly([(sx * 15.4, 99.0), (sx * 15.9, 88.5), (sx * 15.1, 88.0), (sx * 14.6, 98.6)], c('n_lining'), c('n_hakama', 3), LI)
        else:
            v.line([(sx * 9.5, 84), (sx * 11.5, 76), (sx * 13.5, 62)], c('n_hakama', 3), LI * 0.8, op=0.8)
            v.line([(sx * 3.0, 70), (sx * 5.0, 58)], c('n_hakama', 3), LI * 0.8, op=0.8)
        # 裾：折り返しのステッチと、地面に向かうたまり
        v.line([(sx * 1.5, 23.2), (sx * 9, 22.4), (sx * 16.8, 23.2)], c('n_hakama', 2), 0.16, dash='0.8,0.5')
    if not m.S:
        v.line([(0, 71.0), (0, 92.0)], c('n_hakama', 3), LI)
    if back and not m.S:
        # 腰板：袴の背の台形を、刺繍の紋つきの硬い当て布に
        v.poly([(-6.4, 94.5), (6.4, 94.5), (5.0, 84.0), (-5.0, 84.0)], c('n_hakama', 2), c('n_hakama', 3), LI)
        crest(v, 0, 89.3, 2.2, c('n_band'), 0.26)


def tee_hem(v, m, back=False):
    y0 = 96.4 if not back else 97.0
    v.blob([(-15.9, 101.0), (15.9, 101.0), (16.1, y0), (9, y0 - 0.6), (0, y0 - 0.8), (-9, y0 - 0.6), (-16.1, y0)], m.f('n_tee'), m.l('n_tee'), LW, t=0.3)
    if not m.S:
        v.blob([(15.9, 101.0), (16.1, y0), (12.6, y0 - 0.4), (13.4, 99.4)], c('n_tee', 1), None)
        v.line([(-16.0, y0 + 0.9), (0, y0 + 0.1), (16.0, y0 + 0.9)], c('n_tee', 1), 0.14, dash='0.8,0.5')


def jacket_body(v, m, back=False):
    """上着：落ちた肩、ややブルゾン（裾を絞る）。前は開き（羽織と同じく留めない）。衿は共布の帯"""
    for sx in (-1, 1):
        if back:
            body = [(0, 133.0, 's'), (7.0, 132.0, 'c'), (12.8, 129.0, 'c'), (17.9, 126.6, 's'), (18.6, 118.0, 'c'), (18.9, 108.0, 'c'), (17.0, 100.2, 's'), (0, 99.6, 's')]
        else:
            body = [(6.6, 131.4, 's'), (12.8, 129.0, 'c'), (17.9, 126.6, 's'), (18.6, 118.0, 'c'), (18.9, 108.0, 'c'), (17.0, 100.2, 's'), (8.4, 99.9, 's'), (7.8, 129.6, 's')]
        v.shape([(sx * x, y, k) for x, y, k in body], m.f('n_jacket'), m.l('n_jacket'), LW)
        if m.S:
            continue
        # 裾のリブ（絞り）
        hem = [(18.6, 100.2), (8.4 if not back else 0, 99.9)]
        v.poly([(sx * 17.0, 100.2), (sx * (8.4 if not back else 0), 99.9), (sx * (8.3 if not back else 0), 102.4), (sx * 17.9, 102.8)], '#3a4778', c('n_jacket', 3), LI)
        v.line([(sx * 15.8, 103.4), (sx * 18.1, 106.0)], c('n_jacket', 3), LI * 0.9)   # 絞りのたるみ
        v.line([(sx * 12.0, 103.0), (sx * 13.4, 106.4)], c('n_jacket', 3), LI * 0.8)
        if not back:
            band = [(7.8, 129.6), (8.4, 99.9), (5.0, 100.0), (4.4, 130.6)]
            v.poly([(sx * x, y) for x, y in band], '#3a4778', c('n_jacket', 3), LI)
    if m.S:
        return
    # 陰（遊び手から見て右の脇）
    v.shape([(14.6, 127.8, 's'), (17.9, 126.6, 's'), (18.6, 118.0, 'c'), (18.9, 108.0, 'c'), (17.9, 102.8, 's'), (15.2, 102.6, 's'), (16.1, 110, 'c'), (15.7, 119, 'c')], c('n_jacket', 1), None)
    v.line([(10.8, 120.0), (15.4, 113.6)], c('n_jacket', 3), LI)
    v.line([(-10.6, 112.5), (-15.2, 106.8)], c('n_jacket', 3), LI)
    v.line([(-12.8, 125.4), (-14.3, 112.0)], c('n_jackhi'), 0.8, op=0.5)
    if back:
        # 羽織の背縫いと背紋の位置（藍の刺繍、共色）
        v.line([(0, 132.6), (0, 102.4)], c('n_jacket', 3), LI)
        crest(v, 0, 124.0, 1.6, '#4a5788', 0.2)
        v.line([(-17.8, 126.2), (-12.0, 128.6), (0, 129.6), (12.0, 128.6), (17.8, 126.2)], c('n_jacket', 3), LI * 0.8, op=0.7)   # ヨーク
    else:
        v.poly([(10.2, 120.2), (14.8, 120.0), (14.7, 118.4), (10.2, 118.6)], c('n_jacket', 1), c('n_jacket', 3), LI)   # 胸のフラップ
        # 絞りのコードの留め（生成りのトグル一つ）
        v.line([(-8.6, 101.2), (-9.4, 96.8)], c('n_band'), 0.22)
        v.ellipse(-9.5, 96.2, 0.55, 0.8, c('n_band'), c('n_band', 3), 0.1)


def tee_front(v, m):
    v.poly([(-4.4, 130.6), (4.4, 130.6), (5.0, 100.0), (-5.0, 100.0)], m.f('n_tee'), m.l('n_tee'), LI)
    if not m.S:
        v.poly([(-4.4, 130.6), (4.4, 130.6), (4.6, 126.0), (-4.6, 126.0)], c('n_tee', 1), None)
        v.poly([(2.6, 125), (4.6, 126.0), (5.0, 100.0), (3.4, 100.0)], c('n_tee', 1), None, op=0.6)


def strap(v, m, back=False):
    """鞘を吊る肩掛けの帯（藍のテープ 3cm、生成りの縁縫い）。前：右肩→左の脇の下。背：左の脇→右肩"""
    a, b = ((-11.2, 128.6), (16.8, 103.8)) if not back else ((-11.2, 128.6), (15.6, 106.0))
    w = 3.0
    dx, dy = b[0] - a[0], b[1] - a[1]; Ln = math.hypot(dx, dy); px, py = -dy / Ln * w / 2, dx / Ln * w / 2
    P = [(a[0] + px, a[1] + py), (b[0] + px, b[1] + py), (b[0] - px, b[1] - py), (a[0] - px, a[1] - py)]
    v.poly(P, m.f('n_strap'), m.l('n_strap'), LW)
    if m.S:
        return
    for o in (0.7, -0.7):
        v.line([(a[0] + px * o, a[1] + py * o), (b[0] + px * o, b[1] + py * o)], c('n_band'), 0.12, dash='0.5,0.4', smooth_=False)
    if not back:
        # 長さを詰める金具は一つだけ（機能のある物）
        q = lerp(a, b, 0.38)
        v.poly([(q[0] + px * 1.25 - dx / Ln * 1.0, q[1] + py * 1.25 - dy / Ln * 1.0), (q[0] + px * 1.25 + dx / Ln * 1.0, q[1] + py * 1.25 + dy / Ln * 1.0),
                (q[0] - px * 1.25 + dx / Ln * 1.0, q[1] - py * 1.25 + dy / Ln * 1.0), (q[0] - px * 1.25 - dx / Ln * 1.0, q[1] - py * 1.25 - dy / Ln * 1.0)], c('n_truck'), c('n_truck', 1), LI)


def hand(v, m, wrist, tip, thumb=1):
    wx, wy = wrist; tx, ty = tip
    dx, dy = tx - wx, ty - wy
    Ln = math.hypot(dx, dy); ux, uy = dx / Ln, dy / Ln; px, py = -uy, ux
    def q(a, b):
        return (wx + ux * a + px * b * thumb, wy + uy * a + py * b * thumb)
    k = Ln / 15.0
    P = [q(0, -2.1), q(3.5 * k, -2.6), q(8.5 * k, -2.65), q(12.2 * k, -2.0), q(14.6 * k, -0.8), q(15.0 * k, 0.5), q(12.8 * k, 1.8), q(9.4 * k, 2.1), q(7.8 * k, 3.6), q(5.4 * k, 3.4), q(3.0 * k, 2.1), q(0, 2.1)]
    v.blob(P, m.f('n_skin'), m.l('n_skin'), LW, t=0.45)
    if not m.S:
        v.blob([q(4.4 * k, -2.6), q(8.5 * k, -2.65), q(12.2 * k, -2.0), q(13.8 * k, -1.2), q(10.5 * k, -1.0), q(7 * k, -1.6)], c('n_skin', 1), None)
        for b in (-1.0, 0.35):
            v.line([q(9.4 * k, b), q(13.8 * k, b * 0.8)], c('n_skin', 3), LI * 0.7)


def arm(v, m, side, back=False):
    """side=-1：凪の右（生成りの袖）、+1：凪の左（藍の袖）。v が鏡なら背面"""
    sx = side
    D = 1.7   # 上着を細くした分、腕を内へ
    nm = 'n_white' if side < 0 else 'n_jacket'
    dx0 = v.dx; v.dx = dx0 - sx * D
    hand(v, m, (sx * 25.0, 79.6), (sx * 26.6, 64.8), thumb=(-1 if side < 0 else 1) * (-1 if back else 1))
    # 袖は手首まで。袖口で布がたまる（手の甲に少しかかる）
    sl = [(19.6, 126.2, 's'), (23.2, 119.0, 'c'), (25.6, 103.0, 'c'), (27.4, 88.0, 'c'), (27.8, 79.6, 's'), (22.8, 78.6, 's'), (21.6, 89.0, 'c'), (19.6, 102.6, 'c'), (17.9, 112.0, 'c'), (17.2, 117.6, 'c'), (18.0, 122.0, 'c')]
    v.shape([(sx * x, y, k) for x, y, k in sl], m.f(nm), m.l(nm), LW)
    if m.S:
        v.dx = dx0
        return
    cuff = '#3a4778' if side > 0 else c('n_white', 1)
    v.poly([(sx * 27.8, 79.6), (sx * 22.8, 78.6), (sx * 22.6, 82.4), (sx * 27.6, 83.4)], cuff, c(nm, 3), LI)
    # 陰：遊び手から見て右の側
    lit_right = (sx > 0) != back
    if lit_right:
        v.shape([(sx * 23.6, 118.0, 'c'), (sx * 25.6, 103.0, 'c'), (sx * 27.4, 88.0, 'c'), (sx * 27.6, 83.4, 's'), (sx * 25.4, 83.0, 's'), (sx * 24.4, 95, 'c'), (sx * 23.0, 108, 'c')], c(nm, 1), None)
    else:
        v.shape([(sx * 21.6, 89.0, 'c'), (sx * 19.6, 102.6, 'c'), (sx * 17.9, 112.0, 'c'), (sx * 17.2, 117.6, 'c'), (sx * 19.4, 112.6, 'c'), (sx * 21.0, 103.4, 'c'), (sx * 22.6, 91.0, 'c'), (sx * 22.7, 82.6, 's')], c(nm, 1), None)
    # 肘と袖口のしわ
    v.line([(sx * 20.4, 101.6), (sx * 24.6, 104.2)], c(nm, 3), LI)
    v.line([(sx * 21.6, 96.8), (sx * 25.2, 98.0)], c(nm, 3), LI * 0.8)
    v.line([(sx * 23.0, 86.2), (sx * 27.0, 87.2)], c(nm, 3), LI * 0.8)
    if side < 0:
        # 継いだ跡：肩の縫い目に藍の糸の刺し子（手で継いだ）
        v.line([(sx * 19.6, 126.2), (sx * 18.0, 122.0), (sx * 17.2, 117.6)], c('n_jacket'), 0.24, dash='0.55,0.45')
        v.line([(sx * 19.9, 125.4), (sx * 22.8, 119.6)], c('n_jacket'), 0.24, dash='0.55,0.45')
    v.dx = dx0


def tag(v, m, x, y):
    """祭りの印：木の札（丸に水平線、それを切る斜線）。紐の端から下がる"""
    v.line([(x - 1.0, y + 9.0), (x, y + 2.4)], m.f('n_band'), 0.18)
    v.ellipse(x, y, 2.2, 2.2, m.f('n_tag'), m.l('n_tag'), 0.16)
    if not m.S:
        crest(v, x, y, 1.55, c('n_jacket'), 0.26)


def crest(v, x, y, r, color, w):
    """紋：右上が切れた丸／水平線（凪）／丸の切れ目から入って水平線を切る短い斜線（風切り）。
    丸を端から端まで斜線で割ると「禁止」の記号に読める（自己批評 2 周目）ので、斜線は丸の外から入り中心の手前で止める"""
    g0, g1 = 18, 72   # 丸の切れ目（度）
    arc = [(x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a))) for a in range(g1, g0 + 360 + 1, 6)]
    v.line(arc, color, w, cap='round')
    v.line([(x - r * 0.98, y - r * 0.08), (x + r * 0.98, y - r * 0.08)], color, w, smooth_=False)
    a = math.radians(45)
    v.line([(x + r * 1.28 * math.cos(a), y + r * 1.28 * math.sin(a)), (x - r * 0.3, y - r * 0.42)], color, w * 1.3, smooth_=False, cap='butt')


def saya(v, m, back=False):
    """背の刀：柄頭は右肩の横、こじりは左の腰。正面では体の後ろ、背面では体の前"""
    def P(d, o):
        x, y = along(d)
        return (x + (-UY) * o, y + UX * o)
    v.poly([P(0, -1.5), P(TSUBA_D, -1.55), P(TSUBA_D, 1.55), P(0, 1.5)], m.f('n_tsuka'), m.l('n_ito'), LW)
    if not m.S:
        for i in range(7):
            d0 = 1.7 + i * 3.0
            v.poly([P(d0, 0), P(d0 + 1.5, -1.45), P(d0 + 3.0, 0), P(d0 + 1.5, 1.45)], c('n_ito'), None)
        v.poly([P(0, -1.55), P(1.3, -1.6), P(1.3, 1.6), P(0, 1.55)], c('n_horn'), c('n_ito', 1), LI)
    v.poly([P(TSUBA_D, -3.3), P(TSUBA_D + 0.7, -3.3), P(TSUBA_D + 0.7, 3.3), P(TSUBA_D, 3.3)], m.f('n_tsuba'), m.l('n_tsuba'), LI)
    v.poly([P(TSUBA_D + 0.7, -1.65), P(KOJIRI_D - 0.4, -1.4), P(KOJIRI_D, 0), P(KOJIRI_D - 0.4, 1.4), P(TSUBA_D + 0.7, 1.65)], m.f('n_saya'), m.l('n_saya'), LW)
    if not m.S:
        v.poly([P(TSUBA_D + 0.7, -1.65), P(TSUBA_D + 3.4, -1.65), P(TSUBA_D + 3.4, 1.65), P(TSUBA_D + 0.7, 1.65)], c('n_horn'), c('n_saya', 3), LI)
        v.poly([P(KOJIRI_D - 3.8, -1.45), P(KOJIRI_D - 0.4, -1.4), P(KOJIRI_D, 0), P(KOJIRI_D - 0.4, 1.4), P(KOJIRI_D - 3.8, 1.45)], c('n_horn'), c('n_saya', 3), LI)
        v.line([P(TSUBA_D + 5, -0.9), P(KOJIRI_D - 6, -0.75)], c('n_sayasp'), 0.32, op=0.8)
        v.poly([P(TSUBA_D + 9, 1.65), P(TSUBA_D + 11, 1.65), P(TSUBA_D + 11, 2.5), P(TSUBA_D + 9, 2.5)], c('n_horn'), c('n_saya', 3), LI)
    furin(v, m, *P(KOJIRI_D - 2.6, 1.3))


def furin(v, m, kx, ky):
    """風鈴：吹きガラス 6.5cm、内側に藍の水平線一本。舌が無い（短冊の紐だけが下がる）"""
    by = ky - 8.5
    v.line([(kx, ky), (kx, by + 3.3)], m.f('n_band'), 0.15)
    if m.S:
        v.ellipse(kx, by + 1.4, 3.2, 2.6, m.mode)
        return
    v.blob([(kx - 3.25, by), (kx - 2.8, by + 2.5), (kx, by + 3.5), (kx + 2.8, by + 2.5), (kx + 3.25, by)], c('n_glass'), '#8fa6b8', LI, op=0.6)
    v.line([(kx - 3.1, by + 0.9), (kx + 3.1, by + 0.9)], c('n_jacket'), 0.3, smooth_=False)
    v.line([(kx - 1.8, by + 2.8), (kx - 0.6, by + 3.2)], '#ffffff', 0.25)
    v.line([(kx, by + 3.3), (kx, by - 6.5)], c('n_band', 1), 0.1, dash='0.3,0.3')
    v.poly([(kx - 1.15, by - 6.5), (kx + 1.15, by - 6.5), (kx + 1.15, by - 14.0), (kx - 1.15, by - 14.0)], c('n_band'), c('n_band', 3), LI)


def scarf_wrap(v, m, back=False):
    """首の巻き：二重ガーゼの手拭い地（幅 36cm を二つ折り＝見える帯 9cm）を一巻き"""
    top_c = 131.6 if not back else 134.0
    W = [(-6.7, 128.6, 's'), (-7.1, 131.0, 'c'), (-6.0, 134.2, 'c'), (-3.2, 132.6, 'c'), (0, top_c, 'c'), (3.2, 132.6, 'c'), (6.0, 134.2, 'c'), (7.1, 131.0, 'c'), (6.7, 128.6, 's'), (0, 127.6, 'c')]
    v.shape(W, m.f('n_scarf'), m.l('n_scarf'), LW)
    if m.S:
        return
    v.shape([(-6.7, 128.6, 's'), (-7.0, 130.2, 'c'), (0, 129.7, 'c'), (7.0, 130.2, 'c'), (6.7, 128.6, 's'), (0, 127.6, 'c')], c('n_scarf', 1), None)
    v.line([(-7.0, 130.2), (0, 129.7), (7.0, 130.2)], c('n_scarf', 3), LI)
    v.line([(-4.9, 133.0), (-2.6, 131.6), (-1.0, 131.0)], c('n_scarf', 3), LI)
    v.line([(5.1, 133.4), (2.8, 131.9)], c('n_scarf', 3), LI)
    v.shape([(3.6, 132.4, 'c'), (6.0, 134.1, 'c'), (7.0, 131.2, 'c'), (5.9, 130.8, 'c')], c('n_scarf', 1), None)
    v.line([(-5.5, 133.6), (-4.1, 132.7)], c('n_scarfe'), 0.3, op=0.9)


def scarf_tails(v, m, drift=-1.0):
    """背の尾：結びは左の首の後ろ（背面では遊び手から見て左）。長い尾 95cm、短い尾 70cm。端は切りっぱなしでほつれる"""
    kx, ky = 5.6, 131.0
    def tail(pts, w0, w1, frayn):
        # 中心線から幅つきの帯
        L = []; R = []
        n = len(pts)
        for i, (x, y) in enumerate(pts):
            a = pts[max(0, i - 1)]; b = pts[min(n - 1, i + 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]; ln_ = math.hypot(dx, dy) or 1
            w = (w0 + (w1 - w0) * i / (n - 1)) / 2
            L.append((x - dy / ln_ * w, y + dx / ln_ * w)); R.append((x + dy / ln_ * w, y - dx / ln_ * w))
        end = R[-1], L[-1]
        fr = []
        for j in range(frayn + 1):
            t = j / frayn
            p = lerp(end[0], end[1], t)
            fr.append((p[0], p[1] - (0.9 if j % 2 else 0.0)))
        return L + fr[::-1][1:-1] + list(reversed(R)) if False else L + [end[1]] + fr[::-1] + [end[0]] + list(reversed(R))
    long_ = [(kx, ky), (kx - 4.5 * drift, 121), (kx - 9.5 * drift, 107), (kx - 15.5 * drift, 93), (kx - 22.0 * drift, 80), (kx - 29.0 * drift, 68)]
    short = [(kx + 0.6, ky - 0.4), (kx - 2.2 * drift, 121), (kx - 5.0 * drift, 109), (kx - 8.6 * drift, 97), (kx - 12.6 * drift, 86)]
    for pts, w0, w1, fr in ((long_, 7.5, 10.5, 7), (short, 7.0, 9.5, 6)):
        P = tail(pts, w0, w1, fr)
        v.poly(P, m.f('n_scarf'), m.l('n_scarf'), LW)
        if not m.S:
            # 布の折れ：中心線に沿う陰と、片側の陰
            v.line(pts, c('n_scarf', 1), (w1 * 0.32), op=0.75)
            v.line([lerp(pts[i], pts[i + 1], 0.5) for i in range(len(pts) - 1)], c('n_scarf', 3), LI * 0.8, op=0.6)
            ex, ey = pts[-1]
            v.line([(ex - w1 / 2.2, ey + 2.6), (ex + w1 / 2.2, ey + 2.2)], c('n_scarfe'), 0.35, op=0.9)   # 端の織り留め
    # 結び目
    v.blob([(kx - 3.4, ky + 1.8), (kx + 2.0, ky + 2.4), (kx + 3.0, ky - 1.6), (kx - 0.8, ky - 3.6), (kx - 3.6, ky - 1.8)], m.f('n_scarf'), m.l('n_scarf'), LW)
    if not m.S:
        v.line([(kx - 2.2, ky + 1.2), (kx + 1.6, ky - 1.8)], c('n_scarf', 3), LI)
        v.blob([(kx + 0.5, ky + 1.0), (kx + 2.8, ky - 1.4), (kx + 1.6, ky - 2.6), (kx - 0.4, ky - 1.0)], c('n_scarf', 1), None)


# ── 顔と髪（正面）──
FACE = sym([(0, 155.5), (5.6, 154.6), (7.2, 151.0), (7.35, 147.5), (7.05, 144.0), (6.45, 140.9), (5.25, 138.4), (3.3, 135.5), (1.45, 134.0), (0, 133.7)])
BANG = [(-8.0, 147.4, 's'), (-6.9, 150.0, 'c'), (-5.6, 146.5, 's'), (-4.5, 149.6, 'c'), (-3.2, 147.5, 's'), (-1.9, 150.2, 'c'),
        (-0.6, 148.5, 's'), (0.8, 150.8, 'c'), (2.2, 149.1, 's'), (3.4, 151.0, 'c'), (4.6, 149.5, 's'), (5.8, 151.0, 'c'), (7.3, 149.2, 's'),
        (8.1, 151.8, 'c'), (7.5, 155.3, 'c'), (5.2, 158.2, 'c'), (1.8, 159.6, 'c'), (-2.0, 159.4, 'c'), (-5.5, 157.8, 'c'), (-7.6, 154.6, 'c'), (-8.4, 150.8, 'c')]


def head_front(v, m, back=False):
    # 後頭部（後ろの髪の塊）
    v.blob(sym([(0, 160.0), (4.6, 159.5), (7.4, 157.2), (8.4, 152.6), (8.3, 147.5), (7.8, 142.5), (7.0, 139.5)]), m.f('n_hair', 1 if not back else 0), m.l('n_hair'), LW)
    if back:
        head_back(v, m)
        return
    for sx in (-1, 1):
        v.blob([(sx * 6.9, 146.2), (sx * 8.2, 146.0), (sx * 8.35, 143.4), (sx * 7.6, 141.6), (sx * 6.8, 142.2)], m.f('n_skin'), m.l('n_skin'), LI)
    v.blob(FACE, m.f('n_skin'), m.l('n_skin'), LW * 0.85, t=0.5)
    if m.S:
        hair_front(v, m)
        return
    v.blob([(7.05, 147.0), (6.9, 143.5), (6.35, 140.7), (5.1, 138.2), (3.25, 135.5), (4.3, 136.9), (5.5, 139.6), (6.0, 143.0), (6.2, 147.0)], c('n_skin', 1), None)
    for sx in (-1, 1):
        eye(v, sx * 3.15, EYE_Y, sx, k=1.0)
    hair_front(v, m)
    for sx in (-1, 1):   # 眉は前髪の上に透かす
        v.line([(sx * 1.3, 148.1), (sx * 3.2, 148.45), (sx * 5.0, 148.25)], c('n_hair'), 0.32, op=0.9)
    v.poly([(0.05, 142.4), (0.5, 140.75), (0.0, 140.6)], c('n_skin', 1), None)
    v.line([(-0.22, 140.68), (0.32, 140.62)], c('n_skin', 3), 0.12)
    v.line([(-1.1, 137.95), (-0.3, 137.8), (0.45, 137.82), (1.15, 138.0)], c('n_skin', 3), 0.19)
    v.line([(-0.42, 137.2), (0.46, 137.2)], c('n_skin', 1), 0.2)


def eye(v, x, y, sx, k=1.0):
    """凪の目：中くらいのアーモンド（幅 3.3cm＝顔幅の 23%）。瞳は藍から海の青、下 1/3 に水平線の光"""
    w, top, bot = 1.65 * k, 1.12 * k, -1.0 * k
    def E(a, b):
        return (x + sx * a * k / k, y + b)
    shape = [E(-w, 0.05 * k), E(-0.6 * k, top), E(0.65 * k, top + 0.05 * k), E(w, 0.38 * k), E(w * 0.85, -0.32 * k), E(0.2 * k, bot), E(-0.95 * k, bot + 0.2 * k)]
    v.blob(shape, '#fbf8f4', None, 0)
    v.blob([E(-w, 0.05 * k), E(-0.6 * k, top), E(0.65 * k, top + 0.05 * k), E(w, 0.38 * k), E(0.9 * k, 0.45 * k), E(-0.6 * k, 0.45 * k)], '#dcd6e6', None)
    from svg import uid
    cid = uid('e')
    v.cv.add(f'<clipPath id="{cid}"><path d="{smooth(v.pts(shape), True)}"/></clipPath><g clip-path="url(#{cid})">')
    ix = x + sx * 0.05 * k
    v.ellipse(ix, y - 0.05 * k, 1.02 * k, 1.25 * k, c('n_iris', 1))
    v.ellipse(ix, y + 0.38 * k, 1.02 * k, 0.82 * k, c('n_iris', 0), op=0.95)
    v.ellipse(ix, y - 0.62 * k, 0.88 * k, 0.46 * k, c('n_iris', 2), op=0.95)
    v.ellipse(ix, y - 0.05 * k, 0.43 * k, 0.6 * k, c('n_iris', 3))
    v.line([(ix - 0.8 * k, y - 0.57 * k), (ix + 0.8 * k, y - 0.57 * k)], c('n_horizon'), 0.13 * k, smooth_=False)
    v.ellipse(ix - sx * 0.4 * k, y + 0.42 * k, 0.27 * k, 0.31 * k, '#ffffff')
    v.cv.add('</g>')
    v.line([E(-w - 0.05 * k, -0.05 * k), E(-0.6 * k, top + 0.02 * k), E(0.65 * k, top + 0.08 * k), E(w + 0.15 * k, 0.45 * k), E(w + 0.45 * k, 0.66 * k)], c('n_hair', 3), 0.34 * k)
    v.line([E(w - 0.1 * k, 0.32 * k), E(w + 0.35 * k, 0.12 * k)], c('n_hair', 3), 0.17 * k)
    v.line([E(0.45 * k, bot + 0.02 * k), E(1.25 * k, -0.64 * k)], c('n_skin', 3), 0.13 * k)
    v.line([E(-0.5 * k, top + 0.55 * k), E(0.7 * k, top + 0.6 * k), E(1.45 * k, 0.98 * k)], c('n_skin', 3), 0.1 * k, op=0.7)


STRANDS = [   # 前髪の房：(根の x, 根の y, 先の x, 先の y, 曲げ, 根の幅)。分け目は凪の左寄り（x=+1.4）
    (0.6, 159.6, -7.7, 147.2, -1.6, 3.4), (0.9, 159.6, -5.3, 146.3, -1.25, 3.2), (1.1, 159.6, -3.0, 148.0, -0.8, 2.9),
    (1.3, 159.6, -1.0, 147.0, -0.45, 2.6), (1.5, 159.6, 0.9, 149.0, 0.15, 2.3),
    (1.9, 159.6, 3.0, 148.4, 0.5, 2.6), (2.1, 159.6, 5.1, 149.4, 0.9, 2.9), (2.3, 159.4, 7.1, 148.2, 1.3, 3.0), (2.6, 159.2, 8.3, 151.0, 1.2, 2.6)]


def strand(v, m, r, t, bend, w, fill=None, line=None):
    (rx, ry), (tx, ty) = r, t
    dx, dy = tx - rx, ty - ry; L = math.hypot(dx, dy); px, py = -dy / L, dx / L
    cx, cy = (rx + tx) / 2 + px * bend * L * 0.18, (ry + ty) / 2 + py * bend * L * 0.18
    A, B = [], []
    for i in range(11):
        u = i / 10
        x = (1 - u) ** 2 * rx + 2 * (1 - u) * u * cx + u * u * tx
        y = (1 - u) ** 2 * ry + 2 * (1 - u) * u * cy + u * u * ty
        gx = 2 * (1 - u) * (cx - rx) + 2 * u * (tx - cx); gy = 2 * (1 - u) * (cy - ry) + 2 * u * (ty - cy); gl = math.hypot(gx, gy) or 1
        ww = w / 2 * (1 - u) ** 0.75 * (1 if u > 0.15 else 0.6 + u / 0.15 * 0.4)
        A.append((x - gy / gl * ww, y + gx / gl * ww)); B.append((x + gy / gl * ww, y - gx / gl * ww))
    v.blob(A + list(reversed(B)), fill or m.f('n_hair'), line if line is not None else m.l('n_hair'), LI, t=0.35)
    return (cx, cy)


def hair_front(v, m):
    for sx in (-1, 1):   # 横の房（顎まで、耳の前）。凪の左（遊び手から見て右）が少し長い
        tip = (sx * 6.7, 133.4 if sx > 0 else 134.6)
        strand(v, m, (sx * 6.9, 154.0), tip, sx * 0.25, 2.4)
        if not m.S:
            v.line([(sx * 7.2, 149.5), (sx * 7.4, 142), (sx * 6.9, 137.0)], c('n_hair', 1), 0.28, op=0.8)
    # 頭頂の髪の面（額の上）
    v.blob(sym([(0, 160.1), (4.4, 159.6), (7.2, 157.4), (8.2, 153.4), (7.8, 151.0), (4.0, 154.0), (0, 155.0)]), m.f('n_hair'), m.l('n_hair'), LI)
    for i, (rx, ry, tx, ty, b, w) in enumerate(STRANDS):
        strand(v, m, (rx, ry), (tx, ty), b, w, fill=None if m.S or i % 2 == 0 else c('n_hair'), line=None)
    if m.S:
        return
    # 房の重なりの陰（根の近く）と、房ごとに切れた天使の輪（docs/88 §1.1）
    for rx, ry, tx, ty, b, w in STRANDS:
        a = lerp((rx, ry), (tx, ty), 0.62)
        v.line([lerp((rx, ry), (tx, ty), 0.25), a], c('n_hair', 1), 0.3, op=0.7)
    # 天使の輪：房ごとに切れた短い光（輪を一本で描かない＝ docs/88 §1.1 の段差を避ける）。房の中心線の u=0.22〜0.38
    # 光は房の幅の中央の短い一画（長さ ≒1.1cm）。つなげると一本の輪、切れていると房の重なりが読める
    for i, (rx, ry, tx, ty, b, w) in enumerate(STRANDS):
        u0 = 0.27 + 0.03 * (i % 2)
        P = strand_mid(rx, ry, tx, ty, b, u0, u0 + 0.09, 2)
        v.line(P, c('n_hairhi'), 0.36, op=0.85)


def strand_mid(rx, ry, tx, ty, bend, u0, u1, n=4):
    dx, dy = tx - rx, ty - ry; L = math.hypot(dx, dy); px, py = -dy / L, dx / L
    cx, cy = (rx + tx) / 2 + px * bend * L * 0.18, (ry + ty) / 2 + py * bend * L * 0.18
    out = []
    for i in range(n + 1):
        u = u0 + (u1 - u0) * i / n
        out.append(((1 - u) ** 2 * rx + 2 * (1 - u) * u * cx + u * u * tx, (1 - u) ** 2 * ry + 2 * (1 - u) * u * cy + u * u * ty))
    return out


def head_back(v, m):
    """後ろから：うなじの短い毛、高い位置の結び、ポニーテール（長さ 38cm、根元の幅 7cm）"""
    v.blob(sym([(0, 160.2), (4.9, 159.6), (7.9, 157.0), (9.2, 152.0), (9.3, 146.0), (8.2, 140.0), (5.5, 137.0), (2.5, 136.0)]), m.f('n_hair'), m.l('n_hair'), LW)
    for sx in (-1, 1):
        v.blob([(sx * 8.6, 146.0), (sx * 9.3, 145.6), (sx * 9.2, 143.2), (sx * 8.5, 141.8)], m.f('n_skin'), m.l('n_skin'), LI)
    if not m.S:
        v.blob(sym([(0, 141.0), (4.4, 140.2), (6.2, 138.4), (4.8, 136.2), (2.2, 135.6)]), c('n_skin', 1), None)   # うなじ
        for x in (-3.5, -1.2, 1.2, 3.6):
            v.line([(x, 141.5), (x * 1.05, 136.4)], c('n_hair'), 0.5)
        v.shape([(-3.0, 154.0, 's'), (0, 141.5, 'c'), (3.0, 154.0, 's')], c('n_hair', 1), None, op=0.6)   # 引き上げた毛の流れ
        for sx in (-1, 1):
            v.line([(sx * 7.6, 147.0), (sx * 4.0, 152.0), (sx * 2.0, 154.6)], c('n_hair', 1), 0.3)
    # ポニーテール
    # 結びから一度上へ跳ね、風下（凪の左＝マフラーと同じ側）へ流れて落ちる。頭の輪郭の外へ 1〜2cm 出る（背から尾が読める）
    pony = [(0, 154.2, 's'), (4.6, 157.6, 'c'), (8.4, 152.0, 'c'), (9.8, 142.0, 'c'), (9.6, 130.0, 'c'), (8.4, 120.0, 'c'), (7.0, 111.0, 's'), (4.6, 118.0, 'c'), (2.6, 128.0, 'c'), (-0.4, 140.0, 'c'), (-3.0, 150.0, 'c'), (-3.4, 155.8, 'c')]
    v.shape(pony, m.f('n_hair'), m.l('n_hair'), LW)
    if not m.S:
        v.line([(3.6, 153.0), (6.6, 146.0), (7.4, 134.0), (6.6, 121.0)], c('n_hair', 1), 0.6, op=0.8)
        v.line([(1.6, 154.0), (4.4, 147.0), (5.4, 138.0)], c('n_hairhi'), 0.45, op=0.85)
        v.line([(2.0, 142.0), (4.6, 126.0)], c('n_hair', 1), 0.3)
    # 結び：生成りの元結（紐を三巻き）
    v.poly([(-3.6, 152.4), (3.6, 152.4), (3.4, 154.6), (-3.4, 154.6)], m.f('n_band'), m.l('n_band'), LI)
    if not m.S:
        for xx in (-1.6, 0, 1.6):
            v.line([(xx, 152.5), (xx + 0.2, 154.5)], c('n_band', 1), 0.15)


# ───────────────────────── 三面 ─────────────────────────
def front(v, mode='color'):
    m = M(mode)
    saya(v, m)
    legs_front(v, m)
    pants(v, m)
    tag(v, m, 12.4, 84.6)
    tee_hem(v, m)
    jacket_body(v, m)
    tee_front(v, m)
    strap(v, m)
    arm(v, m, -1)
    arm(v, m, 1)
    v.blob([(-4.3, 136.5), (4.3, 136.5), (4.6, 129.5), (-4.6, 129.5)], m.f('n_skin'), m.l('n_skin'), LW)
    if not m.S:
        v.blob([(-4.3, 135.6), (4.3, 135.6), (4.6, 131), (-4.6, 131)], c('n_skin', 1), None)
    head_front(v, m)
    scarf_wrap(v, m)


def back(v, mode='color'):
    """v は mirror=True（遊び手から見て右＝凪の右）。座標は正面と同じ値で書く"""
    m = M(mode)
    legs_front(v, m, back=True)
    pants(v, m, back=True)
    tee_hem(v, m, back=True)
    jacket_body(v, m, back=True)
    arm(v, m, -1, back=True)
    arm(v, m, 1, back=True)
    strap(v, m, back=True)
    v.blob([(-4.3, 137.5), (4.3, 137.5), (4.6, 129.5), (-4.6, 129.5)], m.f('n_skin'), m.l('n_skin'), LW)
    head_front(v, m, back=True)
    scarf_wrap(v, m, back=True)
    saya(v, m, back=True)
    scarf_tails(v, m)


def side(v, mode='color'):
    """横（凪の左を見る。顔は遊び手から見て左＝ −x が前）"""
    m = M(mode)
    S = m.S
    # 柄（向こう側の右肩の上。頭に隠れる）
    v.poly([(6.2, 151.6), (8.2, 151.2), (9.8, 128.6), (7.6, 128.8)], m.f('n_tsuka'), m.l('n_ito'), LW)
    if not S:
        for i in range(6):
            y0 = 149.5 - i * 3.4
            x0 = 7.2 + (151.4 - y0) * 0.072
            v.poly([(x0, y0), (x0 + 0.9, y0 - 1.7), (x0, y0 - 3.4), (x0 - 0.9, y0 - 1.7)], c('n_ito'), None)
    # ポニーテール
    pony = [(4.6, 156.0, 's'), (8.6, 158.6, 'c'), (13.4, 157.4, 'c'), (15.6, 151.0, 'c'), (15.0, 142.0, 'c'), (13.2, 132.5, 'c'), (10.2, 122.0, 's'), (10.6, 129.0, 'c'), (11.2, 138.0, 'c'), (11.0, 146.0, 'c'), (8.6, 151.6, 'c'), (5.8, 152.6, 'c')]
    v.shape(pony, m.f('n_hair'), m.l('n_hair'), LW)
    if not S:
        v.line([(9.0, 156.4), (13.2, 153.4), (13.6, 143.0), (12.0, 132.0)], c('n_hairhi'), 0.45, op=0.85)
        v.line([(12.6, 150.0), (12.8, 140.0), (11.4, 130.0)], c('n_hair', 1), 0.5)
    # 尾（マフラー）：体の後ろへ流れる
    kx, ky = 6.0, 131.2
    for pts, w in (([(kx, ky), (8.6, 120.0), (12.6, 105.0), (17.4, 90.0), (22.6, 76.0), (27.6, 64.0)], 8.0), ([(kx, ky), (8.0, 121.0), (10.6, 110.0), (13.6, 98.0), (16.8, 87.0)], 7.4)):
        L, R = [], []
        n = len(pts)
        for i, (x, y) in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]; ln_ = math.hypot(dx, dy) or 1
            ww = w * (0.55 + 0.45 * i / (n - 1)) / 2
            L.append((x - dy / ln_ * ww, y + dx / ln_ * ww)); R.append((x + dy / ln_ * ww, y - dx / ln_ * ww))
        v.poly(L + list(reversed(R)), m.f('n_scarf'), m.l('n_scarf'), LW)
        if not S:
            v.line(pts, c('n_scarf', 1), w * 0.3, op=0.7)
    # 脚：靴下と靴
    v.blob([(-2.6, 21.6), (-2.5, 9.0), (4.4, 9.0), (3.9, 21.6)], m.f('n_sock'), m.l('n_sock'), LW, t=0.3)
    shoe = [(5.8, 0.2, 's'), (5.9, 4.5, 'c'), (5.2, 10.4, 's'), (1.2, 9.0, 'c'), (-3.0, 10.4, 's'), (-8.0, 8.2, 'c'), (-15.0, 5.4, 'c'), (-18.8, 3.4, 'c'), (-19.4, 0.4, 's')]
    v.shape(shoe, m.f('n_shoe'), m.l('n_shoe'), LW)
    v.blob([(-19.6, 0.2), (-19.4, 3.0), (6.0, 3.0), (6.0, 0.2), (-7, 0.0)], m.f('n_sole'), m.l('n_sole'), LW, t=0.2)
    if not S:
        v.line([(-19.4, 1.5), (6.0, 1.5)], c('n_sole', 1), 0.12)
        v.line([(-14.0, 5.6), (-9.0, 6.4), (-4.0, 6.0), (0.0, 5.0), (4.4, 4.2)], c('n_shoe', 3), LI)   # 側の継ぎ
        v.line([(-6.0, 8.6), (-3.4, 9.8)], c('n_jacket'), 0.35)
        v.line([(-8.2, 7.9), (-5.6, 9.2)], c('n_jacket'), 0.35)
        v.blob([(-14.0, 5.0), (-4.0, 5.6), (4.0, 4.0), (5.6, 3.2), (-18.0, 3.2)], c('n_shoe', 1), None)
    # 袴パンツ
    pts = [(-8.4, 99.2, 's'), (8.8, 99.2, 's'), (10.4, 92.0, 'c'), (10.6, 84.0, 'c'), (9.8, 70.0, 'c'), (10.2, 45.0, 'c'), (10.8, 21.6, 's'), (0, 20.8, 'c'), (-11.2, 21.6, 's'), (-10.4, 45.0, 'c'), (-9.4, 70.0, 'c'), (-9.0, 90.0, 'c')]
    v.shape(pts, m.f('n_hakama'), m.l('n_hakama'), LW)
    if not S:
        v.shape([(4.0, 99.0, 's'), (8.8, 99.2, 's'), (10.4, 92.0, 'c'), (10.6, 84.0, 'c'), (9.8, 70.0, 'c'), (10.2, 45.0, 'c'), (10.8, 21.6, 's'), (6.6, 21.4, 's'), (6.6, 45.0, 'c'), (6.4, 70.0, 'c'), (6.8, 86.0, 'c')], c('n_hakama', 1), None)
        v.line([(0.6, 99.0), (0.4, 88.0)], c('n_hakama', 3), LI)
        v.poly([(0.6, 99.0), (2.0, 99.0), (1.6, 88.2), (0.4, 88.0)], c('n_lining'), c('n_hakama', 3), LI)   # 脇あき
        v.line([(0.4, 88.0), (0.2, 21.8)], c('n_hakama', 3), LI)
        v.line([(-6.0, 70.0), (-8.6, 45.0), (-9.6, 23.0)], c('n_hakama', 2), LI, op=0.7)   # 膝の前へ落ちる山
        v.line([(-11.0, 23.2), (0, 22.4), (10.6, 23.2)], c('n_hakama', 2), 0.16, dash='0.8,0.5')
        # 腰板（背の当て）
        v.poly([(8.2, 96.0), (10.0, 96.0), (10.4, 86.0), (8.8, 86.0)], c('n_hakama', 2), c('n_hakama', 3), LI)
    tag(v, m, -3.6, 84.6)
    # T の裾
    v.blob([(-9.6, 101.0), (9.0, 101.0), (9.2, 97.0), (0, 96.6), (-9.6, 96.4)], m.f('n_tee'), m.l('n_tee'), LW, t=0.3)
    # 鞘（背の面に沿って）。こじりと風鈴
    v.poly([(8.0, 128.4), (10.4, 128.2), (14.6, 73.0), (13.0, 72.4)], m.f('n_saya'), m.l('n_saya'), LW)
    if not S:
        v.poly([(8.0, 128.4), (10.4, 128.2), (10.6, 125.4), (8.2, 125.6)], c('n_horn'), c('n_saya', 3), LI)
        v.poly([(13.6, 76.4), (15.0, 76.6), (14.6, 73.0), (13.0, 72.4)], c('n_horn'), c('n_saya', 3), LI)
        v.poly([(7.4, 129.2), (11.0, 129.0), (11.0, 128.2), (7.4, 128.4)], c('n_tsuba'), c('n_tsuba', 1), LI)
    furin(v, m, 14.2, 74.0)
    # 上着（ブルゾン。裾は絞る）
    jk = [(-5.4, 131.6, 's'), (-8.6, 127.0, 'c'), (-10.6, 119.0, 'c'), (-10.9, 110.0, 'c'), (-9.4, 100.4, 's'), (9.6, 100.2, 's'), (11.2, 110.0, 'c'), (11.0, 121.0, 'c'), (8.6, 128.6, 'c'), (6.2, 132.2, 's')]
    v.shape(jk, m.f('n_jacket'), m.l('n_jacket'), LW)
    if not S:
        v.poly([(-9.4, 100.4), (9.6, 100.2), (9.9, 102.8), (-9.8, 103.0)], '#3a4778', c('n_jacket', 3), LI)
        v.shape([(4.0, 128.0, 'c'), (8.6, 128.6, 'c'), (11.0, 121.0, 'c'), (11.2, 110.0, 'c'), (9.9, 102.8, 's'), (6.4, 102.8, 's'), (7.6, 112.0, 'c'), (7.4, 121.0, 'c')], c('n_jacket', 1), None)
        v.poly([(-5.4, 131.6), (-4.2, 131.4), (-8.0, 101.0), (-9.4, 100.6), (-10.6, 112), (-10.2, 120)], '#3a4778', c('n_jacket', 3), LI)   # 衿の帯
    # 肩掛けの帯（脇の下を通る）
    v.poly([(-9.8, 117.0), (-9.0, 114.4), (2.0, 102.6), (2.8, 105.4)], m.f('n_strap'), m.l('n_strap'), LW)
    v.poly([(2.0, 102.6), (2.8, 105.4), (10.0, 127.0), (7.6, 127.4)], m.f('n_strap'), m.l('n_strap'), LW)
    # 腕（凪の左＝藍の袖）
    hand(v, m, (-2.4, 79.8), (-3.8, 64.9), thumb=1)
    sl = [(-3.4, 128.6, 's'), (-5.0, 122.0, 'c'), (-5.2, 104.0, 'c'), (-5.0, 90.0, 'c'), (-5.4, 79.6, 's'), (1.0, 79.0, 's'), (1.8, 90.0, 'c'), (2.6, 104.0, 'c'), (4.2, 118.0, 'c'), (3.6, 127.4, 'c')]
    v.shape(sl, m.f('n_jacket'), m.l('n_jacket'), LW)
    if not S:
        v.poly([(-5.4, 79.6), (1.0, 79.0), (1.2, 82.8), (-5.2, 83.4)], '#3a4778', c('n_jacket', 3), LI)
        v.shape([(0.4, 126.0, 'c'), (3.6, 127.4, 'c'), (4.2, 118.0, 'c'), (2.6, 104.0, 'c'), (1.8, 90.0, 'c'), (1.2, 82.8, 's'), (-1.0, 83.0, 's'), (-0.2, 96.0, 'c'), (0.4, 112, 'c')], c('n_jacket', 1), None)
        v.line([(-5.0, 102.0), (-1.0, 100.0), (2.4, 101.6)], c('n_jacket', 3), LI)
        v.line([(-4.8, 87.0), (1.6, 86.0)], c('n_jacket', 3), LI * 0.8)
    # 首
    v.blob([(-4.7, 135.0), (-4.4, 129.0), (5.4, 129.6), (4.6, 137.0)], m.f('n_skin'), m.l('n_skin'), LW)
    # 頭（後頭部の髪 → 顔 → 横の房 → 前髪）
    v.blob([(-7.0, 155.6), (-2.0, 160.6), (4.6, 160.0), (8.8, 156.0), (9.9, 150.0), (9.4, 144.0), (7.6, 139.6), (5.2, 137.4), (2.6, 139.0), (0.6, 150.0), (-5.0, 154.0)], m.f('n_hair'), m.l('n_hair'), LW)
    skin = [(-7.4, 153.4, 'c'), (-8.3, 149.6, 'c'), (-8.45, 148.2, 'c'), (-7.95, 146.0, 'c'), (-8.6, 143.6, 'c'), (-9.5, 141.0, 's'), (-8.5, 140.0, 's'), (-8.65, 138.8, 'c'), (-8.1, 138.15, 's'),
            (-8.5, 137.4, 'c'), (-7.9, 136.4, 's'), (-7.55, 134.7, 'c'), (-5.8, 133.8, 'c'), (-2.5, 134.4, 'c'), (1.8, 137.6, 'c'), (3.4, 141.0, 'c'), (3.0, 150.0, 'c'), (-2.0, 153.8, 'c')]
    v.shape(skin, m.f('n_skin'), m.l('n_skin'), LW * 0.85)
    # 耳
    v.blob([(1.2, 146.4), (3.6, 146.8), (4.0, 143.6), (3.0, 141.2), (1.6, 141.8)], m.f('n_skin'), m.l('n_skin'), LI)
    if not S:
        v.line([(2.0, 145.6), (3.2, 145.6), (3.2, 143.0), (2.4, 142.6)], c('n_skin', 1), 0.3)
        v.shape([(-2.5, 134.4, 'c'), (1.8, 137.6, 'c'), (3.4, 141.0, 'c'), (2.2, 141.0, 'c'), (-0.4, 137.0, 'c'), (-4.4, 135.0, 'c')], c('n_skin', 1), None)
        # 目（横）
        v.blob([(-7.55, 145.9), (-6.0, 146.3), (-5.9, 144.6), (-7.2, 144.6)], '#fbf8f4', None)
        v.ellipse(-7.05, 145.35, 0.42, 1.0, c('n_iris', 1))
        v.ellipse(-7.0, 145.3, 0.2, 0.55, c('n_iris', 3))
        v.line([(-7.4, 144.8), (-6.7, 144.8)], c('n_horizon'), 0.1, smooth_=False)
        v.line([(-5.8, 146.5), (-6.9, 146.4), (-7.75, 145.85)], c('n_hair', 3), 0.32)
        v.line([(-7.6, 144.7), (-6.6, 144.5)], c('n_skin', 3), 0.12)
        v.line([(-5.0, 148.6), (-6.6, 148.7), (-7.9, 148.35)], c('n_hair'), 0.32)
        v.line([(-8.1, 138.15), (-7.3, 138.05)], c('n_skin', 3), 0.16)
    # 横の房（耳の前）
    v.shape([(0.4, 152.0, 'c'), (0.0, 146.0, 'c'), (-0.4, 140.0, 'c'), (-0.9, 135.2, 's'), (0.6, 138.6, 'c'), (1.4, 144.0, 'c'), (1.8, 150.0, 'c')], m.f('n_hair'), m.l('n_hair'), LI)
    # 前髪（横から：額の前へ垂れる房）
    bang = [(-6.6, 156.6, 'c'), (-8.8, 153.6, 'c'), (-9.6, 149.6, 'c'), (-9.2, 146.0, 's'), (-8.4, 148.6, 'c'), (-7.6, 147.0, 's'), (-7.0, 149.8, 'c'), (-4.0, 152.6, 'c'), (0.6, 155.6, 'c')]
    v.shape(bang, m.f('n_hair'), m.l('n_hair'), LW * 0.85)
    if not S:
        v.line([(-6.4, 157.6), (-3.0, 159.4), (1.0, 159.6)], c('n_hairhi'), 0.42)
        v.line([(1.6, 155.6), (5.6, 152.6), (8.0, 147.0)], c('n_hair', 1), 0.5)
        v.line([(7.8, 154.0), (8.6, 148.0), (7.0, 141.0)], c('n_hair', 1), 0.4)
        # 結び（元結）
    v.poly([(4.2, 154.2), (6.2, 156.6), (7.6, 155.4), (5.6, 153.0)], m.f('n_band'), m.l('n_band'), LI)
    # マフラーの巻き
    v.shape([(-6.2, 129.2, 's'), (-6.8, 132.2, 'c'), (-5.2, 134.6, 'c'), (0.0, 135.6, 'c'), (5.2, 136.2, 'c'), (6.6, 132.6, 'c'), (6.0, 128.6, 's'), (0, 127.6, 'c')], m.f('n_scarf'), m.l('n_scarf'), LW)
    v.blob([(4.4, 133.6), (7.8, 133.8), (8.6, 130.0), (5.6, 128.8)], m.f('n_scarf'), m.l('n_scarf'), LI)   # 結び目
    if not S:
        v.line([(-6.6, 131.0), (0, 130.4), (6.4, 131.0)], c('n_scarf', 3), LI)
        v.shape([(-6.2, 129.2, 's'), (-6.5, 130.8, 'c'), (0, 130.2, 'c'), (6.3, 130.8, 'c'), (6.0, 128.6, 's'), (0, 127.6, 'c')], c('n_scarf', 1), None)
