"""下見：細かい地面と箱を、奥から塗る。本番の画の前に、見え方の間違いを探す"""
import sys;sys.argv=['x','/tomo/x'];exec(open('hako.py').read().split("if __name__=='__main__'")[0])
from PIL import Image,ImageDraw
COL={WOOD:(150,138,118),THORN:(120,96,62),STONE:(196,190,178),SALT:(238,240,238),DARK:(78,66,54)};GC={0:(196,186,160),1:(214,196,150),2:(206,190,158),3:(92,130,150),4:(170,140,110),5:(150,140,128),6:(178,160,142),7:(130,110,90),8:(222,228,226),10:(188,186,180),12:(128,126,124)}
sun=np.array([.656,.375,-.656]);sun/=np.linalg.norm(sun);ST2=2;h2=HF[::ST2,::ST2];k2=np.where(TC.w>.05,KD,0)[::ST2,::ST2];x2=xs[::ST2];z2=zs[::ST2]
TR=[]
xx,zz=np.meshgrid(x2,z2);P0=np.stack([xx,h2,zz],-1)
a=P0[:-1,:-1].reshape(-1,3);b=P0[:-1,1:].reshape(-1,3);c=P0[1:,1:].reshape(-1,3);d=P0[1:,:-1].reshape(-1,3);Q=np.stack([a,b,c,d],1);n=np.cross(c-a,b-a);n[n[:,1]<0]*=-1;n/=np.linalg.norm(n,axis=1)[:,None];col=np.array([GC.get(int(v),GC[0]) for v in k2[:-1,:-1].ravel()],float);L=.38+.7*np.clip(n@sun,0,1)
QS=[Q];CS=[col*L[:,None]]
CP=dict(chimney=(8,45,8),shio_yagura=(6,9,6),saltman_a=(.6,1.8,.5),saltman_b=(.8,1.3,.8),saltman_c=(.8,1.1,.8),shio_yama=(9,6,9))
for e in A:
    nm,x,y,z_,an,s=e[:6];R=np.array([[math.cos(an),0,math.sin(an)],[0,1,0],[-math.sin(an),0,math.cos(an)]])
    if nm in MD: pr=[(m,t) for m,TT in MD[nm].P.items() for t in TT]
    elif nm in CP: g=M();sz=CP[nm];g.box(SALT if 'salt' in nm or 'yama' in nm else STONE,(0,sz[1]/2,0),(sz[0]/2,sz[1]/2,sz[2]/2));pr=[(m,t) for m,TT in g.P.items() for t in TT]
    else: continue
    q=np.array([[*t[:3],t[2]] for _,t in pr])@R.T*s+[x,y,z_];nn=np.array([t[3] for _,t in pr])@R.T;QS.append(q);CS.append(np.array([COL[m] for m,_ in pr],float)*(.38+.7*np.clip(nn@sun,0,1))[:,None])
Q=np.concatenate(QS);C_=np.concatenate(CS)
def view(eye,look,fov=62,W=1280,H_=600,tide=-.55):
    eye=np.array(eye,float);f=np.array(look,float)-eye;f/=np.linalg.norm(f);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,f);F_=W/2/math.tan(math.radians(fov/2));V=Q-eye;dz=V@f;dx=V@r;dy=V@u;ok=(dz>.25).all(1);o=np.argsort(-dz.max(1)-dz.min(1));im=Image.new('RGB',(W,H_),(196,208,220));D=ImageDraw.Draw(im)
    for i in o:
        if not ok[i]: continue
        p=[(W/2+dx[i,j]/dz[i,j]*F_,H_/2-dy[i,j]/dz[i,j]*F_) for j in range(4)];
        if max(q[0] for q in p)<0 or min(q[0] for q in p)>W or max(q[1] for q in p)<0 or min(q[1] for q in p)>H_: continue
        fg=1-math.exp(-dz[i].mean()/420);cc=C_[i]
        if Q[i,:,1].mean()<tide: cc=cc*.35+np.array([70,110,130])*.65
        D.polygon(p,fill=tuple(int(min(255,v*(1-fg)+(205,208,210)[k]*fg)) for k,v in enumerate(cc)))
    return im
V=json.load(open('views.json'));o=[]
for v in V:
    x,z_=v['at'][:2];y=(v['at'][2] if len(v['at'])>2 else float(at(x,z_,HF)))
    if 'eye' in v: o.append(view(v['eye'],v['look'],v['fov']));continue
    a=math.atan2(v['to'][0]-x,v['to'][1]-z_);p=v['pitch']+.1;e=(x-math.sin(a)*5,y+1.6+5*math.sin(p),z_-math.cos(a)*5);e=(e[0],max(e[1],float(at(e[0],e[2],HF))+.4),e[2]);im=view(e,(x,y+1.6,z_),tide=2.75 if v.get('tide') else -.55);D=ImageDraw.Draw(im);D.rectangle([625,320,655,440],fill=(150,40,40));o.append(im)
S_=Image.new('RGB',(1280*2,600*4),(255,255,255))
for i,q in enumerate(o): S_.paste(q,(1280*(i%2),600*(i//2)))
S_.resize((1600,1500)).save('shita.png')
