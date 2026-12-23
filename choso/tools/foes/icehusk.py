"""順番待ち：舟に乗る順を待ったまま凍った人。藁の雪蓑と深い菅笠、膝までの藁沓。氷は props.py（割れて落ちるので別の物）。"""
from sew import *
OVER=1
ST=dict(pad=.010,roll=.0026,etch=[],lames=3,seed=1401)
def body(): return starve(rigged({},lv=2,grip=(.013,.016)),.8)
def strands(seed,k=1.):
    """藁束の畝と、裾のほつれ"""
    return lambda u,v,S,T_,X:.0026*k*np.sin(S/.011*2*np.pi+2.2*noise(X,9,seed)+v*2)+.0014*k*np.sin(S/.0043*2*np.pi+3*noise(X,16,seed+1))+.0030*fbm(X,14,3,seed+2)
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); hn=lambda G,*k:G[:,[B_(x+s) for x in k for s in 'LR']].sum(1)
    skinpart(K,b,'skin',lambda v,G:(hn(G,'hand')>.10)|(v[:,1]>1.47)&(np.abs(v[:,0])<.13),3600); eyes(K,b)
    shellpart(K,b,'coat','quilt',lambda v,G:(v[:,1]>1.0)&(v[:,1]<1.54)&(hn(G,'hand')<.35),lambda v:.012+.006*ss(1.35,1.1,v[:,1]),2300,.0105,3)
    legwraps(K,b,T,tris=900); T=over(b); tt=T['tor']; scarf(K,b,'scarf','wool',2,r=.023,n=3,y=1.555)
    # 藁の沓：膝下までの太い筒と、つま先を包む編み
    for s in 'LR':
        t=T['leg'+s]; kn=t.at(J['shin'+s])[0][0]; ring(K,'zoku'+s,t,kn+.10,.985,lambda u,v,t_,f:.012+.012*g(v-.03,.05)+.006*v,{'shin'+s:1.},17,8,mat='straw',rims=('v0','v1'),roll=dict(v0=.004,v1=.003),t=.010,lip=.02,disp=strands(ord(s),.9))
        for i,x in enumerate((kn+.18,kn+.34)): a=np.linspace(-np.pi,np.pi,25)[:-1]; tube(K,f'zr{s}{i}','straw',t.P(np.full(24,x)+.006*np.sin(a),a,.021),.0060,{'shin'+s:1.},nl=17,nc=5,closed=True,hl=260,hc=12,disp=lambda s_,f,u:.0012*np.sin(s_/.009*2*np.pi+f*3))
    shoes(K,b,T,ST)
    # 首から下げた乗船札：木の板に刻み
    f=np.linspace(-46,46,13)*D2; y1=1.41-.13*np.cos(f*1.85); tube(K,'neckc','rope',tt.P(ty(y1),f,.010),.0034,{'chest':1.},nl=11,nc=5,hc=10); c=tt.P(ty(1.255),0.,.016); o=nz(c*V(1,0,1)); x=np.cross(V(0,1,0),o)
    def P(u,v): a=u*2*np.pi; sq=lambda k:np.sign(k)*np.abs(k)**.3; return c-V(0,1,0)*(v*.115-.015)[...,None]+x*(sq(np.cos(a))*.030)[...,None]+o*(sq(np.sin(a))*.0046)[...,None]
    sheet(K,'fuda','wood',P,9,4,{'chest':1.},closed=True,flip=False,rims=('v0','v1'),t=.003,lip=.02,roll={},disp=lambda u,v,S,T_,X:-.0014*(np.sin(T_/.017*2*np.pi)>.72)*(np.abs(np.cos(u*2*np.pi))<.75)+.0005*fbm(X,70,2,3))
    # 菅笠：深く、縁がめくれ、一方が割れて落ちている
    h0=J['head']; pr=[(.262,.075),(.252,.088),(.200,.122),(.140,.160),(.075,.198),(.022,.222),(.002,.226)]
    lathe(K,'kasa','straw',pr,h0+V(0,-.012,-.010),{'head':1.},nu=33,nv=9,ax=(0,1,.10),mod=lambda a,v,r,y:r*(1+.020*np.cos(6*a)+.014*np.sin(a*2+1))-.050*g(a-.9,.16)*(1-v)**3,rims=('v0',),roll=dict(v0=.0042),t=.0040,lip=.03,disp=lambda u,v,S,T_,X:.0011*np.sin(T_/.0058*2*np.pi+np.sin(u*40)*.6)+.0012*(np.abs(np.sin(u*np.pi*18))<.10)+.0012*fbm(X,20,3,5),dens=1.1)
    for s in(1,-1): p=np.array([[s*.100,.092,.006],[s*.092,.03,.030],[s*.066,-.050,.062],[s*.010,-.098,.084]]); tube(K,f'himo{s}','linen',h0+p,.0050,{'head':1.},nl=8,nc=5,hc=12,flat=.5)
    beltrope(K,T,'cord',1.05,.014,.0090,{'hips':1.},2,mat='straw')
    return K,T
def c_mino(K,b,T):
    """雪蓑：肩から三段に重なる藁。前は開く。段ごとに裾がほつれる"""
    nb=wrow(b); I=np.eye(len(BONES))
    for lv_,(y0,y1,r0,r1,gp) in enumerate(((1.20,.72,.150,.265,26),(1.40,1.00,.150,.262,24),(1.542,1.20,.094,.252,20))):
        nu,nv=66,30; u=np.linspace(0,1,nu); f=(gp+(360-2*gp)*u)*D2; G=np.zeros((nv,nu,3)); hem=.05*np.sin(u*37)+.05*np.sin(u*83+1)+.04*np.sin(u*151+lv_)
        for j,t in enumerate(np.linspace(0,1,nv)): y=y0-(y0-y1)*t*(1+hem*ss(.5,1,t)); r=r0+(r1-r0)*t**.62; w=1+.30*np.sin(f)**2*ss(0,.4,t); G[j]=np.stack([np.sin(f)*r*w,y+(.018*np.cos(f*2)*(lv_==2)*(1-t)),np.cos(f)*r*.88-.018],1)
        pin=np.zeros((nv,nu)); pin[:3]=1; pin[3:9]=.35; S_=drape(G,cols(K,b,('coat','mino'),True),pin,frames=34,mass=.9,tension=32,bend=7.,gap=.012,self_=False,q=4,tag=f'im{lv_}')
        def w_(P,lv_=lv_):
            W=nb(P)*.55; top=ss(1.02,1.18,P[:,1])[:,None]; S0=skirt_w(P)*(1-top)+I[B_('chest')]*top; hd=[B_(x+s) for x in('fore','hand') for s in 'LR']; W[:,B_('chest')]+=W[:,hd].sum(1); W[:,hd]=0; return W+S0*(1-W.sum(1,keepdims=True))
        sheet(K,f'mino{lv_}','straw',None,31,10,w_,G=S_,roll=dict(v0=.004),rims=ALL,t=.012,lip=.035,disp=strands(30+lv_*7,1.5),dens=1.05)
CFG=dict(water=-9.,wet=.25,salt=.55,saltk=.85,quilt=np.array([.050,.058,.070],np.float32),wool=np.array([.085,.030,.024],np.float32),woolf=np.array([.16,.085,.070],np.float32),linen=np.array([.16,.14,.10],np.float32))
V_=[([((0,1.0,0),22,4,3.8),((0,1.0,0),160,6,3.8)],dict(W=360,HH=520)),([((0,1.70,.05),25,-2,.95),((-.45,1.05,.05),-40,5,.75)],dict(W=440,HH=440))]
if __name__=='__main__': stage('icehusk',body,build,[c_mino],lambda K,b,T:None,V_)
