# 撮った画を横に並べて 1 枚にする（目で見る用）。python3 tools/sheet.py out.png a.png b.png ...
import sys
from PIL import Image
out, files = sys.argv[1], sys.argv[2:]
ims = [Image.open(f).convert('RGB') for f in files]
h = 720; ims = [im.resize((round(im.width * h / im.height), h), Image.LANCZOS) for im in ims]
W = sum(im.width for im in ims) + 4 * (len(ims) - 1); sh = Image.new('RGB', (W, h), (20, 16, 40)); x = 0
for im in ims: sh.paste(im, (x, 0)); x += im.width + 4
sh.save(out)
