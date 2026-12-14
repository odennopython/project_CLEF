#!/usr/bin/env python3
# a11y_audit.js の出力から、字ごとの明るさの比（WCAG 2.2 の式。https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio ）と大きさを表にする（docs/132 §31）。
#   python3 tools/a11y_contrast.py [shots/a11y]   → 標準出力に画面ごとの「11px 未満」「4.5:1 未満」の数と一覧、shots/a11y/report.json
#   地：字の塗りだけ消した画（_b.png）の、字の箱の中の画素の中央値（字の縁取りは消していない＝地の一部）。字の色はその地に透明の分だけ重ねる。
#   画の倍率は画の幅 ÷ 390 で求める。
import json, sys, os
from PIL import Image
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'shots', 'a11y')
J = json.load(open(os.path.join(D, 'a11y.json')))
def lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def L(rgb): r, g, b = (lin(x) for x in rgb); return 0.2126 * r + 0.7152 * g + 0.0722 * b
def cr(a, b): la, lb = sorted((L(a), L(b)), reverse=True); return (la + 0.05) / (lb + 0.05)
def med(vals): s = sorted(vals); return s[len(s) // 2]
out = {}; tot = {'n': 0, 'small': 0, 'low': 0}
for name, v in J.items():
    if name == 'settingsRows' or 'els' not in v: continue
    im = Image.open(os.path.join(D, name + '_b.png')).convert('RGB'); k = im.width / 390.0; rows = []
    for e in v['els']:
        x, y, w, h = e['box']; box = (max(0, int(x * k)), max(0, int(y * k)), min(im.width, int((x + w) * k) + 1), min(im.height, int((y + h) * k) + 1))
        if box[2] <= box[0] or box[3] <= box[1]: continue
        px = list(im.crop(box).getdata()); bg = tuple(med([p[i] for p in px]) for i in range(3))
        a = e['a']; fg = tuple(a * e['rgb'][i] + (1 - a) * bg[i] for i in range(3)); c = cr(fg, bg)
        rows.append({'t': e['t'], 'fs': e['fs'], 'cr': round(c, 2), 'fg': [round(x) for x in fg], 'bg': list(bg), 'cls': e['cls'], 'cov': e['cov']})
    small = [r for r in rows if r['fs'] < 11 and not r['cov']]; low = [r for r in rows if r['cr'] < 4.5 and not r['cov']]
    out[name] = {'n': len(rows), 'small': small, 'low': low}; tot['n'] += len(rows); tot['small'] += len(small); tot['low'] += len(low)
    print(f"{name}: 字 {len(rows)}・11px 未満 {len(small)}・4.5:1 未満 {len(low)}")
    for r in small: print(f"   小 {r['fs']}px  {r['t']}  ({r['cls']})")
    for r in low: print(f"   比 {r['cr']}  {r['fs']}px  {r['t']}  fg{r['fg']} bg{r['bg']} ({r['cls']})")
if 'settingsRows' in J: print('settingsRows', json.dumps(J['settingsRows'], ensure_ascii=False)[:600])
print('計', tot); json.dump({'screens': out, 'total': tot, 'settingsRows': J.get('settingsRows')}, open(os.path.join(D, 'report.json'), 'w'), ensure_ascii=False)
