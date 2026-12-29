#!/usr/bin/env python3
"""都の質感（1024²、つなぎ目なし）。色は _c.webp（金の所は、遊びの側が色で見分ける）、_n.webp は RG＝向き・B＝荒さ。全部この式から作る（自作）。 e.py [名…]"""
import sys, numpy as np, pathlib
from PIL import Image
N = 1024; OUT = pathlib.Path(__file__).resolve().parents[2] / 'shisan/assets/tenkuu/tex'; OUT.mkdir(parents=True, exist_ok=True)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); U = (xx + .5) / N; V = (yy + .5) / N  # V は上から下。絵は上下逆に読まれないので、v 上向きは 1-V
R = np.random.default_rng
def noise(sd, lo, hi, p=1.0):
    """周波数 lo〜hi（1枚あたりの波の数）の、つながるむら。0〜1（平均.5）"""
    r = R(sd); f = np.fft.fftfreq(N) * N; fx, fy = np.meshgrid(f, f); q = np.hypot(fx, fy); a = np.where((q >= lo) & (q <= hi), 1 / np.maximum(q, 1) ** p, 0); z = np.fft.ifft2(a * np.exp(2j * np.pi * r.random((N, N)))).real; z -= z.mean(); z /= z.std() + 1e-9; return np.clip(.5 + z * .18, 0, 1).astype(np.float32)
def warp(a, dx, dy): return a[(yy + dy).astype(int) % N, (xx + dx).astype(int) % N]
def blur(a, s):
    f = np.fft.fftfreq(N); fx, fy = np.meshgrid(f, f); g = np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2)); return np.fft.ifft2(np.fft.fft2(a) * g).real.astype(np.float32)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a + 1e-9), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
def lerp3(a, b, t): return np.asarray(a, np.float32)[None, None] * (1 - t[..., None]) + np.asarray(b, np.float32)[None, None] * t[..., None]
def save(n, col, h, rough, size, metal=None, k=1.0, q=82):
    """h：高さ(m)、size：一枚の幅(m)"""
    d = size / N; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * d) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * d) * k; l = np.sqrt(gx ** 2 + gy ** 2 + 1); nx, ny = -gx / l, gy / l  # ny は上向き
    a = np.clip(col, 0, 1) ** (1 / 2.2); m = np.ones((N, N)) if metal is None else metal; C = a
    Image.fromarray((C * 255 + .5).astype(np.uint8)).save(OUT / f'{n}_c.webp', quality=q, method=6, alpha_quality=80, exact=True); B = np.dstack([nx * .5 + .5, ny * .5 + .5, np.clip(rough, .02, 1)]); Image.fromarray((np.clip(B, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT / f'{n}_n.webp', quality=88, method=6); print(n, [(OUT / f'{n}_{e}.webp').stat().st_size // 1024 for e in 'cn'], 'KB', '平均', col.reshape(-1, 3).mean(0).round(3))
def ishime(sd):
    """象牙色の石：大きな雲、細い脈、細かい粒と小さな孔"""
    a = noise(sd, 1, 6, 1.2); b = noise(sd + 1, 6, 40, 1.1); c = noise(sd + 2, 40, 300, .7); v = np.abs(warp(noise(sd + 3, 2, 14, 1.2), (b - .5) * 120, (a - .5) * 120) - .5); vein = ss(.030, .0, v) * ss(.42, .62, noise(sd + 4, 1, 5)); pit = ss(.86, .96, noise(sd + 5, 60, 240, .2)); g = noise(sd + 6, 200, 500, 0)
    col = lerp3([.60, .55, .47], [.80, .75, .66], a * .6 + b * .4) * (.90 + .20 * c[..., None]); col = col * (1 - vein[..., None] * np.array([.30, .36, .42])); col *= (1 - .35 * pit[..., None]) * (.96 + .08 * g[..., None]); h = c * .0016 + b * .002 - pit * .003 - vein * .0006 + g * .0004; return col.astype(np.float32), h, .52 + .22 * c + .2 * pit
def blocks(rows, W, sd, lo, hi):
    """段ごとに長さの違う切石。返り：石の番号、石の中の位置(0..1)、縁までの距離(m)"""
    r = R(sd); H = W / rows; idm = np.zeros((N, N), np.int32); ed = np.zeros((N, N), np.float32); k = 0
    for j in range(rows):
        cuts = [0.]; 
        while cuts[-1] < W: cuts.append(cuts[-1] + r.uniform(lo, hi))
        cuts = np.array(cuts) * W / cuts[-1]; off = r.uniform(0, W); m = (yy >= j * N / rows) & (yy < (j + 1) * N / rows); X = ((xx + .5) / N * W - off) % W; i = np.clip(np.searchsorted(cuts, X, 'right') - 1, 0, len(cuts) - 2); a = np.minimum(X - cuts[i], cuts[i + 1] - X); y = (yy + .5) / N * W - j * H; b = np.minimum(y, H - y); idm[m] = (k + i)[m]; ed[m] = np.minimum(a, b)[m]; k += len(cuts)
    return idm, ed, k
def T_ishi(): c, h, r = ishime(1); save('ishi', c, h, r, 2.5)
def T_tsumi():
    W = 4.; c, h, r = ishime(20); i, e, k = blocks(8, W, 5, .7, 1.35); q = R(9); t = q.normal(1, .055, k)[i]; w = q.normal(0, .03, k)[i]; tl = (q.random(k) - .5)[i]; e2 = e + (noise(31, 20, 160, .8) - .5) * .016; j = ss(.010, .002, e2); bev = ss(.0, .030, e2); chip = ss(.60, .75, noise(33, 8, 60, 1)) * ss(.05, .0, e); col = c * t[..., None] * (1 + w[..., None] * np.array([1, .2, -1.])); col *= (1 - .52 * j[..., None]); g = ss(.45, .75, noise(35, 1, 9, 1.3)); col *= 1 - .16 * g[..., None] * np.array([.8, 1, 1.25]); H = h + bev * .010 - chip * .010 + (R(4).random(k) * .006)[i] - j * .006; save('tsumi', col.astype(np.float32), H, r + .1 * j, W)
def T_yuka():
    W = 6.; c, h, r = ishime(40); i, e, k = blocks(6, W, 15, .8, 1.9); q = R(19); t = q.normal(1, .07, k)[i]; e2 = e + (noise(51, 20, 200, .8) - .5) * .012; j = ss(.011, .003, e2); w = noise(53, 1, 7, 1.2); col = c * t[..., None] * (.90 + .16 * w[..., None]); col *= 1 - .55 * j[..., None]; cr = np.abs(warp(noise(55, 3, 12, 1), (noise(56, 10, 60) - .5) * 60, 0) - .5); cr = ss(.006, .001, cr) * ss(.6, .7, noise(57, 1, 4)); col *= 1 - .4 * cr[..., None]; H = h * .7 + ss(0, .02, e2) * .006 - j * .004 - cr * .003 + (R(3).random(k) * .004)[i]; save('yuka', col.astype(np.float32), H, .40 + .28 * r * w + .25 * j, W)
def T_yuka2():
    """八角と四角の象嵌。3m に二つ"""
    W = 3.; n = 2; c, h, r = ishime(60); c2 = ishime(70)[0]; u = (U * n) % 1 - .5; v = (V * n) % 1 - .5; a, b = np.abs(u), np.abs(v); oc = np.maximum(np.maximum(a, b), (a + b) * .7071); s = np.abs(a - .5) + np.abs(b - .5); ro = np.hypot(u, v); an = np.arctan2(v, u); col = c * np.array([1.02, 1, .96]); rose = c2 * np.array([.92, .62, .52]); blk = c2 * np.array([.20, .22, .27]); d = lambda m, x: np.where(m[..., None], x, col)
    col = d(s < .20, blk); col = d((oc < .43) & (oc > .36), rose); col = d(oc < .31, c * 1.06); star = ro * (1 + .32 * np.cos(an * 8)); col = d(star < .20, rose); col = d(ro < .10, blk); g = (np.abs(oc - .445) < .009) | (np.abs(oc - .335) < .007) | (np.abs(s - .215) < .008) | (np.abs(star - .21) < .006) | (np.abs(ro - .10) < .006); jt = ss(.004, .0, np.minimum(np.abs(((U * n * 2) % 1) - .5), np.abs(((V * n * 2) % 1) - .5))) * .5; w = noise(75, 1, 8, 1.2); gold = g * ss(.30, .45, noise(77, 4, 40, 1)); col = col * (.88 + .2 * w[..., None]) * (1 - .3 * jt[..., None]); col = col * (1 - gold[..., None]) + np.array([.80, .56, .22]) * gold[..., None]; save('yuka2', col.astype(np.float32), h * .35 - g * .0012, .16 + .30 * r * w + .1 * g, W, metal=gold)
def T_kawara():
    """うろこ瓦。2m に 8 段"""
    W = 2.; rows, cols = 8, 8; H = np.zeros((N, N), np.float32); I = np.zeros((N, N), np.int32); top = np.full((N, N), -9., np.float32)
    for j in reversed(range(-2, rows + 1)):
        for o in (0,):
            y = V * rows - j; sh = .5 * (j % 2); x = (U * cols + sh) % cols; ix = np.floor(x).astype(int); fx = x - ix - .5; lim = 1.0 + .45 * (np.sqrt(np.clip(1 - (fx * 2) ** 2, 0, 1)) - .0); m = (y >= 0) & (y < lim + .02) & (np.abs(fx) < .485); z = .030 * np.clip(y, 0, 1.45) + .010 * (1 - (fx * 2) ** 2); w = m; H[w] = (z + 0)[w]; I[w] = ((j % rows) * cols + ix)[w]; top[w] = j; 
    q = R(6); t = q.normal(1, .12, rows * cols)[I]; g = noise(81, 2, 30, 1); f = noise(82, 60, 300, .5); base = lerp3([.42, .40, .38], [.62, .58, .52], g) * t[..., None] * (.86 + .28 * f[..., None]); e = ss(.018, .045, H); col = base * (.62 + .5 * e[..., None]); save('kawara', col.astype(np.float32), H * 1.0 + f * .002, .42 + .3 * g, W)
def T_kin():
    a = noise(91, 2, 20, 1.1); b = noise(92, 14, 60, .4); c = noise(93, 80, 400, .3); w = ss(.62, .78, noise(94, 3, 50, 1)); col = lerp3([.78, .52, .20], [1.0, .76, .36], a) * (.92 + .14 * c[..., None]); col = col * (1 - w[..., None] * .55) + np.array([.10, .055, .03]) * w[..., None] * .5; save('kin', col.astype(np.float32), b * .006 + c * .0006 - w * .001, .20 + .22 * c + .38 * w, 2., metal=1 - w * .5)
def T_moza():
    """群青の細石に金の星。2m に 96 粒"""
    n = 96; W = 2.; q = R(8); jx = (q.random((n, n)) - .5) * .22; jy = (q.random((n, n)) - .5) * .22; gx = U * n; gy = V * n; ix, iy = gx.astype(int) % n, gy.astype(int) % n; fx = np.abs(gx % 1 - .5 + jx[iy, ix] * .4); fy = np.abs(gy % 1 - .5 + jy[iy, ix] * .4); e = np.maximum(fx, fy); cx, cy = (ix + .5) / n, (iy + .5) / n; gold = np.zeros((N, N)); 
    def star(x, y, r, k, sh): dx = (cx - x + .5) % 1 - .5; dy = (cy - y + .5) % 1 - .5; d = np.hypot(dx, dy); a = np.arctan2(dy, dx); return d < r * (sh + (1 - sh) * np.abs(np.cos(a * k / 2)) ** 2.5)
    for x, y, r, k, sh in [(.25, .25, .115, 8, .35), (.75, .75, .115, 8, .35), (.75, .25, .05, 6, .4), (.25, .75, .05, 6, .4), (.5, .5, .035, 4, .4), (0, 0, .035, 4, .4), (.5, .0, .022, 4, .5), (0, .5, .022, 4, .5)]: gold = np.maximum(gold, star(x, y, r, k, sh))
    t = q.random((n, n))[iy, ix]; bl = lerp3([.012, .030, .105], [.045, .115, .26], t) ; bl = np.where((q.random((n, n))[iy, ix] > .93)[..., None], np.array([.09, .20, .30]), bl); gl = lerp3([.72, .46, .16], [1., .74, .32], t); j = ss(.40, .47, e); col = np.where(gold[..., None] > .5, gl, bl) * (1 - .75 * j[..., None]); save('moza', col.astype(np.float32), -j * .004 + (q.random((n, n))[iy, ix] - .5) * (fx - .25) * .010, .22 + .25 * t + .4 * j, W, metal=gold * (1 - j))
def uzumaki(cx, cy, r, tn, a0, sg):
    """巻き草の筋：渦の距離場（筋までの距離, 太さの掛け）"""
    dx = (U - cx + .5) % 1 - .5; dy = (V - cy + .5) % 1 - .5; d = np.hypot(dx, dy); a = (np.arctan2(dy, dx) * sg - a0) % (2 * np.pi); best = np.full((N, N), 9., np.float32); w = np.full((N, N), 1e-3, np.float32)
    for k in range(tn + 1):
        th = a + 2 * np.pi * k; f = th / (2 * np.pi * tn); rr = np.where(f <= 1, r * np.clip(1 - f, 0, 1) ** .85, 9); q = np.abs(d - rr); m = q < best; best = np.where(m, q, best); w = np.where(m, np.clip(1 - f * .7, .3, 1), w)
    return best, w
def T_hori():
    """浮き彫りの帯：日輪と巻き草。2m に二段"""
    W = 2.; c, h, r = ishime(110); H = np.zeros((N, N), np.float32); dome = lambda d, w, k: k * np.sqrt(np.clip(1 - (d / w) ** 2, 0, 1))
    for row in (0, 1):
        cy = .25 + .5 * row
        for q in range(4):
            cx = .125 + .25 * q; s = 1 if q % 2 else -1; b, w = uzumaki(cx, cy, .100, 2, np.pi / 2 * s, s); H = np.maximum(H, dome(b, .017 * w, .020)); dx = (U - cx + .5) % 1 - .5; dy = (V - cy + .5) % 1 - .5; d = np.hypot(dx, dy); a = np.arctan2(dy, dx); H = np.maximum(H, dome(d, .030 * (1 + .25 * np.cos(a * 6)), .024))
            for i in range(9):  # 葉
                t = i / 9 * 2 * np.pi; lx, ly = dx - np.cos(t) * .108, dy - np.sin(t) * .108; ca, sa = np.cos(t + .7 * s), np.sin(t + .7 * s); p = lx * ca + ly * sa; o = -lx * sa + ly * ca; H = np.maximum(H, .017 * np.sqrt(np.clip(1 - (p / .036) ** 2 - (o / (.012 * (1.15 - np.clip(p / .036, -1, 1) * .6))) ** 2, 0, 1)) - .003 * (np.abs(o) < .002))
        for e in (.0, .5):  # 縁の玉飾りと筋
            dy = np.abs((V - cy - .25 + e * 0 + .5) % 1 - .5); H = np.maximum(H, np.where(dy < .024, .022, 0)); u = (U * 24) % 1 - .5; H = np.maximum(H, (.022 + .010 * np.sqrt(np.clip(1 - (u / .42) ** 2 - (dy / .016) ** 2, 0, 1))) * (dy < .02))
    H = blur(H, 1.2); ao = np.clip(1 - (blur(H, 14) - H) * 26, .35, 1.1); g = ss(.004, .016, H); wear = noise(115, 2, 30, 1); au = ss(.012, .020, H) * ss(.40, .56, wear); col = c * (.80 + .22 * g[..., None]) * ao[..., None]; col = col * (1 - au[..., None]) + np.array([.86, .60, .25]) * au[..., None] * ao[..., None]; save('hori', col.astype(np.float32), H * 1.25 + h * .4, .55 - .25 * au, W, metal=au)
def T_garasu():
    """色硝子：縦長の枠、日輪と菱。1.5m×1.5m を一枚に"""
    c = np.zeros((N, N, 3), np.float32); ld = np.full((N, N), 9., np.float32); q = R(12); pal = np.array([[1., .55, .12], [.95, .30, .08], [1., .80, .35], [.16, .38, .85], [.10, .62, .70], [.80, .12, .16], [1., .92, .70]])
    n = 7; gx, gy = U * n, V * n; a = gx + gy; b = gx - gy; ia, ib = np.floor(a).astype(int), np.floor(b).astype(int); fa, fb = np.abs(a % 1 - .5), np.abs(b % 1 - .5); ld = np.minimum(.5 - fa, .5 - fb) / n * .7; key = (ia * 7 + ib * 13) % 97; c = pal[(q.integers(0, 4, 97) + 3 * (q.random(97) > .55))[key] % 7]
    for x, y, r in [(.5, .5, .30), (0, 0, .16)]:
        dx = (U - x + .5) % 1 - .5; dy = (V - y + .5) % 1 - .5; d = np.hypot(dx, dy); t = (np.arctan2(dy, dx) / (2 * np.pi)) % 1; k = 16; s = np.floor(t * k).astype(int); m = d < r; ring = np.floor(d / r * 3).astype(int); cc = pal[np.array([2, 0, 1, 0, 2, 6])[(s % 2) + np.clip(ring, 0, 2) * 2]]; c = np.where(m[..., None], cc, c); e = np.minimum(np.abs(d - r), np.minimum(np.abs(d - r / 3), np.abs(d - r * 2 / 3))); e = np.minimum(e, np.where(m, np.minimum(t * k % 1, 1 - t * k % 1) / k * 2 * np.pi * d, 9)); ld = np.where(m, e, np.minimum(ld, np.abs(d - r)))
    st = np.minimum(np.abs((U * 1 + .5) % 1 - .5), np.abs((V * 2 + .5) % 1 - .5) / 2); L = np.maximum(ss(.0075, .0045, ld), ss(.014, .010, st)); f = noise(121, 3, 60, 1); g = noise(122, 1, 6, 1); col = c * (.55 + .75 * f[..., None]) * (.8 + .4 * g[..., None]); col = col * (1 - L[..., None]) + np.array([.02, .018, .016]) * L[..., None]; save('garasu', col.astype(np.float32), L * .008 + f * .003, .12 + .5 * L + .1 * f, 1.5, metal=1 - L)
def T_hon():
    """本棚。2.2m に 5 段"""
    W = 2.2; rows = 5; q = R(14); c = np.zeros((N, N, 3), np.float32); H = np.zeros((N, N), np.float32); g = noise(131, 1, 200, .8); wood = lerp3([.10, .055, .03], [.22, .13, .07], g); au = np.zeros((N, N), np.float32); pal = [[.20, .05, .04], [.07, .11, .13], [.16, .11, .06], [.10, .13, .07], [.26, .19, .11], [.05, .05, .08], [.33, .26, .17]]
    c[:] = wood
    for j in range(rows):
        y0, y1 = int(j * N / rows), int((j + 1) * N / rows); sh = 26; x = 14
        while x < N - 14:
            w = int(q.uniform(9, 26)); h = int((y1 - y0 - sh) * q.uniform(.66, .95)); 
            if q.random() < .05: x += int(q.uniform(8, 30)); continue
            w = min(w, N - 14 - x); 
            if w < 5: break
            p = np.array(pal[q.integers(0, 7)]) * q.uniform(.7, 1.35); s = np.linspace(-1, 1, w); pr = np.sqrt(1 - (s * .92) ** 2); ys = slice(y1 - sh - h, y1 - sh); c[ys, x:x + w] = p[None, None] * (.45 + .65 * pr)[None, :, None]; H[ys, x:x + w] = (.012 + .016 * pr)[None] * q.uniform(.6, 1.2)
            for b in (.12, .18, .80, .86) if q.random() < .7 else (.3, .7):
                yb = y1 - sh - int(h * b); c[yb:yb + 3, x + 1:x + w - 1] = [.72, .48, .18]; au[yb:yb + 3, x + 1:x + w - 1] = 1; H[yb:yb + 3, x:x + w] += .004
            x += w + 1
        m = slice(y1 - sh, y1); c[m] = wood[m] * 1.5; H[m] = .050; c[y0:y0 + 24] *= np.linspace(.25, .9, 24)[:, None, None]
    c[:, :14] = wood[:, :14] * 1.5; H[:, :14] = .050; c[:, N - 14:] = wood[:, N - 14:] * 1.5; H[:, N - 14:] = .050; save('hon', c * (.85 + .3 * g[..., None]), H + g * .001, .55 + .25 * g, W, metal=au)
A = {k[2:]: v for k, v in globals().items() if k.startswith('T_')}
for n in sys.argv[1:] or A: A[n]()
