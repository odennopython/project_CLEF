# chars.py：ボス 5 体と雑魚 3 型の正面図（docs/94 §6・§7）。寸法は各関数の頭の表のとおり（cm、足元が原点）。
# 顔は凪の頭の座標で組み、sub_view で各人物の頭へ写す（目・眉・口の部品を共有し、形と色で差を出す）。
import math
from svg import sym, lerp, clip_x, sub_view, capsule
from palette import c
import face
import nagi

LW, LI = 0.32, 0.17


class M:
    def __init__(self, mode):
        self.S = mode.startswith('#'); self.mode = mode
    def f(self, n, i=0):
        return self.mode if self.S else c(n, i)
    def l(self, n):
        return None if self.S else c(n, 3)


def part(v, m, P, name, smooth=False, shade_x=None, t=0.45, i=0):
    """部品：形を塗り、shade_x より右（遊び手から見て）を陰1で塗る"""
    (v.blob if smooth else v.poly)(P, m.f(name, i), m.l(name), LW, **({'t': t} if smooth else {}))
    if not m.S and shade_x is not None:
        Q = clip_x(P, shade_x)
        if len(Q) >= 3:
            (v.blob if smooth else v.poly)(Q, c(name, 1), None, 0, **({'t': t} if smooth else {}))


def limb(v, m, a, b, ra, rb, name, shade=True):
    P = capsule(a, b, ra, rb, 8)
    part(v, m, P, name, smooth=False, shade_x=(a[0] + b[0]) / 2 + (ra + rb) * 0.18 if shade else None)


def hand_at(v, m, wrist, tip, skin, thumb=1):
    old = nagi.c
    # nagi.hand は 'n_skin' を引くので、色を差し替えて呼ぶ
    nm = nagi.M(m.mode if m.S else 'color')
    nagi_c = nagi.c
    nagi.c = lambda n, i=0: c(skin, i) if n == 'n_skin' else nagi_c(n, i)
    nm.f = lambda n, i=0: (m.mode if m.S else c(skin if n == 'n_skin' else n, i))
    nm.l = lambda n: (None if m.S else c(skin if n == 'n_skin' else n, 3))
    nagi.hand(v, nm, wrist, tip, thumb)
    nagi.c = nagi_c


def shoe(v, m, cx, name, sole=None, w=6.0, h=10.0, tabi=False):
    P = [(cx - w, 2.6), (cx - w * 0.95, h * 0.68), (cx - w * 0.62, h * 0.97), (cx, h), (cx + w * 0.62, h * 0.97), (cx + w * 0.95, h * 0.68), (cx + w, 2.6)]
    v.blob(P, m.f(name), m.l(name), LW, t=0.4)
    v.blob([(cx - w - 0.2, 0.2), (cx - w - 0.1, 2.8), (cx + w + 0.1, 2.8), (cx + w + 0.2, 0.2), (cx, 0)], m.f(sole or name, 0 if sole else 1), m.l(sole or name), LW, t=0.2)
    if tabi and not m.S:
        v.line([(cx + 0.6, 2.8), (cx + 0.9, h * 0.55)], c(name, 3), LI * 1.3)


def head(v, m, cx, top, hu, skin, hair_back=None, hair_front=None, face_pts=None, eyes=None, brows=None, mouth='neutral', extra=None, ears=True):
    """顔は凪の頭の座標（頭頂 158）で描く。hair_* は (w, m) を受ける関数"""
    w = sub_view(v, cx, top, hu)
    if hair_back:
        hair_back(w, m)
    if ears:
        for sx in (-1, 1):
            w.blob([(sx * 6.9, 146.2), (sx * 8.2, 146.0), (sx * 8.35, 143.4), (sx * 7.6, 141.6), (sx * 6.8, 142.2)], m.f(skin), m.l(skin), nagi.LI)
    fp = face_pts or nagi.FACE
    w.blob(fp, m.f(skin), m.l(skin), nagi.LW * 0.85, t=0.5)
    if not m.S:
        w.blob(cheek_shade(fp), c(skin, 1), None, t=0.5)
        if eyes:
            for sx in (-1, 1):
                eyes(w, sx * 3.15, nagi.EYE_Y, sx)
    if hair_front:
        hair_front(w, m)
    if not m.S:
        if brows:
            for sx in (-1, 1):
                brows(w, sx)
        w.poly([(0.05, 142.4), (0.5, 140.75), (0.0, 140.6)], c(skin, 1), None)
        w.line([(-0.22, 140.68), (0.32, 140.62)], c(skin, 3), 0.12)
        if mouth:
            km = c(skin, 3)
            if mouth == 'neutral':
                w.line([(-1.1, 137.95), (0, 137.8), (1.15, 138.0)], km, 0.19)
            elif mouth == 'sly':
                w.line([(-1.0, 137.85), (0.2, 137.8), (1.1, 138.25), (1.35, 138.5)], km, 0.2)
            elif mouth == 'flat':
                w.line([(-1.3, 137.8), (1.3, 137.8)], km, 0.22)
            elif mouth == 'wide':
                w.line([(-1.6, 137.9), (0, 137.7), (1.6, 137.9)], km, 0.26)
    if extra:
        extra(w, m)
    return w


def cheek_shade(fp, y_top=147.5):
    """顔の陰（光は遊び手から見て左上）：右の輪郭を目の高さから顎まで取り、内側へ細る三日月にする。
    凪の顔の陰（nagi.head_front）と同じ作り。縦の直線で割らない（自己批評 2 周目）"""
    half = [(x, y) for x, y in fp if x > 0.5 and y <= y_top]
    half.sort(key=lambda p: -p[1])
    if len(half) < 3:
        return half
    n = len(half)
    inner = []
    for i, (x, y) in enumerate(half):
        u = i / (n - 1)
        k = 0.86 - 0.1 * math.sin(math.pi * u)   # 頬の中ほどで一番太い
        inner.append((x * k, y + 0.4 * u))
    return half + list(reversed(inner))


def eyecols(name, horizon=None):
    a, b = c(name, 0), c(name, 1)
    return (a, b, '#ffffff' if False else a, '#1b1b26', horizon or '#ffffff')


# ═══════════════════════ ボス 1：番太（ばんた）═══════════════════════
# 身長 163（腰を少し曲げる）、6 頭身（1 頭 27.2）、肩幅 40。四角い箱の影（法被と、まっすぐな杖）
def banta(v, mode='color'):
    m = M(mode)
    H, HU = 163.0, 27.2
    # 杖（六尺 182cm、先に鉄の輪が二つ）
    v.poly([(-27.6, 4), (-26.0, 4), (-26.0, 186), (-27.6, 186)], m.f('b_wood'), m.l('b_wood'), LW)
    for y in (176, 170):
        v.ellipse(-26.8, y, 3.6, 3.6, 'none', m.f('b_ring') if not m.S else m.mode, 0.9)
    # 脚（藍の股引、細め）と靴（古いキャンバスのハイカット）
    for sx in (-1, 1):
        P = [(sx * 1.2, 80), (sx * 16.0, 82), (sx * 14.4, 40), (sx * 12.2, 9), (sx * 5.4, 9), (sx * 3.4, 40)]
        part(v, m, P, 'b_pants', shade_x=None if sx < 0 else 11.0)
        shoe(v, m, sx * 9.0, 'b_shoe', 'n_sole', w=5.9, h=13.0)
    # 拍子木（腰の紐から）
    if not m.S:
        v.line([(10.5, 84), (14.6, 70)], c('n_band'), 0.3)
    v.poly([(13.0, 70), (15.0, 70.5), (15.6, 52), (13.6, 51.6)], m.f('b_hyoshi'), m.l('b_hyoshi'), LW)
    v.poly([(15.6, 70.4), (17.6, 70.0), (18.0, 51.8), (16.0, 52.0)], m.f('b_hyoshi'), m.l('b_hyoshi'), LW)
    # 下のダボシャツ（生成り）の袖：前腕
    for sx in (-1, 1):
        limb(v, m, (sx * 24.0, 104), (sx * 26.0, 82), 4.6, 3.4, 'b_under')
    hand_at(v, m, (-26.0, 82.0), (-26.6, 68.0), 'b_skin', thumb=-1)
    hand_at(v, m, (26.0, 82.0), (26.8, 68.0), 'b_skin')
    # 杖を握る手（右手）を杖の上へ
    # 法被（四角い箱、腰まで。肘までの広い袖）
    body = [(-21.0, 135.5), (21.0, 135.5), (22.5, 84.0), (-22.5, 84.0)]
    part(v, m, body, 'b_happi', shade_x=13.0)
    for sx in (-1, 1):
        sl = [(sx * 19.5, 135.5), (sx * 31.0, 127.0), (sx * 33.0, 104.0), (sx * 21.0, 101.0), (sx * 21.0, 120.0)]
        part(v, m, sl, 'b_happi', shade_x=27.0 if sx > 0 else None)
    if not m.S:
        # 腰柄：生成りの二本の筋
        for y0 in (90.0, 86.4):
            v.poly([(-22.3, y0 + 1.8), (22.3, y0 + 1.8), (22.4, y0), (-22.4, y0)], c('n_band'), None)
        for sx in (-1, 1):
            v.poly([(sx * 32.6, 108.4), (sx * 21.0, 105.0), (sx * 21.0, 103.0), (sx * 32.9, 106.0)], c('n_band'), None)
    # 衿（藍の帯が前に下りる。白い縄目の点）
    for sx in (-1, 1):
        P = [(sx * 3.0, 138.0), (sx * 8.0, 137.0), (sx * 7.0, 84.0), (sx * 2.4, 84.0)]
        part(v, m, P, 'b_eri')
        if not m.S:
            for i in range(9):
                y = 132 - i * 5.6
                v.line([(sx * 4.0, y), (sx * 6.2, y - 1.6)], c('n_band'), 0.5)
    # 下の V（ダボシャツの胸元）
    v.poly([(-2.4, 135.0), (2.4, 135.0), (0, 118.0)], m.f('b_under'), m.l('b_under'), LI)
    # 首
    v.poly([(-5.4, 142), (5.4, 142), (5.8, 134), (-5.8, 134)], m.f('b_skin'), m.l('b_skin'), LW)
    # 杖を握る右手
    hand_at(v, m, (-22.8, 104.0), (-27.0, 94.0), 'b_skin', thumb=-1)
    # 頭：白い短髪、四角い白い口ひげ、太い白眉、糸目。捻り鉢巻
    top = H

    def hb(w, mm):
        w.blob(sym([(0, 159.2), (5.6, 158.8), (8.4, 155.6), (8.9, 150.0), (8.6, 144.0), (7.8, 140.5)]), mm.f('b_hair'), mm.l('b_hair'), nagi.LW)

    def hf(w, mm):
        w.blob(sym([(0, 158.6), (5.6, 158.0), (7.9, 154.6), (7.6, 151.6), (4.0, 152.6), (0, 152.4)]), mm.f('b_hair'), mm.l('b_hair'), nagi.LI)
        # 捻り鉢巻（生成りと藍）
        for i in range(10):
            x = -7.8 + i * 1.73
            w.poly([(x, 154.4), (x + 1.4, 154.8), (x + 1.8, 152.6), (x + 0.4, 152.2)], mm.f('n_band' if i % 2 == 0 else 'b_eri'), mm.l('b_eri'), nagi.LI)
        if not mm.S:
            # 太い白眉と、口ひげ（四角）
            for sx in (-1, 1):
                w.poly([(sx * 1.1, 148.0), (sx * 5.4, 148.8), (sx * 5.6, 147.4), (sx * 1.2, 146.8)], c('b_hair'), c('b_hair', 3), 0.12)
            w.blob([(-3.4, 140.0), (3.4, 140.0), (3.9, 137.6), (2.0, 138.2), (0, 138.6), (-2.0, 138.2), (-3.9, 137.6)], c('b_hair'), c('b_hair', 3), 0.14, t=0.3)
            # 法令線と目尻のしわ
            for sx in (-1, 1):
                w.line([(sx * 2.4, 141.6), (sx * 4.0, 139.0)], c('b_skin', 3), 0.13, op=0.8)
                w.line([(sx * 5.0, 145.6), (sx * 5.9, 144.8)], c('b_skin', 3), 0.11, op=0.8)
    face_b = sym([(0, 155.5), (5.9, 154.6), (7.4, 151.0), (7.6, 147.5), (7.5, 143.5), (7.2, 139.6), (6.4, 136.4), (4.4, 134.2), (1.8, 133.6), (0, 133.5)])
    head(v, m, 0, top, HU, 'b_skin', hb, hf, face_b,
         eyes=lambda w, x, y, s: face.eye_p(w, x, y, s, lid=0.95, lash=0.3),
         brows=None, mouth=None)


# ═══════════════════════ ボス 2：招き（まねき）═══════════════════════
# 身長 168、6.9 頭身（1 頭 24.4）、肩幅 35。上向きの三角（膝までの羽織＋額の面の耳＋上げた手）
def maneki(v, mode='color'):
    m = M(mode)
    H, HU = 168.0, 24.4
    # 脚（藍がかった深い青緑のワイドパンツ）と足袋のスニーカー
    for sx in (-1, 1):
        P = [(sx * 0.8, 84), (sx * 15.0, 86), (sx * 16.2, 14), (sx * 2.6, 14)]
        part(v, m, P, 'm_pants', shade_x=11.0 if sx > 0 else None)
        shoe(v, m, sx * 9.4, 'm_shoe', 'm_shoe', w=5.4, h=10.5, tabi=True)
    # 羽織（膝まで。前は開き、内に生成りのハイネックのニット）
    v.poly([(-7.0, 141), (7.0, 141), (8.4, 92), (-8.4, 92)], m.f('m_knit'), m.l('m_knit'), LW)
    v.poly([(-8.4, 96), (8.4, 96), (8.0, 88), (-8.0, 88)], m.f('m_pants'), m.l('m_pants'), LI)   # 帯（細い）
    for sx in (-1, 1):
        P = [(sx * 6.5, 141.5), (sx * 17.6, 136.5), (sx * 21.0, 96.0), (sx * 22.6, 52.0), (sx * 9.6, 50.0), (sx * 7.4, 92.0)]
        part(v, m, P, 'm_haori', shade_x=15.0 if sx > 0 else None)
        if not m.S:
            v.poly([(sx * 6.5, 141.5), (sx * 9.0, 141.0), (sx * 11.4, 50.4), (sx * 9.6, 50.0)], c('m_haori', 2), None)   # 衿
    # 右腕（下ろす。袂が垂れる）
    v.poly([(-17.6, 136.5), (-27.5, 126.0), (-30.0, 88.0), (-19.6, 86.0), (-20.0, 120.0)], m.f('m_haori'), m.l('m_haori'), LW)
    limb(v, m, (-24.8, 96), (-25.8, 80), 3.4, 2.8, 'm_tekko')
    hand_at(v, m, (-25.8, 80.0), (-26.4, 66.0), 'm_skin', thumb=-1)
    # 逆手の小太刀（右）：刃は前腕に沿って上へ
    v.poly([(-27.6, 70.0), (-26.4, 70.0), (-23.6, 102.0), (-24.4, 102.4)], m.f('c_blade'), m.l('c_blade'), LI)
    v.ellipse(-26.6, 63.8, 1.3, 1.3, m.f('m_bell'), m.l('m_bell'), 0.12)
    # 左腕（上げる。袂が肘へ落ちて、生成りの手甲が見える＝どちらの手かが遠目に読める）
    v.poly([(17.6, 136.5), (24.5, 134.0), (27.0, 128.0), (19.0, 118.0), (16.0, 126.0)], m.f('m_haori'), m.l('m_haori'), LW)
    v.poly([(19.0, 130.5), (27.0, 128.0), (29.5, 116.0), (25.0, 104.0), (19.5, 112.0)], m.f('m_haori', 1), m.l('m_haori'), LW)   # 落ちた袂
    limb(v, m, (24.6, 128.0), (22.6, 156.0), 3.6, 3.0, 'm_tekko')
    hand_at(v, m, (22.6, 156.0), (21.6, 170.0), 'm_skin')
    v.poly([(20.6, 168.0), (21.8, 168.0), (24.2, 146.0), (23.4, 145.6)], m.f('c_blade'), m.l('c_blade'), LI)
    v.ellipse(21.4, 172.2, 1.3, 1.3, m.f('m_bell'), m.l('m_bell'), 0.12)
    # 首
    v.poly([(-4.4, 146), (4.4, 146), (4.6, 139), (-4.6, 139)], m.f('m_skin'), m.l('m_skin'), LW)

    def hb(w, mm):
        w.blob(sym([(0, 160.4), (5.8, 159.8), (8.8, 156.0), (9.4, 149.0), (9.2, 141.0), (8.6, 136.2), (6.2, 135.4)]), mm.f('m_hair'), mm.l('m_hair'), nagi.LW)

    def hf(w, mm):
        # 揃えた前髪（眉の上で一直線）、顎のボブ
        w.shape([(-8.3, 149.2, 's'), (8.3, 149.2, 's'), (8.6, 154.0, 'c'), (5.6, 158.8, 'c'), (0, 160.0, 'c'), (-5.6, 158.8, 'c'), (-8.6, 154.0, 'c')], mm.f('m_hair'), mm.l('m_hair'), nagi.LW * 0.85)
        for sx in (-1, 1):
            w.shape([(sx * 7.0, 150.0, 'c'), (sx * 9.0, 146.0, 'c'), (sx * 8.9, 139.0, 'c'), (sx * 8.6, 135.6, 's'), (sx * 6.4, 136.4, 's'), (sx * 6.6, 143.0, 'c')], mm.f('m_hair'), mm.l('m_hair'), nagi.LI)
        if not mm.S:
            w.line([(-6.6, 155.6), (-3.0, 156.6), (0, 156.8)], '#3c5560', 0.4)
            w.ellipse(-4.4, 143.2, 0.22, 0.22, '#5a3a3a')   # 泣きぼくろ
        # 猫の面（額の上へ上げ、斜め 24°）
        mx, my = 3.8, 160.6
        w.blob([(mx - 4.6, my - 1.6), (mx - 4.2, my + 2.4), (mx - 1.4, my + 4.2), (mx + 2.2, my + 4.0), (mx + 4.6, my + 1.6), (mx + 4.2, my - 2.4), (mx, my - 3.6)], mm.f('m_mask'), mm.l('m_mask'), nagi.LW)
        for ex, ey, d in ((mx - 3.2, my + 3.4, -1), (mx + 2.4, my + 4.0, 1)):
            w.poly([(ex - 1.5, ey - 0.4), (ex + d * 0.6, ey + 3.8), (ex + 1.6, ey + 0.2)], mm.f('m_ear'), mm.l('m_ear'), nagi.LI)
        if not mm.S:
            for ex in (mx - 1.9, mx + 1.9):
                w.line([(ex - 0.8, my + 0.6), (ex + 0.8, my + 0.2)], '#2a2630', 0.4)
            w.ellipse(mx - 3.0, my - 1.0, 0.7, 0.35, c('m_ear'), op=0.9)
            w.ellipse(mx + 3.0, my - 1.2, 0.7, 0.35, c('m_ear'), op=0.9)
    face_m = sym([(0, 155.5), (5.6, 154.6), (7.2, 151.0), (7.35, 147.5), (7.0, 144.0), (6.2, 140.9), (4.8, 138.2), (2.9, 135.5), (1.2, 133.9), (0, 133.6)])
    head(v, m, 0, H, HU, 'm_skin', hb, hf, face_m,
         eyes=lambda w, x, y, s: face.eye_p(w, x, y, s, w=1.75, top=1.25, tilt=0.55, iris=(1.05, 1.3), pupil=(0.22, 0.7), horizon=False,
                                            cols=(c('m_iris'), c('m_iris', 1), '#f0c86a', '#2a1a0c', '#ffffff'), lash=0.38),
         brows=lambda w, s: face.brow(w, s, inner=(1.4, 148.0), mid=(3.3, 148.5), outer=(5.2, 148.6), w=0.24, col=c('m_hair')), mouth='sly')
    if not m.S:
        w = sub_view(v, 0, H, HU)
        w.line([(-0.6, 137.5), (0.6, 137.5)], c('m_lip'), 0.22)


# ═══════════════════════ ボス 3：椋（むく）═══════════════════════
# 身長 182、7.3 頭身（1 頭 25）、肩幅 40。傘の形（つば広の帽子＋ふくらはぎまでの外套）と、斜めの長い竿
def muku(v, mode='color'):
    m = M(mode)
    H, HU = 182.0, 25.0
    # 竿（祭具。長さ 260、先に橙の石突）を斜めに
    a, b = (-40.0, 230.0), (22.0, 6.0)
    v.poly(capsule(a, b, 1.3, 1.5, 4), m.f('k_pole'), m.l('k_pole'), LW)
    v.poly(capsule(a, lerp(a, b, 0.05), 1.9, 1.9, 4), m.f('k_orange'), m.l('k_orange'), LW)
    for sx in (-1, 1):
        P = [(sx * 1.0, 56), (sx * 12.8, 56), (sx * 12.4, 14), (sx * 3.6, 14)]
        part(v, m, P, 'k_pants')
        v.blob([(sx * 3.0, 0.2), (sx * 3.2, 16), (sx * 13.0, 16), (sx * 14.0, 0.2)], m.f('k_boot'), m.l('k_boot'), LW, t=0.2)
    # 外套（A 形、ふくらはぎまで。前は留めて、裾だけ割れる）
    coat = [(-7.0, 156), (7.0, 156), (19.6, 148.0), (21.0, 120.0), (25.0, 44.0), (2.0, 41.0), (0, 60.0), (-2.0, 41.0), (-25.0, 44.0), (-21.0, 120.0), (-19.6, 148.0)]
    part(v, m, coat, 'k_coat', shade_x=12.0)
    if not m.S:
        v.line([(0, 154), (0, 60)], c('k_coat', 3), LI)
        for i in range(5):
            v.ellipse(-1.6, 140 - i * 15, 0.7, 0.7, c('k_coat', 3))
        v.line([(-20.0, 110.0), (20.0, 110.0)], c('k_coat', 2), 0.9, op=0.6)   # 腰の切り替え
        v.line([(9.0, 100.0), (16.0, 60.0)], c('k_coat', 3), LI)
        v.line([(-9.0, 100.0), (-15.0, 62.0)], c('k_coat', 3), LI)
    # 腕（外套の袖、長い）
    for sx in (-1, 1):
        sl = [(sx * 19.6, 148.0), (sx * 27.0, 138.0), (sx * 30.6, 96.0), (sx * 23.4, 94.0), (sx * 21.0, 132.0)]
        part(v, m, sl, 'k_coat', shade_x=27.0 if sx > 0 else None)
    hand_at(v, m, (-27.0, 95.0), (-28.0, 80.0), 'k_skin', thumb=-1)
    hand_at(v, m, (27.0, 95.0), (28.0, 80.0), 'k_skin')
    # 襟（白い斑の衿。ムクドリの胸）
    for sx in (-1, 1):
        P = [(sx * 3.0, 160.0), (sx * 10.0, 157.0), (sx * 19.0, 148.0), (sx * 12.0, 141.0), (sx * 1.0, 136.0)]
        part(v, m, P, 'k_coat', i=2)
        if not m.S:
            for j, (dx, dy) in enumerate(((5, 150), (8, 147), (11, 146), (6, 144), (14, 147), (9, 152), (3.6, 146), (12.6, 150))):
                v.ellipse(sx * dx, dy, 0.85 if j % 3 else 1.1, 0.7, c('k_speck'))
    # 首の橙の紐
    if not m.S:
        v.line([(-4.6, 158), (0, 151), (4.6, 158)], c('k_orange'), 0.5)
    v.poly([(-4.6, 164), (4.6, 164), (4.8, 156), (-4.8, 156)], m.f('k_skin'), m.l('k_skin'), LW)

    def hb(w, mm):
        w.blob(sym([(0, 158.6), (6.0, 158.0), (8.6, 154.6), (8.9, 149.0), (8.6, 143.0), (7.6, 139.6)]), mm.f('k_hair'), mm.l('k_hair'), nagi.LW)

    def hf(w, mm):
        # 短い髪に白い斑の房、つば広の帽子（つばの半径 21cm、少し前下がり）
        for sx in (-1, 1):
            w.shape([(sx * 6.8, 152.0, 'c'), (sx * 8.4, 148.0, 'c'), (sx * 8.2, 142.0, 's'), (sx * 6.8, 145.0, 'c')], mm.f('k_hair'), mm.l('k_hair'), nagi.LI)
        if not mm.S:
            for dx, dy in ((7.4, 151.6), (8.0, 149.2), (7.0, 147.6), (8.2, 146.4)):   # 横の髪の白い斑（ムクドリの頬）
                w.ellipse(dx, dy, 0.45, 0.35, c('k_speck'))
        w.blob([(-7.6, 161.0), (-7.0, 168.6), (0, 170.4), (7.0, 168.6), (7.6, 161.0)], mm.f('k_hat'), mm.l('k_hat'), nagi.LW)
        w.poly([(-7.7, 161.4), (7.7, 161.4), (7.6, 163.6), (-7.6, 163.6)], mm.f('k_orange'), mm.l('k_orange'), nagi.LI)
        brim = [(-22.0, 158.6), (-12.0, 161.8), (0, 162.6), (12.0, 161.8), (22.0, 158.6), (12.0, 159.0), (0, 158.6), (-12.0, 159.0)]
        w.blob(brim, mm.f('k_hat'), mm.l('k_hat'), nagi.LW, t=0.35)
        if not mm.S:
            w.blob([(-7.3, 156.6), (0, 154.8), (7.3, 156.6), (7.4, 158.6), (-7.4, 158.6)], c('k_skin', 1), None, t=0.3, op=0.8)   # つばの影
            for sx in (-1, 1):   # 無精ひげの陰
                w.blob([(sx * 1.0, 136.6), (sx * 4.4, 137.6), (sx * 5.6, 139.6), (sx * 3.0, 134.6), (sx * 0.8, 134.0)], c('k_skin', 1), None, op=0.6)
                w.line([(sx * 5.0, 145.4), (sx * 5.9, 144.6)], c('k_skin', 3), 0.1)
    face_k = sym([(0, 155.5), (5.5, 154.6), (7.0, 151.0), (7.1, 147.5), (6.9, 143.0), (6.4, 139.0), (5.4, 135.8), (3.6, 133.4), (1.6, 132.4), (0, 132.2)])
    head(v, m, 0, H, HU, 'k_skin', hb, hf, face_k,
         eyes=lambda w, x, y, s: face.eye_p(w, x, y, s, w=1.55, lid=0.45, iris=(0.85, 1.0), horizon=False, cols=('#5c5650', '#3c3834', '#8a8278', '#1a1816', '#fff'), lash=0.3, lower='full'),
         brows=lambda w, s: face.brow(w, s, inner=(1.4, 147.8), mid=(3.3, 148.1), outer=(5.2, 147.6), w=0.3, col=c('k_hair')), mouth='flat')


# ═══════════════════════ ボス 4：纏持ち（まといもち）═══════════════════════
# 身長 190、7.3 頭身（1 頭 26）、肩幅 50。逆三角＋頭上の大きな塊（纏）。夜の雨で反射材が閃く
def matoi(v, mode='color'):
    m = M(mode)
    H, HU = 190.0, 26.0
    # 纏の竿（手から 150、全長 200）と頭（陀志と馬簾）
    v.poly([(19.0, 120), (21.6, 120), (21.6, 272), (19.0, 272)], m.f('o_pole'), m.l('o_pole'), LW)
    # 馬簾：48 本の細い短冊（ここでは 16 本で形を見せる）。白、先が紫
    for i in range(16):
        u = i / 15
        x0 = 20.3 - 22 + u * 44
        sway = (u - 0.5) * 8
        v.poly([(x0 - 1.2, 272), (x0 + 1.2, 272), (x0 + 1.2 + sway, 212), (x0 - 1.2 + sway, 212)], m.f('o_matoi', 1 if i % 2 else 0), m.l('o_matoi'), LI)
        if not m.S:
            v.poly([(x0 - 1.2 + sway * 0.9, 220), (x0 + 1.2 + sway * 0.9, 220), (x0 + 1.2 + sway, 212), (x0 - 1.2 + sway, 212)], c('o_hanten'), None)
    v.poly([(4.0, 272), (36.6, 272), (36.6, 278), (4.0, 278)], m.f('o_hanten'), m.l('o_hanten'), LW)
    v.poly([(10.0, 278), (30.6, 278), (28.0, 298), (12.6, 298)], m.f('o_matoi'), m.l('o_matoi'), LW)
    v.ellipse(20.3, 306, 8.4, 8.4, m.f('o_matoi'), m.l('o_matoi'), LW)
    if not m.S:
        for d in (-2.6, 2.6):   # 井桁（組の紋。凪の紋の斜線とは重ねない）
            v.line([(20.3 + d, 299.6), (20.3 + d, 312.4)], c('o_hanten'), 0.9, smooth_=False)
            v.line([(14.0, 306 + d), (26.6, 306 + d)], c('o_hanten'), 0.9, smooth_=False)
    # 脚：ニッカ（大きく膨らむ）と長い足袋（ふくらはぎまで）
    for sx in (-1, 1):
        nk = [(sx * 1.0, 92), (sx * 19.0, 94), (sx * 24.0, 62), (sx * 20.0, 36), (sx * 6.0, 34), (sx * 2.0, 60)]
        part(v, m, nk, 'o_nikka', smooth=True, shade_x=16 if sx > 0 else None)
        v.blob([(sx * 6.2, 38), (sx * 17.6, 38), (sx * 17.0, 2.6), (sx * 5.6, 2.6)], m.f('o_tabi'), m.l('o_tabi'), LW, t=0.2)
        v.blob([(sx * 4.8, 0.2), (sx * 4.9, 3.2), (sx * 18.4, 3.2), (sx * 18.6, 0.2)], m.f('o_tabi', 1), m.l('o_tabi'), LW, t=0.2)
        if not m.S:
            v.line([(sx * 11.5, 3.2), (sx * 11.4, 9.0)], c('o_tabi', 3), 0.3)
            for yy in (34, 30, 26, 22):
                v.ellipse(sx * 17.2, yy, 0.45, 0.45, '#b8b2c4')   # こはぜ
    # 内着
    v.poly([(-9, 158), (9, 158), (10, 92), (-10, 92)], m.f('o_inner'), m.l('o_inner'), LW)
    # 半纏（腰まで、筒袖）
    for sx in (-1, 1):
        P = [(sx * 7.6, 160.0), (sx * 25.0, 152.0), (sx * 25.6, 90.0), (sx * 9.4, 90.0)]
        part(v, m, P, 'o_hanten', shade_x=17 if sx > 0 else None)
        if not m.S:
            v.poly([(sx * 7.6, 160.0), (sx * 11.4, 159.0), (sx * 12.6, 90.0), (sx * 9.4, 90.0)], c('o_hanten', 2), None)   # 衿
            v.poly([(sx * 9.4, 95.0), (sx * 25.6, 95.0), (sx * 25.6, 92.0), (sx * 9.4, 92.0)], c('o_refl'), c('o_hanten', 3), LI)   # 裾の反射材
            for k in range(4):   # 刺し子の目（斜めの格子）
                y = 140 - k * 12
                v.line([(sx * 14.0, y), (sx * 22.0, y - 6)], c('o_hanten', 2), 0.25, op=0.7)
    # 腕：左は下ろす、右は纏を握って上へ
    sl = [(-25.0, 152.0), (-34.0, 140.0), (-35.6, 102.0), (-26.0, 100.0), (-25.0, 130.0)]
    part(v, m, sl, 'o_hanten')
    if not m.S:
        v.poly([(-35.8, 106), (-26.0, 104), (-26.0, 101), (-35.7, 103)], c('o_refl'), None)
    hand_at(v, m, (-31.0, 101.0), (-31.6, 84.0), 'o_skin', thumb=-1)
    sr = [(25.0, 152.0), (32.0, 150.0), (27.4, 124.0), (21.0, 126.0), (22.6, 140.0)]
    part(v, m, sr, 'o_hanten', shade_x=26)
    limb(v, m, (24.6, 125.0), (20.6, 116.0), 3.8, 3.4, 'o_skin')
    hand_at(v, m, (20.8, 120.0), (20.0, 134.0), 'o_skin')
    # 首の手拭い
    v.poly([(-6.8, 170), (6.8, 170), (7.4, 160), (-7.4, 160)], m.f('o_skin'), m.l('o_skin'), LW)
    v.blob([(-9.0, 163.0), (0, 158.6), (9.0, 163.0), (8.4, 158.0), (2.0, 150.0), (-2.0, 150.0), (-8.4, 158.0)], m.f('o_tenugui'), m.l('o_tenugui'), LW, t=0.35)

    def hb(w, mm):
        w.blob(sym([(0, 159.6), (5.6, 159.2), (7.8, 156.4), (8.2, 151.0), (7.6, 146.0)]), mm.f('o_hair'), mm.l('o_hair'), nagi.LW)

    def hf(w, mm):
        w.shape([(-7.4, 152.6, 's'), (-5.0, 155.0, 'c'), (0, 155.6, 'c'), (5.0, 155.0, 'c'), (7.4, 152.6, 's'), (7.6, 157.0, 'c'), (4.4, 159.8, 'c'), (0, 160.2, 'c'), (-4.4, 159.8, 'c'), (-7.6, 157.0, 'c')], mm.f('o_hair'), mm.l('o_hair'), nagi.LW * 0.85)
        if not mm.S:
            for sx in (-1, 1):   # 刈り上げの側の陰
                w.blob([(sx * 7.6, 152.0), (sx * 8.2, 147.0), (sx * 7.6, 145.0), (sx * 7.0, 150.0)], c('o_hair'), None, op=0.4)
                w.blob([(sx * 1.2, 147.0), (sx * 5.6, 147.4), (sx * 6.4, 146.0), (sx * 1.4, 145.8)], c('o_skin', 2), None, op=0.55)   # 眉の下のくぼみ
    face_o = sym([(0, 155.5), (6.2, 154.8), (7.8, 151.0), (8.0, 147.0), (7.9, 142.6), (7.6, 138.8), (6.6, 135.4), (4.6, 133.2), (2.0, 132.6), (0, 132.5)])
    head(v, m, 0, H, HU, 'o_skin', hb, hf, face_o,
         eyes=lambda w, x, y, s: face.eye_p(w, x, y - 0.3, s, w=1.5, top=0.85, bot=-0.7, iris=(0.8, 0.9), horizon=False, cols=('#4a3a30', '#2e241e', '#6e5a4a', '#120e0c', '#fff'), lash=0.36),
         brows=lambda w, s: face.brow(w, s, inner=(1.0, 147.0), mid=(3.2, 147.6), outer=(5.6, 147.3), w=0.7, col=c('o_hair')), mouth='wide')


# ═══════════════════════ ボス 5：無風（むふう）═══════════════════════
# 身長 178、7.1 頭身（1 頭 25）、肩幅 38。細い縦の一本：何も揺れない。凪と同じ型の上着を鏡に（左袖だけ白）
def mufu(v, mode='color', phase=1):
    m = M(mode)
    H, HU = 178.0, 25.0
    # 髪（背の長い髪：腰まで）
    v.blob([(-9.0, 160), (9.0, 160), (8.6, 98), (0, 94), (-8.6, 98)], m.f('f_hair', 1), m.l('f_hair'), LW, t=0.3)
    # 脚：くるぶしまでの広い袴パンツ（凪の袴パンツの丈を伸ばした形）
    for sx in (-1, 1):
        P = [(0.0, 104.0), (sx * 16.6, 104.0), (sx * 17.4, 70.0), (sx * 18.6, 6.0), (sx * 1.2, 6.0), (sx * 0.8, 70.0)]
        part(v, m, P, 'f_pants', shade_x=13.0 if sx > 0 else None)
        shoe(v, m, sx * 9.6, 'f_shoe', 'f_shoe', w=5.6, h=8.0)
    # 刀：左の腰（居合の差し方）。鞘は後ろへ下がる
    v.poly([(14.0, 102), (17.4, 101), (32.0, 46), (29.4, 45.4)], m.f('f_saya'), m.l('f_saya'), LW)
    v.poly([(15.0, 102), (17.0, 104), (12.0, 126), (9.8, 124)], m.f('n_tsuka'), m.l('n_ito'), LW)
    v.poly([(12.8, 104.2), (19.2, 101.8), (19.6, 103.2), (13.2, 105.6)], m.f('n_tsuba'), m.l('n_tsuba'), LI)
    # 上着：凪と同じ型（短丈・落ちた肩・前は開き）を灰青で
    v.poly([(-5.2, 150), (5.2, 150), (5.8, 106), (-5.8, 106)], m.f('f_white'), m.l('f_white'), LI)
    for sx in (-1, 1):
        P = [(sx * 7.0, 152.0), (sx * 20.0, 147.0), (sx * 21.0, 128.0), (sx * 19.8, 106.0), (sx * 8.6, 105.6), (sx * 8.0, 150.4)]
        part(v, m, P, 'f_jacket', shade_x=15.6 if sx > 0 else None)
        if not m.S:
            v.poly([(sx * 8.0, 150.4), (sx * 8.6, 105.6), (sx * 5.8, 105.8), (sx * 5.0, 151.0)], c('f_jacket', 2), None)
    # 右腕（灰青の袖）と左腕（師の羽織の生成りの袖）
    for sx, nm in ((-1, 'f_jacket'), (1, 'f_white')):
        sl = [(sx * 20.0, 147.0), (sx * 25.0, 138.0), (sx * 28.4, 98.0), (sx * 22.8, 96.6), (sx * 20.8, 130.0)]
        part(v, m, sl, nm, shade_x=25.0 if sx > 0 else None)
        hand_at(v, m, (sx * 25.8, 97.0), (sx * 26.6, 82.0), 'f_skin', thumb=sx)
    if phase == 2 and not m.S:
        # 第二形：白い襷で袖をたすき掛け（前で X）
        v.line([(-19.0, 146.0), (16.0, 108.0)], c('f_tasuki'), 2.2)
        v.line([(19.0, 146.0), (-16.0, 108.0)], c('f_tasuki'), 2.2)
    # 首と、首に吊った風鈴の舌（真鍮）
    v.poly([(-4.6, 158), (4.6, 158), (4.9, 150), (-4.9, 150)], m.f('f_skin'), m.l('f_skin'), LW)
    if not m.S:
        v.line([(-4.4, 152.0), (0, 140.0), (4.4, 152.0)], '#5d6274', 0.15)
    v.poly([(-0.8, 140.4), (0.8, 140.4), (0.8, 136.4), (-0.8, 136.4)], m.f('f_brass'), m.l('f_brass'), LI)

    def hf(w, mm):
        # 真ん中で分けた長い前髪（目にかかる手前で止まる）。横の長い房は胸まで、まっすぐ
        w.blob(sym([(0, 160.3), (5.2, 159.8), (7.9, 157.0), (8.5, 152.0), (8.0, 148.0), (6.0, 150.4), (3.0, 153.6), (0.6, 155.8)]), mm.f('f_hair'), mm.l('f_hair'), nagi.LW * 0.85)
        for sx in (-1, 1):
            w.poly([(sx * 6.6, 152.0), (sx * 8.6, 150.0), (sx * 8.4, 118.0), (sx * 6.2, 117.0), (sx * 6.6, 136.0)], mm.f('f_hair'), mm.l('f_hair'), nagi.LI)
        if not mm.S:
            w.line([(-6.4, 156.4), (-3.4, 157.6), (-0.6, 157.4)], '#ffffff', 0.35, op=0.7)
            w.line([(0, 160.2), (0, 155.8)], c('f_hair', 2), 0.16)
    face_f = sym([(0, 155.5), (5.5, 154.6), (7.0, 151.0), (7.1, 147.5), (6.85, 144.0), (6.3, 140.6), (5.1, 137.6), (3.2, 134.6), (1.3, 133.0), (0, 132.8)])
    head(v, m, 0, H, HU, 'f_skin', None, hf, face_f,
         eyes=lambda w, x, y, s: face.eye_p(w, x, y, s, w=1.7, top=1.0, bot=-0.85, lid=0.42, tilt=0.2, iris=(0.95, 1.1), horizon=False,
                                            cols=(c('f_iris'), c('f_iris', 1), '#cfd6de', '#3a404c', '#fff'), sparkle=0, lash=0.3),
         brows=lambda w, s: face.brow(w, s, inner=(1.4, 148.0), mid=(3.3, 148.3), outer=(5.3, 148.3), w=0.22, col=c('f_hair', 2)), mouth='flat')


# ═══════════════════════ 雑魚 1：定速会の若衆 ═══════════════════════
# 身長 172、6.9 頭身（1 頭 25）。長方形：腰までの法被（猩々緋、藍の衿、白い腰柄）と、まっすぐな杖
def teisoku(v, mode='color'):
    m = M(mode)
    H, HU = 172.0, 25.0
    v.poly([(-25.8, 4), (-24.2, 4), (-24.2, 186), (-25.8, 186)], m.f('b_wood'), m.l('b_wood'), LW)
    v.ellipse(-25.0, 178, 3.4, 3.4, 'none', m.f('b_ring') if not m.S else m.mode, 0.9)
    for sx in (-1, 1):
        P = [(sx * 1.0, 92), (sx * 15.4, 92), (sx * 13.4, 12), (sx * 3.8, 12)]
        part(v, m, P, 't_pants', shade_x=10.0 if sx > 0 else None)
        shoe(v, m, sx * 8.8, 'c_shoe', 'n_sole', w=5.6, h=10.0)
    v.poly([(-8, 150), (8, 150), (8.6, 90), (-8.6, 90)], m.f('t_inner'), m.l('t_inner'), LW)
    for sx in (-1, 1):
        P = [(sx * 6.4, 151.0), (sx * 19.4, 146.0), (sx * 20.6, 90.0), (sx * 8.0, 90.0)]
        part(v, m, P, 't_happi', shade_x=14.6 if sx > 0 else None)
        sl = [(sx * 19.4, 146.0), (sx * 28.0, 138.0), (sx * 30.0, 116.0), (sx * 20.4, 114.0)]
        part(v, m, sl, 't_happi', shade_x=26.0 if sx > 0 else None)
        limb(v, m, (sx * 24.2, 116), (sx * 25.0, 96), 3.4, 2.8, 't_skin')
        if not m.S:
            v.poly([(sx * 6.4, 151.0), (sx * 9.4, 150.4), (sx * 10.6, 90.0), (sx * 8.0, 90.0)], c('t_eri'), None)
            for y0 in (98.0, 94.4):
                v.poly([(sx * 8.0, y0 + 1.6), (sx * 20.5, y0 + 1.6), (sx * 20.5, y0), (sx * 8.0, y0)], c('n_band'), None)
            v.poly([(sx * 29.8, 120.0), (sx * 20.4, 118.0), (sx * 20.4, 116.2), (sx * 30.0, 118.2)], c('n_band'), None)
    hand_at(v, m, (-25.0, 96.0), (-25.6, 82.0), 't_skin', thumb=-1)
    hand_at(v, m, (25.0, 96.0), (25.6, 82.0), 't_skin')
    v.poly([(-4.4, 156), (4.4, 156), (4.7, 149), (-4.7, 149)], m.f('t_skin'), m.l('t_skin'), LW)

    def hf(w, mm):
        w.blob(sym([(0, 160.0), (5.4, 159.4), (8.0, 156.4), (8.4, 151.0), (7.6, 148.0), (4.0, 151.4), (0, 151.0)]), mm.f('t_hair'), mm.l('t_hair'), nagi.LI)
        for i in range(10):
            x = -8.0 + i * 1.78
            w.poly([(x, 155.4), (x + 1.4, 155.8), (x + 1.8, 153.4), (x + 0.4, 153.0)], mm.f('n_band' if i % 2 == 0 else 't_happi'), mm.l('t_eri'), nagi.LI)
    head(v, m, 0, H, HU, 't_skin', None, hf, None,
         eyes=lambda w, x, y, s: face.eye_p(w, x, y, s, w=1.6, top=0.95, iris=(0.9, 1.05), horizon=False, cols=('#4a3a34', '#2e2420', '#7a6050', '#120e0c', '#fff')),
         brows=lambda w, s: face.brow(w, s, inner=(1.2, 147.6), mid=(3.2, 148.3), outer=(5.2, 148.0), w=0.4, col=c('t_hair')), mouth='flat')


# ═══════════════════════ 雑魚 2：猫足 ═══════════════════════
# 身長 160、6.7 頭身（1 頭 23.8）。小さく低い三角：角の立った頭巾（耳）、口元の覆い、逆手の二刀
def neko(v, mode='color'):
    m = M(mode)
    H, HU = 160.0, 23.8
    for sx in (-1, 1):
        P = [(sx * 2.0, 70), (sx * 12.6, 70), (sx * 10.6, 10), (sx * 4.6, 10)]
        part(v, m, P, 'c_tights')
        shoe(v, m, sx * 7.8, 'c_shoe', 'n_sole', w=5.0, h=9.0)
    v.poly([(-15.0, 92), (15.0, 92), (16.4, 64), (-16.4, 64)], m.f('c_shorts'), m.l('c_shorts'), LW)
    # アノラック（頭巾つき。裾は腰の下まで）
    an = [(-6.0, 143), (6.0, 143), (17.6, 136), (19.0, 110), (18.0, 84), (-18.0, 84), (-19.0, 110), (-17.6, 136)]
    part(v, m, an, 'c_anorak', smooth=False, shade_x=11.0)
    if not m.S:
        v.poly([(-7.0, 120), (7.0, 120), (6.4, 104), (-6.4, 104)], c('c_anorak', 2), c('c_anorak', 3), LI)   # 前のポケット
        v.line([(0, 143), (0, 126)], c('c_anorak', 3), LI)
    for sx in (-1, 1):
        sl = [(sx * 17.6, 136), (sx * 23.6, 124), (sx * 25.0, 96), (sx * 19.6, 95), (sx * 18.6, 118)]
        part(v, m, sl, 'c_anorak', shade_x=22.4 if sx > 0 else None)
        hand_at(v, m, (sx * 22.4, 96.0), (sx * 23.0, 82.0), 'c_skin', thumb=sx)
        # 逆手の短い刀：刃が前腕に沿って上へ
        v.poly([(sx * 24.4, 84.0), (sx * 25.6, 84.0), (sx * 27.4, 118.0), (sx * 26.4, 118.4)], m.f('c_blade'), m.l('c_blade'), LI)
        v.ellipse(sx * 23.2, 79.0, 1.1, 1.1, m.f('m_bell'), m.l('m_bell'), 0.12)

    def hb(w, mm):
        # 頭巾（角が二つ立つ）
        w.shape([(-9.4, 138.0, 's'), (-9.8, 150.0, 'c'), (-8.8, 160.4, 's'), (-6.0, 158.6, 'c'), (-3.4, 160.6, 'c'), (0, 161.0, 'c'), (3.4, 160.6, 'c'), (6.0, 158.6, 'c'), (8.8, 160.4, 's'), (9.8, 150.0, 'c'), (9.4, 138.0, 's')],
                mm.f('c_anorak'), mm.l('c_anorak'), nagi.LW)

    def hf(w, mm):
        # 頭巾の縁（顔を囲む）と、鼻まで上げた首の覆い
        w.shape([(-7.6, 140.0, 's'), (-7.8, 150.0, 'c'), (-5.0, 156.6, 'c'), (0, 157.6, 'c'), (5.0, 156.6, 'c'), (7.8, 150.0, 'c'), (7.6, 140.0, 's'), (9.0, 140.0, 's'), (9.2, 152.0, 'c'), (5.4, 158.8, 'c'), (0, 159.6, 'c'), (-5.4, 158.8, 'c'), (-9.2, 152.0, 'c'), (-9.0, 140.0, 's')],
                mm.f('c_anorak', 1), mm.l('c_anorak'), nagi.LI)
        w.blob([(-7.6, 142.4), (0, 141.4), (7.6, 142.4), (7.8, 133.0), (0, 131.6), (-7.8, 133.0)], mm.f('c_gaiter'), mm.l('c_gaiter'), nagi.LW, t=0.35)
        if not mm.S:
            w.line([(-6.0, 138.6), (0, 138.0), (6.0, 138.6)], c('c_gaiter', 1), 0.3)
            w.blob(sym([(0, 155.6), (4.6, 155.0), (6.4, 152.0), (5.4, 150.2), (2.0, 151.6)]), '#1e2a30', None)   # 前髪
    head(v, m, 0, H, HU, 'c_skin', hb, hf, None,
         eyes=lambda w, x, y, s: face.eye_p(w, x, y, s, w=1.7, top=1.2, tilt=0.5, iris=(1.05, 1.28), horizon=False, cols=('#3a8a84', '#1f5f5a', '#7ac2b8', '#0c1a18', '#fff')),
         brows=None, mouth=None, ears=False)


# ═══════════════════════ 雑魚 3：影 ═══════════════════════
# 身長 175、7 頭身（1 頭 25）。まっすぐな柱：ふくらはぎまでの灰の外套、顔を覆う布、短い刀を下げる。何も揺れない
def kage(v, mode='color'):
    m = M(mode)
    H, HU = 175.0, 25.0
    for sx in (-1, 1):
        P = [(sx * 1.0, 50), (sx * 12.0, 50), (sx * 11.4, 8), (sx * 4.0, 8)]
        part(v, m, P, 'g_pants')
        shoe(v, m, sx * 8.0, 'g_pants', 'g_pants', w=5.2, h=8.0)
    coat = [(-6.6, 150), (6.6, 150), (18.6, 144), (19.6, 104), (17.8, 40), (-17.8, 40), (-19.6, 104), (-18.6, 144)]
    part(v, m, coat, 'g_coat', shade_x=10.0)
    if not m.S:
        v.line([(0, 148), (0, 40)], c('g_coat', 3), LI)
    for sx in (-1, 1):
        sl = [(sx * 18.6, 144), (sx * 23.4, 134), (sx * 24.6, 94), (sx * 19.4, 93), (sx * 19.2, 128)]
        part(v, m, sl, 'g_coat', shade_x=22.4 if sx > 0 else None)
        hand_at(v, m, (sx * 22.0, 94.0), (sx * 22.4, 80.0), 'g_skin', thumb=sx)
    v.poly([(22.4, 80.0), (23.6, 80.0), (24.6, 44.0), (23.6, 43.8)], m.f('c_blade'), m.l('c_blade'), LI)

    def hb(w, mm):
        w.blob(sym([(0, 161.0), (6.0, 160.4), (9.4, 156.0), (10.0, 148.0), (10.2, 136.0), (9.0, 128.0)]), mm.f('g_cloth', 1), mm.l('g_cloth'), nagi.LW)

    def hf(w, mm):
        w.shape([(-7.4, 144.2, 's'), (0, 144.8, 'c'), (7.4, 144.2, 's'), (8.0, 133.0, 'c'), (0, 129.0, 'c'), (-8.0, 133.0, 'c')], mm.f('g_cloth'), mm.l('g_cloth'), nagi.LW)
        w.shape([(-7.4, 147.8, 's'), (-6.0, 155.6, 'c'), (0, 157.6, 'c'), (6.0, 155.6, 'c'), (7.4, 147.8, 's'), (0, 148.4, 'c')], mm.f('g_cloth'), mm.l('g_cloth'), nagi.LW)
    head(v, m, 0, H, HU, 'g_skin', hb, hf, None,
         eyes=lambda w, x, y, s: face.eye_p(w, x, y + 0.9, s, w=1.5, lid=0.35, iris=(0.8, 0.95), horizon=False, cols=('#6b707b', '#4b505b', '#9aa0aa', '#22252c', '#fff'), sparkle=0),
         brows=None, mouth=None, ears=False)


ALL = [('凪', None, 158), ('番太', banta, 163), ('招き', maneki, 168), ('椋', muku, 182), ('纏持ち', matoi, 190), ('無風', mufu, 178),
       ('定速会', teisoku, 172), ('猫足', neko, 160), ('影', kage, 175)]
