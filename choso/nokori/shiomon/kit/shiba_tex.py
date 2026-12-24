"""茨（柴）の束の質感：一辺1.6m・継ぎ目無し。枝を一本ずつ奥から手前へ描き、色・法線・粗さを、その形から求める。写真は使わない。 python shiba_tex.py <出す dir>"""
import sys,numpy as np;from PIL import Image;from scipy.ndimage import gaussian_filter as G,gaussian_filter1d as G1
N=2048;M=1.6;px=N/M;rng=np.random.default_rng(77)
def tn(seed,beta,lo=1,ax=(1,1),n=N):
    f=np.fft.fftfreq(n)*n;k=np.hypot(f[:,None]*ax[0],f[None]*ax[1]);k[k<lo]=1e9;r=np.real(np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(n,n)))*k**-beta));return r/np.abs(r).max()
# 枝：始まり・向き・長さ・太さ・深さ。先が手前（外）へ出る。脇枝と棘を付ける
T=[]
def eda(x,y,a,L,r,z,g=0,c=None):
    c=rng.uniform(0,1) if c is None else c;T.append((x,y,a,L,r,z,g,c))
    if g<2:
        for _ in range(rng.poisson(L*(5.5 if g==0 else 5))):
            u=rng.uniform(.15,.95);s=rng.choice([-1,1]);eda(x+np.cos(a)*L*u,y+np.sin(a)*L*u,a+s*rng.uniform(.45,1.05),L*rng.uniform(.22,.5)*(1.1-u*.5),r*rng.uniform(.4,.62),z+rng.uniform(-.003,.012),g+1,c)
    if g>0 or r<.004:
        for _ in range(rng.poisson(L*22)): u=rng.uniform(.05,.95);T.append((x+np.cos(a)*L*u,y+np.sin(a)*L*u,a+rng.choice([-1,1])*rng.uniform(.9,1.5),rng.uniform(.012,.03),r*.42,z+.004,3,c))
for lay in range(30):
    z=lay/30*.075-.075;n=int(24+8*(lay<18)-6*(lay>24))
    for _ in range(n): eda(rng.uniform(0,M),rng.uniform(0,M),rng.normal(0,.30)+(np.pi if rng.random()<.5 else 0)+(rng.normal(0,.7) if rng.random()<.16 else 0),rng.uniform(.28,.85),rng.uniform(.0026,.0068)*(1.7 if rng.random()<.16 else 1),z+rng.uniform(0,.004))
print('枝',len(T))
T.sort(key=lambda t:t[5]);H=np.full(N*N,-.10,'f4');Cn=np.zeros(N*N,'f4');U=np.zeros(N*N,'f4');Tp=np.zeros(N*N,'f4');Sd=np.zeros(N*N,'f4')
B=600
for b in range(0,len(T),B):
    I=[];Z=[];C=[];V=[];K=[];S=[]
    for i,(x,y,a,L,r,z,g,c) in enumerate(T[b:b+B]):
        n=max(4,int(L*px*1.3));t=np.linspace(0,1,n);w=np.cumsum(G1(rng.normal(0,1,n),max(2,n/9)));w=(w-w.mean())/max(np.ptp(w),1e-6)*(.10 if g<3 else 0)*L;aa=a+rng.normal(0,.12)*t*(g<3);X=x+np.cos(aa)*t*L-np.sin(a)*w;Y=y+np.sin(aa)*t*L+np.cos(a)*w;tx=np.gradient(X);ty=np.gradient(Y);q=np.hypot(tx,ty)+1e-9;nx,ny=-ty/q,tx/q
        R=r*(1-.72*t) if g<3 else r*(1-t)**.8+.0004;R=R*(1+.12*np.sin(t*n*.21+c*9));m=max(1,int(np.ceil(r*px*1.25)));o=np.linspace(-1,1,2*m+1)[:,None];xx=X+o*R*nx;yy=Y+o*R*ny;h=np.sqrt(np.maximum(0,1-o**2))*R+z+.012*t
        I.append(((np.floor(yy*px).astype(int)%N)*N+np.floor(xx*px).astype(int)%N).ravel());Z.append(h.ravel().astype('f4'));C.append(np.full(h.size,c,'f4'));V.append(np.broadcast_to(o*np.sign(ny+1e-9)[None],h.shape).ravel().astype('f4'));K.append(np.broadcast_to(t,h.shape).ravel().astype('f4'));S.append(np.full(h.size,min(1,r/.006),'f4'))
    I=np.concatenate(I);Z=np.concatenate(Z);C,V,K,S=(np.concatenate(q) for q in(C,V,K,S));o=np.argsort(Z,kind='stable');I,Z,C,V,K,S=(q[o] for q in(I,Z,C,V,K,S));k=Z>H[I];I,Z,C,V,K,S=(q[k] for q in(I,Z,C,V,K,S));H[I]=Z;Cn[I]=C;U[I]=V;Tp[I]=K;Sd[I]=S
H,Cn,U,Tp,Sd=(q.reshape(N,N) for q in(H,Cn,U,Tp,Sd));gap=H<=-.099;print('隙間',gap.mean())
H=np.where(gap,-.10,H);bl=lambda s:G(H,s,mode='wrap');ao=np.clip(1-np.maximum(bl(6)-H,0)*34,.12,1)*np.clip(1-np.maximum(bl(26)-H,0)*20,.12,1);dep=np.clip((H+.085)/.085,0,1.1)
# 色：樹皮（焦げ茶〜灰）→ 塩の殻（枝の上側と、殻の溜まり）。粉でなく、石のように固まった黄み白
br=np.array([.066,.043,.028]);gr=np.array([.168,.140,.108]);wa=(.5+.5*np.sin(Cn*41))[...,None];c=br*(1-wa)+gr*wa;c=c*(.8+.45*tn(5,.7,40)[...,None]);c=c*(1+.5*(Tp[...,None]>.8)*0)
big=tn(3,1.7,1);kobu=tn(9,1.1,24);tw=(.5+.5*np.sin(Cn*137.))*1.5-.95;crust=np.clip((-U*.62+tw+big*.55+kobu*1.5)*1.7,0,1)*np.clip(dep*1.9-.45,0,1);sh=np.array([.55,.49,.395])*(1-.28*(.5+.5*np.sin(Cn*71.))[...,None]*np.array([.6,1.,1.5]))*(.75+.5*tn(12,1.0,30)[...,None]);c=c*(1-crust[...,None])+sh*crust[...,None]
c=c*(.16+.84*ao[...,None])*(.35+.65*np.clip(dep,0,1)[...,None]);c=np.where(gap[...,None],np.array([.010,.008,.006]),c)
H2=H+crust*.0016*(1+kobu*2);H2=G(H2,.7,mode='wrap');k=px*.5*.85;vx=-(np.roll(H2,-1,1)-np.roll(H2,1,1))*k;vy=(np.roll(H2,-1,0)-np.roll(H2,1,0))*k;l=np.sqrt(vx*vx+vy*vy+1);ro=np.clip(.74+.16*crust+.06*tn(15,.8,30)-.10*(1-dep),0,1)
half=lambda a:a.reshape(N//2,2,N//2,2,-1).mean((1,3));enc=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
C8=half(np.clip(c,0,1));print('平均の色（線形）',C8.mean((0,1)).round(3));d=sys.argv[1]
Image.fromarray((np.clip(enc(C8),0,1)*255).round().astype('u1')).save(d+'/v_shiba_c.webp',quality=88,method=6);Image.fromarray((np.clip(np.dstack([half(.5+.5*vx/l),half(.5+.5*vy/l),half(ro)]),0,1)*255).round().astype('u1')).save(d+'/v_shiba_n.webp',quality=90,method=6)
