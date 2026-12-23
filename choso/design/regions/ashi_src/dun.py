"""葦の迷宮10。座標は拠点相対（+x東,+z南）、高さは絶対。間取りの考えは一つずつ違う"""
import sys,json,math; sys.path.insert(0,'../outer')
import numpy as np, lib, sim, dsl
from lib import *; from sim import *; from dsl import rooms,foes,items,ring
lib.KIT['bell']=dict(size=[1.8,1.6,1.8],col=[dict(x=0,z=0,r=.7,h=1.4,b=-3)],plat=[])
KM=dict(ringer='monk',stilt='spear',leechrope='diver',fogtoad='monk',heron='spear',netter='archer',lurelight='monk',eelbell='diver',hunter='spear',reedknight='axe',bogboar='hound',reedhands='diver',waterrunner='diver',dugout='spear',marshmare='elite',bogmother='giant',sporecap='monk',mosquito='hound',rootman='elite',cormorant='hound',crabhelm='axe',tiderider='elite',bonegull='hound',ashi_kawauso='hound',ashi_tsubo='axe',ashi_sao='spear',ashi_doro='diver')
for k,b in KM.items(): dsl.KIND[k]=(b,)
R=lib.Region('ashi','葦の沈み森','')
def Pd(s,txt):  # 部品 x z 角度(度) 倍率 沈み
    for q in txt.split(';'):
        q=q.split()
        if not q: continue
        m=q[0]; kv={c.split('=')[0]:float(c.split('=')[1]) for c in q if '=' in c}; v=[float(c) for c in q[1:] if '=' not in c]; a=math.radians(v[2]) if len(v)>2 else s.u(0,6.28); sc=v[3] if len(v)>3 else 1
        s.put(m,v[0],v[1],a,sc,y=kv.get('y'),sink=0 if m in('stairs','bridge','gantry','jetty','ledge_stairs','campfire','pew') else kv.get('sink',.25),rx=math.radians(kv.get('rx',0)),rz=math.radians(kv.get('rz',0)))
def fence(s,ms,p0,p1,gaps=(),w=4.6,j=.12,sc=1,miss=0,a=0):
    d=math.hypot(p1[0]-p0[0],p1[1]-p0[1]); n=max(1,round(d/w)); ux,uz=(p1[0]-p0[0])/d,(p1[1]-p0[1])/d; A=math.atan2(-uz,ux); ms=ms.split()
    for i in range(n):
        t=(i+.5)*d/n
        if any(abs(t-g)<2.0+w/2 for g in gaps) or s.rng.random()<miss: continue
        s.put(ms[i%len(ms)],p0[0]+ux*t+s.u(-j,j),p0[1]+uz*t+s.u(-j,j),A+a+s.u(-.08,.08),sc*s.u(.95,1.06),sink=.2)
def fill(s,P,opens=(),m='wallb',wm=6.,pad=.3):
    """折れ線の上で、当たりの無い所を部品で埋める。opens=戸口（x,z,半幅）"""
    C=[]
    for b in s.build:
        if abs(b.get('rx',0))>1 or abs(b.get('rz',0))>1: continue
        k=b.get('s',1)
        for c in cols(b['m']):
            X,Z=rot(c.get('x',0)*k,c.get('z',0)*k,b['a']); y=b['_y'] if '_y' in b else T(s.x+b['x'],s.z+b['z'])-b.get('sink',0)
            if y+c.get('h',9)*k<T(s.x+b['x']+X,s.z+b['z']+Z)+1.: continue
            C.append((b['x']+X,b['z']+Z,b['a']+c.get('a',0),c.get('r',0)*k,c.get('w',0)*k,c.get('l',0)*k))
    def blocked(x,z):
        for cx,cz,a,r,w,l in C:
            dx,dz=x-cx,z-cz
            if r:
                if math.hypot(dx,dz)<r+pad: return True
            else:
                u,v=rot(dx,dz,-a)
                if abs(u)<w+pad and abs(v)<l+pad: return True
        return any(math.hypot(x-o[0],z-o[1])<o[2] for o in opens)
    n0=0
    for p,q in zip(P,P[1:]):
        d=math.hypot(q[0]-p[0],q[1]-p[1]); n=int(d/.25)+1; ux,uz=(q[0]-p[0])/d,(q[1]-p[1])/d; A=math.atan2(-uz,ux); run=None
        for i in range(n+1):
            t=min(d,i*.25); f=i<n and not blocked(p[0]+ux*t,p[1]+uz*t)
            if f and run is None: run=t
            if not f and run is not None:
                L=t-run+.5
                while L>0:
                    k=min(L,wm*1.1); s.put(m,p[0]+ux*(run-.25+k/2),p[1]+uz*(run-.25+k/2),A,max(.32,round(k/wm+.04,2)),sink=.25); L-=k; run+=k; n0+=1
                run=None
    return n0
def seal(s,r,g=None):
    q=s.A[r]; x,z,w,d=q['x'],q['z'],q['hw']+.6,q['hd']+.6; at={'N':lambda o:(x+o,z-d,0),'S':lambda o:(x+o,z+d,0),'W':lambda o:(x-w,z+o,1),'E':lambda o:(x+w,z+o,1)}; D=[at[a](o) for a,o in q['d']]
    if g is not None:
        G=s.gates[g]; c=min(D,key=lambda c:math.hypot(c[0]-G['x'],c[1]-G['z'])); G['x'],G['z']=round(c[0],2),round(c[1],2)
    fill(s,[(x-w,z-d),(x+w,z-d),(x+w,z+d),(x-w,z+d),(x-w,z-d)],[(a,b,1.75) for a,b,_ in D])
def site(id,name,r,x,z,**k): k['abs']=1; return R.site(id,name,'dungeon',x,z,r,2,**k)
def koegura():
    s=site('koegura','声蔵 ヒトヨ',64,-1288,-112); s.k['wsc']=1.25
    s.pad(36,43,16,15,3.7,5)
    rooms(s,'a,荷下ろしの庭,-16,-13,8,9,3.8,LHo,壺を積んだ荷車。三つまで抱えられる,同じ庭に水の筋。壺を置くと浮いて動く;b,一の棚 子らの声,-39,-14,9,6,3.8,LH,笑い声の壺が扉の声と合う,壺の口に水が入り声が低くなる;c,二の棚 商いの声,-38,-38,10,6,4.6,LH,値を呼ぶ壺。割ると番が走る,同じ;d,三の棚 名を呼ぶ声,-15,-43,8,6,5.4,LH,割り札の扉の内。答える壺が一つ,同じ;e,割れ壺の穴,-41,10,8,8,.5,L,割られた声が底に溜まる。名寄せへ抜ける道,沈む;f,名寄せの間,-43,35,9,7,3.8,LH,帳面と、まだ空の壺,同じ;p,裏の路地,-25,35,4,5,3.8,LHo,街道の脇へ出る近道,同じ',
      'a-b door;b-c stairs;c-d stairs;d-a gate:key:ashi_35_shounin_fuda;b-e stairs L;e-f stairs L;f-p door:inside',wk=('wall','wallb'),tall=.6,wsc=1.2)
    seal(s,'d',0); seal(s,'f',1); seal(s,'e'); fill(s,[(-44.6,17),(-44.6,28.4)]); fill(s,[(-38.4,17),(-38.4,28.4)]); fill(s,[(-29,-43.6),(-22,-43.6)]); fill(s,[(-29,-37.4),(-22,-37.4)]); s.space('g','聞き分けの間',36,43,'LH','同じ声の壺が八つ。主が中に紛れる','床に薄い水。本物の足音だけが輪を作る'); s.space('h','声の納め口',14,38,'LH','主の間の手前。壺を置く棚','同じ')
    for x,z in((-46,-16),(-46,-12),(-33,-18.4),(-45,-41),(-41,-42.6),(-36,-34),(-31,-41.5),(-20,-47),(-10,-47),(-9,-39),(-47,14),(-36,5),(-49,31),(-49,38),(-38,40)): s.put('crucible',x,z,s.u(0,6),s.u(.38,.55),sink=.15)
    ring(s,'crucible stub',12,14.6,.5,.2,0,.7,1.1,gap=[-math.pi/2],x=36,z=43); ring(s,'mangrove rock2 willow',9,21,1.2,.1,0,.8,1.,gap=[-math.pi/2,math.pi],x=36,z=43)
    Pd(s,'cart -12 -19 40; cart -21 -7 200; crates -10 -6 20 .8; crates -22 -18 60; lantern_post -9 -20 200; lantern_post -34 -9 160; lantern_post -39 -33.6 0; pew -15 -39 180 .8; statue -21 -42 90 .7; bones -44 6 0 .8; column_fallen -38 14 70 .7; crates -43 30 90 .7; pew -43 37 180; reedhut 12 45 60 .9; chain_post 18 33 0 .7; gate -8 -13 90 .75')
    foes(s,'axe@-20,-14:荷を数える;spear@-14,-8:荷を数える;ashi_tsubo@-41,-14:棚の壺に混じる;ashi_tsubo@-36,-16:棚の壺に混じる;hunter@-38,-39:値を聞き分ける番;axe@-32,-37:壺を拭く;monk!棚番のシオ@-15,-44:名を呼ぶ壺を抱く;ashi_doro@-42,9*L:割れ壺の下に伏せる;ashi_doro@-37,14*L:割れ壺の下に伏せる;eelbell@-41,10*H:声の溜まりを泳ぐ;elite!帳面のヒトエ@-44,34:空の壺に名を書く;ashi_tsubo@16,36:納め口の順番を待つ;leechrope@-41,1*L:穴の縁から垂れる;archer@-36,31:帳場の見張り')
    items(s,'weapon 返し声の鈴棒#ashi_koegura_suzubo@-40,-40|打った音が一拍後にもう一度鳴る棒。二度目の音にも当たりがある。;;charm 栓の蝋#ashi_koegura_sen@-15,-46|割った壺の声で、敵が集まらなくなる。;;lore 名寄せ帳#ashi_koegura_cho@-45,37|「似た声は同じ棚へ。似すぎた声は、割る」;;echo280 忘れられた笑い声@-43,13*L|;;flask 声の滴@-12,-41|回復の器が一段濃くなる。飲むと、少しの間黙っていられる。')
    s.m('ferry',-16,-13,note='壺を抱えて運ぶ。抱える間は武器を振れない。声の合う扉の前で置くと開く'); s.chime(-39,-10)
    s.ent(-5,-12); s.ent(20,20); s.arena=dict(x=36,z=43,w=14,l=14); return s
def kaeru():
    s=site('kaeru','蛙の御堂 ナキダマリ',66,-2072,1080)
    s.disc(2,37,9,3.5,6); s.pad(-4,64,16,15,3.4,6); s.pad(-42,44,11,9,3.6,4); s.pad(-26,11,13,9,.3,5); s.pad(-8,-14,9,7,3.4,4); s.pad(-48,14,8,8,-.3,4); s.pad(12,12,7,8,.2,5)
    s.way((-31,44),(-20,56),3,3.5,3); s.way((22,38),(37,44),2.6,3.4,3); s.way((9,37),(24,38),3,3.4,3)
    s.board((-2,31),(-4,-8),3.7); s.board((-14,-13),(-38,-15),3.8); s.stairs(-17,-11,math.atan2(9,-4)+math.pi*0-math.pi/2,0.3,3.4) if 0 else None
    s.stairs(-15,-12,math.atan2(11,-22)+math.pi,.4,3.45); s.stairs(-34,34,math.atan2(-9,24),.4,3.6); s.stairs(5,28,math.atan2(-6,16),.3,3.5)
    s.gate(-1,48.6,math.pi,3.2,'inside'); s.way((0,46),(0,51),3.4,3.45,2)
    for a in[('a','蛙の参道',14,38,'LH','鳴く石が両側に並ぶ','同じ'),('b','鳴き堰の上',-3,14,'LH','板の上。下の池の声を数える','板の上。両側が水'),('c','堰守の小屋',-8,-14,'LH','北岸の足場','同じ'),('d','黙り池',-26,11,'L','鳴かない蛙だけの池。黙った所に敵','沈む'),('e','大蛙の喉',-48,14,'L','鳴き声が出てくる穴。奥に品','沈む'),('f','雨乞いの台',-42,44,'LH','板を叩くと雨が降り、蛙が鳴く','同じ'),('g','鳴きどよむ堂',-4,64,'LH','主','主。床の縁が水'),('h','東の溜まり',12,12,'L','近道の抜け穴','沈む')]: s.space(*a[:5],a[5],a[6])
    fence(s,'wallb stub wall',(-20,49),(-20,80),(7,),4.8,.3,.95); fence(s,'wallb wall stub',(12.5,49),(12.5,80),(),4.8,.3,.95); fence(s,'wall wallb',(-20,80),(12,80),(),5.4,.2,.95); fence(s,'wallb stub',(-20,49),(-6,49),(),4.6); fence(s,'stub wallb',(3,49),(12,49),(),4.4)
    for x,z,a in((20,34,200),(16,33,180),(10,32,160),(20,42,300),(15,43,0),(9,43,20),(-31,38,90),(-50,38,60),(-52,46,90),(-46,52,140)): Pd(s,f'rock3 {x} {z} {a} .8 sink=.1')
    Pd(s,'root_arch -10 46 -60 .8; statue -4 77 180 1.1; crucible -15 75 0 .8; crucible 8 75 0 .8; pew -10 60 90 .8; pew 6 58 270 .8; reedhut -9 -17 0 1; crates -4 -18 20 .8; net_rack -14 -18 30; lantern_post -4 -7 90; lantern_post 4 31 200; lantern_post -44 36 160; crates -42 47 0 1; crates -39 47 90 .8; mangrove -60 34 0; mangrove -58 0 0 1.1; mangrove 28 14 0 .9; mangrove -34 -2 0 1.1; willow -30 60 0; willow 24 58 0; whale_skull -50 9 200 .7; bones -44 17 0; rock2 -56 18 0; stub -20 6 0 .7; stub -30 16 0 .6; column_fallen -24 14 40 .7; boat 14 15 60 .8')
    foes(s,'fogtoad@17,40:参道の蛙石に混じる;axe@8,38:石を磨く;fogtoad!空鳴きのドンブ@-26,8*L:黙り池で、ひとりだけ鳴く;ashi_doro@-30,14*L:鳴かない蛙の下に伏せる;ashi_doro@-20,14*L:鳴かない蛙の下に伏せる;spear@-7,-12:堰の番;netter@-12,-15:堰で網を張る;leechrope@-50,17*L:喉の天井に垂れる;ringer@-43,46:雨乞いの板を叩く;hunter@-39,41:雨の中で耳を澄ます;eelbell@-26,12*H:堰の下を回る;eelbell@11,12*H:堰の下を回る;waterrunner@-38,19*H:喉の上を走る;axe@-24,52:台から堂への道の番;reedhands@13,13*L:抜け穴の壁から出る手')
    items(s,'weapon 雨乞いの打ち板#ashi_kaeru_uchiita@-45,44|板を打つと雨の音がする。音に紛れて、次の一太刀が聞こえない。;;charm 青蛙の喉袋#ashi_kaeru_nodo@-51,12*L|敵に見つかる前、近くの蛙が黙って教える。;;lore 鳴き番の札#ashi_kaeru_fuda@-8,-16|「蛙が鳴く間は、向こうの声が聞こえぬ。休ませるな」;;echo260 堰の底の賽銭@10,15*L|;;flask 蓮の露@-2,75|回復の器が一つ増える。葉の上で一晩、誰の声も聞いていない水。')
    s.chime(-42,40); s.m('silence',-26,11,r=12,note='蛙の合唱が消える輪。輪の中心に、いま歩く者がいる'); s.m('oneway',-1,48.6,note='堂の内から開く')
    fill(s,[(-20,49),(12.5,49),(12.5,80),(-20,80),(-20,49)],[(-1,48.6,1.75),(-20,56,2.6)]); s.ent(37,44); s.ent(34,30); s.arena=dict(x=-4,z=64,w=14.5,l=13.5); return s
def kanenuma():
    s=site('kanenuma','鐘沼 フタツネ',62,-1224,-360)
    s.disc(2,0,17,2.55,9); s.disc(38,22,11,3.5,6); s.disc(30,-30,12,3.4,6); s.disc(-28,-34,8,3.5,6); s.pad(-30,24,12,10,.05,6,.3); s.disc(4,42,10,3.2,7); s.disc(-46,44,7,3.3,5); s.disc(-46,6,6,3.5,5)
    s.way((-40,6),(-15,3),2.6,2.9,3); s.board((-19.6,-30),(-9,-15),3.4); s.board((-9,-15),(-4,-9),2.98); s.board((36,-18),(38,12),3.6); s.way((18,2),(30,16),2.6,3.0,3); s.way((22,-24),(14,-12),2.6,3.0,3); s.way((30,30),(13,40),2.4,3.1,3); s.board((-3,38),(-20,34),3.1); s.stairs(-39.5,37,math.atan2(-9,12),-.2,3.3)
    s.stairs(-20,32,math.atan2(11,5),-.2,3.1); s.way((-46,38),(-46,12),2.4,3.35,3)
    for a in[('a','鐘引きの桟',-46,6,'LH','綱の巻き上げ機。沼の鐘へ張った綱が三本','同じ'),('b','響き台',2,0,'LH','主。床の下に鐘が一つ','主。床に薄い水'),('c','舌抜きの工房',30,-30,'LH','鐘の舌が山積み','同じ'),('d','傾き鐘の島',38,22,'LH','叩くと南の泥が固まる','叩くと泥がゆるみ、板が浮く'),('e','半鐘の底',-30,24,'L','割れた鐘の半身。内側に拳の跡','沈む'),('f','綱の塔',-28,-34,'LH','巻き上げの滑車','同じ'),('h','沈みかけの台',4,42,'LH','叩く順を聴く','同じ'),('i','迷い鐘の杭',-46,44,'LH','近道の岸。沼を通らずに桟へ戻る','同じ')]: s.space(*a[:5],a[5],a[6])
    for x,z,a,k,rz in((38,24,0,1.7,18),(-31,25,40,2.6,38),(4,45,90,1.6,-15),(-47,47,0,1.5,25),(24,-34,0,1.4,60),(33,-36,30,1.2,85),(-16,12,0,1.5,30),(16,20,50,1.6,-40),(-12,34,0,1.3,55),(-8,-28,70,1.5,-32),(48,-6,20,1.8,28)): s.put('bell',x,z,math.radians(a),k,sink=.5,rz=math.radians(rz))
    ring(s,'chain_post stub',10,16,.4,.3,0,.7,.9,gap=[-1.4,.9,.6,2.4],x=2,z=0)
    Pd(s,'chain_post -49 3 0 1; chain_post -43 9 90 .8; gantry -28 -34 20 .9; gate -45 14 0 .6; crates 34 -26 0; crates 26 -26 40 .8; crates 37 -31 90 .7; reedhut 28 -39 20 1; lantern_post 24 -29 90; lantern_post 44 18 250; lantern_post 0 36 30; lantern_post -43 40 200; mangrove 52 34 0; mangrove -56 26 0 1.1; mangrove 14 -44 0 .9; mangrove -40 -46 0; willow 46 -22 0; boat -18 -6 60 .9; boat -34 34 20 .8; bones -26 19 0; rock2 50 8 0; barricade 27 10 40; cart 42 28 200; stub -35 -30 0 .7; pew 8 46 200 .8')
    foes(s,'axe@36,18:鐘に綱を掛ける;axe@42,25:鐘に綱を掛ける;ashi_tsubo@30,-28:舌を抜かれた鐘を抱く;elite!舌抜きのガンロ@32,-34:鐘の舌を槌にする;ashi_doro@-32,20*L:半鐘の陰に伏せる;ashi_doro@-24,28*L:半鐘の陰に伏せる;diver@-37,27*L:半鐘を中から叩く;stilt@-14,34*H:綱を伝って沼を渡る;bogmother@6,41:鐘を子のように抱く;archer@-28,-36:塔から響きの元を撃つ;eelbell@-28,22*H:鐘を呑んで鳴る;crabhelm@22,8:小さな鐘を殻にする;crabhelm@19,14:小さな鐘を殻にする;mosquito@-46,42:岸の杭に立つ柱;ringer@-14,-24:倒れた鐘の数を読む')
    items(s,'weapon 鐘の舌#ashi_kanenuma_shita@31,-33|鉄の舌に鎖を付けた槌。当てた相手の体が、少しの間鳴り続ける。;;charm 固め鳴り#ashi_kanenuma_katame@38,20|泥の上で武器を強く振ると、足もとが固まる。;;lore 半鐘の内側#ashi_kanenuma_uchi@-28,24*L|拳の跡が四十。最後の三つは小さい。中に居た者が代わった。;;echo300 鐘供養の銭@5,44|;;key 巻き上げの楔#ashi_kanenuma_kusabi@-46,46|綱の塔の歯車に、同じ形の欠けがある。')
    RP=[(-28+7.4*math.sin(t*math.pi/8+1.1+math.pi/8),-34+7.4*math.cos(t*math.pi/8+1.1+math.pi/8)) for t in range(17)]; s.gate(-21.6,-30.8,1.1,3,'key:ashi_kanenuma_kusabi',jamb=0); s.KF=(RP,[(-21.6,-30.8,1.7)]); s.chime(38,18); s.chime(4,40)
    s.m('mire',-20,16,rect=[22,14],rate=.4,note='近くの鐘を一つ叩くと20秒固まり、二つ叩くと元に戻る')
    fill(s,*s.KF,m='barricade',wm=3.9); s.ent(-56,8); s.arena=dict(x=2,z=0,w=14,l=14); return s
def kiridana():
    s=site('kiridana','霧棚の砦 シラダナ',66,-2064,-456); s.k['wsc']=1.2
    s.pad(6,50,16,15,16,7)
    rooms(s,'a,霧止めの門,8,6,8,8,14.0,LHo,門の前だけ霧が薄い,霧が門まで上がる;b,一の棚,-4,-20,10,9,15.2,LH,霧で膝まで。伏せた者が並ぶ,霧で胸まで;c,二の棚,-33,-14,9,13,18.4,LH,樋の栓が三つ。抜いた霧が一の棚へ落ちる,樋が海霧を集め、栓が重い;d,三の棚,-56,-10,8,14,21.6,LH,霧の無い所。下の全部が見える,同じ;e,霧溜めの井,-32,20,9,8,15.6,LHo,抜いた霧の行き先。溜まると道が消える,同じ;f,樋番の部屋,-56,24,7,8,20.6,LH,三つの栓の札と近道,同じ',
      'a-b stairs;b-c stairs;c-d stairs;c-e stairs;d-f stairs;f-e stairs:inside',wk=('wallb','stub'),tall=.75,wsc=1.1); seal(s,'f',0); fill(s,[(-59.1,3.4),(-59.1,16.6)]); fill(s,[(-52.9,3.4),(-52.9,16.6)]); seal(s,'d')
    s.way((-20,24),(-10,38),3,15.8,4); s.way((-10,38),(-6,46),3,16,3); s.way((6,14),(6,36),3.2,15,5)
    s.space('g','霧の底',6,50,'LH','主。霧の割れ目が体の向き','主。霧が深く、胴だけが風を起こす')
    for x,z,x2,z2,y in((-34,-29,-12,-29,18.6),(-46,2,-33,2,19.5),(-33,2,-32,11,18.4)): s.gantry((x,z),(x2,z2),y+2.2,'gantry',5,12)
    ring(s,'rock1 stub rock2',12,17,.8,.2,0,.8,1.1,gap=[math.pi,-2.4,1.2],x=6,z=50)
    Pd(s,'citygate 0 0 0 .01' if 0 else ''); Pd(s,'gate 13 -2 20 .8; banner 2 -1 0 .9; banner 14 12 0 .9; barricade 0 13 10; barricade -14 -13 80; barricade -4 -25 20; crates -36 -23 0; crates -29 -4 30 .8; crates -60 -20 90; tent -57 -3 90 .9; campfire -53 -14 0; lantern_post 0 -12 0; lantern_post -40 -10 90; lantern_post -50 0 200; lantern_post -26 16 240; lantern_post 0 38 200; well -32 21 0 1.2; rock2 -40 26 0; rock1 -24 28 0 1.1; pine_dead -46 -34 0; pine_dead 20 -34 0; pine_dead 26 40 0; pew -56 28 180 .8; crates -60 20 0 .7; statue -16 58 90 .8; stub -44 14 0 .7')
    foes(s,'spear@6,2:門の番;axe@11,9:門の番;reedknight@-8,-23:一の棚の霧に伏せる;reedknight@0,-17:一の棚の霧に伏せる;archer@-34,-6:樋の上から霧の動く所を撃つ;fogtoad@-36,-18:二の棚で霧を足す;axe@-29,-12:樋を運ぶ;elite!樋番のシラヌイ@-56,-16:三つの栓を守る;hound@-54,-4:眠る番犬zz;fogtoad@-30,17:井の縁で霧を吐く;hunter@-36,22:霧の中で足音を待つ;lurelight@-16,34:霧の道に灯を掲げる;netter@-56,22:樋番の弟子;spear@-14,30:霧の道の番')
    items(s,'weapon 霧払いの大団扇#ashi_kiridana_uchiwa@-58,-18|振ると霧が割れる。前の敵が一歩だけ下がる。;;charm 樋の栓#ashi_kiridana_sen@-32,-20|霧の中で受ける傷が減る。;;lore 樋番の札#ashi_kiridana_fuda@-58,26|「一を抜けば下が沈む。三を抜けば、下は無くなる」;;echo320 売り残しの霧@-35,24|;;flask 霧の搾り水@-60,-6|回復の器が一段濃くなる。霧を布で搾った水。')
    s.chime(-33,-14); s.m('fogdam',-33,-14,note='栓を抜くと霧が一段下へ流れ、上の段が晴れて下の段が埋まる。三段で合わせて一杯分しか無い')
    s.ent(18,0); s.arena=dict(x=6,z=50,w=14.5,l=13.5); return s
def dakigi():
    s=site('dakigi','抱き木の胎 ウブネ',62,-2152,176)
    s.pad(0,-42,16,14.5,3.6,7); s.disc(-14,14,27,4.2,8); s.pad(-15,15,8,8,.4,3.4); s.disc(-16,-9,5,3.9,4); 0
    cx,cz=-14,14
    for i in range(17): # 外の根の輪。戸口は東・北・南西
        t=i*2*math.pi/17+.1; 
        if min(abs((t-g+math.pi)%(2*math.pi)-math.pi) for g in(1.45,math.pi-.1,-.9))<.24: continue
        q=25+s.u(-1.2,1.2); s.put('mangrove',cx+q*math.sin(t),cz+q*math.cos(t),s.u(0,6),s.u(1.05,1.35),sink=.3)
    for i in range(9): # 内の輪
        t=i*2*math.pi/9-.2
        if min(abs((t-g+math.pi)%(2*math.pi)-math.pi) for g in(-1.7,.6))<.34: continue
        s.put('mangrove',cx+13.6*math.sin(t),cz+13.6*math.cos(t),s.u(0,6),s.u(.62,.78),sink=.2)
    s.stairs(-7.5,8.5,math.atan2(8,-8),.4,4.2) if 0 else None
    s.stairs(-24.6,16,-math.pi/2,.4,4.2); s.stairs(-10.6,23.8,.35,.4,4.2)
    Pd(s,'root_arch 11 10 85 .95; root_arch -13 -11.5 5 .9; root_arch -33 30 -50 .85; root_arch -14 33 90 .6; root_arch 4 24 40 .6; root_arch -34 6 100 .62; root_arch 3 -4 -40 .62; coffin -15 15 20 .8; coffin -12 18 80 .6; boat -18 11 40 .55; bones -11 12 0 .7; lantern_post 7 6 90; lantern_post -30 24 40; lantern_post -20 -5 160; crates -32 14 90 .7; pew -2 30 200 .7; crates 0 32 20 .7; net_rack -36 20 80 .8; reedhut -37 38 40 .9; well 12 -14 0 .9; willow 18 28 0; willow -52 36 0; mangrove -22 -56 0 1.1; mangrove 22 -54 0 1.2; mangrove 20 -30 0 .9; mangrove -21 -32 0; rock2 -18 -46 0; stub 17 -42 0 .7; grave -8 -56 10; grave 0 -57 0; grave 8 -56 350; banner -36 40 60 .6')
    s.gantry((-27,-2),(-3,-3),9.2,'gantry',5,12); s.put('ledge_stairs',6.2,1.5,math.radians(-55),1,y=3.4) if 0 else None
    for a in[('a','根の門',8,10,'LH','東の口。根が鳴る方へ枝が揺れる','同じ'),('b','巡り根',-33,14,'LH','輪の西側。外と内の輪の間','同じ'),('c','産着の洞',-2,29,'LH','輪の南。布の掛かった根','同じ'),('d','水の胎',-15,14,'L','木の真ん中の窪み。根の脈が見える','沈む。脈の光だけが水を通る'),('e','乳垂れの根',-14,-6,'LH','輪の北。木の汁が垂れる。西へ抜ける唯一の道','同じ'),('f','巣立ちの口',-31,28,'LH','南西の抜け口','同じ'),('g','抱く庭',0,-42,'LH','主。木が両腕を伸ばす','主。根が緩み、腕が長くなる')]: s.space(*a[:5],a[5],a[6])
    foes(s,'reedhands@6,14:門の根の間から出る手;axe@9,5:布を替えに来た者;rootman!門柱のオイネ@-34,10:根の一本のふりをする;leechrope@-36,18:巡り根に垂れる;leechrope@-28,-4:巡り根に垂れる;bogmother@-3,26:布を畳み続ける;hunter@-32,24:木の脈に耳を当てる;ashi_doro@-18,18*L:胎の底に伏せる;ashi_doro@-11,10*L:胎の底に伏せる;eelbell@-14,15*H:胎の水を回る;sporecap@-20,-8:木の汁に生える;sporecap@-10,-5:木の汁に生える;axe@-33,36:抜け口の番;spear@-38,33:抜け口の番')
    items(s,'weapon 臍の緒縄#ashi_dakigi_heso@-16,12*L|木の根で編んだ鞭。当てた相手を、手もとへ少し寄せる。;;charm 産着の端#ashi_dakigi_ubugi@-4,31|体力が半分より下の間、傷の戻りが早い。;;lore 根に彫った日付#ashi_dakigi_hi@-35,16|生まれた日が何百。亡くなった日は、木が覚えているので彫らない。;;echo270 胎の底の貝@-20,15*L|;;flask 木の乳@-15,-8|回復の器が一つ増える。白く、ぬるい。')
    s.chime(-14,-3); s.m('pulse',-15,14,r=9,note='鐘を打つと、脈の光が走る根だけが道を開ける。光の根は潮で入れ替わる'); s.gate(-33.4,29.4,math.radians(-52),3.2,'inside',jamb=.5)
    OP=[(cx+25*math.sin(t),cz+25*math.cos(t),k) for t,k in((1.45,3.),(-.9,1.75))]; s.gates[0].update(x=round(OP[1][0],2),z=round(OP[1][1],2),a=round(-.9,3)); fill(s,[(cx+12.6*math.sin(-.25),cz+12.6*math.cos(-.25)),(cx+25*math.sin(-.25),cz+25*math.cos(-.25))],m='barricade',wm=3.9); fill(s,[(cx+13.6*math.sin(q),cz+13.6*math.cos(q)) for q in(-.9,-.6,-.3)],m='barricade',wm=3.9); fill(s,[(cx+25*math.sin(i*math.pi/14),cz+25*math.cos(i*math.pi/14)) for i in range(29)],OP,m='barricade',wm=3.9); s.ent(20,10); s.ent(12,-30); s.arena=dict(x=0,z=-42,w=14,l=13); return s
def yakiba():
    s=site('yakiba','葦焼き場 ホムラダ',62,-1864,1464)
    s.pad(34,-14,17,16,5.8,6); s.pad(-16,-32,8,6,5.5,3); s.pad(-34,-12,12,9,6.0,4); s.pad(-38,14,13,10,6.6,4); s.pad(-20,36,11,8,5.6,4); s.pad(-52,-14,4,14,1.0,5,.1); s.way((-38,4),(-35,-3),4,6.2,3); s.way((-24,-14),(-17,-26),3,5.7,3); s.way((-32,22),(-25,30),3.4,6.0,3)
    s.way((-9,36),(-4,40),3,5.5,3); s.way((4,-14),(17,-14),4,5.6,3); s.stairs(-46.5,-10,math.pi/2,1.0,6.0); s.stairs(-49,6,math.atan2(9,8),1.0,6.5) if 0 else None; s.stairs(-50,8.5,math.atan2(4,8),1.0,6.6)
    for x,z,x2,z2 in((-50,24,-34,25),): fence(s,'net_rack barricade net_rack',(x,z),(x2,z2),(),4.4,.4,.95,.1)
    for x,z,k in((-40,-16,1.3),(-36,-10,1.1),(-30,-17,1.2),(-44,10,1.3),(-38,18,1.1),(-32,12,1.2),(-42,18,1.),(-34,6,1.),(-28,-8,1.)): s.put('campfire',x,z,0,k); s.light(x,z,1.,(1,.45,.15),7)
    for i,x in enumerate((-29,-23,-17,-11)): s.put('crucible',x,43,math.pi,s.u(.95,1.15),sink=.4); s.put('slag',x+2.6,40.5+s.u(-.6,.6),s.u(0,6),.6)
    s.gantry((-20,-36),(-20,-24.5),10.6,'gantry',5,12); s.stairs(-11.5,-30.4,math.pi*1.5,5.5,9.5) if 0 else None
    ring(s,'slag rock2 stub slag',13,17.6,.6,.1,0,.8,1.,gap=[-math.pi/2,2.4],x=34,z=-14)
    Pd(s,'reedhut -13 -37 180 1; crates -10 -28 20 .8; crates -21 -29 0 .7; cart 8 -20 30; cart -13 32 200; lantern_post -10 -24 160; barricade 14 -20 80; barricade 14 -8 100; chimney -34 45 0 .5 sink=1; crates -14 38 40 .8; bones -46 14 0; well -46 -26 0 .9; crates -50 -22 90 .6; pine_dead -58 24 0 .9; pine_dead 54 6 0; pine_dead 22 24 0 .9; rock1 -60 -30 0; stub 34 5 0 .8; banner 18 -30 0 .8; banner 50 -30 0 .8; column_fallen 40 -31 80 .8')
    for a in[('a','火番の小屋',-16,-31,'LH','風見の布と水桶','同じ'),('b','一の焼き筋',-34,-12,'LH','火が三筋。燃え尽きた筋だけ歩ける','縁の一筋が消えている'),('c','灰の原',-38,14,'LH','歩くと灰が舞い、敵も自分も見えなくなる','灰が濡れて重く、舞わない'),('d','炭焼きの竈',-20,36,'LH','四つの竈。開ける順で風が変わる','同じ'),('e','水落としの溝',-52,-14,'L','火を避けて行ける低い道','水が満ちて通れない。代わりに火が減る'),('f','風の口',-6,39,'LH','竈の裏から街道へ','同じ'),('g','燃え残りの輪',34,-14,'LH','主','主。輪の外側が濡れて狭い')]: s.space(*a[:5],a[5],a[6])
    foes(s,'axe@-19,-33:水桶を運ばない火番;spear@-12,-30:風見の番;reedknight@-38,-12:焼けた葦を背負う;reedknight@-30,-13:焼けた葦を背負う;lurelight@-40,-9:火の筋に混じる;hound@-42,14:灰に伏せる;hound@-36,17:灰に伏せる;axe!灰かぶりのクドラ@-33,15:灰の中から大きな熊手で掻く;monk@-22,34:竈の前で灰を読む;axe@-16,37:炭をくべる;diver@-52,-18*L:溝の泥に潜む;eelbell@-52,-12*H:溝を上がってきた;sporecap@-10,36:炭の山に生える;archer@10,-14:輪の口の番;elite@-28,38:竈の火を起こす頭')
    items(s,'weapon 灰掻き#ashi_yakiba_haikaki@-41,16|柄の長い熊手。地面を掻くと灰が立ち、相手の目が止まる。;;charm 湿し布#ashi_yakiba_shimeshi@-52,-22*L|火と煙の中で息が続く。;;lore 火番の日誌#ashi_yakiba_nisshi@-18,-35|「風が変わる前に消すこと。昨日も消さなかった」;;echo300 竈の奥の銭@-29,39|;;flask 竈の湯@-12,34|回復の器が一段濃くなる。灰の味。')
    s.chime(-18,-28); s.m('fire',-34,-12,rect=[12,9],note='火は風下へ進み、焼けた跡だけ歩ける。竈を開けると風が変わる。八つ数えて一筋進む'); fence(s,'wallb barricade wallb',(-32,27.5),(-8,27.5),(6,),4.6,.3,.85); fence(s,'wallb stub',(-32,28),(-32,45),(),4.6,.2,.85); fence(s,'wallb',(-8,28),(-8,45),(9,),4.6,.2,.85); fence(s,'wallb stub wallb',(-32,46),(-8,46),(),4.6,.2,.85); s.gate(-8,37,math.pi/2,3.2,'inside',jamb=0); s.YF=([(-26,27.5),(-8,27.5),(-8,46),(-32,46),(-32,27.5)],[(-8,37,1.75)])
    fill(s,*s.YF); fill(s,[(-41,-22.5),(-14,-22.5),(-14,27.5)],m='barricade',wm=3.9); fill(s,[(-47,2.4),(-22,2.4)],m='barricade',wm=3.9); fill(s,[(-32,27.5),(-27.5,27.5)],[(-29.7,27.5,2.4)]); s.ent(0,-28); s.ent(4,-14); s.arena=dict(x=34,z=-14,w=15,l=14); return s
def moguri():
    s=site('moguri','潜り寺 イキツギ',62,-2085,735); s.k['wsc']=1.2
    s.pad(17,-44,16,15,2.45,7); s.way((-5,-40),(2,-44),3,2.8,3); s.way((-47,-25),(-14,-26),2.6,3.3,3)
    rooms(s,'a,寺の口,-6,-25,8,7,3.4,LHo,瓦の上から降りる口,瓦の先だけが水から出る;b,沈み廊,-8,2,5,8,.3,L,腰まで濡れた壁。泡の筋が残る,沈む;c,息継ぎの間,17,3,10,8,.1,L,天井に息の溜まり。泡が上がる,沈む;d,乾いた経蔵,42,2,6,7,3.5,LH,低い所から上がる。縄の近道,島のように残る;e,鐘の底,16,30,10,8,-.4,L,逆さの鐘の中に品,沈む;f,数え部屋,-12,28,8,7,.1,L,息の数が壁に,沈む;p,縄場,42,-15,5,3,3.4,LHo,経蔵から堂へ降りる近道,同じ',
      'a-b stairs L;b-c door L;c-d stairs L;c-e stairs L;e-f stairs L;f-b stairs L;d-p door:inside',wk=('wallb','wall'),tall=.35,wsc=1.1); seal(s,'d',0); seal(s,'c'); fill(s,[(26.6,-1.1),(36.4,-1.1)]); fill(s,[(26.6,5.1),(36.4,5.1)])
    s.way((42,-16),(38,-26),2.4,3.3,3); s.way((38,-26),(30,-34),2.6,2.9,3)
    s.space('g','水面の堂',17,-44,'LH','主。床の水が引き、泡が土から出る','主。床に薄い水。泡が先に上がる')
    s.put('sunken_hall',17,3,math.pi/2,.62,y=-.6) if 0 else None
    Pd(s,'roof_ruin -6 -19 0 .9 sink=1; roof_ruin 21 9 80 .8; column_fallen 12 7 60 .7; column_fallen 21 25 20 .7; bell 16 33 0 2.2 rz=180 y=3; pier 10 -3 0 .7; pier 24 -3 0 .7; pier 10 25 0 .7; pier 23 36 0 .7; statue 16 37 180 .8; coffin -15 31 80 .9; coffin -9 31 90 .9; pew -14 24 0 .8; crates 45 5 0 .8; crates 40 6 40 .7; pew 42 -1 180 .8; lantern_post -12 -21 100; lantern_post 37 -2 90; net_rack -16 -30 40; boat -1 -31 30 .9; mangrove -28 -8 0; mangrove -30 20 0 1.1; mangrove 36 44 0; mangrove 52 -14 0; willow -20 -44 0; rock2 -24 34 0; bones -5 5 0 .7')
    ring(s,'stub pier stub rock2',12,16.8,.5,.15,0,.7,1.,gap=[-1.3,.9,-1.8],x=17,z=-44)
    foes(s,'diver@-8,4*L:廊の壁に貼りつく;diver@-7,-3*L:廊の壁に貼りつく;ashi_tsubo@14,6*L:息の壺をかぶる;ashi_tsubo@20,1*L:息の壺をかぶる;elite!長息のトモヅナ@17,31*L:逆さの鐘の番;reedhands@-13,30*L:数えた壁から出る手;eelbell@17,4*H:天井の息を取りに来る;eelbell@-8,2*H:廊を泳ぐ;cormorant@42,3:経蔵の屋根で羽を乾かす;monk@43,-2:経を読む;axe@-9,-28:潜り手の草履を揃える;spear@-2,-23:潜り手を数える;waterrunner@4,28*H:沈んだ寺の上を走る')
    items(s,'weapon 息綱#ashi_moguri_ikizuna@17,28*L|石の錘を付けた長い綱。投げた錘のある所まで、体を引ける。;;charm 天井の息#ashi_moguri_tenjou@21,4*L|沈み始めてから、もう一度だけ岸を探せる。;;lore 息の数#ashi_moguri_kazu@-15,27*L|「四百で会えた。五百で話せた。六百は、まだ」;;echo320 潜り手の草履代@24,33*L|;;flask 経蔵の雨水@45,1|回復の器が一つ増える。一度も海に触れていない水。')
    s.chime(-6,-22); s.m('airpocket',17,3,r=5,note='引き潮で入り、天井の息の溜まりを覚える。満ち潮の泡が、その場所を外から示す')
    s.ent(-16,-26); s.ent(-1,-41); s.arena=dict(x=17,z=-44,w=14.5,l=13.5); return s
def sagidou():
    s=site('sagidou','鷺寄せの堂 シロガタ',62,-1368,720)
    s.pad(-2,32,16,15,2.6,7); s.disc(36,26,14,3.8,7); s.pad(34,0,11,8,2.0,5); s.pad(24,54,10,7,3.8,4); s.disc(-6,3,7,3.4,5); s.pad(52,8,5,9,.4,5)
    s.way((-6,8),(-4,18),3,3.0,4); s.way((14,30),(24,28),3,3.2,3); s.way((34,8),(35,14),3,2.8,3); s.way((32,38),(27,48),3,3.8,3); s.way((14,52),(6,46),3,3.2,3); s.way((44,2),(48,4),3,1.4,3); s.way((-1,1),(24,1),2.6,2.9,4)
    s.put('lighthouse',37,27,math.radians(250),.82,sink=.3)
    for i in range(16): # 囮の鷺：白く塗った杭
        t=i*.42; q=7+i*.95; s.put('stub' if i%3 else 'pier',34+q*math.sin(t)*.95,0+q*math.cos(t)*.62,s.u(0,6),s.u(.42,.6),sink=.2)
    ring(s,'stub rock3 net_rack stub',12,16.6,.5,.2,0,.7,.95,gap=[math.pi,1.7,1.0],x=-2,z=32)
    Pd(s,'gate -5 10 0 .7; reedhut 22 57 200 1; crates 28 58 0 .8; crates 18 56 30 .7; crucible 30 52 0 .6; net_rack 32 57 80; net_rack 17 49 20 .9; boat 51 12 10 .9; boat 54 3 30 .8; mangrove 58 20 0; mangrove 46 -10 0 .9; willow 44 46 0; willow -20 14 0; lantern_post 24 24 90; lantern_post 28 46 200; lantern_post -10 -1 60; coral_a 26 4 0 .4; coral_a 41 6 0 .45; statue 45 33 250 .8; statue 30 19 60 .7; bones 49 6 0 .7; banner 29 33 90 .9; rock2 50 42 0; stub 8 56 0 .7; pew -10 4 90 .8')
    for a in[('a','手水場',-6,3,'LH','白い粉の桶。塗ると鳥が逃げない','同じ'),('b','囮の浅瀬',34,0,'LH','白い杭が十六。一本だけ息をしている','膝まで水。影が本数より一つ多い'),('c','塔の底',36,25,'LH','塔の中。上から羽が降る','同じ'),('d','餌の溝',52,8,'L','小魚の骨。塔の裏へ回る','沈む'),('e','白塗りの小屋',24,54,'LH','囮を作る者の仕事場','同じ'),('f','塔裏の巣',46,28,'LH','人の衣で編んだ巣','同じ'),('g','立ち姿の庭',-2,32,'LH','主。動かない影が並ぶ','主。水に影が映り、数が倍になる')]: s.space(*a[:5],a[5],a[6])
    foes(s,'heron@30,-3:白い杭に混じる;heron@40,3:白い杭に混じる;heron@22,-6:白い杭に混じる;axe@-9,6:粉を練る;hunter@36,28:塔の底で羽音を数える;archer@40,20:塔の戸口から撃つ;netter!白粉のオトリ@22,51:囮を塗り続ける;axe@27,55:杭を削る;uso@50,10*L:溝の魚を盗む;uso@54,6*L:溝の魚を盗む;stilt@46,-2*H:囮の間を歩く;cormorant@47,31:巣を守る;cormorant@44,35:巣を守る;leechrope@43,44:柳に垂れる'.replace('uso@','ashi_kawauso@'))
    items(s,'weapon 囮の杭#ashi_sagidou_kui@24,56|白く塗った槍。止まって構えている間、敵が見失いやすい。;;charm 白粉#ashi_sagidou_oshiroi@-8,1|三つ数えて動かずにいると、最初の一太刀が重くなる。;;lore 囮作りの寸法#ashi_sagidou_sunpou@21,53|「首は少し傾ける。まっすぐなのは本物だけ」;;echo290 巣の光り物@47,27|;;flask 朝露の椀@33,29|回復の器が一段濃くなる。塔のてっぺんから落ちる滴。')
    s.chime(36,22); s.m('decoy',34,0,r=16,note='止まって五つ数えると、囮の間で一体だけ首を動かす。走ると全部が止まる'); fence(s,'net_rack stub net_rack wallb',(17,11),(17,60),(18.5,),4.4,.4,.95); s.gate(17,29.5,-math.pi/2,3.2,'inside',jamb=0); s.SF=([(17,11),(17,60)],[(17,29.5,1.75)])
    fill(s,*s.SF,m='barricade',wm=3.9); fill(s,[(17,11.5),(42.4,11.5)],m='barricade',wm=3.9); fill(s,[(47,11.5),(49,18)],m='barricade',wm=3.9); s.ent(-14,-4); s.ent(6,-14); s.arena=dict(x=-2,z=32,w=14,l=13.5); return s
def hakari():
    s=site('hakari','目方の関所 ツリアイ',64,-1488,-968); s.k['wsc']=1.2
    s.pad(38,-14,17,16,7.2,8)
    rooms(s,'a,荷改めの庭,12,16,8,7,5.8,LHo,荷を下ろす台。秤が鳴るまで待つ,同じ;b,石積みの間,12,-9,8,7,6.6,LH,目方を足す石。持つほど遅く、橋は沈む,石が濡れて重い;c,皿の橋の手前,10,-34,9,8,6.6,LH,大皿が二枚、谷に下がる,皿に水が溜まり、手前が下がる;d,銭蔵,-16,-36,8,7,5.6,LH,渡し賃の鍵の内。払えなかった者の品,同じ;e,番頭の高座,36,-44,9,8,8.8,LH,橋の向こう。関所の全部が見える,同じ;f,量られた者の列,-14,-10,8,6,5.0,LH,軽い順に並ぶ石像,同じ',
      'a-b stairs;b-c door;c-e stairs;c-d gate:key:ashi_83_kaibaka_kagi;f-b gate:inside;d-f stairs',wk=('wall','wallb'),tall=.7,wsc=1.15); seal(s,'d',0); seal(s,'f',1); fill(s,[(-18.1,-29.6),(-18.1,-15.4)]); fill(s,[(-11.9,-29.6),(-11.9,-15.4)])
    s.way((38,-36),(38,-30),3.4,8.0,3); s.way((20,16),(30,4),3,6.4,4)
    s.space('g','釣り合いの庭',38,-14,'LH','主。荷を預ける皿が三つ','主。皿の一つが水に沈む')
    ring(s,'chain_post stub chain_post rock2',12,17.6,.5,.12,0,.8,1.,gap=[math.pi,.6,-.6],x=38,z=-14)
    Pd(s,'gantry 12 21 90 .7; chain_post 6 11 0 .8; chain_post 18 11 0 .8; crates 7 20 0; crates 17 20 30 .8; cart 14 26 90; rock3 7 -12 0 .8; rock3 9 -13 30 .7; rock3 16 -5 60 .8; rock3 17 -7 0 .6; crates 6 -30 0 .8; chain_post 4 -38 0 1; chain_post 17 -28 0 1; crates -21 -39 0; crates -20 -33 40 .9; crates -11 -40 80 .7; statue -19 -12 90 .5; statue -16 -12 90 .65; statue -13 -12 90 .8; statue -9 -12 90 1; pew 36 -48 0 1; banner 30 -50 0 1; banner 43 -50 0 1; crates 42 -40 20 .8; lantern_post 5 16 90; lantern_post 19 -12 200; lantern_post 16 -40 250; lantern_post -9 -32 120; lantern_post 29 -38 60; butt_tower 52 -46 10 .7 sink=1; pine_dead -26 -22 0; pine_dead 62 6 0; rock1 -28 6 0 1.1; barricade 22 22 60')
    foes(s,'axe@9,13:荷を量る;spear@16,17:荷を量る;giant@11,-10:石を積む。重さで床が鳴る;axe@7,-34:皿の綱を引く;archer@14,-37:皿の上を狙う;ashi_tsubo@-18,-35:銭を数える;crabhelm@-13,-38:銭箱を殻にする;elite!番頭のツリガネ@36,-45:高座で目方を読み上げる;netter@41,-42:払えない者を捕る;axe@-17,-9:像を並べ替える;hunter@-10,-8:軽い足音を聞き分ける;bogboar@-24,8:荷の芋を盗みに来た;hound@24,10:庭の番犬')
    items(s,'weapon 分銅の両手#ashi_hakari_fundou@36,-42|大きさの違う二つの分銅。重い方で受け、軽い方で打つ。;;charm 番頭の耳かき#ashi_hakari_mimikaki@-18,-38|荷の重さが、少しだけ軽く量られる。;;lore 目方の帳面#ashi_hakari_cho@39,-46|「戻った者は、みな少し軽い。何を置いてきたかは書かず」;;echo340 未払いの山@-20,-36|;;flask 釣り合いの水@12,-37|回復の器が一つ増える。皿の片方にだけ溜まる水。')
    s.chime(12,12); s.m('scale',11,-34,note='大皿二枚。石か敵の重さを片方へ乗せ、もう片方を橋の高さにする')
    s.ent(2,20); s.ent(10,30); s.arena=dict(x=38,z=-14,w=15,l=14); return s
def tsunaba():
    s=site('tsunaba','綱場の大屋 ナガヨリ',66,-1896,-984)
    s.pad(14,-10,16,16,3.7,6); s.pad(-34,-6,7.5,50,3.8,5); s.pad(-14,34,12,8,3.6,4); s.pad(-14,-50,10,8,3.9,4); s.pad(-54,12,8,8,.4,4); s.way((-26,34),(-22,34),3,3.7,3); s.way((-26,-50),(-22,-50),3,3.8,3); s.way((-12,-43),(2,-25),3,3.8,3); s.way((-8,28),(4,8),3,3.7,3); s.stairs(-42.2,12,math.pi/2,.4,3.8); s.way((-54,20),(-48,38),2.6,2.0,4); s.way((-48,38),(-41,38),3,3.6,3)
    for i in range(9): # 百尺の長屋：柱の列と、張られた綱
        z=-52+i*11.4
        for q in(-41.6,-26.4): s.put('pier' if i%2 else 'stub',q+s.u(-.2,.2),z,s.u(0,6),s.u(.62,.85),sink=.3)
    fence(s,'wallb net_rack wall',(-42,-57),(-42,44),(17,69,95),5.2,.15,.86,.12); fence(s,'net_rack wallb wallb',(-26,-57),(-26,44),(7,47,91),5.2,.15,.86,.15); fence(s,'wallb',(-42,-57.5),(-26,-57.5),(),5.2,.1,.86); fence(s,'wallb',(-42,45),(-26,45),(),5.2,.1,.86)
    for z,k in((-44,.8),(-24,.75),(-2,.85),(20,.75),(38,.8)): s.put('roof_ruin',-34,z,s.u(-.06,.06),k*1.45,y=5.4+s.u(-.2,.3),rz=s.u(-.05,.05))
    for x,z in((-38,-50),(-30,-30),(-38,-10),(-30,12),(-38,32)): s.put('chain_post',x,z,s.u(0,6),.75)
    ring(s,'chain_post stub net_rack chain_post',12,17,.5,.1,0,.8,1.,gap=[math.pi*.8,-.5,1.5],x=14,z=-10)
    Pd(s,'crates -30 -48 0 .9; crates -38 2 90 .8; crates -30 26 20 .8; cart -34 -36 0 .8; pew -31 4 90 .8; crates -18 37 0; crates -10 38 30 .9; crates -16 31 0 .7; net_rack -7 33 90; crucible -18 -53 0 .7; crucible -10 -54 0 .7; reedhut -8 -48 250 .9; net_rack -58 8 80; boat -54 15 10 .9; crates -50 7 0 .7; lantern_post -30 -54 0; lantern_post -38 -20 90; lantern_post -30 18 270; lantern_post -20 29 60; lantern_post -6 -44 200; lantern_post 28 6 230; mangrove -62 24 0 .9; willow -4 48 0; willow 22 -46 0 .9; stub -48 30 0 .7; banner 0 -28 40 .9; barricade 0 14 60')
    for a in[('a','縒り始めの口',-34,38,'LH','綱の端が十二本。どれかが奥とつながる','同じ'),('b','長屋の中',-34,2,'LH','張った綱が膝と首の高さ。切ると先で物が落ちる','綱が濡れて縮み、壁が内へ引かれる'),('c','長屋の奥',-34,-48,'LH','巻き取りの大車','同じ'),('d','麻晒しの池',-54,12,'L','綱の材料を沈めた池。裏へ回る','沈む'),('e','油炊きの釜場',-14,-50,'LH','綱に染みる油','同じ'),('f','荷綱の置き場',-14,34,'LH','積んだ綱の上から長屋を覗く','同じ'),('g','引き合いの庭',14,-10,'LH','主。床に綱が四本','主。綱が濡れて重く、引く力が増す')]: s.space(*a[:5],a[5],a[6])
    foes(s,'axe@-36,34:縒り手;axe@-31,30:縒り手;spear@-34,14:綱の張りを見る;ashi_sao@-32,-4:綱を渡って来る;ringer@-37,-14:綱の唸りで合図する;hunter!縒り頭のナガオ@-33,-26:綱に手を当てて足音を聴く;reedknight@-36,-46:奥の綱に葦を足す;leechrope@-31,-46:梁から綱のふりで垂れる;diver@-55,14*L:麻の下に潜む;diver@-51,9*L:麻の下に潜む;axe@-12,-52:油を炊く;elite@-16,-48:釜の火を守る頭;archer@-12,33:荷綱の山の上の見張り;eelbell@-54,12*H:麻の間を泳ぐ;netter@-17,36:荷綱を網に変える')
    items(s,'weapon 縒り鉤#ashi_tsunaba_yorikagi@-36,-52|綱を縒る鉤。掛けた相手を回し、背を向けさせる。;;charm 張り綱の耳#ashi_tsunaba_mimi@-38,-12|触れている壁の向こうの足音が、数で分かる。;;lore 長さの帳面#ashi_tsunaba_cho@-15,37|「沖の舟まで百尺。昨日も百尺足りず」;;echo300 麻の底の銭@-56,10*L|;;flask 釜場の白湯@-12,-46|回復の器が一段濃くなる。油の匂いがしない一杯。')
    s.chime(-34,-20); s.m('rope',-34,2,rect=[7,44],note='綱を一本切ると、同じ綱の先の物が動く。先は屋根・戸・足場・敵の足。どれとつながるかは唸りの高さで分かる'); s.gate(-26,-10,math.pi/2,3.2,'inside',jamb=0); s.TF=([(-26,-57),(-26,44)],[(-26,-10,1.75),(-26,34,2.6),(-26,-50,2.6)])
    fill(s,*s.TF); fill(s,[(-42,-57),(-42,44)],[(-42,12,2.6),(-42,38,2.4)]); fill(s,[(-42,-57.5),(-26,-57.5)]); fill(s,[(-42,45),(-26,45)]); s.ent(-20,34); s.ent(4,14); s.arena=dict(x=14,z=-10,w=14.5,l=14.5); return s
ALL=[koegura,kaeru,kanenuma,kiridana,dakigi,yakiba,moguri,sagidou,hakari,tsunaba]
if __name__=='__main__':
    lib.W['h'][:]=np.load('h1.npy'); only=sys.argv[1:]
    from PIL import Image
    for f in ALL:
        if only and f.__name__ not in only: continue
        try: s=f()
        except Exception as e: print('✗',f.__name__,repr(e)); (only and __import__('traceback').print_exc()); continue
        try: e,i=check(s)
        except Exception as x: print('✗',s.id,repr(x)); import traceback; traceback.print_exc(limit=3); continue
        print(s.id,s.name,'部品',len(s.build),'敵',len(s.foes),'間',len(s.spaces),i,'\n    '+'\n    '.join(e) if e else ''); draw(s,f'pl_{f.__name__}.png',620)
