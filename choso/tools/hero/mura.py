"""忘れ村の住人。前半は潮の殻に覆われた「もの」、後半は殻が割れて出る「人」。殻と釘は切り替えの部品（part）にする。
CHOSO_WHO=chichi（父）…"""
from armor import *
from forms import *
from player import cols, skirt_grid, skirt_w2, with_skirt, cloth_disp, C0
from face import split1, sculpt
WHO=os.environ.get('CHOSO_WHO','chichi')
ST=dict(pad=.012,roll=.0028,etch=[.008],lames=4,seed=77,big=.92,flute=0)
f3=lambda *a:np.array(a,np.float32)
P_=dict(kaji=dict(slim=-.24,grip=(.0185,.0150),face=dict(gaunt=.20,age=.50,worry=-.40,droop=.35,bag=.50,open=.0010,nose=1.4,ear=.4,jowl=.6,neck=-.35,brow=1.5,seed=43,scale=dict(jaw=.09,cheek=.05,brow=.03))),
    choro=dict(slim=.50,grip=(.0165,.0120),face=dict(gaunt=1.05,age=1.15,worry=.45,droop=.90,bag=1.1,open=.0015,nose=1.2,ear=1.3,jowl=.5,neck=1.1,brow=.9,seed=47,scale=dict(jaw=-.07,cheek=-.01,brow=-.01))),hata=dict(slim=.26,sex='f',grip=(.0130,.0110),face=dict(gaunt=.45,age=.32,worry=.30,droop=.25,bag=.60,open=.0025,neck=.75,nose=.1,seed=37,scale=dict(jaw=-.04,cheek=.02))),kan=dict(slim=-.16,grip=(.0170,.0150),face=dict(gaunt=.15,age=.55,worry=.15,droop=.45,bag=.55,open=.0010,nose=1.0,ear=.7,jowl=.9,neck=-.25,brow=1.2,seed=31,scale=dict(jaw=.10,cheek=.04,brow=.02))),kagi=dict(slim=.30,grip=(.0150,.0110),face=dict(gaunt=.75,age=.75,worry=-.35,droop=.55,bag=.70,open=.0015,nose=1.1,ear=.5,jowl=.8,neck=.7,brow=1.1,seed=23,scale=dict(jaw=.05,cheek=-.02,brow=.01))),ami=dict(slim=.30,sex='f',grip=(.0085,.0040),pinch='L',face=dict(gaunt=.85,age=.70,worry=.55,droop=.75,bag=.75,jowl=.45,nose=.35,open=.0020,neck=.85,seed=17,scale=dict(jaw=.03,cheek=.02))),haha=dict(slim=.22,sex='f',grip=(.0130,.0130),face=dict(gaunt=.55,age=.16,worry=.80,droop=.40,bag=.85,open=.0030,neck=.80,seed=9)),chichi=dict(grip=(.0165,.0100),pinch='L',slim=.42,face=dict(gaunt=1.,age=1.,worry=1.,droop=1.,bag=1.,open=.0045,nose=.8,ear=.8,jowl=.6,neck=1.,brow=.5,seed=4,scale=dict(jaw=-.05,cheek=.02))))[WHO]
import base as _base; _base.SEX[0]=P_.get('sex','m')
CFG=dict(rust=.95,tarn=1.1,salt=.02,saltk=.85,wet=.7,water=.30,wool=f3(.040,.052,.066),woolf=f3(.120,.135,.140),linen=f3(.120,.108,.080),linenf=f3(.20,.185,.15),quilt=f3(.070,.060,.047),worry=1.,stubble=.8)
def lbs(b,p,W):
    o=np.zeros_like(p)
    for i,nm in enumerate(b['names']):
        M,t=b['T'][nm]; k=W[:,i]>0; o[k]+=W[k,i:i+1]*(p[k]@M.T+t)
    return o
def f2m(b):
    """女の頭の座標 → 男の頭の座標（彫りと色の位置の決まりを共用する）"""
    if _base.SEX[0]!='f': return np.eye(3),np.zeros(3)
    a,f=_base.male(0),_base.raw(0)[0]; k=a[:,1]>1.47; X=np.c_[f[k],np.ones(k.sum())]; Z=np.linalg.lstsq(X,a[k],rcond=None)[0]; return Z[:3].T,Z[3]
def head(K,b,tris_=3900):
    """顔・首・胸元：下地の座標で彫ってから、体と同じ姿勢へ動かす"""
    v,q,W=b['v0'],b['q'],b['W']; G=merge_w(W,b['names']); ar=G[:,[i for i,x in enumerate(BONES) if x[:3] in('arm','for','han')]].sum(1); k=(v[:,1]>1.27)&(np.abs(v[:,0])<.135)&(ar<.5); x,qq,i=sub(v,q,k); xm=_base.male(2)[i] if _base.SEX[0]!='f' else x+_base.f2v(x,_base.male(0)-_base.raw(0)[0],24,.012); x,qq,w,xm=split1(x,qq,W[i],xm); p=sculpt(x,qq,P_['face']) if _base.SEX[0]!='f' else x+(sculpt(xm,qq,P_['face'])-xm); w=w/np.maximum(w.sum(1,keepdims=True),1e-9); x=lbs(b,p,w); G=merge_w(w,b['names']); x=(b.get('warp') or _frail)(x,G); x=x-normals(x,qq)*(.0055*ss(1.500,1.455,x[:,1])*ss(.045,.075,np.abs(x[:,0])-.35*np.maximum(x[:,1]-1.36,0)))[:,None]
    organic(K,'face','flesh',x,qq,tris_,G,dens=2.1,angle=1.2); b['fv'],b['fq']=x,qq; M_,t=b['T']['head']; A_,o_=f2m(b); Ai=np.linalg.inv(A_); M_,t=M_@Ai,t-M_@Ai@o_; CFG['face']=(M_,t); H0=b['T']['head']; CFG['kn']=[b['K'][f+n][j] for n in 'LR' for f in FN+('thumb',) for j in(0,1,2)]+[b['K']['wrist'+n]*.0+b['J']['fore'+n]+V(0,-.02,-.03) for n in 'LR']; CFG['eyes']=[]; CFG['gaze']=nz(M_@V(0,-.05,1)); b['H']=lambda *a:M_@V(*a)+t; pf='f' if _base.SEX[0]=='f' else ''; b0=np.load(C+pf+'body0.npz')['v']; cx=(b0[:,0].min()+b0[:,0].max())/2
    for n in 'LR': e=np.load(C+f'{pf}eye{n}.npz'); ev=e['v'].astype(float); ev[:,0]-=cx; ev=ev@H0[0].T+H0[1]; c=(ev.min(0)+ev.max(0))/2; CFG['eyes'].append(c); organic(K,'eyeball'+n,'eyeball',ev,e['q'],190,np.eye(len(BONES))[[4]*len(ev)],dens=1.6,angle=1.4)
TO=V(1.25,1.,0)
def tool(K,name,f):
    """武器にする道具。体から離れた所 TO に置いて同じ画像へ焼く。原点は握る所、json の tools に入れる。ふだんは隠れていて、body.tool(名) が独立した形を返す"""
    n=len(K.p); v=getattr(K,'var',None); K.var=None; f(); K.var=v; o=V(0,0,2.6*len(getattr(K,'tools',{})) if name!='toami_taba' else 2.6) # 道具どうしが影を落とし合わないよう離す
    for d in K.p[n:]: d['part']=name; d['lv']=d['lv']+o; d['hv']=d['hv']+o
    K.tools=dict(getattr(K,'tools',{}),**{name:[round(float(x),4) for x in TO+o]})
def lathe(K,name,mat,c,r,y,nu,nv,w={'hips':1.},**k):
    """縦軸まわりの器。r(v), y(v)"""
    P=lambda u,v:c+np.stack([np.sin(u*2*np.pi)*r(v),y(v)+0*u,np.cos(u*2*np.pi)*r(v)],-1); return sheet(K,name,mat,P,nu,nv,w,closed=True,**k)
def plank(K,name,c,L,W,D,R,w,seed=0,notch=None,taper=0.,saw=0):
    """一枚の板。中心 c、長さ L(y)・幅 W(x)・厚み D(z)、向き R。割れた端、木目の筋、角のこすれ"""
    c=np.asarray(c,float); rg=np.random.default_rng(seed); e0,e1=rg.uniform(-.014,.014,4),rg.uniform(-.014,.014,4)
    def shape(p): x,y,z=p.T; t=y/L+.5; q=p.copy(); q[:,0]*=1-taper*t; top=np.interp(x/W+.5,np.linspace(0,1,4),e1); bot=np.interp(x/W+.5,np.linspace(0,1,4),e0); q[:,1]=y+top*np.clip(t*2-1,0,1)+bot*np.clip(1-t*2,0,1); q[:,2]=z+.006*np.sin(x/W*2.4+seed)+.008*np.sin(t*3+seed); return q
    F_=[((0,1,2),1),((0,1,2),-1),((2,1,0),1),((2,1,0),-1),((0,2,1),1),((0,2,1),-1)]; S=np.array([W,L,D]); out={}
    for hi in(0,1):
        V_=[];Q=[];U=[];o=0
        for (a,b_,n),s in F_:
            na,nb=(max(2,int(S[a]/.006)),max(2,int(S[b_]/.009))) if hi else (3 if a==0 else 2,5 if b_==1 else 2); u,v=np.meshgrid(np.linspace(-.5,.5,na),np.linspace(-.5,.5,nb)); p=np.zeros((u.size,3)); p[:,a]=u.ravel()*S[a]; p[:,b_]=v.ravel()*S[b_]; p[:,n]=s*S[n]/2; q=quads(na,nb); nr=np.zeros(3); nr[n]=s
            cr=np.cross(p[q[0,1]]-p[q[0,0]],p[q[0,3]]-p[q[0,0]]); q=q if cr[n]*s>0 else q[:,::-1]
            if hi:
                g_=p*V(1,.06,1); h=.0011*noise(g_,170,seed)+.0009*noise(g_,60,seed+1)-.0030*np.maximum(0,noise(p*V(1,.05,1),38,seed+2)-.62)*3; ed_=np.minimum((.5-np.abs(u.ravel()))*S[a],(.5-np.abs(v.ravel()))*S[b_]); r=.0050*np.clip(1-ed_/.0055,0,1)**2; p=p+nr*(h*(1-np.clip(1-ed_/.004,0,1))-r)[:,None]; p[:,a]-=np.sign(u.ravel())*r*.5; p[:,b_]-=np.sign(v.ravel())*r*.5
            V_.append(shape(p)); Q.append(q+o); uv=np.stack([u.ravel()*S[a],v.ravel()*S[b_]],-1); U.append(uv[q]+V(o*.37,0)); o+=len(p)
        out[hi]=(np.concatenate(V_)@np.asarray(R).T+c,np.concatenate(Q),np.concatenate(U))
    lv,lq,lu=out[0]; hv,hq,_=out[1]; d=K.add(name,'wood',lv,lq,lu,hv,hq,w); return d
def nail(K,name,a,d,w,L=.060,part=None,r=.0023):
    a=np.asarray(a,float); d=nz(d); tube(K,name,'steel',[a,a+d*.0022,a+d*.0030,a+d*L*.5,a+d*L],lambda s:np.where(s<.045,.0042,r*(1-.55*s)),w,nl=6,nc=4,hc=8,caps=True,dens=1.3); 
    if part: K.last()['part']=part
def frail(b,k=1.):
    b['v']=_frail(b['v'],merge_w(b['W'],b['names']),k); return b
def _frail(v,G,k=1.):
    w=G[:,[BONES.index(x) for x in('chest','spine','clavL','clavR')]].sum(1)*ss(1.10,1.24,v[:,1])*ss(1.50,1.42,v[:,1])*k; v=v.copy(); v[:,0]*=1-.085*w; v[:,2]=-.006+(v[:,2]+.006)*(1-.17*w); return v
def limbs(K,b,T,sl=(.55,.50),leg=.36,thr=.5):
    v,q=b['v'],b['q']; G=merge_w(b['W'],b['names']); nm=b['names']; B=BONES.index; s1=smooth(v,q,8,.6); v=v+(v-s1)*.9
    for n,cut in(('L',sl[0]),('R',sl[1])):
        t,f=T['arm'+n].at(v); arm=G[:,B('arm'+n)]+G[:,B('fore'+n)]+G[:,B('hand'+n)]; k=(arm>thr)&(t>cut-.05); x,qq,i=sub(v,q,k); x=x+normals(x,qq)*(.00045*fbm(x,130,3,5))[:,None]; W=b['W'][i]; hd=W[:,[a for a,z in enumerate(nm) if z[-1]==n and (z[:-1]=='hand' or z[:-2] in FN+('thumb',))]].sum(1)>.5; kh=hd[qq].any(1)
        for nam,kk,tr,dn in((f'hand{n}',kh,1000,1.9),(f'armskin{n}',~kh,360,1.15)): u,j=np.unique(qq[kk],return_inverse=True); organic(K,nam,'flesh',x[u],j.reshape(-1,4),tr,G[i][u],dens=dn,angle=1.3)
        k=(v[:,1]<leg)&((v[:,0]>0)==(n=='L'))
        if not k.any(): continue
        x,qq,i=sub(v,q,k); organic(K,'foot'+n,'flesh',x,qq,480,G[i],dens=1.1,angle=1.3)
def clothes(K,b,T,sl=(.55,.50)):
    G=merge_w(b['W'],b['names']); B=BONES.index; vb,qb=b['v'],b['q']; sv=smooth(vb,qb,26); nr=nz(smooth(normals(sv,qb),qb,8)); tt,tf=T['tor'].at(sv); X,Y,Z_=sv.T; arm=G[:,[B('armL'),B('foreL'),B('armR'),B('foreR')]].sum(1); aR=G[:,B('armR')]+G[:,B('foreR')]; aL=G[:,B('armL')]+G[:,B('foreL')]; tR,fR=T['armR'].at(sv); tL,fL=T['armL'].at(sv)
    # 潮で固まった上着：左前の打ち合わせ、まくり上げた袖
    vn=.004+.078*ss(1.285,1.50,Y)**1.2; fc=np.minimum(Y-.985,1.535-.10*np.exp(-(np.hypot(X,Z_+.01)/.02)**2)-Y); fc=np.where((Z_>.0)&(Y>1.27),np.minimum(fc,(np.abs(X-.004)-vn)*.9),fc); fc=np.where(aL>.15,np.minimum(fc,(sl[0]-tL)*T['armL'].L),fc); fc=np.where(aR>.15,np.minimum(fc,(sl[1]-tR)*T['armR'].L),fc); fc=np.where((G[:,B('head')]>.35)|(G[:,B('handL')]+G[:,B('handR')]>.25),-.01,fc)
    lap=(X-(.004-.085*ss(1.30,1.02,Y)))*(Z_>0)+(Z_<=0)*-.1; rd=1-np.abs(fbm(sv*V(1,.8,1),9,3,8)); cuff=g((sl[0]-.035-tL)*T['armL'].L,.016)*(aL>.3)+g((sl[1]-.035-tR)*T['armR'].L,.016)*(aR>.3); th=.0125+.026*g(Y-1.115,.075)*(aR+aL<.4)+.010*ss(1.44,1.30,Y)*ss(1.05,1.15,Y)*(aR+aL<.4)+.0048*rd+.0022*fbm(sv,26,3,3)+.0042*ss(-.002,.003,lap)*(Y<1.32)*(Z_>0)+.0075*cuff+.0045*np.sin(np.where(aR+aL>.4,(tR*(aR>.3)+tL*(aL>.3))*95+2*noise(sv,14,2),Y*60+3*noise(sv,9,4)))*np.where(aR+aL>.4,.8,g(Y-1.10,.06)); x,qq,_,GG=cut_iso(sv+nr*th[:,None],qb,fc,G); x,qq,GG=hemmed(x,qq,GG); ca=ss(1.45,1.34,x[:,1])*ss(.27,.19,np.abs(x[:,0]))*.96
    for n in 'LR': m_=GG[:,B('arm'+n)]*ca; GG[:,B('chest')]+=m_; GG[:,B('arm'+n)]-=m_
    organic(K,'jack','wool',x,qq,2050,GG,angle=1.25,dens=1.15)
    # 襟：首の後ろから胸へ回る帯
    vf=lambda y:.004+.078*ss(1.285,1.50,y)**1.2; pt=[]; fg=np.linspace(0,np.pi,181)
    for a in np.linspace(-1,1,38):
        s=1 if a>0 else -1; w=abs(a); 
        if w>.36: yy=1.500-.225*(w-.36)/.64; q=T['tor'].P(np.full(181,ty(yy)),fg*s,.0195); k=np.abs(q[:91,0]-(.004+s*(vf(yy)+.006))).argmin(); pt.append(q[k])
        else: yy=1.500+.022*np.cos(w/.36*np.pi/2); q=T['tor'].P(np.full(181,ty(1.500)),fg*s,.0195); k0=np.abs(q[:91,0]-s*(vf(1.5)+.006)-.004).argmin(); q=T['tor'].P(ty(yy),s*(fg[k0]+(np.pi-fg[k0])*(1-w/.36)),.0215); pt.append(q)
    pt=smooth_path(np.array(pt),3); strap(K,'collar',pt,nz(pt-V(0,1.36,-.02)),.042,lambda P:_near(b,P),mat='wool',t=.0055,nv=26,nu=2,edge=.0016)
    # 脚衣：膝下で巻き上げ
    t_=.0050+.0100*ss(.80,.62,Y); kn=.40; leg=G[:,[B(a+s) for a in('thigh','shin','foot','toe') for s in 'LR']].sum(1); th=t_+.0050*np.sin(Y*58+3*noise(sv,10,2))*g(Y-.52,.10)+.0035*fbm(sv,15,3,4)+.0085*g(Y-(.300+.012*np.sin(X*30)),.018); fc=np.minimum(1.02-Y,Y-(.272+.014*np.sin(np.arctan2(Z_,np.abs(X)-.115)*2+(X>0)))); fc=np.where((arm>.3)|(leg+G[:,B('hips')]<.5),-.01,fc); x,qq,_,GG=cut_iso(sv+nr*th[:,None],qb,fc,G); x,qq,GG=hemmed(x,qq,GG); organic(K,'hose','quilt',x,qq,1050,with_skirt(x,GG),angle=1.25,dens=.95)
    # 上着の裾：塩で強ばり、三つに裂けて板のように開く
    hem=lambda u:.05*np.sin(u*13+.4)+.035*np.sin(u*37+2)+.03*np.sin(u*83); S_,u,v=skirt_grid(T['tor'],1.035,.735,.0185,.085,3,3,100,34,hem,waves=9,amp=.013,seed=6); cuts=((30,.30),(66,.34)); 
    for i,vt in cuts:
        S_[:,i+1]=S_[:,i]
        for j in range(len(v)):
            if v[j]>=vt: e=.0015*nz(S_[j,i+3]-S_[j,i-3]); S_[j,i]-=e; S_[j,i+1]+=e
    m=np.arange(S_.shape[0]*S_.shape[1]).reshape(S_.shape[:2]); sew=[(m[j,i],m[j,i+1]) for i,vt in cuts for j in range(len(v)) if v[j]<vt]; pin=np.zeros(S_.shape[:2]); pin[0]=1; pin[1]=.8; S_=drape(S_,cols(K,b,('hose',),False)+[ball(K.J['thigh'+n]+V(0,-.12,.02),.108) for n in 'LR'],pin,sew=sew,bend=2.6,gap=.0120,tag='mu1')
    ed_=[0,31,67,100]
    for k in range(3): g_2=S_[:,ed_[k]:ed_[k+1]]; sheet(K,f'hem{k}','wool',None,9,7,skirt_w2,G=g_2,rims=('u0','u1','v1'),roll=dict(u0=.0018,u1=.0018,v1=.0024),t=.0042,lip=.010,disp=cloth_disp(50+k))
def smooth_path(p,n):
    for _ in range(n): p=np.r_[p[:1],p[1:-1]*.5+.25*(p[2:]+p[:-2]),p[-1:]]
    return p
def _near(b,P,ex=('hand','fore','head')):
    if 'nr' not in b: G=merge_w(b['W'],b['names']); k=G[:,[i for i,x in enumerate(BONES) if x.startswith(ex)]].sum(1)<.2; b['nr']=(cKDTree(b['v'][k][::3]),G[k][::3])
    t,G=b['nr']; D,I=t.query(P,k=8); x=1/(D+.01); x/=x.sum(1,keepdims=True); return (G[I]*x[...,None]).sum(1)
def belongings(K,b,T):
    tt=T['tor']; hp={'hips':1.}; hd={'head':1.}; f=np.linspace(0,2*np.pi,36,endpoint=False)
    for i in range(2): strand_rope(K,f'rope{i}',tt.P(ty(1.045+.017*i+.006*np.sin(f*2+i)),f,.0290+.001*i),.0070,hp,nl=16,closed=True)
    # 釘袋：口の開いた革の袋に、釘が頭を出している
    c=tt.P(ty(.975),-58*D2,.052); n=nz((c-V(0,c[1],0))*V(1,0,1)); s=np.cross(V(0,1,0),n)
    def Pb(u,v): a=u*2*np.pi; y=.052-.135*np.minimum(v*1.16,1); r=.92-.18*g(v-.12,.10)+.14*g(v-.62,.30); cl=np.sqrt(np.clip(1-np.clip((v-.74)/.26,0,1)**2,0,1)); q=.004*np.sin(a*5+1)*ss(.45,.05,v); return c+s*((.050*np.cos(a)*r*cl)+q)[...,None]+n*((.031*np.sin(a)*r*cl))[...,None]+V(0,1,0)*(y-.010*ss(.7,1,v)*(1-cl))[...,None]
    h_=np.array(.3); e=1e-2; fl=np.dot(np.cross(Pb(h_+e,h_)-Pb(h_-e,h_),Pb(h_,h_+e)-Pb(h_,h_-e)),Pb(h_,h_)-c)<0; sheet(K,'bag','leather',Pb,15,8,hp,closed=True,rims=('v0',),flip=fl,roll=dict(v0=.0030),t=.0030,lip=.014,disp=lambda u,v,S,T_,X:.0012*fbm(X,55,3,4)+.0010*np.sin(u*2*np.pi*7)*g(v-.12,.08)); a=np.linspace(0,2*np.pi,16,endpoint=False); strand_rope(K,'bagcord',c+s*(np.cos(a)*.044)[:,None]+n*(np.sin(a)*.027)[:,None]+V(0,.034,0),.0026,hp,nl=12,closed=True)
    for j,x in enumerate((-.018,.0,.016)): strap(K,f'bagst{j}' ,np.array([c+s*x*1.6+V(0,.050,0)+n*(-.024),c+s*x*1.6+V(0,.085,0)+n*(-.026),c+s*x*1.6+V(0,.100,0)+n*(-.030)]),np.array([n]*3),.009,hp,nv=3,t=.0024,stitch=False) if j!=1 else None
    rg=np.random.default_rng(5)
    for i in range(5): a=rg.uniform(0,6.28); r=rg.uniform(.1,.75); p=c+s*.034*r*np.cos(a)+n*.018*r*np.sin(a)+V(0,.064+rg.uniform(-.006,.012),0); nail(K,f'bn{i}',p,V(0,-1,0)+rg.normal(0,.28,3)*V(1,0,1),hp); K.last()['drop']=1
    # 濡れて貼りついた薄い髪：側頭と後ろ、頭頂へは数本だけ
    H=b['H']
    for i in range(40):
        a=rg.uniform(1.10,3.10)*(1 if i%2 else -1); e0=rg.uniform(22,50)*D2; p=C0+V(np.sin(a)*np.cos(e0),np.sin(e0),np.cos(a)*np.cos(e0))*.125; weed(K,f'hair{i}',['face'],p,rg.uniform(.08,.19),rg.uniform(.0060,.0125),seed=160+i,out=(np.sin(a),.15,np.cos(a)),n=14,nl=5,twist=.18,mat='hair',stiff=True)
    for i in range(11): x=-.034+.0068*i; p=C0+V(x*1.2,.125,.050-.010*abs(i-5)*.5); weed(K,f'hairt{i}',['face'],p,rg.uniform(.07,.13),rg.uniform(.0035,.0065),seed=190+i,out=(x*8,.5,1.),n=12,nl=5,twist=.08,mat='hair',stiff=True)
    # 釘：左手に一本、口に三本
    c,d,pad=b['K']['pinchL']; ax=nz(V(0,0,1)*.75+d*.55-pad*.1); nail(K,'nailh',c-ax*.024,ax,{'handL':1.},part='nail_hand')
    fv=b['fv']; M_,t=CFG['face']; src=(fv-t)@np.linalg.inv(M_).T
    for i,x in enumerate((-.0105,.0015,.0125)): k=(np.abs(src[:,0]-x)<.0022)&(np.abs(src[:,1]-1.5015)<.004); z=src[k][:,2].max(); a=H(x*1.55,1.4925-.003*i,z+.036-.004*(i%2)); q=H(x,1.5012,z-.014); nail(K,f'nailm{i+1}',a,q-a,hd,L=np.linalg.norm(q-a),part=f'nail_mouth_{i+1}')
def comb(K,k=.0035):
    for d in K.p:
        if d['name'].startswith('hair'):
            for a in('lv','hv'): d[a]=d[a]-nz(d[a]-C0)*k
def shell(K,b,T):
    """潮の殻：頭・肩・打つ腕をひとつの塊に見せる五片。1 顔 2 後頭 3 右の肩から背 4 左の肩から胸 5 打つ腕"""
    J=b['J']; key=C+'shell_chichi6.npz'
    if os.path.exists(key): z=np.load(key); L=[(z[f'v{i}'],z[f'q{i}']) for i in range(5)]
    else:
        h=.0038; F=Field((-.40,1.09,-.300),(.300,1.905,.260),h); P=F.grid().astype(np.float32); lo=pose_body(grip=(.0165,.0100),lv=1,slim=P_['slim'],pinch='L'); d0=F.solid(lo['v'],lo['q'],2); X,Y,Z_=P[...,0],P[...,1],P[...,2]
        from scipy.ndimage import zoom
        def nz3(f,s,o=3): n=fbm(P[::3,::3,::3].reshape(-1,3).astype(float),f,o,s).reshape(P[::3,::3,::3].shape[:3]); return zoom(n,[a/c for a,c in zip(d0.shape,n.shape)],order=1).astype(np.float32)
        n1,n2,n3=nz3(13,1),nz3(9,2),nz3(34,5,2); rd=1-np.abs(nz3(22,7,2)); hd=Y+.10*Z_+.16*X-1.572+.050*n2+.034*n1; A,E=J['armR'],J['foreR']; ax=nz(E-A); LA=np.linalg.norm(E-A); s=(P-A)@ax.astype(np.float32); ra=np.sqrt(np.maximum(((P-A)**2).sum(-1)-s*s,0)); AL=J['armL']; al=nz(J['foreL']-AL); sl=(P-AL)@al.astype(np.float32)
        ell=lambda c,r:(np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z_-c[2])/r[2])**2)-1)*min(r)
        big=nz3(5.5,21,2); out=d0-(.017+.010*ss(1.50,1.66,Y)+.016*n1+.0075*rd+.0012*n3); lump=lambda c,r,k,n=.018:smin(out,ell(c,r)+n*big+.010*n1-.006*rd,k)
        out=lump((-.060,1.590,-.120),(.225,.200,.140),.095); out=lump((-.150,1.690,-.010),(.120,.150,.120),.080,.026); out=lump((-.020,1.700,-.015),(.120,.130,.140),.060); out=lump((.010,1.560,.020),(.185,.120,.115),.090); out=lump((.140,1.545,-.040),(.110,.085,.100),.070); out=lump((-.235,1.560,-.030),(.085,.115,.095),.060,.022); out=lump((-.060,1.850,-.090),(.070,.055,.080),.055,.022)
        off=.0065+.0135*ss(.03,-.02,hd); sh=smax(out,-(d0-off),.004)
        zf=.022+.026*n2+.35*(Y-1.70)*.2; xs=X+.022+.05*n1; ar=-(s-.055+.014*n2); under=np.where((X<-.10)&(s>.02),1,0).astype(np.float32); ic=nz3(1,11,1) if 0 else zoom(np.repeat(fbm((P[::3,:1,::3]*np.array([30,0,30],np.float32)).reshape(-1,3).astype(float),1.,3,11).reshape(P[::3,:1,::3].shape[:3]),2,1),[d0.shape[0]/len(P[::3]),d0.shape[1]/2,d0.shape[2]/P[:,:,::3].shape[2]],order=1).astype(np.float32); low=(1.245+.040*ss(-.05,.10,Z_)+.028*n1+.085*ic)-Y; lf=sl-.105+.025*n2+.05*ic
        tor=np.maximum.reduce([hd,low,np.where(X<-.10,-ar-.075,-9),np.where(X>.1,lf,-9)]); r=[np.maximum(-hd,zf-Z_),np.maximum(-hd,Z_-zf),np.maximum(tor,xs),np.maximum(tor,-xs),np.maximum.reduce([ar,s-(LA-.045+.018*n1),ra-.125])]
        ey=b['H'](.033,1.571,.125); sl_=np.minimum(np.sqrt(((X-ey[0]-.3*(Y-ey[1]))/.030)**2+((Y-ey[1]+.004*n3)/.0085)**2+((Z_-ey[2]-.02)/.06)**2)-1,np.sqrt(((X-.012)/.034)**2+((Y-b['H'](0,1.499,.1)[1]+.006*n1)/.0070)**2+((Z_-ey[2]-.01)/.06)**2)-1)*.008
        L=[]
        for i,x in enumerate(r):
            d=np.maximum(sh,x+(.0012 if i<4 else .0024)+.0010*n3)
            if i==2: d=np.where(under>0,np.maximum(d,d0-off-.0075),d) # 腕の片の下へ薄く潜らせ、腕を上げても肩が開かない
            if i==4: d=np.maximum(d,-(d0-off-.0095))
            if i==0: d=np.maximum(d,-sl_)
            L.append(F.mesh(gaussian_filter(d,.62)))
        np.savez(key,**{f'v{i}':a for i,(a,_) in enumerate(L)},**{f'q{i}':a for i,(_,a) in enumerate(L)})
    bn=('head','head','chest','chest','armR'); tr=(660,530,650,480,430)
    for i,(v,q) in enumerate(L):
        W=np.zeros((len(v),len(BONES))); W[:,BONES.index(bn[i])]=1; organic(K,f'crust{i+1}','crust',v,q,tr[i],W,dens=1.05,angle=1.25); K.last()['part']=f'crust_{i+1}'
def on_shell(K,b):
    """殻に付いた貝・布・海藻。割れた時に一緒に落ちる"""
    J=b['J']; n0=len(K.p); E=J['foreR']
    def tag(i,f):
        n=len(K.p); f(); [d.update(part=f'crust_{i}') for d in K.p[n:]]
    S={i:next(d for d in K.p if d['name']==f'crust{i}') for i in range(1,6)}; tr={i:cKDTree(S[i]['hv']) for i in S}; at=lambda i,p:S[i]['hv'][tr[i].query(p)[1]] # 殻の面の上の点
    col=lambda i,nm,p,ex,n,sz,sd,big: tag(i,lambda:colony(K,nm,[f'crust{i}'],at(i,p),ex,n,sz,seed=sd,big=big))
    e=b['H'](.033,1.571,.20); A=J['armR']
    col(1,'cb1',e+V(-.075,.030,0),(.085,.075,.07),60,(.0055,.0290),61,.0190); col(1,'cb1b',e+V(-.01,-.085,0),(.06,.04,.05),30,(.0045,.0170),66,.0150); col(2,'cb2',V(.08,1.80,-.14),(.09,.09,.09),40,(.0060,.0280),62,.0205)
    col(3,'cb3',V(-.16,1.60,-.30),(.12,.12,.10),64,(.0060,.0360),63,.0235); col(3,'cb3b',V(-.26,1.56,.10),(.08,.07,.09),34,(.0055,.0270),68,.0205); col(4,'cb4',V(.20,1.56,.12),(.09,.09,.09),44,(.0055,.0280),64,.0210); col(5,'cb5',A*.45+E*.55+V(-.08,.05,0),(.09,.12,.10),50,(.0055,.0290),65,.0210)
    fb=E+(J['handR']-E)*.45; tag(5,lambda:colony(K,'cb6',['armskinR'],fb+V(-.03,.02,0),(.06,.10,.06),30,(.0050,.0200),seed=67,big=.0150)); ah=next(d for d in K.p if d['name']=='armskinR'); ah['hm'][:]=M['flesh'] # 落ちた後の腕には、輪の跡だけが残る
    rg=np.random.default_rng(12)
    for i,(c,p,l,w,o,k) in enumerate(((1,V(.055,1.86,.14),.30,.030,(.4,0,1),7),(1,V(-.10,1.84,.12),.26,.030,(-.5,0,1),5),(3,V(-.12,1.70,-.30),.36,.045,(0,0,-1),6),(3,V(-.26,1.66,-.08),.32,.035,(-1,0,0),5),(4,V(.13,1.62,-.20),.30,.035,(.2,0,-1),5),(4,V(.15,1.60,.12),.24,.028,(.5,0,1),4))): # 細く裂けた束
        for q in range(k): tag(c,lambda:weed(K,f'kb{i}_{q}',[f'crust{c}'],at(c,p+np.cross(V(0,1,0),nz(o))*w*rg.normal(0,.55)+V(0,rg.uniform(-.02,.02),0)),l*rg.uniform(.45,1.),rg.uniform(.0035,.0085),seed=300+i*10+q,out=o,n=14,nl=5,twist=.6,stiff=True))
    for i,(c,p,l,w,o) in enumerate(((1,V(-.05,1.86,.14),.30,.050,(-.3,.2,1)),(3,V(-.18,1.68,.08),.30,.052,(-.5,.2,1)),(4,V(.14,1.62,.12),.26,.046,(.4,.2,1)))): tag(c,lambda:weed(K,f'cs{i}',[f'crust{c}'],at(c,p),l,w,seed=80+i,out=o,n=18,nl=6,twist=.25,mat='linen',stiff=False))
    v=S[1]['hv']; k=v[(v[:,1]<np.quantile(v[:,1],.10)+.02)&(v[:,2]>.02)]; c_=V(0,1.56,.02); rg=np.random.default_rng(77)
    for i in range(15): # 腕を上げて頭が反っても、下の闇が見えないように垂らす
        p=k[np.argmin(np.abs(np.arctan2(k[:,0],k[:,2])-(-1.25+2.5*(i+.5)/15)))]; p=p+nz((c_-p)*V(1,0,1))*.020+V(0,.015,0); o=nz(p*V(1,0,1)); l=rg.uniform(.11,.20); w=rg.uniform(.012,.024) if i%3 else .034; pts=np.array([p+V(0,-l*t_,0)+o*(.012*np.sin(t_*3+i))+V(rg.normal(0,.003),0,0) for t_ in np.linspace(0,1,7)]); tag(1,lambda:sheet(K,f'tare{i}','linen' if i%3==0 else 'weed',None,2,4,{'head':1.},G=np.stack([pts+np.cross(V(0,1,0),o)*w*(k_-.5)*(1-.45*np.linspace(0,1,7)[:,None]**2)+o*.004*np.sin(k_*3) for k_ in np.linspace(0,1,5)],1),rims=(),disp=lambda u,v,S,T_,X:.0006*fbm(X*V(1,.2,1),120,3,5))); K.last()['drop']=2
    lines(K,S)
def lines(K,S):
    """殻に埋まった縄と網。面の上を通る線を、片の境で切って別々に付ける"""
    Vv=np.concatenate([S[i]['hv'] for i in S]); I=np.concatenate([np.full(len(S[i]['hv']),i) for i in S]); c0=V(-.05,1.60,-.05); X=Vv-c0; R=np.linalg.norm(X,axis=1); tr=cKDTree(X/R[:,None]); n=[0]
    def put(d,r,f,off=.15):
        D,ix=tr.query(nz(d),k=24); b=ix[np.arange(len(d)),np.where(D<.06,R[ix],0).argmax(1)]; p=gaussian_filter1d(Vv[b]+nz(X[b])*r*off,.8,axis=0,mode='nearest'); w=I[b]; a=0
        for e in range(1,len(d)+1):
            if e==len(d) or w[e]!=w[a] or np.linalg.norm(p[e]-p[e-1])>.055:
                if e-a>=4: f(p[a:e],w[a],e-a); K.last()['part']=f'crust_{w[a]}'; K.last()['drop']=2
                a=e
    bw={1:{'head':1.},2:{'head':1.},3:{'chest':1.},4:{'chest':1.},5:{'armR':1.}}
    def rope(p,w,m): n[0]+=1; strand_rope(K,f'cr{n[0]}',p,.0098,bw[w],nl=max(3,m//4))
    def net(p,w,m): n[0]+=1; tube(K,f'cn{n[0]}','rope',p,.0021,bw[w],nl=max(3,m//5),nc=3,hc=8)
    f=np.linspace(0,2*np.pi,72)
    for tl,ph,y in((.55,.6,.18),(-.35,2.2,-.18)): put(np.stack([np.sin(f),y+tl*np.sin(f+ph),np.cos(f)],1),.0098,rope,.05)
    u=np.linspace(0,1,26) # 右の肩から背へ掛かった網
    for i in range(8): a=2.6+.29*i; put(np.stack([np.sin(a+1.1*u)*np.cos(1.0-1.5*u),np.sin(1.0-1.5*u),np.cos(a+1.1*u)*np.cos(1.0-1.5*u)],1),.0021,net); put(np.stack([np.sin(a+1.1-1.1*u)*np.cos(1.0-1.5*u),np.sin(1.0-1.5*u),np.cos(a+1.1-1.1*u)*np.cos(1.0-1.5*u)],1),.0021,net)
VAR=None; PACK=True; TEX=2048; CFG['pack']=1
def make():
    b=frail(pose_body(grip=(.0165,.0100),lv=2,slim=P_['slim'],pinch='L')); K=Kit(b['J']); T=tubes(b); K.var='ax'; head(K,b); limbs(K,b,T); print('体',flush=True); clothes(K,b,T); print('布',flush=True); belongings(K,b,T); comb(K); K.var='x'; shell(K,b,T); print('殻',flush=True); on_shell(K,b); K.var=None; K.cfg=CFG; return K
