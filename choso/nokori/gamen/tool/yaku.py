# 画面の部品の小さな絵を焼く（自作。外の素材なし）。en＝塩の縁と潮溜まり、sen＝塩の線（横に繰り返せる）、hoshi＝塩の結晶の目印は SVG
import numpy as np, sys
from PIL import Image
out=sys.argv[1]; R=np.random.default_rng(7)
def nz(n,ks,seed):   # 輪になる一次元の雑音
    r=np.random.default_rng(seed); x=np.arange(n)/n*2*np.pi; y=np.zeros(n)
    for k in ks:
        for j in range(k,int(k*1.8)+1): y+=r.normal()*np.sin(x*j+r.uniform(0,6.28))/np.sqrt(j)*np.sqrt(k)/np.sqrt(k)
    return (y-y.mean())/y.std()
def save(name,rgb,a,q=86):
    im=Image.fromarray(np.dstack([np.clip(rgb,0,255),np.clip(a,0,1)*255]).astype('uint8'),'RGBA'); im.save(f'{out}/{name}.webp',quality=q,alpha_quality=90,method=6); return im
SS=3
def ring(N,rad,seed,thick=1.0,pool=1.0):
    M=N*SS; y,x=np.mgrid[0:M,0:M]; c=(M-1)/2; dx,dy=x-c,y-c; r=np.hypot(dx,dy)/SS; th=(np.arctan2(dy,dx)/(2*np.pi))%1; T=4096; i=(th*T).astype(int)%T
    wob=nz(T,[3,7],seed)*.8+nz(T,[23,61],seed+1)*.35           # 輪は真円でない
    w=np.clip(1.5+nz(T,[2,5],seed+2)*.9+nz(T,[40,90],seed+3)*.8,.35,6)*thick # 乾いた所は太く、濡れた所は消えかける
    lit=.62+.38*np.cos((np.arange(T)/T-.62)*2*np.pi)              # 左上から光
    ed=np.clip(.78+nz(T,[4,9],seed+4)*.26,.18,1.0)
    d=r-(rad+wob[i]); W=w[i]; core=np.clip((W*.5-np.abs(d+W*.15))+.5,0,1)
    # 結晶：縁の外と内にこぼれた粒
    g=np.zeros((M,M)); rr=np.random.default_rng(seed+9)
    for _ in range(150):
        t=rr.uniform(0,1); k=int(t*T); 
        if rr.uniform()>.25+.6*np.clip(w[k]/3,0,1): continue
        q=rad+wob[k]+rr.normal()*2.6+rr.choice([-1,1])*w[k]*.5; s=rr.uniform(.45,1.5)*SS; px,py=c+np.cos(t*6.2832)*q*SS,c+np.sin(t*6.2832)*q*SS; an=rr.uniform(0,3.14)
        x0,x1,y0,y1=int(px-8),int(px+9),int(py-8),int(py+9)
        if x0<0 or y0<0 or x1>M or y1>M: continue
        X,Y=x[y0:y1,x0:x1]-px,y[y0:y1,x0:x1]-py; u,v=X*np.cos(an)+Y*np.sin(an),-X*np.sin(an)+Y*np.cos(an)
        g[y0:y1,x0:x1]=np.maximum(g[y0:y1,x0:x1],np.clip(s-np.maximum(np.abs(u),np.abs(v)*1.35)+.5,0,1)*rr.uniform(.45,1))
    a1=np.maximum(core*ed[i]*(.45+.55*lit[i]),g*.85)
    # 潮溜まり：真ん中は薄く、縁へ濃い。縁の外へ少しにじむ（白い画の上でも輪が立つ）
    p=np.where(r<rad,.52+.14*(r/rad)**3,0)+np.where(r>=rad,.66*np.exp(-(np.maximum(r-rad,0)/3.4)**1.3),0); hl=np.exp(-((r-rad*.93)/3.0)**2)*np.clip(-(dx*.6+dy*.8)/np.maximum(np.hypot(dx,dy),1),0,1)*.12
    a0=p*pool; a=a1+a0*(1-a1); col=np.array([240,234,220.]); dk=np.array([9,13,15.]); al=np.maximum(a,1e-4)
    rgb=np.stack([(col[k]*a1+(dk[k]+hl*300)*a0*(1-a1))/al for k in range(3)],2)
    pm=np.dstack([rgb*a[...,None],a[...,None]]); pm=pm.reshape(N,SS,N,SS,4).mean((1,3)); A=pm[...,3]; return pm[...,:3]/np.maximum(A,1e-4)[...,None],A
rgb,a=ring(288,126,3); save('en',rgb,a)
rgb,a=ring(192,82,31,.8); save('en2',rgb,a)
# 塩の線：1024×30、左右がつながる。上の縁は揃い、下へ結晶がこぼれる
N,H=1024,30; M,Q=N*SS,H*SS; y,x=np.mgrid[0:Q,0:M]; n=nz(M,[3,8],5); f=nz(M,[60,140,300],6); w=np.clip(1.5+n*.8+f*.7,.5,6)*SS; mid=11*SS+nz(M,[2,5],8)*.6*SS
d=y-mid[None,:]; a=np.clip(np.minimum(d+w[None,:]*.35,w[None,:]*.65-d)+.5,0,1)*np.clip(.72+nz(M,[5,13],9)*.24,.2,1)[None,:]
rr=np.random.default_rng(12)
for _ in range(420):
    px=rr.uniform(0,M); k=int(px); 
    if rr.uniform()>.2+.7*np.clip(w[k]/SS/3,0,1): continue
    py=mid[k]+w[k]*.5+abs(rr.normal())*2.4*SS; s=rr.uniform(.4,1.5)*SS; an=rr.uniform(0,3.14)
    for ox in (0,-M,M):
        X0,X1=max(0,int(px+ox-7)),min(M,int(px+ox+8)); Y0,Y1=max(0,int(py-7)),min(Q,int(py+8))
        if X0>=X1: continue
        X,Y=x[Y0:Y1,X0:X1]-px-ox,y[Y0:Y1,X0:X1]-py; u,v=X*np.cos(an)+Y*np.sin(an),-X*np.sin(an)+Y*np.cos(an); a[Y0:Y1,X0:X1]=np.maximum(a[Y0:Y1,X0:X1],np.clip(s-np.maximum(abs(u),abs(v)*1.3)+.5,0,1)*rr.uniform(.35,.95))
a=a.reshape(H,SS,N,SS).mean((1,3)); save('sen',np.ones((H,N,3))*np.array([238,231,216]),a)
# 棒の中身：漆のような濃淡（横に流れる筋）。明るさだけ持ち、色は CSS が決める
N,H=1024,27; y,x=np.mgrid[0:H,0:N]; v=y/(H-1); st=np.stack([nz(N,[2,5,11],40+i) for i in range(H)]); 
from numpy.fft import rfft,irfft
for _ in range(3): st=(np.roll(st,1,0)+st*2+np.roll(st,-1,0))/4
st=st/st.std(); l=np.where(v<.16,.30*(1-v/.16),0)-.34*np.clip((v-.35)/.65,0,1)**1.4+st*.045
save('nagare',np.where(l[...,None]>0,np.array([255,246,226.]),np.array([6,4,6.])),np.abs(l))
import os; print({f:os.path.getsize(f'{out}/{f}') for f in os.listdir(out)})
# 墨のにじみ：字の下敷き。横へ引いた濡れた跡。真ん中は平らに濃く、上下は溶け、左右の端は筋になって乾く
N,H=640,160; y,x=np.mgrid[0:H,0:N]; u=x/(N-1); v=(y/(H-1)-.5)*2; r=np.random.default_rng(21)
st=np.stack([nz(256,[1,2,4],300+i)[:1].repeat(1) for i in range(H)])[:,0]; k=np.hanning(9); k/=k.sum(); st=np.convolve(np.r_[st,st[:8]],k,'same')[:H]; st/=st.std()
k2=np.hanning(23); k2/=k2.sum(); st2=np.convolve(np.r_[st[-11:],st,st[:11]],k2,'same')[11:-11]; st2/=st2.std(); ss=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
L=np.clip(.20+.035*st2+.010*st,.10,.27); Rr=np.clip(.20+.035*np.roll(st2,57)+.010*np.roll(st,31),.10,.27); vy=np.abs(v-nz(N,[1,2],77)[None,:]*.03); a=ss((u-.0)/L[:,None])*ss((1-u)/Rr[:,None])*ss((1-vy)/.60)*.615
Image.fromarray(np.dstack([np.full((H,N),8),np.full((H,N),11),np.full((H,N),13),a*255]).astype('uint8'),'RGBA').save(f'{out}/sumi.webp',quality=60,alpha_quality=88,method=6); print('sumi',os.path.getsize(f'{out}/sumi.webp'))
