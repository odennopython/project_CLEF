#!/usr/bin/env python3
"""te/seki_yaku.js の書き出し（seki.jsonl）を js/seki_oki.js にする。拠点の物・敵・まわりの建物を動かした後に作り直す（回し方は te/seki_yaku.js の頭）。python3 dougu/seki_yaku.py <seki.jsonl>"""
import json, os, sys
D = dict(json.loads(l) for l in open(sys.argv[1])); p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'seki_oki.js')
open(p, 'w').write('// 拠点の席。拠点ごとに、拠点の真ん中からの横と縦・高さ（cm）・向き（1/100 ラジアン）。oki 置く所を任せた物／yori 寄り道の箱／noro 狼煙／kaki 書き置き／saigo その箱。dougu/seki_yaku.py が作る（手で直さない）\nexport const SEKI = ' + json.dumps(D, separators=(',', ':')) + ';\n')
print(len(D), '拠点　席の無い', sum(all(v is None for v in o.values()) for o in D.values()), '　大きさ', os.path.getsize(p))
