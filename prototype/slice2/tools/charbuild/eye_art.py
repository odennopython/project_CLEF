# eye_art.py：凪の目・眉の原画（docs/95 §9 の 4）。層を分けた SVG（目 2048×1536、虹彩 1024²、眉 2048×551）を描き、層ごとに PNG に焼く。
#   python3 tools/charbuild/eye_art.py [出力の dir]：assets/design/95_nagi_eye.svg（層を重ねた見本）と、焼いた層 eye_{white,lash}.png・iris.png・brow.png。
#   目の層は「凪の左目を正面から見た平面」の座標（cm、target.py と同じ）で描く。face.py は部品の頂点の中立の (x, y) をこの平面へ投げて UV にする。
#   層：白目（上まぶたの影・目頭の赤み）／睫毛（上まぶたの太い線＝目尻で払って先を細く、二重の線、下まつ毛＝目尻の 1/3）／虹彩（縦の階調・縁・瞳孔・上の大きな光と下の小さな光・瞳の下 1/3 の水平線）／眉（細く、毛先を払う）。
import sys, os, subprocess, hashlib
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import target as T

EYE_FR = (0.9, 6.4, 143.975, 148.1)   # 4 周目：睫毛を太くした分、枠を 0.4cm 上へ   # 目の平面の枠（x0, x1, y0, y1）cm → 2048×1536
IRIS_FR = 1.3                         # 虹彩の枠：中心から ±1.1cm → 1024²
BROW_FR = (0.9, 6.7, 147.15, 148.65)    # 眉の枠 → 2048×530
IRIS_C = (T.EYE_X + 0.07, 145.42); IRIS_R = (1.0, 1.18)   # 3 周目：瞳を目の幅の 52% へ、上まぶたが上を隠す
BROW = dict(inner=(1.4, 147.72), peak=(4.3, 148.16), tail=(6.15, 147.68))   # 4 周目：太くした睫毛との間を 0.22cm 空ける   # 2 周目：上まぶたの 1.2〜1.5cm 上へ下げた
EW, EH = 2048, 1536; K = EW / (EYE_FR[1] - EYE_FR[0])


def ex(x): return (x - EYE_FR[0]) * K
def ey(y): return (EYE_FR[3] - y) * K


def rim(n=60):
    up = T.path(T.EYE_UP, n); lo = T.path(T.EYE_LO, n); return up, lo


def normal(P):
    tg = np.gradient(P, axis=0); n = np.stack([-tg[:, 1], tg[:, 0]], 1); return n / np.linalg.norm(n, axis=1, keepdims=True)


def d_path(P, close=True, f=(ex, ey)):
    return 'M' + ' L'.join('%.1f,%.1f' % (f[0](x), f[1](y)) for x, y in P) + (' Z' if close else '')


def lash_band():
    """上まぶたの太い線：縁から下へ 0.06（虹彩の上に掛かる）、上へ厚み（目頭 0.04 → 目尻 0.34）。目尻の外へ払い（先は尖る）。"""
    up, _ = rim(80); u = np.linspace(0, 1, len(up)); nr = normal(up)
    if nr[len(nr) // 2, 1] < 0: nr = -nr   # 上向き
    # 3 周目：厚みを約 1.3 倍に（ゲームの寄り 17px/cm で 8px しかなく、色調の霞で茶の細線に見えた）
    th = np.interp(u, [0, 0.12, 0.35, 0.65, 0.88, 1.0], [0.11, 0.27, 0.5, 0.72, 0.84, 0.76])
    lo_edge = up - nr * np.interp(u, [0, 0.2, 1], [0.0, 0.13, 0.15])[:, None]
    hi_edge = up + nr * th[:, None]
    # 払い：目尻 (4.8,145.47) から外・上へ。上の縁は滑らかに、下の縁は目尻から先へ細る
    o = up[-1]; tip = o + np.array([0.9, 0.72])
    t = np.linspace(0, 1, 20)[:, None]
    hi_fl = (1 - t) ** 2 * hi_edge[-1] + 2 * (1 - t) * t * (hi_edge[-1] + np.array([0.45, 0.13])) + t ** 2 * tip
    lo_fl = (1 - t) ** 2 * lo_edge[-1] + 2 * (1 - t) * t * (o + np.array([0.45, 0.02])) + t ** 2 * tip
    P = np.concatenate([lo_edge, lo_fl[1:], hi_fl[::-1][1:], hi_edge[::-1]])
    # 下の払い（目尻から外・下へ短く細い一本）
    t2 = np.linspace(0, 1, 16)[:, None]; a = o + np.array([-0.05, -0.02]); tip2 = o + np.array([0.48, -0.2])
    l2a = (1 - t2) ** 2 * a + 2 * (1 - t2) * t2 * (o + np.array([0.25, -0.03])) + t2 ** 2 * tip2
    l2b = (1 - t2) ** 2 * (a + np.array([0, 0.07])) + 2 * (1 - t2) * t2 * (o + np.array([0.27, 0.03])) + t2 ** 2 * tip2
    P2 = np.concatenate([l2a, l2b[::-1]])
    return P, P2


def crease():
    up, _ = rim(60); u = np.linspace(0, 1, len(up)); nr = normal(up)
    if nr[len(nr) // 2, 1] < 0: nr = -nr
    m = (u > 0.2) & (u < 0.9); C = up[m] + nr[m] * np.interp(u[m], [0.2, 0.5, 0.9], [0.9, 1.0, 0.93])[:, None]
    uu = u[m]; w = 0.026 * np.sin(np.pi * (uu - 0.2) / 0.7) ** 0.7 + 0.004
    nc = normal(C)
    if nc[len(nc) // 2, 1] < 0: nc = -nc
    return np.concatenate([C + nc * w[:, None], (C - nc * w[:, None])[::-1]])


def lower_lash():
    _, lo = rim(60); u = np.linspace(0, 1, len(lo)); m = u > 0.6; L = lo[m]; uu = u[m]
    nr = normal(L)
    if nr[len(nr) // 2, 1] > 0: nr = -nr   # 下向き
    w = np.interp(uu, [0.6, 0.8, 1.0], [0.0, 0.03, 0.045])
    return np.concatenate([L - nr * 0.005, (L + nr * w[:, None])[::-1]])


def white_layer():
    up, lo = rim(80)
    O = np.concatenate([up, lo[::-1]])
    s = ['<defs><linearGradient id="ws" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bdb6d4"/><stop offset="0.42" stop-color="#e4dfec"/><stop offset="0.8" stop-color="#fbf8f4"/></linearGradient>'
         '<radialGradient id="wc" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#f0c4c0"/><stop offset="1" stop-color="#fbf8f4" stop-opacity="0"/></radialGradient></defs>']
    # 枠の外まで白（白目の板は開きより広い。見えるのは穴の中だけ）
    s.append('<rect x="0" y="0" width="%d" height="%d" fill="#fbf8f4"/>' % (EW, EH))
    # 上まぶたの影：上の縁から下へ（縁の形に沿う帯）
    top = up + np.array([0, 0.25]); bot = up - np.array([0, 0.62])
    s.append('<path d="%s" fill="url(#ws)"/>' % d_path(np.concatenate([top, bot[::-1]])))
    s.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="url(#wc)"/>' % (ex(1.62), ey(145.12), 0.32 * K, 0.36 * K))
    return '\n'.join(s), O


def lash_layer():
    P, P2 = lash_band(); C = crease(); L = lower_lash()
    s = ['<defs><linearGradient id="lg" gradientUnits="userSpaceOnUse" y1="0" y2="0" x1="%.1f" x2="%.1f"><stop offset="0" stop-color="#16121c"/><stop offset="0.3" stop-color="#07070d"/><stop offset="0.8" stop-color="#07070d"/><stop offset="1" stop-color="#140d14"/></linearGradient></defs>' % (ex(1.5), ex(5.6)),
         '<path d="%s" fill="url(#lg)"/>' % d_path(P), '<path d="%s" fill="#1c1626"/>' % d_path(P2),
         '<path d="%s" fill="#3c2a3c"/>' % d_path(C), '<path d="%s" fill="#4a3446"/>' % d_path(L)]
    # 上まぶたの線の下の縁に、赤みのある細い線（まぶたの厚み。線の中に入れる）
    return '\n'.join(s)


def iris_layer(S=1024):
    k = S / (2 * IRIS_FR); c = S / 2
    X = lambda x: c + x * k; Y = lambda y: c - y * k
    rx, ry = IRIS_R
    s = ['<defs><linearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060a24"/><stop offset="0.3" stop-color="#0a1440"/><stop offset="0.5" stop-color="#112152"/><stop offset="0.68" stop-color="#1f4c8c"/><stop offset="0.86" stop-color="#3f7fbd"/><stop offset="1" stop-color="#6ba4d2"/></linearGradient><radialGradient id="iwarm" cx="0.5" cy="0.97" r="0.42"><stop offset="0" stop-color="#f3c98c" stop-opacity="0.6"/><stop offset="1" stop-color="#f3c98c" stop-opacity="0"/></radialGradient>'
         '<radialGradient id="ilow" cx="0.5" cy="0.9" r="0.42"><stop offset="0" stop-color="#8cc6f0" stop-opacity="0.8"/><stop offset="1" stop-color="#4f8ccc" stop-opacity="0"/></radialGradient>'
         '<linearGradient id="itop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1124" stop-opacity="0.85"/><stop offset="0.38" stop-color="#151a30" stop-opacity="0"/></linearGradient>'
         '<clipPath id="ic"><ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f"/></clipPath></defs>' % (X(0), Y(0), rx * k, ry * k)]
    s.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="url(#ig)"/>' % (X(0), Y(0), rx * k, ry * k))
    g = ['<g clip-path="url(#ic)">']
    g.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="url(#ilow)"/>' % (X(0), Y(-0.3), rx * k, ry * 0.8 * k))
    g.append('<rect x="0" y="%.1f" width="%d" height="%.1f" fill="url(#iwarm)"/>' % (c, S, c))   # 4 周目：下半分だけ、路面の照り返しの暖かい明るさ（上半分は紺）
    # 筋（放射の細い線、淡く）
    for a in np.linspace(0, 2 * np.pi, 28, endpoint=False):
        r0, r1 = 0.36, 0.95
        g.append('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#2a3a66" stroke-opacity="0.16" stroke-width="%.1f"/>' % (X(np.cos(a) * rx * r0), Y(np.sin(a) * ry * r0), X(np.cos(a) * rx * r1 * (0.8 + 0.2 * np.sin(a * 5))), Y(np.sin(a) * ry * r1 * (0.8 + 0.2 * np.sin(a * 5))), 0.016 * k))
    g.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="#151a30"/>' % (X(0), Y(0.07), 0.3 * k, 0.42 * k))   # 瞳孔（縦長 0.43×0.6）
    hy = -ry / 3 - 0.06   # 水平線：瞳の下 1/3
    g.append('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="%.1f" fill="#e8f1f7"/>' % (X(-rx * 0.86), Y(hy + 0.036), 2 * rx * 0.86 * k, 0.072 * k, 0.036 * k))
    g.append('<rect x="0" y="0" width="%d" height="%d" fill="url(#itop)"/>' % (S, c + 0.1 * k))   # 上まぶたの影（虹彩の上）
    g.append('</g>')
    s += g
    s.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="none" stroke="#121730" stroke-width="%.1f"/>' % (X(0), Y(0), rx * k - 0.03 * k, ry * k - 0.025 * k, 0.05 * k))
    s.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="#ffffff" transform="rotate(-18 %.1f %.1f)"/>' % (X(-0.38), Y(0.46), 0.31 * k, 0.23 * k, X(-0.38), Y(0.46)))   # 上の大きな光（光の側）
    s.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="#ffffff"/>' % (X(0.4), Y(-0.66), 0.075 * k))
    s.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="#ffffff"/>' % (X(0.36), Y(0.5), 0.1 * k))   # 4 周目：白い光をもう一つ（上の反対の側）   # 下の小さな光
    return '\n'.join(s)


def brow_layer():
    W = 2048; k = W / (BROW_FR[1] - BROW_FR[0]); H = int(round((BROW_FR[3] - BROW_FR[2]) * k))
    X = lambda x: (x - BROW_FR[0]) * k; Y = lambda y: (BROW_FR[3] - y) * k
    a, b, c = map(np.array, (BROW['inner'], BROW['peak'], BROW['tail']))
    t = np.linspace(0, 1, 60)[:, None]
    C = (1 - t) ** 2 * a + 2 * (1 - t) * t * (b + np.array([-0.3, 0.12])) + t ** 2 * c
    nr = normal(C)
    if nr[len(nr) // 2, 1] < 0: nr = -nr
    u = t[:, 0]; w = np.interp(u, [0, 0.08, 0.35, 0.75, 1.0], [0.1, 0.15, 0.155, 0.085, 0.0])
    top = C + nr * w[:, None] * 1.0; bot = C - nr * w[:, None] * 0.8
    P = np.concatenate([top, bot[::-1]])
    s = '<path d="%s" fill="#2a2d4a"/>' % ('M' + ' L'.join('%.1f,%.1f' % (X(x), Y(y)) for x, y in P) + ' Z')
    # 毛の流れ：眉頭に短い 3 本（払い）
    for dx, dy in ((0.0, 0.0), (0.12, 0.03), (0.24, 0.05)):
        p0 = a + np.array([dx, -0.06 + dy]); p1 = p0 + np.array([0.18, 0.13])
        s += '<path d="M%.1f,%.1f L%.1f,%.1f" stroke="#2a2d4a" stroke-width="%.1f" stroke-linecap="round"/>' % (X(p0[0]), Y(p0[1]), X(p1[0]), Y(p1[1]), 0.03 * k)
    return s, W, H


def svg(w, h, body, bg=None):
    return '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s%s</svg>' % (w, h, w, h, '<rect width="100%%" height="100%%" fill="%s"/>' % bg if bg else '', body)


def iris_in_eye():
    """見本の重ね用：虹彩の層を目の平面の位置へ（中立の視線）。"""
    S = 1024; k_ir = S / (2 * IRIS_FR); sc = K / k_ir
    return '<g transform="translate(%.1f %.1f) scale(%.4f) translate(%.1f %.1f)">%s</g>' % (ex(IRIS_C[0]), ey(IRIS_C[1]), sc, -S / 2, -S / 2, iris_layer())


def render(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    wl, O = white_layer(); ll = lash_layer(); il = iris_layer(); bl, BW, BH = brow_layer()
    layers = {'eye_white': svg(EW, EH, wl), 'eye_lash': svg(EW, EH, ll), 'iris': svg(1024, 1024, il), 'brow': svg(BW, BH, bl)}
    # 重ねた見本（設計の確認用）：白目は開きの形で切り、虹彩・睫毛を重ねる
    comp = svg(EW, EH, '<defs><clipPath id="op"><path d="%s"/></clipPath></defs><rect width="100%%" height="100%%" fill="#f4d9c6"/><g clip-path="url(#op)">%s%s</g>%s' % (d_path(O), wl, iris_in_eye(), ll))
    files = {}
    for name, s in list(layers.items()) + [('eye_comp', comp)]:
        p = os.path.join(out_dir, name + '.svg'); open(p, 'w').write(s); files[name] = p
    js = os.path.join(HERE, 'svg2png.js')
    for name, p in files.items():
        subprocess.run(['node', js, p, p[:-4] + '.png'], check=True, env=dict(os.environ, ALPHA='1' if name != 'eye_comp' else ''), stdout=subprocess.DEVNULL)
    return {k: v[:-4] + '.png' for k, v in files.items()}


def design_svg(path):
    """assets/design/95_nagi_eye.svg：層を重ねた目（2048 幅）と、虹彩・眉の層。"""
    wl, O = white_layer(); ll = lash_layer(); bl, BW, BH = brow_layer()
    body = ('<defs><clipPath id="op"><path d="%s"/></clipPath></defs><rect width="100%%" height="100%%" fill="#f4d9c6"/>'
            '<g id="white" clip-path="url(#op)">%s<g id="iris">%s</g></g><g id="lash">%s</g>'
            '<g id="brow" transform="translate(0 %d)">%s</g>') % (d_path(O), wl, iris_in_eye(), ll, EH, bl)
    open(path, 'w').write(svg(EW, EH + BH, body))


def src_hash():
    return hashlib.sha1((open(__file__).read() + open(os.path.join(HERE, 'target.py')).read()).encode()).hexdigest()[:10]


def layers(cache=os.environ.get('CB_CACHE', '/tmp/claude-0/cb/cache')):
    d = os.path.join(cache, 'eye_art_' + src_hash())
    names = ['eye_white', 'eye_lash', 'iris', 'brow', 'eye_comp']
    if not all(os.path.exists(os.path.join(d, n + '.png')) for n in names): render(d)
    return {n: os.path.join(d, n + '.png') for n in names}


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/cb/eye_art'
    print(render(out)); design_svg(os.path.join(HERE, '..', '..', 'assets', 'design', '95_nagi_eye.svg'))
