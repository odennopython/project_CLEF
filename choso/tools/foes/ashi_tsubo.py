"""壺かぶり：声を外へ漏らさぬため、素焼きの大壺をかぶり続ける人。壺は props.py（割れるので別の物）。中の頭は細り、白い。"""
from sew import *
ST=dict(pad=.010,roll=.0026,etch=[],lames=3,seed=1301)
def body(): return starve(rigged({},lv=2,grip=(.014,.014)),.75)
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); tt=T['tor']; hn=lambda G,*k:G[:,[B_(x+s) for x in k for s in 'LR']].sum(1)
    skinpart(K,b,'skin',lambda v,G:(hn(G,'hand','fore')>.3)|(v[:,1]>1.42)&(np.abs(v[:,0])<.16)|(hn(G,'arm')>.12)|(v[:,1]<.70),5200); eyes(K,b)
    shellpart(K,b,'shirt','linen',lambda v,G:(v[:,1]>1.0)&(v[:,1]<1.47)&(hn(G,'arm','fore','hand')<.55),lambda v:.015,1300,.0090,6)
    # 壺の重みを受ける藁の肩当て
    for i,(r,y) in enumerate(((.118,1.515),(.136,1.498),(.152,1.478))): a=np.linspace(0,2*np.pi,33)[:-1]; tube(K,f'pad{i}','straw',np.stack([np.sin(a)*r*1.12,y-.030*np.abs(np.sin(a))**3+.006*np.cos(a*3+i),np.cos(a)*r*.95-.008],1),.0165,{'chest':1.},nl=25,nc=6,closed=True,hl=520,hc=18,disp=lambda s,f,u:.0026*np.sin(s/.016*2*np.pi+f*2)+.0010*np.sin(f*9+s*140))
    beltrope(K,T,'cord',1.035,.026,.0085,{'hips':1.},2)
    for s in 'LR': t=T['arm'+s]; e=t.at(J['fore'+s])[0][0]; bandage(K,'wr'+s,t,e+.16,.965,3.6,.036,.004,{'fore'+s:1.},seed=ord(s),nl=26)
    # 腰に下げた壺の欠片（名を書いた物）
    for i,az in enumerate((-60,-38,52)):
        p=tt.P(ty(.965),az*D2,.050); o=nz(p*V(1,0,1)); x=np.cross(V(0,1,0),o); tailrope(K,f'st{i}',[tt.P(ty(1.03),az*D2,.036),p+V(0,.02,0),p+V(0,-.004,0)],.0026,{'hips':1.},nl=3); r0=np.random.default_rng(i); an=np.sort(r0.uniform(0,2*np.pi,7)); rr=r0.uniform(.030,.046,7)
        def P(u,v,p=p,o=o,x=x,an=an,rr=rr): a=u*2*np.pi; r=np.interp(a,np.r_[an-2*np.pi,an,an+2*np.pi],np.tile(rr,3)); return p-V(0,.040,0)+x*(np.cos(a)*r*(.02+.98*v))[...,None]+V(0,1,0)*(np.sin(a)*r*(.02+.98*v))[...,None]+o*(.010*(1-v*v))[...,None]
        e=1e-3; q=np.array(.2); m=np.array(.6); nn=np.cross(P(q+e,m)-P(q-e,m),P(q,m+e)-P(q,m-e)); sheet(K,f'shard{i}','clay',P,13,3,{'hips':.7,'thigh'+('L' if az>0 else 'R'):.3},closed=True,flip=nn@o<0,rims=('v1',),roll=dict(v1=.0008),t=.006,lip=.010)
    return K,T
def c_skirt(K,b,T): dropskirt(K,b,T,'skirt','linen',1.045,.60,.020,.075,0,0,lambda u:.05*np.sin(u*13+1)+.035*np.sin(u*37)+.03*np.sin(u*71),[(b['v'],b['q'])],'tk',nu=78,nv=40,seed=9,amp=.017,closed=True,lo=(39,13),sd=73)
CFG=dict(water=.55,wet=1.,salt=.0,saltk=.3,linen=np.array([.115,.085,.052],np.float32))
V_=[([((0,1.0,0),22,4,3.7),((0,1.0,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.60,.05),25,2,.9),((-.55,1.0,.05),-40,5,.7)],dict(W=440,HH=440))]
if __name__=='__main__': stage('ashi_tsubo',body,build,[c_skirt],lambda K,b,T:None,V_)
