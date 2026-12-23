"""Poly Haven（CC0）の実写素材を、この世界の色に揃えて書き出す。bake_tex.py の後に実行する。"""
import json, os, io, sys, urllib.request
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../game/assets/tex'); CA=os.environ.get('CHOSO_PHOTO','/tmp/choso_photo'); os.makedirs(CA,exist_ok=True)
def G(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch'}),timeout=60).read()
def load(n):
    f=json.loads(G('https://api.polyhaven.com/files/'+n)); low={k.lower():k for k in f}; r={}
    for m,ks in dict(d=('diffuse','diff','col','col_01','col_1','coll1'),n=('nor_gl',),r=('rough',),a=('ao',)).items():
        k=next((low[x] for x in ks if x in low),None)
        if k is None: continue
        p=f'{CA}/{n}_{m}.jpg'
        if not os.path.exists(p): open(p,'wb').write(G(f[k]['1k']['jpg']['url']))
        r[m]=np.asarray(Image.open(p).convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(np.float32)/255
    return r
def out(n,c,nx,ny,ro):
    Image.fromarray((np.clip(c,0,1)**(1/2.2)*255+.5).astype(np.uint8)).save(f'{OUT}/{n}_c.webp',quality=84,method=6); Image.fromarray((np.clip(np.stack([nx,ny,ro],-1),0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/{n}_n.webp',quality=84,method=6)
def grade(o,src,mean,sat,tint=(1,1,1),con=1.):
    m=load(src); c=m['d']**2.2; 
    if 'a' in m: c=c*(m['a'][...,:1]**.8)
    l=c@np.array([.3,.6,.1]); c=l[...,None]+(c-l[...,None])*sat; c=c*np.array(tint); av=c.mean(); c=av*(np.maximum(c,1e-5)/av)**con; c*=mean/c.mean(); out(o,c,m['n'][...,0],m['n'][...,1],m['r'][...,0]); return o,src
def masonry():
    m=load('rock_boulder_dry'); b=np.asarray(Image.open(f'{OUT}/masonry_c.webp').convert('RGB')).astype(np.float32)/255; n=np.asarray(Image.open(f'{OUT}/masonry_n.webp').convert('RGB')).astype(np.float32)/255
    c=b**2.2; q=m['d']**2.2; l=q@np.array([.3,.6,.1]); q=l[...,None]+(q-l[...,None])*.6; q/=q.mean((0,1)); out('masonry',c*np.clip(q,.15,2.4)**.85,n[...,0]+(m['n'][...,0]-.5)*.8,n[...,1]+(m['n'][...,1]-.5)*.8,.5*n[...,2]+.5*m['r'][...,0]); return 'masonry','rock_boulder_dry'
J=[('mud','brown_mud_03',.105,.8,(1.03,1,.94),1.),('turf','grass_path_3',.072,.95,(1,1.02,.86),1.1),('rock','rock_face_03',.135,.38,(.98,1,1.02),1.15),('cobble','cobblestone_floor_04',.125,.55,(1,1,.97),1.05),('bark','bark_willow',.07,.6,(1,1,1),1.),('iron','rusty_metal_04',.085,.75,(1,1,1),1.)]
# ───── 造形班の追加分（kit 用と各地方の地面）。python bake_photo.py kit で新しい分だけ、名前を渡せばその素材だけを焼く ─────
KJ=[('slate','roof_slates_02',.075,.35,(.94,.99,1.06),1.1),('snow','snow_02',.56,.5,(.97,1,1.05),.8),('basalt','rock_face_04',.045,.3,(1,1,1.03),1.05),('salt','coral_ground_02',.46,.16,(1.0,.99,.98),.55),('blacksand','gravelly_sand',.040,.2,(1,1,1.04),1.25),('peat','forest_leaves_03',.052,.7,(1.06,.97,.84),1.05),('cloth','hessian_230',.13,.45,(1.04,.98,.9),1.1),('v_rubble','broken_wall',.150,.42,(1.03,1.,.94),1.12),('v_plaster','medieval_wall_01',.330,.30,(1.02,1.,.95),1.05),('v_flag','stone_pathway',.120,.40,(1.0,1.,.97),1.1)]
def tnoise(seed,beta,n=1024,lo=1,ax=(1,1)):
    """継ぎ目の無い雑音 -1..1。beta は粗さ、ax で縦横に引き伸ばす"""
    f=np.fft.fftfreq(n)*n; k=np.hypot(f[:,None]*ax[0],f[None]*ax[1]); k[k<lo]=1e9; r=np.real(np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(n,n)))*k**-beta)); return r/np.abs(r).max()
def nrm(h,k): return .5-(np.roll(h,-1,1)-np.roll(h,1,1))*k,.5+(np.roll(h,-1,0)-np.roll(h,1,0))*k
def ice():
    """深い青の中に白い割れ筋と気泡の曇り、上に薄い霜（写真の雪原を混ぜる）"""
    m=load('snow_field_aerial'); q=(m['d']**2.2).mean(-1); q/=q.mean(); veins=0
    for s,w,a in((3,.016,1.),(5,.010,.85),(9,.007,.7),(23,.005,.6)): veins=np.maximum(veins,a*np.exp(-(np.abs(tnoise(s,1.6,lo=2))/w))*np.clip(.6+tnoise(s+40,1.8,lo=2)*3,0,1))
    cl=np.clip(.45+1.1*tnoise(21,1.6),0,1)**1.5; fr=np.clip((q-.9)*.9+.8*tnoise(8,1.7),0,1); c=np.array([.040,.115,.150])*(1-cl[...,None])+np.array([.19,.34,.38])*cl[...,None]; c=c+(np.array([.50,.60,.64])-c)*np.clip(veins*1.15+fr*.45,0,1)[...,None]
    x,y=nrm(tnoise(33,1.7)*2.2+veins*.10,2.2); out('ice',c,x+(m['n'][...,0]-.5)*.5*fr,y+(m['n'][...,1]-.5)*.5*fr,.10+.62*np.clip(fr+veins*.4,0,1)); return 'ice','procedural+snow_field_aerial'
def bone():
    """骨：縦に走る細かな割れ、海綿の孔、黄ばみ"""
    m=load('white_plaster_rough_01'); q=(m['d']**2.2).mean(-1); q/=q.mean(); cr=np.exp(-(np.abs(tnoise(4,1.5,lo=4,ax=(.12,1)))/.022))*np.clip(.55+2*tnoise(14,1.5),0,1); po=np.clip((tnoise(6,.55,lo=30)-.28)*4,0,1); st=.5+.5*tnoise(17,1.7); c=(np.array([.44,.39,.30])*(1-st[...,None])+np.array([.30,.235,.155])*st[...,None])*np.clip(q,.4,1.6)[...,None]*(1-.72*np.clip(cr+po,0,1))[...,None]
    x,y=nrm(-cr*.9-po*.6+tnoise(5,1.2)*.7,1.3); out('bone',c,x+(m['n'][...,0]-.5)*.7,y+(m['n'][...,1]-.5)*.7,.62+.25*cr+.12*st); return 'bone','procedural+white_plaster_rough_01'
def thatch():
    """葦葺き：棟の帯を切り落とし、上下を重ねて継ぎ目を消す"""
    m=load('reed_roof_04'); w=np.clip(np.linspace(0,1,150),0,1)[:,None,None]
    def cut(a): a=a[120:]; b=a[:-150].copy(); b[:150]=a[:150]*w+a[-150:]*(1-w); return np.asarray(Image.fromarray((np.clip(b,0,1)*255).astype(np.uint8)).resize((1024,1024),Image.LANCZOS)).astype(np.float32)/255
    d,n,r=cut(m['d']),cut(m['n']),cut(m['r']); c=d**2.2; l=c@np.array([.3,.6,.1]); c=(l[...,None]+(c-l[...,None])*.6)*np.array([1.03,1,.92]); c=c.mean()*(c/c.mean())**1.15; c*=.105/c.mean(); out('thatch',c,n[...,0],n[...,1],r[...,0]); return 'thatch','reed_roof_04'
def smp(a,x,y):
    """継ぎ目の無い画像 a を画素座標で滑らかに読む"""
    n=a.shape[0]; x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); u=(x-x0)[...,None]; v=(y-y0)[...,None]; g=lambda i,j: a[(y0+j)%n,(x0+i)%n]; return (g(0,0)*(1-u)+g(1,0)*u)*(1-v)+(g(0,1)*(1-u)+g(1,1)*u)*v
def masonry2(N=2048,M=2.94):
    """石積み。一辺 2.94m（triMat の .34 で実寸）。石ごとに実写の石肌を切り出し、段の高さ・幅・出入り・傾き・角の欠けを変え、目地を彫る。
    高さの場を先に作り、法線・陰・汚れをすべてその形から求める"""
    r=np.random.default_rng(12); px=N/M; src=[load(k) for k in('rock_boulder_dry','medieval_blocks_03','sandstone_cracks','rock_boulder_dry')]; F=[]
    for m in src: c=m['d']**2.2; l=c@np.array([.3,.6,.1]); c=l[...,None]+(c-l[...,None])*.45; F.append((c/c.mean((0,1)),m['n'],m['r'][...,0]))
    hs=np.array([.36,.27,.44,.31,.24,.40,.33,.25,.34]); hs*=M/hs.sum(); ys=np.r_[0,np.cumsum(hs)]; Y,X=np.mgrid[0:N,0:N].astype(np.float32); Xm=X/px; Ym=Y/px; wx=.013*tnoise(3,1.6,N,6)*2+.006*tnoise(5,1.2,N,30); wy=.013*tnoise(4,1.6,N,6)*2+.006*tnoise(6,1.2,N,30); wear=tnoise(9,1.5,N,3); chip=tnoise(10,1.35,N,14); H=np.full((N,N),-.030,np.float32); col=np.zeros((N,N,3),np.float32); ro=np.full((N,N),.93,np.float32); nx=np.zeros((N,N),np.float32); ny=np.zeros((N,N),np.float32); st=np.zeros((N,N),bool)
    for k,h in enumerate(hs):
        w=[]; 
        while sum(w)<M-.3: w.append(np.clip(r.normal(h*1.75,.17),.26,.98))
        w=np.array(w)*M/sum(w); x0=r.uniform(0,M); 
        for q in w:
            cx=x0+q/2; cy=ys[k]+h/2; x0+=q; dx=(Xm-cx+wx+M/2)%M-M/2; dy=(Ym-cy+wy+M/2)%M-M/2; a=np.where((abs(dx)<q/2+.02)&(abs(dy)<h/2+.02)); 
            if not len(a[0]): continue
            dx=dx[a]; dy=dy[a]; R=r.uniform(.012,.045); g=r.uniform(.0045,.0095); ax=np.abs(dx)-(q/2-g-R); ay=np.abs(dy)-(h/2-g-R); d=np.hypot(np.maximum(ax,0),np.maximum(ay,0))+np.minimum(np.maximum(ax,ay),0)-R   # 角の丸い石の輪郭
            c,n,rr=F[r.integers(4)]; sc=r.uniform(.8,1.15)*1024/1.5; o=r.uniform(0,1024,2); f=r.choice([-1,1]); u=f*dx*sc+o[0]; v=dy*sc+o[1]; e=-d; dep=np.clip(e/(.010+.016*np.clip(wear[a]*2+.5,0,1)),0,1); dep=dep*(2-dep)   # 摩耗した角
            ch=np.clip((chip[a]-.10-.9*np.clip(e/.05,0,1))*5,0,1); proud=r.uniform(-.006,.010); t=r.normal(0,.014,2); s=n_=None
            z=proud+t[0]*dx+t[1]*dy+.0; hh=-.030+(z+.030)*dep-ch*.014*dep; mk=e>0; idx=(a[0][mk],a[1][mk]); H[idx]=hh[mk]; tone=np.exp(r.normal(0,.17))*np.array([1+r.normal(0,.03),1,1+r.normal(0,.04)]); cc=smp(c,u,v)*tone; col[idx]=(cc*(1-.0*ch[:,None])*(1+.35*ch[:,None]))[mk]; ro[idx]=smp(rr[...,None],u,v)[:,0][mk]*.35+.56; nn=smp(n,u,v)*2-1; nx[idx]=(nn[:,0]*f)[mk]; ny[idx]=nn[:,1][mk]; st[idx]=True
    mo=load('gravelly_sand'); mc=np.tile(mo['d']**2.2,(2,2,1)); mc=mc.mean()*.6+.4*mc; mc=(mc@np.array([.3,.6,.1]))[...,None]*np.array([1.04,1,.94]); mc=mc/mc.mean(); lost=np.clip(tnoise(15,1.7,N,3)*3+.1,0,1); H=np.where(st,H,-.013-.022*lost+.004*tnoise(16,.9,N,40)); col=np.where(st[...,None],col,mc*(.95-.55*lost[...,None]))
    from scipy.ndimage import gaussian_filter as G
    H=G(H,.8,mode='wrap'); bl=lambda s: G(H,s,mode='wrap'); ao=np.clip(1-np.maximum(bl(5)-H,0)*26,.25,1)*np.clip(1-np.maximum(bl(22)-H,0)*16,.35,1); edge=np.clip((H-bl(4))*70,0,.5)
    run=G(np.maximum(-(H-bl(10)),0),(40,2),mode='wrap'); run=run/run.max(); big=.5+.5*tnoise(18,1.9,N,1); li=np.clip((tnoise(19,1.35,N,8)-.16)*7,0,1)*np.clip(tnoise(20,1.8,N,2)*3+.2,0,1)
    c=col*(ao[...,None]**.8)*(1+edge[...,None]*.7); c*=(1-.62*np.clip(run*2.2,0,1)*np.clip(big*1.6-.3,0,1))[...,None]; c*=(.86+.28*big)[...,None]; c=c+(np.array([1.5,1.5,1.32])-c)*(li*st*.42)[...,None]; c*=.155/c.mean(); c=c*np.array([1.05,1.0,.93])
    k=px*.5; gx=(np.roll(H,-1,1)-np.roll(H,1,1))*k; gy=(np.roll(H,-1,0)-np.roll(H,1,0))*k; vx=-gx*1.0+G(nx,1.2,mode='wrap')*.50; vy=gy*1.0+G(ny,1.2,mode='wrap')*.50; l=np.sqrt(vx*vx+vy*vy+1); half=lambda a: a.reshape(N//2,2,N//2,2,-1).mean((1,3)); out('masonry',half(c),half(.5+.5*vx/l)[...,0],half(.5+.5*vy/l)[...,0],half(np.clip(ro+.1*li-.05*edge,0,1))[...,0]); return 'masonry','rock_boulder_dry+medieval_blocks_03+sandstone_cracks'
def stone():
    """目地の無い切石。窓枠・蛇腹・柱など一つの石から彫ったものに使う。鑿の跡が斜めに残る"""
    m=load('rock_boulder_dry'); q=load('medieval_blocks_03'); c=m['d']**2.2; l=c@np.array([.3,.6,.1]); c=l[...,None]+(c-l[...,None])*.4; c/=c.mean((0,1)); c=c**.8; N=1024; Y,X=np.mgrid[0:N,0:N]/N; w=tnoise(31,1.7)*.05; to=np.sin((X*46+Y*22+w*60)*2*np.pi)*np.clip(.35+tnoise(32,1.7,lo=2)*2,0,1); pit=np.clip((tnoise(33,.8,lo=22)-.27)*5,0,1); big=.5+.5*tnoise(34,1.8); h=to*.10-pit*.55+tnoise(35,1.4)*.5; x,y=nrm(h,1.4); c=c*(1-.35*pit)[...,None]*(.85+.3*big)[...,None]*(1+.05*to)[...,None]; c*=.165/c.mean(); out('stone',c,x+(m['n'][...,0]-.5)*.55,y+(m['n'][...,1]-.5)*.55,np.clip(.62+.3*(m['r'][...,0]-.5)+.12*pit,0,1)); return 'stone','rock_boulder_dry'
T={j[0]:(grade,j) for j in J}|{'masonry':(masonry,())}; KT={j[0]:(grade,j) for j in KJ}|{f.__name__:(f,()) for f in(ice,bone,thatch,stone)}|{'masonry':(masonry2,())}
W=sys.argv[1:]; Q=(T|KT) if not W else {k:v for k,v in (T|KT).items() if k in W or ('kit' in W and k in KT)}
with ThreadPoolExecutor(3) as ex:
    for r in [ex.submit(f,*a) for f,a in Q.values()]: print(*r.result())
