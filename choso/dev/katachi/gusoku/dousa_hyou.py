# 全部の具足の一覧（8 コマずつ）：python3 dousa_hyou.py 置き場 出力の頭 [一枚の組数] [大きさ] [名,名…]
import sys, os; from PIL import Image, ImageDraw; from yomi import SOROI
h, o = sys.argv[1:3]; m = int(sys.argv[3]) if len(sys.argv) > 3 else 13; q = int(sys.argv[4]) if len(sys.argv) > 4 else 190; L = sys.argv[5].split(',') if len(sys.argv) > 5 else ['moto'] + SOROI; F = [2, 5, 8, 12, 14, 16, 19, 22]
for t in range(0, len(L), m):
    K = L[t:t + m]; W = Image.new('RGB', (q * len(F), q * len(K)))
    for j, k in enumerate(K):
        for i, n in enumerate(F): W.paste(Image.open(f'{h}/{k}_{n:02d}.jpg').resize((q, q), Image.LANCZOS), (i * q, j * q))
        ImageDraw.Draw(W).text((4, j * q + 3), k, fill=(255, 235, 90))
    W.save(f'{o}{t // m + 1}.jpg', quality=85)
