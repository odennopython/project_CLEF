"""霜鳴きの嶺の場面。凍った土地で、登り続けた者・待ち続けた者・温まろうとした者の跡。居る者は全て敵。
手を動かす事を場面ごとに変える：登る／飛ぶ／見分ける／誘う／落とす／背から行く／群れをさばく"""
from fill import Fail
import yama_kyo as Y, math
from yama_kyo import scene, fixjob, fire, pole, grp, land, above, spill, flat
PI=math.pi; Y.kyo(); SN=[.62,.66,.70]
def rime(S,n,r0,r1):   # 足もとの氷と雪だまり
    for k in range(n): a,r=S.R(0,6.28),S.R(r0,r1); S.put(['ice_spire','greyrock_2','ice_spire','greyrock_5'][k%4],math.sin(a)*r,math.cos(a)*r,a=S.R(0,6.28),s=S.R(.10,.22) if k%2==0 else S.R(.8,1.2),sink=.15)
@scene('凍った行列', r=17, slope=(0,22), h=(12,560), road=(3,90), weight=1.3,
       lure='斜面を登る人の列と、先頭の灯', story='夜のうちに頂へ着くはずだった。先頭が止まり、後ろは止まった理由を知らないまま凍った', do='立ったまま凍った列から、息をしている者を見分ける', gain='先頭の持つ頂の鍵束')
def gyoretsu(S):
    S.face(S.up); n=6; live=[(1,4),(2,5),(0,3)][S.i%3]
    for k in range(n):
        u,v=S.R(-.3,.3)+math.sin(k*.8)*.7,-6+k*2.3
        if k in live: S.foe(S.turn(['mourner','spear','icehusk']),u,v,a=0,role='凍った列に混じって立つ。横を過ぎると動く')
        else: S.put(['saltman_a','saltman_b','saltman_a','saltman_c'][k%4],u,v,a=S.R(-.15,.15),s=S.R(.95,1.08),must=k==4)
    S.put('lantern_post',.8,8.2,a=.4,must=1); S.light(.8,8.2,3.1,r=13); S.foe(S.turn(['ringer','monk','ringer']),0,9.4,a=PI,role='先頭。振り返ったまま、列が動くのを待っている'); S.put('banner',-1.6,8.6); S.put('pack',1.3,-2.6); S.put('shoe_one',-.9,-8); S.put('shoe_one',.3,-9.4); rime(S,4,4,8)
    S.gift(-.9,10.4,[('先頭の控え','「止まるな、と言われた。止まれ、とも言われた。二つは同じ声だった」'),('列の結び綱','腰から腰へ綱が渡る。六人目の先は、切れている'),('凍った蝋燭','火の形のまま凍っている')],('先頭の荷','列の供え銀','登りの銭'),250)
@scene('山に乗り上げた舟', r=15, slope=(0,24), h=(40,560), weight=.9,
       lure='雪の斜面に突き出た舟の舳先と、煙', story='ここまで海が来た年がある。舟の者は水が引くのを待ち、水は二度と来なかった', do='舟の腹に住む者を、口から入って斬る', gain='船箪笥')
def fune(S):
    S.face(S.down); S.shelf(6.5); S.put(S.turn(['hull_side','boat_half','hulk']),0,0,a=S.R(-.2,.2)+(PI/2 if S.i%3==2 else 0),s=S.turn([1.,2.1,1.]),must=1,tol=2.2); S.put('ice_wall',-6.2,-4.4,a=.5,s=.5); S.put('mast_fallen',5.2,1.2,a=S.R(-.4,.4),s=.8); S.put('oar_broken',2.2,3.4); S.put('net_heap',-2.6,3); fire(S,1.6,2.2,h=16); S.put('fish_rack',-3.6,1.2); S.put('tansu',1.2,-2.2)
    grp(S,S.turn(['眠る群れ','漁る者たち','見張り']),1.4,2.4,PI,n=4); S.foe(S.turn(['holeseal','ama','diver']),-1.6,-1.4,role='舟の腹で寝起きする')
    S.gift(.4,-2.8,[('舟板の刻み','水の深さが日ごとに彫られ、最後の三行は「無し」'),('舟の名札','「帰り舟」')],('船箪笥の銀','舟主の銭','干し魚の下の袋'),270)
@scene('橇の列の最期', r=15, slope=(0,18), h=(8,560),
       lure='雪に倒れた橇の旗と、上を回る鳥', story='犬を食べるか、橇を捨てるか。決められなかった夜に、犬の方が決めた', do='群れで回る獣をさばく', gain='先の橇の薬箱')
def sori(S):
    S.face(S.next); big='ho_zori' in S.W.size and flat(S,.4,-1,4.); P=[(-.6,-7.4),(.4,-1),(1.6,6.2)] if big else [(-.6,-6),(.4,-1),(1.6,4.6)]
    for k,(u,v) in enumerate(P): S.put(*(('ho_zori',u,v) if k==1 and big else ('sledge',u,v)),a=S.R(-.3,.3)+k*.2,rz=0 if k==1 and big else [0,.3,-.9][k],s=1. if k==1 and big else 1.1,must=k==1)
    S.put('banner',-1.8,-5.4,rz=.35); S.life('flag',-1.8,-5.4,y=4,w=2,h=1,c=[.32,.36,.42]); S.put('chain_line',1.8,7.6,a=.3); S.put('chain_line',2.8,10.6,a=.5); S.put('bones',2.6,8.8); S.put('bones',-2.2,1.6,s=.8); S.put('sack_stack',2.4,.2); S.put('crates',-2.4,-3); S.put('moufu',.9,2); S.life('crow',1,2,n=5,fly=1,R=9,up=12)
    grp(S,'獣の追い',1,3,0); grp(S,'獣と亡骸',-1.4,.4,0,n=1)
    S.gift(1.2,6,[('橇の手綱','手の形に握り癖。引く側ではなく、引かれる側の革が擦れている'),('犬の名札','九つの名。八つに線')],('橇の荷銭','毛皮の下の銀','先の橇の箱'),240)
@scene('氷柱の輪と鐘', r=14, slope=(0,14), h=(18,540), weight=.9,
       lure='輪に立つ氷の柱と、低い鐘の音の主の灯', story='鐘を鳴らせば氷が伸びる。鐘番は、誰も中へ入れないために鳴らし続けた', do='鐘に触れずに鐘番へ近づく', gain='輪の中の供え')
def hashira(S):
    S.face(S.next); S.shelf(7); R=S.ring(6,6.4,j=.08)
    for k,(u,v) in enumerate(R):
        if k==1: continue
        S.put('ice_spire',u,v,a=S.R(0,6),s=S.R(.34,.55),rx=S.R(-.08,.08),rz=S.R(-.08,.08),must=k==3)
    S.put('bell_gate',0,.4,s=1.5,must=1); S.mech('chime',0,.4,r=1.8); S.foe('ringer',0,-1.2,a=0,role='鐘しか見ていない。撞くたび、周りの耳がこちらへ向く'); S.put('lantern_ground',.9,-.6); S.light(.9,-.6,.7,r=9,c=(.55,.75,1.))
    [S.foe(S.turn(['icehusk','frostflea','iciclebat']),u*1.35,v*1.35,role='氷の柱の外で、鐘の音に起きる') for u,v in(R[0],R[4])]; S.put('offering_grave',-.8,1.6); S.put('candles',.6,1.7)
    S.gift(-1.6,-.4,[('鐘番の手袋','指の先だけ、撞木の形に固まっている'),('鐘の内の字','「鳴らすのをやめたら、起きる」。何が、とは書かれていない')],('輪の供え','鐘の寄進','氷の中の銭'),260)
@scene('何もかも燃やした火', r=13, slope=(0,18), h=(15,560), weight=1.1,
       lure='夜にも見える大きな焚き火', story='寒さに、椅子を、戸を、寝床を燃やした。最後に燃やす物を、誰も口にしない', do='火を囲む者たちの背を一人ずつ', gain='燃え残りの長櫃')
def moyashi(S):
    S.face(S.wind+PI); S.shelf(6); fire(S,0,0,h=24,big=1)
    for m,u,v,a in(('chair_broken',1.6,.9,1.2),('cradle',-1.5,.8,.4),('table',-1.2,-1.6,2),('shutter_fallen',1.9,-1.2,.7),('door_leaf',2.8,.6,1.4),('bed',3.4,2.6,.3),('woodpile',-3.6,2.4,.8)): S.put(m,u,v,a=a+S.R(-.3,.3),rx=1.35 if m=='door_leaf' else 0,y=.5 if m=='door_leaf' else None)
    grp(S,'眠る群れ',0,0,S.R(-2,2)); S.put('saltman_c',2.2,-2.8,a=-.6); S.put('saltman_b',-2.9,-.6,a=1.7); S.put('kutsu_small',.8,2.2); S.put('barrels',4.6,-2)
    S.gift(-2.6,3.6,[('焦げた帳面','燃やした物が順に書いてある。椅子、戸、寝床、名札。次の行は空いている'),('揺り籠の脚','片方だけ焦げている。誰かが、火から引き出した')],('燃え残りの銀','長櫃の底','灰の中の輪'),250)
@scene('氷を割る者たち', r=15, slope=(0,20), h=(10,540),
       lure='立ち上がる氷の壁と、その根もとの松明の煙', story='壁の奥に、立ったままの人が一人見える。皆、自分の家の者だと言って割っている', do='割る音に紛れて背から近づく', gain='氷の中の持ち物')
def kooriwari(S):
    S.face(S.up); S.shelf(6); S.put('ice_wall',0,4.4,a=PI+S.R(-.1,.1),s=S.R(.62,.8),must=1,tol=2.5); S.put('saltman_a',.6,2.9,a=PI); S.put('torch',-3.4,1.6); S.light(-3.4,1.6,2.3,r=13); S.life('smoke',-3.4,1.6,y=2.3,h=15); S.put('ladder_lean',2.8,2.4,a=PI); S.put('tools_dig',-1.8,.4); S.put('sledge',3.6,-1.6,a=.8); S.put('ice_spire',-2.2,2.6,s=.14,rx=1.3); S.put('ice_spire',1.8,1.4,s=.12,rx=1.2)
    grp(S,'割る者たち',-.4,1.4,0); S.gift(4,1,[('割り手の言い分','五人が五つの名を書き、五つとも違う'),('氷の中の手','こちらへ伸びているのではない。向こうを指している')],('氷の中の財布','割り手の賃','凍った指輪'),250)
@scene('雪に呑まれた幕舎', r=14, slope=(4,30), h=(20,560),
       lure='斜面から半分だけ出た幕舎と、ちぎれてはためく布', story='上で誰かが叫んだ。叫ぶなと教わった、その夜だった', do='幕の中の者と、上から来る獣に挟まれる前に動く', gain='埋まった隊の銭箱')
def makusha(S):
    S.face(S.down); S.ledge(0,0,4.2); S.put('tent',0,-.4,a=S.R(-.2,.2),rz=S.R(.16,.3),rx=-.12,sink=.7,must=1,tol=2); S.put('tent',5.2,-3.4,a=.7,rz=-.5,sink=1.3,tol=3); S.life('flag',1.8,.6,y=2.8,w=2.2,h=1.2,c=SN); S.put('crates',-3,1.4,rz=.3,sink=.3); S.put('barrels',2.6,2.6,rx=.3,sink=.3); S.put('helm_spear',-1.6,3); S.put('boulder_d',-4.6,-2,s=1.2); S.put('boulder_e',3.6,-5.6); rime(S,3,3,7)
    S.foe(S.turn(['icehusk','spear','mourner']),.2,1.6,a=0,role='幕の口から這い出る'); grp(S,'獣の追い',0,5,0,n=2); S.foe(S.turn(['axe','elite']),-2.8,-3.4,a=0,role='埋まった仲間を掘る手つきで、雪を掻く')
    S.gift(.9,-1.6,[('合図の決まり','「声は出すな。笛も。落とした物は拾うな」'),('半分の日誌','雪の重さで綴じが切れ、後ろ半分が無い')],('隊の銭箱','幕の下の銀','雪に埋もれた袋'),250)
@scene('狼の餌場', r=14, slope=(0,18), h=(6,560),
       lure='雪に立つ大きな肋骨と、鳥の輪', story='獲物を見つけたのは人だが、食べ終えたのは人ではない', do='群れを一頭ずつ剥がす', gain='骨の下の猟師の荷')
def esaba(S):
    S.face(S.next); S.put('whale_rib',0,0,a=S.R(0,6),s=S.R(.42,.55),must=1,tol=2); S.put('bones',1.4,1.2); S.put('bone_beast',-2,-.6); S.put('bones',-.6,3.2,s=.8); S.put('cage_bird',3.6,-2.4); S.mech('snare',2.8,3.4,r=1.1); S.mech('snare',-3.4,3,r=1.1); S.life('crow',0,0,n=7,fly=1,R=10,up=11)
    grp(S,'獣の追い',0,0,0); grp(S,'獣と亡骸',-1.2,.8,2.2,n=1); S.put('arrows_ground',2.2,-1.2); S.put('kago',-3.2,1.8)
    S.gift(.2,-2.2,[('猟師の罠帳','「一つは獣に。一つは、後を付けて来る者に」'),('歯形の付いた柄','歯形は、獣の物ではない')],('猟師の荷','毛皮の代','骨の下の銭'),230)
@scene('杖の塚', r=13, slope=(0,26), h=(30,560), relief=(12,400), weight=.9,
       lure='無数の杖と、そこに結ばれた布のはためき', story='ここから先は、杖の要らない者だけが行けると言われた。置いた者は皆、下りて来なかった', do='一本ずつの間を縫って戦う', gain='杖の根もとの奉納')
def tsue(S):
    S.face(S.up); S.shelf(5)
    for k in range(15): a,r=S.R(0,6.28),1.2+k*.27; S.put(['tsue','helm_spear','tsue','stick'][k%4],math.sin(a)*r,math.cos(a)*r,a=S.R(0,6),s=S.R(1.,1.4),rx=S.R(-.2,.2),rz=S.R(-.2,.2))
    big='hata_bashira' in S.W.size and flat(S,0,0,7.5); S.put('hata_bashira' if big else 'cairn',0,0,s=1. if big else 1.25,must=1); S.life('flag',.2,0,y=3.6,w=2.4,h=.9,c=[.58,.50,.40]); S.life('flag',-1.4,1.2,y=2.2,w=1.5,h=.6,c=[.40,.18,.14]); grp(S,'一人の強い者',1.8,4.4,PI/2); S.foe(S.turn(['mourner','monk']),-2.4,-1,a=1.2,role='杖を一本ずつ数え、数え直す')
    S.gift(.9,-.8,[('杖の札','「膝が治りました」。札は新しく、杖は古い'),('折れた杖','中が空で、丸めた文が一枚。「行くな」')],('杖塚の奉納','古い銀の石突き','布に包んだ銭'),240)
@scene('吹雪の灯の番', r=18, slope=(0,20), h=(20,560), road=(3,60),
       lure='斜面を渡る灯の列。一つだけ動いている', story='灯を絶やすなと言われた番が、灯を持って歩き出した。帰る者のための灯を、探す者のために', do='動く灯の後ろから', gain='油小屋の貯え')
def akari(S):
    S.face(S.road)
    for k in range(4): v=-8+k*5.2; u=math.sin(k*1.1)*1.6; S.put('lantern_post',u,v,a=S.R(-.4,.4),must=k==2); (k!=S.i%4) and S.light(u,v,3.1,r=11)
    grp(S,'列',2.2,0,0,n=3); S.put('oil_jar',-2.4,3.4); S.put('oil_jar',-2.9,2.8); S.put('barrels',-3.8,4.6); S.put('rubble_wall',-4.6,3,a=PI/2); S.foe(S.turn(['icehusk','iciclebat','mourner']),-3,-4,role='消えた灯の下に居る')
    S.gift(-3.4,1.8,[('灯番の決まり','「消えた灯は、消えたままにせよ。点けた者が代わりに立つ」'),('芯切りの鋏','刃に、髪が一本')],('油代','灯番の給金','油壺の底の銭'),230)
@scene('凍った滝', r=13, slope=(30,60), h=(15,520), weight=1.2,
       lure='崖に下がる、家ほどの氷', story='水を汲みに来た者が、落ちてくる水ごと凍った。汲み桶は、まだ手にある', do='氷の横の岩を登り、上の棚の見張りを斬る', gain='滝の口の沈み物')
def taki(S):
    S.face(S.down); S.need(S.H(0,-9)-S.H(0,0)>7.5,'後ろに崖が無い'); S.shelf(5); S.put('ice_wall',0,-4.2,a=S.R(-.1,.1),s=.9,must=1,tol=6); S.put('ice_spire',2.8,-2.6,s=.4,rx=.1); S.put('ice_spire',-3,-2.4,s=.33); S.put('saltman_b',.8,-.8,a=PI); S.put('oke_te',1.3,-.3); S.put('oke',-.8,.4); S.put('ladder_fallen',2.6,2,a=.5); q=above(S,7,20)
    S.foe(S.turn(['icehusk','frostwolf','holeseal']),-1.6,1.6,role='氷の裏から出る'); S.foe(S.turn(['icehusk','frostwolf','holeseal']),2.2,.8,role='氷の裏から出る'); S.life('steam',0,-1.4,h=5,s=1.4); S.light(0,-2,1.6,r=9,c=(.5,.75,1.))
    if q: u,v,dh=q; S.foe('spear',u,v,a=0,role='棚の上から石を落とす',perch=1); S.item('echo','滝の口の沈み物',u+1.2,v,430); S.put('cairn',u-1.2,v,s=.8); S.life('flag',u-1.2,v,y=2.8,w=1.7,h=.8,c=SN)
    else: S.life('smoke',2.6,2,h=10,s=.6)
    S.gift(-2.4,2.6,[('凍った桶','水の中に、覗き込む顔の形'),('水汲みの札','「一日二度。凍る前に一度、凍ってから一度」')],('滝つぼの銭','氷に閉じた輪','水汲みの賃'),230)
@scene('最後の円陣', r=15, slope=(0,14), h=(12,540),
       lure='外へ向いた杭の輪と、真ん中の旗', story='囲まれたと思い、円になった。朝、雪の上に足跡は一つも無かった', do='杭の切れ目から入り、旗の下の一人と戦う', gain='旗手の持ち物')
def enjin(S):
    S.face(S.next); S.shelf(7); gap=S.i%6
    for k in range(6):
        a=k*PI/3
        if k!=gap: S.put('barricade',math.sin(a)*5.6,math.cos(a)*5.6,a=a,s=S.R(.9,1.05),must=k==(gap+3)%6)
    S.put('banner',0,0,must=1); S.life('flag',0,0,y=5,w=2.6,h=1.3,c=[.42,.12,.10]); S.foe(S.turn(['elite','knight','elite']),.6,1.4,a=gap*PI/3,role='旗の下。円を崩した者を待つ')
    for k in range(5): a=k*1.26+.4; S.put(['bones','shield_broken','helm_spear','bones','arrows_ground'][k],math.sin(a)*3.4,math.cos(a)*3.4,a=a)
    S.foe(S.turn(['spear','icehusk','archer']),-2.4,-1.6,a=PI+gap*PI/3,role='円の内から外を向いたまま'); S.foe(S.turn(['icehusk','spear']),2.2,-2,a=2+gap*PI/3,role='円の内から外を向いたまま')
    S.gift(-.8,-.8,[('隊長の問い','「誰が、最初に敵を見た」。答えの欄に、全員の名'),('外向きの足跡','円の外には一つも無い。内には、一人ぶん多い')],('旗手の銀','隊の給金箱','兜の裏の銭'),270)
@scene('落ちた鐘を引く者', r=16, slope=(8,28), h=(16,520),
       lure='斜面の途中に止まった、鐘を載せた荷車と灯', story='頂の鐘楼へ、割れた鐘を引き上げている。割れたのは、一度落としたから。二度目も、同じ坂で', do='綱を切って荷車ごと落とし、下の者を巻き込む', gain='鐘の内の納め物')
def kanehiki(S):
    S.face(S.down); S.ledge(0,0,3.4); S.put('cart',0,-.6,a=PI+S.R(-.1,.1),must=1,tol=1.6); S.put('bell_split',0,-2.6,a=1.2,s=1.1); S.put('mooring_post',.4,-5,s=1.4); S.put('rope_line',.2,-3.4,a=0); S.put('torch',2,-1); S.light(2,-1,2.2,r=11); S.life('smoke',2,-1,y=2.2,h=12)
    P=[(0,.8),(S.R(-.5,.5),5),(S.R(-1,1),10),(S.R(-1.4,1.4),15)]; S.pour('cart',P,(.6,-4.6)) if S.H(0,.8)-S.H(P[3][0],15)>3 else None
    [S.foe('spear' if k else 'axe',u,v,a=PI,role='坂の下で綱を引く。荷車を背にしない') for k,(u,v) in enumerate([(1.,7.4),(-1.,8.8),(.4,10.4)])]; S.foe(S.turn(['ringer','elite']),-1.8,-2.2,a=0,role='後ろから押す者。綱を守る')
    S.gift(-1.4,-3.6,[('寄進の帳','鐘の代は二度払われている'),('引き唄','「落ちるぞ」の所だけ、誰も歌っていない')],('鐘の納め物','綱引きの賃','寄進の銀'),250)
@scene('糸の渡る谷', r=15, slope=(0,24), h=(14,540), steep=(.06,1), weight=.8,
       lure='氷の柱の間に光る糸と、提げられた灯', story='編んだ者は、来る人を温めるつもりだった。掛かった者は皆、確かに凍えていない', do='糸を避けて回り込む', gain='繭の中身')
def ito(S):
    S.face(S.next); [S.put('ice_spire',u,v,a=S.R(0,6),s=S.R(.45,.6),must=k<1) for k,(u,v) in enumerate([(-3.6,0),(3.4,.8),(.6,6.4),(-5.4,5.4)])]; S.put('thread_loom_web',0,.4,s=1.3); S.put('thread_loom_web',2.2,3.8,a=1.1,s=1.1); S.put('lantern_string',-1.6,3,a=.3); S.light(-1.6,3,2.4,r=10); S.life('flag',.6,6.4,y=5,w=1.6,h=.5,c=[.75,.75,.78])
    S.foe('rimeweaver',.4,4.4,a=PI,role='糸の揺れで近づく者を知る'); [S.put('moufu_2',u,v,a=S.R(0,6),s=1.3) for u,v in((-2.2,5.2),(2.6,6))]; S.foe(S.turn(['icehusk','frostflea']),-2.8,-2.4,role='糸の手前で待つ')
    S.gift(-2.4,4.2,[('繭の中の文','「暖かい。もう少しだけ、ここにいる」'),('編み針','骨。人の、指の骨')],('繭の銀','編み手の糸巻き','旅人の財布'),280)
@scene('頂の問い', r=12, slope=(0,24), h=(70,600), relief=(30,500), weight=1.4,
       lure='頂に一つだけ立つ人影と、その旗', story='登り切った者は皆ここで振り返り、来た道の遠さを見て、座った', do='頂を守る一人と戦い、旗の先から飛ぶ', gain='頂の者の最後の持ち物')
def toi(S):
    S.face(S.down); S.need(S.W.H(S.x,S.z)>=max(S.H(u,v) for u,v in((22,0),(-22,0),(0,22),(0,-22)))-1,'頂ではない'); S.shelf(4.5); pole(S,0,-2.4,h=5.4,w=3,hh=1.4,c=(.62,.60,.56)); S.put(S.turn(['throne','statue','bell_gate','giant_anchor']),0,-.6,a=0,s=S.turn([1.,1.1,1.9,.55]),must=1,tol=2)
    for k in range(4): a=2.2+k*.65; S.put('saltman_c' if k%2 else 'saltman_b',math.sin(a)*3.2,math.cos(a)*3.2,a=S.R(-.2,.2))
    S.foe(S.turn(['knight','elite','headsman']),0,2,a=0,role='頂に一人。来た道だけを見ている'); S.put('cairn',2.6,1.6,s=.8)
    S.gift(.9,-1.6,[('頂の石の文','「ここから見えた物を、一つだけ下へ持ち帰れ」'),('座った者の手紙','「登るうちに、会いたい人が下にいると分かった」'),('来た道の図','道は一本。帰りの矢印は、どこにも無い')],('頂の銀','登り切った者の銭','座った者の指輪'),420)
@scene('雪に埋まった合掌の小屋', r=15, slope=(0,16), h=(14,560), weight=1.1,
       lure='雪から突き出た三角の屋根と、破れ目からの灯', story='屋根が地に届くまで雪が積もった。中の者は戸を掘るのをやめ、寝棚を一段ずつ燃やした', do='外の者を片付けてから、狭い戸口へ一人で入る', gain='燃やさなかった最後の棚の物')
def gassho(S):
    S.face(S.next); S.shelf(6.5); S.need('yuki_goya' in S.W.size); S.put('yuki_goya',0,-.6,a=S.R(-.15,.15),must=1,tol=1.4); S.light(0,-1.4,1.3,r=9); S.life('smoke',.6,-1,y=4.8,h=16,s=.8); S.foe(S.turn(['icehusk','mourner','spear']),0,-1.2,a=0,y=.05,role='寝棚から起き上がる。戸口の光しか見ていない')
    S.put('woodpile',4.6,-.8,a=PI/2); S.put('sledge',-4.4,2.2,a=.5); S.put('tools_dig',2.2,4.2); S.put('kutsu_small',-.9,4.); S.put('shutter_fallen',3.,2.8); rime(S,3,5,8); S.foe(S.turn(['axe','elite','axe']),-1.8,5.2,a=PI,role='戸口の雪を、内へ掻き戻している'); grp(S,'獣と亡骸',4.2,4.6,PI,n=2)
    S.gift(0,-2.6,[('寝棚の札','上の段から順に、名を削って燃やしてある。一番下の段だけ、名が無い'),('灰の中の櫛','歯が一本おきに折れている。数を数えるのに使ったらしい')],('下の棚の銭','灰の下の銀','床板の下の袋'),270,y=.05)
@scene('燻る番小屋', r=13, slope=(0,20), h=(10,500), weight=1.,
       lure='小屋の煙出しから上がる太い煙', story='肉を燻していた。冬の終わりに、燻す物が獣ではなくなった', do='戸から入るか、裏の板の隙間から見るか', gain='吊られた鉤の先')
def kunsei(S):
    S.face(S.down); S.shelf(6); q=S.R(-.2,.2); S.put('smokehut',0,-.6,a=q,must=1,tol=1.4); S.life('smoke',0,-.6,y=3.2,h=20,s=1.4); S.put('woodpile',-3.2,-.4,a=PI/2); S.put('chopping_block',2.6,2.2); S.put('fish_rack',-2.6,3); S.put('barrels',3,-1.4); S.put('scythe_hooks',-.95*math.cos(q)-1.42*math.sin(q),-.6-.95*math.sin(q)+1.42*math.cos(q),a=q,y=0); S.put('bones',3.8,1.2,s=.7); S.put('fence_drift',.4,5.6,a=S.R(-.2,.2)); S.light(0,.8,1.4,r=9)
    grp(S,'割る者たち',2.4,3.2,-.6,n=2); S.foe(S.turn(['icehusk','axe']),-1.4,2.4,a=PI,role='戸口で中を見ている')
    S.gift(-.8,-3.2,[('燻し番の帳','日ごとの数。雪の深い月から、「頭」が「人」に変わる'),('塩の配り札','四家ぶん。三家は受け取っていない')],('燻し番の銭','塩の代','鉤に掛かった袋'),240)
# 良い武具は、頂・賭けの崖・強い者の足もとに（docs/30）
ARM={'雪に埋まった合掌の小屋':['shimotsuki','senkan'],'狼煙の継ぎ所':['houkou','kudaritsuki'],'頂の問い':['ikkaku','tsuraranari','funakugi','hyoumon','ookaji','hyouikari'],'最後の円陣':['hoshimi','funakaze','kooribune','funaguchi'],'杖の塚':['kooritsue','tachi_machi','hoshi_no_michi'],'頂の巣':['futago','hoshi_no_kakera','kaze_no_ko'],'凍った滝':['tsuraranari','koorigusari','kooritsuita_namida'],'登り切れなかった者':['hashigo','tsuna','hyousou'],'風の印と降り口':['kaze_yomi','oikaze'],'風穴の番':['sorigane','hayanomi'],'石落としの台':['togewani','hyouono'],'山城の切れ端':['hansen','hyouretsu','yukimi'],'山に乗り上げた舟':['funakugi','ookai','hyoukaitsuchi'],'糸の渡る谷':['usurai','koori_no_me'],'氷柱の輪と鐘':['korigane','nagai_yoru'],'断崖の書庫':['shimobi','yukidoke'],'岩陰の隠れ家':['kamisori','koori_kugi']}
