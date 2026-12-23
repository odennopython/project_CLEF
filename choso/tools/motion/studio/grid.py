"""連続コマの一覧：python grid.py 出力.jpg 列数 コマの幅 場面:視点[:始め-終わり] …  （$W/d/場面.json、または 場面@版 で d_版/場面.json）"""
import sys, json, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import film; from PIL import Image, ImageDraw
W = os.environ.get('MW', '/tmp/claude-0/s/678062605581/scratchpad/motion'); out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); rows = []
for a in sys.argv[4:]:
    a, lb = (a.split('=') + [None])[:2]  # 末尾の =名 は、版を伏せて見せる時の札
    p = a.split(':'); n, v = p[0], p[1]; b = n.split('@'); D = json.load(open(f"{W}/d{'_' + b[1] if len(b) > 1 else ''}/{b[0]}.json")); S = 640 if v == 'play' else 480; I = film.film(D, v, S, S * 9 // 16 if v == 'play' else 480); T = [f['t'] for f in D['frames'][::2]]; t0 = T[0]; i0, i1 = (map(int, p[2].split('-')) if len(p) > 2 else (0, len(I))); I, T = I[i0:i1], T[i0:i1]
    I = [im.crop((195, 95, 445, 345)) if v == 'play' else im.crop((20, 0, 460, 440)) for im in I]
    for k in range(0, len(I), cols):
        R = Image.new('RGB', (cols * w, w)); d = ImageDraw.Draw(R)
        for j, im in enumerate(I[k:k + cols]): R.paste(im.resize((w, w), Image.LANCZOS), (j * w, 0)); d.text((j * w + 3, 2), f'{T[k + j] - t0:.2f}' + (f' {lb or a}' if k + j == 0 else ''), fill=(20, 20, 20))
        rows.append(R)
O = Image.new('RGB', (cols * w, w * len(rows))); [O.paste(r, (0, w * i)) for i, r in enumerate(rows)]; O.save(out, quality=90); print(O.size)
