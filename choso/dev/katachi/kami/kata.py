# 神々の形を起こす道具（docs/77）：防具の道具（../yoroi.py）に、距離の式からの造形と、武器の書き出しを足した物
#  使い方：python3 kata.py <project_soul の写し> 着る物の名… ／ python3 kata.py <写し> -w 武器の名…（名が無ければ全部）
#  着る物は assets/kami/yo/、武器と置き物は assets/kami/w/ へ書く。形の式は sets.py（着る物）と buki.py（武器・盾・扉）
import sys, os, json, numpy as np
from skimage.measure import marching_cubes
import fast_simplification as FS
HERE = os.path.dirname(os.path.abspath(__file__)); MOTO9 = os.path.abspath(sys.argv[1]); ARG = sys.argv[2:]; DST = os.path.join(HERE, '../../shisan/assets/kami/'); TMP = os.environ.get('KAMI_TMP', '/tmp/kami_kata/')
os.makedirs(TMP + 'nana/yo', exist_ok=True); os.makedirs(DST + 'yo', exist_ok=True); os.makedirs(DST + 'w', exist_ok=True)
src = open(os.path.join(HERE, '../yoroi.py')).read(); a = "S='/tmp/claude-0/s/678062605581/scratchpad/omoi/'"; assert a in src
src = src.replace(a, f"S={TMP!r}").replace("S+f'hm/assets/chars/", f"{MOTO9 + '/assets/chars/'!r}+f'").replace("exec(open(S+'nana/yoroi_sets.py').read())", ''); sys.argv = [sys.argv[0]]; exec(src)
import re
t9 = open(os.path.join(HERE, '../yoroi_sets.py')).read(); t9 = re.split(r'\n(?=if __name__|for \w+ in sys\.argv|SETS ?=|import sys)', t9)[0]
# 揃いの本体は要らない。小道具（suri・tama・k_・s_・d_・maedate の形など）だけ借りる
keep = []; on = 0
for l in t9.split('\n'):
    if re.match(r'(def (k_|s_|d_|suri|tama|yaiba|hinowa|mikazuki)\b|arc=|SH=)', l): on = 1; keep.append(l)
    elif re.match(r'\S', l): on = 0
    elif on: keep.append(l)
exec('\n'.join(keep))
# ================= 距離の式（すべて配列で受ける） =================
sin, cos, pi, hyp = np.sin, np.cos, np.pi, np.hypot; mn = np.minimum; mx = np.maximum; ab = np.abs; clip = np.clip
def L3(p, c=(0, 0, 0)): return np.sqrt((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2)
def cap(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb; a = np.array(a, float); b = np.array(b, float); d = b - a; t = clip(sum((p[i] - a[i]) * d[i] for i in range(3)) / max(1e-9, (d * d).sum()), 0, 1); return np.sqrt(sum((p[i] - a[i] - d[i] * t) ** 2 for i in range(3))) - (ra + (rb - ra) * t)
def box(p, c, r, e=0.): q = [ab(p[i] - c[i]) - r[i] + e for i in range(3)]; return np.sqrt(sum(mx(x, 0) ** 2 for x in q)) + mn(mx(mx(q[0], q[1]), q[2]), 0) - e
def ell(p, c, r): q = np.sqrt(sum(((p[i] - c[i]) / r[i]) ** 2 for i in range(3))); return (q - 1) * min(r)
def tor(p, c, R, r, ax=2): u = [p[i] - c[i] for i in range(3)]; w = u.pop(ax); return hyp(hyp(*u) - R, w) - r
def cyl(p, c, r, h, ax=1): u = [p[i] - c[i] for i in range(3)]; w = u.pop(ax); return mx(hyp(*u) - r, ab(w) - h)
def sm(a, b, k=.02): h = clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)   # なめらかに繋ぐ
def rot(p, ax, a, c=(0, 0, 0)):
    q = [p[i] - c[i] for i in range(3)]; i, j = [(1, 2), (2, 0), (0, 1)][ax]; ca, sa = cos(a), sin(a); u, v = q[i] * ca + q[j] * sa, -q[i] * sa + q[j] * ca; q[i], q[j] = u, v; return [q[k] + c[k] for k in range(3)]
def fold(p, n): a = np.arctan2(p[0], p[2]); s = 2 * pi / n; a = (a + s / 2) % s - s / 2; r = hyp(p[0], p[2]); return [r * sin(a), p[1], r * cos(a)]
def curve(p, L, r):
    L = np.asarray(L, float); r = np.broadcast_to(r, (len(L),)); d = 9.
    for i in range(len(L) - 1): d = mn(d, cap(p, L[i], L[i + 1], r[i], r[i + 1]))
    return d
def ns(x, y, z):  # 値の雑音
    f = lambda t: t * t * (3 - 2 * t); X, Y, Z = np.broadcast_arrays(x, y, z); i, j, k = np.floor(X), np.floor(Y), np.floor(Z); u, v, w = f(X - i), f(Y - j), f(Z - k); h = lambda a, b, c: (lambda s: s - np.floor(s))(sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453); g = lambda a, b, t: a + (b - a) * t
    return g(g(g(h(i, j, k), h(i + 1, j, k), u), g(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), g(g(h(i, j, k + 1), h(i + 1, j, k + 1), u), g(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w)
def mesh(f, lo, hi, h, cap9=None):  # 式 → 網（点・面・外向きの法線）。cap9：面の上限
    lo, hi = np.array(lo, float), np.array(hi, float); N = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(N[i]) * h for i in range(3)]; G = np.meshgrid(*ax, indexing='ij'); F = np.broadcast_to(np.asarray(f(G), float), N).copy()
    for a in range(3): s = [slice(None)] * 3; s[a] = 0; F[tuple(s)] = mx(F[tuple(s)], h); s[a] = -1; F[tuple(s)] = mx(F[tuple(s)], h)
    if F.min() >= 0: raise SystemExit('形が無い')
    V, I, _, _ = marching_cubes(F, 0., spacing=(h, h, h)); V = V + lo; I = I[:, ::-1] if np.einsum('ij,ij->i', np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]), V[I].mean(1)).sum() < 0 else I
    if cap9 and len(I) > cap9: V, I = FS.simplify(V.astype(np.float32), I.astype(np.int32), target_count=cap9, agg=4); V = V.astype(float)
    e = h * .4; g = lambda d: np.asarray(f([V[:, i] + d[i] for i in range(3)]), float); n = np.stack([g((e, 0, 0)) - g((-e, 0, 0)), g((0, e, 0)) - g((0, -e, 0)), g((0, 0, e)) - g((0, 0, -e))], 1); return V, I, nz(n)
def Me_sdf(s, f, lo, hi, h, mat, W, cap9=4000, wear=70, am3=1):  # 式の形を、骨に付ける。陰は式そのものから取る
    V, I, n = mesh(f, lo, hi, h, cap9); ao = 0
    for t in (.012, .03, .06): ao = ao + clip(np.asarray(f([V[:, i] + n[:, i] * t for i in range(3)])) / (t * .8), 0, 1)
    ao = .25 + .75 * ao / 3; rd = clip(-np.asarray(f([V[:, i] - n[:, i] * .012 for i in range(3)])) / .012, 0, 1); u = np.where(ab(n[:, 2]) >= ab(n[:, 0]), V[:, 0], V[:, 2]); s.add(V, np.stack([u, 0 * u + .35], 1), np.stack([0 * u + mat, wear + 150 * (1 - rd), 0 * u + 100, 0 * u + am3], 1), W, I, ao)
Me.sdf = Me_sdf
GRP = lambda *k: k
# ================= 武器と置き物の書き出し（遊びの武器の形式。28B/点） =================
#  P：[式, 質] の並び。質：0 鋼 1 鉄 2 青銅 3 木 4 革 5 縄 6 骨 7 塩(白い石) 9 氷 11 布 12 金 14 石 15 火。pat は 質+16*n（3＝研いだ刃）
def buki(name, b, h, P, cap9=9000, tsuru=None, kusari=None, uti=None, fukasa=(.012, .03, .06)):  # tsuru：(弦の x, 半分の長さ)。遊びの側が引く線
    f = lambda p: __import__('functools').reduce(mn, [g(p) for g, _ in P]); V, I, n = mesh(f, *b, h, cap9); D = np.stack([np.broadcast_to(g([V[:, i] for i in range(3)]), len(V)) for g, _ in P]); mt = np.array([m for _, m in P])[D.argmin(0)]; ao = 0
    for t in fukasa: ao = ao + clip(np.asarray(f([V[:, i] + n[:, i] * t for i in range(3)])) / (t * .8), 0, 1)
    ao = .30 + .70 * ao / 3; u = np.where(ab(n[:, 2]) >= ab(n[:, 0]), V[:, 0], V[:, 2]); thin = clip(1 - (-np.asarray(f([V[:, i] - n[:, i] * .010 for i in range(3)])) / .010), 0, 1)   # 薄い縁ほど擦れて光る
    ed = clip(.30 + .35 * ns(V[:, 0] * 9, V[:, 1] * 5, V[:, 2] * 9) + .6 * thin, 0, 1); ed = np.where((mt == 49) & (name == 'ch_souzao'), mn(ed, .52), ed); hz = 0 * mt; na9 = np.round(ao * 127)
    if kusari: hz = np.where(V[:, 1] > kusari, np.clip(np.round(255 * (V[:, 1] - kusari) / (V[:, 1].max() - kusari)), 1, 255), 0)   # しなる所：根もとから先へ
    if uti: hz = np.clip(np.round(255 * np.asarray(uti([V[:, i] for i in range(3)]))), 0, 255)   # 内側の印（空守の残骸）
    if tsuru:  # 弦：七つの節、五角。真ん中ほど大きく引かれる
        x0, ye = tsuru[0], tsuru[-1]; yl = tsuru[1] if len(tsuru) > 2 else ye; Y = np.concatenate([np.linspace(-yl, 0, 4), np.linspace(0, ye, 4)[1:]]); A9 = np.arange(5) / 5 * 2 * pi; Q = np.array([[x0 + .0024 * cos(a), y, .0024 * sin(a)] for y in Y for a in A9]); N9 = np.array([[cos(a), 0, sin(a)] for y in Y for a in A9]); W9_ = np.repeat(np.round(255 * (1 - ab(Y) / np.where(Y < 0, yl, ye))), 5); k0 = len(V)
        J = [[k0 + i * 5 + a, k0 + i * 5 + 5 + a, k0 + i * 5 + (a + 1) % 5] for i in range(6) for a in range(5)] + [[k0 + i * 5 + 5 + a, k0 + i * 5 + 5 + (a + 1) % 5, k0 + i * 5 + (a + 1) % 5] for i in range(6) for a in range(5)]
        V = np.concatenate([V, Q]); n = np.concatenate([n, N9]); I = np.concatenate([I, np.array(J)]); u = np.concatenate([u, Q[:, 0]]); mt = np.concatenate([mt, np.full(35, 5)]); ed = np.concatenate([ed, np.zeros(35)]); hz = np.concatenate([hz, W9_]); na9 = np.concatenate([na9, np.full(35, 120)])
    k = len(V); assert k < 65536
    buf = V.astype(np.float32).tobytes() + np.stack([u, V[:, 1]], 1).astype(np.float32).tobytes() + np.concatenate([np.round(n * 127), na9[:, None]], 1).astype(np.int8).tobytes() + np.stack([mt, np.round(ed * 255), hz, 0 * mt], 1).astype(np.uint8).tobytes() + I.astype(np.uint16).tobytes()
    open(DST + 'w/' + name + '.bin', 'wb').write(buf); j = {'v': k, 'i': int(I.size), 'len': round(float(V[:, 1].max()), 3), 'lo': [round(float(x), 3) for x in V.min(0)], 'hi': [round(float(x), 3) for x in V.max(0)], 'mats': sorted({int(x) & 15 for x in mt})}; json.dump(j, open(DST + 'w/' + name + '.json', 'w')); print(name, '点', k, '三角', len(I), len(buf) // 1024, 'KB', j['mats'], j['lo'], j['hi'], flush=True)
def kaku(name, fn): m = Me(); fn(m); koshi_tsumu(m); OUT9 = DST + 'yo/'; globals()['OUT'] = OUT9; m.out(name)
if __name__ == '__main__':
    W9 = '-w' in ARG; ARG = [a for a in ARG if a != '-w']; g = globals(); exec(open(os.path.join(HERE, 'buki.py' if W9 else 'sets.py')).read(), g); W9 and exec(open(os.path.join(HERE, 'soubi.py')).read(), g); T9 = {**g['BUKI'], **g['SOUBI']} if W9 else g['SETS']
    for k in (ARG or T9): (lambda q: buki(k, *q) if isinstance(q, tuple) else q())(T9[k]()) if W9 else kaku(k, T9[k])
