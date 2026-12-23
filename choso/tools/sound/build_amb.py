"""場所の音。実録（radio aporee の野外録音＝公有、Storm Arwen ほか＝CC0。docs/16-sound.md）から、下地（beds）と点の音（amb）を作る
python build_amb.py beds|shots"""
import build_sfx as B; from build_sfx import *
from pack import enc, G, FR
from scipy.ndimage import uniform_filter1d
SEA, CAV, NIGHT, COAST, FIRE = 'aporee_61695_70974', 'aporee_61033_70158', 'aporee_31997_36745', 'aporee_54114_61850', 'aporee_18640_21643'
def st(slug, pat, a=0, d=None):
    f = find(slug, pat)[0]; SRC.add(slug); x = rd(f, False); return x[int(a * SR):int((a + d) * SR) if d else None].copy()
def eq2(x, **k): return np.stack([eq(x[:, c], **k) for c in range(2)], 1)
def level(x, target, comp=.5, win=1.5):  # 録音の中の大きな波（風のたたき・車など）を均し、目標の大きさへ
    e = np.sqrt(uniform_filter1d((x ** 2).mean(1).astype(np.float64), int(win * SR))) + 1e-6; m = np.median(e); g = np.where(e > m, (e / m) ** -comp, (e / m) ** (-comp * .4)); y = x * g[:, None]; from orch import lufs; y = y * 10 ** ((target - lufs(y)) / 20); return np.clip(np.tanh(y * 1.05) / 1.05, -.95, .95).astype(np.float32)
def beds():
    os.makedirs(G, exist_ok=True); J = json.load(open(G + '/index.json')); D = J['beds'] = {}
    ar = st('storm-arwen-2022', '*'); wa = st('windy-ambient-noise', '*', 20, 120); sea = st(SEA, 'rec', 40, 130); riv = st('sea-and-river-wave-sounds', '*', 60, 90); cav = st(CAV, 'rec', 20, 120); fire = st(FIRE, 'rec', 10, 110); fr = st(NIGHT, 'rec', 60, 110); rf = st(COAST, 'rec', 40, 110); w1 = np.stack([s('wind1', 'wind1'), s('wind1', 'wind3')], 1)
    n = lambda *L: min(len(x) for x in L); k = n(ar, wa); L = {
      'wind': (level(eq2(ar[:k], hp=45) + .5 * eq2(wa[:k], hp=60), -27, .5), 3.6), 'high': (level(np.tile(eq2(w1, hp=420, lp=3200), (2, 1)), -33, .2), 3.6), 'hiss': (level(eq2(ar, hp=3200) , -36, .3), 3.), 'sea': (level(eq2(sea, hp=40, lp=1400), -29, .35), 4.), 'surf': (level(eq2(sea, hp=70), -26, .2), 4.),
      'flow': (level(eq2(riv, hp=120, shelf=(2500, 6)) + .35 * eq2(sea[:len(riv)], hp=900), -25, .4), 2.5), 'marsh': (level(eq2(fr, hp=140)[:n(fr, rf)] + .5 * eq2(rf, hp=300)[:n(fr, rf)], -34, .4), 3.5), 'deep': (level(eq2(cav, hp=30), -28, .3), 4.), 'ember': (level(eq2(fire, hp=90), -35, .4), 3.) }
    for nme, (x, X) in L.items(): m = len(x) // FR * FR; b = enc(x[:m], f'{G}/bed_{nme}.mp3', 96, 2); D[nme] = dict(f=f'bed_{nme}.mp3', fb=288, sec=round(m / SR, 3), bytes=b, x=X); print(nme, D[nme])
    json.dump(J, open(G + '/index.json', 'w'), separators=(',', ':'), ensure_ascii=False)
def shots():
    f = lambda x, a, d, i=.6, o=1.2: fade(x[int(a * SR):int((a + d) * SR)], None, o, i); mo = lambda slug, pat: rd(find(slug, pat)[0]); ar = mo('storm-arwen-2022', '*'); SRC.add('storm-arwen-2022'); SRC.update([SEA, CAV, NIGHT])
    e = uniform_filter1d(np.abs(ar), 2 * SR)[::SR]; top = [int(i) for i in np.argsort(-e) if 3 < i < len(e) - 5]; g = []; [g.append(i) for i in top if all(abs(i - j) > 7 for j in g)]; put('amb', 'gust', [f(eq(ar, hp=70), i - 2.5, 5., 1.6, 2.4) for i in g[:5]], -21, 5., 2., keep=True)
    ic = GLASS(); put('amb', 'saltcrack', [lay((eq(ps(head(ic[i % 5]), -3 + i), hp=700)[:int((.14 + .05 * i) * SR)], 0), (eq(ps(head(ic[(i + 2) % 5]), 2), hp=1500)[:int(.09 * SR)], -8, .1 + .06 * i)) for i in range(5)], -30, .6, .15)
    nf = mo(COAST, 'rec'); hp = eq(nf, hp=250, lp=2600); ev = [(p, a, b) for a, b, p in events(hp, gap=.3, thr=.35, floor=.12, maxlen=1.6)]; ev.sort(reverse=True); print('frog', len(ev)); put('amb', 'frog', [clean(eq(nf[a:b], hp=200), 1.2) for p, a, b in ev[2:8] if b - a > .1 * SR] or [f(nf, 5, 1.)], -30, 1.6, .25, keep=True)
    ru = ss('20-rustles-dry-leaves', '*'); put('amb', 'reed', [fade(eq(ps(x, -2), hp=180, lp=9000), 1.6, .5, .25) for x in sorted(ru, key=len)[-6:]], -31, 1.6, .5, keep=True)
    br = [orc('bdrub', i) for i in range(4)]; put('amb', 'boom', [lay((norm(eq(ps(orc('bd', 11 + i % 3), -9 - i), lp=170)), 0), (norm(eq(ps(DROP(i), -8), lp=260)), -6, .05), (norm(eq(ps(ss('75-cc0-breaking-falling-hit-sfx', '*rock_falling*')[i], -10), lp=900)), -14, .3)) for i in range(4)], -22, 5., 2.)
    cb = [orc('cym_bow', i) for i in range(4)]; gs = [orc('gongscr', i) for i in range(2)]; put('amb', 'moan', [lay((norm(fade(eq(ps(x, -14 - 2 * i), hp=50, lp=1500), 8, 3, 2)), 0), (norm(fade(eq(ps(br[i], -7), lp=700), 7, 2.5, 1.5)), -3, .4)) for i, x in enumerate([cb[0], cb[2], gs[0], gs[1]])], -26, 8., 3., keep=True)
    put('amb', 'ice', [lay((norm(fade(eq(ps(CREAK(a, 1.6), -10), hp=45, lp=2600), None, 1.2, .1)), 0), (norm(eq(ps(head(ic[i]), -14), lp=3500)), -8, .3), (norm(fade(eq(ps(cb[1], -20), lp=900), 5, 2, 1)), -10)) for i, a in enumerate((.2, 2.5, 3.6, 4.6))], -23, 6., 2., keep=True)
    # 潮：引くとき＝足もとの水が砂利を撫でて走り去り、遠くで崩れ、最後に滴りと静けさ。満ちるとき＝遠い低鳴りが先に来て、押し寄せ、岩を洗って落ち着く
    riv, sea, cav = mo('sea-and-river-wave-sounds', '*'), mo(SEA, 'rec'), mo(CAV, 'rec'); T = 24.; t = np.arange(int(T * SR)) / SR; cut = lambda x, a, stp=0: ps(x[int(a * SR):int((a + T * 1.6) * SR)], stp)[:len(t)]; I = lambda xs, ys: np.interp(t, xs, ys); grv = s('sea-and-river-wave-sounds', '*'); gr = cut(eq(grv, hp=900), 30); wv = WAVES()
    fall = norm(eq(cut(riv, 100, 1), hp=300)) * I([0, 1.2, 5, 9, 17, 24], [0, .8, 1, .55, .12, 0]) + norm(cut(sea, 90, -5)) * I([0, 1, 6, 14, 24], [0, 1, .7, .2, 0]) + .7 * norm(gr) * I([0, 2, 6, 12, 20], [0, .6, 1, .4, 0]) + .5 * norm(cut(cav, 40, -7)) * I([0, 3, 9, 16, 24], [0, .4, .9, .4, 0]); dr = ss_drips(); 
    for i in range(16): a = int((9 + 14 * (i / 16) ** .8 + R.uniform(0, .4)) * SR); q = dr[i % len(dr)] * .12 * (1 - i / 22); fall[a:a + len(q)] += q[:max(0, len(fall) - a)]
    rise = norm(eq(noise(R, T), hp=28, lp=95)) * I([0, 1.5, 4, 9, 20], [0, .9, 1, .3, 0]) * .8 + norm(cut(sea, 200, -4)) * I([0, 2, 5, 9, 18, 24], [0, .35, 1, .7, .25, 0]) + norm(eq(cut(riv, 200, -4), hp=90)) * I([0, 1.5, 4.5, 8, 16, 24], [0, .3, 1, .6, .15, 0]) + .8 * norm(cut(cav, 90, -4)) * I([0, 3, 7, 14, 24], [0, .5, 1, .5, 0])
    for i, a in enumerate((2.6, 4.1, 5.2, 7.4, 10.5, 14.2)): q = norm(ps(wv[i], -2)) * (.7 - .08 * i); k = int(a * SR); rise[k:k + len(q)] += q[:len(rise) - k]
    put('amb', 'tide_fall', [fall.astype(np.float32)], -13, T, 3., keep=True); put('amb', 'tide_rise', [rise.astype(np.float32)], -11, T, 3., keep=True)
def ss_drips(): return [DRIP(R, f, k) for f, k in ((620, 1), (840, .8), (1150, 1.2), (480, .7), (980, 1), (720, 1.4))]
if __name__ == '__main__':
    for a in sys.argv[1:] or ['shots', 'beds']: globals()[a]()
    if os.path.isdir(f'{B.OUT}/amb'): json.dump(sorted(SRC), open(f'{B.OUT}/amb/src.json', 'w'))
    print(REG)
