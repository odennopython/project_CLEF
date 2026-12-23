"""小さな拠点。読む物に頼らず、体の動かし方が一つずつ違うものだけを置く"""
from lib import *
SUN=(-math.sin(PI/4),math.cos(PI/4))      # 影の向き（太陽は北東45度・高さ22度で固定）
def soldier(s,x,z,a,k=.35): s.put('statue',x,z,a,k,sink=.05)
def tracks(s):                              # 荷と石、どちらの列を信じるか
    s.pad(0,0,.5,r=10,e=8);s.pad(-14,17,-1.75,r=7,e=9)
    s.put('cart',-3,2,-.7,rx=.12);[s.put('crates' if i%2 else 'bones',-5-i*2.4,5+i*3.1,i*1.3,.8-.07*i,sink=.1+.09*i,rz=.1*i) for i in range(5)]
    for i in range(6): s.put('cairn',3+i*3.2,3.5+i*2.2,i,.55+.03*(i%3))
    s.item('drown',-7.4,8.4,'echo',value=130)
def saltmen(s):                             # 像の列に一体だけ生きた者
    s.pad(0,0,3.6,r=11,e=9)
    for i in range(9): soldier(s,-7.2+i*1.8,(-1)**i*.35,PI/2+s.R.uniform(-.08,.08),.33+.012*(i*7%4)) if i!=5 else None
    s.put('banner',-9,-1,PI/2,.8);s.put('barricade',9.6,.6,PI/2);s.foe('spear',1.8,-.2,PI/2,'像の列の六番目。息だけが白い')
    s.item('helm',9.2,-2.6,'lore','塩の籠手','指を開かせると、まだ動く。')
def shadow(s):                              # 固定した太陽の影の先を掘る
    s.pad(0,0,.9,r=8,e=8);s.put('giant_anchor',0,0,PI/4,1.,sink=.6);u=26.5;s.pad(SUN[0]*u,SUN[1]*u,.9,r=3,e=5)
    for k in(.35,.7): s.put('cairn',SUN[0]*u*k+1.6,SUN[1]*u*k+1.6,0,.34+k*.2)
    s.put('bones',SUN[0]*u+1.2,SUN[1]*u+.6,.4,.7);s.item('tip',round(SUN[0]*u,1),round(SUN[1]*u,1),'charm','影の先の留め金','ここだけ、いつも冷たい。',stat='st')
def netcourt(s):                            # 透ける網の奥の影
    s.pad(0,0,.7,r=11,e=8)
    for x,z,a in((-3.2,-7,PI/2),(-3.5,-1.8,PI/2+.1),(3.1,-5,PI/2-.1),(3.3,.6,PI/2),(-3.1,3.6,PI/2-.05)): s.put('net_rack',x,z,a)
    soldier(s,5.6,-4,-PI/2);soldier(s,-5.8,2.4,PI/2);s.put('boat',0,9,.2,.9,rz=.2);s.foe('spear',5.8,1.2,-PI/2,'網の外側に立つ三つ目の影',tide='low');s.item('catch',.4,6.6,'lore','網の重り','人の歯の形に鋳てある。')
def customs(s):                             # 船底に潜る
    s.pad(0,2,.3,r=13,e=9);s.pad(2.1,3.1,2.,r=2,e=2.5);s.put('ship_broken',0,0,.6,.82,y=.04);s.put('wallb',0,0,0,.01) if False else None
    for x,z,a,k in((9,4,.2,1.),(10.4,.6,1.2,.8),(6,11,.5,.9),(-8,8,.7,.8)): s.put('crates',x,z,a,k)
    s.put('coffin',8.4,8.4,1.);s.put('banner',11.6,6.4,.5);s.put('barricade',-7.6,-8.6,.7);X,Z=w2(0,0,.6,0,3.2);s.foe('axe',round(X,1),round(Z,1),.6+PI,'船底の奥。入り口の光を見ている',tide='low');X,Z=w2(0,0,.6,.5,4.2);s.item('hold',round(X,1),round(Z,1),'weapon','押収された短刀','柄に、まだ札の穴がある。')
def mudpick(s):                             # 色で浅い所を選ぶ
    s.pad(0,0,-1.55,r=11,e=6)
    for i in range(7): s.pad(-13+i*4.2,3.4*math.sin(i*1.35),-.25,r=1.5,e=2.6);s.put('rock3',-13+i*4.2+.9,3.4*math.sin(i*1.35)+1.1,i,.42)
    s.put('cart',2.6,-5.6,.7,rx=.5,sink=.5);s.put('bones',-5,6,0,.8);s.put('crates',4.6,5.2,.4,.7,rz=.35,sink=.4);s.foe('diver',-1,-6.4,.6,'深い泥の底','sleep','low');s.item('mid',12.6,-1,'flask','泥の中の瓶','首だけが出ていた。')
def spine(s):                               # 満ち潮にだけ値打ちの出る細い背
    for i in range(18): t=i/17;s.pad(18*t+9*math.sin(i*.9),6+192*t,2.75,r=2.4,e=6)
    for i in(0,4,8,12,16): t=i/17;s.put('cairn',18*t+9*math.sin(i*.9)+1.3,6+192*t-.6,i,.42+.05*(i%3))
    s.put('stub',-2,1,0,.7,sink=.4);s.put('boat',13,60,1.2,.8,rz=.3,sink=.1);s.item('end',12,120,'charm','背骨のかけら','塩に見えて、骨。',stat='hp')
def lane(s):                                # 遮る物から次の物へ
    s.pad(2,0,.8,rect=(26,8),e=8);s.pad(30,0,2.9,r=5,e=6)
    for x,z,m,k in((-20,1.6,'crates',1.1),(-11,-2.2,'boat',1.),(-2,2.4,'crates',1.2),(7,-1.8,'rock1',1.2),(16,1.8,'crates',1.1)): s.put(m,x,z,1.5 if m=='boat' else s.R.uniform(0,6),k,**({'rz':1.1,'sink':-.4} if m=='boat' else {}))
    s.put('barricade',26.4,-2.6,PI/2);s.put('banner',32,3,-PI/2);s.foe('archer',30,0,-PI/2,'まっすぐな原を一人で見張る射手');s.item('bow',32.4,-1.6,'lore','射手の敷物','座った跡が、一人ぶん。')
def doorback(s):                            # 裏へ回れば背中
    s.pad(0,0,3.6,r=9,e=8);s.put('door',0,0,.5);X,Z=w2(0,0,.5,-3.9,0);s.put('stub',X,Z,0,.8,sink=.5);X,Z=w2(0,0,.5,3.8,.2);s.put('stub',X,Z,1,.65,sink=.4);X,Z=w2(0,0,.5,.3,-2.6);s.foe('axe',round(X,1),round(Z,1),.5,'戸が開くのを待ち構え、戸だけを見ている')
    X,Z=w2(0,0,.5,-1.2,-3.6);s.item('latch',round(X,1),round(Z,1),'lore','外れた閂','折れてはいない。外してある。')
def dogwatch(s):                            # 起こさずに取るか、倒すか、去るか
    s.pad(0,0,4.6,r=8,e=9);s.put('grave',0,0,PI,1.1);s.put('bones',-1.4,-2.2,.3,.6);s.put('cairn',1.6,.6,0,.55);s.put('rock2',-4.4,2.4,.6);s.put('rock1',4.4,3.4,0);s.put('tree',5.4,-3,0,.7);s.foe('hound',.2,-1.5,PI,'墓の前で丸まって眠る','sleep')
    s.item('leash',.5,4.9,'charm','擦り切れた引き綱','墓の側の端だけ、結び目が残る。',stat='st')
def banners(s):                             # 一本だけ違う向き
    s.pad(0,0,3.6,r=10,e=8)
    for i in range(9): s.put('banner',-7+(i%3)*5.2+s.R.uniform(-.5,.5),-6+(i//3)*5+s.R.uniform(-.5,.5),(.3 if i!=4 else 2.6)+s.R.uniform(-.04,.04),.85+.04*(i%4),rz=.05*((i%3)-1))
    s.put('rock2',12.4,-17,.6,1.1);s.put('rock3',10.2,-15.4,0);s.item('fold',11.4,-18.4,'charm','畳まれた旗','ほかの九枚と、色が違う。',stat='hp')
def sleigh(s):                              # 坂の勢いで背中へ
    s.pad(0,-6,8.4,r=6,e=8)
    for i,z in enumerate((-2,3,8.4,14)): s.put('column_fallen',.3*(-1)**i,z,PI/2+.06*(i-1),.36,sink=.25)
    s.put('cart',-3.4,-8,.15,.9);s.put('chain_post',3.4,-7,.5,.55);s.foe('axe',-.6,24,0,'坂に背を向け、原を見る番');s.item('runner',2.2,26,'lore','橇の刃','片方だけ、熱で青い。')
def throne(s):                              # ひざまずく背中と、椅子の正面
    s.pad(0,0,.6,r=12,e=8);s.pad(0,-5,2.9,r=3,e=5);s.put('statue',0,-7.6,0,.85);s.put('pew',0,-4.6,0,1.25);s.put('salt_pillar',-3.6,-6,0,.65,sink=.3);s.put('salt_pillar',3.7,-6.2,1.,.55,sink=.3)
    for x,z in((-2.6,3.2),(0,5),(2.7,3.4)): s.foe('axe',x,z,PI,'空の椅子へひざまずく','kneel','low')
    s.item('seat',0,-5.6,'charm','座面の貝','九人ぶんの爪の跡。',stat='hp')
def coral(s):                               # 珊瑚の垣で犬をさばく
    s.pad(0,0,.7,r=11,e=8)
    for i in range(7): a=i/7*2*PI+.2;s.put(('coral_a','coral_b','coral_a')[i%3],math.cos(a)*(5+i%2),math.sin(a)*(5+(i+1)%2),i,.55+.09*(i%4))
    s.put('coral_b',0,-.6,.4,.8);s.foe('hound',9.4,3,-2.,'垣の外を回る',tide='low',path=[[9.4,3],[0,10.4],[-9.6,1],[0,-10]]);s.foe('hound',-9.6,-3,1.2,'反対から回る',tide='low',path=[[-9.6,-3],[0,-10.4],[9.6,-1],[0,10]]);s.item('core',.2,1.4,'lore','赤い枝','折っても、色が抜けない。')
def towchain(s):                            # 鎖をたどる
    s.pad(0,0,.5,r=9,e=8);s.put('boat',-5.5,0,PI/2+.1,rz=.1);s.put('boat',0,.6,PI/2-.05,rz=-.25);s.put('boat',5.6,-.3,PI/2+.15)
    P=[(11,-1),(17,-5),(22,-11),(25,-18)];[s.put('chain_post',x,z,faceA(P[min(i+1,3)][0]-x,P[min(i+1,3)][1]-z) if i<3 else 2.4,.62-.06*i,sink=.3+.25*i) for i,(x,z) in enumerate(P)];s.pad(27,-22,-.2,r=4,e=5);s.put('coffin',27,-22.6,.7);s.put('bones',28.6,-20.6,0,.7);s.item('weight',26,-20.8,'flask','沈め石の下の瓶','鎖は、これを逃がさないためにあった。')
def twodeck(s):                             # 上に射手、下に泥潜り
    s.pad(0,0,.3,rect=(9,16),e=8);s.pad(0,-17,1.9,r=3,e=5)
    for z in(-9,1,11): s.put('jetty',0,z,0,y=.3)
    s.put('crates',.7,13.6,.2,.62,y=1.9);s.put('boat',4.6,3,.3,rz=.4);s.put('chain_post',-3.4,-13,0,.6);s.foe('archer',0,12.6,PI,'桟橋の先の射手',tide='low');s.foe('diver',-.6,4,0,'桟橋の下の影','sleep','low');s.item('plank',-.7,15,'echo',value=140,y=1.9)
def ribgate(s,to,back):                     # 二つの塔を一つの枠へ
    a=faceA(*to);s.pad(0,0,.9,r=6,e=8);s.put('whale_rib',0,0,a,.74,sink=.3)
    for u in(4.2,-4.2): X,Z=w2(0,0,a,0,u);s.put('rock3',X,Z,0,.7)
    X,Z=w2(0,0,a,-5.4,.6);s.put('cairn',X,Z,0,.8);X,Z=w2(0,0,a,1.3,4.6);s.item('foot',round(X,1),round(Z,1),'lore','踏み石の銭','両面とも、塔の側を向いて置かれる。')
def archframe(s,to,back):
    a=faceA(*to);s.pad(0,0,6.2,r=7,e=9);s.put('archb',0,0,a,.8,sink=.3)
    X,Z=w2(0,0,a,0,5.4);s.put('pew',X,Z,a+PI,.9);X,Z=w2(0,0,a,0,-5.4);s.put('pew',X,Z,a,.9);X,Z=w2(0,0,a,7,2);s.put('column_fallen',X,Z,a+.3,.6);X,Z=w2(0,0,a,-6.6,-2);s.put('stub',X,Z,0,.8,sink=.4)
    X,Z=w2(0,0,a,1.4,-6.2);s.item('back',round(X,1),round(Z,1),'charm','柱に預けた重み','石なのに、背中の形に温い。',stat='hp')
def pocket(s):                              # 隙間は海の側にだけある
    s.pad(0,0,.7,r=10,e=8)
    for i in range(9): a=-PI/2+(i+.5)/10*2*PI+.32;s.put('salt_pillar',math.cos(a)*4.7,math.sin(a)*4.7,i*.7,.92+.05*(i%3),sink=.4)
    s.put('coffin',.2,-.4,.4);s.put('torch',-1.6,1.2,0);s.light(-1.6,2.1,1.2,(1,.6,.3),7);s.item('inner',1.2,1.1,'charm','囲いの中の灯芯','外からは、煙だけが見えていた。',stat='at')
def scale7(s):                              # 頭の残る石で水の深さを読む
    s.pad(0,0,1.0,rect=(12,4),e=8);H_=(.45,.62,.8,.98,1.16,1.34,1.52);[s.put('cairn',-9.6+i*3.2,.5*(i%2),i*.7,k) for i,k in enumerate(H_)];s.put('boat',3,5.4,1.4,.9,rz=.2);s.item('top',9.6,2.4,'lore','いちばん高い石','上半分だけ、苔が無い。')
def mirror(s,to,back):                      # 二本の柱のあいだに鐘楼
    a=faceA(*to);s.pad(0,0,.6,r=8,e=9);s.put('pew',0,0,a);
    for u in(-2.6,2.6): X,Z=w2(0,0,a,u,9);s.put('salt_pillar',X,Z,u,.62,sink=.3)
    X,Z=w2(0,0,a,0,9);s.pad(round(X/2)*2,round(Z/2)*2,-.75,r=3,e=3);X,Z=w2(0,0,a,1.8,-.6);s.put('cairn',X,Z,0,.5);X,Z=w2(0,0,a,-1.,-.9);s.item('dent',round(X,1),round(Z,1),'lore','隣の席','塩が、一人ぶんだけ積もっていない。')
def backtoback(s):                          # 互いの死角を守る二人
    s.pad(0,0,3.8,r=9,e=9);s.put('tent',0,-5,.1);s.put('campfire',0,1.2,0);s.put('crates',-4.4,-2,.3,.7);s.put('rock1',5,-1,0);s.foe('axe',-1.6,2.4,-2.2,'火に背を向けて座り込む','kneel');s.foe('spear',1.7,2.5,2.1,'反対を向いて座り込む','kneel');s.item('cup',0,-5.4,'flask','半分ずつの瓶','口が二つ、削ってある。');s.light(0,.6,1.2)
def slagtrail(s,to,back):                   # 流れた黒をたどると、窯の裏口
    a=faceA(*to);s.pad(0,0,5.4,r=6,e=8);s.put('crucible',0,0,a,rz=.45)
    for i in range(6): X,Z=w2(0,0,a,1.6*math.sin(i*1.1),4+i*5.6);s.put('slag',X,Z,a+i,.62-.06*i,sink=.1+.03*i)
    X,Z=w2(0,0,a,-4,-2);s.put('cart',X,Z,a+.4);X,Z=w2(0,0,a,.4,37);s.item('drop',round(X,1),round(Z,1),'lore','冷えた滴','塩と鉄が、半分ずつ。')
def mourner(s):                             # 墓参りの精鋭。斬るかどうかは自分で決める
    s.pad(0,0,4.6,r=10,e=9);[s.put('grave',-5+i*2,-.2*(i%2),PI+.06*i) for i in range(5)];s.put('coffin',5.6,1.2,.7);s.put('cart',7,-3.4,.5);s.put('torch',-6.4,.6,0);s.light(-6.4,2.1,.6);s.foe('elite',3.2,2.6,PI,'五つ目の墓に剣を立て、振り向かない','kneel',named='六つ目の墓守');s.item('hilt',5.4,3.2,'weapon','墓標の大剣','柄だけが、握り直されている。')
def oddpine(s):                             # 風に逆らう一本
    s.pad(0,0,5.0,r=9,e=10);[s.put('pine_dead',x,z,a,k,rz=-.2-.02*i) for i,(x,z,a,k) in enumerate(((-6,1,.2,.8),(-2,-4,1.,.95),(0,4,2.,.7),(4,-5.4,.6,.85)))];s.put('pine_dead',6.6,1.6,1.4,.75,rz=.3);s.put('cairn',7.8,3.2,0,.7);s.put('rock1',-3.4,.6,0);s.item('root',7.4,1.,'flask','根もとの小瓶','掘った土が、まだ柔らかい。')
def pen(s):                                 # 閉じ込められた犬。入り口は一つ
    s.pad(0,0,3.8,r=10,e=9)
    for x,z,a in((-5,-4.6,0),(-.8,-5,.05),(3.4,-4.6,-.05),(6,-1.6,PI/2),(6.1,2.6,PI/2+.05),(-7,-1.8,PI/2),(-6.9,2.4,PI/2),(-4.6,5.2,0),(3.9,5.3,.05)): s.put('barricade',x,z,a)
    s.put('well',-3,-1,.2,.7);s.put('bones',2,1.4,0,.8);s.foe('hound',3,-1,PI/2,'柵の内を往復する',path=[[3,-1],[-2.4,2.6]]);s.foe('hound',-4,2.6,.3,'眠る','sleep');s.item('stake',3.6,-3,'charm','内向きの杭','先が、内側に尖っている。',stat='st')
def school(s):                              # 塩になった教室
    s.pad(0,0,4.8,r=9,e=9);s.put('wallb',0,-5.4,0,.62,sink=.7)
    for r,(z,k,n) in enumerate(((-1.6,.6,3),(1.2,.75,3),(4.2,.9,2))):
        for i in range(n): x=(i-(n-1)/2)*3.1;s.put('pew',x,z,PI,k);soldier(s,x+(.35 if i%2 else -.3),z+.1,PI,.16+.03*r) if (r,i)!=(0,1) else None
    s.put('statue',2.6,-4,0,.34);s.item('chalk',0,-1.8,'charm','前の列の空席','座面だけ、塩が払ってある。',stat='hp')
def wrecklight(s):                          # 船腹の灯に集まる者
    s.pad(0,0,.4,r=13,e=9);s.put('wreck',0,0,.5,.9,sink=.7,rz=.12);X,Z=w2(0,0,.5,6.4,1);s.put('lantern_post',X,Z,.5,1.5);s.put('crates',9.6,-5,.4);s.put('bones',5,8,0);s.foe('axe',9.2,3.6,-1.3,'灯を見上げる',tide='low');s.foe('axe',8.8,-1.6,-1.7,'灯を見上げる',tide='low');s.foe('diver',12.4,6.4,-2.,'二人の後ろの泥','sleep','low');s.item('oil',7.4,1.4,'weapon','舵柄の棍','折れた舵。先だけ焦げている。');s.light(round(X,1),3.7,round(Z,1),(1,.62,.3),14)
def lure(s):                                # 灯と棺で釣る
    s.pad(0,0,.6,r=12,e=8);s.put('coffin',0,0,.3);s.put('lantern_post',1.6,-1.2,.4);s.light(2.,2.4,-1.2);[s.put('bones',5.4*math.cos(i*1.26),5.4*math.sin(i*1.26),i,.7) for i in range(5)];s.foe('diver',-4.8,3.4,2.2,'骨の輪の下','sleep','low');s.foe('diver',4.6,4.2,-2.2,'骨の輪の下','sleep','low');s.item('bait',.3,1.7,'charm','棺の底の指輪','内側に、歯の跡。',stat='at')
def tidehouse(s):                           # 満ち引きで上下が入れ替わる家
    s.pad(0,0,.5,r=9,e=8);s.pad(0,-13,2.9,r=5,e=6);s.put('house',0,0,PI,1.2,sink=.2);s.put('stub',-5.6,2,0,.8,sink=.4);s.put('pew',-.6,.8,.2,.8);s.put('crates',1.9,1.4,.3,.7);s.put('lantern_post',2.6,-13,.4);s.put('tent',-1.8,-14.4,.3);s.foe('axe',1.2,-.6,PI,'床の下を掘る',tide='low');s.foe('spear',.4,-12,PI*.0,'天幕の前',tide='high');s.item('floor',-1.6,-.9,'weapon','床下の釘抜き','床板は、外から打ってあった。')
"""置く場所：('fix',x,z) か 種類 flat/dry と希望の座標。frame は見通す先（塔の世界座標）"""
LH=(847,2091);BF=(-60,20);CH=(878,1108)
M=[
dict(id='tracks',nm='先に渡った荷車',kind='secret',at=('fix',-962,1884),fn=tracks,hook='潮の道のわきに、横倒しの荷車。そこから荷と骨が点々と沖へ続く',idea='荷の列は深みへ、積み石の列は浅瀬へ伸びる。どちらの列を信じて歩くかを、最初の潮の道で一度だけ選ぶ',story='荷は進むほど小さく、深く沈んでいる。積み石は、戻ってきた者が後から置いた',low='二つの列が別々の方角へ伸び、深い所だけ地面が黒い',high='荷車の車輪の上だけが水に出て、積み石は見えない'),
dict(id='saltmen',nm='塩の番兵',kind='camp',at=('fix',-872,1650),fn=saltmen,hook='潮の道を見下ろす岸に、塩まみれの兵が九人、横一列に立っている',idea='八人は塩の像、一人は生きている。槍を持つ影と、わずかな息の揺れを見つけて先に動けるか',story='全員が海ではなく、上がってくる者の来る方を向く'),
dict(id='shadow',nm='影の先',kind='secret',at=('fix',-1034,1574),fn=shadow,hook='巨大な錨が原に突き立ち、長い影が街道を横切っている',idea='太陽は動かない。だから影の先はいつも同じ場所を指す。影の縁に積み石が二つ、先端に骨がひとつ',story='積み石は影のわきにだけある。誰かが影を歩いて測った',low='影が乾いた原にくっきり落ちる',high='影は水面に落ち、先端は浅瀬の下。錨だけが海から立つ'),
dict(id='netcourt',nm='網の小路',kind='camp',at=('fix',-846,1398),fn=netcourt,hook='道のわきに、破れた網が両側から下がる細い通り',idea='網の向こうに人影が三つ透ける。二つは塩の像、一つは槍を構えた兵。通りに入る前に、動く影を見分ける',story='網の外に立つ影は、どれも通りの内側を向く',low='小路を抜けた先に舟と品が見える',high='網の上端だけが二列、水の上に並ぶ'),
dict(id='customs',nm='検めの船',kind='secret',at=('fix',-1034,1364),fn=customs,hook='道の下で、折れた船が腹を開いて傾いている。前に荷が一列に並ぶ',idea='船底は奥ほど暗く、奥の一人からは入り口の自分だけが明るく見える。荷の陰から誘い出すか、飛び込むか',story='荷は船から出され、一列に並べられた所で終わっている。閉じた荷は一つも無い',low='折れ口から船底へ入れる',high='船底は沈み、舳先だけが水の上に突き出す'),
dict(id='mudpick',nm='色の浅い所',kind='secret',at=('fix',-1252,1222),fn=mudpick,hook='黒く光る泥だまりの向こうに、瓶が首だけ出している',idea='小石の添えられた白い所だけが浅い。外せば膝まで沈んで足が鈍り、底に伏せた者が寄ってくる',story='荷車も木箱も、白い所を外れた場所で傾いている',low='白い足場が七つ、弧を描いて泥の上に出る',high='泥だまりは一面の水。足場も瓶も見えない'),
dict(id='spine',nm='塩の背骨',kind='secret',at=('fix',-206,1306),fn=spine,hook='街道の下から、わずかに高い白い筋が南へうねって消えていく',idea='引き潮ではただの盛り上がり。満ち潮では、海の真ん中を歩ける一本の道になり、囲い堀の城壁まで渡れる',story='積み石は筋の上にだけ置かれ、道から見える面には置かれていない',low='低い筋が原に埋もれ、積み石だけが目につく',high='筋だけが海に残り、城壁まで足首の深さで渡れる'),
dict(id='lane',nm='遮る物の列',kind='camp',at=('fix',6,1046),fn=lane,hook='まっすぐな白い原の奥、壇の上に射手が一人。手前に木箱と舟が点々とある',idea='五つの陰を渡る。矢と矢の間に次の陰へ走れる距離だけ離して置いてあり、最後の一つから壇までが一番遠い',story='陰の並びは、逃げた者が荷を捨てていった順',low='陰から陰へ、左右どちらからでも近づける',high='原は沈み、射手だけが壇の上で海を見ている'),
dict(id='doorback',nm='立つ扉',kind='secret',at=('fix',-6,1236),fn=doorback,hook='壁の無い丘に、大扉だけが閉まって立っている',idea='扉の向こうに、扉が開くのを待つ兵がいる。扉の横を通って裏へ回れば、背中しか見えない',story='扉の両脇にあった柱は二本とも折れ、扉だけが守られている'),
dict(id='dogwatch',nm='墓の犬',kind='secret',at=('fix',570,1640),fn=dogwatch,hook='草の丘に墓がひとつ。その前で、骨のように痩せた犬が丸くなっている',idea='品は墓の裏、犬の鼻から五歩。歩いて後ろへ回れば起きず、走れば起きる。戦わずに去ってもよい',story='犬の寝床の前に、まだ新しい骨が供えられている'),
dict(id='banners',nm='一本だけ違う旗',kind='vista',at=('fix',56,1510),fn=banners,hook='小さな丘に旗が九本、そろって同じ向きに立つ',idea='真ん中の一本だけ、ほかと違う方を向く。その向きへ下ると、岩の陰に品がある',story='九本のうち八本は都を、一本だけが丘の裾を向いている'),
dict(id='sleigh',nm='橇の坂',kind='camp',at=('fix',24,1598),fn=sleigh,hook='丸い丘の背に、丸太が梯子のように並んで下っている',idea='丸太に沿って下ると、坂の下の番の真後ろへ出る。道なりに回れば、正面から見つかる',story='荷車の車輪は外され、丸太の上に刃の跡が二筋残る'),
dict(id='throne',nm='空の椅子',kind='camp',at=('flat',-340,1700),fn=throne,hook='何も無い原に背の高い像と椅子。その前に三人がひざまずいている',idea='三人は椅子に向かって祈り、背後を見ない。端から一人ずつ倒せるが、椅子の前へ出ると三人ともこちらを向く',story='椅子の座る所は、満ち潮の線より上にある',low='三人が椅子の前にひざまずく',high='椅子と像だけが小島に残り、三人はいない'),
dict(id='coral',nm='珊瑚の垣',kind='camp',at=('flat',380,1760),fn=coral,hook='白い原に、枯れた珊瑚が輪になって立ち、そのまわりを犬が二頭回っている',idea='垣のあいだは人ひとりぶん。中に入れば犬は一頭ずつしか飛び込めず、外で受ければ挟まれる',story='垣の切れ目には、どれも爪の跡のような欠けがある',low='垣の中が砦になる',high='垣の頭が水面に並び、犬はいない'),
dict(id='towchain',nm='つながれた三そう',kind='secret',at=('flat',520,1500),fn=towchain,hook='小舟が三そう一列に並び、太い鎖の柱が沖へ点々と続く',idea='柱は一本ごとに深く埋まり、向きを少しずつ変える。最後の一本の先に、沈められた棺がある',story='舟は棺を引いていた。引かれていたのは、舟のほうかもしれない',low='鎖の柱を四本、最後までたどれる',high='舟の並びも柱も沈み、いちばん岸の柱の頭だけが残る'),
dict(id='twodeck',nm='途中で終わる桟橋',kind='camp',at=('flat',1180,1560),fn=twodeck,hook='桟橋が原のまん中で始まり、まん中で終わる。先に人影がひとつ',idea='上を行けば射手の一直線、下を行けば伏せた者の泥。上と下は柱のあいだからいつでも入れ替われる',story='桟橋の下にだけ、舟が一そう隠されている',low='桟橋の上と下、二つの道が重なる',high='床すれすれまで水が来て、下の道が消える'),
dict(id='ribgate',nm='二本の骨の門',kind='vista',at=('line',LH,(-60,20),.40,'flat'),fn=ribgate,frame=(LH,BF),hook='地面から白い骨が二本、門の形に向き合っている',idea='骨のあいだに、行きは灯台、振り返れば大鐘楼がぴたりと収まる。迷った時に、いる場所を取り戻せる',story='骨の手前と向こうに踏み石が一つずつ。どちらからも、ここに立って見ろという位置',low='踏み石に立って二つの塔を見られる',high='骨の先だけが角のように海から出る'),
dict(id='archframe',nm='額縁の門',kind='vista',at=('line',LH,(-60,20),.585,'dry'),fn=archframe,frame=(LH,BF),hook='丘の上に、梁の折れた門がひとつ。前と後ろに長椅子が一脚ずつ',idea='二脚の長椅子は背中合わせ。片方は大鐘楼、片方は灯台を、同じ門の中に見る。どちらへ行くかを座って選ぶ',story='片方の長椅子の前だけ、草が踏まれて低い'),
dict(id='pocket',nm='煙の出る囲い',kind='secret',at=('flat',980,1640),fn=pocket,hook='塩の柱がすき間なく輪になり、中から灯の色が漏れている',idea='道の側からは隙間が見えない。輪を半周して海の側へ回ると、一か所だけ体が通る',story='柱は外から内へ、だんだん細くなるように寄せられている',low='輪の海側に、体一つぶんの隙間がある',high='柱の頭が輪になって浮き、灯は消えている'),
dict(id='scale7',nm='石の背くらべ',kind='vista',at=('flat',-560,1010),fn=scale7,hook='積み石が低い順に七つ、平らな原に階段のように並ぶ',idea='満ちたとき頭が残る石から深さが読める。三つ目まで沈めば歩ける、五つ目が沈めば溺れる',story='いちばん高い石の足もとに、舟が一そう伏せてある',low='七つとも見え、並びの先に岸がある',high='高い二つだけが海から頭を出す'),
dict(id='mirror',nm='二本の柱のあいだ',kind='vista',at=('flat',150,1120),fn=mirror,frame=(BF,LH),hook='何も無い白に、長椅子がひとつ。その先に塩の柱が二本',idea='座る向きへ立つと、二本の柱のあいだに大鐘楼がすっぽり入り、足もとの水たまりが空を映す。ここでは何も起きない',story='長椅子の片側だけに積み石。もう片側は空けてある',low='柱のあいだに鐘楼、水たまりに空',high='柱も椅子も海に浸かり、鐘楼だけが同じ所に見える'),
dict(id='backtoback',nm='背中合わせの火',kind='camp',at=('dry',-590,1200),fn=backtoback,hook='丘の上に細い煙。二つの影が火をはさみ、背中合わせに座っている',idea='二人は互いの死角を守る。火の側、天幕の裏からだけ、どちらの目にも入らず近づける',story='天幕は一つ。槍と斧、違う軍の道具が並ぶ'),
dict(id='slagtrail',nm='流れた黒',kind='secret',at=('fix',936,900),fn=slagtrail,frame=((928,946),(0,0)),hook='浜の近くで大坩堝が横倒しになり、黒い滴が点々と続く',idea='滴をたどると、台地へ切れ込む細い水路の口に着く。窯場の囲いの内側へ入る、潮の引いたときだけの裏道',story='坩堝は運び出される途中で倒れ、引いていた荷車は窯場を向いたまま'),
dict(id='mourner',nm='五つ目の墓',kind='camp',at=('dry',250,1960),fn=mourner,hook='低い丘に墓が五つ。大きな兵が一人、剣を立ててひざまずいている',idea='近づいても振り向かない。斬れば大剣が手に入る。斬らずに通り過ぎても、何も失わない',story='五つの墓は同じ形、同じ間隔。隣の棺だけがまだ埋められていない'),
dict(id='oddpine',nm='風に逆らう松',kind='secret',at=('dry',520,1720),fn=oddpine,hook='松が四本そろって同じ側へ寝ている。五本目だけが逆に傾く',idea='逆に傾いた一本の根もとに、支えの積み石と新しい土。風では起きないことが起きた所を探す',story='根もとの石は、松を起こすためではなく、倒すために積まれた'),
dict(id='pen',nm='内向きの柵',kind='camp',at=('dry',-400,1255),fn=pen,hook='丘の上を尖った柵が囲う。中で犬が行ったり来たりしている',idea='柵の切れ目は一つで、犬はそこからしか出てこない。切れ目の前に立てば一頭ずつ、中へ入れば二頭同時',story='杭の先はすべて内側を向く。守るための柵ではない'),
dict(id='school',nm='丘の教室',kind='vista',at=('dry',-430,1870),fn=school,hook='丘の上に、大きさの違う長椅子が三列。小さな影が静かに座っている',idea='影は塩になった子どもの背丈の像。前の列ほど椅子が低く、前の列のまん中だけが空いている。空席の前に立つと、全員がこちらを向く形になる',story='教える者の像だけが立ち、その手は空席の方へ伸びる列の正面にある'),
dict(id='wrecklight',nm='船腹の灯',kind='camp',at=('flat',1290,1640),fn=wrecklight,hook='暗い原に、傾いた船の腹から灯がひとつ高く掲げられている',idea='二人が灯を見上げて動かない。その二人の後ろの泥で、泡が三つ立つ。灯に見とれた者から襲われる',story='灯り柱は船の外ではなく、船の横腹に寄せて立てられた。呼ぶための灯だ',low='灯の下に二人、その後ろに泡',high='船は半分沈み、灯だけが水の上に映る'),
dict(id='lure',nm='棺と灯',kind='secret',at=('flat',-700,1830),fn=lure,hook='広い原のまん中に、灯に照らされた棺がひとつ、開いている',idea='棺のまわりに骨が輪を描く。輪の内側だけ地面が柔らかく、二か所で泡が立つ。取って走るか、先に起こすか',story='骨はすべて、棺の方へ手を伸ばした向きに散る',low='骨の輪と二つの泡が見える',high='灯り柱の頭だけが海に残り、棺は見えない'),
dict(id='tidehouse',nm='床下を掘る家',kind='camp',at=('flat',-300,1840),fn=tidehouse,hook='原のまん中に屋根の無い家が一軒。中から土を掻く音がする',idea='引き潮には家の中で一人が床を掘り、満ち潮には裏の壇の天幕に一人が移る。同じ家族の、同じ場所の昼と夜',story='戸口の前に椅子、裏の壇に天幕。家を捨てきれず、上と下に分かれて暮らした',low='家に入れる。中の一人は床だけを見ている',high='家は胸まで沈み、裏の壇に灯と人影が移る'),
]
