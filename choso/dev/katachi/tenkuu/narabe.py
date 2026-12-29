# 撮った画を一枚に並べる：narabe.py 出力 名 名 …
import sys; from PIL import Image
o, *N = sys.argv[1:]; I = [Image.open(f'/home/user/w/e/{n}.jpg') for n in N]; w, h = I[0].size; c = 2 if len(I) > 1 else 1; A = Image.new('RGB', (w * c, h * ((len(I) + c - 1) // c)))
for i, m in enumerate(I): A.paste(m.resize((w, h)), (i % c * w, i // c * h))
A.save(o, quality=88)
