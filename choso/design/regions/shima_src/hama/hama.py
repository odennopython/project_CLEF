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
# 歩く筋（x,z,高さ,幅）
WALK=[(SHIP['x']-fx*10,SHIP['z']-fz*10,1.25,2.6),(SHIP['x'],SHIP['z'],1.35,2.8),(BOWX,BOWZ,1.55,2.6),(5.5,234.4,1.9,2.4),(13,231,2.6,2.2),(17.4,224.6,3.5,2.0),(14.6,217.2,4.4,1.9),(7,214.6,5.4,1.9),(-.6,212.6,6.4,1.8),(-4.6,206.6,7.5,1.8),(-2.6,201.8,8.4,1.9),(1.2,197.4,11.0,3.6),(1.6,190,7.4,3.2),(2.4,183,4.2,2.6),(3,176,1.6,2.6)]
def along(P,dz=.12): P=np.array(P,float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]; u=np.linspace(0,s[-1],max(2,int(s[-1]/dz))); return np.stack([PchipInterpolator(s,P[:,i])(u) for i in range(P.shape[1])],1),u
q,u=along(WALK); d,i=cKDTree(q[:,:2]).query(np.c_[X.ravel(),Z.ravel()]); d=d.reshape(nz,nx); i=i.reshape(nz,nx); fl=q[i,2]; hf=q[i,3]/2; su=u[i]; uc=u[np.argmin(np.hypot(q[:,0]-1.2,q[:,1]-197.4))]; ub=u[np.argmin(np.hypot(q[:,0]-BOWX,q[:,1]-BOWZ))]
# 砂の壁：筋の両側に、高さ4〜6mの砂丘が立つ。稜線の手前で低くなって、消える
g=S(ub-3,ub+5,su)*(1-S(uc-4.6,uc-.8,su)); wallh=(7.2+.7*noise(4,3)+.6*np.sin(su*.35))*g; e=np.clip(d-hf,0,None); up=wallh*(1-np.exp(-(e/1.45)**1.7)); fall=S(6.5,19+3*noise(5,4),e); D=(fl+up)*(1-fall)+E0*fall
m=(1-fall)*S(ub-6,ub-1,su); H=np.where(m>0,np.maximum(E0,D)*m+E0*(1-m),E0); _b=gaussian_filter(H,1.1/ST); _k=S(1.2,3.5,d-hf); H=H*(1-_k)+_b*_k; core=1-S(0,.9,d-hf); H=H*(1-core)+fl*core
_r=S(uc-1,uc+1,su); _k=1-S(3,16,d); _n=E0*(1-_k)+np.minimum(np.maximum(E0,fl-.12*np.clip(d-hf,0,None)),fl+.4)*_k; H=np.where((su>uc-1)&(d<16),H*(1-_r)+_n*_r,H)   # 稜線の先は開ける。左右に何も立てない。頂で前後の形を混ぜる（E0へ落とすと、頂に穴が空く）
_b=gaussian_filter(H,.9/ST); _k=S(.3,2.,d-hf)*S(uc-6,uc-1,su); H=H*(1-_k)+_b*_k; H+=.05*np.sin((X*.8+Z*2.2)+noise(3,8)*.7)*S(1.5,3,H)*(d>hf)   # 風紋
edge=np.minimum(np.minimum(X-X0,X0+SX-X),np.minimum(Z-Z0,Z0+SZ-Z)); w=S(0,5,edge); H=E0*(1-w)+H*w
BELL=(8.2,198.6)
# 地面の種類。番号を付けないと、最初の試作の島の石畳が下から出る。急な面に岩肌（6）以外を付けると、描く側が石積みに変えるので、平らな所と急な所を分ける。
# 砂は13（急な所は、描く側が砂の壁にする）
SAND,WALL=13,13; _op=np.fromfile(ROOT+'/game/assets/terrain.bin',np.uint8)[513*513*2:513*513*3].reshape(513,513)/255.; _op=map_coordinates(_op,[Z+256,X+256],order=1,mode='constant'); _op=gaussian_filter((_op>.03).astype(float),.8/ST)>.05
KIND=np.zeros((nz,nx),'u1'); _s=gaussian_filter(np.hypot(*np.gradient(H,ST)),.5/ST); KIND[_op&(H>.2)]=SAND; KIND[(m>.25)&(d<hf+7.5+1.2*noise(2.,61))]=SAND; KIND[(d<hf+4+noise(2.,63))&(su>ub-3)]=SAND
# 舷側の板：曲がりの上へ渡して、空をふさぐ（道の始まりからの距離, 足もとからの高さ）
STRAKES=[(ub+13,4.6),(ub+24.5,4.4),(ub+31,4.8),(uc-21,4.3),(uc-15.5,4.6)]

# 船体（中が空の殻）：横断面は u（左右）v（上）。屋根は半分落ちている
def hullw(t): return SHIP['W']/2*(1-abs(t)**3.2*(.95 if t<0 else .35))   # t:-1 艫 〜 1 折れた舳先
c_,s_=math.cos(SHIP['a']),math.sin(SHIP['a']); dx,dz=X-SHIP['x'],Z-SHIP['z']; U=dx*c_-dz*s_; T=(dx*s_+dz*c_)/(SHIP['L']/2); HWs=np.vectorize(hullw)(np.clip(T,-1,1)); inhull=(abs(T)<1)&(abs(U)<HWs); shell=inhull&((HWs-abs(U)<.35)|(T<-.96))
SHIPTOP=SHIP['keel']+SHIP['H']; HB=np.where(shell,np.maximum(H,SHIPTOP+U*-.19),H)
def save(): k=2; np.savez_compressed(ROOT+'/design/fine/shima_hama.npz',h=H[::k,::k].astype('f4'),w=w[::k,::k].astype('f4'),kind=KIND[::k,::k],x0=np.float32(CX+X0),z0=np.float32(CZ+Z0),step=np.float32(.5))
at=lambda F_,x,z: float(map_coordinates(F_,[[(z-Z0)/ST],[(x-X0)/ST]],order=1,mode='nearest')[0])
