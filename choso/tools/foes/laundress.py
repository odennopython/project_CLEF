"""洗い女：袖を襷で上げ、濡れた前掛けを締め、赤く荒れた腕を出す。髪は布で包み、高い下駄を履く。長い布は game 側で動かす。"""
from sew import *
OVER=1
ST=dict(pad=.010,roll=.0026,etch=[],lames=3,seed=1601)
def body():
    b=starve(rigged(dict(armL=(.158,1.446,-.012),foreL=(.342,1.205,-.016),handL=(.500,1.002,.006)),lv=2,grip=(.014,.014)),.45); v=b['v']; h=region(b,'head'); J=b['J']['head']; r=v-J; jaw=ss(.02,-.055,r[:,1])*ss(-.02,.04,r[:,2])*h; v[:,0]-=v[:,0]*jaw*.12; v[:,0]*=1-.08*np.exp(-((v[:,1]-1.13)/.10)**2)*region(b,'spine','hips','chest'); v[:,0]*=1+.05*np.exp(-((v[:,1]-.93)/.10)**2)*region(b,'hips','thighL','thighR'); return b
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); hn=lambda G,*k:G[:,[B_(x+s) for x in k for s in 'LR']].sum(1)
    skinpart(K,b,'skin',lambda v,G:(hn(G,'hand','fore')>.12)|(v[:,1]>1.44)&(np.abs(v[:,0])<.14)|(v[:,1]<.62),5600); eyes(K,b)
    shellpart(K,b,'kimono','quilt',lambda v,G:(v[:,1]>.99)&(v[:,1]<1.505)&(hn(G,'fore','hand')<.28)&~((v[:,2]>0)&(v[:,1]>1.44)&(np.abs(v[:,0])<.05)),lambda v:.011+.007*ss(1.35,1.15,v[:,1])+.012*ss(.17,.26,np.abs(v[:,0])),2600,.0135,9,f=52.); T=over(b); tt=T['tor']
    for s,o in((1,.0045),(-1,.001)):
        x=np.linspace(0,1,17); f=s*np.interp(x,[0,.12,.4,.78,1],[118,74,28,2,-20])*D2; y=np.interp(x,[0,.12,.4,.78,1],[1.515,1.508,1.42,1.25,1.13]); pts=tt.P(ty(y),f,.004+o); strap(K,f'eri{s}',pts,nz(pts-np.stack([0*x,y,0*x],1)),.044,{'chest':1.},mat='linen',nv=13,t=.0050,stitch=False)
    # 襷：背で十字に交わり、両脇を通って袖を押さえる
    ch={'chest':.85,'spine':.15}
    for s in(1,-1):
        x=np.linspace(0,1,23)
        a0=np.interp(x,[0,.35,.7,1],[180+s*62,180+s*22,180-s*34,180-s*74])*D2; pts=tt.P(ty(np.interp(x,[0,.35,.7,1],[1.17,1.29,1.42,1.47])),a0,.007+.003*(s>0)); strap(K,f'tasuki{s}',pts,nz(pts-np.stack([0*x,pts[:,1],0*x],1)),.030,ch,mat='linen',nv=17,t=.0030,stitch=False)
        a1=np.interp(x,[0,.5,1],[s*62,s*66,s*98])*D2; pts=tt.P(ty(np.interp(x,[0,.5,1],[1.47,1.32,1.19])),a1,.008); strap(K,f'tasuf{s}',pts,nz(pts-np.stack([0*x,pts[:,1],0*x],1)),.028,ch,mat='linen',nv=11,t=.0030,stitch=False)
    a=np.linspace(-180,180,33)*D2; pts=tt.P(ty(1.120),a,.007); strap(K,'obi',pts,nz(pts*V(1,0,1)),.095,{'spine':.6,'hips':.4},mat='wool',nv=25,t=.006,stitch=False)
    # 髪を包んだ布：後ろで結ぶ
    R=head_r(b,.0,3.)
    def Pc(u,v): a=(u*2-1)*np.pi; bk=np.clip(-np.cos(a),0,1); lo=22-46*bk; e=(lo+(89.4-lo)*v)*D2; return sph(a,e,R(a,e)+.008+.030*bk**2*np.exp(-((e/D2-18)/26)**2)+.0024*np.sin(a*5+v*5)+.0016*np.sin(v*22+a*2))
    sheet(K,'tenugui','linen',Pc,29,10,{'head':1.},closed=True,rims=('v0',),roll=dict(v0=.0020),t=.0020,lip=.012,disp=lambda u,v,S,T_,X:.0014*fbm(X,48,3,5)+.0020*np.sin(v*24+5*np.sin(u*7)),dens=1.2)
    h0=J['head']; c=h0+V(0,.005,-.128)
    for i,(p,r) in enumerate((([[-.016,.012,.004],[.0,.002,-.012],[.016,-.010,.0]],.015),([[.004,0,-.006],[.038,-.020,-.012],[.062,-.075,-.006]],.013),([[-.004,0,-.006],[-.030,-.032,-.014],[-.040,-.095,-.008]],.012))): tube(K,f'knot{i}','linen',c+np.array(p),lambda s,r=r:r*(1-.30*s),{'head':1.},nl=6,nc=6,hc=18,asp=.5,disp=lambda s,f,u:.0014*np.sin(f*4+s*80))
    # 高い下駄：歯二枚と鼻緒
    for s,k in(('L',1),('R',-1)):
        j=J['foot'+s]; tz=J['toe'+s]; cx=(j[0]+tz[0])/2; zc=(j[2]+tz[2])/2+.025; ft={'foot'+s:1.}
        lathe(K,'geta'+s,'wood',[(.0005,.012),(.96,.012),(1.0,.006),(1.0,-.008),(.96,-.014),(.0005,-.014)],V(cx,-.004,zc),ft,nu=19,nv=7,fr=(0,0,1),mod=lambda a,v,r,y:r*1/((np.abs(np.cos(a)/.135)**4+np.abs(np.sin(a)/.052)**4)**.25),disp=lambda u,v,S,T_,X:.0006*np.sin(X[...,0]*420+3*noise(X,12,3)),rims=())
        for z in(.055,-.050): tube(K,f'ha{s}{z}','wood',np.array([[cx-.050,-.045,zc+z],[cx,-.045,zc+z],[cx+.050,-.045,zc+z]]),.034,ft,nl=3,nc=5,hc=10,asp=.34)
        tube(K,'hanao'+s,'wool',np.array([[cx-.046,.012,zc-.045],[cx-.034,.048,zc+.015],[cx-.004,.034,zc+.070],[cx+.034,.048,zc+.015],[cx+.046,.012,zc-.045]]),.0075,ft,nl=9,nc=6,hc=14)
    return K,T
def c_skirt(K,b,T): dropskirt(K,b,T,'suso','quilt',1.075,.40,.008,.070,0,0,lambda u:.012*np.sin(u*13)+.010*np.sin(u*41),[(b['v'],b['q'])],'lk',nu=80,nv=46,seed=4,amp=.012,closed=True,lo=(41,17),stiff=1.6,mass=.6,sd=87)
def c_apron(K,b,T):
    """濡れて貼り付く前掛け"""
    dropskirt(K,b,T,'mae','linen',1.095,.46,.026,.098,118,128,lambda u:.03*np.sin(u*9)+.02*np.sin(u*31),cols(K,b,('kimono',),True),'la',nu=44,nv=44,seed=6,amp=.010,stiff=1.2,mass=.9,sd=89,lo=(17,15))
CFG=dict(water=.55,wet=1.,salt=.05,saltk=.4,quilt=np.array([.030,.044,.070],np.float32),linen=np.array([.26,.245,.21],np.float32),linenf=np.array([.36,.345,.31],np.float32),wool=np.array([.070,.026,.022],np.float32))
V_=[([((0,.95,0),22,4,3.7),((0,.95,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.60,.02),25,2,.95),((0,.08,.05),30,14,.8)],dict(W=440,HH=440))]
if __name__=='__main__': stage('laundress',body,build,[c_skirt,c_apron],lambda K,b,T:None,V_)
