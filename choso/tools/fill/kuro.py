"""黒砂の炉浜の場面 30種。土地の理由：炉（焚く・吹く・注ぐ・冷める）、滓（捨てる・積もる・割れる）、掘り跡（掘る・崩れる・塞ぐ・運ぶ）、六角の岩と噴気"""
import math
from okbase import scene,LURE,MORE,PI
K='kuro'
LURE.update(k_suteba='煙を上げる、黒い滓の山',k_tategushi='竪穴の上の巻き上げ櫓',k_fukikko='赤く明滅する坩堝と、太い煙',k_funki='六つ数えるごとに噴き上がる湯気の柱',k_yagi='崖の途中の白い塩と、動く影',k_kaneba='伏せた大鐘の並びと、小さな灯',k_kido='坂を下る軌道と、その下の煙',k_sunahire='砂から突き出た肋骨の列',k_mushi='板の隙間から湯気の漏れる小屋',k_kani='岩の間で赤く光る殻',k_su='六角の岩の頂の、火の粉の上がる巣',k_igata='傾いた大坩堝の赤い光と、昇る煙',k_sakabaka='岩を積んだ墓と、積み続ける人影',k_hassha='岩へ延びる導火線と、休む者の煙',k_ochiishi='崖の縁に寄せた石と、旗',k_shotai='焼けた荷車の列と、舞う鴉',k_tsuna='六角の岩から下へ張られた綱',k_hiban='三人が囲む火',k_garasu='日を返して光る黒い岩',k_kusari='高い渡り足場と、垂れた鎖',k_kochi='山腹に開いた岩の口と、その前の灯',k_sumiyaki='炭窯の煙',k_shizumu='砂に沈んだ大屋根',k_funetoki='砂の上の船腹と、斧の音',k_kazayoke='風下に人の形を残した岩',k_iwami='六角の岩の頂の射手と、旗',k_kagura='輪になって回る火の粉',k_deshi='二つの槌の音と、炉の赤い光',k_haihori='灰の丘から伸びた手と、立つ煙',k_nukegara='立ったまま残った人の形の鋳型と、灯')
MORE.update(k_suteba=['滓の中の銀粒','捨て賃','溶け残りの環'],k_tategushi=['巻き手の賃札','縄の結び目の銀','坑夫の歯'],k_fukikko=['炉口の飾り鋲','鞴番の夜食代','湯口の金'],k_funki=['岩の上の包み','吹き上げられた銭','湯気に磨かれた石'],k_yagi=['塩の塊の下','角に絡んだ環','山羊飼いの笛'],k_kaneba=['鐘の内側の銘','舌の無い理由の札','鋳損ないの割り引き'],k_kido=['車止めの銭','軌道番の札','宙の車の荷'],k_sunahire=['肋の間の銀','砂に磨かれた環','船大工の墨壺'],k_mushi=['湯の花','垢すりの石','番台の銭'],k_kani=['殻に付いた銀','焼き付いた兜','鋏の間の指輪'],k_su=['巣の中の釦','盗まれた銀','熾の芯'],k_igata=['型の中の指輪','漏れた青銅','職人の印'],k_sakabaka=['墓守の数え石','灯油の代金','名の無い札'],k_hassha=['火口の箱','歌の文句','発破の割増'],k_ochiishi=['落とし賃','石の数の刻み','見張りの外套の銭'],k_shotai=['焼け残りの帳面','荷主の印','溶けて固まった銭'],k_tsuna=['縄番の手袋','滑車の油銭','上の荷の札'],k_hiban=['火守りの交代札','賭けの銭','焼けた芋の皮'],k_garasu=['映らない鏡','黒い硝子の刃','磨き粉の袋'],k_kusari=['鎖の端の環','吊られた者の釦','解体賃'],k_kochi=['坑口の守り札','掘り賃の前借り','木組みの楔'],k_sumiyaki=['窯の口の銭','炭焼きの眉','俵の札'],k_shizumu=['梁の上の箱','親方の判','砂の中の椀'],k_funetoki=['船釘の束','竜骨の銀','船名の板'],k_kazayoke=['風待ちの財布','口に当てた布','数え石'],k_iwami=['見張りの遠眼鏡','矢の代金','岩の頂の貯え'],k_kagura=['火の輪の留め具','踊り手の足環','焦げた投げ銭'],k_deshi=['弟子の初鎚','親方の割り符','打ち損ねの釘'],k_haihori=['灰の中の匙','足袋の片方','掻き手の数え紐'],k_nukegara=['型の胸の銀','抜けた者の名','土の指の環'])
@scene('k_suteba',K,'炉から出た滓を捨てる山。桶の列は途切れず、熱い滓の中に、捨てた者自身も混じっていく','山へ登り、熱い滓の玉を列へ転がす','山の頂の銀粒',18,(0,.3),'down')
def _(S):
    S.ground('mound',0,-5,8,S.ch(5.,6.,7.)); S.ground('flat',0,-5,1.8,0.,e=2.4); 
    for u,v,q in((-2.6,-7.6,1.1),(3.8,-3.6,.8),(-5.4,-1.4,1.),(5.6,-8,.9),(-1.6,2.6,.7),(-6.4,4,.8)): S.add('slag',u,v,S.j(3),q,y=S.h(u,v)-.5*q)
    S.add('handcart_tipped',2.8,5.4,.6,1.2); S.litter(['greyrock_5','oke_broken','bucket_over','rubble_small'],0,6,5,6); S.life('steam',-2.2,-7,s=1.2,h=4); S.life('smoke',0,-6,s=1.2,h=22)
    S.need(S.pour('slagball',[(0,-3.8),(S.j(1),2),(S.j(2),9),(S.j(3),15)],(1.6,-5.6),3.,shots=3),'山が低い')
    S.need(S.foe('ashghoul',-3.8,8.6,.6,role='灰の下に伏せる'),'灰の者が立てない'); S.job('haul',0,0,path=[(5,15,3.4),(1.2,8.4,3.2)],role='滓を捨てに来る'); S.job('dig',4.2,8.6,2.6,role='滓を選る') if S.yes(.6) else S.foe('ashghoul',4.4,6,2.6,role='灰の下に伏せる')
    S.item(-.4,-6.4,140,'滓の中の銀粒','捨てた後で、値の付くことがある。')
@scene('k_tategushi',K,'竪穴に綱が降りたまま、巻き手は合図を待っている。下からの合図は、三日前から同じ間で続く','櫓を守る者と戦う','巻き手の賃札',14,(0,.28))
def _(S):
    S.shelf(5); S.add('shaft_head',0,0,S.ch(0,1.57),1.2,keep=1); S.add('soil_mound',4.2,-1.6,.4,1.4); S.add('soil_mound',4.8,1.6,1.9,1.1); S.add('soil_mound',-4.4,-2.6,.9,1.2); S.add('capstan',-3.4,1.4,.4,.9); S.add('rope_line',-1.8,.8,1.2); S.litter(['tools_dig','crate_trays','oke_2','shovel','greyrock_3','lamp_broken'],1,3.4,4,7); S.add('lantern_post',2.8,3.4,.6); S.light(2.8,3.4,2.9,9)
    S.job('dig',3.4,-3.8,.8,role='土を除ける'); S.job('watch',-1.2,4.6,0,who='spear',role='合図を待つ巻き手'); S.job('sit',-5,2.6,1.2,who='elite',role='掘り高を数える頭') if S.yes(.4) else S.job('dig',5.8,-.6,-1.6,role='土を除ける')
    S.item(-1.6,-2.6,120,'巻き手の賃札','下ろした数と、上げた数が合わない。')
@scene('k_fukikko',K,'注ぐ型はもう無いのに、火だけは落とせない。鞴を踏む者の足は、とうに骨になっている','火のそばで戦う','炉口の飾り鋲',14,(0,.24))
def _(S):
    S.shelf(6); S.add('crucible',0,0,0,1.05,keep=1); S.life('fire',0,.6,y=2.2,s=1.1); S.life('smoke',0,0,y=3,s=1.4,h=26); S.life('spark',0,.6,y=2.4,box=[3,4,3]); S.light(0,1.2,2.6,13,(1,.42,.14)); S.add('woodpile',-3.6,-2.6,.5,1.2); S.add('peat_stack',-4.2,.4,.3,1.2); S.add('slag',5.2,-1.6,.8,.8); S.litter(['tools_carp','oke_ware','kizuchi','pot_big'],2.6,3.2,2.6,5)
    S.job('bellows',2.8,1.2,-1.9,role='鞴を踏む',fire=(0,.6,2.0)); S.foe('hammerer',-2.4,3.8,.4,role='次の湯を待つ') if S.yes(.6) else S.job('watch',-2.4,3.8,0,who='elite',r=2.4,role='湯の番')
    S.item(-1.4,-3.2,150,'炉口の飾り鋲','親方が代わるたび、一つ足した。')
@scene('k_funki',K,'岩の割れ目から、六つ数えるごとに湯気が噴く。荷を吹き上げて岩へ上げる、近道だった','噴気に乗って滑空する','吹き上げられた包み',14,(0,.33),'down')
def _(S):
    S.shelf(5); S.mech('vent',0,0,r=1.9,dir=[0,0],push=1,up=S.ch(9,10,11),period=6,phase=0,dur=1.1,warn=1.3,on='both')
    for a in(.3,1.4,2.4,3.6,4.9): S.add(S.ch('boulder_c','boulder_d','boulder_e'),math.sin(a)*3.5,math.cos(a)*3.5,a,S.ch(.8,1.,1.2))
    S.add('basalt',-1.5,-7.4,S.j(.6),1.1,keep=1); S.life('steam',0,0,s=1.1,h=6); S.life('smoke',0,0,s=.8,h=15); S.light(0,0,.6,10,(1,.4,.12)); S.life('spark',0,0,y=1.); S.add('crane_frame',4.6,-2.4,.4,1.6,keep=1); S.add('lantern_post',-4.8,5.4,.4); S.light(-4.8,5.4,2.9,10); S.litter(['crate_smashed','cloth_burnt','plank_single','bones'],1,6,4,5)
    S.job('loot',2.6,6,.4,role='吹き落とされた荷を漁る'); S.foe('emberbird',3.6,-5,2.,role='湯気の縁を舞う') if S.yes(.5) else S.job('watch',-4.4,4.2,0,who='spear',role='噴く間を数える')
    S.item(5.2,2.8,130,'吹き上げられた包み','六つ数えて、七つ目で手を放す。')
@scene('k_yagi',K,'火口の壁に、塩を求めて山羊が集まる。山羊飼いは足場の選び方を習い、最後の一歩だけ間違えた','落とされずに登る','山羊飼いの笛',11,(.5,1.4),'down',('steep',))
def _(S):
    S.shelf(4); S.add('salt_blocks',-.4,-1.6,.3,1.2,keep=1); S.add('salt_loaves',1.4,-1.9); S.add('bones',2.2,.6); S.add('tsue',1.4,1.4); S.add('boulder_d',-2.8,-.6,.4,1.1); S.add('mooring_post',2.8,-1.2,0,2.4); S.life('flag',2.8,-1.2,y=3.7,w=.6,h=1.7,c=[.55,.52,.44]); S.life('crow',0,-1,n=3,r=2); S.add('campfire',-2.6,1.6); S.life('fire',-2.6,1.6,s=.6); S.life('smoke',-2.6,1.6,s=1.,h=20); S.light(-2.6,1.6,1.,12,(1,.45,.14)); S.add('bedroll',-3.6,.6,.8); S.add('windbreak_camp',-.6,-2.6,0,.8,flat=1.4)
    S.foe('cindergoat',-1.4,1.,0,role='塩を舐める。寄る者を縁へ押す'); S.foe('cindergoat',2,2,.6,role='見張りの雄') if S.yes(.5) else None
    S.item(1.8,.9,160,'山羊飼いの笛','吹くと、上の棚から石が一つ落ちる。')
@scene('k_kaneba',K,'鋳損ねた鐘の捨て場。どれも、鳴らすと違う人の名に聞こえる','吊り鐘を鳴らして誘い、背を襲う','鐘の内側の銘',14,(0,.3))
def _(S):
    S.add('bell_swamp',0,0,S.j(1),1.2,keep=1); S.add('bell_split',4.4,1.8,.8,1.1); S.add('bell_swamp',-4.6,1.4,2.2,.85); S.add('bell_split',-1.8,-4.4,2.6,.8); S.litter(['rubble_small','nomi','greyrock_4','chain_line'],0,2,5,6); S.add('lantern_post',2.4,-3.2,.4); S.light(2.4,-3.2,2.9,9); S.add('bell_gate',-6.4,-4,.8,1.3); S.mech('chime',-6.4,-4,r=1.6)
    S.foe('ringer',1.2,3.2,.4,role='音の合う一つを探す'); S.job('chop',3.8,3.4,2.8,role='鐘を割る'); S.job('march',0,0,path=[(-9,9),(-4,5.6),(0,6.6),(6,8.6)],who='spear',role='鐘の音へ寄る') if S.yes(.5) else None
    S.item(-1.4,-1.8,130,'鐘の内側の銘','「七度目。もう直さない」')
@scene('k_kido',K,'鉱車の軌道は、橋が落ちた所で終わっている。それでも車は走り、下で待つ者が荷だけを拾った。いまは、荷でない物も落ちて来る','止め木を外し、鉱車を下の者へ走らせる','落ちた車の荷',19,(.05,.4),'down')
def _(S):
    for i in range(9): S.add('log_a',0,-12+i*2.1,0,.42)
    for s_ in(-1,1): S.row('plank_single',s_*.62,-12,s_*.62,4,7,0,1.,skip=.06)
    S.need(S.pour('cart',[(0,-11),(0,-4),(0,4),(S.j(1.4),14)],(2.2,-11.4),2.5,shots=2),'坂が足りない'); S.add('door_frame',0,-13.4,0,1.2,keep=1,flat=1.4); S.add('boulder_d',2.6,-14.2,.4,1.5,flat=1.4); S.add('boulder_a',-2.8,-14,.9,1.5,flat=1.4)
    S.add('cart',3.4,11.4,1.9,1.,rz=.2); S.add('wheel_k',-2.6,10,.8,1.1); S.litter(['slag','greyrock_2','crate_smashed','rubble_small','wheel'],0,14,4,7,.7); S.add('campfire',-4.4,9.4); S.life('smoke',-4.4,9.4,s=.7,h=17); S.life('fire',-4.4,9.4,s=.4); S.add('lantern_post',-2.4,-11); S.light(-2.4,-11,2.9,9)
    S.job('loot',2.2,12.4,-1.4,role='車の荷を漁る'); S.job('sit',-5.4,9.8,1.4,who='spear',role='次の車を待つ',fire=(-4.4,9.4,.2)); S.job('watch',.4,8.4,PI,who='elite' if S.yes(.4) else 'spear',r=2,role='軌道の先で合図を待つ')
    S.item(3.4,9.8,150,'車の荷','止め木に使った弁当箱。中は空ではない。')
@scene('k_sunahire',K,'砂に埋まった船の肋。足音の乱れた者から、下へ引かれていった。岩の上だけが安全だ','岩から岩へ渡る','肋の間の銀',17,(0,.17))
def _(S):
    for i in range(4): S.add('whale_rib',0,-7.5+i*3.4,S.j(.08),S.ch(.7,.85,.95),sink=S.ch(1.2,1.8,2.4),rz=S.j(.06),flat=.9,keep=i==1)
    for u,v in((4.4,-6),(-4.8,-2),(3.8,2.8),(-3.6,6.6)): S.add(S.ch('boulder_b','slab_a'),u,v,S.j(3),S.ch(1.2,1.5))
    S.litter(['bones','kutsu','helmet','rope_line'],0,0,6,6); S.foe('sandfin',2.2,7.6,3.,role='足音の乱れを待つ',path=[(6,7),(0,11),(-7,5),(-6,-5),(6,-6)]); S.life('gull',0,0,n=3,r=2) if S.yes(.5) else None
    S.item(.4,-1.2,150,'肋の間の銀','引かれた者の、手の届いた所。')
@scene('k_mushi',K,'地の湯で体を洗った蒸し小屋。湯は熱くなりすぎ、番の者は戸を外から押さえている','湯気の中で戦う','湯の花',13,(0,.3))
def _(S):
    S.shelf(5); S.add('smokehut',0,-1.4,0,1.35,keep=1); S.life('steam',0,-1.4,y=2.6,s=1.4,h=6); S.life('smoke',0,-1.4,y=3,s=.9,h=17); S.add('tarai',2.8,1.2); S.add('oke_ware',3.2,.2); S.add('bucket_over',-2.8,1.4); S.add('clothes_line',-4.8,-.6,1.4); S.litter(['kutsu_2','nuno_2','greyrock_1','tarai'],1,3.4,3,6); S.life('steam',3.6,4.2,s=.8,h=3)
    S.foe('tubeworm',3.6,4.2,3.6,role='湯の穴から伸びる'); S.foe('tubeworm',-3.9,4,2.6,role='湯の穴から伸びる') if S.yes(.5) else None; S.job('watch',-.6,2.2,3.14,role='戸を押さえる番')
    S.item(-2.4,-3.4,120,'湯の花','傷に効く、と彫った札が三枚。')
@scene('k_kani',K,'冷えると動けない蟹が、滓を背に塗って殻を継ぐ。塗り忘れた一匹の殻に、剣が焼き付いている','殻の暗い所を斬る','焼き付いた兜',13,(0,.36))
def _(S):
    S.add('basalt',-4.4,-3,S.j(1),S.ch(.8,.95),keep=1); S.add('slag',1.6,-2.4,.6,1.); S.add('slag',4.4,2,2.2,.7); S.litter(['helm_spear','shield_broken','greyrock_6','bones'],1,2,4.6,7); S.life('steam',1.6,-2.4,s=.9,h=3.4); S.life('smoke',1.6,-2.4,s=.7,h=13)
    S.foe('slagcrab',.8,1.4,.4,role='滓を背に塗る'); S.foe('slagcrab',4,4.8,2.6,role='殻を継ぐ') if S.yes(.45) else S.foe('crabhelm',3.2,3.8,1,role='合う兜を探す')
    S.item(-1.6,.8,130,'焼き付いた兜','内側から、爪で外そうとした跡。')
@scene('k_su',K,'火の無い岩の頂に、熾を盗んで巣を温める鴉。盗みに入った炉の釦や銀も、一緒に敷いてある','六角の岩を登る','落ちた銀',13,(0,.42))
def _(S):
    S.add('basalt',0,0,S.j(3),S.ch(1.2,1.35),keep=1); q=S.s.B[-1]; top=q['Y']+6.4*q.get('s',1); S.life('fire',0,0,y=top-S.h(0,0)-.4,s=.7); S.life('smoke',0,0,y=top-S.h(0,0),s=.6,h=12); S.litter(['branch_1','branch_2','bones','greyrock_7'],0,0,7,9); S.add('boulder_c',5.4,3.4,.6,1.2); S.add('ladder_fallen',-5.4,3,.8)
    S.foe('emberbird',3.4,5.8,1.,role='巣の周りを舞う'); S.foe('emberbird',-5,-2.8,2.,role='巣の周りを舞う') if S.yes(.5) else S.job('loot',5.6,1,-1.4,role='落ちた銀を拾う')
    S.item(-1.2,5.8,120,'落ちた銀','上には、まだある。')
@scene('k_igata',K,'割れた鋳型の捨て野。大坩堝に、最後の一杯がまだ溶けたまま残っている。型を割る者は、中に残った子が出てくると信じている','坩堝を傾け、溶けた鉄を型の列へ流す','型の中の指輪',16,(0,.26),'down')
def _(S):
    S.shelf(6); S.add('crucible',0,-8.4,0,1.,keep=1,flat=.9); S.pour('melt',[(0,-6.6),(S.j(.6),-1),(S.j(1),4),(S.j(1.6),9)],(3.,-8.),-1.,shots=2,sec=2); S.life('smoke',0,-8.4,y=3.4,s=1.1,h=24); S.life('spark',0,-7.6,y=2.6); S.light(0,-7,3.,12,(1,.38,.1)); S.add('slag',-3.8,-9,.6,.7); S.add('basalt',4.6,-11,1.,.6)
    for i in range(3):
        for k in(-1,1): S.add(S.ch('coffin_open','millstones','trough','pot_big','saltman_c','jar_broken'),k*(3.4+S.j(.6)),-2.6+i*3.4+S.j(.4),S.r.uniform(0,6),S.ch(1.,1.2,1.35))
    S.litter(['rubble_small','greyrock_2','kizuchi','shavings'],0,6,4,6)
    S.job('chop',-1.6,1.6,.6,role='型を割る'); S.job('chop',1.8,5.6,3.4,role='型を割る'); S.foe('saltstatue',4.8,2.4,-.8,role='型の並びに紛れて立つ') if S.yes(.35) else S.job('watch',4.6,-3.4,-1.6,who='spear',role='坩堝の番')
    S.item(-.4,8.6,130,'型の中の指輪','細い指の形に、土が焼けている。')
@scene('k_hassha',K,'岩を割る前に、歌を歌い終わるまで離れる決まり。歌い手が死に、火を付ける者だけが残った','導火線に火を付け、岩ごと吹き飛ばす','岩の裏の箱',16,(0,.3),'down')
def _(S):
    S.shelf(4); S.mech('fuse',0,-3,p=[(5,9),(2,4.5),(-1.4,0),(0,-5)],sec=5); S.litter(['barrels','barrel_burst','rubble_small','wedge','kusabi'],-3.4,-3.4,2.4,5); S.add('barricade',4.6,6.6,.3,.9); S.add('crates',6.2,8.2,.6); S.add('campfire',-3,3.4); S.life('smoke',-3,3.4,s=.7,h=15); S.life('fire',-3,3.4,s=.4)
    S.job('sit',-4.1,3.1,1.2,role='歌の終わりを待つ',fire=(-3,3.4,.2)); S.job('sit',-2.6,4.7,3.4,who='spear',role='歌の終わりを待つ',fire=(-3,3.4,.2)); S.job('watch',2.8,-1.2,0,role='岩の見張り')
    S.item(.4,-10.4,220,'岩の裏の箱','歌の三番に、開け方が入っている。')
@scene('k_ochiishi',K,'谷の道を通る者から取った通行料。払わない者の上へ、縁から石を落とした。払った者にも','裏から登り、縁の大石のくさびを抜く','落とし賃の袋',15,(.2,.62),'down',('foot',))
def _(S):
    S.need(S.h(0,-10)-S.h(0,6)>4,'高さが足りない'); S.ground('flat',0,-10,3.4,0.)
    for i in range(4): S.add('greyrock_6',-1.8+i*1.3,-7.4+S.j(.3),S.j(3),1.2)
    S.add('ladder_lean',3.4,-6,.2,1.,flat=2); S.add('mooring_post',-3,-10.4,0,2.4); S.life('flag',-3,-10.4,y=3.7,w=.7,h=1.9,c=[.16,.15,.15]); S.litter(['boulder_e','bones','boulder_d','helmet','cart'],0,7,4,7)
    S.pour('boulder',[(-3.6,-8.4),(-2.6,-1),(-1,8)],(-5.,-9.8),3.); S.job('cairn',-.6,-8.8,0,perch=1,role='縁から石を落とす'); S.job('cairn',2.2,-9.4,0,perch=1,role='縁から石を落とす') if S.yes(.5) else None; S.job('loot',1.6,8.4,.4,role='落ちた者を漁る')
    S.item(.8,-11.6,170,'落とし賃の袋','銭は全部、少しずつ曲がっている。')
@scene('k_shotai',K,'荷車を並べて一夜を越そうとした隊商。火の粉が一つ、油の荷へ落ちた','焼け跡を漁る者を襲う','焼け残りの帳面',16,(0,.26))
def _(S):
    n=S.ch(2,3)
    for i in range(n): S.add('cart',-5+i*5.2,-1.6+S.j(1.2),.9+S.j(.6),1.,rz=S.j(.14),keep=i==0)
    S.litter(['cloth_burnt','barrel_burst','crate_smashed','plank_single','moufu_2'],0,0,6.5,9); S.add('bone_beast',5.4,4.4,.8,1.2); S.add('bones',-4.8,3.6); S.add('hearth_pot',.8,3.8); S.life('smoke',-5,-1.6,s=.9,h=19); S.life('ash',0,0,box=[14,4,10]); S.life('crow',2,2,n=5,fly=1,R=8,up=10)
    S.job('loot',-3.8,1.2,3.3,role='焼け跡を漁る'); S.job('loot',2.2,1.4,2.8,role='焼け跡を漁る'); S.job('watch',5.6,6.8,0,who='spear',role='漁る者の見張り') if S.yes(.6) else S.foe('hound',4,6.4,3,role='骨をくわえる')
    S.item(-1.4,-4,150,'焼け残りの帳面','油の値だけ、二度書き直してある。')
@scene('k_tsuna',K,'高い岩の荷置き場から、浜へ荷を下ろした綱。縄番は、落ちた仲間の名を縄ごとに憶えている','綱で滑り降りる','下の荷の銀',19,(.18,.62),'down')
def _(S):
    a,b=S.h(0,-13),S.h(0,15); S.need(a-b>5,'段差が足りない'); S.mech('zip',0,-13,p=[(0,-13,round(a-S.y0+.5,1)),(0,15,round(b-S.y0+1.4,1))]); S.add('basalt',-5.4,-15,.4,.9,flat=.8); S.add('chain_post',2.6,-13.6,.6,1.); S.add('mooring_post',2,-10.8,0,2.4); S.life('flag',2,-10.8,y=3.7,w=.6,h=1.9,c=[.45,.24,.08]); S.litter(['crates','barrels','rope_coil','crate_trays','kago'],2.8,16.6,2.6,5); S.add('crate_smashed',-2,9,.5)
    S.foe('archer',3.4,-11.4,0,role='縄を渡る者を射る') if S.yes(.5) else S.job('watch',3.2,-11.6,0,who='spear',role='縄番'); S.job('loot',1.2,14,.4,role='落ちた荷を漁る'); S.job('sit',-2.8,16.4,2.8,role='荷待ち')
    S.item(3.6,18,150,'縄番の手袋','掌だけ、六枚重ねて縫ってある。')
@scene('k_hiban',K,'種火を絶やすなと言われた三人。交代の者は来ず、薪はもう、椅子と寝台しか残っていない','火を囲む背を襲う','交代の札',12,(0,.24))
def _(S):
    S.shelf(5); S.add('campfire',0,0,0,1.4,keep=1); S.life('fire',0,0,s=1.,h=2); S.life('smoke',0,0,s=1.,h=20); S.life('spark',0,0,box=[2,3,2]); S.light(0,0,1.4,12,(1,.46,.16)); S.add('chair_broken',-3.2,-2.4,.5); S.add('bed_plank',3.4,-2.8,1.); S.add('chopping_block',-3.6,1.8,.4); S.add('firewood',-2.8,3); S.add('hearth_pot',2.6,2.6); S.add('tent',.4,-6.4,0,.9)
    for i,(u,v) in enumerate(((1.7,1.1),(-1.8,.7),(.1,-1.9))): S.job('sit',u,v,math.atan2(-u,-v),who=('axe','spear','axe')[i],role='種火を守る',fire=(0,0,.25))
    S.foe('hound',4.4,.8,-1.4,role='火の外を回る',path=[(5.6,.6),(0,6.4),(-5.8,1),(0,-9.6)]) if S.yes(.5) else None; S.item(-.8,-4,140,'交代の札','次の者の名が、今日まで空いている。')
@scene('k_garasu',K,'割れば刃になる黒い硝子。磨きすぎた者は、映った自分を相手だと思って斬り合った','岩陰の射手へ寄る','映らない鏡',13,(0,.36))
def _(S):
    S.add('basalt',0,-3.4,S.j(1),S.ch(1.,1.15),keep=1); S.litter(['boulder_e','slab_a','greyrock_6','arrows_ground'],1,2.4,5,8); S.add('grindstone',3,1.6,.6,1.2); S.add('tools_carp',4.6,.4,1.); S.row(['bones','helmet'],-3.4,2.4,-1,5,3); S.life('fly',0,-1,r=2)
    S.job('chop',-1.4,1.2,3.14,role='硝子を割り取る'); S.foe('archer',4.6,-4.4,.3,role='岩陰から射る') if S.yes(.55) else S.job('watch',4.2,3.4,0,who='elite',r=2.4,role='磨きの頭'); S.job('chop',2.,.6,2.6,role='硝子を割り取る') if S.yes(.4) else None
    S.item(-3.6,.6,140,'映らない鏡','裏の布に、同じ顔を何度も描いてある。')
@scene('k_kusari',K,'逃げた者を吊った渡り足場。石負いは、下ろしてやる代わりに、足もとで眠っている','足場に登る','鎖の端の環',17,(0,.2))
def _(S):
    S.shelf(8); S.add('gantry',0,0,S.j(.1),1.,keep=1); g=S.s.B[-1]['Y']; S.add('chain_post',4.8,-4.6,.6,1.); S.add('chain_line',-1.9,2.4,.1,1.3); S.add('chain_line',2.3,-3,.2,1.2); S.litter(['bones','kutsu','clothes','oke_broken'],1,1,5.6,8); S.add('ladder_lean',0,-6.9,0,1.5); S.life('crow',0,0,n=6,fly=1,R=8,up=11)
    S.foe('giant',-4.8,3.6,1.6,role='下ろす者を待つ'); S.job('watch',4.8,3.4,0,who='spear',role='吊り場の番') if S.yes(.5) else None
    S.item(.2,3.4,240,'鎖の端の環','「もう少し待て」と彫った釘が、隣にある。',y=5.2+g-S.y0)
@scene('k_kochi',K,'坑口が崩れた夜。掘り出した穴に、中の者はいなかった。掘る者たちは、自分たちが中の者だと、まだ気づいていない','洞の奥へ入る','洞の奥の守り札',16,(.12,.6),'down',('foot',))
def _(S):
    S.need(S.h(0,-9)-S.h(0,3)>2.5,'背にする山が無い'); S.ground('flat',0,-1.5,6.4,0.,e=3); S.add('cave_shelter',0,-3.8,0,1.,keep=1,flat=9,y=S.h(0,-1)-.1,j=0); S.add('log_b',-2.9,1.4,1.2,.5,flat=.9); S.add('boulder_e',3.4,1.,.9,1.2); S.litter(['rubble_small','slab_a','lamp_broken','oke_2','stone_carry'],0,4.4,3.6,8); S.add('soil_mound',5.2,3,.6,1.4); S.add('soil_mound',-5.4,3.6,1.6,1.2); S.add('lantern_post',-2.6,2.4,.7,keep=1); S.light(-2.6,2.4,2.9,10); S.light(0,-3.4,1.,7); S.add('bones',.8,-4.8,.4,y=S.h(0,-1))
    S.job('dig',1.4,2.6,3.14,role='中の者を掘り出す'); S.job('dig',-1.2,3.2,3.3,role='中の者を掘り出す'); S.job('watch',3.6,5.4,0,who='spear',role='音を聴く') if S.yes(.5) else S.job('haul',0,0,path=[(2.4,3.4,3.1),(5.6,5.4,1.2)],role='土を運び出す')
    S.item(-.6,-4.4,190,'坑口の守り札','入る者の名。出た者は、線で消す。',y=S.h(0,-1)+.12-S.y0)
@scene('k_sumiyaki',K,'骨まで炭にする窯。焼く木が尽きた後も、煙は同じ色で上がっている','煙の中で戦う','窯の口の銭',14,(0,.33))
def _(S):
    S.shelf(5); S.add('v_kamado',0,-1,0,1.15,keep=1); S.life('smoke',0,-1,y=2.2,s=1.5,h=26); S.add('woodpile',3.8,-1.6,.4,1.3); S.add('woodpile',4.4,.8,1.2,1.1); S.add('chopping_block',2.4,2.8,.4); S.add('peat_stack',-3.8,-.6,.3,1.3); S.litter(['firewood','branch_1','bones','cloth_burnt','log_a'],0,3,4.6,7); S.add('smokehut',-5.4,-4.8,.5,.9)
    S.job('chop',2.4,3.8,3.3,mat='wood',role='焼く物を割る'); S.foe('ashghoul',-2.6,2.4,.8,role='灰の下に伏せる') if S.yes(.6) else S.job('sit',-3.2,2.4,1.4,role='煙の色を見る'); S.job('watch',-.4,5.2,0,who='spear',role='窯の番') if S.yes(.4) else None
    S.item(1.8,-3.6,140,'窯の口の銭','焼き賃は、焼かれる者が先に払う。')
@scene('k_shizumu',K,'黒い砂に、鋳場が屋根まで沈んだ。沈む間も、中の者は湯を注いでいた','屋根の下へ潜る','梁の上の箱',17,(0,.2))
def _(S):
    S.add('roof_ruin',0,0,S.j(.6),1.1,sink=S.ch(1.0,1.6),rz=S.ch(.08,-.09),flat=.9,keep=1); S.add('stub',6.6,3,.4,.9); S.add('chain_post',-6.4,-2.6,.8,.9); S.litter(['plank_single','greyrock_4','slab_a','crate_smashed','pot_big'],1,6.6,5,8); S.life('steam',0,0,s=.9,h=3); S.life('dust',0,0,box=[16,2,14])
    S.foe('crabhelm',-3,6.2,.6,role='沈んだ道具を漁る'); S.job('dig',3.8,6.4,3.4,role='屋根を掘り出す'); S.foe('sandfin',7.4,-3.6,2,role='沈んだ屋根の周りを回る') if S.yes(.3) else S.job('watch',5.4,7.8,0,who='spear',role='掘る者の見張り')
    S.item(.2,.6,160,'梁の上の箱','湯の温度を、色の名で書き留めてある。')
@scene('k_funetoki',K,'船を鉄に戻す浜。釘の一本まで抜くが、船の名の板だけは、誰も燃やさない','解く者と戦う','船名の板',16,(0,.24))
def _(S):
    S.shelf(6); S.add('hull_side',0,-2,S.j(.3),1.,keep=1); S.add('hull_side',-1.6,2.8,.5+S.j(.2),.7,rx=1.25,sink=.2) if S.yes(.5) else S.add('boat_ribs',-3.8,3.2,.6,1.2); S.add('anchor_small',5.4,1.4,.8,1.8); S.add('plank_stack',4.4,-3.6,.3,1.3); S.add('campfire',4.6,4.2); S.life('smoke',4.6,4.2,s=.9,h=19); S.life('fire',4.6,4.2,s=.7); S.litter(['kugi','plank_single','rope_tangle','kugi_bako','shavings'],0,1,4.6,8)
    S.job('chop',-1.6,-.4,3.14,mat='wood',role='船腹を剥がす'); S.job('chop',2.2,-.3,3.3,mat='wood',role='船腹を剥がす'); S.job('haul',0,0,path=[(1.4,1.4,3.1),(4.2,-1.8,2.8)],role='板を積む') if S.yes(.6) else S.job('sit',5.6,5,-2.4,who='elite',role='解き賃を数える頭',fire=(4.6,4.2,.2))
    S.item(-3.8,-3.6,150,'船名の板','読める所だけを継ぐと、人の名になる。')
@scene('k_kazayoke',K,'横風を避けて岩陰で眠り、砂に埋もれた者たち。形だけが残り、風が変わると、また少し見える','岩を伝って射手へ寄る','風待ちの財布',15,(0,.24))
def _(S):
    for i in range(S.ch(3,4)): S.add(S.ch('boulder_a','boulder_c','boulder_b'),-6+i*4.2,-1+S.j(1.2),S.j(1),S.ch(1.3,1.6,1.9),keep=i==0); S.add(S.ch('bones','bedroll','moufu_2','bones'),-5.6+i*4.2,1.8+S.j(.5),S.j(.5))
    S.add('mooring_post',5.8,4.4,0,2.4); S.life('flag',5.8,4.4,y=3.7,w=.6,h=2.1,c=[.5,.46,.38]); S.life('dust',0,0,box=[18,2,12]); S.litter(['pack','tsue','wan','greyrock_3'],0,2.6,5.6,6)
    S.foe('archer',1.6,-8,0,role='風下から射る'); S.job('sleep',-4.4,3.2,1.4,role='風待ちで眠る'); S.job('march',0,0,path=[(-8,6.5),(-2,5),(4,6.4),(9,5)],who='spear',role='風の弱い間だけ歩く') if S.yes(.5) else None
    S.item(3.2,1.4,130,'風待ちの財布','砂だけが、ぎっしり入っている。')
@scene('k_iwami',K,'六角の岩の前で、海から戻る舟を数えた見張り。戻らない舟の分だけ、矢を立てた','矢を避けて近づく','見張りの遠眼鏡',14,(0,.4),'down')
def _(S):
    S.add('basalt',0,-4.8,S.j(1),1.1,keep=1); S.ground('mound',0,0,3.4,1.8); S.add('arrows_ground',2,3.8,.2); S.add('arrows_ground',-2.6,5.6,.4); S.add('arrows_ground',.4,8,-.2); S.add('barricade',2.4,1.6,.2,.8); S.add('barricade',-2.2,1.8,-.2,.8); S.add('mooring_post',3.4,-1.4,0,2.4); S.life('flag',3.4,-1.4,y=3.7,w=.7,h=2.,c=[.16,.16,.18])
    S.foe('archer',0,-.6,0,role='戻らない舟の分だけ射る'); S.job('sit',-3.4,-1.4,1.3,who='spear',role='矢を拾う番'); S.job('watch',3.6,5.4,0,role='上がり口の番') if S.yes(.5) else None
    S.item(.6,-1.8,150,'見張りの遠眼鏡','割れた玉の方で、よく見えるという。')
@scene('k_kagura',K,'火の輪を回して、炉へ送る者を慰めた踊り。輪だけが、まだ回っている','火の粉をかわす','火の輪の留め具',12,(0,.26))
def _(S):
    S.shelf(5)
    for a in(.5,1.75,3.0,4.3,5.5): S.add('torch',math.sin(a)*4.6,math.cos(a)*4.6,a,1.1)
    S.add('wheel',0,0,.4,1.6,keep=1); S.add('wheel_k',2.6,-3.8,.6,1.2); S.row('pew',-3.8,6.8,3.8,6.8,3,3.14,.9); S.litter(['ribbon','cloth_burnt','musubi','bones'],0,1,3.6,7); S.life('spark',0,0,box=[6,4,6]); S.light(0,0,1.6,11,(1,.48,.16))
    S.foe('cinderfly',1.4,1.8,0,role='輪になって回る'); S.foe('cinderfly',-1.8,-1.2,2,role='輪になって回る') if S.yes(.4) else None; S.job('sit',-1.6,8,3.14,role='踊りを見続ける'); S.job('sit',1.8,8.1,3.14,who='spear',role='踊りを見続ける') if S.yes(.6) else None
    S.item(-.6,-2.4,130,'火の輪の留め具','踊り手の数だけ、大きさが違う。')
@scene('k_deshi',K,'親方の拍に、弟子が合わせる。二人のどちらが先に止めるかを、もう誰も覚えていない','拍を外して崩す','弟子の初鎚',13,(0,.26))
def _(S):
    S.shelf(5); S.add('crucible',0,-4,0,.8,keep=1); S.life('fire',0,-3.4,y=1.7,s=.9); S.life('smoke',0,-4,y=2.4,s=1.,h=20); S.light(0,-2.6,2.2,12,(1,.42,.14)); S.add('grindstone',3.6,-1.8,.5,1.2); S.add('stump_b',.4,.4,.6,.6); S.add('tub',2.6,1,.4); S.add('kizuchi',1.6,2.2); S.litter(['kugi','wedge','kusabi','greyrock_5','oke_3'],0,1,4,8); S.add('tools_carp',-3.8,-1.6,.8)
    S.foe('hammerer',-.6,2.3,2.9,role='拍を打つ親方'); S.job('chop',2,.2,-1.4,role='拍を合わせる弟子'); S.job('bellows',-2.8,-2.6,.9,role='鞴を踏む',fire=(0,-3.4,1.6)) if S.yes(.5) else None
    S.item(-3.6,.8,160,'弟子の初鎚','柄に、親方の手の跡の方が深い。')
@scene('k_haihori',K,'捨てた灰の中に、自分の灰が混じったと思い込んだ者。山を替えては、手で掘り返す','足跡の途切れを読む','灰の中の匙',13,(0,.34))
def _(S):
    S.ground('mound',0,-1,4.6,1.6); S.add('soil_mound',0,-1,.4,1.8,keep=1); S.add('soil_mound',-3.6,1.4,1.2,1.3); S.add('soil_mound',3.8,.8,2.4,1.2); S.row(['kutsu','kutsu_2'],-6,7,-1,2.4,5,.6); S.litter(['oke_broken','shovel','bones','wan_fuse','cloth_burnt'],1,2,4,7); S.life('ash',0,0,box=[10,3,10]); S.life('smoke',0,-1,s=1.,h=18)
    S.foe('ashghoul',.4,3.2,.2,role='灰の下に伏せる'); S.job('dig',3.4,3.2,3.6,role='自分の灰を探す'); S.foe('ashghoul',-4.2,-2.8,1,role='灰の下に伏せる') if S.yes(.4) else None
    S.item(-1.4,.9,120,'灰の中の匙','柄の歯形を、毎晩合わせている。')
@scene('k_nukegara',K,'人の形に焼けた土が、列のまま残っている。中の者は溶けて鐘になった。時々、一つが動く','動く一体を見抜く','抜けた者の名札',13,(0,.28))
def _(S):
    n=S.ch(5,6,7)
    for i in range(n): S.add(S.ch('saltman_a','saltman_a','saltman_b','saltman_c'),-4.6+(i%4)*2.8+S.j(.4),-2.8+(i//4)*3.4+S.j(.5),S.j(.5),S.ch(.95,1.05,1.15))
    S.add('lantern_post',4.8,-3.4,.4,keep=1); S.light(4.8,-3.4,2.9,9); S.add('chain_line',-1,2.6,1.4,1.3); S.litter(['rubble_small','greyrock_7','helmet'],0,3,4.6,5)
    S.foe('saltstatue',-1.4,2.4,0,role='型の列に紛れて立つ'); S.foe('saltstatue',3,1,-.6,role='型の列に紛れて立つ') if S.yes(.4) else S.job('chop',3.4,1.8,3.3,role='型を割って中を見る')
    S.item(.6,-4.4,150,'抜けた者の名札','名の所だけ、熱で読めない。')
# ── 中くらいの場面（高さ12〜25m・幅40〜80m）──
LURE.update(m_bota='湯気を引く、黒い三角の山',m_rokkaku='六角の柱が集まった、城のような岩',m_ibaya='屋根から煙を上げる大きな鋳場',m_suribachi='縁の高い、大きな掘り跡と櫓',m_noriage='丘に乗り上げた、折れた大船',m_dai='噴気に囲まれた、平らな岩の台',m_kazebei='風に向かって立つ、長い塀')
MORE.update({k:['重い銀の包み'] for k in('m_bota','m_rokkaku','m_ibaya','m_suribachi','m_noriage','m_dai','m_kazebei')})
@scene('m_bota',K,'三代かけて積んだ滓の山。頂へ捨てに行く者は、毎日少しずつ長く歩いた','崩れる坂を登る','頂の小屋の武具',36,(0,.24),mid=36)
def _(S):
    S.ground('mound',0,0,25,S.ch(13,15,17)); S.ground('flat',0,0,4.4,0.)
    for i in range(16): a=i*1.15; r=6.5+i*1.15; u,v=math.sin(a)*r,math.cos(a)*r; q=S.ch(1.1,1.4,1.7); S.add('slag',u,v,a,q,y=S.h(u,v)-.55*q)
    for i in range(8): a=i*.9+.4; r=8+i*1.7; S.add('log_a',math.sin(a)*r,math.cos(a)*r,a,.5,flat=3)
    S.add('smokehut',0,-1,0,1.3,keep=1); S.add('handcart_tipped',2.6,2.4,.8,1.2); S.life('smoke',0,-1,y=3,s=1.5,h=28); [S.life('steam',math.sin(a)*13,math.cos(a)*13,s=1.4,h=5) for a in(.6,2.4,4.4)]; S.life('ash',0,0,box=[26,6,26])
    S.job('haul',0,0,path=[(15,16,3.4),(9.5,8,3.6),(3,3,3.4)],role='頂へ捨てに行く'); S.foe('ashghoul',-6,9,.4,role='滓の下に伏せる'); S.foe('ashghoul',10,-3,1.8,role='滓の下に伏せる'); S.job('watch',-1.8,3.2,0,who='spear',role='頂の番'); S.job('dig',-13,11,.8,role='銀の粒を探す')
    S.updraft(1.6,-4.4,3,25); S.gear(-2.4,-2.6)
@scene('m_rokkaku',K,'柱の数を数える番がいた岩。数が合わない日は、番が一本に混じって立った','柱から柱へ登る','いちばん奥の柱の下の武具',34,(0,.2),mid=34)
def _(S):
    S.ground('flat',0,-3,17,4.5,e=7.)
    for u,v,q in((0,-6,2.1),(-9,-2,1.7),(9.5,-3,1.6),(-15,5,1.2),(15.5,6,1.15),(-4,-13,1.5),(6,-12,1.4)): S.add('basalt',u,v,S.j(1.5),q*(1+S.j(.08)),y=min(S.h(u,v),S.h(u*1.2,v*1.2))-.6*q)
    S.litter(['boulder_e','boulder_c','greyrock_6','slab_a'],0,4,9,12,1.3); S.add('tally_post',2.4,3.6); S.add('tally_post',3.,3.9); S.add('lantern_post',-3.4,4.4,.3); S.light(-3.4,4.4,2.9,10); S.life('flag',0,-6,y=14.5,w=1,h=2.8,c=[.16,.15,.17]); S.life('crow',0,-6,n=6,fly=1,R=12,up=20)
    S.foe('saltstatue',4.6,2.6,0,role='柱に混じって立つ番'); S.foe('saltstatue',-5.4,5.4,.4,role='柱に混じって立つ番') if S.yes(.5) else None; S.foe('archer',10,3.6,0,role='柱の陰から射る'); S.job('cairn',0,6.8,3.1,role='足りない一本を積む')
    S.updraft(-8,8,3,25); S.gear(1,-1.2)
@scene('m_ibaya',K,'最後の鐘を鋳た大屋。湯を注ぐ合図を出す者が居らず、全員がまだ、柄杓を持って並んでいる','大屋の中の群れと戦う・煙に乗る','炉の裏の武具',38,(0,.17),mid=38)
def _(S):
    S.ground('flat',0,-2,20,.8); S.add('foundry',0,-4,0,1.,flat=.5,keep=1); S.add('slag',17,4,.6,1.6); S.add('slag',20,-5,2.,1.3); S.add('crucible',-15,4,.7,1.1); S.life('fire',-15,4.6,y=2.4,s=1.1); S.life('smoke',4,-6,y=17,s=2.2,h=34); S.light(0,3,3,16,(1,.42,.14)); S.light(-15,5,2.6,12,(1,.42,.14)); S.add('gantry',-17,-6,.1,1.,flat=.9); S.row('woodpile',12,9,18,11,3,.3,1.4)
    S.litter(['bell_split','pot_big','oke_ware','kizuchi','rubble_small','crates'],2,9,9,12); S.life('spark',-15,4.6,y=2.4,box=[4,5,4])
    S.foe('hammerer',0,-1,0,role='注ぐ合図を待つ親方'); S.job('bellows',-12.4,5,-1.9,role='鞴を踏む',fire=(-15,4.6,2.2)); S.job('chop',5,8.6,.4,role='鋳型を割る'); S.job('watch',-3,9,0,who='spear',role='戸口の番'); S.job('haul',0,0,path=[(14,8,-1.2),(1,6,3.1)],role='薪を運ぶ')
    S.updraft(-15,7.6,3,25); S.gear(3,-9)
@scene('m_suribachi',K,'銀を追って掘り下げた、すり鉢の穴。底に着いた日に、縁が一度に崩れた','底へ降りて、登り返す','底の櫓の武具',38,(0,.2),mid=38)
def _(S):
    n=9
    for i in range(n):
        a=i/n*6.283
        if i==0: continue
        S.ground('mound',math.sin(a)*19,math.cos(a)*19,7.5,S.ch(6,7.5,9))
    S.ground('mound',0,0,13,-7.5); S.ground('flat',0,0,5,0.); S.add('shaft_head',0,-1.4,.3,1.35,keep=1); S.add('gantry',0,12.4,0,1.,flat=2.6); [S.add('ladder_lean',math.sin(a)*10,math.cos(a)*10,a+3.14,1.6,flat=9) for a in(1.4,3.4,4.8)]; S.row('soil_mound',-4,3,4,4,4,0,1.4); S.litter(['tools_dig','oke_broken','crate_trays','boulder_d','bones'],0,2,6,9)
    S.add('lantern_post',3,2.4,.4); S.light(3,2.4,2.9,12); S.life('smoke',-13,13,s=1.1,h=24); S.add('campfire',-13,13); S.life('fire',-13,13,s=.6)
    S.job('dig',2.4,-3.6,.6,role='銀の筋を追う'); S.job('dig',-3.4,1.8,2.4,role='銀の筋を追う'); S.job('sit',-12.4,14.2,3.4,who='elite',role='縁から数を見る頭',fire=(-13,13,.2)); S.job('cairn',14,9,-2.2,perch=1,role='縁から石を落とす'); S.foe('slagcrab',4,4.4,1,role='底の滓を背に塗る') if S.yes(.5) else None
    S.updraft(-4.4,-3.4,3,25); S.gear(-1.2,-4.2)
@scene('m_noriage',K,'鐘を積んだ船が、いちばん高い潮で丘の上へ運ばれた。乗り手は、次の潮まで船を離れないと決めた','傾いた甲板で戦う','船底の武具',36,(0,.22),mid=36)
def _(S):
    S.ground('mound',0,0,22,7.); S.ground('flat',0,0,8,0.); S.add('ship_broken',0,0,.3+S.j(.4),1.15,flat=.7,keep=1); S.add('hull_side',-12,-7,.8,1.2,flat=.9); S.add('giant_anchor',11,9,.6,.8,flat=.9); S.add('bell_split',7.4,-6,.4,1.4); S.add('mast_fallen',-9,8,1.1,1.1,flat=.9); S.litter(['barrels','crates','rope_coil','plank_single','canvas_heap','boulder_d'],0,11,8,13); S.life('flag',2,2,y=15,w=1.2,h=3,c=[.45,.14,.1])
    S.add('campfire',4,13); S.life('smoke',4,13,s=1.,h=22); S.life('fire',4,13,s=.6); S.life('gull',0,0,n=6,fly=1,R=14,up=20)
    S.job('caulk',-5.6,3.6,1.6,role='次の潮のために船底を詰める'); S.job('sit',5,14,-2.4,role='潮を待つ',fire=(4,13,.2)); S.job('sit',2.6,14.2,2.6,who='spear',role='潮を待つ',fire=(4,13,.2)); S.job('watch',8.4,3,0,who='elite',role='船を離れない頭'); S.job('march',0,0,path=[(-15,4,1),(-8,14),(4,18),(15,11,1)],who='spear',role='丘を回る見張り')
    S.updraft(-13,2,3,25); S.gear(1.6,-11)
@scene('m_dai',K,'噴気の上に張り出した平らな岩。風見の一族が、ここから帆で浜へ通った','噴気に乗って台へ昇る・飛び立つ','台の上の武具',36,(0,.2),mid=36)
def _(S):
    h=S.ch(12,14); S.ground('flat',0,0,12,h,e=3.)
    for i in range(9): a=i/9*6.283+.2; S.add(S.ch('face_a','face_b','cliff_a'),math.sin(a)*13.4,math.cos(a)*13.4,a,1.2,flat=9,sink=1.5)
    S.add('tent',-4,-3,.4,1.1); S.add('oars_lean',3.4,-4); S.add('canvas_heap',2.2,-5,.4); S.row('mooring_post',-8,8,8,8,5,0,1.8,skip=0); [S.life('flag',u,8,y=3,w=.9,h=2.2,c=c) for u,c in((-8,[.5,.46,.38]),(0,[.45,.24,.08]),(8,[.5,.46,.38]))]; S.add('campfire',-1,-6.4); S.life('smoke',-1,-6.4,s=1.,h=22); S.litter(['rope_coil','whale_vert','crates','sack_stack'],2,-1,6,7)
    for a in(.7,3.9): S.mech('vent',math.sin(a)*19,math.cos(a)*19,r=2,dir=[0,0],push=1,up=10,period=6,phase=a,dur=1.1,warn=1.3,on='both'); S.life('steam',math.sin(a)*19,math.cos(a)*19,s=1.6,h=9)
    S.foe('archer',0,4.6,0,role='台の縁から射る'); S.job('sit',-2.,-7.3,.8,role='風の変わるのを待つ',fire=(-1,-6.4,.2)); S.foe('emberbird',7,3,1,role='噴気の縁を舞う') if S.yes(.6) else S.job('cairn',6,7.6,0,perch=1,role='縁から石を落とす'); S.job('watch',10,20,0,who='spear',role='噴気の番')
    S.updraft(17,-8,3,28); S.updraft(-16,10,3,28); S.gear(-3.6,-6)
@scene('m_kazebei',K,'炉の火を守るため、風へ向けて積んだ長い塀。裏で暮らした者は、火が消えた後も風を恐れた','塀の切れ目を攻める','塀の陰の武具',38,(0,.2),mid=38)
def _(S):
    S.ground('mound',0,-8,24,3.6)
    for i in range(6):
        b=(i-2.5)*.27; u,v=math.sin(b)*30,-24+math.cos(b)*30
        if i==S.lv%6+1: S.litter(['boulder_b','rubble_small','slab_a','boulder_e'],u,v+2,4,8,1.4); continue
        S.add('wall',u,v,b,1.15,flat=.7,keep=i in(2,),rz=S.j(.03))
    S.row('reedhut',-12,-6,12,-6,3,0,.95,skip=.1); S.row(['bed_straw','oke_ware','woodpile','hearth_pot'],-8,-1,9,-1,6,.2); S.add('crucible',0,-13,0,.9); S.life('smoke',0,-13,y=3,s=1.3,h=26); S.life('fire',0,-12.4,y=2,s=1.); S.light(0,-11.6,2.6,13,(1,.42,.14)); S.life('dust',0,14,box=[40,3,14]); S.life('flag',14,1,y=11,w=1,h=2.6,c=[.45,.24,.08])
    S.job('sleep',-7.4,-1.4,1.2,role='塀の裏で眠る'); S.job('sit',3,-11.4,-2.4,role='小さくなった火を囲む',fire=(0,-12.4,.6)); S.job('bellows',-2.6,-11.6,1.9,role='鞴を踏む',fire=(0,-12.4,2.)); S.job('watch',5,9.6,0,who='spear',role='切れ目の番'); S.job('march',0,0,path=[(-22,9,1),(-8,12),(8,12),(22,9,1)],who='spear',role='塀の外を回る')
    S.updraft(-17,-9,3,26); S.gear(9,-13)

# ── 山のどの地方にもある場面（山の班。急な斜面の祠・寝床・風穴の番・降り口）──
# ── 大きな部品（部品班 JST 22:35）を芯にした場面 ──
LURE.update(k_entotsu='煙を吐く、崩れた石の塔',k_wataribashi='二つの滓の山を継ぐ吊り橋と、下の赤い光',k_kaokama='目と口から火の漏れる、大きな石の顔',k_sumiguruma='まだ煙の上がる、焼けた車の列',k_iromi='掘り跡の縁に立つ木の物見と、旗',k_kudaki='砕かれていく大きな石の女と、砂埃')
MORE.update(k_entotsu=['煙突掃除の銭','煤の中の釦','塔の番の鍵'],k_wataribashi=['橋の下の銀','縄守りの賃','片方だけの手鉤'],k_kaokama=['像の口の灰','ふいご番の耳栓','溶け残りの冠'],k_sumiguruma=['炭焼きの割り符','焼けた手綱','車軸の銀輪'],k_iromi=['色見の硝子','掘り手の数え札','物見の水筒'],k_kudaki=['像の小指','石灰の袋銭','砕き手の布'])
@scene('k_entotsu','kuro','見張りの塔を、炉の煙突に使った。登る煙が熱すぎて、番の者は降りられなくなった','崩れた肩を登り、煙に乗って昇る','塔のいちばん高い角の品',15,(0,.2))
def _(S):
    S.shelf(7); S.add('watch_ruin',0,0,0,1.,keep=1,flat=.7,j=.05); g=S.top(); S.life('smoke',-.6,-.4,y=6,s=1.4,h=26); S.life('fire',-.6,-.4,y=.4,s=1.1); S.light(-.6,-.4,2.2,12,(1,.42,.12)); S.updraft(-.6,-.4,2.4,30)
    S.row('slag',-4.6,-3,-5.6,4,3,.6,.7,skip=0); S.litter(['soil_mound','oke_broken','shovel','greyrock_6','sack_stack'],4.6,2.4,2.6,6); S.add('handcart_tipped',4.8,-2.6,1.1)
    S.job('bellows',.2,3.8,PI,role='塔へ風を送る'); S.job('haul',0,0,path=[(9,6.5,1.),(1.6,4.2,3.3)],role='塔へ炭を運ぶ'); S.foe('ashghoul',-3.4,5.4,.4,role='降りられなくなった番') if S.yes(.6) else S.job('watch',-3.4,5.6,0,who='spear',role='火の番')
    S.item_on('watch_ruin',3,230,'降りられない番の遺し書き','「上は涼しい。煙が来なければ」')
@scene('k_wataribashi','kuro','滓の山から山へ、銀のある滓だけを渡す橋。渡り賃は、荷の重さでなく、体の重さで取った','橋の上で挟まれる・下の熱い溝を抜ける','橋の下に落ちた銀',26,(0,.15),back=0)
def _(S):
    a=S.dai(0,-18,5.4,4.2,3.); b=S.dai(0,18,5.4,4.2,3.); S.ground('mound',0,0,8,-2,e=5); S.hashi(25,S.y0+4.2); S.kaidan(0,-23.2,PI,a,4,1.); S.kaidan(0,23.2,0,b,4,1.)
    for v in(-1,1): S.row('slag',-5.8,v*14.5,-4,v*22,2,.4,1.,skip=0); S.add('slag',5.6,v*16,1.2,1.2); S.add('lantern_post',2.4,v*15.4,0,y=S.y0+4.2); S.light(2.4,v*15.4,7,9)
    S.life('spark',0,0,r=4) ; S.light(0,0,.6,11,(1,.35,.1)); S.life('smoke',1.6,-2,s=.5,h=9); S.litter(['slag','greyrock_3','bones','oke_broken'],0,0,5,8,.5)
    S.job('haul',0,0,path=[(.2,20,0),(.2,16.4,PI)],role='滓を選る',y=None) if S.yes(.5) else None; S.job('watch',0,-16,0,who='spear',r=1.8,role='渡り賃の番'); S.job('watch',0,16,PI,who='elite',r=1.8,role='体の重さを量る者'); S.foe('slagcrab',2,3,.6,role='溝の熱に寄る')
    S.item(-1.4,.6,260,'橋の下の銀','重い者から順に、落ちた。')
@scene('k_kaokama','kuro','像の顔を炉にした。口から炭を入れ、目から煙を抜く。鉄より先に、中で祈っていた者が焼けた','ふいごの手を止めさせる','像の額の上',14,(0,.2))
def _(S):
    S.shelf(6); S.add('colossus_head',0,0,0,1.,keep=1,flat=.8,j=.06); S.light(0,2.4,1.4,11,(1,.4,.1)); S.life('fire',0,2.2,y=.9,s=.7); S.life('smoke',0,-.6,y=3,s=1.2,h=24); S.life('spark',0,1.6,r=2.4); S.add('crucible',4.8,.6,.4,.5); S.add('basket',3.6,2.4,.8); S.litter(['sack_stack','slag','shovel','wedge','greyrock_3'],-3.6,2.6,2.2,6,.6); S.row('soil_mound',4.8,-2,3.4,-4.6,2,.4,1.3,skip=0)
    S.job('bellows',-2.4,3.6,2.5,role='像の口へ風を送る'); S.job('haul',0,0,path=[(7,8.4,.8),(.9,3.9,3.3)],role='像の口へ炭を運ぶ'); S.foe('hammerer',3.4,4.8,-.6,role='顔の炉の親方') if S.yes(.5) else S.job('watch',3.2,5.6,0,who='elite',r=2.4,role='顔の炉の親方')
    S.item_on('colossus_head',0,220,'溶け残りの冠','熱くて、誰も取りに来なかった。')
@scene('k_sumiguruma','kuro','炭を運ぶ車の列が、自分の荷で焼けた。止まれば燃え移ると知って、先頭は一晩走り続けた','燃え残りの間で戦う','縛ったままの最後の車の荷',15,(0,.2),'path',back=0)
def _(S):
    S.add('caravan_wreck',0,0,0,1.,keep=1,flat=.8,j=.06); S.life('smoke',.1,-.2,y=1,s=1.,h=20); S.life('spark',.1,-.2,r=1.6); S.light(.1,-.2,1,9,(1,.4,.1)); S.litter(['sack_stack','sack_stack','cloth_burnt','barrel_burst'],1.6,3,3.6,7); S.row(['cloth_burnt','bones','wheel_k','lamp_broken'],-.6,8.4,1.2,17,5,skip=.1); S.life('steam',-1,-4)
    S.job('loot',2.2,4.4,-1.2,role='燃え残りの炭を拾う'); S.job('loot',-2.4,-4.6,1.4,who='spear',role='最後の荷を解く'); S.foe('cindergoat',3.6,-2,.4,role='焼けた車の温みに寄る') if S.yes(.6) else S.foe('emberbird',-3.4,2,.4,role='火の粉を啄む')
    S.item_on('caravan_wreck',0,210,'濡らした筵の包み','これだけ、水を掛けてあった。')
@scene('k_iromi','kuro','炉の煙の色を見て、鉄の出来を知らせる物見。赤い旗が上がったまま、降ろす者がいない','梯子を登り、床から飛び立つ','物見の床の硝子',13,(0,.3),'down',likes=['edge'])
def _(S):
    S.shelf(4.5); S.add('watch_wood',0,0,0,1.,keep=1,flat=.7,j=.05); S.add('wind_mark',-4.4,2.4,.55-S.s.a if S.mir>0 else -(.55-S.s.a),1.,j=0); S.life('flag',1.5,1.5,y=9.4,w=1.,h=2.4,c=[.5,.1,.06]); S.line('log_a',PI,6,6,1.9,a=PI/2,sc=(.4,.44),skip=.06); S.add('handcart_tipped',4.6,3.4,.8); S.add('campfire',-2.6,-3); S.life('smoke',-2.6,-3,s=.6,h=13); S.litter(['sack_stack','bedroll','lamp_broken','greyrock_2'],2.8,-3,2.4,5)
    S.foe_on('archer','watch_wood',0,0,role='煙の色を見る'); S.job('sit',-3.8,-3.4,1.2,role='旗を降ろす番を待つ',fire=(-2.6,-3,.2)); S.job('dig',4,6.4,.3,role='縁を掘り続ける')
    S.item_on('watch_wood',0,190,'色見の硝子','どの色を透かしても、赤く見える。',dx=-.6,dz=-.6)
@scene('k_kudaki','kuro','石灰が足りず、大像を足から砕いて焼いた。胸まで来た時、砕き手は像の顔に覚えがあると言った','像の上から襲う','像の胸の上の品',17,(0,.18),back=0)
def _(S):
    S.shelf(9); S.add('colossus_fallen',0,0,0,1.,keep=1,flat=.8,j=.06); S.litter(['rubble_small','boulder_e','slab_a','stone_carry','kizuchi'],0,9.6,3.4,9); S.life('dust',0,8.4,y=1.); S.add('crucible',6.4,6.6,.4,.8); S.life('smoke',5.6,6.6,s=1.,h=20); S.light(5.6,6.4,1.2,9,(1,.42,.12)); S.add('handcart_tipped',-4.6,7,.6); S.row('soil_mound',-5.4,2,-5.8,-4,3,.4,1.3,skip=0)
    S.job('chop',-1.6,8.6,2.6,role='像の足を砕く'); S.job('chop',1.8,8.8,-2.4,role='像の足を砕く'); S.job('haul',0,0,path=[(.4,11,3.),(5.,8.4,1.2)],role='砕いた石を窯へ運ぶ'); S.foe('hammerer',3.4,-4.6,.3,role='顔に覚えのある砕き手') if S.yes(.45) else S.job('watch',3.2,-5,0,who='spear',role='砕き手の見張り')
    S.item_on('colossus_fallen',0,240,'像の耳飾り','同じ物を、砕き手の妻が着けていた。')
LURE.update(m_sanbon='丘に並んで煙を吐く、三本の石の塔',m_takibashi='二つの滓の峰を継ぐ高い橋と、下の赤い光')
MORE.update(m_sanbon=['重い銀の包み'],m_takibashi=['重い銀の包み'])
@scene('m_sanbon','kuro','一の炉、二の炉、三の炉。火を分け合う決まりだったが、三の炉だけが火を返さなかった。いまも一の炉と二の炉の者が、三の炉を攻めている','炉から炉へ、煙に乗って渡る','三の炉のいちばん高い角の武具',38,(0,.2),mid=38)
def _(S):
    S.ground('mound',0,0,27,8.); G=[]
    for i,(u,v,s) in enumerate(((-17,3,1.),(0,-2,1.35),(17,-7,1.75))):
        S.ground('flat',u,v,5.*s,0.,e=4); S.add('watch_ruin',u,v,S.j(.4),s,keep=1,flat=1.2,sink=.1); G.append(S.h(u,v)); S.life('smoke',u-.6,v-.4,y=6*s,s=1.2+.3*i,h=24); S.life('fire',u-.4,v,y=.5,s=.9); S.light(u-.4,v,2.4,12,(1,.42,.12)); S.updraft(u-.6,v-.4,2.2*s,30); S.row('slag',u-3*s,v-5*s,u+3*s,v-5.4*s,2,.4,.8*s,skip=0)
    S.row(['barricade','stakes_row','barricade'],5,3,11,8,4,-.6,1.); S.litter(['bones','arrows_ground','shield_broken','helmet'],8,1,5,9); S.row(['log_a']*3,-8,12,-2,14,3,1.2,.5); S.add('handcart_tipped',-9,9,.6); S.litter(['sack_stack','shovel','oke_broken','greyrock_6'],-13,8,4,6)
    S.job('bellows',-16.6,7,PI,role='一の炉へ風を送る'); S.job('haul',0,0,path=[(-22,14,.4),(-1,5,PI)],role='二の炉へ炭を運ぶ'); S.job('watch',9.4,6.6,-.6,who='spear',role='柵の内を攻める'); S.job('watch',6.8,4.2,-.6,who='axe',role='柵の内を攻める'); S.foe('hammerer',17,2,0,role='三の炉の主') if S.yes(.6) else S.job('watch',17,2.4,0,who='elite',role='三の炉の主')
    S.gear_on('watch_ruin',3)
@scene('m_takibashi','kuro','滓の峰から峰へ、溶けた滓の桶を運ぶ橋。桶より先に、運び手が落ちるようになって、下の溝は二度と冷えない','峰を登り、橋で挟まれる・熱い溝を抜ける','向こうの峰の武具',38,(0,.2),mid=38)
def _(S):
    h=S.ch(11,13,15); a=S.dai(0,-20.4,7.4,h,4.); b=S.dai(0,20.4,7.4,h,4.); S.hashi(25,S.y0+h)
    for v,q in((-1,a),(1,b)):
        S.dai(v*9.4,v*21,3.2,h*.5,2.6); S.dai(-v*8.6,v*24,3.2,h*.3,2.6); S.row('slag',-11,v*11,11,v*10,4,.3,1.3,js=1.4); S.row('slag',-6,v*30,6,v*31,3,.3,1.6,js=1.); S.add('lantern_post',2.4,v*15.2,0,y=q); S.light(2.4,v*15.2,h+2.9,11)
    S.add('basalt',12,-24,.4,.9); S.add('crucible',-3.6,22,.5,.6,y=b); S.life('steam',-3.6,22,y=h+2.6); S.add('crane_frame',3.8,-23,.4,1.5,y=a); S.life('spark',0,0,r=4); S.light(0,0,.8,14,(1,.35,.1)); S.life('smoke',2,-3,s=1.1,h=24); S.litter(['slag','greyrock_3','oke_broken','bones','bucket_split'],0,0,6,12,.6)
    S.job('watch',0,-15,0,who='spear',r=1.6,role='桶の運び手'); S.job('watch',0,15,PI,who='elite',r=1.6,role='桶を返させる者'); S.foe('slagcrab',2.4,4,.4,role='溝の熱に寄る'); S.foe('slagcrab',-3,-5,2,role='溝の熱に寄る'); S.job('dig',4.6,8,.4,role='落ちた桶を掘り出す')
    S.updraft(2,-3,3.4,h+16); S.gear(1.4,24.6,y=b+.1-S.y0)
# ── 部品班 JST 23:10 の大きな部品 ──
LURE.update(k_yagura='傾いて焼け残った、三層の木の櫓',k_nageishi='空を指して止まった、石投げの長い腕',k_hajimari='頂に傾いた石の立つ、灰を被った塚',k_tameshi='立石の輪の中の火花',k_yakeya='まだ煙を吐く、一本だけの煙突',k_ori='赤い火の上に吊られた檻と、昇る煙')
MORE.update(k_yagura=['攻め手の兜緒','濡れ皮の切れ','梯子番の銭'],k_nageishi=['投げ手の手袋','重り箱の釘','丸石の数え札'],k_hajimari=['火打ちの石','初めの滓','塚守りの灯皿'],k_tameshi=['折れた試し刃','賭け札','輪番の銭'],k_yakeya=['釜の蓋','炉守りの鈴','焦げた財布'],k_ori=['檻の留め金','温め賃','火掻きの先'])
@scene('k_yagura','kuro','炉を落とすために百人で曳いた櫓。砂が片方の車輪だけを呑み、傾いて止まった所を、下から焼かれた','梯子を登り、三層を攻め上がる・頂から飛ぶ','櫓のいちばん上の床',14,(0,.2),back=0)
def _(S):
    S.shelf(6.5); S.add('seme_yagura',0,0,0,1.,keep=1,flat=.8,j=.06); S.life('smoke',.4,.4,y=6,s=.8,h=20); S.row(['rope_line','rope_line','rope_tangle'],-.8,5,-1.2,13,3,0,1.,skip=0,ja=.05); S.row(['bones','helmet','kutsu','bones','shield_broken'],.9,5,1.6,14,6,skip=.1); S.litter(['arrows_ground','arrows_ground','barricade','cloth_burnt'],3.4,3,3,5); S.add('barricade',-3,14.6,.2); S.add('stakes_row',1.4,15.4,-.1)
    S.foe_on('archer','seme_yagura',2,0,'降りられなくなった攻め手'); S.job('loot',1.8,9,-1.4,role='曳き手の亡骸を漁る'); S.job('watch',-1.6,-6,PI,who='spear',r=2.2,role='櫓の梯子の番')
    S.item_on('seme_yagura',2,260,'攻め手の旗印','炉の印の上に、別の炉の印が縫ってある。',dx=-.6,dz=-.6); S.item_on('seme_yagura',0,150,'焼けた兵糧')
@scene('k_nageishi','kuro','石投げで炉へ投げ込んだのは、石ではなかった。前の日に捕えた、炉の者たちだった。腕は最後の一人を放って、止まっている','投げ手の輪を崩す・枠の肩へ登る','重り箱の下',15,(0,.2),back=0)
def _(S):
    S.shelf(7); S.add('nageishi',0,0,0,1.,keep=1,flat=.8,j=.06); S.row(['boulder_e','greyrock_6','boulder_e'],-3.6,-3,-4.4,1,4,.4,.8,skip=0); S.row(['rope_line','kutsu','kutsu_2','kutsu_k'],4,-1,4.6,4,4,.2,skip=0); S.add('campfire',-4.6,4.4); S.life('smoke',-4.6,4.4,s=.8,h=18); S.life('fire',-4.6,4.4,s=.5); S.litter(['bones','barrels','helmet'],3,4,3,4)
    S.job('sit',-5.6,3.6,1.2,role='次の弾を待つ',fire=(-4.6,4.4,.2)); S.job('sit',-3.8,5.8,3.4,who='spear',role='次の弾を待つ',fire=(-4.6,4.4,.2)); S.job('watch',.8,6.6,0,who='elite',r=2.6,role='放てと言った者')
    S.item(.4,-2.8,230,'最後の一人の靴','紐は、きちんと結んである。')
@scene('k_hajimari','kuro','初めて砂を焼いて鉄を採った者の塚。灰を絶やすなと言い残したので、子孫は塚へ灰を掛け続け、入口は灰の下になった','狭い石の道へ入る','石室の棺の脇',16,(0,.16),back=0)
def _(S):
    S.shelf(8.5); S.add('tsuka',0,0,0,1.,keep=1,flat=.8,j=.04); S.life('ash',0,3,y=6); S.row('soil_mound',-3,8.4,-6.4,7,3,.4,1.2,skip=0); S.row('slag',6.4,6,8.4,1,2,.4,.7,skip=0); S.add('firepan',2.6,8.6); S.life('fire',2.6,8.6,y=1.7,s=.5); S.life('smoke',2.6,8.6,y=1.8,s=.8,h=18); S.light(2.6,8.6,2,9); S.litter(['shovel','oke_broken','bones','wan'],-1,10,2.6,5)
    S.job('haul',0,0,path=[(9.4,12,.8),(1.4,9.6,3.)],role='塚へ灰を運ぶ'); S.foe('ashghoul',-3.4,9.8,.4,role='灰の下から起きた者') if S.yes(.6) else S.job('watch',-3.2,10,0,who='spear',role='塚守り'); S.job('dig',-1.4,8.8,3.1,role='入口の灰を掻く') if S.yes(.5) else None
    S.item(0,.2,320,'初めの鉄','指の先ほど。刃にもならない。')
@scene('k_tameshi','kuro','打った刃を、打った者が自分で試す輪。折れた方が焼かれる。親方は一度も負けず、弟子が一人も残っていない','囲まれた輪で一対一','輪の真ん中の黒い平石',14,(0,.14),back=0)
def _(S):
    S.shelf(8); S.add('ishi_wa',0,0,0,1.,keep=1,flat=.7,j=.08); S.add('firepan',-4,3.4); S.life('fire',-4,3.4,y=1.7,s=.5); S.light(-4,3.4,2,10,(1,.42,.12)); S.life('spark',.4,1.4,y=1.); S.life('smoke',-4,3.4,y=1.8,s=.7,h=16); S.add('stump_a',7.6,2.4,.4); S.litter(['helm_spear','shield_broken','bones','cloth_burnt','slag'],1.6,-2,3,6,.6)
    S.need(S.foe('hammerer' if S.yes(.6) else 'elite',1.2,2.6,0,y=S.h(1.2,2.6)+.05,role='負けた事のない親方'),'相手が立てない'); S.job('sit',-8,4.4,2.,role='次に試される者')
    S.item_on('ishi_wa',2,340,'折れない刃の欠片','親方の刃は、負けた者の刃を溶かして打つ。')
@scene('k_yakeya','kuro','炉守りの家。火の番の者が、家の竈だけを消し忘れた。煙突は今も温かく、灰の中の者は、寒いと言う','焼け跡で挟まれる・煙突へ登り煙で昇る','煙突の口の縁',13,(0,.22))
def _(S):
    S.shelf(6); S.add('yake_ato',0,0,0,1.,keep=1,flat=.8,j=.06); u,v,_y=S.on('yake_ato',0); S.life('smoke',u,v,y=6.2,s=1.1,h=22); S.updraft(u,v+1.6,2.4,26); S.life('fire',u,v+.6,y=.3,s=.5); S.light(u,v+1.2,1.,9,(1,.42,.12)); S.litter(['cloth_burnt','cloth_burnt','chair_broken','lamp_broken','bones'],.8,4.6,2.8,6); S.row('soil_mound',4.6,1,5.4,-3,2,.3,1.1,skip=0)
    S.foe('ashghoul',1.,1.6,.2,role='寒いと言う者'); S.job('loot',2.8,4.8,-2.6,role='焼け跡を漁る'); S.job('watch',-3.4,6,0,who='spear',role='漁る者の見張り') if S.yes(.5) else None
    S.item_on('yake_ato',0,230,'炉守りの鈴','火が消えかけた時に鳴らす。鳴らした跡が、無い。')
@scene('k_ori','kuro','冷えた者を温める、と触れて吊った檻。下の火は、温める火の太さではなかった','火の番の目を盗んで登る','横木の上の留め金',12,(0,.24))
def _(S):
    S.shelf(5.4); S.add('ori_bashira',0,0,0,1.,keep=1,flat=.8,j=.06); S.add('campfire',.2,.4,.2,1.5); S.life('fire',.2,.4,s=1.1); S.life('smoke',.2,.4,y=1,s=1.1,h=24); S.light(.2,.4,1.4,12,(1,.4,.1)); S.life('spark',.2,.4,r=1.6); S.updraft(.2,.6,2.6,26); S.row('log_a',-4.4,3,-5.4,5,3,.2,.5,skip=0); S.litter(['sack_stack','shovel','bones','cloth_burnt'],4,2.6,2.6,5)
    S.job('haul',0,0,path=[(-5.6,7,.6),(-1.,2.8,2.8)],role='火へ薪をくべる'); S.job('watch',3.2,4.6,0,who='elite' if S.yes(.4) else 'spear',r=2.4,role='温め番'); S.foe('emberbird',2,-2.6,.6,role='火の粉を啄む') if S.yes(.5) else S.job('sit',5,.8,-1.4,role='順番を待つ者')
    S.item_on('ori_bashira',0,250,'檻の留め金','内側に、歯の跡がある。',dx=-.5)
import yama_kyo; yama_kyo.kyo()
