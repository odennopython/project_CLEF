#!/usr/bin/env python3
"""te/kasanari.js の出力から、雑魚の技の重なりの表（docs/116）を作る。使い方：python3 dougu/kasanari.py 出力.txt
重なり：骨組み（人の体か、その種だけの体か）が同じで、拍（振りかぶりから当たりまで）の差が .06 秒以内、当たり方・向きが同じ技。名が同じ物は、当然に重なる。割合＝その種の技のうち、ほかのどれか一種と重なる物の、一番大きい割合"""
import json, sys
t = open(sys.argv[1]).read(); J = [q for q in json.loads(t[:t.rindex(']') + 1]) if q.get('L')]; HITO = {'soldier', 'player'}
hone = lambda q: 'hito' if q['mesh'] in HITO else q['mesh']
def onaji(a, b): return a['m'] == b['m'] or a['t'] is not None and b['t'] is not None and abs(a['t'] - b['t']) <= .06 and a['kd'] == b['kd'] and a['dir'] == b['dir'] and abs(a['mv'] - b['mv']) < .8
R = []
for q in J:
    L = [m for m in q['L'] if m['t'] is not None]; best = (0, '-', 0)
    for o in J:
        if o is q or hone(o) != hone(q): continue
        n = sum(any(onaji(m, x) for x in o['L']) for m in L); d = sum(any(m['m'] == x['m'] for x in o['L']) for m in L)
        if L and (n / len(L), d) > (best[0], best[2]): best = (n / len(L), o['k'], d)
    T = sorted(m['t'] for m in L); R.append((best[0], q, best, T, L))
print('| 種 | 置いた数 | 体 | 技（拍） | 間合い | 当たる拍の幅 | 一番重なる種 | 重なり（名まで同じ） |\n|---|---|---|---|---|---|---|---|')
for r, q, b, T, L in sorted(R, key=lambda z: (-z[0], -z[1]['kazu'])):
    print(f"| {q['k']} | {q['kazu']} | {'人' if hone(q) == 'hito' else '自前'} | {'・'.join(m['m'] + (f'({m['t']:.2f})' if m['t'] is not None else '') for m in q['L'])} | {min(m['near'] for m in q['L']):g}〜{max(m['far'] for m in q['L']):g} | {T[0]:.2f}〜{T[-1]:.2f} | {b[1]} | {r * 100:.0f}%（{b[2]}／{len(L)}） |")
A = [m['t'] for q in J for m in q['L'] if m['t'] is not None and m['t'] < 5]; print(f"\n拍が .80〜.95 秒の技：{sum(.79 <= t <= .95 for t in A)}／{len(A)}")
