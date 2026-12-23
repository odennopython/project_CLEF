"""潮の僧：割れた冠、胸まで落ちる垂れ布、鐘を吊った縄、床を引く衣。"""
from diver import *
ST=dict(pad=.010,roll=.0026,etch=[],lames=3,seed=801)
def body(): return starve(rigged({},lv=2,grip=(.014,.017)),.7)
def one(n): return lambda P:np.tile(np.eye(len(BONES))[BONES.index(n)],(len(P),1))
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); B=BONES.index; tt=T['tor']
    skin_parts(K,b,lambda v,G:G[:,[B('handL'),B('handR'),B('foreL'),B('foreR')]].sum(1)>.35,2200)
    v,q,W,nm=b['v'],b['q'],b['W'],b['names']; G=merge_w(W,nm); n=nz(smooth(normals(v,q),q,8)); a=G[:,[B(x+s) for x in('fore','hand') for s in 'LR']].sum(1); y=v[:,1]; sv=smooth(v,q,20); k=(y>.98)&(y<1.60)&(a<.5)
    f=.010*np.abs(np.sin(sv[:,0]*40+1.5*noise(sv,5)))*ss(1.50,1.30,y)+.005*fbm(sv,14,3); x,qq,i=sub(sv+n*(.017+f)[:,None],q,k); organic(K,'gown','wool',x,qq,1700,G[i],angle=1.3)
    for s in 'LR': boot(K,b,T['foot'+s],s,ST,plates=False,seed=s=='L')
    # 冠：前後に割れた布張りの高冠。金具の輪が二本
    hd={'head':1.}; c=V(0,0,.012)
    def cr(a,v,r,y): return r*(1+.05*np.cos(2*a))
    pr=[(.122,1.715),(.121,1.76),(.123,1.82),(.126,1.90),(.124,1.99),(.108,2.07)]
    def P(u,v): a_=(u*360-180)*D2; top=2.115-.150*np.abs(np.sin(a_))**1.4; yy=1.712*(1-v)+top*v; r=np.interp(yy,[1.71,1.80,1.95,2.12],[.119,.121,.125,.092]); lean=.055*ss(1.8,2.1,yy); return c+np.stack([np.sin(a_)*r*.93,yy,np.cos(a_)*r*1.10*(1-.45*ss(1.90,2.115,yy)*0)-lean],-1)
    sheet(K,'mitre','brocade',P,27,9,hd,closed=True,roll=dict(v1=.0026,v0=.0020),t=.0040,lip=.05,rims=('v0','v1'),disp=lambda u,v,S,T_,X:.0020*fbm(X,28,3,4)+.0016*np.sin(X[...,1]*90+4*noise(X,9))*ss(.1,.5,v)-.0012*g(np.abs(((u*4)%1)-.5),.015))
    for j,y0 in enumerate((1.745,1.838)): s=np.linspace(0,2*np.pi,41)[:-1]; r=np.interp(y0,[1.71,1.80,1.95],[.119,.121,.125])+.004; tube(K,f'band{j}','brass',np.stack([np.sin(s)*r*.93,y0+0*s,np.cos(s)*r*1.10+.012-.055*ss(1.8,2.1,y0)],1),.0055,hd,nl=25,nc=6,closed=True,hl=420,hc=14,ref=(0,1,0),asp=.45,disp=lambda s_,f,u:.0009*(np.sin(s_/.016*2*np.pi)>0)*g(f,1.))
    lathe(K,'void','dark',[(.108,1.58),(.104,1.68),(.108,1.80),(.02,1.90)],c,hd,nu=11,nv=4,rims=(),dens=.25)
    # 縄二本と鐘
    hp={'hips':1.}; s=np.linspace(-np.pi,np.pi,41)[:-1]
    for j in range(2): y0=1.052+.026*j+.020*np.sin(s*1+(1.2 if j else 4.)); tube(K,f'cord{j}','rope',tt.P(ty(y0),s,.040+.003*j),.0095,hp,nl=27,nc=6,closed=True,hl=520,hc=14,disp=lambda s_,f,u:.0018*np.sin(s_/.014*2*np.pi+f*3))
    for j,(az,h) in enumerate(((-72,.072),(-44,.095),(-14,.066),(16,.115),(47,.078),(74,.060),(112,.085),(-118,.070),(176,.098))):
        y0=1.012-.014*(j%3); p=tt.P(ty(y0),az*D2,.058); q0=tt.P(ty(1.060),az*D2,.048); tube(K,f'hang{j}','rope',np.stack([q0,(q0+p)/2+V(0,0,.002),p+V(0,h*.10,0)]),.0028,hp,nl=3,nc=4,hc=8); bell(K,f'bell{j}',p,h,{'hips':.8,'thigh'+('L' if az>0 else 'R'):.2},seed=j,tilt=(.10*np.sin(j*2),1,.08*np.cos(j)))
    ch={'chest':1.}; f=np.linspace(-62,62,15)*D2; y1=1.445-.150*np.cos(f*1.45); tube(K,'cordC','rope',tt.P(ty(y1),f,.034),.0062,ch,nl=11,nc=5,hc=12,disp=lambda s_,f_,u:.0012*np.sin(s_/.010*2*np.pi+f_*3))
    for j,az in enumerate((-34,0,33)): y0=1.445-.150*np.cos(az*D2*1.45); p=tt.P(ty(y0-.012),az*D2,.042); bell(K,f'bellc{j}',p,(.050,.064,.046)[j],ch,seed=j+20)
    return K,T
def c_robe(K,b,T):
    hem=lambda u:.030*np.sin(u*19+1)+.020*np.sin(u*47)+.012*np.sin(u*97); G,u,v=skirt_grid(T['tor'],1.060,.045,.034,.150,0,0,76,60,lambda u:.012+.5*hem(u),waves=11,amp=.022,seed=3); G[:,-1]=G[:,0]; pin=np.zeros(G.shape[:2]); pin[0]=1; pin[1]=.8
    legs_=cols(K,b,('boot',),True); S_=drape(G,legs_,pin,frames=52,closed=True,mass=.5,tension=22,bend=2.2,gap=.006,self_=False,q=5,tag='mr'); S_[...,1]=np.maximum(S_[...,1],.012); sheet(K,'robe','wool',None,45,23,lambda P:skirt_w(P),G=S_,closed=True,roll=dict(v1=.0020),rims=('v1',),t=.0026,lip=.014,disp=cloth_disp(41))
def c_sleeves(K,b,T):
    J=b['J']
    for s,n in((1,'L'),(-1,'R')):
        t=T['arm'+n]; e=t.at(J['foreL' if n=='L' else 'foreR'])[0][0]; t0=t.at(J['arm'+n])[0][0]+.02; nu,nv=44,46; f=np.linspace(0,2*np.pi,nu); v=np.linspace(0,1,nv); G=np.zeros((nv,nu,3))
        for j,x in enumerate(v): tt=t0+(.955-t0)*x; dn=np.maximum(0,-np.cos(f)); r=.020+.018*np.sin(f*5+x*3)*x+.085*ss(.35,1,x)+.150*ss(.45,1,x)*dn**1.5; G[j]=t.P(np.full(nu,tt),f,r)
        G[:,-1]=G[:,0]; pin=np.zeros((nv,nu)); pin[:2]=1; pin[2:12]=.35*(1-np.arange(10)/10)[:,None]; S_=drape(G,cols(K,b,('gown',),True),pin,frames=44,closed=True,mass=.4,tension=18,bend=1.3,gap=.005,self_=False,q=4,tag='ms'+n)
        w=lambda P,n=n,t=t,e=e:(lambda x:np.eye(len(BONES))[BONES.index('arm'+n)]*(1-x)[:,None]+np.eye(len(BONES))[BONES.index('fore'+n)]*x[:,None])(ss(e-.10,e+.10,t.at(P)[0])); sheet(K,'sleeve'+n,'wool',None,25,17,w,G=S_,closed=True,roll=dict(v1=.0020),rims=('v1',),t=.0025,lip=.03,flip=n=='R',disp=cloth_disp(45+s))
def c_veil(K,b,T):
    nu,nv=48,56; f=np.linspace(-104,104,nu)*D2; v=np.linspace(0,1,nv); G=np.zeros((nv,nu,3)); L=.50+.05*np.sin(f*6)+.03*np.sin(f*13)-.10*(np.abs(f)/1.8)**2
    for j,x in enumerate(v): r=.127+.040*ss(0,.5,x)+.012*np.sin(f*9)*x; G[j]=np.stack([np.sin(f)*r*.95,1.752-L*x,np.cos(f)*r*1.10+.012+.045*ss(.25,.7,x)],1)
    pin=np.zeros((nv,nu)); pin[:2]=1; S_=drape(G,cols(K,b,('gown','bellc','cordC'),True),pin,frames=50,mass=.25,tension=14,bend=.7,gap=.005,self_=False,q=5,tag='mv')
    sheet(K,'veil','linen',None,25,27,lambda P:one('head')(P)*ss(1.42,1.58,P[:,1])[:,None]+one('chest')(P)*(1-ss(1.42,1.58,P[:,1]))[:,None],G=S_,roll=dict(u0=.0014,u1=.0014,v1=.0016),rims=('u0','u1','v1'),t=.0018,lip=.012,disp=cloth_disp(47),dens=1.2)
CFG=dict(rust=.55,water=.30,wet=.9,salt=.1,saltk=.6,wool=np.array([.060,.074,.074],np.float32),woolf=np.array([.130,.145,.135],np.float32),linen=np.array([.330,.300,.235],np.float32),broc=np.array([.045,.060,.062],np.float32))
V_=[([((0,1.1,0),22,4,4.0),((0,1.1,0),160,6,4.0)],dict(W=360,HH=520)),([((0,1.66,.05),25,2,1.1),((.1,1.02,.1),12,5,.8)],dict(W=440,HH=440))]
if __name__=='__main__': stage('monk',body,build,[c_robe,c_sleeves,c_veil],lambda K,b,T:None,V_)
