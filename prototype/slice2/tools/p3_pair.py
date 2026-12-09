# P3（docs/129）：前（p3b_）と後（p3a_）を横に並べた画を作る。python3 tools/p3_pair.py <名> [<名>…]  名＝off125/dojo_list のように「置き場/場面」
#   出力は shots/p3/pair_<場面>.jpg（高さ 800px、幅 1600px 以内）。左が前、右が後。上に小さく「前」「後」
import sys, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(HERE, '..', 'shots'); OUT = os.path.join(SH, 'p3'); os.makedirs(OUT, exist_ok=True)
def find(d, tag, n):
    for ext in ('.jpg', '.png'):
        p = os.path.join(SH, d, f'{tag}_{n}{ext}')
        if os.path.exists(p): return p
    return None
H = 800
for arg in sys.argv[1:]:
    d, n = arg.split('/')
    a, b = find(d, 'p3b', n), find(d, 'p3a', n)
    if not a or not b: print('skip', arg, a, b); continue
    ims = [Image.open(x).convert('RGB') for x in (a, b)]
    ims = [im.resize((round(im.width * H / im.height), H)) for im in ims]
    W = sum(im.width for im in ims) + 24
    sheet = Image.new('RGB', (W, H + 28), (20, 16, 34)); dr = ImageDraw.Draw(sheet); x = 0
    for lab, im in zip(('before', 'after'), ims):
        sheet.paste(im, (x, 28)); dr.text((x + 8, 8), lab, fill=(230, 220, 200)); x += im.width + 24
    p = os.path.join(OUT, f'pair_{n}.jpg'); sheet.save(p, quality=86); print(p)
