# 撮った画を並べて 1 枚にする（目で見る用）。python3 tools/sheet.py out.png a.png b.png ...   COLS=5 で折り返す（高さは H、既定 720）
import sys, os
from PIL import Image
out, files = sys.argv[1], sys.argv[2:]
ims = [Image.open(f).convert('RGB') for f in files]
h = int(os.environ.get('H', 720)); cols = int(os.environ.get('COLS', len(ims)))
ims = [im.resize((round(im.width * h / im.height), h), Image.LANCZOS) for im in ims]
rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]
W = max(sum(im.width for im in r) + 4 * (len(r) - 1) for r in rows); sh = Image.new('RGB', (W, h * len(rows) + 4 * (len(rows) - 1)), (20, 16, 40))
for j, r in enumerate(rows):
    x = 0
    for im in r: sh.paste(im, (x, j * (h + 4))); x += im.width + 4
sh.save(out)
