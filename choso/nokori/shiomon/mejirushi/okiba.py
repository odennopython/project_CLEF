"""目印ごとの置き場：拠点・部品・置く所（拠点から x、絶対の高さ y、拠点から z、向き、rx、rz）・外す物"""
import math,json,os
UGOKU=1
def _toride(s,th=math.radians(5)):          # th：棺の側（北）が下がる傾き
    gx,gz=-27.,-6.;a=4.7124-.1927;y=3.6;PV=31.6;LA=14.5     # 梁だけ、街道の正面へ 11度向ける
    c,sn=math.cos(a),math.sin(a);W=lambda lx,lz:(gx+lx*c+lz*sn,gz-lx*sn+lz*c);L=[('shio_hakari_mon',gx,y,gz,4.7124,0,0),('shio_hakari_hashira',gx,y,gz,4.7124,0,0),('shio_hakari_hari',gx,y+PV,gz,a,0,th)]
    if UGOKU: return L[:2]                  # 梁と皿は仕掛け（mech/tenbin.js）が持つ
    for n,s_ in(('shio_hakari_shio',1),('shio_hakari_hitsugi',-1)): x,z=W(s_*LA*math.cos(th),0);L.append((n,x,y+PV+s_*LA*math.sin(th),z,a,0,0))
    return L
def _meiro_site(s):
    q=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/kitc/tsurube.json'));a=_meiro(s)[0][4];W=lambda x,z:(round(30+x*math.cos(a)+z*math.sin(a),2),round(10-x*math.sin(a)+z*math.cos(a),2));x,z=W(q['x'],q['z'])
    s['mech']=[m for m in s['mech'] if m.get('id')!='shio_maze_tsurube']+[dict(id='shio_maze_tsurube',type='tsurube',x=x,z=z,a=0,buhin='shio_mukashi_oke',y0=.42,y1=q['y1'],yt=q['yt'],tooi=420)]
    for i in s['items']:
        if i['id']=='shio_maze_chart': i['x'],i['z']=W(2.4,-3.7);i['y']=26.1          # 指の地図は、迷路を見下ろす腰掛けの前に
    n=0
    for f in s['foes']:
        if f['k']=='saltstatue' and f['x']==4.5: f['x'],f['z']=W(4.2,5.6);f.update(y=26.1,a=a,role='戸口の脇で、家が在った時のまま立つ塩の立像')
def _meiro(s):                               # 脚は迷路と主の広場の境。井戸の筒は迷路の辻の上、戸口は広場の側。初めて見える南西へ手前の縁を向ける
    a=math.atan2(-275-(s['x']+30),1325-(s['z']+10));return [(n,30.,3.0,10.,a,0,0) for n in('shio_mukashi_dai','shio_mukashi_niwa','shio_mukashi_ido')]
def _toride_site(s):
    q=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/kitc/tenbin.json'));A,B=q['shio_hakari_hitsugi'],q['shio_hakari_shio']
    s['mech']=[m for m in s['mech'] if m.get('id')!='shio_toll_hakari']+[dict(id='shio_toll_hakari',type='ootenbin',x=-27,z=-6,a=round(4.7124-.1927,4),y=31.6,tooi=420,ude=14.5,fukasa=18.27,hari='shio_hakari_hari',sara=['shio_hakari_hitsugi','shio_hakari_shio'],ita=[A['ita'],B['ita']],kabe=[A['kabe'],B['kabe']],hira=-5,fure=6,byou=16)]
    for b in s.get('build',[]):
        if b['m']=='torch' and b['x']==-24.0: b['x']=-22.4
    for l in s.get('lights',[]):
        if l['x']==-24: l['x']=-22.4
    for f in s['foes']:
        if f['k']=='archer': f.update(x=-28.6,z=-3.2,y=12.4,a=-1.6,role='門楼の上の射手。街道を見張る')
_KJ=dict(shio_kujira_se_a=(0,-.2,-36.),shio_kujira_se_b=(0,-.2,10.),shio_kujira_kubi=(-3.,-.2,44.),shio_kujira_yagura=(0,3.6,28.),shio_kujira_hari=(-2.5,3.6,42.),shio_kujira_atama=(-7.,3.6,65.4))
def _sagi_site(s):
    for i in s['items']:
        if i['id']=='shio_b_heron_egg': i.update(x=-13.6,z=-12.2,y=24.6)      # 石の卵は巣の中へ
    s['life']=[l for l in s.get('life') or [] if l.get('k')!='gull']+[dict(k='gull',x=-15,z=-14,n=9,fly=1,R=15,up=31)]
def _hashi(s):                              # 焚き口と欠けた縁を、初めて見える西南西の街道へ
    return [(n,-15.,.5,-14.,math.atan2(365-(s['x']-15),1355-(s['z']-14)),0,0) for n in('shio_sagi_entotsu','shio_sagi_su','shio_sagi_hina')]
def _nana_site(s):
    s['mech']=[m for m in s['mech'] if m.get('id')!='shio_hulks_ikari']+[dict(id='shio_hulks_ikari',type='tsuri',x=0,z=3,a=.5,y=32.0,buhin='shio_ooikari',naga=16,fure=4.5,tooi=430)]
    for f in s['foes']:
        if f['k']=='archer': f.update(x=0,z=3.,y=34.36,role='結び目の番。頂から籠の中を見下ろす')
def _dou_site(s):
    s['life']=[l for l in s.get('life') or [] if not(l.get('k')=='steam' and l.get('gy',0)>20)]+[dict(k='steam',x=0,z=26,gy=30.6,h=9,s=1.5)]
OKIBA=dict(dou=dict(site='shio_halls',parts=['shio_tsugi_tou','shio_tsugi_tou_ue'],put=lambda s:[(n,0,-.2,26.,1.6,0,0) for n in('shio_tsugi_tou','shio_tsugi_tou_ue')],kill=[],site_=_dou_site),
 nana=dict(site='shio_hulks',parts=['shio_hobashira_nishi','shio_hobashira_higashi','shio_hobashira_musubi','shio_ooikari','shio_ooikari_toku'],put=lambda s:[(n,0,.1,0,0,0,0) for n in('shio_hobashira_nishi','shio_hobashira_higashi','shio_hobashira_musubi')],kill=[],site_=_nana_site),
 sagi=dict(site='shio_b_heron',parts=['shio_sagi_entotsu','shio_sagi_su','shio_sagi_hina'],put=_hashi,kill=[('pier',-15.,-14.,1.),('cairn',-20.,-14.,1.),('salt_pillar',-8.09,-16.8,1.)],site_=_sagi_site),
 kujira=dict(site='shio_whale',parts=list(_KJ),put=lambda s:[(n,x,y,z,0,0,0) for n,(x,y,z) in _KJ.items()],kill=[('whale_skull',-7.,64.5,1.5),('salt_pillar',1.5,69.5,1.),('coral_a',-15.,69.,1.)]),
 meiro=dict(site='shio_maze',parts=['shio_mukashi_dai','shio_mukashi_niwa','shio_mukashi_ido','shio_mukashi_oke'],put=_meiro,site_=_meiro_site,kill=[('wallb',27.01,12.3,1.5),('wallb',26.96,6.44,1.5),('wall',30.99,9.76,3.),('wall',30.97,4.99,1.5),('wall',30.99,14.61,1.5)]),
 toride=dict(site='shio_toll',parts=['shio_hakari_mon','shio_hakari_hashira','shio_hakari_hari','shio_hakari_shio','shio_hakari_hitsugi','shio_hakari_hari_toku','shio_hakari_shio_toku','shio_hakari_hitsugi_toku'],put=_toride,site_=_toride_site,kill=[('gate',-27.,-6.,1.5)]))
