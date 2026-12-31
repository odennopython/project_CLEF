#!/usr/bin/env python3
"""網を結ぶ妻 ami の衣の色：赤茶が肌に近く、倒れた時に裸の背に見えかけた。衣の面だけ（骨と高さで選ぶ）を藍ねずへ。肌・前掛け・髪・網は触らない。形は変えない
使い方：iro_ami.py <組み立てた形の assets/chars（ami.bin と元の絵）> <出す assets/chars>（どちらも h/ を含む）"""
import sys, os, json, numpy as np
from PIL import Image, ImageFilter, ImageDraw
S, O = sys.argv[1:3]; os.makedirs(O + '/h', exist_ok=True); j = json.load(open(S + '/ami.json')); b = open(S + '/ami.bin', 'rb').read(); v = j['verts']; assert j['fmt'] == 2
P = np.array(j['lo']) + np.frombuffer(b, np.uint16, v * 4).reshape(v, 4)[:, :3] / 65535 * np.array(j['sz']); U = np.frombuffer(b, np.uint16, v * 2, v * 8).reshape(v, 2) / 65535; si = np.frombuffer(b, np.uint8, v * 4, v * 16).reshape(v, 4); sw = np.frombuffer(b, np.uint8, v * 4, v * 20).reshape(v, 4); I = np.frombuffer(b, np.uint16, j['index'], v * 24).reshape(-1, 3).astype(int)
e = min(p[0] for p in j['parts'].values()) // 3; I = I[:e]; B = np.array(j['bones']); hone = B[si[np.arange(v), sw.argmax(1)]]; y = P[I, 1].mean(1); h = hone[I[:, 0]]; ude = np.isin(h, ['armL', 'armR']); koromo = np.isin(h, ['hips', 'spine', 'chest', 'clavL', 'clavR', 'thighL', 'thighR', 'shinL', 'shinR']) & (y > .215) & (y < 1.55) | ude & (y > 1.315)
# 肌は、手か足先まで繋がっている塊。衣の面から除く
_, w = np.unique(np.round(P, 4), axis=0, return_inverse=True); T = w.ravel()[I]; oya = np.arange(T.max() + 1)
while True:
    m = oya[T].min(1); o2 = oya.copy(); [np.minimum.at(o2, T[:, k], m) for k in range(3)]; o2 = o2[o2]
    if (o2 == oya).all(): break
    oya = o2
kt = oya[T[:, 0]]; hada = np.unique(kt[np.isin(h, ['handL', 'handR', 'toeL', 'toeR', 'footL', 'footR'])]); print('塊', len(np.unique(kt)), '肌', len(hada), '衣の面', koromo.sum(), end=' → '); koromo &= ~np.isin(kt, hada); print(koromo.sum())
im = Image.new('L', (2048, 2048), 0); d = ImageDraw.Draw(im)
for t in I[koromo]: d.polygon([(U[k, 0] * 2048, (1 - U[k, 1]) * 2048) for k in t], fill=255, outline=255)
for f, q in (('', 88), ('h/', 84)):
    im0 = Image.open(f'{S}/{f}ami_color.webp').convert('RGB'); a = np.asarray(im0, np.float32); m = np.asarray(im.resize(im0.size, Image.LANCZOS).filter(ImageFilter.MaxFilter(3)), np.float32) / 255; l = a @ [.30, .59, .11]
    aka = np.clip((a[..., 0] - a[..., 2] - 4) / 8, 0, 1) * np.clip((150 - l) / 14, 0, 1); M = np.asarray(Image.fromarray((m * aka * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)), np.float32)[..., None] / 255
    c = l[..., None] * np.array([.70, .82, .98]) * .88; Image.fromarray(np.clip(a * (1 - M) + c * M + .5, 0, 255).astype(np.uint8)).save(f'{O}/{f}ami_color.webp', quality=q, method=6); print(f, round(float(M.mean()), 3))
