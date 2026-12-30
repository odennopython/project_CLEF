#!/usr/bin/env python3
"""okikae_NN.py から前後の表を作る。使い方：python3 hyou.py okikae_01.py zen.json 出力.md '見出し'"""
import runpy, json, sys
Z = {}
for o in json.load(open(sys.argv[2])): Z.setdefault((o['f'], o['v']), o['l'])
L = runpy.run_path(sys.argv[1])['L']; n = k = a0 = b0 = 0; W = []
for f, q in L:
    W.append(f'\n## `{f}`\n\n| 行 | 前 | 後 |\n|---|---|---|')
    for a, b in q:
        n += 1; k += not b; a0 += len(a); b0 += len(b)
        W.append(f"| {Z.get((f, a), '?') or ''} | {a} | {b or '（消す）'} |".replace('\n', '<br>'))
open(sys.argv[3], 'w').write(f'# {sys.argv[4]}\n\n{n} 文。書き替え {n-k}、消す {k}。字数 {a0} → {b0}（{round(b0/a0*100)}%）。\n' + '\n'.join(W) + '\n')
print(n, k, a0, b0)
