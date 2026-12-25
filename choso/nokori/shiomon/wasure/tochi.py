"""都の忘れ鐘の穴：壁を一周していた回り石段の残り。底の三段目までと、中ほどの一続き（息を継げる棚）と、縁の下の切れ端。 python tochi.py [出す npz]
相対の座標は鐘 (-251,-635) から。y は世界の高さ。穴の深さ・底・縁の形は変えない"""
import sys,os,zlib,math,numpy as np
from scipy.ndimage import gaussian_filter
G='/home/user/project_CLEF/choso/game/assets/world/height.bin'
N=2561;b=np.frombuffer(zlib.decompress(open(G,'rb').read(),-15),np.uint8);n2=N*N;z=b[:n2].astype(np.int64)|(b[n2:2*n2].astype(np.int64)<<8);d=(z>>1)^-(z&1);HC=(np.cumsum(np.cumsum(d.reshape(N,N),0),1)&65535)*640/65535-64
CX,CZ,Y0=-251.,-635.,38.39;X0,Z0,X1,Z1,ST=-25.,-25.,25.,25.,.5;xs=np.arange(X0,X1+.1,ST);zs=np.arange(Z0,Z1+.1,ST);X,Z=np.meshgrid(xs,zs);nz,nx=X.shape
def coarse(x,z):
    u=(np.asarray(x)+CX+2560)/2;v=(np.asarray(z)+CZ+2560)/2;i=u.astype(int);j=v.astype(int);f=u-i;g=v-j;return np.where(f+g<1,HC[j,i]+(HC[j,i+1]-HC[j,i])*f+(HC[j+1,i]-HC[j,i])*g,HC[j+1,i+1]+(HC[j+1,i]-HC[j+1,i+1])*(1-f)+(HC[j,i+1]-HC[j+1,i+1])*(1-g))
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def noise(sc,seed): r=np.random.default_rng(seed).normal(size=(nz,nx));g=gaussian_filter(r,sc/ST,mode='reflect');return g/g.std()
E0=coarse(X,Z);R=np.hypot(X,Z);PH=np.degrees(np.arctan2(Z,X))%360          # 0=東 90=南 180=西 270=北
F0,F1=160.,415.;yf=lambda f:Y0+(np.asarray(f,float)-F0)/(F1-F0)*24.             # 回り石段の高さ（度 → m）。どこでも同じ勾配
SEG=[(161.,190.),(238.,322.),(352.,399.)]                                    # 残っている所
HB=1.15                                                                     # 棚の半分の幅
def rad(f,y):
    """その向きで、壁の面が高さ y になる半径"""
    a=math.radians(f);r=np.arange(9,24,.1);h=coarse(r*math.cos(a),r*math.sin(a));k=np.flatnonzero(h>=y+.9);return float(r[k[0]]) if len(k) else 23.
FI=np.arange(F0,F1+.1,1.);RF=gaussian_filter(np.array([rad(f,float(yf(f))) for f in FI]),4.,mode='nearest')+.35
rc=lambda f:np.interp(f,FI,RF)
def suji(f): a=np.radians(f);r=rc(f);return r*np.cos(a),r*np.sin(a)
H=E0.copy();W=np.zeros((nz,nx));KD=np.zeros((nz,nx),np.uint8);n1=noise(.9,3);n2_=noise(2.2,4)
for a,b_ in SEG:
    for sh in(0,360):
        f=PH+sh;ok=(f>a-8)&(f<b_+8)
        if not ok.any(): continue
        ff=np.clip(f,a,b_);r=rc(ff);ys=yf(ff);e=np.maximum(np.maximum(a-f,f-b_),0)*np.pi/180*r;q=R-r+.10*n1               # e は端からの出（m）
        kake=.45*S(.2,1.1,np.sin(np.radians(ff)*9.+a)+.5*n2_)                                                       # 内の縁は、所々欠けて細い
        inn=(q>-HB+kake)&(q<HB)&(e<=.01)
        up=(q>=HB)&(q<HB+3.2)&(e<2.5)                                                                                    # 棚の上の壁：切り立てて、元の壁へ戻す
        H[inn]=(ys-.16)[inn];W[inn]=1;KD[inn]=5;wv=S(3.2,.0,q-HB)*S(2.5,0,e);y_=np.maximum(E0,ys+.4+(q-HB)*2.6);H[up]=np.maximum(H,E0+(y_-E0)*wv)[up];W[up]=np.maximum(W[up],(wv>.02)[up]);KD[up&(H<ys+2.4+1.5*n2_)&(wv>.02)&(KD==0)]=5;KD[up&(wv>.02)&(KD==0)]=6
        dn=(q<=-HB+kake)&(q>-HB-2.6)&(e<2.5)&~inn;wv=S(2.6,.0,-q-HB)*S(2.5,0,e);y_=np.minimum(np.maximum(E0,ys-1.6-(-q-HB)*3.6),ys-.5);yy=E0+(np.maximum(y_,E0)-E0)*wv;H[dn]=np.where(W>0,np.maximum(H,yy),yy)[dn];W[dn]=np.maximum(W[dn],(wv>.02)[dn]);KD[dn&(H>ys-3.4-1.6*n2_)&(wv>.02)&(KD==0)]=5;KD[dn&(wv>.02)&(KD==0)]=6
def _at(A_,x,z):
    u=np.clip((np.asarray(x,float)-X0)/ST,0,nx-1.001);v=np.clip((np.asarray(z,float)-Z0)/ST,0,nz-1.001);i=u.astype(int);j=v.astype(int);f=u-i;g=v-j;return np.where(f+g<1,A_[j,i]+(A_[j,i+1]-A_[j,i])*f+(A_[j+1,i]-A_[j,i])*g,A_[j+1,i+1]+(A_[j+1,i]-A_[j+1,i+1])*(1-f)+(A_[j,i+1]-A_[j+1,i+1])*(1-g))
at=lambda x,z:_at(H*W+E0*(1-W),x,z)
if __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else 'fine/sake_wasure.npz';np.savez_compressed(out,h=np.where(W>0,H,np.nan).astype('f4'),x0=X0+CX,z0=Z0+CZ,step=ST,w=W.astype('f4'),kind=np.where(W>.05,KD,0).astype('u1'),wet=np.zeros((nz,nx),'u1'))
    for a,b_ in SEG:
        for f in np.arange(a,b_+.1,(b_-a)/5): x,z=suji(f);n=np.array([math.cos(math.radians(f)),math.sin(math.radians(f))]);print(f'{f:5.0f}° r{float(rc(f)):5.1f} 段{float(yf(f)):6.1f}  内から外 '+' '.join(f'{float(at(x+n[0]*q,z+n[1]*q)):5.1f}' for q in(-4,-3,-2,-1,0,1,2,3,4))+'   元 '+' '.join(f'{float(coarse(x+n[0]*q,z+n[1]*q)):5.1f}' for q in(-4,-2,0,2,4)))
