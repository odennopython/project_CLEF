"""始まりの島の歌と、鐘のもとの曲。shima_field は輪にしない：浜を歩き出した時に一度だけ歌い、終われば波だけに戻る。
芯：この島では、呼んでも返事が来ない。鐘の動機（5 ♭6 2 1）を独奏チェロが言いかけ、いつも最後の一つ（主音）の手前で止まる。
沖の側からヴィオラが同じ切れ端を半分だけ返して消える。最後に、足りない一音だけが、海の遠くのホルンで着く。歌った人には届かない。鐘の音は入れない（本物の鐘と紛れるため）"""
from nushi_roku import *
import tracks
def shima_field(seed=230):
    P = Piece(54, 60, seed, 'hall', .6, loop=False, rub=.05, phrase=12, tail=6.); D5 = 'D5:20 Bb/D:4 F/C:4 Gm:4 Asus4:2 A:2 D5:18'
    for b, d in ((0, 13), (12, 9)): [P.M(None).note(q, P.t(b), d, p, .22, .8, atk=2.2, rel=2.5, swell=[(0, .3), (.5, 1), (1, .3)]) for q, p in (('cb', 38), ('vc', 45))]  # 空5度の地。弓が静かに入る
    ln(P, 'vc', 'A3:3 Bb3:1 E3:5', 3, .46, g=1.5)                     # 言いかけて、二の音で止まる
    ln(P, 'va', 'A4:3 Bb4:1', 14, .26, g=1., pan=-.75)                # 沖から半分だけ返る
    ln(P, 'vc', 'D4:2 C4:1 Bb3:1 C4:3 A3:1 Bb3:2 A3:1 G3:1 A3:4', 20, .55, g=1.5); P.pad(chd('Bb:4 F/A:4 Gm:4 Asus4:2 A:2')[0], 20, .27, insts=('va', 'va', 'vn'), bass='cb', ranges=[(50, 62), (55, 69), (62, 76)], g=.75)
    P.arp('harp2', chd('Bb:4 F/A:4 Gm:4 Asus4:2 A:2')[0], 1., 20, .3, lo=50, n=5, g=.8, order='wave', skip=.2, dur=3.)
    ln(P, 'vc', 'A3:3 Bb3:1 E3:6', 38, .42, g=1.5); P.pad(chd('Dm:3 Gm6/D:7')[0], 38, .16, insts=('va_tr', 'vn_tr'), bass=None, ranges=[(55, 67), (64, 76)], g=.5)
    nt(P, 'hn', 46, 7, 50, .34, 1.3, pan=-.6, atk=.6, rel=2.5); nt(P, 'cb', 46, 6, 38, .2, .8, atk=1.5, rel=2.5)
    P.m['a'].gain = dict(vc=1.15, hn=1.6, va=1.2, harp=1.4, harp2=1.4); return P, dict(target=-20)
MU8 = dict(shima_field=shima_field, rest=lambda: (lambda P, k: (P, k['a']))(*tracks.rest()))
