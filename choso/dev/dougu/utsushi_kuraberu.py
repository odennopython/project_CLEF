# te/utsushi.js の出した画を比べる：python3 utsushi_kuraberu.py 前.txt 後.txt [出す画の頭]　平均の差・10 を越える画素の割合・一番
import re, sys, base64, io
import numpy as np
from PIL import Image
L = [[np.asarray(Image.open(io.BytesIO(base64.b64decode(m))).convert('RGB')).astype(int) for m in re.findall(r'data:image/png;base64,([A-Za-z0-9+/=]+)', open(f).read())] for f in sys.argv[1:3]]
for i, (a, b) in enumerate(zip(*L)):
    d = np.abs(a - b).max(2); print(f'{i}：平均 {d.mean():.3f}　10 越え {100 * (d > 10).mean():.2f}%　一番 {d.max()}　明るさ {a.mean():.1f}→{b.mean():.1f}')
    if len(sys.argv) > 3: Image.fromarray(np.vstack([a, b]).astype('uint8')).save(f'{sys.argv[3]}{i}.png')
