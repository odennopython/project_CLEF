"""質感の絵を半分の大きさにした写しを作る：game/assets/tex/h/<名>_c.webp・_n.webp（512²）。始める前はこちらを読み、題名の後で本物に替える（engine.js の layerNeed）。
絵を足したり直したりしたら回す：python3 tools/half_tex.py（元より新しい写しは飛ばす）"""
import os, glob, sys
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/assets/tex'); os.makedirs(D + '/h', exist_ok=True); n = a = b = 0
for f in sorted(glob.glob(D + '/*_[cn].webp')):
    o = D + '/h/' + os.path.basename(f)
    if not os.path.exists(o) or os.path.getmtime(o) < os.path.getmtime(f):
        im = Image.open(f); im = im.resize((512, 512), Image.BOX); im.save(o, quality=72 if f.endswith('_c.webp') else 80, method=6, exact=True); n += 1
    a += os.path.getsize(f); b += os.path.getsize(o)
for o in glob.glob(D + '/h/*.webp'):
    if not os.path.exists(D + '/' + os.path.basename(o)): os.remove(o); print('元が無い写しを消した', os.path.basename(o))
print('作った', n, '枚。元 %.1fMB → 写し %.1fMB' % (a / 1e6, b / 1e6))
