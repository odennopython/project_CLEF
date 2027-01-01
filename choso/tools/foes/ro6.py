"""六番櫓：体は洗い女（laundress）と同じ。長い竿の得物から頭を決める：竿先を見通す革の長い目庇と、肩まで広がって垂れる鉄の鱗"""
import laundress as moto
from laundress import *
from ro5 import P9
def kabuto(K,b,**_):
    h={'head':1.}; print('頭の頂',b['v'][:,1].max()); ky=[0,.10,.34,.60,.82,1]
    # 低く平たい革の鉢（高く丸い鉢に縁を付けた形は、嫌な物に見えた）
    prof=PchipInterpolator(ky,[.124,.132,.134,.120,.090,.002]); yy=lambda v:np.interp(v,ky,[1.716,1.732,1.776,1.820,1.840,1.850])
    sheet(K,'hachi','leather',lambda u,v:(lambda a:P9(a,prof(v)*(1+.035*np.cos(a*3)*(1-v)),yy(v)-.024*np.clip(-np.cos(a),0,1)*(1-v)))((u*2-1)*np.pi),25,8,h,closed=True,rims=(),t=.0036,lip=.010,disp=lambda u,v,S,T_,X:-.0030*np.exp(-(((u*6)%1.-.5)/.035)**2)*ss(1.,.9,v)+.0012*fbm(X,45,3,4),dens=.85)
    # 目庇：舳先のように長く尖って鼻先まで隠す。竿先だけを見通す
    def hisashi(u,v): a=(u-.5)*2.5; k=np.exp(-(a/.46)**2); m=np.clip(np.cos(a*1.2),0,1); return P9(a*(1-.42*v*k),.128+.030*v*m+.155*v**1.05*k,1.782-v*(.040*m+.118*k)-.016*(1-m)+.040*k*v*(1-v))
    sheet(K,'hisashi','leather',hisashi,25,8,h,t=.0060,lip=.012,rims=ALL,roll=dict(v1=.0044),disp=lambda u,v,S,T_,X:.0012*fbm(X,45,3,4)-.0016*np.exp(-((v-.86)/.022)**2)+.0060*np.exp(-((u-.5)/.018)**2),dens=.9)
    # 後ろの垂れ：鉢の頂から肩の下まで掛けた古い革。二股に裂け、右が長い（丸い頭に環、という後ろ姿を崩す）
    def ushiro(u,v):
        a=np.pi+(u-.5)*(1.5+.5*(1-v)); q=1-v; g=np.exp(-((u-.56)/.10)**2); L=.40+.16*ss(.62,.95,u)-.20*g*1.-.03*np.abs(np.sin(u*23)); d=q*L
        r=np.interp(d,[0,.05,.12,.24,.36,.60],[.070,.138,.150,.200,.262,.285]); y=np.interp(d,[0,.05,.12,.24,.36,.60],[1.858,1.832,1.768,1.655,1.560,1.330]); w=np.sin(u*15+.6)*.010*q; return P9(a*1.+.0*u,r+w,y,-.004,1.0)
    sheet(K,'ushiro','leather',ushiro,23,12,lambda X:(lambda t:np.eye(len(BONES))[B_('head')]*t[:,None]+np.eye(len(BONES))[B_('chest')]*(1-t)[:,None])(ss(1.54,1.70,X[:,1])),t=.0048,lip=.010,rims=ALL,roll=dict(v0=.0030),disp=lambda u,v,S,T_,X:.0014*fbm(X,40,3,4)-.0014*np.exp(-((np.abs(u-.5)-.46)/.012)**2),dens=.9)
    # 鉄の鱗：首を囲む一段目は頭に、肩へ寝る二段目は胸に付く。二段目は竿を担ぐ左を空け、右の肩だけへ長く張る
    def hori(rn,cn): return lambda u,v,S,T_,X:(lambda q:(lambda k:(lambda f,s:(lambda e:.0052*ss(-.62,-.02,e)*ss(.0,-.03,e)-.0034*ss(-.03,.02,e)-.0018*np.exp(-((np.abs(s)-.5)/.05)**2))(f-1.0+1.5*s*s))(q-k,((u*cn+.5*(k%2))%1.)-.5))(np.floor(q)))((1-v)*rn)
    def kubi(u,v): a=np.pi+(u-.5)*6.0; q=1-v; mae=np.clip(np.cos(a),0,1); return P9(a,.126+.062*q**1.35+.004*(1-(q*4)%1.),1.738-.045*mae-.160*q-.022*np.abs(np.sin(u*24*np.pi))*np.where(q>.9,1.,0.),.010+.010*mae*q,1.0+.12*mae)
    sheet(K,'uroko','steel',kubi,25,9,{'head':.75,'neck':.25},t=.0040,lip=.006,rims=('v0','u0','u1'),disp=hori(4,24),dens=1.05)
    def kata(u,v): a=np.pi+(u-.5)*6.1; q=1-v; m=ss(-.35,1.,-np.sin(a)); L=.055+.150*m; sx=np.abs(np.sin(a)); r=.112+L*q; y=1.588-.012*np.clip(np.cos(a),0,1)-(.050+.085*m)*q**1.25-(.060)*(1-sx)*q-.026*np.abs(np.sin(u*30*np.pi))*np.where(q>.92,1.,0.); return np.stack([np.sin(a)*r,y,-.004+np.cos(a)*(.118+.075*q)],-1)
    sheet(K,'katauroko','steel',kata,31,10,{'chest':1.},t=.0044,lip=.006,rims=('v0','u0','u1'),disp=hori(5,30),dens=1.05)
moto.zukin=kabuto
def build(b): return moto.build(b)
CFG=dict(moto.CFG,rust=.55)
V_=[([((0,.95,0),22,4,3.7),((0,.95,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.64,.02),25,4,1.15),((0,1.64,.02),200,8,1.15)],dict(W=440,HH=440))]
if __name__=='__main__': stage('ro6',body,build,[c_skirt,c_apron],lambda K,b,T:None,V_)
