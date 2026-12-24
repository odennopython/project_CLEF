"""六つの土地の主の曲。書き方の決まりは nushi.py と docs/16「一人ずつの曲」。<人>_p1／_p2／_x（三割の層）／_end（葬った後）"""
from nushi import *
import orch
def nt(P, i, at, d, p, v=.5, g=1., **k): P.M(None).note(i, P.t(at), d * P.spb, p, v, g, **k)
def xl(beats, bpm, seed, room, f, target=-21):  # 三割の層：主音と五度だけ
    P = Piece(beats, bpm, seed, room, .42, tail=5.); f(P); return P, dict(target=target, mud=.5, pres=.5)
def fin(P, target=-20, **g): P.m['a'].gain = g; return P, dict(target=target)

# ==================================================================== 白塩：灯守 ハルヴァン
# 人：倒れた灯台で、今も灯を回す。沖から戻るはずの小舟は三つ（葬ると、泊地に灯が三つともる）。井戸の桶の底に、小さな手形。
# 灯＝高い硝子の音が、左から右へ三つで通り過ぎる。前半は七拍ごと。曲は三拍子なので、灯は拍と決して揃わない（誰も見ていない灯）。
# 後半は、灯が六拍ごとに揃う。一つ目の舟（オーボエ）、二つ目の舟（ホルン）が順に歌い出す。三つ目（独奏ヴァイオリン）は二度呼んで途切れる。余韻で初めて、三つが揃う。
S1 = 'Am:6 G:6 D/F#:6 F:3 E:3 Am:3 C:3 G/B:3 D/F#:3 E:6'; S2 = 'C:6 G/B:6 Am:6 Em/G:6 F:3 C/E:3 Dm:3 F:3 E:6'; SC = ' '.join((S1, S1, S2, S1))
SA = 'E4:2 A4:1 B4:3 D5:2 C5:1 B4:3 A4:2 D5:1 F#5:3 E5:2 C5:1 B4:3 A4:3 E5:3 D5:3 F#4:3 E4:3 G#4:3'; SB = 'G4:3 C5:3 B4:3 D5:3 C5:3 E5:3 B4:3 G4:3 A4:2 C5:1 G4:3 F4:2 A4:1 C5:3 B4:3 G#4:3'
SH1 = 'C4:6 B3:6 A3:6 A3:3 G#3:3 C4:3 E4:3 D4:3 A3:3 B3:6'; SH2 = 'E4:6 D4:6 C4:6 B3:6 A3:3 G3:3 A3:3 C4:3 B3:6'
def akari(P, at, v, g=1., p=88):  # 灯が一度、目の前を通る
    for j, pn in enumerate((-.8, 0., .8)): nt(P, 'glass_s', at + j * .55, 1.6, p, v * (.6, 1, .6)[j], g, pan=pn, bus='fx', atk=.25, rel=.9); nt(P, 'psal', at + j * .55, 1.0, p - 12, v * (.5, 1, .5)[j], g * .8, pan=pn, bus='fx', atk=.12, rel=.6)
def salt_p1(seed=71):
    P = Piece(168, 132, seed, 'hall', .42, tail=7.); C, _ = chd(SC)
    for i in range(4):
        at = i * 42; c = cut(C, at, at + 42); h = (.68, .78, .74, .88)[i]; m = SB if i == 2 else SA
        P.ost('vc_sp', c, [0, 2, 3, 2, 1, 2], .5, at, h, lo=36, g=1., acc=[1, .5, .7, .55, .8, .55]); P.ost('cb_sp', c, [0, '-', '-', '-', 0, '-'], .5, at, h, lo=28, g=1.1); P.ost('va_sp', c, [3, 2, 1, 2, 3, 4], .5, at, h * .75, lo=55, g=.65) if i else 0
        P.drum('taiko', 'X...x.X.o.x.', 7, at, .5, h, g=1.2); P.drum('frameL', '..o.o...o.oo', 7, at, .5, h * .8, g=.8, pan=-.3); P.drum('bd', 'X.....', 14, at, .5, h, g=.8)
        ln(P, 'ob', m, at, h, g=1.3); ln(P, 'va', m, at, h * .9, g=.9); (ln(P, 'hn', m, at, h, g=1.1), ln(P, 'vn', m, at, h, 12, g=.8)) if i in (1, 3) else 0
        P.pad(c, at, .4, insts=('va_tr', 'vn_tr'), bass=None, ranges=[(55, 67), (64, 76)], g=.5); P.pad(c, at, .5, insts=('hn', 'tb'), bass='tu', ranges=[(46, 58), (52, 64)], g=.5, sus=0) if i == 3 else 0
    for k in range(24): akari(P, k * 7, .7, .95)
    P.m['a'].gain = dict(cb=.75, vc=.95, va=1.1, vn=1.2, ob=2., hn=1.25, tb=1.5, tu=1.3, fx=1.8); return P, dict(target=-15, mud=.4, pres=.7, air=.5)
def salt_p2(seed=72):
    P = Piece(168, 132, seed, 'hall', .58, tail=7.); C, _ = chd(SC)
    for i in range(4):
        at = i * 42; c = cut(C, at, at + 42); h = (.52, .62, .7, .8)[i]; m = SB if i == 2 else SA; H = SH2 if i == 2 else SH1
        P.ost('harp2', c, [0, 2, 3, 4, 3, 2], .5, at, h * .8, lo=45, g=.8, dur=1.2); P.ost('vc_sp', c, [0, '-', 2, 1, '-', 2], .5, at, h * .85, lo=36, g=.8); P.bass(c, at, h * .6, g=.8)
        P.drum('taiko', 'X.....o...x.' if i < 2 else 'X..x..X.o.x.', 7, at, .5, h * .85, g=.95); P.drum('frameL', '..o.o...o...', 7, at, .5, h * .6, g=.6, pan=-.3)
        ln(P, 'ob', m, at, h + .08, g=1.5); ln(P, 'vc', H, at, h * .8, g=.7)
        if i: ln(P, 'hn', H, at, h + .08, g=1.5)  # 二つ目の舟
        if i in (2, 3): ln(P, 'sv', 'E5:2 A5:1 G5:3 r:6 E5:2 A5:1 B5:3', at + (0 if i == 2 else 12), h, g=1.6)  # 三つ目：二度呼んで、途切れる
        P.pad(c, at, .2 + .1 * i, insts=('va', 'va', 'vn'), bass=None, ranges=[(50, 62), (55, 67), (62, 74)], g=.6)
    for k in range(28): akari(P, k * 6, .7, 1.05)
    P.m['a'].gain = dict(cb=.8, vc=1., va=1., vn=1.2, ob=2., hn=1.5, sv=1.8, harp=1.2, fx=1.8); return P, dict(target=-16.5, mud=.35, pres=.7, air=.5, comp=.3)
def salt_x(seed=73):
    def f(P):
        for b in range(4): P.drum('rope', 'x.xoxo', 1, b * 3, .5, .6, g=.7, pan=.2); nt(P, 'timp', b * 3, 1.4, 45, .7, .9); nt(P, 'timp', b * 3 + 2, 1., 52, .5, .8)
        for p in (81, 88): nt(P, 'vn_tr', 0, 12.1, p, .5, .7, atk=.5, rel=.4, swell=[(0, .5), (.5, 1), (1, .5)])
        P.ost('va_sp', chd('A5:12')[0], [1, 1, 2, 1, 1, 3], .25, 0, .6, lo=57, g=.8)
    return xl(12, 132, seed, 'hall', f)
def salt_end(seed=74):  # 三つの灯が、順に、もう消えずにともる
    P = Piece(15, 60, seed, 'shore', .8, loop=False, tail=3.); P.pad(chd('Am:4 D/F#:4 A5:7')[0], .5, .18, insts=('va', 'vn'), bass='cb', ranges=[(52, 64), (60, 72)], g=.6)
    for i, (k, p, b) in enumerate((('ob', 76, 1.), ('hn', 69, 3.6), ('sv', 81, 6.2))): nt(P, k, b, 11.5 - b, p, .34, 1.2, atk=.4, rel=2.5, swell=[(0, .6), (.3, 1), (1, .25)]); nt(P, 'glass_s', b, 4., p + 12, .5, .8, pan=(-.6, .1, .6)[i], bus='fx', atk=.3, rel=1.5)
    return fin(P, ob=1.8, hn=1.4, sv=1.6, fx=1.5)

# ==================================================================== 葦：渡し守 ヤソ
# 人：櫂で床を突く数が、次の手を告げる（一つ・二つ・三つ）。返すはずだった渡し賃を、自分の目に置いた。
# 数えるのは遊び手の仕事なので、曲の中に打つ音を一つも入れない。太鼓も、弾く低い弦も無い。五拍子は舟を漕ぐ息：三拍で引き、二拍で戻す。大きさの山だけが拍を作る。
# 前半は漕ぎが揃い、小節の終わりに、二枚の銭（高い鉄琴の二音）が置かれる。後半は引き始めがずれ（拍の間が揺れる）、銭が無くなり、クラリネットとチェロが歌う。
YC = 'Em:5 F/E:5 Em:5 Dm/F:5 F:5 E:5 Am:5 G:5 F:5 Em:5 Dm:5 E:5 C:5 Dm/F:5 Em:5 Am:5 F:5 E:5 Em:5 F/E:5 Em:5 Dm/F:5 F:5 E:5'
YA = 'B3:3 C4:2 F4:2 E4:3 r:1 G4:1 F4:1 E4:2 D4:3 F4:2 C4:3 A3:2 B3:5'; YB = 'E4:3 C4:2 D4:3 B3:2 C4:3 A3:2 B3:5 A3:3 D4:2 G#3:5'; YD = 'G4:3 E4:2 F4:3 D4:2 E4:3 B3:2 C4:3 E4:2 A4:3 F4:2 E4:5'; YM = (YA, YB, YD, YA)
def kogu(P, c, at, v, off=0., g=1.):  # 一漕ぎ：引く間にふくらみ、戻す間に消える
    ba, pc = c[0][3], c[0][4]; lo = 28 + (ba - 28) % 12; sw = [(0, .12), (.5, 1), (.62, .8), (1, .1)]; d = 5.2 - off
    for i, p, w in (('cb', lo, 1.2), ('vc', lo + 12, 1.1), ('vc', lo + 19 if (lo + 7) % 12 in pc else lo + 24, .8)): nt(P, i, at + off, d, p, v, g * w, atk=.25, rel=.5, swell=sw)
    T = sorted({x for x in range(52, 80) if x % 12 in pc})
    for j in range(6): nt(P, 'va_sp', at + off + j * .5, .5, T[min(j, len(T) - 1)], v * (.4 + .12 * j), .8 * g); nt(P, 'harp2', at + off + j * .5, 2.4, T[min(j + 1, len(T) - 1)], v * (.4 + .1 * j), .7 * g)
    for i, k in (('va_tr', 1), ('vn_tr', 4)): nt(P, i, at + off, d, T[k], v, .7 * g, atk=.3, rel=.5, swell=sw)
def iki(P, off, lo=.22, lo_m=.6, mel_=('recb', 'cl', 'sv')):  # 漕ぐ息：曲ぜんたいが、引いて（三拍）戻る（二拍）。歌は半分だけ息に乗る
    M = P.m['a']; t = np.arange(M.T) / SR / P.spb; b = (t // 5).astype(int); o = np.array(off)[b % len(off)]; u = t % 5 - o; e = np.interp(u, [-1.2, 0, 2.6, 3.2, 5.0], [.35, .12, 1., .8, .05])
    for k in M.bus: l = lo_m if k in mel_ else lo; M.bus[k] *= (l + (1 - l) * e)[:, None].astype(np.float32)
def yaso_p1(seed=81):
    P = Piece(120, 104, seed, 'marsh', .6, tail=6.); C, _ = chd(YC)
    for b in range(24):
        i = b // 6; v = (.6, .7, .78, .72)[i]; at = b * 5; kogu(P, cut(C, at, at + 5), at, v); P.hit('odrum', at, .5, .6, pan=-.3 if b % 2 else .3, cut=2.8)
        if b % 2: nt(P, 'glk', at + 4, 3., 88, .55, .7, pan=-.12); nt(P, 'glk', at + 4.45, 3., 89, .5, .7, pan=.12)  # 二枚の銭
    for i, m in enumerate(YM): v = (.62, .7, .8, .74)[i]; ln(P, 'recb', m, i * 30, v, 12, g=1.6); ln(P, 'cl', m, i * 30, v, g=1.2); ln(P, 'va', m, i * 30, v, g=.7); (ln(P, 'hn', m, i * 30, v, g=.9), ln(P, 'vn', m, i * 30, v, 12, g=.8)) if i == 2 else 0
    P.pad(C, 0, .3, insts=('hn', 'bn'), bass=None, ranges=[(46, 58), (50, 62)], g=.4, sus=0); iki(P, [0.]); P.m['a'].gain = dict(recb=1.25, cl=1.7, va=1.2, vn=1.3, vc=1.4, cb=1.3, harp=1.2, glk=1.6, hn=1.1, bn=1.2); return P, dict(target=-16.5, mud=.45, pres=.7, air=.4, comp=.12)
def yaso_p2(seed=82):
    P = Piece(120, 104, seed, 'marsh', .7, tail=6.); C, _ = chd(YC); off = [0, .5, 0, 1., .5, 0, 1., 0, .5, 0, 1., .5]
    for b in range(24): i = b // 6; v = (.5, .6, .74, .64)[i]; at = b * 5; kogu(P, cut(C, at, at + 5), at, v, off[b % 12], .9)
    for i, m in enumerate(YM): v = (.55, .62, .76, .66)[i]; ln(P, 'cl', m, i * 30, v, 12 if i == 2 else 0, g=1.7); ln(P, 'vc', m, i * 30, v, g=1.3); (ln(P, 'sv', m, i * 30, v, 12, g=1.3)) if i in (2, 3) else 0
    P.pad(C, 0, .26, insts=('va', 'vn'), bass=None, ranges=[(52, 64), (60, 74)], g=.7); [nt(P, 'vibow', b * 5, 5., 76 if b % 4 else 71, .4, .7, bus='fx', atk=.6, rel=1.2) for b in range(0, 24, 2)]
    iki(P, off); P.m['a'].gain = dict(cl=1.7, vc=1.1, sv=1.6, va=1.2, vn=1.3, cb=1.3, harp=1.1, fx=1.2); return P, dict(target=-17.5, mud=.4, pres=.7, air=.4, comp=.12)
def yaso_x(seed=83):  # 打たずに詰める：弓の刻みだけが、漕ぐ息の倍で寄せる
    def f(P):
        for b in range(3):
            for i, p, w in (('vn_tr', 88, .7), ('vn_tr', 83, .6), ('va_tr', 71, .8), ('cb_tr', 40, .5)):
                for q, d in ((0, 2.5), (2.5, 2.5)): nt(P, i, b * 5 + q, d + .3, p, .6, w, atk=.15, rel=.3, swell=[(0, .2), (.7, 1), (1, .2)])
            P.ost('vc_sp', chd('E5:5')[0], [0, 1, 0, 2, 0], .25, b * 5, .55, lo=52, g=.8, acc=list(np.linspace(.3, 1, 10)))
    return xl(15, 104, seed, 'marsh', f)
def yaso_end(seed=84):  # 漕ぐ息が一度だけ、長く引いて、戻さない。銭は、置かれるのでなく離れて落ちる
    P = Piece(15, 60, seed, 'marsh', .8, loop=False, tail=3.); sw = [(0, .1), (.35, 1), (1, .05)]
    for i, p, w in (('cb', 28, .9), ('vc', 40, 1.2), ('vc', 47, 1.), ('va', 55, .8), ('vn', 71, .6)): nt(P, i, .3, 11., p, .38, w, atk=.8, rel=2., swell=sw)
    ln(P, 'cl', 'B4:2 C5:1.5 F4:1.5 E4:5', 2.5, .38, g=1.5); nt(P, 'glk', 9.2, 4., 89, .4, .9, pan=-.4); nt(P, 'glk', 10.7, 4., 88, .34, .9, pan=.4); return fin(P, cl=1.7, glk=1.6)

# ==================================================================== 王都：水鏡の縁を守る二人
# 人：二人のうち一人は、水に映った影。本物の足もとにだけ、水の輪が立つ。
# 旋律を、ファを水面にして上下に返すと、同じハ短調の中にそのまま映る。前半：本物が一小節歌うと、次の小節で影が逆さに返す。本物は左の弓とオーボエ、影は右の笛。本物の音のあとにだけ、竪琴の輪が三つ立つ。
# 後半：影が本物と同じ弓になり、一小節遅れで重なり続ける。どちらが本物かは、輪がどちらの後に立つかでしか分からない。余韻では、歌っても、もう誰も返さない。
MC = 'Cm:4 Eb:4 Cm:4 Eb:4 Fm:4 Bb:4 Fm:4 Bb:4 Ab:4 Gm:4 Ab:4 Gm:4 Cm:4 Eb:4 Fm:4 Bb:4 Ab:4 Gm:4 Fm:4 Bb:4 Cm:4 Eb:4 Ab:4 Gm:4 Fm:4 Bb:4 Fm:4 Bb:4 Cm:4 Eb:4 Cm:4 Eb:4'
MM = 'G4:1.5 Ab4:.5 G4:1 C5:1|Bb4:2 G4:2|Eb5:1.5 D5:.5 C5:1 G4:1|Eb5:2 Bb4:2|Ab4:1.5 Bb4:.5 C5:1 F5:1|D5:2 Bb4:2|F5:1.5 Eb5:.5 C5:2|D5:1 F5:1 Bb4:2|Eb5:1.5 C5:.5 Ab4:2|Bb4:1 D5:1 G5:2|C5:1 Eb5:1 Ab5:2|G5:2 D5:2|Eb5:1.5 D5:.5 C5:1 G4:1|Bb4:4|C5:1 Ab4:1 F4:2|F4:1 Bb4:1 D5:2|C5:3 Eb5:1|D5:2 Bb4:2|C5:3 Ab4:1|Bb4:2 F5:2|G5:3 Eb5:1|Bb4:2 Eb5:2|C5:1 Eb5:1 Ab5:2|G5:2 D5:2|F5:1.5 Eb5:.5 C5:2|D5:2 F5:2|Ab5:2 F5:2|F5:1 D5:1 Bb4:2|Eb5:1 C5:1 G4:2|Bb4:4|G4:1.5 Ab4:.5 G4:1 C5:1|Bb4:4'
KAGE = 130  # 水面：ファ（65）の二倍
def wa(P, at, m, v, pan):  # 水の輪：本物の、長い音のあとに三つ
    b, d, p = m[-1]
    for j in range(3): nt(P, 'harp2', at + b + d * .5 + j * .33, 2., p + 12, v * (.8, .55, .35)[j], .9, pan=pan * (1 + .4 * j), bus='fx')
def mizu_base(P, C, v, i0=0):
    for i in range(4): at = i * 32; c = cut(C, at, at + 32); h = v[i]; P.ost('vc_sp', c, [0, 2, 3, 2, 4, 2, 3, 2], .5, at, h, lo=36, g=.95, acc=[1, .5, .7, .5, .85, .5, .7, .55]); P.ost('va_sp', c, [4, 2, 1, 2, 0, 2, 1, 2], .5, at, h * .8, lo=48, g=.7, acc=[.8, .5, .7, .5, 1, .5, .7, .55]); P.ost('cb_sp', c, [0, '-', '-', 0, '-', '-', 0, '-'], .5, at, h, lo=28, g=1.1); P.drum('taiko', 'X..x....', 8, at, .5, h, g=1.1, pan=-.35); P.drum('taiko', '....X..x', 8, at, .5, h * .95, g=1.1, pan=.35); P.drum('frameS', '.o.o.oxo', 8, at, .5, h * .6, g=.45)
def mizu_p1(seed=91):
    P = Piece(128, 108, seed, 'nave', .4, tail=8.); C, _ = chd(MC); M = bars(MM); mizu_base(P, C, (.66, .74, .78, .84))
    for b in range(0, 32, 2):
        m = M[b]; h = .6 + .008 * b; s = [(q, d, KAGE - p) for q, d, p in m]; at = b * 4
        for i, g in (('vn', 1.2), ('ob', 1.2), ('va', .8)): ln(P, i, m, at, h, g=g, pan=-.45)
        wa(P, at, m, h, -.45)
        for i, g, k in (('fl', 1.8, 12), ('cl', 1., 0)): ln(P, i, s, at + 4, h * .85, k, g=g, pan=.5)
        P.sing(s, at + 4, .4, sex='F', n=4, vow='u', k=12, g=.7, bus='choirF')
    P.pad(C, 0, .34, insts=('hn', 'va', 'vn'), bass=None, ranges=[(48, 60), (55, 67), (62, 74)], g=.5); P.pad(cut(C, 96, 128), 96, .5, insts=('tb', 'hn'), bass='tu', ranges=[(46, 58), (53, 65)], g=.5, sus=0)
    P.m['a'].gain = dict(vn=1.3, ob=1.8, va=1., fl=1.8, cl=1.5, choirF=1.3, fx=3., cb=.7, vc=.9, hn=1., tb=1.5, tu=1.2); return P, dict(target=-15, mud=.45, pres=.7, air=.5)
def mizu_p2(seed=92):
    P = Piece(128, 108, seed, 'nave', .46, tail=8.); C, _ = chd(MC); M = bars(MM); mizu_base(P, C, (.62, .7, .78, .72))
    for b in range(32):
        m = M[b]; h = (.6, .68, .8, .7)[b // 8]; s = [(q, d, KAGE - p) for q, d, p in m]; at = b * 4; sd = -.5 if (b // 4) % 2 == 0 else .5  # 四小節ごとに左右が入れ替わる
        for i, g in (('vn', 1.3), ('sv', .9)): ln(P, i, m, at, h, g=g, pan=sd); ln(P, i, s, (at + 4) % 128, h, 12, g=g, pan=-sd)
        wa(P, at, m, h, sd)
    P.pad(C, 0, .3, insts=('va', 'va', 'hn'), bass='cb', ranges=[(48, 60), (55, 67), (53, 65)], g=.55); P.pad(cut(C, 64, 96), 64, .45, insts=('orgq', 'orgq'), bass=None, ranges=[(55, 67), (60, 72)], g=.4, sus=.5, shape=(1, 1, 1))
    P.m['a'].gain = dict(vn=1.35, sv=1.6, va=1., fx=3.4, cb=.6, vc=.9, hn=1., orgq=1.4); return P, dict(target=-15.5, mud=.4, pres=.7, air=.5)
def mizu_x(seed=93):  # 左右で同じ刻みが、半拍ずれて追い合う
    def f(P):
        for b in range(4):
            for q in range(8): nt(P, 'va_sp', b * 4 + q * .5, .3, (72, 67)[q % 2], .65, .9, pan=-.7); nt(P, 'va_sp', b * 4 + q * .5 + .25, .3, (67, 72)[q % 2], .65, .9, pan=.7)
            nt(P, 'timp', b * 4, 1.5, 48, .7, .9)
        for p, pn in ((84, -.6), (91, .6)): nt(P, 'vn_tr', 0, 16.2, p, .5, .8, pan=pn, atk=.4, rel=.4, swell=[(0, .5), (.5, 1), (1, .5)])
    return xl(16, 108, seed, 'nave', f)
def mizu_end(seed=94):  # 一人が歌い、返るはずの小節が空く。もう一度歌い、輪だけが広がる
    P = Piece(15, 60, seed, 'nave', .8, loop=False, tail=3.); m = [(q * 1.1, d * 1.1, p) for q, d, p in bars(MM)[0]]; ln(P, 'sv', m, .8, .36, g=1.4, pan=-.3); wa(P, .8, m, .5, -.3); ln(P, 'sv', [(0, 1.2, 67), (1.2, 1.2, 63), (2.4, 5., 60)], 8., .32, g=1.4, pan=-.15); P.pad(chd('Cm:5')[0], 8.6, .16, insts=('va', 'vn'), bass='cb', ranges=[(51, 63), (60, 72)], g=.6)
    [nt(P, 'harp2', 11 + j * .5, 3., (72, 79, 84)[j], .4 - .1 * j, .9, bus='fx') for j in range(3)]; return fin(P, sv=1.7, fx=1.4)

# ==================================================================== 黒砂：炉の乳母 カグラ
# 人：海じゅうに届く鐘を一つ鋳るために、割れるたび、足りない物を足した。銅、金、髪、声。最後に自分を足した。足もとに針箱、縫いかけの産着は鐘の口と同じ丸さ。
# 八分の七（2+2+3）は、片足を引きずる揺り籠。八小節ごとに一つずつ足す：銅（低い金管）→ 金（鉄琴と手鐘）→ 髪（弓の刻み）→ 声（合唱）→ 全部。そのたびに、終わりで割れた鐘が鳴る（部分音のずれた鐘）。
# 後半は、子守の歌が最初から通して歌われ、足した物を逆の順に返していく。最後の八小節は、歌と揺れだけ。余韻で、割れていない鐘が一度鳴る。
# 弾きの音（金と金）と紛れるので、金床は使わない。
KC = 'Fm:14 Gb/F:7 Fm:7 Bbm:7 Ab:7 Gb:7 C:7'; KM = 'C4:4 Ab3:3 C4:4 F4:3 Db4:4 Bb3:3 C4:7 Db4:4 F4:3 Eb4:4 C4:3 Db4:4 Bb3:3 C4:4 E4:3'
def kane(P, at, p, g, warp, sec=7.): P.M(None).put('bell', orch.bell(P.rng, 440 * 2 ** ((p - 69) / 12), sec, .8, 8., warp=warp), P.t(at), g * .5)
def kag(P, at, v, copper, gold, hair, voice, song, hot):
    C, _ = chd(KC); c = C
    P.ost('cb_sp', c, [0, '-', 0, '-', 0, '-', '-'], 1, at, v, lo=28, g=1.2); P.ost('vc_sp', c, [0, 0, 2, 0, 3, 1, 2] if hot else [0, '-', 2, '-', 3, '-', 2], 1, at, v, lo=36, g=1., acc=[1, .5, .8, .5, .95, .6, .6]); P.drum('taiko', 'X.x.X.o' if hot else 'X...x.o', 8, at, 1, v, g=1.25 if hot else .95); P.drum('tomL', '..o..xx', 8, at, 1, v * .75, g=.75, pan=.3); P.drum('bd', 'X......', 8, at, 1, v, g=.9)
    if copper: P.pad(c, at, .6 if hot else .4, insts=('tb', 'tb2'), bass='tu', ranges=[(41, 53), (48, 60)], g=.85, sus=0, shape=(.35, 1, .5)); P.hit('gongscr', at + 1, .5, .7)
    if gold: P.arp('glk', c, 1., at, v * .8, lo=77, n=4, g=.55, order='wave', skip=.25, dur=1.5); P.arp('chime', c, 2., at + 1, v * .7, lo=72, n=3, g=.5, order='wave', skip=.2, dur=2.)
    if hair: P.ost('va_sp', c, [2, 3, 4, 3, 5, 4, 3], 1, at, v * .85, lo=53, g=.8); P.ost('vn_sp', c, [3, 2, 3, 4, 3, 2, 3], .5, at, v * .7, lo=65, g=.55); P.pad(c, at, .4, insts=('vn_tr',), bass=None, ranges=[(65, 77)], g=.7)
    if voice: P.choir(c, at, .62 if hot else .42, vows=('a', 'o') if hot else ('u', 'o'), parts='SATB' if hot else 'SA', n=4, g=.8)
    for i, g, k in song: ln(P, i, KM, at, min(1, v + .05), k, g=g)
def kagura_p1(seed=101):
    P = Piece(280, 240, seed, 'forge', .42, tail=7.); 
    for n in range(5): at = n * 56; v = (.7, .74, .8, .86, .94)[n]; kag(P, at, v, 1, n > 0, n > 1, n > 2, [('tb2', 1.2, 0), ('bn', 1.1, 0)] + ([('hn', 1.2, 0)] if n > 1 else []) + ([('vn', 1.2, 12), ('va', 1., 12)] if n > 3 else []), True); kane(P, at + 49, 53, .95, .055)
    P.m['a'].gain = dict(tb=1.5, tb2=1.3, tu=1.4, bn=1.4, hn=1.3, vn=1.2, va=1., glk=1.5, chime=1.5, choirF=1.6, choirM=1.5, cb=.8, vc=.95, bell=1.4); return P, dict(target=-14.5, mud=.45, pres=.7, air=.5)
def kagura_p2(seed=102):
    P = Piece(280, 240, seed, 'forge', .55, tail=7.)
    for n in range(5): at = n * 56; v = (.78, .72, .68, .62, .54)[n]; kag(P, at, v, n < 4, n < 3, n < 2, n < 1, [('vc', 1.5, 0), ('bn', 1.1, 0)] + ([('va', 1., 12)] if n < 4 else []), False); P.arp('kal', chd(KC)[0], 1., at, v * .8, lo=60, n=5, g=.8, order='wave', skip=.1, dur=1.4); P.pad(chd(KC)[0], at, .22, insts=('va', 'vn'), bass=None, ranges=[(53, 65), (60, 72)], g=.6) if n > 1 else 0
    kane(P, 273, 53, .5, .03); P.m['a'].gain = dict(vc=1.25, bn=1.5, va=1.1, vn=1.1, kal=1.8, tb=1.3, tb2=1.1, tu=1.2, glk=1.3, chime=1.3, choirF=1.5, cb=.85, bell=1.2); return P, dict(target=-16, mud=.4, pres=.7, air=.4, comp=.3)
def kagura_x(seed=103):  # 熱が上がる：低い所から焼けた音が昇り続ける
    def f(P):
        for b in range(8): P.drum('taiko', 'xoxoxxX', 1, b * 7, 1, .6, g=.8); nt(P, 'timp', b * 7, 3., 53, .7, .8); nt(P, 'timp', b * 7 + 4, 2., 48, .6, .8)
        for h in (0, 28):
            for p in (77, 84, 89): nt(P, 'vn_tr', h, 28.3, p, .55, .6, atk=.8, rel=.4, swell=[(0, .15), (.9, 1), (1, .3)])
            P.ost('va_sp', chd('F5:28')[0], [0, 1, 0, 2, 0, 1, 2], .5, h, .6, lo=53, g=.8, acc=list(np.linspace(.35, 1, 56)))
    return xl(56, 240, seed, 'forge', f)
def kagura_end(seed=104):  # 割れていない鐘。歌の頭の二小節だけ
    P = Piece(15, 60, seed, 'forge', .85, loop=False, tail=3.); y = orch.bell(P.rng, 174.6, 14., .5, 14., warp=0., spread=.002); P.M(None).put('bell', y * .5 + y.mean(1, keepdims=True) * .5, .2, .7); ln(P, 'vc', 'C4:1.6 Ab3:1.2 C4:1.6 F4:1.4 Db4:1.4 Bb3:1.2 C4:4', 3., .36, g=1.4); P.pad(chd('Fm:5 Gb/F:3 F5:5')[0], 3., .16, insts=('va', 'vn'), bass=None, ranges=[(53, 65), (60, 72)], g=.6); return fin(P, bell=1.4, vc=1.3)

# ==================================================================== 裂け目：底荷の番 ウロ
# 人：逆さになった大船の底で、石を積んで傾きを直し続ける。走り出したら曲がれない。間に立てた石に当たって、初めて止まる。
# 前半：低い金管とチェロの一本の線が、音階をまっすぐ下るだけ。途中で向きを変えない。端から端へ左右に転がり、六拍走って石に当たり（大きな一打）、そこで全部が止まる。次は逆の側から。
# 後半：下る線と昇る線が両側から同時に走り、真ん中の同じ音で出会って、当たらずに止まる＝釣り合い。大きな打ちが、長い和音に変わる。
UC = 'B:8 C#/B:8 G#m:8 F#:8 B:4 A:4 E:4 C#m:4 C#m:4 E:4 F#:8'; UL = [11, 1, 3, 5, 6, 8, 10]
def step_(p, n):  # ロ長調のリディアで n 段動かす
    d = np.sign(n)
    for _ in range(abs(n)):
        p += d
        while p % 12 not in UL: p += d
    return int(p)
def run_(P, at, p0, dirn, side, insts, v):  # 四分四つ、八分四つ。止まらず一方向
    p, b = p0, 0.
    for j in range(8):
        d = 1. if j < 4 else .5; x = b / 6
        for i, g, k in insts: nt(P, i, at + b, d * .95, p + k, min(1, v * (.75 + .3 * x)), g, pan=side * (1 - 2 * x), atk=.06 if d < 1 else .1, rel=.12)
        p = step_(p, dirn); b += d
    return p
UH = 'D#4:4 C#4:4 B3:4 E4:4 E4:4 G#4:4 F#4:8'
def uro(P, at, v, two, hot):
    C, _ = chd(UC)
    for a, z in ((0, 32), (32, 64)) if two else ((0, 6), (8, 14), (16, 22), (24, 30), (32, 64)): c = cut(C, a, z); P.ost('cb_sp', c, [0, '-', 0, 0, '-', 0, 0, '-'], .5, at + a, v, lo=28, g=1.2); P.ost('vc_sp', c, [0, 0, 2, 0, 0, 3, 0, 2], .5, at + a, v, lo=35, g=.95, acc=[1, .5, .7, .55, .9, .6, .7, .5])  # 当たった後の一拍は、刻みも止まる
    for k in range(4):
        q = at + k * 8; sd = .8 if k % 2 else -.8
        if two: t = (66, 68, 63, 66)[k]; run_(P, q, step_(t, -7), 1, -sd, (('vc', 1.4, 0), ('tb', 1., 0), ('va', 1., 0)), v); run_(P, q, step_(t, 7), -1, sd, (('vn', 1.2, 0), ('hn', 1., -12)), v); P.pad([(0, 1.9, *cut(C, k * 8 + 6, k * 8 + 8)[0][2:])], q + 6, .6, insts=('hn', 'va', 'vn'), bass='tu', ranges=[(48, 60), (55, 67), (66, 78)], g=.8, sus=0); P.drum('taiko', 'X...x...X..xX...', 1, q, .5, v, g=1.1)
        else: run_(P, q, step_((54, 56, 59, 54)[k], 7), -1, sd, (('tb', 1.2, -12), ('hn', 1.2, 0), ('vc', 1.3, -12), ('tb2', .8, -12)), v); P.drum('taiko', 'X.x.X.x.xxxx....', 1, q, .5, v, g=1.15); [P.hit(i, q + 6, min(1, v + .1), g, cut=.55) for i, g in (('gong', .3), ('bd2', 1.5), ('taiko', 1.4))]; nt(P, 'timp', q + 6, .7, 47 if k < 3 else 42, .9, 1.4)
    c = cut(C, 32, 64); ln(P, 'hn', UH, at + 32, v, 0, g=1.3); ln(P, 'vc', UH, at + 32, v, -12 if not two else 0, g=1.2); (ln(P, 'vn', UH, at + 32, v, 12, g=1.2) if two or v > .8 else 0); (ln(P, 'tb', UH, at + 32, v, -12, g=1.) if hot else 0)
    P.drum('taiko', 'X..x..X.X..x.xX.' if hot else 'X...o.x.', 4 if hot else 8, at + 32, .5, v, g=1.2 if hot else .9); P.drum('tomL', '..o..o.x', 8, at + 32, .5, v * .8, g=.8, pan=.3); P.ost('va_sp', c, [2, 3, 4, 3, 2, 3, 5, 3], .5, at + 32, v * .8, lo=54, g=.75); P.pad(c, at + 32, .4, insts=('va', 'vn'), bass=None, ranges=[(54, 66), (63, 75)], g=.6); [P.pad(cut(C, k * 8, k * 8 + (8 if two else 6)), at + k * 8, .35, insts=('va_tr', 'vn_tr'), bass=None, ranges=[(54, 66), (66, 78)], g=.5) for k in range(4)]
def uro_p1(seed=111):
    P = Piece(128, 112, seed, 'rift', .32, tail=8.); uro(P, 0, .78, False, True); uro(P, 64, .88, False, True); P.m['a'].gain = dict(tb=1.5, tb2=1.3, hn=1.4, vc=1., cb=.8, va=1., vn=1.2); return P, dict(target=-14.5, mud=.45, pres=.7, air=.4)
def uro_p2(seed=112):
    P = Piece(128, 112, seed, 'rift', .45, tail=8.); uro(P, 0, .66, True, False); uro(P, 64, .8, True, False); P.pad(chd(UC)[0], 64, .3, insts=('orgq', 'orgq'), bass=None, ranges=[(54, 66), (59, 71)], g=.4, shape=(1, 1, 1)); P.m['a'].gain = dict(tb=1.3, hn=1.4, vc=1.1, cb=.8, va=1.1, vn=1.3, tu=1.2, orgq=1.3); return P, dict(target=-15.5, mud=.4, pres=.7, air=.4, comp=.3)
def uro_x(seed=113):  # 石がきしむ：低い所で左右へ揺れる重さ
    def f(P):
        for b in range(4): nt(P, 'cb_tr', b * 4, 2.2, 35, .8, .3, pan=-.8); nt(P, 'cb_tr', b * 4 + 2, 2.2, 42, .8, .3, pan=.8); nt(P, 'va_tr', b * 4, 2.2, 59, .7, 1., pan=-.8); nt(P, 'va_tr', b * 4 + 2, 2.2, 66, .7, 1., pan=.8); P.drum('tomL', 'X.xx.xX.', 1, b * 4, .5, .65, g=.45, pan=-.5 if b % 2 else .5)
        for p in (83, 90): nt(P, 'vn_tr', 0, 16.2, p, .5, .8, atk=.5, rel=.4, swell=[(0, .5), (.5, 1), (1, .5)])
    return xl(16, 112, seed, 'rift', f)
def uro_end(seed=114):  # 両側から静かに歩み寄り、同じ音で止まる
    P = Piece(15, 60, seed, 'rift', .7, loop=False, tail=3.); 
    for j in range(5): nt(P, 'vc', .5 + j * 1.05, 1.1, (47, 49, 51, 53, 54)[j], .34, 1.4, pan=-.7 + .17 * j, atk=.15, rel=.3); nt(P, 'va', .5 + j * 1.05, 1.1, (66, 63, 61, 58, 54)[j], .34, 1.3, pan=.7 - .17 * j, atk=.15, rel=.3)
    P.pad(chd('B5:7')[0], 5.8, .22, insts=('vc', 'va', 'vn'), bass='cb', ranges=[(47, 55), (54, 66), (59, 71)], g=.8); P.hit('gong', 5.8, .25, .5); return fin(P, vc=1.2)

# ==================================================================== 霜：帰らぬ船長 シグレ
# 人：日誌の最後の頁は「本日、出帆」が数えきれないほど。帰る岸には一度も着かない。雪に消え、灯の鳴る方から斬り上げてくる。
# 十一小節で一まとまり。八小節で船出の呼び声が高く昇り、主音へ着くはずの所で和音が外れ（ニ長調へ）、三小節の雪で全部が消える。そしてまた、同じ頭から船出する。四度繰り返し、そのたびに一つずつ楽器が減る（乗り手が減る）。
# 後半：独奏ヴァイオリンとチェロが同じ呼び声を歌い、雪の中でも一本だけ歌い続ける。だが着く一つ手前の音で止まる。余韻で、初めて主音に着く。
# 灯の鳴る音が戦いの合図なので、曲に小さな金物の音は使わない。雪の三小節は、灯を聞くための隙間でもある。
HA = 'F#m:8 D:8 A:8 E:4 C#:4 D:12'; HB_ = 'F#m:8 Bm:8 D:8 E:4 C#:4 D:12'; SGC = ' '.join((HA, HA, HB_, HA)); CALL = 'F#4:1.5 C#5:2.5 B4:1 A4:1 G#4:2 A4:1.5 D5:2.5 C#5:1 B4:1 A4:2 C#5:1.5 E5:2.5 D5:1 C#5:1 B4:2 B4:2 E5:2 C#5:2 F5:2'; CALB = 'F#4:1.5 C#5:2.5 B4:1 A4:1 G#4:2 B4:1.5 D5:2.5 C#5:1 B4:1 F#4:2 A4:1.5 F#5:2.5 E5:1 D5:1 C#5:2 B4:2 E5:2 C#5:2 F5:2'
def yuki(P, at, v):  # 雪：高い弓の渦が、左右から白く塞ぐ
    for j in range(5): nt(P, 'vn_tr', at + j * 2., 3.6 if j < 4 else 3., (86, 81, 90, 85, 78)[j], v, .7, pan=(-.7, .6, -.2, .7, -.5)[j], atk=.35, rel=.9, swell=[(0, .3), (.4, 1), (1, .1)])
    P.tex('cym_scr', at + .5, .35 * v, .8, pan=.3)
def fune(P, at, v, c, bz):
    P.ost('vc_sp', c, [0, 2, 3, 2, 4, 3, 2, 3], .5, at, v, lo=36, g=1., acc=[1, .5, .65, .5, .85, .5, .65, .55]); P.ost('cb_sp', c, [0, '-', '-', 0, '-', '-', 0, '-'], .5, at, v, lo=28, g=1.1); P.drum('taiko', 'X...x.x.X..x..xx', 4, at, .5, v, g=1.2 * bz); P.drum('frameL', 'o.oxo.ox', 8, at, .5, v * .7, g=.7 * bz, pan=-.3); P.drum('bd', 'X.......', 8, at, .5, v, g=.8 * bz)
def shigure_p1(seed=121):
    P = Piece(176, 152, seed, 'hall', .4, tail=6.); C, _ = chd(SGC); crew = ((('hn', 1.3, 0), ('vn', 1.2, 12), ('tp', .8, 0), ('va', .9, 0), ('tb', .9, -12)), (('hn', 1.4, 0), ('vn', 1.2, 12), ('va', 1., 0), ('tb', .9, -12)), (('hn', 1.5, 0), ('va', 1.2, 0), ('vn', .9, 12)), (('hn', 1.7, 0), ('va', .9, 0)))
    for i in range(4):
        at = i * 44; v = (.88, .84, .8, .74)[i]; c = cut(C, at, at + 32); fune(P, at, v, c, 1.); P.ost('va_sp', c, [4, 3, 2, 3, 5, 3, 2, 3], .5, at, v * .8, lo=54, g=.7) if i < 3 else 0
        for k, g, o in crew[i]: ln(P, k, CALB if i == 2 else CALL, at, v, o, g=g)
        P.pad(c, at, .5, insts=('tb', 'hn'), bass='tu', ranges=[(45, 57), (52, 64)], g=.5, sus=0) if i < 2 else 0; P.hit('cym_cresc', at + 32 - 3.2 / P.spb, .6, .6, spread=1); yuki(P, at + 32, .55); nt(P, 'cb', at + 32, 5., 38, .5, .9, atk=.05, rel=2., swell=[(0, 1), (1, .1)])
    P.m['a'].gain = dict(hn=1.5, vn=1.3, tp=1.3, va=1.1, tb=1.3, tu=1.2, vc=.95, cb=.8); return P, dict(target=-15, mud=.4, pres=.7, air=.5)
def shigure_p2(seed=122):
    P = Piece(176, 152, seed, 'hall', .58, tail=6.); C, _ = chd(SGC)
    for i in range(4):
        at = i * 44; v = (.66, .7, .8, .72)[i]; c = cut(C, at, at + 32); m = CALB if i == 2 else CALL; fune(P, at, v, c, .8); P.ost('harp2', c, [2, 3, 4, 3, 5, 4, 3, 2], .5, at, v * .8, lo=54, g=.7, dur=1.2); P.pad(c, at, .32, insts=('va', 'va', 'vn'), bass=None, ranges=[(49, 61), (56, 68), (61, 73)], g=.65)
        ln(P, 'sv', m, at, v, 12, g=1.9); ln(P, 'vc', m, at, v, 0, g=1.4); (ln(P, 'hn', m, at, v, 0, g=1.) if i in (2, 3) else 0); (ln(P, 'vn', m, at, v, 12, g=.9) if i == 2 else 0)
        yuki(P, at + 32, .34); ln(P, 'sv', 'D5:3 C#5:3 A4:2 G#4:3', at + 32, .42, 0, g=1.9); nt(P, 'cb', at + 32, 9., 38, .4, .8, atk=.1, rel=2., swell=[(0, 1), (1, .1)])  # G# で止まる。F# には着かない
    P.m['a'].gain = dict(sv=1.9, vc=1.15, hn=1.3, vn=1.2, va=1., harp=1.2, cb=.85); return P, dict(target=-16, mud=.35, pres=.7, air=.5, comp=.3)
def shigure_x(seed=123):  # 吹雪が近づく
    def f(P):
        for b in range(4):
            for j, p in enumerate((78, 85, 90, 85)): nt(P, 'vn_tr', b * 4 + j, 1.4, p, .55, .7, pan=(-.7, .3, .7, -.3)[j], atk=.12, rel=.4, swell=[(0, .3), (.5, 1), (1, .3)])
            nt(P, 'timp', b * 4, 1.5, 54, .7, .8); nt(P, 'timp', b * 4 + 2.5, 1.2, 49, .6, .8)
        P.ost('va_sp', chd('F#5:16')[0], [0, 1, 0, 2, 1, 0, 1, 2], .25, 0, .6, lo=54, g=.85, acc=list(np.linspace(.4, 1, 32)))
    return xl(16, 152, seed, 'hall', f)
def shigure_end(seed=124):  # 呼び声が、初めて主音に着く
    P = Piece(15, 60, seed, 'hall', .7, loop=False, tail=3.); ln(P, 'sv', 'D5:1.4 C#5:1.6 A4:1.2 G#4:2 F#4:6', 1., .4, g=1.8); ln(P, 'vc', 'F#4:3 E4:1.2 C#4:2 F#3:6', 1., .34, g=1.2); P.pad(chd('D:3 A/C#:1.2 C#:2 F#5:6')[0], 1., .18, insts=('va', 'vn'), bass='cb', ranges=[(49, 61), (57, 69)], g=.6); return fin(P, sv=1.8, vc=1.1)

MU6 = {f'{b}_{k}': globals()[f'{n}_{k}'] for b, n in dict(boss_salt='salt', boss_ashi_yaso='yaso', boss_oto_mizukagami='mizu', boss_kuro_kagura='kagura', boss_sake_uro='uro', boss_shimo_shigure='shigure').items() for k in ('p1', 'p2', 'x', 'end')}
