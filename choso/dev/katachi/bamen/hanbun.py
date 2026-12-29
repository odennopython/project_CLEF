"""dev/shisan/assets/tex の絵の、半分の写し（h/、512²）を作る：python3 hanbun.py"""
import glob, os
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../shisan/assets/tex'); os.makedirs(D + '/h', exist_ok=True)
for f in sorted(glob.glob(D + '/*_[cn].webp')): Image.open(f).resize((512, 512), Image.BOX).save(D + '/h/' + os.path.basename(f), quality=72 if f.endswith('_c.webp') else 80, method=6)
