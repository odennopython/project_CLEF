"""敵の声と、技ごとの予告音。規則：判定の0.35秒以上前に鳴り始め、技どうしが音だけで聞き分けられること。
python build_voice.py [組...]  組: soldier knight archer monk diver giant hound oldrek salt"""
import sys, json, numpy as np
import build_sfx as B; from build_sfx import *
def glide(x, a, b, c=1.):  # 高さを a→b 半音へ動かしながら鳴らす
    n = len(x); u = np.linspace(0, 1, int(n * 1.6)); r = 2 ** ((a + (b - a) * u ** c) / 12); p = np.cumsum(r); p = p[p < n - 4]; i = p.astype(int); f = (p - i).astype(np.float32); return (x[i] * (1 - f) + x[i + 1] * f).astype(np.float32)
def wet(x, amt=.5):  # 喉に水が溜まった声：泡で振幅を細かく切る
    b = bub_(0); b = np.tile(b, len(x) // len(b) + 1)[:len(x)]; e = np.abs(b); e = np.convolve(e, np.ones(300) / 300, 'same'); return x * (1 - amt + amt * 1.8 * e / (e.max() + 1e-9)) + b * np.abs(x).max() * .12 * amt
def helm(x): y = eq(x, hp=280, lp=3800); return y + .7 * eq(x, hp=750, lp=1250) + .4 * eq(x, hp=1900, lp=2400)  # 兜の中
def size(x, st):  # 体の大きさ。重ねて厚みを出す
    a, b = ps(x, st), ps(x, st - 5); return lay((norm(a), 0), (norm(eq(b, lp=1800)), -5, .012))
Zb = lambda i: s('zombies-sound-pack', f'zombie-{i}'); MO = lambda i: s('monster-sound-pack-volume-1', f'[Mm]onster-{i}'); CR = lambda n: s('80-cc0-creature-sfx', n); C2 = lambda n: s('80-cc0-creture-sfx-2', n); SW = lambda i: s('swish-bamboo-stick-weapon-swhoshes', f'swosh-{i:02d}')
scr = lambda i: clean(s(VEH, f'sword-thermos-scrape-0{i}'), .6); leg = lambda i: clean(s(VEH, f'sword-table-leg-scrape-0{i}'), .6); drag = lambda a, d: seg(clean(s(SH, 'workshop - dragging metal'), .5), a, d); creak = CREAK; winch = lambda i: CHAIN()[i]
seg = lambda x, a, d, i=.03, o=.08: fade(x[int(a * SR):int((a + d) * SR)], None, o, i)
pan_ = lambda i: PAN()[i]
_j = np.random.default_rng(77)
def tell(p, n, *L, t=-17, dur=1.1):  # 3通り。重ねる物それぞれの高さ・量・間を少しずつ変える（形は変えない＝聞き分けの手掛かりは守る）
    V = []
    for k in range(3): V.append(lay(*[(ps(l[0], _j.normal(0, .55)) if k else l[0], l[1] + (_j.normal(0, 1.4) if k else 0), max(0, (l[2] if len(l) > 2 else 0) + (_j.normal(0, .012) if k and len(l) > 2 else 0))) for l in L]))
    put(p, 'tell_' + n, V, t, dur, .18, keep=True)
def common(p, st, alert, hurt, die, idle, f=lambda x: x, t=-17):
    for nm, L, g, d in (('alert', alert, 0, 1.6), ('hurt', hurt, -2, .8), ('die', die, 0, 2.2), ('idle', idle, -9, 2.2)): put(p, nm, [f(size(x, st)) for x in L], t + g, d, .25)
def soldier():
    common('v_soldier', -2, [Zb(23), Zb(19), Zb(1)], [Zb(24), Zb(13), Zb(3), Zb(7)], [Zb(15), Zb(2), Zb(22)], [Zb(18), Zb(17), Zb(20)], lambda x: wet(x, .5))
    tell('v_soldier', 's_chop', (norm(wet(glide(Zb(6), -4, 3), .3)), 0), (norm(eq(ps(creak(.3, .5), 2), hp=200)), -10, .02), t=-16)           # 上がる声＋柄のきしみ
    tell('v_soldier', 's_wide', (norm(wet(glide(Zb(20), -3, -7), .6)), -2), (norm(eq(ps(drag(1.0, .8), -1), hp=200)), -3, .0), t=-16)  # 低く下がる声＋刃を引きずる
    tell('v_soldier', 's_thrust', (norm(eq(MO(12), hp=900)), 0), (norm(ps(head(CLAP()[3]), 3)) [:int(.2 * SR)], -6, .16), (norm(ps(head(CLAP()[3]), 5))[:int(.2 * SR)], -8, .02), t=-17)  # 息を吐く＋柄を二度握る
def knight():
    hv = [s('15-vocal-male-strainhurtpainjump-sounds', f'slightscream-{i:02d}') for i in (1, 3, 8, 11, 14, 6, 12)]; f = lambda x: helm(x)
    common('v_knight', -5, [hv[4], hv[1]], [hv[0], hv[2], hv[3]], [hv[5], hv[1]], [CR('breath'), CR('snore')], f)
    pl = lambda i: np.load(f'{B.OUT}/foley/plate_big_{i}.npy')
    tell('v_knight', 'k_slash', (norm(helm(ps(hv[2], -5))), -3), (norm(seg(scr(2), .3, .6, .1, .2)) , -6, .05), (norm(pl(1)), -8), t=-17)
    tell('v_knight', 'k_thrust', (norm(eq(CR('nose'), hp=300)), -2), (norm(head(pan_(20))[:int(.12 * SR)]), -5, .0), (norm(head(pan_(20))[:int(.12 * SR)]), -4, .14), t=-18)
    tell('v_knight', 'k_over', (norm(helm(glide(ps(hv[4], -6), -3, 3))), 0), (norm(pl(3)), -7), (norm(ps(pl(4), 2)), -9, .22), t=-15)
    tell('v_knight', 'k_bash', (norm(decay(ps(head(pan_(11)), -10), .25)), 0), (norm(decay(ps(head(pan_(11)), -9), .25)), 0, .19), (norm(helm(ps(hv[3], -6))), -7, .05), t=-15)
    tell('v_knight', 'k_follow', (norm(helm(ps(hv[0], -4))), 0), (norm(seg(scr(4), .8, .35, .05, .1)), -9), t=-17, dur=.7)
def archer():
    common('v_archer', 0, [Zb(8), Zb(10)], [Zb(5), Zb(11), Zb(24)], [Zb(12), Zb(14)], [CR('breath'), CR('snore')], lambda x: wet(eq(x, hp=200), .3))
    bd = lambda i: np.load(f'{B.OUT}/world/bow_draw_{i}.npy'); q = lambda i: s(VEH, f'arrow-grab-from-quiver-0{i}')
    tell('v_archer', 'a_shot', (norm(glide(bd(1), -3, 2)), 0), (norm(head(q(1)))[:int(.3 * SR)], -11), t=-16)
    tell('v_archer', 'a_fan', (norm(glide(bd(3), -6, 0)), -1), *[(norm(head(q(3 + i)))[:int(.16 * SR)], -4, .13 * i) for i in range(3)], t=-16)
    tell('v_archer', 'a_stab', (norm(ps(Zb(5), 2)), 0), (norm(s(VEH, 'knife-unsheathe-02')), -5), t=-16)
def monk():
    ch = lambda f, d, vw='o': voice(np.random.default_rng(int(f)), [(0, d, 69 + 12 * np.log2(f / 440), .7, vw)], d + .1, 'M', 3, vw, tail=.5, breath=.12).mean(1)
    from orch import voice
    bl = lambda f, d: modal_bell(np.random.default_rng(int(f)), f, d, .7, 3.).mean(1); um = [ch(98, 1.0), ch(110, .9, 'u'), ch(82.4, 1.1, 'o')]
    common('v_monk', 0, [um[0], um[1]], [ch(147, .35, 'a'), ch(131, .3, 'a'), ch(165, .3, 'e')], [np.concatenate([ch(110, .5, 'a'), ch(82, 1.0, 'o')])], [ch(73.4, 1.8, 'u'), ch(82.4, 1.8, 'o')], lambda x: x)
    bu = s('40-cc0-water-splash-slime-sfx', 'loop_bubbles_02'); wf = s('waterflow-sound', '*')
    tell('v_monk', 'm_pool', (norm(bl(147, 1.3)), 0), (norm(seg(ps(bu, -3), 0, .9, .5, .1)), -4), (norm(um[2]), -9), t=-15, dur=1.3)
    tell('v_monk', 'm_wave', (norm(bl(294, 1.0)), -2), (norm(seg(ps(wf, -5), .5, .95, .8, .1)), -2), (norm(glide(um[1], -3, 4)), -9), t=-16)
    tell('v_monk', 'm_ring', *[(norm(bl(880, .6)), -i, .17 * i) for i in range(3)], (norm(um[0]), -9), t=-17)
    tell('v_monk', 'm_staff', (norm(ch(165, .28, 'e')), 0), (norm(ps(SW(5), -4)), -5, .1), (norm(ps(s('50-rpg-sound-effects', 'cloth1'), -1)), -3), t=-18)
def diver():
    common('v_diver', 1, [MO(1), MO(3)], [MO(7), MO(8), MO(4)], [MO(2), C2('die_04')], [CR('burble_01'), CR('burble_02')], lambda x: wet(x, .8))
    bu = s('40-cc0-water-splash-slime-sfx', 'loop_bubbles_1')
    tell('v_diver', 'd_rise', (norm(seg(ps(bu, 1), .2, .9, .6, .05) ), 0), (norm(glide(wet(MO(13), .9), -5, 2)), -4, .15), t=-14)
    tell('v_diver', 'd_rake', *[(norm(head(PING()[2]))[:int(.09 * SR)], -3, .11 * i) for i in range(3)], (norm(wet(MO(6), .7)), 0, .02), t=-16)
    tell('v_diver', 'd_lunge', (norm(wet(glide(MO(14), 2, -6), .9)), 0), (norm(eq(CR('spit_02'), hp=700)), -5), t=-15)
    put('v_diver', 'under', [seg(ps(bu, st), a, 1.6, .3, .5) for a, st in ((0, -5), (1.2, -3), (2.2, -7))], -25, 1.6, .5, keep=True)
def giant():
    G = lambda x: size(x, -7); RR = lambda i: C2(f'roar_0{i}')
    common('v_giant', -8, [RR(4), RR(5)], [C2('grunt_07'), C2('grunt_08'), CR('grunt_03')], [s('cc0-deep-monster-roar', '*'), RR(6)], [CR('monster_07'), CR('troll_02')], lambda x: x, -13)
    tell('v_giant', 'g_slam', (norm(glide(G(RR(5)), -4, 4)), 0), (norm(ps(creak(2.4, 1.0), -5)), -6), t=-11, dur=1.4)
    tell('v_giant', 'g_sweep', (norm(eq(ps(SCRAPE(.9), -8), hp=50)), 0), (norm(ps(seg(leg(1), .4, 1.2), -9)), -3), (norm(G(CR('grunt_01'))), -5), t=-12, dur=1.3)
    tell('v_giant', 'g_stomp', (norm(G(C2('grunt_08'))[:int(.3 * SR)]), 0), (norm(G(C2('grunt_08'))[:int(.3 * SR)]), 1, .27), t=-12)
    tell('v_giant', 'g_back', (norm(glide(G(CR('grunt_01')), 3, -7)), 0), (norm(ps(creak(3.4, .9), -8)), -3), t=-12, dur=1.4)
    tell('v_giant', 'g_throw', (norm(ps(SCRAPE(.9), -5)), 0), (norm(fade(ps(head(s('75-cc0-breaking-falling-hit-sfx', '*rock_falling_03')), -4), .5)), -5), (norm(glide(G(CR('troll_02')), -2, 2)), -4, .15), t=-12, dur=1.4)
def hound():
    # 犬の実録は出典を確かめられず外した。いびきの細かい震え（約30Hz）と唸り声から組む
    sr = CR('snore'); sn = lay((norm(stretch(sr, 1.7)), 0), (norm(ps(C2('misc_21'), -2)), -4, .12), (norm(ps(C2('roar_04'), 7)), -6)); gr = lay((norm(ps(C2('roar_06'), 5)), 0), (norm(stretch(ps(sr, -5), 1.6)), -3)); gu = lay((norm(ps(C2('roar_04'), 3)), 0), (norm(stretch(ps(C2('snore_02'), 4), 1.2)), -4)); wo = lambda x: wet(eq(ps(x, -3), hp=70), .35)
    bk = [CR('barking_01'), ps(CR('barking_02'), -3)]
    common('v_hound', -4, [bk[0], bk[1]], [s('80-cc0-creature-sfx', 'barking_02'), bk[1]], [CR('howl'), CR('cute_03')], [gu, gr], wo)
    tell('v_hound', 'bite', (norm(wo(glide(sn, -2, 3))), 0), t=-15, dur=.8); tell('v_hound', 'snap', (norm(wo(glide(gr, -4, -8))), 0), (norm(head(np.load(f'{B.OUT}/step/scuff_2.npy'))), -5, .2), t=-15); tell('v_hound', 'howl', (norm(wo(bk[0])), 0), (norm(wo(bk[0])), -1, .3), (norm(wo(gu)), -5), t=-14)
def oldrek():
    f = lambda x: x; RR = lambda i: C2(f'roar_0{i}'); from orch import voice
    ch = lambda f0, d, vw, n=5: voice(np.random.default_rng(int(f0 * 7)), [(0, d, 69 + 12 * np.log2(f0 / 440), .9, vw)], d + .1, 'M', n, vw, tail=.8, breath=.15).mean(1)
    low = lambda x: lay((norm(x), 0), (norm(eq(ps(x, -12), lp=900)), -4))
    put('v_oldrek', 'roar', [lay((norm(low(ps(s('cc0-deep-monster-roar', '*'), 0))), 0), (norm(glide(size(RR(5), -5), -2, -7)), -3), (norm(ch(58.3, 2.2, 'a')), -6, .1), (norm(ps(winch(3), -7)), -10, .2))], -8, 5.5, 1.5)
    common('v_oldrek', -7, [RR(6)], [C2('grunt_06'), C2('monster_09'), CR('grunt_03')], [s('cc0-deep-monster-roar', '*')], [CR('monster_04'), ch(58.3, 2., 'u')], f, -12)
    tell('v_oldrek', 'b_sweep', (norm(ps(stretch(winch(3), .8), -8)), 0), (norm(eq(ps(drag(4.5, 1.3), -7), lp=3500)), -3), (norm(size(CR('grunt_01'), -8)), -5, .1), t=-11, dur=1.3)
    tell('v_oldrek', 'b_back', (norm(ps(head(winch(1)), -4)[:int(.4 * SR)]), 0), (norm(size(C2('grunt_08'), -6)), -2), t=-12, dur=.7)
    tell('v_oldrek', 'b_slam', (norm(glide(size(RR(4), -6), -5, 5)), 0), *[(norm(ps(head(winch(4)), -3 + 2 * i)[:int(.16 * SR)]), -7, .16 * i) for i in range(4)], t=-10, dur=1.3)
    tell('v_oldrek', 'b_thrust', (norm(seg(scr(5), .2, .9, .5, .1)), -3), (norm(eq(ch(116.5, .5, 'e'), hp=200)), 0), t=-13, dur=1.0)
    tell('v_oldrek', 'b_leap', (norm(glide(size(CR('troll_02'), -8), 0, -7)), 0), (norm(ps(creak(.4, .9), -9)), -4, .1), (norm(ps(winch(0), -9)), -7), t=-11, dur=1.4)
    tell('v_oldrek', 'b_wave', (norm(ch(58.3, 1.5, 'o', 7)), 0), (norm(ch(87.4, 1.5, 'o', 5)), -4), (norm(modal_bell(np.random.default_rng(5), 116.5, 1.8, .3, 6.).mean(1)), -3, .3), t=-11, dur=1.7)
def salt():
    from orch import voice
    RR = lambda i: C2(f'roar_0{i}'); fire = FIRE(12.); ice = lambda i: GLASS()[i]; mast = lambda a, d, st: ps(creak(a, d), st); gl = [orc('glass_s', i) for i in range(4)]
    flame = lambda d, st=0: seg(eq(ps(fire, st), hp=60), 3., d, d * .7, .08); H = lambda x: eq(size(x, -6), hp=90) # 灯の中で反響する、胸の空いた声
    put('v_salt', 'roar', [lay((norm(H(glide(RR(5), 0, -6))), 0), (norm(ps(s('cc0-deep-monster-roar', '*'), 3)), -4), (norm(flame(2.6, -6)), -3), (norm(eq(ps(gl[2][SR:SR * 4], -12), hp=200)), -11))], -8, 5., 1.4)
    common('v_salt', -5, [RR(4)], [CR('troll_01'), CR('troll_02'), C2('grunt_07')], [s('cc0-deep-monster-roar', '*')], [CR('monster_03'), CR('ooh')], lambda x: eq(x, hp=80), -12)
    tell('v_salt', 'bs_sweep', (norm(mast(2.4, 1.1, -6)), 0), (norm(ps(SW(31), -9)), -5, .1), t=-11, dur=1.3); tell('v_salt', 'bs_back', (norm(mast(.3, .5, -3)), 0), (norm(H(CR('troll_03'))), -3), t=-12, dur=.8)
    tell('v_salt', 'bs_thrust', (norm(H(glide(CR('troll_02'), 4, 6))), 0), (norm(seg(leg(4), .3, .8, .5, .08)), -5), t=-12); tell('v_salt', 'bs_twin', (norm(H(CR('hurt_04'))), 0), (norm(H(ps(CR('hurt_04'), 4))), 0, .28), (norm(mast(1.0, .6, -5)), -6), t=-12)
    tell('v_salt', 'bs_slam', (norm(H(glide(RR(6), -6, 5))), 0), (norm(mast(3.0, 1., -8)), -4), t=-10, dur=1.4); tell('v_salt', 'bs_stomp', (norm(H(C2('grunt_08'))[:int(.28 * SR)]), 0), (norm(H(C2('grunt_08'))[:int(.28 * SR)]), 0, .3), (norm(ice(1)), -10, .1), t=-12)
    tell('v_salt', 'bs_spikes', *[(norm(ps(head(ice(i % 5)), -5 + 2 * i))[:int(.3 * SR)], -9 + 2 * i, .15 * i) for i in range(6)], (thump(R, 48, 48, 1.0, 2.), -8), t=-13, dur=1.2)
    tell('v_salt', 'bs_beam', (norm(glide(seg(gl[0], .6, 1.6, .6, .1), -7, 5)), -2), (norm(flame(1.3, 0)), 0), t=-12, dur=1.4); tell('v_salt', 'bs_judge', (norm(modal_bell(np.random.default_rng(9), 392, 1.6, .9, 4.).mean(1)), 0), (norm(modal_bell(np.random.default_rng(8), 415, 1.2, .9, 4.).mean(1)), -3, .32), t=-13, dur=1.5)
    tell('v_salt', 'bs_leap', (norm(H(glide(CR('grunt_01'), 1, -7))), 0), (norm(mast(1.6, .8, -11)), -3), t=-11, dur=1.4); tell('v_salt', 'bs_tide', (norm(eq(noise(R, 1.8), hp=35, lp=160) * np.linspace(0, 1, int(1.8 * SR)) ** 1.5), -3), (norm(seg(ps(s('waterflow-sound', '*'), -9), .3, 1.7, 1.4, .1)), 0), (norm(voice(np.random.default_rng(3), [(0, 1.5, 46, .8, 'u')], 1.6, 'M', 5, 'u', tail=.5).mean(1)), -4), t=-12, dur=1.9)
if __name__ == '__main__':
    G = {k: globals()[k] for k in 'soldier knight archer monk diver giant hound oldrek salt'.split()}
    for g in sys.argv[1:] or G: SRC.clear(); G[g](); json.dump(sorted(SRC), open(f'{B.OUT}/v_{g}/src.json', 'w')); print(g, [(n, c) for n, c in REG['v_' + g]])
    # 聞き分け：同じ敵の予告どうしの、最初の0.35秒の対数メル＋時間の形の距離
    import glob, itertools
    def feat(x):
        x = x[:int(.35 * SR)]; x = np.pad(x, (0, int(.35 * SR) - len(x))); n = 1024; S_ = np.stack([np.abs(np.fft.rfft(x[i:i + n] * np.hanning(n))) for i in range(0, len(x) - n, 512)]); f = np.fft.rfftfreq(n, 1 / SR); e = np.geomspace(90, 9000, 25); m = np.stack([S_[:, (f >= a) & (f < b)].mean(1) if ((f >= a) & (f < b)).any() else S_[:, np.argmin(abs(f - a))] for a, b in zip(e[:-1], e[1:])], 1); d = 20 * np.log10(m + 1e-4); return np.clip(d - d.max(), -50, 0)
    for g in sys.argv[1:] or G:
        T = {f.split('tell_')[1][:-6]: feat(np.load(f)) for f in sorted(glob.glob(f'{B.OUT}/v_{g}/tell_*_1.npy'))}; D = sorted((float(np.sqrt(((T[a] - T[b]) ** 2).mean())), a, b) for a, b in itertools.combinations(T, 2)); print(g, '近い組', [(round(d, 1), a, b) for d, a, b in D[:3]])
