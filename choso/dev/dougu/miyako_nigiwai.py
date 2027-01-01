#!/usr/bin/env python3
"""te/miyako_fuyasu.js の出力から js/tenkuu/nigiwai.js を書く。使い方：python3 dougu/miyako_nigiwai.py 出力.txt"""
import json, sys, os
t = open(sys.argv[1]).read(); J = json.loads(t[t.index('HYOU') + 4:].split('\n')[0]); o = os.path.join(os.path.dirname(__file__), '../js/tenkuu/nigiwai.js'); L = []
for i, mei, F in J:
    x = round(sum(f[1] for f in F) / len(F), 1) if not (F[0][5:] and F[0][5] and F[0][5].get('p')) else round(sum(p[0] for p in F[0][5]['p']) / 4, 1); z = round(sum(f[2] for f in F) / len(F), 1) if not (F[0][5:] and F[0][5] and F[0][5].get('p')) else round(sum(p[1] for p in F[0][5]['p']) / 4, 1); y = F[0][4]; G = []
    for f in F:
        q = [f[0], round(f[1] - x, 1), round(f[2] - z, 1), f[3], round(f[4] - y, 2)]
        if len(f) > 5 and f[5]: e = dict(f[5]); q.append({'path': [[round(a - x, 1), round(b - z, 1)] for a, b in e['p']], 'okure': e['o']} if 'p' in e else e)
        G.append(q)
    L.append((i, mei, x, z, y, G))
js = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':')).replace('"path"', 'path').replace('"okure"', 'okure').replace('"koto"', 'koto').replace('"kumi"', 'kumi')
open(o, 'w').write('// 都の大通り・階段・広場の人の場面（docs/117）。床と壁を測って置いた物：dougu/te/miyako_fuyasu.js → dougu/miyako_nigiwai.py。手で直さない\n// [番号, 場面, 都の中の x, z, 床の高さ, [[種, dx, dz, 向き, dy, 足す物]…]]\nexport const NIGIWAI = [\n' + ''.join(f'  {js(list(q))},\n' for q in L) + '];\n'); print(len(L), sum(len(q[5]) for q in L))
