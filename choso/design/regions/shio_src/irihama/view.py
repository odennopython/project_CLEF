"""道に沿って歩いた順の下見と、見通しの計算。今の世界（2m）に、この区画の 0.5m の土地と、仮の形を重ねて描く（10秒ほど）
python view.py walk 出力.jpg [間隔m] ／ python view.py at 出力.jpg "x,z,向き,目の高さ,上下" …"""
import sys,os,math,ctypes,subprocess,numpy as np,land as L,lm
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import map_coordinates
SO=os.environ.get('RAST',L.HERE+'/../../../../build/irihama_rast.so')
if not os.path.exists(SO):subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC','-o',SO,L.HERE+'/rast.c','-lm'])
G=ctypes.CDLL(SO);f=ctypes.c_float;P=lambda a:a.ctypes.data_as(ctypes.c_void_p)
z_=np.load(L.HERE+'/land.npz');h=z_['h'].astype('f4');ins=z_['ins'];WW=L.world().astype('f4')
W2=WW.copy();i0,j0=int((L.BX[1]+2560)/2),int((L.BX[0]+2560)/2);W2[i0:i0+h[::4].shape[0],j0:j0+h[0,::4].shape[0]]=h[::4,::4]
def gy(x,z):
    if L.BX[0]<=x<=L.BX[2] and L.BX[1]<=z<=L.BX[3]:return L.val(h,x,z)
    return float(map_coordinates(W2,[[(z+2560)/2],[(x+2560)/2]],order=1)[0])
def shade(a,st,noise=0):
    gz,gx=np.gradient(a,st);n=1/np.sqrt(gx*gx+gz*gz+1);s=np.clip((-gx*lm.SUN[0]+lm.SUN[1]-gz*lm.SUN[2])*n,0,1)
    # 影：陽の向きへ高さを辿る
    sh=np.ones(a.shape,bool);dx,dz=lm.SUN[0]/st,lm.SUN[2]/st;hl=math.hypot(lm.SUN[0],lm.SUN[2])
    for r in np.arange(3,170,4 if st>1 else 3):
        k=r/hl;ox,oz=int(round(dx*k)),int(round(dz*k));b=np.roll(a,(-oz,-ox),(0,1));sh&=(b<a+lm.SUN[1]*k)
    return s*np.where(sh,1,.12),n
def colors(a,st,wet=None):
    s,n=shade(a,st);rock=np.array([.74,.69,.60])*(.90+.10*np.sin(a*2.4)[...,None]);sand=np.array([.66,.62,.52]);gr=np.array([.47,.45,.30]);k=np.clip((a-1.6)/1.6,0,1)[...,None];c=sand*(1-k)+gr*k;c=np.where((n<.80)[...,None],rock,c);top=(a>17)[...,None];c=np.where(top&(n>=.80)[...,None],np.array([.62,.58,.46]),c);return (c*(.34+.95*s)[...,None]).astype('f4')
C1=colors(h,.5);skip=None
ii=(L.X>L.BX[0]+1);k=np.zeros(W2.shape,bool);k[i0:i0+h[::4].shape[0]-1,j0:j0+h[0,::4].shape[0]-1]=1;SK=k.astype('u1');C2=colors(W2,2.)
NF=[(n,fn(gy)) for n,fn in lm.ALL];NF+=[('村',lm.village(gy)),('巻き上げ機',lm.winch(gy))];MESH=[(n,)+m.out() for n,m in NF];print('三角',sum(len(q[1]) for q in MESH))
def water(t):
    lv=np.where(ins,L.INN[t],L.SEA[t]).astype('f4');s1=((h>lv+.05)).astype('u1');m=np.ones(h.shape,bool);c=np.zeros(h.shape+(3,),'f4');dp=np.clip((lv-h)/2.,0,1)[...,None];c[:]=np.array([.62,.66,.66])*(1-dp*.55)+np.array([.20,.30,.36])*dp*.55
    l2=np.full(W2.shape,L.SEA[t],'f4');s2=((W2>L.SEA[t]+.05)|(SK>0)).astype('u1');d2=np.clip((l2-W2)/6,0,1)[...,None];c2=(np.array([.55,.60,.61])*(1-d2)+np.array([.24,.33,.39])*d2).astype('f4');return lv,c,s1,l2,c2,s2
WT={}
def shot(x,z,yaw,eye=1.6,pit=0.,wh=(900,506),fov=.95,t=0,y=None):
    if t not in WT:WT[t]=water(t)
    lv,c,s1,l2,c2,s2=WT[t];w,hh=wh;o=np.zeros((hh,w,3),'f4');d=np.zeros((hh,w),'f4');Y=max(gy(x,z),0. if t==0 else 2.8 if False else -9)+eye if y is None else y
    G.cam(f(x),f(Y),f(z),f(yaw),f(pit),f(fov),w,hh,P(o),P(d),f(.00055))
    G.grid(P(h),P(C1),None,h.shape[0],h.shape[1],f(L.BX[0]),f(L.BX[1]),f(.5),f(500));G.grid(P(lv),P(c),P(s1),h.shape[0],h.shape[1],f(L.BX[0]),f(L.BX[1]),f(.5),f(500))
    G.grid(P(W2),P(C2),P(SK),2561,2561,f(-2560),f(-2560),f(2),f(3600));G.grid(P(l2),P(c2),P(s2),2561,2561,f(-2560),f(-2560),f(2),f(2600))
    for n,v,cc in MESH:v=np.ascontiguousarray(v);cc=np.ascontiguousarray(cc);G.tris(P(v),P(cc),len(v))
    return Image.fromarray((np.clip(o,0,1)**.86*255).astype('u1')),d
def sheet(ims,cols,path):
    w,hh=ims[0].size;S=Image.new('RGB',(w*cols+6*(cols-1),(hh+6)*((len(ims)+cols-1)//cols)),(20,18,16))
    for k,m in enumerate(ims):S.paste(m,(k%cols*(w+6),k//cols*(hh+6)))
    S.save(path,quality=88)
def path(P_,st):
    P_=np.array(P_,float);D=np.r_[0,np.cumsum(np.hypot(*np.diff(P_,axis=0).T))];s=np.arange(0,D[-1],st);q=lambda s:np.c_[np.interp(s,D,P_[:,0]),np.interp(s,D,P_[:,1])];a=q(s);b=q(np.minimum(s+9,D[-1]));return s,a,np.arctan2(b[:,0]-a[:,0],b[:,1]-a[:,1])
if __name__=='__main__':
    F_=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',22)
    if sys.argv[1]=='walk':
        s,a,yw=path(L.MAINW,float(sys.argv[3]) if len(sys.argv)>3 else 20);I=[]
        for k in range(len(s)):
            im,_=shot(*a[k],yw[k],pit=.10,wh=(720,405));d=ImageDraw.Draw(im);d.rectangle([0,0,150,30],fill=(20,18,16));d.text((8,3),f'{s[k]:.0f}m',font=F_,fill=(255,240,210));I.append(im)
        sheet(I,4,sys.argv[2])
    else:sheet([shot(*[float(v) for v in q.split(',')])[0] for q in sys.argv[3:]],2,sys.argv[2])
