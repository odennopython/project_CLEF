# 検査：docs/69 §6.3 の 1〜5 と、docs/68 の T 基準のうち測れる物。
#   python3 tools/measure.py <dir>   （dir に 基準の絵 <name>.png、検査用 aux_<name>.png、フィルター落とし np_<name>.png、AA なし noaa_<name>.png）
# aux の画素：R＝日向（影の外かつ光へ向く）、G＝距離/400m、B＝発光。空は (1,1,1)。
import sys, os, json, glob
import numpy as np
from PIL import Image
from scipy import ndimage
D = sys.argv[1]
def load(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32) / 255.0
def lum(a): return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
def hsv(a):
    mx = a.max(-1); mn = a.min(-1); d = mx - mn; s = np.where(mx > 1e-5, d / np.maximum(mx, 1e-5), 0)
    h = np.zeros_like(mx); r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = d > 1e-5
    h = np.where(m & (mx == r), ((g - b) / np.maximum(d, 1e-5)) % 6, h); h = np.where(m & (mx == g), (b - r) / np.maximum(d, 1e-5) + 2, h); h = np.where(m & (mx == b), (r - g) / np.maximum(d, 1e-5) + 4, h)
    return h * 60 % 360, s, mx
def mean_hue(h, w):   # 円周の平均
    if w.sum() < 1e-6: return None
    a = np.deg2rad(h); return float(np.rad2deg(np.arctan2((np.sin(a) * w).sum(), (np.cos(a) * w).sum())) % 360)
def hue_diff(a, b): d = abs(a - b) % 360; return min(d, 360 - d)
def masks(aux):
    sky = (aux[..., 0] > 0.97) & (aux[..., 1] > 0.97) & (aux[..., 2] > 0.97); dist = aux[..., 1] * 400.0; em = (aux[..., 2] > 0.25) & ~sky; lit = aux[..., 0]
    return sky, dist, em, lit
def t_metrics(img, aux):
    sky, dist, em, lit = masks(aux); L = lum(img); H, S, V = hsv(img); geo = ~sky; r = {}
    r['T2_sky_frac'] = float(sky.mean())
    r['T3_dark_frac'] = float((L < 0.05).mean()); k = max(1, int(L.size * 0.01)); idx = np.argsort(L.ravel())[:k]; r['T3_dark1pct_sat'] = float(S.ravel()[idx].mean()); r['T3_dark1pct_lum'] = float(L.ravel()[idx].mean())
    shade = geo & ~em & (lit < 0.12) & (dist < 120); sun = geo & ~em & (lit > 0.6) & (dist < 120)
    hs = mean_hue(H[shade], S[shade]) if shade.sum() > 50 else None; hl = mean_hue(H[sun], S[sun]) if sun.sum() > 50 else None
    r['T4_shade_hue'] = hs; r['T4_light_hue'] = hl; r['T4_hue_diff'] = hue_diff(hs, hl) if hs is not None and hl is not None else None; r['T4_shade_sat'] = float(S[shade].mean()) if shade.sum() else None
    r['shade_lum'] = float(L[shade].mean()) if shade.sum() else None; r['light_lum'] = float(L[sun].mean()) if sun.sum() else None; r['light_frac'] = float(sun.mean())
    hi = geo & (S >= 0.6) & (V > 0.2); r['T5_hisat_frac'] = float(hi.mean()); r['T5_hisat_in_light'] = float(((lit > 0.35) | em)[hi].mean()) if hi.sum() > 50 else None
    col = (S > 0.2) & (V > 0.12); hh = H[col]; hist = np.histogram(hh, bins=72, range=(0, 360))[0].astype(np.float64); tot = hist.sum()
    best = 0; bi = 0
    for i in range(72):
        v = sum(hist[(i + j) % 72] for j in range(12))
        if v > best: best, bi = v, i
    center = (bi * 5 + 30) % 360; comp = (center + 180) % 360; ci = int(((comp - 40) % 360) / 5); cv = sum(hist[(ci + j) % 72] for j in range(16))
    r['T6_dominant_center'] = center; r['T6_dominant_share'] = float(best / max(tot, 1)); r['T6_complement_share'] = float(cv / max(tot, 1))
    # T7：距離ごとの局所コントラストと、空の地平色との差
    hz = sky & (np.indices(sky.shape)[0] > 0); ys = np.where(sky.any(1))[0]
    horizon = img[sky][-max(50, int(sky.sum() * 0.03)):].mean(0) if sky.sum() > 100 else img.mean((0, 1))
    blur = ndimage.uniform_filter(L, 9); loc = np.sqrt(np.maximum(ndimage.uniform_filter(L * L, 9) - blur * blur, 0)) / np.maximum(blur, 0.03)
    bins = [(4, 16), (30, 60), (70, 120), (150, 399)]; t7 = []
    for a, b in bins:
        m = geo & ~em & (dist >= a) & (dist < b)
        t7.append({'range_m': [a, b], 'px': int(m.sum()), 'contrast': float(loc[m].mean()) if m.sum() > 200 else None, 'dE_horizon': float(np.linalg.norm(img[m].mean(0) - horizon)) if m.sum() > 200 else None, 'lum': float(L[m].mean()) if m.sum() > 200 else None, 'sat': float(S[m].mean()) if m.sum() > 200 else None})
    r['T7_bins'] = t7
    layers = {'near': geo & (dist < 22), 'mid': geo & (dist >= 22) & (dist < 110), 'far': geo & (dist >= 110), 'sky': sky}
    r['T8_layer_lum'] = {k: (float(L[m].mean()) if m.sum() > 200 else None) for k, m in layers.items()}
    r['T11_bright_frac'] = float((L >= 0.95).mean())
    # §6.3-2／T13：ほぼ同じ色の連結領域（1/4 に縮小、5bit 量子化）
    sm = img[::4, ::4]; q = (sm * 31).astype(np.int32); key = q[..., 0] * 1024 + q[..., 1] * 32 + q[..., 2]; best = 0; flat = 0; skq = sky[::4, ::4]
    for kv in np.unique(key):
        lab, n = ndimage.label(key == kv)
        if n == 0: continue
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); j = int(np.argmax(sizes)); best = max(best, float(sizes[j]) / key.size)
        for i, sl in enumerate(ndimage.find_objects(lab)):
            if sl is None or sizes[i] < key.size * 0.004: continue
            w = sl[1].stop - sl[1].start
            if w > sm.shape[1] * 0.08 and sizes[i] > 0.6 * w * (sl[0].stop - sl[0].start) and not skq[sl].mean() > 0.5: flat += 1
    r['S2_max_flat_region'] = best; r['T13_flat_faces'] = flat
    return r
def edge_metric(img):   # §6.3-5：強い縁で、明暗の段が1画素に集中している度合い（1＝階段、0.5 前後＝なめらか）
    L = lum(img); out = []
    for ax in (0, 1):
        d = np.abs(np.diff(L, axis=ax)); 
        if ax == 0: a, b, c = d[:-2], d[1:-1], d[2:]
        else: a, b, c = d[:, :-2], d[:, 1:-1], d[:, 2:]
        m = (b > 0.12) & (b >= a) & (b >= c); out.append((b[m] / np.maximum(a[m] + b[m] + c[m], 1e-4)))
    v = np.concatenate(out); return {'edges': int(v.size), 'step_concentration': float(v.mean()) if v.size else None, 'hard_frac': float((v > 0.9).mean()) if v.size else None}
res = {}
for p in sorted(glob.glob(os.path.join(D, 'aux_*.png'))):
    name = os.path.basename(p)[4:-4]; ip = os.path.join(D, name + '.png')
    if not os.path.exists(ip): continue
    img, aux = load(ip), load(p); r = t_metrics(img, aux); r['S5_edge'] = edge_metric(img)
    npp = os.path.join(D, 'np_' + name + '.png')
    if os.path.exists(npp): r['T12_nopost'] = {k: v for k, v in t_metrics(load(npp), aux).items() if k[:2] in ('T3', 'T4', 'T5', 'T6', 'T8') or k == 'T13_flat_faces' or k == 'S2_max_flat_region'}
    na = os.path.join(D, 'noaa_' + name + '.png')
    if os.path.exists(na): r['S5_edge_noAA'] = edge_metric(load(na))
    res[name] = r
# §6.3-1：太陽の側と反対の側（基準の追走 01 と 振り返り 10。同じ場所で向きだけ違う）
def side(name):
    p = os.path.join(D, name + '.png'); 
    if not os.path.exists(p): return None
    a = load(p); m = a.mean((0, 1)); return {'lum': float(lum(a).mean()), 'R/B': float(m[0] / m[2]), 'rgb': [float(x) for x in m]}
res['_S1_sun_vs_opposite'] = {'toward_sun(01)': side('01_chase'), 'opposite(10)': side('10_reverse')}
if os.path.exists(os.path.join(D, '01_chase.png')):
    a = load(os.path.join(D, '01_chase.png')); w = a.shape[1]; l, r_ = a[:, :w // 2].mean((0, 1)), a[:, w // 2:].mean((0, 1)); res['_S1_left_right(01)'] = {'left_lum': float(lum(l)), 'right_lum': float(lum(r_)), 'left_R/B': float(l[0] / l[2]), 'right_R/B': float(r_[0] / r_[2])}
json.dump(res, open(os.path.join(D, 'metrics.json'), 'w'), indent=1, ensure_ascii=False)
def f(v, n=3): return '-' if v is None else (('%.' + str(n) + 'f') % v)
print('shot              T2空  T3暗%  暗1%彩  T4差° 陰彩  T5光側 T6支配 補色  T11白% S2最大面 T13 縁集中(AA無)')
for k, r in res.items():
    if k.startswith('_'): continue
    e = r['S5_edge']; e2 = r.get('S5_edge_noAA') or {}
    print('%-17s %s %s %s  %s %s  %s  %s %s  %s  %s  %d  %s(%s)' % (k, f(r['T2_sky_frac'], 2), f(r['T3_dark_frac'] * 100, 2), f(r['T3_dark1pct_sat'], 2), f(r['T4_hue_diff'], 0), f(r['T4_shade_sat'], 2), f(r['T5_hisat_in_light'], 2), f(r['T6_dominant_share'], 2), f(r['T6_complement_share'], 3), f(r['T11_bright_frac'] * 100, 2), f(r['S2_max_flat_region'], 3), r['T13_flat_faces'], f(e['step_concentration'], 2), f(e2.get('step_concentration'), 2)))
print(json.dumps({k: v for k, v in res.items() if k.startswith('_')}, ensure_ascii=False))
