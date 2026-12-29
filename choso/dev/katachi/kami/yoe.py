# 具足の絵：gu.cjs で撮った png を webp（330x300）へ。python3 yoe.py <png の置き場>
import sys, os, glob
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../shisan/assets/kami/i/'); L = sorted(glob.glob(sys.argv[1] + '/tk_y_*.png')); I = [Image.open(f).convert('RGBA') for f in L]; s = Image.new('RGB', (330 * 6, 380), (48, 48, 54))
for i, (f, m) in enumerate(zip(L, I)): m.save(D + os.path.basename(f)[:-4] + '.webp', quality=88, method=6); s.paste(m, (330 * i, 0), m); q = m.resize((66, 60), Image.LANCZOS); s.paste(q, (330 * i + 130, 310), q)
s.save(sys.argv[1] + '/yoe.png')
