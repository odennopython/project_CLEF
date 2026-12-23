"""武具の質感（1枚=16cm四方）。Poly Haven（CC0）の実物スキャンから、金属・革・木・布の表面を切り出し、継ぎ目の無い一枚に織り直す。
出力 game/assets/arsenal/mat/<名>_d.webp（色の揺れ。平均0.5）と _n.webp（法線xy, 粗さ）。
素材：cross_pein_hammer / sledgehammer_01 / antique_estoc / brass_pot_01 / brown_leather / fabric_leather_01 / fine_grained_wood / rough_wood / hessian_380 と、造形班の bone salt basalt ice coral rock"""
import os,sys,json,urllib.request as u
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
H=os.path.dirname(os.path.abspath(__file__)); OUT=H+'/../game/assets/arsenal/mat'; CA=os.environ.get('CHOSO_ARMPHOTO','/tmp/choso_armphoto'); os.makedirs(CA,exist_ok=True); os.makedirs(OUT,exist_ok=True); N=512
G=lambda q:u.urlopen(u.Request(q,headers={'User-Agent':'asset-fetch'}),timeout=80).read()
def photo(n,m,res):
    p=f'{CA}/{n}_{m}.jpg'
    if not os.path.exists(p): f=json.loads(G('https://api.polyhaven.com/files/'+n)); k=next(x for x in dict(d=('Diffuse','diff','col_01'),n=('nor_gl',),r=('Rough','rough'))[m] if x in f); open(p,'wb').write(G(f[k][res]['jpg']['url']))
    return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255
def crop(n,b,res='2k',size=None):
    r=[]
    for m in 'drn':
        im=photo(n,m,res)[b[1]:b[3],b[0]:b[2]]
        if size: im=np.asarray(Image.fromarray((im*255).astype(np.uint8)).resize(size,Image.LANCZOS)).astype(np.float32)/255
        r.append(im)
    return np.concatenate([r[0]**2.2,r[1][...,:1],r[2][...,:2]],-1)
def bomb(c,P=150,seed=1,flat=60):
    """切り抜きの明るさの偏りを除き、窓を掛けた小片を散らして分散を保ったまま重ねる"""
    rg=np.random.default_rng(seed); mu=c.mean((0,1)); d=c-np.stack([gf(c[...,i],flat,mode='reflect') for i in range(c.shape[-1])],-1); P=min(P,c.shape[0],c.shape[1]); w=np.outer(*[np.sin(np.pi*(np.arange(P)+.5)/P)**1.5]*2)[...,None]; A=np.zeros((N,N,c.shape[-1])); B=np.zeros((N,N,1)); st=N/round(N/(P*.42)); k=round(N/st)
    for i in range(k):
        for j in range(k):
            y,x=[int(v*st+rg.uniform(-.2,.2)*P)%N for v in(i,j)]; a,b=rg.integers(0,c.shape[0]-P+1),rg.integers(0,c.shape[1]-P+1); q=d[a:a+P,b:b+P]; 
            if rg.random()<.5: q=q[::-1,::-1].copy(); q[...,-2:]*=-1
            Y=(np.arange(P)+y)%N; X=(np.arange(P)+x)%N; A[np.ix_(Y,X)]+=q*w; B[np.ix_(Y,X)]+=w**2
    return mu+A/np.sqrt(np.maximum(B,1e-4))
def noise(seed,beta,lo=1,ax=(1,1)):
    f=np.fft.fftfreq(N)*N; k=np.hypot(f[:,None]*ax[0],f[None]*ax[1]); k[k<lo]=1e9; r=np.real(np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(N,N)))*k**-beta)); return r/r.std()
def scr(seed,n,L,ang,spread,wd=.7):
    """擦り傷。長さ L(px)、向き ang±spread。継ぎ目をまたいで描く"""
    rg=np.random.default_rng(seed); h=np.zeros((N,N))
    for _ in range(n):
        l=int(L*rg.uniform(.25,1.3)); a=ang+rg.normal(0,spread); cv=rg.normal(0,.0012); t=np.arange(-l/2,l/2,.6); x0,y0=rg.uniform(0,N,2); x=x0+np.cos(a+cv*t)*t; y=y0+np.sin(a+cv*t)*t; amp=rg.uniform(.15,1)**1.5*np.clip(1.15-np.abs(t)/(l/2),0,1); np.maximum.at(h,(y.astype(int)%N,x.astype(int)%N),amp)
    return gf(h,wd*.55,mode='wrap')*1.6
def nr(h,k): return -(np.roll(h,-1,1)-np.roll(h,1,1))*k,(np.roll(h,-1,0)-np.roll(h,1,0))*k*-1
def save(n,c,x,y,r):
    c=c/c.mean((0,1))*.42; Image.fromarray((np.clip(c,0,1)**(1/2.2)*255+.5).astype(np.uint8)).save(f'{OUT}/{n}_d.webp',quality=90,method=6); Image.fromarray((np.clip(np.stack([x*.5+.5,y*.5+.5,r],-1),0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/{n}_n.webp',quality=92,method=6); print(n,'粗さ平均',round(float(r.mean()),3))
hp=lambda a,s:a-gf(a,s,mode='wrap')
def steel():
    a=bomb(crop('sledgehammer_01',(1050,330,1360,540)),170,3); b=bomb(crop('cross_pein_hammer',(1040,1140,1150,1320)),104,5); g=scr(1,1500,150,np.pi/2,.035,.55); s=scr(2,120,120,.7,.8,.8); f=scr(3,70,60,-.5,.5,1.1)
    c=a[...,:3]; c=c.mean(-1,keepdims=True)*.6+c*.4; c=c*(1-.16*s[...,None]*0+.10*f[...,None]); ro=.30+.30*(a[...,3]-a[...,3].mean())+.22*(b[...,3]-b[...,3].mean())+.012*noise(4,1.6)-.04*g+.10*s; pit=np.clip(noise(9,.7,lo=26)-2.35,0,1)*np.clip(noise(19,1.7)+.2,0,1); h=-g*.35-s*.9-f*.8-pit*2.4+gf(noise(8,1.5,lo=3),1)*.03; x,y=nr(h,.28); c=c.mean((0,1))+(c-c.mean((0,1)))*.55; save('steel',c*(1-.6*pit[...,None]),x,y,ro+pit*.3)
def iron():
    a=bomb(crop('cross_pein_hammer',(1035,1130,1155,1325)),116,7); b=bomb(crop('cross_pein_hammer',(1080,340,1290,445)),100,8); sl=bomb(crop('sledgehammer_01',(1050,330,1360,540)),170,13)
    dent=gf(noise(21,1.35,lo=5),2.2,mode='wrap'); s=scr(12,150,60,.4,1.2,.9); c=a[...,:3]*.55+b[...,:3]*.45; c=np.maximum(c,.01); ro=.50+.75*(a[...,3]-a[...,3].mean())+.45*(b[...,3]-b[...,3].mean()); h=dent*.95+hp(b[...,:3].mean(-1),3)*9-s*.7+hp(sl[...,3],4)*1.2; x,y=nr(h,.26); save('iron',c,x,y,ro)
def brass():
    a=bomb(crop('brass_pot_01',(220,1210,1500,1470)),220,9); s=scr(31,260,80,.1,1.0,.7); h=hp(a[...,:3].mean(-1),6)*4-s*.8+gf(noise(33,1.5,lo=4),2,mode='wrap')*.35; x,y=nr(h,.24); save('brass',a[...,:3],x+(a[...,4]-a[...,4].mean())*1.5,y+(a[...,5]-a[...,5].mean())*1.5,.34+1.6*(a[...,3]-a[...,3].mean())+.05*noise(35,1.5)+.12*s-.5*(a[...,:3].mean(-1)-a[...,:3].mean()))
def tile(n,src,size,mean_r=None,k=1.,res='1k',sat=1.):
    c=np.concatenate([photo(src,'d',res)**2.2,photo(src,'r',res)[...,:1],photo(src,'n',res)[...,:2]],-1); q=c[:size,:size] if size<c.shape[0] else c
    if size<c.shape[0]: a=bomb(q if size>400 else c,260,17,90)
    else: a=np.stack([np.asarray(Image.fromarray(q[...,i].astype(np.float32)).resize((N,N),Image.LANCZOS)) for i in range(q.shape[-1])],-1)
    r=a[...,3]; r=r if mean_r is None else mean_r+(r-r.mean()); col=np.maximum(a[...,:3],.002); l=col.mean(-1,keepdims=True); col=l+(col-l)*sat; return col,(a[...,4]-a[...,4].mean())*2*k,(a[...,5]-a[...,5].mean())*2*k,r
def leather(): c,x,y,r=tile('leather','brown_leather',410,.52,1.5); a=bomb(crop('fabric_leather_01',(420,40,1000,980),'1k'),300,23,120); c2=np.maximum(a[...,:3],.01); x2,y2=[(a[...,i]-a[...,i].mean())*2 for i in(4,5)]; r2=a[...,3]; cr=np.exp(-(np.abs(noise(41,1.45,lo=5,ax=(1,.35)))/.035))*np.clip(noise(43,1.5),0,1); a,b=nr(-cr*1.4,.3); c=c.mean(-1,keepdims=True)*.5+c*.5; save('leather',c*(c2/c2.mean((0,1)))**.8*(1-.45*np.clip(cr,0,1)[...,None]),x+x2*.6+a,y+y2*.6+b,r+(r2-.5)*.5+cr*.15)
def wood():
    c,x,y,r=tile('w','fine_grained_wood',1024,.60,1.3); c2,x2,y2,r2=tile('w2','rough_wood',640,.6,.6); save('wood',c**.8*(c2/c2.mean((0,1)))**.55,x+x2,y+y2,.56+(r-.6)*.6+(r2-.6)*.4)
def cloth(): c,x,y,r=tile('c','hessian_380',1024,.9,1.); save('cloth',c,x,y,r)
def rope():
    """撚り縄：繊維は縄の筋に沿う。撚り目は形の側で作るので、ここは毛羽と繊維だけ"""
    f=noise(51,.9,lo=8,ax=(.10,1.)); g=noise(52,.6,lo=20,ax=(.16,1.)); f,g=f.T,g.T; d=np.clip(noise(53,1.6),-2,2); c=np.stack([np.clip(.34+.07*f+.05*g+.04*d,.03,1)*k for k in(1,.80,.55)],-1); x,y=nr(f*.7+g*.5,.22); save('rope',c,x,y,.86+.03*f)
def other(n,src,mr):
    T=H+'/../game/assets/tex/'; a=np.asarray(Image.open(T+src+'_c.webp').convert('RGB').resize((N,N),Image.LANCZOS)).astype(np.float32)/255; b=np.asarray(Image.open(T+src+'_n.webp').convert('RGB').resize((N,N),Image.LANCZOS)).astype(np.float32)/255; r=b[...,2]; save(n,np.maximum(a**2.2,.002),(b[...,0]-.5)*2,(b[...,1]-.5)*2,r if mr is None else mr+(r-r.mean()))
J=dict(steel=steel,iron=iron,brass=brass,leather=leather,wood=wood,cloth=cloth,rope=rope,bone=lambda:other('bone','bone',.5),salt=lambda:other('salt','salt',.55),basalt=lambda:other('basalt','basalt',.42),ice=lambda:other('ice','ice',.2),stone=lambda:other('stone','rock',None))
def cells(seed,n):
    """継ぎ目の無い細胞模様。一番近い点と二番目までの距離"""
    from scipy.spatial import cKDTree
    p=np.random.default_rng(seed).uniform(0,N,(n,2)); q=np.concatenate([p+[i*N,j*N] for i in(-1,0,1) for j in(-1,0,1)]); g=np.stack(np.meshgrid(np.arange(N),np.arange(N),indexing='ij'),-1).reshape(-1,2); d,i=cKDTree(q).query(g,2); return d[:,0].reshape(N,N),d[:,1].reshape(N,N),(i[:,0]%n).reshape(N,N)
def coral():
    """珊瑚：直径2〜3mmの個体の口が並び、口の中に隔壁が放射する"""
    a,b,i=cells(61,1700); w=b-a; cup=np.clip(1-a/5.2,0,1); rim=np.exp(-((a-5.0)/1.3)**2); h=rim*1.2-cup**1.3*2.6+gf(noise(62,1.3,lo=4),1)*.25; x,y=nr(gf(h,.7,mode='wrap'),.42); t=np.random.default_rng(5).uniform(.8,1.15,1700)[i]; g=noise(63,1.6); c=np.stack([(.55+.06*g)*t]*3,-1)*np.stack([1-.62*cup+.25*rim]*3,-1); save('coral',np.maximum(c,.01),x,y,.74+.12*cup)
def salt():
    """塩：立方の結晶が噛み合った粒と、風で溶けた滑らかな面が混ざる"""
    a,b,i=cells(71,900); r=np.random.default_rng(6); gx,gy=r.uniform(-.55,.55,(2,900)); m=np.clip(.5+.9*noise(72,1.5,lo=2),0,1); w=np.clip((b-a)/2.2,0,1); q=1+.10*noise(73,1.2,lo=3); c=np.stack([q*(.55+.45*w*m+.45*(1-m))]*3,-1)*np.array([1,.985,.96]); e=nr(gf(w*m,.6,mode='wrap'),.5); save('salt',np.maximum(c,.02),gx[i]*m*.55+e[0]*.6,gy[i]*m*.55+e[1]*.6,.62-.38*m*w+.05*noise(74,1.))
J['salt']=salt
J['coral']=coral
if __name__=='__main__':
    for k in sys.argv[1:] or J: J[k]()
