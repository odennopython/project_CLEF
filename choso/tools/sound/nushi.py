"""主と、葬る相手の曲。一人ずつ、その人の物語から、主題・拍・楽器・静けさを決める（docs/16-sound.md「一人ずつの曲」）。
python nushi.py 曲名…  → 作業場/mus/<曲>.npy。書き出し（mp3 と music.json）は nushi_pack.py。
前半と後半は、同じ拍・同じ調・同じ和音の並びで書く。だから戦いの途中、どの小節の頭でも乗り換えられる。"""
import sys, os, time, json
import moto  # 録音の束を、要る分だけ作る。orch より先に
from tracks import *
import tracks as TK
def ln(P, i, s, at, v, k=0, g=1., **kw): P.line(i, tr(mel(s)[0] if isinstance(s, str) else s, k), at, v, g=g, **kw)
def cut(C, a, z): return [(max(x[0], a) - a, min(x[0] + x[1], z) - max(x[0], a), *x[2:]) for x in C if x[0] < z - .001 and x[0] + x[1] > a + .001]  # 途中から始まる和音も拾う
def bars(s): return [mel(x)[0] for x in s.split('|')]
def wave(P, inst, C, pat, at, v, lo, g=1., per=24, off=0, lohi=(.42, 1.)):  # 寄せては返す三連：強さが per 個ごとに一つの波になる
    a = [lohi[0] + (lohi[1] - lohi[0]) * (.5 - .5 * np.cos(2 * np.pi * (i + off) / per)) for i in range(per)]; P.ost(inst, C, pat, 1 / 3, at, v, lo=lo, g=g, acc=a)

# ==================================================================== 錨の司教 オルドレク・後半
# 人：送り帳に全員の名を書き、最後の行に自分の名を書いた。日付は空いている。鎖の溝は、立っていた足の所で深くなり、その先へは進まない。
# 低い音は D から一歩も動かない（和音だけが上を通り過ぎる）。
# 名を読むのは、声ではなく低い弦（子音の無い計算の声は、言葉でなく唸りに聞こえる）。一小節に一人。名は三つから五つの短い音で、低・高・高・低のように抑揚だけをなぞり、呼ぶたびに鎖が一度鳴って、間が空く。八人目＝最後の行だけ、鎖が鳴って、名が無い。
# voice=True は前の版（男声の唱え）。聴き比べのためだけに残す。
# 前半（88拍・ニ短調・八分の刻み）と同じ拍のまま、刻みが三連の波に変わる＝床に潮が満ちる。
OA, OB = BO['boss_oldrek']['Ac'], BO['boss_oldrek']['Bc']; OM = BO['boss_oldrek']['A']
NAME_ = 'D3:1 D3:1 D3:1 D3:1 D3:1 D3:1 E3:1 F3:1 F3:1 F3:1 F3:1 D3:1 E3:2 C#3:2 | D3:1 D3:1 D3:1 G3:1 G3:1 G3:1 Eb3:2 E3:1 E3:1 G3:1 E3:1 E3:2 r:2'
NA = [(4, 'LHHL'), (3, 'HLL'), (4, 'LHHH'), (5, 'LHHLL'), (3, 'LHL'), (4, 'HLLL'), (5, 'LHHHL'), (0, '')]  # 八人の名の、音の数と高い低い。最後は空いた行
NT = [50, 50, 50, 49, 50, 51, 52, 49]  # その小節の和音の中で、読む高さ（D から半音しか動かない）
def yomu(P, at, v, last=False, g=1., names=NA):  # 名を読む：低い弦。一音ずつ弓を置き直し、名の終わりだけ少し長く落とす
    for b, (n, ac) in enumerate(names):
        T0 = at + b * 4; P.hit('chain', T0, .5 + .4 * v, 1.1, pan=-.25, cut=1.1)
        for j in range(n):
            p = NT[b] + (3 if ac[j] == 'H' else 0); d = 1 / 3 if j < n - 1 else 1.1; q = T0 + 1 / 3 + j / 3; a = v * (1.08 if ac[j] == 'H' else .9)
            for i, k, w in (('vc', 0, 1.5), ('bn', 0, .8), ('cb', -12, .7), ('va', 0, .7)):
                if i != 'va' or p >= 48: P.M(None).note(i, P.t(q), d * P.spb * (.6 if j < n - 1 else .8), p + k, min(1, a), g * w * 1.7, atk=.025, rel=.06 if j < n - 1 else .25, swell=[(0, 1), (.3, .8), (1, .25)], hum=.5, bus='solo', pan=.1)
            P.M(None).note('vc_sp', P.t(q), .25, p, min(1, a), g * 2.2, bus='solo', pan=.1); P.M(None).note('vc_sp', P.t(q), .25, p + 12, min(1, a), g * .9, bus='solo', pan=.1)
RISE = 'D4:3 F4:1 G4:3 E4:1 F4:2 A4:2 C5:4 | Bb4:3 A4:1 A4:2 F4:2 G4:2 Bb4:2 A4:2 C#5:2'
CTR = 'D4:3 C#4:1 G4:2 A4:2 F4:3 D4:1 E4:4 | D4:4 Eb4:4 G4:4 E4:2 C#4:2'  # 満ち潮（1 7 4 5）を、引き潮（5 b6 2 1）の下に重ねる
def oldrek_p2(seed=41, voice=False):
    P = Piece(128, 88, seed, 'nave', .42, tail=8.); v = .78
    for i, (s, C) in enumerate(zip('SRXT', (OA, OB, OA, OA))):
        at = i * 32; k = dict(S=.0, R=.06, X=-.34, T=.16)[s]; hot = min(.97, v + k)
        for q in range(0, 32, 8):  # 動けない低音
            P.M(None).note('orgP', P.t(at + q), 8.15 * P.spb, 38, .6, 1.5, atk=.05, rel=.3, swell=[(0, 1), (1, .9)]); P.M(None).note('orgP', P.t(at + q), 8.15 * P.spb, 50, .6, 1.1, atk=.05, rel=.3, swell=[(0, 1), (1, .9)]); P.M(None).note('cb', P.t(at + q), 8.2 * P.spb, 38, hot * .6, 1.9, atk=.12, rel=.5, swell=[(0, 1), (.5, .7), (1, .95)])
        if s != 'X' or voice: wave(P, 'vc_sp', C, [0, 2, 3, 5, 3, 2], at, hot, 36, 1.05); wave(P, 'va_sp', C, [5, 4, 3, 2, 3, 4], at, hot * .85, 48, .85, off=12)
        else: wave(P, 'vc_pz', C, [0, 2, 3, 5, 3, 2], at, .3, 36, .5)  # 名を読む間は、波が遠のく
        if s in 'RT': wave(P, 'vn_sp', C, [2, 3, 4, 5, 4, 3], at, hot * .8, 62, .62, off=6)
        ch = mel(NAME_)[0]; vw = ('a', 'e', 'o', 'u')
        if s in 'SXT' and not voice: yomu(P, at, dict(S=.8, X=.55, T=.95)[s], g=dict(S=1.1, X=1.1, T=1.15)[s])
        if s in 'SXT' and voice: P.sing(ch, at, .62 if s != 'X' else .42, sex='M', n=7, vows=vw, port=.05, g=1.15 if s != 'T' else 1., breath=.06); [P.M(None).note('vc_sp', P.t(at + b), .5 * P.spb, p + 12, .62 if s != 'X' else .3, .75) for b, d, p in ch]; ln(P, 'bn', ch, at, .5 if s != 'X' else .3, g=.7, len_=.8)
        if s == 'S':
            ln(P, 'hn', OM, at, .7, g=1.15); ln(P, 'va', OM, at, .7, 12, g=1.1); ln(P, 'vn', OM, at, .66, 12, g=.9); P.drum('taiko', 'X....oX.....', 8, at, 1 / 3, hot, g=1.15); P.drum('tomL', '...o..o..x.o', 8, at, 1 / 3, hot * .7, g=.7, pan=.3)
        if s == 'R':
            ln(P, 'hn', RISE, at, .8, g=1.2); ln(P, 'vc', RISE, at, .8, g=1.1); ln(P, 'vn', RISE, at, .72, 12, g=1.1); P.choir(C, at, .6, vows=('o', 'a'), n=4, g=.75); P.drum('taiko', 'X..o..X..o.o', 8, at, 1 / 3, hot, g=1.2); P.drum('tomL', '.....x..x..x', 8, at, 1 / 3, hot * .7, g=.75, pan=.3)
            P.pad(C, at, .5, insts=('hn', 'tb'), bass=None, ranges=[(50, 62), (55, 66)], g=.5, sus=0)
        if s == 'X':  # 息の間：名を読む声と水だけ。次の行へ進まない
            ln(P, 'sv', part(OM, 0, 8), at + 4, .5, 12, g=1.15); ln(P, 'sv', [(b - 16, d, p) for b, d, p in OM if b >= 16], at + 16, .5, 12, g=1.1); P.wp(62, at + 6, 12, .35); P.wp(69, at + 20, 10, .3); P.drum('taiko', 'x...........o...........', 4, at, 1 / 3, .42, g=1.1); P.pad(C, at, .24, insts=('va_tr', 'vn_tr'), bass=None, ranges=[(55, 67), (62, 74)], g=.6 if voice else .25)
            P.hit('bdcresc', at + 32 - 4.4 / P.spb, .75, .9, spread=0); P.hit('cym_cresc', at + 32 - 4. / P.spb, .65, .8, spread=1); P.drum('tomL', 'oxxxXX', 1, at + 30, 1 / 3, .7, g=.9)
        if s == 'T':  # 引き潮と満ち潮が同時に来る
            for q, g, o in (('vn', 1.25, 12), ('hn', 1.2, 0), ('va', .9, 12)): ln(P, q, OM, at, .92, o, g=g)
            ln(P, 'tb', CTR, at, .85, -12, g=1.1); ln(P, 'tp', CTR, at, .72, 0, g=.75); P.choir(C, at, .8, vows=('a', 'o'), parts='SA', n=5, g=.85); P.drum('taiko', 'X.oX..X.oXox', 8, at, 1 / 3, hot, g=1.3); P.drum('tomL', '.x..xo.x..xx', 8, at, 1 / 3, hot * .75, g=.8, pan=.3); P.drum('frameS', 'x.xx.xx.xx.x', 8, at, 1 / 3, .6, g=.5, pan=-.4); P.hit('crash', at, .7, .6); P.hit('gong', at, .55, .5)
        if s in 'RT': P.pad(C, at, .6, insts=('org', 'org', 'org', 'org'), bass=None, ranges=[(48, 60), (55, 67), (60, 72), (67, 79)], g=.42, sus=.4, shape=(1, 1, 1))
        else: P.pad(C, at, .45, insts=('orgq', 'orgq', 'orgq'), bass=None, ranges=[(53, 65), (58, 70), (63, 76)], g=.32, sus=.6, shape=(1, 1, 1))
        if s != 'X': P.drum('bd', 'X' + '.' * 11, 8, at, 1 / 3, hot, g=1.1)
        for q in (0, 16): (P.hit('chain', at + q, .75, .9, pan=-.35, cut=1.8) if voice or s == 'R' else 0); P.bell(38 if s == 'T' else 50, at + q, .8 if s != 'X' else .5, hard=.7)
    P.m['a'].gain = dict(cb=.55, vc=.85, vn=1.6, va=1.25, sv=1.7, hn=1.35, tb=1.25, tp=1.4, bn=1.2, solo=1.5, choirF=1.7, choirM=2.3, org=1.5, orgq=1.4, orgP=.75, fx=1.4, bell=1.3)
    return P, dict(target=-14, mud=.4, pres=.7, air=.5)
def oldrek_x(seed=42):  # 三割を切った時に足す層。低音と同じ D と、上の A だけで出来ているので、どの和音の上にも乗る
    P = Piece(16, 88, seed, 'nave', .4, tail=6.)
    for b in range(4):
        for j, c in enumerate('X.oX..X.oXxx'):
            if c != '.': P.M(None).note('timp', P.t(b * 4 + j / 3), 1.2, 50 if j % 3 else 45 if j == 6 else 50, dict(X=.8, x=.62, o=.4)[c], 1.)
        P.bell(62, b * 4, .55, hard=.9, sec=5, t60=5)
    P.drum('rope', 'x.xo.xx.xo.x', 4, 0, 1 / 3, .55, g=.7, pan=.25); [P.M(None).note('vn_tr', P.t(b), 8.2 * P.spb, p, .55, .8, atk=.4, rel=.5, swell=[(0, .5), (.5, 1), (1, .5)]) for b in (0, 8) for p in (81, 86)]; wave(P, 'vn_sp', chd('D5:16')[0], [2, 1, 2, 3, 2, 1], 0, .7, 74, .9); return P, dict(target=-20, mud=.5, pres=.6)
def oldrek_end(seed=43):  # 葬った後：空いていた最後の行に、名が入る。五つの音で読まれ、初めて最後の音が D に着いて長く残る
    P = Piece(17, 60, seed, 'nave', .75, loop=False, tail=3.); P.bell(38, 0, .9, hard=.45, sec=13); P.bell(57, 7, .35, hard=.35, sec=9); P.hit('chain', 1.6, .75, 1.1, pan=-.25, cut=1.6)
    for j, (p, d) in enumerate(((50, .42), (53, .42), (53, .42), (52, .5), (50, 5.))):
        for i, k, w in (('vc', 0, 1.5), ('bn', 0, .7), ('cb', -12, .8)): P.M(None).note(i, 2.2 + sum((.42, .42, .42, .5)[:j]), d * .95, p + k, .55, w, atk=.04, rel=.12 if j < 4 else 2., swell=[(0, 1), (.3, .8), (1, .4)] if j < 4 else [(0, .8), (.3, 1), (1, .2)], hum=.5)
    P.pad(chd('Gm/D:3 D5:9')[0], 3.6, .22, insts=('va', 'va', 'vn'), bass=None, ranges=[(50, 62), (57, 69), (62, 74)], g=.7); ln(P, 'sv', 'D5:3 C#5:1 G4:2 A4:5', 5.4, .4, g=1.1); P.m['a'].gain = dict(bell=1.3, sv=1.5, vc=1.2); return P, dict(target=-19)

# ==================================================================== 漁師の父
# 人：病の家族を外から釘付けにし、三つ打ち続ける。三つ打つと、4.2秒遅れて内から三つ返るが、待ち切れずに次を打つので一度も聞いていない。
# 一拍は .72秒＝返事の三つの間（chichi.js の GAP）。九拍で一まとまり。父は 0・1・2 拍で打ち、返事は 8 拍目から。次の三打が 9・10・11 なので、返事の頭ひとつだけが先に出て、残りは次の打ちに隠れる。
# 前半（戸を打つもの）：返事は、忙しない低い弦の底に埋もれている。七つ目のまとまりでは、三つで止まれずに九つ打つ。
# 後半（人）：同じ拍、同じ和音。金管も太鼓の壁も消え、チェロが打つ間（3〜7拍）にだけ歌う。七つ目では、打たずに待つ。何も鳴らない中へ、返事だけが来る。
# 本物の槌・戸の音と紛れないように、曲の中では木を打つ音を一切使わない。打ちは指で弾いた低い弦、返事は竪琴。
CC = 'Gm:6 Cm/G:3 | Gm:3 Eb:3 D:3 | Gm:3 Gm/F:3 Eb:3 | Cm:3 Am7b5:3 D:3 | Bb:3 F/A:3 Gm:3 | Ab:3 Eb/G:3 Fm:3 | D:6 D7b9:3 | Gm:6 Cm/G:3 | Cm:3 Eb:3 Ab:3 | D7b9:3 D:3 D5:3'
CM1 = 'D4:1 D4:1 D4:1 Eb4:2 D4:1 A3:2 G3:1 | G4:1 G4:1 G4:1 G4:1 F4:1 Eb4:1 D4:2 F#4:1 | D4:1 D4:1 D4:1 F4:2 D4:1 Eb4:2 Bb3:1 | C4:1 C4:1 C4:1 Eb4:2 C4:1 A3:2 F#3:1 | F4:1 F4:1 F4:1 A4:2 F4:1 Bb4:2 G4:1 | Ab4:1 Ab4:1 Ab4:1 G4:2 Eb4:1 F4:1 Eb4:1 C4:1 | D4:1 D4:1 D4:1 D4:1 D4:1 D4:1 Eb4:1 Eb4:1 Eb4:1 | D4:1 D4:1 D4:1 Eb4:2 D4:1 A3:2 G3:1 | C5:1 C5:1 C5:1 Bb4:2 G4:1 Ab4:2 C5:1 | C5:1 Bb4:1 A4:1 F#4:2 Eb4:1 D4:3'
CM2 = 'r:3 D4:2 Eb4:1 A3:1 G3:1 r:1 | r:3 G4:2 Eb4:1 D4:2 r:1 | r:3 D4:2 F4:1 Eb4:1 Bb3:1 r:1 | r:3 Eb4:2 C4:1 D4:1 A3:1 r:1 | r:3 C4:1 F4:1 A4:1 Bb4:2 r:1 | r:3 Bb4:2 G4:1 Ab4:1 F4:1 r:1 | r:9 | r:3 D4:2 Eb4:1 A3:1 G3:1 r:1 | C5:3 Bb4:2 G4:1 Ab4:2 r:1 | C5:2 Bb4:1 A4:2 F#4:1 D4:2 r:1'
REP = [74, 74, 75, 74, 79, 74, 74, 72, 75, 74]; CG = 9  # まとまりごとの返事の高さ（またぐ二つの和音の両方に合う音）
def strike(P, at, C, v, g=1., oct=True, inst=('cb_pz', 'vc_pz')):  # 三つ打つ
    for j in range(3):
        ba = [c for c in C if c[0] <= at + j + .01][-1][3]; lo = 31 + (ba - 31) % 12
        for i, q in enumerate(inst): P.M(None).note(q, P.t(at + j), 1.4 * P.spb, lo + 12 * i, v * (1, .9, 1.)[j], g)
def reply(P, at, p, v, g=1., soft=False):  # 戸の内側：遠くこもった席に置く
    for j in range(3): P.M(None).note('harp2', P.t((at + j) % P.beats), 2.6, p, v * (1, .92, .86)[j], g, bus='perc', hum=.6); (P.M(None).note('chime', P.t((at + j) % P.beats), 3., p + 12, v * .5, g * .35, bus='perc') if soft else 0)
def chichi_p1(seed=51):
    P = Piece(90, 60 / .72, seed, 'hall', .34, tail=7.); C, _ = chd(CC); M = bars(CM1); m = lambda i: M[i]
    for i in range(10):
        at = i * CG; c = cut(C, at, at + CG); hot = [.66, .7, .74, .78, .74, .8, .86, .8, .9, .84][i]
        strike(P, at, C, min(1, hot + .12), 2.9); strike(P, at, C, hot, 1.5, inst=('tb2_st', 'vc_sp')); P.drum('taiko', 'XxX' + ('XxXXxX' if i == 6 else '......'), 1, at, 1, min(1, hot + .1), g=1.75); P.drum('taiko_h', '......x.x' if i != 6 else 'xxxxxxxxx', 1, at, 1, .5, g=.8)
        P.ost('vc_sp', c, [0, 0, 2, 0, 3, 0], .5, at, hot, lo=36, g=1.05, acc=[1, .6, .95, .6, 1, .6] + [.42, .34, .42, .38, .48, .44] + [.58, .52, .66, .6, .8, .8]); P.ost('va_sp', cut(C, at + 3, at + 9), [2, 3, 2, 1] if i % 2 else [2, 1, 2, 3], .25, at + 3, hot * .72, lo=48, g=.7, acc=list(np.linspace(.3, 1, 24) ** 1.3))  # 次の釘へ急ぐ手
        P.ost('cb_sp', c, [0, '-', 0, '-', 0, '-', 0, '-', '-', 0, '-', '-'] + [0, '-', '-', 0, '-', 0], .5, at, hot, lo=28, g=1.1); P.drum('tomL', 'X.X.X.' + '..o.x.' + 'o.xoxx', 1, at, .5, hot * .8, g=.85, pan=.2); P.drum('frameS', '......' + '.o.o.o' + 'oxoxxx', 1, at, .5, .5, g=.55, pan=-.35)
        for q, g, o in (('bn', 1.3, 0), ('va', .55, 0), ('tb2', 1.2, -12), ('tu', .8, -12)) + ((('vn', 1., 12), ('hn', 1., 0)) if i in (4, 5, 6, 8, 9) else ()): ln(P, q, [n for n in m(i) if q != 'tu' or n[1] >= 1.5], at, hot, o, g=g)
        if i in (3, 5, 6, 8, 9): P.pad(c, at, .5, insts=('tb', 'tb2'), bass='tu', ranges=[(46, 58), (50, 63)], g=.6, sus=0)
        P.pad(c, at, .4, insts=('va_tr', 'vn_tr'), bass=None, ranges=[(55, 67), (62, 74)], g=.42); reply(P, at + 8, REP[i], .42, .8)
        if i == 6: P.drum('bd', 'XxXXxXXXX', 1, at, 1, .85, g=1.); P.hit('cym_scr', at + 5, .5, .5)
        if i in (0, 4, 8): P.hit('gong', at, .5, .4); P.drum('bd', 'X..x..x..', 1, at, 1, .7, g=.9)
    P.m['a'].gain = dict(cb=1., vc=.9, va=1.1, vn=1.4, bn=1.6, tb=2.2, tb2=1.3, tu=2., hn=1.2, perc=1.); return P, dict(target=-17, mud=.4, pres=.8, air=.4)
def chichi_p2(seed=52):
    P = Piece(90, 60 / .72, seed, 'hall', .5, tail=7.); C, _ = chd(CC); M = bars(CM2)
    for i in range(10):
        at = i * CG; c = cut(C, at, at + CG); w = [.42, .46, .46, .5, .56, .6, .0, .5, .74, .66][i]
        if i != 6:
            strike(P, at, C, .5 + w * .3, 1.35); P.drum('taiko_h', 'xox', 1, at, 1, .42, g=.7); P.ost('vc_pz', cut(C, at + 3, at + 8), [2, 3, 2, 4, 3, 2], .5, at + 3, .34 + w * .3, lo=36, g=.75, acc=[1, .6, .8, .6, .9, .6]); P.ost('va_sp', cut(C, at + 3, at + 8), [3, 2, 3, 2], .5, at + 3, .25 + w * .4, lo=55, g=.6, acc=[.6, 1.])
            ln(P, 'vc', M[i], at, .5 + w * .4, g=1.5, arch=.35); ln(P, 'cb', [(b, d, p - 12) for b, d, p in M[i]], at, .4, g=.5) if i in (8, 9) else 0; P.bass(cut(C, at + 3, at + 8), at + 3, .3 + w * .2, g=.55)
            P.pad(cut(C, at + 3, at + 8) if i < 7 else cut(C, at, at + 8), at + 3 if i < 7 else at, .16 + w * .28, insts=('va', 'va', 'vn'), bass=None, ranges=[(50, 62), (55, 67), (62, 74)], g=.7, shape=(.5, 1, .35))
            if i in (3, 4, 5, 8, 9): ln(P, 'va', M[i], at, .5, 0, g=.8)
            if i in (4, 5, 8, 9): ln(P, 'vn', M[i], at, .45 + w * .3, 12, g=1.05 if i > 7 else .7)
            if i in (8, 9): ln(P, 'hn', M[i], at, .55, 0, g=.8); P.drum('taiko', 'X.x..xX..', 1, at, 1, .55, g=.8)
        else:  # 打たずに待つ。息をひそめた高い弦だけ。返事が、何にも隠れずに来る
            P.M(None).note('vn_tr', P.t(at + .2), 7.4 * P.spb, 74, .18, .5, atk=.8, rel=1.2, swell=[(0, .7), (.6, .5), (1, .0)]); P.M(None).note('cb', P.t(at), 6. * P.spb, 38, .22, .5, atk=.6, rel=1.5, swell=[(0, 1), (1, .1)])
            reply(P, at + 3, 74, .5, 1.25, soft=True)
        reply(P, at + 8, REP[i], .62, 1.35, soft=True)
    P.m['a'].gain = dict(vc=1.25, cb=.9, va=1.1, vn=1.4, hn=1.1, perc=1.25, sv=1.); return P, dict(target=-18.5, mud=.35, pres=.7, air=.4, comp=.25)
def chichi_x(seed=53):  # 三割：息の詰まった高い D と、九拍に三つの深い弦。心の臓の音は主人公の合図なので使わない
    P = Piece(18, 60 / .72, seed, 'hall', .45, tail=6.)
    for a in (0, 9):
        for j, q in enumerate((0, 1, 2, 4.5, 5.5, 6.5)): P.M(None).note('cb_tr' if q < 3 else 'cb_sp', P.t(a + q), .95 * P.spb, 38, .75 if j % 3 == 0 else .6, .45); P.M(None).note('vc_tr' if q < 3 else 'vc_sp', P.t(a + q), .95 * P.spb, 50, .75 if j % 3 == 0 else .6, 1.); P.M(None).note('timp', P.t(a + q), 1.4, 50, .5 if q < 3 else .32, .7)
        for p, g in ((86, .7), (74, .6), (81, .4)): P.M(None).note('vn_tr', P.t(a), 9.3 * P.spb, p, .5, g, atk=.8, rel=.8, swell=[(0, .35), (.8, 1), (1, .3)])
        P.ost('va_sp', chd('D5:9')[0], [0, 0, 1, 0, 0, 1], .25, a, .55, lo=62, g=.7, acc=list(np.linspace(.4, 1, 36)))
    return P, dict(target=-22, mud=.5, pres=.5)
def chichi_end(seed=54):  # 葬った後：本物の返事が三つ鳴り終わってから。父の弦が、初めて返事に三つで答え、そこで終わる。盛り上げない
    P = Piece(15.5, 60 / .72, seed, 'hall', .6, loop=False, tail=3.); strike(P, 0, [(0, 9, 7, 7, [7, 2])], .42, 1.3, inst=('vc_pz',)); P.pad(chd('G5:4 Cm/G:3 G5:8')[0], 1., .2, insts=('va', 'vn'), bass='cb', ranges=[(50, 62), (62, 74)], g=.6)
    ln(P, 'vc', 'D4:2 Eb4:1 A3:1.5 G3:6', 3., .42, g=1.4); reply(P, 11, 74, .34, 1., soft=True); P.m['a'].gain = dict(vc=1.3, perc=1.2); return P, dict(target=-21)

# ==================================================================== 井戸の母
# 人：村の井戸で、十三本目の綱の家が水を汲みに来るのを待つ。綱は十二本しか無い。背負っているのは、空のおぶい紐。
# 八分の十三拍子。滑車が四回まわって（3+3+3+3）、十三個目が空く。前半は、その穴で全部の音が止まる（十二本しか無い綱）。
# 前半（水を汲むもの）：大きく振り回す綱。刻みが上がって下がる＝釣瓶の行き来。後半（人）：同じ綱の上に、子守の歌。最後の二小節だけ、十三個目に小さな鐘が一つ鳴る。来たのかもしれない、と思った所で輪の頭へ戻る。
# 滑車と桶の音は戦いの合図なので、曲では軋みも木の桶も使わない。
HC = 'Am:13 Am/G:13 F:13 E:13 | Am:13 Dm/A:13 Bm7b5/F:13 E:13 | C:13 G/B:13 Dm:13 Am/C:13 | F:13 C/E:13 Dm:13 E7b9:13 | Am:13 Esus4:6 E:7'
HM1 = 'E4:2 F4:1 B3:3 A3:3 E3:3 r:1 G3:2 A3:1 C4:3 B3:3 G3:3 r:1 A3:2 C4:1 F4:3 E4:3 C4:3 r:1 B3:2 C4:1 G#3:3 E3:6 r:1 | E4:2 F4:1 B3:3 A3:3 C4:3 r:1 D4:2 E4:1 F4:3 A4:3 F4:3 r:1 F4:2 E4:1 D4:3 B3:3 F3:3 r:1 G#3:2 A3:1 B3:3 E4:6 r:1 | G4:6 E4:3 C4:3 r:1 D4:6 B3:3 G3:3 r:1 F4:6 D4:3 A3:3 r:1 C4:3 E4:3 A4:6 r:1 | A4:6 G4:3 F4:3 r:1 G4:6 E4:3 C4:3 r:1 F4:3 A4:3 D5:6 r:1 B4:3 F4:3 G#4:3 E4:3 r:1 | E4:2 F4:1 B3:3 A3:6 r:1 A3:6 G#3:6 r:1'
HM2 = 'E5:5 F5:1 B4:3 A4:3 r:1 A4:3 C5:3 E5:3 D5:3 r:1 C5:5 D5:1 A4:6 r:1 B4:6 G#4:6 r:1 | E5:5 F5:1 B4:3 A4:3 r:1 D5:3 F5:3 A5:6 r:1 F5:3 D5:3 B4:6 r:1 E5:6 B4:3 G#4:3 r:1 | G5:5 E5:1 C5:6 r:1 D5:5 E5:1 B4:6 r:1 F5:5 E5:1 D5:3 A4:3 r:1 C5:6 E5:6 r:1 | A5:6 F5:3 C5:3 r:1 G5:6 E5:3 C5:3 r:1 F5:3 E5:3 D5:3 F5:3 r:1 E5:6 G#4:6 r:1 | A4:12 r:1 E5:5 F5:1 B4:6 r:1'
HCT = 'A3:12 r:1 G3:12 r:1 F3:6 A3:6 r:1 E3:12 r:1 | A3:6 C4:6 r:1 A3:6 D4:6 r:1 F3:6 D4:6 r:1 E3:12 r:1 | E4:6 C4:6 r:1 B3:6 D4:6 r:1 A3:6 F3:6 r:1 C4:12 r:1 | F3:6 A3:6 r:1 E3:6 G3:6 r:1 D3:6 A3:6 r:1 G#3:6 D4:6 r:1 | C4:12 r:1 A3:6 G#3:6 r:1'
WHEEL = [0, 2, 3, 4, 5, 4, 5, 4, 3, 2, 1, 2, '-']  # 下りて、上がって、十三個目が空く
WACC = [1, .6, .6, .9, .6, .6, .95, .6, .6, .8, .55, .5, 0]
def haha_p1(seed=61):
    n = 18; P = Piece(13 * n, 216, seed, 'marsh', .42, tail=6.); C, _ = chd(HC); M = mel(HM1)[0]; ph = lambda b: 0 if b < 4 else 1 if b < 8 else 2 if b < 12 else 3 if b < 16 else 4
    for b in range(n):
        at = b * 13; c = cut(C, at, at + 13); i = ph(b); hot = [.7, .76, .8, .88, .7][i]; m = part(M, at, at + 13)
        P.ost('vc_sp', c, WHEEL, 1, at, hot, lo=36, g=.6, acc=WACC); P.ost('vc_pz', c, WHEEL, 1, at, hot, lo=36, g=1.1, acc=WACC); P.ost('zith', c, WHEEL, 1, at, min(1, hot * 1.1), lo=52, g=1.7, acc=WACC, dur=1.); P.ost('psal_pz', c, ['-', 3, '-', 4, '-', 5, '-', 4, '-', 3, '-', 2, '-'], 1, at, hot * .8, lo=64, g=.8, dur=.9); P.ost('cb_sp', c, [0, '-', '-'] * 4 + ['-'], 1, at, hot, lo=28, g=1.2)
        if i in (1, 3): P.ost('va_sp', c, WHEEL[5:0:-1] + WHEEL[5:12] + ['-'], 1, at, hot * .8, lo=55, g=.75, acc=WACC)
        P.drum('taiko', ('X..o..X..o.x.', 'X..o.xX..x.x.')[i in (1, 3)], 1, at, 1, hot, g=1.15); P.drum('frameL', '..o..x..o..x.', 1, at, 1, hot * .8, g=.8, pan=-.3); P.drum('tomL', '......x..xxX.' if b % 4 == 3 else '.....o.....o.', 1, at, 1, hot * .8, g=.8, pan=.3)
        for q, g, o in (('va', .5, 0), ('cl', 1.4, 0), ('recb', 1.25, 12)) + ((('vn', 1.1, 12), ('hn', 1., 0)) if i in (2, 3) else ()): ln(P, q, m, at, hot, o, g=g, len_=.9)
        if i == 3 or b in (3, 7): P.pad(cut(C, at, at + 12), at, .5, insts=('tb2', 'hn'), bass='tu', ranges=[(45, 57), (52, 64)], g=.6, sus=0)
        if b % 4 == 0: P.hit('odrum', at, .5, .5, pan=.2, cut=4.); P.drum('bd', 'X............', 1, at, 1, .8, g=1.)
    P.pad([(b, d - 1 if (b + d) % 13 == 0 else d, *z) for b, d, *z in C], 0, .3, insts=('va_tr', 'vn_tr'), bass=None, ranges=[(52, 64), (60, 72)], g=.45)
    P.m['a'].gain = dict(vc=.95, zith=1.6, psal=1.3, recb=1.5, cb=.8, va=1.1, vn=1.1, cl=1.8, hn=1.2, tb2=2., tu=1.8, fx=1.); return P, dict(target=-17, mud=.4, pres=.8, air=.4)
def haha_p2(seed=62):
    n = 18; P = Piece(13 * n, 216, seed, 'marsh', .62, tail=6.); C, _ = chd(HC); M, CT = mel(HM2)[0], mel(HCT)[0]
    for b in range(n):
        at = b * 13; c = cut(C, at, at + 13); i = 0 if b < 4 else 1 if b < 8 else 2 if b < 12 else 3 if b < 16 else 4; w = [.42, .5, .56, .68, .4][i]; m = part(M, at, at + 13); ct = part(CT, at, at + 13)
        P.ost('harp2', c, WHEEL, 1, at, w, lo=45, g=1., acc=WACC, dur=2.2); P.ost('vc_pz', c, [0, '-', '-', 2, '-', '-', 3, '-', '-', 2, '-', '-', '-'], 1, at, w, lo=36, g=1.); P.ost('cb_pz', c, [0] + ['-'] * 12, 1, at, w + .1, lo=28, g=1.1)
        if i: P.ost('va_sp', c, WHEEL[5:0:-1] + WHEEL[5:12] + ['-'], 1, at, w * .7, lo=52, g=.55, acc=WACC)
        P.drum('frameL', 'x.....o..o...' if i < 3 else 'X..o..x..o.x.', 1, at, 1, w * .9, g=.75, pan=-.2); (P.drum('taiko', 'x..o..x..o.o.', 1, at, 1, .55, g=.75) if i == 3 else 0)
        ln(P, 'rect', m, at, w + .1, g=1.35, len_=.96); ln(P, 'vc', ct, at, w * .9, g=1.); 
        if i in (2, 3): ln(P, 'sv', m, at, w * .9, g=1.25); 
        if i == 3: ln(P, 'vn', m, at, .5, g=.9); ln(P, 'hn', ct, at, .45, g=.7)
        if i == 4: P.M(None).note('chime', P.t(at + 12), 5., 88, .6, 1.5, hum=.2); P.M(None).note('chime', P.t(at + 12), 5., 81, .45, .9, hum=.2)
    P.pad([(b, d - 1 if (b + d) % 13 == 0 else d, *z) for b, d, *z in C], 0, .26, insts=('va', 'va', 'vn'), bass='cb', ranges=[(48, 60), (55, 67), (60, 72)], g=.62, shape=(.6, 1, .5)); P.choir(cut(C, 12 * 13, 16 * 13), 12 * 13, .3, vow='u', parts='SA', n=4, g=.5, breath=.12)
    P.m['a'].gain = dict(rect=1.3, vc=1.05, sv=1.4, vn=1.2, harp=1.15, va=1.05, cb=.75, choirF=1.2, hn=1., chime=1.5); return P, dict(target=-18.5, mud=.35, pres=.7, air=.4, comp=.25)
def haha_x(seed=63):  # 三割：綱が倍の速さで走る。E と A だけ
    P = Piece(39, 216, seed, 'marsh', .45, tail=5.)
    for b in range(3):
        at = b * 13; P.ost('zith', chd('A5:12')[0], [1, 2, 3, 2, 3, 4], .5, at, .6, lo=57, g=.9, acc=list(np.linspace(.5, 1, 24)), dur=1.2); P.drum('frameS', 'xoxxoxxoxxxx', 1, at, 1, .6, g=.7, pan=-.3); P.M(None).note('timp', P.t(at), 2., 45, .65, .9); P.M(None).note('timp', P.t(at + 6), 2., 52, .5, .8)
        for p in (76, 81, 88): P.M(None).note('vn_tr', P.t(at), 12. * P.spb, p, .45, .6, atk=.5, rel=.3, swell=[(0, .4), (.9, 1), (1, .3)])
    return P, dict(target=-22, mud=.5, pres=.5)
def haha_end(seed=64):  # 葬った後：本物の滑車が鳴り、桶が水に着いてから。綱がゆっくり止まり、十三個目が鳴る
    P = Piece(52, 200, seed, 'marsh', .7, loop=False, tail=3.); T_ = np.cumsum([0] + [1 + .055 * i for i in range(12)]); f = [57, 64, 69, 72, 76, 81, 76, 72, 69, 64, 60, 64]
    for i, p in enumerate(f): P.M(None).note('harp2', P.t(T_[i]), 3., p, .42 - .012 * i, 1.1)
    P.M(None).note('chime', P.t(T_[12] + .6), 7., 88, .5, 1.2); P.M(None).note('chime', P.t(T_[12] + .6), 7., 81, .4, .9); e = T_[12] + 4
    ln(P, 'rect', 'E5:5 F5:2 B4:4 A4:14', e, .38, g=1.3); P.pad(chd('Am:7 Esus4:4 A5:16')[0], e, .18, insts=('va', 'vn'), bass='cb', ranges=[(52, 64), (60, 72)], g=.6); P.M(None).note('vc_pz', P.t(e + 11), 3., 45, .4, 1.); P.m['a'].gain = dict(rect=1.2, harp=1.2, chime=1.4); return P, dict(target=-21)

def _w(f, tg): P, t = f(); return P, t['a']
MU = dict(boss_oldrek_p2=oldrek_p2, boss_oldrek_x=oldrek_x, boss_oldrek_end=oldrek_end, mura_chichi_p1=chichi_p1, mura_chichi_p2=chichi_p2, mura_chichi_x=chichi_x, mura_chichi_end=chichi_end, mura_haha_p1=haha_p1, mura_haha_p2=haha_p2, mura_haha_x=haha_x, mura_haha_end=haha_end,
    death=lambda: _w(TK.death, 0), victory=lambda: _w(TK.victory, 0))
if __name__ == '__main__':
    from look import stat; from nushi_roku import MU6; from nushi_tochi import MU7; MU.update(MU6); MU.update(MU7); from shima_uta import MU8; MU.update(MU8); MU['kiki_oldrek_koe'] = lambda: oldrek_p2(voice=True)
    ex = f'{W}/tuika.txt'; add = open(ex).read().split() if os.path.exists(ex) else []; os.remove(ex) if add else 0  # 順番を待つ間に足した物
    for i in add + sys.argv[1:]:
        t0 = time.time(); P, tg = MU[i](); bus = {k: round(20 * np.log10(np.sqrt((x ** 2).mean()) * P.m['a'].gain.get(k, 1) + 1e-9)) for k, x in P.m['a'].bus.items()}; x = P.out(dict(a=tg))['a']; np.save(f'{W}/mus/{i}.npy', x.astype(np.float16)); json.dump(dict(sec=P.m['a'].N / SR if P.loop else len(x) / SR, loop=P.loop, spb=P.spb, beats=P.beats), open(f'{W}/mus/{i}.json', 'w')); print(i, stat(x, P.loop), bus, f'{time.time() - t0:.0f}秒', flush=True)
