"""代わりの主（約170体）の曲：土地ごとに一つ。一人ずつの曲（nushi.py・nushi_roku.py）より小さな編成で、合唱とオルガンは使わない。
主題は、その土地の主の歌や動機の断片。拍と仕掛けは、その土地で人々がしていた事から。nushi_<土地>_p1 と _x（三割）"""
from nushi_roku import *
TC = dict(  # bpm、小節の拍、部屋、和音 A・B、旋律 A・B、並び
  shima=(96, 3, 'hall', 'Dm:6 Gm/D:3 Dm:3 F:3 C:3 Bb:3 A:3', 'Gm:6 Dm/F:6 Eb:3 Bb/D:3 A:6', 'A3:2 Bb3:1 E3:2 D3:1 r:3 D4:2 C4:1 A3:2 C4:1 G3:3 Bb3:2 A3:1 C#4:3', 'Bb3:3 D4:2 C4:1 A3:3 F3:3 G3:2 Bb3:1 D4:3 C#4:3 E4:3', 'AABA'),
  shio=(118, 4, 'hall', 'Am:4 G:4 D/F#:4 E:4 Am:4 C:4 D/F#:4 Em:4', 'C:4 G/B:4 Am:4 Em/G:4 F:4 C/E:4 Dm:4 E:4', 'E4:1 A4:.5 B4:.5 D5:1 C5:.5 B4:.5 B4:1 D5:1 G4:2 A4:1 D5:.5 F#5:.5 E5:1 D5:1 B4:3 r:1 E4:1 A4:.5 B4:.5 C5:2 E5:1 D5:.5 C5:.5 G4:2 F#4:1 A4:1 D5:2 B4:3 r:1', 'G4:2 C5:1 E5:1 D5:3 B4:1 C5:2 A4:2 B4:4 A4:2 C5:1 F5:1 E5:3 C5:1 D5:2 F5:2 E5:2 G#4:2', 'AABA'),
  ashi=(112, 5, 'marsh', 'Em:5 F/E:5 Dm/F:5 Em:5 C:5 E:5', 'Am:5 Em/G:5 F:5 Dm:5 Bm7b5:5 E:5', 'B3:1 C4:1 F4:1 E4:1 r:1 C4:1 F4:1 A4:1 F4:1 r:1 F4:1 D4:1 A3:1 D4:1 r:1 E4:3 r:2 G4:1 E4:1 C4:1 E4:1 r:1 B3:1 G#3:1 E3:2 r:1', 'C4:3 E4:1 r:1 B3:3 E4:1 r:1 A3:3 C4:1 r:1 D4:3 F4:1 r:1 F4:2 D4:2 r:1 E4:4 r:1', 'ABAA'),
  oto=(88, 4, 'nave', 'Cm:4 Fm/C:4 G/B:4 Cm:4 Ab:4 Eb/G:4 Fm:4 G:4', 'Eb:4 Bb/D:4 Cm:4 Gm:4 Ab:4 Fm:4 Dm7b5:4 G:4', 'G4:1.5 Ab4:.5 D4:1 C4:1 C5:1.5 Ab4:.5 F4:2 D4:1 F4:1 G4:2 Eb4:3 r:1 C5:1.5 Bb4:.5 Ab4:2 G4:1.5 Ab4:.5 Bb4:2 Ab4:1 G4:1 F4:2 B4:2 G4:2', 'Bb4:2 G4:1 Eb5:1 D5:2 F4:2 Eb4:1 G4:1 C5:2 Bb4:3 r:1 C5:2 Ab4:1 C5:1 F5:2 C5:2 Ab4:2 F4:2 G4:3 r:1', 'ABA'),
  kuro=(252, 8, 'forge', 'Fm:16 Gb/F:8 Fm:8 Bbm:8 Fm:8 Gb:8 C:8', 'Bbm:16 Fm:16 Db:8 Gb:8 C:16', 'C4:3 Db4:3 Ab3:2 F3:3 r:5 Gb3:3 Bb3:3 Db4:2 C4:3 r:5 Db4:3 F4:3 Db4:2 C4:3 r:5 Bb3:3 Gb3:3 Db4:2 C4:3 E4:3 r:2', 'F4:6 Db4:2 Bb3:6 Db4:2 C4:6 Ab3:2 F4:8 Db4:6 F4:2 Gb4:6 Db4:2 E4:6 C4:2 C4:6 r:2', 'AABA'),
  sake=(108, 6, 'rift', 'B:6 C#/B:6 G#m:6 F#:6 A:6 B:6', 'G#m:6 C#/F:6 A:6 E:6 C#m:6 F#:6', 'F4:1 F#4:2 D#4:1 B3:2 G#4:1 F4:1 C#4:4 D#4:1 B3:2 G#3:3 C#4:1 A#3:1 F#3:4 E4:1 C#4:2 A3:3 D#4:1 F#4:1 B3:4', 'B3:2 D#4:2 G#4:2 F4:3 C#4:3 E4:2 C#4:2 A4:2 G#4:3 E4:3 E4:2 G#4:2 C#5:2 A#4:3 F#4:3', 'ABA'),
  shimo=(144, 4, 'hall', 'F#m:8 E:8 D:8 C#m:8 Bm:8 C#:8', 'A:8 E/G#:8 F#m:8 D:8 Bm:8 C#:8', 'F#4:1.5 C#5:2.5 B4:1 A4:3 G#4:1.5 B4:2.5 E5:1 G#4:3 F#4:1.5 A4:2.5 D5:1 C#5:3 C#5:1.5 G#4:2.5 E4:1 G#4:3 D5:1.5 B4:2.5 F#4:1 B4:3 C#5:2 F4:2 G#4:4', 'E5:3 C#5:1 A4:4 B4:3 G#4:1 E4:4 A4:3 F#4:1 C#5:4 D5:3 A4:1 F#4:4 B4:3 D5:1 F#5:4 F5:4 C#5:4', 'ABA'))
def tochi(k, seed, body, target=-16, wet=.42, **gain):
    bpm, bar, room, ca, cb, ma, mb, form = TC[k]; A, B = chd(ca), chd(cb); a, b = mel(ma), mel(mb); L = A[1]; assert abs(B[1] - L) + abs(a[1] - L) + abs(b[1] - L) < .01, (k, L, B[1], a[1], b[1]); assert abs(L / bar - round(L / bar)) < 1e-6
    P = Piece(L * len(form), bpm, seed, room, wet, tail=7.)
    for i, s in enumerate(form): body(P, i * L, (A if s == 'A' else B)[0], (a if s == 'A' else b)[0], s, i, (.66, .74, .72, .84)[i if len(form) > 3 else (0, 1, 3)[i]], L)
    P.m['a'].gain = gain; return P, dict(target=target, mud=.45, pres=.75, air=.5)
def nushi_shima(seed=201):  # 漂着の島：流れ着いた物の浜。歌は途中で波に持って行かれ、離れた所（遠いホルン）で同じ切れ端が打ち上がる
    def f(P, at, C, M, s, i, v, L):
        P.ost('vc_sp', C, [0, 2, 3, 2, 1, 2], .5, at, v, lo=36, g=1., acc=[1, .5, .75, .5, .8, .55]); P.ost('cb_sp', C, [0, '-', '-', '-', 0, '-'], .5, at, v, lo=28, g=1.1); P.drum('frameL', 'X..o.x', 8, at, .5, v, g=1.1, pan=-.2); P.drum('taiko', 'X.....X...o.', 4, at, .5, v, g=1.); P.drum('shaker', 'o.xo.x', 8, at, .5, .5, g=.5, pan=.4)
        for q, g in (('vc', 1.5), ('bn', 1.)) + ((('va', 1.1),) if i else ()): ln(P, q, M, at, v, 12 if q == 'va' else 0, g=g)
        if s == 'A': ln(P, 'hn', [(b, d, p) for b, d, p in M if b < 6], at + 6, v * .7, 0, g=.9, pan=.6); P.hit('odrum', at + 5.5, .6, 1., pan=-.4, cut=3.2); P.hit('odrum', at + 17.5, .5, .8, pan=.4, cut=3.2)
        else: ln(P, 'vn', M, at, v, 24, g=1.); P.pad(C, at, .4, insts=('va', 'vn'), bass=None, ranges=[(55, 67), (62, 74)], g=.6)
    return tochi('shima', seed, f, vc=1.05, cb=.8, bn=1.5, hn=1.3, va=1.1, vn=1.2)
def nushi_shio(seed=202):  # 白塩：塩を割り、運ぶ手。乾いた音だけで出来ている：弾いた弦、短い弓、小さな振り物。伸ばす音はオーボエの一本だけ
    def f(P, at, C, M, s, i, v, L):
        P.ost('vc_pz', C, [0, '-', 2, 0, '-', 3, 0, 2], .5, at, v, lo=36, g=1.4); P.ost('psal_pz', C, [3, 5, 4, 6, 3, 5, 4, 2], .5, at, v, lo=57, g=1.1, acc=[1, .6, .8, .6, 1, .6, .8, .6], dur=.7); P.ost('va_sp', C, [2, 3, 2, 1], .25, at, v * .6, lo=55, g=.55, acc=[1, .4, .6, .4]); P.ost('cb_pz', C, [0, '-', '-', 0, '-', '-', 0, '-'], .5, at, v, lo=28, g=1.3)
        P.drum('shaker', 'x.xoxoxo', 8, at, .5, .7, g=.8, pan=.35); P.drum('rope', '..X...X.' if s == 'A' else '..X..oXo', 8, at, .5, v * .8, g=.75, pan=-.2); P.drum('taiko', 'X..x....', 8, at, .5, v, g=1.05); ln(P, 'ob', M, at, v, g=1.5); (ln(P, 'fl', M, at, v, 12 if s == 'A' else 0, g=1.1) if i in (2, 3) else 0); (ln(P, 'vn_sp', M, at, v, 12, g=1.) if i == 3 else 0)
    return tochi('shio', seed, f, wet=.34, ob=1.9, psal=1.5, fl=1.6, vc=1.1, cb=1., va=1., vn=1.1)
def nushi_ashi(seed=203):  # 葦の森：聴かないための道具を外せない人々。どの節も四つ目の拍で急に塞がれ、五つ目の拍は水だけが残る
    def f(P, at, C, M, s, i, v, L):
        P.ost('vc_sp', C, [0, 0, 2, 0, 1, 0, 3, 0, '-', '-'], .5, at, v, lo=36, g=1., acc=[1, .5, .7, .5, .9, .5, .75, .6, 0, 0]); P.ost('balaf', C, [3, 4, 5, 4, 3, 5, 4, 2, '-', '-'], .5, at, v * .8, lo=52, g=.9, dur=.8); P.ost('cb_sp', C, [0, '-', '-', 0, '-', 0, '-', '-', '-', '-'], .5, at, v, lo=28, g=1.1); P.drum('taiko_h', 'X..xo.x...', 6, at, .5, v, g=1.2); P.drum('taiko', 'X.....X...', 6, at, .5, v, g=.9)
        for q, g, o in (('cl', 1.5, 0), ('recb', 1.2, 12)) + ((('bn', 1.2, -12), ('va', .8, 0)) if i in (1, 3) else ()): ln(P, q, M, at, v, o, g=g, len_=.82)
        for b in range(6): P.hit('bubbles', at + b * 5 + 4, .5, .5, pan=(-.4, .4)[b % 2], cut=.7) if b % 2 else P.M(None).note('kal', P.t(at + b * 5 + 4), 1.2, 76 if s == 'A' else 72, .5, 1.)
    return tochi('ashi', seed, f, wet=.38, cl=1.8, recb=1.4, bn=1.4, balaf=1.3, kal=1.4, vc=.95, cb=.8, va=1.)
def nushi_oto(seed=204):  # 段々の王都：何もかもが対で置かれ、片方だけが欠けている。行列の太鼓は左だけが打ち、右が返すはずの拍は空いたまま。最後の節の終わりにだけ、右が一度返す
    def f(P, at, C, M, s, i, v, L):
        P.ost('vc_sp', C, [0, '-', 2, 0, 3, '-', 2, 1], .5, at, v, lo=36, g=1.05); P.ost('va_sp', C, [2, 3, 4, 3], .5, at, v * .75, lo=55, g=.75, acc=[1, .5, .75, .5]); P.ost('cb_sp', C, [0, '-', '-', '-', 0, '-', '-', '-'], .5, at, v, lo=28, g=1.1); P.drum('rope', 'X.xxX...', 8, at, .5, v, g=1.1, pan=-.75); P.drum('taiko', 'X...x...', 8, at, .5, v, g=1.05, pan=-.5); P.drum('bd', 'X.......', 8, at, .5, v, g=.8)
        if i == 2: P.drum('rope', '....X.xx', 1, at + 28, .5, v, g=1.1, pan=.75)
        for q, g, o in (('hn_mu', 1.6, 0), ('va', 1.1, 0)) + ((('vn', 1.3, 12), ('hn', 1.1, 0)) if i else ()): ln(P, q, M, at, v, o, g=g)
        P.arp('harp2', C, 1., at, v * .8, lo=48, n=5, g=.8, order='wave', skip=.1, dur=1.4); P.pad(C, at, .42, insts=('tb', 'hn'), bass='tu', ranges=[(46, 58), (53, 65)], g=.5, sus=0) if s == 'B' else 0
    return tochi('oto', seed, f, wet=.3, vc=1., va=1.1, vn=1.2, hn=1.4, harp=1.2, tb=1.4, tu=1.2, cb=.8)
def nushi_kuro(seed=205):  # 黒砂の炉浜：声を渡した人々は話さず、合図で用を足す。一人（低い金管）が呼び、残りが同じ拍で応える。八分の八（3+3+2）
    def f(P, at, C, M, s, i, v, L):
        P.ost('cb_sp', C, [0, '-', '-', 0, '-', '-', 0, '-'], 1, at, v, lo=28, g=1.3); P.ost('vc_sp', C, [0, 0, 2, 0, 0, 3, 1, 2], 1, at, v, lo=36, g=1., acc=[1, .5, .6, 1, .5, .6, .9, .6]); P.drum('taiko', 'X..x..x.', 8, at, 1, v, g=1.2); P.drum('tomL', '..o..o.o', 8, at, 1, v * .8, g=.8, pan=.3); P.drum('bd2', 'X.......', 8, at, 1, v, g=.8)
        for q, g, o in (('tb2', 1.4, 0), ('bn', 1., 0)) + ((('tb', 1.1, 0),) if i else ()) + ((('vc', 1.2, 0),) if s == 'B' else ()): ln(P, q, M, at, v, o, g=g)
        if s == 'A':
            for b in (1, 3, 5):  # 応える：呼び声の後の空きに、三つ揃えて
                for j, q in enumerate((4, 6, 7)):
                    t = at + b * 8 + q; c = cut(C, b * 8 + q, b * 8 + q + .5)[0]; lo = 41 + (c[2] - 41) % 12
                    for x, k, g in (('tb_st', 0, 1.2), ('tb_st', 7, .9), ('hn_st', 12, 1.1), ('tu_st', -12, 1.)): nt(P, x, t, .8, lo + k, min(1, v + .1), g)
                    P.hit('frameL', t, v, .9, pan=.2)
        else: P.pad(C, at, .45, insts=('tb', 'hn'), bass='tu', ranges=[(44, 56), (51, 63)], g=.6, sus=0)
    return tochi('kuro', seed, f, target=-15.5, wet=.36, tb2=1.4, tb=1.5, bn=1.3, hn=1.4, tu=1.4, vc=.95, cb=.85)
def nushi_sake(seed=206):  # 大裂け目：落とした物の音が、低く小さくなりながら返る。歌を、二拍遅れて一つ下で、四拍遅れてもう一つ下で追う
    def f(P, at, C, M, s, i, v, L):
        P.ost('vc_sp', C, [0, '-', 0, 2, '-', 1, 0, '-', 3, '-', 2, '-'], .5, at, v, lo=35, g=1., acc=[1, 0, .6, .8, 0, .6, .9, 0, .75, 0, .6, 0]); P.ost('cb_sp', C, [0] + ['-'] * 5 + [0] + ['-'] * 5, .5, at, v, lo=28, g=1.2); P.drum('taiko', 'X.....x..o..', 6, at, .5, v, g=1.15); P.drum('tomL', '....o....x.x', 6, at, .5, v * .8, g=.8, pan=.3); P.hit('gongscr', at + 1, .4, .5)
        for d, k, g, q, pn in ((0, 12, 1.3, 'va', -.1), (0, 0, 1.3, 'vc', 0), (2, 0, 1., 'bn', -.6), (4, -12, .9, 'cb', .6)) + (((0, 12, 1.1, 'vn', .1), (0, 0, 1.2, 'hn', 0)) if i else ()): ln(P, q, [((b + d) % L, e, p) for b, e, p in M] if d else M, at, v * (1, .85, .75)[d // 2], k, g=g, pan=pn)
        P.pad(C, at, .32, insts=('va_tr', 'vn_tr'), bass=None, ranges=[(54, 66), (63, 75)], g=.5)
    return tochi('sake', seed, f, wet=.4, va=1.2, vc=1., bn=1.6, cb=1., vn=1.2, hn=1.3)
def nushi_shimo(seed=207):  # 霜の嶺：凍った手足。歌は続けて歌えず、一音ごとに固まっては割れる（短い弓）。二つ目の節だけ、溶けたように長く歌う
    def f(P, at, C, M, s, i, v, L):
        P.ost('vn_sp', C, [3, 4, 5, 4], .25, at, v * .62, lo=66, g=.6, acc=[1, .4, .6, .4]); P.ost('va_sp', C, [2, '-', 3, 2, '-', 3, 2, 3], .5, at, v * .85, lo=54, g=.85); P.ost('cb_sp', C, [0, '-', '-', 0, '-', '-', 0, '-'], .5, at, v, lo=28, g=1.1); P.ost('vc_sp', C, [0, '-', '-', 0, '-', '-', 2, '-'], .5, at, v, lo=36, g=1.); P.drum('taiko', 'X...x.X.', 12, at, .5, v, g=1.1); P.drum('frameS', 'o.oxo.ox', 12, at, .5, v * .7, g=.6, pan=-.3)
        if s == 'A':
            for q, g, o in (('vn_sp', 2.2, 12), ('va_sp', 1.8, 0), ('hn_st', 1.6, 0)) + ((('tp', .8, 0),) if i else ()): ln(P, q, M, at, min(1, v + .1), o, g=g, **({} if q != 'tp' else dict(len_=.3)))
        else: ln(P, 'vn', M, at, v, 12, g=1.4); ln(P, 'hn', M, at, v, g=1.2); P.pad(C, at, .38, insts=('va', 'vc'), bass=None, ranges=[(49, 61), (56, 68)], g=.7)
        [nt(P, 'vibow', at + b, 4.5, 85 if b % 16 else 78, .4, .8, bus='fx', atk=.5, rel=1.) for b in range(0, int(L), 8)]
    return tochi('shimo', seed, f, vn=1.25, va=1.1, hn=1.5, vc=1., cb=.8, tp=1.3, fx=1.1)
def tx(k, root, seed):  # 三割：主音と五度だけの、詰まった刻み。小節四つ（長い小節の土地は二つ）
    bpm, bar, room, *_ = TC[k]; n = 4 if bar * 60 / bpm < 2.4 else 2
    def f(P):
        for b in range(n):
            at = b * bar; nt(P, 'timp', at, 1.4 / P.spb * .7, 41 + (root - 41) % 12, .7, .9); nt(P, 'timp', at + bar * .5, 1.2 / P.spb * .7, 41 + (root + 7 - 41) % 12, .55, .8)
            for p, g in ((root + 36, .7), (root + 43, .6)): nt(P, 'vn_tr', at, bar + .2, p, .5, g, atk=.25, rel=.3, swell=[(0, .4), (.6, 1), (1, .4)])
        s = .5 if bar == 8 else .25; P.ost('va_sp', [(0, n * bar, root % 12, root % 12, [root % 12, (root + 7) % 12])], [0, 0, 1, 0, 0, 2], s if k != 'kuro' else 1, 0, .6, lo=52, g=.85); P.drum('rope', 'x.xo', int(n * bar / (4 * (1 if k == 'kuro' else .5))), 0, 1 if k == 'kuro' else .5, .5, g=.6)
    return xl(n * bar, bpm, seed, room, f)
MU7 = {f'nushi_{k}_p1': globals()[f'nushi_{k}'] for k in TC}; MU7.update({f'nushi_{k}_x': (lambda k=k, r=r, i=i: tx(k, r, 210 + i)) for i, (k, r) in enumerate(dict(shima=50, shio=45, ashi=52, oto=48, kuro=53, sake=47, shimo=54).items())})
