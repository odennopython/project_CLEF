"""逆さ送り場の釣り籠の、上の乗り場。引き潮で籠の止まる高さ（10.0）に、籠の下の受けの穴と、石を敷いた縁を彫る。 python tochi.py
前は、籠の止まる所が自然の斜面（10.1〜13.5m）で、籠の床が岩に埋まり、人が見えている床から 12〜34cm 浮いて立っていた"""
import sys,os,numpy as np
H0=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H0+'/../saka');import uki_yuka
A='/home/user/project_CLEF/choso/game/assets/';CX,CZ=332.,-594.5;X0,Z0,X1,Z1=322.,-604.,344.,-582.;xs=np.arange(X0,X1+.1,.5);zs=np.arange(Z0,Z1+.1,.5);X,Z=np.meshgrid(xs,zs);E=np.array(uki_yuka.yuka(A,X.ravel(),Z.ravel())).reshape(X.shape)
H=E.copy();W=np.zeros(X.shape);K=np.zeros(X.shape,np.uint8);x,z=X-CX,Z-CZ
D=2.6                                                       # 籠の床の半分
yuka=(x>=-5.6)&(x<=3.4)&(z>=-3.1)&(z<=4.4)                    # 石を敷いた乗り場（西の平場へ続く）
ana=(abs(x)<=D+.1)&(abs(z)<=D+.1)                            # 籠の受け
H[yuka]=10.;K[yuka]=10;W[yuka]=1
H[ana]=9.6;K[ana]=5
# 東と南の切り土：石を積んで止める。上の縁は、元の斜面より 25cm 高い笠
ox=np.maximum(np.maximum(x-3.4,-5.6-x),0);oz=np.maximum(np.maximum(z-4.4,-3.1-z),0);o=np.hypot(ox,oz);kabe=~yuka&(o<=1.05)&(E>10.35)
H[kabe]=E[kabe]+np.where(o[kabe]<=.75,.25,.05);K[kabe]=5;W[kabe]=1
soto=~yuka&~kabe&(o<=1.05)&(z>-3.2);W[soto]=.6;H[soto]=np.where(abs(E-10)<.4,10.,E)[soto]
# 北：崖の口。床の下に、石積みの受けを立てる（籠はここから下りる）
kita=~yuka&(z<-3.1)&(z>=-4.2)&(x>=-4.)&(x<=3.4);H[kita]=np.minimum(E,9.0)[kita];K[kita]=5;W[kita]=1
kd=~yuka&~kita&(z<-3.1)&(z>=-4.2)&(x>3.4)&(x<=4.5);W[kd]=1;K[kd]=6;H[kd]=E[kd]
np.savez_compressed(H0+'/fine/sake_tei_noriba.npz',h=np.where(W>0,H,np.nan).astype('f4'),x0=X0,z0=Z0,step=.5,w=W.astype('f4'),kind=K,wet=np.zeros(X.shape,'u1'))
F=np.where(W>0,H*W+E*(1-W),E)
for j in range(8,38,1): print(f'{z[j,0]:5.1f} '+' '.join(f'{v:5.1f}'+('*' if w>0 else ' ') for v,w in zip(F[j,8:36],W[j,8:36])))
