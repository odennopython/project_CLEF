# dousa.cjs の画を一枚に並べる：python3 dousa_narabe.py 置き場 出力.jpg 名,名… [大きさ] [列] [始め:終わり:飛び]
import sys; from PIL import Image, ImageDraw
h, o, ks = sys.argv[1], sys.argv[2], sys.argv[3].split(','); q = int(sys.argv[4]) if len(sys.argv) > 4 else 170; c = int(sys.argv[5]) if len(sys.argv) > 5 else 24; sl = slice(*map(int, sys.argv[6].split(':'))) if len(sys.argv) > 6 else slice(0, 24); I = list(range(24))[sl]; r = -(-len(I) // c); W = Image.new('RGB', (q * c, q * r * len(ks)))
for j, k in enumerate(ks):
    for i, n in enumerate(I): W.paste(Image.open(f'{h}/{k}_{n:02d}.jpg').resize((q, q), Image.LANCZOS), (i % c * q, (j * r + i // c) * q))
    ImageDraw.Draw(W).text((4, j * r * q + 3), k, fill=(255, 235, 90))
W.save(o, quality=88)
