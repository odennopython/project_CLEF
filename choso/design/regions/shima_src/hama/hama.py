"""目覚めの場所：座礁した巡礼船の腹 → 砂の壁の間 → 砂の稜線。地形（0.5m）と図。L座標。"""
import numpy as np, math, os, sys
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
from PIL import Image,ImageDraw,ImageFont
ROOT=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../../..'); CX,CZ=-1150,1960; OUT=ROOT+'/docs/regions/hama'; os.makedirs(OUT,exist_ok=True)
WH=np.load(ROOT+'/build/world.npz')['h'].astype('f4'); wh=lambda x,z:map_coordinates(WH,[(np.asarray(z)+CZ+2560)/2,(np.asarray(x)+CX+2560)/2],order=1,mode='nearest')
X0,Z0,SX,SZ,ST=-46.,172.,84.,84.,.25; nx,nz=int(SX/ST)+1,int(SZ/ST)+1; xs=X0+np.arange(nx)*ST; zs=Z0+np.arange(nz)*ST; X,Z=np.meshgrid(xs,zs)
def noise(sc,seed): r=np.random.default_rng(seed).normal(size=(nz,nx)); g=gaussian_filter(r,sc/ST,mode='reflect'); return g/g.std()
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
E0=gaussian_filter(wh(X,Z).astype(float),.8/ST); H=E0.copy()
# 船：全長27m・幅7.6m。艫が西南の海、折れた舳先が東の砂へ。左（北）へ11度かしぐ
SHIP=dict(x=-15.5,z=236.5,a=math.atan2(1,-.10),L=27.,W=7.6,H=6.4,keel=.2)   # a は舳先の向き（ほぼ東）
fx,fz=math.sin(SHIP['a']),math.cos(SHIP['a']); BOWX,BOWZ=SHIP['x']+fx*13.5,SHIP['z']+fz*13.5
# 歩く筋（x,z,高さ,幅）。曲がりは半径5m以上（角で壁に引っ掛からない）。広い所＝墓を掘る者のいる窪み（5m）、狭い所＝2.9m
WALK=[(SHIP['x']-fx*10,SHIP['z']-fz*10,1.25,2.6),(SHIP['x'],SHIP['z'],1.35,2.8),(BOWX,BOWZ,1.55,3.0),(5.5,234.2,1.9,3.3),(12.2,231.3,2.6,3.5),(16.1,226.0,3.35,3.9),(16.4,221.2,4.0,3.4),(13.1,216.6,4.6,3.6),(7.4,214.3,5.3,4.9),(2.0,213.4,6.0,4.4),(-2.6,210.8,6.8,3.3),(-4.3,206.4,7.6,2.9),(-2.6,201.8,8.6,3.0),(1.2,197.4,11.0,3.8),(1.6,190,7.4,3.4),(2.4,183,4.2,2.8),(3,176,1.6,2.8)]
def along(P,dz=.12):
    P=np.array(P,float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]; u=np.linspace(0,s[-1],max(2,int(s[-1]/dz))); A=np.stack([PchipInterpolator(s,P[:,i])(u) for i in range(P.shape[1])],1)
    A[:,:2]=gaussian_filter(A[:,:2],(1.5/dz,0),mode='nearest'); u=np.r_[0,np.cumsum(np.hypot(*np.diff(A[:,:2],axis=0).T))]; return A,u
q,u=along(WALK); _w=np.hypot(q[:,0]-12.7,q[:,1]-216.5); q[:,3]*=1-.24*np.exp(-(_w/2.3)**2)      # 窪地の手前だけ細く。筋の位置と長さは変えない（変えると、先の壁の凹凸がずれる）
d,i=cKDTree(q[:,:2]).query(np.c_[X.ravel(),Z.ravel()]); d=d.reshape(nz,nx); i=i.reshape(nz,nx); fl=q[i,2]; hf=q[i,3]/2; su=u[i]; uc=u[np.argmin(np.hypot(q[:,0]-1.2,q[:,1]-197.4))]; ub=u[np.argmin(np.hypot(q[:,0]-BOWX,q[:,1]-BOWZ))]
# 窪地：狭い切り通しから出る、丸い所。墓掘りが一人居る。輪の半径 KR（中心は L 座標）。筋からの距離と、輪からの距離を、角を丸めて一つにする
KC,KR=(2.5+3.,9.1+205.),6.3
_ep,_ec=d-hf,np.hypot(X-KC[0],Z-KC[1])*(1+.030*np.sin(3*np.arctan2(X-KC[0],Z-KC[1])+.8)+.022*np.sin(5*np.arctan2(X-KC[0],Z-KC[1])+2.1))-KR
_h=np.clip(.8-abs(_ep-_ec),0,None)/.8; EK=np.minimum(_ep,_ec)-_h*_h*_h*.8/6; d=EK+hf
TG=np.gradient(q[:,:2],u,axis=0); TG/=np.hypot(*TG.T)[:,None]; NR=np.stack([-TG[:,1],TG[:,0]],1)   # NR：進む向きの右手（側 +1）
RE=np.zeros((2,len(u)))
for _s in(0,1):
    for _k in range(len(u)):
        _n=NR[_k]*(1 if _s else -1); _r=np.arange(0,9.,.05); _v=map_coordinates(EK,[(q[_k,1]+_n[1]*_r-Z0)/ST,(q[_k,0]+_n[0]*_r-X0)/ST],order=1,mode='nearest'); _j=np.nonzero(_v>0)[0]; RE[_s,_k]=_r[_j[0]] if len(_j) else 9.
sd=((X-q[i,0])*NR[i,0]+(Z-q[i,1])*NR[i,1]>0).astype(int)   # 0 左 1 右
# 砂の壁の形。海が砂丘を割った溝なので、下は潮で締まって立ち、途中に崩れ残りの棚、上は乾いて寝る。根もとには落ちた砂の山が溜まる
def n1(sc,seed): r=np.random.default_rng(seed).normal(size=(2,len(u)+400)); g=gaussian_filter(r,(0,sc/.12),mode='wrap')[:,200:-200]; return g/g.std()
HILL=[(12,1,1.5,2.0),(17.5,0,1.9,2.4),(23.5,1,1.2,1.6),(28.5,0,1.6,2.2),(33,1,2.1,2.4),(38.5,0,1.1,1.6),(44,0,1.8,2.2),(48,1,1.4,1.8),(53,0,1.3,1.8),(57,1,1.7,2.0)]   # 崩れた砂の山（折れた口からの距離, 側, 高さ, 半幅）
def shape(k,s):   # 筋の番号と側 → 根もとの山の高さ, 一段目の上, 棚の幅, 二段目の上
    v=u[k]-ub; tt=.42+.10*NA[s,k]
    for a,b,h_,w_ in HILL: tt=np.maximum(tt,np.where(s==b,h_*np.exp(-((v-a)/w_)**2*1.2),0))
    return np.clip(tt,.28,2.2),np.clip(3.5+.75*NB[s,k],2.5,4.8),np.clip(.75+.65*NC_[s,k],.15,1.9),np.clip(7.3+.75*ND[s,k],6.2,8.8)
NA,NB,NC_,ND=n1(1.6,11),n1(3.2,12),n1(3.6,13),n1(5.,14)
def prof(e,k,s):
    tt,b1,bw,b2=shape(k,s); b1=np.maximum(b1,tt+.9); x1=tt/.60; y=np.minimum(e*.60,tt); f=np.clip((e-x1+.45)/.45,0,1); y=y+.30*f*f                      # 山（31度）と、壁ぎわの盛り上がり
    y=y+np.clip((e-x1)*3.0,0,b1-tt-.30); x2=x1+(b1-tt-.30)/3.0; y=y+np.clip((e-x2)*.30,0,bw*.30); x3=x2+bw; y=y+np.clip((e-x3)*2.3,0,b2-b1-bw*.30); x4=x3+(b2-b1-bw*.30)/2.3; return y+np.clip((e-x4)*.42,0,1.1)
g=S(ub-2.5,ub+6,su)*(1-S(uc-5.4,uc-1.0,su)); e=np.clip(d-hf,0,None); up=gaussian_filter(prof(e,i,sd),.22/ST)*g; fall=S(7.5,20+3*noise(5,4),e); D=(fl+up)*(1-fall)+E0*fall
m=(1-fall)*S(ub-6,ub-1,su); H=np.where(m>0,np.maximum(E0,D)*m+E0*(1-m),E0); core=1-S(0,.7,d-hf); H=H*(1-core)+(fl+up)*core
_r=S(uc-1,uc+1,su); _k=1-S(3,16,d); _n=E0*(1-_k)+np.minimum(np.maximum(E0,fl-.12*np.clip(d-hf,0,None)),fl+.4)*_k; H=np.where((su>uc-1)&(d<16),H*(1-_r)+_n*_r,H)   # 稜線の先は開ける。左右に何も立てない。頂で前後の形を混ぜる（E0へ落とすと、頂に穴が空く）
_b=gaussian_filter(H,1.7/ST); _k=S(4.2,6.5,d-hf); H=H*(1-_k)+_b*_k; _b=gaussian_filter(H,.9/ST); _k=S(.3,2.,d-hf)*S(uc-6,uc-1,su); H=H*(1-_k)+_b*_k; H+=.05*np.sin((X*.8+Z*2.2)+noise(3,8)*.7)*S(1.5,3,H)*(d>hf+4)   # 風紋（壁の上の、乾いた砂だけ）
# 足もとの水の筋：砂の壁から染み出した水が、低い方＝船の口へ戻っていく。浅い溝と、窪みに溜まり
off=((X-q[i,0])*NR[i,0]+(Z-q[i,1])*NR[i,1]); MEA=(hf-.75)*.72*np.sin(su*.42+1.1*np.sin(su*.17)); rl_=np.abs(off-MEA); RUN=S(ub-1,ub+1.5,su)*(1-S(ub+47,ub+53,su)); POOL=[(5.5,1.05),(19.5,1.2),(34,1.15),(43.5,.9)]
pl=np.zeros_like(H)
for a,r_ in POOL: k=int(np.argmin(abs(u-ub-a))); c=q[k,:2]+NR[k]*((q[k,3]/2-.75)*.72*np.sin(u[k]*.42+1.1*np.sin(u[k]*.17))); pl=np.maximum(pl,np.exp(-(((X-c[0])**2+(Z-c[1])**2)/r_**2)**1.5))
H-=RUN*(.07*np.exp(-(rl_/.42)**2)*(d<hf+.6)+.10*pl*(d<hf+1)); WET=np.clip(RUN*(d<hf+.8)*(150*np.exp(-(rl_/.55)**2)+230*S(.30,.55,pl)),0,235)
edge=np.minimum(np.minimum(X-X0,X0+SX-X),np.minimum(Z-Z0,Z0+SZ-Z)); w=S(0,5,edge); H=E0*(1-w)+H*w
BELL=(8.2,198.6)
# 地面の種類。番号を付けないと、最初の試作の島の石畳が下から出る。急な面に岩肌（6）以外を付けると、描く側が石積みに変えるので、平らな所と急な所を分ける。
# 砂は13（急な所は、描く側が砂の壁にする）
SAND,WALL=13,13; _op=np.fromfile(ROOT+'/game/assets/terrain.bin',np.uint8)[513*513*2:513*513*3].reshape(513,513)/255.; _op=map_coordinates(_op,[Z+256,X+256],order=1,mode='constant'); _op=gaussian_filter((_op>.03).astype(float),.8/ST)>.05
KIND=np.zeros((nz,nx),'u1'); _s=gaussian_filter(np.hypot(*np.gradient(H,ST)),.5/ST); KIND[_op&(H>.2)]=SAND; KIND[(m>.25)&(d<hf+7.5+1.2*noise(2.,61))]=SAND; KIND[(d<hf+4+noise(2.,63))&(su>ub-3)]=SAND
# 舷側の板：曲がりの上へ渡して、空をふさぐ（道の始まりからの距離, 足もとからの高さ）
STRAKES=[(ub+11.5,5.0),(ub+22.5,4.7),(ub+29,5.0),(uc-21.5,4.9),(uc-13.5,4.8)]
NASHI={1,2,3,4}   # 舷側の板のうち、曲がり角と窪地と西の口の上の物。通路を広げて、片端が壁に届かなくなったので渡さない（番号は変えない。mura/boxes.py が見る）

# 船体（中が空の殻）：横断面は u（左右）v（上）。屋根は半分落ちている
def hullw(t): return SHIP['W']/2*(1-abs(t)**3.2*(.95 if t<0 else .35))   # t:-1 艫 〜 1 折れた舳先
c_,s_=math.cos(SHIP['a']),math.sin(SHIP['a']); dx,dz=X-SHIP['x'],Z-SHIP['z']; U=dx*c_-dz*s_; T=(dx*s_+dz*c_)/(SHIP['L']/2); HWs=np.vectorize(hullw)(np.clip(T,-1,1)); inhull=(abs(T)<1)&(abs(U)<HWs); shell=inhull&((HWs-abs(U)<.35)|(T<-.96))
KIND[inhull|((d<hf+1.2)&(su<ub+2))]=SAND   # 船の床：塩の割れ板を出さない
SHIPTOP=SHIP['keel']+SHIP['H']; HB=np.where(shell,np.maximum(H,SHIPTOP+U*-.19),H)
def save(): k=2; np.savez_compressed(ROOT+'/design/fine/shima_hama.npz',h=H[::k,::k].astype('f4'),w=w[::k,::k].astype('f4'),kind=KIND[::k,::k],wet=WET[::k,::k].astype('u1'),x0=np.float32(CX+X0),z0=np.float32(CZ+Z0),step=np.float32(.5))
at=lambda F_,x,z: float(map_coordinates(F_,[[(z-Z0)/ST],[(x-X0)/ST]],order=1,mode='nearest')[0])
