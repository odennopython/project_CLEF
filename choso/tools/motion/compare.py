"""前（今の本番）と新しい動きを、同じ操作で並べた一覧：python compare.py 場面… → build/motion/前後_場面.png（横・前・本番の斜め後ろ、24コマ）"""
import sys, subprocess, json, os; import sheet; from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); O = H + '/../../build/motion'; T = os.environ.get('TMPDIR', '/tmp/claude-0/s/678062605581/scratchpad/motion/d')
for n in sys.argv[1:]:
    ims = []
    for old in (1, 0): f = f'{T}/c{old}.json'; subprocess.run(['node', H + '/rig.mjs', n, f] + (['--old'] if old else []), check=True); D = json.load(open(f)); D['title'] = n + (' : BEFORE' if old else ' : NEW'); ims.append(sheet.draw(D, ['side', 'front', 'cam'], 190, 24))
    I = Image.new('RGB', (max(i.width for i in ims), sum(i.height for i in ims) + 8), (200, 60, 40)); I.paste(ims[0], (0, 0)); I.paste(ims[1], (0, ims[0].height + 8)); I.save(f'{O}/compare_{n}.png'); print(n, I.size)
