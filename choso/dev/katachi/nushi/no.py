# 野の主「日縛りのバルドゥーム」（docs/98 §6）の部品を、細かく起こし直す。骨組みと大きさは katachi/kami/sora.py のまま
#  python3 no.py <project_soul の写し> [名…]　→ assets/kami/w/no_*
import sys, os; HERE8 = os.path.dirname(os.path.abspath(__file__)); K8 = os.path.join(HERE8, '../kami/'); ARG8 = sys.argv[2:]; sys.argv = [K8 + 'sora.py', sys.argv[1]]; exec(open(K8 + 'sora.py').read().split('# ================= 残骸')[0])
def ns2(p, f, s=0.): return ns(p[0] * f + s, p[1] * f + s * .7, p[2] * f) - .5
def kake(p, k=1.):  # 風化：大きな欠け、細かい凹凸、走る割れ
    n = ns2(p, 3.1, 4.); h = ab(ns2(p, 2.2, 9.) + .35 * ns2(p, 6.5, 3.)); return k * (.050 * mx(0, n - .22) * 2 + .010 * ns2(p, 9., 1.) + .005 * ns2(p, 22., 2.) + .016 * clip(1 - h / .022, 0, 1) * (ns2(p, 1.4, 5.) > -.05))
def jiku(p, c, r, w):  # 軸受け：x 向きの円盤。同心の溝と、八つの鋲
    y, z = p[1] - c[1], p[2] - c[2]; q = hyp(y, z); X = ab(p[0]); a = np.arctan2(y, z); d = mx(q - r, X - w); d = d + .012 * (ab(q - r * .70) < r * .055) + .012 * (ab(q - r * .34) < r * .05); s = 2 * pi / 8; b = (a + s / 2) % s - s / 2; by = np.sqrt((q * cos(b) - r * .53) ** 2 + (q * sin(b)) ** 2 + (X - w) ** 2) - r * .085; return mn(d, by)
def wa2(p):  # 輪：内の縁に歯、面に刻んだ数の筋、外は十二の切れ込み
    d = no_wa(p)
    return d + kake(p)
def mori(p):  # 輪の面に載る数の筋（真鍮）
    x, y, z = p; a = np.arctan2(x, y); r = hyp(x, y); s2 = 2 * pi / 12; k = np.round(a / s2 - .5); c = a - (k + .5) * s2; u = c * r; n = (k % 12) + 1; st = np.full(np.shape(u), 9.)
    for i in range(4): st = mn(st, np.where(i < (n % 5), ab(u - (i - 1.5) * .070) - .011, 9.))
    st = mn(st, np.where(n >= 5, ab(ab(u) - .185) - .015, 9.)); mizo = mx(st - .006, ab(r - RW - .010) - .115); fu = mx(ab(ab(r - RW - .010) - .150) - .011, -9.); return mx(mn(mizo, fu), no_wa(p) - .020) + .003 * ns2(p, 20.)
def ha9(p): x, y, z = p; a = np.arctan2(x, y); r = hyp(x, y); s = 2 * pi / 60; b = ab(((a / s) % 1) - .5) * s * r; ri = RW - .175 - .060 * cos(a - .55 + pi); g = ab(((a - .55 + pi) % (2 * pi)) - pi); return mx(mx(b - .024 - .10 * mx(0, r - ri), ab(r - ri + .035) - .055), mx(ab(z) - .115, (.42 - g) * RW)) + .004 * ns2(p, 16.)
def soto2(p):
    x, y, z = p; a = np.arctan2(x, y) % (2 * pi); r = hyp(x, y); d = no_soto(p); s = .52 / 6; b = ab((((a - 1.1) / s) % 1) - .5) * s * r; me = mx(mx(.5 * s * r - b - .016, ab(r - 1.79) - .055), ab(z) - .050); me = mx(me, mx(1.02 - a, a - 4.66) * 1.5); return mn(d + .018 * (ab(ab(z) - .055) < .012) * (r < 1.72), me) + kake(p, .7)
def hari2(p):  # 影針：透かしと、縁の刃、根もとの軸
    x, y, z = p; d = no_hari(p); t = clip((y + 1.05) / 3.6, 0, 1); w = (.30 * (1 - t) ** .8 + .035) * (.62 + .38 * t); zc = z + .10 * t
    for y0, k in ((.10, .62), (.62, .58), (1.10, .54)): d = mx(d, -(mx(ab(y - y0) * .60 + ab(zc) - w * k * .62, ab(x) - 1.)))
    return d + kake(p, .7)
def harif(p):  # 針の縁と軸（真鍮）
    x, y, z = p; t = clip((y + 1.05) / 3.6, 0, 1); w = (.30 * (1 - t) ** .8 + .035) * (.62 + .38 * t); zc = z + .10 * t; return mn(mx(no_hari(p) - .014, w * .80 - ab(zc)), jiku(p, (0, -.55, 0), .26, .150))
def fushi2(L, w, b, rod=1):  # 手足の一節：殻の段に鋲と縁、両脇に支え棒、両端に軸受け
    f = eda(L, w, b)
    def g(p):
        x, y, z = p; d = f(p); t = clip(y / L, 0, 1); sg = (t * 3.) % 1.; d = d + .022 * (ab(sg - .90) < .035) * (t < .97) - .012 * (sg < .10) * (t > .05); a = np.arctan2(x, z); m = mx(ab(ab(a) - 1.15) - .020, ab(sg - .5) - .30); d = d + .020 * clip(-m / .012, 0, 1)
        for i in range(3):
            y0 = L * (i + .80) / 3; W = w * (1.12 - .62 * y0 / L) * .92; q = [ab(x), y, z]
            d = mn(d, L3(q, (W * .60, y0, W * .10)) - .030)
        if rod: q = [ab(x), y, z]; d = mn(d, cap(q, (w * .80, .02 * L, -w * .55), (w * .56, .62 * L, -w * .62), .040, .040)); d = mn(d, cap(q, (w * .56, .60 * L, -w * .62), (w * .50, .95 * L, -w * .20), .024, .024)); d = mn(d, cap(q, (w * .57, .54 * L, -w * .62), (w * .56, .64 * L, -w * .62), .055, .055))
        return d + kake(p, .75)
    return g
def fj(L, w):
    def g(p): q = [ab(p[0]), p[1], p[2]]; return mn(mn(jiku(p, (0, 0, 0), w * .66, w * .60), jiku(p, (0, L, 0), w * .50, w * .46)), mn(cap(q, (w * .56, .60 * L, -w * .62), (w * .50, .95 * L, -w * .20), .026, .026), cap(q, (w * .57, .54 * L, -w * .62), (w * .56, .64 * L, -w * .62), .058, .058)))
    return g
def koshi2(p):
    x, y, z = p; d = koshi_hada(p); q = [ab(x), y, z]; d = mn(d, jiku([ab(x) - .40, y, z], (0, -.10, .02), .235, .085)); s = curve(p, [(0, .10, -.05), (0, .34, -.13), (0, .62, -.10)], [.185, .150, .105]); d = mn(d, mx(s, ab(((y / .105) % 1) - .5) * .105 - .032)); d = d + .016 * (ab(((y / .16) % 1) - .5) < .06) * (z > .28); return d + kake(p, .8)
def me2(p):  # 芯の殻：厚く、割れ口が立つ
    r = L3(p); w = me_hada(p, .115); return mx(ab(r - .428) - .046, w - .0) + .014 * ns2(p, 10., 3.) + .006 * ns2(p, 26., 4.)
def tenkyu(p):  # 芯を囲む天球儀の輪。傾きの違う三つ。目盛りの歯
    d = 9.
    for R, ax, an, w9 in ((.560, 0, .42, .030), (.610, 2, 1.18, .024), (.655, 0, -.95, .020)): q = rot(p, ax, an); r = hyp(q[0], q[2]); a = np.arctan2(q[0], q[2]); h = ab(((a * 36 / (2 * pi)) % 1) - .5) < .16; d = mn(d, mx(ab(r - R) - .017 - .010 * h, ab(q[1]) - w9))
    for s in (1, -1): d = mn(d, L3(p, (s * .600, 0, .0)) - .052)
    return d * .85
def yubi2(p):  # 爪：三つの節に割れた鉄。節に真鍮の輪
    f = N0['sora_yubi'][2][0][0]; x, y, z = p; d = f(p); return mx(d - .010 * (((y * 3.4) % 1) < .75), -9.) + kake(p, .35)
def yubif(p): f = N0['sora_yubi'][2][0][0]; return mx(f(p) - .022, ab(((p[1] * 3.4 + .5) % 1) - .5) / 3.4 - .016)
def kara3(p): x, y, z = p; r = L3(p); return kara2(p) + .012 * (ab(((r - .47) * 0 + y * 5.2) % 1 - .5) < .05) + .010 * ns2(p, 9., 6.) + .005 * ns2(p, 24., 7.)
def te2(p): d = tanagokoro(.95)(p); x, y, z = p; r = hyp(x, z); return mn(d + .016 * (ab(r - .26) < .014) + .014 * (ab(r - .34) < .010), jiku([y + .20, x, z], (0, 0, 0), .20, .035)) + kake(p, .5)
def tes2(p): d = ban(.60)(p); x, y, z = p; r = hyp(x, z); return d + .014 * (ab(((r / .085) % 1) - .5) < .08) * (r > .16) + kake(p, .5)
def ashi2(p):
    x, y, z = p; d = ashi_ban(p); r = hyp(x, z); d = d + .016 * (ab(((r / .105) % 1) - .5) < .08) * (r > .20); return mn(d, jiku(p, (0, .28, 0), .165, .150)) + kake(p, .5)
B1 = N0 = BUHIN; LK9 = {k: (LK[k],) + HUTO[k] for k in 'lsa'}
N9 = {'no_wa': (B1['no_wa'][0], .0150, [(wa2, 7), (mori, 12), (ha9, 12), (no_wahi, 15)], 16000), 'no_soto': (B1['no_soto'][0], .0165, [(soto2, 7)], 7000), 'no_hari': ([[-.24, -1.12, -.42], [.24, 2.50, .42]], .0125, [(hari2, 7), (harif, 12), (no_harihi, 15)], 4800),
 'no_me': ([[-.72] * 3, [.72] * 3], .0100, [(me2, 7), (tenkyu, 12), (shin_hika, 15)], 10500), 'no_yubi': (B1['sora_yubi'][0], .0080, [(yubi2, 7), (yubif, 12)], 850), 'no_koshi': (B1['sora_koshi'][0], .0130, [(koshi2, 7), (koshi_hika, 15)], 9500), 'no_te': (B1['no_te'][0], .0140, [(te2, 7), (ban_hika(.95), 15)], 2600), 'no_tes': (B1['no_tes'][0], .0135, [(tes2, 7), (ban_hika(.60), 15)], 6000), 'no_ashi': (B1['sora_ashi'][0], .0130, [(ashi2, 7)], 4200), 'no_kara': (B1['sora_kara'][0], .0095, [(kara3, 7)], 2200)}
for k, q in (('l', 6200), ('s', 5000), ('a', 5400)):
    L, w, b = LK9[k]; bb = B1['sora_e' + k][0]; N9['no_e' + k] = ([[mn(bb[0][0], -w * 1.05), bb[0][1], bb[0][2]], [mx(bb[1][0], w * 1.05), bb[1][1], bb[1][2]]], .0135, [(fushi2(L, w, b), 7), (fj(L, w), 12)] + B1['sora_e' + k][2][1:], q)
if '-y' in ARG8: print({k: (v[0], v[1], v[3], len(v[2])) for k, v in B1.items() if k[:6] in ('sora_e', 'sora_a', 'sora_y', 'sora_k')}); sys.exit()
for k in ARG8 or N9: buki(k, *N9[k])
