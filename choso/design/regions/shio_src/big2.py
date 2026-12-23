from lib import *
def arena(s,x,z,w,l,fog=None): s.d['arena']=dict(x=x,z=z,w=w-2,l=l-2,**({'fog':fog} if fog else {}))
def sp(s,*L): s.d['spaces']=[dict(name=n,x=x,z=z,y=y,tide=t) for n,x,z,y,t in L]
def walls(s,x0,z0,x1,z1,gaps={},m='wall',alt='wallb',p=.45,sink=.4):
    """矩形を壁で囲む。gaps は辺 n,s,w,e ごとの [(始,終)]（辺の始点からの m）"""
    for e,q in dict(n=(x0,z0,x1,z0),s=(x0,z1,x1,z1),w=(x0,z0,x0,z1),e=(x1,z0,x1,z1)).items():
        L=math.hypot(q[2]-q[0],q[3]-q[1]);c=0.
        for g0,g1 in sorted(gaps.get(e,[]))+[(L,L)]:
            if g0-c>1.5:
                t0,t1=c/L,g0/L;s.line(m,q[0]+(q[2]-q[0])*t0,q[1]+(q[3]-q[1])*t0,q[0]+(q[2]-q[0])*t1,q[1]+(q[3]-q[1])*t1,alt=alt,p=p,sink=sink,j=.05)
            c=g1
def make():
    # ================= 折れ橋
    s=Site('shio_viaduct','折れ橋','dungeon',206,1540,78,'澪を高くまたぐ石の橋が、まん中で落ちている。欄干の上を人影が行き来する',
     '上は射手の一直線、下は橋脚のあいだの泥。落ちた所の両側に階段があり、一本の橋を上・下・上と縫って渡る。下にいる間ずっと、上の敵の足音が頭の上を歩く','落ちた所の下に荷車が三台。攻められて落ちたのではない。渡っている者ごと、内から落とされた',
     ['LP-05','LP-07','LP-09','LP-16'],['AP-01','AP-41'],low='橋の下を歩ける。荷車のあいだに泥潜りと蟹が伏せる',high='下の道は沈み、落ちた所の踊り場どうしを平底船がつなぐ',landmark=(15,560),est=8)
    P=s.pad;P(0,4,.1,rect=(60,30),e=10);P(-62,0,8,rect=(10,8),e=14);P(66,0,8,rect=(18,18),e=2)
    P(-12,0,8,rect=(2,4),e=2);P(10,0,8,rect=(2,4),e=2);P(-13,16,4,rect=(3,4),e=2);P(9,16,4,rect=(3,4),e=2);P(-2,16,-.6,rect=(6,6),e=1);P(-10,16,2.8,rect=(.5,4),e=1);P(6,16,2.8,rect=(.5,4),e=1);P(56,32,4,rect=(7,6),e=7)
    for x in(-42,-22,18,38): s.put('bridge',x,0,PI/2,y=8)
    for x in(-13,9.5): s.put('stairs',x,8.5,PI,y=4);s.put('stairs',x,24.5,PI,y=0)
    s.put('stairs',56,22.5,PI,y=4);s.hulk(-2,16,PI/2,-.6)
    s.line('wallb',-72,-8,-53,-8,sink=.4);s.line('wallb',-72,8,-53,8,sink=.4);walls(s,48.6,-17,84,17,dict(w=[(13,21)],s=[(4.6,10.2)]))
    s.gate('stair',56,17.2,0,4,'inside','広場の側から開く。下の鐘への近道');s.bell(58,34,-2.6,'橋の下の鐘')
    s.put('gate',-56,0,PI/2,.95,sink=.3);s.put('cart',-3,5,.6,rx=.5,sink=.4);s.put('cart',1,-5,2.2,rz=.6,sink=.3);s.put('cart',-6,-9,1.2,rx=-.4,sink=.4);s.put('column_fallen',2,1,.8,.9,sink=.3);s.put('column_fallen',-5,-3,2.1,.8,sink=.4);s.scatter(['rock1','rock3','rock2'],8,(-46,44,-14,-6),keep=8,sc=(.6,1.1))
    for x,z in((-48,1.6),(-30,-1.6),(24,1.6),(42,-1.5)): s.put('crates',x,z,s.R.uniform(0,6),.6,y=8.4)
    s.put('banner',52,-15,.3);s.put('banner',52,15,.1);s.put('statue',81,0,-PI/2,1.1);s.put('coffin',72,-13.6,.2);s.put('barricade',-34,.8,PI/2,.8,y=8.6);s.put('lantern_post',50,28,.4);s.put('bones',6,8,.4);s.put('torch',46.6,-1.8,0,y=8.1)
    F=s.foe;F('spear',-58,2.4,-1.6,'橋詰の番');F('backpullers',-38,0,-1.6,'欄干のあいだを背合わせで塞ぐ');F('archer',22,0,-1.6,'落ちた所の向こうから撃つ');F('axe',30,.6,-1.6,'射手の守り');F('diver',-4,-6,0,'荷車の陰の泥','sleep','low');F('saltcrab',18,-8,1.,'橋脚を抱く塩負い蟹','idle','low');F('funamushi',-25,7,0,'橋脚の根もとの群れ','idle','low');F('bonegull',-20,-3,0,'欄干に止まる');F('boss_shio_lancer',74,0,-PI/2,'広場の端で槍を伏せる')
    I=s.item;I('echo',-30,1.4,'echo',value=170,y=8.7);I('rein',14,1.6,'charm','切れた手綱','切り口が、自分の側にある。',stat='st',y=8.4);I('axle',-6,-11,'lore','荷車の車軸','三台とも、同じ所が折れている。');I('spur',80,-12,'weapon','折れ槍','柄の半分が、橋の下に落ちた。')
    s.light(50.6,2.4,28);arena(s,66,0,18,17)
    sp(s,('西の橋詰',-60,0,8,'both'),('上の道',-36,1,8.6,'both'),('落ちた所の踊り場',-13,16,4,'both'),('橋の下',-30,8,.1,'low'),('向こうの踊り場',9,16,4,'both'),('向こうの上の道',30,-1,8.6,'both'),('橋上の広場',62,6,8,'both'),('橋の下の鐘',56,32,4,'low'))
    # ================= 七隻の墓場
    s=Site('shio_hulks','七隻の墓場','dungeon',1120,1660,60,'傾いた船が七隻、円く舳先を寄せ合う。帆柱の代わりに桟橋が船と船を渡している',
     '船のあいだの低い迷路と、船の高さで渡る桟橋の輪。輪のまん中は船の腹に囲まれた空き地で、低い側からは一つの腹を通り抜けないと入れない','船はどれも舳先を内に向ける。座礁ではない。漕いで集まり、ここで錨を下ろした',
     ['LP-04','LP-06','LP-07','LP-15'],['AP-01','AP-40'],low='船のあいだの底を歩き、折れ船の腹を抜けて空き地へ入る',high='空き地も迷路も沈み、桟橋の輪と三つの小島だけで回る',landmark=(16,600),est=8)
    P=s.pad;P(0,0,.1,rect=(48,46),e=12)
    for x,z in((-34,-20),(6,-40),(36,-6)): P(x,z,3.6,rect=(6,6),e=2)
    for x,z,a in((-23,-26,dirA(29,-14)),(21.6,-23.6,0.)): pass
    for i in range(3): s.put('jetty',-23+i*10,-22-i*.0,PI/2,y=2.0)            # 島Aから東へ
    P(4,-22,3.6,rect=(3,4),e=2);s.put('jetty',4,-31,0,y=2.0)
    for i in range(3): s.put('jetty',12+i*8.2,-20,PI/2,y=2.0)
    P(36,-20,3.6,rect=(4,4),e=2);P(36,-14,3.6,rect=(3,3),e=2)
    P(-23.4,10.8,2.35,r=2.4,e=2.6);P(23.2,14.3,2.2,r=2.4,e=2.6);s.put('ship_broken',-27,14,2.3,1.05,y=-.2);s.put('ship_broken',26,18,-2.5,1.,y=-.19);s.put('wreck',-6,27,PI+.1,1.05,sink=.8,rz=.2);s.put('wreck',-30,-4,1.35,.9,sink=.7,rz=-.25);s.put('wreck',30,6.5,-1.5,.8,sink=.7,rz=.2);s.put('wreck',12,27,-2.9,.95,sink=.8,rz=-.18);s.put('ship_broken',-4,-24,.0,.8,y=-.5) if False else s.put('wreck',-14,-15.5,.75,.8,sink=.8,rz=.15)
    s.line('barricade',10,-14.5,24,-13,step=4,sink=.1);s.scatter(['crates','rock1','boat','chain_post'],16,(-44,44,-44,44),keep=8,sc=(.6,1.),avoid=[(0,2,19),(-34,-20,10),(6,-40,10),(36,-6,10),(4,-22,8),(36,-20,8),(-27,14,13),(26,18,13),(-6,27,13),(12,27,12),(-30,-4,12),(30,6,11),(-14,-16,10),(-10,-22,14),(20,-20,14),(17,-14,9)],tilt=.15)
    s.put('stairs',-44.5,-20,PI/2,y=-.4);s.bell(8,-42,.2,'七隻の鐘');s.put('lantern_post',2.6,-43,.4);s.put('tent',9,-37,2.8);s.put('crates',-37,-24,.3,y=3.6);s.put('banner',38,-9,1.2,y=3.6);s.put('net_rack',39,-3,PI/2,.8,y=3.6);s.put('stairs',14.6,-41,-PI/2,y=-.4) if False else s.put('stairs',6,-50.5,0,y=-.4);s.put('giant_anchor',-10,11,.4,.6,sink=.3);s.put('giant_anchor',11,-6,2.2,.55,sink=.3)
    F=s.foe;F('archer',-20,-22,.6,'桟橋の輪の射手');F('axe',36,-7,-1.6,'東の小島の番');F('netter',-38,20,1.4,'船の陰で網を構える','idle','low');F('saltcrab',30,34,-2.4,'船腹をかじる塩負い蟹','idle','low');F('axe',-28.6,15.5,2.3,'折れ船の腹の中','idle','low');F('funamushi',3,38,0,'船底のたまり水の群れ','idle','low');F('potocto',-20,30,0,'壺に入る','sleep','low');F('potocto',18,34,0,'沈んだ迷路を泳ぐ','idle','high');F('elite',18,-20,1.6,'桟橋の輪を守る水夫長',named='舫のイワオ') if False else F('elite',25,-20,-1.6,'桟橋の輪を守る水夫長',named='水夫長 二本舵');F('boss_shio_captain',0,4,PI,'空き地のまん中で舵輪を抱く','kneel','low')
    I=s.item;I('oarlock',37,-3,'charm','七つ目の櫂受け','ほかの六つより、すり減りが浅い。',stat='st',y=3.6);I('hold',-25,12,'weapon','船大工の鉤棒','引くためではなく、寄せるための鉤。');I('echo',36,-20,'echo',value=200,y=3.6);I('knot',8,-36,'lore','解けない結び','両側から、同時に引いて締めた結び。',y=3.6)
    s.light(3,6,-43);arena(s,0,2,15,15)
    sp(s,('西の小島',-34,-17,3.6,'both'),('桟橋の輪',-13,-22,3.6,'both'),('鐘の小島',4,-39,3.6,'both'),('東の小島',34,-6,3.6,'low'),('船のあいだ',-42,8,.1,'low'),('まん中の空き地',0,6,.1,'low'))
    # ================= 二重の升（囲い堀）
    s=Site('shio_moat','塩守の囲い堀','dungeon',-180,1560,64,'白い原に、低い城壁が四角く二重に立つ。内側の壁のほうが高い',
     '外の壁の上を歩いて、内の壁の入り口を探す。入り口は堀の底にしか無い。引けば底を歩き、満ちれば堀に浮いた船で壁の途中へ直接渡る。同じ堀が、壁にも橋にもなる','堀の内側だけに爪の跡のような欠けが並ぶ。守られていた者は、外へ出ようとしていた',
     ['LP-05','LP-07','LP-16','LP-20'],['AP-01','AP-36'],low='堀の底へ階段で降り、内の壁の石段を上る',high='堀が満ち、東に浮いた船が内の壁へ直接渡る',landmark=(10,420),est=8)
    P=s.pad;P(0,0,.1,rect=(58,58),e=8);P(0,0,3.6,rect=(46,46),e=2);P(0,0,-.4,rect=(34,34),e=2);P(0,0,3.6,rect=(16,16),e=2);P(26,0,-.6,rect=(6,6),e=1);P(18,0,2.8,rect=(.5,4),e=1);P(34,0,2.8,rect=(.5,4),e=1)
    s.hulk(26,0,PI/2,-.6);P(-4,-50,3.2,rect=(4,3),e=5);s.put('stairs',-8,-31.5,PI,y=-.4);s.put('stairs',10,20.5,PI,y=-.4)
    E=s.edge
    E(-46,-46,46,-46,0,-1,3.6,'parapet',gaps=[(37,47)]);E(46,-46,46,46,1,0,3.6,'parapet');E(-46,46,46,46,0,1,3.6,'parapet');E(-46,-46,-46,46,-1,0,3.6,'parapet')
    E(-36,-36,36,-36,0,1,3.6,'flush',gaps=[(24.6,31.4)]);E(36,-36,36,36,-1,0,3.6,'flush',gaps=[(30,42)]);E(-36,36,36,36,0,-1,3.6,'flush');E(-36,-36,-36,36,1,0,3.6,'flush')
    walls(s,-15.4,-15.4,15.4,15.4,dict(s=[(22.4,28.4)],e=[(12,19)]),alt='wall',p=0)
    for x,z in((-41,-41),(41,-41),(41,41),(-41,41)): s.put('butt_tower',x,z,0,.62,sink=.6)
    for x,z,a in((-41,-20,.2),(-20,41,1.4),(30,-41,.4),(41,24,2.)): s.put('crates',x,z,a)
    s.put('tent',-41,28,1.6);s.put('campfire',-41,22,0);s.put('barricade',-30,-41,PI/2);s.put('barricade',8,41,PI/2);s.put('statue',0,-13,0,1.1);s.put('well',40,-26,.2);s.put('bones',-24,-24,.4);s.put('bones',24,20,1.);s.put('boat',-24,20,.7,rz=.2);s.put('cart',14,41,1.6);s.put('banner',38,8,-PI/2);s.put('banner',38,-8,-PI/2);s.bell(41,10,-PI/2,'囲い堀の鐘');s.scatter(['salt_pillar','rock3'],8,(-32,32,20,32),keep=6,sc=(.35,.6),avoid=[(10,24,8)])
    F=s.foe;F('spear',20,-41,1.6,'上がり口の番');F('axe',-41,25,.4,'火のそば','kneel');F('archer',-18,-41,1.6,'壁の上を縦に射る');F('rakeman',-6,-24,0,'堀の塩を掻き寄せる',tide='low');F('diver',24,-22,0,'堀の角の泥','sleep','low');F('diver',-24,26,0,'堀の角の泥','sleep','low');F('lamphermit',12,41,-1.6,'南の壁の上で灯を向ける');F('potocto',-26,0,0,'満ちた堀を泳ぐ','idle','high');F('boss_shio_gatekeeper',0,-6,0,'像の足もとで戸を背負う')
    I=s.item;I('key',30,-26,'flask','堀の底の壺','口を、内側から塞いである。');I('claw',-13,12,'charm','欠けた爪石','指を当てる所が五つ。',stat='at');I('echo',40,40,'echo',value=200);I('pole',-39,-38,'weapon','囲いの門柱棍','二人で持つ太さ。')
    s.light(-41,.6,22);arena(s,0,0,15,15)
    sp(s,('外の壁の上',-41,0,3.6,'both'),('北の壁の上',0,-41,3.6,'both'),('堀の底',-26,-10,-.4,'low'),('船の渡し',26,0,2.87,'high'),('内の囲い',4,8,3.6,'both'))
    # ================= 沈み三堂
    s=Site('shio_halls','沈み三堂','dungeon',-900,1180,66,'同じ形の大屋根が三つ、だんだん低くなりながら地面へ沈んでいく',
     '三つの堂は同じ造りで、床だけが順に低い。一つ目は乾き、二つ目は足首、三つ目は膝まで水がある。同じ間取りを三度通りながら、使える動きが一つずつ減っていく','長椅子の向きが堂ごとに違う。祭壇を向き、次に出口を向き、最後の堂では水面を向いている',
     ['LP-06','LP-20','LP-22','LP-25'],['AP-01','AP-36','AP-05'],low='三つの堂を順にくぐり、最後の庭へ出られる',high='堂は柱頭だけを残して沈み、鐘の丘からは屋根の列が船のように見える',landmark=(14,520),est=7)
    P=s.pad;P(0,0,.3,rect=(54,46),e=12);P(-30,-10,.6,rect=(11,20),e=4);P(0,26,-.2,rect=(20,11),e=3);P(30,2,-1.0,rect=(11,20),e=3);P(28,-34,-.4,rect=(18,16),e=3);P(-2,-22,3.8,rect=(8,6),e=6)
    s.put('sunken_hall',-30,-8,0,1,y=.6);s.put('sunken_hall',0,26,PI/2,1,y=-.2);s.put('sunken_hall',30,2,0,1,y=-1.0)
    s.line('salt_pillar',-40,9,-40,36,step=2.1,sink=.3,sj=.15);s.line('salt_pillar',-40,37,-15,37,step=2.1,sink=.3,sj=.15);s.line('salt_pillar',-20.6,8,-14.4,17,step=2.1,sink=.3,sj=.15);s.line('salt_pillar',14.4,16.6,20.6,14.6,step=2.1,sink=.3,sj=.15);s.line('salt_pillar',15,36,40,35,step=2.1,sink=.3,sj=.15);s.line('salt_pillar',40.6,34,40.6,15,step=2.1,sink=.3,sj=.15)
    walls(s,11,-50,45,-18,dict(s=[(15.6,22.4)],w=[(18,24)]))
    for i in range(4): s.put('pew',-33+(i%2)*6,-14+(i//2)*4,PI,.95,y=1.2);s.put('pew',-3+(i//2)*4,23+(i%2)*6,-PI/2,.95,y=.4);s.put('pew',27+(i%2)*6,-2+(i//2)*5,s.R.uniform(0,6),.95,y=-.4,rx=.1)
    s.put('statue',-30,1,PI,.8,y=1.2);s.put('statue',9.4,26,-PI/2,.8,y=.4);s.put('coffin',30,10,.2,y=-.4);s.put('bones',28,5,0,y=-.4);s.bell(-3,-23,1.2,'三堂の鐘');s.put('lantern_post',3,-19,.4);s.put('tree',-7,-25,.2,.8);s.put('grave',2.6,-25.4,.1);s.gate('yard',11,-29,-PI/2,5.4,'inside','最後の庭から鐘へ抜ける');s.scatter(['rock1','rock3','coral_b'],9,(14,42,-47,-21),keep=6,sc=(.4,.8),avoid=[(28,-34,12),(28,-20,6),(13,-29,5)])
    F=s.foe;F('ringer',-30,-1,PI,'一つ目の堂の鈴振り','kneel','low');F('saltstatue',-34,-12,PI,'長椅子に座る塩の立像','kneel','low');F('spear',4,24,-1.6,'二つ目の堂の番',tide='low');F('saltstatue',-1,29,-1.6,'長椅子に座る塩の立像','kneel','low');F('diver',31,-4,0,'三つ目の堂の水の底','sleep','low');F('funamushi',27,8,0,'三つ目の堂の壁の群れ','idle','low');F('panfrog',34,-7,0,'三つ目の堂の水面','idle','low');F('potocto',30,2,0,'沈んだ堂を泳ぐ','idle','high');F('boss_shio_choir',28,-38,0,'三つの口で一つの息をする','idle','low')
    I=s.item;I('book',-26,-14,'lore','水を吸った譜面','三段のうち、下の一段だけ読める。',y=1.2);I('cup',33,11,'flask','三つ目の杯','底に、歯形がある。',y=-.4);I('echo',-6,29,'echo',value=170,y=.4);I('censer',40,-46,'weapon','香炉の鎖槌','振ると、まだ匂う。')
    s.light(3.4,6,-19);arena(s,28,-34,17,16)
    sp(s,('一つ目の堂',-30,-6,1.2,'low'),('一つ目と二つ目のあいだ',-29,20,.3,'low'),('二つ目の堂',0,26,.4,'low'),('三つ目の堂',30,3,-.4,'low'),('最後の庭',24,-32,-.4,'low'),('鐘の丘',-2,-21,3.8,'both'))
    # ================= 溶ける迷路
    s=Site('shio_maze','溶ける迷路','dungeon',-250,1190,58,'腰より高い壁の迷路。壁の半分は石、半分は真っ白な塩でできている',
     '引き潮では塩の壁が立ち、満ち潮では塩が溶けて、代わりに流れ着いた舟が別の道をふさぐ。同じ迷路が二枚あり、片方の行き止まりが、もう片方の近道になる','石の壁に沿って、舟の擦った跡の高さに船板が挟まっている。迷路を作ったのは人ではなく、毎日の満ち引きだ',
     ['LP-02','LP-07','LP-20','LP-26'],['AP-01','AP-36','AP-16'],low='白い壁が立つ。奥の武器の部屋まで通じ、主の広場へは行き止まる',high='白い壁が消え、舟が詰まる。主の広場へ通じ、武器の部屋は塞がる',landmark=(9,340),est=8)
    n=6;C=9.;X0=-27.-0;P=s.pad;P(0,0,3.0,rect=(28,28),e=8);P(48,0,3.0,rect=(18,18),e=7);P(-40,0,3.8,rect=(9,9),e=7)
    def carve(seed,forbid,goal):
        R=random.Random(seed);st=[(0,3)];vis={(0,3)};E=set()
        while st:
            x,z=st[-1];N=[(x+a,z+b) for a,b in((1,0),(-1,0),(0,1),(0,-1)) if 0<=x+a<n and 0<=z+b<n and (x+a,z+b) not in vis and (x+a,z+b) not in forbid]
            if not N:st.pop();continue
            q=R.choice(N);vis.add(q);E.add(frozenset([(x,z),q]));st.append(q)
        return E
    A=carve(5,{(5,2),(5,3)},None);Bm=carve(11,{(0,0),(1,0)},None)
    def seg(a,b): 
        (x,z),(u,v)=a,b;return (X0+(x+u+1)/2*C,X0+(z+v+1)/2*C,0. if x==u else PI/2)
    for x in range(n):
        for z in range(n):
            for u,v in((x+1,z),(x,z+1)):
                if u>=n or v>=n:continue
                e=frozenset([(x,z),(u,v)]);ia,ib=e in A,e in Bm;wx,wz,a=seg((x,z),(u,v))
                if not ia and not ib:
                    for t in(-2.25,2.25): X,Z=w2(wx,wz,a,t,0);s.put('wallb',X,Z,a+s.R.choice([0,PI]),.76,sink=.3,j=.06)
                elif not ia:
                    for t in range(5): X,Z=w2(wx,wz,a,-3.7+t*1.85,0);s.put('salt_pillar',X,Z,s.R.uniform(0,6),.82+s.R.uniform(-.06,.1),sink=.4,j=.1,tide='low')
                elif not ib:
                    for t in(-2.4,2.3): X,Z=w2(wx,wz,a,t,0);s.put('boat',X,Z,a+PI/2+s.R.uniform(-.1,.1),.92,rz=1.25,sink=-.75,j=.08,tide='high')
                    X,Z=w2(wx,wz,a,0,.2);s.put('crates',X,Z,a,.7,tide='high')
    walls(s,X0,X0,-X0,-X0,dict(w=[(29.5,33.5)],e=[(20,24.6)]),m='wallb',alt='wall',p=.35)
    walls(s,31,-17,65,17,dict(w=[(9.8,14.8)]));P_=s.put;P_('wallb',29.2,-7.9,0,.86,sink=.3);P_('wallb',29.2,-1.5,0,.86,sink=.3);s.gate('back',31,-1.3,-PI/2,5,'inside','主の広場から外の土手へ')if False else None
    for x,z,m,k in((-22.5,-22.5,'coffin',1.),(-13.5,-22.5,'statue',.7),(22.5,22.5,'bones',1.),(4.5,13.5,'lantern_post',1.),(13.5,-13.5,'cairn',.8),(-4.5,-4.5,'well',.8),(-13.5,13.5,'pew',1.),(22.5,-22.5,'crates',.9)): s.put(m,x+1.,z-1.,s.R.uniform(0,6),k)
    s.bell(-41,2,PI/2,'溶ける迷路の鐘');s.put('lantern_post',-36,-5,.3);s.put('barricade',-45,-6,.9);s.put('tent',-43,-3,1.7);s.put('statue',62,0,-PI/2,1.);s.put('fountain',48,0,.1,.7) if False else None;s.put('column_fallen',56,-12,.6,.8);s.put('salt_pillar',38,12,0,.8);s.put('salt_pillar',58,11,1,.7);s.put('banner',33,-8,PI/2);s.put('banner',33,8,PI/2)
    F=s.foe;F('saltstatue',-13.5,4.5,1.6,'壁と見分けのつかない塩の立像',tide='low');F('saltstatue',4.5,-13.5,0,'壁と見分けのつかない塩の立像',tide='low');F('axe',-4.5,22.5,1.6,'行き止まりで座り込む','kneel');F('hound',13.5,4.5,0,'角から角へ嗅ぐ',path=[[13.5,4.5],[13.5,8.]]);F('netter',4.5,4.5,3.,'舟の陰で網を張る',tide='high');F('spear',22.5,13.5,3.,'角の番');F('boss_shio_melt',52,0,-PI/2,'塩を着込んだ壁固め。満ちるほど鎧が薄くなる')
    I=s.item;I('blade',-20.5,-20.5,'weapon','塩割れの細剣','刃こぼれの一つ一つに、塩が詰まる。');I('chart',4.5,20.5,'lore','指の地図','壁の塩に、曲がり角だけ指で押してある。');I('echo',22.5,-20,'echo',value=190);I('crust',60,-13,'charm','溶け残り','握ると、湿る。',stat='hp')
    s.light(-35.4,2.4,-5);arena(s,48,0,17,17)
    sp(s,('鐘の土手',-40,0,3.8,'both'),('入り口',-22.5,4.5,3.,'both'),('武器の部屋',-18,-22.5,3.,'low'),('井戸の間',-3,-1,3.,'both'),('主の広場',42,2,3.,'high'))
    # ================= 四つの火床
    s=Site('shio_beacon','四つの火床','dungeon',262,1978,78,'低い尾根に火が四つ、一直線に並んで燃えている。消える順番も、見える順番も決まっている',
     '火床の射手は、一つ前の火床を照らす火の明かりで狙う。手前から攻めれば次の射手に照らされ、裏の浜から奥の火床を先に落とせば、残りは暗いまま近づける','火床の薪は一つ手前のものほど新しい。逃げながら、前から順に火を移してきた',
     ['LP-09','LP-12','LP-15','LP-19'],['AP-01','AP-13','AP-39'],low='尾根の南の浜を歩いて、どの火床にも裏から近づける',high='浜は沈み、尾根の一本道だけになる。四つの火が海に映って八つに見える',landmark=(14,520),est=7)
    P=s.pad;K=((-78,14,8.4),(-34,-8,9.0),(14,8,9.4),(56,-10,9.0))
    for x,z,y in K: P(x,z,y,r=6,e=9)
    P(100,0,6.0,rect=(18,18),e=6);P(70,18,5.4,r=7,e=8)
    for i,(x,z,y) in enumerate(K):
        s.put('campfire',x,z,0,1.4);s.ring('stub',5,5.6,.4+i,.4+i+4.6,.6,cx=x,cz=z,sink=.5);s.put('crates',x-2.6,z+2.8,i,.8);s.put('banner',x+3.4,z-2.6,PI/2+.2*i);s.light(x,.9,z,(1,.5,.2),18)
        if i<3: u,v,_=K[i+1];s.line('wallb',x+9,z+(v-z)*.2-4.6,u-9,v-(v-z)*.2-4.4,alt='stub',p=.3,sink=.7);s.put('barricade',(x+u)/2,(z+v)/2+1,PI/2+.3*i);s.put(('cart','well','tent')[i],(x+u)/2+6,(z+v)/2+5,.7*i)
    walls(s,82.6,-17.4,117.4,17.4,dict(w=[(14,20.6)],s=[(2,7)]));s.gate('beach',87,17.4,0,4.4,'inside','広場から鐘の浜へ');s.bell(72,20,2.4,'火床の鐘');s.put('lantern_post',66,15,.3);s.put('rock2',76,13,.4,1.1);s.put('statue',114,0,-PI/2,1.);s.put('campfire',100,-14,0,1.2);s.put('coffin',110,12,.5);s.put('bones',95,8,1.)
    F=s.foe;F('spear',-86,10,-1.6,'一つ目の火の番');F('archer',-77,16.4,-1.4,'一つ目の射手');F('archer',-33,-5.6,-1.5,'二つ目の射手');F('axe',-22,2,-1.4,'荷車の陰');F('archer',15,10.4,-1.5,'三つ目の射手');F('hound',34,2,-1.4,'天幕につながれる');F('ringer',55,-7.6,-1.5,'四つ目の火で鈴を持つ');F('elite',66,-6,-1.5,'広場の手前を塞ぐ',named='薪運びのマキ');F('boss_shio_lampbearer',104,-4,-PI/2,'消えた五つ目の火を背負う')
    I=s.item;I('wick',-34,-11,'charm','持ち火の芯','四つの火と、同じ匂い。',stat='at');I('echo',14,11.6,'echo',value=170);I('ash',57,-13,'flask','灰の下の瓶','灰が、まだ温かい。');I('hook',112,-12,'weapon','火移しの鉤槍','先だけが、何度も焼けている。')
    s.light(66.4,2.4,15);arena(s,100,0,17,17)
    sp(s,('一つ目の火床',-80,12,8.4,'both'),('二つ目の火床',-36,-6,9.,'both'),('三つ目の火床',12,10,9.4,'both'),('四つ目の火床',54,-8,9.,'both'),('五つ目の広場',96,4,6,'both'),('裏の浜の鐘',70,18,5.4,'both'))
