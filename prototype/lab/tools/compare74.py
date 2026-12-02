# docs/74 の前後の並べ絵。 python3 tools/compare74.py <前の基準の絵のフォルダ> shots
#   compare_74_all.png      ：10枚の 前｜後（640×360 ずつ）
#   compare_74_<name>.jpg   ：寄りで見たい4枚の 前｜後（等倍 1280×720 ずつ）
#   compare_74_nagi.jpg     ：棒の代役（後）｜ナギ（?nagi）、ナギの寄り2枚
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
B, OUT = sys.argv[1], sys.argv[2]
try: FONT = ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', 22)
except Exception: FONT = ImageFont.load_default()
def lab(d, x, y, t): d.rectangle([x, y, x + 12 + int(d.textlength(t, font=FONT)), y + 30], fill=(0, 0, 0)); d.text((x + 6, y + 4), t, fill=(255, 255, 255), font=FONT)
names = sorted(os.path.basename(p)[:-4] for p in glob.glob(os.path.join(OUT, '[01][0-9]_*.png')))
tw, th = 640, 360; sh = Image.new('RGB', (tw * 2, th * len(names)), (12, 12, 20)); d = ImageDraw.Draw(sh)
for i, n in enumerate(names):
    for j, (src, t) in enumerate([(os.path.join(B, n + '.png'), '前 ' + n), (os.path.join(OUT, n + '.png'), '後 ' + n)]):
        if os.path.exists(src): sh.paste(Image.open(src).convert('RGB').resize((tw, th), Image.LANCZOS), (j * tw, i * th)); lab(d, j * tw, i * th, t)
sh.save(os.path.join(OUT, 'compare_74_all.png')); print('wrote compare_74_all.png')
for n in ['01_chase', '05_close', '07_wires_up', '09_road_puddle']:
    a, b = os.path.join(B, n + '.png'), os.path.join(OUT, n + '.png')
    if not (os.path.exists(a) and os.path.exists(b)): continue
    A, Bb = Image.open(a).convert('RGB'), Image.open(b).convert('RGB'); im = Image.new('RGB', (A.width * 2, A.height)); im.paste(A, (0, 0)); im.paste(Bb, (A.width, 0)); dd = ImageDraw.Draw(im); lab(dd, 0, 0, '前 ' + n); lab(dd, A.width, 0, '後 ' + n)
    im.save(os.path.join(OUT, 'compare_74_' + n + '.jpg'), quality=90); print('wrote compare_74_' + n + '.jpg')
items = [(os.path.join(B, '01_chase.png'), '前：棒の代役'), (os.path.join(OUT, 'nagi_01_chase.png'), '後：ナギ（?nagi）'), (os.path.join(OUT, 'nagi_11_nagi_back.png'), 'ナギ 追走の寄り'), (os.path.join(OUT, 'nagi_12_nagi_face.png'), 'ナギ 顔（画面の約1/3）')]
items = [(p, t) for p, t in items if os.path.exists(p)]
if items:
    im = Image.new('RGB', (1280 * 2, 720 * ((len(items) + 1) // 2))); dd = ImageDraw.Draw(im)
    for i, (p, t) in enumerate(items): x, y = (i % 2) * 1280, (i // 2) * 720; im.paste(Image.open(p).convert('RGB').resize((1280, 720), Image.LANCZOS), (x, y)); lab(dd, x, y, t)
    im.save(os.path.join(OUT, 'compare_74_nagi.jpg'), quality=90); print('wrote compare_74_nagi.jpg')
