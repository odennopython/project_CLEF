"""体の絵の小さい写し。始める前・渡る時はこちらで出し、後で本物へ替える（char.js の loadChar(n, 1)・charFull、engine.js の texFull）。
  主人公：chars/h/shujin_*.webp と player_*.webp は半分（1024²。題名と手元で大きく映る）
  ほかの体（敵・人・獣・馬具。_color・_orm・_normal のそろう物すべて）：chars/h/<名>_*.webp は長い辺 512
  敵の持ち物：assets/foeprops_*.webp → chars/h/foeprops_*.webp も 512
縮め方は面の平均（GPU の縮小版と同じ計算）なので、離れて見る時は本物と同じ段の絵になる。元が 512 以下なら、そのまま写す（名は必ず揃う）
使い方：python3 tools/half_chars.py <game> [出力の game]。元より新しい写しは飛ばす"""
import os, sys, glob, shutil
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
G = sys.argv[1] + '/assets/'; O = (sys.argv[2] if len(sys.argv) > 2 else sys.argv[1]) + '/assets/'
Q = {'color': 82, 'orm': 82, 'normal': 86}
def one(a):
    f, o, w, h, q = a; im = Image.open(f)
    t = o + '.t' # 別名へ書いて入れ替える（実体を共有した写しを巻き込まない）
    if im.size == (w, h): shutil.copyfile(f, t)
    else: im.resize((w, h), Image.BOX).save(t, 'WEBP', quality=q, method=6, exact=True)
    os.replace(t, o)
    return os.path.getsize(o)
def main():
    L = []; n = 0
    for f in sorted(glob.glob(G + 'chars/*_color.webp')) + [G + 'foeprops_color.webp']:
        b = f[:-len('color.webp')]; d = O + 'chars/h/'; os.makedirs(d, exist_ok=True)
        for k, q in Q.items():
            s = b + k + '.webp'; W, H = Image.open(s).size; m = max(W, H); t = m // 2 if os.path.basename(b) in ('player_', 'shujin_') else min(512, m); o = d + os.path.basename(s); n += 1
            if os.path.exists(o) and os.path.getmtime(o) >= os.path.getmtime(s): continue
            L.append((s, o, W * t // m, H * t // m, q))
    with ProcessPoolExecutor(2) as e: S = list(e.map(one, L))
    D = glob.glob(O + 'chars/h/*.webp'); print('小さい写し', n, '枚のうち', len(L), '枚を作った　全部で', round(sum(map(os.path.getsize, D)) / 1e6, 1), 'MB')
if __name__ == '__main__': main()
