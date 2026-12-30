# 新しい体 shujin の、具足に隠れる三角：python3 kakure.py 骨の置き方.json[,…] [名,名…]　→ 具足の json の hs（[始まり, 数]…）
#  元の兜・頭巾・胸当て・腰布・腕と脛の板・靴は丸ごと外す。残る下着と手は、休めでも動いても覆われている三角だけ外す（刺さりの元を絶つ）
import sys, json, numpy as np
from kensa import *
NOKOSU = [(0, 4300), (15669, 19377), (29099, 32806)]; YUBI = [(17369, 19377), (30798, 32806)]  # 下着・手袋・指の板（shujin を焼き直したら、三角の並びを確かめる）
def hitotsu(a):
    na, FS = a; r = yoroi(na); p = r['p']; c = tsunagi(p, r['i']); K = karada('shujin'); I = K['i']; m = np.zeros(len(I), bool)
    for s, e in NOKOSU: m[s:e] = 1
    tetsu = (np.isin(r['am'][:, 0], [1, 7]) & (np.abs(p[:, 0]) > .38)).sum() > 60
    if not tetsu:
        for s, e in YUBI: m[s:e] = 0
    use = np.unique(I[m]); kb = dict(p=K['p'][use], nao=K['nao'][use], si=K['si'][use], sw=K['sw'][use]); n0 = r['nao'][:, :3] / 127.; ari = np.full(len(use), 0); al = 0
    te = np.abs(kb['p'][:, 0]) > .50
    for F in FS:
        for M in F['k'][::2]:
            q, nq = ugokasu(r, M, F['na']); q = osu(q, r, F, M); qb, nb = ugokasu(kb, M, F['na']); T = cKDTree(q); ari += ooi(T, q, nq, c, qb, nb, None, -.030, .075, .020) >= 0; al += 1
    kv = np.zeros(len(K['p']), bool); kv[use] = (ari >= al * .93) & ~te; m &= ~kv[I].all(1); h = ~m; d = np.diff(np.r_[0, h.astype(int), 0]); s = np.flatnonzero(d == 1); e = np.flatnonzero(d == -1); H = [[int(a), int(b - a)] for a, b in zip(s, e)]; r['j']['hs'] = H; json.dump(r['j'], open(YO + na + '.json', 'w'), separators=(',', ':')); return na, int(m.sum()), len(H), bool(tetsu)
if __name__ == '__main__':
    FS = [json.load(open(f)) for f in sys.argv[1].split(',')]; L = sys.argv[2].split(',') if len(sys.argv) > 2 else SOROI
    with Pool(4) as P: print(*P.map(hitotsu, [(n, FS) for n in L], chunksize=1), sep='\n')
