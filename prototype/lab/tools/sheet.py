# 並べ絵を作る： 基準の絵10枚の一覧／密度の案の比較／旧 ride との比較
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
W, OUT = sys.argv[1], sys.argv[2]
try: FONT = ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', 22)
except Exception: FONT = ImageFont.load_default()
def tile(items, cols, tw, path):
    ims = [(Image.open(p).convert('RGB'), lab) for p, lab in items if os.path.exists(p)]
    if not ims: return
    th = int(tw * ims[0][0].height / ims[0][0].width); rows = (len(ims) + cols - 1) // cols; sheet = Image.new('RGB', (cols * tw, rows * th), (12, 12, 20)); d = ImageDraw.Draw(sheet)
    for i, (im, lab) in enumerate(ims):
        x, y = (i % cols) * tw, (i // cols) * th; sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, y)); d.rectangle([x, y, x + 12 + int(d.textlength(lab, font=FONT)), y + 30], fill=(0, 0, 0)); d.text((x + 6, y + 4), lab, fill=(255, 255, 255), font=FONT)
    sheet.save(path); print('wrote', path)
names = sorted(os.path.basename(p)[:-4] for p in glob.glob(os.path.join(OUT, '[01][0-9]_*.png')))
tile([(os.path.join(OUT, n + '.png'), n) for n in names], 2, 960, os.path.join(OUT, 'sheet_reference.png'))
labs = [('flat', '0 箱だけ'), ('A', 'A 描いた質感'), ('B', 'B glTF(bpy)'), ('C', 'C 遠景の板だけ'), ('ABC', 'A+B+C')]
for shot in ['01_chase', '03_tele', '05_close', '08_side']:
    tile([(os.path.join(W, 'dens', t + '_' + shot + '.png'), l) for t, l in labs], 3, 853, os.path.join(OUT, 'compare_density_' + shot + '.png'))
old = os.path.join(W, 'old')
tile([(os.path.join(old, 'old_chase_44.png'), '旧 ride（夕・追走）'), (os.path.join(OUT, '01_chase.png'), '絵の実験室 01'), (os.path.join(old, 'old_side_44.png'), '旧 ride（夕・側面）'), (os.path.join(OUT, '08_side.png'), '絵の実験室 08')], 2, 1280, os.path.join(OUT, 'compare_old_ride.png'))
tile([(os.path.join(W, 'm', 'np_' + n + '.png'), 'フィルター落とし ' + n) for n in names[:4]] + [(os.path.join(OUT, n + '.png'), n) for n in names[:4]], 4, 640, os.path.join(OUT, 'compare_nopost.png'))
