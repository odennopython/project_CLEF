"""五番櫓：体は流れ者（nagare）と同じ。得物の大鋸から頭を決める：折れた鋸の刃を、鉄の鉢に一巻きした兜。折れ口が頭の後ろへ突き出す"""
import nagare as moto
from nagare import *
C9=(0,1.0,.014)
def P9(a,r,y,z=.014,ov=1.12): a,r,y=np.broadcast_arrays(a,r,y); return np.stack([np.sin(a)*r,y,z+np.cos(a)*r*ov],-1)
def kabuto(K,b,**_):
    h={'head':1.}
    # 鉢：叩いた鉄。額から耳の上まで
    prof=PchipInterpolator([0,.10,.34,.60,.82,1],[.118,.121,.120,.102,.066,.002]); yy=lambda v:np.interp(v,[0,.10,.34,.60,.82,1],[1.704,1.722,1.770,1.822,1.852,1.864])
    sheet(K,'hachi','steel',lambda u,v:P9((u*2-1)*np.pi,prof(v)*(1+.02*np.sin((u*2-1)*np.pi*3+1)),yy(v)-.020*np.clip(-np.cos((u*2-1)*np.pi),0,1)*(1-v)),25,9,h,closed=True,rims=('v0',),roll=dict(v0=.0030),t=.0032,lip=.010,disp=lambda u,v,S,T_,X:.0013*fbm(X,55,3,5),dens=.9)
    # 大鋸の刃：平らな帯のまま一巻きし、左のこめかみから斜め後ろの上へまっすぐ離れて、折れ口で終わる。歯を大きく並べて巻くと、葉か羽根の冠に見える
    R,U0,LE=.139,.52,.56; a0,a1=-2.7,1.42; nh=36
    def ha(u,v):
        q=np.clip(u/U0,0,1); t=np.clip((u-U0)/(1-U0),0,1); a=a0+(a1-a0)*q; w=1-v; p=P9(a,R+w*.006+.002*np.sin(u*50),0*u); T=np.array([np.cos(a1)*1.,0,-np.sin(a1)*1.12]); T/=np.linalg.norm(T)
        s=(u*nh)%1.; toge=(.012+.030*ss(.0,.15,t))*np.where(s<.7,s/.7,(1-s)/.3); toge=toge*np.where(np.abs(u-.80)<.022,.1,1.); se=.074+.062*ss(0,.35,t)-.02*t; y=1.728-.045*ss(0,.35,t)+.150*t-toge*w+se*v
        ore=ss(.93,1.,t)*(.034*np.sin(v*8.5+.6)+.012*np.sin(v*23)); p=p+T*(t*LE+ore)[...,None]; return np.stack([p[...,0],y,p[...,2]],-1)
    sheet(K,'nokoba','steel',ha,nh*4+1,5,h,t=.0060,lip=.004,rims=ALL,disp=lambda u,v,S,T_,X:.0008*fbm(X,80,3,8)-.0014*np.exp(-((v-.86)/.03)**2),dens=1.)
    for i,a in enumerate((-2.2,-1.25,-.3,.65)): p=P9(np.array(a),.150,1.766); n=nz(np.array([np.sin(a),0,np.cos(a)])); tube(K,f'byou{i}','steel',np.stack([p-n*.010,p+n*.012]),lambda s:.0105*(1-.45*s),h,nl=2,nc=6,hc=8)
    # 留め：刃の付け根を鉄の環二つで抱え、革帯を鉢の上へ回して締める（自分で付けた兜と分かるように）
    T=np.array([np.cos(a1),0,-np.sin(a1)*1.12]); T/=np.linalg.norm(T); N=np.array([np.sin(a1),0,np.cos(a1)*1.12]); N/=np.linalg.norm(N); B0=P9(np.array(a1),R,1.768)
    for i,(d,hi) in enumerate(((-.026,.050),(.050,.066))):
        q=np.linspace(0,2*np.pi,25); c,s_=np.cos(q),np.sin(q); e=lambda x:np.sign(x)*np.abs(x)**.45; tube(K,f'kan{i}','steel',B0+T*d+N*(.004+e(c)[:,None]*.017)+np.array([0,1,0])*(e(s_)[:,None]*hi),lambda s:.0135+0*s,h,nl=24,nc=6,closed=True,hl=200,hc=16)
    def obi(u,v): k=np.abs(2*u-1); x=1-k; w_=np.clip(x*1.02,0,1); p=np.where((u<.5)[...,None],P9(0*u+1.25,prof(w_)+.006,yy(w_)+.004),P9(0*u+1.25-np.pi,prof(w_)+.006,yy(w_)+.004)); return p+(v-.5)[...,None]*.040*np.array([np.cos(1.25),0,-np.sin(1.25)])
    sheet(K,'obikawa','leather',obi,21,3,h,t=.0060,lip=.006,rims=ALL,dens=.8)
    # 首：刃を包んでいた古い革を後ろへ垂らし、右の肩には折れた刃の板を三枚重ねる
    sheet(K,'tare','leather',lambda u,v:P9(np.pi+(u-.5)*2.2,.114+.020*(1-v)**1.3+.006*np.sin(u*21)*(1-v),1.575+.016*np.sin(u*17)+(1.745-1.575)*v),17,8,{'head':.8,'neck':.2},rims=('v0','u0','u1'),roll=dict(v0=.0026),t=.0030,lip=.008,dens=.8)
    katate(K,'steel',3,L=1.3); katate(K,'steel',2,s=1,L=.75)
def katate(K,mat,n,s=-1,L=1.,fuchi=None):
    """片方の肩に重ねる板。s=-1 が右。n 枚を下から上へ重ね、縁を欠けさせる"""
    for i in range(n):
        o=i/max(n-1,1)
        def f(u,v,o=o,i=i):
            a=(u-.5)*(1.75-.25*o); q=1-v; x=.121+(.095+.125*(1-o)*L)*q+.030*(1-o); r=x; y=1.570-.018*o-(.020+(.105-.045*o)*q**1.5)-.045*(1-o)*q-.30*a**2*.12*(.4+q); kiz=.018*np.abs(np.sin(u*9.5*np.pi+i))*np.where(v<.05,1.,0.) if fuchi is None else fuchi(u,v)
            return np.stack([s*(r*np.cos(a*.75)+.0),y-kiz+.010*o+.012*(1-o)*0,-.012+np.sin(a)*(.105+.055*q)],-1)
        sheet(K,f'kata{s}{i}',mat,f,20,6,{'chest':1.},t=.0070,lip=.006,rims=ALL,roll=dict(v0=.0022),disp=lambda u,v,S,T_,X:.0012*fbm(X,60,3,4+i),dens=.95)
moto.zukin=kabuto
def build(b):
    K,T=moto.build(b); K.p=[d for d in K.p if d['name'] not in('nitai',)]; return K,T
CFG=dict(moto.CFG,rust=.12)
V_=[([((0,1.0,0),22,4,3.7),((0,1.0,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.70,.02),25,4,1.15),((0,1.70,.02),200,8,1.15)],dict(W=440,HH=440))]
if __name__=='__main__': stage('ro5',body,build,[c_skirt],lambda K,b,T:None,V_)
