# 武器の釣り合いの品ごとの倍を出す：python3 tsuriai9.py <hikaku.cjs の出力> <pick.json> <js/tenkuu/tsuriai.js>　（測った版の倍に、枠の外へ出た分だけを重ねる）
import re, sys, json
WAKU_D, WAKU_P = (45, 72), (28, 55); T = {'hobashira': (80, 55), 'ondo': (74, 60)}; TOOI = {'bow', 'greatbow', 'crossbow'}
J = json.load(open(sys.argv[2]))['weapon']; s = open(sys.argv[3]).read(); g = lambda n: [float(x) for x in re.search(n + r' = \[([^\]]+)\]', s)[1].split(',')]
KARU, OMO = g('KARU'), g('OMO'); RUI = {k: KARU if v == 'KARU' else OMO for k, v in re.findall(r'(\w+): (KARU|OMO)', s)}; IMA = {k: [float(x) for x in v.split(',')] for k, v in re.findall(r'(\w+): \[([\d., ]+)\]', s.split('SHINA')[1])}
O = {}; soto = 0
for l in open(sys.argv[1]):
    m = re.match(r'(\S+) \| (\S+) 気力 \S+ 崩 \S+ 傷 \S+ \| 連ね \| 一秒の傷 (\S+) \| 崩し (\S+)', l)
    if not m or m[2] in TOOI: continue
    k, c, d, p = m[1], m[2], float(m[3]), float(m[4]); K = list(IMA.get(k, RUI.get(c, [1, 1, 1]))); dan = J[k]['tier'] if k in J else 5; q = [1, 1]
    if k in T: q = [T[k][0] / d, min(1, T[k][1] / p)]
    else:
        if d > WAKU_D[1]: q[0] = (WAKU_D[1] - 1) / d
        elif d < WAKU_D[0] and dan >= 4: q[0] = (WAKU_D[0] + 1) / d   # 初めの方の品は、弱い事が育つ道なので上げない
        if p > WAKU_P[1]: q[1] = (WAKU_P[1] - 1) / p
        elif p < WAKU_P[0]: q[1] = (WAKU_P[0] + 1) / p
    if q != [1, 1] or k in IMA: O[k] = [round(K[0] * q[0], 2), K[1], round(K[2] * q[1], 2)]; soto += q != [1, 1]
s = re.sub(r'const SHINA = \{[^}]*\};', 'const SHINA = { ' + ', '.join(f'{k}: [{", ".join(f"{x:g}" for x in v)}]' for k, v in O.items()) + ' };', s); open(sys.argv[3], 'w').write(s); print('直した品', soto, '表', len(O))
