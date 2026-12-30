# 重みの付け直し（docs/96 §3）：①固い物（鉄・骨・漆・木）は一枚一骨 ②腰から下がる物・大袖・背の荷は揺れの骨（js/yure.js の SUJI・HOKA と同じ置き方）
#  python3 omomi.py [名,名…]　元の重みは MOTO の commit から読む（何度流しても同じ）。kata.py で形を作り直した時は「--ima」で今の資産から
import sys, io, subprocess
from yomi import *
from scipy.spatial import cKDTree
MOTO = 'cc88ea5b'; KATAI = {0, 1, 2, 7, 8, 9, 10, 11, 12, 14, 16, 17, 18, 22, 23, 24, 25, 27, 28, 29, 33, 34, 35, 40, 41}
AN = np.arange(8) * np.pi / 4; YO0 = 21; YOSE = .85; SODE = {'L': 37, 'R': 38}; SE, MAE = 39, 40
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def suji(P):  # 布：まわりは隣り合う二筋、上下は 腰→上の節→下の節
    a = np.arctan2(P[:, 0] / .165, P[:, 2] / .135) / (np.pi / 4) % 8; k = np.floor(a).astype(int) % 8; t = a - np.floor(a); t = t * t * (3 - 2 * t) * .5 + t * .5; y = P[:, 1]; up = ss(1.0, .90, y); lo = ss(.775, .655, y); W = np.zeros((len(P), 41)); r = np.arange(len(P))
    for kk, w in ((k, 1 - t), ((k + 1) % 8, t)): np.add.at(W, (r, YO0 + kk * 2), w * up * (1 - lo)); np.add.at(W, (r, YO0 + kk * 2 + 1), w * up * lo)
    W[:, 0] += 1 - up; m = W.max(1); g = m > .98; W[g] *= .98; W[g, YO0 + ((k[g] + 1) % 8) * 2] += .02; return W   # 布は、必ず二本より多い骨に（一本だけの点は固い板として、脚の外へ押し出さない）
def tume(W):  # 四本に絞って 255 へ
    o = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, o, 1); w = w / w.sum(1, keepdims=True); q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1); o = np.where(q > 0, o, 0); return o.astype(np.uint8), q.astype(np.uint8)
def hirogari(P, a, b):  # 芯 a-b のまわりを、どれだけ囲んでいるか（度）
    a, b = np.array(a), np.array(b); d = (b - a) / np.linalg.norm(b - a); u = np.cross(d, [0, 0, 1.]); u /= np.linalg.norm(u); v = np.cross(d, u); h = P - a; an = np.sort(np.degrees(np.arctan2(h @ v, h @ u))); g = np.diff(np.r_[an, an[0] + 360]); return 360 - g.max()
def omomi(r, yu=True, am=None, momo9=None):
    p = r['p']; c0 = c = tsunagi(p, r['i']); n = len(p); W = np.zeros((n, 41)); [np.add.at(W, (np.arange(n), r['si'][:, k]), r['sw'][:, k] / 255.) for k in range(4)]; am = r['am'] if am is None else am; ids = am[:, 0]; ka = np.isin(ids, list(KATAI)); O = W.copy(); c = c0 * 2 + ka.astype(int); cs = np.unique(c); # 布と鉄がつながった塊は、鉄だけを一枚に分ける
    X = {j: np.flatnonzero(c == j) for j in cs}
    B = {n_: i for n_, i in BI.items()}; info = {}
    for j in cs:
        x = X[j]; w = O[x].mean(0); lo, hi = p[x].min(0), p[x].max(0); m = p[x].mean(0); kat = ka[x].mean() > .5; leg = w[B['thighL']] + w[B['thighR']]; kind = None; sm = max(w[B['thighL']], w[B['thighR']]) / max(leg, 1e-6)
        s = 'L' if m[0] > 0 else 'R'; maku = hirogari(p[x], J0['thigh' + s], J0['shin' + s]) if sm > .8 and len(x) > 8 else 0
        if yu and hi[1] < 1.08 and lo[1] < .93 and (leg > .20 or w[0] > .5 and lo[1] < .88) and w[B['shinL']] + w[B['shinR']] < .45 and not (maku > 215) and hi[1] > .60: kind = 'koshi'
        elif w[B['armL']] + w[B['armR']] > .6 and hi[1] < 1.56 and lo[1] > 1.02 and len(x) > 8 and hirogari(p[x], J0['arm' + s], J0['fore' + s]) < 200 and kat and yu: kind = 'sode'
        elif yu and not kat and w[B['chest']] + w[B['spine']] + w[0] + w[B['clavL']] + w[B['clavR']] > .85 and (m[2] < -.185 or m[2] > .20) and hi[1] - lo[1] > .06 and hi[0] - lo[0] < .30: kind = 'se' if m[2] < 0 else 'mae'
        info[j] = (kind, kat, w, m, hi - lo, len(x))
    # 大きい塊から決め、薄い縁・紐・鋲は、いちばん近い大きい塊に合わせる
    def koma(j): k, kat, w, m, sz, nn = info[j]; return sz[1] < .035 and nn < 60 or np.sort(sz)[1] < .045
    big = [j for j in cs if not koma(j)]; sml = [j for j in cs if koma(j)]; done = {}
    def kataku(j):  # 一枚一骨
        k, kat, w, m, sz, nn = info[j]; x = X[j]
        if k == 'koshi': a = int(np.round(np.arctan2(m[0] / .165, m[2] / .135) / (np.pi / 4))) % 8; b = YO0 + a * 2 + (1 if p[x, 1].max() < .74 else 0)
        elif k == 'sode': b = SODE['L' if m[0] > 0 else 'R']
        else:
            v = w.copy()
            for s in 'LR': v[B['shin' + s]] += v[B['thigh' + s]] * (abs(v[B['shin' + s]] - v[B['thigh' + s]]) < .3) * 1.; v[B['fore' + s]] += v[B['arm' + s]] * (abs(v[B['fore' + s]] - v[B['arm' + s]]) < .3) * 1.; v[B['chest']] += v[B['clav' + s]] * .8 * (abs(m[0]) < .09)
            if v[B['footL']] + v[B['footR']] > .4: return
            b = int(v.argmax())
            if b == B['spine'] and p[x, 1].min() < 1.0 and p[x, 1].max() < 1.10: b = B['hips']   # 腰の輪は腰布と一緒に回る（背骨に付けると、境に黒い隙間が開く）
        W[x] = 0; W[x, b] = 1
    for j in big:
        k, kat, w, m, sz, nn = info[j]; x = X[j]; wide = k == 'koshi' and hirogari(p[x], [0, 1, 0], [0, 0, 0]) > 100
        if (ids[x] == 9).mean() > .5 and k: W[x] = 0; W[x, 0] = 1   # 鞘は腰に固く
        elif k == 'koshi' and kat and wide and p[x, 1].max() > .90 and p[x, 1].min() > .80: W[x] = 0; W[x, 0] = 1   # 腰をひと回りする鉄の輪は、腰に固く
        elif k == 'koshi' and (not kat or wide): W[x] = suji(p[x])
        elif k == 'mae' or k == 'se': b = MAE if k == 'mae' else SE; t = ss(p[x, 1].max(), p[x, 1].max() - .16, p[x, 1])[:, None]; W[x] = O[x] * (1 - t); W[x, b] += t[:, 0]
        elif kat: kataku(j)
    for j in cs:
        k, kat, w, m, sz, nn = info[j]; x = X[j]
        if yu and k is None and not kat and w[B['spine']] + w[0] + w[B['chest']] > .8 and p[x, 1].min() < 1.02: t = ss(1.10, 1.00, p[x, 1])[:, None]; W[x] *= 1 - t; W[x, 0] += t[:, 0]
    if big and sml:
        y = np.concatenate([X[j] for j in big]); T = cKDTree(p[y])
        for j in sml:
            k, kat, w, m, sz, nn = info[j]; x = X[j]; d, q = T.query(p[x]); 
            if d.min() > .035: 
                if k == 'koshi': W[x] = suji(p[x])
                elif kat: kataku(j)
                continue
            ww = W[y[q]]
            if not kat and max(sz) > .10: W[x] = ww if k != 'koshi' else suji(p[x]) if hirogari(p[x], [0, 1, 0], [0, 0, 0]) > 100 else ww; continue
            v = ww.mean(0); b = int(v.argmax()); W[x] = 0
            if v[b] > .75 or kat and k != 'koshi': W[x, b] = 1
            else: W[x] = v / v.sum()   # 布に付いた鋲や輪：全部の点を同じ重みで
    # 鉄のすぐ上下の布・縄は、その鉄と一緒に動く（別々に動くと刺さる）。境は布の面に沿ってならす
    from scipy.sparse import coo_matrix
    kt = np.array([info[j][1] for j in cs]); kd = {j: info[j][0] for j in cs}; hard = np.isin(c, cs[kt]); soft = ~hard; fo = O[:, [B['footL'], B['footR'], B['toeL'], B['toeR'], B['head']]].sum(1) > .5
    if yu is not None and hard.sum() > 50 and soft.any():
        hv = np.flatnonzero(hard); sv = np.flatnonzero(soft & ~fo); d, q = cKDTree(p[hv]).query(p[sv], k=4); w4 = 1 / (d + .004) ** 2; T_ = (W[hv[q]] * w4[..., None]).sum(1) / w4.sum(1)[:, None]; k = (ss(.040, .014, d[:, 0]) * YOSE)[:, None]; W1 = W.copy(); W1[sv] = W[sv] * (1 - k) + T_ * k
        u, inv = np.unique(np.round(p / 2e-4).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); f = inv[r['i']]; m = len(u); e = np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]; G = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (m, m)).tocsr(); G.data[:] = 1; de = np.maximum(1, np.asarray(G.sum(1)).ravel())
        Wu = np.zeros((m, 41)); nu = np.bincount(inv, minlength=m); np.add.at(Wu, inv, W1); Wu /= np.maximum(nu, 1)[:, None]
        for _ in range(3): Wu = .5 * Wu + .5 * (G @ Wu) / de[:, None]
        W[sv] = Wu[inv[sv]]
    # 塊ごとに、三角と点の向きを外向きへそろえる（袖・腕・脛・前立ては両方そろって内向きだった。両面で描くので光は合うが、裏張りと上向きの粉の判定が逆になる）
    I = r['i']; tc = c0[I[:, 0]]; nf = r['nao'][:, :3].astype(float); ura = 0
    ST = [('hips', 'chest'), ('chest', 'head')] + [(a + s_, b_ + s_) for s_ in 'LR' for a, b_ in (('arm', 'fore'), ('fore', 'hand'), ('thigh', 'shin'), ('shin', 'foot'))]; SA = np.array([J0[a] for a, _ in ST]); SB = np.array([J0[b_] for _, b_ in ST]); SB[1] = [0, 1.75, .01]; SD = SB - SA
    for q in np.unique(tc):
        t = np.flatnonzero(tc == q); x = np.unique(I[t]); P = p[I[t]]; key = np.unique(np.round(p[x] / 2e-4).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); mp = np.zeros(n, int); mp[x] = key; f = mp[I[t]]; e = np.sort(np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]], 1); e = e[e[:, 0] != e[:, 1]]; cn = np.unique(e, axis=0, return_counts=True)[1]; fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); m = P.mean(1)
        if (cn == 1).mean() < .01: g = ((m - m.mean(0)) * fn).sum() < 0   # 閉じた塊：中身の体積の符号
        else:
            h = m[:, None] - SA; tt = np.clip((h * SD).sum(2) / (SD * SD).sum(1), 0, 1); v = h - tt[..., None] * SD; k_ = np.linalg.norm(v, axis=2).argmin(1); k_[:] = np.bincount(k_).argmax(); v = v[np.arange(len(m)), k_]; g = (v * fn).sum() < 0
        if g: I[t] = I[t][:, [0, 2, 1]]; r['nao'][x, :3] = np.clip(-r['nao'][x, :3].astype(int), -127, 127); ura += len(t)
    r['i'] = I; r['ura'] = ura / len(I)
    r['si'], r['sw'] = tume(W); r['yu'] = bool((r['si'][r['sw'] > 0] >= 21).any()); return r, info
if __name__ == '__main__':
    A = [a for a in sys.argv[1:] if a[:2] != '--']; L = A[0].split(',') if A else SOROI + [f[:-5] for f in sorted(os.listdir(YO)) if f[:2] == 'h_' and f.endswith('.json')]; T = os.environ.get('GU_TMP', '/tmp/gu_moto') + '/'; os.makedirs(T, exist_ok=True)
    for na in L:
        d = YO
        if '--ima' not in sys.argv:
            d = T
            for e in ('.json', '.bin'): open(T + na + e, 'wb').write(subprocess.run(['git', 'show', f'{MOTO}:choso/dev/shisan/assets/yoroi/{na}{e}'], cwd=H, capture_output=True, check=True).stdout)
        r = yoroi(na, d); r, info = omomi(r, not na.startswith('h_')); r['j'].pop('yu', 0)
        if r['yu']: r['j']['yu'] = 1
        kaku(na, r); u = {}
        for k, kat, *_ in info.values(): u[k] = u.get(k, 0) + 1
        print(na, u, '内向きだった三角 %.0f%%' % (100 * r['ura']))
