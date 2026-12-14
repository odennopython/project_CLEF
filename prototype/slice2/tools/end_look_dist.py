# 飆の見た目の門の数の手がかり（docs/150 §19.4）。画を 32×70 に縮め、Lab の色で画素ごとの差（ΔE76）の平均を取る（画の組みと色の両方に効く）。
#   python3 tools/end_look_dist.py <本編と飆のフォルダ> [案のフォルダ]  → 表を出す。上の 6% と下の 4%（字と釦）は切る
import sys, os, json
import numpy as np
from PIL import Image
def lab(p):
    im = Image.open(p).convert('RGB'); w, h = im.size; im = im.crop((0, int(h * 0.06), w, int(h * 0.96))).resize((32, 70), Image.BOX)
    a = np.asarray(im, dtype=np.float64) / 255.0; a = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]); xyz = a @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
d = lambda a, b: float(np.sqrt(((a - b) ** 2).sum(-1)).mean())
LOOK = sys.argv[1]; CON = sys.argv[2] if len(sys.argv) > 2 else None
ST = ['1', '6', '2', '3', '7', '4', '5']
main = {s: lab(os.path.join(LOOK, f's{s}.png')) for s in ST if os.path.exists(os.path.join(LOOK, f's{s}.png'))}
ks = list(main); mm = [(a, b, d(main[a], main[b])) for i, a in enumerate(ks) for b in ks[i + 1:]]
minMain = min(x[2] for x in mm); adjMain = float(np.median([d(main[ks[i]], main[ks[i + 1]]) for i in range(len(ks) - 1)]))
out = {'main_pairs': {f'S{a}-S{b}': round(v, 1) for a, b, v in mm}, 'main_min': round(minMain, 1), 'main_adj_median': round(adjMain, 1)}
def group(name, items):
    rows = []
    for k, L in items: near = min(((s, d(L, main[s])) for s in main), key=lambda x: x[1]); rows.append({'name': k, 'nearest': 'S' + near[0], 'dist': round(near[1], 1)})
    adj = [round(d(items[i][1], items[i + 1][1]), 1) for i in range(len(items) - 1)]
    out[name] = {'each': rows, 'adj': adj, 'pass_far': sum(r['dist'] > minMain for r in rows), 'pass_adj': sum(a > adjMain for a in adj), 'n': len(rows)}
now = [(f't{k}', lab(os.path.join(LOOK, f't{k}.png'))) for k in range(1, 11) if os.path.exists(os.path.join(LOOK, f't{k}.png'))]
if now: group('tsuji_now', now)
if CON:
    for c in 'ABC':
        it = [(f'{c}{v}', lab(os.path.join(CON, f'{c}{v}.png'))) for v in range(8) if os.path.exists(os.path.join(CON, f'{c}{v}.png'))]
        if it: group('concept_' + c, it)
print(json.dumps(out, ensure_ascii=False, indent=1))
