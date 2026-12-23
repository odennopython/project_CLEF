"""場所の音。実録（Storm Arwen の嵐、ヴィスワ川の岸、裏庭の虫。すべて CC0：docs/16-sound.md）と計算（nature.py）から、下地（beds）と点の音（amb）を作る
python build_amb.py beds|shots"""
import build_sfx as B; from build_sfx import *
import nature as N
from pack import enc, G, FR
from scipy.ndimage import uniform_filter1d
RIV = 'sea-and-river-wave-sounds'; AR = 'storm-arwen-2022'
def st(slug, pat='*', a=0, d=None): f = find(slug, pat)[0]; SRC.add(slug); x = rd(f, False); return x[int(a * SR):int((a + d) * SR) if d else None].copy()
def mo(slug, pat='*'): SRC.add(slug); return rd(find(slug, pat)[0])
def eq2(x, **k): return np.stack([eq(x[:, c], **k) for c in range(2)], 1)
two = lambda x, d=.013: np.stack([x, np.roll(x, int(d * SR))], 1)
def til(x, sec, X=.8):  # 短い録音を重ねながら繋ぐ（無音の谷を作らない）。毎回ちがう所から入る
    n = int(sec * SR); k = int(min(X * SR, len(x) // 3)); r = np.random.default_rng(len(x)); y = np.zeros(n + len(x) + k, np.float32); p = 0; up = np.sin(np.linspace(0, np.pi / 2, k)).astype(np.float32)
    while p < n + k: a = int(r.uniform(0, len(x) * .3)); z = x[a:].copy(); z[:k] *= up; z[-k:] *= up[::-1]; y[p:p + len(z)] += z[:len(y) - p]; p += len(z) - k
    return y[k:n + k]
def level(x, target, comp=.5, win=1.5):  # 録音の中の大きな波を均し、目標の大きさへ
    from orch import lufs
    e = np.sqrt(uniform_filter1d((x ** 2).mean(1).astype(np.float64), int(win * SR))) + 1e-6; m = np.median(e); g = np.where(e > m, (e / m) ** -comp, (e / m) ** (-comp * .4)); y = x * g[:, None]; y = y * 10 ** ((target - lufs(y)) / 20); return np.clip(np.tanh(y * 1.05) / 1.05, -.95, .95).astype(np.float32)
def night(r, T):  # 沈み森の夜：裏庭の虫（実録）と、遠近に置いた蛙（計算）
    cr = eq(til(clean(np.concatenate([rd(f) for f in find('cricket-sounds')]), .8), T), hp=1500); sw = eq(til(np.concatenate([rd(f) for f in find('swamp-environment-audio', 'cricket_*')]), T), hp=700); L = [f for f in find('random-sounds-samples') if 'ricket' in f] if os.path.isdir(find.__globals__['O'] + '/random-sounds-samples') else []; ng = norm(cr) * .6 + norm(sw) * .3; SRC.update(['cricket-sounds', 'swamp-environment-audio'])
    if L: ng = ng + norm(eq(til(rd(L[0]), T), hp=900)) * .5; SRC.add('random-sounds-samples')
    ng = two(ng.astype(np.float32), 23.3)
    for k in range(int(T * .5)): x = N.far(np.concatenate([norm(N.frog(r)), np.zeros(SR, np.float32)]), 'marsh', round(r.uniform(-1, 1), 1), .75, r.uniform(900, 3000)); a = int(r.uniform(0, T - 6) * SR); p = r.uniform(.2, .8); m = min(len(x), len(ng) - a); ng[a:a + m] += (x[:m] * r.uniform(.1, .5) * np.array([p, 1 - p])).astype(np.float32)
    return ng
def beds():
    os.makedirs(G, exist_ok=True); J = json.load(open(G + '/index.json')); D = J['beds'] = {}; r = np.random.default_rng(8); T = 90
    ar = st(AR); riv = st(RIV, '*', 60, T); w1 = np.stack([mo('wind1', 'wind1'), mo('wind1', 'wind3')], 1); SRC.add('low-rumbling')
    lr = (lambda: norm(til(eq(mo('low-rumbling'), lp=180), T))) if os.path.isdir(find.__globals__['O'] + '/low-rumbling') else (lambda: norm(eq(noise(r, T), hp=30, lp=90)))
    L = {'wind': (lambda: level(eq2(ar, hp=45), -27, .5), 3.6), 'high': (lambda: level(np.tile(eq2(w1, hp=420, lp=3200), (2, 1)), -33, .2), 3.6), 'hiss': (lambda: level(eq2(ar, hp=3200), -36, .3), 3.),
      'sea': (lambda: level(N.far(N.ocean(r, T, .25), 'shore', 0., .35, 1500), -29, .35), 4.), 'surf': (lambda: level(N.ocean(r, T, 1., eq2(riv, hp=300)), -26, .2), 4.), 'flow': (lambda: level(eq2(riv, hp=120, shelf=(2500, 6)) + .02 * eq2(np.stack([noise(r, T) for _ in range(2)], 1), hp=700, lp=5000), -25, .4), 2.5),
      'marsh': (lambda: level(night(r, T), -34, .4), 3.5), 'deep': (lambda: level(norm(N.far(N.ocean(r, T, .35), 'rift', 0., .9, 1100)) + .4 * two(lr()), -28, .3), 4.), 'ember': (lambda: level(N.fire(r, T), -35, .4), 3.)}
    for nme, (f, X) in L.items(): x = f(); m = len(x) // FR * FR; b = enc(x[:m], f'{G}/bed_{nme}.mp3', 96, 2); D[nme] = dict(f=f'bed_{nme}.mp3', fb=288, sec=round(m / SR, 3), bytes=b, x=X); print(nme, D[nme], flush=True)
    json.dump(J, open(G + '/index.json', 'w'), separators=(',', ':'), ensure_ascii=False); json.dump(sorted(SRC), open(f'{B.OUT}/amb/src_beds.json', 'w'))
def shots():
    r = np.random.default_rng(12); f = lambda x, a, d, i=.6, o=1.2: fade(x[int(a * SR):int((a + d) * SR)], None, o, i); ar = mo(AR)
    e = uniform_filter1d(np.abs(ar), 2 * SR)[::SR]; g = []; [g.append(int(i)) for i in np.argsort(-e) if 3 < i < len(e) - 5 and all(abs(i - j) > 7 for j in g)]; put('amb', 'gust', [f(eq(ar, hp=70), i - 2.5, 5., 1.6, 2.4) for i in g[:5]], -21, 5., 2., keep=True)
    ic = GLASS(); put('amb', 'saltcrack', [lay((eq(ps(head(ic[i % 5]), -3 + i), hp=700)[:int((.14 + .05 * i) * SR)], 0), (eq(ps(head(ic[(i + 2) % 5]), 2), hp=1500)[:int(.09 * SR)], -8, .1 + .06 * i)) for i in range(5)], -30, .6, .15)
    put('amb', 'frog', [N.far(np.concatenate([norm(N.frog(r)), np.zeros(int(.6 * SR), np.float32)]), 'marsh', 0., .55, 3200).mean(1) for _ in range(6)], -30, 1.9, .4, keep=True)
    put('amb', 'reed', [fade(eq(ps(x, -2), hp=180, lp=9000), 1.6, .5, .15) for x in sorted(RUSTLE(), key=len)[-6:]], -31, 1.6, .5, keep=True)
    br = [orc('bdrub', i) for i in range(4)]; put('amb', 'boom', [lay((norm(eq(ps(orc('bd', 11 + i % 3), -9 - i), lp=170)), 0), (norm(eq(ps(DROP(i), -8), lp=260)), -6, .05), (norm(eq(ps(ss(BFH, '*rock_falling*')[i], -10), lp=900)), -14, .3)) for i in range(4)], -22, 5., 2.)
    cb = [orc('cym_bow', i) for i in range(4)]; gs = [orc('gongscr', i) for i in range(2)]; put('amb', 'moan', [lay((norm(fade(eq(ps(x, -14 - 2 * i), hp=50, lp=1500), 8, 3, 2)), 0), (norm(fade(eq(ps(br[i], -7), lp=700), 7, 2.5, 1.5)), -3, .4)) for i, x in enumerate([cb[0], cb[2], gs[0], gs[1]])], -26, 8., 3., keep=True)
    put('amb', 'ice', [lay((norm(fade(eq(ps(CREAK(a, 1.6), -10), hp=45, lp=2600), None, 1.2, .1)), 0), (norm(eq(ps(head(ic[i]), -14), lp=3500)), -8, .3), (norm(fade(eq(ps(cb[1], -20), lp=900), 5, 2, 1)), -10)) for i, a in enumerate((.2, 2.5, 3.6, 4.6))], -23, 6., 2., keep=True)
    # 潮：引くとき＝足もとの水が砂利を撫でて走り去り、遠くで崩れ、最後に滴りと静けさ。満ちるとき＝遠い低鳴りが先に来て、押し寄せ、岩を洗って落ち着く
    riv = mo(RIV); T = 24.; sea = N.ocean(r, 100., .8).mean(1); cav = N.far(N.ocean(r, 100., .4), 'rift', 0., .9, 1300).mean(1); t = np.arange(int(T * SR)) / SR; cut = lambda x, a, p=0: ps(x[int(a * SR):int((a + T * 1.6) * SR)], p)[:len(t)]; I = lambda xs, ys: np.interp(t, xs, ys); wv = WAVES()
    fall = norm(eq(cut(riv, 100, 1), hp=300)) * I([0, 1.2, 5, 9, 17, 24], [0, .8, 1, .55, .12, 0]) + norm(cut(sea, 20, -5)) * I([0, 1, 6, 14, 24], [0, 1, .7, .2, 0]) + .7 * norm(cut(eq(riv, hp=900), 30)) * I([0, 2, 6, 12, 20], [0, .6, 1, .4, 0]) + .5 * norm(cut(cav, 40, -7)) * I([0, 3, 9, 16, 24], [0, .4, .9, .4, 0]) + .35 * norm(N._bubbles(r, len(t), 900 * I([0, 1, 5, 12, 18], [0, .4, 1, .3, 0]), 1500, 6500, (.001, .005)))
    for i in range(16): a = int((9 + 14 * (i / 16) ** .8 + R.uniform(0, .4)) * SR); q = norm(DRIP(R, (620, 840, 1150, 480, 980, 720)[i % 6])) * .12 * (1 - i / 22); fall[a:a + len(q)] += q[:max(0, len(fall) - a)]
    rise = norm(eq(noise(R, T), hp=28, lp=95)) * I([0, 1.5, 4, 9, 20], [0, .9, 1, .3, 0]) * .8 + norm(cut(sea, 55, -4)) * I([0, 2, 5, 9, 18, 24], [0, .35, 1, .7, .25, 0]) + norm(eq(cut(riv, 200, -4), hp=90)) * I([0, 1.5, 4.5, 8, 16, 24], [0, .3, 1, .6, .15, 0]) + .8 * norm(cut(cav, 5, -4)) * I([0, 3, 7, 14, 24], [0, .5, 1, .5, 0])
    for i, a in enumerate((2.6, 4.1, 5.2, 7.4, 10.5, 14.2)): q = norm(ps(wv[i], -2)) * (.7 - .08 * i); k = int(a * SR); q = q[:len(rise) - k]; rise[k:k + len(q)] += q
    put('amb', 'tide_fall', [fall.astype(np.float32)], -13, T, 3., keep=True); put('amb', 'tide_rise', [rise.astype(np.float32)], -11, T, 3., keep=True); json.dump(sorted(SRC), open(f'{B.OUT}/amb/src.json', 'w'))
if __name__ == '__main__':
    for a in sys.argv[1:] or ['shots', 'beds']: globals()[a]()
