# 神々の着る物。質：16 白い石 17 金 18 光 19（予備）、4 布 13 羽 ほかは yoroi.py と同じ
#  体の寸法：足もと 0、腰 1.0、胸 1.30、肩 (±.184,1.458)、頭の真ん中 (0,1.715,.012)、前は +z、左手が +x
CH = bone(chest=1); SP = bone(chest=.6, spine=.4); HP = bone(hips=1)
SHI, KIN, HIK = 16, 17, 18
def soso(y, k0=.94): return suso(y, k0)
def koromo(m, n=9, l=.74, mat=4, y=1.0, flare=.10, trim=None, off=.030):  # 裾の長い衣。腿に付ける
    kusazuri(m, n, mat=mat, rows=1, l=l, y=y, flare=flare, off=off, trim=trim, gapf=-.04, cols=5, step=.004)
def eri(m, prof, mat=KIN, n=34, W=None): suri(m, prof, mat, W if W is not None else bone(chest=.8, neck=.2), n=n, c=(0, -.012))
def kata9(m, s, f, lo, hi, h=.012, mat=SHI, cap9=2600, **k):  # 肩の塊。左を作り、右は鏡
    q = 1 if s == 'L' else -1; g = (lambda p: f([p[0] * q, p[1], p[2]])); a, b = (lo[0], hi[0]) if q > 0 else (-hi[0], -lo[0]); m.sdf(g, (a, lo[1], lo[2]), (b, hi[1], hi[2]), h, mat, bone(**{'arm' + s: .62, 'clav' + s: .38}), cap9, **k)
def kabuto(m, f, lo, hi, h=.0105, mat=SHI, cap9=5000, W=None, **k): m.sdf(f, lo, hi, h, mat, HEAD if W is None else W, cap9, **k)
# 兜の芯：頭より一回り大きい卵。面は前へ少し尖る（四角い箱にしない）
def tama_kabuto(p, r=(.128, .165, .150), c=(0, 1.725, .018), saki=.030):
    x, y, z = p; k = saki * np.exp(-(x / .045) ** 2) * clip((y - 1.56) / .06, 0, 1) * clip((1.86 - y) / .10, 0, 1); return ell([x, y, z - k * (z > 0)], c, r)

def monban(m):  # 大きな門番：白い石の板。頭の後ろに、門の形の後立
    dou(m, mat=SHI, rows=2, off=.030, step=.012, trim=KIN, bulge=.02); obi(m, 1.0, .017, mat=KIN); obi(m, .968, .012, mat=4)
    koromo(m, 8, l=.62, flare=.07); kusazuri(m, 7, mat=SHI, rows=2, l=.34, step=.012, trim=KIN, flare=.075, off=.044, skip=())
    k_(m, mat=SHI, off=.018, trim=KIN, half=2.5); s_(m, mat=SHI, off=.018, trim=KIN)
    for s in 'LR':  # 丸屋根の肩：縦の溝
        def f(p):
            x, y, z = p; q = [x - .235, y - 1.475, z + .012]; a = np.arctan2(q[2], q[0] + .02); r = hyp(q[0] * .92, hyp(q[1] * 1.05, q[2] * .86)); R = .158 - .010 * ab(sin(a * 7)) ** .5 * clip(1 - ab(q[1]) / .16, 0, 1); d = mx(ab(r - R) - .012, -.045 - q[1] - .25 * q[0]); return d * .8
        kata9(m, s, f, (.06, 1.36, -.21), (.43, 1.68, .20))
        kata9(m, s, lambda p: mx(tor([p[0], p[1] + .24 * (p[0] - .235), p[2]], (.235, 1.432, -.012), .166, .013, 1), 0 * p[0] - 1), (.02, 1.34, -.21), (.43, 1.52, .20), mat=KIN, cap9=1100, h=.010)
        kata9(m, s, lambda p: cap(p, (.250, 1.620, -.012), (.262, 1.685, -.012), .022, .006), (.2, 1.58, -.06), (.3, 1.71, .04), mat=KIN, cap9=300, h=.008)
    eri(m, [(.105, 1.600), (.128, 1.560), (.165, 1.520), (.200, 1.492)], KIN); 
    f = lambda p: mx(mx(tama_kabuto(p), -(tama_kabuto(p) + .020)), 1.560 - p[1])
    suki = lambda p: mn(box(p, (0, 1.700, .19), (.0065, .085, .06), .004), box(p, (0, 1.752, .16), (.062, .0075, .08), .004))
    kabuto(m, lambda p: mx(f(p), -suki(p)), (-.17, 1.55, -.17), (.17, 1.92, .25), cap9=5200)
    kabuto(m, lambda p: mx(tama_kabuto(p, (.112, .148, .134)), 0 * p[0] - 1), (-.13, 1.56, -.14), (.13, 1.88, .19), mat=9, cap9=700, h=.016)  # 中の闇
    kan(m, 1.572, .120, .010, mat=KIN); m.tube([[0, 1.90, .02], [0, 1.895, .09], [0, 1.862, .148], [0, 1.80, .186]], [.010, .012, .011, .006], KIN, HEAD, k=7)
    # 後立：門。二重の輪と、間の放射の柱
    C0 = (0, 1.735, -.135)
    def mon(p): x, y, z = p; r = hyp(x, y - C0[1]); a = ab(x); d = np.where(y > C0[1], r, a); return d, z - C0[2] - .10 * (d / .34) ** 2 * -1
    def waku9(p, R, w, t): d, z = mon(p); return mx(mx(ab(d - R) - w, ab(z) - t), 1.50 - p[1])
    kabuto(m, lambda p: mn(waku9(p, .338, .020, .016), waku9(p, .212, .010, .012)), (-.38, 1.49, -.27), (.38, 2.11, .02), mat=KIN, cap9=3600)
    def nai(p):
        d, z = mon(p); an = np.arctan2(p[0], p[1] - C0[1]); k = ab(((an / (pi / 14)) % 1) - .5) * (pi / 14) * d; ue = mx(ab(z) - .006 - .006 * clip(k / .02, 0, 1), ab(d - .275) - .062); return mx(ue, C0[1] - .22 - p[1]) * .7
    kabuto(m, nai, (-.36, 1.50, -.27), (.36, 2.08, .02), mat=SHI, cap9=3400)
    m.tube([[0, 1.74, -.11], [0, 1.74, -.15]], [.05, .06], KIN, HEAD, k=10)

def inori(m):  # 祈り手：閉じた面と、床まで落ちる白い衣。輪は遊びの側で背に置く
    dou(m, mat=4, rows=2, off=.028, step=.006, trim=None); obi(m, 1.02, .012, mat=KIN); obi(m, 1.0, .010, mat=KIN)
    koromo(m, 11, l=1.02, flare=.17, off=.034, trim=KIN); nuno(m, 0, mat=16, l=.88, w=.13, a0=0, flare=.16, off=.050); nuno(m, 0, l=.90, w=.16, a0=PI, flare=.24, off=.052)
    # 肩を覆う丸い衣
    eri(m, [(.070, 1.565), (.115, 1.540), (.190, 1.495), (.262, 1.420), (.300, 1.330), (.318, 1.240)], 4, n=40, W=lambda P: (lambda k: bone(chest=1) * (1 - k) + (bone(clavL=.6, armL=.4) * (P[:, :1] > 0) + bone(clavR=.6, armR=.4) * (P[:, :1] <= 0)) * k)(np.clip((np.abs(P[:, :1]) - .08) / .10, 0, 1)))
    kan(m, 1.247, .318, .010, mat=KIN, W=lambda P: (lambda k: bone(chest=1) * (1 - k) + (bone(clavL=.6, armL=.4) * (P[:, :1] > 0) + bone(clavR=.6, armR=.4) * (P[:, :1] <= 0)) * k)(np.clip((np.abs(P[:, :1]) - .08) / .10, 0, 1)), n=40, z=-.012)
    kan(m, 1.560, .080, .012, mat=KIN, W=bone(chest=.7, neck=.3))
    for s in 'LR':  # 広い袖
        A, B_ = JT['fore' + s], JT['hand' + s]; ax = nz(B_ - A); u = nz(np.cross(ax, [0, 0, 1.])); w_ = np.cross(ax, u); t = np.linspace(0, 1, 9); a = np.arange(22) / 22 * 2 * PI; TT, AA = np.meshgrid(t, a, indexing='ij'); c = A - ax * .05 + ax * (TT[..., None] * .40); dn = clip(-(u[1] * cos(AA) + w_[1] * sin(AA)), 0, 1); R = .066 + .075 * TT ** 1.5 + .15 * dn * TT ** 2; P = c + (u * cos(AA)[..., None] + w_ * sin(AA)[..., None]) * R[..., None]; m.grid(P, np.stack([AA * .1, TT * .98 + .01], -1), [4, 80, 200, 1], bone(**{'fore' + s: 1}), .5 + .5 * TT, wrap=True); m.grid(P * .999 + c * .001, np.stack([AA * .1, TT], -1), [4, 20, 0, 1], bone(**{'fore' + s: 1}), .35, wrap=True, flip=True); m.tube(P[-1], .007, KIN, bone(**{'fore' + s: 1}), k=6, closed=True)
    # 頭巾：後ろへ長い
    def zu(p): x, y, z = p; b = sm(ell(p, (0, 1.735, -.002), (.142, .178, .158)), ell(rot(p, 0, -.55, (0, 1.80, -.10)), (0, 1.80, -.14), (.088, .100, .200)), .07); k = ell(p, (0, 1.700, .115), (.088, .128, .13)); return mx(mx(mx(b, -(b + .014)), -k), 1.545 - y - .1 * ab(x))
    kabuto(m, zu, (-.20, 1.52, -.36), (.20, 1.95, .20), mat=4, cap9=4200)
    # 面：目を閉じた、静かな顔
    def men9(p):
        x, y, z = p; X = ab(x); f = ell(p, (0, 1.695, .040), (.083, .122, .105)); f = sm(f, ell(p, (0, 1.690, .138), (.011, .034, .020)), .022)   # 鼻
        f = f + .009 * np.exp(-(((X - .032) / .020) ** 2 + ((y - 1.716) / .012) ** 2)); f = f - .0055 * np.exp(-(((X - .032) / .020) ** 2 + ((y - 1.706) / .007) ** 2)); f = f - .006 * np.exp(-((x / .020) ** 2 + ((y - 1.645) / .008) ** 2)); f = f + .004 * np.exp(-((x / .024) ** 2 + ((y - 1.636) / .0035) ** 2)); return mx(f, .03 - z)
    kabuto(m, men9, (-.10, 1.55, .02), (.10, 1.83, .19), h=.0062, mat=SHI, cap9=4200, am3=2)
    [m.tube([[q * .034, 1.690, .1335], [q * .036, 1.660, .1300], [q * .034, 1.628, .1240]], [.0022, .0030, .0010], KIN, HEAD, k=5) for q in (1, -1)]
    s_(m, mat=4, rows=2, trim=None, knee=0)

def nushi_mon(m):  # 門の主：塔の冠、厚い胸、長い前垂れ。胸の奥に光
    dou(m, mat=SHI, rows=3, off=.040, step=.012, trim=KIN, bulge=.035); obi(m, 1.0, .021, mat=KIN); obi(m, .962, .015, mat=KIN)
    koromo(m, 10, l=.78, flare=.10, trim=KIN); kusazuri(m, 7, mat=SHI, rows=3, l=.46, step=.012, trim=KIN, flare=.10, off=.050, skip=(3,)); nuno(m, 0, l=.82, w=.20, a0=0, flare=.12, off=.055)
    k_(m, mat=SHI, off=.024, trim=KIN, half=2.7); s_(m, mat=SHI, off=.024, trim=KIN)
    # 胸の丸窓：光の芯と、輪、縦の格子
    m.sdf(lambda p: ell(p, (0, 1.300, .165), (.070, .070, .030)), (-.09, 1.21, .11), (.09, 1.39, .22), .009, HIK, SP, 500); m.sdf(lambda p: mn(tor(p, (0, 1.300, .188), .082, .014, 2), mn(box(p, (0, 1.300, .198), (.0055, .08, .006)), mn(box(p, (.034, 1.300, .196), (.0045, .072, .006)), box(p, (-.034, 1.300, .196), (.0045, .072, .006))))), (-.11, 1.19, .16), (.11, 1.41, .22), .0062, KIN, SP, 2200)
    for s in 'LR':  # 三段の肩。上の段は小さな胸壁
        for i, (r, y, t) in enumerate(((.176, 1.450, .066), (.150, 1.530, .056), (.116, 1.600, .046))):
            def f(p, r=r, y=y, t=t, i=i):  # 筒の壁。縁に狭間を切る
                q = [p[0] - .245, p[1] - y + .22 * (p[0] - .245), p[2] + .012]; R = hyp(q[0], q[2]); a = np.arctan2(q[2], q[0]); ro = r + .020 * clip((q[1] + t) / (2 * t), 0, 1); k = ab(((a / (pi / 6)) % 1) - .5) * (pi / 6) * r - .018; kabe = mx(mx(R - ro, ro - .026 - R), ab(q[1]) - t); hazama = mx(k, t - .026 - q[1]) if i < 2 else 9. + 0 * R; futa = mx(R - ro + .01, ab(q[1] + t - .012) - .010); return mn(mx(kabe, -hazama), futa) * .85
            kata9(m, s, f, (.03, y - .15, -.24), (.47, y + .15, .22), h=.0095, cap9=2400)
            kata9(m, s, lambda p, r=r, y=y, t=t: tor([p[0], p[1] + .22 * (p[0] - .245), p[2]], (.245, y - t + .004, -.012), r + .004, .010, 1), (.03, y - .16, -.24), (.47, y + .10, .22), h=.0090, mat=KIN, cap9=900)
    eri(m, [(.112, 1.640), (.135, 1.590), (.180, 1.535), (.225, 1.500)], KIN)
    f = lambda p: tama_kabuto(p, (.130, .185, .152), (0, 1.735, .018), .040); suki = lambda p: mn(box(p, (0, 1.700, .20), (.0060, .105, .07), .004), mn(box(p, (.030, 1.690, .19), (.0045, .075, .07), .003), box(p, (-.030, 1.690, .19), (.0045, .075, .07), .003)))
    kabuto(m, lambda p: mx(mx(mx(f(p), -(f(p) + .020)), 1.560 - p[1]), -suki(p)), (-.17, 1.55, -.17), (.17, 1.94, .26), cap9=5200); kabuto(m, lambda p: tama_kabuto(p, (.112, .165, .132), (0, 1.735, .018), .034), (-.13, 1.56, -.14), (.13, 1.92, .20), mat=HIK, cap9=600, h=.018)
    # 冠：五つの塔
    for i in range(5):
        a = (i - 2) * .52; c = np.array([sin(a) * .150, 0, cos(a) * .150 + .010]); H9 = (.20, .27, .36, .27, .20)[i]; y0 = 1.835
        kabuto(m, lambda p: (lambda r, y: mn(mx(r - .026 - .006 * (y > y0 + H9 - .055), mx(y0 - y, y - y0 - H9)), mx(r - .034 * clip((y0 + H9 + .075 - y) / .075, 0, 1), y0 + H9 - y)))(hyp(p[0] - c[0], p[2] - c[2]), p[1]), (c[0] - .05, y0 - .02, c[2] - .05), (c[0] + .05, y0 + H9 + .10, c[2] + .05), h=.0095, mat=SHI if i % 2 else KIN, cap9=900)
    kan(m, 1.842, .152, .020, mat=KIN, z=.012); kan(m, 1.880, .140, .010, mat=KIN, z=.012); kan(m, 1.574, .124, .012, mat=KIN)
    # 背の光の輪（門の弓形）
    def yumi(p): r = hyp(p[0], p[1] - 1.55); return mx(mx(ab(r - .56) - .022, ab(p[2] + .24) - .018), 1.40 - p[1])
    m.sdf(yumi, (-.62, 1.38, -.28), (.62, 2.16, -.20), .013, KIN, CH, 2600)
    for i in range(11): a = (i - 5) * .27; m.tube([[sin(a) * .40, 1.55 + cos(a) * .40, -.24], [sin(a) * (.68 + .07 * (i % 2)), 1.55 + cos(a) * (.68 + .07 * (i % 2)), -.24]], [.012, .003], KIN, CH, k=6)
    m.tube([[-.52, 1.44, -.24], [-.16, 1.36, -.17], [.16, 1.36, -.17], [.52, 1.44, -.24]], [.014, .02, .02, .014], KIN, CH, k=7)
SETS = {'tk_monban': monban, 'tk_inori': inori, 'tk_mon': nushi_mon}
