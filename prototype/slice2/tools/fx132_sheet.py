# 前後の並べ絵（docs/132）：python3 tools/fx132_sheet.py <前の dir> <新の dir> <出力.jpg> [場面,場面]  各場面で 前（上）・新（下）の 4 コマを並べる。1 枚 1600px 以内
import sys, json, os
from PIL import Image, ImageDraw
A, B, OUT = sys.argv[1:4]; ks = (sys.argv[4] if len(sys.argv) > 4 else 'parry,eswing,cut,kill').split(',')
crop = os.environ.get('CROP')  # x0,y0,x1,y1（390×844 の座標）
FA, FB = json.load(open(A + '/frames.json'))['frames'], json.load(open(B + '/frames.json'))['frames']
w = int(os.environ.get('W', 190)); rows = []
for k in ks:
    for lab, F in (('前', FA), ('新', FB)): rows.append((k, lab, F.get(k, [])))
def load(f):
    im = Image.open(f).convert('RGB'); s = im.width / 390
    if crop: x0, y0, x1, y1 = [int(float(v) * s) for v in crop.split(',')]; im = im.crop((x0, y0, x1, y1))
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
ims = [[load(f['f']) for f in r[2]] for r in rows]; h = max(i.height for r in ims for i in r)
sh = Image.new('RGB', (4 * (w + 4) + 30, len(rows) * (h + 4)), (20, 16, 40)); d = ImageDraw.Draw(sh)
for j, (r, row) in enumerate(zip(rows, ims)):
    for i, im in enumerate(row): sh.paste(im, (30 + i * (w + 4), j * (h + 4)))
    d.text((2, j * (h + 4) + 4), ('old' if r[1] == '前' else 'NEW'), fill=(255, 220, 120) if r[1] == '新' else (180, 180, 200))
    d.text((2, j * (h + 4) + 18), r[0][:6], fill=(200, 200, 220))
if sh.width > 1600 or sh.height > 1600:
    k = min(1600 / sh.width, 1600 / sh.height); sh = sh.resize((round(sh.width * k), round(sh.height * k)), Image.LANCZOS)
sh.save(OUT, quality=88); print(OUT, sh.size)
