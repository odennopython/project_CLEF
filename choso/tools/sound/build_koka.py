"""効果（土煙・しぶき・欠片・弾き・噴き出し…）に付く音。python build_koka.py [組] → 作業場/sfx/koka・naga/*.npy ／ 詰めるのは koka_pack.py
組：keri 蹴り上げ・ochi 体が落ちる・haji 弾き・kuda 欠片・naga 流れ続ける物。名前と鳴らし方は game/js/hibiki.js"""
import sys, json
import moto
import build_sfx as B
from build_sfx import *
from nature import _bubbles
def g_(k): return np.random.default_rng(4000 + k)
def tubu(k, t0, t1, n, lo, hi, d=(.0015, .006), fall=2.2, tone=.55, sec=None):  # 落ちてくる粒：t0〜t1 に散り、後ほど疎らで小さい
    g = g_(k); sec = sec or t1 + .08; y = np.zeros(int(sec * SR), np.float32); T = t0 + (t1 - t0) * g.beta(1.1, fall, n)
    for t in T:
        f = np.exp(g.uniform(np.log(lo), np.log(hi))); e = g.uniform(*d); m = int(e * 6 * SR); u = np.arange(m) / SR; i = int(t * SR); m = min(m, len(y) - i)
        if m > 8: y[i:i + m] += ((np.sin(2 * np.pi * f * u + g.uniform(0, 6)) * tone + g.standard_normal(len(u)) * (1 - tone)) * np.exp(-u / e) * min(5, g.lognormal(0, .7)) * (1 - .7 * (t - t0) / (t1 - t0)))[:m]
    return eq(y, hp=lo * .6, lp=min(hi * 1.6, 17000))
def sure(k, sec, lo, hi, rough=60, peak=.25):  # 擦れ：速さが立って落ちる。引っ掛かりの細かい揺れ
    g = g_(k); n = int(sec * SR); u = np.linspace(0, 1, n); e = np.minimum(1, u / peak) ** .7 * (1 - u) ** 1.6; m = np.interp(u, np.linspace(0, 1, int(sec * rough) + 2), np.clip(g.normal(1, .45, int(sec * rough) + 2), .1, 2.5)); return eq(g.standard_normal(n).astype(np.float32), hp=lo, lp=hi, o=1) * (e * m).astype(np.float32)
def koro(L, k, t0, t1, n, st=0, hp=300):  # 小さな物が跳ねて転がる：間が詰まりながら小さくなる
    g = g_(k); t = np.cumsum(np.r_[0, .5 ** (np.arange(n - 1) * .55) * g.uniform(.7, 1.3, n - 1)]); t = t0 + (t1 - t0) * t / max(t[-1], 1e-6); return lay(*[(norm(eq(ps(head(L[int(g.integers(len(L)))], .3)[:int(.25 * SR)], st + g.uniform(-3, 3)), hp=hp)), -4. * j - g.uniform(0, 3), float(q)) for j, q in enumerate(t)])
def cloth(k, sec=.35): ru = B._ru; return fade(eq(ps(pick(ru, k), -6), lp=5000), sec, .15)
B._ru = RUSTLE(); B._lo = hits('low hammering', 6)
_br = None
def SCR(i, sec):  # 石の擦り：一本の録音の、違う所を違う速さで
    global _br
    if _br is None: _br = clean(vm('brick_scrape')[0], .5)
    n = len(_br); w = int(min(n * .55, .5 * SR)); a = int((n - w) * (i * .37 % 1)); x = _br[a:a + w]; return fade(stretch(np.pad(x, (0, 4096)), sec / (w / SR))[:int(sec * SR)], None, .08, .01)
def mats():  # 土の材ごとの、蹴り上げ：削る・舞う・落ちる
    sev = strikes(eq(s('water-splash-and-sand-footsteps', 'sand_footsteps*'), hp=140), gap=.3, dur=.42, k=2.5); gr = GRAVEL(); st = ss('80-cc0-rpg-sfx', 'stones_0*'); dry = [clean(x, .6) for x in ss('4-dry-snow-steps')]; wt = ss('9-wet-snow-steps'); mud = [head(x) for n in (3, 4, 5, 8, 12, 14, 17, 24) for x in ss('25-cc0-mud-sfx', f'mud_{n:02d}')]
    sp = [head(x) for n in (3, 8, 5, 1, 6, 9, 15) for x in ss('40-cc0-water-splash-slime-sfx', f'splash_{n:02d}')]; gl = GLASS(); wd = ss('75-cc0-breaking-falling-hit-sfx', '*wood_hit*'); ck = ss('50-rpg-sound-effects', 'creak*'); ru = B._ru; r = lambda i, k: float(g_(900 + i * 17 + k).uniform(-1, 1))
    S = lambda x, k: stretch(np.pad(x, (0, 4096)), k)
    M = dict(
        sand=lambda i: lay((norm(S(clean(head(pick(sev, i * 2)), .7), 1.35 + .1 * r(i, 1))), 0), (norm(sure(10 + i, .30, 350, 2600, 30)), -2), (norm(tubu(20 + i, .08, .62 + .1 * r(i, 2), 190, 1600, 7000)), -10)),
        salt=lambda i: lay((norm(S(ps(head(pick(gr, i)), 4 + 2 * r(i, 1)), 1.3)), 0), (norm(sure(30 + i, .22, 1200, 9000, 90)), -7), (norm(tubu(40 + i, .06, .7 + .1 * r(i, 2), 120, 3200, 11000, (.002, .009), tone=.8)), -8), (norm(eq(ps(head(pick(gl, i)), r(i, 3) * 3), hp=3000)[:int(.12 * SR)]), -21, .05)),
        snow=lambda i: lay((norm(S(head(pick(dry, i), .3), 1.25 + .15 * r(i, 1))), 0), (norm(sure(50 + i, .34, 300, 3000, 40, .35)), -4), (norm(eq(ps(clean(head(pick(wt, i * 2), .25), .9), -3 + r(i, 2)), lp=5000)), -5, .02), (norm(tubu(60 + i, .15, .8, 60, 900, 3200, (.004, .012), tone=.2)), -17)),
        wood=lambda i: lay((norm(eq(ps(SCRAPE(.34), 5 + 2 * r(i, 1)), hp=250, lp=4200) * np.hanning(len(ps(SCRAPE(.34), 5 + 2 * r(i, 1)))) ** .6), 0), (norm(eq(ps(head(pick(wd, i)), -3 + 2 * r(i, 2)), lp=2600)), -4), (norm(modal(128 + 9 * i, [(1, 1, .14), (1.7, .6, .1), (2.6, .3, .06)], .3)), -8), (norm(eq(ps(pick(ck, i), -3 + r(i, 3)), lp=3500))[:int(.5 * SR)], -19, .08)),
        mizu=lambda i: lay((norm(eq(ps(pick(sp, i), -4 + 2 * r(i, 1)), hp=160, lp=5200)), -2), (norm(_bubbles(g_(80 + i), int(.95 * SR), np.interp(np.arange(int(.95 * SR)) / SR, [0, .10, .3, .95], [10, 90, 70, 6]), 380, 2600, (.006, .03))), 0), (norm(eq(ps(pick(sp, i + 3), -8), lp=1500)), -2, .02)),
        stone=lambda i: lay((norm(eq(ps(SCR(i, .28 + .06 * r(i, 1)), (-3, 2, 5, 0, -5)[i % 5]), hp=300, lp=4200)), 0), (norm(tubu(90 + i, .02, .4, 60, 1800, 8000)), -11), (koro(st, 100 + i, .06, .62 + .12 * r(i, 2), 4 + i % 3, -2 + r(i, 3) * 3, 500), -3)),
        gravel=lambda i: lay((norm(S(clean(head(pick(gr, i + 3), .3), .8), 1.4)), 0), (norm(sure(110 + i, .26, 700, 6000, 70)), -7), (koro(st, 120 + i, .08, .7, 8, 1, 600), -5), (norm(tubu(130 + i, .05, .5, 70, 1200, 5200)), -10)),
        mud=lambda i: lay((norm(eq(ps(head(pick(mud, i), .3), -4 + r(i, 1)), lp=4200)), 0), (norm(eq(ps(pick(mud, i + 3), 1 + r(i, 2)), hp=500, lp=7000)), -12, .10), (norm(_bubbles(g_(140 + i), int(.7 * SR), np.interp(np.arange(int(.7 * SR)) / SR, [0, .15, .3, .7], [0, 20, 60, 5]), 260, 1500, (.004, .02))), -9), (norm(sure(150 + i, .25, 150, 1600, 35)), -7)),
        grass=lambda i: lay((norm(S(eq(ps(pick(ru, i), -6 + 1.5 * r(i, 1)), hp=150, lp=4200), .8)), 0), (norm(sure(160 + i, .24, 1500, 9000, 160)), -8), (norm(eq(ps(head(pick(B._lo, i), .3), 2), lp=420)), -9), (norm(eq(GRAINS(330 + i, .3, 70, 300, 1600, .008), lp=2200)), -5, .03)))
    return M
def keri():
    for k, f in mats().items(): put('koka', 'keri_' + k, [eq(f(i), hp=70) for i in range(5)], -19, .95, .3)
    lo = hits('low hammering', 6); WD = WOOD(); M = mats(); sp = [head(s('water-splash-and-sand-footsteps', 'splash1_0')), head(s('water-splash-and-sand-footsteps', 'splash2_0'))]
    hard = lambda i, st=0: lay((norm(ps(head(pick(lo, i), .3), -3 + st)), 0), (norm(eq(ps(head(pick(WD, 3 * i + 1), .3), -6 + st), lp=1500)), -6, .004)); soft = lambda i: lay((norm(eq(ps(head(pick(lo, i), .3), -5), lp=520)), 0), (thump(R, 78, 40, .3, .2), -4))
    FL = dict(sand=(soft, -5), salt=(soft, -3), snow=(soft, -4), wood=(hard, -9), stone=(hard, -11), gravel=(hard, -5), mud=(soft, -3), grass=(soft, -6))
    for k, (f, g) in FL.items():  # 体が落ちる：腰、遅れて肩と腕。間は体の大きさで変わるので、二つ目は小さく
        ex = lambda i: [(norm(modal(84 + 7 * i, [(1, 1, .22), (1.55, .6, .15), (2.4, .35, .1)], .5)), -3, .002)] if k == 'wood' else []
        put('koka', 'ochi_' + k, [lay((f(i), 0), (eq(M[k](i + 1), hp=180), g, .012), (norm(cloth(i + 2)), -14, .01), (f(i + 2), -8 - 1.5 * i, .10 + .035 * i), (norm(cloth(i + 5, .3)), -17, .14), *ex(i)) for i in range(3)], -14, 1.1, .35)
    put('koka', 'ochi_mizu', [lay((ps(sp[i % 2], -5 + 2 * i), 0), (soft(i), -5), (eq(M['mizu'](i), hp=300), -5, .05)) for i in range(3)], -14, 1.3, .4)
    put('koka', 'hiza_hard', [lay((norm(ps(head(pick(lo, i), .3), 1)), 0), (norm(eq(ps(head(pick(WD, 5 * i), .3), -3), lp=2400)), -5), (norm(ps(head(pick(lo, i + 1), .3), 3)), -7, .13 + .03 * i), (norm(cloth(i)), -13)) for i in range(3)], -18, .5, .15)
    put('koka', 'hiza_soft', [lay((norm(eq(ps(head(pick(lo, i), .3), -1), lp=700)), 0), (eq(M['sand'](i), hp=300), -10), (norm(eq(ps(head(pick(lo, i + 1), .3), 0), lp=600)), -7, .15 + .03 * i), (norm(cloth(i)), -11)) for i in range(3)], -19, .55, .2)
    def suba(k, i): g = g_(500 + i); n = int(1.5 * SR); y = np.zeros(n + SR, np.float32); [y.__setitem__(slice(a, a + len(x)), y[a:a + len(x)] + x * float(g.uniform(.5, 1))) for j in range(9) for a in [int(j * .155 * SR)] for x in [norm(M[k]((i * 3 + j) % 7))[:SR]]]; return y[:n]
    for k in ('sand', 'stone', 'snow', 'wood'): put('koka', 'suberu_' + k, [suba(k, i) for i in range(2)], -21, 1.5, .35, keep=True)
def haji():
    clash = sorted(ss(VEH, 'sword-knife-clash-*'), key=len); lg = clash[-9:]; pan = PAN(); ch = lambda f, k=1.: modal(f, [(1, .9, 1.5 * k), (2, .6, 1.1 * k), (2.4, .35, .9 * k), (3.0, .4, .8 * k), (4.17, .3, .5 * k), (5.43, .22, .35), (6.8, .14, .25)], 1.7 * k + .4)
    spk = lambda k: norm(tubu(600 + k, .01, .45, 90, 4200, 13000, (.0006, .0025), 3., .35))
    # 強い弾き：重い刃が二つ噛み、腹に来る低い芯と、長い鐘。高さは「鐘の動機」の D と A
    put('koka', 'haji_tsuyo', [lay((norm(single(ps(head(lg[(i * 2 + 1) % 9]), -2 + .5 * i))), 0), (norm(head(pan[(27, 32, 26)[i]])), -3), (norm(decay(ps(head(pan[(10, 21, 8)[i]]), -9), .8)), -4, .003), (ch(587.3, 1.6), -11, .001), (ch((880., 1174.7, 880.)[i], 1.3), -14, .001), (ch(293.7, 1.8), -15, .001), (thump(R, 120, 38, .6, .45), -2), (spk(i), -17, .01)) for i in range(3)], -5, 2.8, 1.4)
    # 余韻：弾いた刃が鳴り続ける 1.4秒。次の一撃が重くなる間と同じ長さ。消えるまでが、深く入る間
    def yoin(i): n = int(1.5 * SR); t = np.arange(n) / SR; e = np.minimum(1, t / .10) * np.interp(t, [0, .9, 1.32, 1.42, 1.5], [1, .8, .45, .06, 0]); return (sum(a * np.sin(2 * np.pi * f * (1 + .0012 * np.sin(2 * np.pi * 5.1 * t)) * t + k) * (1 + .5 * np.sin(2 * np.pi * b * t + k)) for k, (f, a, b) in enumerate(((1174.7, 1, 3.1), (1177.9, .8, 0), (1760 + 4 * i, .5, 4.3), (2349.3, .35, 2.2), (3520, .12, 6.1)))) * e).astype(np.float32)
    put('koka', 'haji_yoin', [yoin(i) for i in range(2)], -25, 1.5, .08, keep=True)
    cl = CLAP(); WD = WOOD(); pg = PING()
    put('koka', 'haji_ki', [lay((norm(head(pick(cl, i), .3)), 0), (norm(ps(head(pick(WD, i * 5 + 2), .3), 2)), -3), (norm(head(pick(pg, i))), -10), (ch(1174.7, .6), -15, .001), (thump(R, 160, 60, .25, .16), -6), (norm(tubu(620 + i, .03, .4, 24, 900, 4200)), -15)) for i in range(3)], -8, 1.5, .7)  # 木の柄・櫂・竿を弾く：乾いた割れ
    put('koka', 'haji_kara', [lay((norm(STONE(i)), 0), (norm(head(pick(pg, i + 1))), -4), (norm(eq(ps(head(pick(WD, i * 7), .3), 6), hp=500)), -5), (ch(1174.7, .7), -15, .001), (thump(R, 150, 55, .25, .16), -7), (norm(tubu(630 + i, .02, .4, 40, 2200, 8000, tone=.8)), -13)) for i in range(3)], -8, 1.5, .7)  # 爪・牙・殻・石
    put('koka', 'uke_kara', [lay((norm(ps(STONE(i), -3)), 0), (norm(decay(ps(head(pick(clash, i * 2)), -3), .2)), -5), (thump(R, 115, 48, .3, .22), -4), (norm(sure(640 + i, .22, 1500, 6500, 120)), -12, .03)) for i in range(3)], -11, .7, .3)
    put('koka', 'hibana', [tubu(650 + i, .0, .42, 110, 4500, 14000, (.0005, .0022), 2.6, .3) for i in range(4)], -29, .5, .15)
def kuda():  # 欠片：割れる → 飛んで落ちる。相手の中身と、壁の材
    st = ss('80-cc0-rpg-sfx', 'stones_0*'); rf = ss(BFH, '*rock_falling*'); rh = ss(BFH, '*rock_hit*'); wb = ss(BFH, '*wood_breaking*'); wh = WHIT(); gl = GLASS(); mud = ss('25-cc0-mud-sfx', 'mud_*'); mf = ss(BFH, '*metal_falling*'); lock = ss('80-cc0-rpg-sfx', 'lock_0*'); sl = ss('80-cc0-creture-sfx-2', 'slime_0*'); gr = GRAVEL(); r = lambda i, k: float(g_(700 + i * 13 + k).uniform(-1, 1))
    D = dict(
        ishi=lambda i: lay((norm(ps(head(pick(rh, i), .3), 1 + r(i, 1))), 0), (norm(tubu(710 + i, 0, .3, 70, 1500, 7000)), -7), (koro(st, 720 + i, .16, .85, 6, 0, 400), -5)),
        ki=lambda i: lay((norm(ps(head(pick(wb, i), .3), 2 + r(i, 1))[:int(.5 * SR)]), 0), (norm(tubu(730 + i, 0, .22, 40, 1200, 5000, (.002, .006), tone=.3)), -8), (koro(wh, 740 + i, .18, .8, 4, 5, 500), -8)),
        tetsu=lambda i: lay((norm(tubu(750 + i, 0, .35, 90, 3500, 12000, (.0006, .003), tone=.4)), -3), (koro(lock, 760 + i, .06, .7, 4, 4, 1200), -4), (norm(eq(ps(head(pick(mf, i)), 5), hp=900))[:int(.6 * SR)], -9, .12)),
        shio=lambda i: lay((norm(ps(head(pick(gr, i + 2)), 2 + r(i, 1))), 0), (norm(eq(ps(head(pick(gl, i), .3), -5 + r(i, 2)), hp=700, lp=9000)[:int(.35 * SR)]), -5), (norm(tubu(770 + i, .05, .8, 150, 2600, 10000, (.002, .008), tone=.75)), -6), (norm(eq(DROP(i), lp=900)), -7)),
        koori=lambda i: lay((norm(ps(head(pick(gl, i), .3), -1 + 2 * r(i, 1))), 0), (norm(modal(1650 + 160 * i, [(1, 1, .09), (1.63, .7, .07), (2.41, .6, .05), (3.8, .4, .04)], .2)), -6), (koro(gl, 780 + i, .12, .8, 5, 4, 1800), -9)),
        kara=lambda i: lay((norm(eq(ps(head(pick(wb, i + 2), .3), 6 + r(i, 1)), hp=500)[:int(.3 * SR)]), 0), (norm(modal(720 + 70 * i, [(1, 1, .05), (1.9, .8, .04), (3.1, .5, .03)], .12)), -3), (norm(tubu(790 + i, .02, .5, 50, 1800, 7000, tone=.8)), -9), (norm(eq(ps(head(pick(mud, i)), 0), lp=3500)), -10, .02)),
        doro=lambda i: lay((norm(ps(head(pick(mud, i * 3), .35), -4 + r(i, 1))), 0), (norm(eq(ps(head(pick(sl, i)), -4), lp=4000)), -4, .01), (norm(_bubbles(g_(800 + i), int(.7 * SR), np.interp(np.arange(int(.7 * SR)) / SR, [0, .1, .25, .7], [0, 30, 50, 4]), 240, 1300, (.004, .02))), -9)),
        hai=lambda i: lay((norm(sure(810 + i, .5, 200, 2600, 22, .12)), 0), (norm(tubu(820 + i, .0, .6, 60, 1800, 6500, (.0008, .003), tone=.2)), -6), (norm(eq(FIRE(1.2, 5 + i), hp=600))[:int(.6 * SR)], -9)),
        sumi=lambda i: lay((norm(ps(head(pick(sl, i + 2)), -5 + r(i, 1))), 0), (norm(_bubbles(g_(830 + i), int(.8 * SR), np.interp(np.arange(int(.8 * SR)) / SR, [0, .1, .3, .8], [0, 60, 70, 5]), 300, 2600, (.003, .016))), -5)))
    for k, f in D.items(): put('koka', 'kuda_' + k, [eq(f(i), hp=80) for i in range(3)], -18, 1., .35)
def naga():  # 流れ続ける物。2.8秒ずつ、頭と尻 .45秒を重ねて繋ぐ
    N = int(2.8 * SR); L = lambda k, lo, hi, a=.35, w=7: (lambda g: eq(g.standard_normal(N).astype(np.float32), hp=lo, lp=hi, o=1) * np.interp(np.arange(N) / SR, np.linspace(0, 2.8, int(2.8 * w)), np.clip(g.normal(1, a, int(2.8 * w)), .15, 2)).astype(np.float32))(g_(k))
    fl = s('waterflow-sound', '*'); bub = s('40-cc0-water-splash-slime-sfx', 'loop_bubbles_02'); w = lambda g, lo, hi, dens, d: norm(_bubbles(g, N, dens, lo, hi, d))
    whist = lambda k, f, a: (lambda g, t: (a * np.sin(2 * np.pi * np.cumsum(f * (1 + .03 * np.interp(t, np.linspace(0, 2.8, 20), g.standard_normal(20)))) / SR) * np.clip(np.interp(t, np.linspace(0, 2.8, 16), g.normal(.4, .5, 16)), 0, 1.4)).astype(np.float32))(g_(k), np.arange(N) / SR)
    P2 = lambda n, L_: put('naga', n, [fade(x[:N], None, .45, .45) for x in L_], T_[n], 2.8, .45, keep=True)
    T_ = dict(steam=-23, hot=-21, fire=-23, gas=-28, snow=-24, sand=-23, water=-22, ash=-27, bubble=-27, wind=-25)
    P2('steam', [lay((norm(L(850 + i, 1400, 7500, .22, 9)), 0), (norm(L(853 + i, 160, 900, .3, 5)), -7), (whist(856 + i, 2100 + 300 * i, 1.), -21)) for i in range(2)])
    def hot(i):  # 焼けた噴気：塊で断続に吹く
        g = g_(860 + i); e = np.zeros(N); t = .05
        while t < 2.7: a = int(t * SR); d = g.uniform(.10, .24); u = np.arange(N - a) / SR; e[a:] += np.minimum(1, u / .012) * np.exp(-u / d) * g.uniform(.6, 1.2); t += d + g.uniform(.05, .16)
        return lay((norm(eq(g.standard_normal(N).astype(np.float32), hp=300, lp=5200, o=1) * e.astype(np.float32)), 0), (norm(eq(g.standard_normal(N).astype(np.float32), hp=45, lp=190) * e.astype(np.float32)), -1), (norm(FIRE(3.2, 11 + i)[:N]), -13))
    P2('hot', [hot(i) for i in range(2)]); P2('fire', [lay((norm(FIRE(3.4, 21 + i)[:N]), 0), (norm(L(870 + i, 60, 420, .5, 9)), -2), (norm(L(873 + i, 700, 3200, .6, 12)), -12)) for i in range(2)])
    P2('gas', [lay((w(g_(880 + i), 90, 420, 9, (.02, .09)), 0), (norm(L(882 + i, 220, 1100, .35, 3)), -8), (w(g_(884 + i), 500, 1600, 5, (.01, .04)), -10)) for i in range(2)])  # 毒：重い泡がゆっくり割れ、低く這う
    P2('snow', [lay((norm(L(890 + i, 500, 3800, .5, 3)), 0), (norm(tubu(892 + i, 0, 2.75, 260, 5000, 13000, (.0008, .003), 1.05, .75, 2.8)), -13), (whist(894 + i, 640 + 90 * i, 1.), -17)) for i in range(2)])
    P2('sand', [lay((norm(L(900 + i, 900, 6500, .4, 5)), 0), (norm(tubu(902 + i, 0, 2.75, 900, 1500, 7000, (.0008, .003), 1.05, .4, 2.8)), -6), (norm(L(904 + i, 90, 400, .3, 3)), -9)) for i in range(2)])
    P2('water', [lay((norm(eq(fl[int((.3 + 1.1 * i) * SR):][:N], hp=200, shelf=(3000, 3))), 0), (norm(L(910 + i, 700, 6000, .3, 14)), -5), (w(g_(912 + i), 500, 4200, 130, (.003, .02)), -6)) for i in range(2)])
    P2('ash', [lay((norm(L(920 + i, 90, 900, .5, 3)), 0), (norm(tubu(922 + i, 0, 2.75, 40, 1500, 5000, (.0008, .003), 1.05, .2, 2.8)), -14)) for i in range(2)])
    P2('bubble', [lay((norm(ps(bub, -3 + 3 * i)[int(.4 * SR):][:N]), 0), (w(g_(930 + i), 220, 1500, 26, (.008, .04)), -3)) for i in range(2)])
    P2('wind', [lay((norm(L(940 + i, 180, 1400, .6, 3)), 0), (whist(942 + i, 420 + 60 * i, 1.), -14)) for i in range(2)])
    # 噴き出す瞬間／広がる輪／輪が足もとを抜ける
    put('koka', 'jet', [lay((norm(HISS(g_(950 + i), 1.4, 1700 + 500 * i)), 0), (thump(R, 95, 38, .5, .35), -2), (norm(eq(noise(g_(953 + i), .12), hp=700)), -3)) for i in range(3)], -14, 1.4, .6)
    def swp(k, sec, f0, f1): g = g_(k); n = int(sec * SR); t = np.arange(n) / SR; z = g.standard_normal(n).astype(np.float32); y = sum(eq(z, hp=f * .7, lp=f * 1.5) * np.exp(-((t / sec - q) / .22) ** 2).astype(np.float32) for q, f in zip(np.linspace(.05, .95, 6), np.geomspace(f0, f1, 6))); return y
    put('koka', 'wa', [lay((norm(swp(960 + i, 1.3, 90, 700)), 0), (thump(R, 62, 30, .7, .5), -3), (norm(tubu(963 + i, .1, 1.2, 160, 700, 4200)), -12)) for i in range(2)], -16, 1.3, .5, keep=True)
    put('koka', 'wa_by', [lay((norm(swp(970 + i, .5, 1200, 160)), 0), (thump(R, 80, 42, .25, .18), -4, .16), (norm(tubu(973 + i, .1, .45, 60, 900, 5000)), -9)) for i in range(2)], -15, .55, .2, keep=True)
if __name__ == '__main__':
    G = dict(keri=keri, haji=haji, kuda=kuda, naga=naga)
    for g in sys.argv[1:] or G: SRC.clear(); G[g](); print(g, len(B.REG), sum(n for v in B.REG.values() for _, n in v)); json.dump(sorted(SRC), open(f'{B.OUT}/{"naga" if g == "naga" else "koka"}/src_{g}.json', 'w'), ensure_ascii=False)
