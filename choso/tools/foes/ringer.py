"""霧鐘の子：霧の日に舟へ岸を教えた小柄な人。耳と顔を布で幾重にも塞ぎ、大人の刺し子を引きずる。"""
from sew import *
ST=dict(pad=.010,roll=.0026,etch=[],lames=3,seed=1101)
def body(): return starve(rigged(dict(armL=(.168,1.440,-.012),foreL=(.352,1.215,-.018),handL=(.506,1.018,.004)),lv=2,grip=(.013,.013)),.55)
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); tt=T['tor']; hn=lambda G,*k:G[:,[B_(x+s) for x in k for s in 'LR']].sum(1); skinpart(K,b,'hands',lambda v,G:(hn(G,'hand')>.10)|(v[:,1]>1.50)&(np.abs(v[:,0])<.12),3000); scarf(K,b,'scarf','linen',5)
    shellpart(K,b,'coat','quilt',lambda v,G:(v[:,1]>1.0)&(v[:,1]<1.535)&(hn(G,'fore','hand')<.45),lambda v:.030+.016*ss(1.35,1.1,v[:,1]),2400,.013,3); legwraps(K,b,T,tris=1000); shoes(K,b,T,ST)
    # 耳と口を塞ぐ布：頭に斜めに四重
    v,q=b['v'],b['q']; G=gw(b); R=head_r(b,.0,3.); h0=J['head']
    for i,(tl,dy,wd,az0) in enumerate(((.10,.058,.078,0.),(-.16,.012,.070,.6),(.24,-.030,.066,1.2),(-.05,.092,.060,2.2))):
        def P(u,v_,tl=tl,dy=dy,wd=wd,az0=az0,i=i):
            a=(u*2-1)*np.pi+az0; e=np.arcsin(np.clip((dy-.055+(v_-.5)*wd+tl*.095*np.sin(a+az0))/.125,-.86,.93)); r=R(a,e)+.010+.0042*i+.0022*np.sin(v_*3.1*3+2*np.sin(a*2+i))+.003*(1-v_)+.020*g(a%(2*np.pi)-np.pi*0,.30)*ss(-.35,-.1,-e)*0; return sph(a,e,r)
        sheet(K,f'wind{i}','linen',P,25,5,{'head':1.} if i!=2 else {'head':.8,'neck':.2},closed=True,rims=('v0','v1'),roll=dict(v0=.0012,v1=.0012),t=.0016,lip=.010,disp=lambda u,v_,S,T_,X,i=i:.0012*fbm(X,55,3,i)+.0016*np.sin(v_*22+5*np.sin(u*9+i))*np.sin(np.pi*v_),dens=1.35)
    def Pc(u,v_): a=(u*2-1)*np.pi; e=(30+59.5*v_)*D2; return sph(a,e,R(a,e)+.011+.0022*np.sin(a*3+v_*5)+.0015*np.sin(v_*26))
    sheet(K,'crownw','linen',Pc,25,8,{'head':1.},closed=True,rims=('v0',),t=.0016,lip=.010,disp=lambda u,v_,S,T_,X:.0014*fbm(X,50,3,9)+.0016*np.sin(v_*30+4*np.sin(u*8)))
    c=sph(np.array(2.55),np.array(.05),np.array(.150)); kn=c; organic_knot(K,kn)
    beltrope(K,T,'cord',1.06,.052,.0100,{'hips':.6,'spine':.4},3); 
    # 鈴の舌を首から下げる（眠る間は外している）
    f=np.linspace(-50,50,13)*D2; y1=1.40-.15*np.cos(f*1.7); tube(K,'neckc','rope',tt.P(ty(y1),f,.052),.0036,{'chest':1.},nl=11,nc=5,hc=10); p=tt.P(ty(1.235),0.,.060); lathe(K,'clap','steel',[(.0035,.0),(.0045,-.035),(.0115,-.055),(.0135,-.070),(.009,-.082),(.0006,-.086)],p,{'chest':1.},nu=11,nv=8,rims=())
    return K,T
def organic_knot(K,c):
    for i,(p,r) in enumerate((([[0,0,0],[.018,.012,-.010],[.006,.026,-.016],[-.014,.010,-.012],[0,-.002,.002]],.011),([[0,0,0],[.012,-.040,-.014],[.020,-.110,-.018],[.014,-.185,-.012]],.013),([[0,0,0],[-.010,-.030,-.016],[-.022,-.085,-.022],[-.030,-.140,-.014]],.012))): tube(K,f'knot{i}','linen',c+np.array(p),lambda s,r=r:r*(1-.35*s),{'head':1.},nl=6,nc=6,hc=20,asp=.45,disp=lambda s,f,u:.0014*np.sin(f*4+s*90)+.0008*np.sin(s*300))
def c_coat(K,b,T): dropskirt(K,b,T,'tail','quilt',1.050,.46,.050,.120,7,20,lambda u:.04*np.sin(u*15+1)+.03*np.sin(u*41)+.02*np.sin(u*83),cols(K,b,('hose',),False),'rk',nu=84,nv=44,seed=5,amp=.022,stiff=3.,mass=.7,sd=53)
def c_sleeves(K,b,T): [dropsleeve(K,b,T,n,'quilt',cols(K,b,('coat',),True),'rs',wide=.045,hang=.090,end=1.0,sd=57) for n in 'LR']
CFG=dict(rust=.6,water=.40,wet=.9,salt=.05,saltk=.5,quilt=np.array([.085,.088,.085],np.float32),linen=np.array([.27,.225,.135],np.float32))
V_=[([((0,1.0,0),22,4,3.7),((0,1.0,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.66,.02),25,2,.9),((-.48,1.0,.05),-40,5,.6)],dict(W=440,HH=440))]
if __name__=='__main__': stage('ringer',body,build,[c_coat,c_sleeves],lambda K,b,T:None,V_)
