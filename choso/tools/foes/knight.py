"""堰板持ち：水門の板を立てる役。割れた小鐘を頭にかぶり、刺し子の仕事着、革の長い前垂れ、腿までの革袴。"""
from sew import *
import bellhelm as _p
OVER=1
ST=dict(pad=.0095,roll=.0036,etch=[.0095],lames=3,seed=501,big=1.05,rope=0)
def body(): return rigged({'armL':(.196,1.462,-.012),'foreL':(.402,1.222,-.018)},lv=2,grip=(.018,.020))
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); arm=lambda G:G[:,[B_(x+s) for x in('arm','fore','hand') for s in 'LR']].sum(1); tt=T['tor']
    _p.bell_helm(K,_p.ST)
    shellpart(K,b,'coat','quilt',lambda v,G:(v[:,1]>1.0)&(v[:,1]<1.545)&(G[:,[B_('handL'),B_('handR')]].sum(1)<.3),lambda v:.013+.007*ss(1.35,1.05,v[:,1]),2900,.010,2); scarf(K,b,'scarf','linen',3)
    shellpart(K,b,'waders','boot',lambda v,G:(v[:,1]<1.04)&(v[:,1]>.10)&(arm(G)<.2),lambda v:.011+.012*ss(.82,.95,v[:,1])*ss(1.0,.95,v[:,1])+.006*ss(.35,.12,v[:,1]),1700,.0075,5,f=30.,sm_=160)
    T=over(b); tt=T['tor']
    for n in 'LR':
        gauntlet(K,b,T['arm'+n],n,ST); boot(K,b,T['foot'+n],n,ST,plates=False,seed=n=='L'); t=T['arm'+n]; e=t.at(J['fore'+n])[0][0]
        for i,x in enumerate((e+.10,e+.20)): f_=np.linspace(-170,170,17)*D2; pts=t.P(np.full(17,x),f_,.0055); strap(K,f'as{n}{i}',pts,nz(pts-t._i(t.A,np.full(17,x*399))),.016,{'fore'+n:1.},nv=11,t=.0024)
        l=T['leg'+n]; f_=np.linspace(-180,180,21)*D2; k=l.at(J['shin'+n])[0][0]
        for i,x in enumerate((k+.085,)): pts=l.P(np.full(21,x),f_,.0065); nr=nz(pts-l._i(l.A,np.full(21,x*399))); strap(K,f'ls{n}{i}',pts,nr,.022,{'shin'+n:1.},nv=13,t=.0030); buckle(K,f'lb{n}{i}',pts[7]+nr[7]*.003,nr[7],pts[8]-pts[6],{'shin'+n:1.},(.030,.026),.0022)
    # 左肩だけの鉄当て：板の重みと水を受ける側
    spaulder(K,T['armL'],'L',{**ST,'pad':.0085}); K.p=[d for d in K.p if not d['name'].startswith('rere')]
    # 板を吊る肩革（右肩から左脇へ、二重）
    for j,o in enumerate((0,.042)):
        s=np.linspace(0,1,19); fa=np.interp(s,[0,.28,.62,1],[-30,6,58,124])*D2; yy=np.interp(s,[0,.28,.62,1],[1.505,1.36,1.20,1.10])-o; pts=tt.P(ty(yy),fa,.0085+.002*j); nr=nz(pts-np.stack([0*s,yy,0*s],1)); strap(K,f'sling{j}',pts,nr,.034,{'chest':.8,'spine':.2},nv=15,t=.0040); buckle(K,f'slb{j}',pts[12]+nr[12]*.003,nr[12],pts[13]-pts[11],{'chest':1.},(.046,.038),.0030,mat='steel')
    strapbelt(K,T,1.075,.0085,.042,buck=False); beltrope(K,T,'cord',1.03,.0105,.0085,{'hips':1.},2)
    # 腰の楔と木槌
    c=tt.P(ty(1.03),-78*D2,.030); o=nz(c*V(1,0,1)); x=np.cross(V(0,1,0),o); hp={'hips':.8,'thighR':.2}
    for i in range(3): p=c+x*(.034*i-.034); f=lambda s,i=i:np.interp(s,[0,.75,1],[.0125,.0105,.004]); tube(K,f'wedge{i}','wood',np.stack([p+V(0,.05,0),p-V(0,.01,0),p-V(0,.105,0)]),f,hp,nl=4,nc=4,hc=8,asp=.6)
    p=tt.P(ty(1.02),70*D2,.036); tube(K,'mal','wood',np.stack([p+V(0,.05,0),p-V(0,.06,0),p-V(0,.20,.0)]),.0115,{'hips':.8,'thighL':.2},nl=5,nc=7,hc=14,disp=lambda s,f,u:.0008*np.sin(f*3+s*30)); h=p-V(0,.205,0); o=nz(p*V(1,0,1)); x=np.cross(V(0,1,0),o); tube(K,'malh','wood',np.stack([h-x*.060,h-x*.02,h+x*.02,h+x*.060]),lambda s:.031*(1-.10*np.abs(2*s-1)**6),{'hips':.6,'thighL':.4},nl=5,nc=9,hc=20,disp=lambda s,f,u:.0014*np.sin(f*5+s*60)-.002*(np.abs(s-s.max()/2)<.004)); return K,T
def c_tail(K,b,T): dropskirt(K,b,T,'tail','quilt',1.045,.62,.012,.105,62,70,lambda u:.03*np.sin(u*13+1)+.02*np.sin(u*37),cols(K,b,('waders',),False),'kt',nu=72,nv=40,seed=5,amp=.018,stiff=3.5,mass=.8,sd=39,lo=(25,13))
def c_apron(K,b,T):
    """胸から脛までの革の前垂れ。水に晒されて端が反る"""
    tt=T['tor']; nu,nv=40,54; u=np.linspace(0,1,nu); G=np.zeros((nv,nu,3))
    for j,t in enumerate(np.linspace(0,1,nv)):
        y=1.44-(1.44-.33)*t*(1-(.03*np.sin(u*9)+.02*np.sin(u*31)+.05*ss(.6,1,u))); hw=.115+.090*ss(.12,.5,t); x=(2*u-1)*hw; r=np.array([tt.r(ty(np.clip(a,.80,1.54)),0.) for a in y]); G[j]=np.stack([x,y,(r+.020+.024*ss(1.17,1.08,y)+.05*ss(.95,.5,y))*np.sqrt(np.clip(1-(x/.33)**2,.2,1))-.008],-1)
    env=lambda y:np.interp(y,[.79,.90,1.0,1.10,1.2,1.5],[.014,.024,.036,.034,.016,.011]); pin=np.zeros((nv,nu)); pin[:2]=1; pin[int(nv*.31)-1:int(nv*.31)+2]=.35; S_=drape(G,[envelope(T,.80,1.50,env)]+cols(K,b,('waders',),False),pin,frames=50,mass=1.1,tension=30,bend=9.,gap=.006,self_=False,q=6,tag='apron')
    def w(P): W=skirt_w(P); t=ss(1.02,1.14,P[:,1])[:,None]; W=W*(1-t); W[:,B_('chest')]+=t[:,0]; return W
    d=sheet(K,'apron','leather',None,13,21,w,G=S_,roll=dict(u0=.0022,u1=.0022,v0=.0022,v1=.0022),rims=ALL,t=.0045,lip=.010,disp=cloth_disp(35,.014),dens=1.1); [rivets(d,[(x,.012)],.0055,.0034,'steel') for x in(.06,.94)]
def dress(K,b,T):
    dd={d['name']:d for d in K.p}; r=np.random.default_rng(3); h=clump(dd['helm'],[(.33,.22),(.68,.80)],10,(.03,.06),4); t2=[]
    for c,n in h:
        if all(np.linalg.norm(c-q)>.012 for q,_ in t2): t2.append((c,n))
    barnacles(K,'barH',t2,{'head':1.},seed=5,R=(.005,.013))
    for i,(k,u,v,L) in enumerate((('sling0',.5,.10,.26),('sling0',.5,.18,.20),('copL',.35,.5,.26),('belt',.5,.30,.30),('belt',.5,.72,.36),('belt',.5,.80,.24))): p,n=surf(dd[k],np.array(u),np.array(v),.002); kelp(K,f'kelp{i}',p,n,L,r.uniform(.018,.032),dd[k]['w'],seed=i+20,nv=7)
CFG=dict(rust=.80,tarn=.9,water=.80,wet=.9,salt=.12,saltk=.5,quilt=np.array([.040,.066,.098],np.float32))
V_=[([((0,1.0,0),22,4,3.7),((0,1.0,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.72,.02),25,2,.85),((.25,1.30,.1),35,6,1.0)],dict(W=440,HH=440))]
if __name__=='__main__': stage('knight',body,build,[c_apron,c_tail],dress,V_)
