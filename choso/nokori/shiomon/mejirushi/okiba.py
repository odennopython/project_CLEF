"""目印ごとの置き場：拠点・部品・置く所（拠点から x、絶対の高さ y、拠点から z、向き、rx、rz）・外す物"""
import math,json,os
UGOKU=1
# 旗：種類・x・地面の高さ・z・向き・布（横木の両端の横, 前, 高さ, [[横木の上の割合, 幅, 丈, 色, 仕立て 1破れ 2片方が外れた 3継ぎ 4縞]…]）。life の line が、風で揺らす
_AI,_SARASHI,_KASU=[.15,.19,.25],[.47,.44,.37],[.30,.27,.22]
HATA=[('a',-44.,.30,-16.,1.72,(-.93,.98,.19,5.76,[[.46,1.42,3.3,_AI,1],[.93,.26,2.1,_KASU,1]])),('b',-44.,2.95,1.33,1.45,(-.30,1.46,.14,5.44,[[.44,1.12,2.7,_SARASHI,3],[.88,.22,1.5,_AI,1]])),('c',-44.,.30,10.,-2.6,None),('b',24.,7.6,-9.5,2.95,(-.30,1.46,.14,5.44,[[.42,1.15,2.2,_AI,2]])),('a',8.,7.6,-9.5,.35,(-.93,.98,.19,5.76,[[.40,1.10,2.7,_SARASHI,4],[.84,.42,1.7,_AI,2]]))]
def _toride(s,th=math.radians(9),ugoku=1):          # th：棺の側（北）が下がる傾き
    gx,gz=-27.,-6.;a=4.7124-.1927;y=3.6;PV=39.0;LA=14.5     # 梁だけ、街道の正面へ 11度向ける
    c,sn=math.cos(a),math.sin(a);W=lambda lx,lz:(gx+lx*c+lz*sn,gz-lx*sn+lz*c);L=[('shio_hakari_oroshi',-18.37,y,-19.42,0,0,0),('wallb',-26.96,y-.45,-18.95,1.5708,0,0),('wallb',-26.98,y-.52,-14.9,4.7124,0,0),('shio_hakari_mon',gx,y,gz,4.7124,0,0),('shio_hakari_hashira',gx,y,gz,4.7124,0,0),('shio_hakari_hari',gx,y+PV,gz,a,0,th)];h=[('shio_hakari_hata_'+k,x,gy,z,q,0,0) for k,x,gy,z,q,_ in HATA]+[('torch',-22.4,y,z,0,0,0) for z in(-11.4,-.6)]
    if ugoku: return L[:5]+h                  # 梁と皿は仕掛け（mech/tenbin.js）が持つ
    for n,s_ in(('shio_hakari_shio',1),('shio_hakari_hitsugi',-1)): x,z=W(s_*LA*math.cos(th),0);L.append((n,x,y+PV+s_*LA*math.sin(th),z,a,0,0))
    return L+h
# 迷路の中：塩の列13（引き潮だけ立つ）を溶けた壁へ、石壁の辻に角柱、袖の壁4、石壁の低い所に寄せた塩5
_SIO=[('v',-2,-2),('v',-2,-1),('v',0,-2),('v',1,-1),('v',2,-1),('v',2,0),('v',-1,2),('h',-1,2),('h',0,2),('h',1,-3),('h',1,0),('h',2,0),('h',2,1)]       # (縦・横, 線の番号, 升)
def _sio(k,i,j): return (i*9.,j*9.+4.5,1.5708) if k=='v' else (j*9.+4.5,i*9.,0.)
def _naka():
    L=[]
    for n,(q,g) in enumerate(zip('adgkbhceljfim',_SIO)): x,z,a=_sio(*g);L.append(('shio_toke_'+q,x,3.0,z,a+(math.pi if n%2 else 0),0,0,4))
    for n,x,z,a in(('n',-24.8,-4.7,.12),('p',-4.6,2.7,1.45),('o',13.4,-6.6,1.7),('n',-24.7,14.0,3.2)): L.append(('shio_toke_'+n,x,3.0,z,a,0,0,4))
    for n,x,z,a in(('p',-18.95,4.6,1.62),('o',-13.4,-.95,.06),('n',-.9,-4.4,1.5),('p',-13.3,-9.9,3.2),('o',13.6,-9.95,3.05)): L.append(('shio_toke_'+n,x,2.75,z,a,0,0,4))
    for n,(i,j) in enumerate([(-2,0),(-2,1),(-1,-2),(-2,-1),(-1,-1),(-1,0),(-2,2),(-1,2),(0,-1),(0,0),(0,1),(-1,1),(1,-2),(2,-2),(1,1),(1,2),(2,-1),(1,-1),(2,1)]): L.append((f'shio_tsuji_{(n*2+n//3)%3}',i*9+.05*((n*7)%5-2),3.0,j*9+.05*((n*3)%5-2),1.5708*((n*5+n//4)%4)+.04*((n*11)%5-2),0,0,0))
    return L
def _meiro_site(s):
    q=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/kitc/tsurube.json'));a=_meiro(s)[0][4];W=lambda x,z:(round(30+x*math.cos(a)+z*math.sin(a),2),round(10-x*math.sin(a)+z*math.cos(a),2));x,z=W(q['x'],q['z'])
    s['mech']=[m for m in s['mech'] if m.get('id') not in('shio_maze_tsurube','shio_maze_kuruma')]+[dict(id='shio_maze_tsurube',type='tsurube',x=x,z=z,a=0,buhin='shio_mukashi_oke',y0=.42,y1=q['y1'],yt=q['yt'],tooi=420),dict(id='shio_maze_kuruma',type='mawaru',**dict(zip('xz',W(q['kx'],q['kz']))),a=round(a,4),y=q['ky'],buhin='shio_mukashi_kuruma',byou=11,tooi=700)]
    for i in s['items']:
        if i['id']=='shio_maze_chart': i['x'],i['z']=W(2.4,-3.7);i['y']=26.1          # 指の地図は、迷路を見下ろす腰掛けの前に
    n=0
    for f in s['foes']:
        if f['k']=='saltstatue' and f['x']==4.5: f['x'],f['z']=W(4.2,5.6);f.update(y=26.1,a=a,role='戸口の脇で、家が在った時のまま立つ塩の立像')
def _meiro(s):                               # 脚は迷路と主の広場の境。井戸の筒は迷路の辻の上、戸口は広場の側。初めて見える南西へ手前の縁を向ける
    a=math.atan2(-275-(s['x']+30),1325-(s['z']+10));return [(n,30.,3.0,10.,a,0,0) for n in('shio_mukashi_dai','shio_mukashi_niwa','shio_mukashi_ido')]+_naka()
def _meiro_kuruma(s): q=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/kitc/tsurube.json'));a=_meiro(s)[0][4];return [('shio_mukashi_kuruma',30+q['kx']*math.cos(a)+q['kz']*math.sin(a),3.0+q['ky'],10-q['kx']*math.sin(a)+q['kz']*math.cos(a),a,0,0)]
def _toride_site(s):
    q=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/kitc/tenbin.json'));A,B=q['shio_hakari_hitsugi'],q['shio_hakari_shio']
    s['mech']=[m for m in s['mech'] if m.get('id')!='shio_toll_hakari']+[dict(id='shio_toll_hakari',type='ootenbin',x=-27,z=-6,a=round(4.7124-.1927,4),y=39.0,tooi=700,ude=14.5,fukasa=24.67,hari='shio_hakari_hari',sara=['shio_hakari_hitsugi','shio_hakari_shio'],ita=[A['ita'],B['ita']],kabe=[A['kabe'],B['kabe']],hira=-9,fure=5,byou=14,kagami=[20.08,.02],kiku=170)]
    for m in s['mech']:                     # 落ちる塩は、新しい通り道の天井の両端へ
        if m.get('id')=='shio_toll_m1': m.update(x=-29.4,y=5.2)
        if m.get('id')=='shio_toll_m4': m.update(x=-24.6,y=5.2)
    s['life']=[l for l in s.get('life') or [] if l.get('k')!='cloth' and l.get('n')!='塩税の旗']+[dict(k='line',n='塩税の旗',x=round(x+math.cos(q)*o[0]+math.sin(q)*o[2],2),z=round(z-math.sin(q)*o[0]+math.cos(q)*o[2],2),gy=round(gy-3.6+o[3],2),x2=round(x+math.cos(q)*o[1]+math.sin(q)*o[2],2),z2=round(z-math.sin(q)*o[1]+math.cos(q)*o[2],2),gy2=round(gy-3.6+o[3],2),sag=.03,w=.012,c=o[4]) for k,x,gy,z,q,o in HATA if o]
    for b in s.get('build',[]):
        if b['m']=='torch' and b['x']==-24.0: b['x']=-22.4
    for l in s.get('lights',[])+[q for q in s['life'] if q['k']=='fire']:
        if l['x']==-24: l['x']=-22.4
    for f in s['foes']:
        if f['k']=='archer': f.update(x=-28.6,z=-3.2,y=12.4,a=-1.6,role='門楼の上の射手。街道を見張る')
_KJ=dict(shio_kujira_se_a=(0,-.2,-36.),shio_kujira_se_b=(0,-.2,10.),shio_kujira_kubi=(-3.,-.2,44.),shio_kujira_yagura=(0,3.6,28.),shio_kujira_hari=(-2.5,3.6,42.),shio_kujira_atama=(-7.,3.6,65.4))
def _sagi_site(s):
    for i in s['items']:
        if i['id']=='shio_b_heron_egg': i.update(x=-13.6,z=-12.2,y=25.05)      # 石の卵は巣の中へ
    s['life']=[l for l in s.get('life') or [] if l.get('k')!='gull']+[dict(k='gull',x=-15,z=-14,n=9,fly=1,R=15,up=31)]
def _hashi(s):                              # 焚き口と欠けた縁を、初めて見える西南西の街道へ
    return [(n,-15.,.5,-14.,math.atan2(365-(s['x']-15),1355-(s['z']-14)),0,0) for n in('shio_sagi_entotsu','shio_sagi_su','shio_sagi_hina')]
def _nana_site(s):
    s['mech']=[m for m in s['mech'] if m.get('id')!='shio_hulks_ikari']+[dict(id='shio_hulks_ikari',type='tsuri',x=0,z=3,a=.5,y=32.0,buhin='shio_ooikari',naga=16,fure=4.5,tooi=430)]
    for f in s['foes']:
        if f['k']=='archer': f.update(x=0,z=3.,y=34.36,role='結び目の番。頂から籠の中を見下ろす')
def _dou_site(s):
    _oto(s,[dict(x=0,z=26,y=30,tooi=360,kiku=340,ma=[9,14],oto=[['amb/moan',12,.5,0],['world/steam',4,.6,1.2],['amb/moan',9,.42,3.4]]),dict(x=0,z=26,y=16,tooi=200,kiku=160,ma=[12,19],oto=[['world/creak',6,.6,0]])])      # 塔の口が、ひと息吸って、長く吐く
    s['life']=[l for l in s.get('life') or [] if not(l.get('k')=='steam' and l.get('gy',0)>20)]+[dict(k='steam',x=0,z=26,gy=30.6,h=9,s=1.5)]
def _oto(s,L): s['mech']=[m for m in s.get('mech') or [] if m['type']!='naru']+[dict(id=f"{s['id']}_oto{i+1}",type='naru',**q) for i,q in enumerate(L)]
def _kujira_site(s):                        # 走る人の横に来る：注ぐ水の束と、梁のたわむ音。骨の中を抜ける風は、それより長い間で
    _oto(s,[dict(x=-7,z=72,y=8,tooi=330,kiku=300,ma=[5.5,9],oto=[['water/splash',7,.62,0],['water/splash',3,.8,.35],['water/drip',5,.7,1.1]]),dict(x=-1,z=28,y=20,tooi=330,kiku=300,ma=[11,17],oto=[['world/creak',12,.42,0],['world/chain',5,.6,.7]]),dict(x=0,z=0,y=6,tooi=330,kiku=260,ma=[14,22],oto=[['amb/moan',8,.62,0]])])
    for i in s['items']:
        if i['id']=='shio_whale_name': i.update(x=-7,z=66.2,y=4.9)      # 鯨の耳骨は、塩の舌の上
        if i['id']=='shio_whale_echo': i.update(x=-6.6,z=69.4,y=24.1)      # 残響のかけらは、梁の先
    for f in s['foes']:
        if f['k']=='archer': f.update(x=.6,z=28.2,y=16.7,a=3.1,role='桶番。大柱の床から、背骨を渡る者と回廊を見下ろす')
# 登りの途中で息をつぐ段（dan.py）：拠点、世界の x・上の面の高さ・z・向き
_DAN=dict(dan_kane=('shimo_seiza',-1092.35,272.0,-1732.55,-math.pi/2),dan_tana=('shimo_tomoshi',-387.15,324.0,-1943.0,-math.pi/2-.10),dan_kuro=('kuro_b_yashi',2132.1,180.0,10.75,0.),dan_michi=('kuro_m_yukarashi',1859.5,73.0,205.0,0.))
def _dan_put(n): sid,X,Y,Z,a=_DAN[n];return lambda s:[(n,X-s['x'],Y,Z-s['z'],a,0,0)]
OKIBA=dict(dou=dict(site='shio_halls',parts=['shio_tsugi_tou','shio_tsugi_tou_ue'],put=lambda s:[(n,0,-.2,26.,1.6,0,0) for n in('shio_tsugi_tou','shio_tsugi_tou_ue')]+[('pew',-5.0,.42,22.35,.09,0,0),('pew',-5.1,.42,30.0,3.02,0,0)],kill=[('pew',-3.,23.,1.),('pew',-3.,29.,1.),('pew',-5.,22.35,.6),('pew',-5.1,30.,.6)]      # 足場の脚が立つ所の長椅子は、壁へ寄せてある
 ,site_=_dou_site),
 nana=dict(site='shio_hulks',parts=['shio_hobashira_nishi','shio_hobashira_higashi','shio_hobashira_musubi','shio_ooikari','shio_ooikari_toku'],put=lambda s:[(n,0,.1,0,0,0,0) for n in('shio_hobashira_nishi','shio_hobashira_higashi','shio_hobashira_musubi')],kill=[],site_=_nana_site),
 sagi=dict(site='shio_b_heron',parts=['shio_sagi_entotsu','shio_sagi_su','shio_sagi_hina'],put=_hashi,kill=[('pier',-15.,-14.,1.),('cairn',-20.,-14.,1.),('salt_pillar',-8.09,-16.8,1.)],site_=_sagi_site),
 kujira=dict(site='shio_whale',parts=list(_KJ),put=lambda s:[(n,x,y,z,0,0,0) for n,(x,y,z) in _KJ.items()],kill=[('whale_skull',-7.,64.5,1.5),('salt_pillar',1.5,69.5,1.),('coral_a',-15.,69.,1.)],site_=_kujira_site),
 meiro=dict(site='shio_maze',parts=['shio_mukashi_dai','shio_mukashi_niwa','shio_mukashi_ido','shio_mukashi_oke','shio_mukashi_kuruma']+['shio_toke_'+c for c in 'abcdefghijklmnop']+[f'shio_tsuji_{k}' for k in range(3)],put=_meiro,toosugi=_meiro_kuruma,site_=_meiro_site,kill=[('salt_pillar',_sio(*g)[0]+(0 if g[0]=='v' else d),_sio(*g)[1]+(d if g[0]=='v' else 0),1.) for g in _SIO for d in(-3.7,-1.85,0,1.85,3.7)]+[('wallb',27.01,12.3,1.5),('wallb',26.96,6.44,1.5),('wall',30.99,9.76,3.),('wall',30.97,4.99,1.5),('wall',30.99,14.61,1.5)]),
 toride=dict(site='shio_toll',parts=['shio_hakari_hata_a','shio_hakari_hata_b','shio_hakari_hata_c','shio_hakari_oroshi','shio_hakari_mon','shio_hakari_hashira','shio_hakari_hari','shio_hakari_shio','shio_hakari_hitsugi','shio_hakari_hari_toku','shio_hakari_shio_toku','shio_hakari_hitsugi_toku'],put=_toride,toosugi=lambda s:[(q[0]+'_toku',*q[1:]) for q in _toride(s,ugoku=0)[5:8]],site_=_toride_site,kill=[('banner',x,z,1.) for x,z in((24.,-9.5),(8.,-9.5),(-44.,-16.),(-44.,1.33),(-44.,10.))]+[('torch',x,z,.8) for x in(-24.,-22.4) for z in(-11.4,-.6)]+[('gate',-27.,-6.,1.5),('wall',-26.91,-19.42,1.),('wall',-26.97,-15.28,1.),('wallb',-26.96,-18.95,.6),('wallb',-26.98,-14.9,.6)]))
OKIBA.update({n:dict(site=q[0],parts=[n],put=_dan_put(n),kill=[]) for n,q in _DAN.items()})
