"""毛と羽の絵を、CC0 の写真から作る（docs/83 §6）： python3 ke_e.py <素材の置き場> <出す webp>
 出る物：素材の置き場に kegawa_{d,h,r}.jpg（毛皮。つなぎ目なし、毛は下へ流れる）、<出す webp>（植える房と羽の切り抜き。RGB は明るさの比、A は形）
 写真：毛皮＝street_rat（Sean Buckley）、羽枝＝thatch_roof_angled、どちらも Poly Haven、CC0。計算で描くのは切り抜きの輪郭だけで、肌理は写真"""
import sys, os, json, urllib.request as u, numpy as np, cv2
T, OUT = sys.argv[1] + '/', sys.argv[2]; R = np.random.default_rng(5)
def toru(n, k, res, fn):
    if not os.path.exists(fn):
        g = lambda x: u.urlopen(u.Request(x, headers={'User-Agent': 'asset-fetch'}), timeout=300).read(); open(fn, 'wb').write(g(json.loads(g('https://api.polyhaven.com/files/' + n))[k][res]['jpg']['url']))
    return cv2.imread(fn).astype(np.float32) / 255
rat = toru('street_rat', 'Diffuse', '8k', T + 'rat8_d.jpg'); s = 8192 / 1400
def kiri(x0, y0, x1, y1): return rat[int(y0 * s):int(y1 * s), int(x0 * s):int(x1 * s)]
def narasu(a, sg=60):  # 大きな濃淡を抜き、毛一本ずつの差だけを残す
    b = cv2.GaussianBlur(a, (0, 0), sg); return np.clip(a / (b + .01) * b.reshape(-1, 3).mean(0), 0, 1)
def tsunagi(a, m):  # 端を m だけ重ねて溶かす
    for _ in (0, 1): w = np.linspace(0, 1, m, dtype=np.float32)[:, None, None]; w = w * w * (3 - 2 * w); a = np.concatenate([a[-m:] * (1 - w) + a[:m] * w, a[m:-m]]).transpose(1, 0, 2)
    return a
f = narasu(kiri(632, 1030, 770, 1200)); M = cv2.getRotationMatrix2D((f.shape[1] / 2, f.shape[0] / 2), -14, 1.18); f = cv2.warpAffine(f, M, f.shape[1::-1], borderMode=cv2.BORDER_REFLECT)  # 毛の流れを真下へ
f = cv2.resize(tsunagi(f, 130), (1024, 1024), interpolation=cv2.INTER_AREA); L = f @ np.array([.2, .5, .3], np.float32)
cv2.imwrite(T + 'kegawa_d.jpg', f * 255, [1, 95]); h = L - cv2.GaussianBlur(L, (0, 0), 14); cv2.imwrite(T + 'kegawa_h.jpg', np.clip(h / h.std() * .16 + .5, 0, 1) * 255, [1, 95]); cv2.imwrite(T + 'kegawa_r.jpg', np.clip(.80 - h / h.std() * .07, 0, 1) * 255, [1, 95])
# ---- 切り抜き
W, H, Q = 256, 512, 3; ke = (L / cv2.GaussianBlur(L, (0, 0), 40)); th = cv2.imread(T + 'thatch_roof_angled_d.jpg').astype(np.float32).mean(-1) / 255; th = th / cv2.GaussianBlur(th, (0, 0), 30)
def fusa(nl, wide, wav, lo, seed, hoso=1., n=26):
    """毛の房：nl 本の束。束は根もとが太く先で一本に尖り、束と束の間は先へ行くほど開く（遠目に小さく縮めても房の形が残る）。毛一本ごとに、写真の毛皮の縦の一筋を貼る"""
    R = np.random.default_rng(seed); C = np.zeros((H * Q, W * Q), np.float32); A = C.copy(); t = np.linspace(0, 1, 61); od = R.permutation(nl)
    for z, l in enumerate(od):
        b0 = (l + .5) / nl * 2 - 1; ln0 = R.uniform(lo, 1) * (1 - .30 * abs(b0) ** 2); x1 = b0 * R.uniform(.75, 1.0) + R.normal(0, .06); wv = R.normal(0, wav); wd = 1.05 / nl * hoso; br = .70 + .30 * z / nl + R.normal(0, .06)
        for i in range(n):
            u = R.uniform(-1, 1); ln = ln0 * (1 - .22 * abs(u) * R.random()); cx = b0 * .86 + (x1 - b0 * .86) * t + wv * np.sin(t * 3.) * t; px = (.5 + .47 * np.clip(cx * wide + u * wd * (1 - t ** 1.5) + R.normal(0, .010) * t, -1.04, 1.04)) * W * Q; py = (1 - t * ln * .985) * H * Q; c = ke[(R.integers(1024) + (t * 420 * ln)).astype(int) % 1024, R.integers(1024)]; c = cv2.GaussianBlur(c[None], (0, 0), 3)[0]; c = np.clip(.5 + (c - 1) * .9 + R.normal(0, .05), .15, 1) * br * (.86 + .50 * t) * (1 - .22 * abs(u))
            for j in range(60): w = max(1, int(round(5.2 * Q * (1 - t[j] ** 2) + 1.2))); p, q = (int(px[j]), int(py[j])), (int(px[j + 1]), int(py[j + 1])); cv2.line(C, p, q, float(c[j]), w, cv2.LINE_AA); cv2.line(A, p, q, 1., w, cv2.LINE_AA)
    return fin(C, A)
def fin(C, A):
    C, A = (cv2.resize(x, (W, H), interpolation=cv2.INTER_AREA) for x in (C, A)); C = np.where(A > .02, C / np.maximum(A, .02), 0); m = (A > .5).astype(np.float32); b = cv2.GaussianBlur(C * m, (0, 0), 6) / np.maximum(cv2.GaussianBlur(m, (0, 0), 6), 1e-3); return np.where(A > .5, C, np.where(b > 0, b, .4)), np.clip(A * 1.25, 0, 1)
def hane(wf, ang, notch, down, shaft, seed, barb=1.):
    """羽一枚：羽枝は茅の写真の筋。左右の羽枝は軸から斜め先へ。裂け目は羽枝の向きに開く"""
    R = np.random.default_rng(seed); h, w = H * Q, W * Q; y, x = np.mgrid[0:h, 0:w].astype(np.float32); t = 1 - (y + .5) / h; bend = .05 * np.sin(t * 2.6); s9 = (x + .5) / w * 2 - 1 - bend; C = np.zeros((h, w), np.float32); A = C.copy(); lim = np.interp(t, np.linspace(0, 1, len(wf[0])), wf[0]), np.interp(t, np.linspace(0, 1, len(wf[1])), wf[1])
    for sd, W9 in ((1, lim[0]), (-1, lim[1])):
        v = s9 * sd; g = t * 2 - v * np.tan(ang) * 1.0; col = th[(np.clip(v, 0, 2) * 380 + sd * 90).astype(int) % 1024, (g * 620 * barb + 300 * sd + seed * 37).astype(int) % 1024]; ed = R.normal(0, 1, 2200).astype(np.float32); ed = cv2.GaussianBlur(ed[None], (0, 0), 3)[0] * 3 * .022 + ed * .012; sp = np.zeros(2200, np.float32)
        for _ in range(notch): c = R.integers(500, 1900); r = R.integers(4, 26); sp[max(0, c - r):c + r] = np.maximum(sp[max(0, c - r):c + r], R.uniform(.35, .95) * np.sqrt(np.clip(1 - (np.arange(-r, r)[:len(sp[max(0, c - r):c + r])] / r) ** 2, 0, 1)))
        gi = np.clip(((g + 1.2) / 3.4 * 2200).astype(int), 0, 2199); m = (v >= 0) & (v < W9 * (1 - sp[gi]) + ed[gi] * (W9 > .02)); A[m] = 1; C[m] = (np.clip(.5 + (col - 1) * 1.15, .12, 1) * (.80 + .30 * (sd > 0)) * (.70 + .35 * t) * (1 - .30 * np.clip(1 - v / np.maximum(W9, .05), 0, 1) ** 4))[m]
    for i in range(down):  # 根もとの綿羽
        t0 = R.uniform(.02, .30); sd = R.choice([-1, 1]); a = np.linspace(0, 1, 9); ln = R.uniform(.3, .8); px = (.5 + sd * ln * .46 * a + .02 * np.sin(a * 7 + i)) * w; py = (1 - t0 - .14 * a ** 1.5) * h; [(cv2.line(C, (int(px[j]), int(py[j])), (int(px[j + 1]), int(py[j + 1])), float(.55 + .2 * R.random()), 2, cv2.LINE_AA), cv2.line(A, (int(px[j]), int(py[j])), (int(px[j + 1]), int(py[j + 1])), 1., 2, cv2.LINE_AA)) for j in range(8)]
    r = shaft * (1 - .8 * t); m = (np.abs(s9) < r) & (t < .97); A[m] = 1; C[m] = (.78 - .25 * np.abs(s9) / np.maximum(r, 1e-3))[m]; return fin(C, A)
tile = [fusa(7, 1., .05, .60, 1), fusa(6, .95, .14, .55, 2), fusa(5, 1., .10, .45, 3, .8), fusa(4, .92, .05, .70, 4, 1.05),
  hane(([.05, .55, .82, .90, .86, .66, .05], [.05, .52, .80, .88, .84, .64, .05]), .75, 3, 60, .030, 11), hane(([.05, .50, .74, .80, .74, .50, .03], [.05, .54, .78, .84, .70, .44, .03]), .85, 9, 90, .026, 12), hane(([.04, .55, .72, .76, .78, .74, .10], [.04, .36, .46, .48, .50, .46, .06]), .72, 5, 14, .042, 13, .8), hane(([.03, .50, .62, .62, .52, .40, .02], [.03, .24, .28, .26, .20, .15, .01]), .62, 6, 8, .050, 14, .8)]
C = np.vstack([np.hstack([a for a, _ in tile[:4]]), np.hstack([a for a, _ in tile[4:]])]); A = np.vstack([np.hstack([b for _, b in tile[:4]]), np.hstack([b for _, b in tile[4:]])]); A[:, [0, 255, 256, 511, 512, 767, 768, 1023]] = 0
from PIL import Image
o = np.dstack([C, C, C, A]); Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8), 'RGBA').save(OUT, quality=82, method=6, exact=True); print(OUT, os.path.getsize(OUT) // 1024, 'KB')
# ---- 甲殻：巻貝の殻の写真（lambis_shell、Kuutti Siitonen、CC0）から、つなぎ目の無い一枚
k = toru('lambis_shell', 'Diffuse', '4k', T + 'lambis_d.jpg'); q = 4096 / 336; k = narasu(k[int(112 * q):int(196 * q), int(212 * q):int(312 * q)], 90); k = cv2.resize(tsunagi(k, 170), (1024, 1024), interpolation=cv2.INTER_AREA); cv2.imwrite(T + 'kara_d.jpg', k * 255, [1, 95]); g = k @ np.array([.2, .5, .3], np.float32); h = g - cv2.GaussianBlur(g, (0, 0), 20); cv2.imwrite(T + 'kara_h.jpg', np.clip(h / h.std() * .16 + .5, 0, 1) * 255, [1, 95])
