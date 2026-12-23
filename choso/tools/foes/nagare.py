"""流され：行き先を失った巡礼。額の荷帯で背より大きな荷を支え、前へ折れて歩く。荷は props.py（落とせるので別の物）。"""
from sew import *
OVER=1
ST=dict(pad=.010,roll=.0026,etch=[],lames=3,seed=1501)
def body(): return starve(rigged(dict(armL=(.176,1.450,-.004),foreL=(.366,1.215,-.010)),lv=2,grip=(.013,.015)),.8)
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); hn=lambda G,*k:G[:,[B_(x+s) for x in k for s in 'LR']].sum(1)
    skinpart(K,b,'skin',lambda v,G:(hn(G,'hand','fore')>.3)|(v[:,1]>1.45)&(np.abs(v[:,0])<.14)|(v[:,1]<.15),4600); eyes(K,b)
    shellpart(K,b,'coat','quilt',lambda v,G:(v[:,1]>1.0)&(v[:,1]<1.535)&(hn(G,'fore','hand')<.55+.10*np.sin(v[:,2]*90)),lambda v:.009+.007*ss(1.35,1.1,v[:,1]),2000,.011,4)
    # 笈摺：白い袖無し。背と胸に、墨の消えかけた札の跡
    shellpart(K,b,'oizuru','linen',lambda v,G:(v[:,1]>1.06)&(v[:,1]<1.50)&(hn(G,'arm','fore','hand')<.34)&(np.abs(v[:,0]-.004)>(v[:,2]>0)*(.030+.018*np.sin(v[:,1]*23))),lambda v:.021+.007*ss(1.35,1.1,v[:,1]),1500,.0095,14)
    shellpart(K,b,'hose','linen',lambda v,G:(v[:,1]<1.05)&(v[:,1]>.44)&(hn(G,'arm','fore','hand')<.2),lambda v:.016+.010*ss(.80,.55,v[:,1]),1300,.010,6,f=26.); T=over(b); tt=T['tor']
    for s in 'LR':
        t=T['leg'+s]; kn=t.at(J['shin'+s])[0][0]; bandage(K,'wrap'+s,t,kn+.06,.95,7.,.052,.004,{'shin'+s:1.},seed=ord(s)+5,nl=42); a=np.linspace(-np.pi,np.pi,21)[:-1]
        tube(K,f'tie{s}','rope',t.P(np.full(20,kn+.05),a,.006),.0042,{'shin'+s:1.},nl=15,nc=4,closed=True,hl=200,hc=10); ft=T['foot'+s]
        for i,x in enumerate((.42,.62)): tube(K,f'waraji{s}{i}','straw',ft.P(np.full(20,x),a,.004),.0058,{'foot'+s:1.},nl=15,nc=5,closed=True,hl=220,hc=10,disp=lambda s_,f,u:.0010*np.sin(s_/.008*2*np.pi+f*3))
    # 額の荷帯：額から耳の後ろを通り、背の荷へ
    h0=J['head']; R=head_r(b,.0,3.); a=np.linspace(-115,115,25)*D2; e=np.arcsin(np.clip((.030-.050*(np.abs(a)/2)**1.5)/.15,-.5,.9)); p=sph(a,e,R(a,e)+.005); q0,q1=p[0],p[-1]
    P=np.r_[np.linspace([-.150,1.50,-.170],q0,7)[:-1],p,np.linspace(q1,[.150,1.50,-.170],7)[1:]]; P=gaussian_filter1d(P,1.2,axis=0,mode='nearest'); nr=nz(P-(h0+V(0,.03,-.02))); strap(K,'nitai',P,nr,.046,lambda X:(lambda t:np.eye(len(BONES))[B_('head')]*t[:,None]+np.eye(len(BONES))[B_('chest')]*(1-t)[:,None])(ss(1.53,1.62,X[:,1])),mat='linen',nv=31,t=.0045,stitch=False)
    # 頭に被った手拭い
    def Pc(u,v): a=(u*2-1)*np.pi; lo=26-30*np.clip(-np.cos(a),0,1); e=(lo+(89.4-lo)*v)*D2; return sph(a,e,R(a,e)+.007+.0022*np.sin(a*4+v*6)+.0016*np.sin(v*24+a))
    sheet(K,'tenugui','linen',Pc,27,9,{'head':1.},closed=True,rims=('v0',),roll=dict(v0=.0016),t=.0018,lip=.010,disp=lambda u,v,S,T_,X:.0014*fbm(X,50,3,7)+.0016*np.sin(v*26+4*np.sin(u*8)),dens=1.2)
    # 数珠と、名を書いた札の束
    f=np.linspace(-np.pi,np.pi,55)[:-1]; ring_=np.stack([np.sin(f)*.098,1.515-.105*(.5+.5*np.cos(f))**2.2,.02+np.cos(f)*.088+.052*(.5+.5*np.cos(f))**2],1)
    tube(K,'juzu','wood',ring_,lambda s:.0078+0*s,{'chest':1.},nl=55,nc=4,closed=True,hl=700,hc=12,disp=lambda s,f,u:-.0052*np.abs(np.cos(s/s.max()*54*np.pi))**6)
    strapbelt(K,T,1.055,.007,.050,buck=False,name='obi'); beltrope(K,T,'cord',1.03,.012,.0080,{'hips':1.},2,mat='straw')
    p=tt.P(ty(1.0),-58*D2,.022); [tube(K,f'hyo{i}','wood',np.stack([p+V(0,.02-.066*i,.0),p+V(0,-.02-.066*i,.004),p+V(0,-.052-.066*i,.002)]),lambda s,i=i:(.040 if i else .028)*np.sin(np.pi*np.clip(s*.92+.05,0,1))**.6,{'hips':.7,'thighR':.3},nl=8,nc=9,hc=22) for i in range(2)]
    return K,T
def c_skirt(K,b,T): dropskirt(K,b,T,'tail','quilt',1.050,.60,.010,.085,22,34,lambda u:.06*np.sin(u*17+1)+.05*np.sin(u*43)+.03*np.sin(u*97),cols(K,b,('hose',),False),'nk',nu=80,nv=36,seed=8,amp=.018,stiff=2.2,mass=.55,sd=83,lo=(29,12))
CFG=dict(water=.62,wet=1.,salt=.25,saltk=.6,quilt=np.array([.072,.064,.050],np.float32),linen=np.array([.23,.215,.18],np.float32),linenf=np.array([.33,.315,.27],np.float32))
V_=[([((0,1.0,0),22,4,3.7),((0,1.0,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.62,.05),25,2,.95),((-.50,1.0,.05),-40,5,.7)],dict(W=440,HH=440))]
if __name__=='__main__': stage('nagare',body,build,[c_skirt],lambda K,b,T:None,V_)
