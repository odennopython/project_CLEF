# 神々の着る物。質：16 白い石 17 金 18 光 19（予備）、4 布 13 羽 ほかは yoroi.py と同じ
#  体の寸法：足もと 0、腰 1.0、胸 1.30、肩 (±.184,1.458)、頭の真ん中 (0,1.715,.012)、前は +z、左手が +x
CH = bone(chest=1); SP = bone(chest=.6, spine=.4); HP = bone(hips=1)
SHI, KIN, HIK = 16, 17, 18
# ---- 腰から下：布と板を、重ねる順（off の小さい順）に一枚ずつ積む。外の一枚は、必ず内の一枚より外へ出る ----
_dou0, _wata0, _obi0, _d0 = dou, watagami, obi, sode
def dou(m, mat=0, kata=1, **k):  # kata=None で肩紐を付けない
    m.nashi = kata is None; m.tsuri = mat; m.doff = k.get('off', .022); return _dou0(m, mat=mat, **k)
def watagami(m, mat, off): getattr(m, 'nashi', 0) or _wata0(m, m.tsuri if m.tsuri in (4, 16, 17) else mat, off)
def obi(m, y=1.0, r=.013, mat=3, **k): k['off'] = max(k.get('off', .026), getattr(m, 'doff', 0) + .008); _obi0(m, y, r, mat, **k)
_HB = []
def HB(a):  # 腰まわりの体の太さ（帯・物入れまで含めて外側）
    if not _HB:
        A = np.arange(72) / 72 * 2 * PI; R = np.zeros(72)
        for y in (.86, .90, .94, .98, 1.01): c = np.tile([0, y, -.012], (72, 1)); R = np.maximum(R, uchi(c, np.stack([sin(A), 0 * A, cos(A)], -1), .002, .27, .05))
        R = np.max([np.roll(R, q) for q in (-2, -1, 0, 1, 2)], 0); [R.__setitem__(slice(None), (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4) for _ in range(6)]; _HB.append(R)
    R = _HB[0]; u = (np.asarray(a) / (2 * PI) * 72) % 72; q = np.floor(u).astype(int); f = u - q; return R[q % 72] * (1 - f) + R[(q + 1) % 72] * f
_ss = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
def _sou(m, off, l, flare, y, fn, ato=0.): m.__dict__.setdefault('koshi9', []).append((off, l, flare, y, fn, ato))
def koshi_tsumu(m):  # 溜めておいた物を、内から順に積む（kaku が最後に呼ぶ）
    L = sorted(getattr(m, 'koshi9', []), key=lambda q: q[0]); mae = []
    for off, l, flare, y0, fn, ato in L:
        def e(a, y, of=0., off=off, l=l, flare=flare, y0=y0, mae=tuple(mae)):
            d = np.maximum(0, y0 - y); r = off + flare * (d / l) ** 1.12 + of
            for g, lo in mae: r = np.maximum(r, g(a, np.maximum(y, lo)) + .010 + np.maximum(0, of))
            return r
        def P(a, y, of=0., e=e): R = HB(a) + e(a, y, of) * (.40 + .60 * _ss((1.0 - y) / .09)); return np.stack([sin(a) * R, y, cos(a) * R - .012], -1)
        fn(P); mae.append((lambda a, y, e=e, ato=ato: e(a, y) + ato, y0 - l))
def koromo(m, n=9, l=.74, mat=4, y=1.0, flare=.10, trim=None, off=.030, hiroi=1, fuka=1., kake=0., naname=0., naki=.7, atsu9=.975):  # 裾の長い衣。切れ目の無い一枚。襞が下ほど深い
    def fn(P):
        k = max(6, int(l / .055)); A, V = np.meshgrid(np.arange(72) / 72 * 2 * PI, np.linspace(0, 1, k)); hd = .5 + .5 * sin(A * n + 1.1 * sin(A * 2)); K9 = 1 + naname * sin(A + naki) - kake * clip(sin(A * 5 + 1) * sin(A * 11 + 2) * 1.6 - .25 + .5 * sin(A * 3), 0, 1); Q = P(A, y - l * V * K9, (.004 + .016 * V) * fuka * hd * min(1, l / .5)); U = np.stack([A * .20, V * (.70 if mat == SHI else .96) + .02], -1); W = suso(1.0, getattr(m, 'ashi', .94), .17); m.grid(Q, U, np.stack([0 * V + mat, 60 + 90 * V ** 3, 0 * V + 120, 0 * V], -1).reshape(-1, 4), W, .60 + .40 * hd, wrap=True); c = np.array([0, 0, -.012]); m.grid((Q - c) * [atsu9, 1, atsu9] + c, U, [mat, 20, 0, 0], W, .30, wrap=True, flip=True); E9 = np.stack([Q[-1], (Q[-1] - c) * [atsu9, 1, atsu9] + c]); atsu9 < .96 and m.grid(E9, np.stack([U[-1], U[-1] - [0, .1]]), [mat, 160, 0, 0], W, .62, wrap=True)  # 石の衣は、縁に厚みがある
        if trim is not None: m.tube(Q[-1], .0065, trim, W, k=6, closed=True)
    _sou(m, off, l, max(flare, .11 * l / .6 * hiroi), y, fn, .020 * min(1, l / .5))
def kusazuri(m, plates=7, mat=0, rows=4, l=.27, y=.985, flare=.055, off=.030, trim=2, gapf=.10, cols=5, skip=(), step=.006):
    def fn(P):
        for i in range(plates):
            if i in skip: continue
            a0 = (i + .5) / plates * 2 * PI - PI; da = PI / plates * (1 - max(.03, gapf)); W = suso(1.0, getattr(m, 'ashi', .94), .17); pos = lambda U, V, of: P(a0 + (U - .5) * 2 * da, y - l * V * (1 - .10 * np.abs(sin(a0))), of); ita(m, pos, rows, 7, mat, W, step=step, trim=None, top=False, per=max(2, int(l / rows / .07)))
            if trim is not None:
                for r in range(rows): u = np.linspace(.015, .985, 9)[None]; m.tube(pos(u, 0 * u + (r + 1) / rows, step + .0015)[0], .0046, trim, W, k=5)
    _sou(m, off, l, flare, y, fn, step + .004)
def nuno(m, side, mat=4, l=.40, w=.10, a0=0., y=.98, off=.034, rows=6, flare=.05):  # 垂れ布。幅は上から下まで同じ
    def fn(P):
        def pos(U, V, of): yy = y - l * V; R = np.linalg.norm(P(np.full(V.shape, a0), yy)[..., [0, 2]], axis=-1); return P(a0 + (U - .5) * w * (.95 + .30 * V) / R, yy, .004 + .006 * sin(V * 9 + U * 4) * V + of)
        W = suso(1.0, getattr(m, 'ashi', .94), .17); ita(m, pos, 1, 6, mat, W, step=.0, per=max(rows, int(l / .06)), trim=None, thick=.004); u = np.linspace(.01, .99, 9)[None]; m.tube(pos(u, 0 * u + 1, .002)[0], .0045, KIN, W, k=5)
    _sou(m, off, l, flare, y, fn, .012)
def suneate(m, side, mat=1, rows=1, off=.012, half=0, trim=2, knee=1):  # 脛を包む筒。前だけ膝の上まで立つ
    A, Bq = JT['shin' + side], JT['foot' + side]; ax = nz(Bq - A); L = np.linalg.norm(Bq - A); fr = nz(np.array([0, 0, 1.]) - ax * ax[2]); sd = np.cross(ax, fr); T, N = np.meshgrid(np.linspace(0, .92, 12), np.arange(24) / 24 * 2 * PI, indexing='ij'); d = fr * cos(N)[..., None] + sd * sin(N)[..., None]; c = A + ax * (T * L)[..., None]; R = soto(c.reshape(-1, 3), d.reshape(-1, 3), .001, .160, .012, .003).reshape(T.shape)
    R = np.max([np.roll(np.roll(np.pad(R, ((1, 1), (0, 0)), 'edge'), i, 0), j, 1)[1:-1] for i in (-1, 0, 1) for j in (-1, 0, 1)], 0); R = np.maximum(smooth(R, 14, True), .050 + .030 * _ss((.46 - T) / .24)); R = R + .010 * _ss((.52 - T) / .15) * np.clip(.60 * cos(N) + .80 * sin(N) * np.sign(A[0]) * np.sign(sd[0]), 0, 1); R = np.clip(R, .050, .092 + .020 * np.clip(.35 * cos(N) + sin(N) * np.sign(A[0]) * np.sign(sd[0]), 0, 1)) + off
    def pos(U, V, of):
        n_ = U * 2 * PI; mae = np.clip(cos(n_), 0, 1) ** 2; t = -.02 + .90 * V - .10 * mae * (1 - V) ** 2 * knee; u = np.clip(t / .92, 0, 1) * 11; i = np.minimum(u.astype(int), 10); f = u - i; q = (U * 24) % 24; j = np.floor(q).astype(int); g = q - j; r = (R[i, j % 24] * (1 - g) + R[i, (j + 1) % 24] * g) * (1 - f) + (R[i + 1, j % 24] * (1 - g) + R[i + 1, (j + 1) % 24] * g) * f; r = r + .012 * mae * np.clip(-t / .1, 0, 1) + .003 * (np.abs(((n_ + PI) % (2 * PI)) - PI) < .12); return A + ax * (t * L)[..., None] + (fr * cos(n_)[..., None] + sd * sin(n_)[..., None]) * (r + of)[..., None]
    W = lambda P: (lambda k: bone(**{'shin' + side: 1}) * (1 - k) + bone(**{'shin' + side: .55, 'thigh' + side: .45}) * k)(np.clip((P[:, 1:2] - A[1] + .01) / .06, 0, 1)); ita(m, pos, rows, 24, mat, W, step=.004, trim=None, wrap=True, per=max(2, 8 // rows)); u = np.arange(24)[None] / 24
    if trim is not None: [m.tube(pos(u, 0 * u + v, .003)[0], .0045, trim, W, k=5, closed=True) for v in (.004, .996)]
    E0 = pos(u, 0 * u + .01, 0.)[0]; m.grid(np.stack([E0, E0 * .55 + E0.mean(0) * .45 + [0, .012, 0], E0 * .02 + E0.mean(0) * .98 + [0, .016, 0]]), np.zeros((3, 24, 2)) + .3, [mat, 60, 60, 0], W, .55, wrap=True, flip=True); m.grid(np.stack([E0, E0 * .55 + E0.mean(0) * .45 + [0, .012, 0], E0 * .02 + E0.mean(0) * .98 + [0, .016, 0]]), np.zeros((3, 24, 2)) + .3, [mat, 60, 60, 0], W, .55, wrap=True)  # 膝の上の口をふさぐ
def soso(y, k0=.94): return suso(y, k0)
def eri(m, prof, mat=KIN, n=34, W=None): suri(m, prof, mat, W if W is not None else bone(chest=.8, neck=.2), n=n, c=(0, -.012))
def kata9(m, s, f, lo, hi, h=.012, mat=SHI, cap9=2600, **k):  # 肩の塊。左を作り、右は鏡
    q = 1 if s == 'L' else -1; g = (lambda p: f([p[0] * q, p[1], p[2]])); a, b = (lo[0], hi[0]) if q > 0 else (-hi[0], -lo[0]); m.sdf(g, (a, lo[1], lo[2]), (b, hi[1], hi[2]), h, mat, bone(**{'arm' + s: .62, 'clav' + s: .38}), cap9, **k)
def kabuto(m, f, lo, hi, h=.0105, mat=SHI, cap9=5000, W=None, **k): m.sdf(f, lo, hi, h, mat, HEAD if W is None else W, cap9, **k)
# 兜の芯：頭より一回り大きい卵。面は前へ少し尖る（四角い箱にしない）
def tama_kabuto(p, r=(.128, .165, .150), c=(0, 1.725, .018), saki=.030):
    x, y, z = p; k = saki * np.exp(-(x / .045) ** 2) * clip((y - 1.56) / .06, 0, 1) * clip((1.86 - y) / .10, 0, 1); return ell([x, y, z - k * (z > 0)], c, r)

def hiyoke(m, c, R, kata=0., mae=0., W=None, n=11, kake=2.4, oya=None, atsu=44):  # 日除け：骨と、煤で黒くした薄い石。日の沈まない都で、皆がこれを負う。c 真ん中、kata 横の傾き、mae 前への傾き、kake 欠けた所の向き
    c = np.array(c, float); W = HEAD if W is None else W; cz, sz, cx, sx = np.cos(kata), np.sin(kata), np.cos(mae), np.sin(mae); U = np.array([[cz, sz, 0], [-sz * cx, cz * cx, sx], [sz * sx, -cz * sx, cx]])   # 行：右・上・前
    def f(p): q = [sum((p[i] - c[i]) * U[k][i] for i in range(3)) for k in range(3)]; r = hyp(q[0], q[2]); a = np.arctan2(q[0], q[2]); e = ab(sin(a * n * .5)); da = ab(((a - kake + pi) % (2 * pi)) - pi); rr = R * (1 - .075 * e - .34 * clip(1 - da / .42, 0, 1) - .03 * ns(q[0] * 14, q[2] * 14, 2.)); ana = (ns(q[0] * 9 / R * .5 + 3, q[2] * 9 / R * .5, 5.) - 1.25 + 1.1 * clip(r / R, 0, 1)) * R * .10; return mx(mx(ab(q[1] + .16 * R * (r / R) ** 2) - max(.0085, R / atsu), r - rr), clip(ana, -.05, .05)) * .8
    b = R * 1.08; m.sdf(f, tuple(c - b), tuple(c + b), R / 40, 9, W, 3400)
    P = lambda a, r, y=0.: tuple(c + U[0] * sin(a) * r * R + U[2] * cos(a) * r * R + U[1] * (y - .16 * R * r * r))
    for i in range(n):
        a = i * 2 * PI / n; k = .72 if abs((a - kake + PI) % (2 * PI) - PI) < .30 else 1.05; m.tube([P(a, .05, -.012), P(a, .5 * k, -.014), P(a, k, -.012)], [.0115, .0090, .0045], SHI, W, k=5)
    m.sdf(lambda p: ell(p, tuple(c), (.040, .024, .040)), tuple(c - .06), tuple(c + .06), .011, KIN, W, 260)
    if oya is not None: m.tube([oya[0], oya[1], tuple(c)], [.020, .017, .014], SHI, CH, k=7)
def mekakushi(m, R=(.128, .182, .152), y0=1.735, ym=1.712, t=.0075):  # 面：目鼻の無い滑らかな石。煙水晶の細い窓が、横に一筋だけ回る
    f = lambda p: sm(ell(p, (0, y0, .012), R), ell(p, (0, y0 - .085, .040), (R[0] * .72, .110, R[2] * .80)), .05); mado = lambda p: mx(ab(p[1] - ym - .010 * sin(p[0] * 9)) - t, .015 - p[2])
    kabuto(m, lambda p: mx(mx(mx(f(p), -(f(p) + .017)), 1.560 - p[1]), -mado(p)), (-.17, 1.55, -.18), (.17, 1.95, .22), h=.0088, cap9=4400); kabuto(m, lambda p: mx(f(p) + .012, mx(ab(p[1] - ym) - .030, -.01 - p[2])), (-.15, 1.66, -.03), (.15, 1.77, .20), mat=22, cap9=700, h=.011, am3=2)
def kiriishi(m, h=(.100, .165, .120), c=(0, 1.742, .018), ym=1.722, t=.0080):  # 頭：切り石を一つ載せた形。角が立ち、窓が横に一筋
    f = lambda p: mx(box(p, c, h, .012) + .010 * ab(ab(((p[1] / .11) % 1) - .5) < .035), (p[1] - c[1]) * .30 + ab(p[0]) * .95 + ab(p[2] - c[2]) * .22 - h[0] * 1.02); mado = lambda p: mx(mx(ab(p[1] - ym) - t, ab(p[0]) - h[0] * .56), c[2] + h[2] * .3 - p[2])
    kabuto(m, lambda p: mx(mx(f(p), -(f(p) + .018)), -mado(p)), (-.15, 1.55, -.16), (.15, 1.94, .20), h=.0088, cap9=3600); kabuto(m, lambda p: mx(mx(f(p) + .014, ab(p[0]) - h[0] * .66), mx(ab(p[1] - ym) - .026, c[2] + h[2] * .35 - p[2])), (-.12, 1.66, -.03), (.12, 1.79, .17), mat=22, cap9=500, h=.011, am3=2)
def yoroido(m, c=(0, 1.735, .016), n=5):  # 頭：鎧戸。薄い石の羽板を重ねて、頭をぐるりと囲う。目も耳も無く、板の隙から暗がりだけが見える
    def f(p):
        x, y, z = p[0], p[1], p[2] - c[2]; r = (ab(x / .104) ** 3 + ab(z / .124) ** 3) ** (1 / 3.); d = 9.
        for i in range(n): y0 = 1.600 + .066 * i; k = 1.16 - .22 * (i / (n - 1)) + .30 * clip(z / .124, 0, 1) ** 3 * (i in (2, 4)) ; u = (r - k) * .110; d = mn(d, mx(ab((y - y0) + 1.25 * (u - .006)) * .62 - .0062, ab(u - .002) - .034))
        return mn(d, mx(ab(y - 1.893) - .010, (r - .93) * .110)) * .8
    kabuto(m, f, (-.16, 1.55, -.16), (.16, 1.92, .20), h=.0078, cap9=5200); kabuto(m, lambda p: ell(p, c, (.088, .150, .106)), (-.11, 1.56, -.12), (.11, 1.90, .14), mat=9, cap9=400, h=.018)
def kawara(m, n=3, w=.150, y=1.545):  # 肩：重ねた石の瓦。平たく、外へ流れる
    for s in 'LR':
        def f(p):
            d = 9.
            for i in range(n): q = [p[0] - .235 - .034 * i, p[1] - y + .062 * i + .30 * (p[0] - .235 - .034 * i), p[2] + .012]; d = mn(d, box(q, (0, 0, 0), (.105 + .006 * i, .0125, w + .012 * i), .004) - .004 * (ab(((q[2] / .075) % 1) - .5) < .46))
            return d
        kata9(m, s, f, (.04, y - .30, -.24), (.47, y + .10, .22), h=.0098, cap9=3000)
def monban(m):  # 大きな門番：切り石の頭、瓦の肩。日除けの柄は背負子から立つ
    dou(m, mat=SHI, rows=2, off=.030, step=.012, trim=KIN, bulge=0.); obi(m, 1.0, .017, mat=KIN); obi(m, .968, .012, mat=4)
    koromo(m, 8, l=.50, flare=.04, hiroi=0); kusazuri(m, 7, mat=SHI, rows=2, l=.34, step=.012, trim=KIN, flare=.050, off=.044, skip=())
    k_(m, mat=SHI, off=.018, trim=KIN, half=2.5); s_(m, mat=SHI, off=.018, trim=KIN)
    kawara(m, 3, .165)
    eri(m, [(.105, 1.600), (.128, 1.560), (.165, 1.520), (.200, 1.492)], KIN); 
    kiriishi(m, (.118, .168, .134), (0, 1.742, .012))
    m.tube([[.17, 1.02, -.20], [.17, 1.50, -.22]], .017, 4, CH, k=6); m.tube([[-.17, 1.02, -.20], [-.17, 1.50, -.22]], .017, 4, CH, k=6); [m.tube([[-.19, yy, -.21], [.19, yy, -.21]], .013, 4, CH, k=6) for yy in (1.12, 1.30, 1.47)]
    hiyoke(m, (0, 2.08, -.10), .52, 0., .22, W=CH, n=11, kake=-2.2, oya=((0, 1.12, -.215), (0, 1.62, -.235)))

def inori(m):  # 祈り手：閉じた面と、床まで落ちる白い衣。輪は遊びの側で背に置く
    m.ashi = 0.   # 浮いて動くので、裾は脚でなく腰に付く（脚は遊びの側で畳む）
    dou(m, mat=4, rows=2, off=.028, step=.006, trim=None); obi(m, 1.02, .012, mat=KIN); obi(m, 1.0, .010, mat=KIN)
    koromo(m, 11, l=1.02, flare=.17, off=.034, trim=KIN); nuno(m, 0, mat=16, l=.88, w=.13, a0=0, flare=.16, off=.050); nuno(m, 0, l=.90, w=.16, a0=PI, flare=.24, off=.052)
    # 肩を覆う丸い衣
    eri(m, [(.070, 1.565), (.115, 1.540), (.190, 1.495), (.262, 1.420), (.300, 1.330), (.318, 1.240)], 4, n=40, W=lambda P: (lambda k: bone(chest=1) * (1 - k) + (bone(clavL=.6, armL=.4) * (P[:, :1] > 0) + bone(clavR=.6, armR=.4) * (P[:, :1] <= 0)) * k)(np.clip((np.abs(P[:, :1]) - .08) / .10, 0, 1)))
    kan(m, 1.247, .318, .010, mat=KIN, W=lambda P: (lambda k: bone(chest=1) * (1 - k) + (bone(clavL=.6, armL=.4) * (P[:, :1] > 0) + bone(clavR=.6, armR=.4) * (P[:, :1] <= 0)) * k)(np.clip((np.abs(P[:, :1]) - .08) / .10, 0, 1)), n=40, z=-.012)
    kan(m, 1.560, .080, .012, mat=KIN, W=bone(chest=.7, neck=.3))
    for s in 'LR':  # 広い袖
        A, B_ = JT['fore' + s], JT['hand' + s]; ax = nz(B_ - A); u = nz(np.cross(ax, [0, 0, 1.])); w_ = np.cross(ax, u); t = np.linspace(0, 1, 9); a = np.arange(22) / 22 * 2 * PI; TT, AA = np.meshgrid(t, a, indexing='ij'); dn = clip(-(u[1] * cos(AA) + w_[1] * sin(AA)), 0, 1); hd = .5 + .5 * sin(AA * 7 + 1.3 * sin(AA * 2) + TT * 1.5); c = A - ax * .05 + ax * (TT[..., None] * (.31 + .05 * dn[..., None] + .012 * hd[..., None] * TT[..., None])); R = (.066 + .022 * TT + .30 * dn ** 2.6 * TT ** 1.8) * (1 - .16 * hd * TT); P = c + (u * cos(AA)[..., None] + w_ * sin(AA)[..., None]) * R[..., None]; m.grid(P, np.stack([AA * .1, TT * .98 + .01], -1), [4, 80, 200, 1], bone(**{'fore' + s: 1}), .5 + .5 * TT, wrap=True); m.grid(P * .999 + c * .001, np.stack([AA * .1, TT], -1), [4, 20, 0, 1], bone(**{'fore' + s: 1}), .35, wrap=True, flip=True); m.tube(P[-1], .007, KIN, bone(**{'fore' + s: 1}), k=6, closed=True)
    yoroido(m)
    m.tube([[0, 1.20, -.19], [.01, 1.62, -.24], [0, 2.14, -.05]], [.019, .016, .012], SHI, CH, k=7)   # 灯を吊した日除けの柄（日除けは遊びの側で回す）
    s_(m, mat=4, rows=2, trim=None, knee=0)

def nushi_mon(m):  # 門の主：塔の冠、厚い胸、長い前垂れ。胸の奥に光
    m.ashi = .45   # 大股でも前垂れが閉じた扉を突き抜けない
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
    mekakushi(m, (.136, .196, .160), 1.742)
    # 庇：両肩の塔から立つ二本の太い柱が、三枚の厚い石の板を頭の上に支える。傘でなく、門の屋根の切れ端。前の角が一つ欠けている
    def hisasi(p):
        d = 9.
        for i, (w, l, y) in enumerate(((.70, .46, 2.015), (.58, .38, 2.075), (.44, .29, 2.130))): z = p[2] + .03 + .02 * i; yy = p[1] - y + .16 * z + .10 * p[0] * p[0]; d = mn(d, box([p[0], yy, z], (0, 0, 0), (w, .024, l), .006))
        return mx(d, -(hyp(p[0] - .74, p[2] - .46) - .27 - .05 * ns(p[0] * 13, p[1] * 13, p[2] * 13))) * .85
    m.sdf(hisasi, (-.76, 1.86, -.58), (.76, 2.22, .52), .0135, 9, CH, 3600)
    for q in (1, -1): m.sdf(lambda p: mn(mn(box(p, (q * .330, 1.72, -.270), (.066, .330, .066), .006), box(p, (q * .330, 2.000, -.230), (.120, .034, .170), .006)), box(p, (q * .300, 1.470, -.235), (.120, .100, .110), .010)) + .005 * (ab(((p[1] / .118) % 1) - .5) < .06), (min(q * .15, q * .47), 1.34, -.43), (max(q * .15, q * .47), 2.06, -.03), .0120, 9, CH, 1300)   # 角石を積んだ太い柱。背の側に立ち、下は肩当てに埋まる。面は塞がない
    m.tube([[-.68, 2.00, .44], [0, 1.955, .46], [.42, 1.98, .45]], .020, KIN, CH, k=6)

def yumi(m):  # 長弓の射手：細い体に長衣。傾けた日除けを背から差し、窓一筋の面。背に長い矢
    dou(m, mat=SHI, rows=5, off=.022, step=.007, trim=KIN); obi(m, 1.0, .012, mat=KIN); obi(m, .975, .012, mat=4); koromo(m, 6, l=.70, flare=.05, trim=KIN); nuno(m, 0, l=.86, w=.15, a0=PI, flare=.20, off=.05); nuno(m, 0, l=.80, w=.12, a0=2.2, flare=.16, off=.05); nuno(m, 0, l=.80, w=.12, a0=-2.2, flare=.16, off=.05)
    k_(m, mat=SHI, rows=4, off=.012, trim=KIN); s_(m, mat=SHI, rows=3, off=.012, trim=KIN); d_(m, ('L',), mat=SHI, rows=4, l=.22, w=1.1, off=.026, flare=.04, trim=KIN); d_(m, ('R',), mat=4, rows=2, l=.15); eri(m, [(.075, 1.590), (.100, 1.560), (.150, 1.520), (.195, 1.480)], 4)
    mekakushi(m, (.108, .176, .134), 1.742, 1.716, .0060)
    hiyoke(m, (-.10, 1.98, -.16), .50, -.30, .34, W=CH, n=9, kake=-1.2, oya=((-.03, 1.32, -.17), (-.06, 1.70, -.27)))
    for i in range(5):  # 背の矢
        q = (i - 2) * .16; b = np.array([.02 + .02 * i, 1.06, -.205]); t = b + np.array([-sin(q + .25) * .98, cos(q + .25) * .98, -.05 - .012 * i]); m.tube([b, t], .0072, 11, CH, k=5); u = nz(t - b)
        for w in range(3): e = w * 2.094 + i; o = nz(np.cross(u, [cos(e), .1, sin(e)])); P9 = np.stack([np.stack([t - u * .20, t - u * .20 + o * .002]), np.stack([t - u * .17, t - u * .17 + o * .030]), np.stack([t - u * .05, t - u * .05 + o * .026]), np.stack([t - u * .02, t - u * .02 + o * .002])]); m.grid(P9, np.zeros((4, 2, 2)) + [.01, .3], [17 if w == 0 else 16, 90, 40, 1], CH)
    m.tube([[.16, .99, -.16], [.05, 1.14, -.215], [-.02, 1.22, -.215]], [.052, .058, .062], SHI, SP, k=10); kan9 = [[.16, .99, -.16], [.05, 1.14, -.215], [-.02, 1.22, -.215]]; m.tube([[-.012, 1.212, -.215], [-.028, 1.228, -.215]], .068, KIN, SP, k=10)

def mai(m):  # 舞い手：扇の形に開く頭飾り。胴は細く、裾は遊びの側で回す
    dou(m, mat=4, rows=6, off=.026, step=.003, trim=None, y0=1.02, kata=None); obi(m, 1.0, .011, mat=KIN); obi(m, 1.018, .008, mat=SHI); kusazuri(m, 12, mat=4, rows=1, l=.19, flare=.07, off=.022, gapf=-.06, step=.004, trim=KIN); koromo(m, 9, l=.66, flare=.09, off=.018, naname=.46, naki=-2.2, fuka=1.9); nuno(m, 0, l=.88, w=.17, a0=3.3, flare=.16, off=.045); nuno(m, 0, l=.60, w=.12, a0=-.9, flare=.12, off=.045)
    k_(m, mat=17, rows=6, off=.010, trim=None); s_(m, mat=17, rows=5, off=.010, trim=None, knee=0); eri(m, [(.062, 1.585), (.085, 1.560), (.140, 1.520), (.185, 1.480), (.205, 1.450)], SHI)
    for s in 'LR': q = 1 if s == 'L' else -1; [m.tube([[q * (.17 + .035 * i), 1.52 - .035 * i, .02 - .02 * i], [q * (.215 + .05 * i), 1.565 - .025 * i, .005 - .02 * i], [q * (.275 + .055 * i), 1.575 - .03 * i, -.02 - .02 * i]], [.020, .013, .002], KIN, SH(s), k=6, flat=.5) for i in range(3)]
    def men9(p): x, y, z = p; X = ab(x); p = [x, y, z - .020]; z = p[2]; f = ell(p, (0, 1.702, .030), (.094, .134, .116)); f = sm(f, ell(p, (0, 1.690, .140), (.0100, .034, .022)), .02); f = f + .008 * np.exp(-(((X - .032) / .021) ** 2 + ((y - 1.716) / .011) ** 2)); f = f - .0050 * np.exp(-(((X - .032) / .021) ** 2 + ((y - 1.707) / .006) ** 2)); return mx(f, .0 - z)
    kabuto(m, men9, (-.105, 1.55, -.0), (.10, 1.85, .21), h=.0062, mat=SHI, cap9=3800, am3=2); kabuto(m, lambda p: mx(ell(p, (0, 1.715, -.006), (.106, .142, .124)), p[2] - .030 - .3 * (p[1] - 1.70)), (-.12, 1.56, -.14), (.12, 1.87, .12), mat=4, cap9=1600, h=.011); [m.tube([[.110 * sin(t), yy + .012 * cos(t), -.006 - .130 * abs(cos(t)) ** .8] for t in np.linspace(-1.45, 1.45, 15)], .0048, KIN, HEAD, k=5) for yy in (1.655, 1.700, 1.752)]; m.tube([[0, 1.60, -.115], [.03, 1.52, -.165], [.01, 1.42, -.185]], [.020, .024, .006], 4, HEAD, k=8)
    [m.tube([[q * .030, 1.698, .160], [q * .054, 1.702, .149], [q * .080, 1.720, .118]], [.0026, .0036, .0010], KIN, HEAD, k=5) for q in (1, -1)]
    # 頭：前は薄い花びらが十一枚立つ扇で、実在の人々の羽冠に見えた（笠と薄布も試したが、ランプの笠に見えた）。持つ輪刀と揃いの、天球儀のように交わる細い輪に
    c9 = np.array([0, 1.835, -.085])
    def wa9(R, r, ry, rx, a0=0., a1=2 * pi, n=44, mat=KIN):   # 輪一つ：ry 横へ振る、rx 前へ倒す。端が開いていれば先を細く
        a = np.linspace(a0, a1, n); P = np.stack([sin(a) * R, cos(a) * R, 0 * a], -1); y1 = P[:, 1] * cos(rx) - P[:, 2] * sin(rx); z1 = P[:, 1] * sin(rx) + P[:, 2] * cos(rx); x1 = P[:, 0] * cos(ry) + z1 * sin(ry); z2 = -P[:, 0] * sin(ry) + z1 * cos(ry); Q = np.stack([x1, y1, z2], -1) + c9; hi = a1 - a0 > 6.2
        w = np.full(n, 1.) if hi else .15 + .85 * sin(np.linspace(0, 1, n) * pi) ** .35; m.tube(Q[:-1] if hi else Q, list((r * w)[:-1] if hi else r * w), mat, HEAD, k=6, closed=hi); return Q
    # 大きな輪は一つだけ太く、平たい刃の断面に。右の上を切り、縁に刃こぼれ（離れた黒い影で「輪を負った舞い手」と分かるように）。残りは細いまま
    a = np.linspace(-1.02, 4.35, 96); kake = sum(d9 * np.exp(-((a - q9) / w9) ** 2) for q9, w9, d9 in ((-.42, .050, .030), (.95, .035, .020), (1.52, .070, .036), (2.55, .040, .024), (3.35, .055, .030), (3.95, .035, .022))); haba = .036 * clip(np.minimum((a + 1.02) / .10, (4.35 - a) / .45), .06, 1); R0, R1 = .322 - haba * .55, .322 + haba * 1.0 - kake
    ten = lambda R, dz: np.stack([sin(a) * R, cos(a) * R * cos(.10), -cos(a) * R * -sin(.10) * -1. + dz], -1) + c9; Pw = np.stack([ten(R0, 0), ten((R0 + R1) / 2, .0135), ten(R1, 0), ten((R0 + R1) / 2, -.0135), ten(R0, 0)], 0); m.grid(Pw, np.stack([np.tile(a * .33, (5, 1)), np.tile(np.array([0, .04, .08, .12, .16])[:, None], (1, len(a)))], -1), [KIN, 120, 90, 1], HEAD, 1.)
    W2 = wa9(.268, .0062, .95, .12, -2.2, 2.5); W3 = wa9(.225, .0056, -.80, -.55, -2.6, 2.0)
    for Q, k9 in ((W2, (10, 43)), (W3, (0, 30))): [tama(m, Q[k], .0125, KIN, HEAD) for k in k9]
    m.tube([[0, 1.79, -.10], [0, 1.72, -.165], [0, 1.64, -.140]], [.012, .014, .010], KIN, HEAD, k=6); m.tube([c9 + [0, -.02, -.02], c9 + [0, .30, .0]], [.0075, .0040], KIN, HEAD, k=6); tama(m, c9 + [0, .10, -.005], .030, 18, HEAD)
    for q, L in ((1, .62), (-1, .50)):   # 後ろへ流れる二筋の細布
        t = np.linspace(0, 1, 10); mid = np.array([q * .055, 1.70, -.150]) + np.stack([q * (.05 * t + .03 * sin(t * 5)), -L * t, -.05 * sin(t * 3) - .06 * t], -1); hb = .030 * (1 - .55 * t); P = np.stack([mid - np.array([1., 0, 0]) * hb[:, None], mid - [0, 0, .006], mid + np.array([1., 0, 0]) * hb[:, None]], 1); U = np.stack([np.tile([0., .03, .06], (10, 1)), np.tile(t[:, None] * .7 + .1, (1, 3))], -1); m.grid(P, U, [4, 60, 60, 1], HEAD, .8 - .3 * t[:, None]); m.grid(P + [0, 0, .003], U, [4, 40, 60, 1], HEAD, .5, flip=True)
    kan(m, 1.800, .106, .013, mat=KIN, z=-.006, tilt=.02)

def hane(m):  # 翼の者：羽を重ねた裾と肩。面は細く、額に小さな日除け
    dou(m, mat=SHI, rows=3, off=.024, step=.010, trim=KIN); obi(m, 1.0, .014, mat=KIN); kusazuri(m, 9, mat=13, rows=6, l=.66, flare=.035, step=.010, trim=None, gapf=.30, off=.030); d_(m, mat=13, rows=4, l=.24, w=1.25, off=.024, flare=.06, step=.013, trim=None); k_(m, mat=KIN, off=.012, trim=None); s_(m, mat=KIN, off=.013, trim=None); eri(m, [(.075, 1.590), (.105, 1.560), (.160, 1.518), (.205, 1.475)], KIN)
    mekakushi(m, (.100, .160, .126), 1.735, 1.716, .0060)
    hiyoke(m, (0, 1.90, -.06), .27, 0., .42, n=7, kake=9.)   # 額から後ろへ寝た、小さな日除け
    m.sdf(lambda p: mn(tor(p, (0, 1.32, .165), .060, .012, 2), ell(p, (0, 1.32, .160), (.036, .036, .02))), (-.09, 1.23, .12), (.09, 1.41, .20), .0075, KIN, SP, 1400)
    for q in (1, -1): m.tube([[q * .06, 1.44, -.13], [q * .10, 1.42, -.19], [q * .13, 1.42, -.22]], [.030, .040, .046], KIN, CH, k=9)

def ishi(m):  # 動き出す石像：石の衣を掛けた、肩に梁の端を負う男
    def hida(p, f, n=17, d=.010): a = np.arctan2(p[0], p[2]); return f - d * ab(sin(a * n * .5 + p[1] * 5 + 1.3 * sin(p[1] * 3))) ** .7
    dou(m, mat=SHI, rows=1, off=.020, step=.004, trim=None, kata=None); obi(m, 1.01, .024, mat=SHI, off=.03); koromo(m, 9, l=.66, mat=SHI, flare=.05, off=.034, fuka=2.7, kake=.30, atsu9=.86)
    W = lambda P: (lambda k: bone(chest=1) * k + bone(spine=1) * (1 - k))(np.clip((P[:, 1] - 1.10) / .18, 0, 1)[:, None])
    # 左の肩から右の腰へ回した布。襞は面の凹凸で彫る
    n = 72; k = 46; A9, V9 = np.meshgrid(np.arange(n) / n * 2 * PI, np.linspace(0, 1, k)); y = 1.292 + .155 * sin(A9 + .55) - .285 * V9; c = np.stack([0 * y, y, -.012 + 0 * y], -1); d = np.stack([sin(A9), 0 * A9, cos(A9)], -1); r = uchi(c.reshape(-1, 3), d.reshape(-1, 3), .024, .30, .05).reshape(y.shape); r = np.minimum(r, .240 + .032 * ab(cos(A9))); r = smooth(r, 5, True); fd = ab(sin(V9 * 4.0 * PI + 1.5 * sin(A9 * 2 + 1) + .5 * sin(A9 * 5))) ** .75; r = r + .0085 * fd; P9 = c + d * r[..., None]; am = np.stack([0 * y + SHI, 60 + 60 * fd, 0 * y + 80, 0 * y + 2], -1).reshape(-1, 4); U9 = np.stack([A9 * .2, 0 * y + .35], -1); m.grid(P9, U9, am, W, .45 + .55 * fd, wrap=True)
    for e, q in ((0, 1), (-1, -1)): m.grid(np.stack([P9[e], P9[e] - d[e] * .030 - [0, .008 * q, 0]]), np.zeros((2, n, 2)) + .3, [SHI, 60, 60, 2], W, .5, wrap=True, flip=q > 0)
    for s in 'LR':  # 石の手足
        q = 1 if s == 'L' else -1
        for a, b, c9, r0, r1 in (('arm', 'fore', 'arm', .072, .060), ('fore', 'hand', 'fore', .060, .046), ('thigh', 'shin', 'thigh', .098, .074), ('shin', 'foot', 'shin', .072, .050)):
            p0, p1 = JT[a + s], JT[b + s]; mid = p0 + (p1 - p0) * .28; m.sdf(lambda p: sm(cap(p, p0, p1, r0, r1), ell(p, mid + np.array([0, 0, -.012 if a == 'shin' else .008]), (r0 * 1.12, np.linalg.norm(p1 - p0) * .30, r0 * 1.15)), .03), np.minimum(p0, p1) - .12, np.maximum(p0, p1) + .12, .0115, SHI, bone(**{c9 + s: 1}), 700, am3=2)
        F9 = JT['foot' + s]; m.sdf(lambda p: mx(sm(ell(p, F9 + [0, -.030, .055], (.055, .050, .135)), cap(p, F9, F9 + [0, -.03, 0], .052), .03), .002 - p[1]), F9 - [.09, .12, .12], F9 + [.09, .09, .22], .0105, SHI, bone(**{'foot' + s: 1}), 700, am3=2)
    # 頭：巻いた髪と髭、彫りの深い目。片目が欠ける
    def atama(p):
        x, y, z = p; X = ab(x); f = ell(p, (0, 1.715, .014), (.098, .140, .122)); f = sm(f, ell(p, (0, 1.698, .134), (.017, .040, .032)), .012); f = sm(f, box(p, (0, 1.748, .112), (.064, .010, .024), .006), .010); f = f + .034 * np.exp(-(((X - .038) / .026) ** 2 + ((y - 1.716) / .019) ** 2)) * (z > .03); f = f + .015 * np.exp(-(((X - .062) / .022) ** 2 + ((y - 1.668) / .034) ** 2)) * (z > .04); f = f + .016 * np.exp(-((x / .036) ** 2 + ((y - 1.650) / .006) ** 2)) * (z > .06); hige = ell(p, (0, 1.618, .090), (.066, .080, .060)) - .007 * sin(x * 95 + 2 * sin(y * 60)) * sin(y * 70); kami_ = ell(p, (0, 1.760, -.010), (.118, .122, .136)) - .009 * sin(np.arctan2(x, z) * 13 + y * 40) * cos(y * 62); kami_ = mx(kami_, z - .070 - (y - 1.79) * -.9); f = sm(mn(f, 9), hige, .014); f = sm(f, kami_, .010); kake = L3(p, (.085, 1.83, .06)) - .045 - .01 * ns(x * 40, y * 40, z * 40); return mx(f, .74 * (x - .045) + .22 * (y - 1.72) + .62 * (z - .078) + .010 * (ns(x * 30, y * 30, z * 30) - .5))
    kabuto(m, atama, (-.15, 1.52, -.17), (.15, 1.91, .19), h=.0068, mat=SHI, cap9=9000, am3=2); kabuto(m, lambda p: cap(p, (0, 1.50, -.01), (0, 1.62, .0), .066, .056), (-.09, 1.47, -.1), (.09, 1.64, .08), mat=SHI, cap9=500, h=.013, W=bone(neck=1), am3=2)
    k_(m, mat=SHI, off=.006, trim=None, half=3.0); s_(m, mat=SHI, off=.008, trim=None, half=3.0)

def kyojin(m):  # 巨人：背に小さな社を負う。社の中に灯
    dou(m, mat=SHI, rows=2, off=.044, step=.018, trim=KIN, bulge=0.); obi(m, 1.0, .030, mat=KIN, off=.05); obi(m, .955, .022, mat=4, off=.05); koromo(m, 7, l=.52, flare=.10, off=.052); kusazuri(m, 6, mat=SHI, rows=2, l=.32, step=.016, trim=KIN, flare=.09, off=.066); k_(m, mat=SHI, off=.042, trim=KIN, half=2.9); s_(m, mat=SHI, off=.040, trim=KIN, half=2.4)
    # 梁：肩に渡した二本の担ぎ棒。社はこの上に載り、縄で括ってある
    for z9, y9, l9 in ((-.135, 1.560, .50), (.020, 1.545, .43)): m.sdf(lambda p: box(p, (0, y9, z9), (l9, .046, .052), .006) + .004 * ab(sin(p[0] * 60 + 3 * sin(p[2] * 40))), (-l9 - .03, y9 - .08, z9 - .09), (l9 + .03, y9 + .08, z9 + .09), .0125, 10, CH, 1500)
    for q in (1, -1): [m.tube([[q * (x9 + .035 * sin(t)), 1.552 + .072 * cos(t), -.060 + .150 * sin(t)] for t in np.linspace(0, 6.283, 13)], .0135, 4, CH, k=6) for x9 in (.27, .315, .36)]; m.tube([[q * .30, 1.535, -.135], [q * .27, 1.46, -.36]], .034, 10, CH, k=7); m.tube([[q * .34, 1.60, -.12], [q * .25, 1.93, -.38]], .012, 4, CH, k=5)
    kawara(m, 2, .125, 1.470)
    # 小さな頭：石の兜。目の代わりに横一筋の闇
    kiriishi(m, (.092, .120, .105), (0, 1.735, .085), 1.735, .0085); eri(m, [(.130, 1.625), (.165, 1.580), (.235, 1.530), (.290, 1.490)], 4)
    # 社：壇・四本柱・屋根・頂の珠
    Y0, Z0 = 1.50, -.40
    def dan(p): return mn(mn(box(p, (0, Y0, Z0), (.300, .035, .240), .006), box(p, (0, Y0 - .06, Z0 + .02), (.245, .035, .200), .006)), box(p, (0, Y0 + .50, Z0), (.290, .028, .230), .006))
    def hasi(p): d = 9.; X, Z = ab(p[0]), ab(p[2] - Z0); return mn(mx(hyp(X - .225, Z - .165) - .026 + .004 * ab(sin(np.arctan2(X - .225, Z - .165) * 5)), ab(p[1] - Y0 - .25) - .23), box([X, p[1], Z], (.225, Y0 + .46, .165), (.040, .018, .040), .006))
    def yane(p): y = (p[1] - Y0 - .525) / .30; k = (1 - clip(y, 0, 1)) ** .8; return mx(mx(mx(ab(p[0]) - .335 * k - .012, ab(p[2] - Z0) - .270 * k - .012), Y0 + .525 - p[1]), p[1] - Y0 - .83) * .62
    SB = bone(chest=.85, spine=.15); m.sdf(dan, (-.33, Y0 - .11, Z0 - .27), (.33, Y0 + .55, Z0 + .27), .0125, SHI, SB, 2200, am3=2); m.sdf(hasi, (-.29, Y0 + .01, Z0 - .23), (.29, Y0 + .50, Z0 + .23), .0098, SHI, SB, 4200, am3=2); m.sdf(yane, (-.37, Y0 + .50, Z0 - .31), (.37, Y0 + .86, Z0 + .31), .0135, KIN, SB, 1600); m.sdf(lambda p: mn(L3(p, (0, Y0 + .875, Z0)) - .036, cap(p, (0, Y0 + .80, Z0), (0, Y0 + .98, Z0), .012, .002)), (-.05, Y0 + .78, Z0 - .05), (.05, Y0 + 1.0, Z0 + .05), .0095, KIN, SB, 500); m.sdf(lambda p: ell(p, (0, Y0 + .17, Z0), (.060, .075, .060)), (-.1, Y0 + .06, Z0 - .1), (.1, Y0 + .34, Z0 + .1), .017, HIK, SB, 500)
    def kousi(p): x, y, z = ab(p[0]), p[1], ab(p[2] - Z0); q9 = lambda a: ab(((a / .046) % 1) - .5) * .046 - .0075; return mx(mn(mx(q9(p[0]), ab(z - .150) - .009), mx(q9(p[2] - Z0), ab(x - .205) - .009)), mx(ab(y - Y0 - .25) - .215, mx(x - .214, z - .159)))
    m.sdf(kousi, (-.23, Y0 + .02, Z0 - .18), (.23, Y0 + .48, Z0 + .18), .0085, 10, SB, 4200, am3=2)
    for q in (1, -1): m.tube([[q * .20, Y0 - .02, Z0 + .20], [q * .20, 1.60, -.10], [q * .19, 1.52, .13], [q * .13, 1.36, .22], [q * .05, 1.24, .22]], .020, 4, CH, k=7)

def nushi_shoku(m):  # 日を喰んだ聖女：黒と金の長い衣。冠は欠けた日輪。面は上半分だけ
    dou(m, mat=4, rows=1, off=.038, step=.002, trim=None, y0=1.00, kata=None); eri(m, [(.074, 1.590), (.105, 1.555), (.165, 1.515), (.222, 1.462), (.243, 1.390), (.238, 1.310)], 4, n=44); m.sdf(lambda p: mx(mx(ell(p, (0, 1.33, -.005), (.205, .185, .172)), -(ell(p, (0, 1.33, -.005), (.205, .185, .172)) + .014)), mx(mx(p[1] - 1.405 + .55 * clip(.09 - ab(p[0]), 0, 1), 1.20 + .5 * ab(p[0]) - p[1]), .02 - p[2])), (-.23, 1.18, -.19), (.23, 1.46, .19), .0098, KIN, SP, 3000)
    obi(m, 1.0, .012, mat=KIN); koromo(m, 13, l=1.10, flare=.34, off=.026, trim=KIN); kusazuri(m, 9, mat=4, rows=1, l=.60, flare=.13, off=.040, gapf=.10, step=.004, trim=KIN); nuno(m, 0, mat=4, l=.66, w=.13, a0=0, flare=.16, off=.050); nuno(m, 0, l=1.06, w=.24, a0=PI, flare=.62, off=.05); k_(m, mat=17, rows=5, off=.010, trim=None)
    eri(m, [(.062, 1.590), (.082, 1.566), (.128, 1.530), (.176, 1.492)], KIN); 
    # 首から両の肩まで一続きの掛け布。下の体を見せない
    n = 64; k = 12; A9, V9 = np.meshgrid(np.arange(n) / n * 2 * PI, np.linspace(0, 1, k)); X9 = .100 + (.336 - .100) * V9 ** .64; Z9 = .104 + (.276 - .104) * V9 ** .50; yk = 1.594 - .058 * V9 - .200 * V9 ** 2.8 - .05 * V9 ** 3 * ab(cos(A9)); fd = .5 + .5 * sin(A9 * 11 + 1.5 * sin(A9 * 3)); q9 = 1 + .035 * V9 * fd; P9 = np.stack([sin(A9) * X9 * q9, yk, cos(A9) * Z9 * q9 - .010], -1); U9 = np.stack([A9 * .2, V9 * .5 + .1], -1)
    W9 = lambda P: (lambda k, L: bone(chest=1) * (1 - k) + (bone(clavL=.55, armL=.45) * L + bone(clavR=.55, armR=.45) * (1 - L)) * k)(clip((ab(P[:, :1]) - .11) / .11, 0, 1), (P[:, :1] > 0) * 1.)
    m.grid(P9, U9, np.stack([0 * yk + 4, 60 + 60 * fd, 0 * yk + 100, 0 * yk + 1], -1).reshape(-1, 4), W9, .55 + .45 * fd, wrap=True); m.grid(P9 * [.98, 1, .98] - [0, .004, 0], U9, [4, 20, 0, 1], W9, .3, wrap=True, flip=True); m.tube(P9[-1], .006, KIN, W9, k=5, closed=True)
    for s in 'LR':  # 肩から落ちる長い袖
        A, B_ = JT['fore' + s], JT['hand' + s]; ax = nz(B_ - A); u = nz(np.cross(ax, [0, 0, 1.])); w_ = np.cross(ax, u); t = np.linspace(0, 1, 12); a = np.arange(24) / 24 * 2 * PI; TT, AA = np.meshgrid(t, a, indexing='ij'); c = A - ax * .03 + ax * (TT[..., None] * .28); dn = clip(-(u[1] * cos(AA) + w_[1] * sin(AA)), 0, 1); R = .074 + .014 * TT + .72 * dn ** 4 * TT ** 1.8 + .010 * TT * sin(AA * 6 + TT * 4); P = c + (u * cos(AA)[..., None] + w_ * sin(AA)[..., None]) * R[..., None]; U9 = np.stack([AA * .1, TT * .98 + .01], -1); m.grid(P, U9, [4, 80, 200, 1], bone(**{'fore' + s: 1}), .5 + .5 * TT, wrap=True); m.grid(P * .999 + c * .001, U9, [4, 20, 0, 1], bone(**{'fore' + s: 1}), .35, wrap=True, flip=True); m.tube(P[-1], .008, KIN, bone(**{'fore' + s: 1}), k=6, closed=True)
        A0, B0 = JT['arm' + s], JT['fore' + s]; ax = nz(B0 - A0); u = nz(np.cross(ax, [0, 0, 1.])); w_ = np.cross(ax, u); t = np.linspace(-.10, 1.12, 9); TT, AA = np.meshgrid(t, a, indexing='ij'); c = A0 + (B0 - A0) * TT[..., None]; dn = clip(-(u[1] * cos(AA) + w_[1] * sin(AA)), 0, 1); R = .078 + .010 * TT + .030 * dn ** 2 * TT.clip(0) + .006 * sin(AA * 6 + TT * 4); P = c + (u * cos(AA)[..., None] + w_ * sin(AA)[..., None]) * R[..., None]; m.grid(P, np.stack([AA * .1, TT.clip(0, 1) * .8 + .05], -1), [4, 70, 120, 1], bone(**{'arm' + s: 1}), .7 + .3 * cos(AA * 6), wrap=True)  # 二の腕の袖と肩
        q = 1 if s == 'L' else -1; [m.tube([[q * (.15 + .03 * i), 1.52 - .02 * i, .03 - .04 * i], [q * (.21 + .05 * i), 1.60 + .01 * i, .02 - .05 * i], [q * (.25 + .07 * i), 1.70 - .02 * i, -.01 - .06 * i]], [.017, .012, .001], KIN, SH(s), k=6) for i in range(4)]
    def men9(p): x, y, z = p; X = ab(x); z = z - .014; f = ell([x, y, z], (0, 1.697, .038), (.088, .132, .112)); f = sm(f, ell([x, y, z], (0, 1.690, .145), (.0095, .034, .021)), .02); f = f + .009 * np.exp(-(((X - .032) / .020) ** 2 + ((y - 1.716) / .012) ** 2)); f = f - .0055 * np.exp(-(((X - .032) / .020) ** 2 + ((y - 1.706) / .007) ** 2)); f = f - .006 * np.exp(-((x / .019) ** 2 + ((y - 1.642) / .008) ** 2)); return mx(f, .02 - z)
    kabuto(m, men9, (-.105, 1.55, .02), (.105, 1.84, .22), h=.0062, mat=SHI, cap9=3800, am3=2)
    kabuto(m, lambda p: mx(mx(sm(tama_kabuto([p[0], p[1], p[2] - .012], (.106, .150, .132), (0, 1.724, .030), .03), curve(p, [(0, 1.850, .110), (0, 1.765, .178), (0, 1.690, .196)], [.010, .013, .007]), .018), 1.700 - .5 * ab(p[0]) - p[1]), -box([ab(p[0]), p[1] - .28 * (ab(p[0]) - .045), p[2]], (.049, 1.742, .150), (.029, .0068, .07), .004)), (-.13, 1.62, -.13), (.13, 1.90, .24), h=.0080, mat=KIN, cap9=3000)
    kabuto(m, lambda p: mx(sm(ell(p, (0, 1.72, -.020), (.112, .150, .130)), ell(p, (0, 1.52, -.085), (.105, .22, .075)), .06), p[2] - .03), (-.14, 1.28, -.20), (.14, 1.90, .05), h=.0110, mat=4, cap9=2000, W=lambda P: (lambda k: HEAD * k + bone(chest=.7, neck=.3) * (1 - k))(np.clip((P[:, 1:2] - 1.48) / .14, 0, 1)))
    # 欠けた日輪の冠
    def kan9(p): x, y, z = p; r = hyp(x, y - 1.96); r2 = hyp(x - .035, y - 2.000); return mx(mx(r - .200, -(r2 - .168)), ab(z + .035) - .010)
    kabuto(m, kan9, (-.22, 1.74, -.06), (.22, 2.18, .0), h=.0078, mat=KIN, cap9=1800)
    for i in range(12): a = 2.35 + i * .33; r0 = .195; L = .085 if i % 2 else .13; c = np.array([sin(a) * r0, 1.96 + cos(a) * r0, -.035]); d = np.array([sin(a), cos(a), 0]); m.tube([c, c + d * L], [.0085, .001], KIN, HEAD, k=5)

def nushi_kami(m):  # 都の神：顔を布で覆う。腕は袖の中
    dou(m, mat=4, rows=2, off=.034, step=.006, trim=None); obi(m, 1.02, .022, mat=KIN); obi(m, .985, .015, mat=KIN)
    # 山のように広がる衣。腰に付け、脚には少しだけ付いて行く（座しても、立っても、中を見せない）
    n = 84; k = 24; A9, V9 = np.meshgrid(np.arange(n) / n * 2 * PI, np.linspace(0, 1, k)); y = 1.0 - .985 * V9; fd = ab(sin(A9 * 9 + .9 * sin(A9 * 3 + V9 * 2.5))) ** .75; r = .205 + .33 * V9 ** 1.25 + .05 * V9 ** 4 + (.010 + .050 * V9) * (fd - .5); P9 = np.stack([sin(A9) * r * 1.02, y, cos(A9) * r - .012], -1); W7 = lambda P: (lambda k, L: bone(hips=1) * (1 - k) + (bone(thighL=1) * L + bone(thighR=1) * (1 - L)) * k)(np.clip((.92 - P[:, 1:2]) / .5, 0, 1) * .42, np.clip(.5 + P[:, :1] / .3, 0, 1)); U9 = np.stack([A9 * .3, V9 * .9 + .04], -1); m.grid(P9, U9, np.stack([0 * y + 4, 60 + 80 * fd, 0 * y + 120, 0 * y + 1], -1).reshape(-1, 4), W7, .42 + .58 * fd, wrap=True); m.grid(P9 * [.985, 1, .985], U9, [4, 20, 0, 1], W7, .3, wrap=True, flip=True); m.tube(P9[-1], .011, KIN, W7, k=6, closed=True); m.tube(P9[-3], .006, KIN, W7, k=5, closed=True)

    # 覆い布：頭から胸へ。襞は縦
    n = 60; k = 26; A9, V9 = np.meshgrid(np.arange(n) / n * 2 * PI, np.linspace(0, 1, k)); y = 1.915 - .70 * V9 ** 1.05 - .10 * V9 ** 3 * np.clip(cos(A9), 0, 1); r = .004 + .118 * np.clip(V9 / .16, 0, 1) ** .5 + .034 * np.clip((V9 - .14) / .3, 0, 1) + .165 * np.clip((V9 - .40) / .40, 0, 1) ** .9; fx = 1 + .35 * np.clip((V9 - .45) / .55, 0, 1) * ab(sin(A9)); fd = ab(sin(A9 * 5.5 + 1.4 * sin(V9 * 4 + A9 * 2))) ** .7; r = r * fx + (.006 + .026 * V9 ** 1.5) * (fd - .5) * (V9 > .10); fz = 1 + .10 * np.exp(-((V9 - .24) / .10) ** 2) * np.clip(cos(A9), 0, 1) ** 6; P9 = np.stack([sin(A9) * r, y, cos(A9) * r * fz + .012], -1); W9 = lambda P: (lambda k, L: HEAD * k + (bone(chest=.8, neck=.2) * (1 - L) + (bone(clavL=.35, armL=.65) * (P[:, :1] > 0) + bone(clavR=.35, armR=.65) * (P[:, :1] <= 0)) * L) * (1 - k))(np.clip((P[:, 1:2] - 1.52) / .12, 0, 1), np.clip((ab(P[:, :1]) - .11) / .15, 0, 1) * .85)
    am = np.stack([0 * y + 4, 60 + 70 * fd, 0 * y + 100, 0 * y + 1], -1).reshape(-1, 4); U9 = np.stack([A9 * .16, V9 * .6 + .1], -1); m.grid(P9, U9, am, W9, .50 + .50 * fd, wrap=True); m.grid(P9 * [.985, 1, .985], U9, [4, 20, 0, 1], W9, .3, wrap=True, flip=True); m.tube(P9[-1], .0085, KIN, W9, k=6, closed=True)
    m.tube(np.stack([sin(np.arange(40) / 40 * 2 * PI) * .128, 1.835 + .012 * cos(np.arange(40) / 40 * 2 * PI), cos(np.arange(40) / 40 * 2 * PI) * .134 + .012], -1), .0125, KIN, HEAD, k=8, closed=True)
    # 布の割れ目から出ている、目を閉じた石の顔
    def men9(p): x, y, z = p; X = ab(x); z = z - .044; q = [x, y, z]; f = ell(q, (0, 1.697, .034), (.086, .132, .112)); f = sm(f, ell(q, (0, 1.690, .144), (.0105, .038, .024)), .02); f = f + .012 * np.exp(-(((X - .033) / .021) ** 2 + ((y - 1.716) / .013) ** 2)); f = f - .0065 * np.exp(-(((X - .033) / .021) ** 2 + ((y - 1.704) / .007) ** 2)); f = f - .007 * np.exp(-((x / .021) ** 2 + ((y - 1.642) / .008) ** 2)); f = f + .006 * np.exp(-((x / .025) ** 2 + ((y - 1.632) / .0035) ** 2)); return mx(f, .02 - z)
    kabuto(m, men9, (-.105, 1.55, .05), (.105, 1.84, .26), h=.0062, mat=SHI, cap9=4200, am3=2)
    th = np.linspace(0, 1, 26) * 2 * PI; m.tube(np.stack([.094 * sin(th), 1.698 + .150 * cos(th), .120 + .030 * cos(th * 1) * 0 + .016 * (1 - cos(th * 2)) * 0], -1), .0105, KIN, HEAD, k=7, closed=True)
    for s in 'LR':  # 太い袖：肩から手の先まで
        A, B_ = JT['arm' + s], JT['fore' + s]; C_ = JT['hand' + s] - nz(JT['hand' + s] - JT['fore' + s]) * .03
        # 肩から袖口まで一枚。肘で切ると、上げた時に桶の底が見える
        E_ = np.array([A - (B_ - A) * .16, A, A + (B_ - A) * .5, B_, B_ + (C_ - B_) * .5, C_]); sk = np.array([0., .20, .42, .62, .82, 1.]); t = np.linspace(0, 1, 22); a = np.arange(26) / 26 * 2 * PI; c = np.stack([np.interp(t, sk, E_[:, q9]) for q9 in range(3)], -1); c = smooth(c.T, 2).T if 0 else c; ax = nz(np.gradient(c, axis=0)); u = nz(np.cross(ax, [0, 0, 1.])); w_ = np.cross(ax, u); TT, AA = np.meshgrid(t, a, indexing='ij'); dn = clip(-(u[:, 1:2] * cos(AA) + w_[:, 1:2] * sin(AA)), 0, 1); R = np.interp(t, sk, [.150, .134, .118, .112, .124, .150])[:, None] + dn ** 2 * .15 * clip((TT - .55) / .45, 0, 1) ** 1.5 + .009 * sin(AA * 7 + TT * 5) * TT; P = c[:, None] + (u[:, None] * cos(AA)[..., None] + w_[:, None] * sin(AA)[..., None]) * R[..., None]; U9 = np.stack([AA * .1, TT * .9 + .05], -1)
        kf = clip((TT.reshape(-1, 1) - .52) / .20, 0, 1); kc = clip((.24 - TT.reshape(-1, 1)) / .24, 0, 1) * .55; Wq = bone(**{'fore' + s: 1}) * kf + (bone(**{'arm' + s: 1}) * (1 - kc) + bone(**{'clav' + s: 1}) * kc) * (1 - kf); m.grid(P, U9, [4, 70, 120, 1], lambda Q, Wq=Wq: Wq, .75 + .25 * cos(AA * 7), wrap=True); m.grid(c[:, None] + (P - c[:, None]) * .97, U9, [4, 20, 0, 1], lambda Q, Wq=Wq: Wq, .3, wrap=True, flip=True); m.tube(P[-1], .011, KIN, bone(**{'fore' + s: 1}), k=7, closed=True)
def kageoi(m):  # 影を負う者：灰まみれの布で頭まで巻き、縄で板を負う
    dou(m, mat=4, rows=3, off=.026, step=.006, trim=None, y0=1.0, kata=None); obi(m, 1.0, .024, mat=4); obi(m, .955, .018, mat=4); koromo(m, 8, l=.58, flare=.07, off=.032, fuka=1.8, kake=.34); k_(m, mat=4, rows=6, off=.014, trim=None, half=0); s_(m, mat=4, rows=6, off=.014, trim=None, knee=0)
    for s in 'LR':
        q = 1 if s == 'L' else -1; kata9(m, s, lambda p: ell(p, (.205, 1.460, -.010), (.090, .072, .092)) - .006 * ab(sin(p[0] * 60 + p[1] * 40)), (.09, 1.36, -.13), (.32, 1.56, .12), mat=4, cap9=700)
        m.tube([[q * .17, 1.56, -.20], [q * .165, 1.575, -.02], [q * .150, 1.50, .155], [q * .120, 1.34, .200], [q * .075, 1.16, .185], [q * .030, 1.03, .175]], .026, 10, CH, k=7); m.tube([[q * .185, 1.19, -.10], [q * .205, 1.16, .02], [q * .110, 1.14, .180], [0, 1.135, .200]], .021, 10, bone(chest=.5, spine=.5), k=6)
    # 頭：布を幾重にも巻いた塊。前は庇のように垂れて、顔は影の中。目の所に細い裂け目
    def maki9(p): x, y, z = p; a = np.arctan2(x, z); f = sm(ell(p, (0, 1.735, .010), (.122, .150, .140)), ell(p, (0, 1.600, .015), (.100, .090, .105)), .05); f = f - .012 * ab(sin((y + .10 * sin(a * 1.0 + .6)) * 62)) ** .7; hi = ell(p, (0, 1.790, .105), (.105, .034, .085)); f = sm(f, hi, .03); return mx(f, -(box(p, (0, 1.722, .150), (.066, .011, .06), .006)))
    kabuto(m, maki9, (-.17, 1.49, -.18), (.17, 1.92, .22), h=.0098, mat=4, cap9=2600); m.tube([[-.09, 1.60, -.10], [-.13, 1.50, -.15], [-.11, 1.36, -.13]], [.030, .026, .008], 4, HEAD, k=7)
def minori(m):  # 実りを守る者：大きな箕を甲羅のように負う。屈むと、麦の上に箕だけが見える
    dou(m, mat=4, rows=3, off=.020, step=.006, trim=None, y0=1.0, kata=None); obi(m, 1.0, .020, mat=10); obi(m, .962, .015, mat=10); koromo(m, 7, l=.40, flare=.055, off=.026, fuka=1.6, kake=.40); k_(m, mat=4, rows=7, off=.010, trim=None, half=0); s_(m, mat=4, rows=7, off=.012, trim=None, knee=0)
    # 箕：浅い籠。背中から頭の上へ被さる。竹を縦に、縄を横に編む。片側が欠けている
    c = np.array([0, 1.88, -.12]); an = .60; ca, sa = np.cos(an), np.sin(an)
    def uv(p): x = p[0] - c[0]; y = p[1] - c[1]; z = p[2] - c[2]; return x, y * ca - z * sa, y * sa + z * ca   # 浅い器の上の向き
    def mi(p):
        x, y, z = uv(p); X = ab(x); W = .47 + .05 * z; r = hyp(x / .50, (z + .02) / .56); d = ab(y + .30 * r ** 2.2 - .10) - .0135; am = .0030 * np.sign(sin(x * 88)) * np.sign(sin(z * 74)); d = d - am * .8 - .004 * ab(sin(x * 44)); f = mx(d, (r - 1 - .02 * ns(x * 20, z * 20, 1.)) * .46); return mx(f, .17 - hyp(x + .47, z - .34) - .03 * ns(x * 30, z * 30, 4.)) * .7
    m.sdf(mi, (-.60, 1.20, -.76), (.60, 2.30, .62), .0125, 4, CH, 4200)
    P = lambda a, k=1.: tuple(c + (lambda x, z: np.array([x, 0, 0]) + np.array([0, ca, -sa]) * (.10 - .30 * k ** 2.2) + np.array([0, sa, ca]) * z)(sin(a) * .50 * k, cos(a) * .56 * k - .02))
    m.tube([P(a) for a in np.linspace(-.62, 4.65, 34)], .020, 10, CH, k=6)   # 縁に巻いた縄。欠けた所で切れる
    P9 = lambda x9, z9, h=.012: tuple(c + np.array([x9, 0, 0]) + np.array([0, ca, -sa]) * (.10 - .30 * np.hypot(x9 / .50, z9 / .56) ** 2.2 + h) + np.array([0, sa, ca]) * (z9 - .02))
    for x9 in (-.36, -.24, -.12, 0., .12, .24, .36): l9 = .545 * np.sqrt(1 - (x9 / .505) ** 2); m.tube([P9(x9, l9 * t9 - (.16 if x9 < -.3 and t9 > .5 else 0)) for t9 in np.linspace(-1, 1, 11)], .0125, 7, CH, k=5)   # 縦の竹
    for z9 in (-.36, -.12, .12, .36): l9 = .49 * np.sqrt(1 - (z9 / .565) ** 2); m.tube([P9(l9 * t9 + (.12 if z9 > .3 and t9 < -.5 else 0), z9, .018) for t9 in np.linspace(-1, 1, 9)], .0105, 10, CH, k=5)   # 横の縄
    for s in 'LR':
        q = 1 if s == 'L' else -1; kata9(m, s, lambda p: ell(p, (.200, 1.455, -.005), (.080, .062, .082)) - .005 * ab(sin(p[0] * 60 + p[1] * 40)), (.09, 1.36, -.13), (.31, 1.55, .11), mat=4, cap9=500); m.tube([[q * .20, 1.62, -.24], [q * .165, 1.565, -.02], [q * .140, 1.47, .150], [q * .100, 1.30, .185], [q * .03, 1.10, .175]], .020, 10, CH, k=6)
    # 頭：布で巻き、目の高さに黒い隙。口もとから、穂の払い布が長く垂れる
    def zukin(p): x, y, z = p; a = np.arctan2(x, z); f = sm(ell(p, (0, 1.725, .015), (.104, .135, .124)), ell(p, (0, 1.600, .010), (.085, .080, .090)), .05); f = f - .009 * ab(sin((y - .07 * sin(a + .4)) * 70)) ** .7; return mx(f, -box(p, (0, 1.728, .135), (.078, .0125, .06), .006))
    kabuto(m, zukin, (-.15, 1.50, -.15), (.15, 1.89, .20), h=.0098, mat=4, cap9=2200)
    t = np.linspace(0, 1, 9); m.grid(np.stack([np.stack([x9 * (.075 - .02 * t), 1.665 - .34 * t, .135 + .045 * t + .012 * sin(x9 * 4 + t * 6)], -1) for x9 in np.linspace(-1, 1, 7)], 1), np.stack(np.meshgrid(t * .4, np.linspace(0, .15, 7), indexing='ij'), -1), [4, 60, 60, 1], lambda Q: HEAD(Q) if callable(HEAD) else HEAD, .8)
def naka_hito(m):  # 殻の中に居た者：飾りのない白い衣。目を閉じた若い顔
    dou(m, mat=4, rows=2, off=.016, step=.003, trim=None); obi(m, 1.0, .010, mat=3); obi(m, .985, .009, mat=3); koromo(m, 8, l=.58, flare=.06, off=.022); nuno(m, 0, l=.66, w=.12, a0=PI, flare=.12, off=.04); k_(m, mat=4, rows=5, off=.007, trim=None); s_(m, mat=4, rows=5, off=.007, trim=None, knee=0); d_(m, ('L',), mat=4, rows=1, l=.16, w=1.1, off=.018, trim=None)
    def kao(p):
        x, y, z = p; X = ab(x); z = z - .012; q = [x, y, z]; f = ell(q, (0, 1.700, .028), (.088, .130, .112)); f = sm(f, ell(q, (0, 1.690, .136), (.0095, .033, .021)), .02); f = f + .009 * np.exp(-(((X - .032) / .020) ** 2 + ((y - 1.716) / .012) ** 2)); f = f - .0055 * np.exp(-(((X - .032) / .020) ** 2 + ((y - 1.706) / .007) ** 2)); f = f - .006 * np.exp(-((x / .020) ** 2 + ((y - 1.643) / .008) ** 2)); return f
    kabuto(m, kao, (-.12, 1.55, -.12), (.12, 1.85, .22), h=.0062, mat=SHI, cap9=4600, am3=2); kabuto(m, lambda p: cap(p, (0, 1.48, -.008), (0, 1.62, .004), .062, .052), (-.08, 1.42, -.1), (.08, 1.68, .08), mat=SHI, cap9=500, h=.012, W=bone(neck=1), am3=2)
    def kami_(p):
        x, y, z = p; a = np.arctan2(x, z + .02); b = ell(p, (0, 1.752, -.012), (.118, .128, .136)) - .010 * ab(sin(a * 9 + 3.2 * sin(y * 26 + a))) ** .6 - .006 * sin(a * 23 + y * 50); return mx(b, mn(z - .062 - 1.3 * (y - 1.775), 9.) - .5 * clip(1.70 - y, 0, 1) * (z < .02))
    kabuto(m, kami_, (-.15, 1.58, -.18), (.15, 1.91, .18), h=.0070, mat=SHI, cap9=5200, am3=2)
# ---- 遊び手の具足のうち、敵と同じ形でない三揃い ----
def _ha9(m, c, u, w, L, hb, W, mat=16, bend=(0, 0, 0), t9=.006):  # 羽一枚：根もと c、向き u、幅の向き w
    c, u, w, bend = (np.array(q, float) for q in (c, u, w, bend)); u = nz(u); t = np.linspace(0, 1, 8); b = hb * (.45 + .55 * sin(clip(t * 1.25, 0, 1) * pi * .5)) * np.sqrt(clip((1.02 - t) / .22, 0, 1)); mid = c + u * (L * t)[:, None] + bend * (t ** 2)[:, None]; n9 = nz(np.cross(w, u)); P9 = np.stack([mid - w * b[:, None], mid + n9 * t9, mid + w * b[:, None]], 1); U9 = np.stack([np.tile([0., .02, .04], (8, 1)), np.tile(t[:, None] * .6 + .1, (1, 3))], -1); m.grid(P9, U9, [mat, 90, 60, 1], W, .55 + .45 * t[:, None]); m.grid(P9 - n9 * .003, U9, [mat, 40, 60, 1], W, .45, flip=True); m.tube(mid[:7] + n9 * (t9 + .001), np.linspace(.0050, .0015, 7), KIN, W, k=4)
def y_tsubasa(m):  # 羽衣の具足：頭には日除け。羽は肩と裾だけ
    dou(m, mat=SHI, rows=3, off=.026, step=.010, trim=KIN, bulge=.01); obi(m, 1.0, .015, mat=KIN); obi(m, .970, .011, mat=4); kusazuri(m, 8, mat=13, rows=4, l=.40, flare=.09, step=.013, trim=None, gapf=-.02, off=.034); koromo(m, 8, l=.56, flare=.05, off=.020); k_(m, mat=KIN, off=.014, trim=None); s_(m, mat=SHI, off=.016, trim=KIN); eri(m, [(.080, 1.592), (.108, 1.562), (.160, 1.520), (.205, 1.478)], KIN)
    f = lambda p: tama_kabuto(p, (.114, .156, .140), (0, 1.728, .012), .034); ana = lambda p: mn(box(p, (0, 1.640, .19), (.017, .070, .08), .008), ell([ab(p[0]), p[1], p[2]], (.042, 1.708, .15), (.032, .0125, .07)))
    kabuto(m, lambda p: mx(mx(mx(f(p), -(f(p) + .016)), 1.566 - p[1]), -ana(p)), (-.14, 1.55, -.15), (.14, 1.91, .23), h=.0082, cap9=5200); kabuto(m, lambda p: tama_kabuto(p, (.097, .138, .122), (0, 1.728, .010), .025), (-.11, 1.58, -.13), (.11, 1.88, .17), mat=9, cap9=500, h=.016)
    m.tube([[0, 1.565 + 0 * i, .0] if 0 else [0, 1.735 + sin(a) * .160, .012 + cos(a) * .148] for i, a in enumerate(np.linspace(-.1, 2.9, 14))], [.007] + [.0115] * 12 + [.006], KIN, HEAD, k=7)
    for s in 'LR':
        q = 1 if s == 'L' else -1; tama(m, [q * .118, 1.745, -.005], .036, KIN, HEAD)
        for r9, (n, L, y0) in enumerate(((7, .30, 1.455), (6, .21, 1.500), (5, .13, 1.535))):  # 肩：外へ流れる羽の三段
            for i in range(n): a = (i - (n - 1) / 2) * 1.35 / (n - 1) * 1.7; d = np.array([q * cos(a) * .82, -.55 + .06 * r9, sin(a) * .80]); _ha9(m, [q * (.215 - .012 * r9) + q * .02 * cos(a), y0, -.012 + sin(a) * .085], d, nz(np.array([-q * sin(a), 0, cos(a)])), L, .046 - .004 * r9, SH(s), mat=16 if r9 < 2 else 17)
    hiyoke(m, (0, 1.93, -.05), .34, .08, .30, n=9, kake=2.2)

def y_shishi(m):  # 番獣の具足：開いた顎の中から見る。首の周りに、刃の鬣
    dou(m, mat=SHI, rows=2, off=.034, step=.012, trim=KIN, bulge=.03); obi(m, 1.0, .020, mat=3); obi(m, .966, .013, mat=KIN); kusazuri(m, 6, mat=SHI, rows=3, l=.36, step=.013, trim=KIN, flare=.085, off=.044); koromo(m, 8, l=.50, flare=.06); k_(m, mat=SHI, off=.022, trim=KIN, half=2.6); s_(m, mat=SHI, off=.022, trim=KIN)
    def zu(p):  # 獣の頭：上の顎が庇になり、下の顎が首を囲む
        x, y, z = p; X = ab(x); q = [X, y, z]; d = ell(q, (0, 1.765, -.010), (.150, .150, .165)); d = sm(d, ell(q, (0, 1.820, .150), (.076, .058, .125)), .05); d = sm(d, cap(q, (0, 1.880, .080), (0, 1.850, .235), .040, .042), .03); d = sm(d, cap(q, (.026, 1.868, .175), (.135, 1.905, .060), .026, .026), .02); d = sm(d, ell(q, (.046, 1.805, .225), (.040, .034, .036)), .02)
        d = sm(d, cap(q, (.128, 1.800, .030), (.110, 1.600, .070), .042, .030), .04); d = sm(d, cap(q, (.110, 1.600, .070), (0, 1.575, .180), .030, .034), .03); d = sm(d, ell(q, (.108, 1.915, -.020), (.036, .040, .022)), .02)
        d = mx(d, -ell(q, (0, 1.700, .110), (.094, .098, .160))); d = mx(d, -ell(q, (0, 1.72, -.01), (.112, .150, .125))); d = mx(d, 1.545 - y); d = mx(d, -ell(q, (.084, 1.862, .150), (.028, .012, .028))); return mx(d, -ell(q, (.018, 1.830, .268), (.011, .008, .016))) * .85
    kabuto(m, zu, (-.20, 1.53, -.20), (.20, 2.00, .30), h=.0092, cap9=6000); kabuto(m, lambda p: tama_kabuto(p, (.104, .146, .118), (0, 1.720, -.006), .010), (-.12, 1.56, -.14), (.12, 1.88, .14), mat=9, cap9=600, h=.016)
    for q in (1, -1):
        tama(m, [q * .083, 1.861, .146], .0150, 18, HEAD); m.tube([[q * .048, 1.795, .222], [q * .046, 1.750, .238], [q * .043, 1.700, .240]], [.0145, .0115, .001], KIN, HEAD, k=6); m.tube([[q * .046, 1.600, .176], [q * .047, 1.640, .192], [q * .046, 1.684, .196]], [.0125, .0095, .001], KIN, HEAD, k=6)
        for i in range(3): m.tube([[q * (.066 + .014 * i), 1.785, .200 - .030 * i], [q * (.068 + .014 * i), 1.752, .200 - .030 * i]], [.0085, .001], KIN, HEAD, k=5)
    for r9, (n, L, R0, z0, k9, mt) in enumerate(((17, .230, .135, -.085, .42, 16), (17, .165, .130, -.045, .26, 17))):  # 鬣：頭の周りに日の輪の形で並ぶ刃
        for i in range(n):
            a = (i + .5 * r9) / n * 2 * PI
            if cos(a) < -.72: continue
            d = np.array([sin(a), cos(a), -k9]); _ha9(m, [sin(a) * R0 * 1.02, 1.735 + cos(a) * R0 * 1.08, z0], d, nz(np.array([cos(a), -sin(a), 0])), L * (1 - .20 * max(0, -cos(a))), .037, HEAD, mat=mt, bend=(0, 0, -.03), t9=.013)
    s_erimaki = [(.100, 1.585), (.150, 1.560), (.205, 1.515), (.245, 1.455)]; eri(m, s_erimaki, 13, n=40)
    for s in 'LR':  # 肩：伏せた前足
        q = 1 if s == 'L' else -1
        def te(p): x, y, z = p; d = ell(p, (.262, 1.470, -.010), (.105, .072, .115)); return mn(9., __import__('functools').reduce(lambda a, b: sm(a, b, .014), [d] + [cap(p, (.300, 1.470, (j - 1.5) * .054 - .008), (.372, 1.425, (j - 1.5) * .060 - .008), .033, .029) for j in range(4)]))
        kata9(m, s, te, (.13, 1.36, -.16), (.44, 1.58, .15), h=.0100, cap9=2600); [m.tube([[q * .385, 1.430, (j - 1.5) * .060 - .008], [q * .415, 1.410, (j - 1.5) * .061 - .008], [q * .425, 1.370, (j - 1.5) * .061 - .008]], [.015, .011, .001], KIN, SH(s), k=6) for j in range(4)]
def y_kara(m):  # 神の殻：左の半身だけに、割れた石の衣が残る
    dou(m, mat=4, rows=2, off=.020, step=.004, trim=None); obi(m, 1.0, .013, mat=KIN); koromo(m, 9, l=.60, flare=.10, off=.026, trim=KIN); nuno(m, 0, l=.66, w=.24, a0=.75, flare=.12, off=.050); k_(m, ('L',), mat=SHI, off=.024, trim=KIN, half=2.8); k_(m, ('R',), mat=4, rows=4, off=.010, trim=None); s_(m, mat=4, rows=4, off=.010, trim=None, knee=0)
    kire = lambda p: .030 * (ns(p[0] * 9 + 3, p[1] * 9, p[2] * 9) - .5) + .014 * (ns(p[0] * 25, p[1] * 25, p[2] * 25) - .5)
    def mune(p): x, y, z = p; e = ell(p, (.02, 1.29, -.005), (.245, .255, .218)); return mx(mx(ab(e + .010) - .010, .035 + .55 * (1.30 - y) * .5 - x + 2.2 * kire(p)), 1.055 - y) * .8   # 胸の殻：斜めに割れている
    m.sdf(mune, (-.10, 1.03, -.25), (.31, 1.57, .25), .0100, SHI, SP, 4200)
    def kata(p): x, y, z = p; q = [x - .270, y - 1.455, z + .010]; r = np.sqrt((q[0] / 1.10) ** 2 + (q[1] / 1.15) ** 2 + q[2] ** 2); f = .0085 * ab(sin(np.arctan2(q[2], q[0] + .25) * 11)) ** .7; return mx(mx(ab(r - .172 + f) - .012, -.060 - q[1] - .30 * q[0] + 2.4 * kire(p)), -(x - .085)) * .75
    kata9(m, 'L', kata, (.06, 1.28, -.21), (.48, 1.68, .20), h=.0098, cap9=4200); kata9(m, 'L', lambda p: mx(tor([p[0], p[1] + .28 * (p[0] - .27), p[2]], (.270, 1.462, -.010), .178, .0085, 1), .10 - p[0]), (.06, 1.34, -.22), (.48, 1.58, .21), mat=KIN, cap9=1000, h=.0085)
    # 頭：目も口も無い卵の殻。左の額から割れ、光が漏れる
    def zu(p): x, y, z = p; f = tama_kabuto(p, (.112, .170, .140), (0, 1.738, .008), .020); return mx(mx(ab(f + .008) - .008, 1.560 - y), -(L3(p, (.115, 1.900, .060)) - .092 + 2.6 * kire(p))) * .85
    kabuto(m, zu, (-.14, 1.54, -.16), (.14, 1.93, .20), h=.0076, cap9=5600); kabuto(m, lambda p: tama_kabuto(p, (.096, .150, .122), (0, 1.732, .008), .012), (-.11, 1.57, -.13), (.11, 1.90, .16), mat=9, cap9=700, h=.015)
    for L in ([[.060, 1.830, .128], [.040, 1.790, .146], [.046, 1.750, .152], [.026, 1.700, .160], [.034, 1.660, .152]], [[.046, 1.750, .152], [.070, 1.725, .133], [.074, 1.700, .128]]): m.tube(L, [.0040] * (len(L) - 1) + [.001], 18, HEAD, k=5)
    # 光背の残り：四分の三で折れた輪。左が残り、右の上が無い
    for R9, r9, a0, a1 in ((.335, .0125, -2.3, 1.05), (.270, .0080, -2.5, .70)): a = np.linspace(a0, a1, 40); m.tube(np.stack([-sin(a) * R9, 1.760 + cos(a) * R9, 0 * a - .150], -1), [r9] * 39 + [r9 * .6], KIN, HEAD, k=7)
    for i in range(13):
        a = -2.2 + i * .245; L = .085 if i % 2 else .150; c = np.array([-sin(a), cos(a), 0]); m.tube([np.array([0, 1.760, -.150]) + c * .270, np.array([0, 1.760, -.150]) + c * (.335 + L)], [.0075, .0015], KIN, HEAD, k=5)
    m.tube([[0, 1.76, -.12], [.10, 1.78, -.150], [.268, 1.80, -.150]], [.016, .012, .009], KIN, HEAD, k=6); eri(m, [(.070, 1.585), (.095, 1.560), (.150, 1.522), (.195, 1.485)], KIN)
SETS = {'tk_monban': monban, 'tk_inori': inori, 'tk_mon': nushi_mon, 'tk_yumi': yumi, 'tk_mai': mai, 'tk_hane': hane, 'tk_ishi': ishi, 'tk_kageoi': kageoi, 'tk_minori': minori, 'tk_kyojin': kyojin, 'tk_shoku': nushi_shoku, 'tk_kami': nushi_kami, 'tk_hito': naka_hito, 'tk_y_tsubasa': y_tsubasa, 'tk_y_shishi': y_shishi, 'tk_y_kara': y_kara}
