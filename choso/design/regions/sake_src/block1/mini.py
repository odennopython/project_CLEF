"""下見（重い処理なし）：0.5m の土地＋箱を、光と空気だけ付けて目の高さで描く。 import mini; mini.shot((x,y,z),(tx,ty,tz),'out.jpg')"""
import numpy as np, math, ctypes, os, subprocess, sys
import land as L, boxes as B
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image, ImageDraw, ImageFont
HERE=L.HERE; so='/tmp/claude-0/s/678062605581/scratchpad/outer/mini.so'; subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC','-o',so,HERE+'/mini.c','-lm']); LIB=ctypes.CDLL(so); PF=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); SUN=np.array([.656,.375,-.656]); SUN/=np.linalg.norm(SUN)
def field(H,xs,zs,skip=None,man=None):
    X,Z=np.meshgrid(xs,zs); V=np.stack([X,H,Z],-1).astype('f4'); a,b,c,d=V[:-1,:-1],V[:-1,1:],V[1:,:-1],V[1:,1:]; k=np.ones(a.shape[:2],bool) if skip is None else ~skip[:-1,:-1]; m=None if man is None else man[:-1,:-1][k]
    return np.concatenate([np.stack([a[k],c[k],b[k]],1),np.stack([b[k],c[k],d[k]],1)]),(None if m is None else np.concatenate([m,m]))
def lit(T,col):
    n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; s=np.clip(n@SUN,0,1)[:,None]; sky=(.55+.45*n[:,1:2]); return (col*(s*np.array([1.18,1.02,.80])+sky*np.array([.30,.36,.44]))).astype('f4'),n
def ground_col(T,man):
    y=T[:,:,1].mean(1); n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n=np.abs(n[:,1])/(np.linalg.norm(n,axis=1)+1e-9); r=np.array([[.50,.44,.37]])*(.86+.14*np.sin(y*1.35+.6*np.sin(T[:,0,0]*.05)))[:,None]; g=np.array([[.30,.32,.18]]); c=np.where((n>.80)[:,None],g,r); c=np.where((y<-13)[:,None],np.where((n>.8)[:,None],np.array([[.36,.33,.27]]),r*.72),c)
    if man is not None:
        for k,q in {1:(.40,.36,.29),2:(.40,.38,.35),3:(.38,.36,.33),4:(.42,.35,.26),5:(.38,.31,.24),6:(.17,.20,.20)}.items(): c[man==k]=q
    return c
MC=dict(timber_grey=(.42,.40,.36),timber=(.42,.31,.20),timber_tar=(.15,.12,.10),stone=(.42,.40,.36),masonry=(.38,.36,.33),slate=(.20,.21,.23),thatch=(.38,.31,.19),linen=(.62,.58,.48),burlap=(.44,.36,.25),dyed=(.36,.13,.10),iron=(.16,.14,.13),bronze=(.34,.30,.18),blackcut=(.03,.03,.03),wax=(.95,.62,.25))
def scene():
    w=L.WIDE; e=np.zeros(w.shape,bool); X,Z=np.meshgrid(L.WXS,L.WZS); e=(X>=L.X0)&(X<L.X1)&(Z>=L.Z0)&(Z<L.Z1); A,_=field(w,L.WXS,L.WZS,e); H,M=field(L.h,L.x,L.z,None,L.MAN); W=np.load('/home/user/project_CLEF/choso/build/world.npz')['h'][::4,::4]; g=np.arange(W.shape[0])*8-2560; XX,ZZ=np.meshgrid(g,g); far,_=field(W,g,g,(XX>=L.WXS[0])&(XX<L.WXS[-1])&(ZZ>=L.WZS[0])&(ZZ<L.WZS[-1])); far[:,:,1]-=2
    global CULL; CULL=len(far)+len(A)+len(H)
    T=[far,A,H]; C=[lit(far,ground_col(far,None))[0],lit(A,ground_col(A,None))[0],lit(H,ground_col(H,M))[0]]
    for m in B.MODS:
        for k,tr in m.P.items(): t=np.array([[a,b,c] for a,b,c,_ in tr],'f4'); T.append(t); C.append(lit(t,np.array([MC.get(k,(.4,.36,.3))]))[0])
    return np.ascontiguousarray(np.concatenate(T).reshape(-1,9).astype('f4')),np.ascontiguousarray(np.concatenate(C).astype('f4'))
S_=None
def shot(e,t,out=None,W=960,H=540,fov=60,low=-48.,mist=1.,near=0.,air=1.):
    global S_
    if S_ is None: S_=scene()
    T,C=S_; dx,dy,dz=t[0]-e[0],t[1]-e[1],t[2]-e[2]; yaw=math.atan2(dx,dz); pit=math.atan2(dy,math.hypot(dx,dz)); cam=np.array([*e,yaw,pit,math.radians(fov),near],'f4'); zb=np.zeros((H,W),'f4'); im=np.zeros((H,W,3),'f4'); LIB.tris(PF(T),PF(C),ctypes.c_long(len(T)),ctypes.c_long(CULL),PF(cam),W,H,PF(zb),PF(im))
    tf=math.tan(math.radians(fov)/2); u=((np.arange(W)+.5)/W*2-1)*tf*W/H; v=(1-(np.arange(H)+.5)/H*2)*tf; U,V=np.meshgrid(u,v); ry=V*math.cos(pit)+math.sin(pit); rf=math.cos(pit)-V*math.sin(pit); ln=np.sqrt(U*U+V*V+1); d=np.where(zb>0,1/np.maximum(zb,1e-6),9e3); wy=e[1]+ry*d; sky=zb<=0; el=ry/ln; sun=np.clip(((-U*math.cos(yaw)+rf*math.sin(yaw))*SUN[0]+ry*SUN[1]+(U*math.sin(yaw)+rf*math.cos(yaw))*SUN[2])/ln,0,1); sc=np.stack([.52+.30*np.exp(-6*np.clip(el,0,1)),.60+.20*np.exp(-6*np.clip(el,0,1)),.70+.06*np.exp(-6*np.clip(el,0,1))],-1)+np.array([.30,.20,.08])*(sun**6)[...,None]
    dist=d*ln; f=1-np.exp(-dist*.00075*air); K=9.; dy_=np.where(np.abs(ry)<1e-4,1e-4,ry)*d; dens=lambda y:np.exp(-np.maximum(y+40,-10)/K); lowf=1-np.exp(-mist*.0045*dist*np.clip((dens(np.full(d.shape,e[1]))-dens(wy))*K/np.where(np.abs(dy_)<.5,.5,dy_),0,3)); airc=np.stack([.55+.22*sun,.63+.10*sun,.73-.04*sun],-1)
    im=np.where(sky[...,None],sc,im*(1-f[...,None])+airc*f[...,None]); im=im*(1-lowf[...,None])+(np.array([.66,.68,.70])+np.array([.14,.08,.0])*sun[...,None])*lowf[...,None]*(1)+0; q=Image.fromarray((np.clip(im*1.05,0,1)**.86*255).astype('u1')); D=ImageDraw.Draw(q,'RGBA')
    for x,y,z,r in B.LIGHTS:
        x_,y_,z_=x-e[0],y-e[1],z-e[2]; fz=x_*math.sin(yaw)+z_*math.cos(yaw); rr=-x_*math.cos(yaw)+z_*math.sin(yaw); a=y_*math.cos(pit)-fz*math.sin(pit); c=fz*math.cos(pit)+y_*math.sin(pit)
        if c<.5: continue
        X=(rr/c/(tf*W/H)*.5+.5)*W; Y=(.5-a/c/tf*.5)*H
        if 0<=X<W and 0<=Y<H and zb[int(Y),int(X)]<1/c*1.02+.002: s=max(1.4,min(9,120/c)); [D.ellipse([X-s*k,Y-s*k,X+s*k,Y+s*k],fill=(255,190,90,al)) for k,al in((3,40),(1.7,90),(1,255))]
    if out: q.save(out,quality=88)
    return q,float(sky.mean())
FT=lambda n:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',n)
def sheet(V,out,cols=2,W=960,H=540,**k):
    R=(len(V)+cols-1)//cols; I=Image.new('RGB',(cols*W,R*(H+26)),(16,16,16)); d=ImageDraw.Draw(I)
    for i,(n,e,t,*r) in enumerate(V): q,s=shot(e,t,None,W,H,r[0] if r else 60,**k); I.paste(q,(i%cols*W,i//cols*(H+26))); d.text((i%cols*W+8,i//cols*(H+26)+H+3),f'{i+1}　{n}　空{s*100:.0f}%',fill=(255,255,255),font=FT(18))
    I.save(out,quality=86)
