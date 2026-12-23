"""主人公の絵を半分の大きさにした写し：game/assets/chars/h/<名>_color・orm・normal.webp（1024²）。始める前はこちらで出し、題名の後に本物へ替える（char.js の loadChar(n, 1)・charFull）。
使い方：python3 tools/half_chars.py <game> [出力の game]。元より新しい写しは飛ばす"""
import os, sys
from PIL import Image
S = sys.argv[1] + '/assets/chars/'; D = (sys.argv[2] if len(sys.argv) > 2 else sys.argv[1]) + '/assets/chars/h/'; os.makedirs(D, exist_ok=True)
for n in ('player',):
    for k, q in (('color', 82), ('orm', 82), ('normal', 86)):
        f, o = S + f'{n}_{k}.webp', D + f'{n}_{k}.webp'
        if os.path.exists(o) and os.path.getmtime(o) >= os.path.getmtime(f): continue
        im = Image.open(f); im.resize((im.width // 2, im.height // 2), Image.BOX).save(o, 'WEBP', quality=q, method=6, exact=True); print('作った', o, os.path.getsize(o) // 1000, 'KB')
