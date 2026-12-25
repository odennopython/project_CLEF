"""並び立つ灯の鐘の南、60m の崖を降りる折れ道（便15）。凍った滝の脇で折れる三つの棚。 python tochi.py   世界の座標のまま
道は、崖の面がちょうどその高さになる所をなぞる（切り土・盛り土を小さくし、元の崖の形を残す）"""
import sys,os,math,numpy as np
from scipy.ndimage import gaussian_filter,gaussian_filter1d
H0=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H0+'/../saka');import uki_yuka
A='/home/user/project_CLEF/choso/game/assets/';X0,Z0,X1,Z1,ST=-316.,-1828.,-250.,-1756.,.5;xs=np.arange(X0,X1+.1,ST);zs=np.arange(Z0,Z1+.1,ST);X,Z=np.meshgrid(xs,zs);nz,nx=X.shape;E0=np.array(uki_yuka.yuka(A,X.ravel(),Z.ravel())).reshape(X.shape);S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def noise(sc,seed): r=np.random.default_rng(seed).normal(size=(nz,nx));g=gaussian_filter(r,sc/ST,mode='reflect');return g/g.std()
ES=gaussian_filter(E0,2.2/ST)                                                    # 道筋を決める時だけ、ならした面を使う
LEG=[(-1771.,-1802.,262.6,247.4),(-1804.,-1778.,246.6,231.8),(-1776.,-1803.,231.0,216.8),(-1805.,-1779.,216.0,201.8)]   # 南から北、北から南…
def suji():
    P=[]
    for k,(a,b,y0,y1) in enumerate(LEG):
        zz=np.linspace(a,b,int(abs(b-a)/.5)+1);t=np.linspace(0,1,len(zz));y=y0+(y1-y0)*(t-.035*np.sin(t*9.4)*np.sin(t*3.14));x=[]
        for z_,y_ in zip(zz,y):
            j=int(round((z_-Z0)/ST));row=np.maximum.accumulate(ES[j,::-1])[::-1];i=np.flatnonzero(row>=y_)
            x.append(xs[i[-1]] if len(i) else X0+4)
        P.append(np.c_[gaussian_filter1d(np.array(x),5.,mode='nearest'),y,zz])
    return P
PS=suji();TANA=[(PS[0][-1],PS[1][0],2.7),(PS[1][-1],PS[2][0],3.3),(PS[2][-1],PS[3][0],2.7)]
HW=1.35
def tsukuru():
    H=E0.copy();W=np.zeros((nz,nx));K=np.zeros((nz,nx),np.uint8);n1=noise(1.2,51);n2=noise(3.,52);n3=noise(.6,53);BD=np.full((nz,nx),1e9);BY=np.zeros((nz,nx));BW=np.zeros((nz,nx))
    # いちばん近い道の点（上の道と下の道が重なる所は、近い方）
    L=[np.c_[p,np.full(len(p),HW)] for p in PS]+[np.array([[(a[0]*(1-t)+b[0]*t),(a[1]*(1-t)+b[1]*t),(a[2]*(1-t)+b[2]*t)+(-1.2 if a[2]<-1790 else 1.2)*math.sin(t*3.14159),r_] for t in np.linspace(0,1,7)]) for a,b,r_ in TANA]
    for p in L:
        d=np.hypot(X[...,None]-p[:,0],Z[...,None]-p[:,2]);k=d.argmin(-1);D=d.min(-1);w=p[k,3]+.22*n1+.12*n3;q=D-w;m=q<BD;BD[m]=q[m];BY[m]=p[k,1][m];BW[m]=w[m]
    y=BY+.05*n1+.04*n3
    inn=BD<0;H[inn]=y[inn];W[inn]=1;o=np.maximum(BD,0)
    kiri=~inn&(E0>=y)&(o<7);t_=y+.35+o*3.4*(1+.12*n2);H[kiri]=np.minimum(E0,t_)[kiri];W[kiri&(t_<E0)]=1        # 山側：切り立った岩の壁
    mori=~inn&(E0<y)&(o<6);t_=y-.12-np.maximum(o-.35,0)*2.6*(1+.15*n2);H[mori]=np.maximum(E0,t_)[mori];W[mori&(t_>E0)]=1   # 谷側：石を積んで受ける
    K[(W>0)&(o>0)&(E0>=y)]=6;K[(W>0)&(o>0)&(E0<y)]=0
    return H,W,K,inn,o
if __name__=='__main__':
    for p in PS: print('坂 ',p[0].round(1),'→',p[-1].round(1),'x の幅',p[:,0].min().round(1),p[:,0].max().round(1),'いちばん急',np.degrees(np.arctan(np.abs(np.diff(p[:,1])/np.hypot(np.diff(p[:,0]),np.diff(p[:,2])))).max()).round(0))
    H,W,K,inn,o=tsukuru();F=np.where(W>0,H,E0);dg=(F-E0)[W>0];print('変えた升',int((W>0).sum()),'掘り・盛りの深さ',np.percentile(dg,[0,5,50,95,100]).round(1))
    np.savez_compressed('fine/shimo_akari_gake.npz',h=np.where(W>0,H,np.nan).astype('f4'),x0=X0,z0=Z0,step=ST,w=W.astype('f4'),kind=K,wet=np.zeros((nz,nx),'u1'))
    from PIL import Image;gy,gx=np.gradient(F,ST);sh=np.clip(.55+.25*(gx*.7-gy*.4)/np.sqrt(1+gx**2+gy**2)*1.6,0,1);hue=(F-195)/75
    im=np.stack([sh*(.6+.4*hue),sh*(.75),sh*(1-.35*hue)],-1);im[inn]=im[inn]*.5+np.array([.5,.35,.1]);Image.fromarray((np.clip(im,0,1)*255).astype('u1')).resize((nx*7,nz*7)).save('mi.png')
