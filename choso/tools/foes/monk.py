"""潮読み：声で潮の高さを知らせて歩いた人。水を吸って膨らんだ藍の衣、深い頬かむり、縄に吊った小鐘。"""
from sew import *
OVER=1
ST=dict(pad=.010,roll=.0026,etch=[],lames=3,seed=801)
def body(): return starve(rigged({},lv=2,grip=(.014,.017)),.7)
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); tt=T['tor']; hn=lambda G,*k:G[:,[B_(x+s) for x in k for s in 'LR']].sum(1)
    skinpart(K,b,'skin',lambda v,G:(hn(G,'hand')>.10)|(v[:,1]>1.50)&(np.abs(v[:,0])<.12),3000); eyes(K,b)
    shellpart(K,b,'gown','wool',lambda v,G:(v[:,1]>.98)&(v[:,1]<1.56)&(hn(G,'fore','hand')<.5),lambda v:.011+.012*ss(1.40,1.20,v[:,1]),1800,.011,7); shoes(K,b,T,ST); T=over(b); tt=T['tor']
    hp={'hips':1.}; s=np.linspace(-np.pi,np.pi,41)[:-1]
    for j in range(2): y0=1.052+.026*j+.020*np.sin(s*1+(1.2 if j else 4.)); tube(K,f'cord{j}','rope',tt.P(ty(y0),s,.011+.003*j),.0095,hp,nl=27,nc=6,closed=True,hl=520,hc=14,disp=lambda s_,f,u:.0018*np.sin(s_/.014*2*np.pi+f*3))
    for j,(az,h) in enumerate(((-72,.072),(-44,.095),(-14,.066),(16,.115),(47,.078),(74,.060),(112,.085),(-118,.070),(176,.098))):
        y0=1.006-.014*(j%3); p=tt.P(ty(y0),az*D2,.044); q0=tt.P(ty(1.056),az*D2,.020); tube(K,f'hang{j}','rope',np.stack([q0,(q0+p)/2+V(0,0,.002),p+V(0,h*.10,0)]),.0028,hp,nl=3,nc=4,hc=8); bell(K,f'bell{j}',p,h,{'hips':.8,'thigh'+('L' if az>0 else 'R'):.2},seed=j,tilt=(.10*np.sin(j*2),1,.08*np.cos(j)))
    # 潮の高さを刻んだ木札の束
    p=tt.P(ty(1.03),-96*D2,.040); o=nz(p*V(1,0,1)); x=np.cross(V(0,1,0),o)
    for i in range(5):
        c=p+x*(.004*i)+o*(.011*i-.02); L=.155+.012*(i%3); an=.10*(i-2)
        def P(u,v,c=c,L=L,an=an): a=u*2*np.pi; sq=lambda k:np.sign(k)*np.abs(k)**.3; d=-V(0,1,0)*np.cos(an)+x*np.sin(an); w_=np.cross(d,o); return c+d*(v*L)[...,None]+w_*(sq(np.cos(a))*.020)[...,None]+o*(sq(np.sin(a))*.0032)[...,None]
        e=1e-3; q=np.array(.2); m=np.array(.5); nn=np.cross(P(q+e,m)-P(q-e,m),P(q,m+e)-P(q,m-e)); sheet(K,f'tag{i}','wood',P,9,3,{'hips':.8,'thighR':.2},closed=True,flip=nn@(P(q,m)-c-V(0,-L/2,0))<0,rims=('v0','v1'),t=.003,lip=.010,roll={},disp=lambda u,v,S,T_,X:-.0012*(np.sin(T_/.011*2*np.pi)>.75)*(np.abs(np.cos(u*2*np.pi))<.8)+.0004*fbm(X,90,2,i))
    return K,T
def c_robe(K,b,T):
    hem=lambda u:.012+.5*(.030*np.sin(u*19+1)+.020*np.sin(u*47)+.012*np.sin(u*97)); dropskirt(K,b,T,'robe','wool',1.060,.045,.010,.235,0,0,hem,cols(K,b,('boot',),True),'mr2',nu=76,nv=60,frames=52,waves=12,amp=.034,seed=3,closed=True,lo=(45,23),stiff=2.4,mass=.5,sd=41,floor=.012)
def c_sleeves(K,b,T): [dropsleeve(K,b,T,n,'wool',cols(K,b,('gown',),True),'ms3',wide=.100,hang=.190,lo=(25,17)) for n in 'LR']
def c_hood(K,b,T): drophood(K,b,T,'wool',cols(K,b,('gown',),True),'mh',hem=1.300,sh=.255,off=.036,open_=(.074,.110),sd=47,seed=12,full=1.16)
CFG=dict(rust=.55,water=.55,wet=1.,salt=.05,saltk=.6,wool=np.array([.020,.042,.090],np.float32),woolf=np.array([.075,.115,.165],np.float32))
V_=[([((0,1.0,0),22,4,3.7),((0,1.0,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.66,.05),25,2,1.0),((-.1,1.02,.1),-32,5,.8)],dict(W=440,HH=440))]
if __name__=='__main__': stage('monk',body,build,[c_robe,c_sleeves,c_hood],lambda K,b,T:None,V_)
