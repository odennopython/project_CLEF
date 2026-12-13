# end_gate.js の続き：数・合否・並べ画（docs/150 §8.5）。python3 tools/end_gate.py <場所> <秒の列> <名…>
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
d, secs, names = sys.argv[1], sys.argv[2].split(','), sys.argv[3:]
bud = json.load(open(f'{d}/budget.json'))
def meas(n):
    A = np.asarray(Image.open(f'{d}/{n}.png').convert('RGB')).astype(float); B = np.asarray(Image.open(f'{d}/{n}_sky.png').convert('RGB')).astype(float)
    H, W, _ = A.shape; sky = np.abs(A - B).max(2) < 10; a = A / 255
    lum = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    g = 24; gh, gw = H // g, W // g; flat = np.zeros((gh, gw), bool)
    for y in range(gh):
        for x in range(gw):
            c = A[y*g:(y+1)*g, x*g:(x+1)*g]; s = sky[y*g:(y+1)*g, x*g:(x+1)*g]
            if s.mean() < 0.3 and c.reshape(-1, 3).std(0).max() < 2.5: flat[y, x] = True
    lab, nl = ndimage.label(flat); big = sum(1 for i in range(1, nl + 1) if (np.ptp(np.where(lab == i)[1]) + 1) * g > 0.08 * W)
    top = ~sky; top[H // 2:] = False; bot = ~sky; bot[:H // 2] = False
    L = lambda m: float(lum[m].mean()) if m.any() else float('nan')
    return dict(sky=float(sky.mean()), dark=float((lum < 0.05).mean()), white=float((lum > 0.95).mean()), flat=int(big), lsky=L(sky), ltop=L(top), lbot=L(bot))
M = {n: {s: meas(f'{n}_{s}') for s in secs} for n in names}
ref = {1: 'ref_s1', 2: 'ref_s2'}
res = {}
for n in names:
    if n.startswith('ref'): continue
    r = ref[1 if '_s1' in n else 2]; why = []
    for s in secs:
        m, q = M[n][s], M[r][s]; b = bud.get(n, {}).get(s, {})
        if m['dark'] > 0.01: why.append(f'{s}s 暗い画素 {m["dark"]*100:.1f}%')
        fr = max(M[r][x]['flat'] for x in secs)
        if m['flat'] > fr + 1: why.append(f'{s}s 平らな塊 {m["flat"]}（本編の最悪 {fr}）')
        for k in ('ltop', 'lbot'):
            lo = min(M[r][x][k] for x in secs) - 0.08; hi = max(M[r][x][k] for x in secs) + 0.08
            if not (lo <= m[k] <= hi): why.append(f'{s}s 輝度 {k} {m[k]:.2f}（本編 {lo+0.08:.2f}〜{hi-0.08:.2f}）')
        if b and (b.get('calls', 0) > 145 or b.get('tris', 0) > 130000): why.append(f'{s}s 予算 {b.get("calls")}／{b.get("tris")}')
    res[n] = {'pass': not why, 'why': why}
json.dump({'m': M, 'budget': bud, 'gate': res}, open(f'{d}/gate.json', 'w'), ensure_ascii=False, indent=1)
for n in names:
    row = '  '.join(f'{s}s 空{M[n][s]["sky"]*100:4.1f}% 暗{M[n][s]["dark"]*100:.2f}% 白{M[n][s]["white"]*100:.2f}% 平{M[n][s]["flat"]} 上{M[n][s]["ltop"]:.2f} 下{M[n][s]["lbot"]:.2f} 描{bud.get(n,{}).get(s,{}).get("calls","-")} 三{bud.get(n,{}).get(s,{}).get("tris","-")}' for s in secs)
    print(f'{n:12s} {"" if n.startswith("ref") else ("通る" if res[n]["pass"] else "通らない")}  {row}')
    if n in res and res[n]['why']: print('   ', ' / '.join(res[n]['why']))
w = 1600 // len(secs) // 2; ims = []
cols = len(secs); W0 = 260; th = int(844 * 260 / 390)
S = Image.new('RGB', (W0 * cols, (th + 22) * len(names)), (20, 22, 30)); D = ImageDraw.Draw(S)
for i, n in enumerate(names):
    for j, s in enumerate(secs):
        S.paste(Image.open(f'{d}/{n}_{s}.png').convert('RGB').resize((W0, th)), (j * W0, i * (th + 22) + 22))
    tag = '' if n.startswith('ref') else (' PASS' if res[n]['pass'] else ' FAIL')
    D.text((6, i * (th + 22) + 5), n + tag + '  (' + ', '.join(s + 's' for s in secs) + ')', fill=(255, 255, 255))
if S.width > 1600: S = S.resize((1600, int(S.height * 1600 / S.width)))
S.save(f'{d}/end_gate.jpg', quality=84)
