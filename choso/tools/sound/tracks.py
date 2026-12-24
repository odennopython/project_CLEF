"""曲。鐘の動機（5 ♭6 2 1）が土地の旋法で曲がり、満ち潮では上下が返る（1 7 4 5）。二つは同時に鳴らすと 空5度→減7→短3度→空5度 になる。
python tracks.py 曲名...  → 作業場/mus/<曲>_<層>.npy ＋ mp3 と design/music.json"""
import sys, os, json, time
from score import *
R = {}
def reg(k, A, Ac, B, Bc, **o):
    a, la = mel(A); c, lc = chd(Ac); b, lb = mel(B); d, ld = chd(Bc); assert abs(la - lc) < .01 and abs(lb - ld) < .01, (k, la, lc, lb, ld); R[k] = dict(A=a, Ac=c, LA=la, B=b, Bc=d, LB=lb, **o)
# 島：D エオリア。独奏チェロと鐘。動機のもとの形
reg('shima', 'A3:3 Bb3:1 E3:2 D3:6 | A3:3 Bb3:1 F4:2 E4:6 | D4:2 C4:1 Bb3:1 C4:3 A3:1 Bb3:2 A3:1 G3:1 A3:4 | A3:3 Bb3:1 E3:2 D3:6', 'Dm:4 Gm6/D:2 Dm:6 F:3 Bb:3 Asus4:2 A:4 Bb:4 F/A:4 Gm:4 A:4 Dm:4 Gm6/D:2 Dm:6',
    'C4:3 D4:1 A4:3 G4:1 F4:2 E4:1 F4:1 G4:4 A4:3 Bb4:1 D5:2 C5:2 Bb4:1 A4:1 G4:2 A4:4', 'F:4 F/A:4 Dm:4 C:4 Dm:4 Bb:4 Gm:4 A:4', bpm=52, ph=12, key=50, sc=[0, 2, 3, 5, 7, 8, 10], room='hall', wet=.55, lead='vc', k1=0, lead2='va', k2=0, col='harp2', col2='tub2', drone=(38, 45))
# 白塩の原：A ドリア。硝子の縁・弓のプサルテリウム・オーボエ。動機は 5 6 2 1（開いて明るい）
reg('shio', 'E5:4 F#5:2 B4:3 A4:6 r:3 C5:2 B4:1 A4:3 | E5:4 F#5:2 G5:3 B5:3 A5:3 F#5:3 E5:6', 'Am:4 D/F#:2 Em/G:3 Am:6 G:3 Am7:3 D:3 | Am:4 D:2 Em:3 G:3 D/A:3 D/F#:3 Em:6',
    'C5:3 D5:3 E5:5 D5:1 B4:3 G4:3 A4:6 | C5:3 D5:3 G5:5 F#5:1 E5:3 D5:3 E5:6', 'C:3 G/B:3 Am:6 Em:3 G:3 D:6 | C:3 G/B:3 Em:6 C:3 D:3 Am:6', bpm=63, ph=12, key=57, sc=[0, 2, 3, 5, 7, 9, 10], room='shore', wet=.7, lead='ob', k1=0, lead2='psal', k2=12, col='harp2', col2='glass_s', drone=(45, 52))
# 葦の沈み森：E フリギア、5拍子。低い笛・木の板・弓で擦った鉄琴。動機は 5 ♭6 ♭2 1（閉じて暗い）
reg('ashi', 'B4:3 C5:2 F4:2 E4:6 r:2 | G4:2 A4:1 B4:2 A4:1 G4:1 F4:3 E4:5 | B4:3 C5:2 D5:2 C5:1 B4:2', 'Em:5 F/E:2 Em:8 C:3 Em:2 Dm/F:5 Em:5 Em:3 Am:2 Dm:3 Em:2',
    'E4:4 F4:1 A4:3 G4:2 F4:2 D4:3 E4:5 | E4:4 F4:1 C5:3 B4:2 A4:2 F4:3 E4:5', 'Am:5 F:3 C:2 Dm:5 Em:5 Am:5 F:5 Dm:5 E5:5', bpm=58, ph=10, key=52, sc=[0, 1, 3, 5, 7, 8, 10], room='marsh', wet=.75, lead='recb', k1=0, lead2='cl', k2=0, col='balaf', col2='vibow', drone=(40, 47))
# 段々の王都：C 和声短音階。合唱とオルガン。動機はもとの形、讃歌では長調になる
reg('oto', 'G4:3 Ab4:1 D4:2 C4:2 Eb4:2 F4:2 G4:4 | C5:3 Bb4:1 Ab4:2 G4:2 F4:2 Eb4:2 D4:4 | G4:3 Ab4:1 D5:2 C5:2 Eb5:3 D5:1 C5:2 Bb4:2 | Ab4:2 G4:2 F4:2 D4:2 C4:6 r:2', 'Cm:3 Fm:1 G/B:2 Cm:2 Ab:2 Bb:2 Cm/Eb:4 | Cm:3 Eb:1 Fm:2 Cm/Eb:2 Fm/Ab:2 Cm/G:2 G:4 | Cm:3 Fm/Ab:1 G/B:2 Cm:2 Ab:3 Bb:1 Ab/C:2 Eb/Bb:2 | Fm:2 Cm/G:2 Dm7b5:2 G:2 C5:8',
    'Bb4:3 C5:1 F4:2 Eb4:2 G4:2 Ab4:2 Bb4:4 | Eb5:3 D5:1 C5:2 Bb4:2 Ab4:2 G4:2 F4:4', 'Eb:3 Ab:1 Bb/D:2 Eb:2 Eb/G:2 Fm/Ab:2 Bb:4 | Cm:3 Bb:1 Ab:2 Eb/G:2 Fm:2 Cm/Eb:2 Bb:2 G:2', bpm=56, ph=16, key=48, sc=[0, 2, 3, 5, 7, 8, 11], room='nave', wet=.6, lead='choir', k1=0, lead2='hn', k2=-12, col='orgq', col2='tub2', drone=(36, 43))
# 黒砂の炉浜：G の8音音階。低い金管・金床・ディジェリドゥ。動機は ♭5 5 ♭2 1（中心が揺れる）
reg('kuro', 'Db4:3 D4:1 Ab3:2 G3:6 Bb3:2 Ab3:2 | Db4:3 D4:1 F4:2 E4:4 Db4:2 Bb3:2 G3:2', 'Gm:4 Db/Ab:2 Gm:6 Bbm:4 | Gm:4 Bb:2 E/G#:4 Bbm:4 Gm:2',
    'G3:2 Bb3:1 Db4:1 D4:4 F4:2 E4:1 Db4:1 D4:4 | G4:3 F4:1 D4:2 Db4:2 Bb3:2 Ab3:2 G3:4', 'Gm:8 Bb:4 G:4 | Em:4 Gm/D:2 Db:2 Bbm:2 Db/Ab:2 G5:4', bpm=60, ph=16, key=55, sc=[0, 1, 3, 4, 6, 7, 9, 10], room='forge', wet=.6, lead='tb2', k1=0, lead2='hn', k2=0, col='zith', col2='anv', drone=(31, 43))
# 大裂け目：B、リディアの明るさのまま沈む。独奏コントラバスとチェロ、擦った銅鑼。動機は ♯4 5 2 1
reg('sake', 'F4:3 F#4:1 C#4:2 B3:6 r:4 | D#4:2 F4:2 A4:3 G#4:1 F4:2 C#4:2 D#4:4', 'B:4 C#/B:2 B5:6 G#m:4 | C#/F:4 A+:4 C#:4 B:4',
    'F4:3 F#4:1 A4:2 G#4:4 D#4:2 C#4:4 | B3:3 C#4:1 D#4:2 F4:2 D#4:4 C#4:4', 'B:4 F#m:2 C#/G#:4 B:2 F#m/A:4 | G#m:4 C#/F:4 B:4 A:4', bpm=46, ph=16, key=59, sc=[0, 2, 4, 6, 7, 9, 10], room='rift', wet=.8, lead='vc', k1=0, lead2='bn', k2=0, col='pno', col2='cym_bow', drone=(35, 42))
# 霜鳴きの嶺：A の空5度。独奏ヴァイオリンと女声、手鐘。動機は 5 ♭7 2 1（広く冷たい）
reg('shimo', 'E5:4 G5:2 B4:2 A4:8 | E5:4 G5:2 A5:2 E5:6 r:2 | C5:3 D5:1 E5:4 D5:2 B4:2 G4:4 | A4:4 B4:2 E4:2 A4:8', 'Am:4 Em/G:4 Am:8 | Am:4 Em:2 F:2 Am/E:8 | F:4 C/E:4 G/D:4 Em:4 | Dm:4 Em:4 A5:8',
    'A4:2 C5:2 E5:4 F5:3 E5:1 C5:4 | D5:2 E5:2 G5:4 E5:8', 'Am:8 F:8 | G:8 C:4 Em:4', bpm=50, ph=16, key=57, sc=[0, 3, 5, 7, 10], room='hall', wet=.7, lead='solo', k1=0, lead2='sv', k2=0, col='chime', col2='glk', drone=(33, 45))
def fold_in(L, inst):  # 楽器の音域へ折り返す
    S = BANK[inst]['s']; lo, hi = min(s['n'] for s in S) - 2, max(s['n'] for s in S) + 3; m = np.mean([p for *_, p in L]); k = 0
    while min(p for *_, p in L) + k < lo: k += 12
    while max(p for *_, p in L) + k > hi: k -= 12
    return tr(L, k)
def play(P, inst, L, at, vel, st=None, g=1., k=0):
    if inst == 'solo': return P.sing(tr(L, k), at, vel, st, 'F', 1, 'a', g=g * 1.1, vows=('a', 'o', 'a', 'u'))
    if inst == 'choir': return P.sing(tr(L, k), at, vel, st, 'F', 7, 'a', g=g, vows=('a', 'o', 'e', 'a')) or P.sing(tr(L, k - 12), at, vel, st, 'M', 6, 'o', g=g, vows=('o', 'a', 'o', 'u'))
    P.line(inst, fold_in(tr(L, k), inst), at, vel, st=st, g=g)
def drone(P, r, at, beats, vel=.2, st=None, choir=False):  # 空5度の地。弓が静かに入れ替わる
    lo, hi = r['drone']; step = min(beats, max(4., 8 / P.spb)); b = 0
    while b < beats - .01:
        d = min(step, beats - b) + 1.5
        for inst, p in (('cb', lo), ('vc', hi if hi >= 36 else hi + 12), ('vc', lo + 12 if lo + 12 >= 36 else lo + 24)): P.M(st).note(inst, P.t(at + b) + P.rng.normal(0, .12), d * P.spb, p, vel, .8, atk=.7, rel=1.2, swell=[(0, .5), (.5, 1), (1, .5)])
        b += step
def color(P, r, at, beats, n=3, st=None, vel=.3):  # 土地の色：まばらに置く
    k, sc = r['key'], r['sc']
    for i in range(n):
        b = at + (i + P.rng.uniform(.15, .8)) * beats / n; c = r['col2']; p = k + 12 + sc[P.rng.integers(len(sc))]
        if c in ('cym_bow',): P.tex('cym_bow', b, vel, 1., st, p=float(P.rng.choice([-7, -12, -5])), pan=P.rng.uniform(-.6, .6))
        elif c == 'anv': P.hit('anv', b, vel, .5, st, p=-5, pan=P.rng.uniform(-.5, .5))
        elif c == 'glass_s': P.M(st).note('glass_s', P.t(b), 5., p + 12 * (p < 72), vel, .8, atk=.8, rel=2., bus='fx')
        elif c == 'vibow': P.M(st).note('vibow', P.t(b), 5., p + 12 * (p < 57), vel, .9, atk=.6, rel=1.5, bus='fx')
        elif c == 'tub2': P.bell(p, b, vel, st, .5)
        else: P.M(st).note(c, P.t(b), 5., p + 12, vel, .9, bus='perc')
def field(k, seed=1):
    """探索：独奏が動機を言い、間を置き、対の旋律、最後に動機とその返しが重なる。層 b は同じ和音の上の刻みと太鼓"""
    r = R[k]; LA, LB = r['LA'], r['LB']; gap = r['ph']; tot = gap + LA + gap + LB + gap / 2 + LA + gap; P = Piece(tot, r['bpm'], seed, r['room'], r['wet'], rub=.05, phrase=r['ph'], stems=('a', 'b'))
    a1, b1, a2 = gap, gap + LA + gap, gap + LA + gap + LB + gap / 2; m0 = part(r['A'], 0, 12 if k != 'shio' else 15); ax = r['key'] % 12
    drone(P, r, 0, tot, .16); color(P, r, 0, tot, int(tot / 14), vel=.28); P.bell(r['key'] - 12, .5, .45, hard=.4); P.bell(r['key'] - 12, a2 - gap / 2, .35, hard=.4)
    play(P, r['lead'], r['A'], a1, .42, g=1.15); P.pad(r['Ac'], a1, .16, bass=None, insts=('va', 'va', 'vn', 'vn'), ranges=[(50, 62), (55, 69), (62, 74), (67, 81)], g=.6)
    P.arp(r['col'], r['Bc'], 1., b1, .30, lo=50, n=5, g=.7, skip=.3); play(P, r['lead2'], r['B'], b1, .40, g=1.05, k=r['k2']); P.pad(r['Bc'], b1, .24, g=.75)
    V = P.pad(r['Ac'], a2, .30, g=.8, thick=True); play(P, r['lead'], r['A'], a2, .55, g=1.15); inv = invert(m0, m0[-1][2]); inv = tr(inv, 0); play(P, r['lead2'], [(b, d, p + (r['key'] % 12 + 7 - inv[-1][2]) % 12) for b, d, p in inv], a2 + LA / 2, .34, g=.8, k=r['k2'])
    P.arp(r['col'], r['Ac'], 1.5, a2, .22, lo=50, n=4, g=.55, skip=.35)
    # 危険の層：低い弦の刻み、皮の太鼓、擦れた高い弦
    seq = [(0, chd(f"{'C C# D Eb E F F# G Ab A Bb B'.split()[r['key'] % 12]}5:{gap:g}")[0]), (a1, r['Ac']), (a1 + LA, chd(f"{'C C# D Eb E F F# G Ab A Bb B'.split()[r['key'] % 12]}5:{gap:g}")[0]), (b1, r['Bc']), (b1 + LB, chd(f"{'C C# D Eb E F F# G Ab A Bb B'.split()[r['key'] % 12]}5:{gap / 2:g}")[0]), (a2, r['Ac']), (a2 + LA, chd(f"{'C C# D Eb E F F# G Ab A Bb B'.split()[r['key'] % 12]}5:{gap:g}")[0])]
    for at, C in seq: P.ost('vc_sp', C, [0, 0, 2, 0, 0, 1], .5, at, .5, 'b', 36, 1., [1, .5, .8, .55, .7, .9]); P.ost('cb_sp', C, [0, '-', '-', 0, '-', '-'], .5, at, .55, 'b', 28, 1.1); P.pad(C, at, .3, 'b', insts=('va_tr', 'vn_tr'), bass=None, ranges=[(55, 67), (64, 76)], g=.55)
    n = int(tot // 6); P.drum('frameL', 'X..o.x ..x.o.', int(tot // 6), 0, .5, .6, 'b', .9); P.drum('taiko', 'X....... ....', n, 0, .5, .6, 'b', .7); P.drum('bd', 'x.....o.....', n, 0, .5, .45, 'b', .8)
    P.m['a'].gain = dict(choirF=1.8, choirM=1.5, solo=1.6, hn=1.3, tb2=1.3, recb=1.4); return P, dict(a=dict(target=-21, mud=.15, pres=.3 if k != 'shio' else 0), b=dict(target=-21, mud=.3, pres=.5))
def high(k, seed=2):
    """満ち潮：動機が上下を返して昇る。寄せては返す分散和音と、口を閉じた声"""
    r = R[k]; L, C, n = r['LB'], r['Bc'], 3 if r['LB'] * 60 / r['bpm'] > 34 else 4; P = Piece(L * n + r['ph'], r['bpm'] * .94, seed, r['room'], min(.85, r['wet'] + .12), rub=.07, phrase=r['ph']); m0 = part(r['A'], 0, 12 if k != 'shio' else 15); inv = invert(m0, m0[-1][2]); inv = tr(inv, 12 if inv[0][2] < 55 else 0)
    drone(P, r, 0, P.beats, .15); color(P, r, 0, P.beats, int(P.beats / 12), vel=.26)
    for i in range(n):
        at = i * L; P.arp('harp2', C, .5, at, .26 + .05 * (i == 1), lo=46, n=7, g=.8, order='wave', skip=.12); P.choir(C, at, .26 + .1 * (i % 2), vow='u', parts='SATB' if i else 'TB', n=4, g=.55, breath=.12); P.pad(C, at, .2 + .06 * i, g=.6)
        for q in (0, L / 2) if i else (L / 2,): play(P, ('fl', r['lead2'], 'fl', 'sv')[i % 4], inv, at + q, .36, g=.9)
        P.wp(r['key'] + 12, at + L * .6, 8, .35)
    P.bell(r['key'], L * n, .4, hard=.35); P.bell(r['key'] + 7, L * n + 4, .28, hard=.35); return P, dict(a=dict(target=-21))
def deep(k, seed=3):
    """深み：旋律は動機の欠片だけ。長い沈黙のある、金属と息と低い弦"""
    r = R[k]; bt = 120.; P = Piece(bt, 48, seed, {'shima': 'cave', 'shio': 'cave', 'ashi': 'cave', 'shimo': 'rift'}.get(k, r['room']), .85, rub=.0, phrase=16, tail=12.); key, sc, rg = r['key'], r['sc'], P.rng; m0 = part(r['A'], 0, 12 if k != 'shio' else 15); drone(P, r, 0, bt, .13)
    for i in range(7): P.tex(['cym_bow', 'gongscr', 'bdrub', 'cym_scr', 'cymb2', 'brakeb', 'bdrub'][i], (i + rg.uniform(.1, .7)) * bt / 7, .3, .9, p=float(rg.choice([-12, -7, -5, 0])), pan=rg.uniform(-.7, .7), rev=bool(i % 3 == 1), maxs=8)
    for i in range(4): P.wp(key + rg.choice([0, 7, 12]), i * 30 + rg.uniform(2, 14), 10, .38)
    for i, (inst, q, c) in enumerate((('vc', 8, 0), (r['lead2'], 38, 1), ('cb_nv', 64, 0), (r['lead'] if r['lead'] not in ('choir', 'solo') else 'sv', 92, 2))): f = m0[:4 - (i % 2)]; f = [(b * 1.5, d * 1.5, p) for b, d, p in f]; play(P, inst, f, q, .3, g=.95)
    for i in range(5): b = rg.uniform(0, bt - 8); P.pad([(0, 7., 0, 0, [(key + sc[j % len(sc)]) % 12 for j in (0, 1 + i % 2, 4)])], b, .14, insts=('vn_tr', 'vn', 'va'), bass=None, ranges=[(66, 78), (70, 84), (55, 67)], g=.4)
    P.sing([(0, 9., key - 12), (9, 9., key - 11 if 1 in sc else key - 10), (18, 10., key - 12)], 46, .3, None, 'M', 6, 'u', g=.8, breath=.2); P.bell(key - 12, 30, .3, hard=.25); P.bell(key - 12 + sc[-2], 104, .24, hard=.25)
    for i in range(9): P.M(None).note(r['col'], P.t(rg.uniform(0, bt)), 3., key + 12 * rg.integers(0, 2) + sc[rg.integers(len(sc))], .22, .6)
    return P, dict(a=dict(target=-23))
# ---- 主 ----
BO = {}
def boss(k, rk, bar, bpm, A, Ac, B, Bc, **o):
    a, la = mel(A); c, lc = chd(Ac); b, lb = mel(B); d, ld = chd(Bc); assert abs(la - lc) < .01 and abs(lb - ld) < .01 and abs(la - lb) < .01, (k, la, lc, lb, ld); BO[k] = dict(r=rk, bar=bar, bpm=bpm, A=a, Ac=c, B=b, Bc=d, L=la, **o)
boss('boss_oldrek', 'shima', 4, 88, 'A3:3 Bb3:1 E3:2 D3:2 D4:3 C4:1 C#4:2 A3:2 | Bb3:3 A3:1 G3:3 Bb3:1 A3:2 C#4:2 E4:4', 'Dm:4 Dm/C:4 Bb:4 A:4 Gm:4 Eb:4 A7b9:4 A:4', 'D5:3 F5:1 E5:2 C5:2 D5:2 A4:2 C5:3 Bb4:1 | Bb4:2 D5:2 A4:3 F4:1 G4:2 Eb5:2 E5:2 C#5:2', 'Bb:4 C:4 Dm:4 F:4 Gm:4 Dm/F:4 Eb:4 A:4',
     lead=('hn', 'tb'), top=('vn', 'va'), ost=[0, 0, 3, 0, 2, 0, 1, 0], big='X..x..X.', mid='..o.x..o', orn='org', chain=1, up=3, bpm2=100, tide=(50, 57))
boss('boss_salt', 'shio', 3, 138, 'E5:3 F5:3 B4:3 D5:3 A4:3 C5:3 B4:6 | E5:3 A5:3 F#5:3 D5:3 C5:3 A4:3 G#4:6', 'Am:6 G:6 F:6 E:6 Am:6 D/F#:6 F:6 E7:6', 'G5:3 E5:3 D5:3 G5:3 C5:3 E5:3 B4:6 | A4:3 C5:3 G5:4 E5:2 F5:3 D5:3 E5:6', 'C:6 G/B:6 Am:6 Em/G:6 F:6 C/E:6 Dm:6 E:6',
     lead=('ob', 'hn'), top=('vn', 'sv'), ost=[0, 2, 3, 2, 1, 2], big='X...x.x.....', mid='..o.o.x..oo.', orn='glass', up=2, bpm2=150, tide=(57, 64))
boss('boss_kagura', 'kuro', 3.5, 126, 'Db4:3 D4:.5 Ab3:2 G3:1.5 G3:3.5 r:3.5 Db4:3 D4:.5 F4:2 D4:1.5 E4:2 B3:1.5 G#3:3.5 | D4:3 Eb4:.5 Bb3:2 G3:1.5 Ab3:2 F3:1.5 Db4:3.5 Bb3:2 Db4:1.5 F4:3.5 D4:2 B3:1.5 G3:3.5', 'Gm:7 Gm:7 Bb:7 E/G#:7 Gm:7 Db/Ab:7 Bbm:7 G:7', 'G4:3 B4:.5 E4:3.5 D4:2 Bb4:1.5 G4:3.5 F4:2 Db5:1.5 Bb4:3.5 Ab4:2 F4:1.5 Db5:3.5 | B4:2 E5:1.5 G4:3.5 F5:2 Db5:1.5 Bb4:3.5 Ab4:2 Db5:1.5 F5:3.5 D5:2 B4:1.5 G4:3.5', 'Em:7 Gm:7 Bbm:7 Db:7 Em:7 Bbm:7 Db:7 G:7',
     lead=('tb', 'tu'), top=('hn', 'va'), ost=[0, 0, 3, 0, 2, 0, 1], big='X...X..', mid='..x..xo', orn='anvil', up=3, bpm2=138, tide=(55, 61))
boss('boss_yaso', 'ashi', 5, 108, 'B3:3 C4:2 F3:2 E3:3 B3:3 C4:2 D4:3 A3:2 | C4:3 E4:2 F4:3 C4:2 B3:2 F4:3 E4:5', 'Em:5 F/E:5 Em:5 Dm/F:5 Am:5 F:5 Dm:5 E:5', 'E5:3 C5:2 D5:3 B4:2 C5:3 A4:2 B4:5 | E5:3 A5:2 F5:3 D5:2 C5:3 F5:2 E5:5', 'Am:5 G:5 F:5 E:5 Am:5 Dm:5 F:5 E:5',
     lead=('bn', 'vc'), top=('cl', 'vn'), ost=[0, '-', 2, 0, '-', 1, 0, '-', 3, 2], big='X.....x...', mid='..o.x..o.x', orn='wood', up=3, bpm2=120, tide=(52, 59))
boss('boss_kokumori', 'oto', 4, 80, 'G4:3 Ab4:1 Ab4:2 F4:2 D4:3 B3:1 C4:4 | C5:3 Eb5:1 C5:2 Ab4:2 F4:2 D4:2 G4:4', 'Cm:4 Fm/C:4 G/B:4 Cm:4 Ab:4 Fm:4 Dm7b5:4 G:4', 'Bb4:3 C5:1 F5:2 D5:2 Eb5:3 D5:1 D5:2 Bb4:2 | C5:3 Eb5:1 Bb4:2 G4:2 Ab4:2 C5:2 B4:4', 'Eb:4 Bb/D:4 Cm:4 Gm:4 Ab:4 Eb/G:4 Fm:4 G:4',
     lead=('hn', 'vc'), top=('vn', 'va'), ost=[0, 2, 3, 2, 1, 2, 3, 2], big='X.......x...x...'[:8], mid='o.o.o.o.', orn='org', up=2, bpm2=96, tide=(48, 55))
boss('boss_sake', 'sake', 6, 96, 'F4:3 F#4:3 C#4:3 F4:3 D#4:3 B3:3 E4:3 C#4:3 | B3:3 D#4:3 F4:3 G#4:3 A4:3 F#4:3 F4:6', 'B:6 C#/B:6 B:6 A:6 G#m:6 C#/F:6 F#m:6 C#:6', 'E5:3 C#5:3 B4:3 E5:3 A4:3 C#5:3 G#4:6 | C#5:3 E5:3 F#5:3 D#5:3 F5:3 G#5:3 C#5:6', 'A:6 E/G#:6 F#m:6 C#:6 A:6 B:6 C#:12',
     lead=('vc', 'bn'), top=('va', 'vn'), ost=[0, '-', 0, 2, '-', 1, 0, '-', 3, '-', 2, '-'], big='X.....x..x..', mid='...o..o..o.x', orn='water', up=-2, bpm2=108, tide=(47, 54))
boss('boss_shimo', 'shimo', 4, 152, 'E5:4 G5:2 B4:2 A4:4 C5:4 G4:4 C5:2 E5:2 B4:8 | A4:4 D5:2 F5:2 E5:4 C5:4 A5:4 G5:2 F5:2 E5:8', 'Am:8 F:8 C:8 Em:8 Dm:8 Am/C:8 F:8 E:8', 'C5:4 A4:4 B4:4 D5:4 G5:4 E5:4 E5:4 C5:4 | F5:4 A5:4 D5:4 F5:4 E5:4 B4:4 G#4:8', 'F:8 G:8 Em:8 Am:8 F:8 Dm:8 E:16',
     lead=('sv', 'hn'), top=('vn', 'solo'), ost=[0, 2, 3, 2, 1, 2, 3, 2], big='X...x.x.', mid='..o...oo', orn='chime', up=3, bpm2=164, tide=(57, 64))
def fight(k, ph, seed=11):
    """主：段1は 刻み→動機→合唱→対の旋律→息の間→全奏。段2は高く移し、動機とその返しを同時に鳴らす（引き潮と満ち潮が一つの間に来る）"""
    b = BO[k]; r = R[b['r']]; L = b['L']; T = b['up'] if ph == 2 else 0; bpm = b['bpm2'] if ph == 2 else b['bpm']; n = 6; P = Piece(L * n, bpm, seed + ph, 'nave' if b['orn'] == 'org' else r['room'] if r['room'] != 'shore' else 'hall', .42, rub=0, phrase=16, tail=8.); A, Ac, B, Bc = tr(b['A'], T), trc(b['Ac'], T), tr(b['B'], T), trc(b['Bc'], T); bars = int(round(L / b['bar'])); st8 = .5
    mirror = invert(part(b['A'], 0, L / 4), b['A'][0][2]); mirror = [(q, d, p + T + 12) for q, d, p in mirror]; plan = ['I', 'A', 'C', 'B', 'X', 'T'] if ph == 1 else ['T', 'A', 'B', 'X', 'C', 'T']
    for i, s in enumerate(plan):
        at = i * L; C = Bc if s in 'B' else Ac; hot = (.0 if ph == 1 else .1) + {'I': .0, 'A': .06, 'C': .12, 'B': .15, 'X': -.2, 'T': .22}[s]; v = min(.95, .62 + hot)
        if s != 'X':
            P.ost('vc_sp', C, b['ost'], st8, at, v, lo=36, g=1.05, acc=[1, .55, .8, .6]); P.ost('cb_sp', C, [0, '-'] if ph == 1 else [0, 0, '-', 0], st8, at, v, lo=28, g=1.2)
            if s in 'CBT' or ph == 2: P.ost('va_sp', C, b['ost'][::-1], st8, at, v * .85, lo=55, g=.8, acc=[.6, 1, .55, .85]); P.ost('vn_sp', C, [3, 2, 1, 2] if ph == 1 else [3, 4, 5, 4, 3, 2], st8 if ph == 1 else .25 if bpm < 110 else .5, at, v * .7, lo=62, g=.6)
            P.drum('taiko', b['big'], int(L / (len(b['big']) * .5)), at, .5, v, g=1.3); P.drum('tomL', b['mid'], int(L / (len(b['mid']) * .5)), at, .5, v * .8, g=.8, pan=.3); P.drum('bd', 'X' + '.' * (int(b['bar'] * 2) - 1), bars, at, .5, v, g=1.2)
            if ph == 2 or s == 'T': P.drum('frameS', 'xo.oxo.x', int(L / 4), at, .5, v * .7, g=.6, pan=-.4); P.drum('rope', 'o.xo..x.', int(L / 4), at, .5, v * .5, g=.5, pan=.2)
            for q in range(bars):
                if q % 2 == 0 and s in 'BT': P.M(None).note('timp', P.t(at + q * b['bar']), 2., 41 + (C[min(q, len(C) - 1)][3] - 41) % 12, v, 1.4)
        P.bass(C, at, v * .7, inst='cb', g=.8)
        if s in 'AT': 
            for j, q in enumerate(b['lead']): play(P, q, A, at, min(1, v + .1), g=1.3 - .2 * j, k=0 if j == 0 else 0)
            play(P, 'tb2', A, at, v, g=.7, k=-12)
        if s == 'I': play(P, b['lead'][1], part(A, 0, L / 2), at + L / 2, .5, g=.9); P.pad(C, at, .3, insts=('va_tr', 'vn_tr'), bass=None, ranges=[(55, 67), (62, 74)], g=.6)
        if s in 'CT': P.choir(C, at, v, vows=('a', 'o', 'a', 'e'), n=4, g=.95 if s == 'C' else .8); P.pad(C, at, .5, insts=('hn', 'hn', 'tb'), bass='tu', ranges=[(46, 58), (52, 65), (57, 67)], g=.6, bassoct=0, sus=0)
        if s == 'B' or (s == 'T' and ph == 2): 
            for j, q in enumerate(b['top']): play(P, q, B if s == 'B' else tr(A, 12), at, min(1, v + .12), g=1.25 - .25 * j)
            P.pad(C, at, .5, insts=('vc', 'va', 'hn'), bass=None, ranges=[(43, 58), (53, 67), (55, 67)], g=.75)
        if ph == 2 and s in 'AT': play(P, 'tp', mirror, at, .7, g=.55); play(P, 'tp', mirror, at + L / 2, .75, g=.55)
        if s == 'X':  # 息の間。次の一撃の前に、音が引く
            P.choir(part(C, 0, L / 2), at, .35, vow='o', parts='TB', n=5, g=1.); P.sing(tr(part(b['A'], 0, L / 4), T + (0 if np.mean([p for *_, p in b['A']]) > 62 else 12)), at + L / 4, .5, sex='F', n=1, g=.9); P.pad(C, at, .3, insts=('vc_tr', 'va_tr', 'vn_tr'), g=.7); P.drum('taiko', 'x.......o.......', int(L / 8), at, .5, .4, g=1.); P.tex('cym_bow', at + 1, .4, 1., p=-5); P.wp(b['tide'][0] + T + 12, at + L * .3, L * .4, .4)
            P.hit('bdcresc', at + L - 4.5 / P.spb if L * P.spb > 6 else at, .8, 1.1, spread=0); P.hit('cym_cresc', at + L - 4. / P.spb, .7, .9, spread=1); P.ost('vc_sp', part(C, L / 2, L), [0, 0, 0, 0], .5, at + L / 2, .4, lo=36, g=.9)
        if b.get('orn') == 'org' and (s in 'CT' or ph == 2 and s == 'B'): P.pad(C, at, .6, insts=('org', 'org', 'org', 'org'), bass='orgP', ranges=[(48, 60), (55, 67), (60, 72), (67, 79)], g=.42, sus=0, shape=(1, 1, 1), bg=.9, bassoct=0)
        if b['orn'] == 'anvil' and s != 'X': P.drum('anv', '..x..X.' if ph == 1 else 'x.x..X.', bars, at, .5, .75, g=.5, pan=-.3); P.drum('brakeh', 'X......', bars, at, .5, .7, g=.45, pan=.4)
        if b['orn'] == 'glass' and s in 'CBT': P.arp('psal_pz', C, .5, at, .5, lo=70, n=5, g=.5, order='wave', skip=.05)
        if b['orn'] == 'wood' and s != 'X': P.drum('logd', 'X..x.x.X..', bars, at, .5, .7, g=.8, pan=-.4); P.drum('logh', '..x.x..x.x', bars, at, .5, .6, g=.6, pan=.4)
        if b['orn'] == 'water': P.tex('gongscr', at + 2, .5, 1., p=-7); P.wp(b['tide'][1] + T, at + L * .5, L * .4, .3)
        if b['orn'] == 'chime' and s != 'X': P.arp('chime', C, 1., at, .5, lo=72, n=4, g=.5, order='wave', skip=.15); P.pad(C, at, .5, insts=('vn_tr', 'vn_tr'), bass=None, ranges=[(68, 80), (74, 86)], g=.5)
        P.bell(b['tide'][i % 2] + T - (12 if s in 'TX' else 0), at, 1.0 if s in 'TX' else .6, hard=.8); 
        if s in 'BT': P.hit('crash', at, .75, .7); P.hit('gong', at, .6, .5)
        if i + 1 < n and plan[i + 1] in 'BT' and s != 'X': P.hit('cym_cresc', at + L - 3.5 / P.spb, .6, .7, spread=1); P.drum('tomL', 'xxxxXxXX', 1, at + L - 2, .25, .75, g=.9)
    P.m['a'].gain = dict(cb=.55, vc=.8, vn=1.7, va=1.25, sv=1.5, hn=1.35, tb=1.35, tb2=1.3, tp=1.5, tu=1.1, choirF=1.9, choirM=1.6, org=1.6, orgP=1., solo=2.6, fx=1.6, bell=1.35, ob=1.6, cl=1.6, bn=1.4, chime=1.4, psal=1.4)
    return P, dict(a=dict(target=-14 if ph == 1 else -13.5, mud=.35, pres=.7, air=.5))
# ---- ほかの曲 ----
def title(seed=21):
    r = R['shima']; LA, LB = r['LA'], r['LB']; P = Piece(16 + LA + 8 + LB + LA + 16, 52, seed, 'nave', .55, rub=.06, phrase=12); a1 = 16; b1 = a1 + LA + 8; a2 = b1 + LB; drone(P, r, 0, b1 + 4, .16); P.bell(50, .5, .8, hard=.5, sec=14); P.bell(57, 8.5, .4, hard=.35); play(P, 'vc', r['A'], a1, .46, g=1.25); P.pad(r['Ac'], a1 + 0, .14, insts=('va', 'vn', 'vn'), bass=None, ranges=[(53, 65), (60, 72), (65, 79)], g=.55)
    P.pad(r['Bc'], b1, .42, g=.95, thick=True); play(P, 'hn', r['B'], b1, .5, g=1.0); P.choir(r['Bc'], b1, .34, vow='o', n=5, g=.7); P.arp('harp2', r['Bc'], .5, b1, .32, lo=48, n=6, g=.6, order='wave'); P.hit('cym_cresc', a2 - 4, .5, .8, spread=1); P.bell(38, a2, 1., hard=.7, sec=14); P.hit('gong', a2, .5, .6)
    P.pad(r['Ac'], a2, .62, g=1.1, thick=True); play(P, 'vn', r['A'], a2, .68, g=1.2, k=24); play(P, 'vc', r['A'], a2, .6, g=.9); P.choir(r['Ac'], a2, .6, vows=('a', 'o', 'a', 'a'), n=5, g=.85)
    for q in (0, 12, 40): play(P, 'hn', [(b, d, p) for b, d, p in ((0, 3, 62), (3, 1, 61), (4, 2, 67), (6, 6, 69))], a2 + q, .6, g=.95)  # 動機の返し：D C♯ G A
    P.bass(r['Ac'], a2, .5, inst='orgP', g=.5); end = a2 + LA; drone(P, r, end - 2, 18, .16); play(P, 'vc', [(0, 3, 57), (3, 1, 58), (4, 2, 52), (6, 6, 50)], end + 1, .3, g=1.); P.bell(50, end + 8, .5, hard=.4); P.m['a'].gain = dict(choirF=1.6, choirM=1.4, hn=1.3, bell=1.4, vn=1.2, harp2=1.5); return P, dict(a=dict(target=-18, mud=.2, pres=.5, air=.4))
def rest(seed=22):  # 鐘のもと：竪琴と二本の弦。動機は長調の光に少しだけ触れる
    C, L = chd('Dm:6 Bb:6 F/A:6 C:6 Gm:6 Dm/F:6 Eb:6 Asus4:3 A:3 Dm:6 Bb:6 F/A:6 Gm:6 D/F#:6 Gm:6 A:6 D5:6'); P = Piece(L, 60, seed, 'hall', .65, rub=.07, phrase=12); P.arp('harp2', C, 1., 0, .30, lo=50, n=5, g=1., order='wave', skip=.12, dur=4.); m, _ = mel('A4:3 Bb4:1 E4:2 D4:6 r:6 C5:3 A4:3 Bb4:4 A4:2 G4:3 F4:3 G4:6 r:6 | A4:3 Bb4:1 F5:2 D5:6 C5:3 A4:3 Bb4:6 A4:4 F#4:2 G4:6 E4:6 D4:6'); play(P, 'va', part(m, 0, 48), 0, .34, g=1.05); play(P, 'vc', part(m, 48, 96), 48, .36, g=1.1, k=-12); P.pad(C, 0, .15, insts=('va', 'vn'), bass='cb', ranges=[(53, 65), (62, 76)], g=.5); P.M(None); [P.M(None).note('chime', P.t(b), 5., p, .3, .7) for b, p in ((12, 74), (30, 81), (60, 77), (78, 78), (90, 74))]; P.bell(50, 0, .3, hard=.25); return P, dict(a=dict(target=-22))
def death(seed=23):  # 溺没：動機の最後の二音だけが落ちきらずに残る
    P = Piece(14, 60, seed, 'nave', .8, loop=False, tail=3.); P.bell(38, 0, .9, hard=.45, sec=12); P.M(None).note('vc', .1, 3., 57, .5, 1.1, rel=1.); P.M(None).note('vc', 3., 1.4, 58, .45, 1.1, legato=True); P.M(None).note('vc', 4.4, 6., 52, .4, 1.1, legato=True, glide=-3, rel=2.5); P.pad(chd('Gm6/D:12')[0], .2, .22, insts=('va', 'va', 'vn_tr'), ranges=[(50, 62), (55, 67), (64, 74)], g=.7); P.sing([(1, 9, 38)], 0, .4, sex='M', n=6, vow='u', g=1., breath=.2); P.tex('bdrub', .5, .5, 1., p=-7); return P, dict(a=dict(target=-19))
def victory(seed=24):  # 鎮魂：勝ち鬨ではなく、遠い鐘がひとつずつ増え、返しの動機が空5度に着く
    P = Piece(24, 56, seed, 'nave', .75, loop=False, tail=4.); [P.bell(p, b, g, hard=.4, sec=12) for b, p, g in ((0, 50, .8), (4, 57, .45), (8, 62, .32), (12, 69, .22))]; C, _ = chd('D5:4 Bb/D:4 Gm/D:4 D:10'); P.choir(C, 2, .4, vows=('o', 'o', 'a', 'a'), n=5, g=.9); P.pad(C, 2, .3, g=.8); play(P, 'vc', [(0, 3, 50), (3, 1, 49), (4, 2, 55), (6, 8, 57)], 4, .45, g=1.1); play(P, 'vn', [(0, 3, 74), (3, 1, 73), (4, 2, 79), (6, 7, 81)], 10, .3, g=.8); return P, dict(a=dict(target=-19))
NAME = dict(shima='漂着の島', shio='白塩の原', ashi='葦の沈み森', oto='段々の王都', kuro='黒砂の炉浜', sake='大裂け目', shimo='霜鳴きの嶺'); BN = dict(boss_oldrek='錨の司教', boss_salt='白塩の灯守', boss_kagura='大鋳所の主', boss_yaso='聴き殿の主', boss_kokumori='壺負いの刻守り', boss_sake='大裂け目の主', boss_shimo='嶺の主')
T = {'title': (title, '潮葬', None, '題'), 'rest': (rest, '鐘のもと', None, '休む'), 'death': (death, '溺没', None, '死'), 'victory': (victory, '鎮魂', None, '主を倒した')}
for k, n in NAME.items(): T[k + '_field'] = (lambda k=k: field(k), n, k, '探索'); T[k + '_high'] = (lambda k=k: high(k), n + '・満ち潮', k, '満ち潮の探索'); T[k + '_deep'] = (lambda k=k: deep(k), n + '・深み', k, '迷宮')
for k, n in BN.items(): T[k + '_p1'] = (lambda k=k: fight(k, 1), n, BO[k]['r'], '主・前半'); T[k + '_p2'] = (lambda k=k: fight(k, 2), n + '・満ちる', BO[k]['r'], '主・後半')
PLAN = [(f'{r}_{s}', f'{NAME[r]}・{j}', r, u, sec) for r in ('shio', 'ashi', 'oto', 'kuro', 'sake', 'shimo') for s, j, u, sec in (('legacy', '大迷宮', '大迷宮', 210), ('night', '夜', '探索', 180), ('fboss_p1', '野の主', '主・前半', 130), ('fboss_p2', '野の主・満ちる', '主・後半', 130), ('npc', '人', '人物', 120))] + [(f'g_{i}', n, None, u, sec) for i, (n, u, sec) in enumerate((('序', '物語', 180), ('鍛える者', '人物', 120), ('船', '移動', 150), ('大鐘楼', '大迷宮', 240), ('最後の主・一', '主・前半', 180), ('最後の主・二', '主・後半', 180), ('最後の主・三', '主・後半', 180), ('結び・引く', '結末', 240), ('結び・満ちる', '結末', 240), ('名を送る', '物語', 90), ('幕', '結末', 420), ('漂着の島・夜', '探索', 180), ('漂着の島・大聖堂', '大迷宮', 210), ('騎乗', '移動', 180), ('鐘の街道', '探索', 180), ('沈んだ礼拝', '眺め', 150), ('名のない海', '眺め', 180), ('嵐', '探索', 180)))]
EST = lambda i: dict(title=203, rest=96, death=17, victory=30).get(i) or dict(field=172, high=130, deep=150, p1=130, p2=118)[i.rsplit('_', 1)[1]]
W_ = W + '/mus'; G = os.path.dirname(os.path.abspath(__file__)) + '/../../game/assets/audio'; DJ = os.path.dirname(os.path.abspath(__file__)) + '/../../design/music.json'
def export(id, x, kb, loop):  # 輪の曲は前後に1秒ずつ重ねて書く
    from pack import enc, FR
    pre = FR * 42 if loop else FR * 4; y = np.concatenate([x[-pre:], x, x[:pre]]) if loop else np.concatenate([np.zeros((pre, 2), np.float32), x, np.zeros((pre, 2), np.float32)]); os.makedirs(G + '/m', exist_ok=True); return dict(f=f'm/{id}.mp3', fb=kb * 3, bytes=enc(y, f'{G}/m/{id}.mp3', kb, 2), pre=pre / SR)
def index():  # 台帳：作った物だけに長さと大きさが入る。合格は付けない（docs/17）
    M = {**(json.load(open(G + '/music.json'))['tracks'] if os.path.exists(G + '/music.json') else {}), **(json.load(open(W_ + '/made.json')) if os.path.exists(W_ + '/made.json') else {})}; M.get('shio_field', {}).get('layers', {}).pop('b', None); L = [dict(id=i, name=n, region=r, use=u, sec=M[i]['sec'] if i in M else EST(i), layers=sorted(M[i]['layers']) if i in M else [], state='candidate' if i in M else 'planned', ready=False) for i, (f, n, r, u) in T.items()] + [dict(id=i, name=n, region=r, use=u, sec=sec, layers=[], state='planned', ready=False) for i, n, r, u, sec in PLAN]
    json.dump(dict(note='state は candidate（書き出した。人は未試聴）か planned（未作成。sec は予定）。ready は審査役だけが付ける', motif=dict(low='5 b6 2 1', high='1 7 4 5'), tracks=L), open(DJ, 'w'), ensure_ascii=False, indent=1); json.dump(dict(tracks=M), open(G + '/music.json', 'w'), separators=(',', ':'), ensure_ascii=False); s = sum(t['sec'] for t in L); c = sum(t['sec'] for t in L if t['state'] == 'candidate'); print(f"曲 {len(L)}  予定 {s / 60:.1f}分  書き出し済み {len(M)}曲 {c / 60:.1f}分")
if __name__ == '__main__':
    from look import stat
    os.makedirs(W_, exist_ok=True); t00 = time.time()
    for i in sys.argv[1:]:
        if time.time() - t00 > 170: print('時間切れ。残り', sys.argv[sys.argv.index(i):]); break
        t0 = time.time(); P, tg = T[i][0](); bus = {f'{m}:{k}': round(20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)) for m, M_ in P.m.items() for k, x in M_.bus.items()}; O = P.out(tg); M = json.load(open(W_ + '/made.json')) if os.path.exists(W_ + '/made.json') else {}; e = dict(sec=round(P.m[P.st].N / SR, 4) if P.loop else round(len(O['a']) / SR, 4), loop=P.loop, layers={})
        for k, x in O.items(): kb = 128 if '_p' in i or i == 'title' else 96; f = export(f'{i}_{k}', x, kb, P.loop); e['pre'] = f.pop('pre'); e['layers'][k] = f; np.save(f'{W_}/{i}_{k}.npy', x.astype(np.float16)); print(i, k, {a: (str(b) if not isinstance(b, list) else [float(q) for q in b]) for a, b in stat(x, P.loop).items()}, f['bytes'], flush=True)
        M = json.load(open(W_ + '/made.json')) if os.path.exists(W_ + '/made.json') else {}; M[i] = e; json.dump(M, open(W_ + '/made.json', 'w')); print('  席', bus, f'{time.time() - t0:.0f}秒', flush=True)
    index()
