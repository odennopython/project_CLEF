"""段々の王都の場面 28種。土地の理由：段（石を積む・運ぶ・崩れる）、水路（引く・分ける・奪う・涸れる）、働かされた人々（数えられ、眠らされ、逃げ、列になる）"""
import math
from okbase import scene,LURE,MORE,PI
O='oto'
LURE.update(toi_ore='崖ぎわに立ち残った水道橋の一連と、落ちる水の光',ishi_hiki='坂の途中で止まった大石と、号令の旗',kubi_zou='石を割る音と、首の無い台座',hitsugi_retsu='坂に並ぶ棺の列と、その頭の灯',shio_batake='白い段々の畑と、回る鴉',mizu_arasoi='水路を挟んで向き合う二色の旗',kane_ware='坂に散った大鐘と、煙',inu_zuka='枯れ木の下の塚を、輪になって回る影',nedoko='長屋の前を、行ったり来たりする灯',nuke_ana='石垣の下で動く火',arai_nuno='坂を流れる長い布と、灯の柱',tori_no_ki='鳥籠の下がった木と、舞う鴉',gareba='土の中から突き出た屋根と、舞う鴉',nige_ato='坂の上へ点々と続く灯と、輪を描く鴉',sekisho='道を塞ぐ跳ね棒と、関の灯',kao_nashi='太く昇る煙と、舞う灰',hashira_tate='傾いて立つ大柱',mizu_gura='甕の割れる音と、灯の柱',torikumi='割れかけた大岩と、石を打つ音',gake_hokora='崖の中ほどで、はためく布',miharashi='高い小屋と、旗',kago_ochi='谷底の壊れた籠と、鎖の柱',nagasare_ya='岩に引っ掛かって傾いた家',kubikiri='一人だけ立つ大男と、舞う鴉',tsuna_oroshi='段の上から下へ張られた長い綱',chaya='坂の茶店の煙',gaikotsu_nimotsu='道の上で舞う鴉と、傾いた荷車',nobori_retsu='坂を登っていく灯',yomi_ishi='擁壁の下の灯と、石を打つ音')
MORE.update(toi_ore=['水番への払い','樋の釘袋','苔の下の銭'],ishi_hiki=['曳き賃の残り','綱元の割り符','汗止めの布銭'],kubi_zou=['像の目の石','石屋の手間賃','鼻から出た金'],hitsugi_retsu=['席取りの包み','白い手袋の銭','棺番の心付け'],shio_batake=['畦の下の壺','最後の種代','地代の袋'],mizu_arasoi=['割れた水札','板番の小銭','上の段の詫び金'],kane_ware=['送り状の銭','鐘師の前金','舌の無い小鐘'],inu_zuka=['帽子の裏の銭','首輪の札','革の切れ端'],nedoko=['七番の貯え','三番の貯え','十二番の貯え'],nuke_ana=['匙の束','土に埋めた袋','抜けた石の裏'],arai_nuno=['小さい袖','洗い賃','桶の底の環'],tori_no_ki=['蝋の耳栓','籠の鍵','鳥の爪の環'],gareba=['棟木の銭','仏の代わりの石','行李の底'],nige_ato=['鳴らない鈴','縫い込んだ銭','赤子の匙'],sekisho=['没収の指輪','通行料の箱','関守の袖の下'],kao_nashi=['焼け残りの名札','溶けた印','帳面の留め金'],hashira_tate=['柱の下の銭','石工の誓い札','縄の結び賃'],mizu_gura=['甕の底の指輪','口止めの銭','甕焼きの印'],torikumi=['岩の芯の晶','矢の代金','割れ目の銀'],gake_hokora=['石工の下げ振り','供えの銀','布に包んだ歯'],miharashi=['綱渡しの笛','矢羽の束','見張りの夜食代'],kago_ochi=['籠番の刻み棒','鎖の輪の銀','乗り賃の袋'],nagasare_ya=['濡れた行李','柱に隠した銭','仏壇の金具'],kubikiri=['断った舟の鈴','砥石の下の銀','名の無い纜'],tsuna_oroshi=['荷札の束','滑車の銀','綱元の取り分'],chaya=['払われた銭','四つ目の席の銭','急須の中の指輪'],gaikotsu_nimotsu=['封をした荷','荷主の割り符','鞍の下の銀'],nobori_retsu=['擦り減った天秤棒','灯の芯の銀','足袋の中の銭'],yomi_ishi=['名のある石','彫り賃','隠し名の札'])
@scene('toi_ore',O,'水道橋の一連だけが立ち残り、水運びはまだ、落ちた樋の切れ目へ桶の水を注いでいる','登る','樋の上に置き忘れた銭',13,(0,.27),'down')
def _(S):
    S.shelf(7); S.add('viaduct_arch',0,-2,0,1.0+S.j(.12),keep=1); S.add('pier_broken',9.2,-1.5,S.ch(0,1.57),.9); S.add('column_fallen',S.ch(-7.5,7),5.2,S.j(.8)+.4,.55,rz=S.j(.1)); S.litter(['rubble_small','slab_a','boulder_e','rubble_wall'],2,3,6,7)
    S.life('drip',3.2,-1.4,y=7.4,h=7,v=1.1); S.life('flow',0,0,pts=[(3.2,-1.2),(4,3),(3,8),(5,12)],w=.5,deep=.05); S.add('tarai',3.2,-1.2); S.add('bucket_split',5,2,.8); S.add('oke_te',2.4,.4)
    S.job('water',0,0,path=[(6.5,9.5,.3),(3.6,.8,3.1)],role='落ちた樋へ水を注ぎ続ける')
    S.job('watch',-5,1.5,0,who='spear',r=2.6,role='水番') if S.yes(.5) else S.job('sit',-4.4,3.2,1.2,role='注ぐ順を待つ')
    S.item(1.4,-4.6,110,'樋に残った銭','水と一緒に流した、上の段への払い。')
@scene('ishi_hiki',O,'大石を載せた橇の綱が切れ、曳き手は綱の形に倒れたまま。頭だけがまだ号令の位置に立つ','くさびを抜き、大石を坂の下の者へ滑らせる','頭の持つ曳き賃',19,(.03,.3),'up')
def _(S):
    S.add('sledge',0,0,0,1.35,keep=1); S.pour('boulder',[(0,-1.2),(S.j(1),-8),(S.j(2),-17)],(2.2,-1.6),1.5) or S.add('boulder_a',0,-.3,.4,1.05,y=S.h(0,0)+.5); S.add('wedge',1.5,-1.4); S.row('log_a',0,-2.6,0,-6.8,4,0,.75,skip=0,ja=.3)
    for s_ in(-1,1): S.add('rope_line',s_*.7,4.2,s_*.12); S.row(['bones','bones','helmet','kutsu'],s_*1.3,4,s_*1.9,11,4,skip=.2)
    S.add('rope_tangle',.2,7.5); S.add('mooring_post',-3.4,-3.2,0,1.4); S.life('flag',-3.4,-3.2,y=4.4,w=.7,h=1.9,c=S.ch([.45,.14,.1],[.5,.42,.2],[.2,.24,.3])); S.add('oars_lean',-3.4,-3.2)
    S.job('watch',2.6,1.2,2.8,who='elite',r=2.4,role='号令の位置に立つ頭'); S.job('loot',-1.6,6.8,2.6,role='倒れた曳き手を漁る')
    if S.yes(.6): S.job('loot',1.4,9,-1.2,role='倒れた曳き手を漁る')
    S.job('sit',-.8,-11,.2,who='spear',role='石の下で、次の曳き手を待つ'); S.add('campfire',.4,-12.4)
    S.life('crow',0,8,n=4,r=4); S.item(2.8,-1.6,150,'曳き賃の札','「七十人で一日。着かぬ日は無し」')
@scene('kubi_zou',O,'倒した像の首だけを運び出す途中。石を割る音は、顔を消すために続いている','奪う','像の口に隠した物',14,(0,.2))
def _(S):
    S.shelf(6); v=S.ch(2.0,2.4,2.8); S.add('head_statue',0,0,S.j(.5),v,sink=.25,rz=S.ch(.25,-.3,.1),keep=1); S.add('pier',-6.8,-3.4,.3,.62); S.add('statue',-4.6,-4.4,1.2,1.,rx=1.5,sink=-.9); S.add('crane_frame',4.8,-1.6,.4,1.3); S.add('rope_coil_2',3.4,-3.2); S.litter(['rubble_small','slab_a','boulder_e'],1,2.6,3.4,6); S.row('log_a',4,2.6,9,5.5,4,1.1,.7,skip=0)
    S.job('chop',.6,1.3*v+.3,3.14,role='顔を消す'); S.job('chop',-1.3*v,.8,2.0,role='顔を消す') if S.yes(.7) else None; S.job('watch',6.5,3,0,who='spear',role='運び出しの見張り')
    S.item(.4,1.5*v,120,'石の歯','口の中へ、名を書いた布が詰めてあった。')
@scene('hitsugi_retsu',O,'上の段の籠が止まり、順番待ちの棺が坂に溜まった。弔い女が、先頭の髪だけを梳き続ける','忍び寄る','棺の中の餞別',15,(0,.28),'up')
def _(S):
    n=S.ch(4,5,6)
    for i in range(n):
        q=-5+i*3.1; w=S.j(.5); S.add(S.ch('coffin','coffin','coffin_open','bier'),w,q,S.j(.12))
        if S.yes(.45): S.add(S.ch('shoe_one','flower_dry','wan_shiro','kutsu'),1.4,q+S.j(.6))
    S.add('coffin_lid_broken',3.2,2.4,1.1); S.add('palanquin',-3.6,-7,.3); S.add('lantern_post',2.6,-7.5,keep=1); S.light(2.6,-7.5,2.9,9); S.add('stall_c',-4.2,3.5,1.57)
    S.foe('mourner',1.6,-5.2,-1.6,role='先頭の髪を梳く'); S.job('sleep',-1.9,4.6,1.5,role='順番を待って眠る'); S.job('sit',-2.6,1.2,1.3,who='spear',role='棺の番')
    S.item(-1.5,n*3.1-5,140,'餞別の包み','「先に着いたら、席を取っておいて」')
@scene('shio_batake',O,'水が来なくなり、塩の上がった段々の畑。鍬を持つ者は、もう石しか出ない土を返す','崩れた畦を伝って戦う','畦の下の壺',16,(.1,.4),'down')
def _(S):
    if S.s.slope<12: S.dai(0,-9.5,7,2.6,1.6); S.dai(0,-2.6,7.4,1.3,1.6)   # 平らな土地では、自分で段を起こす
    for k in range(3):
        v=-7+k*6.5
        for i in range(4): S.add(S.ch('wall_dry','wall_dry','rubble_wall','wall_dry_end'),-6.2+i*3.5,v+S.j(.35),S.j(.08),flat=.9) if S.yes(.85) else None
        S.row(['kuwa_k','stick','shovel_k','branch_3'],-5,v+2.4,5,v+2.8,S.ch(3,4),skip=.35)
    S.add('scarecrow_net',S.j(5),1.8,S.j(1)); S.add('salt_crust',2,-2.6,.4); S.add('salt_crust',-3.4,4,.4); S.add('soil_mound',4,4.4); S.add('jar_broken',4.8,5.6)
    S.job('dig',-1.8,3.6,.4,role='石しか出ない土を返す'); S.job('dig',3.4,-3.4,2.8,role='石しか出ない土を返す') if S.yes(.5) else None; S.job('watch',6.2,-7.8,0,who='spear',role='畑の番') if S.yes(.5) else S.foe('hound',5.5,-1.5,1,role='畦を駆ける番犬')
    S.life('crow',0,0,n=6,fly=1,R=9,up=11); S.item(5.6,4.4,90,'種の残り','三つだけ、まだ生きている。')
@scene('mizu_arasoi',O,'一枚の堰板を挟み、上の段と下の段の者が刺し違えた。生き残りは今も、板の両側を見張る','堰の梃子を引き、下の者を水で流す','堰板の下の水札',15,(0,.32),'down')
def _(S):
    S.shelf(4); S.add('sluice_board',0,0,0,1.25,keep=1); S.life('flow',0,0,pts=[(0,-11),(.6,-5),(0,-.4)],w=.8,deep=.10); S.row('stakes_row',-1.8,-3,-1.6,-9,3,1.57,.8); S.pour('water',[(0,-10),(.3,-4),(-.2,2),(.6,10)],(2.6,-4.2),1.,shots=3,sec=2); S.add('gabion',2,-.4); S.add('gabion',-2.2,-.2)
    for s_,v,c in((-1,-4.5,[.42,.12,.1]),(1,4.2,[.18,.24,.36])):
        S.litter(['bones','shield_broken','helm_spear','arrows_ground'],s_*2,v,3,4); S.add('barricade',s_*4,v+s_*-1.2,S.j(.3)+(0 if v<0 else 3.14),.8); S.life('flag',s_*4.6,v+s_*1.4,y=3.6,w=.6,h=1.7,c=c); S.add('mooring_post',s_*4.6,v+s_*1.4,0,2.2)
    S.job('watch',-2.6,-5.6,0,who='spear',role='上の段の見張り'); S.job('watch',2.8,5.6,3.1,who='spear',role='下の段の見張り'); S.foe('knight',.6,2.2,3.14,role='堰板を支える') if S.yes(.45) else S.job('loot',1.6,3.2,.4,role='倒れた者を漁る')
    S.item(.2,-1.8,130,'割れた水札','同じ刻の札が、二枚ある。')
@scene('kane_ware',O,'鐘を運ぶ車が坂で折れ、鐘は割れた。霧鐘の子が、割れ目に手を入れて舌を探している','仲間を呼ばれる前に倒す','鐘師の包み',13,(0,.28))
def _(S):
    S.add('cart',-3.4,-1.8,.5,1.,rz=.16,keep=1); S.add('bell_split',.8,.6,S.j(.6),1.35); S.add('wheel',3.8,-2.6); S.add('wheel_k',-1.2,-4,2.2); S.add('rope_line',1.6,-4.4,1.1); S.litter(['rubble_small','plank_single','kugi','slab_a'],1,1,4,7)
    S.foe('ringer',2.3,2.2,3.6,role='鐘の舌を探す'); S.add('campfire',-3.9,2.9); S.life('smoke',-3.9,2.9,s=.6,h=13); S.life('fire',-3.9,2.9,s=.4); S.job('sit',-5.2,2.5,1.3,role='迎えを待つ',fire=(-3.9,2.9,.2)); S.job('sit',-3.7,4.4,3.0,who='spear',role='迎えを待つ',fire=(-3.9,2.9,.2)) if S.yes(.6) else None
    S.item(-3.6,-4,120,'鐘師の送り状','「道が悪い、と三度書いた」')
@scene('inu_zuka',O,'主人の帽子と靴を集めた塚。犬はまだ、足りない片方を探しに出る','群れと戦う','塚の底の手袋',12,(0,.33))
def _(S):
    S.add('soil_mound',0,0,0,1.6,keep=1); S.add('soil_mound',.9,1.3,1.4,1.2); S.litter(['kutsu','kutsu_2','kutsu_k','kutsu_big','helmet','tebukuro','shoe_one'],0,.2,2.2,13,1.2); S.add('tree_b',-3.4,-3.6,S.j(3),S.ch(.8,.95),keep=1); S.add('stick',1.9,-.6); S.litter(['branch_1','greyrock_2','greyrock_5'],0,0,6,5)
    P=[(8,1),(3.5,7.5),(-4,7),(-8,.5),(-3.5,-7),(4.5,-6.5)]; k=S.ch('hound','hound','lanternhound')
    for i in range(S.ch(2,3)): S.foe(k,*P[i*2],1.,path=P[i*2:]+P[:i*2],role='足りない片方を探す')
    S.life('crow',-3.2,-3.4,n=3,r=2); S.item(1.6,-1.4,130,'片方だけの手袋','内側に、小さく名が縫ってある。')
@scene('nedoko',O,'石運びの寝床。番号で並び、明け方の笛まで起きてはならない。見回りの灯だけが動く','起こさずに一人ずつ斬る','九番の寝床の貯え',15,(0,.2))
def _(S):
    S.shelf(9); n=S.ch(5,6,7); S.add('longhouse',-1,-6.2,0,1.,keep=1)
    for i in range(n):
        u=-6+i*2.; S.add(S.ch('bed_straw','bed','bed_plank'),u,-1.2,0); S.add('tally_post',u-.9,-2.4) if i%2==0 else None
        if S.yes(.5): S.add(S.ch('wan','kutsu','bedroll','tsue'),u+.5,.4)
    S.add('bell_gate',7.4,-3.5,.6); S.add('hearth_pot',1.5,4.2); S.life('smoke',1.5,4.2,s=.6,h=13)
    for q in [int(q) for q in S.r.permutation(n)[:3]]: S.job('sleep',-6+q*2.,-.9,S.ch(0,3.14),role='笛を待って眠る')
    S.job('patrol',0,0,path=[(-7.5,2),(-1,1.8,2),(7,1.4),(8.4,-7,2),(0,-10),(-7.5,-6)],prop='lantern',role='寝床の見回り')
    S.item(-6+(n-1)*2.+1,-2.4,150,'九番の貯え','逃げる日のために、パンの耳が干してある。')
@scene('nuke_ana',O,'倉の石垣の下に、匙で掘った抜け穴。追っ手は、出口ではなく入口で待っている','待ち伏せを破る','穴の口の包み',12,(.1,.5),'down')
def _(S):
    S.shelf(5); S.add('wall_dry',-3.4,-1.4,0,1.2,flat=.9); S.add('rubble_wall',0,-1.6,0,1.2,flat=.9); S.add('wall_dry',3.4,-1.5,0,1.2,flat=.9); S.add('soil_mound',1.9,.8,.4); S.add('soil_mound',-1.8,1.4,2); S.litter(['kai_small','wan_2','basket','cloth_burnt','stone_carry'],.4,1.8,2.2,5); S.add('door_frame',0,-.4,0,.8,sink=.6,flat=.9)
    S.add('campfire',-2.9,5.2); S.life('fire',-2.9,5.2,s=.55); S.life('smoke',-2.9,5.2,s=.7,h=14); S.job('watch',3.8,3.4,3.4,who='spear',role='入口で待つ追っ手'); S.job('sit',-3.9,4.3,.9,role='入口で待つ追っ手',fire=(-2.9,5.2,.2))
    if S.yes(.5): S.foe('lanternhound',1,5.2,3.1,role='穴の匂いを嗅ぐ')
    S.item(0,.9,160,'匙で削った板','外までの尺を、毎晩一つずつ足した跡。')
@scene('arai_nuno',O,'血の落ちない布を洗う溜まり。乾いた布が、坂の下まで道のように流れている','布の間で戦う','洗い桶の底',14,(0,.3),'down')
def _(S):
    S.shelf(5); S.add('tub',0,0,.2,1.2,keep=1); S.add('tarai',1.5,-.4); S.add('trough',-1.9,.2,.2,1.3); S.life('flow',0,0,pts=[(-3,-8),(-1.6,-3),(-1.6,2),(0,9)],w=.6,deep=.06); S.life('steam',0,0,s=.35,h=1.6); c=S.ch([.45,.16,.13],[.52,.47,.38],[.30,.10,.09])
    for i in range(3): S.life('cloth',-5+i*3.6,-3.4-i*.4,y=2.4,w=1.4,h=1.7,n=2,a=S.j(.2),c=c); S.add('mooring_post',-6.6+i*3.6,-3.4-i*.4,0,1.6)
    S.add('nuno_long',2.6,4.5,.2); S.add('nuno_long',-.8,8.4,-.25); S.add('nuno',1.2,1.5); S.add('lantern_post',4.2,-1.2,-.6); S.light(4.2,-1.2,2.9,9); S.foe('laundress',.5,1.3,3.1,role='落ちない血を洗う')
    if S.yes(.45): S.foe('laundress',-2.6,1.6,2.7,role='布を絞る')
    else: S.job('haul',0,0,path=[(4.6,7.6,0),(1.8,1.9,3.1)],role='洗い物を運ぶ')
    S.item(1.6,-1.4,110,'小さい袖','これだけ、白く落ちている。')
@scene('tori_no_ki',O,'潮の刻を言う鳥が、籠ごと木に掛かっている。下に、耳を塞いで死んだ者たち','飛ぶ相手を落とす','木の根の耳栓',12,(0,.4),'path',('top',))
def _(S):
    S.add(S.ch('tree_a','tree_b'),0,0,S.j(3),1.2,keep=1); S.add('cage_bird',1.9,1.8,.4,1.2); S.add('cage_bird',-2.1,2.3,1.4,1.); S.litter(['bones','kutsu','warataba','wan_2'],0,1.8,4.5,6); S.add('ladder_fallen',2.8,3.2,.9); S.add('greyrock_6',-2.8,-1)
    S.foe('cagebird',.4,3.2,0,role='昔の潮の刻を言う'); S.foe('bonegull',-3,3.8,1.,role='骸をついばむ') if S.yes(.5) else S.job('loot',-2.4,3.4,1.2,role='耳を塞いだ骸を漁る'); S.life('crow',0,0,n=5,fly=1,R=6,up=9)
    S.item(1.4,-1.6,120,'蝋の耳栓','二つで一組。もう一組は見つからない。')
@scene('gareba',O,'崩れた段の土が、一軒を屋根まで埋めた。家族は中から、屋根を破って出ようとした','屋根に登って戦う','屋根裏の手鏡',15,(.1,.46),'down')
def _(S):
    S.shelf(5); S.add('tile_roof_sunk',0,0,S.j(.4),1.,sink=S.ch(.3,.8),rz=S.ch(.10,-.12),flat=.9,keep=1); S.litter(['boulder_e','boulder_d','slab_a','rubble_small','boulder_b'],0,-5.5,6,9); S.litter(['log_a','branch_1','plank_single','slab_a'],2,5.6,5,6); S.add('roots_a',-6,-4.5,.4); S.add('ladder_fallen',4.8,3.4,1.); S.add('chair_broken',3.2,5); S.add('cradle',-5,4)
    S.job('dig',-3.,5.2,3.2,role='中の者を掘り出す'); S.job('dig',5.2,2.4,3.9,role='中の者を掘り出す') if S.yes(.5) else None; S.job('watch',1.4,8,0,who='spear',role='掘る者の見張り') if S.yes(.5) else S.foe('gutterbeast',-1,7.4,3.1,role='崩れた段をうろつく')
    S.life('crow',0,0,n=5,fly=1,R=7,up=10); S.item(0,1.2,130,'屋根裏の手鏡','割れていない。')
@scene('nige_ato',O,'追う者と逃げた者の一夜。捨てた荷が、靴、桶、赤子の布の順に、坂の上へ続く。追っ手は、灯の足もとに吊り上げの罠を置いて回った','追っ手を、追っ手の罠へ誘う','最後まで捨てなかった物',18,(.03,.42),'up')
def _(S):
    Q=['trunk','oke_2','kutsu_2','moufu','wan_fuse','clothes_small','stick','omocha_kuwa','ribbon']
    for i,m in enumerate(Q): S.add(m,math.sin(i*1.1)*2.4,-10+i*2.6)
    S.add('lantern_post',3.4,-3.8,.4,keep=1); S.light(3.4,-3.8,2.9,10); S.add('lantern_post',-3.6,5.8,2.6); S.light(-3.6,5.8,2.9,10); S.add('lantern_post',3.8,11.2,.4); S.light(3.8,11.2,2.9,10); S.add('barricade',-3.2,-4.4,.4,.9); S.add('stakes_row',3.6,4.4,1.3); S.mech('snare',2.2,-3.4,r=.8,up=6); S.mech('snare',-2.4,5.2,r=.8,up=6); S.mech('snare',2.6,10.6,r=.8,up=6); S.add('bones',1.4,12.4); S.add('cradle',.2,13.8,.4); S.add('boulder_c',-2.2,14.8,.4,1.3); S.job('march',0,0,path=[(1.8,-11),(-1.2,-4),(1.6,3),(-.4,9.5,1)],who='axe',sp=1.0,role='跡を辿る追っ手'); S.foe('hound',2.4,-8,0,path=[(2.4,-8),(-1,-1),(1.6,6)],role='先を嗅ぐ')
    S.life('crow',0,13,n=6,fly=1,R=5,up=10); S.item(1.6,14.1,170,'泣かない子の鈴','振っても鳴らない。中に綿が詰めてある。')
@scene('sekisho',O,'下の段の者を通さない関。通行の札は、もう誰も作れない','突破する','没収の指輪',14,(0,.22),'path',('road',))
def _(S):
    S.add('toll_bar',0,1.6,1.57,1.); S.add('tally_desk',3.4,-.6,-1.2,keep=1); S.add('barricade',5.2,2.6,.3,.9); S.add('barricade',-4.4,1.8,-.3,.9); S.add('lantern_post',2.4,3.4); S.litter(['trunk','salt_bag','tsubo','kago','creels','crate_open'],6,-2.8,1.8,6); S.add('fuda_bundle',3.2,-1.8); S.add('stall_a',6.6,-5.4,-.6); S.life('flag',5.2,2.6,y=4,w=.6,h=1.8,c=[.40,.13,.11]); S.add('oars_lean',5.4,3.2)
    S.foe('knight',-.8,3.2,0,role='関の番'); S.job('watch',2.4,4.8,0,who='spear',role='関の見張り'); S.job('sit',4.6,-2,-1.9,role='札を数える') if S.yes(.6) else None; S.light(2.4,3.4,2.8,7)
    S.item(6.2,-3.4,150,'没収の指輪','名の彫ってある所だけ、削られている。')
@scene('kao_nashi',O,'働き手の名を焼いた所。帳面は灰になったが、潮読みは覚えている名を順に唱える','唱え終わる前に止める','焼け残りの名札',12,(0,.3))
def _(S):
    S.shelf(5); S.add('campfire',0,0,0,1.5,keep=1); S.life('smoke',0,0,s=1.2,h=24); S.life('fire',0,0,s=.7); S.life('ash',0,0,box=[9,4,9]); S.litter(['paper','fuda_bundle','letter','cloth_burnt','book_stand'],0,0,3.2,8); S.add('desk',3,-1.6,-1.); S.add('chair_broken',4,-.4); S.add('crate_smashed',-3,-1.9,.6); S.row('pew',-3.8,3.6,3.8,3.9,3,3.14,.9)
    S.foe('monk',0,-2.6,0,role='焼いた名を唱える'); S.job('sit',-2.7,5,3.1,role='自分の名を待つ') if S.yes(.7) else None; S.job('sit',1.2,5.2,3.1,who='spear',role='自分の名を待つ') if S.yes(.5) else None
    S.item(1.6,1.2,150,'焼け残りの名札','指の跡で、名の所だけ押さえてあった。')
@scene('hashira_tate',O,'柱を立てる途中で終わりが来た。石負いは、最後の一本を起こしに来る者を待って眠る','大物と戦う','柱の下の札',18,(0,.2))
def _(S):
    S.shelf(9); S.add('column_fallen',-1.5,0,.9,.9,keep=1); S.add('pier',5.8,-4.4,0,.9,rz=.09,keep=1); S.add('stub',6.8,3.6,.4); S.add('crane_frame',2.4,-5.4,.2,1.6); S.row('log_a',-6.8,4,-1.8,6.5,4,1.2,.8,skip=0); S.add('rope_line',2.2,-2.4,.5); S.add('boulder_b',-6.8,-4.2,.4,1.2); S.litter(['slab_a','rubble_small','kizuchi','nomi'],1.6,2.4,4,6)
    S.foe('giant',2,5.2,3.2,role='柱を起こす者を待つ'); S.job('chop',-4.2,-3.1,1.,role='台石を割る') if S.yes(.5) else None
    S.item(4.2,-2.4,240,'人柱の札','「一番若い者」とだけある。')
@scene('mizu_gura',O,'水甕の置き場。割れていない一つを守り、番は隣の甕から順に割っていく','割られる前に倒す','甕の底の指輪',12,(0,.24))
def _(S):
    S.shelf(6)
    for i in range(3):
        for k in range(S.ch(3,4)): S.add(S.ch('jar_tall','jar_tall','jar_broken','tsubo','jars_row'),-3.4+k*2.1+S.j(.2),-3+i*1.9,S.j(.6),S.ch(1.2,1.35,1.5))
    S.add('house',.4,-8.4,0,.95) if S.yes(.5) else S.add('stall_b',1,-6.6,0,1.3); S.add('lantern_post',-5.6,-1.6,1.4,keep=1); S.light(-5.6,-1.6,2.9,9); S.life('drip',-1.2,-1,y=.9,h=.8); S.add('oke_ware',4.4,1.8); S.add('kanaduchi',2.4,3.4)
    S.job('chop',3.2,3.,3.3,role='甕を割る番'); S.job('watch',-4.4,3.6,0,who='spear',role='最後の甕の番'); S.job('water',0,0,path=[(-5.6,7.2,.5),(-2.4,3,3.1)],role='甕へ水を運ぶ') if S.yes(.45) else None
    S.item(-3.4,-4.4,110,'甕の底の指輪','水が澄んでいた頃なら、見えたはずの物。')
@scene('torikumi',O,'石切りの矢を打ち込んだまま捨てた岩。割れ目は今も、一打ごとに広がる','岩を回り込んで戦う','岩の芯の晶',13,(.03,.42),'down')
def _(S):
    S.shelf(6); s=S.ch(1.9,2.3,2.7); S.add('boulder_c',0,0,S.j(1.5),s,keep=1); S.add('boulder_c',2.0*s,.7,1.8,s*.7); S.row('kusabi',-.7,1.5*s*.95,1,1.6*s*.95,3,skip=0); S.litter(['slab_a','rubble_small','boulder_e','nomi_2'],1,1.6*s+2,3,7); S.add('stone_carry',4.8,1.6*s+1,.6); S.add('crane_frame',-2.2*s,-.6,.4,1.55); S.add('tools_carp',-3.4,1.5*s+.6,1.2)
    S.job('chop',.7,1.5*s+.9,3.2,role='一打ずつ広げる'); S.job('chop',-1.4*s-.8,1.7,2.3,role='一打ずつ広げる') if S.yes(.6) else None; S.job('sit',3.6,1.5*s+2.6,-2.4,who='elite',role='割り賃を数える頭') if S.yes(.4) else None
    S.item(.6,-1.5*s-.9,120,'岩の芯の晶','光に透かすと、水平に線が入っている。')
@scene('gake_hokora',O,'崖に刻んだ小さな祠。落ちた石工の数だけ、祈りの布が結んである','登る','供え物。棚から下の段が見渡せる',9,(.55,1.5),'down',('steep',))
def _(S):
    S.shelf(3.2); S.add('shrine_small',0,-1.2,0,1.3,keep=1); S.add('slab_a',0,-.1,0,1.2); S.add('candles',.9,-.7); S.add('prayer_strips',-1.7,-.6,.1,1.1); S.add('prayer_strips',1.9,-.9,-.2,1.1); S.add('ladder_fallen',-1.2,1.6,.3); S.add('mooring_post',-2.2,1.5,0,2.4); S.add('mooring_post',2.3,1.4,0,2.2); c=S.ch([.5,.16,.12],[.5,.45,.2],[.2,.3,.34]); S.life('flag',-2.2,1.5,y=3.6,w=.6,h=1.6,c=c); S.life('flag',2.3,1.4,y=3.3,w=.5,h=1.3,c=[.55,.5,.4])
    S.life('gull',0,-1,n=3,r=2); S.light(.9,-.7,.7,6); S.item(.1,.6,170,'石工の下げ振り','糸は、下まで届く長さがある。')
    S.foe('bonegull',1.2,1,0,role='供え物を狙う') if S.yes(.45) else S.job('cairn',-1.2,.8,0,perch=1,role='祠の守。下へ石を投げる')
@scene('miharashi',O,'段の角の見張り台。射手は、もう来ない船の代わりに、動く物すべてへ綱を射る','矢を避けて登る','射手の立つ所からの眺めと、笛',12,(0,.33),'down',('top',))
def _(S):
    S.shelf(5); S.add('stilt_hut',0,0,3.14,1.25,keep=1); gy=S.s.B[-1]['Y']+1.72*1.25; S.add('barricade',3,3.8,.4,.8); S.add('barricade',-2.8,4,-.3,.8); S.add('arrows_ground',.8,6.2,.2); S.add('arrows_ground',-2.6,8.4,.5); S.add('ladder_lean',0,-3,0,1.); S.add('rope_coil',2.6,-2); S.life('flag',2.8,1.6,y=6.2,w=.6,h=2,c=[.42,.13,.1]); S.add('mooring_post',2.8,1.6,0,3.6)
    S.foe('archer',0,.2,0,y=gy+.05,role='動く物へ綱を射る'); S.add('campfire',-3.6,-3.2,0,.8); S.life('smoke',-3.6,-3.2,s=.5,h=13); S.job('sit',-4.7,-2.6,2.1,who='spear',role='上がり口の番',fire=(-3.6,-3.2,.2))
    S.item(.5,-.4,150,'綱渡しの笛','鳴らし方は、三つ短く。',y=round(gy-S.y0+.1,2))
@scene('kago_ochi',O,'水籠が谷へ落ち、鎖だけが籠を探して這っている','足もとの鎖と戦う','籠番の刻み棒',14,(0,.36),'down',('foot',))
def _(S):
    S.shelf(5); S.add('crate_smashed',0,0,.6,1.9,keep=1); S.add('coffin_lid_broken',2,2.2,1.4); S.add('coffin_open',-2,1.8,.8); S.add('chain_line',2.8,-2.4,.6,1.2); S.add('chain_line',-1.8,-4.2,-.4,1.2); S.add('wheel',-4,.8,0,1.2); S.litter(['plank_single','rubble_small','slab_a','rope_tangle'],0,1.5,5.4,8); S.add('chain_post',5.4,-3.6,.8,1.05,keep=1)
    S.foe('chainworm',2.8,4,-.6,role='籠を探す鎖'); S.job('loot',-3.4,3.2,2.4,role='落ちた棺を漁る') if S.yes(.6) else S.foe('bonegull',-3,3.4,1,role='棺をのぞく')
    S.item(-1.6,3.4,160,'籠番の刻み棒','最後の刻みだけ、深い。')
@scene('nagasare_ya',O,'大水で流れて来た家が、岩に引っ掛かっている。獣は、まだ水が来ると言い張る','傾いた家を登る','濡れた行李',15,(.03,.36),'down')
def _(S):
    S.shelf(6); S.add('house',0,0,S.j(.5),.95,rz=S.ch(.13,-.15),sink=.6,flat=.6,keep=1); S.add('boulder_a',-5,2.6,.4,1.6); S.add('boulder_b',4.6,3.2,.8,1.4); S.litter(['driftwood_a','driftwood_b','log_b','branch_1','chair_broken','shutter_fallen'],0,6,5,9); S.add('boat_half',6,-2.8,.8) if S.yes(.5) else S.add('hulk',7,-3.4,.4,.6)
    S.foe('gutterbeast',1.6,6.2,.4,role='水が来ると言い張る'); S.job('loot',-2,5.8,3.0,role='流れ着いた物を漁る'); S.job('loot',2.4,-5.4,.2,role='流れ着いた物を漁る') if S.yes(.4) else None; S.life('crow',0,0,n=4,r=4)
    S.item(-1,-4.6,130,'濡れた行李','服は全部、一人分ずつ畳んである。')
@scene('kubikiri',O,'纜を断つ台。上の段へ逆らった舟を、ここで切り離した。大男は、次の舟を待って斧を研ぐ','大物と戦う','断った舟の鈴',15,(0,.22))
def _(S):
    S.shelf(7); S.add('chopping_block',0,0,0,1.6,keep=1); S.add('coffin_raft',-4,-2.8,.6,1.1); S.add('grindstone',3,-1.4,.6,1.2); S.row('mooring_post',-6,3.4,6,4,5,0,1.3,skip=.1); S.row('rope_line',-4.6,5.2,4.4,5.6,3,.2,skip=.2); S.add('anchor_small',4.8,1.2,.7,1.4); S.litter(['bell_hand','rope_tangle','oar_broken'],0,2,3,5); S.add('throne',.4,-4.8,0,1.1) if S.yes(.4) else S.add('statue',.8,-5.4,0,.9)
    S.foe('headsman',1.6,-2.2,.2,role='次の舟を待つ'); S.life('crow',-3.6,-2.6,n=6,fly=1,R=7,up=10)
    S.item(-2,-3.8,260,'断った舟の鈴','十三。どれも音が違う。')
@scene('tsuna_oroshi',O,'段から段へ荷を下ろした綱。上の者は、もう荷でなく石を下ろしてくる','綱で滑り降りる','下の荷置き場の銀',19,(.18,.6),'down')
def _(S):
    a,b=S.h(0,-13),S.h(0,14); S.need(a-b>4.5,'段差が足りない')
    S.mech('zip',0,-13,p=[(0,-13,round(a-S.y0+.5,1)),(0,14,round(b-S.y0+1.4,1))]); S.add('capstan',2.2,-14,.3); S.litter(['crates','sack_stack','crate_trays','barrels','kago'],2.6,15.4,2.4,5); S.add('crane_frame',-2.4,-13,1.57,1.3,flat=.9); S.add('crate_smashed',-1.8,8.6,.5); S.add('mooring_post',2,-11.6,0,2.4); S.life('flag',2,-11.6,y=3.6,w=.6,h=1.8,c=S.ch([.45,.14,.1],[.5,.45,.3]))
    S.job('cairn',3,-12,0,perch=1,role='石を下ろす者'); S.job('loot',1.2,13,.4,role='落ちた荷を漁る'); S.job('watch',-2.8,15,3.1,who='spear',role='荷置き場の番') if S.yes(.5) else None
    S.item(3.6,16.6,140,'荷札の束','行き先は全部、同じ家。')
@scene('chaya',O,'坂の茶店。客は席に着いたまま、注文の順だけを待っている','座った背を襲う','払われた銭',13,(0,.22),'path',('road',))
def _(S):
    S.shelf(6); S.add('stall_a',0,-3,0,1.1,keep=1); S.add('table_supper',-2.8,.8,.2); S.add('table',2.6,1.2,-.2); S.add('stool_pair',-2.9,2.6,.2); S.add('isu',4,1.6,-1.8); S.add('hearth_pot',2.6,-4); S.life('smoke',2.6,-4,s=.6,h=14); S.add('parasol',-5.4,-.4,.3) if S.yes(.5) else S.add('sign_post',-5.2,2,.4); S.add('jars_row',-2.2,-4.2); S.add('pot_bowls',3,3.2); S.add('lantern_string',0,-5.8,0,1.)
    S.job('sit',-4.4,1.1,1.5,role='注文を待つ客'); S.job('sit',4.4,.4,-1.6,who='spear',role='注文を待つ客'); S.job('loot',.2,-4.8,0,role='銭箱を漁る') if S.yes(.7) else None
    S.item(-1.2,-4.8,140,'払われた銭','三人分。席は四つある。')
@scene('nobori_retsu',O,'水を運ぶ列は、死んでも上の段へ登り続ける。先頭の灯が消えない限り、列は途切れない','止め木を外し、列へ荷車を落とす','擦り減った天秤棒の銀',17,(.02,.32),'up')
def _(S):
    P=[(0,-16,1),(2.4,-7),(-1.8,1),(1.6,9),(0,16,2)]; S.march(P,S.ch(3,4),('axe','axe','spear'),1,2.1,'水運びの列')
    for i in range(4): S.add(S.ch('oke_te','bucket_split','oke_broken','tenbin','kutsu'),S.j(2.6)+S.ch(-2,2),-12+i*7)
    S.add('lantern_post',3.6,-5,.4,keep=1); S.light(3.6,-5,2.9,9); S.add('cairn',-3.8,7,.2,.9); S.add('stone_carry',3.8,12.4,.4); S.need(S.pour('cart',[(.6,15),(1.2,6),(-1.4,-2),(.4,-12)],(2.8,15.6),2.5),'坂が足りない'); S.item(-3.6,-1.2,110,'擦り減った天秤棒','肩の形に、二人分へこんでいる。')
@scene('yomi_ishi',O,'段を支える擁壁に、積んだ者が隠して名を彫った。見つかった石だけが、抜かれている','読む・壁ぎわで戦う','裏に名のある石',11,(.12,.55),'down')
def _(S):
    S.shelf(4.4); n=S.ch(3,4)
    for i in range(n): S.add('wall_dry',-3.4*(n-1)/2+i*3.4,-2.2,0,1.5,flat=.9)
    S.add('rubble_small',0,-.4); S.add('slab_a',1.8,1.2,.6,.9); S.add('slab_a',-2.4,1.4,1.9,.8); S.add('nomi',.6,.7); S.add('lantern_post',3.6,.4,-.4); S.light(3.6,.4,2.9,9); S.add('steps_wood',-4.6,.9,3.14)
    S.job('chop',.3,-.3,3.14,role='名を削る'); S.job('watch',1.8,3.6,0,who='spear',role='名を削らせる') if S.yes(.6) else S.job('chop',-2.8,-.4,3.14,role='名を削る')
    S.item(-.9,.9,130,'裏に名のある石','「ここから見える海は、おれのもの」')
# ── 中くらいの場面（高さ12〜25m・幅40〜80m。眺めを塞ぎ、回り込むと次が現れる。頂に良い物、足もとに昇る風）──
LURE.update(m_mihari='丘の上に残った石の塔',m_dandan='三段に積みかけた、四角い石の山',m_suido='途中で切れた水道橋の列',m_yashiki='屋根の落ちた町家の一角',m_hayashi='丘を覆う枯れ木の林と、舞う鴉',m_wareiwa='まん中で割れた、大きな岩の台',m_sotokabe='どこにもつながらない城壁の一角')
MORE.update({k:['重い銀の包み'] for k in('m_mihari','m_dandan','m_suido','m_yashiki','m_hayashi','m_wareiwa','m_sotokabe')})
@scene('m_mihari',O,'丘の塔で、下の段の者が登って来ないかを見張った。登って来たのは、水だった','塔の中の段を登る・頂から飛ぶ','塔の屋上の武具',34,(0,.2),mid=34)
def _(S):
    S.ground('mound',0,0,26,8.5); S.ground('flat',0,0,8,0.); S.add('v_tower',0,0,0,1.3,keep=1); g=S.top(); S.add('wall_dry',-5.4,4.6,.6,1.3); S.add('wall_dry_end',5.2,4.8,-.5,1.3); S.add('tree_b',-8,-6,.4,1.1); S.add('campfire',4.4,-3.6); S.life('smoke',4.4,-3.6,s=.8,h=18); S.life('fire',4.4,-3.6,s=.6)
    S.life('flag',2.2,2.2,y=15.4,w=1,h=2.6,c=[.42,.13,.1]); S.litter(['rubble_small','slab_a','boulder_e','arrows_ground','barrels'],0,7,6,10); S.row('wall_dry',-13,9,-3,14,4,.5,1.4); S.row('wall_dry',4,14,13,8,4,-.5,1.4); S.row(['stub','boulder_d'],-16,-8,-6,-16,4,.4,1.2)
    S.foe_on('archer','v_tower',8,0,dx=-.5,dz=-.4,role='塔の射手'); S.job('watch',0,6.4,0,who='spear',role='戸口の番'); S.job('sit',5.4,-4.2,-1.,role='交代を待つ',fire=(4.4,-3.6,.2)); S.job('march',0,0,path=[(-12,13),(-2,17),(9,14,1),(14,4)],who='spear',role='丘を回る見張り')
    S.updraft(-9,7,3,26); S.gear_on('v_tower',8,.3,.3)
@scene('m_dandan',O,'一段ごとに、積んだ者の寝床と墓が残る。上の段ほど、墓の方が多い','三段を攻め登る','頂の墓の武具',36,(0,.17),mid=36)
def _(S):
    K=S.s.i%3; hh=((4.4,4.4,4.2),(5.6,5.8,2.4),(3.,4.4,6.4))[K]   # 三通りの積みかけ：揃いの三段／太い二段と低い頂／低い裾と高い芯。二つ目からは片側が崩れ落ちている
    for i,(r,h) in enumerate(zip((23,15,8),hh)): S.ground('flat',0,-i*1.2,r,h,e=2.4)
    if K: S.ground('mound',-14,-9,9,-hh[0]*.7,e=6); S.litter(['boulder_a','boulder_c','slab_a','rubble_small','v_ishi_35'],-18,-12,7,9,1.3)
    for i,r in enumerate((24.2,16.2,9.2)):   # 段の縁の石積み。所々抜けて、土が流れている
        sc=round((hh[i]+.9)/3.5,2); n=int(r*2*math.pi/(3.05*sc))
        for k in range(n):
            a=k/n*6.283; f=abs((a+math.pi)%6.283-math.pi)
            if f<.17+.05*i or S.yes(.2): S.add('rubble_small',math.sin(a)*(r+1),-i*1.2+math.cos(a)*(r+1),a,1.4,flat=9) if S.yes(.4) and f>.3 else None; continue
            u,v=math.sin(a)*r,-i*1.2+math.cos(a)*r; S.add('v_ishi_35',u,v,a,sc,y=S.y0+sum(hh[:i])-.45,j=.03)
    for (r,v0),h in reversed(list(zip(((23.4,0),(15.4,-1.2),(8.4,-2.4)),hh))): S.kaidan(0,v0+r,0,S.h(0,v0+r-1.8),min(5,max(1,round(h/1.3+.3))))   # 正面の石段
    S.row(['bed_straw','bed','grave_plank'],-14,17,-5,20,4,.3); S.row(['grave_plank','grave_ringstone','bed'],4,10,10,4,4,.8); S.row('grave_ringstone',-4,-5,4,-5.5,4,0,1.2); S.add('statue',0,-7.4,0,1.1); S.litter(['stone_carry','kizuchi','slab_a','sledge'],6,19,5,6); S.life('flag',3,-3,y=5,w=.9,h=2.2,c=[.5,.45,.3]); S.add('mooring_post',3,-3,0,3)
    S.job('chop',-8,20,2.6,role='まだ積む石を割る'); S.job('dig',7,8.6,.6,role='自分の墓を掘る'); S.foe('knight',.4,1.2,0,role='頂の墓を守る') if S.yes(.6) else S.job('watch',.4,1.6,0,who='elite',role='頂の墓を守る'); S.job('cairn',-5,11.6,0,perch=1,role='上の段から石を落とす')
    S.updraft(20,12,3,24); S.gear(1.6,-4.6)
@scene('m_suido',O,'上の段へ水を引く橋。あと三つで届く所で、銭でなく人が尽きた','橋脚の間で戦う・登って渡りを跳ぶ','いちばん高い橋の下に隠した武具',38,(0,.2),mid=38)
def _(S):
    s=1.75; n=4; S.ground('mound',-10,-4,20,4.)
    for i in range(n):
        if i==2: S.add('column_fallen',-24+i*16.4,2.6,.5,1.1); S.add('pier_broken',-26+i*16.4,-.6,.2,1.7,flat=.9); S.litter(['slab_a','rubble_small','boulder_b','boulder_e'],-22+i*16,2,6,9,1.3); continue
        S.add('viaduct_arch',-24+i*16.4,0,0,s,flat=1.2,keep=i==0)
    S.life('drip',-15,0,y=14,h=13.5,v=1.2); S.add('tarai',-15,.2); S.add('crane_frame',10,5,.4,1.7); S.row('log_a',14,6,22,9,4,1.2,.9); S.litter(['stone_carry','oke_broken','kusabi','tools_carp'],12,8,5,6); S.add('stall_b',-22,8,.6,1.2); S.life('crow',-5,0,n=6,fly=1,R=14,up=20)
    S.march([(-28,7,1),(-14,5),(0,7),(14,5),(26,8,1)],4,('axe','axe','spear'),1,2.1,'橋の下を通う水運び'); S.job('chop',11,9.4,.4,role='次の橋の石を割る'); S.job('sit',-20,9,2.4,role='賃を待つ')
    S.updraft(-16,-6,3,26); S.gear(-24+16.4*3,-1.6)
@scene('m_yashiki',O,'三軒がひと続きの町家。二階から二階へ板を渡して暮らし、一軒が落ちた夜に、全部が下へ引かれた','部屋から部屋へ戦い登る','二階に残った武具',34,(0,.17),mid=34)
def _(S):
    S.ground('flat',0,0,20,1.); S.add('cityhouse_c',-11,0,.06,1.,flat=.6,keep=1); g=S.top(); S.add('cityhouse_a',1.4,-1.2,-.04,1.,flat=.6,keep=1); S.add('roof_ruin',13.6,1.6,.3,1.15,flat=.9); S.add('stub',17,-6,.3,1.2); S.add('wall_dry',7.6,8.6,.2,1.4); S.add('wall_dry',-3.6,9.4,-.1,1.4); S.add('well',4.2,11.4,.4); S.litter(['chair_broken','plank_single','slab_a','rubble_small','oke_broken','clothes','shutter_fallen'],2,7,9,14)
    S.add('clothes_line',-6,10.6,.3); S.add('hearth_pot',-14,8); S.life('smoke',-14,8,s=.9,h=20); S.add('table_supper',12,7,.4)
    S.job('loot',-11,2.6,3.1,role='一階を漁る'); S.job('loot',13,6.2,2.6,role='落ちた屋根の下を漁る'); S.job('sit',-14.8,8.9,2.2,role='戻らない家族の鍋の番',fire=(-14,8,.2)); S.job('water',0,0,path=[(4.8,13.2,3.1),(-12,9.4,-1.2)],role='鍋へ水を運ぶ'); S.foe('lanternhound',2,12,0,role='戸口を巡る',path=[(2,13),(-9,13),(-20,4),(-14,-12),(6,-12),(20,2)]) if S.yes(.6) else S.job('watch',8,12,0,who='spear',role='井戸の番')
    S.updraft(-20,-5,3,26); S.gear_on('cityhouse_c',0)
@scene('m_hayashi',O,'石工が、死んだ仲間の数だけ木を植えた丘。水が塩に変わって、木は一晩で枯れた','木の間の追っ手をかわす','いちばん古い木の根もとの武具',34,(0,.24),mid=34)
def _(S):
    S.ground('mound',0,0,25,9.)
    for i in range(13):
        a=i*2.4; r=3.5+i*1.55; S.add(S.ch('tree_a','tree_b','tree_a','pine_dead') if i else 'tree_a',math.sin(a)*r,math.cos(a)*r,S.j(3),S.ch(1.1,1.35,1.6) if i else 1.9,flat=.8,keep=i==0)
        if S.yes(.6): S.add(S.ch('grave_ringstone','grave_plank','grave_slab_broken'),math.sin(a+.35)*r,math.cos(a+.35)*r,S.j(.4))
    S.litter(['stump_a','roots_a','branch_1','log_b','mossrock_3'],0,0,20,14,1.1); S.add('prayer_strips',3,4.5,.3,1.2); S.add('shrine_small',-1.6,2.8,0,1.3); S.light(-1.6,2.8,1,8); S.life('crow',0,0,n=9,fly=1,R=14,up=20)
    S.foe('mourner',1.8,3.8,3.0,role='木の根もとの髪を梳く'); P=[(14,2),(6,14),(-8,13),(-15,0),(-7,-13),(8,-12)]; S.foe('hound',*P[0],0,path=P,role='木の間を巡る'); S.foe('hound',*P[3],0,path=P[3:]+P[:3],role='木の間を巡る'); S.job('dig',-6,-6,.6,role='新しい墓を掘る')
    S.updraft(13,-8,3,24); S.gear(-1.8,-1.9)
@scene('m_wareiwa',O,'上の段の礎にするはずだった岩。割った夜に、まん中から水が出て、石工は全員その底に居る','狭い割れ目で一対一・上から落とす石','割れ目の奥の武具',36,(0,.2),mid=36)
def _(S):
    h=S.ch(9,11,13)
    for s_ in(-1,1): S.ground('flat',s_*12.5,0,8.6,h+s_*1.2,e=3.)
    S.ground('flat',0,0,2.2,-.2)
    for s_ in(-1,1):
        for v in(-8,0,8): S.add(S.ch('face_a','cliff_a','face_b'),s_*4.6,v,-s_*1.57,1.15,flat=9,sink=2.5)
        S.add('wall_dry',s_*12,7,0,1.3,flat=2); S.add('boulder_c',s_*13,-5,S.j(2),1.6)
    S.row('kusabi',-2,11,2,11.4,3); S.litter(['slab_a','rubble_small','bones','nomi_2','oke_broken'],0,0,3,8); S.add('ladder_lean',-21.4,3,1.57,2.6,flat=9); S.add('lantern_post',2.4,12.4,.4); S.light(2.4,12.4,2.9,10); S.life('drip',0,-6,y=7,h=6.8,v=1); S.life('flag',10,2,y=5,w=.9,h=2.4,c=[.5,.45,.3]); S.add('mooring_post',10,2,0,3)
    S.foe('headsman',.2,-4.6,0,role='割れ目の奥で、出て来る者を待つ') if S.yes(.5) else S.foe('knight',.2,-4,0,role='割れ目に板を立てて塞ぐ'); S.job('cairn',8.2,2,1.57,perch=1,role='割れ目へ石を落とす'); S.job('watch',-1.4,14,0,who='spear',role='口の番')
    S.updraft(22,-4,3,25); S.gear(0,-10.6)
@scene('m_sotokabe',O,'都を広げるための外の壁。一角だけ出来て、内側に入る町は、とうとう来なかった','壁の上の歩廊へ登る','歩廊の端の武具',38,(0,.17),mid=38)
def _(S):
    S.ground('flat',0,0,19,.6); S.add('citywall',-12,0,0,1.,flat=.5,keep=1); g=S.top(); S.add('citywall_ruin',0,0,0,1.,flat=.6); S.add('butt_tower',-20.6,.8,.3,.72,flat=.5); S.add('stairs',-9.4,-7.6,0,1.,flat=.9); S.add('gantry',7.4,-2.4,1.57,1.,flat=.9); S.add('crane_frame',9,6,.3,1.8); S.row('log_a',4,8,12,11,5,1.3,1.); S.litter(['slab_a','rubble_small','stone_carry','crates','boulder_b'],4,6,8,12,1.2)
    S.add('tent',-6,-13,.3); S.add('campfire',-9.4,-14); S.life('smoke',-9.4,-14,s=1.,h=22); S.life('fire',-9.4,-14,s=.7); S.life('flag',-20.6,.8,y=21.5,w=1.2,h=3,c=[.2,.24,.34])
    S.foe('archer',-13,-.3,0,y=g+12.45,role='歩廊の射手'); S.job('chop',8,9.6,.5,role='届かない石を割る'); S.job('sit',-10.4,-13,2.2,role='町が来るのを待つ',fire=(-9.4,-14,.2)); S.job('march',0,0,path=[(-22,7,1),(-8,9),(5,14),(17,6,1)],who='spear',role='壁の外を回る')
    S.updraft(-4,8,3,26); S.gear(-16.6,-.3,y=g+12.5-S.y0)

# ── 山のどの地方にもある場面（山の班。急な斜面の祠・寝床・風穴の番・降り口）──
# ── 大きな部品（部品班 JST 22:35）を芯にした場面 ──
LURE.update(o_mizuban='水の来ない溝の先に、崩れた石の塔',o_tsuribashi='二つの石の台に渡した吊り橋と、その下の暗い溝',o_taizou='横たわる大きな石の女と、そこから昇る煙',o_namida='坂に据わった大きな石の顔と、頬を伝う水',o_mizuguruma='荷車の列の残骸と、舞う鴉',o_monomi='段の縁に立つ木の物見と、なびく布')
MORE.update(o_mizuban=['水番の前歯','溝の底の銭','塔の鍵束'],o_tsuribashi=['渡し賃の壺','落ちた者の靴','橋守りの縄切り'],o_taizou=['像の指輪','石の書の一枚','宿賃の皿'],o_namida=['涙を受けた椀','拝み銭','石の睫毛'],o_mizuguruma=['樽の栓','車引きの前金','焼けた割り符'],o_monomi=['物見の弁当','下の段の数え紐','割れた遠眼鏡'])
@scene('o_mizuban',O,'水番の塔。水が止まった日、下の段の者が塔を囲み、水番は水門の鍵を呑んで上から身を投げた','崩れた肩から登る','塔のいちばん高い角の品',15,(0,.2),back=0)
def _(S):
    S.shelf(7); S.add('watch_ruin',0,0,0,1.,keep=1,flat=.7,j=.05); g=S.top(); S.line('v_gutter_2',PI,9,6,2.,a=PI/2,sc=(1,1),skip=0,turn=1.4); S.add('sluice_board',2.6,5.4,.2,1.1); S.litter(['rubble_small','slab_a','boulder_e','barricade'],-5,1,3.4,6); S.row(['bones','kuwa_k','bones','shovel_k'],-2.2,5,2.4,7.4,4,skip=.1)
    S.add('ladder_lean',2.9,2.9,PI,1.); S.add('campfire',-3.8,5.4); S.life('smoke',-3.8,5.4,s=.6,h=15); S.life('fire',-3.8,5.4,s=.4)
    S.job('watch',.2,4.6,0,who='elite',r=2.6,role='塔を囲んだ者の頭'); S.job('sit',-5,4.6,1.4,role='塔の者が降りるのを待つ',fire=(-3.8,5.4,.2)); S.job('dig',2.2,-4.8,.2,role='塔の根を掘り崩す') if S.yes(.6) else None
    S.item_on('watch_ruin',3,230,'呑んだ鍵','胃の腑の所に、錆の輪が残っていた。')
@scene('o_tsuribashi',O,'上の段と下の段を継ぐ、ただ一つの橋。両側の橋守りが、相手の縄を半分ずつ切った','揺れる橋の上で一対一・下の溝を回る','橋の真下に落ちた者の荷',22,(0,.15),back=0)
def _(S):
    a=S.dai(0,-14.2,5.2,3.2); b=S.dai(0,14.2,5.2,3.2); S.ground('mound',0,0,6.5,-1.8,e=4)
    S.hashi(18,S.y0+3.2); S.kaidan(0,-19,PI,a,3,1.); S.kaidan(0,19,0,b,3,1.)
    for v in(-1,1): S.add('lantern_post',2.2,v*11.6,1.57 if v>0 else 0,y=S.y0+3.2); S.light(2.2,v*11.6,6,9); S.add('barricade',-2.6,v*12.6,.3,.7,y=S.y0+3.2); S.add('stub',4.6,v*17.6,.3,.7)
    S.life('flag',-3.2,14,y=5.8,w=.7,h=2,c=[.18,.24,.36]); S.life('flag',-3.2,-14,y=5.8,w=.7,h=2,c=[.42,.12,.1]); S.litter(['bones','plank_single','kutsu','shield_broken','rope_tangle'],0,0,4,7)
    S.job('watch',0,-12.4,0,who='spear',r=1.6,role='下の段の橋守り'); S.job('watch',0,12.4,PI,who='elite',r=1.6,role='上の段の橋守り'); S.foe('gutterbeast',1.4,1,1.,role='落ちた者を待つ') if S.yes(.5) else S.job('loot',1.2,1,1.,role='落ちた者の荷を漁る')
    S.item(-1.6,-1,240,'落ちた者の荷','どちらの段の札も、持っていた。')
@scene('o_taizou',O,'書を捧げる女の大像を、読めなくなった者たちが引き倒した。倒した者は行く所が無く、像の脇腹で煮炊きを始めた','像の上を渡って襲う','像の胸の上、石の書の間',17,(0,.18),back=0)
def _(S):
    S.shelf(9); S.add('colossus_fallen',0,0,0,1.,keep=1,flat=.8,j=.06); S.row(['rope_line','rope_line'],-3.6,-6,-6.5,-9,2,.6,skip=0); S.add('capstan',-7.6,-9.6,.7); S.add('hearth_pot',4.6,.6); S.life('smoke',4.6,.6,s=.8,h=17); S.life('fire',4.6,.6,s=.4)
    S.row(['bed_straw','bedroll','bed_straw'],4.4,-3.6,4.4,4.6,3,1.57,skip=0); S.add('clothes_line',5.8,6.6,1.2); S.litter(['wan','oke_te','chair_broken','slab_a'],5.4,1.4,3.4,5)
    S.job('sit',5.8,.2,-1.5,role='像の陰で煮る',fire=(4.6,.6,.2)); S.job('chop',-3.2,4.4,1.57,role='石の書の字を削る'); S.job('sleep',4.3,-3.4,1.5,who='spear',role='像の脇腹で眠る'); S.job('watch',-3.6,-7.4,PI,who='elite',r=2.4,role='引き綱の頭') if S.yes(.5) else None
    S.item_on('colossus_fallen',0,240,'石の書の一枚','彫ってあるのは、像を立てた人足の名だけだった。')
@scene('o_namida',O,'水の止まった段に、顔だけが届いた。目の縁に夜露が溜まるので、人はここへ椀を置く。椀の順で、殺し合う','額へ登る・椀の列を守る者と戦う','像の額の上',14,(0,.24),'down')
def _(S):
    S.shelf(6); S.add('colossus_head',0,0,0,1.,keep=1,flat=.8,j=.06); S.life('drip',1.2,1.7,y=2.3,h=2,v=.8); S.life('drip',-1.2,1.7,y=2.3,h=2,v=.6); S.row(['wan','wan_shiro','oke_te','wan_2','wan'],1.2,2.8,5.6,9.4,9,skip=.08,js=.3); S.add('tarai',-1.3,2.7); S.row(['shrine_small','candles'],-3.4,3.2,-4.6,1,2,.8,skip=0); S.light(-3.6,3,.8,8)
    S.add('lantern_post',3.2,-2.2,.8,keep=1); S.light(3.2,-2.2,2.9,9)
    S.job('water',0,0,path=[(5.2,10.4,.4),(1.6,3.6,3.2)],role='露を受けに通う'); S.job('sit',3.2,6.6,-1.4,role='椀の順を待つ'); S.foe('laundress',-2.8,4.6,.4,role='他人の椀を洗い流す') if S.yes(.45) else S.job('watch',-2.8,4.8,0,who='spear',role='椀の列の番')
    S.item_on('colossus_head',0,220,'石の睫毛','露の一粒が、まだ乗っている。')
@scene('o_mizuguruma',O,'上の段へ売りに行く水の車列。下の段の者が襲い、樽を割った。水は誰にも渡らず、坂が吸った','車の間で挟まれて戦う','縛ったままの最後の車の荷',15,(0,.2),'path',back=0)
def _(S):
    S.add('caravan_wreck',0,0,0,1.,keep=1,flat=.8,j=.06); S.litter(['barrel_burst','barrel_burst','oke_broken','bucket_split'],1.6,3.6,3.4,6); S.life('flow',0,0,pts=[(1.4,4),(2.8,7),(2,11),(3.4,14)],w=.35,deep=.02); S.litter(['bones','arrows_ground','kutsu','helmet'],-2.4,-1,3,5); S.add('barricade',.6,9.4,.2,.9); S.add('barricade',-2.4,9.8,-.3,.8)
    S.job('loot',2.4,4.6,-1.2,role='割れた樽の底を舐める'); S.job('loot',-2.4,-4.8,1.4,who='spear',role='残りの荷を解く'); S.job('watch',-.6,11.2,0,who='elite',r=2.2,role='道を塞いだ者の頭') if S.yes(.55) else S.foe('hound',3.6,-6,0,role='車の周りを嗅ぐ',path=[(3.6,-7),(4,7),(-3.8,7),(-4,-7)])
    S.life('crow',0,0,n=6,fly=1,R=8,up=11); S.item_on('caravan_wreck',0,210,'封をした水','三合。上の段なら、家が一軒買えた。')
@scene('o_monomi',O,'下の段から上がる者を数える物見。数え紐は、上がった者より、落ちた者の方がずっと長い','梯子を登り、床から飛び立つ','物見の床の数え紐',13,(0,.3),'down',likes=['edge'])
def _(S):
    S.shelf(4.5); S.add('watch_wood',0,0,0,1.,keep=1,flat=.7,j=.05); S.add('wind_mark',-4.4,2.6,.55-S.s.a if S.mir>0 else -(.55-S.s.a),1.,j=0); S.row(['stakes_row','stakes_row','fence_drift'],-7,5.4,7,5.8,5,0,1.,skip=.15); S.add('bell_gate',3.6,2.6,.3,.8); S.add('campfire',2.8,-3); S.life('smoke',2.8,-3,s=.6,h=14); S.litter(['barrels','bedroll','wan','arrows_ground'],2,-3.6,2.6,5)
    S.foe_on('archer','watch_wood',0,0,role='落ちた者を数える'); S.job('sit',3.9,-3.6,-.9,role='交代を待つ',fire=(2.8,-3,.2)); S.job('watch',-1.8,4,0,who='spear',r=2,role='柵の番')
    S.item_on('watch_wood',0,190,'落ちた者の数え紐','最後の結び目だけ、まだ濡れている。',dx=-.6,dz=-.6)
LURE.update(m_futago='二つの岩の台を継ぐ、高い吊り橋',m_kaonooka='丘の上の、家ほどもある石の顔')
MORE.update(m_futago=['重い銀の包み'],m_kaonooka=['重い銀の包み'])
@scene('m_futago',O,'下の段と上の段の境に立つ二つの岩。橋を先に渡った方の段が、その年の水を取る。今年はどちらも、真ん中で止まっている','岩を登り、揺れる橋の上で一対一・落ちて下を回る','高い方の岩の塔の武具',38,(0,.2),mid=38)
def _(S):
    h=S.ch(10,12,14); a=S.dai(0,-20.2,8,h,3.); b=S.dai(0,20.2,8,h,3.); S.hashi(25,S.y0+h); S.add('watch_ruin',1.6,-23,S.j(.3),.95,keep=1,flat=1.2,y=a-.1)
    for v,q in((-1,a),(1,b)):   # 台の根に崩れた岩、裏へ回る棚。登り切れない者は棚で息を継ぐ
        S.dai(v*9.6,v*20.2,3.,h*.5,2.); S.dai(v*4,v*30,3.4,h*.33,2.4); S.row(['boulder_a','boulder_d','boulder_c','rubble_small'],-9,v*9.5,9,v*9,5,S.j(1),1.5,js=1.2); S.add('lantern_post',2.6,v*15.4,0,y=q); S.light(2.6,v*15.4,h+2.9,11)
    S.life('flag',-4,19,y=h+4,w=1,h=2.8,c=[.18,.24,.36]); S.life('flag',-4,-19,y=h+4,w=1,h=2.8,c=[.42,.12,.1]); S.add('stakes_row',3.4,20,.4,1.,y=b); S.add('barricade',-3,16.4,.2,.8,y=b); S.litter(['bones','bones','shield_broken','kutsu','plank_single','rope_tangle'],0,0,6,12)
    S.job('watch',0,-14.6,0,who='spear',r=1.6,role='下の段の渡り手'); S.job('watch',0,14.8,PI,who='elite',r=1.6,role='上の段の渡り手'); S.foe('archer',3,24,PI,y=b+.05,role='上の段の射手') if S.yes(.5) else None; S.job('loot',2,2,.4,role='落ちた者を漁る'); S.job('loot',-3,-3,2.4,role='落ちた者を漁る')
    S.updraft(-13,2,3.4,26); S.gear(.6,-22.4,y=a+.1-S.y0)
@scene('m_kaonooka',O,'王の顔だけを彫って、体を彫る前に水が止まった。下の段の者は、年に一度、睫毛を一本ずつ削りに来る','足場を登って額へ・額から飛ぶ','額の上の武具',34,(0,.2),mid=34)
def _(S):
    S.ground('mound',0,0,25,8.); S.ground('flat',0,0,11.5,0.,e=5); s=2.3; S.add('colossus_head',0,0,0,s,keep=1,flat=1.,sink=.3); g=S.h(0,0)-.3; S.add('watch_wood',8.8,3.2,.3,1.,flat=1.,keep=1); S.add('crane_frame',-7.6,3.2,.5,1.9); S.row(['rubble_small','slab_a','stone_carry','boulder_e'],-5,7.6,5,8.4,6,.3,1.2,js=.6)
    S.row(['grave_plank','grave_ringstone'],-12,12,12,14,7,0,1.1,js=1.2); S.row('wall_dry',-15,4,-13,14,3,1.5,1.4); S.add('hearth_pot',9.4,-4); S.life('smoke',9.4,-4,s=.8,h=20); S.life('fire',9.4,-4,s=.4); S.life('crow',0,0,n=7,fly=1,R=12,up=17); S.life('dust',-2,6,y=5)
    S.foe_on('archer','watch_wood',0,0,role='足場の射手'); S.job('chop',-2.4,6.4,2.8,role='睫毛を削る'); S.job('chop',1.8,6.8,-2.8,role='睫毛を削る'); S.job('sit',10.6,-4.4,-1.4,role='削り賃を待つ',fire=(9.4,-4,.2)); S.foe('knight',0,13,0,role='顔の前を守る') if S.yes(.5) else S.job('watch',0,12.6,0,who='elite',role='顔の前を守る')
    S.updraft(-11,-8,3.4,28); S.gear_on('colossus_head',0)
# ── 部品班 JST 23:10 の大きな部品 ──
LURE.update(o_ookane='斜めに地へ食い込んだ、家ほどの大鐘',o_fueishi='弧に並ぶ、孔の開いた背の高い石と、なびく布',o_tsuka='頂に傾いた石の立つ、草の塚',o_sabaki='立石の輪と、その真ん中の火',o_yakeya='焼け残って一本だけ立つ煙突',o_ori='高い横木に吊られた三つの檻と、舞う鴉')
MORE.update(o_ookane=['舌の欠け金','弟子の槌','鐘師の割り符'],o_fueishi=['風聞きの耳当て','水番の笛','平石の下の銭'],o_tsuka=['頭領の下げ緒','石棺の釘','供えの椀'],o_sabaki=['裁きの石札','負けた者の指輪','輪番の銭'],o_yakeya=['煤けた鍋','寝台の下の壺','隣の家の鍵'],o_ori=['檻の鍵束','吊り番の賃','水盗みの柄杓'])
@scene('o_ookane',O,'王が鳴らさせた最後の鐘。鳴った夜に吊り手が切れ、下で待つ弟子七人へ伏せた。割れ目の奥で、まだ誰かが内側を叩いている','割れ目から中へ入る・肩へ登る','鐘の頂、吊り輪の脇',15,(0,.18),back=0)
def _(S):
    S.shelf(7); S.add('ookane',0,0,0,1.,keep=1,flat=.8,j=.06); S.litter(['slab_a','rubble_small','boulder_e','log_a'],0,-5,4,6); S.row(['kizuchi','nomi','kutsu','bones','kizuchi','kutsu'],-3.4,5.4,3.4,5.8,7,skip=0,js=.3); S.add('crane_frame',-7,-3.6,.5,1.6); S.add('rope_tangle',-4.6,-1.6); S.add('lantern_post',4.8,3.4,-.4,keep=1); S.light(4.8,3.4,2.9,9)
    S.foe('ringer',1.6,6.8,3.0,role='割れ目へ耳を当てる'); S.job('dig',-4.4,3.4,1.2,role='縁の下を掘る'); S.job('sit',5.8,1.4,-1.2,role='叩く音を数える')
    S.item_on('ookane',0,260,'弟子の槌の頭','内側から叩いた方の槌。柄は、もう無い。'); S.item(0,1.2,160,'鐘の内の書き付け','「外は静かだ。皆、助けを呼びに行ったのだろう」')
@scene('o_fueishi',O,'水の来る刻を、風の音で聞き分けた石。水が止まっても音は変わらず、水番は半年、来ない水を告げ続けた','音の合間に忍び寄る・風で昇る','いちばん高い石の裏',15,(0,.24),'up',back=0)
def _(S):
    S.shelf(6.5); S.add('fue_ishi',0,0,0,1.,keep=1,flat=.8,j=.06); S.updraft(-5.4,4.4,3,26); S.life('flag',5.6,1.6,y=4.6,w=.8,h=2.2,c=[.5,.45,.3]); S.add('mooring_post',5.6,1.6,0,2.4); S.row('v_gutter_2',3,5,6,11,4,.5,1.,skip=0,js=.05); S.litter(['wan','tsue','bones','flower_dry'],0,3.4,2,5)
    S.foe('monk',.2,3.6,3.14,role='来ない水を聞く'); S.job('sit',3.6,3.4,-2.2,role='告げを待つ'); S.job('watch',-2.6,7.4,0,who='spear',role='音を乱す者を斬る') if S.yes(.6) else None
    S.item(0,-3.4,210,'風の聞き書き','毎日、同じ字。「今日」')
@scene('o_tsuka',O,'段を初めて積んだ頭領の塚。入口の石は外へ倒れている。押したのは、中からだった','狭い石の道へ入る','石室の棺の脇',16,(0,.16),back=0)
def _(S):
    S.shelf(8.5); S.add('tsuka',0,0,0,1.,keep=1,flat=.8,j=.04); S.add('slab_a',.6,8.6,.3,1.5); S.row(['stone_carry','grave_ringstone','stone_carry'],-4.6,8.4,-6.4,11,3,.2,1.1,skip=0); S.row('candles',-1.4,8,1.6,8.2,2,skip=0); S.light(0,7.6,.9,8); S.add('stub',-8.6,2,.2,.8); S.add('stub',8.4,3,.2,.6); S.litter(['flower_dry','wan_shiro','bones'],0,9.6,2.4,5)
    S.need(S.foe('mourner' if S.yes(.5) else 'gutterbeast',3.2,10.6,2.8,role='塚の口で待つ'),'塚の番が立てない'); S.job('dig',-6.8,-6.6,.8,role='裏から掘る'); S.job('watch',-3,10.6,0,who='spear',role='塚の番')
    S.item(0,.2,320,'頭領の物差し','段の高さは、頭領の膝の高さだった。')
@scene('o_sabaki',O,'段の争いを一人ずつの勝ち負けで裁いた輪。負けた段の水が止まる。勝った者が、いまも次の相手を待つ','囲まれた輪で一対一','輪の真ん中の平石',14,(0,.14),back=0)
def _(S):
    S.shelf(8); S.add('ishi_wa',0,0,0,1.,keep=1,flat=.7,j=.08); S.add('firepan',4,3.4); S.life('fire',4,3.4,y=1.7,s=.5); S.light(4,3.4,2,10); S.life('smoke',4,3.4,y=1.8,s=.7,h=16); S.row(['tally_post']*3,-8,5,-9.4,1,5,.3,skip=0); S.litter(['bones','shield_broken','helm_spear','helmet'],2,-2,3,5)
    S.need(S.foe('headsman' if S.yes(.35) else 'knight',-1.2,2.6,0,y=S.h(-1.2,2.6)+.05,role='次の相手を待つ'),'相手が立てない'); S.job('sit',7.8,4.6,-2.,role='負けた段の者'); S.job('sit',8.6,2.8,-1.8,role='負けた段の者') if S.yes(.5) else None
    S.item_on('ishi_wa',2,340,'裁きの石札','表に勝ち、裏に負け。どちらの面も磨り減っている。')
@scene('o_yakeya',O,'水を分けなかった家を、隣の三軒が焼いた。煙突だけは、雨水を溜めるのに使えるので残した','焼け跡を漁る者を襲う・煙突へ登る','煙突の口の中',13,(0,.22))
def _(S):
    S.shelf(6); S.add('yake_ato',0,0,0,1.,keep=1,flat=.8,j=.06); S.life('smoke',-1,.4,s=.8,h=16); S.litter(['cloth_burnt','chair_broken','oke_broken','wan','shoe_one'],.6,4.8,2.8,6); S.row(['oke_te','tarai','oke_broken'],-4.8,-3.2,-5.2,1,3,.2,skip=0)
    S.job('loot',1.2,1.4,2.6,role='焼け跡を漁る'); S.job('water',0,0,path=[(-6.4,5.4,.4),(-4.6,-1.4,2.)],role='煙突の水を汲む'); S.job('watch',3.4,6,0,who='elite',r=2.4,role='隣の家の主') if S.yes(.4) else S.foe('hound',4.6,2,0,role='焼け跡を嗅ぐ',path=[(5.4,3),(2,6.8),(-4,6),(-6,-3),(3,-5.6)])
    S.item_on('yake_ato',0,230,'煙突の水甕','いっぱいに溜まっている。誰も飲まなかった。')
@scene('o_ori',O,'水を盗んだ者を、下の段から見える高さに吊った。三日目からは、見張りの方が先に渇いた','吊り番に気づかれず登る','横木の上の鍵束',12,(0,.26),'down')
def _(S):
    S.shelf(5.4); S.add('ori_bashira',0,0,0,1.,keep=1,flat=.8,j=.06); S.life('crow',0,0,y=7,n=6,fly=1,R=8,up=11); S.litter(['bones','bones','rope_tangle','wan','oke_broken'],0,2,3,6); S.add('stall_c',-5.4,-2.6,.6); S.add('barrels',5.2,-2.4)
    S.job('watch',2.6,4.2,0,who='spear',r=2.4,role='吊り番'); S.job('sit',-4.4,1.6,1.4,role='渇いた吊り番'); S.foe('cagebird',.6,3.,.4,role='檻から落ちた者') if S.yes(.55) else S.job('loot',-1,1.6,.6,role='落ちた檻を漁る')
    S.item_on('ori_bashira',0,250,'檻の鍵束','三つとも、どの檻にも合わない。',dx=.5)
import yama_kyo; yama_kyo.kyo()
