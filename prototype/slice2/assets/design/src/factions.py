# factions.py：雑魚の勢力と型の並び（docs/139）。部品の表（ROSTER）から正面の姿を組んで描く。
#   python3 factions.py  → ../139_*.svg（PNG は tools 側の焼きで作る：node tools/ea_sheet.js）
# 単位は cm、原点は足元の中央、y は上向き（svg.py と同じ）。左右は「見る人から見て」右が +x。
# 同じ表を 3D の部品の組み合わせ（js/kumi_parts.js 予定）にも使う：体の比率・上衣・下衣・被り物・面・背負い物・肩・得物。
import os
import sys
import math
import json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svg import Canvas, View, capsule, clip_x, lerp

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
INK, MUTE, GRID, BG = '#18112e', '#6e6a85', '#d9d2c4', '#f4efe6'
SIL = '#1d1733'
LW, LI = 0.34, 0.18


# ───────── 色：基調から陰・くぼみ・線を作る（docs/94 §5：陰は暗くするのでなく藍紫へ寄せる）─────────
def hx(s):
    s = s.lstrip('#'); return tuple(int(s[i:i + 2], 16) / 255 for i in (0, 2, 4))


def to_hex(c):
    return '#' + ''.join(f'{max(0, min(255, round(v * 255))):02x}' for v in c)


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


INDIGO = hx('#2a2350')


def tone(base):
    b = hx(base)
    return (base, to_hex(mix(b, INDIGO, 0.38)), to_hex(mix(b, INDIGO, 0.58)), to_hex(mix(tuple(v * 0.45 for v in b), INDIGO, 0.35)))


class Pen:
    """色の版と影絵の版を同じ手順で描く"""
    def __init__(self, v, sil=False, bg=BG):
        self.v, self.sil, self.bg = v, sil, bg

    def fill(self, P, col, smooth=False, shade=None, t=0.45, lw=LW, line=True):
        v = self.v
        if self.sil:
            (v.blob if smooth else v.poly)(P, SIL, None, 0, **({'t': t} if smooth else {}))
            return
        tn = tone(col)
        (v.blob if smooth else v.poly)(P, tn[0], tn[3] if line else None, lw, **({'t': t} if smooth else {}))
        if shade is not None:
            Q = clip_x(P, shade)
            if len(Q) >= 3:
                (v.blob if smooth else v.poly)(Q, tn[1], None, 0, **({'t': t} if smooth else {}))

    def limb(self, a, b, ra, rb, col, shade=True):
        P = capsule(a, b, ra, rb, 8)
        self.fill(P, col, shade=((a[0] + b[0]) / 2 + (ra + rb) * 0.2) if shade else None)

    def stick(self, a, b, w, col, cap='round'):
        if self.sil:
            self.v.line([a, b], SIL, w, cap=cap); return
        tn = tone(col)
        self.v.line([a, b], tn[3], w + LW * 1.6, cap=cap)
        self.v.line([a, b], tn[0], w, cap=cap)

    def line(self, P, col, w, op=1.0, dash=None):
        if self.sil:
            return
        self.v.line(P, col, w, op=op, dash=dash)

    def detail(self, P, col, smooth=False, lw=LI):
        if self.sil:
            return
        tn = tone(col)
        (self.v.blob if smooth else self.v.poly)(P, tn[0], tn[3], lw)


# ───────── 体の骨組み（正面）─────────
class Body:
    def __init__(self, t):
        H = t['H']; self.H = H
        self.hu = H / t.get('heads', 6.9)
        c = t.get('crouch', 0.0); self.c = c
        drop = H * 0.1 * c                     # 屈むと上体が下がる
        self.drop = drop
        hu = self.hu
        self.top = H - drop
        self.chin = self.top - hu
        self.neck = self.chin - 0.12 * hu
        self.sh_y = self.top - 1.42 * hu
        self.sw = t.get('sw', 19.0)            # 肩の半幅（腕の付け根）
        self.waist_y = H * 0.6 - drop
        self.wh = t.get('girth', 13.0)         # 胴の半幅（腰）
        self.crotch = H * 0.47 - drop
        self.hip = t.get('hip', self.wh + 1.5)
        st = t.get('stance', 1.0)
        self.ank_x = 9.0 * st + 5 * c
        self.knee_y = H * 0.26 - drop * 0.55
        self.knee_x = 8.0 * st + 9 * c
        self.ua = H * 0.175; self.fa = H * 0.16
        self.leg_r = t.get('leg_r', 6.2)


def arm_pts(b, side, pose):
    """腕の肩・肘・手（cm）。side=+1 は見る人から見て右"""
    s = side; sx, sy = s * b.sw, b.sh_y
    ua, fa = b.ua, b.fa
    P = {
        'down': ((s * (b.sw + 3), sy - ua), (s * (b.sw + 3.5), sy - ua - fa)),
        'side': ((s * (b.sw + 5), sy - ua * 0.95), (s * (b.sw + 10), sy - ua - fa * 0.85)),
        'out': ((s * (b.sw + 10), sy - ua * 0.8), (s * (b.sw + 22), sy - ua - fa * 0.4)),
        'low_in': ((s * (b.sw + 4), sy - ua * 0.95), (s * (b.sw - 4), sy - ua - fa * 0.8)),
        'front': ((s * (b.sw + 3), sy - ua * 0.92), (s * (b.sw - 6), sy - ua * 0.55)),
        'chest': ((s * (b.sw + 4), sy - ua * 0.85), (s * 5, sy - ua * 0.5)),
        'shoulder': ((s * (b.sw + 7), sy - ua * 0.65), (s * (b.sw + 2), sy - 3)),
        'up': ((s * (b.sw + 6), sy + ua * 0.85), (s * (b.sw + 4), sy + ua + fa * 0.85)),
        'up_out': ((s * (b.sw + 12), sy + ua * 0.55), (s * (b.sw + 20), sy + ua * 0.6 + fa * 0.8)),
        'high': ((s * (b.sw + 8), sy + ua * 0.6), (s * (b.sw - 2), sy + ua * 0.55 + fa * 0.6)),
        'hidden': None,
        'bar': ((s * (b.sw + 8), sy + 2), (s * (b.sw + 16), sy + 6)),
        'throw': ((s * (b.sw + 9), sy + ua * 0.5), (s * (b.sw + 6), sy + ua * 0.55 + fa * 0.9)),
        'pole_lo': ((s * (b.sw + 4), sy - ua * 0.9), (s * (b.sw - 2), sy - ua - fa * 0.5)),
    }[pose]
    if P is None:
        return None
    return (sx, sy), P[0], P[1]


# ───────── 部品 ─────────
def draw_legs(p, b, t, col, shoe):
    kind = t.get('bottom', 'momohiki')
    for s in (-1, 1):
        hipj = (s * (b.hip * 0.55), b.crotch + 4)
        knee = (s * b.knee_x, b.knee_y)
        ank = (s * b.ank_x, 5.0)
        r = b.leg_r
        if kind == 'nikka':          # 腿から膝で大きく膨らみ、脛で締まる
            P = [(s * 1.0, b.crotch + 6), (s * (b.hip + 1.5), b.crotch + 6), (s * (b.knee_x + 13), (b.crotch + b.knee_y) / 2 - 2),
                 (s * (b.knee_x + 12), b.knee_y - 6), (s * (b.ank_x + 4.2), 14), (s * (b.ank_x + 3.6), 5), (s * (b.ank_x - 3.6), 5),
                 (s * (b.ank_x - 4.4), 14), (s * (b.knee_x - 6), b.knee_y - 4), (s * 2.5, b.crotch - 3)]
            p.fill(P, col, smooth=True, shade=s * 2 if s > 0 else None, t=0.4)
            p.line([(s * (b.ank_x - 4.2), 15.5), (s * (b.ank_x + 4.2), 15.5)], tone(col)[3], LI * 1.2)
        elif kind == 'hakama':       # 足首まで広い
            P = [(s * 0.5, b.crotch + 8), (s * (b.hip + 1.5), b.crotch + 8), (s * (b.ank_x + 9), 4.5), (s * (b.ank_x - 8), 4.5), (s * 0.6, b.crotch - 6)]
            p.fill(P, col, shade=s * (b.ank_x + 1) if s > 0 else None)
            p.line([(s * (b.ank_x - 1), b.crotch - 4), (s * (b.ank_x + 1), 7)], tone(col)[3], LI)
        elif kind == 'tattsuke':     # 膝の上は広く、下は脚絆で細い
            P = [(s * 0.8, b.crotch + 6), (s * (b.hip + 2), b.crotch + 6), (s * (b.knee_x + 9), b.knee_y + 2), (s * (b.knee_x + 3.2), b.knee_y - 3),
                 (s * (b.knee_x - 3.5), b.knee_y - 3), (s * 1.5, b.crotch - 4)]
            p.fill(P, col, smooth=False, shade=s * b.knee_x if s > 0 else None)
            p.limb((s * b.knee_x, b.knee_y - 2), ank, r * 0.85, r * 0.62, t.get('c_leg2', '#3a3a48'))
        elif kind == 'shorts':
            p.limb(hipj, knee, r * 1.05, r * 0.8, t.get('c_leg2', '#2e3340'))
            p.limb(knee, ank, r * 0.78, r * 0.55, t.get('c_leg2', '#2e3340'))
            P = [(s * 0.5, b.crotch + 7), (s * (b.hip + 1.5), b.crotch + 7), (s * (b.hip + 3.5), b.crotch - 9), (s * 1.5, b.crotch - 7)]
            p.fill(P, col)
        elif kind == 'tucked':       # 尻端折り：裾を帯に挟んで腿が出る（股引）
            p.limb(hipj, knee, r * 1.0, r * 0.8, t.get('c_leg2', '#2f3550'))
            p.limb(knee, ank, r * 0.8, r * 0.58, t.get('c_leg2', '#2f3550'))
        else:                        # 股引：体に沿う
            p.limb(hipj, knee, r * 1.0, r * 0.8, col)
            p.limb(knee, ank, r * 0.8, r * 0.58, col)
        # 足（足袋の靴）
        cx = s * b.ank_x
        p.fill([(cx - 5.2, 0.2), (cx - 5.4, 5.5), (cx - 3, 8), (cx + 3, 8), (cx + 5.4, 5.5), (cx + 5.2, 0.2)], shoe, smooth=True, t=0.35)


def torso_poly(b, top_w=None):
    sw = top_w or b.sw
    return [(-sw, b.sh_y + 1.5), (-(sw - 4), b.neck + 1), ((sw - 4), b.neck + 1), (sw, b.sh_y + 1.5), (b.wh + 1, b.waist_y - 2), (b.hip, b.crotch + 2), (-b.hip, b.crotch + 2), (-(b.wh + 1), b.waist_y - 2)]


def draw_top(p, b, t, col):
    """上衣。返り値：袖の幅（腕を描く時の太さ）"""
    tp = t.get('top', 'happi'); hem = t.get('hem', 0.45) * b.H - b.drop * 0.5; fl = t.get('flare', 2.0)
    sw = b.sw + t.get('pad', 0)
    if tp in ('happi', 'haori', 'coat', 'hanten', 'tail', 'crop', 'vest'):
        body = [(-sw - 1, b.sh_y + 2.5), (-(sw - 5), b.neck + 2), ((sw - 5), b.neck + 2), (sw + 1, b.sh_y + 2.5), (b.wh + 3 + fl * 0.5, (b.sh_y + hem) / 2),
                (b.wh + 3 + fl, hem), (-(b.wh + 3 + fl), hem), (-(b.wh + 3 + fl * 0.5), (b.sh_y + hem) / 2)]
        if tp == 'tail':   # 燕尾：背の裾が二つに割れて横へ跳ねる（前から見て脚の両脇に尖りが出る）
            for s in (-1, 1):
                p.fill([(s * (b.wh + 2), b.waist_y + 4), (s * (b.wh + 16), hem - 12), (s * (b.wh + 27), hem - 38), (s * (b.wh + 9), hem - 14), (s * 2, b.waist_y - 6)], t.get('c_tail', col), shade=None)
        p.fill(body, col, shade=4)
        if tp != 'vest':
            # 衿（襟の帯）
            ec = t.get('c_eri', '#2b3352')
            for s in (-1, 1):
                p.fill([(s * 4.5, b.neck + 2), (s * 7.5, b.neck + 2), (s * 3.2, hem + 0.5), (s * 0.5, hem + 0.5)], ec, line=True, lw=LI)
        if t.get('obi', True) and tp in ('happi', 'hanten', 'crop', 'vest'):
            p.fill([(-(b.wh + 3), b.waist_y + 2), (b.wh + 3, b.waist_y + 2), (b.wh + 3, b.waist_y - 3), (-(b.wh + 3), b.waist_y - 3)], t.get('c_obi', '#e6dfd0'), lw=LI)
        if t.get('stripe'):
            for k in range(2):
                y = hem + 3 + k * 2.4
                p.line([(-(b.wh + 3 + fl) + 0.6, y), ((b.wh + 3 + fl) - 0.6, y)], t['stripe'], 0.9)
        return t.get('sleeve_r', 5.5)
    if tp == 'poncho':   # 合羽：首から裾へ開く円錐（腕は中）
        P = [(-7, b.neck + 2), (7, b.neck + 2), (sw + 7, b.sh_y - 6), (sw + 7 + fl, hem), (0, hem - 3), (-(sw + 7 + fl), hem), (-(sw + 7), b.sh_y - 6)]
        p.fill(P, col, smooth=True, shade=6, t=0.3)
        return t.get('sleeve_r', 4.5)
    if tp == 'mino':     # 蓑：肩から腿へ、毛羽立った広い三角
        P = [(-6, b.neck + 1.5), (6, b.neck + 1.5)]
        n = 14
        R = [(sw + 6 + (fl + 6) * i / n, b.sh_y - (b.sh_y - hem) * i / n) for i in range(n + 1)]
        right = []
        for i, (x, y) in enumerate(R):
            right.append((x + (2.2 if i % 2 else 0), y))
        bottom = []
        m = 16
        for i in range(m + 1):
            x = (sw + 6 + fl + 6) * (1 - 2 * i / m)
            bottom.append((x, hem - (4.5 if i % 2 else 0)))
        left = [(-x, y) for x, y in reversed(right)]
        P = P + right + bottom[1:-1] + left
        p.fill(P, col, shade=5)
        if not p.sil:
            for i in range(1, 7):
                y = b.sh_y - (b.sh_y - hem) * i / 7
                w = sw + 6 + (fl + 6) * i / 7
                for x in range(int(-w) + 2, int(w) - 1, 4):
                    p.v.line([(x, y + 2), (x + 0.6, y - 4)], tone(col)[3], 0.25, op=0.7)
        return t.get('sleeve_r', 4.5)
    if tp == 'cape':     # 大外套：肩から鐘の形、腕は見えない
        P = [(-6, b.neck + 2), (6, b.neck + 2), (sw + 3, b.sh_y), (sw + 6, b.sh_y - 12), (sw + 6 + fl, hem), (-(sw + 6 + fl), hem), (-(sw + 6), b.sh_y - 12), (-(sw + 3), b.sh_y)]
        p.fill(P, col, smooth=True, shade=7, t=0.25)
        p.line([(0, b.neck), (0, hem + 1)], tone(col)[3], LI)
        return 0
    if tp == 'armor':    # 胴＋草摺（裾が段に開く）
        P = [(-sw, b.sh_y + 1), (-(sw - 5), b.neck + 1), (sw - 5, b.neck + 1), (sw, b.sh_y + 1), (b.wh + 3, b.waist_y), (-(b.wh + 3), b.waist_y)]
        p.fill(P, t.get('c_under', '#e6dfd0'), shade=3)
        p.fill([(-(b.wh + 2.5), b.sh_y - 6), (b.wh + 2.5, b.sh_y - 6), (b.wh + 3, b.waist_y), (-(b.wh + 3), b.waist_y)], col, shade=4)
        for k in range(3):   # 草摺の板 3 段
            y0 = b.waist_y - k * 6.5; w0 = b.wh + 4 + k * (fl / 3 + 1.2)
            p.fill([(-w0, y0), (w0, y0), (w0 + 1.6, y0 - 7.5), (-(w0 + 1.6), y0 - 7.5)], col, shade=w0 * 0.3, lw=LI)
            p.line([(-w0 - 1, y0 - 3.8), (w0 + 1, y0 - 3.8)], t.get('c_acc', '#ece6d6'), 0.5, op=0.9)
        return t.get('sleeve_r', 5.0)
    return 5.0


def draw_shoulder(p, b, t, col, side):
    sh = t.get('shoulder')
    s = side
    if sh == 'osode':   # 大袖：肩から四角い板が垂れて横へ張る
        P = [(s * (b.sw - 3), b.sh_y + 4), (s * (b.sw + 11), b.sh_y + 2), (s * (b.sw + 17), b.sh_y - 20), (s * (b.sw + 1), b.sh_y - 23)]
        p.fill(P, col, shade=s * (b.sw + 6) if s > 0 else None)
        for k in range(1, 4):
            y = b.sh_y + 1 - k * 4.5
            p.line([(s * (b.sw - 2 + k * 0.3), y), (s * (b.sw + 9 + k * 1.2), y - 0.4)], t.get('c_acc', '#ece6d6'), 0.45)
    elif sh == 'pad':   # 肩当て（丸い）
        p.fill([(s * (b.sw - 4), b.sh_y + 4), (s * (b.sw + 4), b.sh_y + 5), (s * (b.sw + 9), b.sh_y - 2), (s * (b.sw + 7), b.sh_y - 8), (s * (b.sw - 2), b.sh_y - 5)], col, smooth=True, t=0.4)
    elif sh == 'kataginu':   # 肩衣：肩から外へ水平に張る硬い翼
        P = [(s * 3, b.neck), (s * (b.sw + 22), b.sh_y + 5), (s * (b.sw + 23), b.sh_y + 1), (s * (b.sw + 4), b.sh_y - 9), (s * (b.wh + 1), b.waist_y + 2), (s * 1.5, b.waist_y + 2)]
        p.fill(P, col, shade=s * (b.sw * 0.6) if s > 0 else None)


def draw_arm(p, b, t, side, pose, sleeve_r, cols):
    A = arm_pts(b, side, pose)
    if A is None:
        return None
    sh, el, ha = A
    sc = cols['sleeve']
    tp = t.get('top', 'happi')
    full = t.get('sleeve', 'half')   # half＝肘まで、full＝手首まで、none＝袖なし（下の筒袖）
    box = t.get('box', tp in ('happi', 'hanten', 'vest') and full != 'none')
    if box and full != 'none':   # 四角い袖：肩から肘へ開き、袖口が角ばる
        dx, dy = el[0] - sh[0], el[1] - sh[1]; L = math.hypot(dx, dy) or 1; n = (-dy / L, dx / L)
        w0, w1 = sleeve_r * 0.9, sleeve_r * 1.45
        e2 = (el[0] + dx / L * 2, el[1] + dy / L * 2)
        p.fill([(sh[0] + n[0] * w0, sh[1] + n[1] * w0), (e2[0] + n[0] * w1, e2[1] + n[1] * w1), (e2[0] - n[0] * w1, e2[1] - n[1] * w1), (sh[0] - n[0] * w0, sh[1] - n[1] * w0)], sc, shade=None)
    else:
        p.limb(sh, el, sleeve_r * 0.95, sleeve_r * 0.8, sc if full != 'none' else cols['under'])
    p.limb(el, ha, 3.6, 2.6, sc if full == 'full' else cols['under'])
    if t.get('tamoto') and full != 'none':   # 袂：腕の下へ四角い袖が大きく垂れる
        tl = t.get('tamoto_l', 22)
        p.fill([(sh[0] + 3 * side, sh[1] - 4), (el[0] + 6 * side, el[1] + 2), (el[0] + 8 * side, el[1] - tl), (el[0] - 4 * side, el[1] - tl - 1), (el[0] - 6 * side, el[1])], sc, shade=None)
    if t.get('tekko', True):
        p.limb(lerp(el, ha, 0.45), ha, 3.1, 2.9, cols['tekko'])
    p.fill(capsule(ha, (ha[0] + 0.0, ha[1] - 2.8), 2.6, 2.2, 6), cols['skin'], smooth=False)
    return ha


def draw_head(p, b, t, cols):
    hu = b.hu; top = b.top; cx = 0
    hw = hu * 0.36
    hd = t.get('head', 'bare'); fc = t.get('face', 'bare')
    face = [(cx - hw, top - hu * 0.42), (cx - hw * 0.98, top - hu * 0.7), (cx - hw * 0.55, top - hu * 0.96), (cx, top - hu), (cx + hw * 0.55, top - hu * 0.96), (cx + hw * 0.98, top - hu * 0.7), (cx + hw, top - hu * 0.42), (cx + hw * 0.9, top - hu * 0.12), (cx, top), (cx - hw * 0.9, top - hu * 0.12)]
    hc = cols['hair']
    # 後ろ（髪の後ろ・被り物の後ろ）
    if hd in ('hood_pt', 'hood_rd', 'hood_long', 'kato'):
        pass
    elif hd == 'topknot':
        p.fill([(-hw * 0.5, top + 1), (-hw * 0.35, top + hu * 0.38), (hw * 0.35, top + hu * 0.38), (hw * 0.5, top + 1)], hc, smooth=True)
    elif hd == 'longhair':
        p.fill([(-hw * 1.1, top - hu * 0.3), (-hw * 1.25, top - hu * 1.9), (hw * 1.25, top - hu * 1.9), (hw * 1.1, top - hu * 0.3)], hc, smooth=True, t=0.3)
    # 首・顔
    p.fill([(-hw * 0.42, b.chin + 1), (hw * 0.42, b.chin + 1), (hw * 0.45, b.neck - 1), (-hw * 0.45, b.neck - 1)], cols['skin'])
    p.fill(face, cols['skin'], smooth=True, shade=hw * 0.45, t=0.45)
    ey = top - hu * 0.55
    if not p.sil:
        tn = tone(cols['skin'])
        if fc in ('bare', 'cheek', 'eye_only'):
            for s in (-1, 1):
                p.v.line([(s * hw * 0.62, ey), (s * hw * 0.22, ey + 0.2)], '#2a2440', 0.9)
                p.v.line([(s * hw * 0.7, ey + hu * 0.12), (s * hw * 0.18, ey + hu * 0.14)], tone(hc)[0], 0.75)
        if fc == 'bare':
            p.v.line([(-hw * 0.22, top - hu * 0.83), (hw * 0.22, top - hu * 0.83)], tn[3], 0.45)
    # 面・覆い
    if fc == 'cloth':          # 目の下から顎まで布
        p.fill([(-hw * 1.02, ey - 1.6), (hw * 1.02, ey - 1.6), (hw * 0.9, top - hu * 0.98), (0, top - hu * 1.08), (-hw * 0.9, top - hu * 0.98)], cols['mask'], smooth=True, t=0.35)
    elif fc == 'cheek':        # 頬当て（白い半月）
        p.fill([(-hw * 1.02, ey - 2.2), (hw * 1.02, ey - 2.2), (hw * 0.75, top - hu * 0.95), (-hw * 0.75, top - hu * 0.95)], cols['mask'], smooth=True, t=0.4)
    elif fc in ('mask_a', 'mask_un', 'mask_neko'):   # 面（顔の全面）
        p.fill([(-hw * 1.05, top - hu * 0.22), (hw * 1.05, top - hu * 0.22), (hw * 1.0, top - hu * 0.8), (0, top - hu * 1.06), (-hw * 1.0, top - hu * 0.8)], cols['mask'], smooth=True, t=0.45)
        if not p.sil:
            mk = tone(cols['mask'])[3]
            for s in (-1, 1):
                p.v.line([(s * hw * 0.62, ey + 0.4), (s * hw * 0.2, ey - 0.6)], mk, 0.9)
            if fc == 'mask_a':
                p.v.blob([(-hw * 0.45, top - hu * 0.74), (hw * 0.45, top - hu * 0.74), (hw * 0.3, top - hu * 0.92), (-hw * 0.3, top - hu * 0.92)], '#7a2a2a', mk, 0.25)
            elif fc == 'mask_un':
                p.v.line([(-hw * 0.45, top - hu * 0.8), (hw * 0.45, top - hu * 0.8)], mk, 0.9)
    elif fc == 'tenugui':      # 頬被り（手拭いで頭と頬を包み、顎で結ぶ）
        p.fill([(-hw * 1.15, top - hu * 0.35), (-hw * 1.05, top + 1.2), (hw * 1.05, top + 1.2), (hw * 1.15, top - hu * 0.35), (hw * 1.0, top - hu * 0.85), (hw * 0.4, top - hu * 1.02), (hw * 0.75, top - hu * 0.62), (-hw * 0.75, top - hu * 0.62), (-hw * 0.4, top - hu * 1.02), (-hw * 1.0, top - hu * 0.85)], cols['mask'], smooth=True, t=0.3)
    # 被り物（前）
    if hd == 'hachimaki':
        p.fill([(-hw * 1.05, top - hu * 0.16), (-hw * 1.0, top - hu * 0.05), (hw * 1.0, top - hu * 0.05), (hw * 1.05, top - hu * 0.16), (hw * 0.95, top - hu * 0.3), (-hw * 0.95, top - hu * 0.3)], hc, smooth=True)
        p.fill([(-hw * 1.02, top - hu * 0.26), (hw * 1.02, top - hu * 0.26), (hw * 1.06, top - hu * 0.38), (-hw * 1.06, top - hu * 0.38)], cols['band'], lw=LI)
        if t.get('tails'):
            p.fill([(hw * 0.9, top - hu * 0.3), (hw * 2.4, top - hu * 0.55), (hw * 2.8, top - hu * 0.75), (hw * 1.0, top - hu * 0.4)], cols['band'], lw=LI)
    elif hd == 'bare':
        p.fill([(-hw * 1.05, top - hu * 0.36), (-hw * 0.98, top - hu * 0.05), (0, top + 0.8), (hw * 0.98, top - hu * 0.05), (hw * 1.05, top - hu * 0.36), (hw * 0.5, top - hu * 0.2), (-hw * 0.5, top - hu * 0.22)], hc, smooth=True)
    elif hd == 'topknot':
        p.fill([(-hw * 1.04, top - hu * 0.4), (-hw * 0.95, top - hu * 0.05), (0, top + 0.5), (hw * 0.95, top - hu * 0.05), (hw * 1.04, top - hu * 0.4), (0, top - hu * 0.14)], hc, smooth=True)
    elif hd == 'longhair':
        p.fill([(-hw * 1.08, top - hu * 0.6), (-hw * 1.0, top - hu * 0.05), (0, top + 0.6), (hw * 1.0, top - hu * 0.05), (hw * 1.08, top - hu * 0.6), (hw * 0.1, top - hu * 0.15), (-hw * 0.1, top - hu * 0.15)], hc, smooth=True)
    elif hd == 'hood_pt':     # 角の立った頭巾（猫足）：頭頂が三角に尖る
        pk = t.get('peak', 0.55)
        P = [(-hw * 1.3, top - hu * 0.95), (-hw * 1.35, top - hu * 0.35), (-hw * 0.9, top + hu * 0.12), (0, top + hu * pk), (hw * 0.9, top + hu * 0.12), (hw * 1.35, top - hu * 0.35), (hw * 1.3, top - hu * 0.95), (hw * 0.8, top - hu * 0.6), (hw * 0.8, top - hu * 0.2), (-hw * 0.8, top - hu * 0.2), (-hw * 0.8, top - hu * 0.6)]
        p.fill(P, cols['hood'], smooth=True, shade=hw * 0.5, t=0.3)
    elif hd == 'hood_rd':     # 丸い頭巾
        P = [(-hw * 1.32, top - hu * 1.0), (-hw * 1.4, top - hu * 0.4), (-hw * 1.0, top + hu * 0.12), (0, top + hu * 0.2), (hw * 1.0, top + hu * 0.12), (hw * 1.4, top - hu * 0.4), (hw * 1.32, top - hu * 1.0), (hw * 0.8, top - hu * 0.62), (hw * 0.8, top - hu * 0.22), (-hw * 0.8, top - hu * 0.22), (-hw * 0.8, top - hu * 0.62)]
        p.fill(P, cols['hood'], smooth=True, shade=hw * 0.5, t=0.35)
    elif hd == 'hood_long':   # 垂れ頭巾：頂が片側へ長く垂れて肩の下まで
        P = [(-hw * 1.3, top - hu * 1.0), (-hw * 1.38, top - hu * 0.35), (-hw * 0.8, top + hu * 0.15), (hw * 0.6, top + hu * 0.25), (hw * 1.9, top + hu * 0.05), (hw * 2.9, top - hu * 0.9), (hw * 3.2, top - hu * 2.2), (hw * 2.4, top - hu * 2.3), (hw * 1.9, top - hu * 1.1), (hw * 1.3, top - hu * 1.0), (hw * 0.8, top - hu * 0.6), (hw * 0.8, top - hu * 0.22), (-hw * 0.8, top - hu * 0.22), (-hw * 0.8, top - hu * 0.62)]
        p.fill(P, cols['hood'], smooth=True, shade=hw * 0.6, t=0.3)
    elif hd == 'kato':        # 裹頭：白布で頭を大きく包む（膨らみ）
        P = [(-hw * 1.5, top - hu * 1.15), (-hw * 1.65, top - hu * 0.4), (-hw * 1.3, top + hu * 0.25), (0, top + hu * 0.38), (hw * 1.3, top + hu * 0.25), (hw * 1.65, top - hu * 0.4), (hw * 1.5, top - hu * 1.15), (hw * 0.75, top - hu * 0.62), (hw * 0.75, top - hu * 0.36), (-hw * 0.75, top - hu * 0.36), (-hw * 0.75, top - hu * 0.62)]
        p.fill(P, cols['hood'], smooth=True, shade=hw * 0.6, t=0.35)
    elif hd == 'helmet':      # 安全帽（丸い殻とつば）
        p.fill([(-hw * 1.0, top - hu * 0.3), (hw * 1.0, top - hu * 0.3), (hw * 1.25, top - hu * 0.05), (hw * 0.95, top + hu * 0.18), (0, top + hu * 0.26), (-hw * 0.95, top + hu * 0.18), (-hw * 1.25, top - hu * 0.05)], hc, smooth=True)
        p.fill([(-hw * 1.5, top - hu * 0.3), (hw * 1.5, top - hu * 0.3), (hw * 1.35, top - hu * 0.4), (-hw * 1.35, top - hu * 0.4)], hc, smooth=True, t=0.3)
        p.line([(0, top + hu * 0.24), (0, top - hu * 0.3)], cols['band'], 0.9)
    elif hd in ('jingasa', 'suge', 'sando', 'brim', 'ajiro'):
        if hd == 'jingasa':   # 陣笠：浅い円錐、つば広め
            w, h, dep = hw * 2.7, hu * 0.42, hu * 0.08
        elif hd == 'suge':    # 菅笠：平たく広い円錐
            w, h, dep = hw * 3.6, hu * 0.48, hu * 0.02
        elif hd == 'sando':   # 深い笠：顔の上半分まで隠す
            w, h, dep = hw * 2.5, hu * 0.55, hu * 0.42
        elif hd == 'ajiro':   # 網代笠：丸い鉢、広い
            w, h, dep = hw * 2.9, hu * 0.45, hu * 0.12
        else:                 # つば広の帽子
            w, h, dep = hw * 3.2, hu * 0.5, hu * 0.06
        # 髪（笠の下）
        p.fill([(-hw * 1.05, top - hu * 0.4), (-hw * 0.95, top - hu * 0.05), (hw * 0.95, top - hu * 0.05), (hw * 1.05, top - hu * 0.4)], hc, smooth=True)
        base = top - dep
        if hd == 'brim':
            p.fill([(-hw * 1.1, base), (-hw * 1.0, base + h), (hw * 1.0, base + h), (hw * 1.1, base)], cols['hat'], smooth=True, t=0.3)
            p.fill([(-w, base - 0.5), (-w * 0.9, base + 1.6), (w * 0.9, base + 1.6), (w, base - 0.5), (w * 0.8, base - 1.6), (-w * 0.8, base - 1.6)], cols['hat'], smooth=True, t=0.35)
            p.line([(-hw * 1.08, base + 3), (hw * 1.08, base + 3)], cols['band'], 1.2)
        elif hd == 'ajiro':
            p.fill([(-w, base), (-w * 0.85, base + h * 0.55), (-w * 0.45, base + h), (w * 0.45, base + h), (w * 0.85, base + h * 0.55), (w, base), (0, base - 1.5)], cols['hat'], smooth=True, t=0.4, shade=w * 0.3)
        else:
            p.fill([(-w, base), (0, base + h), (w, base), (0, base - 1.8)], cols['hat'], smooth=True, t=0.12, shade=w * 0.25)
        if not p.sil and hd in ('suge', 'jingasa'):
            for k in range(-3, 4):
                p.v.line([(0, base + h - 0.4), (k * w / 3.6, base - 0.2)], tone(cols['hat'])[3], 0.2, op=0.6)
    elif hd == 'eboshi':      # 立烏帽子風の高い冠（黒）
        p.fill([(-hw * 1.0, top - hu * 0.3), (-hw * 0.95, top + hu * 0.1), (-hw * 0.7, top + hu * 0.95), (hw * 0.1, top + hu * 1.35), (hw * 0.85, top + hu * 0.75), (hw * 0.95, top + hu * 0.1), (hw * 1.0, top - hu * 0.3)], cols['hat'], smooth=True, t=0.3, shade=hw * 0.3)
    elif hd == 'bun':         # 白髪のまとめ髪
        p.fill([(-hw * 1.05, top - hu * 0.36), (-hw * 0.98, top - hu * 0.05), (0, top + 0.8), (hw * 0.98, top - hu * 0.05), (hw * 1.05, top - hu * 0.36)], hc, smooth=True)
        p.fill([(-hw * 0.45, top - 0.5), (-hw * 0.4, top + hu * 0.25), (hw * 0.4, top + hu * 0.25), (hw * 0.45, top - 0.5)], hc, smooth=True)
    # 面を頭の上へ上げる（招きの弟子など）
    if t.get('mask_up'):
        p.fill([(-hw * 0.8, top + 0.5), (-hw * 0.85, top + hu * 0.45), (hw * 0.85, top + hu * 0.45), (hw * 0.8, top + 0.5)], cols['mask'], smooth=True)


def draw_back(p, b, t, cols):
    bk = t.get('back')
    if not bk:
        return
    acc = cols['acc']
    if bk == 'taiko':     # 締め太鼓を背に（肩の上と両脇に円が見える）
        cy = b.sh_y + 8; r = b.sw + 9
        p.fill([(-r, cy), (-r * 0.7, cy + r * 0.7), (0, cy + r), (r * 0.7, cy + r * 0.7), (r, cy), (r * 0.7, cy - r * 0.7), (0, cy - r), (-r * 0.7, cy - r * 0.7)], cols['back'], smooth=True, t=0.5)
        if not p.sil:
            for k in range(12):
                a = k / 12 * math.pi * 2
                p.v.line([(math.cos(a) * r * 0.82, cy + math.sin(a) * r * 0.82), (math.cos(a) * r * 0.97, cy + math.sin(a) * r * 0.97)], acc, 0.6)
    elif bk == 'quiver':
        p.stick((-b.sw * 0.4, b.waist_y), (b.sw * 0.55, b.top + b.hu * 0.15), 4.2, cols['back'])
        for k in range(4):
            p.stick((b.sw * 0.45 + k * 0.9, b.top + b.hu * 0.1), (b.sw * 0.55 + k * 1.6, b.top + b.hu * 0.55), 0.7, acc)
    elif bk == 'ladder':  # 梯子：頭の上へ高く
        x0, x1 = -b.sw * 0.55, b.sw * 0.55; y0, y1 = b.waist_y, b.top + b.hu * 1.5
        p.stick((x0, y0), (x0, y1), 2.2, cols['back']); p.stick((x1, y0), (x1, y1), 2.2, cols['back'])
        y = y0 + 6
        while y < y1:
            p.stick((x0, y), (x1, y), 1.6, cols['back']); y += 11
    elif bk == 'matoi':   # 小さな纏：背から高く
        x = -b.sw * 0.3; y1 = b.top + b.hu * 2.2
        p.stick((x, b.waist_y), (x, y1), 2.0, '#7a5a3a')
        p.fill([(x - 9, y1 - 22), (x + 9, y1 - 22), (x + 8, y1 - 2), (x - 8, y1 - 2)], acc, smooth=False)
        p.fill([(x - 5, y1 - 2), (x + 5, y1 - 2), (x + 3.5, y1 + 7), (x - 3.5, y1 + 7)], cols['back'], smooth=True)
        if not p.sil:
            for k in range(9):
                xx = x - 8 + k * 2
                p.v.line([(xx, y1 - 3), (xx, y1 - 21)], tone(acc)[3], 0.3)
    elif bk == 'banner':  # 背旗（細長い幟）
        x = -b.sw * 0.35; y1 = b.top + b.hu * 2.3
        p.stick((x, b.waist_y), (x, y1), 1.6, '#4a3a30')
        p.fill([(x, y1 - 1), (x - 11, y1 - 1), (x - 11, y1 - 52), (x, y1 - 52)], cols['back'])
        p.stick((x, y1 - 1), (x - 12, y1 - 1), 1.2, '#4a3a30')
    elif bk == 'limp':    # 垂れたままの幟（影の頭。風が無いので真下へ垂れる）
        x = b.sw * 0.55; y1 = b.top + b.hu * 1.9
        p.stick((x, b.waist_y), (x, y1), 1.6, '#2a2c36')
        p.stick((x, y1 - 1), (x + 14, y1 - 1), 1.2, '#2a2c36')
        p.fill([(x + 0.5, y1 - 1.5), (x + 14, y1 - 1.5), (x + 13.5, y1 - 70), (x + 1, y1 - 66)], cols['back'])
        p.line([(x + 7, y1 - 6), (x + 7, y1 - 60)], tone(cols['back'])[3], 0.4)
    elif bk == 'rope':    # 縄の輪（肩から斜めに掛ける）
        pass
    elif bk == 'net':
        pass


def draw_rope(p, b, t, cols):
    if t.get('back') != 'rope':
        return
    cx, cy = b.sw * 0.15, (b.sh_y + b.waist_y) / 2 + 2
    rx, ry = b.sw * 1.15, b.sw * 0.9
    if p.sil:
        p.v.ellipse(cx, cy, rx + 3.5, ry + 3.5, SIL, rot=-25)
        p.v.ellipse(cx, cy, rx - 3.5, ry - 3.5, p.bg, rot=-25)
        return
    tn = tone(cols['back'])
    p.v.ellipse(cx, cy, rx, ry, 'none', tn[3], 8.4, rot=-25)
    p.v.ellipse(cx, cy, rx, ry, 'none', tn[0], 7.0, rot=-25)
    p.v.ellipse(cx, cy, rx, ry, 'none', tn[1], 0.4, rot=-25)


def draw_weapon(p, b, t, hands, cols):
    w = t.get('weapon'); wc = cols['wood']; st = '#c9d0da'
    if not w:
        return
    hr = hands.get(1); hl = hands.get(-1)
    kind = w
    if kind == 'staff_v':      # 六尺杖：体の横に縦
        x = hr[0] + 0.5
        p.stick((x, 3), (x, b.top + 32), 2.2, wc)
        if t.get('rings'):
            for k in range(t['rings']):
                p.v.ellipse(x, b.top + 28 - k * 4.2, 2.6, 2.0, 'none', SIL if p.sil else '#4a4a55', 0.9)
    elif kind == 'staff_h':    # 棒を両手で横に（腰の前）
        p.stick((hl[0] - 30, hl[1] + 3), (hr[0] + 30, hr[1] - 3), 2.4, wc)
    elif kind == 'bachi':      # 撥を二本
        for h, s in ((hr, 1), (hl, -1)):
            p.stick(h, (h[0] + s * 18, h[1] + 14), 2.0, wc)
    elif kind == 'jitte':
        p.stick(hr, (hr[0] - 2, hr[1] + 30), 1.4, st)
        p.stick((hr[0] - 0.5, hr[1] + 7), (hr[0] + 4, hr[1] + 13), 1.0, st)
    elif kind == 'odachi':     # 大太刀を肩に担ぐ（刃先は肩の後ろから斜め上へ）
        a = (hr[0] - 4, hr[1] - 6); bb = (hr[0] - 62, hr[1] + 86)
        p.stick(a, lerp(a, bb, 0.18), 2.2, '#2a2c40')
        p.stick(lerp(a, bb, 0.18), bb, 3.0, st)
    elif kind == 'iai':        # 腰の刀（横）
        y = b.waist_y - 2
        p.stick((-b.wh - 26, y + 4), (b.wh + 6, y - 3), 2.6, '#2b3352')
        p.stick((b.wh + 6, y - 3), (b.wh + 16, y - 5), 2.0, '#e6dfd0')
    elif kind == 'yumi':       # 弓：背より高い縦の弧
        x = hl[0] - 3
        if p.sil:
            p.v.line([(x + 6, b.top + 34), (x - 4, (b.top + 34 + 20) / 2), (x + 6, 20)], SIL, 2.4)
        else:
            p.v.line([(x + 6, b.top + 34), (x - 4, (b.top + 34 + 20) / 2), (x + 6, 20)], '#3a2418', 2.4)
            p.v.line([(x + 6, b.top + 34), (x + 6, 20)], '#efe6d2', 0.35)
    elif kind == 'tanto2':     # 逆手の短刀を二本（下へ）
        for h, s in ((hr, 1), (hl, -1)):
            p.stick(h, (h[0] + s * 3, h[1] - 22), 1.5, st)
    elif kind == 'kunai':      # 上げた手にクナイ
        p.stick(hr, (hr[0] + 3, hr[1] + 14), 1.6, st)
        p.stick(hl, (hl[0] - 2, hl[1] - 10), 1.4, st)
    elif kind == 'fan2':       # 鉄扇を二つ開く（半円）
        for h, s in ((hr, 1), (hl, -1)):
            r = 17
            P = [h] + [(h[0] + s * r * math.cos(a), h[1] + r * math.sin(a)) for a in [math.radians(x) for x in range(-20, 120, 10)]]
            p.fill(P, cols['acc'], smooth=False)
            if not p.sil:
                for a in range(-20, 121, 20):
                    p.v.line([h, (h[0] + s * r * math.cos(math.radians(a)), h[1] + r * math.sin(math.radians(a)))], '#3a3040', 0.25)
    elif kind == 'kasa':       # 番傘を開いて頭上に（仕込み）
        cx, cy = hl[0] + 4, b.top + 24
        R = 46
        P = [(cx + R * math.cos(math.radians(a)), cy - 8 + R * 0.38 * math.sin(math.radians(a))) for a in range(0, 181, 15)]
        P = [(cx - R, cy - 8)] + P[::-1][1:-1] + [(cx + R, cy - 8)]
        dome = [(cx - R, cy - 8), (cx - R * 0.7, cy + 6), (cx, cy + 14), (cx + R * 0.7, cy + 6), (cx + R, cy - 8), (cx, cy - 4)]
        p.stick(hl, (cx, cy + 12), 1.4, '#4a3a30')
        kc = cols.get('kasa', cols['acc'])
        p.fill(dome, kc, smooth=True, t=0.45, shade=cx + R * 0.35)
        if not p.sil:   # 蛇の目：生成りの輪
            ring = [(cx + R * 0.55 * math.cos(math.radians(a)), cy + 4 + 6 * math.sin(math.radians(a))) for a in range(180, 361, 20)]
            p.v.line(ring, '#ece6da', 2.2, op=0.9)
            for k in range(-4, 5):
                p.v.line([(cx, cy + 13), (cx + k * R / 4.2, cy - 6 + abs(k) * 0.3)], tone(kc)[3], 0.3)
        p.stick(hr, (hr[0] + 2, hr[1] - 26), 1.5, st)
    elif kind == 'kusari':     # 鎖鎌：鎌と、手から垂れて回る鎖の弧
        p.stick(hr, (hr[0] + 2, hr[1] + 12), 1.4, wc)
        p.stick((hr[0] + 2, hr[1] + 12), (hr[0] + 9, hr[1] + 10), 1.6, st)
        P = []
        R = t.get('chain_r', 22)
        for k in range(25):
            a = math.radians(-90 + k * 14.5)
            P.append((hl[0] - R * 0.9 + R * math.cos(a) * 0.95, hl[1] + 6 + R * 0.55 + R * math.sin(a)))
        if p.sil:
            p.v.line([hl] + P, SIL, 1.6)
        else:
            p.v.line([hl] + P, '#5d6678', 0.9, dash='1.4,0.7')
        p.fill(capsule(P[-1], (P[-1][0] + 1, P[-1][1] - 2), 2.0, 2.0, 6), '#3b3a45')
    elif kind == 'bokuto':     # 短い木刀
        p.stick(hr, (hr[0] + 14, hr[1] + 30), 2.0, wc)
    elif kind == 'sao':        # 長い竹棹：斜めに、頭のはるか上まで
        p.stick((hr[0] + 18, -2), (hr[0] - 40, b.top + 95), 2.0, '#8a8a52')
    elif kind == 'tsubame':    # 投げ刃（小柄）を指の間に、短い刀を逆手
        for k in range(3):
            p.stick((hr[0] + k * 1.2, hr[1]), (hr[0] + 3 + k * 3, hr[1] + 9), 0.8, st)
        p.stick(hl, (hl[0] - 2, hl[1] - 24), 1.6, st)
    elif kind == 'mori':       # 銛：縦に長く、穂先に返し
        x = hr[0] + 1
        p.stick((x, 2), (x, b.top + 46), 2.0, wc)
        p.stick((x, b.top + 46), (x, b.top + 62), 1.0, st)
        p.stick((x, b.top + 54), (x - 3.5, b.top + 50), 0.8, st); p.stick((x, b.top + 54), (x + 3.5, b.top + 50), 0.8, st)
    elif kind == 'kai':        # 櫂：両手で大きく（刃が広い）
        a = (hl[0], hl[1]); bb = (hr[0] + 52, hr[1] + 70)
        p.stick(lerp(a, bb, -0.12), bb, 2.4, wc)
        d = (bb[0] - a[0], bb[1] - a[1]); L = math.hypot(*d); u = (d[0] / L, d[1] / L); n = (-u[1], u[0])
        tip = (bb[0] + u[0] * 30, bb[1] + u[1] * 30)
        P = [(bb[0] + n[0] * 2, bb[1] + n[1] * 2), (tip[0] + n[0] * 6, tip[1] + n[1] * 6), (tip[0] + u[0] * 4, tip[1] + u[1] * 4), (tip[0] - n[0] * 6, tip[1] - n[1] * 6), (bb[0] - n[0] * 2, bb[1] - n[1] * 2)]
        p.fill(P, wc, smooth=True, t=0.3)
    elif kind == 'yari_hold':  # 祭具の短い槍（竿）を縦に
        x = hr[0] + 0.5
        p.stick((x, 3), (x, b.top + 40), 2.0, wc)
        p.fill([(x - 2.2, b.top + 40), (x, b.top + 54), (x + 2.2, b.top + 40)], st)
        p.stick((x - 3, b.top + 39), (x + 3, b.top + 39), 1.2, cols['acc'])
    elif kind == 'tobiguchi_s':   # 短い鳶口（手鉤）
        p.stick(hr, (hr[0] + 4, hr[1] + 40), 2.0, wc)
        p.stick((hr[0] + 4, hr[1] + 40), (hr[0] - 6, hr[1] + 44), 2.0, '#4a4a55')
    elif kind == 'tobiguchi':  # 長い鳶口：斜めに高く、先に鉤
        a = (hr[0] + 8, 0); bb = (hr[0] - 22, b.top + 70)
        p.stick(a, bb, 2.4, wc)
        p.stick(bb, (bb[0] - 12, bb[1] - 4), 2.4, '#4a4a55')
        p.stick(bb, (bb[0] + 3, bb[1] + 4), 1.8, '#4a4a55')
    elif kind == 'tankan':     # 足場の単管（鉄の管）を肩に斜めに担ぐ
        a = (hr[0] + 26, hr[1] - 16); bb = (hr[0] - 78, hr[1] + 44)
        p.stick(a, bb, 1.9, '#9aa0aa')
        if not p.sil:
            p.v.line([lerp(a, bb, 0.02), lerp(a, bb, 0.98)], '#d8dde6', 0.35)
    elif kind == 'kakeya':     # 掛矢：大きな木槌を肩に
        a = (hr[0], hr[1]); bb = (hr[0] - 36, hr[1] + 30)
        p.stick(a, bb, 2.4, wc)
        d = (bb[0] - a[0], bb[1] - a[1]); L = math.hypot(*d); u = (d[0] / L, d[1] / L); n = (-u[1], u[0])
        c0 = (bb[0] + u[0] * 2, bb[1] + u[1] * 2)
        P = [(c0[0] + n[0] * 14 + u[0] * 0, c0[1] + n[1] * 14), (c0[0] + n[0] * 14 + u[0] * 11, c0[1] + n[1] * 14 + u[1] * 11), (c0[0] - n[0] * 14 + u[0] * 11, c0[1] - n[1] * 14 + u[1] * 11), (c0[0] - n[0] * 14, c0[1] - n[1] * 14)]
        p.fill(P, wc, shade=None)
    elif kind == 'tekagi2':    # 手鉤を両手に
        for h, s in ((hr, 1), (hl, -1)):
            p.stick(h, (h[0] + s * 2, h[1] - 14), 1.6, wc)
            p.stick((h[0] + s * 2, h[1] - 14), (h[0] + s * 8, h[1] - 17), 1.4, '#4a4a55')
    elif kind == 'kaginawa':   # 鉤縄：垂れた縄と鉤
        if p.sil:
            p.v.line([hr, (hr[0] + 6, hr[1] - 14), (hr[0] + 3, hr[1] - 30)], SIL, 1.0)
        else:
            p.v.line([hr, (hr[0] + 6, hr[1] - 14), (hr[0] + 3, hr[1] - 30)], '#b8a27a', 0.9)
        p.stick((hr[0] + 3, hr[1] - 30), (hr[0] + 8, hr[1] - 35), 1.4, '#4a4a55')
    elif kind == 'matoi_s':    # 小さな纏を手に高く
        x = hr[0]; y1 = b.top + 58
        p.stick((x, hr[1] - 6), (x, y1), 2.0, wc)
        p.fill([(x - 8, y1 - 18), (x + 8, y1 - 18), (x + 7, y1 - 1), (x - 7, y1 - 1)], cols['acc'])
        p.fill([(x - 4.5, y1 - 1), (x + 4.5, y1 - 1), (x + 3, y1 + 7), (x - 3, y1 + 7)], cols['back'], smooth=True)
    elif kind == 'hoko':       # 鉾（幅の広い穂の短い槍）
        x = hr[0] + 0.5
        p.stick((x, 10), (x, b.top + 22), 2.0, wc)
        p.fill([(x - 4, b.top + 22), (x - 2.2, b.top + 36), (x, b.top + 42), (x + 2.2, b.top + 36), (x + 4, b.top + 22)], st, smooth=True, t=0.3)
    elif kind == 'naginata':   # 薙刀：高く、反った刃
        a = (hr[0] + 6, 2); bb = (hr[0] - 14, b.top + 62)
        p.stick(a, bb, 2.2, wc)
        d = (bb[0] - a[0], bb[1] - a[1]); L = math.hypot(*d); u = (d[0] / L, d[1] / L); n = (-u[1], u[0])
        P = [bb, (bb[0] + u[0] * 14 + n[0] * 3.5, bb[1] + u[1] * 14 + n[1] * 3.5), (bb[0] + u[0] * 30 + n[0] * 6, bb[1] + u[1] * 30 + n[1] * 6), (bb[0] + u[0] * 22 + n[0] * 0.5, bb[1] + u[1] * 22), (bb[0] - n[0] * 1.5, bb[1] - n[1] * 1.5)]
        p.fill(P, st, smooth=True, t=0.35)
    elif kind == 'tachi':      # 太刀を腰に佩き、片手で抜きかけ
        p.stick((hr[0] - 2, hr[1]), (hr[0] + 34, hr[1] + 46), 2.4, st)
        p.stick((-b.wh - 4, b.waist_y - 6), (-b.wh - 30, b.waist_y - 22), 2.6, '#2a2830')
    elif kind == 'pair':       # 対の刀（両手に、外へ開いて下げる）
        for h, s in ((hr, 1), (hl, -1)):
            p.stick(h, (h[0] + s * 16, h[1] - 40), 2.4, st)
    elif kind == 'pair_up':    # 対の刀：片方は上段、片方は下段
        p.stick(hr, (hr[0] - 14, hr[1] + 44), 2.4, st)
        p.stick(hl, (hl[0] - 18, hl[1] - 38), 2.4, st)
    elif kind == 'short_down':  # 短い刀を下げる
        p.stick(hr, (hr[0] + 2, hr[1] - 34), 1.8, st)
    elif kind == 'short2_back':  # 二本の短刀を後ろへ引く（低い走り）
        for h, s in ((hr, 1), (hl, -1)):
            p.stick(h, (h[0] + s * 22, h[1] - 6), 1.6, st)
    elif kind == 'yari_long':  # 長槍：体の前を斜めに低く、遠くまで
        p.stick((hl[0] - 40, hl[1] - 34), (hr[0] + 44, hr[1] + 30), 2.0, wc)
        p.fill([(hr[0] + 43, hr[1] + 28), (hr[0] + 58, hr[1] + 40), (hr[0] + 45, hr[1] + 32)], st)
    elif kind == 'katana_back':  # 刀を背に横（両肩の上に柄と鞘尻）
        y = b.sh_y + 6
        p.stick((-b.sw - 22, y - 6), (b.sw + 16, y + 6), 2.6, '#2a2830')
        p.stick((b.sw + 16, y + 6), (b.sw + 26, y + 9), 2.0, '#8a8f99')
    elif kind == 'none':
        pass


# ───────── 一人を描く ─────────
def draw_figure(v, t, sil=False, bg=BG):
    p = Pen(v, sil, bg)
    b = Body(t)
    F = FACTION[t['fac']]
    cols = dict(F['cols']); cols.update(t.get('cols', {}))
    cols.setdefault('sleeve', cols['main'])
    # 背負い物（体の後ろ）
    draw_back(p, b, t, cols)
    # 後ろへ回る物（大太刀の刃など）は weapon で描く。先に腕の位置を決める
    pr, pl = t.get('arms', ('down', 'down'))
    # 脚
    draw_legs(p, b, t, cols['legs'], cols['shoe'])
    # 腕（後ろ側：袖の幅で描く前に、体の下の服）
    p.fill(torso_poly(b), cols['under'], shade=3)
    if t.get('top') in ('cape', 'poncho', 'mino'):
        hands = {}
        for s, pose in ((1, pr), (-1, pl)):
            if pose != 'hidden':
                hands[s] = draw_arm(p, b, t, s, pose, t.get('sleeve_r', 4.5), cols)
        sr = draw_top(p, b, t, cols['main'])
        draw_rope(p, b, t, cols)
    else:
        sr = draw_top(p, b, t, cols['main'])
        draw_rope(p, b, t, cols)
        hands = {}
        for s in (1, -1):
            draw_shoulder(p, b, t, cols.get('armor', cols['main']), s)
        for s, pose in ((1, pr), (-1, pl)):
            hands[s] = draw_arm(p, b, t, s, pose, sr, cols)
    draw_head(p, b, t, cols)
    if t.get('top') in ('cape', 'poncho', 'mino'):
        for s in (1, -1):
            draw_shoulder(p, b, t, cols.get('armor', cols['main']), s)
    hands.setdefault(1, (b.sw + 4, b.waist_y)); hands.setdefault(-1, (-b.sw - 4, b.waist_y))
    if hands[1] is None:
        hands[1] = (b.sw * 0.6, b.waist_y + 4)
    if hands[-1] is None:
        hands[-1] = (-b.sw * 0.6, b.waist_y + 4)
    draw_weapon(p, b, t, hands, cols)
    return b


# ───────── 勢力と型の表 ─────────
FACTION = {
    'jo':   {'name': '定速会', 'sub': '坂の町の警固', 'key': '#a5352b',
             'cols': {'main': '#a5352b', 'under': '#e6dfd0', 'legs': '#2f3550', 'shoe': '#3a3a48', 'skin': '#e2b89c', 'hair': '#2a2530', 'band': '#e9e2d3', 'tekko': '#2b3352',
                      'hood': '#a5352b', 'mask': '#e6dfd0', 'hat': '#3b3540', 'acc': '#e6dfd0', 'back': '#6a4a30', 'wood': '#8a6a46', 'c_eri': '#2b3352'}},
    'neko': {'name': '猫足', 'sub': '路地と屋根の子ら', 'key': '#1f8f86',
             'cols': {'main': '#1f8f86', 'under': '#24343c', 'legs': '#2e3340', 'shoe': '#2a2f38', 'skin': '#ecc7ad', 'hair': '#1f2028', 'band': '#c9a24a', 'tekko': '#1f4e55',
                      'hood': '#1f8f86', 'mask': '#1f4e55', 'hat': '#1f4e55', 'acc': '#c9a24a', 'back': '#1f4e55', 'wood': '#6a5038', 'c_eri': '#1f4e55'}},
    'wata': {'name': '渡り衆', 'sub': '川筋の渡し場（椋の群れ）', 'key': '#6e6258',
             'cols': {'main': '#6e6258', 'under': '#ece6da', 'legs': '#3e3a3a', 'shoe': '#3a3434', 'skin': '#d9ad8f', 'hair': '#2a2422', 'band': '#d9772e', 'tekko': '#3e3a3a',
                      'hood': '#8a5a3a', 'mask': '#ece6da', 'hat': '#b49a6a', 'acc': '#d9772e', 'back': '#6a5a40', 'wood': '#8a7050', 'c_eri': '#d9772e'}},
    'tobi': {'name': '鳶', 'sub': '再開発の足場の職人', 'key': '#5b4a9a',
             'cols': {'main': '#5b4a9a', 'under': '#2f2c3f', 'legs': '#6c6a7c', 'shoe': '#2a2838', 'skin': '#c99a7a', 'hair': '#d8dde6', 'band': '#e8e4ea', 'tekko': '#2f2c3f',
                      'hood': '#5b4a9a', 'mask': '#e8e4ea', 'hat': '#d8dde6', 'acc': '#e8e4ea', 'back': '#7a6a52', 'wood': '#8a6a46', 'c_eri': '#e8e4ea'}},
    'miya': {'name': '宮守', 'sub': '石段の社の衆', 'key': '#6f7a3a',
             'cols': {'main': '#6f7a3a', 'under': '#ece6d6', 'legs': '#ece6d6', 'shoe': '#3a3830', 'skin': '#e0b596', 'hair': '#24221e', 'band': '#ece6d6', 'tekko': '#2a2830',
                      'hood': '#ece6d6', 'mask': '#ece6d6', 'hat': '#2a2830', 'acc': '#2a2830', 'back': '#6f7a3a', 'wood': '#5a4a36', 'c_eri': '#2a2830', 'armor': '#4a5228'}},
    'kage': {'name': '影', 'sub': '無風の連れ（色を抜かれた走り手）', 'key': '#4a4e5e',
             'cols': {'main': '#4a4e5e', 'under': '#363a48', 'legs': '#3a3e4c', 'shoe': '#2a2c36', 'skin': '#c4c2c8', 'hair': '#202228', 'band': '#8a8f99', 'tekko': '#363a48',
                      'hood': '#4a4e5e', 'mask': '#8a8f99', 'hat': '#363a48', 'acc': '#8a8f99', 'back': '#363a48', 'wood': '#3a3c46', 'c_eri': '#363a48'}},
}

# 格：下＝下っ端、手＝手練れ、頭＝頭（勢力の中の長。ボスとは別）
ROSTER = [
    # ── 定速会：四角（法被）と縦の一本（杖）。正直な拍 ──
    dict(key='jo_wakashu', fac='jo', rank='下', name='若衆', H=172, sw=19, girth=13, top='happi', hem=0.47, stripe='#e9e2d3', bottom='momohiki', head='hachimaki', face='bare', weapon='staff_v', arms=('down', 'down'), move='杖の正直な二拍。片方が崩れると、もう片方が前に出てかばう'),
    dict(key='jo_taiko', fac='jo', rank='下', name='太鼓打ち', H=164, sw=21, girth=17, hip=18, top='vest', hem=0.5, sleeve='none', bottom='momohiki', head='hachimaki', face='bare', back='taiko', weapon='bachi', arms=('side', 'side'), cols={'under': '#e6dfd0'}, move='撥の二本で、祭りの太鼓の拍で打つ（ドン・ドン・休・ドン）'),
    dict(key='jo_jitte', fac='jo', rank='下', name='十手持ち', H=158, sw=17.5, girth=12.5, crouch=0.25, stance=1.6, top='happi', hem=0.5, bottom='tucked', head='jingasa', face='bare', weapon='jitte', arms=('high', 'down'), sleeve='full', box=False, move='十手で受けて絡める（弾くと相手の刃が一拍止まる）。小さく速い二連'),
    dict(key='jo_odachi', fac='jo', rank='手', name='大太刀', H=184, sw=24, girth=15, stance=1.7, tails=True, top='crop', hem=0.56, bottom='hakama', head='hachimaki', face='bare', weapon='odachi', arms=('shoulder', 'chest'), sleeve='none', cols={'legs': '#2f3550'}, move='担いだまま止める長さが毎回違う。振り下ろしは一つで重い'),
    dict(key='jo_iai', fac='jo', rank='手', name='居合', H=176, sw=18, girth=13, crouch=0.45, stance=1.8, top='haori', hem=0.3, flare=9, tamoto=True, sleeve='full', bottom='hakama', head='sando', face='bare', weapon='iai', arms=('chest', 'chest'), move='静止が予兆。止まった長さで抜きの速さが決まる'),
    dict(key='jo_yumi', fac='jo', rank='手', name='弓', H=178, sw=18, girth=12.5, top='happi', hem=0.46, bottom='tattsuke', head='hachimaki', tails=True, face='bare', back='quiver', weapon='yumi', arms=('down', 'side'), move='高い所から射る。矢は弾ける。番えの長さが予兆'),
    dict(key='jo_banto', fac='jo', rank='頭', name='番頭', H=186, sw=23, girth=16, top='hanten', hem=0.33, flare=4, stripe='#e9e2d3', bottom='momohiki', head='bun', face='bare', weapon='staff_h', arms=('bar', 'bar'), rings=2, cols={'hair': '#cfcbd2'}, move='両肩に渡した杖を下ろす向きで、来る側が分かる。三拍目を溜める'),
    # ── 猫足：小さく低い三角（頭巾の角）。半拍のずれ ──
    dict(key='neko_koneko', fac='neko', rank='下', name='子猫', H=148, heads=6.2, sw=16, girth=11, crouch=0.45, stance=1.3, top='poncho', hem=0.42, flare=3, bottom='shorts', head='hood_pt', peak=0.7, face='cloth', weapon='tanto2', arms=('low_in', 'low_in'), move='逆手の二本で低く速い。溜めの途中に腰だけ沈む虚'),
    dict(key='neko_yane', fac='neko', rank='下', name='屋根走り', H=168, heads=7.4, sw=16.5, girth=11, leg_r=5.2, crouch=0.15, stance=1.4, top='crop', hem=0.58, bottom='shorts', head='hood_pt', peak=1.0, face='cloth', weapon='kunai', arms=('throw', 'down'), sleeve='full', move='塀や屋根から降りてくる。クナイを投げてから寄る'),
    dict(key='neko_ogi', fac='neko', rank='手', name='扇', H=160, sw=17, girth=12, top='haori', hem=0.42, flare=3, sleeve='full', bottom='tattsuke', head='hood_pt', peak=0.45, face='cloth', weapon='fan2', arms=('out', 'out'), move='開いた鉄扇で受けて流す。扇を閉じた時だけ打ってくる'),
    dict(key='neko_kasa', fac='neko', rank='手', name='番傘', H=170, sw=17.5, girth=12.5, top='happi', hem=0.45, bottom='tattsuke', head='bare', face='cloth', weapon='kasa', arms=('down', 'up'), cols={'kasa': '#1f5f5a'}, move='開いた傘で姿を隠し、閉じる音で抜く（仕込み）'),
    dict(key='neko_kusari', fac='neko', rank='手', name='鎖鎌', H=164, sw=17, girth=11.5, top='crop', hem=0.55, sleeve='full', bottom='tattsuke', head='hood_rd', chain_r=28, face='cloth', weapon='kusari', arms=('side', 'side'), move='分銅の鎖を回す。回りの速さが溜め'),
    dict(key='neko_deshi', fac='neko', rank='頭', name='招きの弟子', H=170, sw=18, girth=12.5, top='haori', hem=0.27, flare=5, tamoto=True, sleeve='full', bottom='hakama', head='bare', face='bare', mask_up=True, weapon='short_down', arms=('down', 'up'), cols={'main': '#d8d2c4', 'mask': '#f4f1ea', 'legs': '#1f4e55'}, move='上げた手の側から来る（招きの教え）。替える前に一度止まる'),
    # ── 渡り衆：翼と群れ（燕尾・笠・長い竿）。交代と擦れ違い ──
    dict(key='wata_renjaku', fac='wata', rank='下', name='連雀', H=142, heads=6.0, sw=15, girth=11, top='crop', hem=0.5, bottom='momohiki', head='hood_rd', face='cheek', weapon='bokuto', arms=('down', 'down'), cols={'hood': '#8a5a3a', 'main': '#8a5a3a'}, move='三人で縦一列。小技の二連、一太刀で崩れる。交代の拍'),
    dict(key='wata_saosashi', fac='wata', rank='下', name='棹差し', H=174, sw=18.5, girth=13, top='happi', hem=0.45, bottom='tucked', head='suge', face='bare', weapon='sao', arms=('pole_lo', 'down'), move='長い棹で遠くから突く。棹を引いた長さが溜め'),
    dict(key='wata_tsubame', fac='wata', rank='手', name='燕', H=178, heads=7.3, sw=17.5, girth=11.5, top='tail', hem=0.47, c_tail='#2c3f8a', bottom='momohiki', head='bare', face='bare', weapon='tsubame', arms=('up_out', 'down'), cols={'main': '#2c3f8a', 'c_tail': '#2c3f8a'}, move='擦れ違って抜け、遠くで返す大きな弧。投げ刃の前に指で「チン」'),
    dict(key='wata_mino', fac='wata', rank='手', name='蓑', H=170, sw=19, girth=14, top='mino', hem=0.44, flare=6, bottom='momohiki', head='suge', face='bare', weapon='mori', arms=('down', 'hidden'), cols={'main': '#9a8a5a'}, move='銛の突きは真っ直ぐで遠い。突いた後に引く（返し）'),
    dict(key='wata_kai', fac='wata', rank='手', name='櫂', H=182, sw=22, girth=15, top='happi', hem=0.5, sleeve='none', bottom='tattsuke', head='bare', face='tenugui', weapon='kai', arms=('front', 'chest'), cols={'mask': '#ece6da'}, move='櫂の横薙ぎは広く遅い。水を掻くように二度続く'),
    dict(key='wata_sendatsu', fac='wata', rank='頭', name='先達', H=180, sw=19, girth=13.5, top='coat', hem=0.2, flare=13, sleeve='full', bottom='momohiki', head='brim', face='bare', weapon='yari_hold', arms=('down', 'down'), cols={'hat': '#5a524c'}, move='群れの次の者を指す（空の群れが先に曲がる）。自分は最後に出る'),
    # ── 鳶：逆三角と膨らんだ脚（ニッカ）。重く、遅らせ、引き寄せ ──
    dict(key='tobi_temoto', fac='tobi', rank='下', name='手元', H=164, sw=20, girth=14, crouch=0.15, stance=1.3, top='crop', hem=0.56, sleeve='full', bottom='nikka', head='helmet', face='bare', weapon='tankan', arms=('shoulder', 'chest'), cols={'main': '#4a4060'}, move='足場の単管を肩から振り下ろす。長く重い一打、振った後の戻りが遅い'),
    dict(key='tobi_kakeya', fac='tobi', rank='下', name='掛矢', H=170, sw=23, girth=19, hip=19, top='vest', hem=0.52, bottom='nikka', head='hachimaki', face='bare', weapon='kakeya', arms=('shoulder', 'chest'), cols={'under': '#2f2c3f', 'hair': '#2a2530'}, move='担いだ槌を打ち下ろす。地面が揺れる（足元の砂が先に跳ねる）'),
    dict(key='tobi_tobi', fac='tobi', rank='手', name='鳶', H=186, sw=22, girth=14, top='hanten', hem=0.45, stripe='#e8e4ea', sleeve='full', bottom='nikka', head='hachimaki', face='bare', weapon='tobiguchi', arms=('pole_lo', 'down'), cols={'hair': '#2a2530'}, move='長い鳶口の引き。溜めで後輪を擦って火花'),
    dict(key='tobi_hashigo', fac='tobi', rank='手', name='梯子', H=176, sw=20, girth=13.5, top='hanten', hem=0.45, stripe='#e8e4ea', sleeve='full', bottom='nikka', head='helmet', face='bare', back='ladder', weapon='tekagi2', arms=('side', 'side'), move='梯子を立てて上から降りる。手鉤の二連'),
    dict(key='tobi_nawa', fac='tobi', rank='手', name='縄', H=174, sw=20, girth=13, top='crop', hem=0.56, sleeve='none', bottom='nikka', head='hachimaki', tails=True, face='bare', back='rope', weapon='kaginawa', arms=('down', 'down'), cols={'back': '#b8a27a', 'hair': '#2a2530'}, move='鉤縄を投げ、張った縄の向きで次の打ちが来る側が分かる'),
    dict(key='tobi_wakamatoi', fac='tobi', rank='頭', name='若い纏持ち', H=172, sw=20, girth=13.5, top='hanten', hem=0.36, stripe='#e8e4ea', sleeve='full', bottom='nikka', head='hachimaki', face='bare', weapon='matoi_s', arms=('up', 'down'), cols={'hair': '#2a2530', 'acc': '#e8e4ea', 'back': '#5b4a9a'}, move='纏を回す。房が水平に開き切った時が打ち'),
    # ── 宮守：縦に高い・四角く広い裾（袴・草摺）。上から、対で ──
    dict(key='miya_ishidan', fac='miya', rank='下', name='石段番', H=170, sw=19.5, girth=13.5, top='happi', hem=0.45, sleeve='full', box=False, tamoto=True, tamoto_l=24, bottom='hakama', head='ajiro', face='bare', weapon='staff_h', arms=('front', 'front'), cols={'hat': '#b49a6a', 'legs': '#6f7a3a', 'main': '#ece6d6', 'c_eri': '#6f7a3a'}, move='石段の上から構え、棒の両端で交互に打つ'),
    dict(key='miya_hoko', fac='miya', rank='下', name='鉾持ち', H=168, sw=18, girth=12.5, stance=1.3, top='happi', hem=0.42, sleeve='full', box=False, tamoto=True, tamoto_l=26, bottom='hakama', head='eboshi', face='bare', weapon='hoko', arms=('down', 'down'), cols={'main': '#ece6d6', 'legs': '#6f7a3a', 'c_eri': '#6f7a3a'}, move='鉾の突きは一直線。突く前に穂先が一度下がる'),
    dict(key='miya_naginata', fac='miya', rank='手', name='薙刀', H=180, sw=21, girth=14, top='haori', hem=0.35, flare=5, tamoto=True, sleeve='full', bottom='hakama', head='kato', face='bare', weapon='naginata', arms=('pole_lo', 'down'), cols={'legs': '#ece6d6'}, move='大回し。高く掲げた刃が体ごと回って低く払う'),
    dict(key='miya_musha', fac='miya', rank='手', name='武者', H=182, sw=21, girth=15, top='armor', hem=0.42, flare=6, shoulder='osode', bottom='hakama', head='hachimaki', face='bare', weapon='tachi', arms=('front', 'down'), cols={'legs': '#ece6d6', 'band': '#6f7a3a'}, move='祭りの武者。太刀を抜きかけて止める＝来る。止めずに抜けば虚'),
    dict(key='miya_a', fac='miya', rank='頭', name='阿', H=188, sw=24, girth=16, stance=1.6, top='haori', hem=0.3, flare=7, tamoto=True, sleeve='full', bottom='hakama', head='topknot', face='mask_a', weapon='pair', arms=('side', 'side'), cols={'main': '#ece6d6', 'mask': '#d8cfb8', 'legs': '#6f7a3a'}, move='阿吽の先。口を開いた面。吐く息の音と同時に打つ'),
    dict(key='miya_un', fac='miya', rank='頭', name='吽', H=184, heads=7.4, sw=18, girth=12.5, stance=0.7, top='coat', hem=0.12, flare=2, sleeve='full', bottom='hakama', head='eboshi', face='mask_un', weapon='pair_up', arms=('high', 'down'), cols={'main': '#4a5228', 'mask': '#d8cfb8', 'legs': '#4a5228', 'hat': '#2a2830'}, move='阿吽の後。閉じた面。阿から 250ms 以上遅れて、無音で打つ'),
    # ── 影：縦の柱。何も揺れない。並走と無音 ──
    dict(key='kage_nukegara', fac='kage', rank='下', name='抜け殻', H=182, heads=7.6, sw=15.5, girth=11, top='coat', hem=0.05, flare=6, sleeve='full', bottom='momohiki', head='hood_rd', face='cloth', weapon='short_down', arms=('down', 'down'), move='上体を立てたまま、こちらと同じ速さで並ぶ。弾いて開けた差を 0.4 秒で詰め直す'),
    dict(key='kage_narabi', fac='kage', rank='下', name='並び', H=166, sw=17, girth=12, crouch=0.85, stance=1.4, top='crop', hem=0.5, sleeve='full', bottom='momohiki', head='hood_rd', face='cloth', weapon='short2_back', arms=('down', 'down'), move='低く後ろから追い付き、二本で挟む'),
    dict(key='kage_yari', fac='kage', rank='手', name='長槍', H=176, sw=18.5, girth=13, crouch=0.2, stance=1.5, top='coat', hem=0.3, flare=4, sleeve='full', bottom='hakama', head='sando', face='cloth', weapon='yari_long', arms=('front', 'front'), move='長い槍を低く構えたまま並走し、間合いの外から突く'),
    dict(key='kage_tare', fac='kage', rank='手', name='垂れ頭巾', H=174, sw=17.5, girth=12.5, top='poncho', hem=0.4, flare=7, bottom='momohiki', head='hood_long', face='cloth', weapon='kusari', arms=('side', 'side'), move='鎖の音が無い鎖鎌。頭巾の垂れが先に振れる'),
    dict(key='kage_ogaito', fac='kage', rank='手', name='大外套', H=180, sw=19, girth=13.5, top='cape', hem=0.18, flare=10, bottom='momohiki', head='hood_rd', face='cloth', weapon='none', arms=('hidden', 'hidden'), move='腕が見えない。外套の裾が割れた側から刃が出る'),
    dict(key='kage_kashira', fac='kage', rank='頭', name='影の頭', H=178, sw=19, girth=13, top='coat', hem=0.3, flare=3, sleeve='full', bottom='hakama', head='longhair', face='cloth', back='limp', weapon='iai', arms=('chest', 'down'), cols={'hair': '#9a9eb2'}, move='無風の型の写し。背に垂れたままの幟（風が無い印）。抜く前の静止が一拍ごとに長さを替える'),
]


# ───────── 影絵の差（1 − IoU）を測るための格子 ─────────
def metric_svg(path, k=0.6, cell=(130, 220), norm=False):
    """全員の影絵を同じ縮尺（1cm＝k px。175cm で 105px＝遊ぶ距離の敵の大きさ）で格子に並べる"""
    cw, ch = cell; n = len(ROSTER); cols = 10
    rows = (n + cols - 1) // cols
    cv = Canvas(cw * cols, ch * rows, bg='#ffffff')
    for i, t in enumerate(ROSTER):
        x0 = (i % cols) * cw + cw / 2; y0 = (i // cols) * ch + ch - 12
        v = View(cv, x0, y0, (105.0 / t['H']) if norm else k)
        draw_figure(v, t, sil=True, bg='#ffffff')
    cv.save(path)
    return dict(cols=cols, cw=cw, ch=ch, n=n)


if __name__ == '__main__':
    import sheets139
    sheets139.main()
