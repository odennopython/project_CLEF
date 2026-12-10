# P3（docs/129 §8）：撮った画と、見えている文字（TXT=1 の .txt.json）から、字ごとの明るさの比を測る。
#   python3 tools/p3_contrast.py <印> [置き場…]   例：python3 tools/p3_contrast.py p3a off125 k2 forge123
#   字の箱の中で、明るい側の 3%（字）と真ん中（地）の相対輝度から WCAG 2.x の比を出す。明るい字・暗い地と、暗い字・明るい地の両方を見る近似。重なった層の下の字（幕の後ろのホームなど）も数えてしまう。
#   出す物：4.5 未満の字（大きい字＝24px 以上は 3.0 未満）と、13px 未満の字。最後に画面ごとの数。
import sys, os, json, glob
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(HERE, '..', 'shots')
tag = sys.argv[1] if len(sys.argv) > 1 else 'p3a'; dirs = sys.argv[2:] or ['off125', 'k2', 'forge123']
def lum(v):
    c = [x / 255 for x in v[:3]]; c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
bad_all = 0
for d in dirs:
    for js in sorted(glob.glob(os.path.join(SH, d, f'{tag}_*.txt.json'))):
        base = js[:-9]; img = next((base + e for e in ('.jpg', '.png') if os.path.exists(base + e)), None)
        if not img: continue
        im = Image.open(img).convert('RGB'); k = 2   # 撮る倍率（deviceScaleFactor 2）
        bad = []
        for t in json.load(open(js)):
            if t.get('out') or t['o'] < 0.05: continue
            n = len(t['t']); w = max(6, n * t['h'] * 0.9); x0, y0 = t['x'] * k, t['y'] * k; box = (int(x0), int(y0), int(min(im.width, x0 + w * k)), int(min(im.height, y0 + t['h'] * 1.3 * k)))
            if box[2] - box[0] < 4 or box[3] - box[1] < 4 or box[1] >= im.height: continue
            px = sorted(lum(p) for p in im.crop(box).getdata())
            hi, mid, lo = px[int(len(px) * 0.97)], px[len(px) // 2], px[int(len(px) * 0.03)]
            cr = max((hi + 0.05) / (mid + 0.05), (mid + 0.05) / (lo + 0.05))   # 明るい字・暗い地と、暗い字・明るい地（金のボタン）の両方
            need = 3.0 if t['h'] >= 24 else 4.5
            if cr < need or t['h'] < 13: bad.append((round(cr, 1), t['h'], t['t'][:24]))
        if bad:
            bad_all += len(bad); print(f'## {os.path.basename(base)}  {len(bad)}')
            for b in bad: print('  ', b)
print('total', bad_all)
