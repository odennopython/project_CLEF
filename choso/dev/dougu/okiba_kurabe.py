#!/usr/bin/env python3
"""二回起動した置き場（dougu/te/okiba.js の A.jsonl・B.jsonl）を比べ、片方にしか無い物を種ごとに数える。python3 okiba_kurabe.py <夾> [くわしく見る種]"""
import json, sys, collections as C
D = sys.argv[1]; Y = sys.argv[2] if len(sys.argv) > 2 else None
R = [{k: C.Counter(l) for k, l in map(json.loads, open(f'{D}/{n}.jsonl'))} for n in 'AB']
K = sorted(set(R[0]) & set(R[1])); S = C.defaultdict(lambda: [0, 0, 0, set()])
for k in K:
    a, b = R[0][k], R[1][k]
    for l in a & b: S[l.split('|')[0]][2] += (a & b)[l]
    for i, d in ((0, a - b), (1, b - a)):
        for l, n in d.items():
            q = l.split('|')[0]; S[q][i] += n; S[q][3].add(k)
            if Y and Y in q: print(k, 'AB'[i], l, n)
print(f'比べた鐘 {len(K)}')
for q, (a, b, c, s) in sorted(S.items(), key=lambda e: -len(e[1][3])):
    if a or b: print(f'{q}　Aだけ {a}　Bだけ {b}　同じ {c}　鐘 {len(s)}：{" ".join(sorted(s)[:5])}')
