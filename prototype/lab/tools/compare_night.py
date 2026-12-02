# 夕方｜雨の夜（?theme=night）の並べ絵と、夜の簡単な測り。 python3 tools/compare_night.py shots
#   compare_night_all.png       ：10枚の 夕方｜夜（640×360 ずつ）
#   compare_night_<name>.jpg    ：寄りで見たい4枚の 夕方｜夜（等倍）
#   night_metrics.txt / .json   ：黒を置かない（T3）・陰の彩度と色相・鮮やかさは明るい側か（T5 の夜の近似）・白飛び（T11）
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
OUT = sys.argv[1]
try: FONT = ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', 22)
except Exception: FONT = ImageFont.load_default()
NAMES = ['01_chase', '02_low_backlight', '03_tele', '04_ultrawide_sky', '05_close', '06_crossing', '07_wires_up', '08_side', '09_road_puddle', '10_reverse']
def lab(d, x, y, t): d.rectangle([x, y, x + 12 + int(d.textlength(t, font=FONT)), y + 30], fill=(0, 0, 0)); d.text((x + 6, y + 4), t, fill=(255, 255, 255), font=FONT)
tw, th = 640, 360; sh = Image.new('RGB', (tw * 2, th * len(NAMES)), (12, 12, 20)); d = ImageDraw.Draw(sh)
for i, n in enumerate(NAMES):
    for j, (src, t) in enumerate([(os.path.join(OUT, n + '.png'), '夕方 ' + n), (os.path.join(OUT, 'night_' + n + '.png'), '雨の夜 ' + n)]):
        if os.path.exists(src): sh.paste(Image.open(src).convert('RGB').resize((tw, th), Image.LANCZOS), (j * tw, i * th)); lab(d, j * tw, i * th, t)
sh.save(os.path.join(OUT, 'compare_night_all.png')); print('wrote compare_night_all.png')
for n in ['01_chase', '02_low_backlight', '06_crossing', '09_road_puddle']:
    a, b = os.path.join(OUT, n + '.png'), os.path.join(OUT, 'night_' + n + '.png')
    if not (os.path.exists(a) and os.path.exists(b)): continue
    A, B = Image.open(a).convert('RGB'), Image.open(b).convert('RGB'); im = Image.new('RGB', (A.width * 2, A.height)); im.paste(A, (0, 0)); im.paste(B, (A.width, 0)); dd = ImageDraw.Draw(im); lab(dd, 0, 0, '夕方'); lab(dd, A.width, 0, '雨の夜')
    im.save(os.path.join(OUT, 'compare_night_' + n + '.jpg'), quality=90); print('wrote compare_night_' + n + '.jpg')

def hsv(a):
    mx = a.max(-1); mn = a.min(-1); dd = mx - mn; s = np.where(mx > 1e-5, dd / np.maximum(mx, 1e-5), 0)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = dd > 1e-5; h = np.zeros_like(mx)
    h = np.where(m & (mx == r), ((g - b) / np.maximum(dd, 1e-5)) % 6, h); h = np.where(m & (mx == g), (b - r) / np.maximum(dd, 1e-5) + 2, h); h = np.where(m & (mx == b), (r - g) / np.maximum(dd, 1e-5) + 4, h)
    return h * 60 % 360, s, mx
res = {}; lines = ['name  T3_<5%  T3_dark1%_sat  shade_lum  shade_sat  shade_hue  T5n_vivid_bright  T11_white%  mean_lum']
for n in NAMES:
    p = os.path.join(OUT, 'night_' + n + '.png')
    if not os.path.exists(p): continue
    a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32) / 255.0; L = a @ np.array([0.2126, 0.7152, 0.0722], np.float32); H, S, V = hsv(a)
    k = max(1, int(L.size * 0.01)); idx = np.argsort(L.ravel())[:k]
    shade = L < np.percentile(L, 40)   # 陰＝暗い側の4割
    ang = np.deg2rad(H[shade]); w = S[shade]; hue = float(np.rad2deg(np.arctan2((np.sin(ang) * w).sum(), (np.cos(ang) * w).sum())) % 360)
    vivid = (S > 0.55) & (V > 0.25)   # 鮮やかな画素：そのうち明るい（輝度 0.35 以上＝発光・灯りに照らされた側）の割合。夜の T5 の近似（日向の判定が無いため）
    r = {'T3_dark_frac': float((L < 0.05).mean()), 'T3_dark1pct_sat': float(S.ravel()[idx].mean()), 'shade_lum': float(L[shade].mean()), 'shade_sat': float(S[shade].mean()), 'shade_hue': hue,
         'T5n': float(((L > 0.35) & vivid).sum() / max(1, vivid.sum())), 'vivid_frac': float(vivid.mean()), 'T11_white': float((L > 0.95).mean() * 100), 'mean_lum': float(L.mean())}
    res[n] = r; lines.append(f"{n:18s} {r['T3_dark_frac']:.3f}  {r['T3_dark1pct_sat']:.2f}  {r['shade_lum']:.3f}  {r['shade_sat']:.2f}  {r['shade_hue']:.0f}  {r['T5n']:.2f} (鮮やか {r['vivid_frac']*100:.1f}%)  {r['T11_white']:.2f}  {r['mean_lum']:.3f}")
open(os.path.join(OUT, 'night_metrics.txt'), 'w').write('\n'.join(lines) + '\n'); json.dump(res, open(os.path.join(OUT, 'night_metrics.json'), 'w'), indent=1); print('\n'.join(lines))
