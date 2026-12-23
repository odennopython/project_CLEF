"""climb_fix.json の案から、いまの game.js・climb.js に当たる差分を作る：python tools/motion/climb_fix.py → build/motion/climb.patch（もう直っている所は飛ばす）"""
import json, difflib, os; H = os.path.dirname(os.path.abspath(__file__)); R = H + '/../../'; fx = json.load(open(H + '/climb_fix.json')); out = ''
for f in sorted({x['file'] for x in fx}):
    a = b = open(R + f).read()
    for x in fx:
        if x['file'] == f: n = b.count(x['a']); print('当てる' if n == 1 else '飛ばす', x['why'][:50]); b = b.replace(x['a'], x['b']) if n == 1 else b
    out += ''.join(difflib.unified_diff(a.splitlines(1), b.splitlines(1), 'a/choso/' + f, 'b/choso/' + f))
open(R + 'build/motion/climb.patch', 'w').write(out)
