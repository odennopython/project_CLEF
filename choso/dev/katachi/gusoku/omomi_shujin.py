# 主人公の体 shujin の腰布と草摺を、揺れの骨へ付け直す：python3 omomi_shujin.py（焼き直した後にも流す。三角の番号は焼きの並び）
from omomi import *
NUNO = [(59799, 67631)]; ITA = [(10024, 12360)]
j = json.load(open(CH + 'shujin.json')); b = bytearray(open(CH + 'shujin.bin', 'rb').read()); r = karada('shujin', CH); p = r['p']; c = tsunagi(p, r['i']); v = len(p); si, sw = r['si'].copy(), r['sw'].copy(); W = np.zeros((v, 41)); [np.add.at(W, (np.arange(v), si[:, k]), sw[:, k] / 255.) for k in range(4)]
for a, e in NUNO: x = np.unique(r['i'][a:e]); W[x] = suji(p[x])
for a, e in ITA:
    L = {}
    for q in np.unique(c[r['i'][a:e]]): x = np.flatnonzero(c == q); L[q] = (x, p[x].mean(0))
    for q, (x, m) in L.items():  # 小さい鋲と縁は、同じ側・同じ前後の草摺に合わせる（一枚は一筋）
        W[x] = 0; W[x, YO0 + (2 if m[0] > 0 else 14)] = 1
# 帯から上がる留め金・革は、そのまま腰の骨
x = np.unique(np.concatenate([r['i'][a:e].ravel() for a, e in NUNO + ITA])); s2, w2 = tume(W[x]); si[x], sw[x] = s2, w2
o = v * 8 + v * 4 + v * 4; b[o:o + v * 4] = si.astype(np.uint8).tobytes(); b[o + v * 4:o + v * 8] = sw.astype(np.uint8).tobytes(); open(CH + 'shujin.bin', 'wb').write(b); j['yu'] = 1; json.dump(j, open(CH + 'shujin.json', 'w'), separators=(',', ':')); print('腰布', len(x), '点')
