"""種の声の検査。耳の代わり：技の聞き分け（はじめの0.35秒。元の音と、小さなスピーカーの音で）、形が文法どおりか、組どうしの違い。python kiku_koe.py [組…]
当てっこ：二つ目の録りを聞いて、一つ目の録りの中から同じ技を選べるか。今ある組は、元の技と足した技をまぜて当てる（KOE=詰める前の npy の場所）"""
import sys, os, glob, itertools, numpy as np
from clips import SR
S = os.environ['SND_WORK'] + '/sfx'; W = ('tate', 'yoko', 'tsuki', 'tsukami', 'nage', 'ji'); G = sys.argv[1:] or ['kara', 'mushi', 'hebi', 'tori', 'ushi', 'numa', 'ki', 'iwa']; bad = 0; n = 0
rd = lambda g, w, i=1: np.load(f'{S}/v_{g}/{w}_{i}.npy'); db = lambda v: 20 * np.log10(v + 1e-6)
def mel(x, sec=.35):
    x = np.pad(x[:int(sec * SR)], (0, max(0, int(sec * SR) - len(x)))); k = 1024; Z = np.stack([np.abs(np.fft.rfft(x[i:i + k] * np.hanning(k))) for i in range(0, len(x) - k, 512)]); f = np.fft.rfftfreq(k, 1 / SR); e = np.geomspace(90, 9000, 25); m = np.stack([Z[:, (f >= a) & (f < b)].mean(1) if ((f >= a) & (f < b)).any() else Z[:, np.argmin(abs(f - a))] for a, b in zip(e[:-1], e[1:])], 1); d = db(m); return np.clip(d - d.max(), -50, 0)
def iro(x):  # 声の質：全体の、帯ごとの強さ
    X = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); e = np.geomspace(80, 9000, 19); m = 10 * np.log10(np.array([X[(f >= a) & (f < b)].sum() for a, b in zip(e[:-1], e[1:])]) + 1e-9); return np.maximum(m - m.max(), -45)
def env(x, w=.02): k = int(w * SR); m = len(x) // k; return np.sqrt((x[:m * k] ** 2).reshape(m, k).mean(1))
def cen(x):  # 重心（対数）
    X = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); k = (f > 80) & (f < 9000); return float(np.exp((X[k] * np.log(f[k])).sum() / X[k].sum()))
def ok(c, s):
    global bad, n; n += 1
    if not c: bad += 1; print('   ×', s)
from scipy.signal import butter, sosfilt
def chiisai(x): return sosfilt(butter(1, 350, 'high', fs=SR, output='sos'), sosfilt(butter(4, 200, 'high', fs=SR, output='sos'), x)).astype(np.float32)
def kage(x):  # ざらつきに左右されない形：八つの帯×七つの時刻にならす
    m = 10 ** (mel(x) / 20); T = len(m) // 7; m = np.stack([m[i * T:(i + 1) * T].mean(0) for i in range(7)]); m = np.stack([np.sqrt((m[:, b:b + 3] ** 2).mean(1)) for b in range(0, 24, 3)], 1); d = db(m); return np.maximum(d - d.max(), -40)
def ate(name, A, B):  # A・B：{技: 音} の一つ目と二つ目
    for tag, f in (('元', lambda x: x), ('小', chiisai)):
        a, b = {k: kage(f(x)) for k, x in A.items()}, {k: kage(f(x)) for k, x in B.items()}; w = []
        for k in b: d = sorted((float(np.sqrt(((b[k] - a[q]) ** 2).mean())), q) for q in a); o = next(v for v, q in d if q != k); me = next(v for v, q in d if q == k); w.append((round(o / max(me, .1), 2), k, d[0][1] if d[0][1] != k else next(q for v, q in d if q != k))); ok(o > me * 1.1, f'{name}（{tag}）{k} を {w[-1][2]} と取り違える {me:.1f}／{o:.1f}')
        print('  当てっこ', name, tag, '一番あぶない', sorted(w)[:2])
MM = {}
for g in G:
    X = {w: rd(g, 'tell_' + w) for w in W}; F = {w: mel(X[w]) for w in W}; D = sorted((float(np.sqrt(((F[a] - F[b]) ** 2).mean())), a, b) for a, b in itertools.combinations(W, 2)); MM[g] = np.mean([iro(X[w]) for w in W], 0)
    V = [float(np.sqrt(((F[w] - mel(rd(g, 'tell_' + w, 2))) ** 2).mean())) for w in W]
    e = {w: env(X[w]) for w in W}; h = lambda w: (X[w][:len(X[w]) // 3], X[w][-len(X[w]) // 2:-len(X[w]) // 6]); c = {w: [cen(q) for q in h(w)] for w in W}
    print(g, '近い技', [(round(d, 1), a, b) for d, a, b in D[:3]], '同じ技の二つ', round(max(V), 1), '長さ', {w: round(len(X[w]) / SR, 2) for w in W}, '重心', {w: [int(q) for q in c[w]] for w in W}, '頂dB', round(max(db(np.abs(x).max()) for x in X.values()), 1), flush=True)
    ok(D[0][0] > 7, f'{g} 技が近い {D[0]}'); ok(c['tate'][1] > c['tate'][0] * 1.08, g + ' 縦が上がらない'); ok(c['yoko'][1] < c['yoko'][0] * .92, g + ' 横が下がらない'); a = e['tate']; ok(a[len(a) // 2:].mean() > a[:len(a) // 3].mean() * 1.1, g + ' 縦が強まらない')
    a = e['tsuki']; m = a[int(.13 / .02):int(.19 / .02)].min(); ok(m < .45 * min(a[:6].max(), a[9:].max()), g + ' 突きが二つに割れない'); a = e['tsukami']; ok(a[-8:].max() > 2.5 * a[:8].mean() and len(a) * .02 < .75, g + ' 掴みが吸う形でない'); ok(np.mean(c['nage']) > 1.4 * np.mean(c['ji']), g + ' 投げが高くない'); ok(max(np.abs(x).max() for x in X.values()) < 1., g + ' 割れ')
    ate(g, X, {w: rd(g, 'tell_' + w, 2) for w in W})
    for w in ('alert', 'hurt', 'die', 'idle'): ok(os.path.exists(f'{S}/v_{g}/{w}_1.npy'), g + w)
K = os.environ.get('KOE')
if K and len(sys.argv) < 2:
    for g in ('soldier', 'giant', 'diver', 'monk', 'hound'): L = lambda i: {os.path.basename(p)[5:-6]: np.load(p) for p in sorted(glob.glob(f'{K}/v_{g}/tell_*_{i}.npy'))}; ate(g, L(1), L(2))
R = sorted((round(float(np.sqrt((((MM[a] - MM[a].mean()) - (MM[b] - MM[b].mean())) ** 2).mean())), 1), a, b) for a, b in itertools.combinations(G, 2))
if R: [print(f'   {g:6}', ' '.join(f'{v:4.0f}' for v in MM[g] - MM[g].mean())) for g in G]; print('組どうしの近い順', R[:5]); ok(R[0][0] > 4, f'組が似ている {R[0]}')
print(f'見た点 {n} 不合格 {bad}'); sys.exit(1 if bad or n < 10 * len(G) else 0)
