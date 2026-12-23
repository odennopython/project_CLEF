"""道の付かなかった頂 26か所。一つずつ手で決めた、世界に一つだけの場面。登る者と飛ぶ者だけが着く。
python itadaki.py  →  design/regions/<地方>_itadaki_ume.json（fill.py と同じ形。fill.py は先に置いた物として避ける）。hashi.py の後、fill.py の前に回す
場所は tools/fill/yama_itadaki.json（yama.py が決める）。頂の広さが足りない所は、足もとだけを平らに切る（S.shelf）。"""
import sys,os,json,math
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../../..'); sys.path[:0]=[ROOT+'/tools',ROOT+'/tools/fill']
import fill as F, yama_kyo as Y
from yama_kyo import pole,fire
PI=math.pi; T=[]; W_=(.80,.79,.74); R_=(.55,.14,.11); B_=(.20,.27,.36)
def top(x,z,name,arm,lore,story,shelf=6.):
    def w(f): T.append(dict(x=x,z=z,name=name,arm=arm,lore=lore,story=story,f=f,shelf=shelf)); return f
    return w
class Sc(F.Scene):
    """頂は狭いので、場面の道具の「重なるから置かない」を、手で決めた位置では使わない：置けなければその場所の地面にそのまま置く"""
    miss=None; lim=6.
    def put(s,/,m,u=0,v=0,a=None,**k):
        d=math.hypot(u,v); q=(s.lim-.5)/d if d>s.lim-.5 else 1.; u,v=u*q,v*q      # 平らに切った所から出さない
        r=super().put(m,u,v,a=a,**k)
        if r is None and m in s.W.size and not k.get('must'):
            k.pop('tol',None); r=super().put(m,u,v,a=a,tol=9,pile=1,**k); 
            if r is None: s.miss=(s.miss or [])+[m]
        elif r is None: s.miss=(s.miss or [])+[m]
        return r
    def foe(s,/,k,u=0,v=0,a=None,role='',y=None,**kw):
        r=super().foe(k,u,v,a=a,role=role,y=y,**kw)
        if r is None and y is None: r=super().foe(k,u,v,a=a,role=role,y=.03,**kw)
        return r
def deco(S,*L): [S.put(m,u,v,a=(q[0] if q else S.R(0,6.28)),**(q[1] if len(q)>1 else {})) for m,u,v,*q in L]
def boss(S,k,role,u=0,v=2.6,a=0): S.foe(k,u,v,a=a,role=role)
def gull(S,k='gull',n=5,R=13,up=9): S.life(k,0,0,n=n,fly=1,R=R,up=up)

@top(342,-2094,'世界の背の扉','nijuumon',('扉の敷居の字','「ここより先、海」。扉の両側に、同じ頂がある'),'この世で一番高い所に、扉だけがある。閉めたのは、向こう側の者だ')
def _(S): S.put('door',0,-.4,a=0,s=1.25,must=1,tol=3); boss(S,'knight','扉を背に立つ。開ける者を待っているのではなく、開くのを止めている'); deco(S,('candles',-2.2,-.2),('candles',2.2,-.1),('lantern_ground',2.7,.8),('bones',-3,1.6),('kutsu_small',.9,.9)); S.light(0,.6,2.6,r=15,c=(.6,.75,1.)); pole(S,-3.4,-1.8,h=5.6,w=3.4,hh=1.6,c=W_); S.at=(.1,-1.9,None)
@top(146,-2098,'空から落ちた大鐘','kaneiru',('鐘の腹の傷','隣の山から射た矢の跡が、同じ所に三つ'),'鐘楼から一番遠い山に、鐘が落ちている。運んだ者はいない。落ちた音も、誰も聞いていない',6.8)
def _(S): S.put('ookane',0,0,a=0,must=1,tol=3); S.light(0,.4,1.2,r=9); S.foe('ringer',.1,.3,a=0,y=.05,role='割れ目の奥で、舌に背を預けて座る。鳴らす者が来たら立つ'); boss(S,'archer','鐘の縁から、隣の峰を狙っている',3.6,2.6); deco(S,('arrows_ground',3.2,3.6),('chain_line',-3.6,1.8),('rope_tangle',-2.8,3.2)); gull(S,'crow'); S.at=(-.2,-.9,.05)
@top(-780,-2012,'伸び続ける枯れ松','nagareki',('松の木札','「枯れてから、三尺伸びた」。日付は、去年'),'葉は一枚も無い。それでも年に一度、枝が北へ伸びる')
def _(S):
    S.put('pine_dead',0,0,a=S.R(0,6),s=1.1,must=1,tol=3); [S.life('flag',u,v,y=y,w=1.3,h=.5,c=c) for u,v,y,c in((.9,.3,4.2,list(R_)),(-1.1,.4,6.1,list(W_)),(.4,-1.,8.,list(B_)))]; boss(S,'rootman','根もとで、松と同じ向きに傾いて立つ'); S.foe('iciclebat',2.6,-2.4,role='枝から垂れる氷に混じる'); deco(S,('lantern_ground',1.6,1.9),('branch_1',-2.8,2.2),('stool_pair',2.8,1.6),('roots_a',-1.8,-2.2,0,dict(s=.7))); S.light(1.6,1.9,.7,r=9); S.at=(-.9,1.6,None)
@top(-800,-1914,'山が被った顔','tagane',('彫り師の鑿帳','「目は最後に入れる」。最後の頁は、目の下書きだけで終わる'),'大像の頭だけが頂にある。胴を探しに下りた者は、山の形を見て、探すのをやめた')
def _(S): S.put('colossus_head',0,0,a=0,s=1.15,must=1,tol=3); boss(S,'hammerer','顔の布を、鑿で少しずつ薄くしている',.4,3.4,PI); deco(S,('tools_dig',2.9,2.4),('ladder_lean',-1.9,2.4,PI),('rubble_small',1.7,3.6),('stool_pair',-3.4,2.4)); fire(S,3.8,.6,h=22); S.foe('axe',-3.,3.2,a=1.6,role='欠けた石を並べ、顔の続きを組もうとしている'); S.at=(-1.9,1.6,None)
@top(-206,-2034,'担ぎ上げられた錨','junrei',('段数の控え','「一万と八段。降りる段は数えない」'),'錨を背負って登る行があった。頂に着いた錨は、これ一つしか無い',6.2)
def _(S): S.put('giant_anchor',0,-.4,a=.4,s=.72,must=1,tol=4); boss(S,'elite','錨の綱を、まだ肩に掛けたまま'); S.foe('monk',-3.2,1.2,a=1.4,role='段の数を唱える。数え終わるまで振り向かない'); deco(S,('chain_line',2.6,2.4,.8),('chain_line',3.8,5.,.6),('tsue',-1.6,1.9),('cairn',-3.4,-1.6),('shoe_one',1.1,3.7)); pole(S,3.2,-2.4,h=5.4,w=2.6,hh=1.2,c=R_); S.at=(.4,1.5,None)
@top(272,-1412,'舟の立つ頂','nimaiho',('平石の名','五つの舟に、名は四つ'),'海の見えない頂に、舟が五艘、舳先を空へ向けて立つ。帰って来られるよう、一番高い所に立てたのだ',6.5)
def _(S): S.put('fune_haka',0,0,a=0,must=1,tol=4); boss(S,'mourner','舟の輪の中を回り、一艘ずつに名を呼ぶ',.4,2.2); S.foe('diver',2.,-.6,a=-1.2,role='舟の陰に伏せる。名を呼ばれても答えない'); S.light(0,.6,1.,r=10); deco(S,('candles',-.8,.9),('oar_broken',-2.2,5.6)); gull(S); S.at=(0,0,.62)
@top(212,-1522,'雷の落ちる相輪','sentou',('焦げた誓い紙','「次に落ちたら、赦されたことにする」'),'雷に打たれれば罪が消えると聞いて登った者たちが、相輪を囲んで立ったまま焦げている')
def _(S): S.put('pagoda_stub',0,-.3,a=.3,s=1.15,must=1,tol=3); [S.put(m,u,v,a=math.atan2(-u,-v)) for m,u,v in(('saltman_a',2.4,1.),('saltman_b',-2.3,1.3),('saltman_c',-2.6,-1.3),('saltman_a',2.2,-1.8))]; boss(S,'headsman','焦げた者の列に立つ。落ちて来るのを、まだ待っている',.2,3.); S.life('spark',0,-.3,y=5.); S.life('smoke',0,-.3,y=4.6,h=24,s=1.); S.light(0,-.3,5.,r=14,c=(.55,.7,1.)); S.at=(1.,1.4,None)
@top(-396,-1580,'吹きさらしの玉座','oukan',('座面の擦れ','背もたれより、肘掛けの方が擦れている。座る者は、ずっと立とうとしていた'),'王になりたい者が、椅子を一番高い所へ運んだ。見下ろす国は、雲の下だった',6.2)
def _(S): S.put('throne',0,-.8,a=0,s=1.45,must=1,tol=3); boss(S,'chamberknight','椅子の主を待つ。登って来た者を、主かどうか確かめる'); pole(S,-2.4,-1.8,h=6.,w=3.,hh=1.8,c=R_); deco(S,('candles',1.2,-.4),('helmet',-1.1,.4),('bones',1.9,1.,.4),('banner',2.4,-1.8,0)); S.light(0,.4,1.6,r=10); S.at=(.9,.5,None)
@top(118,-1696,'風が歌う五枚の石','hibiki',('聴き手の座','平石に、二人ぶんの窪み。片方だけが深い'),'風の向きが変わると、五つの音の順が入れ替わる。順を覚えた者は、この山から下りられなくなった',6.8)
def _(S): S.put('fue_ishi',0,-.6,a=0,must=1,tol=4); boss(S,'monk','平石に座り、次の音を待っている',.2,2.8); S.foe('iciclebat',3.6,1.6,role='石の孔に巣を掛けた'); S.foe('icehusk',-3.8,2.2,a=2.4,role='音の止んだ時だけ動く'); S.life('dust',0,1,y=1.4); deco(S,('offering_grave',1.6,2.4),('lantern_ground',-1.4,2.)); S.light(-1.4,2.,.8,r=9); S.at=(-.8,3.2,None)
@top(874,-1442,'山を撃つ腕木','raijou',('撃ち手の帳','「当たった」。毎日、同じ山の名と、同じ一言'),'向かいの山が敵に見えた隊がいた。石は毎日届き、向かいの山は一度も撃ち返さなかった',6.8)
def _(S): S.put('nageishi',0,-.6,a=0,must=1,tol=4); boss(S,'hammerer','丸石を担ぎ、向かいの山を睨む',2.8,2.4); S.foe('archer',-3.,3.4,a=0,role='着弾を見張る。登って来る者は、撃ち返しに見える'); S.foe('axe',3.,-2.6,a=-1.5,role='綱を巻き直す'); deco(S,('rubble_small',3.4,3.8),('barrels',-3.4,-1.8),('rope_coil_2',-2.6,1.)); fire(S,-3.8,1.2,h=20); S.at=(-1.2,-.6,4.68)
@top(-2184,-598,'山へ登った沈み木','nagareeda',('幹の水の跡','根から三尺の所に、水の線。ここは海から百三十の高さ'),'沼の木が、根で歩いて登って来た。水を探して、逆の方へ来てしまった',6.2)
def _(S): S.put('mangrove',0,0,a=S.R(0,6),must=1,tol=4); boss(S,'reedknight','根の間に立つ。木が次に動く時、道を空けるため',.6,5.2); S.foe('reedhands',-4.4,2.6,role='根の先に生えた手。乾いて、水のある者を掴む'); S.foe('heron',4.4,1.2,a=.4,role='根もとの、もう無い魚を待つ'); deco(S,('roots_a',-3.8,-3.),('oke_te',3.6,3.6),('reed_stubble',4.6,-1.6)); S.life('firefly',0,1,n=12); S.life('flag',2.6,-1.,y=6.6,w=1.6,h=.6,c=list(B_)); S.at=(4.8,3.2,None)
@top(-2316,-312,'頂に沈んだ寺','kyoukai',('棟の内の刻み','「屋根が見えるうちは、沈んでいない」'),'岩の中へ、寺が沈んだ。残った屋根の下から、朝晩に鐘が聞こえると言う',6.8)
def _(S): S.put('tile_roof_sunk',0,-.4,a=.2,must=1,tol=4); boss(S,'monk','瓦に耳を付けている。下の鐘に合わせて打つ',0,4.2); S.foe('monk',-4.8,1.4,a=1.2,role='同じ経の、違う行を唱える'); S.foe('ringer',4.6,-.8,a=-1.2,role='聞こえた鐘の数だけ撞く'); deco(S,('offering_grave',2.2,4.4),('candles',-1.8,3.8),('candles',1.2,3.9)); S.light(0,3.8,.8,r=11); S.life('smoke',-1.8,3.8,h=14,s=.7); S.at=(.2,1.2,2.6)
@top(594,-1010,'水の来ない噴水','hatamae',('縁石の字','「水は、下から上へ流れる日がある」。日付が、三つ並ぶ'),'裂け目から潮が吹き上がった日、ここまで水が来た。その日のために、人は噴水を据えた',6.8)
def _(S): S.put('fountain',0,-.6,a=.2,must=1,tol=4); boss(S,'chamberknight','縁に立ち、裂け目の底を見下ろしている',.4,3.8); S.foe('cormorant',-3.8,2.4,role='乾いた縁で羽を干す'); S.foe('ama',3.9,1.6,a=-1.,role='水が来たら、最初に潜る'); deco(S,('oke',2.4,3.4),('oke_2',-2.6,3.2),('kutsu_small',1.6,4.2)); pole(S,-4.2,-2.6,h=5.4,w=2.4,hh=1.1,c=B_); S.at=(3.2,-3.,None)
@top(858,-632,'最後の席の屋根','sokonashi',('席の札','十二の席に、十一の名。一枚だけ、裏返してある'),'屋根の落ちた広間で、宴が続いている。客は来た順ではなく、帰れなくなった順に座る',7)
def _(S): S.put('roof_ruin',0,-1.6,a=0,must=1,tol=4); [S.put('table',u,3.4,a=PI/2 if k else 0,s=1.3) for k,u in enumerate((-1.6,.2,2.))]; [S.put('chair_broken',u,v,a=a) for u,v,a in((-1.4,4.7,PI),(1.9,4.8,PI),(.3,2.1,0))]; S.put('candles',.2,4.4); S.light(.2,3.6,1.3,r=12); [S.foe(k,u,v,a=a,role=r) for k,u,v,a,r in(('knight',-3.6,4.4,1.4,'上座の者。立つ時は、宴が終わる時'),('axe',3.8,4.,-1.4,'杯を伏せたまま、注がれるのを待つ'),('mourner',.4,6.2,PI,'空いた席へ、まだ杯を並べる'))]; S.life('smoke',-3.,-3,y=3,h=20,s=1.); S.at=(1.4,6.,None)
@top(1646,324,'日を溶かす坩堝','hiiyumi',('炉主の計り','「日の重さ、量れず。温度、足りず」'),'落ちた日を拾った、と言う鍛冶がいた。頂で溶かし、空へ打ち上げ直すつもりだった')
def _(S): S.put('crucible',0,-.6,a=0,must=1,tol=3); S.life('fire',0,-.6,y=2.9,s=1.3); S.life('smoke',0,-.6,y=4.,h=40,s=2.); S.light(0,-.4,3.6,r=18,c=(1.,.45,.15)); boss(S,'hammerer','坩堝の前に立つ炉主。冷めるのを恐れている',.3,3.2); S.foe('emberbird',-3.2,1.4,role='落ちた火の粉を食べに来る'); S.foe('cinderfly',2.8,1.8,role='坩堝の縁を回る'); deco(S,('slag',-3.,-2.6,0,dict(s=.6)),('woodpile',3.4,-1.4),('barrels',-3.6,3.)); S.at=(2.4,3.6,None)
@top(350,-2398,'山の上の潮見の柱','suitetsu',('一番上の目盛り','背丈の倍の高さに、新しい線が一本。まだ乾いていない'),'潮の高さを測る柱が、海から百の高さに立つ。立てた者は、必要になると知っていた')
def _(S): S.put('measure_pillar',0,-.4,a=0,s=1.9,must=1,tol=3); boss(S,'diver','柱の線を、指で確かめている。濡れている',.3,2.2); S.foe('icehusk',-2.8,.8,a=1.2,role='線の下に立ち、まだ沈んでいないと言い張る'); deco(S,('ladder_lean',1.1,.7,PI),('net_heap',2.8,1.4),('boat_half',-3.,-1.8,.4),('stool_pair',2.6,-1.8)); S.life('drip',0,-.2,y=5.); S.light(1.,.6,3.,r=12,c=(.5,.75,.95)); pole(S,3.4,-2.6,h=5.,w=2.2,hh=1.,c=B_); S.at=(-.9,.8,None)
@top(-114,-1200,'頂に敷いた寝床','nami_makura',('枕の下の紙','「ここなら、起こしに来るのも大変だろう」'),'眠れない者が、一番静かな所を探して登った。四隅の灯を消す者がいないので、まだ夜にならない')
def _(S): S.put('bed',0,0,a=0,s=1.5,must=1,tol=2); [S.put('lantern_post',u,v,a=math.atan2(-u,-v)) or S.light(u*.8,v*.8,3.,r=9) for u,v in((2.2,2.),(-2.2,2.),(2.2,-2.),(-2.2,-2.))]; S.put('moufu',.3,.2,y=.3); boss(S,'icehusk','寝床の中から起き上がる。眠っていたのではない',.2,2.6,PI); S.foe('elite',-3.4,3.4,a=2.4,role='眠る者の番。物音を立てた者から斬る'); S.life('moth',0,0,n=10); deco(S,('tansu',-3.2,-.4),('kutsu_small',.9,1.2)); S.at=(.2,-1.6,None)
@top(-1566,1328,'空へ伸びる桟橋','kuiuchi',('杭の数','九十九本。百本めの穴が、宙に開いている'),'桟橋の杭は、死んだ年寄りの数だけ打つ。海に場所が無くなり、続きを山の上に架けた',6.2)
def _(S): S.put('jetty',0,1.8,a=0,must=1,tol=6); S.put('boat',2.9,-1.4,a=.4,tol=2); boss(S,'elite','桟橋の先で、来ない舟を待つ',.2,5.,PI); S.F_[-1].update(Y=S.W.H(S.x,S.z)+1.75) if S.F_ else None; S.foe('netter',-2.8,-1.2,a=.6,role='空へ網を打つ'); deco(S,('rope_coil_2',2.4,-3.),('net_heap',-3.2,.8),('ferry_post',-2.,-3.)); S.life('flag',1.5,6.4,y=4.6,w=2.4,h=1.,c=list(R_)); gull(S); S.at=(-.6,5.8,1.75)
@top(-46,-2316,'海へ向く合唱','futae_no_uta',('歌詞の紙','同じ節が二度。二度目だけ、名の所が空いている'),'十二人が海へ向いて立ち、歌の形に口を開けて凍っている。声だけが、まだ終わっていない',6.8)
def _(S): S.face(S.sea); [S.put(['saltman_a','saltman_b','saltman_c'][k%3],-3.6+1.44*(k%6),-1.2-1.3*(k//6),a=S.R(-.1,.1),s=1.05 if k<6 else 1.2) for k in range(12) if k not in(2,9)]; S.foe('mourner',-.72,-1.2,a=0,role='列に混じって歌う。近づくと、一人だけ節が止まる'); S.foe('mourner',.72,-2.5,a=0,role='後ろの列の、息の白い者'); boss(S,'ringer','歌の前に立つ。振る手だけが動く',0,2.,PI); deco(S,('candles',-2,1.2),('candles',2,1.3),('lantern_ground',0,3.6)); S.light(0,3.6,.8,r=12); pole(S,4.4,-3.,h=5.2,w=2.2,hh=1.,c=W_); S.at=(.2,3.2,None)
@top(1592,1814,'帰りの旗柱','tomurai',('綱の結び','四本の綱に、四つの村の結び方。どの村も、もう無い'),'海から帰る者が最初に見る旗。見つけて帰った者より、見つけられるまで振った者の方が多い',9)
def _(S): S.put('hata_bashira',0,0,a=0,must=1,tol=4); S.life('flag',0,0,y=8.6,w=3.8,h=1.7,c=list(R_)); boss(S,'knight','柱の下で、旗の向きだけを見ている',.6,3.8); S.foe('spear',-5.,3.2,a=1.6,role='綱を握る。放せば旗が倒れる'); S.foe('spear',5.,-3.2,a=-1.6,role='反対の綱を握る。相手の顔は見たことが無い'); fire(S,-3.4,-3.4,h=26,big=1); deco(S,('offering_grave',1.8,2.),('oar_broken',-1.6,2.6),('barrels',4.4,3.2)); gull(S,'gull',6,16,11); S.at=(-.9,1.8,None)
@top(946,1954,'立ったままの塩掻き','isobari',('子の銛の名札','「これを抜いたら、大人」'),'海を見張っていて塩になった一家。背の順に並び、一番小さい者だけ、台に乗っている')
def _(S): S.face(S.sea); S.put('salt_pillar',-2.6,-2.2,a=.4,must=1,tol=3); S.put('salt_pillar',2.8,-2.6,a=2.,s=.8,tol=3); [S.put(m,u,v,a=S.R(-.12,.12),s=s) for m,u,v,s in(('saltman_a',-1.5,.4,1.12),('saltman_b',-.4,.5,1.),('saltman_c',.6,.4,.9),('saltman_b',1.5,.5,.62))]; boss(S,'saltstatue','一家の列の、数に入っていない一人',2.7,1.2); S.foe('backpullers',-3.2,3.,role='塩の桶を引く。離れられない'); S.foe('saltcrab',2.6,4.,role='落ちた塩を負う'); pole(S,-4.,1.2,h=5.2,w=2.4,hh=1.,c=W_); S.life('salt',0,1); S.at=(1.5,1.6,None)
@top(-1102,-2224,'降ろされない檻','kanemuchi',('番の申し送り','「三つめの檻は空。数には入れておけ」'),'見せしめは、見る者のいる所に吊る。見る者のいない頂に吊られたのは、何を見たからか',6.2)
def _(S): S.put('ori_bashira',0,-.4,a=0,must=1,tol=4); boss(S,'headsman','檻の下で、開いた戸の持ち主を待つ',.2,3.2); S.foe('iciclebat',-3.,1.4,role='檻の底から垂れている'); S.foe('icehusk',2.8,-2.6,a=0,role='檻から落ちた者。鎖が、足に付いたまま'); deco(S,('chain_line',2.4,1.8,.6),('bones',-1.8,2.2),('kutsu_small',1.2,2.4)); S.life('crow',0,0,n=6,fly=1,R=8,up=12); S.light(0,.6,4.,r=10); S.at=(0,-.4,7.42)
@top(136,-2366,'攻める城の無い櫓','jouheki',('攻め手の図','城の絵は細かく、場所の所だけが白い'),'城が見つかるまで運べと言われ、ここまで押した。頂に着いて、もう先が無いことを知った',6.8)
def _(S): S.put('seme_yagura',0,-.6,a=0,must=1,tol=4); S.foe('archer',0,-.2,a=0,y=9.1,role='一番上の床から、見えない城を探す'); boss(S,'elite','車輪に楔を打ち直している。明日、また押すため',2.8,3.); S.foe('axe',-3.2,2.,a=1.,role='押し手の一人。肩に、木の跡'); fire(S,-3.6,-2.8,h=20); deco(S,('wheel',3.6,-1.),('arrows_ground',-1.4,4.4),('barrels',3.6,-3.)); S.life('flag',1.6,-1.6,y=11.2,w=2.2,h=1.,c=list(R_)); S.at=(.4,-.8,9.12)
@top(-2266,1220,'空の魚を獲る網','amibiki',('網元の言い分','「魚は、水が引く前に上へ逃げた」'),'山の上に網を張り、霧の中の魚を待つ家がある。網には毎朝、何かの鱗が付いている',6.8)
def _(S): [S.put(m,u,v,a=a,must=k==0,tol=2.) for k,(m,u,v,a) in enumerate((('net_wall',0,-3.6,0),('net_wall',-3.9,-1.4,1.25),('net_wall',3.9,-1.4,-1.25),('net_rack',-3.6,3.,.8)))]; S.put('boat_covered',2.8,2.4,a=.5); S.put('fish_rack',.2,-1.6); S.put('beacon_mark',-.2,-4.8,s=1.4); S.life('flag',-.2,-4.8,y=6.,w=2.2,h=.9,c=list(B_)); boss(S,'netter','網の口で、霧が濃くなるのを待つ',.3,1.4); S.foe('heron',-1.8,3.8,role='網の端を狙う'); S.foe('ashi_kawauso',2.,-.6,role='網の鱗を舐める'); S.life('firefly',0,0,n=8); S.at=(0,-2.8,None)
@top(2006,1298,'日と月の石の輪','ryoumen',('横石の裏','片面に日、片面に月。欠ける日だけ、二つが重なる'),'日蝕の日に使う輪。罪人が中に立ち、執行人が中に立ち、次の年は、誰も来なかった',7.5)
def _(S): S.put('ishi_wa',0,0,a=0,must=1,tol=5); boss(S,'headsman','輪の真ん中。欠ける日を待っている',0,.6); S.foe('ashghoul',-3.4,-1.8,role='輪の中の灰を掻く'); S.foe('ashghoul',3.2,2.6,role='輪の外へ、灰を捨てる'); S.life('ash',0,0,y=2.); S.life('smoke',0,-1.6,h=30,s=1.3); S.put('bones',1.8,1.2); S.put('candles',-1.2,-1.2); S.light(0,-1.,1.2,r=12); S.at=(0,-1.8,None)
@top(1278,-932,'書を捧げる女','kakitsume',('石の書','頁は四つ。四つとも、違う者の遺言の続き'),'海へ書を差し出す石の女。返事は一度だけ来た。裂け目の底から、同じ字で',6.8)
def _(S): S.face(S.sea); S.put('statue',0,-1.2,a=0,s=1.5,must=1,tol=3); boss(S,'sumi','像の足もとに溜まった墨。書かれる前の字の形で立つ',.4,2.4); S.foe('cormorant',-3.4,1.2,role='像の肩から下りて来る'); S.foe('mourner',3.2,2.4,a=-1.4,role='書を読み上げる。四人ぶんの声で'); deco(S,('table',1.9,.8,.3),('candles',1.5,1.8),('book_stand',-1.8,1.),('offering_grave',-1.2,2.)); S.light(1.5,1.4,1.,r=10); pole(S,-3.8,-2.8,h=5.2,w=2.4,hh=1.1,c=W_); S.at=(-.6,1.4,None)

def run():
    import numpy as np
    I=json.load(open(ROOT+'/tools/fill/yama_itadaki.json')); regs=F.NAMES+[r+'_itadaki' for r in F.NAMES]; W=F.World(ROOT+'/game',regs=regs); lv={r['id']:r.get('level',2) for r in json.load(open(ROOT+'/design/world.json'))['regions']}; by={r:[] for r in F.NAMES}; n=0; seen=set()
    for t in T:
        q=min(I,key=lambda q:math.hypot(q[0]-t['x'],q[1]-t['z'])); d=math.hypot(q[0]-t['x'],q[1]-t['z'])
        if d>40: print('頂が動いた',t['name'],round(d)); continue
        j,i=W.ij(q[0],q[1]); r=6; p=W.h[j-r:j+r+1,i-r:i+r+1]; a,b=np.unravel_index(p.argmax(),p.shape); x,z=(i-r+int(b))*2-2560.,(j-r+int(a))*2-2560.; reg=q[3]
        k=dict(name='頂：'+t['name'],slope=(0,62),mid=0,deep=0,r=11,lure='頂の一つだけの物',story=t['story'],do='登るか飛んで着く',gain='武具'); s=Sc(W,k,x,z,n+11,reg,n,n); s.lim=t['shelf']; s.id=f'itadaki_{reg}_{n}'; s.lv=lv.get(reg,2)+1; s.face(s.down if s.slope>3 else s.sea)
        try:
            rim=lambda R:max(abs(s.H(math.sin(c)*R*q,math.cos(c)*R*q)-s.H(0,0)) for c in np.arange(0,6.28,.4) for q in(.5,1))
            for dh in(0,-1.5,-3,-4.5,-6,-8):      # 尖った頂は、盛るだけでは足りない（整地は10mまで）ので、少しずつ頭を削る
                s.ground('flat',0,0,t['shelf']+.6,dh,e=3.6)
                if rim(t['shelf']-.2)<.35: break
                s.undo(); s.und=[]; s.Gr=[]
            else: s.ground('flat',0,0,t['shelf']+.6,-5,e=3.6); print('平らにならない',t['name'],round(rim(t['shelf']-.2),1))
            t['f'](s); u,v,y=s.at; assert t['arm'] in F.ARS,t['arm']; s.arm([t['arm']]); s.item('lore',t['lore'][0],u+1.,v+.4,t['lore'][1],**({'y':y} if y is not None else {})); s.item('echo','頂に残った銭',u+(.4 if y is not None else 1.6),v+(.3 if y is not None else -.8),520,**({'y':y} if y is not None else {}))
            if not s.arms: print('武具が置けない（先に使われている）',t['name'],t['arm'])
        except F.Fail as e: s.undo(); print('置けない',t['name'],e); continue
        g=[abs(W.H(x+b_['x'],z+b_['z'])-W.H(x,z)) for b_ in s.B]; miss=(s.miss or []); nob=sorted(k.get('nobody',())); print('%-10s %s (%.0f,%.0f) h%.0f 物%d 敵%d 足もとの差%.1f %s%s'%(t['name'],reg,x,z,W.H(x,z),len(s.B),len(s.F_),max(g),miss or '',nob or '')); by[reg].append(s); n+=1; W.C.append((x,z)); W.F+=[(x+f['x'],z+f['z'],f['k']) for f in s.F_]
    for r,S in by.items():
        f=ROOT+f'/design/regions/{r}_itadaki_ume.json'; json.dump(dict(id=r,fill=1,note='yama_src/itadaki.py が書く。手で直さない',ground=[g for s in S for g in s.Gr],sites=[s.out() for s in S]),open(f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(f+'.t',f)
    print('頂',n)
if __name__=='__main__': run()
