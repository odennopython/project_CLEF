"""影絵の見分け：python sil.py 出力.jpg 鍵.json [版]  立ち・歩き・小走り・走りを、遊ぶカメラの後ろから黒一色の連続16コマ（1/15秒おき、地面の線つき）で、順を伏せて並べる"""
import os, sys, json, random, numpy as np; os.environ['SIL'] = '1'; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import film; from PIL import Image, ImageDraw
W = os.environ.get('MW', '/tmp/claude-0/s/678062605581/scratchpad/motion'); out, key = sys.argv[1:3]; ver = '_' + sys.argv[3] if len(sys.argv) > 3 else ''; S = ['idle', 'walk', 'jog', 'run']; r = random.SystemRandom(); r.shuffle(S); w = 210; O = Image.new('RGB', (8 * w, 8 * w), 'white'); d = ImageDraw.Draw(O)
for i, n in enumerate(S):
    D = json.load(open(f'{W}/d{ver}/{n}.json')); F = D['frames']; K = max(1, 64 - len(F)); F = F[:64]; D['frames'] = F; I = film.film(D, 'play', 960, 540, 2)[::2][:16]
    for j, im in enumerate(I):
        x, y = j % 8 * w, (i * 2 + j // 8) * w; f = F[j * 4]; O.paste(im.crop((360, 180, 620, 440)).resize((w, w), Image.LANCZOS), (x, y)); c = film.CAMS[j * 2]; g = np.array([f['pos'][0], f['gy'], f['pos'][2]]); e = g - c[9:12]; py = c[14] - c[13 - 1] * (e @ c[3:6]) / -(e @ c[6:9]); yy = y + (py - 180) * w / 260; d.line([(x + 30, yy), (x + w - 30, yy)], fill=(150, 150, 150), width=2)
    d.text((4, i * 2 * w + 4), 'ABCD'[i], fill=(200, 0, 0)); d.line([(0, i * 2 * w), (8 * w, i * 2 * w)], fill=(90, 90, 90), width=2)
O.save(out, quality=92); json.dump({'ABCD'[i]: n for i, n in enumerate(S)}, open(key, 'w'))
