#!/usr/bin/env python3
# i18n_sheet.py（LC、docs/174）：i18n_tour.js の画を名前つきで並べる。python3 tools/i18n_sheet.py <出力のフォルダ> <画…>
import sys, os
from PIL import Image, ImageDraw
out, files = sys.argv[1], [f for f in sys.argv[2:] if os.path.exists(f)]
if not files: sys.exit(0)
W, H, C = 260, 563, 6   # 390×844 の 2/3
rows = (len(files) + C - 1) // C
sheet = Image.new('RGB', (C * W, rows * (H + 22)), (20, 20, 24)); d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((W, H)); x, y = (i % C) * W, (i // C) * (H + 22)
    sheet.paste(im, (x, y + 22)); d.text((x + 6, y + 5), os.path.splitext(os.path.basename(f))[0], fill=(230, 230, 230))
sheet.save(os.path.join(out, 'sheet.jpg'), quality=82); print(os.path.join(out, 'sheet.jpg'))
