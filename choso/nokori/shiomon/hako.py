"""塩門の箱の段：本物の寸法の仮の箱を、部品（kit）の形で作り、試しの世界へ直に入れる。python hako.py <試しの game>   （本物の game には使わない）"""
import sys,os,json,zlib,math,numpy as np
from tochi import *
T=os.path.abspath(sys.argv[1]);assert '/tomo/' in T
sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');import sashikae as SK
class M:
    def __init__(s): s.P={};s.col=[];s.plat=[]
    def quad(s,m,a,b,c,d):
        for t in((a,b,c),(a,c,d)):
            a_,b_,c_=[np.array(q,float) for q in t];nn=np.cross(b_-a_,c_-a_);l=np.linalg.norm(nn)
            if l>1e-9: s.P.setdefault(m,[]).append((a_,b_,c_,nn/l))
    def box(s,m,c,h,a=0.,rx=0.,rz=0.,col=0):
        ca,sa=math.cos(a),math.sin(a);Rx=np.array([[1,0,0],[0,math.cos(rx),-math.sin(rx)],[0,math.sin(rx),math.cos(rx)]]);Rz=np.array([[math.cos(rz),-math.sin(rz),0],[math.sin(rz),math.cos(rz),0],[0,0,1]]);Ry=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]]);R=Ry@Rx@Rz
        V=[np.array(c)+R@np.array([x*h[0],y*h[1],z*h[2]]) for x in(-1,1) for y in(-1,1) for z in(-1,1)]
        for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): s.quad(m,*[V[i] for i in f])
        if col: s.col.append(dict(x=c[0],z=c[2],w=h[0],l=h[2],h=round(c[1]+h[1]-(.26 if col==2 else 0),2),b=round(c[1]-h[1]-(.6 if c[1]-h[1]<.2 else 0),2),**({'a':a} if a else {})))
        if col==2: s.plat.append(dict(x=c[0],z=c[2],a=a,w=h[0],l=h[2],y0=round(c[1]+h[1],2),y1=round(c[1]+h[1],2)))
    def pack(s,o,f):
        P=[];Q=[];I=[];g=[]
        for m,TT in s.P.items():
            a=len(I)
            for A_,B_,C_,nn in TT: k=len(P);P+=[A_,B_,C_];Q+=[np.r_[nn,1.]]*3;I+=[k,k+1,k+2]
            g.append([m,a,len(I)-a])
        P=np.array(P,'f4');Q=np.round(np.array(Q)*127).astype('i1');b=P.tobytes()+Q.tobytes()+np.array(I,'u2').tobytes();b+=b'\0'*((-len(b))%4);return b,dict(f=f,mat=g[0][0],v=len(P),i=len(I),o=o,r=round(float(np.linalg.norm(P,axis=1).max()),2),g=g),[round(float(v),2) for v in 2*np.maximum(abs(P.min(0)),abs(P.max(0)))]
rn=np.random.default_rng(5);MD={}
WOOD,THORN,STONE,SALT,DARK='timber_grey','thatch','stone','salt','timber_tar'
# 茨の壁：高さ14m、厚さ5m→4.2m。太い柱の骨、間に柴の束、上に樋と通路
def kabe(hh):
    m=M();n=len(hh)
    for i,h in enumerate(hh):
        x=-3.5+7/n*(i+.5)
        for k in range(int(h/1.4)): y=.9+k*1.4;t=2.35-.03*y;m.box(THORN,(x+rn.normal(0,.03),y+.62,rn.normal(0,.05)),(3.5/n+.02,.66,t+rn.normal(0,.09)),0,rn.normal(0,.03))
        m.col.append(dict(x=round(x,2),z=0,w=round(3.5/n,2),l=2.35,h=round(h-.26,2),b=-1));m.plat.append(dict(x=round(x,2),z=0,a=0,w=round(3.5/n,2),l=2.1,y0=h,y1=h));m.box(WOOD,(x,h-.1,0),(3.5/n,.1,2.2))
    for x in(-3.5,0,3.5):
        h=hh[min(n-1,int((x+3.5)/7*n))]
        for z in(-1,1): m.box(WOOD,(x,h/2,z*2.42),(.17,h/2,.17),0,-z*.012);m.box(WOOD,(x,1.8,z*3.6),(.14,2.4,.14),0,-z*.55)
    if min(hh)>12:
        for z in(-1,1): m.box(WOOD,(0,14.5,z*2.15),(3.5,.05,.05));m.box(WOOD,(0,.35,z*3.4),(3.5,.35,.5))
        m.box(DARK,(0,14.55,0),(3.5,.2,.4));m.box(SALT,(0,14.7,0),(3.5,.04,.3))
    return m
MD['hk_ibara']=kabe([14.,14.]);MD['hk_ibara_b']=kabe([14.,14.]);MD['hk_ibara_owari']=kabe([14.,11.2,7.0,3.6])
m=M()                                                                                                       # 門：柱間4.2m（塩の車が通る）、内の高さ5m
for s_ in(-1,1):
    m.box(STONE,(s_*2.8,2.5,0),(.7,2.5,2.6),col=1)
    for z in(-1,1): m.box(WOOD,(s_*2.2,2.5,z*2.5),(.17,2.5,.17))
m.box(WOOD,(0,5.15,0),(3.5,.18,2.6))
for k in range(6): m.box(THORN,(0,6.0+k*1.35,0),(3.52,.66,2.2+rn.normal(0,.09)),0,rn.normal(0,.03))
m.box(WOOD,(0,13.9,0),(3.5,.1,2.2));m.box(DARK,(0,14.55,0),(3.5,.2,.4));m.col.append(dict(x=0,z=0,w=3.5,l=2.3,h=13.74,b=5));m.plat.append(dict(x=0,z=0,a=0,w=3.5,l=2.1,y0=14,y1=14));MD['hk_ibara_mon']=m
# 釜屋：15×12m。柱と二段の屋根。真ん中に釜（石の台4.8×3.8、鉄の平釜）
m=M()
for x in(-7,-2.4,2.4,7):
    for z in(-5.5,5.5): m.box(WOOD,(x,2.1,z),(.17,2.1,.17),col=1)
for s_ in(-1,1): m.box(THORN,(0,5.6,s_*4.2),(7.9,.16,2.9),0,s_*.62);m.box(THORN,(0,8.5,s_*1.0),(4.6,.14,1.35),0,s_*.6);m.box(WOOD,(0,7.5,s_*1.7),(4.4,.3,.08))
m.box(STONE,(0,.5,-.6),(2.4,.5,1.9),col=2);m.box(DARK,(0,1.12,-.6),(2.1,.13,1.6));m.box(SALT,(0,1.27,-.6),(2.0,.03,1.5));m.box(STONE,(7.1,1.5,0),(.35,1.5,5.4),col=1);m.box(STONE,(0,1.5,-5.6),(7.0,1.5,.35),col=1);m.box(STONE,(4.6,1.1,-.6),(2.2,.5,.6),0,0,.25);m.box(WOOD,(-5.2,.7,-4),(1.4,.7,.8),col=2);MD['hk_kamaya']=m
# 塩蔵：岩の切り込みに、石の壁と土の屋根
m=M()
for x,z,w,l in((-4.6,0,.4,4.2),(4.6,0,.4,4.2),(0,-3.8,4.6,.4),(-3.05,3.8,1.75,.4),(3.05,3.8,1.75,.4)): m.box(STONE,(x,1.7,z),(w,1.7,l),col=1)
m.box(STONE,(0,3.0,3.8),(1.4,.4,.4));m.box(STONE,(0,3.75,0),(5.3,.35,4.7),0,.03,col=2)
for x in(-2.9,-.9,1.1,3.0): m.box(SALT,(x,.7,-2.4),(.8,.7,.8),rn.normal(0,.2),col=2)
MD['hk_kura']=m
# 岩を掘った家：表だけ三通り
for n,(mo,hi) in enumerate((((-1.0,.55),3.2),((.7,.6),3.0),((0,.5),3.4))):
    m=M();w=2.7;dx=mo[0]
    for x,ww in((( -w+dx-mo[1])/2,(dx-mo[1]+w)/2),((w+dx+mo[1])/2,(w-dx-mo[1])/2)): m.box(STONE,(x,hi/2,2.9),(ww,hi/2,.3),col=1)
    m.box(STONE,(dx,hi-.55,2.9),(mo[1],.55,.3));m.box(STONE,(0,hi+.2,0),(w+.2,.25,3.6),0,-.02,col=2)
    for s_ in(-1,1): m.box(STONE,(s_*(w-.15),hi/2,-.2),(.15,hi/2,3.),col=1)
    m.box(WOOD,(0,hi-.1,3.7),(w*.8,.06,.7),0,.25);m.box(WOOD,((-1)**n*1.4,.3,-1.8),(.9,.3,.6),col=2);MD['hk_ie_'+'abc'[n]]=m
# 秤屋：9.4×7.4m。前へ突き出た6mの秤の腕と、二つの皿
m=M()
for x in(-4.4,4.4):
    for z in(-3.3,3.3): m.box(WOOD,(x,1.8,z),(.16,1.8,.16),col=1)
m.box(THORN,(0,4.4,-1.9),(5.2,.14,2.4),0,-.5);m.box(THORN,(0,4.4,1.9),(5.2,.14,2.4),0,.5);m.box(STONE,(0,1.2,-3.4),(4.4,1.2,.25),col=1);m.box(DARK,(0,5.9,4.2),(.18,.18,3.4));m.box(DARK,(0,5.5,6.6),(3.,.1,.1),0,0,.09)
for s_,y in((-1,1.9),(1,2.5)): m.box(DARK,(s_*2.9,(y+5.5)/2,6.6),(.025,(5.5-y)/2,.025));m.box(DARK,(s_*2.9,y,6.6),(.65,.06,.65))
m.box(WOOD,(2.6,.45,-1.6),(1.1,.45,.6),col=2);MD['hk_hakari']=m
m=M()                                                                                                       # 樋：4m、脚の高さ2.6m
m.box(WOOD,(0,2.62,0),(2.05,.06,.3));m.box(WOOD,(0,2.78,.28),(2.05,.16,.04));m.box(WOOD,(0,2.78,-.28),(2.05,.16,.04));m.box(SALT,(0,2.72,0),(2.05,.02,.24))
for s_ in(-1,1): m.box(WOOD,(-1.6,1.3,s_*.35),(.06,1.4,.06),0,s_*.12)
MD['hk_toi']=m
# ---- 置く
A=[];yh=lambda x,z:at(x,z,HF);import tochi as TC;HF=TC.H*TC.w+E0*(1-TC.w)
def ok(n,x,z,a=0.,y=None,s=1.,sink=0.,rx=0.,rz=0.): A.append((n,x,(yh(x,z) if y is None else y)-sink,z,a,s,rx,rz,0,len(A)*37%251))
wa=-math.atan(.089);wz=lambda x:1560+(x+825)*.089;GX=-828.
ok('v_ibara_mon',GX,wz(GX),wa,9.55)
for i,n,t in((-1,'v_ibara_a',0),(-2,'v_ibara_c',math.pi),(1,'v_ibara_b',0),(2,'v_ibara_c',0),(3,'v_ibara_a',math.pi)): x=GX+7*i*math.cos(wa);ok(n,x,wz(x),wa+t,9.55)
x=GX+28*math.cos(wa);ok('v_ibara_owari',x,wz(x),wa,9.55)
ok('shio_yagura',GX+1.2,wz(GX)-.2,wa+math.pi,9.55+13.9,s=.95)
for n_,(x_,z_,y_) in json.load(open(os.path.dirname(os.path.abspath(__file__))+'/kit/kitc/dan.json')).items(): ok(n_,x_,z_,0.,y_)
hx_,hz_,hy_=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/kit/kitc/hai.json'));ok('v_haiyama',hx_,hz_,0.,hy_)
for n_,(x_,z_,y_) in json.load(open(os.path.dirname(os.path.abspath(__file__))+'/kit/kitc/dote.json')).items(): ok(n_,x_,z_,0.,y_)
ok('v_kama_koya',-829,1595.6,-.38,10.4);ok('v_kama',-829,1595.6,-.38,10.4);ok('chimney',-820.6,1602.4,-.38,y=16);ok('v_shiogura',-885.4,1605.2,.42,13.5)
for (x,z,y),n in zip(IE,('hamako','kamataki','hakari')): ok('v_ie_'+n,x,z,math.pi/2,y)
ok('v_hakariya',-867,1612.6,-.32,8.6);
if os.environ.get('UDE','0')=='1':
    ax_,az_=-867+6.6*math.sin(-.32),1612.6+6.6*math.cos(-.32);tl_=.10
    A.append(('v_ude_sao',ax_,8.6+5.5,az_,-.32,1.,0.,tl_,0,1))
    for s_,n_ in((-1,'v_ude_sara_omori'),(1,'v_ude_sara_kara')): d_=s_*2.92;A.append((n_,ax_+d_*math.cos(-.32),8.6+5.5+d_*math.sin(tl_)-.24,az_-d_*math.sin(-.32),-.32,1.,0.,0.,0,2))
ok('v_toi_a',-822.6,1584.4,1.95,9.8);ok('v_toi_b',-824.2,1588.2,2.0,9.7)
for n_,t_ in(('v_ishi_a',-5.2),('v_ishi_mannaka',0.),('v_ishi_b',5.2)): x_,z_=-875+.7071*t_,1655+.7071*t_;ok(n_,x_,z_,2.3562,yh(x_,z_)-.045)
ok('shio_yagura',-868.4,1583.2,.4,33.6);ok('shio_yagura',-812.4,1567.4,2.2,s=.8)
U=np.array([.7071,.7071]);C0=np.array([-875.,1655.]);NM_=['a','a','b','a','a','c','a','a'];ITA=[-7.2,-5.7,-4.35,-3.0,3.0,4.3,5.75,7.1]
RETSU=[(C0+U*t) for t in ITA]     # 列の八人は、動く体（敵の班の shio_retsu）。止まった像は置かない
for x,z in((-883.4,1658.4),(-880.6,1662.9),(-874,1664.4),(-866.4,1662.8)): ok('mooring_post',x,z,rn.uniform(0,6),s=1.3)
for x,z,a in((-880.4,1626.6,.2),(-893,1625.8,1.),(-905.4,1637,.4),(-886.8,1642.2,1.6),(-898.8,1643,1.5),(-890.6,1658.6,.3)): ok('salt_cones',x,z,a,s=.8)
for x,z,a in((-904,1650.2,.1),(-893,1648.3,.1),(-880.4,1637.4,0.)): ok('pan_gate',x,z,a,s=1.6)
for j,(x,z) in enumerate(SEKI):
    if j not in(3,5,10): ok('salt_loaves',x,z,BA+rn.normal(0,.2),s=.85)
for x,z in((-876.6,1641.6),(-872.6,1634.4)): ok('salt_rakes',x,z,.6);ok('brine_yoke',x+1.6,z+.6,.3)
for n,x,z,a in(('woodpile',-836.2,1599.8,.4),('woodpile',-834.4,1601.6,.5),('firewood',-834.6,1590,.8),('firewood',-833.6,1591.4,2.),('sledge',-839.4,1593.2,.3),('shio_yama',-857.4,1649.6,2.6),('salt_blocks',-862.4,1609,.4),('salt_bag',-863.4,1614.8,.2),('salt_bag',-862.8,1614.2,1.),('tally_desk',-869.6,1611.6,1.2),('sack_stack',-881.8,1608.6,.4),('sack_stack',-883,1602.6,.9),('crane_frame',-870.6,1583.4,-1.9),('salt_bag',-866.6,1647,.3),('salt_bag',-867.3,1646.4,1.3),('salt_rakes',-862,1585,.2),('salt_loaves',-860.4,1583.8,.8),('cart',-834.6,1527.4,1.9),('handcart_tipped',-812.4,1550.6,2.),('tub',-842.6,1586.6,0),('tub',-841.8,1587.4,0),('salt_pillar_c',-846.6,1626,.4),('salt_pillar_c',-849.6,1657.4,1.),('fish_rack',-849.6,1599.4,1.57)): ok(n,x,z,a)
# 門を抜けた先の腰掛け二脚（白みの段）：一脚は原へ、もう一脚は壁の裏へ向く。壁の立つ前は、沖が見えた
FL=(-812.,1556.);HAJIME=[('pew',6.6,-5.6,2.45),('pew',2.4,-.3,.09),('cairn',9.6,-2.6,0.)];HAJI_I=(3.9,-.8)
# 水鏡の場の西と東の、落ちる縁：下の谷から冷えた霧が吹き上がる（gy は場の高さから）
FUKIAGE=[dict(k='steam',x=x_,z=z_,gy=g_,h=h_,s=s_) for x_,z_,g_,h_,s_ in((-23.4,8.6,-7.5,8.5,1.5),(-23.8,3.6,-9.,10.,1.7),(-23.2,-12.,-7.,8.,1.4),(23.4,4.4,-5.5,6.5,1.3),(22.8,-10.8,-5.,6.,1.2))]
# 西の道の上に来てしまう「石を割る」場面は、道の南脇へ。家の前の銭函は、庭の壁ぎわへ
TSUE=((-58.36,204.92,.33),(-57.62,204.98,-.37));Y12=(-899.3,1541.6);Y12B=[('salt_blocks',3.55,-2.3,1.146,1.1,-.2,0.),('rubble_small',.77,-1.45,1.54,1.,-.17,0.),('plank_single',2.67,.63,1.314,1.,.22,-.086),('nomi',-1.43,-2.02,1.184,1.,-.3,0.)]
if __name__=='__main__':
    BUN=os.environ.get('BUN','AB')      # A：水鏡・忘れ鐘・北の山・釜底・籠など　B：塩門　AB：両方
    if 'B' not in BUN: A.clear();MD.clear()
    b=b'';K=json.load(open(T+'/assets/kit.json'));IX=json.load(open(T+'/assets/world/index.json'))
    kn=IX['kinds']
    for n,m in MD.items():
        if n not in {v[0] for v in A}: continue
        q,e,sz=m.pack(len(b),'kit/shiomon_box.bin');b+=q;K[n]=e;IX['kit'][n]=dict(col=m.col,plat=m.plat,size=sz,r=e['r'],cl=1);n in kn or kn.append(n)
    # 造った部品（kit/kitc）。箱と入れ替わった分だけ
    KC=os.path.dirname(os.path.abspath(__file__))+'/kit/';MJ=json.load(open(KC+'kitc/meta.json'));b2=b''
    NAIEN=os.path.dirname(os.path.abspath(__file__))+'/../naien/kitc/';MN=json.load(open(NAIEN+'meta.json'));WASU=os.path.dirname(os.path.abspath(__file__))+'/../wasure/kitc/';MW=json.load(open(WASU+'meta.json'));MJ['part'].update(MN['part']);MJ['part'].update(MW['part']);KITA=os.path.dirname(os.path.abspath(__file__))+'/../kita/kitc/';MK=json.load(open(KITA+'meta.json'));MJ['part'].update(MK['part']);MJ['mat'].update(MK.get('mat',{}));AP=set(MN['part'])|set(MW['part'])|set(MK['part'])
    if 'B' not in BUN: MJ['part']={k:v for k,v in MJ['part'].items() if k in AP};MJ['mat']=dict(MK.get('mat',{}))
    if 'A' not in BUN: MJ['part']={k:v for k,v in MJ['part'].items() if k not in AP}
    KF='kit/shiomon_1.bin' if 'B' in BUN else 'kit/tana_1.bin'
    # 水鏡の場の南の、対の石段（同じ便で焼く）
    if 'A' in BUN: [A.append((n,-58.,209.91,194.,0.,1.,0,0,0,len(A)*37%251)) for n in MN['part']];[A.append((n,-251.,38.39,-635.,0.,1.,0,0,0,len(A)*37%251)) for n in MW['part']];[A.append((n,-446.,297.,-1880.,0.,1.,0,0,0,len(A)*37%251)) for n in MK['part']]
    for n,p in MJ['part'].items():
        z=np.load(f'{NAIEN if n in MN["part"] else WASU if n in MW["part"] else KITA if n in MK["part"] else KC+"kitc/"}{n}.npz');P_=z['P'];uv='U' in z.files;P_=P_.copy();u_=3. if n in('oto_mina_fuchi','oto_mina_heri_w','oto_mina_heri_e') else 0.      # AGE_：土の寄せが要らない縁の石は、原点を 3m 上へ（pack_kit.py の feet）
        if u_:
            P_[:,1]-=u_;p=dict(p,col=[dict(c_,h=c_['h']-u_,b=c_['b']-u_) for c_ in p['col']])
            for i_,a_ in enumerate(A):
                if a_[0]==n: A[i_]=(a_[0],a_[1],a_[2]+u_,*a_[3:])
        q=P_.tobytes()+z['N'].tobytes()+(z['U'].astype('<u2').tobytes() if uv else b'')+z['I'].astype('<u2').tobytes();q+=b'\0'*(-len(q)%4);g=json.loads(str(z['g']));assert len(P_)<65535
        K[n]=dict(f=KF,mat=g[0][0],v=len(P_),i=len(z['I']),o=len(b2),r=round(float(np.linalg.norm(P_,axis=1).max()),2),g=g,**({'uv':1} if uv else {}));b2+=q;IX['kit'][n]=dict(col=p['col'],plat=p['plat'],size=p['size'],r=K[n]['r'],cl=1);n in kn or kn.append(n)
    open(T+'/assets/'+KF,'wb').write(b2);IX['materials'].update(MJ['mat']);print('造った部品',len(MJ['part']),len(b2)//1024,'KB')
    if 'B' in BUN: [ok(n,FL[0]+x_,FL[1]+z_,a_) for n,x_,z_,a_ in HAJIME]
    # 東の渡しの桟橋の荷（oboreru16.NIMOTSU）：形は crates と同じ物を指し、天面に立てる
    n='crates_tateru';K[n]=dict(K['crates']);IX['kit'][n]={**IX['kit']['crates'],'plat':[dict(x=-.35,z=-.1,a=0,w=.62,l=.42,y0=1.3,y1=1.3)]};n in kn or kn.append(n);'A' in BUN and ok(n,-1030.5,-23.,0.,y=1.4)
    # 水鏡の南、宙で交わっていた二本の杖：像の台へ立て掛ける
    if 'A' in BUN: [ok('tsue',x_,z_,0.,y=210.67,rz=rz_) for x_,z_,rz_ in TSUE]
    if 'B' in BUN: [ok(n,Y12[0]+x_,Y12[1]+z_,a_,y=float(yh(*Y12))+y_,s=s_,rx=r_) for n,x_,z_,a_,s_,y_,r_ in Y12B]
    miss=[a[0] for a in A if a[0] not in kn];assert not miss,miss
    if b: open(T+'/assets/kit/shiomon_box.bin','wb').write(b)
    # 場面の物で、ここに重なる前の置き物を外す（箱の段だけ。本番は設計から外す）
    p=T+'/assets/world/inst.bin';d=zlib.decompress(open(p,'rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D).copy();t_=np.repeat(np.arange(400),np.diff(off));x=t_%20*256-2560+r['x']/65535*256;zz=t_//20*256-2560+r['z']/65535*256;y=r['y']/65535*640-64
    i=np.clip(((x-X0)/ST).round().astype(int),0,nx-1);j=np.clip(((zz-Z0)/ST).round().astype(int),0,nz-1);inn=(x>X0)&(x<X1)&(zz>Z0)&(zz<Z1);gr=np.where(TC.w[j,i]>.05,1,0)*inn;fl=np.isin(KD[j,i],(1,2,3,4,5,8,10,12))&(gr>0);dg=HF[j,i]-E0[j,i];kill=inn&(fl|((gr>0)&(abs(dg)>1.2)));from scipy.spatial import cKDTree as KT;kill|=inn&(KT(along(MICHI,dz=.5)[:,:2]).query(np.c_[x,zz])[0]<5.)&(r['s']/8192>.35)
    # 小道の上に掛かる物：当たりの大きさの分まで空ける
    rad=np.array([max([abs(c.get('x',0))+c.get('w',c.get('r',0)) for c in IX['kit'][k].get('col',[])]+[abs(c.get('z',0))+c.get('l',c.get('r',0)) for c in IX['kit'][k].get('col',[])]+[0]) if k in IX['kit'] else 0 for k in kn])
    # 建物の中へ食い込む崖の岩：岩の大きさの半分まで空ける
    iw=np.array([k.startswith(('face_','cliff_','mossrock','boulder','greyrock')) for k in kn]);rr=np.array([K[k]['r'] if k in K else 0 for k in kn])
    for cx_,cz_,w_,l_,a_ in[(-829,1595.6,15,12,-.38),(-867,1612.6,9.4,7.4,-.32),(-885.4,1605.2,10,8.4,.42)]+[(x_,z_,5.4,6.8,math.pi/2) for x_,z_,_ in IE]:
        lx=(x-cx_)*math.cos(a_)-(zz-cz_)*math.sin(a_);lz=(x-cx_)*math.sin(a_)+(zz-cz_)*math.cos(a_);dd_=np.hypot(np.maximum(abs(lx)-w_/2,0),np.maximum(abs(lz)-l_/2,0));kill|=inn&iw[r['k']]&(dd_<rr[r['k']]*r['s']/8192*.62)
    for P_ in(NISHI,HIGASHI,UE,MISE,WATARI,FUNA): kill|=inn&(rad[r['k']]>0)&(KT(along(P_,dz=.4)[:,:2]).query(np.c_[x,zz])[0]<.75+rad[r['k']]*r['s']/8192)
    kill|=(abs(x+52.2)<1.5)&(abs(zz-210.6)<1.5)&(r['k']==kn.index('face_a'))        # 石段の下に埋まる崖の板
    kill|=(np.hypot(x-FL[0],zz-FL[1])<11)&np.isin(r['k'],[kn.index(q) for q in('pew','statue','cairn','column_fallen','stub','tree_a')])
    kill|=(np.hypot(x+251,zz+635)<21)&(r['k']==kn.index('cliff_a'))      # 忘れ鐘の穴の壁に貼り付いた岩の塊
    kill|=(abs(x+451.7)<1.5)&(abs(zz+1880.5)<1.5)&(r['k']==kn.index('slab_a'))      # 凍った滝の段の途中に刺さっていた板
    kill|=(np.hypot(x+58,zz-204.9)<1.2)&(r['k']==kn.index('tsue'))      # 宙で交わっていた杖
    kill|=(abs(x-1964)<1.5)&(abs(zz+58.3)<1.5)&(r['k']==kn.index('boulder_d'))      # 釜底の新しい棚を塞ぐ岩
    kA=((abs(x+52.2)<1.5)&(abs(zz-210.6)<1.5)&(r['k']==kn.index('face_a')))|((np.hypot(x+251,zz+635)<21)&(r['k']==kn.index('cliff_a')))|((abs(x+451.7)<1.5)&(abs(zz+1880.5)<1.5)&(r['k']==kn.index('slab_a')))|((np.hypot(x+58,zz-204.9)<1.2)&(r['k']==kn.index('tsue')))|((abs(x-1964)<1.5)&(abs(zz+58.3)<1.5)&(r['k']==kn.index('boulder_d')))
    if 'B' not in BUN: kill=kA;inn=inn&False
    if 'A' not in BUN: kill&=~kA
    dy=np.where(inn&~kill,dg,0);r['y']=np.clip(np.round((y+dy+64)/640*65535),0,65535);from collections import Counter;print('外した',int(kill.sum()),Counter(kn[k] for k in r['k'][kill]).most_common(12),'高さを合わせた',int((abs(dy)>.02).sum()),'残る',int((inn&~kill).sum()))
    ra,ta=SK.rec(A,{k:n for n,k in enumerate(kn)});R=np.concatenate([r[~kill],ra]);UU=np.concatenate([t_[~kill],ta]);cx=np.clip(R['x']/65535*256//32,0,7).astype(int);cz=np.clip(R['z']/65535*256//32,0,7).astype(int);o=np.lexsort((R['k'],cz*8+cx,UU));R,UU=R[o],UU[o];n=np.searchsorted(UU,np.arange(401)).astype('<u4');c=zlib.compressobj(9,zlib.DEFLATED,-15);z_=c.compress(n.tobytes()+R.tobytes())+c.flush();open(p,'wb').write(z_)
    # 白みの段の物は外してから、置き直す
    if 'B' in BUN: IX['sites']=[s for s in IX['sites'] if not(s['id'] in('shio_m_saltmen','ume_shio_y36','ume_shio_y246'))]
    for s in IX['sites']:
        if s['id']=='oto_naien': s['life']=[l_ for l_ in s.get('life',[]) if l_ not in FUKIAGE]+FUKIAGE
        if 'B' not in BUN: continue
        if s['id']=='ume_shio_y12': s['x'],s['z']=Y12;s['y']=round(float(yh(*Y12)),2)
        if s['id']=='iwa_shio_124':
            for i_ in s['items']: i_['x'],i_['z']=-2.,.7
        if s['id']=='shio_first_look':
            for i_ in s['items']: i_['x'],i_['z']=HAJI_I
    if 'B' in BUN:
        import life16;S16=dict(id='shio_shiomon',name='塩門の峠',kind='field',x=-845.,z=1605.,r=70,level=1,region='shio',y=round(float(at(-845.,1605.,HF)),2),foes=[],items=[],mech=[],gates=[],lights=[],life=life16.life(HF),inside=life16.inside());IX['sites']=[s for s in IX['sites'] if s['id']!='shio_shiomon']+[S16]
        IX['lights']+=life16.tomoshi()
        OK_='/tmp/claude-0/s/678062605581/scratchpad/foes/si/watasu/okiba.json'
        if os.path.exists(OK_):
            for s in json.load(open(OK_)): s={'items':[],'mech':[],'gates':[],'lights':[],**s};IX['sites']=[q for q in IX['sites'] if q['id']!=s['id']]+[s]
            ma=[[round(float(C0[0]+U[0]*t+875),2),round(float(C0[1]+U[1]*t-1655),2)] for t in(-1.45,0.,1.45)]
            rs=dict(id='shiomon_retsu',kind='site',x=-875.,z=1655.,y=3.6,r=12,level=1,region='shio',items=[],mech=[],gates=[],lights=[],foes=[dict(k='shio_retsu',no=i+1,x=round(float(p[0]+875),2),z=round(float(p[1]-1655),2),a=2.356,ma=ma,when=f'!slain:retsu_{i+1}&!slain:retsu_saru') for i,p in enumerate(RETSU)]);IX['sites']=[q for q in IX['sites'] if q['id']!='shiomon_retsu']+[rs]
    import oboreru16;'A' in BUN and print('溺れる敵の置き直し',oboreru16.naosu(IX['sites']))
    json.dump(IX,open(T+'/assets/world/index.json','w'),ensure_ascii=False,separators=(',',':'));json.dump(K,open(T+'/assets/kit.json','w'),ensure_ascii=False);print('置いた',len(A),'部品',len(MD),len(b)//1024,'KB')
