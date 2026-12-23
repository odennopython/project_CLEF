import json,math,re,sys,collections,numpy as np
from sim import *; import c; import a1,a2,a3,a4,a5,a6,a7,a8,a9,a10,a11,a12; from paths import P
from b1 import BOSS; import b2
S=c.SITES; BY={s['id']:s for s in S}; g=lambda i:BY['kuro_'+i]
# ---- 場所の直し
def mv(i,x,z): g(i).update(x=x,z=z)
mv('bell_gake',2156,1191); mv('bell_kita',1683,-861); mv('bell_kama',1912,-322); mv('bell_ura',1168,462); mv('bell_kata',1640,1046)
mv('bell_michi',1876,728); mv('b_hien',1870,800); mv('bell_ware',1284,398); mv('b_dora',1245,354); mv('b_futa',1320,452); mv('b_kyo',1546,664); mv('b_tako',1893,1482); mv('b_yado',2022,1546); mv('bell_nami',1957,1514); mv('bell_fuchi',1800,-290); mv('b_odori',1612,984); mv('b_kata',1682,1104); mv('bell_shimo',1446,-1150); mv('b_kana',1500,398); mv('bell_iso',1132,-4); g('yuke')['foes'][0]['x']=30.
for s in S:
    if s['kind']=='boss': s['foes'][0]['z']=-3.
g('sunanobe')['foes'][0]['z']=48; g('m_ushiburo')['ground'][0]['y']=2.2
# ---- 敵の名を図鑑に合わせる
MAP=dict(kuro_fuigo='bellowsman',kuro_yukumi='founder',kuro_sunagani='slagcrab',kuro_yuhebi='sandfin',kuro_hikiushi='ironbull',kuro_tobi='emberbird',kuro_tsuchi='hammerer',kuro_haifuse='ashghoul',knight='kuro_futamochi')
for s in S:
    for f in s['foes']: f['k']=MAP.get(f['k'],f['k'])
def ov(i,n,k,role=None,**kw): f=g(i)['foes'][n]; f['k']=k; f.update({'role':role} if role else {},**kw)
def add(i,t): g(i)['foes']+=c.F(t)
ov('m_kaimen',0,'crabhelm','舌を囲む兜'); ov('m_kaimen',1,'crabhelm','舌を囲む兜'); ov('m_kaimen',2,'crabhelm','舌を囲む兜'); ov('m_kaimen',3,'tiderider','波の線を走る')
ov('m_hikishio',0,'crabhelm','通路を列で巡る'); ov('m_hikishio',1,'crabhelm','通路を列で巡る'); ov('m_hikishio',2,'slagcrab','台の下から鋏を出す')
ov('m_michihi',0,'tiderider','轍の外を往復する'); ov('m_kitanoshita',0,'tubeworm','近道の熱い泥'); ov('m_kitanoshita',1,'tubeworm','近道の熱い泥'); ov('hinoshio',2,'slagblob','潮だまりへ戻る')
ov('m_denki',2,'bellowsman','雲を吹き上げる'); ov('m_ibushi',3,'bellowsman','湯気を足す'); ov('m_nagareki',0,'crabhelm','蓋を被ってみる')
ov('m_kagamidate',0,'obsidian','盾を磨く'); ov('m_kagesumi',2,'obsidian','輪の要'); ov('m_furui',0,'rigger','塔の縄'); ov('m_makimodoshi',1,'rigger','鎖を伝う'); ov('m_hiuchi',1,'cindergoat','段の端を跳ぶ'); ov('m_tedama',2,'cindergoat','坂の端で待つ'); ov('m_netsuki',2,'cindergoat','糸の岩に立つ')
ov('m_dekunobo',1,'smithpair','見て真似る夫婦'); ov('m_hodohodo',2,'kilnwalker','冷えた焚き口'); ov('m_sumiyama',3,'cinderfly','熾に集まる'); ov('m_hikiri',2,'glasswing','笛の音で飛ぶ'); ov('m_hibuse',1,'slagblob','湯道を戻る'); ov('m_kudari',2,'wheelrider','坂を回り続ける'); ov('m_hashike',2,'bonegull','帆柱の上'); ov('m_hibiki',1,'glasswing','穂の間を飛ぶ'); ov('m_haicho',3,'bonegull','灰に乗る'); ov('m_shio_hashira',1,'tubeworm','穴の口に生える')
ov('m_akaisuna',2,'smithpair','見届け人'); ov('m_hoshiami',1,'cinderfly','網の裏の火'); ov('m_ochikaji',2,'cindergoat','落ちた梁に立つ'); ov('m_sakasu',0,'wheelrider','輪に入って回る',x=0,z=2.5); ov('m_yukata',2,'cindergoat','向こう岸の岩'); ov('m_takara',0,'x') if g('m_takara')['foes'] else None
add('m_kagerou_michi','cindergoat -4,2,1 段の端を跳ぶ'); add('m_nanae','ringer -8,-3.5,2 祈りの合図の鈴;L'); add('m_hibachi','ringer -8,-1,1 合図の鈴;H'); add('m_haka_kazari','cinderfly 4,5,3 砂の熱に寄る;L'); add('m_iwafude','bonegull 4,-1,3 岩の頭に並ぶ'); add('m_sokobiki','slagblob 7,3,3 湖から這い上がる;L'); add('m_kamome','emberbird -4,-1,2 本当の卵を狙う;L'); add('m_warn_kita','hound 8,6,3 戻らない主を待つ;kneel'); add('entotsu','emberbird 10,8,3 火の無い塔に巣;H | axe -12,10,1 薪を割る;L'); add('m_kohaku','slagblob 4,5,3 筒に溜まる;H'); add('m_susu_kabe','obsidian -4,-5,1 煤を磨く;H'); add('m_oki_hana','bonegull 4,4,3 洲に並ぶ;H'); add('m_shimanagi','crabhelm 0,3,3 兜を取り替える;L'); add('m_tsubo','sandfin -6,6,2 棚の下の砂;H'); add('m_hatsuyuki','bonegull -4,5,2 灰をついばむ;L'); add('m_haibune','ashghoul 6,3,4 舟の跡に潜る;L'); add('m_kirihashi','rigger -6,-5,1 綱を繕う;H'); add('m_yane','tubeworm -7,2,1 岩の熱い側'); add('m_ishihashi','glasswing 2,6,3 窪みの光に来る;L'); add('m_hiyoke','kuro_tako 4,-7,3 面の向きを写す;H'); add('m_takoito','kuro_tako -8,-3,1 糸を張る;L'); add('fuchi','cindergoat -8,4,2 縁を歩く'); add('m_tomeishi','slagblob -7,-2,1 溝を戻る;L'); add('m_kumonoue','rigger 5,6,3 縦穴の縄;L'); add('m_ishigumi','cinderfly 5,5,3 鍋の火に寄る;L'); add('m_futami','tiderider -8,-6,1 杭の先を往復;H'); add('m_tsumeato','sandfin 5,6,3 溝の下の砂;L'); add('m_awase','obsidian 0,4,3 七人目の後ろ;H'); add('m_nagasho','tiderider 7,5,4 波の線を走る;H'); add('m_kubomi','obsidian -6,4,2 逃げ水に紛れる;L'); add('m_mino','kuro_tako 8,-3,4 蓑の上に降りる;H'); add('m_naritsuchi','kuro_warekane 5,4,3 足跡の主;L'); add('m_rasen','kuro_rokkaku -8,-5,1 数が合わない柱;L')

for n,x,z in((3,-24,-6),(4,-26,2)): g('m_kaigara')['foes'][n].update(x=x,z=z)
g('m_hikishio')['foes'][2].update(x=5,z=-4,y=2.0); g('m_oki_hana')['foes'][1]['y']=3.; g('m_nanae')['foes'][-1].update(x=-19,z=2)
[f.update(y=3.) for f in g('minato')['foes'] if f['k']=='rigger' and f.get('tide')=='high']
g('m_oki_hana')['ground']=[dict(x=-14-16*n,z=3+5*n,r=11,y=-.85,abs=True,e=9) for n in range(6)]+g('m_oki_hana')['ground']; g('m_oki_hana')['foes'][1].update(tide='low')
mv('m_shio_hashira',2303,-38); mv('m_yamawari_ato',1966,-474)
g('b_yado')['ground']=[dict(x=-24-13*n,z=-11-8*n,r=8,y=2.5,abs=True,e=9) for n in range(3)]+g('b_yado')['ground']
g('m_kaimen')['ground']=[dict(x=-13*n,z=-13*n,r=9,y=2.15,abs=True,e=9) for n in range(1,5)]+[dict(x=0,z=0,r=10,y=2.15,abs=True,e=8)]
g('m_kaigara')['ground'][0].update(y=1.55,abs=True)
g('m_hikishio')['foes'][2]['y']=3.2
# ---- 鉱車の跡・主道沿いの物
# ---- 言葉の直し（制服を外す）
REP=[('盾の騎士','炉蓋持ち'),('縁の巨人へ向かうか','縁の石切りへ向かうか'),('骨の境で巨人が立ち上がる','骨の境で大柄な見回りが立ち上がる'),('巨人','石負い'),('溺れ兵','溺れた者'),('兵士','人夫'),('兵','人夫'),('鳶','熾鴉'),('湯道蛇のために','砂鰭のために'),('湯道蛇','砂鰭'),('蛇は冷えて動かず、固まった背が隣の家への橋になる','砂が濡れて砂鰭は浮き上がり、打ち上がった背が隣の家への橋になる'),('床下の砂を蛇が走る','床下の砂を砂鰭が走る'),('蛇がその真下へ来る','砂鰭がその真下へ来る'),('根もとが出て、泥に伏せた者が輪で囲んでいる','根もとが出て、兜が三つ、輪になって囲んでいる'),('風で舌がうなり、泥が泡を返す／泡の数と敵の数を合わせてしまう／泡を先に突くか','風で舌がうなり、兜がかたかた鳴る／中に人が居るのか、数えてしまう／兜を先に脱がせるか'),('台の間を泥の者が巡る','台の間を、兜が列になって巡る')]
def tr(o):
    if isinstance(o,str):
        for a,b in REP: o=o.replace(a,b)
        return o
    if isinstance(o,list): return [tr(v) for v in o]
    if isinstance(o,dict): return {k:(tr(v) if k not in('id','k','m','tide') or isinstance(v,(dict,)) else v) for k,v in o.items()}
    return o
for n,s in enumerate(S): t=tr(s); s.clear(); s.update(t)
for s in S:
    if s['id'] in('kuro_iki',):
        for k in('hook','idea','story'): s[k]=s[k].replace('盾','蓋')
        for b in s['beats']:
            for k in('see','hear','feel','decide'): b[k]=b[k].replace('盾','蓋')
        s['idea']=s['idea'].replace('敵の蓋','蓋持ちの蓋'); s['foes'][0]['named']='蓋持ちのイワオ'
        for i in s['items']: i['name']=i['name'].replace('盾','蓋')
# ---- 岩は実物から取った形へ（同じ形が続かないよう、場所で選ぶ）
POOL=dict(rock3=['greyrock_1','greyrock_2','greyrock_3','greyrock_4','greyrock_5','greyrock_6','boulder_e'],rock2=['boulder_a','boulder_b','boulder_c','boulder_d'],rock1=['boulder_a','boulder_b','boulder_c']); FAC=dict(rock3=.72,rock2=1.05,rock1=.95)
for s in S:
    last=None
    for n,b in enumerate(s['build']):
        m=b['m']
        if m in POOL:
            sc=b.get('s',1)
            if m=='rock1' and sc>=1.9: q=['face_b','face_a'][int((c.jit(s['id'],n)+1)*.999)]; f=.30
            else:
                p=[q for q in POOL[m] if q!=last]; q=p[int((c.jit(s['id'],n,m)+1)*.4999*len(p))]; f=FAC[m]
            last=q; b['m']=q; b['s']=round(sc*f,2); b['sink']=round(b.get('sink',.1)+.1*sc,2)
        elif m=='pine_dead' and b.get('s',1)<=.25: b['m']='stump_a' if n%2 else 'stump_b'; b['s']=round(b['s']*5,2)
        elif m=='cliff': b['m']='cliff_a' if n%2 else 'face_a'
paths=[dict(id='kuro_p_'+i,w=w,slope=m,p=invert(W).tolist()) for i,w,m,W in P]
R=dict(id='kuro',name='黒砂の炉浜',thesis='熱と風を、よける物から使う物へ変える。引けば地が焼け、満ちれば蒸気と風が立つ。噴き出す孔と注ぎ口と坂を、敵の背中に合わせる',rules=['引けば火、満ちれば湯気。潮が土地の息を入れ替える','噴気は三つ鳴ってから吹き、敵も自分も物も同じだけ運ぶ','鐘を打つたびに砂丘が一歩あるく','この土地の者は声を鐘に入れた。金物の鳴り方で次の手を知る'],note='生成: design/regions/kuro_src/gen.py。文と配置は全て手で書いた物で、生成は座標の検査と書き出しだけ。mech の型は design/bosses/kuro.json の mechanics',paths=paths,sites=S)
if __name__=='__main__': 
    import fix,scat; fix.shift(R); fix.run(R,write=scat.add)
