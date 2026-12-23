"""痩せた射手：長い尾の頭巾、口を覆う麻布、骨の浮いた腕、巻き布、背の矢筒。"""
from parts import *
ST=dict(pad=.010,roll=.0026,etch=[],lames=3,seed=601)
def body(): return starve(rigged({},lv=2,grip=(.012,.017)),.85)
def skin_parts(K,b,cuts,tris=2600,name='skin'):
    v,q,W,nm=b['v'],b['q'],b['W'],b['names']; G=merge_w(W,nm); x,f,i=sub(v,q,cuts(v,G)); organic(K,name,'skin',x,f,tris,G[i],angle=1.25,dens=1.25)
def eyes(K,b,deep=.004):
    """眼球を眼窩へ落とす"""
    A=src(); J=b['J']; M,t=b['T']['head']; b0=np.load(C+'body0.npz')['v']; cx=(b0[:,0].min()+b0[:,0].max())/2
    for n in 'LR':
        e=np.load(C+f'eye{n}.npz'); v=e['v'].astype(float); v[:,0]-=cx; v=v@M.T+t-V(0,0,deep); organic(K,'eye'+n,'teeth',v,e['q'],90,{'head':1.},dens=1.6)
def quiver(K,b,T):
    ch={'chest':1.}; a,z=V(-.105,1.04,-.185),V(.150,1.54,-.205); ax=nz(z-a); L=np.linalg.norm(z-a); pr=[(.0,.0),(.046,.002),(.050,.02),(.051,L*.5),(.058,L*.93),(.061,L)]
    lathe(K,'quiver','leather',pr,a,ch,nu=15,nv=8,ax=ax,fr=(0,0,1),ov=.82,rims=('v1',),roll=dict(v1=.0030),t=.0032,lip=.05,disp=lambda u,v,S,T_,X:.0011*fbm(X,55,3,4)-.0010*g((u-.5)*S.max(),.0011)+.0012*g(np.abs((u-.5)*S.max())-.006,.0010)*(np.sin(T_/.0055*2*np.pi)>-.2))
    for k,h in enumerate((L*.10,L*.80)): s=np.linspace(0,2*np.pi,25)[:-1]; x=nz(np.cross(ax,V(0,0,1))); y=np.cross(ax,x); R=.0545 if k==0 else .0600; c=a+ax*h; pts=c+R*(np.cos(s)[:,None]*x+np.sin(s)[:,None]*y*.84); pts=np.r_[pts,pts[:1]]; strap(K,f'qb{k}',pts,nz(pts-c),.020,ch,nv=15,t=.0022); buckle(K,f'qk{k}',pts[7]+nz(pts[7]-c)*.002,nz(pts[7]-c),pts[8]-pts[6],ch,(.026,.021),.0018)
    r=np.random.default_rng(2)
    for i in range(7):
        f=i*2.399; o=(np.cos(f)*nz(np.cross(ax,V(0,0,1)))+np.sin(f)*np.cross(ax,nz(np.cross(ax,V(0,0,1))))*.8)*.030*np.sqrt((i+.3)/7); e=z+o+ax*r.uniform(.09,.17)+r.normal(0,.006,3); s0=z+o*.8-ax*.18; tube(K,f'sh{i}','wood',np.stack([s0,(s0+e)/2,e]),.0042,ch,nl=3,nc=5,hc=10); d=nz(e-s0)
        for k in range(3): # 羽根
            q=2*np.pi*k/3+i; n=nz(np.cos(q)*np.cross(d,V(0,0,1))+np.sin(q)*np.cross(d,np.cross(d,V(0,0,1)))); b0=e-d*.085
            def P(u,v,b0=b0,n=n,d=d): return b0+d*(v*.070)[...,None]+n*(.0040+u*.0135*np.sin(np.pi*np.clip(v*.82+.10,0,1))**.6)[...,None]
            sheet(K,f'fl{i}{k}','linen',P,2,3,ch,rims=(),disp=lambda u,v,S,T_,X:.0004*np.sin(T_/.0016+S*300),res=.0008)
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); B=BONES.index
    # 見える肌：顔・前腕・手
    skin_parts(K,b,lambda v,G:(v[:,1]>1.50)&(np.abs(v[:,0])<.13)|(G[:,[B('foreL'),B('foreR'),B('handL'),B('handR')]].sum(1)>.25)|(G[:,[B('armL'),B('armR')]].sum(1)>.28)); eyes(K,b)
    # 胴着：体に沿わせ、脇へ寄る皺
    v,q,W,nm=b['v'],b['q'],b['W'],b['names']; G=merge_w(W,nm); n=nz(smooth(normals(v,q),q,8)); a=G[:,[B(x+s) for x in('arm','fore','hand') for s in 'LR']].sum(1); y=v[:,1]; sv=smooth(v,q,16)
    f=lambda P:.0055*np.abs(np.sin(P[:,1]*46+2.2*noise(P,7)+np.abs(P[:,0])*18))*ss(1.02,1.12,P[:,1])+.004*fbm(P,16,3)
    for nam,k,mat,pd,tr in(('tunic',(y>1.015)&(y<1.53)&(a<.62),'linen',.011,1500),('hose',(y<1.05)&(y>.10)&(a<.2),'quilt',.0065,1500)):
        x,qq,i=sub(sv+n*(pd+(f(sv) if nam=='tunic' else .003*fbm(sv,22,3)))[:,None],q,k); organic(K,nam,mat,x,qq,tr,G[i],angle=1.3)
    for s in 'LR':
        t=T['leg'+s]; kn=t.at(J['shin'+s])[0][0]; bandage(K,'wrap'+s,t,kn+.07,.93,8.5,.050,.0095,{'shin'+s:1.},seed=ord(s),nl=52); bandage(K,'wrapk'+s,t,kn-.05,kn+.03,2.2,.045,.0095,{'shin'+s:.6,'thigh'+s:.4},seed=ord(s)+3); boot(K,b,T['foot'+s],s,ST,plates=False,seed=s=='L')
    al=T['armL']; e=al.at(J['foreL'])[0][0]
    d=plate(K,'bracer',al,-150,95,e+.085,.945,.0052,{'foreL':1.},13,6,mat='leather',roll=dict(v0=.0018,v1=.0018,u0=.0014,u1=.0014),t=.0030,disp=lambda u,v,S,T_,X:.0010*fbm(X,60,3,3)-.0012*(g(np.abs(u-.5)*S.max()-.018,.0009)+g(np.abs(u-.5)*S.max()-.024,.0009)))
    for i,tt in enumerate((e+.13,.90)): f_=np.linspace(88,216,10)*D2; pts=al.P(np.full(10,tt),f_,.0060); nr=nz(pts-al._i(al.A,np.full(10,tt*399))); strap(K,f'br{i}',pts,nr,.012,{'foreL':1.},nv=6,t=.0020); buckle(K,f'bk{i}',pts[4]+nr[4]*.002,nr[4],pts[5]-pts[3],{'foreL':1.},(.018,.015),.0014,nl=8)
    ar=T['armR']; e=ar.at(J['foreR'])[0][0]; bandage(K,'wrapA',ar,e+.10,.96,5.,.038,.0030,{'foreR':1.},seed=9)
    quiver(K,b,T)
    # 袈裟の帯：右肩から左腰へ
    tt=T['tor']; s=np.linspace(0,1,19); fa=np.interp(s,[0,.30,.62,1],[-28,10,62,128])*D2; yy=np.interp(s,[0,.30,.62,1],[1.50,1.34,1.16,1.06]); pts=tt.P(ty(yy),fa,.022); nr=nz((pts-np.stack([0*s,yy,0*s],1))); strap(K,'sash',pts,nr,.030,{'chest':.8,'spine':.2},nv=15,t=.0030); buckle(K,'sashb',pts[7]+nr[7]*.0025,nr[7],pts[8]-pts[6],{'chest':1.},(.040,.033),.0024)
    hp={'hips':1.}; a=np.linspace(-180,180,33)*D2; pts=tt.P(ty(1.035+.012*np.sin(a+.6)),a,.020); strap(K,'belt',pts,nz(pts*V(1,0,1)),.032,hp,nv=23,t=.0034); buckle(K,'beltb',pts[17]+nz(pts[17]*V(1,0,1))*.003,nz(pts[17]*V(1,0,1)),pts[18]-pts[16],hp,(.042,.036),.0028)
    return K,T
def c_hood(K,b,T):
    hf=lambda u:-.045*np.exp(-((u-.5)/.22)**2)+.016*np.sin(u*31)+.012*np.sin(u*83+1); G,sew,v,u=hood_grid(b,nu=66,nv=52,off=.024,open_=(.066,.112),hem=1.395,sh=.215,hemf=hf,seed=4); pin=(ss(.80,.97,v)[:,None]*np.ones(len(u))[None])*.6
    G=drape(G,cols(K,b,('tunic',),True),pin,frames=48,sew=sew,mass=.45,tension=20,bend=1.6,gap=.0045,self_=False,q=4,tag='ah'); sheet(K,'hood','wool',None,33,25,hood_w,G=G,roll=dict(u0=.0020,u1=.0020),rims=('v0','u0','u1'),t=.0024,lip=.02,disp=cloth_disp(15),dens=1.15)
    # 頭巾の長い尾：頂から背へ垂れる、縫い合わせた細い袋
    p=np.array([[0,1.800,-.080],[.004,1.812,-.128],[.010,1.795,-.172],[.016,1.700,-.192],[.026,1.590,-.200],[.022,1.480,-.212]]); tube(K,'tail','wool',p,lambda s:np.interp(s,[0,.15,.5,.92,1],[.034,.032,.024,.012,.004]),lambda P:hood_w(P)*0+np.eye(len(BONES))[BONES.index('head')]*ss(1.52,1.72,P[:,1])[:,None]+np.eye(len(BONES))[BONES.index('chest')]*(1-ss(1.52,1.72,P[:,1]))[:,None],nl=11,nc=9,hc=40,flat=.75,disp=lambda s,f,u:.0020*np.sin(s*120+2*np.sin(f))*np.clip(1-s/s.max(),.2,1)+.0012*np.exp(-(((f-np.pi)/.12)**2)),caps=True)
    # 口を覆う麻布
    v,q,W,nm=b['v'],b['q'],b['W'],b['names']; G_=merge_w(W,nm); h=v-b['J']['head']; n=nz(smooth(normals(v,q),q,12)); sv=smooth(v,q,26); ed=.030-.022*ss(.02,.075,np.abs(h[:,0]))+.004*noise(v,40)
    k=(h[:,1]<ed)&(h[:,1]>-.125)&(G_[:,[BONES.index('head'),BONES.index('neck')]].sum(1)>.55); fd=.0045*np.abs(np.sin(sv[:,1]*85+3*noise(sv,12)))+.0025*fbm(sv,40,2); x,qq,i=sub(sv+n*(.0075+fd)[:,None],q,k); organic(K,'mask','linen',x,qq,650,G_[i],angle=1.3,dens=1.5)
def c_skirt(K,b,T):
    hem=lambda u:.06*np.sin(u*11+1)+.05*np.sin(u*29)+.03*np.sin(u*61+2); G,u,v=skirt_grid(T['tor'],1.045,.60,.016,.085,6,14,84,40,hem,seed=6,amp=.016); pin=np.zeros(G.shape[:2]); pin[0]=1; pin[1]=.8
    S_=drape(G,cols(K,b,('hose','belt'),False),pin,frames=46,mass=.4,tension=18,bend=1.2,gap=.005,self_=False,q=4,tag='as'); sheet(K,'skirt','linen',None,33,13,lambda P:skirt_w(P),G=S_,roll=dict(u0=.0015,u1=.0015,v1=.0016),rims=('u0','u1','v1'),t=.0022,lip=.012,disp=cloth_disp(25))
def dress(K,b,T):
    P={d['name']:d for d in K.p}; r=np.random.default_rng(6)
    for i,(k,u,v,L) in enumerate((('sash',.5,.12,.20),('sash',.5,.7,.26),('quiver',.2,.95,.24),('quiver',.7,.95,.30),('belt',.5,.3,.22),('belt',.5,.62,.28))): p,n=surf(P[k],np.array(u),np.array(v),.002); kelp(K,f'kelp{i}',p,n,L,r.uniform(.014,.024),P[k]['w'],seed=i+50,nv=6)
CFG=dict(rust=.6,water=.40,wet=.7,salt=.1,saltk=.45,wool=np.array([.052,.060,.046],np.float32),woolf=np.array([.110,.115,.090],np.float32),linen=np.array([.105,.095,.070],np.float32),quilt=np.array([.050,.046,.036],np.float32))
V_=[([((0,1.0,0),22,4,3.7),((0,1.0,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.70,.05),25,2,.8),((-.55,1.05,.05),-40,5,.6)],dict(W=440,HH=440))]
if __name__=='__main__': stage('archer',body,build,[c_hood,c_skirt],dress,V_)
