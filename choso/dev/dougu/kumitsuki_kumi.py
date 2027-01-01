#!/usr/bin/env python3
"""te/kumitsuki_e.js の画を、一技一段（横三つ・斜め三つ）に並べる。使い方：kumitsuki_kumi.py 画の所 出力.jpg 種_技,…"""
import sys, os
from PIL import Image, ImageDraw
D, O, K = sys.argv[1:4]; K = [k for k in K.split(',') if os.path.exists(f'{D}/{k}_0.png')]; w, h = 300, 290; S = Image.new('RGB', (6 * w, len(K) * (h + 4)))
for r, k in enumerate(K):
    for x, j in enumerate([0, 2, 4, 1, 3, 5]):
        m = Image.open(f'{D}/{k}_{j}.png').convert('RGB'); W, H = m.size; c = int(H * 1.0); S.paste(m.crop(((W - c) // 2, 0, (W + c) // 2, H)).resize((w, w)).crop((0, 5, w, 5 + h)), (x * w, r * (h + 4)))
    ImageDraw.Draw(S).text((6, r * (h + 4) + 4), k, fill=(255, 60, 60))
S.save(O, quality=88)
