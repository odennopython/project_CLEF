"""白塩の原の場面。海が引いて残った塩の野で、塩を煮て売り、舟を継ぎ、鯨を待った人たちが、海が戻らないと知った後に何をしたか。居る者は全て敵。
潮の満ちる所（deep=1）が三分の一、乾いた岸と丘が三分の一、崖が三分の一"""
from fill import scene
from ashi import fire,scatter,track
import math
PI=math.pi
F_=dict(deep=1,slope=(0,9),h=(.35,9))      # 潮の満ちる平ら
def flat(S,d=1.1): S.need(S.depth(0,0)<d,'深すぎる')
# ───────── 潮の満ちる平ら ─────────
@scene('塩に固まった列', r=16, lure='白い野に、一列に並んだ人影と橇', story='塩を運ぶ列が、潮の前に一人ずつ立ち止まり、そのまま塩になった。一人だけ、固まったふりをしている', do='動かない列から、足もとの塩が割れている一人を見つける', gain='橇の上の塩代', **F_)
def retsu(S):
    flat(S); S.face(S.next); n=7; live=1+S.i%5; M=['saltman_a','saltman_b','saltman_a','saltman_c']
    for k in range(n):
        u,v=S.R(-.5,.5),-9+k*3
        if k==live: S.foe(S.turn(['saltstatue','saltstatue','spear']),u,v,a=0,role='列の一人。背を向けると、割れる音がする'); S.put('salt_crust',u+.3,v-.6)
        else: S.put(M[(k+S.i)%4],u,v,a=S.R(-.2,.2),s=S.R(1,1.15)); 
        if k%2: S.put('sledge',u+1.8,v-.8,a=S.R(-.15,.15)); S.put('sack_stack',u+1.8,v-.8,y=.14,s=.7)
    S.put('salt_pillar',-3.4,-4,s=1.05,must=1); S.put('salt_pillar',3.8,5.5,s=.8); S.put('salt_line',0,-3); S.put('rope_line',1.8,2); S.put('shoe_one',.6,11.4); S.foe(S.turn(['saltcrab','funamushi','bonegull']),-3,3,role='固まった者の背で塩を舐める'); S.life('gull',0,4,n=5,fly=1,R=10,up=11)
    S.gift(2.2,8.6,[('列の先頭の帳面','「一人止まるごとに、荷が軽くなる」'),('塩の涙','頬の形のまま剥がれた塩。内側に指の跡'),('橇の引き縄','端が切られている。前の者の刃で')],('橇の塩代','先頭の者の胴巻き','運び手の日当'),230)
@scene('誰も起こしに来ない塩田', r=17, lure='塩田の脇に立つ高い汲み櫓と、格子の畦の白い山', story='塩田の家は、海が引いた後も水口を開け閉めしている。入る水は無い', do='畦の細い道で戦うか、柔らかい池に落として動きを鈍らせるか', gain='塩の山に埋めた瓶', **F_)
def enden(S):
    flat(S,.8); S.face(S.sea)
    for i in range(4):
        for k in range(3):
            S.put('pan_dike',-4.2+k*4.1,-6.4+i*4.2,a=S.R(-.04,.04),tol=1)
            if k<2 or i<3: S.put('pan_dike',-6.3+k*4.1,-4.3+i*4.2,a=PI/2+S.R(-.04,.04),tol=1) if i<3 else None
    S.ground('flat',-11.5,0,5.4,0,4); S.put('shio_yagura',-11.5,0,a=0,tol=1.5); S.put('pan_gate',-2.2,-2.2); S.put('pan_gate',2,2); S.put('salt_cones',-4.2,-4.2,s=1.5,must=1); S.put('salt_cones',0,-.2,a=.5,s=1.8); S.put('salt_rakes',1.4,-4); S.put('salt_rakes',-4,.4); S.put('brine_yoke',4,-3.6); S.put('lantern_post',6.6,-6.2,must=1); S.light(6.6,-6.2,3,r=10); S.put('sluice_board',6.4,.4,a=PI/2); S.put('stool_pair',6.8,-4.4)
    S.foe('axe',-3.4,-1.2,a=.4,role='塩を掻き集める手'); S.foe('spear',3.6,-1.4,a=PI,role='水口を見張り、開いた者を咎める'); S.foe(S.turn(['saltcrab','tiderider','saltcrab']),.6,4,role='塩の山の下に潜む')
    S.gift(.9,.9,[('水口の当番表','当番の名が一人になり、その名が一年続く'),('掻き手の謡','「掻けば掻くほど、海が遠い」')],('塩に埋めた瓶の銭','塩田の上がり','熊手の柄の銀'),240)
@scene('石干見に残された物', r=15, lure='弧を描く石垣の中の水と、集まる鳥', story='潮が引くと魚が残る囲い。いまは人の方が残される', do='囲いの口を背にして戦う。潮が来れば敵の側が速い', gain='囲いの底の沈み物', **F_)
def ishihimi(S):
    S.need(.1<S.depth(0,0)<1.); S.face(S.sea)
    for k in range(9): a=-1.8+k*.45; S.put('weir_arc',math.sin(a)*6.6,math.cos(a)*6.6,a=a,s=S.R(1,1.15),tol=1.5,must=k==4)
    S.put('beacon_mark',5.8,-3.6,s=1.05); S.put('boat_ribs',-1.4,1.2,a=S.R(0,6),s=1.2); S.put('creels',2.2,2.4); S.put('net_heap',-3.4,3); S.put('shell_heap',1.6,-1.4); S.put('shell_rock',-5.4,-2.6,s=1.3); S.put('fish_rack',4.8,-5.2); S.put('stilts',-4.6,-3.8)
    S.life('gull',0,2,n=8,fly=1,R=9,up=10); S.life('crab',1,1,n=6,r=3); S.foe(S.turn(['holeseal','sandfin','tiderider']),.8,3.2,role='囲いに残された大物。浅い所では身をよじるだけ'); S.foe(S.turn(['netter','netter','cormorant']),-3.8,-1.2,a=.6,role='囲いの番。捕れた物は人でも数える'); S.foe('cormorant',3.6,.6,role='杭で待つ')
    S.gift(-.6,3.6,[('番人の漁獲帳','「鰯 四十。鱸 二。旅の者 一。小さいので放す」'),('囲いの石の名','一つずつに、積んだ家の印')],('底の沈み物','囲いの上がり','流れ着いた胴巻き'),250)
@scene('顎の門と肋の道', r=19, lure='地平に立つ二本の顎の骨と、並ぶ肋', story='鯨を待つ家が、最後に来た一頭の骨で参道を造った。二頭目のために', do='肋の間から次々に出る敵を、骨を盾に受ける', gain='参道の奥の供え', slope=(0,10), h=(.35,16), deep=1)
def agomon(S):
    flat(S,3.6); S.face(S.next); S.put('whale_jaw_gate',0,-6,a=0,s=1.3,must=1,tol=2); 
    for k in range(3): S.put('whale_rib',S.R(-.2,.2),-1.6+k*3.4,a=S.R(-.06,.06),s=1-.08*k,tol=2)
    for k in range(3): S.put('whale_vert',S.R(-.4,.4),-3+k*3.6,a=S.R(-.3,.3)); 
    S.put('whale_skull',0,11.6,a=PI,s=.75,tol=2); S.put('candles',-.8,9); S.put('offering_grave',.9,8.6); S.put('bell_gate',2.6,-6.8); S.light(0,9,1.2,r=10)
    S.foe(S.turn(['bonegull','bonegull','cormorant']),2.6,1.2,role='肋の上から降りる'); S.foe(S.turn(['spear','monk','mourner']),-.6,7.4,a=PI,role='参道の番。鈴を鳴らした者を客と見なさない'); S.foe(S.turn(['sandfin','saltcrab','holeseal']),-2.8,3.8,role='骨の間の砂の下')
    S.gift(0,10.2,[('待つ家の暦','「来ない」が八百。「まだ」が一つ'),('骨に彫った返事','外の者の字で「もう来た。気づかなかったのか」'),('鯨歌の節','息の長さが、人の胸では足りない')],('参道の供え','鯨待ちの銭','肋に挟まれた銀'),290)
@scene('船腹の抜け道', r=18, lure='横たわる船腹。肋の向こうに灯が透ける', story='外板を薪に売った船。残った骨組みの中で、売った者たちが風を避けている', do='二枚の船腹の間を抜けるか、上へ登って越えるか', gain='船倉だった所の箱', slope=(0,9), h=(.35,14), deep=1)
def senpuku(S):
    flat(S,3.6); S.face(S.next); S.put('hull_side',-3.2,0,a=PI/2+S.R(-.05,.05),s=1.15,must=1,tol=2); S.put('hull_side',3.4,1.4,a=-PI/2+S.R(-.05,.05),s=1.05,must=1,tol=2); S.put('figurehead',.4,8.4,a=S.R(-.4,.4),s=1.5); S.put('rudder',-.8,-7.2,a=.3); S.put('deck_slab',1,4.8,a=.6)
    S.depth(0,.4)<.4 and S.put('hearth_pot',0,.4); S.life('fire',0,.4,s=.6); S.life('smoke',0,.4,h=13,s=.9); S.light(0,.4,1,r=10); S.put('canvas_heap',-1.4,-2.2); S.put('bed_plank',1.4,-1.6,a=.2); S.put('barrels',1.2,2.6); S.put('crate_open',-1.2,3.4); S.put('plank_stack',-5.8,-1.4); S.put('chopping_block',-5.6,1.4)
    S.foe('axe',-.8,1.4,a=2.6,role='火の前で座る'); S.foe('axe',-5.4,.4,a=PI/2,role='外で船板を割る'); S.foe(S.turn(['archer','spear','netter']),.6,-5.4,a=PI,role='船尾の口を見張る')
    S.gift(-1.6,3.9,[('船板の売り帳','「肋は売れない。家に見えるから」'),('船名の半分','「…帰丸」'),('船倉の床の刻み','荷の数ではなく、寒い夜の数')],('船倉の箱の銭','薪代','船主の隠し銀'),270)
@scene('大錨と鉄剥ぎ', r=16, lure='塩原に突き立つ人の七倍の錨', story='巨船の錨だけが残った。鉄剥ぎたちは、錨が抜けたら海が戻ると信じて削っている', do='錨の腕を登り、上から落ちて斬る', gain='錨の爪の下の鉄銭', slope=(0,12), h=(.35,24), deep=1, weight=.7)
def ooikari(S):
    flat(S,3.6); S.put('giant_anchor',0,0,a=S.R(0,6),s=S.R(.8,1),must=1,tol=2.6); S.face(S.sea); S.put('chain_line',2.6,4,a=.5); S.put('chain_line',4.4,7.4,a=.6); S.put('ladder_lean',-2.4,2.4,a=PI/2,s=1.3); S.put('tools_carp',-3.6,3.6); S.put('grindstone',-5,1.6); S.put('crates',4.8,-2,a=.6); S.put('sledge',4.6,1.6,a=1.4); S.depth(-4.6,-2.6)<.4 and S.put('campfire',-4.6,-2.6); S.life('smoke',-4.6,-2.6,h=12,s=.8); S.put('oke',-3.6,-3.4); S.life('spark',1.6,1.6,y=1)
    S.foe(S.turn(['hammerer','axe','hammerer']),1.8,2.8,a=PI,role='鉄を打ち砕く。槌の音の間は近づける'); S.foe('axe',-2.8,-3.2,a=1,role='火の番で座る'); S.foe(S.turn(['saltcrab','crabhelm','hound']),4,-3.6,role='鉄屑を食べる')
    S.gift(5.4,-3.2,[('鉄剥ぎの賭け帳','「抜けたら海 三人。抜けたら底が抜ける 一人」'),('錨の銘','船の名ではなく、「ここに居ろ」')],('鉄剥ぎの稼ぎ','爪の下の銭','鎖の輪の銀'),270)
@scene('真水の井戸の取り合い', r=15, lure='塩原に一つだけ積まれた丸い井戸', story='二つの家が一つの井戸を朝と夜で分けた。昼の番を決めなかったので、昼に全員死んだ', do='両側の二組を、互いの間合いの外で一組ずつ', gain='井戸の縁の二つの椀', slope=(0,12), h=(.35,40), deep=1)
def mamizu(S):
    flat(S,1); S.face(S.next); S.put('well_sweet',0,0,s=1.5,must=1); S.put('wall_dry',-5.6,0,a=PI/2,s=1.2); S.put('wall_dry_end',-5.4,-3.4,a=PI/2); S.put('wall_dry',5.8,.4,a=PI/2,s=1.2); S.put('wall_dry_end',5.6,3.8,a=PI/2); S.put('brine_yoke',1.6,2.2); S.put('brine_yoke',-1.8,-2); S.put('oke_ware',.9,-1.7); S.put('bones',-2.6,2.8); S.put('bones',2.8,-2.8); S.put('spear',-1.4,2.6,rz=.4); S.put('shield_broken',2.2,1.2); S.put('trough',-4,2.4); S.put('banner',6.6,2.4,a=-.5,s=.9); S.put('banner',-6.6,-1.6,a=.5,s=.9); S.life('flag',6.6,-1.4,w=1,h=4.4); S.life('gull',0,0,n=5,fly=1,R=8,up=10)
    S.foe('spear',-6.8,.8,a=PI/2,role='朝の家。石垣の陰から井戸を見張る'); S.foe('axe',7,-.6,a=-PI/2,role='夜の家。同じく石垣の陰'); S.foe(S.turn(['laundress','archer','spear']),6.8,3,a=-PI/2,role='夜の家の二人目') if S.i%2 else S.foe('hound',-7,-2.4,role='朝の家の犬')
    S.gift(.4,1.9,[('朝の椀と夜の椀','縁の欠けた所が、同じ形'),('水番の板','「昼」の字だけ、誰も書いていない')],('井戸の底の銭','水代','椀の中の銀'),250)
@scene('塩の椅子に座る者', r=14, lure='何もない白の真ん中に、日傘と石の椅子', story='最後に残った塩の主。領地は、日傘の影の大きさになった', do='一騎打ち。立つまで待つか、座っているうちに斬るか', gain='主の証文と蓄え', weight=.8, **F_)
def isu(S):
    flat(S,1); S.face(S.sea); S.put('throne',0,0,a=0,s=1.4,must=1); S.put('parasol',.4,-.8,s=1.6,must=1); S.life('flag',-2.2,-1.6,w=1.2,h=5); S.put('banner',-2.2,-1.6,a=0); S.put('umiuri_mats',2.4,1); S.put('chest' if 0 else 'crate_coffer',1.8,-1.2,a=.3); S.put('tally_desk',-2.6,.8,a=.4)
    for k in range(5): S.put('stone_row',-3+k*1.5,3.6+S.R(-.2,.2),a=PI/2+S.R(-.1,.1))
    S.put('saltman_b',-1.2,4.8,a=PI); S.put('saltman_b',1.4,5,a=PI); S.put('saltman_b',.1,5.8,a=PI,s=.9); S.put('salt_line',0,1.6,s=1.4)
    S.foe(S.turn(['elite','knight','headsman','reedknight']),0,1.3,a=0,role='椅子の前に座る主。五歩まで寄ると立つ'); S.gift(1.8,-2,[('塩の主の証文','「見える限り、わが塩」日付ごとに、見える限りが短くなる'),('平伏した塩の人','額の下だけ、塩が濡れている'),('日傘の柄の刻み','影の長さを測った線。一日も欠けていない')],('主の蓄え','最後の年貢','椅子の下の銀'),380)
@scene('崩れ残った水道橋', r=20, lure='塩原を渡る高い石の迫り', story='山の水を塩田へ引く橋。水が来なくなってから、橋の上が一番安全な道になった', do='迫りを登って上の溝を渡り、射手を落とす', gain='橋の上の番の荷', slope=(0,14), h=(.35,40), deep=1, weight=.8)
def suidobashi(S):
    flat(S,3.6); S.face(S.next+PI/2); 
    for k in range(3): S.put('viaduct_arch',(k-1)*9.6,S.R(-.1,.1),a=0,s=1,tol=2.6,must=k==1,sink=.3 if k!=1 else 0)
    S.put('pier_broken',15.4,.2,a=PI/2,tol=2.5); S.put('rubble_small',12,2.6); S.put('rubble_wall',13.4,-2.4,a=.7); S.put('greyrock_7',-13.6,2); S.put('ladder_lean',2.6,2.4,a=PI,s=1.6); S.depth(.4,4.6)<.4 and S.put('campfire',.4,4.6); S.life('smoke',.4,4.6,h=13,s=.8); S.put('bedroll',-1.4,4.2); S.put('barrels',3.6,4.4); S.put('chain_post',-4.8,3.2,s=.8)
    S.foe_on('viaduct_arch','archer',3,a=PI,role='橋の上の溝から射る。真下は死角'); S.foe('axe',1.4,5.2,a=PI,role='火に当たって座る'); S.foe('spear',-5.6,4.6,a=0,role='橋脚の陰で見張る')
    S.gift_on('viaduct_arch',0,(3,4),lore=[('水番の置き手紙','「上に来たら、水の匂いのする石がある。舐めるな」'),('溝の底の足跡','裸足。山の方から来て、戻っていない')],echo=('橋の番の荷','溝に落ちた銀','水番の給金'),val=320)
@scene('澪標の偽の列', r=20, lure='沖へ続く高い杭と、先の灯', story='安全な道を示す杭を、夜のうちに三本だけ打ち替えた者がいる。遭難した荷を拾って暮らすために', do='杭の苔の向きで古い杭を見分け、罠の輪を避けて背後の拾い屋へ', gain='拾い屋の荷置き場', slope=(0,7), h=(.35,6), deep=1)
def miotsukushi(S):
    flat(S,3.6); S.face(S.sea)
    for k in range(5): S.put('beacon_mark',(-.5,.4,1.6,3.4,5.8)[k],-9+k*4.4,a=S.R(0,6),s=S.R(1,1.2)) 
    S.put('weed_band',-.5,-9); S.put('weed_band',.4,-4.6); S.put('beacon_fallen',-4,4,a=1); S.put('measure_pillar',-4.6,-4.4,s=1.2); S.mech('snare',3.6,4.4,r=1.8,use='打ち替えた杭の足もとの網。敵も捕まる'); S.put('boat',7.8,1.6,a=S.R(0,6),rz=.5,s=1.1); S.put('crates',9,4.4,a=.6); S.put('sack_stack',8.4,6.2); S.put('coffin_sunk',-3.4,8,a=.7); S.put('salt_pillar',9.8,8.2,s=1.1,must=1); S.put('lantern_post',6.4,8.8,wet=1,must=1); S.light(6.4,8.8,3,r=13)
    S.foe('netter',7.4,6.8,a=PI,role='罠の綱を握る拾い屋'); S.foe('axe',9.4,2.8,a=-1,role='拾った荷を数える'); S.foe(S.turn(['sandfin','tiderider','saltcrab']),1.8,6.2,role='偽の杭の間の砂の下')
    S.gift(9.2,7,[('拾い屋の杭','頭に古い苔を貼り付けてある。膠で'),('遭難の記録','「月に三度。多すぎると疑われる」')],('拾い荷の銭','沈んだ荷主の銀','拾い屋の分け前'),260)
@scene('伏せ舟の宿借り', r=14, lure='伏せて並べた舟と、その上の鳥', story='陸に上げた舟を、舟より大きな蟹が殻に選んだ。どれが舟でどれが殻か、縄の結びで分かる', do='縄の掛かっていない舟から距離を取る', gain='本物の舟の下の荷', slope=(0,10), h=(.35,14), deep=1)
def fusebune(S):
    flat(S); S.face(S.sea); n=4+S.i%2; live=S.i%n
    for k in range(n):
        u,v=(k-(n-1)/2)*3.3,S.R(-.8,.8)
        S.put('boat_covered' if k!=live else 'boat',u,v,a=S.R(-.12,.12),s=1.15,must=k==1,**({} if k!=live else dict(rz=PI,y=1.25)))
        if k==live: S.foe('crabhelm',u,v+2.2,a=0,role='舟を殻にして眠る。縄が掛かっていない'); S.put('rope_coil_2',u+1,v-3)
        else: S.put('stakes_row',u+.2,v-3.2,s=.7)
    S.put('oars_lean',-7,-1); S.put('capstan',2,-6,a=.5,s=1.2); S.put('net_rack',-3.4,-6.4,a=.15,s=1.1); S.put('barrels',6.6,-3.6); S.put('smokehut',5.6,-6.8,a=.3,must=1); S.life('smoke',5.6,-6.8,y=3,h=14,s=1); S.life('gull',0,0,n=6,fly=1,R=8,up=9); S.life('crab',0,3,n=8,r=4)
    S.foe('axe',4.2,-5.2,a=PI,role='燻し小屋で魚を並べる'); S.foe(S.turn(['kani','saltcrab','funamushi']),-4.6,3,role='小さい宿借り')
    S.gift((((live+1)%n)-(n-1)/2)*3.3+1.4,2.6,[('舟主の札','「春まで」。春の字に、横線が七本'),('抜け殻','舟の形に育った、薄い殻')],('舟の下の荷','舟主の積み立て','櫂の輪の銭'),240)
@scene('壁の無い家', r=13, lure='塩原に戸口だけが立つ。中に灯', story='風が壁を持って行った後も、家族は戸口から出入りし、壁のあった所を避けて歩く', do='戸口から入ると一人、壁の所を越えると全員が来る', gain='床下の家の蓄え', **F_)
def kabenashi(S):
    flat(S,1); S.face(S.road if S.droad<200 else S.next); S.put('door_frame',0,3.2,a=0,s=1.15,must=1); S.put('doorstep' if 0 else 'slab_a',0,4.3,s=.8); S.put('table_supper',.2,.2); S.put('stool_pair',1.3,.6); S.put('isu_small',-.9,.8); S.put('bed_double',-2.6,-2,a=.05); S.put('cradle',-1.2,-2.4); S.put('hearth_pot',2.6,-1.8); S.life('fire',2.6,-1.8,s=.6); S.life('smoke',2.6,-1.8,h=14,s=1); S.light(.2,.2,1.4,r=9); S.put('height_post',2.9,2.2); S.put('loom_warp',-2.8,.6,a=PI/2); S.put('window_nailed',3.2,.4,a=PI/2); S.put('tansu',.6,-3.2); S.put('clothesline',5.4,-1,a=1.4); S.put('gate_garden',0,7.6)
    for u,v,a in((-3.4,3.2,0),(3.4,3.2,0),(-3.4,-3.4,PI),(3.4,-3.4,PI)): S.put('stub',u,v,a=a,s=.3)
    S.foe('axe',1.2,-.4,a=-1,role='食卓に座る父'); S.foe(S.turn(['laundress','spear','laundress']),2,-2.6,a=.6,role='鍋を見て座る'); S.foe(S.turn(['spear','hound','axe']),-1.8,.9,a=.8,role='窓の外を見張る子の椅子の後ろ')
    S.gift(.8,-3.9,[('家の決まり','「壁を思い出すこと。忘れた者から、外の人になる」'),('食卓の五つ目の椀','使った跡がない。毎日洗ってある')],('床下の蓄え','長持の嫁入り銭','父の賃金'),260)
@scene('干潟の市の店じまい', r=16, lure='色あせた日除けと、高い秤', story='引き潮の間だけ立つ市。客が来なくなり、売り手どうしで互いを売り始めた', do='店の間の狭い所で囲まれないように動く', gain='両替の銭函', slope=(0,8), h=(.35,12), deep=1)
def ichi(S):
    flat(S,1.2); S.face(S.next); S.put('stall_a',-3.4,2,a=PI/2,s=1.15,must=1); S.put('stall_b',3.6,2.6,a=-PI/2); S.put('stall_c',-3.6,-2.2,a=PI/2,s=1.15); S.put('stall_a',3.4,-2.4,a=-PI/2,s=1.1); S.put('market_scale',0,-5,s=1.4,must=1); S.put('parasol',4.8,5.6,s=1.3); S.put('umiuri_mats',0,2.4); S.put('umiuri_mats',.4,-1.2,a=PI/2); S.put('crates',-5.2,4.6); S.put('sack_salt_open',2,-.4); S.put('basket_shell',-1.6,3.6); S.put('fuda_bundle',.6,3.4); S.put('cage_bird',-2,-3.6); S.put('lantern_post',-1.4,6.6); S.light(-1.4,6.6,3,r=10); S.life('cloth',-3.4,2,w=1.2,h=1.2) if 0 else None; S.life('smoke',4,-5,h=13,s=.8); S.put('campfire',4,-5)
    S.foe('axe',-2.2,2.2,a=PI/2,role='店番。売り物を並べる'); S.foe('spear',2,-3.4,a=-.6,role='次の客の目方を量る'); S.foe(S.turn(['netter','headsman','laundress','ama']),.2,-3.8,a=0,role='秤の番')
    S.gift(-4.8,-2.4,[('市の口上','「新しい物しか置きません。今朝まで歩いていました」'),('値札','裏に、値ではなく年が書いてある'),('秤の分銅','子供の靴の片方')],('両替の銭函','店番の売り上げ','場所代'),280)
@scene('塩柱の立ち会い', r=17, lure='円く立つ塩の柱。内側に旗', story='決闘の場。負けた者は柱になり、勝った者は次を待つ', do='柱を盾に回り込む。柱の一本が動く', gain='勝ち残りの賞金', slope=(0,14), h=(.35,40), deep=1)
def hashira(S):
    flat(S,3.6); n=7; live=S.i%n
    for k,(u,v) in enumerate(S.ring(n,7.4,j=.1)):
        if k==live: S.foe('saltstatue',u,v,a=math.atan2(-u,-v),role='柱の列に混じる塩の兵')
        else: S.put('salt_pillar',u,v,a=S.R(0,6),s=S.R(.75,1.25),must=k==(live+1)%n)
    S.life('flag',0,-.4,w=1.2,h=5.4); S.put('banner',0,-.4,s=.95); S.put('sword',1.2,.8,rx=.2); S.put('sword',-1.4,1.4,rx=-.2); S.put('helm_spear',-.8,-1.8); S.put('saltman_c',2.6,-2); S.put('salt_crust',.6,2); S.put('salt_crust',-2,-.6); S.put('shield_broken',2.4,1.6); S.put('stool_pair',-3.8,-3.4)
    S.foe(S.turn(['knight','reedknight','elite','headsman']),.6,.6,role='輪の真ん中で次の相手を見張る'); S.gift(-.4,-2.8,[('立ち会いの作法','「名乗らなくてよい。残った方の名だけ使う」'),('柱の内の剣','塩を透かして、握った手が見える')],('勝ち残りの賞金','負けた者の胴巻き','立ち会いの賭け金'),340)
@scene('潮待ちの筏宿', r=15, lure='杭の上の桟橋と、櫂を立てた筏', story='渡し場の客は、潮が来るまで待つ約束で宿賃を先に払った。潮は三年来ない', do='客のふりの一団を、立ち上がる前に数を減らす', gain='前払いの宿賃', slope=(0,9), h=(.35,10), deep=1)
def ikadayado(S):
    flat(S,3.6); S.face(S.sea); S.put('jetty',0,1,a=0,must=1,tol=2.4); S.put('raft',3.6,3.4,a=.2,s=1.2); S.put('raft',-3.8,4.6,a=-.3,s=1.1); S.put('oars_lean',2.4,-2.6); S.put('ferry_post',-2.6,-4.2,s=1.1); S.put('bell_gate',2,-4.8); S.put('tent',-5,-3,a=.8,must=1); S.put('trunk',-2.8,-1.6); S.put('trunk',3.4,-.8,a=2); S.put('pew',5.4,-2.6,a=-PI/2); S.put('pew',5.6,.4,a=-PI/2); S.put('lantern_post',1.8,-6,a=.3); S.light(1.8,-6,3,r=10)
    S.foe('spear',5.2,-2.4,a=-PI/2,role='腰掛けに座る客'); S.foe('axe',5.4,.6,a=-PI/2,role='腰掛けに座る客の連れ'); S.foe_on('jetty',S.turn(['netter','diver','archer']),a=0,role='桟橋の先で潮を見張る船頭')
    S.gift(-5.6,-4.4,[('宿帳','「何日お泊まりで」の欄が、途中から線だけになる'),('渡し守の謝り状','三年ぶん、日付だけ書き直してある')],('前払いの宿賃','客の荷の銀','船頭の舟代'),260)
# ───────── 乾いた岸・丘 ─────────
@scene('煮塩の竈', r=16, slope=(0,16), h=(1,90), lure='長い鉄鍋から立つ湯気と、煙', story='海水が尽きてから、竈番は涙と汗と、旅人を煮た', do='焚き口側の一人目を静かに斬り、湯気の中で二人目を探す', gain='塩の底の指輪')
def kamado(S):
    S.face(S.next); S.shelf(7); S.put('boil_oven',0,0,a=S.R(-.1,.1),s=1.4,must=1); S.life('steam',-1,0,y=1.6); S.life('steam',1.4,0,y=1.6); S.life('fire',.2,1.8,s=.9); S.life('smoke',2.6,-.6,y=2,h=20,s=1.5); S.light(0,2,1,r=12); S.put('woodpile',-4.6,2.4,a=.4); S.put('woodpile',-5,-.2,a=PI/2); S.put('salt_loaves',4.4,1.8,a=-1); S.put('sack_stack',4.6,-1.4); S.put('sack_salt_open',3.4,-2.8); S.put('salt_cones',-2.4,-3.4,s=1.5); S.put('brine_yoke',-1.4,3.8); S.put('bones',1.2,-3.6); S.put('smokehut',-5.4,-4.4,a=.8,s=1.1); S.put('kutsu',2,3.4)
    S.foe('axe',-.6,3,a=PI,role='焚き口で薪を割る'); S.foe(S.turn(['spear','laundress','axe']),1.6,-2.2,a=0,role='湯気の向こうで鍋を搔く。火に当たって座る'); S.foe(S.turn(['hammerer','elite','spear']),5.6,.4,a=-1.4,role='塩袋の数を数える元締め')
    S.gift(-3.2,-4.4,[('竈番の味見帳','「今日のは、少し甘い。若いのだろう」'),('塩の中の爪','白すぎて、塩と見分けがつかない')],('塩の底の指輪','竈番の賃金','元締めの財布'),270)
@scene('出ない舟の船台', r=16, slope=(0,18), h=(1,60), lure='空を向いた舟の舳先と、組みかけの肋', story='舟大工は、海の無い所で舟を造り続けた。乗る者を先に決めてあったから', do='材木の陰を伝って寄る', gain='船釘の箱')
def sendai(S):
    S.face(S.sea); S.shelf(7); S.put('boat_ribs',0,.6,a=0,s=1.6,must=1); S.put('boat_half',-4.2,3.2,a=.5,s=1.9,must=1); S.put('slipway',3.6,1.4,a=PI,s=1.1); S.put('plank_stack',-3.8,-1.4); S.put('plank_stack_k',4.4,-3.4,a=.3); S.put('tools_carp',1.8,-2); S.put('sawhorse',.2,-3.4); S.put('shavings',.8,-2.6); S.put('mast_fallen',-1.6,-5.2,a=.2,tol=1.6); S.put('rope_coil',2.4,3.8); S.put('kugi_bako',1.4,-2.8); S.put('lantern_post',5.4,-1,a=-.4); S.light(5.4,-1,3,r=10); S.put('grindstone',-1.8,-3)
    S.foe('axe',-.9,.9,a=PI/2,role='舟の板を打つ大工'); S.foe('axe',1.4,-3.4,a=0,role='材木を削る弟子'); S.foe(S.turn(['hound','spear','archer']),-4.8,-3.2,a=.4,role='材木の山の上で見張る')
    S.gift(3.2,-4.4,[('乗る者の名簿','四十一人。舟の座は、いつも四十'),('舟大工の寸法','「膝を抱えれば、もう一人」')],('船釘の箱の銭','舟の前金','大工の手間賃'),260)
@scene('空積みの税の口', r=17, slope=(0,16), h=(1,110), road=(3,45), lure='道に渡した跳ね棒と、石垣の上の旗', story='塩一袋につき一握り。袋が来なくなっても、握る手は残った', do='石垣の切れ目から正面で受けるか、脇の崩れ口から背へ', gain='握り塩の銀')
def zeiguchi(S):
    S.face(S.road); S.shelf(7.5); S.put('toll_bar',0,5,s=1.2,must=1)
    for k in (-2,-1,1,2): S.put('wall_dry' if abs(k)<2 else 'wall_dry_end',k*3.4,4.8+S.R(-.2,.2),a=0 if k>0 else PI,s=1.15)
    S.put('stall_a',-3.4,1.2,a=.4); S.put('tally_desk',2.6,1.4,a=0); S.put('sack_stack',4.6,.6); S.put('sack_stack',4.8,-1); S.put('barricade',5.8,-3.2,a=2); S.put('stub',-5.8,2.4,s=.85); S.life('flag',-5.8,2.4,w=1.2,h=5); fire(S,-.6,-1.8,13,.8); S.put('market_scale',1.4,-3.6,a=PI); S.mech('chime',-1.6,3.4,r=1.4); S.put('coffin',5.4,2.6,a=.4)
    S.foe('spear',1.2,3.4,a=0,role='跳ね棒の番を見張る'); S.foe(S.turn(['archer','spear']),-5,3.4,a=0,role='石垣の陰から射る'); S.foe(S.turn(['axe','elite','knight']),-1,-3,a=0,role='火の前で座る役人')
    S.gift(3.4,.2,[('一握りの見本','役人の手の型。年ごとに大きくなる'),('通した者の印','塩の指紋が、机の裏まで続く')],('握り塩の銀','税の口の銭箱','役人の手文庫'),280)
@scene('帆布の幕営', r=16, slope=(0,18), h=(1,140), lure='帆を張った幕屋と、煙', story='難破した三隻の生き残りが、帆だけ持って上がった。夜ごと風が吹くと、全員が持ち場に就く', do='眠っているうちに一人ずつ。綱の鈴に触れると総員が起きる', gain='船長の箱')
def makuei(S):
    S.face(S.wind+PI); S.shelf(7.5); S.put('tent',-3.6,.6,a=.5,s=1.1,must=1); S.put('tent',3.4,1.2,a=-.6,s=1.1); S.put('canvas_heap',.4,4.4); S.put('mast_fallen',0,-5.4,a=.1,tol=1.8); S.life('flag',0,-3.4,w=1.4,h=6); S.put('stub',0,-3.6,s=.7); fire(S,0,.6,15,1.); S.put('hearth_pot',1,1); S.put('barrels',-1.2,-3.2); S.put('anchor_small',2,-3); S.put('rope_line',0,6,a=PI/2); S.put('bell_small',.4,6); S.mech('chime',0,6,r=1.1); S.put('shell_heap',-1.8,2.6); S.put('bedroll',1.8,2.4); S.put('oars_lean',5.6,-1.6)
    S.foe('axe',-3.2,2,a=1,role='幕屋の口で眠る'); S.foe('spear',3.2,2.6,a=-1,role='幕屋の口で眠る二人目'); S.foe(S.turn(['spear','netter','archer']),.6,-2,a=0,role='旗の下で見張る当直'); S.foe(S.turn(['elite','diver']),-.8,-1.4,a=0,role='火の傍に座る船長') if S.i%2 else None
    S.gift(-1.6,-4.2,[('当直表','「風が鳴ったら、舟があるつもりで動け」'),('三隻の船名','帆の隅に縫ってある。三枚とも、同じ針の癖')],('船長の箱の銭','当直の手当','帆の縫い目の銀'),280)
@scene('網干しの迷い道', r=16, slope=(0,12), h=(.8,30), water=(0,60), lure='立ち並ぶ網の壁と、奥の灯', story='干した網の間に子が入って出てこない。親は、出口を網で塞いで待っている', do='網越しに見える影で敵の位置を読み、曲がり角で先に斬る', gain='迷い道の奥の網小屋の銭')
def meiro(S):
    S.face(S.sea); S.shelf(7)
    for u,v,a in ((-4,-4,0),(0,-4.2,0),(4.2,-1.6,PI/2),(2,-.6,0),(-2.2,-.4,0),(-4.4,1.4,PI/2),(0,2.8,0),(3.6,3.4,0),(-2.4,5.6,0)): S.put('net_wall',u,v,a=a+S.R(-.06,.06),s=S.R(1,1.1))
    S.put('net_rack',4.6,-5.6,a=.3); S.put('lantern_post',.4,5,must=1); S.light(.4,5,3,r=11); S.put('net_half',-.8,4.4); S.put('omocha_kuwa',1.4,.8); S.put('boat_toy',-3.4,.9); S.put('kutsu_small',2.6,1.2); S.mech('snare',-.6,1,r=1.4,use='曲がり角の網'); S.put('float_glass',3,-2.6); S.put('uki',-1.8,-2.4); S.put('smokehut',2.6,7,a=PI,s=1.05,must=1); S.life('smoke',2.6,7,y=3,h=13,s=.9)
    S.foe('netter',1.2,3.8,a=PI,role='網の奥で綱を握る親'); S.foe(S.turn(['spear','axe','laundress']),-3,3.4,a=PI,role='二つ目の角で見張る'); S.foe(S.turn(['hound','holeseal','funamushi']),2.8,-2.4,role='網の裾を潜る')
    S.gift(.8,5.8,[('子の足跡の数え','入る 一。出る 無し。入る 一。入る 一'),('網の目の手形','内側から押された、小さな手の形の弛み')],('網小屋の銭','網代','子の貯めた貝銭'),250)
@scene('消えない合図の火', r=14, slope=(0,24), h=(8,200), lure='丘の上の高い火籠と、三本の煙', story='舟を呼ぶ火。呼んでも来ないので、火番は人を呼ぶことにした。来た者で火を継ぐ', do='火番が鐘を打つ前に登り詰める', gain='火番の溜めた船賃')
def aizu(S):
    S.face(S.sea); S.shelf(6); S.ground('flat',0,0,6,0,4); S.put('signal_fire',0,.6,a=PI,must=1); S.life('fire',0,.6,y=2.9,s=1.5); S.life('smoke',0,.6,y=3.6,h=26,s=1.8); S.light(0,.6,3.8,r=18); S.put('firepan',-3.4,1.8,s=1.2); S.put('firepan',3.4,1.8,s=1.2); S.life('smoke',-3.4,1.8,y=2,h=12,s=.7); S.life('smoke',3.4,1.8,y=2,h=12,s=.7); S.put('woodpile',-3.8,-2,a=.3); S.put('firewood',-1.6,-1.6); S.put('bones',1.8,-2.4); S.put('fence_drift',.2,4.6); S.put('bell_gate',3.8,-1.4); S.mech('chime',3.8,-1.4,r=1.2); S.put('bed_plank',-4.6,.4,a=1.4); S.put('cairn',4.8,3.6,s=.9); S.put('measure_pillar',-5.4,3.2)
    S.foe(S.turn(['axe','ashghoul','axe']),-1.4,-.8,a=.4,role='火に薪をくべ、座る火番'); S.foe('ringer',3.2,-2.4,a=1.4,role='鐘の番。火番が斬られると打つ'); S.foe(S.turn(['spear','archer','hound']),1.2,3.4,a=0,role='丘の縁で海を見張る')
    S.gift(-5,-.8,[('火番の三行','「一の火は舟へ。二の火は人へ。三の火は、来た者へ」'),('燃え残りの名札','名の所だけ焦げていない')],('火番の溜めた船賃','灰の中の銀','薪代'),300)
@scene('塩坑の口', r=17, slope=(10,34), h=(5,200), lure='斜面に立つ巻き上げ櫓', story='坑へ下りた者の数と、上がった者の数が合わない。上がった方が一人多い', do='坂の橇道を横切って登り、橇の楔を抜いて下の番を一掃する', gain='坑口の賃金袋')
def koguchi(S):
    S.face(S.up); S.ledge(0,6,5); S.put('shaft_head',0,7,a=0,s=1.5,must=1,tol=1.4); S.pour('cart',[(3,4.4),(3,-1),(2.4,-7),(1.6,-13)],lever=(4.6,5.6)); S.put('log_a',3.9,-3,a=PI/2,tol=3); S.put('salt_blocks',-3.4,5.2,s=1.3); S.put('salt_blocks',-3.6,7,a=1,s=1.2); S.put('sledge',2.2,8.4,a=.3); S.put('tools_dig',-1.8,3.4); S.put('lantern_ground',1.2,5.2); S.light(1.2,5.2,.8,r=9); S.put('rope_reel',4.4,8.6,a=.8,s=.9); S.put('sack_salt_torn',2,-5); S.put('barricade',-2,-9,a=PI,tol=2); S.put('bones',1,-11.6); S.put('stool_pair',-1,9.6)
    S.foe('axe',-2.6,5.6,a=-1,role='塩の塊を割る坑夫'); S.foe(S.turn(['saltstatue','axe','saltcrab']),.8,8.8,a=PI,role='坑から上がった、一人多い方'); S.foe('spear',.4,-8,a=PI,role='坂の下で見張る番。橇の道の上に立っている')
    S.gift(-2.2,9,[('坑口の数え板','下り 二十三。上り 二十四。印は同じ手'),('坑夫の弁当','半分だけ食べてある。もう半分は、下の者のぶん')],('坑口の賃金袋','塩の塊の中の銀','親方の胴巻き'),290)
@scene('潮風で死んだ果樹の段', r=18, slope=(9,28), h=(5,190), lure='石垣の段ごとに、白い枯れ木', story='塩の風が来る前は、丘じゅうが実をつけた。夫婦は、枯れ木に布の実を結んで秋を待つ', do='段の石垣を越えるたびに上から射られる。木を盾に上がる', gain='布の実の中の種銭')
def kaju(S):
    S.face(S.up)
    for v in (-6.4,0,6.4): S.ledge(0,v,4.2)
    for k,v in enumerate((-6.4,0,6.4)):
        for q in range(3): S.put('wall_dry' if q!=k else 'wall_dry_end',-3.4+q*3.4,v-3.7,a=S.R(-.05,.05),tol=2)
        S.put(('tree_a','tree_b','tree_a')[k],(-2.6,2.4,-1.6)[k],v+.8,a=S.R(0,6),s=S.R(.75,.95),must=k==1,tol=1.8); S.put('prayer_strips',(-1.4,1,-.2)[k],v-.6,a=S.R(-.4,.4))
    S.put('ladder_lean',3.4,7,a=.2,s=1.2); S.put('basket',1.8,5.6); S.put('kago',-2.8,-5); S.put('grave_plank',2.8,7.8,a=PI); S.put('scarecrow_net',-3.4,.4,a=PI,s=1.2); S.life('smoke',3.8,8.4,h=11,s=.7)
    S.foe('axe',-1.2,-5.4,a=PI,role='根元を耕す夫'); S.foe(S.turn(['archer','archer','laundress']),1.4,6.8,a=PI,role='上の段から射る妻'); S.foe(S.turn(['hound','bonegull','cagebird']),-1.4,1,role='布の実を狙う鳥を追う役')
    S.gift(.4,7.6,[('実の数え歌','「赤い実 布の実 よその子の袖」'),('接ぎ木の札','「塩に強い種。海の底で採れたと言う」')],('布の実の種銭','果樹の質草','夫婦の蓄え'),280)
@scene('獣のいない石囲い', r=15, slope=(0,24), h=(4,190), lure='丘の円い石垣と、上を回る骨の鳥', story='羊飼いは狼を囲いに入れ、羊を外へ出した。どちらが怖いか、考え抜いた末に', do='囲いの口は一つ。中へ引き込むか、石垣の上から一匹ずつ', gain='羊飼いの杖と銭')
def ishigakoi(S):
    S.face(S.down); S.shelf(7); n=10
    for k in range(1,n): a=k*2*PI/n; S.put('wall_dry' if k not in(1,n-1) else 'wall_dry_end',math.sin(a)*5.8,math.cos(a)*5.8,a=a,s=1.12,must=k==5,tol=1.4)
    S.put('trough',1.6,-1.4); S.put('bones',-1.8,.6); S.put('bones',1,2); S.put('bone_beast',-1.4,-2.8,a=1); S.put('hay',2.8,1); S.put('gate_garden',0,6.4,a=.6); S.put('reedhut' if S.i%2 else 'smokehut',7.6,-5.4,a=-.8,s=.85,must=1,tol=2); S.life('smoke',7.6,-5.4,y=3,h=14,s=.9); S.put('bell_small',.6,5.2); S.life('gull',0,0,n=7,fly=1,R=8,up=10)
    H=S.turn(['hound','frostwolf','hound']); S.foe(H,-1,-.6,role='囲いの中で骨を齧る'); S.foe(H,2,-2.6,role='囲いの中'); S.foe(S.turn(['spear','reedknight','axe']),5.6,-3.4,a=.6,role='小屋の前で座り、囲いを見る羊飼い'); S.gift(-2.4,-3.6,[('羊飼いの理屈','「羊は外で死ぬ。狼は中で待つ。待つ方が、怖くない」'),('鈴の無い首輪','十七。どれも、内側から噛み切ってある')],('羊飼いの銭','毛の買い付け金','囲いの賭け金'),260)
@scene('落石の切り通し', r=15, slope=(14,38), h=(6,220), lure='谷へ突き出た石積みの旗と、散った白骨', story='石は人の足音で落ちる。上の番人は、足音の軽い者だけを客と呼ぶ', do='走れば落ちる。歩いて抜けるか、敵を走らせて下敷きにする', gain='切り通しの死人の荷')
def ochiishi(S):
    S.face(S.up); S.ledge(0,7.4,4); S.ledge(0,-3,3.2); S.mech('drop',0,-3,r=1.7,y=8,wake='step'); S.mech('drop',2.8,-7.6,r=1.5,y=8,wake='step'); S.put('boulder_a',-3.4,-1,s=1.6,tol=2,must=1); S.put('boulder_b',3.8,-3.4,s=1.5,tol=2); S.put('boulder_d',-2.6,-7,s=1.5,tol=2); S.put('bones',1.2,-2); S.put('bones',-1,-6.4); S.put('handcart_tipped',1.8,-4.8,a=1); S.put('shoe_one',.2,-9); S.put('stub',2.4,8.4,s=.9,must=1); S.life('flag',2.4,8.4,w=1.2,h=5); S.put('rubble_wall',-1.8,5,a=.1); S.put('boulder_e',1.4,5.2,s=.6); S.put('bedroll',-2.4,8.6)
    S.foe('resident',-.4,5.8,a=PI,perch=1,role='上の番人。石を投げて走らせる'); S.foe(S.turn(['hound','hound','frostwolf']),1.6,-9.4,a=PI,role='下から追い上げて、走らせる役'); S.foe(S.turn(['axe','spear']),-2,1,a=PI,role='荷を漁る者')
    S.gift(1,-3.6,[('番人の客の数え','「軽い者 二。重い者 覚えていない」'),('平たくなった兜','縁に、逃げようとした指の跡')],('死人の荷の銭','荷車の銀','番人の取り分'),280)
@scene('隊商の最後の輪', r=17, slope=(0,16), h=(1,130), road=(4,70), lure='円く組んだ荷車と、その上の旗', story='夜襲に備えて荷車を輪にした。襲われなかった。朝になっても、誰も輪を解こうとしない', do='車の隙間が三つ。中の者は外しか見ていない', gain='輪の中の本荷')
def taisho(S):
    S.face(S.road); S.shelf(8); n=5; gap=S.i%n
    for k,(u,v) in enumerate(S.ring(n,6,a0=.3,j=.06)): S.put('cart' if k!=gap else 'handcart_tipped',u,v,a=math.atan2(u,v)+PI/2+S.R(-.15,.15),s=1.15,must=k==(gap+1)%n)
    fire(S,0,0,16,1.1); S.put('crates',2,-1.6,a=.4); S.put('crate_coffer',-1.8,-1.6); S.put('sack_stack',2.6,1.2,a=1); S.put('banner',-2.6,1.8,a=.3); S.life('flag',-2.6,1.8,w=1.2,h=5); S.put('stool_pair',.8,1.6); S.put('bone_beast',-7.6,2,a=S.R(0,6)); S.put('bone_beast',7,-4.4,a=S.R(0,6)); S.put('trough',-7.6,-1); S.put('wheel_k',6.8,2.8)
    for k in range(3): a=.3+(gap+k+.5)*2*PI/n; S.foe(S.turn(['spear','axe','spear','archer']),math.sin(a)*4.4,math.cos(a)*4.4,a=a,role='車の隙間から外を見張る。背中は空いている')
    S.foe(S.turn(['elite','headsman','knight']),-.6,-1.2,a=PI,role='火の前に座る隊長')
    S.gift(-2.4,-2.6,[('隊商の日誌','「異状なし」が百二十。最後の頁だけ「異状なし？」'),('積み荷目録','全部、塩。塩の原へ、塩を売りに')],('本荷の銀','隊長の箱','護衛の後金'),320)
# ───────── 崖 ─────────
@scene('骨鳥の営巣棚', r=12, slope=(26,66), h=(8,240), lure='崖を回る白い鳥の群れと、流木の巣', story='鳥は光る骨で巣を編む。巣が大きいほど、多くの旅人が登った', do='登る間に二度襲われる。棚で一息つける', gain='巣の中の骨飾りと銭')
def eisou(S):
    S.face(S.up); S.ledge(-1,-3.4,2.6); S.ledge(1,3,3.4); 
    S.put('nest_big',1,3,a=S.R(0,6),must=1,tol=1.6)
    S.put('boat_half',-1.6,5.4,a=.7,s=1.3,must=1,tol=2.5,rx=-.2); S.put('driftwood_a',-1.4,-3,s=1.3); S.put('shell_heap',-.2,-3.6); S.put('helmet',-1.6,-2.6); S.put('greyrock_6',3.6,1.4); S.life('gull',0,0,n=9,fly=1,R=9,up=8)
    S.foe(S.turn(['bonegull','bonegull','cormorant']),1.6,4.2,role='親鳥。巣へ寄ると降りる'); S.foe('bonegull',-1.6,-3,role='下の棚で骨を割る'); S.gift(.8,2.6,[('巣の中の手紙','編み込まれて、宛名の所だけ残る'),('卵の殻','内側に、嘴ではない削り跡')],('巣の光り物','落ちた旅人の財布','骨飾りの銀'),290)
@scene('崖に立てた半舟の庵', r=11, slope=(24,62), h=(8,240), lure='崖の棚に立つ、真っ二つの舟の庵と灯', story='舟を半分に割って、海の側と陸の側に分けた兄弟。ここは海の側の弟の庵。陸の側は、まだ見つからない', do='一人の手練れ。棚の縁から落とされないように戦う', gain='弟の書き置き')
def hanbune(S):
    S.face(S.down); S.shelf(4.4); S.put('boat_half',0,-1.4,a=0,s=2.1,must=1,tol=1.8); S.put('bed_straw',-1.8,-.8,a=.3); S.put('lantern_post',2,1,a=.4); S.light(2,1,3,r=11); S.put('oars_lean',2.8,-1.6); S.put('book_stand',-1,.8,a=.4); S.put('stone_row',0,3.2); S.put('float_glass',-2.8,1.6); S.put('hearth_pot',-3,-.2); S.put('kai',1.2,2.4,a=1.2); S.put('shell_row',-.4,2.4); S.put('driftwood_a',3.4,2)
    S.foe(S.turn(['reedknight','spear','elite','diver']),.4,1.2,a=0,role='棚の縁に座り、海を見る弟'); S.gift(-1.8,-2.4,[('弟の書き置き','「兄は、舟を半分にすれば二人とも行けると言った」'),('兄の側の櫂','漕いだ跡が無い'),('半舟の綱','もう一方の端は、崖の下の塩の中へ続いている')],('庵の銭','舟の半値','弟の漁の上がり'),320)
@scene('崖の白い洗い場', r=13, slope=(22,56), h=(8,220), lure='崖の中ほどに、はためく白布の列', story='死者の衣を洗う女たちの棚。海が遠くなるたび、棚を一段下へ移した。ここが最後の段', do='布の向こうの影を読んで斬る', gain='衣に縫い込まれた銀')
def araiba(S):
    S.face(S.down); S.shelf(5.2); S.put('monohoshi',-2.2,1.4,a=.1,s=1.3); S.put('monohoshi',2.4,.2,a=-.15,s=1.3); S.put('clothes_line',-.4,-1.8,a=.05,s=1.25); S.put('clothesline',3.2,-2.6,a=.3,s=1.2); S.life('flag',-4,2.4,w=1.4,h=4.4,c=[.85,.84,.8]); S.life('flag',4.2,2,w=1.4,h=4.2,c=[.85,.84,.8]); S.put('stub',-4,2.4,s=.62); S.put('stub',4.2,2,s=.6); S.put('tub',.4,.8); S.put('tarai',-1,2.6); S.put('trough',1.6,3); S.put('nuno_long',0,4,a=S.R(-.3,.3)); S.put('basket',-3.2,-.4); S.put('nuno_2',2.4,2); S.put('jar_tall',-3.6,-2.4); S.put('shrine_small',.2,-3.8,s=1.3)
    S.foe('laundress',.6,-.6,a=PI,role='布の陰で衣を洗う'); S.foe(S.turn(['laundress','ama','axe']),-2.6,-1.2,a=.4,role='布の陰の二人目。桶の水を替える'); S.gift(1.4,-3.4,[('洗い女の唄','「落ちない染みは、名前だと思え」'),('小さな袖','片方だけ、何度も洗って透けている')],('衣に縫い込まれた銀','洗い賃','桶の底の銭'),290)
@scene('塩の脈を掘る棚', r=13, slope=(28,68), h=(8,240), relief=(16,200), lure='崖に白く光る塩の柱と、足場', story='山の中にも海があった証の白い脈。掘るほど、脈の方から出てくる', do='三段の棚を登る。蟹は壁を歩いて来る', gain='脈の奥の青い塩')
def shiomyaku(S):
    S.face(S.up); L=[(1.4,-5),(-1.4,0),(.8,5)]
    for u,v in L: S.ledge(u,v,2.7)
    S.put('salt_pillar',-1,6.4,s=1.15,must=1,tol=2.5); S.put('salt_pillar',2.4,6.2,s=.8,tol=2.5); S.put('salt_blocks',-2.2,.2,s=1.3); S.put('salt_blocks',2,-5.2,a=1); S.put('ladder_lean',2.2,-3,s=1.5,tol=5); S.put('ladder_lean',-.6,2,s=1.5,tol=5); S.put('tools_dig',-.6,-.4); S.put('kusabi',.4,4.6); S.put('kago',.6,-5.4); S.put('lantern_ground',1.6,4.4); S.light(1.6,4.4,.8,r=9); S.life('dust',0,5,y=2); S.life('smoke',1.4,-5,h=11,s=.6)
    S.foe('axe',-1.6,.4,a=0,role='脈を打つ鉱夫。中段'); S.foe(S.turn(['saltcrab','cliffeater','saltcrab']),.4,4.8,a=PI,role='脈の中から出てくる'); S.foe('resident',1.2,-4.4,a=PI,perch=1,role='下の棚で屑を落とす') if S.i%2 else None
    S.gift(-.2,5.6,[('青い塩の欠片','舐めた者の記録「懐かしい。行ったことはない」'),('掘り進みの線','日付ごとの線が、途中から外へ向かっている')],('脈の奥の銀','鉱夫の日当','塩商人の前金'),310)
@scene('海を向いた石の守り手', r=13, slope=(16,52), h=(14,260), relief=(18,200), lure='稜線に海を向いて立つ大きな像', story='帰らない船団の人数だけ像を立てる約束だった。一体で石が尽き、残りは人が立った', do='像の背後から登るか、正面で一騎打ち', gain='像の足もとの船団の誓い')
def mamorite(S):
    S.face(S.sea); S.shelf(5.4); S.put('statue',0,-1.2,a=0,s=1.35,must=1,tol=2); S.put('saltman_a',-3,.4,a=.05); S.put('saltman_a',3,.2,a=-.05); S.put('saltman_b',-4.4,-1.4,a=.1) ; S.put('offering_grave',0,1.6); S.put('candles',1,1.2); S.light(1,1.2,.8,r=8); S.put('sword',-1.2,1.8,rx=.15); S.put('helm_spear',1.8,2.6); S.put('stone_row',0,3.8); S.put('grave_ringstone',4.4,-2); S.life('gull',0,0,n=4,fly=1,R=9,up=11)
    S.foe(S.turn(['knight','elite','reedknight','headsman']),.4,2.4,a=0,role='像と並んで海を見る最後の守り手'); S.foe('saltstatue',4.2,-.6,a=0,role='塩の守り手。背を向けると動く') if S.i%2 else None
    S.gift(-1.4,-2.8,[('船団の誓い','「帰るまで立つ。帰ったら、座る」'),('像の台座の数','船 十二。人 三百。石 一')],('船団の誓いの銀','守り手の給金','像の足もとの銭'),340)
@scene('丘に乗った鯨の頭', r=14, slope=(6,30), h=(10,220), lure='丘の途中に白い大きな頭骨', story='最後の大潮が丘まで運んだ鯨。村は、頭が海を向くように三日かけて回した', do='頭骨の中は一人しか通れない。中へ誘い込む', gain='頭骨の奥の灯明料', weight=.7)
def kujiraatama(S):
    S.face(S.sea); S.shelf(6.4); S.put('whale_skull',0,0,a=0,s=1.15,must=1,tol=2); S.put('whale_vert',-.6,-6.4,a=.2,s=1.3); S.put('whale_vert',.4,-8.4,a=-.2,s=1.1); S.put('candles',.4,2.4); S.put('candles',-.6,1); S.light(0,1.4,1,r=10); S.put('rope_line',2.6,4,a=.5); S.put('rope_line',-2.6,4,a=-.5); S.put('capstan',4,6,a=.4); S.put('prayer_strips',-3.4,2.4,a=1); S.put('stakes_row',3.8,-1.8,a=1.4); S.put('oil_jar',1.2,3.6); S.put('jars_row',-3.4,-1.6); S.life('smoke',-3.6,-3.6,h=13,s=.9); S.put('campfire',-3.6,-3.6)
    S.foe(S.turn(['monk','mourner','ringer']),0,5,a=PI,role='頭骨へ向かって祈る'); S.foe('axe',-3,-4.6,a=0,role='骨から油を取り、火の前に座る'); S.foe(S.turn(['bonegull','slug','bonegull']),1.8,-2.6,role='頭骨の上')
    S.gift(0,-.6,[('回した人数の覚え','「三十人。一人は、下に居る」'),('鯨の耳骨','耳に当てると、丘の下で波が砕ける')],('灯明料','油屋の売り上げ','鯨供養の銀'),280)
# ───────── 中の三角：平らな塩原こそ、眺めを塞ぐ物が要る ─────────
@scene('塩の瘤山', mid=34, slope=(0,12), h=(.35,60), deep=1, lure='塩の柱を冠のように戴く、白い丘', story='塩守が掃き寄せた塩が丘になった。丘の下に、掃いた当人が居る', do='丘を登るか回るか。頂の塩の兵は、柱と見分けがつかない', gain='冠の真ん中の塩守の箱')
def m_kobu(S):
    S.need(S.depth(0,0)<3); S.face(S.next); S.hill(0,0,36,max(11,S.depth(0,0)+11),3); n=7; S.ground('flat',0,0,8,0,6); S.put('shio_yama',0,0,a=0,s=1.05,tol=1.4,must=1)
    for k,(u,v) in enumerate(S.ring(n,10.4,j=.1)): S.put('salt_pillar',u,v,a=S.R(0,6),s=S.R(1.1,1.75),tol=3,must=k==0)
    for k,(u,v) in enumerate(S.ring(5,19,j=.3)): S.put('salt_pillar' if k%2 else 'salt_cones',u,v,a=S.R(0,6),s=S.R(.7,1.4),tol=3)
    S.put('salt_rakes',-6,2.6); S.put('salt_blocks',6.4,-3,s=1.3); S.put('sledge',10,11,a=.7,tol=2.4); S.life('dust',0,0,y=3)
    S.foe('saltstatue',-6.4,4.4,role='柱の間に立つ塩の兵'); S.foe('saltstatue',7,-1.6,role='柱の間に立つ塩の兵の二人目'); S.foe(S.turn(['elite','headsman','knight']),.8,6.6,a=0,role='板の道の口に座る塩守'); S.foe(S.turn(['saltcrab','funamushi','hound']),13,-6,role='丘の裾で塩を掘る'); S.updraft(-15,6)
    S.gift_on('shio_yama',0,(.8,-6),lore=[('掃き寄せの勘定','「一日 一寸。百年で、海より高い」'),('丘の下の声','耳を当てると、箒の音がする')],echo=('塩守の箱','掃き賃の銀'),val=470)
@scene('海の門の岩', mid=30, slope=(0,10), h=(.35,14), deep=1, lure='塩原に立つ、二本足の大きな岩の門', story='海があった頃、舟はこの門をくぐって帰った。いまは、くぐった者が帰らない', do='門の下をくぐる影を狙われる。背を登って上から先に落とすか', gain='門の上の渡りに掛かった舟守の荷')
def m_mon(S):
    S.need(S.depth(0,0)<2.6); S.face(S.next); S.hill(-17,0,22,8,2); S.hill(17,2,20,7,2); S.put('stack_arch',0,0,a=0,s=1.15,must=1,tol=6,sink=.6); S.put('cliff_b',-19,6,a=.3,s=.9,tol=6); S.put('shell_rock',6,6,s=1.8); S.put('shell_rock',-4,7,s=1.5); S.put('shell_rock_low',3,-7,s=1.6); S.put('boat',2.4,3.4,a=.4,rz=.4,s=1.15); S.put('chain_line',-1,8,a=.2); S.put('giant_anchor',12,-9,a=1.2,s=.6,tol=3); S.put('weed_band',-7,2.6,s=1.3); S.put('weed_band',7.4,2.2,s=1.3); S.put('beacon_mark',-9.6,11,s=1.2,tol=2); S.life('gull',0,0,n=9,fly=1,R=13,up=17); S.life('drip',0,0,y=8)
    S.foe(S.turn(['sandfin','tiderider','crabhelm']),0,-4,role='門の下の砂。影の動きで跳ねる'); S.foe(S.turn(['bonegull','cormorant']),4,3,role='門の上から降りる'); S.foe('netter',-6,9,a=PI,role='門の足で網の綱を握る'); S.foe(S.turn(['archer','spear']),16,3,a=-1.2,role='岩の肩から見張る'); S.updraft(-6,-9)
    S.gift_on('stack_arch',1,(17,5),lore=[('帰り舟の作法','「門の下で、いちど櫂を止める。先に帰った者が通るので」'),('舟守の鈴','門の側へ振った時だけ鳴る')],echo=('舟守の荷の銀','門の通し銭'),val=470)
@scene('鳥の糞で白い島岩', mid=30, slope=(0,12), h=(.35,40), deep=1, lure='船の影のような、低く長い岩の島', story='鳥が捨てた島に、鳥を追って暮らした一家が移り住んだ。声だけが鳥に似てきた', do='15mの岩肌を一息半で登る。途中の割れ目で休める', gain='頂の鳥番の家')
def m_shimaiwa(S):
    S.need(S.depth(0,0)<3); S.face(S.next); S.hill(4,-6,30,4,3); S.put('stack_c',0,0,a=S.R(0,6),s=1.05,must=1,tol=6,sink=1); S.put('boulder_a',14,8,s=2.6,tol=3); S.put('boulder_c',-15,5,s=2.2,tol=3); S.put('shell_rock',11,-12,s=1.7,tol=2); S.put('smokehut',14.6,-3,a=1.2,s=1.1,tol=2); S.life('smoke',14.6,-3,y=3,h=20,s=1.2); S.put('net_rack',17,2,a=.5,tol=2); S.put('ladder_fallen',12.8,3,a=1,tol=2); S.put('driftwood_a',-13,-8,tol=2); S.life('gull',0,0,n=10,fly=1,R=14,up=18); S.life('crow',14,4,n=4,r=4)
    S.foe('axe',15.6,-1,a=0,role='燻し小屋の火に当たって座る'); S.foe(S.turn(['archer','spear','netter']),18,6,a=.4,role='岩の裾で空を見張る鳥番'); S.foe('bonegull',9,13,role='岩肌を巡る親鳥'); S.foe('bonegull',-12,10,role='反対の肌の親鳥'); S.updraft(-17,-4)
    S.gift_on('stack_c',1,(13,-5),lore=[('鳥番の子の言葉','人の言葉が三つ、鳥の声が四十'),('卵の勘定','「鳥の分 半。うちの分 半。残り、鳴いている」')],echo=('鳥番の家の銭','羽根の代','卵の売り上げ'),val=460)
@scene('針の岩', mid=28, slope=(0,14), h=(.35,70), deep=1, lure='塩原でいちばん細く高い岩の針。頂が東へ傾ぐ', story='頂まで登れた者が次の塩守になる決まりだった。誰も降りて来ないので、決まりだけが残っている', do='25mの登り。くびれの棚で一度休み、頂から82m先まで滑空できる', gain='頂の下の塩守の証', weight=.8)
def m_hari(S):
    S.need(S.depth(0,0)<3); S.face(S.next); S.hill(0,0,30,S.depth(0,0)+4 if S.depth(0,0)>0 else 4,3); S.put('stack_b',0,0,a=S.R(0,6),s=1,must=1,tol=6,sink=.8); S.put('boulder_b',7.4,5,s=2.2,tol=3); S.put('boulder_a',-7,6.4,s=1.9,tol=3); S.put('boulder_d',6.4,-7,s=2,tol=3); S.put('rope_line',5,7.6,a=.4,tol=2); S.put('bones',4.6,1.4,tol=2); S.put('bones',-5.6,-2,tol=2); S.put('prayer_strips',0,9,tol=2); S.put('stone_row',0,10.6,tol=2); S.put('tent',-10,8,a=2,tol=2); fire(S,-7.6,10.6,17,1.1); S.life('flag',2,8,w=1.4,h=8); S.put('stub',2,8,s=.8,tol=2)
    S.foe('spear',-6.4,11.6,a=PI,role='次の登り手を待って火の前に座る'); S.foe('axe',-9,11.8,a=2.6,role='落ちた者の荷を数える'); S.foe(S.turn(['cliffeater','bonegull','iciclebat']),4,5,role='針の肌に張り付く'); S.item('echo','くびれの棚の銀',*(lambda q:q[:2] if q else (-5,-5))(S.seat('stack_b',1)),180,y=(S.seat('stack_b',1) or (0,0,.3))[2]+.05); S.foe(S.turn(['elite','knight']),1.6,12,a=0,role='登り口で名を訊く見届け役'); S.updraft(9,-1,r=3.2,h=28)
    S.gift_on('stack_b',0,(-3.6,-6.4),lore=[('登り手の名','頂に近いほど、字が落ち着いている'),('塩守の証の写し','「証は頂に置いてある。取った者は、降りる理由を失くす」')],echo=('見届け役の袋','登り手の置き荷'),val=500)
@scene('打ち上げられた大船の丘', mid=34, slope=(0,12), h=(.35,50), deep=1, lure='砂の丘に、舳先を空へ向けた大船', story='最後の潮に乗って、船長は丘を海だと言い張った。船はそのまま、丘で錨を下ろした', do='折れ口から船底へ入るか、舷を登って甲板の射手へ', gain='船長室の海図箱')
def m_oobune(S):
    S.need(S.depth(0,0)<2.6); S.face(S.next); S.hill(0,2,34,max(7,S.depth(0,0)+7),3); S.put('ship_broken',0,0,a=S.R(-.3,.3),s=.95,must=1,tol=6,sink=1.); S.put('mast_fallen',-10,6,a=.7,s=1.2,tol=3); S.put('anchor',7,14,s=1.6,tol=3); S.put('chain_line',5,11,a=.5,tol=2); S.put('barrel_burst',4,-13,tol=2); S.put('crates',-4,-13,tol=2); S.put('deck_slab',9,-8,tol=2); S.put('canvas_heap',-7,-9,tol=2); S.put('rudder',2,-16,a=.6,s=1.3,tol=2); S.put('lantern_post',-6,-14,tol=2); S.light(-6,-14,3,r=12); S.life('gull',0,0,n=7,fly=1,R=12,up=19); S.life('smoke',9,-5,h=17,s=1); S.put('campfire',9,-5,tol=2)
    S.foe('axe',8,-3.6,a=PI,role='火に当たって座る水夫'); S.foe('spear',-3,-15,a=PI,role='折れ口を見張る'); S.foe(S.turn(['archer','netter']),-8,10,a=0,role='丘の肩から射る'); S.foe(S.turn(['elite','knight','headsman']),5,9,a=0,role='舳先の下で海を見張る船長'); S.updraft(-14,-2)
    S.gift(2.6,-11,[('船長の航海日誌','「座礁ではない。停泊である」が、二百日'),('丘の海図','波の高さが、砂の皺と同じ形に描いてある')],('海図箱の銀','水夫の未払い賃','船長の隠し金'),480)
@scene('風の作った三日月の丘', mid=36, slope=(0,10), h=(.35,40), deep=1, lure='弓なりの白い砂丘と、その懐から上る煙', story='風を避けて懐に住むと、丘の方が寄ってくる。幕営は七度、一間ずつ動いた', do='背の緩い坂から縁へ登り、懐の幕営を見下ろして攻め方を決める', gain='懐の隊長の箱')
def m_mikazuki(S):
    S.need(S.depth(0,0)<2); S.face(S.wind)
    for a,h in((-1.9,6),(-1.35,9),(-.75,11.5),(-.1,12.5),(.55,11.5),(1.15,9),(1.75,6)): S.ground('mound',-math.sin(a)*23,-math.cos(a)*23,14.5,h+max(0,S.depth(0,0)))
    if S.depth(0,0)>-.5: S.ground('flat',0,0,9,S.depth(0,0)+.6,6)
    S.put('tent',-4,-3,a=.6,s=1.1,must=1,tol=1.6); S.put('tent',4.2,-3.4,a=-.7,s=1.1,tol=1.6); S.put('tent',0,-6.6,a=0,tol=1.8); fire(S,0,.4,22,1.4); S.put('fence_drift',-4,6,a=.2); S.put('fence_drift',3.6,6.2,a=-.2); S.put('crates',6,.6); S.put('barrels',-6,.8); S.put('clothes_line',5,3.4,a=1.2); S.put('boat_ribs',-8,8,a=1,tol=2); S.ground('flat',0,-24,7,0,6); S.put('hata_bashira',0,-24,a=S.R(0,6),must=1,tol=2.4)
    S.foe('axe',-1.2,1.6,a=PI,role='火を囲んで眠る'); S.foe('axe',1.4,1.8,a=PI,role='火を囲んで眠る二人目'); S.foe('spear',0,6.8,a=0,role='懐の口で見張る'); S.foe(S.turn(['elite','knight','headsman']),.4,-4.4,a=0,role='幕屋の前に座る隊長'); S.updraft(-9,-13,r=3.4,h=26)
    S.gift(1.4,-8.4,[('幕営の移り日','七つの日付の間が、だんだん短い'),('風見の布','いつも、丘の方を指している')],('隊長の箱の銀','幕営の兵糧代'),450)
@scene('崩れた海壁の砦', mid=32, slope=(0,14), h=(.35,80), deep=1, lure='割れた高い海壁が、塩原に二枚立つ', story='海を防いだ壁。海が居なくなってから、壁の両側が互いを海と呼び始めた', do='二枚の壁の間の中庭（12m）で受けるか、壁の上を回って射手から', gain='壁の上の番所')
def m_kaiheki(S):
    S.need(S.depth(0,0)<1.8); S.face(S.next); S.hill(0,-4,33,5,3); S.ground('flat',2,0,15,0,6); S.put('citywall_ruin',-2,-9,a=PI+.1,s=1,must=1,tol=4,sink=.4); S.put('citywall_ruin',6,9.6,a=-.15,s=.95,must=1,tol=4,sink=.4); S.put('rubble_wall',-9,2,a=1.2,s=1.5,tol=2); S.put('stub',-10,-4,s=1.4,tol=2); S.put('toll_bar',12,1,a=PI/2,tol=2); S.put('barricade',-9.6,6,a=1.6,tol=2); S.put('shell_band',-7,-6.4,s=1.4); S.put('weed_line',0,-3); S.put('stall_a',3,-3.6,a=PI); fire(S,-1,.6,17,1.1); S.put('barrels',-4,-4); S.life('flag',-6.4,-9,w=1.6,h=20); S.life('flag',10,9.6,w=1.6,h=19)
    S.foe_on('citywall_ruin','archer',a=PI,role='北の壁の上から射る'); S.foe('spear',10.4,-1,a=PI/2,role='東の口を見張る'); S.foe('axe',-2.2,1.6,a=PI,role='火に当たって座る'); S.foe(S.turn(['knight','elite','hammerer']),2,3,a=0,role='中庭の主'); S.updraft(-14,-8)
    S.gift(-.4,-6,[('北の壁の落書き','「南は水だ。口をきくな」'),('南の壁の落書き','「北は水だ。口をきくな」')],('番所の給金','壁の普請代'),480)
@scene('白崖の台', mid=32, slope=(0,14), h=(.6,80), lure='塩原から切り立つ、白い崖の台', story='塩の館が建つはずだった土台。土台だけで王が三代替わった', do='正面の崖16mは賭け、裏の8mの段は敵の目の前', gain='土台の上の、三代の礎石')
def m_dai(S):
    S.face(S.next); S.mesa(0,0,20,8,4); S.mesa(0,-5,10.5,8,3.4); S.stair(11,0,-5); S.put('coast_b',0,18.5,a=0,s=.8,must=1,tol=12,sink=8.6); S.put('cliff_b',-16.5,-6,a=-PI/2-.2,s=.8,tol=12,sink=7.6); S.put('column_fallen',5,-3.6,a=.4,tol=2); S.put('stub',-5.6,-9,s=1.5,tol=2); S.put('stub',5.6,-11,s=1.3,tol=2); S.put('stub',-6,0,s=.9,tol=2); S.put('throne',0,-8.4,a=0,s=1.5); S.put('slab_a',2.4,-5,s=1.5); S.put('tools_carp',-3,-3); S.put('tent',11,7,a=2,tol=2); S.put('firepan',3.4,-.4,s=1.6); S.life('fire',3.4,-.4,y=2.6,s=1); S.life('smoke',3.4,-.4,y=3,h=20,s=1.3); S.light(3.4,-.4,3,r=14); S.put('ladder_lean',-9,3.4,a=.2,s=2,tol=9)
    S.foe(S.turn(['headsman','elite','knight','reedknight']),0,-6.6,a=0,role='座の前に座る四代目'); S.foe('spear',9.6,8.6,a=0,role='段の縁で見張る'); S.foe(S.turn(['archer','axe']),-10,10,a=0,role='段の縁から射る'); S.foe('axe',-2.4,-2,a=PI,role='礎石を割る石工'); S.updraft(17,-12,r=3.2,h=26)
    S.gift(.4,-10.4,[('礎石の銘','三枚。どれも「ここに建てる」'),('館の図面','部屋は一つだけ。椅子が一つ、海の方を向いている')],('普請の銀','三代の礎の銭'),520)
ARM={'誰も起こしに来ない塩田':['shiokuwa','shiogari','hasami','shiozao','shio_no_hana'],'塩に固まった列':['hakuen','shiokago','senaka','shiotsuka'],'石干見に残された物':['ukiwa'],'顎の門と肋の道':['shioshigoki'],'船腹の抜け道':['ishiikari'],'塩の脈を掘る棚':['shiowari','ohsuna'],'真水の井戸の取り合い':['shiokumi','wakachi','kawaki_no_iwa'],'塩の椅子に座る者':['shiotsume','wataboushi'],'崩れ残った水道橋':['shiozutsumi'],'澪標の偽の列':['shiobashira','shirushi'],'伏せ舟の宿借り':['kakushi','nuke_gara'],'壁の無い家':['nidan','makiito','kumo_ito'],'干潟の市の店じまい':['shiotooshi','shiodama','tamagushi'],'塩柱の立ち会い':['kyuukon','tsugitsuka','shiraho'],'煮塩の竈':['shiosukui','shiokaki','shiomomi'],'空積みの税の口':['shiobunsen','shiobannotsurugi'],'帆布の幕営':['shiokarabiki'],'塩坑の口':['iwashio','ganen'],'潮風で死んだ果樹の段':['shiokane','hiagarimi'],'骨鳥の営巣棚':['umitsubame','hane_kazari'],'消えない合図の火':['kamome'],'崖の白い洗い場':['namida'],'網干しの迷い道':['nureta_himo'],'潮待ちの筏宿':['kobushi'],'崖に立てた半舟の庵':['hitori'],'隊商の最後の輪':['shiobune'],'海を向いた石の守り手':['shio_no_mimi'],'塩の瘤山':['shiokorosi','shio_no_hana'],'鳥の糞で白い島岩':['umineko'],'針の岩':['fuusha'],'崩れた海壁の砦':['kazamidori'],'獣のいない石囲い':['shiokobushi'],'出ない舟の船台':['sen_no_hari']}
from ashi import bridge
@scene('仰向けの大像', r=18, slope=(0,8), h=(.35,60), deep=1, relief=(0,10), lure='塩に半ば埋もれて仰向けに倒れた大きな像', story='書を捧げていた像。倒れた時、書の頁だけが開いた。読んだ者が、そのまま周りに住み着いている', do='胸の上へ登り、祈る者たちの輪の外から一人ずつ', gain='開いた書の間', weight=.9)
def aomuke(S):
    flat(S,1.2); S.face(S.next); S.ground('mound',0,-5,10,2.6); S.ground('mound',0,5,10,2.2); S.put('colossus_fallen',0,0,a=PI/2+S.R(-.3,.3),s=1.15,must=1,tol=3.4); S.put('candles',3.4,-3); S.put('candles',-3.8,-1.6); S.put('ladder_lean',4.4,2,a=-PI/2,s=1.1); S.put('offering_grave',4,-5.6); S.put('umiuri_mats',-5.4,2.6); S.put('book_stand',-5,-1); S.put('tent',7.4,3.4,a=-1); S.put('grave_ringstone',-6,-6); S.light(3.4,-3,1.2,r=10); S.life('gull',0,0,n=5,fly=1,R=11,up=10); S.life('smoke',6.4,.4,h=15,s=1); S.life('flag',2.4,8.6,w=1.2,h=5.4); S.put('stub',2.4,8.6,s=.8)
    S.foe(S.turn(['monk','mourner','monk']),4.6,-3.8,a=-PI/2,role='像へ向かって祈る'); S.foe('axe',-5.2,-2.4,a=PI/2,role='像の指を割る石拾い'); S.foe(S.turn(['spear','elite','headsman']),5.6,1.6,a=PI,role='火の前に座り、読み終えた者を待つ')
    S.gift(-3.8,1.4,[('書の一頁','石に彫った字は「次の頁へ」だけ。次の頁は、像の下'),('像の指の欠片','売り物の札が付いている。「御利益 あり」'),('住み着いた者の数','読み終えた者 無し')],('書の間の賽銭','指売りの銭'),330)
@scene('空を仰ぐ顔', r=14, slope=(0,16), h=(.35,110), deep=1, lure='塩原に、頬まで埋まった大きな顔', story='首だけがここまで流れ着いた。耳を塞がれているので、誰でも悪口を言いに来る。聞いているのは、額の上の者', do='額の上の者に気づかれないよう、顎の側から登る', gain='口の中の供え')
def kao(S):
    flat(S,1.6); S.face(S.next); S.put('colossus_head',0,0,a=0,s=1.25,must=1,tol=2); S.put('stone_row',0,4.8); S.put('stool_pair',1.8,5.4); S.put('oke_fuse',-1.4,5); S.put('salt_crust',3.8,2); S.put('salt_rakes',-4.4,-1.6); S.put('cairn',4.6,-2.6,s=.9); S.put('bell_gate',-3.8,3.6,a=.5); S.put('lantern_post',4,3.8,must=1); S.light(4,3.8,3,r=11); S.put('driftwood_a',-4.8,1.4); S.put('salt_pillar',-5.4,-5,s=1.05)
    S.foe_on('colossus_head',S.turn(['archer','cagebird','archer']),a=0,role='額の上から見張る聞き役'); S.foe('axe',1.6,6,a=PI,role='顔の前に座り、悪口の順を待つ'); S.foe(S.turn(['spear','laundress','hound']),-2.4,6.2,a=PI,role='次の順を待つ者')
    S.gift(.2,3.8,[('言われた悪口の控え','いちばん古い一枚は「ありがとう」'),('耳の詰め物','内側から詰めてある')],('口の中の供え','順番の銭','聞き役の取り分'),290)
@scene('追いつかれた荷車', r=17, slope=(0,15), h=(1,130), road=(3,80), lure='倒れた車、焼けた車、縛ったままの車が一列に', story='三台で逃げ、後ろの車から順に見捨てた。先頭の車には、見捨てた数だけの空席がある', do='車を盾に、列の後ろから前へ。先頭で待つ者が一番強い', gain='縛ったままの積み荷', weight=.9)
def oitsukare(S):
    S.face(S.road+PI/2); S.shelf(8); S.put('caravan_wreck',0,0,a=S.R(-.12,.12),s=1.05,must=1,tol=2); S.put('bone_beast',1.4,9.4,a=.4); S.put('bone_beast',-4.4,-4.6,a=1.4); S.put('shoe_one',2.8,-9); S.put('shoe_one',3.6,-11); S.put('arrows_ground',-4,2); S.put('arrows_ground',3.8,-3); S.put('banner',-3.8,6,rz=.2); S.life('smoke',0,.4,y=1,h=18,s=1.1); S.life('fire',.6,.2,y=.6,s=.7); S.life('gull',0,4,n=6,fly=1,R=9,up=10)
    S.foe(S.turn(['hound','gutterbeast','hound']),-4.2,-5.6,role='引き獣を齧る'); S.foe('axe',3.8,-5,a=-PI/2,role='縛った荷を漁る'); S.foe(S.turn(['spear','archer']),4,1.6,a=PI/2,role='焼けた車の陰で見張る'); S.foe(S.turn(['elite','headsman','knight']),-.6,10.8,a=0,role='先頭の車で待つ追っ手の頭')
    S.gift(3.4,-7.4,[('先頭の車の席札','名が九つ。八つに線。残る一つは「荷」'),('切られた轅の綱','車の中から切ってある')],('縛ったままの荷の銀','追っ手の取り分','御者の袋'),310)
@scene('傾いた木の物見', r=13, slope=(0,24), h=(2,200), lure='四本脚の高い物見台', story='海を見張る台。海が無いので、見張りは台の下の者を見張り始めた', do='梯子は真下から見える。筋交いを裏から登り、床から次の目当てへ飛ぶ', gain='床の上の見張りの箱')
def monomidai(S):
    S.face(S.sea); S.shelf(4.6); S.put('watch_wood',0,0,a=0,s=1.1,must=1,tol=1.4); S.put('fence_drift',3.8,2.6,a=-.4); S.put('oars_lean',-3.2,2.4); S.put('barrels',3.4,-1.6); S.put('bed_straw',-3.6,-1.6,a=.4); S.put('stone_row',0,5); S.put('rope_coil',1.4,3.4); S.put('wind_mark',-6,4,a=.55-S.a,s=.9,tol=1.6); S.life('crow',0,0,n=4,r=4)
    S.foe_on('watch_wood','archer',a=0,role='床の上から射る'); S.foe(S.turn(['axe','hound','spear']),2.4,3.2,a=0,role='台の脚もとで縄を結び、座る'); S.gift_on('watch_wood',0,(3,-3),lore=[('見張りの記録','「下の者 異状なし」毎日。最後の日だけ「下の者 上を見る」'),('遠眼鏡の空筒','覗くと、自分の目が映る')],echo=('床の上の箱','見張りの給金','物見の賭け金'),val=300)
@scene('干上がった谷の吊り橋', r=17, slope=(0,60), h=(1,230), relief=(9,200), lure='谷に渡した長い吊り橋と、両端の灯', story='下に水が無くなってからも、橋番は渡し賃を取る。下を歩く者からも', do='橋の上は射られる。下を回れば獣が居る。帆で越えるのが三つ目の道', gain='橋番の銭箱', weight=.9)
def tanibashi(S):
    L,y=bridge(S); e=L/2+3.4; [S.ground('flat',0,q*e,5.,y-S.H(0,q*e),4) for q in(-1,1)]; S.put('sus_bridge_%d'%L,0,0,a=0,y=y-S.H(0,0)+.05,must=1); S.ground('flat',-6,e+3,4,y-S.H(-6,e+3),4); S.put('watch_wood',-6,e+3,a=PI/2,tol=1.6); S.put('lantern_post',2.6,e,a=.6); S.light(2.6,e,3,r=11); S.put('toll_bar',.4,-e-1.4,a=.1,tol=1.4); S.put('tally_desk',-2.4,-e,a=.4); S.put('umiuri_mats',-2.2,e+1); S.put('barrels',2.6,-e-1); S.put('chain_line',1.6,.6,a=.4); S.put('bones',-1,-2); S.life('flag',2.8,-e,w=1.2,h=5.4)
    S.foe(S.turn(['archer','spear','archer']),0,e+.8,a=PI,role='橋の向こうから射る橋番の弟'); S.foe(S.turn(['axe','elite','laundress']),-.8,-e-.8,a=0,role='跳ね棒の内で座る橋番'); S.foe(S.turn(['hound','sandfin','saltcrab']),2,.8,role='谷底を回る')
    S.gift(-2,-e-1.8,[('渡し賃の定め','「上 二枚。下 三枚。飛ぶ者 応相談」'),('橋番の弟の手紙','兄まで、橋の長さしか離れていないのに、宛名がある')],('橋番の銭箱','谷底で拾った銭','渡し賃の釣り'),310)
ARM.update({'仰向けの大像':['namida'],'追いつかれた荷車':['shiobune','shiokarabiki'],'傾いた木の物見':['shiozutsumi'],'空を仰ぐ顔':['senaka']})
