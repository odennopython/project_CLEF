"""干潟（③）の床。同じ割れ板の平らな面だったのを、砂の州・澪（みお＝潮の引く筋）・泥の溜まり・貝殻の線・踏み跡に分ける。塩の割れ板は、州のあいだの低い所にだけ残す。
高さは元の地形から±0.45m まで（置き物と敵の足もとを壊さない）。L座標、0.5m。  python higata.py [図]"""
import numpy as np,os,sys
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
ROOT=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../../..'); CX,CZ,ST=-1150,1960,.5
X0,Z0,X1,Z1=-70.,78.,104.,188.; nx,nz=int((X1-X0)/ST)+1,int((Z1-Z0)/ST)+1; X,Z=np.meshgrid(X0+np.arange(nx)*ST,Z0+np.arange(nz)*ST)
WH=np.load(ROOT+'/build/world_yama.npz' if os.path.exists(ROOT+'/build/world_yama.npz') else ROOT+'/build/world.npz')['h'].astype(float); E0=map_coordinates(WH,[(Z+CZ+2560)/2,(X+CX+2560)/2],order=1); E=gaussian_filter(E0,1.6/ST)
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def noise(sx,sz,seed,ang=0):   # 向きのある波（sx 長い向き）
    r=np.random.default_rng(seed).normal(size=(nz+160,nx+160)); r=gaussian_filter(r,.6)
    if ang: c,s=np.cos(ang),np.sin(ang); j,i=np.mgrid[:nz+160,:nx+160]; a=(i-nx/2-80)*c+(j-nz/2-80)*s; b=-(i-nx/2-80)*s+(j-nz/2-80)*c; r=map_coordinates(gaussian_filter(np.random.default_rng(seed).normal(size=r.shape),(sz/ST,sx/ST)),[b+nz/2+80,a+nx/2+80],order=1,mode='wrap')
    else: r=gaussian_filter(r,(sz/ST,sx/ST))
    r=r[80:80+nz,80:80+nx]; return (r-r.mean())/r.std()
sl=gaussian_filter(np.hypot(*np.gradient(E,ST)),1/ST); FLAT=S(.42,.22,sl)*S(-.95,-.45,E)*S(1.9,1.45,E)
edge=np.minimum(np.minimum(X-X0,X1-X),np.minimum(Z-Z0,Z1-Z)); FLAT*=S(0,7,edge+1.5*noise(3,3,2))
# 澪：岸の高い所から川へ。枝が集まって太くなる（点, 始めの半幅, 終わりの半幅, 深さ）
MIO=[([(47,171),(34,165),(24,163),(14,157),(4,154),(-5,148),(-13,143)],.35,1.5,.42),([(30,176),(27,169),(24,163)],.25,.5,.2),([(17,170),(15,163),(14,157)],.25,.5,.2),
 ([(31,139),(22,131),(15,133),(7,127),(0,130),(-7,134),(-12,137)],.35,1.3,.40),([(20,118),(18,125),(15,133)],.25,.55,.22),([(33,128),(27,130),(22,131)],.2,.4,.18),
 ([(16,112),(8,113),(1,109),(-8,113),(-15,118),(-22,121)],.3,1.2,.36),([(6,102),(3,105),(1,109)],.2,.45,.2),([(34,112),(29,107),(24,103),(20,99)],.3,1.0,.34),
 ([(62,158),(70,162),(77,167),(84,168)],.3,1.1,.36),([(92,140),(90,149),(94,157),(88,165)],.3,1.0,.34),([(-34,104),(-28,110),(-30,118),(-24,122)],.3,1.0,.3),([(-58,134),(-52,140),(-47,148)],.3,1.0,.3)]
H=np.zeros_like(E0); mio=np.zeros_like(E0); bank=np.zeros_like(E0)
for k,(P,a,b,dp) in enumerate(MIO):
    P=np.array(P,float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; u=np.arange(0,s[-1],.25); q=CubicSpline(s,P)(u); t=u/s[-1]; g=np.random.default_rng(40+k); w=gaussian_filter(g.normal(size=len(u)),9); w/=w.std()+1e-9; T=np.gradient(q,axis=0); T/=np.hypot(*T.T)[:,None]; q+=np.stack([-T[:,1],T[:,0]],1)*(w*.8*np.sin(np.pi*t))[:,None]
    d,i=cKDTree(q).query(np.c_[X.ravel(),Z.ravel()]); d=d.reshape(E.shape); i=i.reshape(E.shape); hw=(a+(b-a)*t**1.3)[i]; dep=(dp*(.35+.65*t))[i]*S(0,.06,t[i]); c=dep*(1-S(hw*.55,hw*1.0+.55,d)); H=np.minimum(H,-c); mio=np.maximum(mio,(1-S(hw*.8,hw+.35,d))*(t[i]>.03)); bank=np.maximum(bank,np.exp(-((d-hw-1.1)/.7)**2)*S(0,.2,t[i]))
B=noise(11,3.2,5,.5)+.55*noise(4.5,1.7,6,.62)+.35*noise(1.8,1.8,7); bar=S(-.15,.75,B)*(1-mio)   # 砂の州（川の流れに沿って長い）
low=S(-.35,-1.1,B)*(1-mio); rip=np.sin((X*.62-Z*.95+1.5*noise(5,5,8))*2*np.pi/1.9)
H=H+.30*bar+.07*bank-.10*low+.028*rip*bar; H=np.clip(H,-.45,.42)
# 踏み跡：稜線の下から堰へ。人が何度も通った筋は締まって窪む。砂に埋もれて途切れる
R=np.array([(3,186),(3.4,176),(4.6,164),(3.2,150),(1.2,136),(2.6,122),(1.,110),(-2.4,98),(-5,88),(-6,80)],float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(R,axis=0).T))]; q=CubicSpline(s,R)(np.arange(0,s[-1],.25)); d,_=cKDTree(q).query(np.c_[X.ravel(),Z.ravel()]); d=d.reshape(E.shape)
tr=(1-S(.75,1.5,d+.30*noise(1.6,1.6,9)))*S(-1.2,-.5,noise(5,5,10)); H-=.09*tr*(1-mio)
POOL=(low>.55)&(noise(1.6,1.6,11)>.75)&(mio<.2); H-=.07*gaussian_filter(POOL.astype(float),.7)
w=FLAT; h=E0*(1-w)+(E*.6+E0*.4+H)*w
KIND=np.zeros(E0.shape,'u1'); on=FLAT>.35; KIND[on]=13                       # 初めは砂
plate=(B<-.35+.35*noise(2.2,2.2,12))&(noise(8,8,13)>-.35); KIND[on&plate]=0   # 塩の割れ板は州のあいだだけ
KIND[on&POOL]=7; KIND[on&(mio>.45)]=7
shell=(np.abs(E+.5*H-.86-.05*noise(4,4,14))<.035)&(noise(2.5,2.5,15)>.35); KIND[on&shell&(mio<.2)]=11
KIND[on&(tr>.5)&(mio<.3)]=1
WET=np.zeros(E0.shape); WET=np.where(mio>.45,150+90*mio,WET); WET=np.maximum(WET,235*gaussian_filter(POOL.astype(float),.6)); WET=np.maximum(WET,90*S(.55,.1,E+H)*on)
f=ROOT+'/design/fine/shima_hama.npz'
if os.path.exists(f):   # 稜線の下の細かい地面が持っている所は、そちらに譲る
    z=np.load(f); hx,hz=float(z['x0'])-CX,float(z['z0'])-CZ; own=(z['w']>.02)|(z['kind']>0); j,i=np.round((Z-hz)/ST).astype(int),np.round((X-hx)/ST).astype(int); inn=(j>=0)&(i>=0)&(j<own.shape[0])&(i<own.shape[1]); O=np.zeros(E0.shape,bool); O[inn]=own[j[inn],i[inn]]; k=gaussian_filter(O.astype(float),2.); w=np.where(O,0,w*(1-np.clip(2*k,0,1))); KIND[O]=0; h=E0*(1-w)+(E*.6+E0*.4+H)*w
def save(): np.savez_compressed(ROOT+'/design/fine/shima_higata.npz',h=h.astype('f4'),w=w.astype('f4'),kind=KIND,wet=np.where(w>.3,np.clip(WET,0,240),0).astype('u1'),x0=np.float32(CX+X0),z0=np.float32(CZ+Z0),step=np.float32(ST))
if __name__=='__main__':
    save(); on=w>.5; print('干潟 %d m2'%(on.sum()/4),{n:round(float((KIND[on]==k).mean()),2) for k,n in((13,'砂'),(0,'割れ板'),(7,'泥'),(11,'貝殻'),(1,'踏み跡'))},'高さの動き',round(float((h-E0)[on].min()),2),round(float((h-E0)[on].max()),2),'傾き9割',round(float(np.percentile(np.hypot(*np.gradient(h,ST))[on],90)),2))
    if len(sys.argv)>1:
        from PIL import Image
        C=np.array([(150,160,170),(150,120,80),0*np.ones(3),0*np.ones(3),0*np.ones(3),0*np.ones(3),0*np.ones(3),(70,62,55),0*np.ones(3),0*np.ones(3),0*np.ones(3),(240,235,225),0*np.ones(3),(205,180,140)]); g=np.gradient(h,ST); sh=np.clip(.75+1.6*(g[1]*.7+g[0]*.4),.3,1.4)[...,None]; im=C[KIND]*sh; im=np.where((h<-.5)[...,None],(60,90,130),im); im=im*(1-.35*WET[...,None]/255)+np.array((50,80,120))*.35*WET[...,None]/255; im=np.where((w<.1)[...,None],im*.6,im); Image.fromarray(np.clip(im,0,255).astype('u1')).resize((nx*3,nz*3)).save(sys.argv[1])
