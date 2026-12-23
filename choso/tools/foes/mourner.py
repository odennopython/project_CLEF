"""弔い女：骸の髪を梳く人。長い髪が顔を隠し、白い弔い布を引いて座る。"""
from sew import *
ST=dict(pad=.010,roll=.0026,etch=[],lames=3,seed=1201)
def body():
    b=starve(rigged(dict(armL=(.160,1.448,-.012),foreL=(.345,1.205,-.018),handL=(.505,1.000,.006)),lv=2,grip=(.012,.012)),.8); v=b['v']; h=region(b,'head'); J=b['J']['head']; r=v-J; jaw=ss(.02,-.055,r[:,1])*ss(-.02,.04,r[:,2])*h; v[:,0]-=v[:,0]*jaw*.14; w=np.exp(-((v[:,1]-1.13)/.10)**2)*region(b,'spine','hips','chest'); v[:,0]*=1-.10*w; hp=np.exp(-((v[:,1]-.93)/.10)**2)*region(b,'hips','thighL','thighR'); v[:,0]*=1+.05*hp; return b
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); tt=T['tor']; hn=lambda G,*k:G[:,[B_(x+s) for x in k for s in 'LR']].sum(1)
    skinpart(K,b,'skin',lambda v,G:(hn(G,'hand')>.10)|(v[:,1]>1.46)&(np.abs(v[:,0])<.13)|(v[:,1]<.14),3800); eyes(K,b)
    shellpart(K,b,'dress','linen',lambda v,G:(v[:,1]>.99)&(v[:,1]<1.50)&(hn(G,'fore','hand')<.5),lambda v:.011+.006*ss(1.35,1.15,v[:,1]),1700,.0075,4)
    # 衿：左を上に重ねる
    for s,o in((1,.004),(-1,.0)):
        x=np.linspace(0,1,15); f=s*np.interp(x,[0,.35,.75,1],[62,26,2,-22])*D2; y=np.interp(x,[0,.35,.75,1],[1.505,1.42,1.26,1.13]); pts=tt.P(ty(y),f,.024+o); n=nz(pts-np.stack([0*x,y,0*x],1)); strap(K,f'eri{s}',pts,n,.046,{'chest':1.},mat='linen',nv=11,t=.0045,stitch=False)
    a=np.linspace(-180,180,33)*D2; pts=tt.P(ty(1.135),a,.026); strap(K,'obi',pts,nz(pts*V(1,0,1)),.105,{'spine':.6,'hips':.4},mat='wool',nv=25,t=.005,stitch=False); beltrope(K,T,'cord',1.13,.034,.0050,{'spine':.6,'hips':.4},1,tilt=.002)
    # 髪：頭から束ごとに垂れる。前髪は顔を半ば隠す
    r=np.random.default_rng(8); v,q=b['v'],b['q']; N=normals(v,q); G=gw(b); h0=J['head']; hd=(G[:,B_('head')]>.7); sc=v-h0; k=np.nonzero(hd&(sc[:,1]>.055)&~((sc[:,2]>.075)&(sc[:,1]<.105)))[0]; r.shuffle(k); roots=[]
    for i in k:
        if all(np.linalg.norm(v[i]-v[j])>.0135 for j in roots): roots.append(i)
        if len(roots)>=120: break
    x_,qq,i_=sub(v+N*.0045,q,hd&(sc[:,1]>.050)&~((sc[:,2]>.080)&(sc[:,1]<.100))); organic(K,'scalp','hair',x_,qq,420,G[i_],angle=1.4)
    for m,i in enumerate(roots):
        p=v[i]; o=nz((p-h0-V(0,.05,0))*V(1,.2,1)); az=np.arctan2(p[0],p[2]-h0[2]); front=abs(az)<1.15; L=r.uniform(.42,.62) if front else (r.uniform(.40,.60) if abs(az)<1.75 else max(.05,p[1]-r.uniform(1.44,1.52))); s_=np.linspace(0,1,8); y=p[1]+.010-L*s_+.012*np.sin(s_*2); out=.016+.018*np.sqrt(s_)+(.030*ss(1.52,1.40,y))*(0 if not front else 1); rad=np.hypot(p[0],p[2]-h0[2]); rr_=np.maximum(rad+out*1.0,.112*ss(0,.12,s_)); rr_=np.where(y<1.50,np.maximum(rr_,.150+.03*np.abs(np.sin(az))+.01),rr_); a_=az+(.16*np.sin(s_*3+m)+r.normal(0,.05))*s_+(np.sign(az)*.40*g(az,.35)*ss(0,.4,s_) if front else 0); P=np.stack([np.sin(a_)*rr_,y,h0[2]*(1-s_)+np.cos(a_)*rr_*1.02],1); P[0]=p-N[i]*.004
        tube(K,f'hair{m}','hair',P,lambda s,w=r.uniform(.0085,.0135):w*(.55+.75*np.sin(np.clip(s*1.12,0,1)*np.pi*.92+.12))*(1-.55*s**3),lambda P_:(lambda t:np.eye(len(BONES))[B_('head')]*t[:,None]+np.eye(len(BONES))[B_('chest')]*(1-t)[:,None])(ss(1.38,1.60,P_[:,1])),nl=7,nc=4,hc=16,flat=.45,caps=True,ref=tuple(o),disp=lambda s,f,u,m=m:.0011*np.sin(f*7+s*22+m)+.0008*np.sin(f*13-s*40),dens=.75)
    # 骨の櫛を髪に挿す
    c=h0+V(.062,.135,-.045); ax=nz(V(.5,.7,-.25)); sd=nz(np.cross(ax,V(0,0,1))); 
    def P(u,v_): a=(u-.5); return c+sd*(a*.075)[...,None]+ax*(.012+.030*v_*(1-1.2*a*a*4*.35))[...,None]+np.cross(ax,sd)*(.0035*np.cos(a*3))[...,None]
    sheet(K,'comb','bone',P,9,3,{'head':1.},rims=ALL,roll=dict(v1=.0016,u0=.0014,u1=.0014),t=.0040,lip=.005); [tube(K,f'tooth{i}','bone',np.stack([c+sd*((i/12-.5)*.070)+ax*.013,c+sd*((i/12-.5)*.070)-ax*.022]),lambda s:.0017*(1-.5*s),{'head':1.},nl=2,nc=4,hc=6) for i in range(13)]
    return K,T
def c_robe(K,b,T): dropskirt(K,b,T,'robe','linen',1.08,.022,.022,.150,0,0,lambda u:.010+.010*np.sin(u*23)+.008*np.sin(u*61),[(b['v'],b['q'])],'qr',nu=76,nv=60,frames=54,waves=10,amp=.026,seed=7,closed=True,lo=(43,23),stiff=1.4,sd=61,floor=.010)
def c_sleeves(K,b,T): [dropsleeve(K,b,T,n,'linen',cols(K,b,('dress',),True),'qs',wide=.070,hang=.330,lo=(23,19),sd=63) for n in 'LR']
def c_shroud(K,b,T):
    """肩に掛けた弔い布。背へ長く引く"""
    nu,nv=44,60; u=np.linspace(0,1,nu); G=np.zeros((nv,nu,3)); f=np.linspace(-112,112,nu)*D2
    for j,t in enumerate(np.linspace(0,1,nv)): y=1.53-1.52*t; r=.155+.10*ss(0,.12,t)+.12*t+.020*np.sin(f*7+t*2)*t; G[j]=np.stack([np.sin(f+np.pi)*r*1.15,np.full(nu,max(y,.02)),np.cos(f+np.pi)*r-.02-.25*ss(.8,1,t)],1)
    pin=np.zeros((nv,nu)); pin[:2]=1; S_=drape(G,cols(K,b,('dress','sleeveL','sleeveR'),True),pin,frames=52,mass=.35,tension=16,bend=1.,gap=.006,self_=False,q=5,tag='qh'); S_[...,1]=np.maximum(S_[...,1],.008)
    def w(P): W=skirt_w(P); t=ss(1.02,1.18,P[:,1])[:,None]; W=W*(1-t); W[:,B_('chest')]+=t[:,0]; return W
    sheet(K,'shroud','linen',None,21,23,w,G=S_,roll=dict(u0=.0016,u1=.0016,v0=.0018,v1=.0016),rims=ALL,t=.0020,lip=.012,disp=cloth_disp(67))
CFG=dict(water=.22,wet=.8,salt=.10,saltk=.7,linen=np.array([.40,.375,.32],np.float32),linenf=np.array([.52,.50,.45],np.float32),wool=np.array([.022,.034,.060],np.float32))
V_=[([((0,.95,0),22,4,3.7),((0,.95,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.62,.05),25,2,1.0),((-.48,1.0,.05),-40,5,.7)],dict(W=440,HH=440))]
if __name__=='__main__': stage('mourner',body,build,[c_robe,c_sleeves,c_shroud],lambda K,b,T:None,V_)
