# 動きの中で、具足が地面の下へ潜る深さ：python3 jimen.py 骨の置き場 [名,名…]　（骨は dousa.cjs の <名>_hone.json。24 枚＝走り 0-7・止まり 8-11・三連 12-17・転がり 18-23）
#  塊ごとに、一番深い所を cm で出す。塊の名は、休めの姿での所（高さ cm・前後・左右）と質の番号、主な骨
import sys, json, numpy as np
from kensa import *
def bubun(p, x, r, na): c = p[x].mean(0); b = np.bincount(r['si'][x].ravel(), r['sw'][x].ravel(), 60).argmax(); return f"{'背' if c[2] < -.12 else '前' if c[2] > .12 else '脇' if abs(c[0]) > .17 else '芯'}{'左' if c[0] > .05 else '右' if c[0] < -.05 else ''}{c[1] * 100:.0f}cm 質{int(np.median(r['am'][x, 0]))} {na[b] if b < len(na) else b}"
def hitotsu(a):
    na, d = a; F = json.load(open(f'{d}/{na}_hone.json')); r = yoroi(na); p = r['p']; c = tsunagi(p, r['i']); O = {}; D = np.zeros(4)
    for f, M in enumerate(F['k']):
        q, _ = ugokasu(r, M, F['na']); q = osu(q, r, F, M); k = 0 if f < 8 else 1 if f < 12 else 2 if f < 18 else 3; y = -q[:, 1]; D[k] = max(D[k], y.max())
        m = np.zeros(c.max() + 1); np.maximum.at(m, c, y)
        for j in np.flatnonzero(m > .04): O[j] = max(O.get(j, 0), m[j])
    L = sorted(O.items(), key=lambda t: -t[1]); return na, D, [(round(v * 100), bubun(p, np.flatnonzero(c == j), r, F['na'])) for j, v in L], len(L)
if __name__ == '__main__':
    L = sys.argv[2].split(',') if len(sys.argv) > 2 else SOROI
    with Pool(4) as P: R = P.map(hitotsu, [(n, sys.argv[1]) for n in L], chunksize=1)
    print('名　走り 止まり 三連 転がり（一番深い所 cm）　4cm より潜る塊の数　深い順')
    for n, D, B, k in sorted(R, key=lambda t: -t[1].max()): print(f'{n:<13}', *[f'{max(0, v) * 100:4.0f}' for v in D], f'{k:4d} ', '／'.join(f'{v} {b}' for v, b in B[:4]))
