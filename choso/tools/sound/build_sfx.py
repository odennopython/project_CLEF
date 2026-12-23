"""効果音の一式を作る。python build_sfx.py [組の名前...] → 作業場/sfx/<組>/<名前>.npy と sfx_src.json（何を重ねたか）
組: step foley swing impact guard water world。声は build_voice.py、息は build_breath.py"""
import sys, os, json, re, numpy as np
from fx import *
from clips import desc, strikes, W
from orch import BANK, smp, bell as modal_bell
OUT = os.environ.get('SND_WORK', '/tmp/claude-0/s/678062605581/scratchpad/sound') + '/sfx'; REG = {}; SRC = set()
def s(slug, pat): 
    f = find(slug, pat); assert f, (slug, pat); SRC.add(slug); return rd(f[0])
def ss(slug, pat='*', quiet=0.): r = [rd(f) for f in find(slug, pat)]; assert r, (slug, pat); SRC.add(slug); return [x for x in r if np.abs(x).max() > quiet and len(x) > 1500]
def orc(k, i): x = np.array(smp(BANK[k]['s'][i % len(BANK[k]['s'])]['f'])); SRC.add('VSCO 2 CE / VCSL: ' + k); return x.mean(1).astype(np.float32)
def one(x, m=.24): a, b, p = events(x, gap=.06, thr=.2, floor=.08, maxlen=m)[0]; return fade(x[a:min(len(x), a + int(m * SR))], None, .05)  # 最初の一打だけ
def quiet(L, fl=-46): r = [x for x in L if desc(x)['floor'] <= fl]; return r or L  # 地の雑音が多い録音を外す
TH = dict(impact=.3, guard=.3, step=.16)
def contact(x):  # 足が着く瞬間を先頭6msに合わせる（水や砂は手前の擦れが長く、着地の絵より遅れて聞こえていた）
    i = int(np.argmax(np.abs(x) > .4 * np.abs(x).max())); j = i - int(.006 * SR)
    if j <= 0: return x
    y = x[j:].copy(); k = int(.003 * SR); y[:k] *= np.linspace(0, 1, k); return y
def put(pack, name, clips, target=-14, dur=None, out=.04, keep=False):
    os.makedirs(f'{OUT}/{pack}', exist_ok=True)
    for i, x in enumerate(clips):
        x = eq(x, hp=28); x = x if keep else head(x, TH.get(pack, .08)); x = contact(x) if pack == 'step' and name != 'scuff' else x; y = lev(fade(x, dur, out), target); np.save(f'{OUT}/{pack}/{name}_{i + 1}.npy', y); 
    REG.setdefault(pack, []).append((name, len(clips)))
R = np.random.default_rng(11); pick = lambda L, i: L[i % len(L)]
VEH = 'fantasy-weapons-and-apparel-sfx-library'

# ---- 出典を確かめた素材だけで作る部品 ----
def vm(pat):  # VSCO 2 CE の雑多な打音・擦り音
    import glob as g; f = sorted(g.glob(glob_(W + '/vsco/VSCO-2-CE-master/Miscellania Raw/Misc 1/') + pat + '.wav')); SRC.add('VSCO 2 CE / VCSL: ' + pat); return [rd(x) for x in f]
def glob_(p): return p.replace('[', '[[]')
BFH = '75-cc0-breaking-falling-hit-sfx'
SH = '68-workshop-sounds'
def single(y):  # 次の一打が始まる手前で切る（弾きの音に二打目が混じっていた）
    from clips import env; e, h = env(y, .005); p = int(np.argmax(e[:40])); lo = e[p]; cut = len(e)
    for i in range(p + 4, len(e)):
        lo = min(lo, e[i])
        if e[i] > 3.5 * lo and e[i] > .06 * e[p]: cut = i - 1; break
    return fade(y[:max(int(.08 * SR), cut * h)], None, min(.12, cut * h / SR * .4))
def hits(name, k=6, dur=.8): x = s(SH, 'workshop - ' + name); return [single(y) for y in strikes(x, gap=.2, dur=dur, k=2.)[:k]]  # 工房の実録から一打ずつ
def WOOD(): return [decay(x, .5, .05) for x in hits('wood on wood thuds', 6) + hits('wood hammering', 8) + hits('wood on concrete', 3) + ss(SH, '*wood cl*') + quiet(ss(BFH, '*wood_breaking*') + ss(BFH, '*wood_falling*') + ss('80-cc0-rpg-sfx', 'wood_0*'))]
def WHIT(): return ss(BFH, '*wood_hit*') + ss('80-cc0-rpg-sfx', 'item_wood*') + [orc('logd', i) for i in range(3)]
def GRAINS(seed, sec=.26, n=90, lo=1200, hi=7000, d=.006, press=.45):  # 粒の足音（計算）：踏み込みと、体重が抜ける時の二つの山に、短い割れを散らす
    g = np.random.default_rng(900 + seed); y = np.zeros(int((sec + .05) * SR), np.float32)
    for k in range(n):
        t0 = abs(g.normal(0, sec * .16)) if g.random() > press else sec * .5 + g.normal(0, sec * .13); i = int(np.clip(t0, 0, sec) * SR); f = np.exp(g.uniform(np.log(lo), np.log(hi))); m = int(d * 6 * SR); t = np.arange(m) / SR
        c = np.sin(2 * np.pi * f * t + g.uniform(0, 6)) * .5 + g.standard_normal(m) * .5; j = min(m, len(y) - i); y[i:i + j] += (c * np.exp(-t / (d * g.uniform(.3, 1.3))) * g.lognormal(0, .8))[:j]
    return eq(y, hp=lo * .5, lp=min(hi * 1.5, 16000))
def GRAVEL(n=12):  # 砂利：小石の実録（自作の明言あり）＋粒の計算。他人の録音だった雪と砂利の足音は外した
    st = ss('80-cc0-rpg-sfx', 'stones_0*'); rf = ss('75-cc0-breaking-falling-hit-sfx', '*rock_falling*')
    return [lay((norm(GRAINS(i, .24, 60, 900, 5200, .005)), 0), (norm(fade(head(pick(st, i), .3), .22, .1)), -4), (norm(fade(eq(ps(head(pick(rf, i), .3), 3), hp=500), .24, .12)), -8, .02)) for i in range(n)]
def SNOW(n=14): return [lay((norm(GRAINS(50 + i, .3, 260, 700, 4200, .0035, .6)), 0), (norm(eq(GRAINS(80 + i, .3, 120, 250, 900, .012, .6), lp=1400)), -5)) for i in range(n)]
def CLAP(): return hits('wood clap', 2) + hits('wood clap 2', 2) + ss('100-cc0-sfx', 'wooden_0*')  # 乾いた木の当たり
def MEAT():  # 肉：工房の鈍い槌（芯）＋鈍い当たり＋泥の潰れ。前の実録は元の出典を確かめられず外した
    lo = hits('low hammering', 6); d = [s('75-cc0-breaking-falling-hit-sfx', f'bfh1_hit_{i:02d}') for i in (7, 6, 8, 2)]; m = ss('25-cc0-mud-sfx', 'mud_0[345]*') + ss('80-cc0-creture-sfx-2', 'slime_07')
    return [lay((norm(ps(head(lo[i], .3), i % 3 - 1)), 0), (norm(single(head(d[i], .3))), -3), (norm(eq(ps(head(pick(m, i), .3), -3), lp=4200)), -4, .004)) for i in range(4)]
def STONE(i=0):  # 石：実録の一打＋石の短い固有振動（計算）
    return lay((norm(head(s('75-cc0-breaking-falling-hit-sfx', 'bfh1_rock_hit_01'), .3)), 0), (norm(modal(910 * 1.06 ** i, [(1, 1, .05), (1.71, .8, .04), (2.93, .7, .03), (4.4, .5, .02), (6.1, .3, .015)], .12)), -7), (norm(head(pick(ss('80-cc0-rpg-sfx', 'stones_0*'), i), .3)), -6, .003))
_pan = None
def PAN():  # 鉄の当たり：VSCO の金物打音・制動輪・金床、rubberduck の金属、Kenney の鍋
    global _pan
    if _pan is None: _pan = [x for t in zip(vm('metal_hit*'), [orc('brakeh', i) for i in range(8)] + [orc('anv', i) for i in range(5)]) for x in t] + ss(BFH, '*metal_hit*') + ss('50-rpg-sound-effects', 'metalPot*')
    if len(_pan) < 40: W1 = [x for n in ('metal hammering 2', 'metal hammering 3', 'metal hammering 5_2', 'metal hammering 6', 'metal hammering') for x in hits(n, 3, 1.)]; R1 = [x for n in ('01', '04', '05', '06', '07', '09', '10', '12') for x in ss('100-cc0-sfx', 'metal_' + n)]; _pan = [x for t in zip(R1 * 3, W1, _pan) for x in t] + _pan; _pan = [single(x[:int(1.6 * SR)]) if len(x) > 2000 else x for x in _pan]  # 重い鉄は rubberduck の実録、硬い鉄は工房の実録、間に管弦の金物
    SRC.update(['VSCO 2 CE / VCSL: metal_hit*', 'VSCO 2 CE / VCSL: brakeh', 'VSCO 2 CE / VCSL: anv', BFH, '50-rpg-sound-effects']); return [x.copy() for x in _pan]
def PING(): return [eq(ps(head(x), 3), hp=1800) for x in sorted(ss(VEH, 'sword-knife-clash-*'), key=len)[4:9]]
def KEYS(): return ss(SH, '*jingle*') + ss(SH, '*tool clatter*') + ss('50-rpg-sound-effects', 'handleCoins*') + ss('80-cc0-rpg-sfx', 'lock_0*')
def CHAIN():  # 鎖：VSCO の鎖の擦りを区切った物と rubberduck の鎖
    o = []
    for x in vm('chain*'): x = clean(x, .4); o += [fade(x[a:a + int(1.8 * SR)], None, .25, .05) for a in range(0, max(1, len(x) - int(1.8 * SR)), int(1.8 * SR))]
    return [x for x in o if len(x) > SR][:6] + [fade(x, 1.8, .3) for x in ss(SH, '*jingle*') if len(x) > SR] + ss('80-cc0-rpg-sfx', 'chain_0*')
def BONE(): return [eq(ps(head(x)[:int(.25 * SR)], -4), hp=90, lp=4200) for x in WOOD()]
def HISS(rng, sec, f=2600): t = np.arange(int(sec * SR)) / SR; return (eq(noise(rng, sec), hp=f * .4, lp=f * 3, o=1) * np.minimum(1, t / .04) * np.exp(-t / (sec * .35)) * (1 + .25 * np.interp(t * 30, np.arange(int(sec * 30) + 2), rng.standard_normal(int(sec * 30) + 2)))).astype(np.float32)
def RUSTLE(): return [eq(ps(x, st), hp=250, lp=9500) for st in (-4, -7) for x in ss('50-rpg-sound-effects', 'bookFlip*') + ss('80-cc0-rpg-sfx', 'book_0*')]
def GLASS(): return ss('75-cc0-breaking-falling-hit-sfx', '*glass_breaking*') + vm('glass_break*')
def DROP(i=0): x = ss('75-cc0-breaking-falling-hit-sfx', '*rock_hit*') + ss('80-cc0-rpg-sfx', 'item_stone*'); return ps(head(x[i % len(x)]), -7)
def SCRAPE(sec): x = clean(vm('brick_scrape')[0], .5); return stretch(x, sec / (len(x) / SR)) if len(x) < sec * SR else x[:int(sec * SR)]
_cr = None
def CREAK(a, d):  # 軋み：Kenney と rubberduck の短い軋みを、低く長く引き伸ばして繋ぐ
    global _cr
    if _cr is None: L = ss('50-rpg-sound-effects', 'creak*') + [x[int(.1 * SR):] for x in ss('50-rpg-sound-effects', 'doorOpen*')]; L = [norm(fade(stretch(x, 1.7), None, .12, .05)) for x in L]; _cr = np.concatenate(L * 3)
    SRC.add('50-rpg-sound-effects'); return fade(_cr[int(a * SR):int((a + d) * SR)], None, .1, .03)
def DRIP(rng, f, k=1.):  # 滴：水に閉じた泡の鳴り（ミナートの共鳴。縮むほど高くなる）＋小さな飛沫
    t = np.arange(int(.22 * SR)) / SR; fr = f * (1 + 1.6 * np.clip(t - .012, 0, 1) / .12 * k); y = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / .028) * np.minimum(1, t / .002); z = eq(noise(rng, .22), hp=2500) * np.exp(-t / .006) * .25; return (y + z).astype(np.float32)
def WAVES():  # 一つずつの波（計算。実録は許諾の都合で外した：docs/16 の欠陥一覧）に、実録の川の寄せを薄く足す
    from nature import wave; r = np.random.default_rng(21); L = eq(rd(find('sea-and-river-wave-sounds')[0]), hp=250); SRC.add('sea-and-river-wave-sounds'); o = []
    for i in range(8): w = wave(r, .6 + .12 * i, 1., 5.).mean(1); a = int((20 + 31 * i) * SR); o.append(lay((norm(w), 0), (norm(L[a:a + int(4.5 * SR)]) * np.hanning(int(4.5 * SR)).astype(np.float32), -9, .3)))
    return o
def FIRE(sec, seed=0):
    from nature import fire; r = np.random.default_rng(31 + seed); x = fire(r, sec).mean(1); sp = ss('80-cc0-rpg-sfx', 'spell_fire_0*'); return lay((norm(x), 0), *[(norm(eq(ps(sp[(seed + k) % len(sp)], -9), lp=1500)), -14, 1.2 * k) for k in range(int(sec / 1.6))])[:int(sec * SR)]

def step():
    boots = [one(clean(x, .6)) for p in ('step-*', 'jump-0[13]') for x in ss(VEH, 'boots-leather-' + p)]; ken = ss('50-rpg-sound-effects', 'footstep0*'); sand = eq(s('water-splash-and-sand-footsteps', 'sand_footsteps*'), hp=140); sev = strikes(sand, gap=.3, dur=.42, k=2.5); print('sand', len(sev))
    B = lambda i, st=0: head(ps(pick(boots, i), st)); K = lambda i, st=0: head(ps(pick(ken, i), st)); snow = SNOW(); dry = [clean(x, .6) for x in ss('4-dry-snow-steps')]; gr0 = GRAVEL(); gl = GLASS(); wt = ss('9-wet-snow-steps')
    grit = lambda i, h: eq(clean(head(pick(sev, i)), .6), hp=h)
    put('step', 'stone', [lay((norm(K(i, 1)), 0), (norm(B(i, 1)), -3), (norm(grit(i, 2200)), -13, .003), (norm(eq(head(pick(gr0, i)), hp=2600)), -17, .02)) for i in range(10)], -20, .36)
    put('step', 'sand', [lay((norm(eq(clean(head(pick(sev, i)), .7), shelf=(5000, -4))), 0), (norm(eq(head(pick(gr0, i + 5)), hp=600, lp=5500)), -9, .015), (norm(B(i, -2)), -9)) for i in range(10)], -22, .34, .1)
    put('step', 'salt', [lay((norm(eq(ps(head(pick(snow, i)), 5), hp=350)), -1), (norm(ps(head(pick(gr0, i)), 4 + i % 3)), -5, .008), (norm(clean(head(pick(wt, i), .25), .9)), -5), (norm(eq(ps(head(pick(gl, i)), -2 + i % 3), hp=2500, lp=11000)[:int(.09 * SR)]), -20, .03 + .01 * (i % 4)), (norm(B(i, -1)), -8)) for i in range(8)], -21, .46)
    mud = [head(x) for n in (3, 4, 5, 8, 12, 14, 17, 24) for x in ss('25-cc0-mud-sfx', f'mud_{n:02d}')]
    put('step', 'mud', [lay((eq(ps(pick(mud, i), -2), lp=7000), -3), (B(i, -3), -2), (eq(ps(pick(mud, i + 3), 1), hp=700, lp=9000), -11, .11)) for i in range(8)], -21, .5)
    gr = gr0
    put('step', 'gravel', [lay((eq(clean(head(pick(gr, i), .3), .8), shelf=(2500, 5)), 0), (B(i, -1), -7)) for i in range(8)], -20, .46)
    wd = ss('75-cc0-breaking-falling-hit-sfx', '*wood_hit*'); wk = WHIT(); ck = ss('50-rpg-sound-effects', 'creak*')
    put('step', 'wood', [lay((eq(ps(head(pick(wd, i)), [0, 2, -2, 1][i % 4]), lp=5000), 2), (B(i), -4), (eq(ps(head(pick(wk, i)), -4), hp=120, lp=3000), -9), *([(eq(ps(pick(ck, i), -4), lp=3500), -27, .05)] if i % 4 == 3 else [])) for i in range(8)], -20, .5)
    put('step', 'snow', [lay((norm(head(pick(dry, i), .3)), 0), (norm(ps(clean(head(pick(wt, i), .25), .9), (i % 3 - 1) * 1.5)), -3), (norm(pick(snow, i)), -7, .004), (B(i, -4), -4)) for i in range(8)], -22, .62)
    ru = RUSTLE()
    put('step', 'grass', [lay((norm(fade(eq(ps(head(pick(ru, i)), -4), lp=7500), .3, .15)), 0), (norm(fade(eq(ps(head(pick(ru, i + 7)), -7), lp=5000), .3, .15)), -4, .03), (norm(B(i, -2)), -4)) for i in range(8)], -24, .42)
    pan = PAN(); met = [decay(ps(x, -7), .12) for x in pan[1:9:2]]
    put('step', 'iron', [lay((B(i, 1), 0), (decay(eq(ps(head(pick(pan, i)), -9), hp=140, lp=3800), .22), -9), (ps(head(pick(met, i)), 0), 0)) for i in range(6)], -20, .4)
    sp = [ps(head(x), st) for n, st in ((6, -2), (9, 0), (10, 0), (15, -3), (14, -4), (12, -5)) for x in ss('40-cc0-water-splash-slime-sfx', f'splash_{n:02d}')]; ws = [x for n in (3, 8, 5, 1) for x in ss('40-cc0-water-splash-slime-sfx', f'splash_{n:02d}')]
    put('step', 'wet', [lay((eq(pick(sp, i), hp=350, shelf=(6000, -6)), 0), (eq(head(pick(ws, i)), hp=900, shelf=(5000, -8)), -8, .01)) for i in range(6)], -22, .42)
    big = [head(s('water-splash-and-sand-footsteps', 'splash1_0')), head(s('water-splash-and-sand-footsteps', 'splash2_0')), head(s('skippy-fish-water-sound-collection', 'swim'))]; wv = [head(x, .3) for x in WAVES()]
    put('step', 'wade', [lay((eq(ps(pick(big, i), [-3, -1, -5, 1, -4, -2][i]), shelf=(4000, -5)), -2), (ps(head(pick(wv, i)), 2)[:int(.9 * SR)], -6, .06), (eq(ps(pick(sp, i), -7), lp=3500), -4)) for i in range(6)], -20, .95, .3)
    put('step', 'land', [lay((B(i, -4), 0), (K(i, -4), -2), (thump(R, 85, 42, .3, .22), -7)) for i in range(4)], -17, .5)
    put('step', 'scuff', [lay((grit(i + 4, 400), 0), (eq(ps(pick(boots, i), 2), hp=300), -8)) for i in range(5)], -26, .3, .12)

def foley():
    bk = KEYS()[:7] + ss('80-cc0-rpg-sfx', 'lock_0*') + ss(VEH, 'belt-buckle*') + ss(VEH, 'sheath-buckle*'); pan = sorted(PAN(), key=len); cloc = sorted(ss(VEH, 'sword-knife-clash-*'), key=len)[:14]
    dull = lambda x, st, t: decay(eq(ps(head(x), st), hp=180, lp=5200), t)
    put('foley', 'plate', [lay((dull(pick(pan, i * 2), -5 + i % 5, .10), -3), (decay(ps(head(pick(bk, i)), -7 + i % 4), .14), -6, .003), (decay(eq(ps(head(pick(cloc, i)), -8), lp=7000), .07), -10, .012 * (i % 3))) for i in range(12)], -29, .22)
    put('foley', 'plate_big', [lay((dull(pick(pan, i * 3 + 1), -8 + i, .2), 0), (dull(pick(pan, i * 3 + 4), -4, .13), -4, .045), (ps(head(pick(bk, i)), -5), -10, .02), (dull(pick(pan, i + 9), -2, .1), -8, .11 + .02 * i)) for i in range(6)], -23, .34, .1)
    ch = ss('80-cc0-rpg-sfx', 'chain_0*') + ss('50-rpg-sound-effects', 'handleCoins*')
    put('foley', 'mail', [decay(eq(ps(pick(ch, i), [-5, -7, -3, -6, -4][i % 5]), hp=900, lp=9500)[int((.05 * (i // 5)) * SR):], .32) for i in range(10)], -32, .3, .1)
    le = ss(VEH, 'quiver-leather-squeeze*') + ss(VEH, 'sheath-squeeze*') + ss('50-rpg-sound-effects', 'handleSmall*'); 
    def grain(x, k, ln): e, h = np.abs(x), int(ln * SR); c = np.convolve(e, np.ones(h), 'valid')[::200]; j = int(np.argsort(-c)[min(len(c) - 1, k * 6)]) * 200; return fade(x[j:j + h], None, ln * .4, ln * .2)
    put('foley', 'leather', [eq(clean(ps(grain(pick(le, i), i % 3, .26), -3), .8), hp=160, lp=8500) for i in range(14)], -33, .32, .1, keep=True)
    cl = ss('50-rpg-sound-effects', 'cloth*'); cl = [x for x in cl]
    put('foley', 'cloth', [eq(ps(grain(pick(cl, i), i % 4, .22), -1 - i % 3), hp=110, lp=6500, shelf=(1200, 4)) for i in range(12)], -33, .3, .1, keep=True)
    dr = ss('50-rpg-sound-effects', 'dropLeather')
    put('foley', 'cloth_big', [lay((eq(ps(pick(cl, i), -3 - i % 2), shelf=(1500, 4)), 0), (ps(dr[0], -2 + i), -6, .10), (eq(pick(cl, i + 2), hp=300), -5, .2)) for i in range(5)], -23, .62, .15)
    gr = ss(VEH, 'seax-sheathe*') + ss(VEH, 'seax-unsheathe-01*')
    put('foley', 'grip', [eq(fade(head(ps(pick(gr, i), 1)), .16, .08), hp=150, lp=6000) for i in range(5)], -30, .2)
    put('foley', 'draw', [clean(x, .5) for x in ss(VEH, 'knife-unsheathe-0[234]')], -20, .7, .2)
    fl = ss(VEH, 'arrow-feathers*'); put('foley', 'cape', [eq(ps(pick(cl, i), -5), hp=60, lp=2600) for i in range(6)], -31, .5, .25)
    bot = s('liquid-bottle-drink-set', '*') if find('liquid-bottle-drink-set') else None
    put('foley', 'taut', [lay((norm(eq(ps(pick(le, 3 + i), -7), hp=150, lp=3500)), -6), (modal(392, [(1, .6, .5), (2.01, .4, .35), (3.03, .25, .22), (4.98, .1, .12)], .6), -3)) for i in range(2)], -23, .6, .3)
    put('foley', 'kneel', [lay((eq(ps(cl[i % len(cl)], -4), shelf=(1500, 3)), 0), (dull(pan[i + 3], -8, .16), -9, .18), (ps(dr[0], -5), -2, .30), (fade(pick(le, i * 3), .6, .3), -14, .12)) for i in range(3)], -24, 1.1, .3)

W10 = dict(dagger=(6, .16, 1), straight=(2.5, .24, 1), curved=(3.5, .26, 1), great=(-1.5, .34, 1), colossal=(-7, .50, 1), axe=(0, .28, .5), hammer=(-3.5, .32, 0), spear=(4, .24, .7), anchor=(-10, .62, .25), whip=(7, .22, 0))
def swing():
    sw = {i: s('swish-bamboo-stick-weapon-swhoshes', f'swosh-{i:02d}') for i in (3, 5, 7, 8, 10, 11, 12, 14, 15, 16, 17, 18, 20, 22, 24, 26, 13)}; ks = list(sw.values()); blade = [clean(x, .6) for x in ss(VEH, 'sword-thermos-scrape-0[2345]')]; sh = ss('20-sword-sound-effects-attacks-and-clashes', 'sword.*')
    for w, (st, ln, sharp) in W10.items():
        L = []
        for i in range(4):
            a, b = pick(ks, i * 3 + int(ln * 10)), pick(ks, i * 5 + 2); x = ps(fade(a, None, .05, .01), st - 1 + .6 * i); y = ps(fade(b, None, .05, .01), st + 4)
            n = max(int(ln * 1.5 * SR), 1); t = np.linspace(0, 1, n); air = eq(noise(R, ln * 1.5), hp=1400 * 2 ** (st / 14), lp=8200 * 2 ** (st / 20), o=1) * np.exp(-((t - .42) / .17) ** 2); lo = eq(noise(R, ln * 1.5), hp=60, lp=320 * 2 ** (st / 12)) * np.exp(-((t - .46) / .2) ** 2)
            P = [(norm(x), 0), (norm(y), -7, ln * .12), (norm(air), -11), (norm(lo), -9 - st * .55)]
            if sharp: z = pick(blade, i); j = int((.4 + .3 * i) * SR); g = eq(ps(z, st * .4)[j:j + n], hp=3800) ; g = g * np.exp(-((np.linspace(0, 1, len(g)) - .5) / .2) ** 2); P.append((norm(g), -21 + 4 * sharp))
            if w == 'anchor': c = CHAIN()[1]; P.append((eq(ps(c, -5), lp=5000)[:int(.7 * SR)] * np.hanning(int(.7 * SR)), -15))
            L.append(lay(*P))
        put('swing', w, L, -19 - (st > 4) * 2 + (st < -5) * 3, ln * 1.9, ln * .5)

def impact():
    meat = MEAT(); hp_ = ss('75-cc0-breaking-falling-hit-sfx', '*bfh1_hit*'); spl = ss('40-cc0-water-splash-slime-sfx', 'slime_*'); rv = [ps(x, -4) for n in (3, 4, 5, 12, 14, 17, 18, 24) for x in ss('25-cc0-mud-sfx', f'mud_{n:02d}')] + [ps(x, -3) for x in ss('80-cc0-rpg-sfx', 'creature_slime*')]; bone = BONE()
    clash = sorted(ss(VEH, 'sword-knife-clash-*'), key=len); pan = PAN(); rock = ss('75-cc0-breaking-falling-hit-sfx', '*rock_hit*') + ss('75-cc0-breaking-falling-hit-sfx', '*rock_breaking*') + ss('80-cc0-rpg-sfx', 'stones_0*'); wood = WOOD(); wh = ss('75-cc0-breaking-falling-hit-sfx', '*wood_hit*') + CLAP() + ss('80-cc0-rpg-sfx', 'item_wood*'); fall = ss('75-cc0-breaking-falling-hit-sfx', '*rock_falling*'); anv = [orc('anv', i) for i in range(9)]; brk = [orc('brakeh', i) for i in range(8)]
    print('rip', len(rv), 'clash', len(clash), 'wood', len(wood))
    for w, (st, ln, sharp) in W10.items():
        h = np.clip((6 - st) / 16, 0, 1)  # 0軽い..1重い
        body = lambda i: (thump(R, 150 - 80 * h, 58 - 24 * h, .22 + .35 * h, .14 + .3 * h), -13 + 9 * h); down = -2 - 5 * h
        # 肉：最初に刃の当たり（鋭さ）、すぐ下に体の重さ、遅れて濡れた音。続く布と骨
        put('impact', 'flesh_' + w, [decay(lay((norm(ps(head(pick(meat, i)), down * .5)), 0), (norm(single(ps(head(pick(hp_, i * 5 + int(10 * h))), down))), -3 + 2 * h), body(i), (norm(single(ps(head(pick(rv, i * 3 + int(4 * h))), -1))), -9 + 3 * sharp, .008), (norm(eq(single(ps(head(pick(spl, i)), down * .4)), hp=250)), -12, .028), (norm(single(head(pick(bone, i + int(6 * h))))), -15 + 8 * h, .012)), .5 + .3 * h, .16 + .12 * h) for i in range(4)], -10 + 2 * h, .45 + .4 * h, .15)
        put('impact', 'metal_' + w, [lay((norm(ps(head(pick(clash, i * 4 + 3)), -5 * h)), -1), (norm(decay(ps(head(pick(pan, i * 5 + int(9 * h))), -8 * h), .5 + .8 * h)), -5 + 4 * h), (norm(decay(ps(head(pick(anv if h < .6 else brk, i + 3)), -4 * h), .7)), -14 + 6 * h), body(i)) for i in range(4)], -11 + 2 * h, .8 + .6 * h, .3)
        put('impact', 'stone_' + w, [lay((norm(ps(head(STONE(i)), down * .6 + i - 1)), 0), (norm(ps(head(pick(rock, i)), down * .5)), -4), (norm(decay(eq(ps(head(pick(clash, i * 3)), -2), hp=1500), .25)), -9 - (10 if not sharp else 0)), body(i), (norm(eq(pick(fall, i), hp=300)), -20 + 7 * h, .09)) for i in range(4)], -12 + 2 * h, .6 + .6 * h, .25)
        put('impact', 'wood_' + w, [lay((norm(single(ps(head(pick(wh, i)), down * .5))), 0), (norm(single(ps(head(pick(wood, i * 7 + int(8 * h))), down * .5))), -5 + 3 * h, .004), body(i)) for i in range(4)], -12 + 2 * h, .6 + .4 * h, .2)
    put('impact', 'crit', [lay((norm(head(meat[1])), 0), (thump(R, 90, 32, .7, .55), -2), (norm(ps(head(pick(rv, 5)), -4)), -3, .01), (norm(ps(head(bone[2]), -4)), -4, .03), (norm(eq(ps(spl[2], -4), hp=120)), -5, .09), (norm(ps(blade_(), -3)), -12, .02))], -8, 1.5, .4)
    put('impact', 'crit_out', [lay((norm(ps(pick(rv, 9 + i), -2)), 0), (norm(eq(ps(spl[4 + i], -3), hp=150)), -3, .05), (norm(blade_()), -11)) for i in range(2)], -12, 1.0, .4)
    put('impact', 'stagger', [lay((norm(ps(head(pick(pan, 9)), -9)), 0), (thump(R, 80, 30, .9, .7), -1), (norm(ps(head(wood[4]), -5)), -6, .02), (norm(ps(head(fall[1]), -4)), -10, .16))], -9, 1.6, .5)
    put('impact', 'slam', [lay((norm(ps(head(orc('taiko', 13 + i)), -5 - i)), -3), (thump(R, 62, 26, 1.1, .9), 0), (norm(ps(head(pick(rock, i)), -7)), -3, .004), (norm(DROP(i)), -3), (norm(eq(ps(pick(fall, i * 2), -3), hp=200)), -9, .12), (norm(eq(ps(pick(fall, i * 2 + 1), -5), hp=200)), -13, .4)) for i in range(4)], -7, 2.2, .8)
    su = lay((norm(eq(noise(R, .5), hp=40, lp=420)), 0), (norm(eq(ps(s('swish-bamboo-stick-weapon-swhoshes', 'swosh-31'), -8), lp=900)), -4)); su = su[:int(.32 * SR)]; put('impact', 'suck', [(su * np.linspace(0, 1, len(su)) ** 3).astype(np.float32)], -13, .32, .004, keep=True)
def blade_(): return clean(s(VEH, 'knife-unsheathe-03'), .5)

def guard():
    clash = sorted(ss(VEH, 'sword-knife-clash-*'), key=len); lg = clash[-9:]; pan = dict(zip((10, 32, 11, 33, 21, 26, 23, 27, 8, 2), PAN())); wood = WOOD(); wh = CLAP()
    # 弾き：一番短く、一番澄んだ音。刃の当たり＋小さな鐘。鐘の部分音は「鐘の動機」の D と A
    chime = lambda f: modal(f, [(1, .9, 1.5), (2, .6, 1.1), (2.4, .35, .9), (3.0, .4, .8), (4.17, .3, .5), (5.43, .22, .35), (6.8, .14, .25)], 1.7)
    put('guard', 'parry', [lay((norm(single(ps(head(lg[i]), .5 * i))), 0), (norm(head(pan[(26, 27, 32, 26)[i]])), -4), (chime((1174.7, 1174.7, 1760, 1174.7)[i]), -13, .001), (chime(587.3), -19, .001), (thump(R, 170, 60, .25, .16), -7)) for i in range(4)], -7, 1.9, .9)
    put('guard', 'metal', [lay((norm(decay(ps(head(pan[(10, 11, 21, 23, 8)[i]]), -4), .7)), 0), (norm(decay(ps(head(clash[i * 3]), -3), .3)), -6), (thump(R, 120, 48, .35, .25), -5), (norm(ps(head(wh[0]), -3)), -7)) for i in range(5)], -10, .9, .4)
    put('guard', 'wood', [lay((norm(ps(head(pick(wh, i)), -4)), 0), (norm(ps(head(pick(wood, i * 6 + 2)), -3)), -4), (thump(R, 110, 46, .3, .2), -4), (norm(decay(ps(head(clash[i * 2]), -2), .12)), -9)) for i in range(4)], -10, .7, .3)
    put('guard', 'break', [lay((norm(ps(head(pan[(32, 33, 2)[i]]), -7)), 0), (norm(ps(head(wood[(i * 9 + 5) % len(wood)]), -3)), -3, .012), (thump(R, 95, 30, 1.2, 1.), 0), (norm(ps(head(clash[-1 - i]), -5)), -8, .03), (norm(eq(ps(head(pick(ss('75-cc0-breaking-falling-hit-sfx', '*metal_falling*'), i)), -4), hp=200)), -9, .22)) for i in range(3)], -7, 2.4, 1.)
    put('guard', 'deflect', [lay((norm(ps(head(clash[4 + i]), 1)), 0), (norm(head(pick(PING(), i))), -5)) for i in range(4)], -13, .8, .4)

def water():
    drown = s('water-splash-and-sand-footsteps', 'drowning_0'); b = [head(s('water-splash-and-sand-footsteps', 'splash1_0')), head(s('water-splash-and-sand-footsteps', 'splash2_0')), head(s('40-cc0-water-splash-slime-sfx', 'splash_05'))]; bub = ss('40-cc0-water-splash-slime-sfx', 'bubble*'); lb = s('40-cc0-water-splash-slime-sfx', 'loop_bubbles_02'); wv = WAVES(); dv = [DRIP(R, f, k) for f, k in ((620, 1), (840, .8), (1150, 1.2), (480, .7), (980, 1), (720, 1.4))]
    put('water', 'plunge', [lay((ps(b[i], -4), 0), (ps(b[(i + 1) % 3], -8), -3, .03), (thump(R, 60, 30, .5, .4), -6), (ps(lb, -4)[int(i * SR):int((i + 2) * SR)] * np.linspace(0, 1, 2 * SR), -14, .3)) for i in range(3)], -12, 2.6, 1.2)
    put('water', 'emerge', [lay((ps(b[i], -1) * 1., 0), (eq(ps(wv[i], 2), hp=250), -4, .1), (eq(ps(b[(i + 1) % 3], 3), hp=1500), -9, .35)) for i in range(3)], -13, 2.2, 1.)
    put('water', 'bubble', [ps(x, k) for x in bub + [s('skippy-fish-water-sound-collection', 'bubbles')] for k in (-4, 0)], -26, .7, .2); put('water', 'drip', [eq(clean(x), hp=250) for x in dv[:8]] or [bub[0]], -30, 1.0, .3)
    put('water', 'wave', [clean(x, .35) for x in wv], -24, 4.0, 1.4, keep=True); put('water', 'splash', [lay((x, 0), (eq(b[i % 3], hp=600), -7)) for i, x in enumerate(ss('40-cc0-water-splash-slime-sfx', 'splash_*')[:6])], -17, 1.2, .5)
    put('water', 'choke', [fade(drown[int(a * SR):int((a + 2.4) * SR)], None, .6, .15) for a in (.0, 2.4, 4.8)], -18, 2.4, .5, keep=True)

def world():
    iron = np.concatenate([norm(x) for x in ss('50-rpg-sound-effects', 'metalLatch') + ss(BFH, '*metal_falling_0[12]*')]); winch = CHAIN(); fall = ss('75-cc0-breaking-falling-hit-sfx', '*rock_falling*'); wd = ss('50-rpg-sound-effects', 'creak*') + [CREAK(1, 1.2), CREAK(3, 1.), CREAK(5, 1.1)]
    def rumble(sec): return fade(eq(ps(SCRAPE(sec * .7), -6), lp=2200), sec, .5, .2)
    put('world', 'gate_stone', [lay((norm(rumble(4.2)), 0), (norm(fade(eq(SCRAPE(4.0), hp=200, lp=5000), 4.0, .5, .3)), -7, .1), (norm(eq(noise(R, 4.2), hp=40, lp=130)) * np.hanning(int(4.2 * SR)), -8), (norm(DROP(1)), 1, 4.05), (norm(eq(fall[0], hp=250)), -10, 1.2), (norm(eq(fall[2], hp=250)), -8, 4.2))], -12, 6., 1., keep=True)
    put('world', 'gate_iron', [lay((norm(winch[1]), -4), (norm(ps(winch[2], -3)), -5, .7), (norm(fade(ps(iron, -4), None, .55)), 0, 1.7), (norm(ps(head(PAN()[3]), -12)), -4, 1.75), (thump(R, 60, 30, .8, .7), -4, 1.75), (norm(wd[0]), -14, .3))], -12, 4.2, 1.2, keep=True)
    put('world', 'door_wood', [lay((norm(ps(wd[i], -5)), -6), (norm(ps(head(s('50-rpg-sound-effects', f'doorClose_{1 + i}')), -4)), 0, .6)) for i in range(3)], -16, 1.6, .4, keep=True)
    put('world', 'chain', [ps(clean(x, .4), -3) for x in winch[:5]], -20, 1.9, .5, keep=True)
    put('world', 'creak', [eq(ps(CREAK(a, 2.6), st), hp=60) for a, st in ((.2, -5), (2.6, -7), (3.6, -3), (.8, -10))], -26, 2.8, .9, keep=True)
    put('world', 'rockfall', [ps(x, -3) for x in fall[:5]], -20, 1.6, .5)
    bs = ss(VEH, 'arrow-*quiver*'); fe = ss(VEH, 'arrow-feathers*'); le = ss(VEH, 'sheath-squeeze*'); im = [CLAP()[3]]; sw = [s('swish-bamboo-stick-weapon-swhoshes', f'swosh-{i:02d}') for i in (11, 12, 15, 17)]
    put('world', 'bow_draw', [lay((norm(eq(ps(le[i], -6)[:int(.75 * SR)], hp=120, lp=6000)) * np.linspace(.3, 1, len(ps(le[i], -6)[:int(.75 * SR)])), 0), (norm(ps(wd[1 + i], -2)), -12, .3)) for i in range(4)], -23, .85, .15, keep=True)
    put('world', 'bow_loose', [lay((modal(118 + 8 * i, [(1, 1, .16), (2.02, .5, .1), (3.1, .3, .06), (5.2, .15, .04)], .3), 0), (norm(ps(head(sw[i]), 5)), -4, .004), (norm(head(fe[i % 3])), -12)) for i in range(4)], -15, .45, .1)
    put('world', 'arrow_by', [lay((norm(eq(ps(sw[i], 9), hp=900)), 0), (norm(eq(ps(fe[i % 3], 2), hp=2500)), -8, .02)) for i in range(4)], -20, .3, .1, keep=True)
    put('world', 'arrow_hit', [lay((norm(ps(head(im[0]), 4 + i)), 0), (modal(210 + 30 * i, [(1, 1, .18), (2.7, .4, .1)], .4), -10, .004), (norm(head(fe[i % 3])), -14, .01)) for i in range(4)], -14, .5, .15)
    put('world', 'fire', [fade(FIRE(7., i), None, .8, .8) for i in range(4)], -28, 7., .8, keep=True)
    put('world', 'drink', [lay((eq(ps(bub_(), 2), lp=5000), 0, .0), (eq(ps(bub_(1), 3), lp=5000), -1, .22), (eq(ps(bub_(), 4), lp=5000), -2, .43), (norm(ss('50-rpg-sound-effects', 'metalClick')[0]), -14, .7))], -22, 1.2, .2)
    # 残響を得る／拾う：硝子の縁を擦った音（VCSL）と遠い鐘
    gl = [orc('glass_s', i) for i in range(4)]; put('world', 'echo_gain', [lay((norm(ps(fade(gl[i][int(.5 * SR):int(2.3 * SR)], None, 1.2, .25), [0, 2, -3][i])), 0), (modal(880 * [1, 1.122, .749][i], [(1, .5, 1.4), (2.01, .2, .8)], 1.6), -10, .05)) for i in range(3)], -26, 1.9, 1., keep=True)
    put('world', 'pickup', [lay((norm(ss('50-rpg-sound-effects', 'handleSmallLeather')[0]), -2), (norm(ps(head(s('80-cc0-rpg-sfx', 'item_misc_01')), -4)), -6, .1), (norm(fade(gl[1][SR:SR * 3], None, 1., .3)), -8, .1))], -24, 2., .8)
    put('world', 'deny', [lay((norm(eq(ps(ss(VEH, 'seax-sheathe-05')[0], -2), lp=2500)), 0))], -26, .25)
    put('world', 'salt_spike', [lay((norm(ps(head(x), -3)), 0), (norm(DROP(2)), -3), (thump(R, 90, 40, .4, .3), -5)) for x in GLASS()[:3]], -12, 1.4, .4)
    put('world', 'steam', [HISS(R, 2.6 + .3 * i, 1900 + 500 * i) for i in range(4)], -22, 3., .8, keep=True)
def bub_(i=0): return ss('40-cc0-water-splash-slime-sfx', 'bubble_0[12]')[i]
def GULL(seed, calls=3, base=880):  # 海鳥（計算）。喉の鳴り：高さが跳ね上がって落ちる一声を、間を詰めながら重ねる。録音ではない（docs/16 S5）
    g = np.random.default_rng(700 + seed); y = np.zeros(int(3.4 * SR), np.float32); t0 = 0
    for k in range(calls):
        pk, wd, up, rs = g.uniform(.16, .42), g.uniform(.12, .28), g.uniform(.35, .8), g.uniform(.25, .9); d = g.uniform(.2, .55) * (1.5 if k == 0 else 1); n = int(d * SR); u = np.linspace(0, 1, n); f = base * g.uniform(.94, 1.06) * (1 + up * np.exp(-((u - pk) / wd) ** 2) - g.uniform(.15, .4) * u) * (1 + rs * .03 * np.sin(2 * np.pi * g.uniform(28, 55) * u * d + 1) * u + np.interp(u, np.linspace(0, 1, 9), g.normal(0, .015, 9))); ph = 2 * np.pi * np.cumsum(f) / SR; c = np.zeros(n)
        for h in range(1, 12): fr = f * h; c += np.sin(ph * h + .4 * np.sin(ph)) * (np.exp(-((fr - 2300) / 900) ** 2) + .55 * np.exp(-((fr - 3900) / 1100) ** 2) + .16 / h) * (fr < 15000)
        c += eq(g.standard_normal(n).astype(np.float32), hp=1800, lp=6000) * (.15 + .4 * rs * u); c *= 1 - rs * .5 * (np.sin(2 * np.pi * g.uniform(45, 80) * u * d) > .2) * u; e = np.minimum(1, u / .06) * (1 - u) ** .55; i = int(t0 * SR); y[i:i + n] += (c * e * (1 - .16 * k))[:len(y) - i]; t0 += d + g.uniform(.05, .22)
    return eq(y[:int((t0 + .1) * SR)], hp=500)
def HUM(seed, sec=5.2, f0=196):  # 張った網と綱の風鳴り（計算）：細い綱ごとの渦の音。風の強弱で高さも量も揺れる
    g = np.random.default_rng(800 + seed); n = int(sec * SR); t = np.arange(n) / SR; w = .6 + .4 * np.sin(2 * np.pi * t / sec - 1.4) + .15 * np.sin(2 * np.pi * t * .9 + seed); y = np.zeros(n)
    for r in (1, 1.34, 1.52, 2.07, 2.9): dr = np.interp(t, np.linspace(0, sec, 24), g.normal(0, .02, 24)); y += np.sin(2 * np.pi * np.cumsum(f0 * r * (.86 + .2 * w + dr)) / SR + g.uniform(0, 6)) * np.clip(w + np.interp(t, np.linspace(0, sec, 30), g.normal(0, .3, 30)), 0, 2) ** 2.4 / r
    return (y / 5 + eq(g.standard_normal(n).astype(np.float32), hp=250, lp=1400) * w ** 2 * .14).astype(np.float32)
def work():  # 住人の手仕事と、村の息。拍は動きの側が持つ：一打ごとに A.work(名, …) が鳴らす
    wh = hits('wood hammering', 8); mh = hits('metal hammering', 6) + hits('metal hammering 3', 4) + hits('metal tapping', 4); lo = hits('low hammering', 6); nails = clean(s(SH, 'workshop - rummaging through nails'), .5)
    door = lambda i: modal(118 + 5 * (i % 3), [(1, 1, .20), (1.62, .7, .13), (2.41, .45, .10), (3.7, .25, .06)], .4)  # 内側が空の戸板
    put('work', 'nail', [lay((norm(ps(head(pick(mh, i), .3), -2 + i % 3)), -3), (norm(head(pick(wh, i), .3)), -1), (norm(door(i)), -2, .001), (norm(ps(head(pick(lo, i), .3), -1)), -5)) for i in range(7)], -13, .75, .3)
    put('work', 'nail_miss', [lay((norm(ps(head(pick(wh, i + 3), .3), -4)), 0), (norm(door(i + 1)), -1), (norm(fade(eq(ps(head(nails[int((1 + i) * SR):int((1.35 + i) * SR)]), 4), hp=1800), None, .15)), -9, .09)) for i in range(3)], -16, .8, .3)
    put('work', 'plank_give', [eq(ps(CREAK(a, .5), st), hp=90) for a, st in ((.3, -2), (1.1, 0), (2.7, -4), (3.7, 1))], -27, .5, .2, keep=True)
    put('work', 'nail_pick', [fade(eq(nails[int(a * SR):int((a + .5) * SR)], hp=900), None, .2, .03) for a in (.4, 1.7, 3.0)], -30, .5, .2, keep=True)
    saw = clean(s('30-cc0-sfx-loops', '*saw*'), .4); put('work', 'saw', [fade(head(saw[int(a * SR):int((a + .8) * SR)], .3)[:int(.62 * SR)], None, .16, .03) for a in np.linspace(.1, max(.2, len(saw) / SR - .8), 4)], -22, .62, .16, keep=True)
    put('work', 'whet', [fade(eq(head(clean(s(SH, f'workshop - scrape{k}'), .5), .25)[:int(.55 * SR)], hp=700), None, .25, .02) for k in (1, 2, 4, 5)], -27, .7, .2, keep=True)
    put('work', 'chisel', [lay((norm(ps(head(pick(mh, 10 + i), .3), 5)), 0), (norm(STONE(i)), -4, .002), (norm(GRAINS(200 + i, .22, 26, 1500, 6000, .004)), -14, .05)) for i in range(4)], -18, .45, .2)
    mud = ss('25-cc0-mud-sfx', 'mud_*'); put('work', 'dig', [lay((norm(GRAINS(220 + i, .34, 130, 500, 3800, .006)), 0), (norm(ps(head(pick(mud, 5 * i), .3), -4)), -4, .05), (norm(ps(head(pick(lo, i), .3), -5)), -7)) for i in range(4)], -20, .7, .3)
    ru = RUSTLE(); put('work', 'sweep', [fade(eq(ps(pick(ru, i), -2), hp=500), .6, .25, .12) for i in range(4)], -28, .6, .25, keep=True)
    put('work', 'stone_set', [lay((norm(ps(STONE(i), -5)), 0), (norm(ps(head(pick(lo, i + 2), .3), -3)), -3), (norm(GRAINS(240 + i, .2, 24, 900, 4000, .005)), -13, .04)) for i in range(4)], -17, .55, .25)
    w = CHAIN(); put('work', 'pulley', [fade(eq(ps(CREAK(a, .9), st), hp=300), None, .2, .05) for a, st in ((.3, 5), (1.4, 7), (.6, 3), (.9, 6))], -25, .9, .2, keep=True)
    big = [head(s('water-splash-and-sand-footsteps', 'splash1_0')), head(s('water-splash-and-sand-footsteps', 'splash2_0'))]; put('work', 'bucket', [lay((norm(ps(head(pick(CLAP(), i), .3), -5)), 0), (norm(eq(ps(pick(big, i), -2), hp=150, lp=5000)), -5, .10)) for i in range(3)], -20, 1.1, .4)
    fl = s('waterflow-sound', '*'); put('work', 'ditch', [lay((norm(fade(eq(fl[int(a * SR):int((a + 4.4) * SR)], hp=200, lp=5200, shelf=(2500, -7)), None, 1., 1.)), 0), *[(norm(eq(ps(bub_(k % 2), -3 + 2 * k), lp=3500)), -11, .5 + .62 * k + .2 * a) for k in range(5)]) for a in np.linspace(.2, max(.3, len(fl) / SR - 4.8), 4)], -27, 4.4, 1., keep=True)
    put('work', 'net_hum', [HUM(i, 5.2, f) for i, f in enumerate((196, 174.6, 220))], -30, 5.2, 1.4, keep=True)
    wv = WAVES(); put('work', 'under_wave', [lay((norm(eq(ps(pick(wv, i), -5), lp=520)), 0), (norm(modal(62 + 6 * i, [(1, 1, .9), (1.9, .4, .5)], 1.6)), -9, .35)) for i in range(4)], -22, 3.4, 1.2, keep=True)
    put('work', 'gull', [GULL(i, c, b) for i, (c, b) in enumerate(((1, 900), (3, 860), (4, 940), (2, 820), (5, 900)))], -24, None, .08, keep=True)
def village():  # 忘れ村の家ごとの仕事と水（docs/regions/mura.md 4章）。組は work に入れる
    wh = hits('wood hammering', 8); lo = hits('low hammering', 6); cl = CLAP(); sw = [s('swish-bamboo-stick-weapon-swhoshes', f'swosh-{i:02d}') for i in (11, 12, 15, 17)]; ru = RUSTLE(); fl = s('waterflow-sound', '*'); big = [head(s('water-splash-and-sand-footsteps', f'splash{k}_0')) for k in (1, 2)]
    hollow = lambda f, i: modal(f + 9 * i, [(1, 1, .16), (1.48, .7, .12), (2.3, .5, .08), (3.4, .25, .05)], .35)
    put('work', 'loom', [lay((norm(fade(eq(ps(sw[i], -2), hp=300, lp=4200), .24, .08)), -9), (norm(ps(head(pick(cl, i), .3), -3)), -2, .46), (norm(hollow(165, i)), -4, .461), (norm(ps(head(pick(cl, i + 1), .3), -4)), 0, .80), (norm(hollow(158, i)), -3, .801)) for i in range(4)], -19, 1.3, .3)  # 杼が走り、筬を二度
    put('work', 'mallet', [lay((norm(ps(head(pick(wh, i + 2), .3), 3)), -4), (norm(hollow(236, i)), 0), (norm(ps(head(pick(cl, i), .3), 1)), -6)) for i in range(5)], -18, .5, .25)  # 舟底を詰める木槌。父の槌より軽く、鉄の音が無い
    put('work', 'bellows', [lay((norm(eq(noise(R, 1.0), hp=90, lp=900) * np.sin(np.linspace(0, np.pi, SR)) ** 1.6), 0), (norm(eq(noise(R, 1.0), hp=1200, lp=5000) * np.sin(np.linspace(0, np.pi, SR)) ** 3), -13), (norm(ps(CREAK(.4 + .8 * i, .5), -3)), -12, .04)) for i in range(3)], -21, 1.05, .3, keep=True)
    key = [x for i in (3, 5, 8, 11, 14) for x in [hits('jingle', 6, .5)[i % 6 if len(hits('jingle', 6, .5)) > i % 6 else 0]]]; put('work', 'keys', [eq(ps(key[i], 2 + i % 3), hp=900) for i in range(5)], -26, .5, .25)
    dish = ss('100-cc0-sfx', 'dishes_0*'); put('work', 'bowl', [lay((norm(ps(head(pick(cl, i + 2), .3), 5)), -2), (norm(modal(520 + 40 * i, [(1, 1, .07), (2.7, .4, .04)], .16)), -4), (norm(eq(ps(head(pick(dish, i), .3), -5), lp=3500)), -15)) for i in range(4)], -26, .3, .15)
    put('work', 'tag', [lay((norm(ps(head(pick(cl, i), .3), 9)), 0), (norm(modal(1480 + 110 * i, [(1, 1, .04), (1.8, .5, .03)], .1)), -5)) for i in range(4)], -27, .2, .1)
    put('work', 'thread', [fade(eq(ps(pick(ru, i), 5), hp=1500, lp=9000)[:int(.5 * SR)], None, .2, .1) for i in range(3)], -34, .5, .2, keep=True)
    put('work', 'boards', [lay((norm(eq(ps(head(pick(lo, i), .3), -2), lp=900)), 0), (norm(ps(CREAK(.3 + .7 * i, .7), -4)), -6, .05)) for i in range(4)], -22, .9, .3)
    put('work', 'fish', [lay((norm(eq(ps(head(pick(ru, i), .3), -3), hp=300, lp=5000)), 0), (norm(ps(head(pick(cl, i), .3), 3)), -12, .16)) for i in range(3)], -29, .5, .2)
    # 沢と小滝：実録の流れを芯に、落ちる水の塊（計算）と岩の窪みの泡を足す。4.4秒ずつ重ねて途切れさせない
    def water(i, lp, tilt, drops, body): x = fl[int((.2 + i * .35) * SR):][:int(4.4 * SR)]; x = np.resize(x, int(4.4 * SR)); g = np.random.default_rng(300 + i); m = np.interp(np.arange(len(x)) / SR, np.linspace(0, 4.4, 60), g.lognormal(0, .28, 60)); return fade(lay((norm(eq(x, hp=140, lp=lp, shelf=(2500, tilt))), 0), (norm(eq(noise(g, 4.4), hp=body[0], lp=body[1]) * m), body[2]), *[(norm(eq(ps(bub_(k % 2), g.uniform(-9, 5)), lp=3200)), g.uniform(-19, -10), g.uniform(.1, 4.0)) for k in range(drops)])[:int(4.4 * SR)], None, 1., 1.)
    put('work', 'fall', [water(i, 9000, -5, 10, (90, 1500, -3)) for i in range(4)], -22, 4.4, 1., keep=True); put('work', 'brook', [water(i, 5200, -8, 20, (200, 900, -12)) for i in range(4)], -27, 4.4, 1., keep=True)
    # 戸の内側から、一度だけ、弱く三度。拳でなく、力の無い手
    kn = lambda i, g: lay((norm(eq(ps(head(pick(lo, i), .4), 1), lp=700)), 0), (norm(hollow(118, i % 2)), -3), (norm(eq(ps(head(pick(cl, i), .3), -8), lp=1100)), -10)) * g
    k3 = np.zeros(int(3.4 * SR), np.float32)
    for t, i, g in ((.05, 0, .8), (.98, 1, 1.), (2.12, 2, .55)): x = kn(i, g)[:int(1.1 * SR)]; a_ = int(t * SR); k3[a_:a_ + len(x)] += x[:len(k3) - a_]
    put('work', 'knock_in', [k3], -26, 3.4, .5, keep=True)
if __name__ == '__main__':
    G = dict(village=village, work=work, step=step, foley=foley, swing=swing, impact=impact, guard=guard, water=water, world=world)
    for g in sys.argv[1:] or G: SRC.clear(); G[g](); json.dump(sorted(SRC), open(f'{OUT}/{g}/src.json' if g != 'village' else f'{OUT}/work/src_village.json', 'w')); print(g, REG.get(g))
