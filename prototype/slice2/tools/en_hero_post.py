# EN（docs/133）：焼いた主人公（tools/en_bake_hero.js の RGBA）を、起動の一枚目の影絵にする。
#   python3 tools/en_hero_post.py <入力.png> <出力.webp> [高さpx]
#   体＝藍墨（docs/96 の影は冷・UI の藍墨 #18112e）に、元の明るさを薄く残す（髪の筋・合羽の折れが読める程度）。
#   縁＝光の側（左上＝西日の金 #ffd9a0）と、反対の側（右＝冷の極の水色 #8fe3ff）の 2 色（docs/96 §2.1「人物の輪郭が暖／冷の 2 色の縁で囲まれる」）。
#   刀身だけは鋼の白を残す（明るく細い所）。
import sys
from PIL import Image, ImageChops, ImageFilter
src, dst = sys.argv[1], sys.argv[2]
H = int(sys.argv[3]) if len(sys.argv) > 3 else 1100
INNER = float(sys.argv[4]) if len(sys.argv) > 4 else 0.45   # 内側の明暗の強さ（統括 2026-12-10：黒の塗りから少しだけ中身が見える程度）
im = Image.open(src).convert('RGBA')
im = im.crop(im.getbbox())
pad = 24
c = Image.new('RGBA', (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0)); c.paste(im, (pad, pad)); im = c
r, g, b, a = im.split()
lum = Image.merge('RGB', (r, g, b)).convert('L')
def shift(m, dx, dy):
    return ImageChops.offset(m, dx, dy)
k = max(2, round(im.height / 420))   # 縁の太さ（px）
warm = ImageChops.subtract(a, shift(a, k * 2, k * 2)).filter(ImageFilter.GaussianBlur(k * 0.5))   # 左上の縁（光が左上から）
cool = ImageChops.subtract(a, shift(a, -k * 2, 0)).filter(ImageFilter.GaussianBlur(k * 0.5))      # 右の縁
warm = ImageChops.multiply(warm, a); cool = ImageChops.multiply(cool, a)
ink = (18, 12, 34)
W, C = (255, 217, 160), (143, 227, 255)
px_l, px_w, px_c, px_a = lum.load(), warm.load(), cool.load(), a.load()
px_o = im.load()
out = Image.new('RGBA', im.size)
po = out.load()
for y in range(im.height):
    for x in range(im.width):
        al = px_a[x, y]
        if al == 0:
            continue
        L = px_l[x, y] / 255.0
        d = INNER * (L ** 0.8) + (0.5 * max(0.0, L - 0.82) / 0.18 if L > 0.82 else 0.0)   # 内側の淡い明暗（合羽の折れ・髪の房・横顔の線）＋刀身などの白
        col = [ink[i] + (235 - ink[i]) * d for i in range(3)]
        o = px_o[x, y]; col = [col[i] * 0.86 + (ink[i] + o[i] * 0.42) * 0.14 for i in range(3)]
        w, cc = px_w[x, y] / 255.0, px_c[x, y] / 255.0
        col = [col[i] * (1 - w) + W[i] * w for i in range(3)]
        col = [col[i] * (1 - cc * 0.85) + C[i] * cc * 0.85 for i in range(3)]
        po[x, y] = (int(col[0]), int(col[1]), int(col[2]), al)
if out.height != H:
    out = out.resize((round(out.width * H / out.height), H), Image.LANCZOS)
out.save(dst, 'WEBP', quality=82, method=6)
print(dst, out.size)
