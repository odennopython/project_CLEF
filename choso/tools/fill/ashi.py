"""葦の沈み森の場面。沈んだ土地で、葦を刈り・舟を出し・死者を流した人たちが、流せなくなった後に何をしたか。居る者は全て敵。
場面ごとに、手を動かす事を変える：戦う／見分ける／落とす／転がす／登る／回り込む／潜る／誘い込む"""
from fill import scene
import math
PI=math.pi
def fire(S,u,v,h=15,s=1.): S.put('campfire',u,v,a=S.R(0,6)); S.life('fire',u,v,s=.7*s); S.life('smoke',u,v,h=h,s=s); S.light(u,v,1,r=10)
def scatter(S,parts,n,r0,r1,s=(.8,1.2),a0=0,a1=6.28):
    for k in range(n): a,r=S.R(a0,a1),S.R(r0,r1); S.put(parts[k%len(parts)],math.sin(a)*r,math.cos(a)*r,a=S.R(0,6.28),s=S.R(*s))
def track(S,part,P,j=.25,s=(.9,1.1),turn=0):   # 点の列に沿って並べる。向きは次の点へ
    for (u,v),(p,q) in zip(P,P[1:]+[(2*P[-1][0]-P[-2][0],2*P[-1][1]-P[-2][1])]): S.put(part,u+S.R(-j,j),v+S.R(-j,j),a=math.atan2(p-u,q-v)+turn+S.R(-.12,.12),s=S.R(*s))
# ───────── 平らな所・水ぎわ ─────────
@scene('葦刈りの夜なべ', r=14, slope=(0,14), h=(1,60), water=(3,60),
       lure='葦束の山の間に灯が一つと、焚き火の煙', story='刈り手たちが、夜のうちに一列だけ刈り残した。残した葦の中に何かがいる', do='戦う・刈り残しを回り込む', gain='刈り手の小銭入れ')
def karite(S):
    S.face(S.water); S.shelf(7); S.put('lantern_post',-3.5,-2,a=S.R(-.6,.6),must=1); S.light(-3.5,-2,3,r=11)
    for k,(u,v) in enumerate([(-1.5,-3.6),(1.2,-4.4),(4.2,-3.2),(-4.6,-5)][:3+S.i%2]): S.put('reed_sheaves',u+S.R(-.4,.4),v+S.R(-.4,.4),a=S.R(-3,3),s=S.R(1.1,1.5))
    for k in range(6): S.put('reed_stubble',-4+k*1.7+S.R(-.3,.3),2.2+S.R(-.3,.3),a=S.R(-.2,.2))            # 刈り跡は列。奥に一列だけ残る
    for k in range(5): S.put('reed_wall',-4.2+k*2.1,5.6+S.R(-.25,.25),a=S.R(-.15,.15))
    fire(S,.4,-.8); S.put('kuwa_k',1.9,-.9,a=1.9); S.put('stool_pair',-1.2,-.9,a=2.2); S.put('pot_bowls',1.4,.3)
    A,B=S.turn([('reedhands','axe'),('ashi_kawauso','spear'),('reedhands','hound'),('rootman','axe')])
    S.foe(A,.8,7.2,a=PI,role='刈り残しの葦の中に伏せ、火へ近づいた者へ飛び出す'); S.foe(B,-1.6,-.6,a=.2,role='焚き火の番。葦の列の方を見張っていて、背は空いている'); S.foe(B,3.2,1.6,a=.4,role='鎌を持って列の端に立つ')
    S.gift(4.4,-4.6,[('刈り手の約束','「最後の一列は朝に刈る。夜は、向こうも刈っている」'),('半分の鎌','刃の内側だけが研がれている。葦ではなく、縄を切るための研ぎ方'),('数え葦','節に刻みが十一。刈り手は九人だった')],('刈り賃の袋','刈り手の小銭入れ','親方の前渡し','半月分の日当'))
@scene('止まった水車', r=15, slope=(0,16), h=(1,50), water=(1,22),
       lure='傾いた水車の輪が、葦より高く見える', story='水を止めたのは粉挽き自身。甕の中へ隠れたまま、出方を忘れた', do='甕の群れから敵を見分ける', gain='車の裏の粉挽きの隠し金')
def suisha(S):
    S.face(S.water); S.shelf(6.5); S.put('waterwheel',0,3.2,a=PI/2+S.R(-.15,.15),s=1.35,must=1,rz=S.R(-.1,.1),tol=1.2); S.put('weir',3.8,4.4,a=S.R(-.2,.2)); S.put('gabion',-3.2,4.2,a=.3)
    S.put('mill_gears',-3.4,.6,a=.6,s=1.2); S.put('millstones',-5,-1.6,a=1.2); S.put('wall_dry',3.8,.8,a=PI/2); S.put('wall_dry_end',3.9,-2.2,a=PI/2); S.put('sack_stack',2.4,-.4,a=1.3); S.put('sack_salt_torn',1.6,-2.2)
    for k,(u,v) in enumerate(S.ring(4,4.4,.9)): S.put('voice_jars' if k%2 else 'voice_jar_broken',u,v-1.6,a=S.R(0,6))
    J=S.turn(['ashi_tsubo','ashi_tsubo','ashi_doro']); S.foe(J,-1.2,-3.4,role='甕の並びの一つになりすまし、二歩まで寄った者へ跳ねる'); S.foe(J,2.9,-4.6,role='割れた甕の陰。一体目が動くと動く'); S.foe(S.turn(['spear','reedknight','resident']),4.6,2.4,a=PI,role='堰の板を外そうとしている。水音で足音に気づかない')
    S.life('drip',.4,3.2,y=3); S.gift(-.6,5.6,[('粉の付いた手形','輪の内側に、手形が五つ。上へ行くほど小さい'),('挽き賃の札','「骨は二度挽き」')],('粉挽きの隠し金','歯車の間の銭','油壺の底の銭'),240)
@scene('置き去りの輿', r=13, slope=(0,15), h=(1,90), road=(5,45),
       lure='葦の上に、傾いた輿の屋根と灯', story='四人で担いだ輿。担ぎ手は葦人形に代えられ、一人だけ本物が混じっている', do='立つ人形の列から、息をしている一体を見分けて先に斬る', gain='輿の中の供え')
def koshi(S):
    S.face(S.road); S.shelf(6); S.put('palanquin',0,0,a=S.R(-.2,.2),s=1.5,must=1,rz=S.R(.05,.12)); S.put('lantern_ground',.4,2.8); S.light(.4,2.8,.6,r=8); S.put('lantern_post',-2.6,-1.6,a=.4)
    P=[(-1.6,2.3),(1.6,2.3),(-1.6,-2.3),(1.6,-2.3),(0,4.6),(0,-4.6)]; live=S.i%4; F=S.turn(['reedhands','mourner','reedhands','lurelight'])
    for k,(u,v) in enumerate(P):
        if k==live: S.foe(F,u,v,a=0,role='担ぎ手の人形と同じ姿勢で立つ。背を向けると動く')
        else: S.put('reed_doll' if k!=5 else 'reed_doll_fallen',u,v,a=S.R(-.12,.12),s=S.R(.95,1.1))
    S.foe(S.turn(['ringer','monk','mourner']),2.6,6.8,a=PI,role='先触れ。輿の前を歩いていたまま立ち止まっている'); track(S,'shoe_one',[(.5,8),(-.3,9.6),(.4,11)]); S.put('prayer_strips',3.2,.4,a=1.4); S.put('offering_grave',-.2,-3.4)
    S.gift(-2.8,1.2,[('輿の札','「中を見るな。軽くなったら、下ろしてよい」'),('担ぎ手の帯','四本の帯が一つに結ばれ、輿の柱に括られている。逃げられないように'),('花嫁の草鞋','底が濡れていない。輿から一度も降りていない')],('供えの銀','輿の飾り金','嫁入りの銭'),230)
@scene('屋根の落ちた長屋', r=16, slope=(0,12), h=(1,70), water=(2,90),
       lure='葦葺きの長屋と、棟から漏れる煙', story='三家族が住んだ長屋。残った一家が、他の二家の戸を内から塞いだ', do='正面の戸か、落ちた屋根から入るかを選ぶ', gain='塞がれた部屋の長櫃')
def nagaya(S):
    S.face(S.road if S.droad<80 else S.next); S.shelf(8); S.put('longhouse',0,0,a=PI if S.i%2 else 0,s=1.2,must=1,tol=1.3); S.life('smoke',1.5,0,y=5,h=14,s=1.1); S.put('fence_wattle',-4.8,4.4,a=S.R(-.2,.2)); S.put('fence_wattle',-2.4,4.9,a=S.R(-.2,.2)); S.put('gate_garden',.2,5); S.put('fence_drift',3.2,4.6,a=.2)
    S.put('hearth_pot',5.6,2.2); S.put('woodpile',5.4,-2.6,a=PI/2); S.put('clothes_line',-5.8,1,a=PI/2+.2); S.put('tub',-5.6,-1.6); S.put('door_nailed',-4.4,-4.4,a=PI+.3); S.put('ladder_fallen',2.2,-4.6,a=.4); S.put('kuwa_k',4.4,4)
    S.foe('resident',1.2,6.8,a=0,role='戸口の前で鍬を構える。家の者'); S.foe(S.turn(['resident','axe','laundress']),-5.4,-3.4,role='裏で戸を塞いでいる'); S.foe(S.turn(['hound','ashi_kawauso','slug']),5.8,.4,a=1.2,role='鍋の残りを漁る')
    S.put('crate_coffer',-3,-4.6,a=PI); S.gift(-1.4,-4.8,[('戸板の裏の文','「開けないで。まだ、二軒ぶんの声がする」'),('米の割り帳','三つの名のうち二つに線。線の方が、日付が古い'),('子の背比べ','柱の刻みは五つで止まり、その上に大人の手で六つ目がある')],('長櫃の底の銭','長屋の家賃箱','床下の蓄え'),260)
@scene('上がれない葬列の筏', r=16, slope=(0,11), h=(1,24), water=(1,16),
       lure='岸に立てた舟の墓と、並ぶ棺の筏', story='流した棺が、毎朝おなじ岸へ戻ってくる。見送りの者は、とうとう棺の側に付いた', do='列の後ろから一人ずつ', gain='空の棺に残る路銀')
def ikada(S):
    S.face(S.water); S.shelf(6)
    n=3+S.i%2
    for k in range(n): S.put('coffin_raft' if k else 'coffin_open',(k-(n-1)/2)*3.1,1.6+S.R(-.5,.8),a=S.R(-.25,.25),s=1.15,must=k==1,wet=1)
    S.put('lantern_string',-1.8,-2.6,a=.06,s=1.1,must=1); S.put('lantern_string',2.6,-2.8,a=-.1,s=1.1); S.light(-1.8,-2.6,2.4,r=9); S.light(2.6,-2.8,2.4,r=9); S.ground('flat',0,-9.6,6,0,4); S.put('fune_haka',0,-9.6,a=0,tol=1.2); S.put('ferry_post',-6,2.4); S.put('rope_coil',4.8,-.6); S.put('candles',-.6,-1); S.put('coffin_lid',5.6,1,a=1.1)
    for k in range(3): S.foe(S.turn(['mourner','mourner','monk']),-3+k*3,-.6+S.R(-.4,.4),a=0,role='棺へ向いて動かない。隣が斬られるまで振り向かない')
    S.gift(0,3.4,[('戻り札','同じ棺に、流した日付が七つ'),('見送りの言葉','「行け」が三度、「行くな」が一度。最後だけ字が太い')],('空の棺の路銀','渡し賃の六枚','灯の皿の銭'),230)
@scene('泥に傾く大鐘', r=14, slope=(0,12), h=(1,45), water=(1,40),
       lure='葦原に落ちた、家ほどの大鐘。割れ目の奥に灯', story='鐘は沈むほど低く鳴る。撞き手は、底に着く音を待っている', do='撞き手を先に斬るか、割れ目から鐘の中へ逃げ込んで一人ずつ受けるか', gain='鐘の内側の溜まり銭')
def ookane(S):
    S.face(S.next); S.ground('flat',0,0,7.5,0,5); S.put('ookane',0,0,a=S.R(-.5,.5),must=1); S.light(0,-.6,1.4,r=8); S.put('bell_split',-4.6,2.4,a=1.9,s=1.2); S.put('float_bog',4.2,2.6,a=.5); S.put('float_bog',3.4,-3.4,a=2.2,s=.9); S.put('lily_pads',-2.6,4.6)
    S.mech('chime',0,3.6,r=2.2); S.put('lantern_post',4.2,3,a=-.5); S.light(4.2,3,3,r=10); S.put('rope_tangle',1.4,-1.8); S.put('snail_stone',-3.4,-2.6); S.put('mossrock_3',5.6,-.6)
    S.foe('ringer',-.8,5,a=PI,role='槌を持ち、鐘しか見ていない。撞くたび周りの敵の耳がこちらへ向く'); [S.foe(S.turn(['fogtoad','slug','panfrog','ashi_doro']),u,v,role='鐘の音で泥から起きる') for u,v in((4.6,4),(-4.8,-1.2))]
    S.gift(0,-.8,[('撞き手の数え','「一尺沈むごとに、一つ低く。人の声より低くなったら終わり」'),('鐘の銘の写し','「この音の届く所を、村とする」')],('割れ鐘の溜まり銭','鐘供養の銀','撞き賃'),220)
@scene('締め綱の柳', r=15, slope=(0,18), h=(1,80), water=(2,80),
       lure='枯れ柳の下に張られた太い締め綱', story='柳に吊られた者を起こさないための綱。くぐると、起きる', do='綱を潜るか、回り込んで背から行くか', gain='柳の根の供え金')
def shimenawa(S):
    S.face(S.road if S.droad<90 else S.down); S.shelf(6.5); S.put('willow',0,-2,a=S.R(0,6),s=S.R(1.,1.2),must=1,tol=1.6); S.put('straw_rope_big',0,3.6,a=S.R(-.1,.1),s=1.1,must=1); S.put('prayer_strips',-3.8,3.2,a=-.4); S.put('prayer_strips',3.9,3.1,a=.4)
    for k in range(4): S.put('reed_doll',(-1.8,1.9,-2.8,2.8)[k],(-.2,.1,-3.6,-3.9)[k],a=S.R(-.4,.4),s=.95)
    S.put('candles',-.6,2.4); S.put('offering_grave',.7,2.1); S.put('bones',2.4,-1.2); S.put('statue_small',-2.2,2.6)
    S.foe(S.turn(['rootman','handcrawler','reedhands']),0,-3.8,a=0,role='柳の陰で眠る。綱の内へ入った者に起きる'); S.foe(S.turn(['cagebird','heron','cagebird']),3.2,-2.4,role='枝から降りて退路を塞ぐ'); S.life('crow',1,-1,n=4,r=4)
    S.gift(-1.4,-4.6,[('締め綱の結び文','「内側から解けないように結ぶこと。外の者は解かないように」'),('吊るされた者の名札','名の上に、別の名が重ねて彫ってある'),('柳の皮の札','「ここへ吊るした分だけ、水が引いた」')],('根の供え金','柳の賽銭','吊り賃'),250)
@scene('鷺寄せの浅場', r=14, slope=(0,9), h=(1,14), water=(1,14),
       lure='水際に立つ鷺の群れ。一羽だけ首が動く', story='囮で鷺を寄せ、網を落とす猟。囮の方が多くなった後も、網番は待っている', do='囮の群れの中の本物と、網の下を見分ける', gain='猟の取り分')
def sagiyose(S):
    S.face(S.water)
    for u,v in S.ring(6,4.2): S.put('heron_decoy',u,v+.6,a=S.R(0,6),s=S.R(1,1.25),wet=1)
    S.put('stilt_hut',-1.5,-6.2,a=0,s=1.05,must=1); S.put('net_wall',3.4,-1.6,a=.5); S.put('net_heap',-3.2,-2.4); S.put('creels',1.4,-5.6); S.put('reed_green',5.4,1.2); S.put('reed_green',-5.2,2.2); S.put('reed_clump',-5.8,.6); S.put('oars_lean',1.2,-7.2)
    S.mech('snare',0,-.4,r=1.7,use='囮の輪の真ん中を踏むと網が閉じる。敵も捕まる'); S.foe('heron',S.R(-1.5,1.5),1.4,a=S.R(-1,1),wet=1,role='囮の間で動かない本物'); S.foe('netter',-1.4,-4,a=0,role='小屋の下で網の綱を握る'); S.foe(S.turn(['hound','archer','ashi_kawauso']),3.8,-4.6,a=.4,role='獲物を拾いに出る役')
    S.life('gull',0,2,n=5,fly=1,R=10,up=12); S.gift(-3,-7,[('網番の独り言','「十二羽のうち、置いたのは十一」'),('首の折れた囮','腹の中に、本物の卵が一つ入れてある')],('猟の取り分','羽根の買い付け金','網代の銭'),220)
@scene('網代の番小屋', r=15, slope=(0,14), h=(1,20), water=(1,10),
       lure='水の上へ張り出した杭小屋と灯', story='魚が絶えてから、番人は水の下の客に餌をやり始めた', do='桟道の一本道で戦う・水から足を掴む敵を避ける', gain='桟敷の下の魚籠')
def ajiro(S):
    S.face(S.water); S.put('stilt_hut',0,-1,a=PI,s=1.25,must=1,tol=1.8,wet=1); S.put('boardwalk',0,5.6,a=0,wet=1,tol=2.5,must=1); S.put('jetty',0,13.8,a=0,wet=1,tol=4); S.light(1.8,-1,3.4,r=11); S.put('lantern_post',1.9,2.2,a=.5,wet=1)
    S.put('fish_rack',-3.6,-3.2,a=.5); S.put('fish_rack',-4.6,-1,a=.8); S.put('trestle_fishtable',3.2,-3.6,a=-.5); S.put('reed_boat',-3.2,3.4,a=.3,wet=1); S.put('creels',2.8,-1.8); S.put('barrels',4.2,-.6); S.put('eel_trap',-2.2,1.2,wet=1); S.put('net_half',-1.2,-4)
    S.foe(S.turn(['netter','resident','spear']),0,8,a=0,y=.75,role='桟道の先で水へ餌を撒く。背を向けている'); S.foe(S.turn(['leechrope','eelbell','ashi_doro']),2.4,7.4,wet=1,role='桟道の下。止まった足を掴む'); S.foe(S.turn(['resident','axe']),-1.4,-4.8,a=PI,role='魚をさばく手を止めずに斬りかかる')
    S.gift(2.2,3.4,[('番人の餌帳','「朝 魚。昼 魚。夜 魚が無いので、兄の外套」'),('小さな笛','吹くと、桟の下の泡が一つだけ増える')],('魚籠の底の銭','網代の上がり','番人の給金'),240)
@scene('一本だけ残った煙突', r=15, slope=(0,18), h=(1,120), lure='焼け跡に一本立つ石の煙突と、細い煙', story='焼けた家へ、毎晩だれかが帰ってきて竈に火を入れる。家族は三人。椀は四つ', do='戸口から入れば囲まれる。煙突を登れば、上から一人ずつ', gain='竈の下の、焼けなかった物')
def yakeato(S):
    S.face(S.road if S.droad<90 else S.next); S.ground('flat',0,0,7.5,0,5); S.put('yake_ato',0,0,a=0,must=1,tol=1.); S.life('smoke',2.35,-2.42,y=6.2,h=16,s=1.); S.put('fence_wattle',-5.6,5,a=.2); S.put('fence_wattle',5.4,5.2,a=-.2); S.put('gate_garden',0,6.4,a=.5); S.put('table_supper',6,-1.2,a=.4); S.put('cloth_burnt',2.2,4.4); S.put('cradle',-5.6,-1); S.put('jar_broken',4.6,2.8); S.put('tree_a',-7,-4.6,a=S.R(0,6),s=.8,tol=2); S.put('grave_plank',-6.6,1.6,a=.3); S.put('grave_plank',-7.4,2.8,a=.2); S.life('ash',0,0,y=2); S.light(0,-1,1,r=9)
    S.foe(S.turn(['ashghoul','axe','ashghoul']),.6,1.2,a=PI,role='竈の前に座る、帰ってきた者'); S.foe(S.turn(['laundress','axe','resident']),5.4,-2.6,a=1,role='椀を並べる'); S.foe(S.turn(['spear','hound','axe']),-2,6.8,a=0,role='戸口の外で、誰かの帰りを見張る')
    S.gift(-.6,-2.8,[('四つ目の椀','熱い。いま、よそったばかり'),('火の始末の書き付け','「二度見た。三度目は、火の方がこちらを見ていた」'),('煤の背比べ','煙突の内側に、子の背の線が、屋根より高い所まで続く')],('竈の下の壺','焼け残りの銭','薪代の包み'),280)
@scene('綱巻きの広場', r=16, slope=(0,14), h=(1,60),
       lure='人の背丈ほどの糸巻きと、吊られたままの荷', story='切れない綱を綯おうとして、綯い手ごと巻き込んだ。吊り荷の下へ誰も入らなくなった', do='敵を吊り荷の下へ誘い、梃子で落とす', gain='巻き芯の銭')
def tsunamaki(S):
    S.face(S.next); S.shelf(7.5); S.put('rope_reel',-3.8,1.2,a=.4,s=1.7,must=1); S.put('rope_reel',4.4,-1.4,a=2,s=1.4); S.put('crane_frame',0,2,a=0,s=1.6,must=1); S.mech('drop',0,3.6,r=1.7,y=6,wake='lever')
    S.put('rope_line',-1.6,-1.6,a=1.2); S.put('rope_line',1.8,-2.8,a=1.9); S.put('rope_rack',-5.2,-3,a=.8); S.put('capstan',2.4,4.8,a=.6); S.put('rope_coil',.6,-4.4); S.put('rope_coil_2',-.8,-3.6); S.put('spear',-3,4.4,rz=.2); S.put('stone_carry',1.4,2.4); S.put('fumidai',-2.2,-.6)
    S.life('fire',-1.4,-4.6,s=.7); S.life('smoke',-1.4,-4.6,h=13,s=.9); S.foe(S.turn(['hammerer','elite','axe']),0,4.4,a=PI,role='吊り荷の真下で綱を張る。荷を落とせば一度で終わる'); S.foe('resident',-4,-1.6,role='綱を綯う手。気づくと糸巻きの陰から石を投げる'); S.foe('resident',3.6,-3.8,role='二人目の綯い手')
    S.gift(-3.8,3.4,[('綯い手の口伝','「髪を一本混ぜると切れない。二本だと、離れない」'),('切れ端','引っぱると、少し遅れて引っぱり返す')],('巻き芯の銭','綱代','親方の袋'),250)
@scene('耳塚の輪', r=14, slope=(0,18), h=(2,120),
       lure='輪に並ぶ塚と、真ん中の灯', story='聞こえすぎる者の耳を納めた塚。耳は、まだ聞いている', do='輪の中では走らない。走れば全部起きる', gain='真ん中の供え')
def mimizuka(S):
    S.shelf(7); n=5+S.i%2
    for u,v in S.ring(n,5.2,j=.12): S.put('ear_mound',u,v,a=math.atan2(-u,-v),s=S.R(1,1.3))
    S.put('lantern_post',.9,-.4,a=S.R(0,6),must=1); S.light(.9,-.4,3,r=10); S.put('voice_jar_broken',-1.4,.9); S.put('candles',.2,.8); S.put('grave_ringstone',-6.4,-2); S.put('wind_chimes_shell',0,-7,a=.1,s=1.1); S.mech('sound',0,0,r=5,mat='shell',gain=3)
    for u,v in S.ring(2+S.i%2,3.6): S.foe(S.turn(['handcrawler','reedhands','ashi_doro']),u,v,role='塚の土の下。走る音で這い出る')
    S.foe('monk',.2,-8.4,a=0,role='輪の外で貝すだれを鳴らし、塚を起こす'); S.gift(-.4,-.4,[('塚守の決まり','「供えは三歩ずつ。咳は飲み込め」'),('素焼きの耳','中に息を吹くと、誰かの足音が一つ返る'),('耳の無い像の写し','耳のあった所だけ、撫でられて光っている')],('輪の供え','塚の賽銭','塚守の袋'),260)
@scene('切り株の評定', r=14, slope=(0,20), h=(4,160),
       lure='円く並んだ切り株と、背の高い根の椅子', story='森の主を切り倒した者たちが、次に何を切るかをここで決めた', do='座ったままの主を、立つ前に削る', gain='椅子の下の評定金')
def hyojo(S):
    S.face(S.next); S.shelf(7); S.put('root_chair',0,3.6,a=PI,s=1.9,must=1); S.put('pine_dead',-1.5,8.2,a=S.R(0,6),s=.8,must=1); fire(S,0,0,14,.9)
    for k in range(6): a=-2.2+k*.88; S.put('stump_a' if k%2 else 'stump_b',math.sin(a)*4.3,-math.cos(a)*4.3,a=S.R(0,6),s=S.R(.6,.8))
    S.put('chopping_block',2.4,5.2); S.put('log_a',-4.6,3.6,a=.8); S.put('log_b',5.6,2.4,a=1.5); S.put('axe',1.1,4.4,rx=.3); S.put('tally_post',-1.6,4.6)
    S.foe(S.turn(['elite','headsman','reedknight','elite']),0,4.4,a=PI,role='根の椅子の主。三人目が倒れるまで立たない'); S.foe(S.turn(['axe','spear','axe']),-3.4,-1.6,a=1,role='切り株に座る一人目'); S.foe(S.turn(['axe','resident','spear']),3.4,-1.6,a=-1,role='切り株に座る二人目')
    S.gift(1.2,6.2,[('評定の板','「反対 一。切り株、一つ増やす」'),('年輪の刻み','三百までは年を、そこから先は人を数えている')],('評定金','椅子の下の袋','斧代'),300)
@scene('燃えている葦小屋', r=15, slope=(0,14), h=(1,70), road=(6,90),
       lure='煙の柱。近づくと火の粉', story='火を掛けたのは、中に居る者を起こしたくない隣人たち。荷だけは運び出している', do='荷を運ぶ者を追うか、火の中の品を先に取るか', gain='焼ける小屋の奥の形見')
def moeru(S):
    S.face(S.road); S.shelf(7); S.put('reedhut',0,0,a=S.R(-.3,.3),must=1,tol=1.2); S.life('fire',1.4,-1.8,s=1.5,y=.4); S.life('fire',-1.8,-.6,s=1.2,y=2.4); S.life('smoke',0,-.8,y=4,h=26,s=1.9); S.life('spark',0,0,y=4); S.light(0,-1,3,r=16)
    S.put('handcart_tipped',3.6,5,a=.4); S.put('crates',-3,5.4,a=.5); S.put('trunk',2.2,6.4); S.put('cloth_burnt',-1.4,4.2); S.put('jar_broken',1,4.4); S.put('oke_3',-4,3); S.put('clothes_line',5.8,.6,a=1.3); S.put('torch',-4.6,.8); S.put('torch',4.4,-3)
    S.foe(S.turn(['axe','resident','laundress']),3,6.2,a=.2,role='荷を車へ積む。火に背を向けている'); S.foe('resident',-3.8,2.2,a=1,role='松明を持ち、小屋の戸を見張る'); S.foe(S.turn(['ashghoul','rootman','ashghoul']),.4,1.2,a=0,role='小屋の中。火が付いたまま出てくる')
    S.gift(0,-.4,[('焼け残りの便り','「隣の者が親切で困る。毎晩、戸の前に薪を置いていく」'),('溶けた鈴','鳴らない。握ると熱い')],('火の中の形見','焦げた銭','竈の下の蓄え'),320)
@scene('水から出た相輪', r=15, slope=(0,14), h=(.35,40), water=(0,4), deep=1,
       lure='水面から突き出した寺の屋根', story='寺ごと沈んだ僧たちが、潮の引く間だけ屋根へ上がって経を干す', do='泳いで屋根へ上がり、足場の狭い所で戦う', gain='相輪の内の納め物')
def sorin(S):
    S.need(S.depth(0,0)>.3 and S.depth(0,0)<4,'水が合わない'); B=S.turn(['pagoda_stub','tile_roof_sunk']); d=S.depth(0,0); S.put(B,0,0,a=S.R(0,6),s=1.35 if B=='pagoda_stub' else 1.1,must=1,wet=1,tol=3,rz=S.R(-.08,.08)); S.put('lantern_string',4.6,1.2,a=.7,wet=1,tol=2); S.light(4.6,1.2,2.4,r=9)
    for u,v in S.ring(3,5.2): S.depth(u,v)>.1 and S.put('lily_pads',u,v,a=S.R(0,6),y=S.depth(u,v)-.05,wet=1)
    S.put('coffin_raft',-5.4,-2.4,a=S.R(0,6),y=max(.05,min(.3,d-.15)),wet=1); S.put('reed_green',3.6,-4.4,wet=1); S.put('reed_green',-3,5.2,wet=1); S.put('bell_swamp',-3.6,3.4,a=.7,wet=1,tol=2)
    S.foe(S.turn(['diver','eelbell','monk']),3,3,wet=1,role='屋根の周りを巡る'); S.foe(S.turn(['eelbell','leechrope','diver']),-3,-3.6,wet=1,role='筏の影の下'); S.life('drip',0,0,y=4)
    S.gift(1.8,-2.2,[('濡れない経','水から出すと、読める字が一つずつ減る'),('潜り僧の息継ぎ札','「七つ数えて戻れ。八つ目は仏の数」')],('相輪の納め物','沈み寺の賽銭','僧の托鉢袋'),280)
@scene('蓮灯の淵', r=13, slope=(0,14), h=(.35,40), water=(0,5), deep=1,
       lure='蓮の葉の間に、ひとつ揺れる灯', story='灯を頼りに舟を寄せた者が戻らない。灯は、持ち主の額から生えている', do='灯が揺れる向きで、体のある側を読む', gain='葉の下に沈む舟の荷')
def hasubi(S):
    d=S.depth(0,0); S.need(.15<d<3,'水が合わない')
    for k,(u,v) in enumerate(S.ring(6,3.8,j=.4)): S.depth(u,v)>.1 and S.put('lily_pads',u,v,a=S.R(0,6),y=S.depth(u,v)-.03,s=S.R(1.1,1.7),wet=1)
    S.put('reed_boat',4.6,-1.6,a=S.R(0,6),wet=1,rz=.5,tol=2); S.put('mangrove',-5.6,1.4,a=S.R(0,6),s=S.R(.8,1.),must=1,wet=1,tol=2.5); S.put('mangrove',5.8,4.4,a=S.R(0,6),s=.7,wet=1,tol=2.5); S.put('kai',2.6,-3,wet=1); S.light(0,.6,1.4,r=12,c=(.5,.9,.8)); S.put('roots_a',-3.2,-3.4,wet=1); S.put('lantern_post',-3,3.4,a=.8,wet=1)
    S.foe('lurelight',0,.6,wet=1,role='灯を揺らして待つ'); S.foe(S.turn(['panfrog','leechrope','fogtoad']),-3.4,-1,wet=1,role='葉の下。灯の敵が斬られると出る')
    S.gift(4.2,-2.9,[('舟守の覚え','「灯が右へ揺れたら、体は左」'),('濡れた火打ち石','まだ、火が出る。この淵で火を持っていたのは、舟の側だった')],('沈み舟の荷','渡し守の銭袋','葉の下の銀'),230)
@scene('獺の堰', r=14, slope=(0,8), h=(.5,40), water=(0,7), deep=1,
       lure='流木を積み上げた高い堰と、立ち枯れの木', story='獺たちが人の家財で堰を積んだ。仏壇も、戸も、寝床も', do='堰の上を渡る。崩れ目から出てくる獺を一匹ずつ', gain='堰に組み込まれた長持')
def kawauso(S):
    S.face(S.water+PI/2); S.need(.05<S.depth(0,0)<.8)
    for k in range(5): S.put(('weir','gabion','weir','gabion','weir')[k],0+S.R(-.4,.4),-5.4+k*2.7,a=PI/2+S.R(-.2,.2),s=S.R(1.1,1.4),wet=1,tol=2,must=k==2)
    for k in range(6): S.put(('driftwood_a','log_b','branch_1','driftwood_b','log_a','roots_a')[k],S.R(-1.4,1.4),-5+k*2,a=S.R(0,6),y=S.R(.1,.4) if k%2 else None,wet=1)
    S.put('tree_a',-3.4,5.6,a=S.R(0,6),s=.9,must=1,wet=1,tol=2); S.put('tansu',1.6,.6,rz=.2,y=.1,wet=1); S.put('door_leaf',-1.4,-2,a=1,rx=1.2,y=.25,wet=1); S.put('bed_plank',1.2,3.4,rz=.3,y=.15,wet=1); S.put('uo_kago',-2.4,1.4,wet=1)
    for u,v in ((-2.4,-3),(2.4,2),(-2.6,3.6))[:2+S.i%2]: S.foe('ashi_kawauso',u,v,wet=1,role='堰の崩れ目に巣。足音で一匹ずつ顔を出す')
    S.gift(1.9,.2,[('長持の内張り','嫁入りの日取りと、流された日取り。三日違い'),('噛み跡のある位牌','裏に、小さな歯で「うち」と読める傷')],('長持の銭','堰に挟まった銀','流された銭箱'),230)
@scene('葦人形の仕立て場', r=15, slope=(0,16), h=(1,80),
       lure='物干し竿に吊られた人の形の列と、煙', story='居なくなった者の数だけ人形を編む村。足りない分は、まだ居る者で合わせた', do='人形の列をかき分け、混じった一体の一撃目を避ける', gain='仕立て台の針箱')
def shitate(S):
    S.face(S.next); S.shelf(7.5)
    for r in range(2):
        for k in range(4):
            u,v=-4.4+k*2.6+S.R(-.3,.3),1.6+r*2.6+S.R(-.2,.2)
            if (k,r)==((S.i*2+1)%4,S.i%2): S.foe('reedhands',u,v,a=PI,role='吊られた人形の列に混じって立つ')
            else: S.put('reed_doll',u,v,a=PI+S.R(-.2,.2),s=S.R(1,1.15))
    S.put('monohoshi',-3.2,1.5,s=1.15); S.put('monohoshi',1.6,4.2,s=1.15); S.put('loom_warp',-2,-2.6,a=.3); S.put('reed_sheaves',4.8,-1.4,a=1,s=1.4,must=1); S.put('reed_sheaves',5,1.6,s=1.2); S.put('stool_pair',-.4,-2.2); S.put('table',1,-3,a=.2); S.put('reed_doll_fallen',2.6,-.6,a=1); S.put('ito',.4,-1.6)
    fire(S,-4.8,-2.4,14,.9); S.foe(S.turn(['laundress','resident','ama']),-.2,-3.6,a=0,role='編みかけの人形の顔に針を入れている'); S.foe('resident',4,-3.4,a=-.6,role='葦束を担いだ手伝い')
    S.gift(1.2,-3.9,[('仕立ての寸法書き','「背 五尺二寸。左足を引く。笑うと右が上がる」名は無い'),('人形の中の手鏡','裏に「本物へ」'),('顔の無い布','ここへ顔を描いた者が、三人続けて居なくなった')],('仕立て台の針箱','編み賃','人形の腹の銭'),250)
@scene('柵の抜け道', r=17, slope=(0,18), h=(1,120), road=(4,28),
       lure='道を塞ぐ杭柵と、櫓の旗', story='税を払えぬ者が抜けた道を、抜けた当人たちが塞いで通行賃を取る', do='柵の隙間の狭い所で受けるか、櫓の射手を先に登って落とす', gain='通行賃の箱')
def nukemichi(S):
    S.face(S.road); S.shelf(8); S.put('stilt_hut',-3.4,-3,a=0,s=1.35,must=1,tol=1.4); S.life('flag',-3.4,-1.4,w=1.2,h=6.6)
    for k in range(5):
        if k!=(S.i%3)+1: a=-1.2+k*.6; S.put('barricade',math.sin(a)*7,math.cos(a)*6,a=a+S.R(-.1,.1))
    S.put('toll_bar',1.6,2.6,a=.1); S.put('tally_desk',2.8,-1.6,a=.2); S.put('crates',4.6,-3.2,a=.5); S.put('chain_post',5.4,.4,a=1,s=.8); S.put('sign_post',-5.8,4.6,a=.3); S.put('spear',-1.2,-3.4,rz=.3); S.put('shield_broken',-.6,3); S.mech('chime',.4,-.4,r=1.6); fire(S,1,-4.4,13,.8)
    S.foe_on('stilt_hut','archer',a=0,role='杭小屋の床から射る。梯子の下は死角'); S.foe(S.turn(['spear','netter','reedknight']),(-1.2+((S.i%3)+1)*.6)*5,4.4,a=0,role='柵の切れ目に立つ'); S.foe(S.turn(['axe','elite','hound']),2.4,-.4,a=0,role='賃を取る者。射手が斬られると下がる')
    S.gift(3.4,-2.8,[('通行賃の定め','「行き 銭二枚。戻り 持っている物すべて」'),('払えなかった者の名','いちばん上の名が、いま櫓に居る者と同じ')],('通行賃の箱','机の引き出しの銀','関破りの上前'),280)
# ───────── 中くらいの坂 ─────────
@scene('坂に架かる根の門', r=15, slope=(12,34), h=(6,220),
       lure='坂の途中に立つ、根でできた大きな門', story='倒れた神木の根。村人は、ここから上を森のものと決めた', do='門をくぐるか、門の背を登って上から落ちるか', gain='門の上の結び文')
def nemon(S):
    S.face(S.up); S.shelf(6.5); S.put('root_arch',0,0,a=S.R(-.1,.1),s=S.R(.95,1.15),must=1,tol=3); S.put('prayer_strips',-3.6,-4,a=.3); S.put('prayer_strips',3.4,-4.1,a=-.3); S.put('cairn',-4.4,-2.4,s=.9); S.put('lantern_ground',2.4,-3); S.light(2.4,-3,.8,r=8); S.put('roots_a',5.4,2.4,a=1); S.put('stump_a',-5.4,3); S.put('bell_small',.4,-1.4); S.put('offering_grave',-1.6,-3.8); scatter(S,['mossrock_1','mossrock_4','mossrock_6'],3,6,8.5)
    S.foe(S.turn(['rootman','rootman','handcrawler']),0,4,a=PI,role='門の内で根と見分けがつかない。くぐった者の背で起きる'); S.foe(S.turn(['cagebird','archer','heron']),2.6,1.4,role='門の背から降りる'); S.foe(S.turn(['reedknight','spear']),-3.6,5,a=PI,role='門の上手で坂下を見張る')
    S.gift(0,5.6,[('門の結び文','「借りた木は返す。返せないうちは通らない」'),('根に呑まれた斧','柄まで木に戻りかけている'),('森の境の札','裏から読むと「ここから下は人のもの」')],('門の供え','根に絡んだ銭','樵の胴巻き'),270)
@scene('三段の泥田', r=17, slope=(10,26), h=(4,160),
       lure='斜面に切られた三枚の田と、立つ案山子', story='葦の村の最後の田。水が無くなっても、泥を運び上げて植え続けた', do='一段ずつ上がる。上の段ほど人が多い', gain='一番上の種籾の箱')
def dorota(S):
    S.face(S.up); t=math.tan(math.radians(S.slope)); 
    for k,v in enumerate((-7,0,7)): S.ledge(0,v,4.6)
    for k,v in enumerate((-7,0,7)):
        for q in range(3): S.put('rubble_wall',-3+q*2.8,v-4,a=S.R(-.1,.1),s=S.R(1,1.2))
        for q in range(3): S.put(('reed_stubble','reed_green','reed_stubble')[k],-3+q*2.6+S.R(-.3,.3),v+S.R(-.6,1.6),a=S.R(-.2,.2))
    S.put('scarecrow_net',-1.4,.2,a=PI,s=1.3); S.put('steps_wood',4.2,-3.6,s=1.2); S.put('steps_wood',-4.3,3.4,s=1.2); S.put('kuwa_k',2.2,-6.4); S.put('stone_carry',3.4,1); S.put('soil_mound',-3.4,-6); S.put('reedhut',.6,9.6,a=PI,s=.75,must=1,tol=2); S.life('smoke',.6,9.6,y=4,h=12,s=.9)
    S.foe('resident',-1.6,-6,a=PI,role='下の田。鍬を振る。上へ声をかける前に斬れる'); S.foe('resident',2,.6,a=PI,role='中の田。土を投げ落とす',perch=1); S.foe(S.turn(['resident','axe','hammerer']),-2,6.6,a=PI,role='上の田。鋤を構えて待つ')
    S.gift(2.8,8.4,[('植え付けの暦','「今年も、上の田だけは芽が出ると言う。言う者が減った」'),('一粒の籾','割ると、中は泥')],('種籾の箱の銭','田の質草','水番の銭'),280)
@scene('逆茂木と転がし岩の坂', r=18, slope=(15,36), h=(6,220),
       lure='坂の上に据えられた岩と、組んだ丸太', story='下から来る税吏を一度だけ止めた岩。二つ目を据えた時、下から来たのは帰ってきた息子だった', do='岩の道を横切って上がり、くさびを自分で抜いて下の敵へ落とす', gain='据え場の飯場')
def korogashi(S):
    S.face(S.up); S.ledge(0,9,4.4); S.pour('boulder',[(0,7),(S.R(-.8,.8),1),(S.R(-1.5,1.5),-6),(S.R(-2,2),-13)],lever=(2.4,9.4)); S.put('log_b',-2.8,6.6,a=.1); S.put('log_b',2.8,6.6,a=-.1); S.put('boulder_a',-3.4,9.6,s=1.6,must=1,tol=1.5); S.put('stub',3.8,11,s=.95,must=1); S.life('flag',3.8,11,w=1.1,h=5)
    for u,v in ((-3.6,-4),(3.4,-7),(-4,-11)): S.put('barricade',u,v,a=PI+S.R(-.2,.2),tol=2.2)
    S.put('rubble_small',1.6,-9); S.put('bones',-1.8,-12); S.put('shield_broken',2,-3.4); S.put('campfire',-1.6,11.4); S.put('tools_dig',4.4,8); S.put('bedroll',-3.6,12)
    S.foe('resident',1,8.4,a=PI,perch=1,role='くさびの番。石も投げる'); S.foe(S.turn(['spear','axe','reedknight']),-1.2,-6.4,a=PI,role='坂の途中で足止めする。岩の通り道に立っている'); S.foe(S.turn(['spear','resident','hound']),1.4,-10,a=PI,role='坂の下の口')
    S.gift(-3,10.6,[('据え場の約束','「合図は二度。一度だけの時は、味方だ」'),('岩に彫った名','三つ目の岩には、まだ名が無い')],('据え場の飯代','くさび番の銀','税吏の財布'),290)
@scene('坂を引かれる鐘', r=17, slope=(12,32), h=(5,200),
       lure='坂の途中で止まった大鐘と、上へ張られた綱', story='沈む鐘を山へ上げようとした三十人の綱引き。綱の先の者から順に、手だけが残った', do='綱の両脇の引き手を、上と下どちらから崩すか選ぶ', gain='鐘の台車の下の祝い金')
def kanehiki(S):
    S.face(S.up); S.shelf(5); S.ledge(0,11,3); S.put('bell_swamp',0,-.6,a=S.R(-.3,.3),s=1.7,must=1,rz=.1,tol=1.4); S.put('log_a',0,-3,a=.05,s=1.1); S.put('log_a',.3,2.2,a=-.1); S.put('wheel',2.8,-2.6); S.put('stump_a',0,11.4,s=1.3); S.put('capstan',-1.8,11,a=.4,s=1.3); S.put('lantern_post',2.2,10.4,a=.4,must=1); S.light(2.2,10.4,3,r=10)
    for q in (-.9,.9): track(S,'rope_line',[(q,3.2),(q*.9,7.4)],.1)
    S.put('tebukuro',-1.2,5); S.put('glove_pair',1.3,6.2); S.put('kutsu_big',-1.5,7); S.put('bones',3,4); S.put('rubble_small',-3.2,-1.6)
    for k,(u,v) in enumerate(((-2,4.6),(2,6.6))): S.foe(S.turn(['axe','resident','mourner']),u,v,a=0,role='まだ綱を引く手。坂上を向いている')
    S.foe(S.turn(['ringer','hammerer','elite']),.6,12.4,a=PI,role='音頭取り。綱の上で拍子を打つ')
    S.gift(-2.8,.4,[('音頭の文句','「引けや引け、止まった者から鐘になる」'),('手の形の綱擦れ','綱の節ごとに、指の跡が深くなる')],('祝い金','台車の下の銭','音頭取りの袋'),290)
@scene('九十九折りの墓標', r=18, slope=(18,40), h=(8,240),
       lure='坂を上る灯の折れ線', story='一人で坂を上っていった母が、休んだ所ごとに墓標を立てた。最後の一つは自分の分', do='折れ線の角ごとに一人。上の者は下の戦いを見ている', gain='頂の墓の供え')
def tsuzura(S):
    S.face(S.up); P=[(-4,-9),(4,-4.5),(-4,0),(4,4.5),(-1,9.5)]
    for k,(u,v) in enumerate(P): S.ledge(u,v,2.6); S.put('grave_plank' if k<4 else 'grave_ringstone',u,v+.6,a=PI,s=1.1+.1*k); S.put('lantern_ground',u+.9,v); S.light(u+.9,v,.6,r=7); S.put(('offering_grave','cradle','clothes_small','flower_dry','cairn')[k],u-1.1,v-.2,a=S.R(0,6))
    S.put('tree_a',2.2,10.4,a=S.R(0,6),s=1,must=1,tol=2.5); S.life('smoke',-1,9,h=12,s=.8); S.put('coffin_open',-2.6,10.6,a=.4,tol=1)
    F=S.turn([('mourner','handcrawler'),('mourner','hound'),('resident','cagebird')]); S.foe(F[0],4.4,-3.4,a=PI,role='二つ目の角で祈る。下を向いている'); S.foe(F[1],-4.6,1,a=PI,role='三つ目の角の墓の陰'); S.foe(F[0],.6,9.2,a=PI,role='最後の墓の前。最初から見ている')
    S.gift(-2.4,9.2,[('五つ目の墓標','「ここまで」とだけ。日付は明日'),('負い紐','結び目が五つ。上るたび一つずつ緩めてある')],('頂の供え','墓守の銭','負い紐の銭'),260)
# ───────── 急な斜面・崖 ─────────
@scene('根の棚の見張り台', r=11, slope=(24,62), h=(8,260),
       lure='斜面に突き出した杭小屋と、張り出した旗', story='下の道を売った見張りが、棚から動けないまま石を落とし続けている', do='壁を登る・落ちてくる石をよける', gain='棚の奥の包み。下の景色が開ける')
def tana(S):
    S.face(S.down); S.shelf(4.8); S.put('stilt_hut',.4,-1.4,a=S.R(-.2,.2),s=1.1,must=1,tol=1.4); S.life('flag',2.6,.4,w=1.2,h=5.4)
    S.put('stakes_row',.6,3.6,a=S.R(-.1,.1)); S.put('bell_tree',-3.2,1.2,a=.4); S.put('cairn',3,2.4,s=.8); S.put('pot_bowls',-1.8,1.6); S.put('roots_a',.8,-4.4,s=1.1)
    for k in range(3): S.put('boulder_e',1.2+k*.8,2.7+S.R(-.3,.3),a=S.R(0,6),s=.45)                                  # 落とすために寄せた石
    S.foe('resident',.4,2.4,a=0,role='棚の縁から石を落とす。上がって来た者には素手',perch=1)
    if S.i%2: S.foe('cagebird',-3,.6,role='鐘の木に止まり、登る者へ降りる')
    S.gift(-2.4,-2.6,[('見張りの板書き','「下を通った者の数を刻む。今日も一人。昨日と同じ足跡だ」'),('半分の割り符','道を売った代わりに受け取った。相手の半分は、谷の底にある'),('投げ残しの石','一つだけ、顔が彫りかけてある')],('棚の包み','見張りの給金','道を売った銀'),280)
@scene('梯子の崖', r=13, slope=(32,68), h=(8,260), relief=(18,200),
       lure='崖に三段、古い梯子と灯', story='崖の上の家へ通った男の道。いちばん上の梯子だけ、上から外してある', do='登り切る力の配分。段ごとに休める棚', gain='最後の棚の、渡せなかった包み')
def hashigo(S):
    S.face(S.up); L=[(-1.5,-5.5),(1.6,0),(-1,5.5)]
    for k,(u,v) in enumerate(L): S.ledge(u,v,2.5)
    for k,(u,v) in enumerate(L):
        S.put('ladder_lean' if k<2 else 'ladder_fallen',u+.9,v+2,a=S.R(-.1,.1),s=1.5 if k<2 else 1.2,tol=5); S.put('lantern_ground',u-1.2,v+.4); S.light(u-1.2,v+.4,.7,r=9); S.put(('rope_coil','stool_pair','flower_dry')[k],u-.4,v-.7)
    S.put('straw_rope_big',-1,6.8,a=0,s=.95,tol=3,must=1); S.put('prayer_strips',.6,5); S.put('hay',2.4,-.4); S.put('bedroll',2.8,.4); S.life('flag',-2.4,6,w=.9,h=4.6)
    S.foe(S.turn(['resident','archer','resident']),1.8,.4,a=PI,role='二段目の棚。登って来る者へ落とす',perch=1); S.foe(S.turn(['cliffeater','cagebird','iciclebat']),-2,5.4,a=PI,role='三段目の棚の奥')
    S.gift(-.2,6,[('渡せなかった包み','櫛が一本。値札が付いたまま'),('外された梯子の段','足で踏んだ減り方ではない。手で握った減り方'),('崖の上の返事','「もう来ないで。落ちる音を、聞きたくない」')],('棚の包み金','通い路の銭','崖の下で拾った銀'),310)
@scene('崖に掛かった舟の巣', r=12, slope=(28,66), h=(10,260),
       lure='崖の途中に刺さった舟。上を鳥が回る', story='一度だけここまで来た潮が置いていった舟。鵜がそれを巣にして、光る物を集めた', do='登って巣を襲う。鳥は登っている間に来る', gain='舟の中の光り物')
def funanosu(S):
    S.face(S.down); S.shelf(3.8); S.put('boat',0,.8,a=PI/2+S.R(-.3,.3),s=1.35,must=1,rz=S.R(.12,.25),tol=1.8); S.put('mast_fallen',-1,-2.4,a=.4,s=.8,tol=2.5); S.put('hay',.6,.9,y=.4); S.put('net_heap',-1.4,2.6); S.put('driftwood_b',2.4,2.4); S.put('eel_trap',2.8,-.4); S.put('fish_bone',1,3); S.put('kai',-2.8,1.4,a=.5); S.put('anchor_small',3.2,1.6)
    S.life('gull',0,1,n=7,fly=1,R=9,up=9); S.life('cloth',-1.6,-1.6,w=1.4,h=1.6) if 0 else None; [S.foe(S.turn(['cormorant','cagebird','cormorant','heron']),u,v,role='巣の番。登る者の手を狙う') for u,v in((-1.8,-.8),(2,-1.6))]
    S.gift(-.4,-1.6,[('巣の中の指輪','内側に同じ名が三つ。三つとも違う手で彫ってある'),('舟の船名板','「かえり」。裏に「ゆき」')],('巣の光り物','鵜の溜めた銀','舟底の銭'),300)
@scene('抱き根の岩祠', r=11, slope=(26,64), h=(10,260),
       lure='岩肌を抱いた太い根と、奥の蝋燭の灯', story='修行者が岩に向かって座り、根が先に悟って抱き込んだ', do='背を向けた僧に、棚の狭さの中で近づく', gain='祠の納め物')
def iwahokora(S):
    S.face(S.down); S.shelf(4.2); S.put('root_arch',0,-1.6,a=0,s=.62,must=1,tol=2.5); S.put('shrine_small',0,-2.6,a=0,s=1.5); S.put('candles',-.8,-1.8); S.put('candles',.9,-1.7,s=1.3); S.light(0,-2,1.2,r=11); S.put('stone_row',0,1.8); S.put('statue_small',-2.6,.4,a=.4,s=1.3); S.put('statue_small',2.6,.2,a=-.4,s=1.2); S.put('roots_a',-3.4,-2.2,a=.8); S.put('mossrock_1',3.6,1.6); S.put('bell_hand',1.6,.8)
    S.foe('monk',0,-.6,a=PI,role='岩へ向かって座る。鈴に触れると立つ'); S.foe(S.turn(['handcrawler','rootman','lurelight']),-2.8,2.2,role='根の一本のふり') if S.i%3 else None
    S.gift(.6,-3.2,[('岩に向いた座の跡','膝の跡が二つ、向かい合わせに'),('息の経','字が無い。息継ぎの印だけが並ぶ'),('岩の割れ目の文','「背中の方で、海が鳴くのをやめた」')],('祠の納め物','行者の托鉢銭','岩の割れ目の銀'),300)
@scene('彫りかけの崖の石切り場', r=14, slope=(24,60), h=(8,260),
       lure='崖に彫りかけた大きな顔のない像', story='王の像を彫るために切り開いた棚。顔の番になって、彫り手が王の顔を思い出せなくなった', do='切り石を盾にして、上の段の石工へ近づく', gain='石工頭の賃金箱')
def ishikiri(S):
    S.face(S.down); S.shelf(6); S.put('statue',0,-3,a=S.R(-.15,.15),s=1.5,must=1,tol=2); S.put('ladder_lean',1.8,-2.4,a=PI,s=1.5); S.put('shovel_k',-3.6,-1.6); S.put('rubble_wall',-3.2,2.4,a=.2,s=1.1); S.put('rubble_wall',3,3,a=-.3,s=1.2); S.put('slab_a',4.2,.4,s=1.4); S.put('slab_a',4.1,.5,y=.55,s=1.2); S.put('sledge',-1,3.4,a=1.2); S.put('kusabi',-.8,-1); S.put('nomi',.9,-.8); S.put('grindstone',-4.4,.6); S.put('rubble_small',1.6,1.4); S.put('rubble_small',-2,.2); S.put('sawhorse',2.4,1.6); S.life('dust',0,-2,y=3)
    S.foe(S.turn(['hammerer','axe','hammerer']),1.2,-1,a=PI,role='像の足を彫り続ける。槌の音で耳が利かない'); S.foe('resident',-3.4,.6,a=0,perch=1,role='切り屑を下へ捨てる。登る者に当たる')
    S.gift(-4,-2.6,[('石工頭の図面','顔の所だけ、何度も削って紙が破れている'),('小さい試し彫り','顔が全部ある。どれも、彫った石工自身の顔')],('石工頭の賃金箱','楔代','王の前金'),310)
@scene('崖の寝ぐら', r=12, slope=(24,56), h=(8,240),
       lure='崖の中ほどから上る煙と、干した衣', story='村を捨てた一家が、誰も登って来ない棚に暮らしを移した。登って来た者は、これまで全員落とした', do='煙の真下から登ると見つかる。脇から回って背へ', gain='寝床の下の蓄え')
def negura(S):
    S.face(S.down); S.shelf(5.2); S.put('reedhut',-1.4,-2,a=S.R(-.2,.3),s=.8,must=1,tol=2); fire(S,1.8,.6,14,1.); S.put('hearth_pot',2.9,.4); S.put('clothes_line',2.8,-2.6,a=.3); S.put('monohoshi',-3.4,2.6,a=1.3); S.put('fence_drift',.2,4,a=.1); S.put('jars_row',-4,.2,a=1.2); S.put('isu_small',.9,1.6); S.put('kago',-2.8,1.6); S.put('peat_stack',4,-.8); S.put('basket_shell',.6,2.6)
    S.foe('resident',2.6,1.8,a=PI,role='鍋の番'); S.foe('resident',-.4,3,a=0,perch=1,role='棚の縁に座り、下を見張る'); S.foe(S.turn(['hound','ashi_kawauso','laundress']),-3,-.4,a=.3,role='小屋の口')
    S.gift(-1.4,-1.8,[('暮らしの決まり','「煙は昼だけ。客は夜だけ。落とす時は、名を訊いてから」'),('落とした者の名の一覧','最後の三つは、同じ苗字')],('寝床の下の蓄え','鍋の下の銀','落ちた者の財布'),290)
@scene('物見の立ち枯れ松', r=10, slope=(20,58), h=(14,260), relief=(20,200),
       lure='稜線に突き出た立ち枯れの大松', story='舟の帰りを見る松。見張りは縄で体を幹に括り、そのまま枯れた', do='崖を登り、松の根方で一騎打ち', gain='松のうろの銭と、次の村までの見通し')
def monomi(S):
    S.face(S.down); S.shelf(4); S.put('pine_dead',0,-.4,a=S.R(0,6),s=S.R(1,1.25),must=1,tol=2.4,rx=S.R(-.05,.12)); S.put('rope_tangle',.8,.9); S.put('kui_tsuna' if 0 else 'mooring_post',-1.6,1.8); S.put('stone_row',.6,2.8); S.put('cairn',2.6,1.2,s=.8); S.put('lamp_broken',-.9,1.2); S.put('greyrock_6',-2.8,-1.4); S.put('greyrock_3',2.4,-2); S.life('crow',0,0,n=5,r=5); S.life('gull',0,0,n=4,fly=1,R=8,up=13)
    S.foe(S.turn(['reedknight','elite','archer','headsman']),.8,1.8,a=0,role='松の下で海を見る。登り切った者にだけ剣を抜く'); S.gift(-.8,-1.8,[('見張りの縄','内側に、背中の形に磨れた幹'),('帰り舟の数','行きの数より、二つ多い'),('松に刻んだ合図','「灯三つ、帰る。灯二つ、帰らない。灯一つ、来る」')],('うろの銭','物見の給金','松の根方の銀'),330)
# ───────── 中の三角（高さ12〜25m・幅40〜80m）：眺めを塞ぎ、登るか回るかを選ばせる ─────────
@scene('柳の丘', mid=27, slope=(0,18), h=(.5,120), lure='平野に盛り上がる丘と、頂に垂れる枯れ柳', story='洪水のたびに、村はこの丘へ逃げた。最後の時は、先に登った者が後の者を登らせなかった', do='丘を登るか回るか。頂で眠る群れを、起こさずに一人ずつ', gain='頂の避難の蔵')
def m_yanagi(S):
    S.face(S.next); S.hill(0,0,28,S.R(9,12)); S.ground('flat',0,0,9,-.6,5)
    for u,v,q in((-5.5,-3,1.15),(5.8,-4.6,1.05),(-1,-8.5,.9),(7,5.6,.8)): S.put('willow',u,v,a=S.R(0,6),s=q,tol=3.4,must=q>1.1)
    S.put('longhouse',.6,3.6,a=PI,s=.95,tol=1.4); fire(S,-1.6,-1.2,16,1.1); S.put('stakes_row',-8.6,6.4,a=.8,s=1.3,tol=2); S.put('stakes_row',7.8,9.6,a=-.5,s=1.3,tol=2); S.ledge(3,16,3.2); S.put('stakes_row',3,19,a=.1,s=1.2,tol=2); S.put('torch',1.2,16.4); S.light(1.2,16.4,2,r=10); S.life('fire',1.2,16.4,y=2.1,s=.35); S.put('reed_sheaves',4.8,15); S.foe('spear',2.6,17,a=0,role='坂の途中の棚で見張る')      # 斜面の途中の一手：棚の見張り・落ちた舟・根
    S.put('reed_boat',-9,17,a=S.R(0,6),s=1.3,lay=1); S.put('roots_a',-5,13,a=.4,s=1.5,lay=1); S.put('roots_a',9,14,a=1.9,s=1.4,lay=1); S.put('ladder_fallen',6,21,a=.3,s=1.2,lay=1); S.put('mangrove',-12,8,a=1,s=.75,tol=4); S.put('grave_plank',10.4,-10.6,tol=2); S.put('grave_plank',12.2,-9.4,tol=2)
    for k,(u,v) in enumerate(((-3,-1.4),(-1.2,-3),(.6,-1))): S.foe('axe' if k!=1 else 'spear',u,v,role='火を囲んで眠る' if k else '火に当たって座る当番')
    S.foe(S.turn(['reedknight','elite']),2.8,6.4,a=0,role='丘の肩で、登って来る者を見張る'); S.updraft(-4,16)
    S.gift(2.6,1.2,[('避難の数え','「先の者 三十。後の者 数えず」'),('丘の柵の釘','外側からでなく、内側から打ってある')],('避難の蔵の銭','村の共の蓄え'),420)
@scene('枯れ松の尾根', mid=30, slope=(0,16), h=(1,110), lure='背の揃わない枯れ松が、尾根の上に列をなす', story='葦に潮が上がり、松は立ったまま塩で枯れた。枝には、降りられなくなった見張りがまだ居る', do='松の間を縫って進む。獣に追われたら尾根へ登る', gain='尾根の切れ目の見張り小屋')
def m_matsu(S):
    S.face(S.next+PI/2)
    for v in (-20,-8,5,18): S.ground('mound',S.R(-4,4),v,15,S.R(7,10))
    for k in range(7): S.put('pine_dead',S.R(-5,5),-22+k*7+S.R(-1.5,1.5),a=S.R(0,6),s=S.R(.85,1.25),tol=3.4,must=k==3)
    S.put('stilt_hut',1.4,2.6,a=PI/2,s=1.2,tol=2.4); S.life('flag',1.4,3.6,w=1.2,h=6); S.put('log_b',-6,-9,a=.4,tol=2.6); S.put('log_b',6.4,11,a=1.2,tol=2.6); S.put('stump_a',-3,12,tol=2); S.put('root_arch',7.4,-15,a=PI/2,s=.7,tol=3.4); S.put('bones',-7.6,-1,tol=2); S.life('crow',0,-6,n=6,r=6); S.life('gull',0,4,n=5,fly=1,R=12,up=16)
    H=S.turn(['hound','frostwolf','ashi_kawauso']); S.foe(H,-10,-4,role='尾根の裾を巡る群れ'); S.foe(H,-9,2,role='群れの二頭目'); S.foe(H,9.6,6,role='反対の裾から挟む'); S.foe_on('stilt_hut','archer',a=PI/2,role='見張り小屋から射る'); S.updraft(10,-6)
    S.gift(3.4,4.4,[('見張りの交代札','次の名の所に、松の皮が貼ってある'),('松脂の塊','中に、耳飾りが片方')],('見張り小屋の手当','松脂の代'),430)
@scene('沈み寺の築山', mid=30, slope=(0,12), h=(.4,70), lure='切り立った石の台と、その上の寺の屋根', story='沈むと分かった寺が、本堂だけを台の上へ移した。台を積む石は、村の墓石だった', do='一息の高さ（8m）の壁を登るか、裏の石段から僧兵の前へ出るか', gain='本堂の納戸')
def m_tera(S):
    S.face(S.next); S.hill(0,-2,33,4.5,2); S.mesa(0,0,13,4.6,3.); S.stair(13); S.put('tile_roof_sunk',0,-2,a=PI,s=1.25,must=1,tol=1.4); S.put('pagoda_stub',-7.6,4,a=.4,s=1.4,must=1,tol=1.4); S.put('bell_swamp',7.4,3.2,s=1.3,tol=1.2); S.mech('chime',7.4,3.2,r=2); S.put('straw_rope_big',0,8.4,a=0,s=1.15); S.put('lantern_post',-3,7.6); S.light(-3,7.6,3,r=12); S.put('lantern_post',3.4,7.4,a=2)
    for k in range(5): a=-1.+k*.5; S.put('grave_ringstone' if k%2 else 'grave_slab_broken',math.sin(a)*18,math.cos(a)*18,a=a,tol=2)
    S.put('ladder_lean',10,-9.6,a=2.2,s=1.6,tol=9); S.put('candles',1.4,3); S.put('candles',-1.2,3.2); S.put('statue_small',4.6,-6.4,s=1.4); S.life('smoke',0,1.4,h=18,s=1.1); S.put('campfire',0,2.6)
    S.foe('monk',-1.8,4.6,a=PI,role='本堂へ向かって祈る'); S.foe('monk',2,4.6,a=PI,role='本堂へ向かって祈る二人目'); S.foe(S.turn(['elite','reedknight','headsman']),0,10.6,a=0,role='石段の上の寺侍。縁から下を見張る'); S.foe('ringer',6.4,1.2,a=1,role='鐘の番'); S.updraft(-16,-4)
    S.gift(.4,-6.8,[('移し替えの帳','石の数と、同じ数の戒名'),('台の石の裏','「逆さに積むこと。読まれるので」')],('納戸の寺銭','本堂の賽銭','石積みの手間賃'),460)
@scene('葦に呑まれた物見の砦', mid=31, slope=(0,14), h=(1,100), lure='葦の丘に割れ残る高い城壁', story='水門を守る砦。水が来た夜、水門ではなく砦の門を閉めた', do='割れ目から正面へ、または壁を登って射手から。中庭は直径12mの戦う場', gain='壁の上の兵の間')
def m_toride(S):
    S.face(S.next); S.hill(0,0,32,6,3); S.ground('flat',0,-3,14,0,6); S.put('citywall_ruin',0,-9.5,a=PI,s=1,must=1,tol=2.4); S.put('stub',-9,-3,s=1.4,tol=1.6); S.put('stub',9.2,-2,s=1.2,tol=1.6); S.put('column_fallen',-7,5,a=.7,tol=1.6); S.put('rubble_wall',5,8.4,a=.2,s=1.4); S.put('rubble_wall',-3,9.4,a=-.2,s=1.4); S.put('barricade',1.4,10.6,a=.1); S.put('tent',5.6,-3.4,a=-1); fire(S,-.6,.4,16,1.1); S.put('crates',-4.6,-4.6); S.put('spear',-1.8,2.4,rz=.2); S.put('shield_broken',2,3); S.life('flag',-5.2,-9.4,w=1.6,h=20); S.put('willow',12,8,a=1,s=.9,tol=2.6); S.put('reed_green',-11,8,tol=2)
    S.foe_on('citywall_ruin','archer',a=PI,role='壁の上から射る。登れば一太刀'); S.foe('spear',1.2,7.6,a=0,role='割れ目の口で見張る'); S.foe('axe',-1.6,1.6,a=PI,role='火に当たって座る'); S.foe(S.turn(['knight','elite','reedknight']),1.6,-3,a=0,role='中庭の主。三人目が倒れると歩いてくる'); S.updraft(-13,2)
    S.gift(-4,-6.6,[('砦の最後の命令','「門は開けるな。声が親のものでも」'),('水門の鍵','一度も使われていない。歯が光っている')],('兵の間の給金','砦の軍資','水門番の銭'),470)
@scene('根の肋の尾根', mid=30, slope=(0,18), h=(1,120), lure='尾根の上に、大きな根の輪が肋のように並ぶ', story='倒れて百年の神木。幹は土に還り、根だけが立っている。村は輪の下の道を「喉」と呼び、死者を通した', do='輪の下をくぐると根が降りてくる。輪の背を渡れば、上から先に落とせる', gain='いちばん奥の輪の宮')
def m_shinboku(S):
    S.face(S.next)
    for v,r_,h in((-17,13,5.5),(-5,14,8.),(8,13,7.),(20,12,3.4)): S.ground('mound',0,v,r_,h)
    for v in(14,5,-4,-13): S.ground('flat',0,v,7.,0,5)      # 尾根の背を、輪が立つ幅だけ平らに
    for k,(v,q) in enumerate(((14,1.05),(5,1.25),(-4,1.45),(-13,1.2))): S.put('root_arch',S.R(-.5,.5),v,a=S.R(-.12,.12),s=q,must=k==2,tol=4.5)
    S.put('mangrove',-8,9,a=1,s=.9,tol=3.4); S.put('willow',9,-8,a=2,s=.8,tol=3.4); S.put('roots_a',-4.6,-7,a=.6,s=1.4,tol=2.4); S.put('roots_a',5,1,a=2.2,s=1.3,tol=2.4); S.put('stump_a',5.6,12,s=1.1,tol=2); S.put('shrine_small',0,-17.4,s=1.7,tol=2); S.put('candles',1,-16.6,tol=2); S.light(0,-16.6,1.4,r=12); S.put('lantern_ground',1.4,10); S.light(1.4,10,.8,r=9); S.put('prayer_strips',-2.4,18,tol=2); S.put('coffin_open',-1.6,2,a=.2,tol=1.6); S.life('crow',0,-3,n=5,r=5)
    S.foe('rootman',1.4,-6,role='輪の根もと。くぐる者の背で起きる'); S.foe(S.turn(['handcrawler','reedhands','rootman']),-1.8,4,role='輪の上から降りる'); S.foe(S.turn(['elite','headsman','reedknight']),0,-14.6,a=0,role='宮の前で道を見張る'); S.updraft(12,3)
    S.gift(0,-18.8,[('喉の道の歌','「下をくぐるは帰る者 上を渡るは帰らぬ者」'),('年輪の写し','真ん中の輪だけ、四角い')],('輪の宮の供え','神木の賽銭'),470)
@scene('葦舟の墓山', mid=26, slope=(0,12), h=(.4,70), deep=1, lure='積み重なった舟の山が、水面から立ち上がる', story='乗り手を亡くした舟を、村は燃やさずに積んだ。山が高くなるほど、山から櫂の音がするようになった', do='舟の段を跳んで登る。中で何かが漕いでいる', gain='いちばん上の舟の中')
def m_funayama(S):
    S.need(S.depth(0,0)<2.2); S.face(S.water); d=max(0,S.depth(0,0)); S.ground('mound',0,0,13,7.5+d); S.ground('mound',0,9,11,2.4+d*.6); S.ground('mound',-7,-6,9,2.4+d*.5)
    for k in range(18): a=k*2.4; q=15.-k*.78; S.put(('boat','reed_boat','boat','coffin_raft')[k%4],math.sin(a)*q,math.cos(a)*q,a=a+PI/2+S.R(-.5,.5),s=S.R(1.3,1.6),lay=1,sink=.15,pile=1)
    S.put('hull_side',2.4,-3.4,a=.5,s=1.15,must=1,tol=4,pile=1); S.put('hull_side',-4.6,2.6,a=2.2,s=.95,tol=4,pile=1); S.put('boat_half',-1.4,-.4,a=.3,s=1.9,tol=2.6,pile=1); S.put('mast_fallen',-6,4,a=1.2,tol=3.4); S.put('oars_lean',2,2.2,s=1.3,tol=1.6); S.put('lantern_post',1.4,.8,must=1,tol=1.8,pile=1); S.light(1.4,.8,3,r=15); S.life('gull',0,0,n=8,fly=1,R=11,up=12); S.put('kai',4,10,tol=2)
    S.foe(S.turn(['mourner','diver','mourner']),.6,2,a=PI,role='頂の舟へ向かって祈る'); S.foe(S.turn(['eelbell','leechrope','crabhelm']),-10,8,role='裾の舟の下'); S.foe(S.turn(['spear','netter']),8,-8,role='山の裾で櫂を並べる'); S.put('torch',7,8,tol=1.5); S.light(7,8,2,r=9); S.put('ladder_lean',3,12.4,a=PI,s=1.5,tol=5); S.updraft(-13,-4)
    S.gift(-.6,1.2,[('舟の名の列','どの舟も、名の前に「もう一度」と彫り足してある'),('濡れた櫂','昨日の水で濡れている')],('頂の舟の銭','渡し賃の山'),430)
ARM={'葦人形の仕立て場':['ito_guruma','migawari_ningyou'],'蓮灯の淵':['hotaru'],'止まった水車':['kuruma'],'切り株の評定':['ondori'],'柵の抜け道':['yowasa'],'締め綱の柳':['nejire_gi','utsusemi'],'鷺寄せの浅場':['hane_kazari'],'獺の堰':['kame_no_toshi'],'泥に傾く大鐘':['tsuchigami'],'沈み寺の築山':['shio_no_mimi'],'根の肋の尾根':['nejire_gi'],'枯れ松の尾根':['utsusemi'],'葦舟の墓山':['ukiwa'],'崖の寝ぐら':['kobushi','hitori'],'上がれない葬列の筏':['wakachi'],'耳塚の輪':['fue_no_ne'],'抱き根の岩祠':['shizuku_ishi'],'柳の丘':['kobushi']}
# ───────── 新しい部品の場面（部品班 2026-12-23） ─────────
def bridge(S):
    """谷や窪みに渡せる所を探して、両端に棚を切り、吊り橋を掛ける。渡せなければ場面をやめる"""
    a0=S.a; best=None
    for L in(25,18,12):
        for k in range(12):
            S.face(k*PI/12); h=[S.H(0,v) for v in(-L/2,L/2,0,-L/4,L/4)]
            if abs(h[0]-h[1])<3.4 and min(h[:2])-max(h[2:])>1.2 and min(h[:2])-h[2]>4.2: best=(L,k*PI/12,(h[0]+h[1])/2); break
        if best: break
    S.need(best,'橋の掛かる窪みが無い'); L,a,y=best; S.face(a); return L,y
@scene('谷の吊り橋', r=17, slope=(0,60), h=(3,230), relief=(9,200), lure='谷に渡した長い吊り橋と、両端の高い柱', story='対岸の村と縁を切るため、両側から同時に切り始めた。先に切り終えた方が落ちると気づき、どちらも手を止めた', do='揺れる橋の上で前後を挟まれる。下へ落ちて斬り直すか、帆で逃げる', gain='橋のたもとの切り賃', weight=.9)
def tsuribashi(S):
    L,y=bridge(S); e=L/2+3.4; [S.ground('flat',0,q*e,5.,y-S.H(0,q*e),4) for q in(-1,1)]; S.put('sus_bridge_%d'%L,0,0,a=0,y=y-S.H(0,0)+.05,must=1); S.ground('flat',-6,e+3,4,y-S.H(-6,e+3),4); S.put('watch_wood',-6,e+3,a=PI/2,tol=1.6); S.put('lantern_post',2.6,e,a=.6); S.light(2.6,e,3,r=11); S.put('cairn',-2.6,-e,s=.9); S.put('prayer_strips',-2.4,e+.6); S.put('axe',1.4,-e+1,rx=.3); S.put('rope_coil',2,-e-1); S.put('bedroll',-2,e+2); S.life('flag',-2.8,e,w=1.2,h=5.4); S.put('bones',.6,1.4); S.put('plank_single',-1,-.8)
    S.foe(S.turn(['axe','reedknight','axe']),0,e+.6,a=PI,role='こちら側の綱に斧を当てて待つ'); S.foe(S.turn(['spear','netter','spear']),0,-e-.6,a=0,role='向こう側の綱を見張る'); S.foe(S.turn(['leechrope','hound','rootman']),2.4,.8,role='橋の下で、落ちた者を待つ') if S.i%2 else None
    S.gift(-1.4,-e-2,[('縁切りの約束','「せえの、で切る」。それきり、合図が無い'),('橋板の裏の名','両岸の子の名が、一枚ずつ交互に')],('切り賃','橋の通い銭','たもとの賽銭'),310)
@scene('首の折れた見張り塔', r=15, slope=(0,20), h=(2,180), lure='葦の上に頭を出す、割れた石の塔', story='塔番は敵を見つけるたびに石を一つ抜いて投げた。塔が先に無くなる', do='崩れた西の肩から登って背を取るか、戸口から入って見上げるか', gain='中二階に残る塔番の箱', weight=.9)
def kubiore(S):
    S.face(S.road if S.droad<90 else S.next); S.shelf(6.5); S.put('watch_ruin',0,0,a=0,s=1.05,must=1,tol=1.5); S.put('rubble_wall',-4.6,2.4,a=.8); S.put('rubble_small',-5.2,-1.6); S.put('ladder_fallen',2,4.6,a=.3); S.put('stakes_row',5.4,3.4,a=-.5,s=1.2); S.put('reed_sheaves',5.2,-2.4); S.life('flag',2,-2,w=1.2,h=12.6); fire(S,-1.4,5.4,14,.9); S.put('stool_pair',-2.8,5.8); S.put('arrows_ground',2.8,7); S.put('arrows_ground',-1,8.6)
    S.foe_on('watch_ruin','archer',2,a=0,role='塔の角の上から射る'); S.foe('axe',-1.6,6.6,a=PI,role='火に当たって座る控え'); S.foe(S.turn(['reedknight','spear','elite']),.6,3.8,a=0,role='戸口を見張る')
    S.gift_on('watch_ruin',0,(5,-3),lore=[('塔番の数え石','投げた石の数。最後の一つは、塔の名の彫られた石'),('敵を見た記録','「北に一人」が毎晩。北には、塔の影しか無い')],echo=('塔番の箱','矢の代金','見張りの賞与'),val=330)
@scene('風よけの陰の一夜', r=13, slope=(0,22), h=(2,220), lure='弧を描く帆布の風よけと、漏れる灯', story='狩人が二人、同じ獲物を追って同じ陰に入った。朝になったら殺し合うと決めて、眠った', do='風上から近づけば音が消える。先に眠っている方から', gain='二人ぶんの獲物の銭')
def kazayoke(S):
    S.face(S.wind+PI); S.shelf(5); S.put('windbreak_camp',0,0,a=PI,s=1.15,must=1,tol=1.4); S.life('fire',0,-.6,s=.8); S.life('smoke',0,-.6,h=16,s=1.1); S.light(0,-.6,1,r=11); S.put('fish_rack',4.8,-1.6,a=.5); S.put('eel_trap',-4.4,-1); S.put('arrows_ground',3.4,-3.6); S.put('bones',-3.6,-3.4); S.put('spear',-2.4,1.2,rz=.2); S.put('pine_dead',-6,3,a=S.R(0,6),s=.75,tol=2.4)
    S.foe('axe',-1.4,-1.8,a=.4,role='風よけの陰で眠る狩人'); S.foe('spear',1.8,-1.6,a=-.4,role='火を挟んで眠るもう一人'); S.foe(S.turn(['hound','ashi_kawauso','hound']),3.6,-4,role='獲物を漁る二人の犬'); S.gift(2.8,-.4,[('朝の約束','「先に起きた方が、起こす。それから」'),('分けた獲物','頭と尾。真ん中は、どちらの鍋にも無い')],('獲物の銭','毛皮の前金','賭けた銀'),250)
ARM.update({'首の折れた見張り塔':['fue_no_ne'],'谷の吊り橋':['yowasa']})
