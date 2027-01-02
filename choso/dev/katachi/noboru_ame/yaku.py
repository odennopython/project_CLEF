#!/usr/bin/env python3
# 昇る雨の水を焼く（docs/120 §3、docs/94）：yaku.py <出力.webp> [種]
# 先の尖った水の塊（彗星形）が、糸を引き、渦に崩されて霧になる所を、粒を実際に流して 3D の升に溜め、
#   R＝正面から見た濃さ（1-exp(-厚み)）、G＝左からの日、B＝右からの日（水の中で届いた割合。濃さで割ってある）
# の三つへ焼く。上下は継ぎ目なし。上が進む向き。よその画は使っていない（全部この式から）
import sys, numpy as np
from numba import njit, prange
from PIL import Image
OUT = sys.argv[1]; SEED = int(sys.argv[2]) if len(sys.argv) > 2 else 7
NX, NY, NZ = 512, 2048, 128
W, HT = 64., 320.                       # 一枚の幅と高さ m
rng = np.random.default_rng(SEED)
# 渦：上下に継ぎ目の無い波を重ねた、発散の無い流れ（A×k の向き）
def nami(n, lmin, lmax):
    K = []; 
    for _ in range(n):
        l = np.exp(rng.uniform(np.log(lmin), np.log(lmax))); d = rng.normal(size=3); d[1] *= .45; d /= np.linalg.norm(d); k = d * 2 * np.pi / l
        k[1] = np.round(k[1] * HT / (2 * np.pi)) * 2 * np.pi / HT
        a = np.cross(k, rng.normal(size=3)); a /= np.linalg.norm(a) + 1e-9; K.append([*k, *(a * l ** .8), rng.uniform(0, 6.283)])
    return np.array(K, np.float32)
K = np.concatenate([nami(10, 14, 45), nami(16, 4, 14), nami(18, 1.2, 4)])
# 塊：親（大きな彗星）→ 子（房）→ 糸
S = []  # 糸：x0,y0,z0（先の所）, 開きの向き x,z, 長さ, 太さ, 重さ, 乱れ
def hada(n, sig, Lr, Rr, w):
    for i in range(n):
        y = (i + rng.uniform(-.3, .3)) / n * HT; cx, cz = rng.normal(0, sig, 2); L = np.exp(rng.uniform(*np.log(Lr))); R = np.exp(rng.uniform(*np.log(Rr))) * (L / Lr[1]) ** .35
        nk = int(10 + 16 * R / Rr[1])
        for j in range(nk):
            s = rng.beta(1.0, 1.9) * L * .85 if j else 0.; r = R * min(1., (s / (L * .30)) ** .62) * rng.beta(1.3, 1.3) ** .5; a = rng.uniform(0, 6.283); l = L * rng.uniform(.30, .85) * (1 - .45 * s / L)
            for q in range(rng.integers(4, 9)):
                b = a + rng.normal(0, .35); S.append([cx + np.cos(a) * r + rng.normal(0, .35), y - s - abs(rng.normal(0, .05)) * L, cz + np.sin(a) * r + rng.normal(0, .35), np.cos(b) * R * rng.uniform(.05, .45), np.sin(b) * R * rng.uniform(.05, .45), l * rng.uniform(.4, 1.1), rng.uniform(.04, .15), w * rng.uniform(.3, 1.) ** 1.6 * (1.25 - .8 * s / L), rng.uniform(.5, 1.2)])
hada(9, 4.6, (90, 150), (6, 10), 1.5); hada(20, 7.5, (40, 90), (2.2, 5), 1.0); hada(34, 10., (16, 40), (.8, 2.), .6)
S = np.array(S, np.float32); print('糸', len(S))
@njit(parallel=True, fastmath=True)
def nagasu(S, K, NP, NX, NY, NZ, W, HT, seed):
    T = 4; G = np.zeros((T, NZ // 1, NY, NX), np.float32)
    for th in prange(T):
        np.random.seed(seed + th)
        for si in range(th, len(S), T):
            x0, y0, z0, dx, dz, L, wd, w, tb = S[si]; n = int(NP * (.3 + L / 40.))
            for p in range(n):
                u = np.random.random() ** 1.55; s = u * L          # 先ほど粒が濃い
                sp = wd * (.25 + 5.5 * u ** 1.3)
                x = x0 + dx * u ** .8 + np.random.normal() * sp; z = z0 + dz * u ** .8 + np.random.normal() * sp; y = y0 - s + np.random.normal() * .15
                am = tb * (.06 + .62 * u ** 1.2)
                ax = 0.; ay = 0.; az = 0.
                for k in range(K.shape[0]):
                    c = np.cos(K[k, 0] * x + K[k, 1] * y + K[k, 2] * z + K[k, 6]); ax += K[k, 3] * c; ay += K[k, 4] * c; az += K[k, 5] * c
                x += ax * am * .20; y += ay * am * .9; z += az * am * .20
                fx = (x / W + .5) * NX - .5; fy = (y / HT) % 1. * NY - .5; fz = (z / W + .5) * NZ - .5
                ix = int(np.floor(fx)); iy = int(np.floor(fy)); iz = int(np.floor(fz))
                if ix < 0 or ix >= NX - 1 or iz < 0 or iz >= NZ - 1: continue
                tx = fx - ix; ty = fy - iy; tz = fz - iz; m = w * (1. - .75 * u)
                for c in range(2):
                    for b in range(2):
                        for a in range(2):
                            G[th, iz + c, (iy + b) % NY, ix + a] += m * (tx if a else 1 - tx) * (ty if b else 1 - ty) * (tz if c else 1 - tz)
    return G[0] + G[1] + G[2] + G[3]
NP = 2600; D = nagasu(S, K, NP, NX, NY, NZ, W, HT, SEED); print('粒', round(float(len(S) * NP * 1.1 / 1e6), 1), '百万')
# 速い物なので、写る間に少し伸びる（1.5m）
def nobi(A, n, ax):
    o = np.zeros_like(A)
    for i in range(-n, n + 1): o += np.roll(A, i, ax) * (1 - abs(i) / (n + 1))
    return o / (n + 1)
D = nobi(D, 9, 1)
# 霧：同じ粒の、広く散った細かい分
M = D[:, ::4, ::4].copy(); M = D.reshape(NZ, NY // 4, 4, NX // 4, 4).mean((2, 4))
for _ in range(2): M = nobi(nobi(nobi(M, 2, 2), 1, 0), 14, 1)
M = np.roll(M, -24, 1)                      # 霧は遅れて付いて来る
i = np.arange(NX); f = (i + .5) / 4 - .5; a = np.clip(np.floor(f).astype(int), 0, NX // 4 - 2); t = (f - a).astype(np.float32); M = M[:, :, a] * (1 - t) + M[:, :, a + 1] * t
j = np.arange(NY); f = (j + .5) / 4 - .5; b = np.floor(f).astype(int); t = (f - b).astype(np.float32)[None, :, None]; M = M[:, b % (NY // 4)] * (1 - t) + M[:, (b + 1) % (NY // 4)] * t
D = D + .38 * M; c = NX // 2; D *= 2.3 / D.sum(0)[:, c - 60:c + 60].mean()   # 真ん中の厚みの平均
xx = np.abs((np.arange(NX) + .5) / NX * 2 - 1); D *= np.clip((1 - xx) / .22, 0, 1)[None, None] ** 1.5
# 光：日は 22 度上から。横へ進む間に上へ延びる
def hikari(D):
    A = np.zeros_like(D); acc = np.zeros(D.shape[:2], np.float32); sl = np.tan(np.radians(22)) * (W / NX) / (HT / NY); sh = 0.
    for x in range(NX):
        A[:, :, x] = np.exp(-acc * .30) * .62 + np.exp(-acc * .07) * .38   # 二度目の散りで、陰にも少し回る
        acc = acc + D[:, :, x] * (NZ / NZ)
        sh += sl
        if sh >= 1: acc = np.roll(acc, -int(-1), 1) if False else np.roll(acc, -1, 1); sh -= 1
    return A
# y は上が大。左から来る日は右へ進むほど下がる → 光の筋を一段ずつ下へ（-1）
VT = np.exp(-(np.cumsum(D, 0) - D * .5)); al = 1 - np.exp(-D.sum(0)); w = D * VT; n = w.sum(0) + 1e-6
GL = (w * hikari(D)).sum(0) / n; GR = (w * hikari(D[:, :, ::-1])[:, :, ::-1]).sum(0) / n
bl = np.clip(al * 30, 0, 1); GL = GL * bl + .6 * (1 - bl); GR = GR * bl + .6 * (1 - bl)
I = np.stack([al, GL, GR], -1)[::-1]; np.save(OUT + '.npy', I.astype(np.float16)); print('濃さ', al[:, c - 60:c + 60].mean(), '光', GL.min(), GL.max(), np.percentile(GL[al > .5], [5, 50, 95]))
Image.fromarray((np.clip(I, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT, quality=86, method=6)
