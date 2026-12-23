"""忘れ村に住む者・戸・父の家・道具・灯（L座標で書き、拠点からの相対にする）。書き方の正：game/js/jobs.js・doors.js・chichi.js の頭、造形班の design/kit.json の mura_kumi。
決まりは docs/regions/mura.md の §4（住人の表）と §4-2（葬れる六人）。"""
import math
P=math.pi
# 竿：名, x, y（None＝地面）, z, 向き。立つ人の at から前へ0.4m
SAO=[('mura_sao_0',29.2,None,10.8,0.),('mura_sao_1',-5.05,None,8.62,P+.12)]
def FOES():
    who=lambda i,see,w: dict(id=i,see=see,who=w,name='〔仮〕')
    R=lambda k,x,z,a,**j: dict(k='resident',x=x,z=z,a=a,job=dict(k=k,**j))
    return [
     dict(k='mura_chichi',x=8.4,z=24.2,a=P/2,who=who('mura_chichi','戸を打つもの','漁師の父'),job=dict(at=[9.06,24.2,P/2],pile=[8.35,24.98],yard=2.8)),
     dict(R('net',-3.95,18.52,P+.15,at=[-3.95,18.52,P+.15,1.42]),role='1 漁師の妻。最後の一目を結び、ほどく'),
     dict(R('loom',13.35,13.6,-P/2,at=[13.35,13.6,-P/2]),who=who('mura_hata','布を織るもの','機を織る女'),role='3 槌の合間に入る、二番目の拍子'),
     dict(R('ticket',-8.85,29.75,P/2,at=[-8.85,29.75,P/2]),role='4 荷を預かる女。来ない客へ札を差し出す'),
     dict(R('saw',-3.7,43.95,P/2,at=[-3.7,43.95,P/2]),who=who('mura_hitsugi','鋸を当てるもの','棺屋'),role='6 棺屋。一人ぶんの板に鋸を当て、引かずに外す'),
     dict(R('keys',.6,45.,P/2,path=KEYS),who=who('mura_kagi','灯を持つもの','鍵を預かる男'),role='7 十三軒の戸を確かめて歩く'),
     dict(R('dryfish',29.2,10.4,0.,at=[29.2,10.4,0.,1.62]),role='8 魚を干す女。最後の一尾を地面へ置く'),
     dict(R('bellows',6.4,39.2,P/2,at=[6.4,39.2,P/2],fire=[7.55,39.2,.85]),who=who('mura_kaji','火を見るもの','鐘直しの鍛冶'),role='9 ふいごを四つ踏み、火を見る'),
     dict(R('clothes',-5.,9.02,P+.12,at=[-5.,9.02,P+.12]),role='10 縫い物の老女。小さな服の丈を手で測る'),
     dict(R('lots',-11.9,3.5,0.,at=[-11.9,3.5,0.]),who=who('mura_osa','籤を引くもの','村の長'),role='12 籤を引き、戻す'),
     dict(R('guard',-14.6,3.6,0.,at=[-14.6,3.6,0.],prop='spear'),role='12 槍の番'),
     dict(R('caulk',17.1,49.3,P/2,at=[17.1,49.3,P/2]),role='13 舟大工。舟底を木槌で詰める'),
     dict(R('well',-3.2,21.7,0.,at=[-3.2,21.7,0.]),who=who('mura_ido','水を汲むもの','井戸の女'),role='釣瓶を上げ、水を空け、また下ろす'),
     dict(R('net',-7.8,-19.4,P,at=[-7.8,-19.4,P,1.42]),who=who('mura_tsuna','綱を結ぶもの','登り手の相方'),role='岩の二の脇の棚。下りて来ない相手の綱を、結んではほどく'),
     dict(R('haul',-12.6,16.7,-P/2,path=[[-12.4,16.6,-P/2],[-8.4,16.,P/2]]),role='宿の主。寝床を運び、また運ぶ'),
    ]
# 鍵の男の道：下の道 → 中から下への石段 → 中の道 → 沢沿い → 井戸の道 → 狭い口 → 下の石段。戸の前で錠を確かめる
KEYS=[[.6,45.],[-.1,43.25,'door',P+.08],[.9,44.9],[5.,44.6,1],[11.9,43.6],[12.,42.4],[12.,36.4],[11.,35.1],[3.,35.5],[-3.2,34.5,'door',P+.1],[3.,35.5],[12.6,34.9],[13.95,33.8],[13.95,25.2],[13.4,21.2],[11.,19.9],[4.2,18.95,'door',P],[-2.45,18.5,'door',P+.15],[-1.2,21.2,1],[-6.2,21.6],[-7.6,23.],[-8.05,24.2],[-8.1,28.8],[-8.1,31.2],[-8.2,34.6],[-10.2,36.2],[-12.2,38.1],[-11.2,39.5],[-5.4,44.2],[-3.4,45.3],[-.6,45.3]]
# 戸：id, 家の名（mk.py の HOUSES）, 返り。父の戸（5）は父が受け持つ。9は開いた仕事場、宿は開いた戸
DOOR=[('1','漁師の夫婦','breath'),('2','五人の家族','bowls'),('3','機を織る女','small'),('4','荷を預かる女','tag'),('6','棺屋','plank'),('7','鍵を預かる男','latch'),('8','魚を干す女','scratch'),('10','縫い物の老女','bed'),('11','抜けた若者の家','swing'),('12','長の家','stairs'),('13','舟大工','twice')]
# 道具：部品, x, z, 向き, 大きさ
PROPS=[('net_mend',-2.95,18.75,.4,1),('loom_warp',12.72,13.6,P/2,1),
 ('uo_kago',30.9,10.1,.2,1),('trestle_fishtable',32.6,9.2,1.1,1),('fish_rack',33.4,6.9,.2,1),('firepan',7.55,39.2,0,.75),('grindstone',4.0,38.6,.5,1),('bell_split',4.3,41.,.7,.6),('bucket_over',7.3,40.9,.2,1),
 ('stool_pair',-6.4,8.8,.3,.8),('boat_covered',20.9,49.3,P/2,1),('bucket_over',17.0,48.1,1,1),('oke',-4.6,22.4,0,1),('oke_2',-2.1,21.6,1,1),('lantern_ground',7.7,26.45,.6,1),('bed_straw',-12.9,15.4,P/2+.15,1),('bed_straw',-8.2,14.9,P/2+.15,1),('lantern_ground',-13.3,3.9,.2,1),
 ('bedroll',-15.2,-13.4,.5,1),('rope_coil',-11.4,-12.6,.2,1),('stakes_row',-13.4,-11.2,.1,.6),('rope_tangle',-6.6,-20.2,1.2,1),('offering_grave',-15.2,-20.6,.5,1),('grave',-15.6,-21.2,.527,1.1)]
FALL=[(17.,-9.,47.7,19.3,2.4),(16.3,6.,27.,4.8,1.5),(15.95,12.8,21.9,4.7,1.5),(16.15,28.,16.6,4.4,1.5),(15.95,36.6,11.8,4.6,1.6)]   # x, z, 上の高さ, 落差, 幅
LIGHT=[(8.2,22.6,2.0,-P/2),(7.7,26.45,.42),(-9,19.6,2.2),(5.2,43.2,1.6),(7.3,39.3,1.3),(12.9,12.6,1.5),(-13.3,3.9,.42),(10.6,35.6,1.8),(0,8.4,1.8)]
def fill(V,sx,sz,y0,K,at):
    from land import HOUSES,H,CX,CZ
    import boxes as B
    rel=lambda q:[round(q[0]-sx,3),round(q[1]-sz,3),*q[2:]]
    def mv(f):
        f['x'],f['z']=round(f['x']-sx,3),round(f['z']-sz,3); j=f['job']
        for k in('at','pile','fire'):
            if k in j: j[k]=rel(j[k])
        if 'path' in j: j['path']=[rel(q) for q in j['path']]
        return f
    V['foes']=[mv(f) for f in FOES()]
    # 海鳥の巣：岩の二の棚。人が登って来ると一斉に立つ
    BIRD=[dict(k='gull',x=round(-9.6-sx,2),z=round(-16.6-sz,2),n=7,r=2.2)]
    V['doors']=[]
    for i,nm,k in DOOR:
        b=HOUSES[nm]; D,o=B.DOORS(nm,b)[0]; u=D[0]*b['fw']/2 if D[0] else o; v=D[1]*b['fd']/2 if D[1] else o; c,s=math.cos(b['a']),math.sin(b['a']); V['doors'].append(dict(id='mura_to_'+i,x=round(b['x']+u*c+v*s-sx,3),z=round(b['z']-u*s+v*c-sz,3),a=round(b['a']+math.atan2(D[0],D[1])+P,4),k=k))
    miss=[q[0] for q in PROPS if q[0] not in K['modules'] and q[0]!='grave']; assert not miss,('部品が無い',miss)
    V['gates']=[]   # 造形班の組がある家は、箱でなく組を置く
    for nm,E in K['mura_kumi'].items():
        if nm not in HOUSES: continue
        ox,oy,oz=E['o']; c,s=math.cos(E['a']),math.sin(E['a']); h=HOUSES[nm]; d=math.hypot(ox-CX-h['x'],oz-CZ-h['z']); assert d<.05 and abs(oy-h['y'])<.05,(nm,'組の位置が設計と違う',d,oy); lost=[q['m'] for q in E['put'] if q['m'] not in K['modules']]; assert not lost,(nm,lost)
        V['build']+=[dict(m=q['m'],x=round(ox+q['x']*c+q['z']*s-CX-sx,3),z=round(oz-q['x']*s+q['z']*c-CZ-sz,3),y=round(oy+q['y']-y0,3),a=round(E['a']+q['a'],4),kumi=nm) for q in E['put']]
        V['gates']+=[dict(g,x=round(g['x']-CX-sx,3),z=round(g['z']-CZ-sz,3),y=round(g['y']-y0,3)) for g in E.get('gates',[])]
    V['build']+=[dict(m=m,x=round(x-sx,3),z=round(z-sz,3),a=round(a,3),s=sc) for m,x,z,a,sc in PROPS]
    V['lights']=[dict(x=round(q[0]-sx,3),z=round(q[1]-sz,3),y=q[2],c=[1,.52,.2],r=9 if q[2]>1 else 6,**({'a':q[3]} if len(q)>3 else {})) for q in LIGHT]
    # 水：大滝、沢の四つの段、流れ（段ごとに切る）
    from land import GORGE
    G=[g for g in GORGE]; V['life']=BIRD+[dict(k='fall',x=round(x-sx,2),z=round(z-sz,2),a=0,top=t,h=h,w=w) for x,z,t,h,w in FALL]; run=[]
    for i,g in enumerate(G):
        if run and run[-1][2]-g[2]>2.5: V['life'].append(run); run=[]
        run.append(g)
    V['life'].append(run); V['life']=[q if isinstance(q,dict) else dict(k='flow',x=round(q[0][0]-sx,2),z=round(q[0][1]-sz,2),pts=[[round(g[0]-sx,2),round(g[1]-sz,2)] for g in q],w=1.5,deep=.12) for q in V['life'] if isinstance(q,dict) or len(q)>1]
    # 床に草と欠片を出さない所：父の家と、岩の中の石段
    from land import LANES,ROCKWAY,along
    V['inside']=[dict(x=round(10.9-sx,2),z=round(24.3-sz,2),w=4,d=6,a=0)]
    for k in ROCKWAY[:6]:
        L=along(LANES[k],3.)
        for a_,b_ in zip(L,L[1:]): V['inside'].append(dict(x=round((a_[0]+b_[0])/2-sx,2),z=round((a_[1]+b_[1])/2-sz,2),w=round(float(a_[3])+.3,2),d=round(math.hypot(b_[0]-a_[0],b_[1]-a_[1])+.3,2),a=round(math.atan2(b_[0]-a_[0],b_[1]-a_[1]),3)))
