# te/tsukiawase.js を二つの形で回した後に：python3 tsukiawase.py 元の形.out 新しい形.out 並べた画.png
# 顔ぶれの違い（三角の差の大きい順）と、画の違う画素の割合を出す。回した順が同じ物どうしを比べる
import json, base64, io, sys
from PIL import Image, ImageChops
A, B, O = sys.argv[1:4]
yomu = lambda d, n: json.loads(json.loads(open(f'{d}/{n}.jsonl').readline())[1])
ga = lambda d: [Image.open(io.BytesIO(base64.b64decode(json.loads(l)[1].split(',')[1]))).convert('RGB') for l in open(f'{d}/zen.jsonl')]
GA, GB = ga(A), ga(B)
for n in range(min(len(GA), len(GB))):
    a, b = yomu(A, n), yomu(B, n)
    print('==', n)
    for k in a:
        if k != 'K' and a[k] != b.get(k): print('  違う', k, a[k], '／', b.get(k))
    K, L = a['K'], b['K']
    for k in sorted(set(K) | set(L), key=lambda k: -abs(K.get(k, [0] * 3)[2] - L.get(k, [0] * 3)[2]))[:25]:
        if K.get(k) != L.get(k): print('  元', K.get(k), ' 新', L.get(k), k[:110])
    h = ImageChops.difference(GA[n], GB[n]).convert('L').histogram()
    s = sum(h); print('  画：差 8 より上', f'{sum(h[9:]) / s:.2%}', '　差 32 より上', f'{sum(h[33:]) / s:.2%}')
w, h = GA[0].size
W = Image.new('RGB', (w * 2, h * len(GA)))
for j, G in enumerate((GA, GB)):
    for i, g in enumerate(G): W.paste(g, (w * j, h * i))
W.save(O)
