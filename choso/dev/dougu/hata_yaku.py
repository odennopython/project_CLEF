#!/usr/bin/env python3
"""te/hata_yaku.js の書き出し（hata.jsonl）を js/hata_oki.js にする。鐘を足した・まわりの建物を動かした後に作り直す：
  node dougu/te.cjs <組み立てた形> hata_yaku /tmp/hata && python3 dougu/hata_yaku.py /tmp/hata/hata.jsonl"""
import json, os, sys
L = [json.loads(l) for l in open(sys.argv[1])]; p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'hata_oki.js')
open(p, 'w').write('// 鐘の目印の帆柱を立てる所。鐘ごとに [向きの番（0〜11）, 高さ, 屋根の下なら 1]。dougu/hata_yaku.py が作る（手で直さない）\nexport const HATA = ' + json.dumps({k: v[:3] for k, v in L}, separators=(',', ':')) + ';\n')
print(len(L), '本　箱に近い', [k for k, v in L if v[3] < .4])
