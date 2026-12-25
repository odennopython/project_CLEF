"""灰塚：釜から掻き出した灰と燃え殻を、何十年もあけ続けた山。細かい地面（tochi.py の 12 番）に薄く重ねる。原点は山の中心。 python haiyama.py"""
import os,sys;H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);sys.path.insert(0,H+'/..');sys.argv=['x']
import ibara as I;from ibara import *;import tochi as TC
from scipy.ndimage import gaussian_filter as gf,binary_dilation as bd
I.PART.clear();MATH={'v_hai_shiro':dict(tex='blacksand',scale=.62,bump=.9,tint=[5.2,5.0,4.7],note='乾いて白い灰'),'v_hai_kuro':dict(tex='blacksand',scale=.62,bump=1.1,tint=[1.05,.98,.92],note='湿った灰と燃え殻'),'v_sumi':dict(tex='bark',scale=.9,bump=1.2,tint=[.16,.15,.145],note='燃え残りの炭')}
I.MAT.update(MATH);B.MATS.update(MATH)
HF=TC.H*TC.w+TC.E0*(1-TC.w);O=(-837.2,1608.6);OY=float(TC.at(*O,HF));hh=lambda x,z:float(TC.at(x,z,HF));KZ=gf((TC.KD==12).astype(float),1.);kz=lambda x,z:float(TC.at(x,z,KZ))
def yama(m):
    r=rng(907);st=.17;X=np.arange(-7.6,7.61,st);Z=np.arange(-7.2,7.21,st);n1=B.vn2(5,1.);n2=B.vn2(6,1.);n3=B.vn2(7,1.);f=lambda n,a,b:float(n(A([a]),A([b]))[0])
    Hh=np.array([[hh(O[0]+x,O[1]+z) for x in X] for z in Z]);Kk=np.array([[kz(O[0]+x,O[1]+z) for x in X] for z in Z]);gz,gx=np.gradient(gf(Hh,2.),st);sl=np.hypot(gx,gz)+1e-6
    # あけた跡：上から次々に流れた、舌のような山
    D=[];top=Hh>np.quantile(Hh[Kk>.6],.35);c=np.argwhere(top&(Kk>.8));dep=np.zeros_like(Hh)
    for _ in range(26):
        j,i=c[r.integers(len(c))];x,z=X[i],Z[j];gx_,gz_=gx[j,i],gz[j,i];g=math.hypot(gx_,gz_)+1e-6;ux,uz=-gx_/g,-gz_/g;L=r.uniform(.9,2.6);w=r.uniform(.28,.62);h=r.uniform(.05,.17)
        P=(X[None]-x)*ux+(Z[:,None]-z)*uz;Q=-(X[None]-x)*uz+(Z[:,None]-z)*ux;t=np.clip(P/L,0,1);ww=w*(.55+.9*t);dep+=h*np.exp(-(Q/ww)**2)*np.clip((P+.35)/.35,0,1)*np.clip((L-P)/.30+1,0,1)*(.45+.75*t)
        D.append((x,z,ux,uz,L,w))
    V=[];A0=[]
    for j,z in enumerate(Z):
        row=[]
        for i,x in enumerate(X):
            k=Kk[j,i]+.20*f(n1,x*1.5,z*1.5)+.10*f(n2,x*4,z*4);s=max(0,min(1,(k-.28)/.35));q=(X[i]*gx[j,i]+Z[j]*gz[j,i]);ph=math.atan2(gz[j,i],gx[j,i])*3.2*2.2+.8*f(n1,x*.8,z*.8);riru=max(0,math.sin(ph*2.3+f(n2,x,z)*3))**3*.045*min(1,sl[j,i])   # 雨の溝
            y=Hh[j,i]-OY-.10*(1-s)+s*(.030+dep[j,i]-riru+.030*f(n2,x*3.,z*3.)+.012*f(n3,x*9,z*9));row.append((x+.03*f(n3,x*5,z*2),y,z+.03*f(n3,x*2+9,z*5)));A0.append((s,dep[j,i],riru))
        V.append(row)
    # 足跡：庭の側から登って、灰をあけて戻る一筋
    V=A(V);P0=A([(-1.2,-5.4),(-.6,-3.8),(.4,-2.4),(1.2,-1.0)]);u=np.linspace(0,1,15);px=np.interp(u*3,range(4),P0[:,0]);pz=np.interp(u*3,range(4),P0[:,1])
    for k,(a,b) in enumerate(zip(px,pz)):
        s=(-1)**k*.13;tx,tz=norm(A([px[min(k+1,14)]-px[max(k-1,0)],pz[min(k+1,14)]-pz[max(k-1,0)]]));a+=-tz*s;b+=tx*s;du=(V[...,0]-a)*tx+(V[...,2]-b)*tz;dv=-(V[...,0]-a)*tz+(V[...,2]-b)*tx;e=(du/.19)**2+(dv/.11)**2;V[...,1]-=.085*np.exp(-e**2);V[...,1]+=.030*np.exp(-(np.sqrt(e)-1.5)**2*5)
    S=A([a[0] for a in A0]).reshape(V.shape[:2]);Dp=A([a[1] for a in A0]).reshape(V.shape[:2]);n=np.cross(np.gradient(V,axis=0),np.gradient(V,axis=1));n/=np.linalg.norm(n,axis=-1)[...,None];Fc={'v_hai_shiro':[],'v_hai_kuro':[]};W_=len(X)
    sc=np.array([[.9*f(n1,x*.9+3,z*.9)+.6*f(n2,x*2.6,z*2.6)+.5*f(n3,x*7,z*7) for x in X] for z in Z])+Dp*3.2;qm=np.quantile(sc[S>.15],.52)
    for j in range(len(Z)-1):
        for i in range(len(X)-1):
            if S[j:j+2,i:i+2].max()<=.02: continue
            p,q,r_,t=j*W_+i,(j+1)*W_+i,(j+1)*W_+i+1,j*W_+i+1;Fc['v_hai_shiro']+=[(p,q,r_),(p,r_,t)]
    for mt,F in Fc.items(): raw(m,mt,V.reshape(-1,3),F,np.zeros((V.shape[0]*W_,2)),n.reshape(-1,3))
    yy=lambda x,z:float(V[int(np.clip(round((z-Z[0])/st),0,len(Z)-1)),int(np.clip(round((x-X[0])/st),0,W_-1)),1]);ss=lambda x,z:float(S[int(np.clip(round((z-Z[0])/st),0,len(Z)-1)),int(np.clip(round((x-X[0])/st),0,W_-1))])
    # 燃え殻：流れの先と裾に集まる
    k=0
    while k<230:
        d=D[r.integers(len(D))];t=r.uniform(.3,1.25);x=d[0]+d[2]*d[4]*t+r.normal(0,d[5]*.8);z=d[1]+d[3]*d[4]*t+r.normal(0,d[5]*.8);k+=1
        if ss(x,z)<.05 and r.random()<.6: continue
        a=r.uniform(0,6.28);L=.035+.17*r.random()**2.4;R=L*r.uniform(.12,.22);y=yy(x,z)+R*.4;e=r.normal(0,.25);m.tube([(x-math.cos(a)*L/2,y-e*L/2,z-math.sin(a)*L/2),(x+r.normal(0,.008),y,z),(x+math.cos(a)*L/2,y+e*L/2,z+math.sin(a)*L/2)],[R*.7,R,R*.55],5,'v_sumi',rough=.30,seed=int(r.integers(9999)))
    for _ in range(26): x,z=r.uniform(-6.5,6.5,2);y=yy(x,z);R=r.uniform(.05,.16);(.05<ss(x,z)<.75) and mori(m,'salt',x,y-.02,z,R,R*.5,r,(1.4,.9),n=8,k=3,rough=.3)      # 釜から剥がした塩の殻
    # 置き去りの木の鋤と、灰を運ぶ割れた桶
    x,z=.5,-1.1;y=yy(x,z);m.tube([(x,y-.12,z),(x+.12,y+.62,z+.10),(x+.22,y+1.22,z+.18)],[.018,.017,.015],6,'timber_grey');m.box((x-.02,y-.10,z-.02),(.11,.17,.012),'timber_grey',rx=.2,rz=-.15,ch=.006)
    x,z=2.3,-3.5;y=yy(x,z)+.16;m.push(Tr(x,y,z),Rz(1.25),Ry(.6));m.lathe([(.15,-.20),(.19,.16)],12,'timber_grey',a1=5.2);m.lathe([(.178,.16),(.14,-.18),(0,-.18)],12,'timber_grey',a1=5.2);m.S.pop()
    dk=np.clip((sc-qm)/.55,-1,1);dk=gf(dk,.8)                          # 白い乾いた灰と、黒い燃え殻の筋。一枚の材の上で、陰の濃さとして混じる
    def tone(P_,N,I_,iv,names):
        m_=np.zeros(len(P_),int);m_[iv]=np.repeat(I_,3);o=np.ones(len(P_));b=np.isin(m_,[i for i,q in enumerate(names) if q.startswith('v_hai_')]);i=np.clip(np.round((P_[b,0]-X[0])/st).astype(int),0,W_-1);j=np.clip(np.round((P_[b,2]-Z[0])/st).astype(int),0,len(Z)-1);o[b]=.62+.38*dk[j,i];return np.clip(o,.2,1.05)
    return m,dict(aod=.9,rays=26,tone=tone)
I.PART['v_haiyama']=dict(f=yama,size=(15,5,15),desc='灰塚。灰の舌、雨の溝、足跡、燃え殻、塩の殻、置き去りの鋤',col=[],plat=[])
if __name__=='__main__': I.HERE=H;I.meta();I.bake('v_haiyama');json.dump([O[0],O[1],OY],open(H+'/kitc/hai.json','w'))
