#!/usr/bin/env python3
"""te/kosei_ga.js の画を、一種に二段（上 前、下 後）×六枚に並べる。使い方：kosei_kumi.py 画の所 出力.jpg 種,種…"""
import sys, os
from PIL import Image
D, O, K = sys.argv[1:4]; K = [k for k in K.split(',') if os.path.exists(f'{D}/{k}_ato_0.png')]; w, h = 330, 215; S = Image.new('RGB', (6 * w, len(K) * (2 * h + 8)))
for r, k in enumerate(K):
    for y, n in enumerate(('mae', 'ato')):
        for j in range(6):
            p = f'{D}/{k}_{n}_{j}.png'
            if os.path.exists(p): S.paste(Image.open(p).convert('RGB').crop((182, 50, 662, 363)).resize((w, h), 1), (j * w, r * (2 * h + 8) + y * h))
S.save(O, quality=86)
