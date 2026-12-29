# 空守（そらもり）：頭の無い機械の兵と、その残骸。寸法は m（全身 6.3m）。python3 sora.py <写し> [名…]
#  部品（soramori の動く体）と、動かない残骸を、同じ式から起こす。面は +z、輪の真ん中が原点、腕と脚は +y へ伸びる
import sys, os, json; A9 = sys.argv; sys.argv = [A9[0], A9[1]]; __name__ = 'x'; exec(open(os.path.join(os.path.dirname(os.path.abspath(A9[0])), 'kata.py')).read())
red = lambda L: (lambda p: __import__('functools').reduce(mn, [g(p) for g in L]))
UTI, HIK = [], []; RW = 1.15   # 輪の半径
def wa_hada(p):  # 割れた輪：断面は平たい楕円。上の右に口が開く
    x, y, z = p; a = np.arctan2(x, y); r = hyp(x, y); w = .150 + .050 * cos(a - .55 + pi); t = .205 + .045 * cos(a * 2 + 1.); d = (np.sqrt(((r - RW) / w) ** 2 + (ab(z) / t) ** 2.0) - 1) * w * .8; g = ab(((a - .55 + pi) % (2 * pi)) - pi); d = mx(d, (.24 - g) * RW * .9); return d   # 細い溝と継ぎ目は、材の側で出す
def wa_hika(p): x, y, z = p; a = np.arctan2(x, y); r = hyp(x, y); g = ab(((a - .55 + pi) % (2 * pi)) - pi); return mx(mx(ab(r - RW + .135 + .050 * cos(a - .55 + pi)) - .034, ab(z) - .050), (.30 - g) * RW)
def shin_hada(p):  # 芯：三枚の殻が、少しずつずれて噛み合う
    d = 9.; r = L3(p)
    for i in range(3): q = rot(rot(p, 1, i * 2.094), 0, .5); a = np.arctan2(q[2], q[0]); d = mn(d, mx(ab(r - .470 + .035 * i) - .030, (ab(a) - .80 + .22 * sin(q[1] * 5)) * .42))
    return d
def shin_hika(p): return L3(p) - .375 - .014 * sin(np.arctan2(p[0], p[2]) * 6 + p[1] * 9)
def koshi_hada(p): x, y, z = p; r = hyp(x, z * 1.25); b = mx(ell(p, (0, .05, 0), (.60, .34, .48)), y - .05 - .10 * r); b = mx(b, -ell(p, (0, .16, 0), (.48, .26, .37))); return mn(b, cap(p, (0, -.12, 0), (0, .52, 0), .085, .006))
def koshi_hika(p): return tor([p[0], p[1], p[2] * 1.25], (0, .108, 0), .540, .020, 1)
def eda(L, w=.165, b=.135):  # 腕と脚の一節：二本の細い骨が、間を空けて並ぶ
    def f(p):
        x, y, z = p; t = clip(y / L, 0, 1); s = b * sin(t * pi) ** .75; W = w * (.55 + .45 * sin(clip(t * 1.1, 0, 1) * pi) ** .6) * (1 - .25 * t); q = ab(x); d = (np.sqrt(((q - s) / (W * .60)) ** 2 + (z / (W * 1.05)) ** 2) - 1) * W * .55; d = mx(d, mx(-y, y - L)); fu = cyl(p, (0, 0, 0), w * 1.20, w * .95, 2); fu = mx(fu, -(hyp(x, y) - w * .55)); return mn(d, mn(fu, cyl(p, (0, L, 0), w * .86, w * .72, 2)))
    return f
def eda_hika(L, w=.165): return lambda p: mn(tor(p, (0, 0, 0), w * .72, .013, 2), mx(ab(ab(p[1] - L * .5) - L * .16) - .010, mx(ab(p[0]) - .16, ab(p[2]) - w * .50)))
def ban(R):  # 平たい盤の手：表（+y）は浅く凹み、同じ中心の輪が彫ってある
    def f(p): x, y, z = p; a = np.arctan2(x, z); r = hyp(x, z); h = .075 * (1 - .45 * (r / R) ** 2) + .012; c = .055 * (1 - (r / R) ** 2); d = mx(r - R + .030 * (ab(((a / (pi / 3.5)) % 1) - .5) < .055), ab(y - c * -1) - h) * .75; return mn(d, mn(ell(p, (0, -.10, 0), (R * .36, .085, R * .36)), cap(p, (0, -.10, 0), (0, -.26, 0), .070, .085)))
    return f
def ban_hika(R): return lambda p: tor(p, (0, .046, 0), R * .46, .020, 1)
def ashi_ban(p): x, y, z = p; r = hyp(x, z); return mn(mx(r - .40 + .30 * clip(y - .06, 0, 1), ab(y - .055) - .055), cap(p, (0, .08, 0), (0, .24, 0), .13, .085))
LK = {'l': 2.05, 's': 1.20, 'a': 1.72}
BUHIN = {'sora_wa': ([[-1.42, -1.42, -.30], [1.42, 1.42, .30]], .026, [(wa_hada, 7), (wa_hika, 15)], 4200), 'sora_shin': ([[-.54] * 3, [.54] * 3], .018, [(shin_hada, 7), (shin_hika, 15)], 2600), 'sora_koshi': ([[-.66, -.34, -.56], [.66, .56, .56]], .020, [(koshi_hada, 7), (koshi_hika, 15)], 1500), 'sora_te': ([[-.70, -.38, -.70], [.70, .18, .70]], .019, [(ban(.66), 7), (ban_hika(.66), 15)], 2000), 'sora_tes': ([[-.48, -.38, -.48], [.48, .16, .48]], .016, [(ban(.43), 7), (ban_hika(.43), 15)], 1300), 'sora_ashi': ([[-.44, -.03, -.44], [.44, .36, .44]], .018, [(ashi_ban, 7)], 700), **{'sora_e' + k: ([[-.34, -.24, -.24], [.34, L + .20, .24]], .021, [(eda(L), 7), (eda_hika(L), 15)], 1300) for k, L in LK.items()}}
# ================= 残骸 =================
def wq(A, Y, Z=(0, 0, 1)):  # 原点 A、+y の向き Y、+z の向き Z に据える
    A = np.array(A, float); Y = nz(np.array(Y, float)); X = nz(np.cross(Y, np.array(Z, float))); Z9 = np.cross(X, Y); T = lambda g: (lambda p: g([sum((p[i] - A[i]) * V[i] for i in range(3)) for V in (X, Y, Z9)]))
    def oku9(g):
        if g is wa_hada: UTI.append(T(lambda p: clip((RW + .02 - hyp(p[0], p[1])) / .10, 0, 1) * (hyp(p[0], p[1]) > .80) * (ab(p[2]) < .30)))
        if g is shin_hada: UTI.append(T(lambda p: clip((.435 - L3(p)) / .03, 0, 1) * (L3(p) < .46))); HIK.append(T(lambda p: L3(p) - .345))
        return T(g)
    return oku9
def fushi(A, B, k, Z=(0, 0, 1)): B = np.array(B, float); A = np.array(A, float); return wq(A, B - A, Z)(eda(np.linalg.norm(B - A) * 1.0))   # 二点を結ぶ一節
def ore(f, k=.05, s=0.): return lambda p: f(p) + k * mx(0, ns(p[0] * 2.3 + s, p[1] * 2.3, p[2] * 2.3 + s) - .62) * 2.2 + .012 * (ns(p[0] * 9 + s, p[1] * 9, p[2] * 9) - .5)   # 欠けと、削れた肌
def yuka(f): return lambda p: mx(f(p), -.25 - p[1])
def kiru9(f, n, d): n = nz(np.array(n, float)); return lambda p: mx(f(p), p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - d + .10 * (ns(p[0] * 5, p[1] * 5, p[2] * 5) - .5) + .05 * (ns(p[0] * 13, p[1] * 13, p[2] * 13) - .5))   # ぎざぎざに折れる
def ishi9(c, r, s): return lambda p: mx(ell(p, c, r) + .30 * min(r) * (ns(p[0] * 4 + s, p[1] * 4, p[2] * 4 + s) - .5), -.25 - p[1])
def suwari():  # 座り込んだ全身：輪が前へ傾き、長い腕が横へ伸びたまま
    T = wq((0, 2.05, -.25), (0, .93, .36), (0, -.36, .93)); L = [T(wa_hada), wq((.05, 1.30, .30), (.3, .9, .2))(shin_hada), wq((0, .42, -.10), (0, 1, .1))(koshi_hada), fushi((-.42, .45, .15), (-.72, 1.72, 1.05), 0), fushi((-.72, 1.72, 1.05), (-.80, .16, 1.85), 0), wq((-.80, 0, 1.90), (0, 1, 0))(ashi_ban), fushi((.42, .45, .15), (1.30, .95, 1.50), 0), fushi((1.30, .95, 1.50), (1.05, .10, 2.95), 0), wq((1.05, .08, 3.02), (0, .5, 1), (0, 1, 0))(ashi_ban), fushi((-1.18, 2.05, -.2), (-2.30, 1.35, .55), 0), fushi((-2.30, 1.35, .55), (-3.15, .20, 2.10), 0), wq((-3.30, .16, 2.35), (0, 1, .25))(ban(.66)), fushi((1.16, 1.75, -.10), (1.75, .42, -.40), 0), wq((1.95, .12, -.50), (.2, 1, 0))(ban(.43))]
    return [[-4.05, -.28, -1.35], [2.5, 3.45, 3.55]], .050, L, 5000, [[0, .1, 1.35, .95, 3.2], [-2.6, 1.2, 1.1, 1.2, 1.3], [.2, 1.9, 1.2, 1.1, 1.5]]
def utsubuse():  # うつ伏せの全身
    L = [wq((0, .38, 0), (0, .12, 1), (0, -1, .12))(wa_hada), wq((.25, .42, .15), (.5, .8, 0))(shin_hada), wq((.10, .25, -1.75), (0, .1, 1), (0, -1, 0))(koshi_hada), fushi((-.35, .3, -1.95), (-.75, .62, -3.50), 0, (0, 1, 0)), fushi((-.75, .62, -3.50), (-.55, .1, -5.10), 0, (0, 1, 0)), wq((-.55, .25, -5.20), (0, .1, -1), (0, 1, 0))(ashi_ban), fushi((.5, .3, -1.95), (1.55, .25, -3.20), 0, (0, 1, 0)), fushi((1.55, .25, -3.20), (.75, .12, -4.65), 0, (0, 1, 0)), fushi((-1.1, .35, .35), (-1.85, .50, 2.15), 0, (0, 1, 0)), fushi((-1.85, .50, 2.15), (-1.15, .12, 4.05), 0, (0, 1, 0)), wq((-1.05, .10, 4.65), (0, 1, .1))(ban(.66)), fushi((1.12, .3, .3), (1.75, .2, 1.25), 0, (0, 1, 0)), wq((2.15, .06, 1.75), (.3, 1, .1))(ban(.43))]
    return [[-2.15, -.28, -5.60], [2.70, 1.02, 5.40]], .056, L, 5000, [[0, 0, 1.3, 1.25, .75], [0, -3.2, 1.3, 1.8, .6], [-1.4, 3.0, .7, 2.0, .55]]
def wa1():  # 胸の輪だけ：斜めに地へ刺さる
    return [[-1.55, -.28, -.75], [1.55, 2.35, .75]], .032, [wq((0, .92, 0), (.20, .95, .22), (0, -.22, .97))(wa_hada), ishi9((-.9, -.05, .35), (.42, .30, .35), 1.), ishi9((.75, -.08, -.30), (.36, .26, .30), 4.)], 3200, [[0, 0, 1.35, .45, 2.1]]
def shin1(): return [[-.75, -.28, -.75], [.80, .95, .75]], .022, [wq((0, .34, 0), (.35, .8, .3))(shin_hada), lambda p: mx(shin_hika([p[0], p[1] - .34, p[2]]) + .05, 9 * 0 * p[0] - 9.), ishi9((.40, -.08, .32), (.28, .20, .24), 2.)], 2600, [[0, 0, .5, .5, .85]]
def ude_naga(): return [[-1.0, -.28, -2.35], [1.15, .95, 2.75]], .032, [fushi((.35, .15, -2.05), (-.35, .62, -.15), 0, (0, 1, 0)), fushi((-.35, .62, -.15), (.15, .14, 1.70), 0, (0, 1, 0)), wq((.22, .10, 2.10), (.1, 1, .12))(ban(.66))], 3200, [[0, -.1, .55, 1.95, .7], [.2, 2.1, .7, .6, .35]]
def ude_mijika(): return [[-.75, -.28, -1.05], [.80, .75, 1.10]], .024, [fushi((-.2, .12, -.90), (.20, .42, .15), 0, (0, 1, 0)), wq((.22, .20, .58), (.45, .85, .25))(ban(.43))], 1800, [[0, -.1, .5, .95, .5]]
def te1(): return [[-.95, -.28, -.75], [.95, 1.35, .75]], .026, [wq((0, .60, 0), (.12, .22, 1), (0, 1, 0))(ban(.66)), kiru9(fushi((.10, .62, -.10), (.55, -.60, -.45), 0), (0, -1, 0), .30), ishi9((-.45, -.10, .15), (.34, .24, .30), 7.)], 2400, [[0, 0, .72, .32, 1.25]]
def ashi1(): return [[-.80, -.28, -.85], [.85, 3.10, 1.30]], .034, [wq((0, .0, .0), (0, 1, 0))(ashi_ban), fushi((0, .16, 0), (.12, 1.78, -.42), 0), kiru9(fushi((.12, 1.78, -.42), (.35, 3.30, .55), 0), (.2, 1, .1), 2.72), ishi9((.42, -.10, .30), (.34, .24, .30), 9.)], 2600, [[.05, -.05, .45, .55, 2.6]]
def gake():  # 崖に刺さった半身：背（-z）が壁。輪の半分と、垂れた長い腕
    L = [kiru9(wq((0, 0, .25), (-.25, 1, .30), (0, -.30, .95))(wa_hada), (.35, .2, -1), .42), wq((.10, -.1, .55), (.3, .8, .4))(shin_hada), fushi((-1.05, .10, .45), (-1.35, -1.55, 1.15), 0), fushi((-1.35, -1.55, 1.15), (-1.05, -3.45, .75), 0), wq((-1.02, -3.95, .72), (.15, -1, .2))(ban(.66)), kiru9(fushi((1.0, .15, .35), (1.65, .65, 1.15), 0), (1, .3, .5), 1.95)]
    return [[-1.90, -4.45, -.80], [2.0, 1.55, 1.75]], .044, L, 4200, [[0, .35, 1.3, .7, 1.4]]
def yama():  # 砕けた破片の山
    import random; R = random.Random(5); L = [ishi9((0, -.12, 0), (1.45, .55, 1.25), 3.), kiru9(wq((-.35, .55, .10), (.5, .5, .6))(wa_hada), (1, .2, .3), .15), kiru9(wq((.75, .30, -.35), (.2, 1, .4))(ban(.66)), (-.6, .4, .8), .35), kiru9(fushi((.2, .1, .9), (1.2, .85, -.6), 0), (1, .5, -.4), 1.0), kiru9(wq((-.7, .45, -.6), (.6, .7, 0))(shin_hada), (0, 1, .3), .55)]
    for i in range(16): a = R.random() * 6.28; r = .6 + R.random() * 1.2; L.append(ishi9((r * cos(a), .10 + .30 * max(0, 1.3 - r) * R.random(), r * sin(a)), tuple(.10 + .16 * R.random() for _ in range(3)), i))
    return [[-2.1, -.28, -2.0], [2.1, 1.75, 2.0]], .040, L, 4500, [[0, 0, 1.35, 1.2, .8]]
def hanshin():  # 下半身を失って伏せ、腕を前へ伸ばしたままの上半身
    L = [wq((0, .95, 0), (0, .85, .55), (0, -.55, .85))(wa_hada), wq((0, .75, .15), (.2, .9, .1))(shin_hada), fushi((-1.12, .85, .10), (-1.70, 1.15, 1.70), 0), fushi((-1.70, 1.15, 1.70), (-1.30, .12, 3.10), 0), wq((-1.25, .08, 3.55), (0, 1, .05))(ban(.66)), fushi((1.12, .75, .10), (1.50, .40, 1.10), 0), wq((1.55, .10, 1.60), (0, 1, 0))(ban(.43)), ishi9((.2, -.1, -.8), (.7, .30, .5), 6.)]
    return [[-2.15, -.28, -1.50], [2.15, 2.25, 4.30]], .046, L, 4500, [[0, .1, 1.35, .8, 2.0], [-1.45, 2.3, .55, 1.5, .9]]
ZAN = {'suwari': suwari, 'utsubuse': utsubuse, 'wa': wa1, 'shin': shin1, 'ude_naga': ude_naga, 'ude_mijika': ude_mijika, 'te': te1, 'ashi': ashi1, 'gake': gake, 'yama': yama, 'hanshin': hanshin}
if len(A9) and A9[0].endswith('sora.py'):
    N9 = A9[2:]; tama9 = lambda k: k.startswith('sora_')
    for k in BUHIN:
        if not N9 or k in N9: b, h, P, c = BUHIN[k]; buki(k, b, h, P, c)
    for i, k in enumerate(ZAN):
        if N9 and 'zan_' + k not in N9: continue
        UTI.clear(); HIK.clear(); b, h, L, c, bx = ZAN[k](); c = c if c < 4200 else 8000; h = h * (.82 if c == 8000 else 1); U9 = list(UTI); K9 = [] if k == 'yama' else list(HIK); f = red(L); g = f if k == 'gake' else yuka(f); buki('zan_' + k, b, h, [(ore(g, .05, i * 3.7), 7)] + ([((lambda p, f=red(K9) if k == 'gake' else yuka(red(K9)): f(p)), 15)] if K9 else []), c, None, None, (lambda p: __import__('functools').reduce(mx, [u(p) for u in U9])) if U9 else (lambda p: 0 * p[0]), (.03, .10, .26))
    J9 = {k: ZAN[k]()[4] for k in ZAN}; R9 = {}
    for k in ZAN: q = json.load(open(DST + 'w/zan_' + k + '.json')) if os.path.exists(DST + 'w/zan_' + k + '.json') else None; R9[k] = {'tri': q['i'] // 3, 'lo': q['lo'], 'hi': q['hi'], 'box': J9[k]} if q else None
    open(os.path.join(HERE, '../../js/tenkuu/kami_zan.js'), 'w').write('// 空守の残骸の一覧（katachi/kami/sora.py が書く。手で直さない）。box：当たりの箱 [真ん中 x, 真ん中 z, 半分の幅 x, 半分の幅 z, 高さ]。単位 m、向き 0 の時\nexport const ZAN = {\n' + ''.join(f'  {k}: {json.dumps(v)},\n' for k, v in R9.items()) + '};\n')
