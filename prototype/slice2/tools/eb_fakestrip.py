# eb_fakestrip.py（docs/161 §14.6、担当 EB）：eb_fake.js（KEEP=1）が残した 0.00 秒のコマを、遊ぶ画面 1 枚のまま 390×844 点で本物・偽と並べる
#   python3 tools/eb_fakestrip.py out.jpg 名前:見出し 名前:見出し ...   （名前＝eb_fake.js の名前、コマ 0 を使う）
import sys
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 20)
out, items = sys.argv[1], [a.split(':', 1) for a in sys.argv[2:]]
ims = []
for n, lab in items:
    im = Image.open('shots/arms/_t_%s_0.png' % n).convert('RGB').resize((390, 844), Image.LANCZOS)
    o = Image.new('RGB', (390, 876), (20, 16, 40)); o.paste(im, (0, 32))
    ImageDraw.Draw(o).text((8, 4), lab, font=F, fill=(255, 230, 120) if '偽' in lab else (200, 230, 255)); ims.append(o)
sh = Image.new('RGB', (394 * len(ims) - 4, 876), (60, 60, 60))
for i, im in enumerate(ims): sh.paste(im, (394 * i, 0))
sh.save(out, quality=88); print(out, sh.size)
