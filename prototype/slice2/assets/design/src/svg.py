# svg.py：設計画の共通の道具（docs/94）。単位は cm、原点は足元の中央、y は上向き。
# 点の列を Catmull-Rom で滑らかな三次ベジェにする（閉じた形・開いた線）。色は palette.py の名前で引く。
import math

class Canvas:
    def __init__(self, w, h, bg='#f4efe6'):
        self.w, self.h, self.bg, self.out, self.defs = w, h, bg, [], []

    def add(self, s):
        self.out.append(s)

    def svg(self):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}">'
                f'<defs>{"".join(self.defs)}</defs>'
                f'<rect width="{self.w}" height="{self.h}" fill="{self.bg}"/>' + ''.join(self.out) + '</svg>')

    def save(self, path):
        with open(path, 'w') as f:
            f.write(self.svg())


class View:
    """cm の座標を画素へ。ox, oy＝原点（足元）の画素、k＝1cm の画素、mirror＝左右反転"""
    def __init__(self, cv, ox, oy, k, mirror=False):
        self.cv, self.ox, self.oy, self.k, self.m = cv, ox, oy, k, mirror
        self.dx = 0.0   # 部品を横へずらす（cm）

    def p(self, x, y):
        x = x + self.dx
        return (self.ox + (-x if self.m else x) * self.k, self.oy - y * self.k)

    def pts(self, P):
        return [self.p(x, y) for x, y in P]

    # 滑らかな閉じた形
    def blob(self, P, fill, stroke=None, sw=0.0, t=0.5, op=1.0, extra=''):
        self.cv.add(f'<path d="{smooth(self.pts(P), True, t)}" fill="{fill}" {strk(stroke, sw * self.k)} fill-opacity="{op}" {extra}/>')

    # 角のある閉じた形
    def poly(self, P, fill, stroke=None, sw=0.0, op=1.0, extra=''):
        d = 'M' + ' L'.join(f'{x:.2f},{y:.2f}' for x, y in self.pts(P)) + 'Z'
        self.cv.add(f'<path d="{d}" fill="{fill}" {strk(stroke, sw * self.k)} fill-opacity="{op}" {extra}/>')

    # 混ぜた閉じた形：点ごとに 'c'（滑らか）か 's'（角）
    def shape(self, P, fill, stroke=None, sw=0.0, op=1.0, extra=''):
        pts = [(self.p(x, y), kind) for x, y, kind in P]
        self.cv.add(f'<path d="{mixed(pts)}" fill="{fill}" {strk(stroke, sw * self.k)} fill-opacity="{op}" {extra}/>')

    def line(self, P, stroke, sw, t=0.5, cap='round', op=1.0, dash=None, smooth_=True):
        pp = self.pts(P)
        d = smooth(pp, False, t) if smooth_ and len(pp) > 2 else 'M' + ' L'.join(f'{x:.2f},{y:.2f}' for x, y in pp)
        da = f'stroke-dasharray="{dash}"' if dash else ''
        self.cv.add(f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw * self.k:.2f}" stroke-linecap="{cap}" stroke-linejoin="round" stroke-opacity="{op}" {da}/>')

    def ellipse(self, x, y, rx, ry, fill, stroke=None, sw=0.0, rot=0, op=1.0):
        cx, cy = self.p(x, y)
        r = -rot if not self.m else rot
        self.cv.add(f'<ellipse cx="{cx:.2f}" cy="{cy:.2f}" rx="{rx * self.k:.2f}" ry="{ry * self.k:.2f}" transform="rotate({r} {cx:.2f} {cy:.2f})" fill="{fill}" {strk(stroke, sw * self.k)} fill-opacity="{op}"/>')

    def text(self, x, y, s, size=12, fill='#3a3550', anchor='start', weight='normal', px=False):
        cx, cy = (x, y) if px else self.p(x, y)
        self.cv.add(f'<text x="{cx:.1f}" y="{cy:.1f}" font-family="IPAGothic, IPAPGothic, sans-serif" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{s}</text>')

    # 先細りの肢（二つの円の外接）
    def limb(self, a, b, ra, rb, fill, stroke=None, sw=0.0):
        P = capsule(a, b, ra, rb)
        self.poly(P, fill, stroke, sw)


_UID = [0]


def uid(prefix='c'):
    """SVG の中で重ならない id（clipPath は id が重なると最初の形が使われ、瞳が消える）"""
    _UID[0] += 1
    return f'{prefix}{_UID[0]}'


def strk(c, w):
    return f'stroke="{c}" stroke-width="{w:.2f}" stroke-linejoin="round"' if c else 'stroke="none"'


def smooth(pp, closed, t=0.5):
    n = len(pp)
    if n < 2:
        return ''
    def P(i):
        if closed:
            return pp[i % n]
        return pp[max(0, min(n - 1, i))]
    d = f'M{pp[0][0]:.2f},{pp[0][1]:.2f}'
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0, p1, p2, p3 = P(i - 1), P(i), P(i + 1), P(i + 2)
        c1 = (p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3)
        c2 = (p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3)
        d += f' C{c1[0]:.2f},{c1[1]:.2f} {c2[0]:.2f},{c2[1]:.2f} {p2[0]:.2f},{p2[1]:.2f}'
    return d + ('Z' if closed else '')


def mixed(pts):
    """点ごとに角(s)か滑らか(c)。角の点では接線を 0 にする"""
    n = len(pts)
    d = f'M{pts[0][0][0]:.2f},{pts[0][0][1]:.2f}'
    for i in range(n):
        (p0, _), (p1, k1), (p2, k2), (p3, _) = pts[(i - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        t1 = 0 if k1 == 's' else 0.5
        t2 = 0 if k2 == 's' else 0.5
        c1 = (p1[0] + (p2[0] - p0[0]) * t1 / 3, p1[1] + (p2[1] - p0[1]) * t1 / 3)
        c2 = (p2[0] - (p3[0] - p1[0]) * t2 / 3, p2[1] - (p3[1] - p1[1]) * t2 / 3)
        d += f' C{c1[0]:.2f},{c1[1]:.2f} {c2[0]:.2f},{c2[1]:.2f} {p2[0]:.2f},{p2[1]:.2f}'
    return d + 'Z'


def capsule(a, b, ra, rb, n=10):
    ax, ay = a; bx, by = b
    dx, dy = bx - ax, by - ay
    L = math.hypot(dx, dy) or 1e-6
    ang = math.atan2(dy, dx)
    # 外接線の角度（半径の差）
    s = max(-0.99, min(0.99, (ra - rb) / L))
    off = math.acos(-s) if False else math.pi / 2 + math.asin(s)
    P = []
    for i in range(n + 1):
        t = ang + off + (2 * math.pi - 2 * off) * i / n
        P.append((ax + ra * math.cos(t), ay + ra * math.sin(t)))
    for i in range(n + 1):
        t = ang - off + (2 * off) * i / n
        P.append((bx + rb * math.cos(t), by + rb * math.sin(t)))
    return P


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def mirror(P):
    return [(-x, y) for x, y in P]


def sym(half):
    """右半分（x≥0、上から下へ）から、左右対称の閉じた形"""
    return half + [(-x, y) for x, y in reversed(half)]


def clip_x(P, x0, keep='right'):
    """多角形を縦線 x=x0 で切る（Sutherland–Hodgman）。陰の形を作る"""
    out = []
    n = len(P)
    ins = (lambda p: p[0] >= x0) if keep == 'right' else (lambda p: p[0] <= x0)
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]
        ia, ib = ins(a), ins(b)
        if ia:
            out.append(a)
        if ia != ib:
            t = (x0 - a[0]) / ((b[0] - a[0]) or 1e-9)
            out.append((x0, a[1] + (b[1] - a[1]) * t))
    return out


def sub_view(v, cx, top, hu, ref_top=158.0, ref_hu=158.0 / 6.5, ref_cx=0.0):
    """凪の頭の座標（頭頂 158、1 頭 24.31）で描いた顔の部品を、別の人物の頭（頭頂 top、1 頭 hu、中心 cx）へ写す View"""
    s = hu / ref_hu
    w = View(v.cv, 0, 0, v.k * s, v.m)
    # 凪の座標 (x, y) → 人物の座標 (cx + (x-ref_cx)*s, top + (y-ref_top)*s) → 画素
    px0, py0 = v.p(cx, top)
    w.ox = px0 - ((-ref_cx if not v.m else ref_cx)) * v.k * s
    w.ox = px0 + (-1 if v.m else 1) * (-ref_cx) * v.k * s
    w.oy = py0 + ref_top * v.k * s
    return w
