# 質感の比べ用のコマの一覧（docs/121）。1 コマずつの png を、出来事のコマからの差（+0 など）の札を付けて並べる。
#   python3 tools/sk_sheet.py out.jpg <dir> <名> <出来事のコマ> <f0> <f1> [刻み]      1 つの版を並べる（COLS 既定 8、H 既定 420）
#   python3 tools/sk_sheet.py out.jpg <dirA>:<コマA> <dirB>:<コマB> <名> <d0> <d1> [刻み]   2 つの版を上下に（前＝上、後＝下）。d は出来事からの差
import sys, os, glob
from PIL import Image, ImageDraw
H = int(os.environ.get('H', 420)); COLS = int(os.environ.get('COLS', 8))
def load(d, name, f):
    p = os.path.join(d, '%s_%05d.png' % (name, f))
    return Image.open(p).convert('RGB') if os.path.exists(p) else None
def tile(im, label, col=(255, 255, 255)):
    if im is None: im = Image.new('RGB', (390, 844), (30, 30, 30))
    im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 8 + 7 * len(label), 15], fill=(0, 0, 0)); d.text((4, 2), label, fill=col); return im
def grid(tiles, cols):
    rows = [tiles[i:i + cols] for i in range(0, len(tiles), cols)]; w = max(sum(t.width + 3 for t in r) for r in rows)
    sh = Image.new('RGB', (w, (H + 3) * len(rows)), (20, 16, 40))
    for j, r in enumerate(rows):
        x = 0
        for t in r: sh.paste(t, (x, j * (H + 3))); x += t.width + 3
    return sh
a = sys.argv
if ':' in a[2] and not os.path.isdir(a[2]):
    (dA, fA), (dB, fB) = [(s.rsplit(':', 1)[0], int(s.rsplit(':', 1)[1])) for s in a[2:4]]; name, d0, d1 = a[4], int(a[5]), int(a[6]); st = int(a[7]) if len(a) > 7 else 1
    ds = list(range(d0, d1 + 1, st)); out = []
    for i in range(0, len(ds), COLS):
        part = ds[i:i + COLS]
        out.append(grid([tile(load(dA, name, fA + d), 'A %+d' % d, (255, 200, 120)) for d in part], COLS)); out.append(grid([tile(load(dB, name, fB + d), 'B %+d' % d, (140, 255, 170)) for d in part], COLS))
    w = max(o.width for o in out); sh = Image.new('RGB', (w, sum(o.height for o in out)), (20, 16, 40)); y = 0
    for o in out: sh.paste(o, (0, y)); y += o.height
else:
    d, name, ev, f0, f1 = a[2], a[3], int(a[4]), int(a[5]), int(a[6]); st = int(a[7]) if len(a) > 7 else 1
    sh = grid([tile(load(d, name, f), '%+d' % (f - ev)) for f in range(f0, f1 + 1, st)], COLS)
sh.save(a[1], quality=88)
