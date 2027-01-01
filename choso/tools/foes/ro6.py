"""六番櫓：体は洗い女（laundress）と同じ。長い竿の得物から頭を決める：竿先を見通す革の長い目庇と、肩まで広がって垂れる鉄の鱗"""
import laundress as moto
from laundress import *
from ro5 import P9
def kabuto(K,b,**_):
    h={'head':1.}; print('頭の頂',b['v'][:,1].max()); ky=[0,.10,.34,.60,.82,1]
    # 低く平たい鉄の鉢。革の鉢から布を被せた形は、頭に布を巻いた人に見えた（高く丸い鉢に縁を付けた形は、嫌な物に見えた）
    prof=PchipInterpolator(ky,[.124,.132,.134,.120,.090,.002]); yy=lambda v:np.interp(v,ky,[1.716,1.732,1.776,1.820,1.840,1.850])
    sheet(K,'hachi','steel',lambda u,v:(lambda a:P9(a,prof(v)*(1+.035*np.cos(a*3)*(1-v)),yy(v)-.024*np.clip(-np.cos(a),0,1)*(1-v)))((u*2-1)*np.pi),25,8,h,closed=True,rims=(),t=.0036,lip=.010,disp=lambda u,v,S,T_,X:-.0030*np.exp(-(((u*6)%1.-.5)/.035)**2)*ss(1.,.9,v)+.0012*fbm(X,45,3,4),dens=.85)
    # 目庇：舳先のように長く尖って鼻先まで隠す。竿先だけを見通す
    def hisashi(u,v): a=(u-.5)*2.5; k=np.exp(-(a/.46)**2); m=np.clip(np.cos(a*1.2),0,1); return P9(a*(1-.42*v*k),.128+.030*v*m+.155*v**1.05*k,1.782-v*(.040*m+.118*k)-.016*(1-m)+.040*k*v*(1-v))
    sheet(K,'hisashi','steel',hisashi,25,8,h,t=.0060,lip=.012,rims=ALL,roll=dict(v1=.0044),disp=lambda u,v,S,T_,X:.0012*fbm(X,45,3,4)-.0016*np.exp(-((v-.86)/.022)**2)+.0060*np.exp(-((u-.5)/.018)**2),dens=.9)
    # 後ろの垂れ：鉢の縁から肩の下まで垂らした古い革。二股に裂け、右が長い（丸い頭に環、という後ろ姿を崩す）
    def ushiro(u,v):
        a=np.pi+(u-.5)*(1.5+.5*(1-v)); q=1-v; g=np.exp(-((u-.56)/.10)**2); L=.40+.16*ss(.62,.95,u)-.20*g*1.-.03*np.abs(np.sin(u*23)); d=q*L
        r=np.interp(d,[0,.05,.12,.24,.36,.60],[.128,.142,.160,.214,.266,.285]); y=np.interp(d,[0,.05,.12,.24,.36,.60],[1.772,1.735,1.680,1.590,1.520,1.330]); w=np.sin(u*15+.6)*.010*q; return P9(a*1.+.0*u,r+w,y,-.004,1.0)
    sheet(K,'ushiro','leather',ushiro,23,12,lambda X:(lambda t:np.eye(len(BONES))[B_('head')]*t[:,None]+np.eye(len(BONES))[B_('chest')]*(1-t)[:,None])(ss(1.54,1.70,X[:,1])),t=.0048,lip=.010,rims=ALL,roll=dict(v0=.0030),disp=lambda u,v,S,T_,X:.0014*fbm(X,40,3,4)-.0014*np.exp(-((np.abs(u-.5)-.46)/.012)**2),dens=.9)
    # 鉄の鱗：首を囲む一段目は頭に、肩へ寝る二段目は胸に付く。二段目は竿を担ぐ左を空け、右の肩だけへ長く張る
    def hori(rn,cn): return lambda u,v,S,T_,X:(lambda q:(lambda k:(lambda f,s:(lambda e:.0052*ss(-.62,-.02,e)*ss(.0,-.03,e)-.0034*ss(-.03,.02,e)-.0018*np.exp(-((np.abs(s)-.5)/.05)**2))(f-1.0+1.5*s*s))(q-k,((u*cn+.5*(k%2))%1.)-.5))(np.floor(q)))((1-v)*rn)
    def kubi(u,v): a=np.pi+(u-.5)*6.0; q=1-v; mae=np.clip(np.cos(a),0,1); return P9(a,.126+.062*q**1.35+.004*(1-(q*4)%1.),1.738-.045*mae-.160*q-.022*np.abs(np.sin(u*24*np.pi))*np.where(q>.9,1.,0.),.010+.010*mae*q,1.0+.12*mae)
    sheet(K,'uroko','steel',kubi,25,9,{'head':.75,'neck':.25},t=.0040,lip=.006,rims=('v0','u0','u1'),disp=hori(4,24),dens=1.05)
    def kata(u,v): a=np.pi+(u-.5)*6.1; q=1-v; m=ss(-.35,1.,-np.sin(a)); L=.055+.150*m; sx=np.abs(np.sin(a)); r=.112+L*q; y=1.588-.012*np.clip(np.cos(a),0,1)-(.050+.085*m)*q**1.25-(.060)*(1-sx)*q-.026*np.abs(np.sin(u*30*np.pi))*np.where(q>.92,1.,0.); return np.stack([np.sin(a)*r,y,-.004+np.cos(a)*(.118+.075*q)],-1)
    sheet(K,'katauroko','steel',kata,31,10,{'chest':1.},t=.0044,lip=.006,rims=('v0','u0','u1'),disp=hori(5,30),dens=1.05)
moto.zukin=kabuto
def ashi(K,b,T):
    """踝の上までの革の作業靴。布を巻いただけだと、裸足に見えた"""
    for s in 'LR': boot(K,b,T['foot'+s],s,dict(pad=.010,roll=.0026,etch=[],lames=3,seed=1501),plates=False,seed=s=='L')
# 腰は細く、脚は布で巻く（白い素足が一番目に付いた）。裾は脛の上まで、前を割る
def body():
    b=moto.body(); v=b['v']; v[:,0]*=1-.10*np.exp(-((v[:,1]-1.13)/.085)**2)*region(b,'spine','hips','chest'); v[:,2]-=(v[:,2]-.0)*.08*np.exp(-((v[:,1]-1.13)/.085)**2)*region(b,'spine','hips','chest'); return b
_sk=moto.skinpart; moto.skinpart=lambda K,b,name,keep,tris,**k:_sk(K,b,name,lambda v,G:keep(v,G)&(v[:,1]>.9),3600,**k)
def build(b):
    K,T=moto.build(b); K.p=[d for d in K.p if not d['name'].startswith(('geta','ha','hanao')) or d['name']=='hachi']; J=b['J']; tt=T['tor']
    shellpart(K,b,'momohiki','quilt',lambda v,G:(v[:,1]<1.0)&(v[:,1]>.43)&(G[:,[B_(x+s) for x in('arm','fore','hand') for s in 'LR']].sum(1)<.2),lambda v:.002+.012*ss(.66,.50,v[:,1]),1500,.003,6,f=30.); ashi(K,b,T)
    for s in 'LR':
        t=T['leg'+s]; kn=t.at(J['shin'+s])[0][0]; bandage(K,'maki'+s,t,kn+.05,.97,8.,.052,.005,{'shin'+s:1.},seed=ord(s)+5,mat='linen',nl=46)
    # 背に替えの柄を三本、扇のように負う。腰の後ろで束ね、頭の上まで開く
    c0=np.array([.015,1.075,-.185]); 
    for i,(an,L0,L1) in enumerate(((-.44,.30,.84),(.02,.36,.92),(.46,.26,.66))):   # 長さも先もばらす：一本は裂けた折れ口、二本は長い帆針の穂（細く揃うと矢か釣竿、太い鉄の筒だと掃除道具か火器に見えた）
        d=nz(np.array([np.sin(an),np.cos(an),-.16-.03*(i==1)])); o=c0+np.array([0,0,-.020*(i==1)]); p=np.stack([o+d*q for q in np.linspace(-L0,L1,9)]); tube(K,f'eda{i}','wood',p,lambda s:.0185+.0045*np.sin(s*9+i)-(.016*ss(L0+L1-.10,L0+L1,s) if i==0 else 0),{'chest':.75,'spine':.25},nl=11,nc=7,hc=12)
        if i: tube(K,f'hari{i}','steel',np.stack([o+d*(L1-.06),o+d*(L1+.02),o+d*(L1+.20),o+d*(L1+.34-.08*(i==2))]),lambda s:np.interp(s,[0,.05,.085,.30,.42],[.026,.026,.017,.012,.002]),{'chest':.75,'spine':.25},nl=9,nc=7,hc=10)
    a=np.linspace(0,2*np.pi,25)[:-1]
    for i,(y,w) in enumerate(((1.075,.062),(1.290,.100))): tube(K,f'taba{i}','leather',np.stack([.015+np.sin(a)*w,y+.018*np.sin(a+1),-.185-(y-1.075)*.17+.006+np.cos(a)*.027],1),.0125,{'chest':.75,'spine':.25},nl=24,nc=5,closed=True,hl=200,hc=10)
    return K,T
def c_skirt(K,b,T): dropskirt(K,b,T,'suso','quilt',1.075,.62,.018,.085,10,26,lambda u:.05*np.sin(u*13)+.03*np.sin(u*41)+.02*np.sin(u*97),cols(K,b,('momohiki',),False),'l6',nu=80,nv=42,seed=4,amp=.014,lo=(33,14),stiff=1.6,mass=.6,sd=87)
CFG=dict(moto.CFG,rust=.55)
V_=[([((0,.95,0),22,4,3.7),((0,.95,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.64,.02),25,4,1.15),((0,1.64,.02),200,8,1.15)],dict(W=440,HH=440))]
if __name__=='__main__': stage('ro6',body,build,[c_skirt],lambda K,b,T:None,V_)
