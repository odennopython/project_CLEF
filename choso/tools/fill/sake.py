"""大裂け目の場面。崖に吊るして暮らし、落とし、引き上げた者たちの跡。居る者は全て敵。
高さが相手：上から落とす者・吊られた物・縁で戦う・飛び降りる・綱を切る"""
from fill import Fail
import yama_kyo as Y, math
from yama_kyo import scene, fixjob, fire, pole, grp, land, above, spill
PI=math.pi; Y.kyo()
@scene('吊られた舟', r=13, slope=(0,34), h=(-40,140), steep=(.08,1), weight=1.2,
       lure='櫓から宙に吊られた舟の影', story='引き上げの途中で、上の者がいなくなった。舟の者は、まだ吊り綱に声を掛けている', do='櫓の下で戦う', gain='舟から落ちた荷')
def tsuri(S):
    S.face(S.down); S.shelf(6); S.put('gantry',0,-1.4,a=0,s=.72,must=1,tol=3); S.put('boat',0,2.2,a=PI/2+S.R(-.2,.2),y=2.9,rz=.35,rx=.1); S.life('flag',0,2.2,y=5.6,w=1.8,h=.8,c=[.44,.38,.30]); S.put('rope_coil',2.8,-1.2); S.put('rope_tangle',-2.4,3.4); S.put('oar_broken',1.4,4.2); S.put('barrels',-3.4,-1.8); S.put('capstan',3.6,-3.4,a=.6)
    grp(S,S.turn(['漁る者たち','見張り','漁る者たち']),.6,3.6,PI); S.foe(S.turn(['ama','diver']),-2.8,1,role='舟を見上げて動かない')
    S.gift(1.8,4.8,[('舟の者の声の数','呼び声が柱に刻まれている。四百を越えて、刻みが浅くなる'),('巻き方の札','「止めるな。止めたら、重さを思い出す」')],('舟の落とし荷','櫓番の銭','吊り賃'),250)
@scene('崖に刺さった錨', r=13, slope=(0,38), h=(-45,150), steep=(.06,1), weight=1.1,
       lure='崖から突き出た、家ほどの錨', story='沈む船が最後に投げた錨が、海ではなく崖を掴んだ。船は助かり、崖の家が落ちた', do='錨の下をくぐって戦う', gain='錨の爪に掛かった物')
def ikari(S):
    S.face(S.down); S.shelf(6); S.put('giant_anchor',0,-1.2,a=S.R(-.3,.3),s=S.R(.66,.85),rx=S.R(-.15,.05),rz=S.R(-.25,.25),must=1,tol=3); S.put('chain_line',.8,3.2,a=.2); S.put('chain_line',1.8,7,a=.35); S.put('chain_post',-3.6,1.8,a=PI); S.put('rubble_small',2.8,.6); S.put('door_leaf',3.4,2.6,a=.8,rx=1.5,y=.1); S.put('chair_broken',-2.2,3.4); S.put('coral_b',4.6,-2.6,s=.5); S.life('gull',0,-1,n=5,fly=1,R=9,up=12)
    S.foe(S.turn(['ama','handcrawler','ama']),-1.8,2.2,role='錨の爪の下に潜む'); S.foe(S.turn(['axe','spear']),2.2,4,a=PI,role='鎖を断とうとする者'); grp(S,'割る者たち',.4,2.6,PI,n=2)
    S.gift(-.8,-3.2,[('家の割れ札','「錨の内、三軒」。三軒とも、もう無い'),('船の礼状','「おかげで皆、生きています」。宛先の家は、錨の下')],('錨の爪の銀','落ちた家の銭','船からの礼金'),270)
@scene('巻き上げ場', r=15, slope=(0,24), h=(-45,130), steep=(.05,1),
       lure='縁に立つ巻き上げ櫓と灯', story='下の者を上げるか、上の者が降りるか。綱は一本で、どちらも手を離さなかった', do='回す者の背後から', gain='巻き上げ賃の箱')
def makiage(S):
    S.face(S.down); S.shelf(7); S.put('shaft_head',0,2,a=0,s=1.25,must=1,tol=1.6); S.put('rope_reel',-3.6,-.8,a=.5); S.put('capstan',2.6,-2.2,a=.3); S.put('crates',-2.6,-3.6); S.put('lantern_post',3.8,1.6,a=-.5,must=1); S.light(3.8,1.6,3,r=12); S.put('kago',.8,-1.2); S.put('uo_kago',1.6,-.6); S.put('tally_desk',-4.6,1.8,a=PI/2)
    S.foe(S.turn(['axe','elite']),1.4,-3,a=0,role='巻き上げ棒を押し続ける'); S.foe('spear',-1.8,.8,a=0,role='縁から下を覗いている。背が空いている'); S.foe(S.turn(['kani','iciclebat','hound']),3.8,-1.6,role='綱を伝って上がって来た物'); S.put('bones',.4,4.6)
    S.gift(-3.2,3,[('重さの帳','「上がりの荷、下りより人ひとり分だけ重い」'),('綱の継ぎ目','継いだ所の内側に、別の髪が編み込まれている')],('巻き上げ賃','櫓の銭箱','荷主の銀'),240)
@scene('鳥糞採りの棚', r=12, slope=(28,60), h=(-30,150),
       lure='崖の棚を白くした鳥の群れ', story='畑に撒く白い土を採りに、子の軽さを使った。綱が短くなるたび、子は遠くへ下ろされた', do='棚から棚へ登り、上の者を斬る', gain='採り残しの袋')
def torifun(S):
    S.face(S.down); S.shelf(4.4); S.life('gull',0,-1,n=9,fly=1,R=11,up=8); S.put('ladder_lean',-1.4,-2.6,a=0,must=1,tol=2); S.put('sack_stack',1.6,-1.2,a=.3); S.put('sack_salt_open',.4,-1.8); S.put('kago',-.4,.2); S.put('basket',.6,.9); S.put('shovel',-1.8,-.4,a=.8); S.put('rope_coil',2.4,.4); S.put('kutsu_small',.9,1.8); q=above(S,7,20)
    S.foe(S.turn(['cormorant','bonegull','cormorant']),-2.4,1,role='棚の縁から降りる'); S.foe('resident',.8,-.4,a=PI,role='袋の口を結ぶ',job=dict(k='net',at=[0,0,0,1.42])); fixjob(S)
    if q: u,v,dh=q; S.foe('spear',u,v,a=0,role='棚の上から石を落とす',perch=1); S.item('echo','採り残しの袋',u+1,v+.5,390); S.put('sack_stack',u+1.4,v,s=.9); S.life('flag',u-1,v,y=2.8,w=1.6,h=.8,c=[.62,.60,.52])
    S.gift(1.8,1.6,[('子の背丈の綱','端に小さな帯。帯は切られず、ほどかれている'),('棚の割り当て','「上は大人、下は軽い者」')],('白い土の代','子の駄賃','袋の底の銭'),240)
@scene('縁の灯台守', r=13, slope=(0,20), h=(-20,150), steep=(.08,1), relief=(14,300), weight=1.1,
       lure='縁で燃える火の皿', story='向こう岸にも同じ火があった。消えた夜から、守り手は火を大きくし続けている', do='射手の火矢をかわして縁へ寄る', gain='油の下の隠し銭')
def todai(S):
    S.face(S.down); S.shelf(5.5); S.put('firepan',0,2,s=1.7,must=1); S.life('fire',0,2,y=2.8,s=1.4); S.life('smoke',0,2,y=3.4,h=22,s=1.3); S.light(0,2,3.6,r=16); S.put('oil_jar',1.8,.6); S.put('oil_jar',2.3,1.1); S.put('barrels',-2.8,-.4); S.put('woodpile',2.8,-1.6); S.put('stool_pair',-1.2,-.6); S.put('rubble_wall',-3.6,2.4,a=PI/2)
    S.foe('archer',1.2,3,a=0,role='火の番。向こう岸だけを見ている'); S.foe(S.turn(['elite','spear','knight']),-1.4,-2.4,a=PI,role='道の側を守る'); S.foe(S.turn(['monk','axe']),2.6,-3.4,role='薪を運ぶ')
    S.gift(-2.2,-2,[('火の合図','「一つは無事。二つは来るな。三つは」。三つ目は墨で潰してある'),('向こう岸の遠眼鏡','硝子に、こちらを見る目の跡')],('油代の銭','灯台守の給金','火の皿の下の銀'),250)
@scene('枝珊瑚の庭', r=14, slope=(0,24), h=(-48,40), weight=1.2,
       lure='人の背の三倍の、白い枝珊瑚', story='裂け目の底がまだ海だった頃の庭。枯れた枝の間で、海の者だけが庭の続きをしている', do='枝の間で囲まれないように戦う', gain='枝の根の沈み物')
def sango(S):
    S.face(S.next); [S.put('coral_a',u,v,a=S.R(0,6),s=S.R(1.05,1.4),must=k<1,tol=1.6) for k,(u,v) in enumerate([(-3.8,-.6),(3.4,1.8),(.4,6)])]; [S.put('coral_b',u,v,a=S.R(0,6),s=S.R(.5,.85)) for u,v in((-1.4,3.4),(5.2,-2.4),(-6,3.2))]; S.put('anchor_small',.8,.6); S.put('bones',1.4,3); S.put('shell_rock_low',-2,-3.4); S.light(.4,3.6,1.2,r=11,c=(.35,.80,.95))
    grp(S,'地方の者',.6,1,0); S.foe(S.turn(['belljelly','kani','ama']),-1.2,-1.4,role='枝の間を漂う'); S.life('drip',-3.8,-.6,y=4)
    S.gift(.6,4.2,[('海の庭の札','「水を絶やさぬこと」。庭師の字は、水の中でも滲まない墨'),('枝の年輪','同じ年で、すべての枝が止まっている')],('沈み物の銀','珊瑚の根の輪','庭師の銭'),260)
@scene('投げ落とされた葬列', r=15, slope=(0,24), h=(-48,90), steep=(.08,1), weight=1.1,
       lure='崖の下で割れた棺の山と、上を回る鳥', story='道が落ちて、墓へ行けなくなった。担ぎ手は棺を落とし、葬ったことにした', do='割れた棺から起きる者と、崖の上の担ぎ手', gain='棺の底の副葬品')
def soretsu(S):
    S.face(S.up); S.shelf(6)
    for k in range(6): u,v=S.R(-3.4,3.4),S.R(-1.4,3.6); S.put(['coffin','coffin_lid_broken','coffin_open','coffin','coffin_lid','coffin_open'][k],u,v,a=S.R(0,6),rz=S.R(-.45,.45),rx=S.R(-.2,.2),must=k==0)
    S.put('bones',.2,.4); S.put('bones',-1.8,2.6,s=.8); S.put('prayer_strips',3.4,-1.4); S.put('banner',-3.8,-2,rz=.4,must=0); S.life('crow',0,1,n=7,fly=1,R=9,up=13); q=above(S,7,20)
    [S.foe(S.turn(['icehusk','mourner','sumi','handcrawler']),u,v,role='割れた棺のそばで起きる') for u,v in((1.6,-1.8),(-2.4,-.6))]; S.foe(S.turn(['mourner','headsman']),0,-4.2,a=0,role='下で数を合わせている')
    if q: u,v,dh=q; S.foe('axe',u,v,a=PI,role='棚の上から石を投げる',perch=1); S.put('coffin_trestle',u+1.4,v); S.put('bier',u-1.5,v+.4); S.item('echo','下ろされなかった棺の供え',u+.8,v+1.2,400); S.put('candles',u,v+1.2)
    S.gift(.6,-2.6,[('担ぎ手の口裏','「崩れた、と言え。落とした、と言うな」'),('送り状','届け先の墓の番号。その墓は、まだ掘られていない')],('副葬の銀','棺の底の銭','送り賃の残り'),250)
@scene('船腹の長屋', r=16, slope=(0,24), h=(-48,120), weight=1.1,
       lure='立て掛けられた船の横腹と、板の隙間の煙', story='落ちて来た船を、落ちて来た順に家にした。大きい船に当たった家は、皆に憎まれた', do='肋の間を抜けて一軒ずつ', gain='家主の隠し銭')
def nagaya(S):
    S.face(S.down); S.shelf(7); S.put('hull_side',0,-2,a=S.R(-.15,.15),s=S.R(.9,1.05),rx=S.R(-.18,-.05),must=1,tol=2.6); fire(S,-1.6,.6,h=17); S.put('clothesline',3.4,2.4,a=.3); S.put('bed_plank',1.8,-.4); S.put('tub',.4,2.6); S.put('hearth_pot',-.6,.2); S.put('rope_rack',-4.4,1.2,a=PI/2); S.put('stool_pair',-2.4,2.4); S.put('fence_drift',2.4,4.6,a=S.R(-.2,.2)); S.put('tarai',4.2,.4)
    grp(S,S.turn(['見張り','眠る群れ','見張り']),-1.6,.6,PI,n=4); S.foe(S.turn(['laundress','ama']),3,1.2,a=PI,role='干し物の陰で手を動かし続ける')
    S.gift(1.2,-3.6,[('家割りの図','船の大きさ順に名が並ぶ。一番上の名だけ、紙ごと切り抜かれている'),('梁の落書き','「つぎの船が、来ますように」')],('家主の銭','梁の上の袋','床板の下の銀'),260)
@scene('鎖の橋の番', r=15, slope=(0,22), h=(-45,150), steep=(.04,1), road=(3,80),
       lure='大鎖を巻いた柱が二本と、通せんぼの灯', story='橋は落ちた。番だけが残り、渡れない者から渡り賃を取っている', do='柱を挟んで一人の強い者と戦う', gain='渡り賃の壺')
def kusari(S):
    S.face(S.road); S.shelf(6); S.put('chain_post',-2.6,2.6,a=0,must=1); S.put('chain_post',2.6,2.6,a=PI); S.put('toll_bar',0,3.6,a=S.R(-.1,.1)); S.put('lantern_post',3.8,1,a=.4,must=1); S.light(3.8,1,3,r=11); S.put('tally_post',-3.8,.6); S.put('jar_tall',-1.8,-.6); S.put('chain_line',.6,-2.8,a=1.2); S.put('bones',1.8,-3.2,s=.8); S.put('pack',-.8,5.4)
    grp(S,'一人の強い者',0,0,PI/2); S.foe(S.turn(['spear','netter','axe']),-3.4,-2.2,a=0,role='柱の陰で賃を数える')
    S.gift(-1.2,-1.4,[('渡り賃の定め','「帰りは倍」。帰った者の欄は、一つも埋まっていない'),('橋の杭','縄ではなく、内側から鋸で切られている')],('渡り賃の壺','番の取り分','鎖の輪の銀'),260)
@scene('杭の上の物見', r=12, slope=(0,22), h=(-48,140), weight=1.,
       lure='杭の上の番小屋', story='水が来るのを見張る小屋。水は来ず、見張りは、来ないことを見張り続けている', do='杭の下から登るか、射手を誘い下ろすか', gain='小屋の見張り箱')
def monomi(S):
    S.face(S.next); S.put('stilt_hut',0,0,a=S.R(-.2,.2),s=1.15,must=1,tol=1.8); S.put('ladder_fallen',2.8,2.4,a=.7); S.put('height_post',-2.6,2,s=1.4); S.put('net_heap',2.6,-2); S.put('bucket_over',-1.8,3.2); S.put('barrels',-3,-1.6); S.life('smoke',.4,0,y=4.4,h=12,s=.7); S.light(0,1.8,2.4,r=10)
    S.foe('archer',0,.2,a=0,role='小屋の床から射る',y=2.15); S.foe(S.turn(['spear','axe']),1.8,3.6,a=0,role='杭の下の見張り'); S.foe(S.turn(['kani','hound','nagare']),-3.2,3.4,role='杭の間から出る')
    S.gift(.6,-2.8,[('見張りの帳','「来ず」が二千行。最後の行だけ「来た」'),('水位の杭','いちばん上の印は、小屋の床より高い')],('見張り箱の銭','物見の給金','床下の銀'),230)
@scene('顎の骨の門', r=15, slope=(0,18), h=(-48,130), road=(3,70), weight=1.,
       lure='道をまたぐ二本の顎の骨', story='門をくぐれば海へ帰れると言われた。くぐった者は門の両側に並び、次の者を手招きする', do='門の両脇の列に気づいて、先に片側を斬る', gain='門の根の賽銭')
def ago(S):
    S.face(S.road); S.put('whale_jaw_gate',0,0,a=0,s=S.R(1.,1.2),must=1,tol=2); S.put('candles',-2.6,.8); S.put('candles',2.6,.8); S.put('offering_grave',-3.4,1.6); S.put('bones',3.4,2); S.put('prayer_strips',3.2,-1.2,a=.5); S.light(-2.6,.8,.8,r=8); S.light(2.6,.8,.8,r=8); S.put('whale_vert',-1.6,4.8,s=.9); S.put('whale_vert',1.4,6.4)
    grp(S,'列',0,-2,0,n=3); [S.foe(S.turn(['mourner','ama','monk']),u,v,a=a,role='門の脇で手招きする') for u,v,a in((-3,-1.6,PI/2),(3,-1.9,-PI/2))]
    S.gift(-2.2,2.6,[('門の内の字','内側にだけ「出口」'),('手招きの癖','並んだ者の手は皆、右。左手は、隣の者の袖を掴んでいる')],('門の賽銭','骨の割れ目の銀','くぐり賃'),240)
@scene('切れた荷揚げ綱', r=15, slope=(0,26), h=(-46,130), steep=(.08,1), weight=1.,
       lure='崖下に散った荷と、松明の煙', story='綱が切れたのは荷の重さではない。上で、誰かが夕飯に呼ばれた', do='荷を漁る者の見張りから先に', gain='割れなかった一箱')
def niage(S):
    S.face(S.up); S.shelf(6); S.put('crates',0,1.6,a=.4,rz=.2,must=1); spill(S,['crate_smashed','jar_broken','crate_trays','barrel_burst','sack_salt_torn','crate_open'],6,-1,2.6,2,-6); S.put('rope_tangle',1.2,2.4); S.put('rope_coil_2',2.4,.4); S.put('oke_broken',-2.4,.6); S.put('torch',2.8,-1.8); S.light(2.8,-1.8,2.2,r=11); S.life('smoke',2.8,-1.8,y=2.2,h=12); S.life('gull',0,0,n=4,fly=1,R=8,up=12)
    grp(S,'漁る者たち',-.2,-.8,PI); S.foe(S.turn(['kani','hound']),-3.4,-2.6,role='こぼれた物を食べに来た')
    S.gift(1.8,-3,[('荷の控え','「割れ物、一。人の作った物に非ず」'),('綱の端','切り口は平ら。刃物の跡')],('割れなかった一箱','荷揚げの賃','控えの銀'),240)
# 良い武具は、頂・賭けの崖・強い者の足もとに（docs/30）
ARM={'狼煙の継ぎ所':['saigonoikari','ryuukotsu','umibotoke'],'崖に刺さった錨':['soukotsu','saigonoikari','ryuujin'],'鎖の橋の番':['umibotoke','ryuukotsu','kujiraono','shiome'],'吊られた舟':['ookaeshi','mizusaki','kujirabashira'],'鳥糞採りの棚':['fukai_iki','omori','hitotsume'],'縁の灯台守':['kujirahige','geiko','umi_no_shita_no_hi'],'枝珊瑚の庭':['sangosou','umigokoro','sangokuchi','hikari_mushi'],'投げ落とされた葬列':['nagori','futatsu_no_kokoro'],'船腹の長屋':['nokogiri','kujika'],'杭の上の物見':['kumoito','umi_no_mimi'],'顎の骨の門':['kujirauta','ookina_kuchi','abara'],'切れた荷揚げ綱':['ebira','kanibasami'],'頂の巣':['wadatsumi','kagami_no_kakera'],'登り切れなかった者':['amayari','mitsumata'],'風穴の番':['kurage','hiren'],'石落としの台':['ikarihoshi','funazuna'],'巻き上げ場':['uotachi','tomoshibi'],'断崖の書庫':['sumi_no_te','yami_ni_saku']}
