# 画素の比べ（docs/137 §8.5）：python3 tools/pixel_cmp.py <A の場所> <B の場所> [stages=12345]
#   s<n>.png どうしの差の画素数・最大の差・差のある枠を出す。0 なら同じ絵。
import sys
from PIL import Image, ImageChops
a, b = sys.argv[1], sys.argv[2]; st = sys.argv[3] if len(sys.argv) > 3 else '12345'
for n in st:
    x = Image.open(f'{a}/s{n}.png').convert('RGB'); y = Image.open(f'{b}/s{n}.png').convert('RGB')
    d = ImageChops.difference(x, y); px = sum(1 for p in d.getdata() if p != (0, 0, 0))
    print(n, 'diffpx', px, 'max', max(max(p) for p in d.getdata()), 'box', d.getbbox())
