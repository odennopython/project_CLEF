"""水鏡の戦いの場（oto_naien）の南：対の石段。東の片方は一度も使われず角が立ったまま、西の片方は擦り減って崩れ、瓦礫の斜面になった。 python tochi.py [出す npz]
相対の座標（場の真ん中 -58,194 から。+x 東、+z 南）。z<=12 の場の床には触らない"""
import sys,os,zlib,math,numpy as np
from scipy.ndimage import gaussian_filter
G='/home/user/project_CLEF/choso/game/assets/world/height.bin'
N=2561;b=np.frombuffer(zlib.decompress(open(G,'rb').read(),-15),np.uint8);n2=N*N;z=b[:n2].astype(np.int64)|(b[n2:2*n2].astype(np.int64)<<8);d=(z>>1)^-(z&1);HC=(np.cumsum(np.cumsum(d.reshape(N,N),0),1)&65535)*640/65535-64
CX,CZ,Y0=-58.,194.,209.91;X0,Z0,X1,Z1,ST=-52.,-4.,18.,40.,.5;xs=np.arange(X0,X1+.1,ST);zs=np.arange(Z0,Z1+.1,ST);X,Z=np.meshgrid(xs,zs);nz,nx=X.shape
def coarse(x,z):
    u=(np.asarray(x)+CX+2560)/2;v=(np.asarray(z)+CZ+2560)/2;i=u.astype(int);j=v.astype(int);f=u-i;g=v-j;return np.where(f+g<1,HC[j,i]+(HC[j,i+1]-HC[j,i])*f+(HC[j+1,i]-HC[j,i])*g,HC[j+1,i+1]+(HC[j+1,i]-HC[j+1,i+1])*(1-f)+(HC[j,i+1]-HC[j+1,i+1])*(1-g))
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def noise(sc,seed): r=np.random.default_rng(seed).normal(size=(nz,nx));g=gaussian_filter(r,sc/ST,mode='reflect');return g/g.std()
E0=coarse(X,Z)-Y0;TOP=.78;FUCHI=12.6                   # 縁の線
RI,TR=.335,.60;KATA=RI/TR                                # 石段の一段：高さ・奥行（29度）
XW,XM0,XM1,XE=-20.,-4.7,-3.5,12.2                        # 西の段の外・真ん中の袖・東の段の外
def dan(z): return TOP-KATA*np.maximum(0,z-FUCHI)        # 段の鼻を結ぶ面
# 東：段の面のまま。下の端は折れて、少し沈む
east=dan(Z)-.46
# 西：上の三段だけ残り、その下は抜けて流れた。流れの筋が二本、間に段の塊が残る
t=Z-FUCHI;suji=.9*np.exp(-((X+15.6-.22*t)/2.6)**2)+.8*np.exp(-((X+8.8+.16*t)/2.2)**2);nuke=S(1.6,3.4,t)*(1-.35*S(11,17,t))
west=TOP-.46-(.56+.05*S(4,14,t))*np.maximum(0,t)-nuke*(.05+suji)+nuke*(.18*noise(1.6,2)+.10*noise(.7,3))
hara=1.0*np.exp(-((t-13.5)/3.2)**2)*np.exp(-((X+12.5)/7)**2);west=west+hara          # 溜まった裾の腹
k=S(XM0+.2,XM1-.2,X);F=west*(1-k)+east*k
# 西の外：瓦礫が角を回って流れ落ちる
dx=np.maximum(0,XW-X);dz_=np.maximum(0,FUCHI-Z);dw=np.hypot(dx,dz_);an=noise(3.2,5)*.7+noise(1.2,6)*.22
iz=np.clip(((np.maximum(Z,FUCHI)-Z0)/ST).round().astype(int),0,nz-1);ix=int((XW-X0)/ST);yk=gaussian_filter(F[:,ix],2.)[iz]
fan=yk-.80*dw+.0025*np.minimum(dw,22)**2+S(1,5,dw)*an;F=np.where(X<XW,fan,F)
# 東の外：袖の外は、いまの斜面へ下ろす
dx=np.maximum(0,X-XE);F=np.where(X>XE,dan(Z)-.46-.70*dx,F)
for a_,b_ in((12.7,FUCHI+9.6),(-4.1,FUCHI+8.6)): F=F+1.15*np.exp(-((X-a_)/1.3)**2-((Z-b_-.5)/1.5)**2)      # 袖の壁の折れた先は、落ちた石の山で埋まる
F=np.where((Z<FUCHI)&(X>=XW),np.where(Z>=12,TOP,-99),F)
up=F-E0;m=S(0,.5,up)*((Z>=12)|(X<XW-1.0))              # 盛る所だけ。場の床（z<=12）は触らない
W=np.where((Z>=12)&(X>=XW-2)&(X<=XE),(up>0).astype(float),m);H=np.where(W>0,np.maximum(F,E0),E0)
KD=np.zeros((nz,nx),np.uint8);KD[(W>.3)]=2;KD[(W>.3)&(X>XM0)&(X<XE)]=5;KD[(W>.3)&(Z<FUCHI+1.9)&(X>=XW)]=5;KD[(W>.3)&(X<XW-4)&(noise(2.,9)>.55)]=6
at=lambda x,z,A_=None:_at(H*W+E0*(1-W) if A_ is None else A_,x,z)
def _at(A_,x,z):
    u=np.clip((np.asarray(x,float)-X0)/ST,0,nx-1.001);v=np.clip((np.asarray(z,float)-Z0)/ST,0,nz-1.001);i=u.astype(int);j=v.astype(int);f=u-i;g=v-j;return np.where(f+g<1,A_[j,i]+(A_[j,i+1]-A_[j,i])*f+(A_[j+1,i]-A_[j,i])*g,A_[j+1,i+1]+(A_[j+1,i]-A_[j+1,i+1])*(1-f)+(A_[j,i+1]-A_[j+1,i+1])*(1-g))
if __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else 'fine/oto_minami.npz';np.savez_compressed(out,h=np.where(W>0,H+Y0,np.nan).astype('f4'),x0=X0+CX,z0=Z0+CZ,step=ST,w=W.astype('f4'),kind=KD,wet=np.zeros((nz,nx),'u1'))
    Q=H*W+E0*(1-W);print('盛る広さ',int((W>.05).sum()*ST*ST),'m2 体積',int(((Q-E0)).sum()*ST*ST),'m3');gz,gx=np.gradient(Q,ST);sl=np.degrees(np.arctan(np.hypot(gx,gz)))
    c=(W>.5)&(Z>12.6);print('坂 中央値',np.median(sl[c]).round(1),'95%',np.quantile(sl[c],.95).round(1),'最大',sl[c].max().round(1))
    print('z\\x '+''.join(f'{x:6.0f}' for x in range(-50,19,4)));[print(f'{q:4.0f}'+''.join(f'{float(at(x,q)):6.1f}' for x in range(-50,19,4))) for q in range(-4,41,2)]
