#!/usr/bin/env python3
"""te/dan_ga.js の画を並べる：左から 前の段・後の段・違い（8 倍）。真ん中を切り出して 4 倍に。同じ物を二度撮った時の違い（揺れ）と比べて数も出す。使い方：dan_kurabe.py 画の所 出力.png 種,種…"""
import sys, numpy as np
from PIL import Image
D, O, K = sys.argv[1:4]; R = []
for k in K.split(','):
    for b in (1, 2, 3):
        try: q = [np.asarray(Image.open(f'{D}/{k}_{b}_{n}.png').convert('RGB')).astype(int) for n in ('mae0', 'mae', 'ato')]
        except OSError: continue
        h, w = q[0].shape[:2]; r = {1: 110, 2: 50, 3: 26}[b]; c = [a[h // 2 - r:h // 2 + r, w // 2 - r:w // 2 + r] for a in q]; y, s = (np.abs(c[i] - c[1]).max(2) for i in (0, 2)); print(k, b, f'揺れ 平均{y.mean():.2f} 越24 {(y > 24).sum()}　段 平均{s.mean():.2f} 越24 {(s > 24).sum()} / {s.size}')
        R.append(np.hstack([np.asarray(Image.fromarray(np.clip(a, 0, 255).astype('uint8')).resize((220, 220), 0)) for a in (c[1], c[2], np.abs(c[2] - c[1]) * 8)]))
n = 3; W = [np.hstack((R[i:i + n] + [np.zeros_like(R[0])] * n)[:n]) for i in range(0, len(R), n)]; Image.fromarray(np.vstack(W)).save(O)
