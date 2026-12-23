"""家・葦・大樹・吊り橋を、箱と線で仮に立てて見る（段1〜4の確かめ用。部品ではない）"""
import numpy as np,ctypes; from land import *; from matplotlib_free import inside
q=np.load('land.npz'); H=q['H'].astype(float); W_=np.load('../hw.npy')
cor=lambda b,g=0:np.array([P(b['s'][0],b['o'][0]),P(b['s'][1],b['o'][0]),P(b['s'][1],b['o'][1]),P(b['s'][0],b['o'][1])])
T_=H.copy(); cls=np.zeros(H.shape,int)
# 葦：1.75〜2.6m の高さの湿地にだけ生える。刈り終わった筋（十二のうち四つ）は低い
gx_,gz_=np.gradient(H,D); sl_=np.hypot(gx_,gz_); lot=np.floor((z-1062)/8.6).astype(int); cut=np.isin(lot,(1,2,5,8))&(x<-1486)&(z<1168)&(DIKE.r>16)
reed=(H>1.75)&(H<2.62)&(sl_<.5)&~((Ks>10)&(Ks<112)&(Ko>-22)&(Ko<41)); pat=np.minimum.reduce([l.r for l in[BDL,DIKE]])
rh=np.where(cut&(x>-1535),.35,2.9+.35*nB+.25*nC); m=reed&(DIKE.r>1.7); T_[m]+=rh[m]; cls[m]=np.where(cut[m]&(x[m]>-1535),2,1)
wb=(C.d<-4.2)&(C.d>-7.2)&(C.s>62)&(C.s<212)&(np.abs(C.s-168)>5)&(np.abs(C.s-132)>3); T_[wb]=np.maximum(T_[wb],H[wb]+3.0+.3*nB[wb]); cls[wb]=1   # 土手の北の肩の、風よけの葦垣（二か所だけ切れ目）
for b in BL:
    m=inside(cor(b),x,z); f=np.abs(Ko-sum(b['o'])/2)/((b['o'][1]-b['o'][0])/2); T_[m]=np.maximum(T_[m],(b['ridge']-(b['ridge']-b['eave'])*np.clip(f,0,1))[m]); cls[m]=3 if b['kind']!='倉' else 4
gate=(Ks>102.6)&(Ks<103.6)&(Ko<-3.2)&(Ko>-8.4); T_[gate]=7.2; cls[gate]=4     # 荷揚げ場の大戸（内から開く）
t=TREE; rr=np.hypot(x-t['x'],z-t['z']); m=rr<t['r']*1.05; T_[m]=t['h']*.62; cls[m]=5
for rx,rz in t['root']:
    l=np.hypot(rx-t['x'],rz-t['z']); u=((x-t['x'])*(rx-t['x'])+(z-t['z'])*(rz-t['z']))/l; w=np.abs((x-t['x'])*(rz-t['z'])-(z-t['z'])*(rx-t['x']))/l; m=(u>0)&(u<l)&(w<1.5-.7*u/l)&(DIKE.r>2.4); T_[m]=np.maximum(T_[m],(H+(9*(1-u/l)**1.6+.8))[m]); cls[m]=5
F_=ctypes.c_float; fp=lambda a:a.ctypes.data_as(ctypes.POINTER(F_)); lib=ctypes.CDLL('./vw.so')
CX,CZ,HF=-1410.,1110.,650.
_g=np.arange(-HF,HF+.1,.5); _X,_Z=np.meshgrid(CX+_g,CZ+_g); G=mc(W_,[(_Z+2560)/2,(_X+2560)/2],order=1); k_=(_X>=X0)&(_X<=X1)&(_Z>=Z0)&(_Z<=Z1); G[k_]=mc(T_,[(_Z[k_]-Z0)/D,(_X[k_]-X0)/D],order=0); cl=np.zeros(G.shape,int); cl[k_]=mc(cls,[(_Z[k_]-Z0)/D,(_X[k_]-X0)/D],order=0); G=np.ascontiguousarray(G.astype(np.float32))
gz,gx=np.gradient(G,.5); nn=1/np.sqrt(gx*gx+gz*gz+1); sh=np.clip((-gx*.656+.375+gz*.656)*nn,0,1); band=.9+.1*np.sin(G*1.1)
C_=np.where((nn>.72)[...,None],np.array([.40,.40,.27]),np.array([.62,.59,.52])*band[...,None]); C_=np.where(((G<1.3)&(cl==0))[...,None],np.array([.36,.33,.27]),C_)
for i,c in((1,(.56,.52,.30)),(2,(.50,.46,.32)),(3,(.50,.38,.25)),(4,(.44,.36,.26)),(5,(.34,.29,.23))): C_[cl==i]=c
C_=np.ascontiguousarray((C_*(.34+.9*sh)[...,None]).astype(np.float32))
gat=lambda a,b:float(mc(G,[[(b-CZ+HF)/.5],[(a-CX+HF)/.5]],order=1)[0]); grd=lambda a,b:float(mc(H,[[(b-Z0)/D],[(a-X0)/D]],order=1)[0])
FOV=1.0
def clear(e,p,tol=.6):   # 目 e から点 p が見えるか
    d=np.hypot(p[0]-e[0],p[2]-e[2]); m=max(int(d/.5),4); t=np.linspace(0,1,m)[2:-1]; X=e[0]+(p[0]-e[0])*t; Y=e[1]+(p[1]-e[1])*t; Zq=e[2]+(p[2]-e[2])*t; g=mc(G,[(Zq-CZ+HF)/.5,(X-CX+HF)/.5],order=1); k=t*d<d-tol; return not (g[k]>Y[k]).any()
LINES=[]
def add(pts,col,w): LINES.append((pts,col,w))
def dens(P3,n=12): o=[]; [o.extend([tuple(np.array(a)+(np.array(b)-np.array(a))*t) for t in np.linspace(0,1,n,endpoint=False)]) for a,b in zip(P3,P3[1:])]; return o+[P3[-1]]
for g_ in(G1,G2,G3,G4): add(dens([(a,c,b) for a,b,c in g_]),(96,62,34),3); add(dens([(a,c+1.1,b) for a,b,c in g_]),(96,62,34),1)
br=[(a,c,b) for a,b,c in cr(BR,2)]; add(br,(70,46,28),3); add([(a,c+1.2,b) for a,c,b in br],(70,46,28),2)
for i in range(0,len(br),2): add([br[i],(br[i][0],br[i][1]+1.2,br[i][2])],(70,46,28),1)
rg=np.random.default_rng(4)
for i in range(46):   # 大樹の枝ぶり（半分は枯れて葉が無い）
    a=rg.random()*6.28; y0=TREE['h']*(.5+.12*rg.random()); L1=TREE['crown']*(.45+.55*rg.random()); y1=TREE['h']*(.68+.32*rg.random()); p=[(TREE['x'],y0,TREE['z']),(TREE['x']+L1*.5*np.cos(a),(y0+y1)/2+3,TREE['z']+L1*.5*np.sin(a)),(TREE['x']+L1*np.cos(a),y1,TREE['z']+L1*np.sin(a))]; add(dens(p,5),(66,54,42),3); 
    for j in range(3): b=a+rg.random()*1.4-.7; e=p[1+j%2]; add([e,(e[0]+7*np.cos(b),e[1]+2+4*rg.random(),e[2]+7*np.sin(b))],(74,62,48),2)
for a_,w_ in(((-1547,6,1034),(-1533,.5,1041)),14),(((-1549,8,1032),(-1538,0,1024)),11),(((-1546,10,1040),(-1531,.5,1050)),12):   # 道をまたぐ根
    p,q_=a_; add([(p[0]+(q_[0]-p[0])*t,(p[1]+3)*(1-t**2.2)+3*t,p[2]+(q_[2]-p[2])*t) for t in np.linspace(0,1,14)],(84,66,48),w_)
def shot(e,yaw,pit,sea,w=960,h=520,fog=.004,fogh=14.):
    from PIL import Image,ImageDraw
    o=np.zeros((h,w,3),np.float32); lib.view(fp(G),fp(C_),G.shape[0],F_(.5),F_(CX-HF),F_(CZ-HF),F_(e[0]),F_(e[1]),F_(e[2]),F_(yaw),F_(pit),F_(FOV),w,h,F_(sea),F_(fog),F_(fogh),fp(o)); im=Image.fromarray((np.clip(o,0,1)**.85*255).astype('u1')); d=ImageDraw.Draw(im); tf=np.tan(FOV/2); sy,cy=np.sin(yaw),np.cos(yaw)
    def pj(p): dx,dz=p[0]-e[0],p[2]-e[2]; f=dx*sy+dz*cy; r=-dx*cy+dz*sy; return None if f<.8 else ((r/f/(tf*w/h)+1)/2*w,(1-(((p[1]-e[1])/f-np.tan(pit))/tf*.5+.5))*h,f)
    for pts,c,wd in LINES:
        Q=[(pj(p),p) for p in pts]
        for (a,p),(b,q_) in zip(Q,Q[1:]):
            if a and b and -300<a[0]<w+300 and -300<a[1]<h+300 and clear(e,p,1.2): f=1-np.exp(-a[2]*(.0005+fog*np.exp(-max((p[1]+e[1])/2-3,0)/fogh))); col=tuple(int(u*(1-f)+212*f) for u in c); d.line([a[:2],b[:2]],fill=col,width=max(1,int(wd*30/max(a[2],8))+ (wd>2)))
    return im,pj
TOP=[('耳立て岩の頂',-1462,990),('向かい岩の頂',-1386,993),('番所岩の頂',-1410,1130),('猪首岩の頂',-1518,1206),('舫い岩の頂',-1403,1203),('波食い岩の頂',-1303,1066),('屏風岩の頂',-1549,1118)]
def top_of(cx,cz,r=9): m=np.hypot(_X-cx,_Z-cz)<r; i=np.argmax(np.where(m,G,-99)); return (float(_X.flat[i]),float(G.flat[i])+.3,float(_Z.flat[i]))
TG=[(n_,top_of(a,b)) for n_,a,b in TOP]+[('大樹の頭',(TREE['x'],TREE['h']-4,TREE['z'])),('大樹の根',(-1545,8,1033)),('吊り橋',(-1419,23.8,993)),('墓の棚の灯',(-1463,13.3,1005.5)),('橋',(P(56.8,-3)[0],6.0,P(56.8,-3)[1])),('家並み（B3）',(P(51,6.5)[0],8.1,P(51,6.5)[1])),('家並み（A1）',(P(15,6.5)[0],8.0,P(15,6.5)[1])),('産婆の窓（D2）',(P(91.5,2.5)[0],5.2,P(91.5,2.5)[1])),('束ね場',(P(20.5,-11)[0],8.4,P(20.5,-11)[1])),('南の山',(-1330,60,1300))]
