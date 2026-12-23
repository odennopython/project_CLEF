"""図の約束を数で確かめる：堤・水のつながり・全部の戸口まで歩けるか・坂・囲まれ度・高低差・上と下を見る所"""
import math,json,collections,numpy as np,land as L
from scipy.ndimage import label,maximum_filter,minimum_filter
from saddle import saddles
z=np.load(L.HERE+'/land.npz');h=z['h'].astype(float);b0=z['base'].astype(float);ins=z['ins'];C=L.C;ix=lambda x,zz:(int(round((zz-L.BX[1])/C)),int(round((x-L.BX[0])/C)));R={}
g=h.copy()
for P,w in(([(-1005,1543),(-996,1567)],3),([(-1038.5,1586),(-1033,1597)],2)):d,l,_=L.seg(P);g=np.where((d<w)&(L.seg(L.R1W)[0]<4),np.maximum(g,4.2),g)
R['樋を閉めた堤で、水がいちばん先に越える高さと場所']=saddles(g,(-995,1578),(-1060,1500));R['樋を開けた時、淵と古澪がつながる底']=saddles(h,(-995,1578),(-1012,1510));R['引き潮で、淵が南の海へつながる底']=saddles(h,(-995,1578),(-984,1744))
for nm,lv in(('引き0.45',.45),('満ち0.95',.95)):
    lb,n=label((h<lv)&ins);k=lb[ix(-1012,1510)];oth=[(int((lb==q).sum()*C*C),int(L.X[lb==q].mean()),int(L.Z[lb==q].mean())) for q in range(1,n+1) if q!=k and (lb==q).sum()*C*C>2];R[f'堤内の水 {nm}']=dict(つながる割合=round(float((lb==k).sum()/(lb>0).sum()),3),孤立=oth[:8])
R['満ちでも塩浜は濡れない']=all(L.val(h,x,(a+b)/2)>1. for n,x,a,b,w,_ in L.F if n!=L.SUNK)
wall=np.zeros(h.shape,bool)
for q in L.H:
    if q[0] not in('G1','O1'):wall|=L.box(q[1],q[2],q[3],q[4],math.radians(q[5]))<0
for x,zz in L.NUI:wall|=L.box(x,zz,1.5,3)<0
for nm,Q,H_ in L.FENCE:wall|=L.seg(Q)[0]<.35
hb=h.copy()
for (x,zz),w,d,a,nm in L.BRIDGE:hb=np.where(L.box(x,zz,w,d)<0,np.maximum(hb,1.6),hb)
hb=np.where(L.seg(L.R1W)[0]<2.3,np.maximum(hb,4.2),hb);G=np.hypot(*np.gradient(hb,C))
def walk(st):
    s=ix(*st);D=np.full(h.shape,-1.);D[s]=0;Q=collections.deque([s])
    while Q:
        i,j=Q.popleft()
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            u,v=i+a,j+b
            if 0<=u<h.shape[0] and 0<=v<h.shape[1] and D[u,v]<0 and not wall[u,v] and hb[u,v]>-1.0 and abs(hb[u,v]-hb[i,j])<=.46:D[u,v]=D[i,j]+C;Q.append((u,v))
    return D
D=walk((-911,1715));DO={}
def near(p,r=2.):
    i,j=ix(*p);k=int(r/C);q=D[max(0,i-k):i+k+1,max(0,j-k):j+k+1];q=q[q>=0];return float(q.min()) if len(q) else None
PT=dict(鐘=(-988,1536),淵の岸=(-989,1566),墓=(-1074.8,1580),荷揚げ場=(-1006,1588),石切り場=(-1036,1626),崖の上の見下ろし=(-960.5,1488),櫓=(-893,1465),巻き上げ機=(-961.3,1478),水槽=(-951.5,1494),裏堤=(-1060,1439.5),旧釜屋=(-1053,1568),**{f'塩浜{n}':(x,(a+b)/2) for n,x,a,b,w,_ in L.F});bad=[]
for q in L.H:a=math.radians(q[5]);DO['戸口 '+q[0]]=(q[1]-math.sin(a)*(q[4]/2+1),q[2]-math.cos(a)*(q[4]/2+1))
for k,p in {**DO,**PT}.items():
    v=near(p);R.setdefault('潮道の口からの道のり m（格子の道なり。実際より長く出る）',{})[k]=None if v is None else round(v)
    if v is None:bad.append(k)
R['着けない所']=bad
def res(P,st=1.):
    P=np.array(P,float);D_=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];s=np.arange(0,D_[-1],st);return np.c_[np.interp(s,D_,P[:,0]),np.interp(s,D_,P[:,1])]
R['道のいちばん急な所（2mの間の傾き）']={}
for t,P,w,c in L.WAY:
    q=res(P);y=np.array([L.val(hb,*p) for p in q]);s=np.abs(y[2:]-y[:-2])/2;i=int(s.argmax());R['道のいちばん急な所（2mの間の傾き）'][t.split(' ')[0]]=(round(float(s.max()),2),[round(float(v)) for v in q[i]])
def enc(p):
    y=L.val(h,*p);n=0
    for t in range(72):
        a=t*math.pi/36
        for r in np.arange(.8,15,.4):
            x,zz=p[0]+math.cos(a)*r,p[1]+math.sin(a)*r
            if not(L.BX[0]<x<L.BX[2] and L.BX[1]<zz<L.BX[3]):break
            i,j=ix(x,zz)
            if h[i,j]>y+.5 or wall[i,j]:n+=1;break
    return n/72
med=lambda P:round(float(np.median([enc(p) for p in P])),2)
R['囲まれ度（家と段だけ。小物なし）']=dict(中腹の小路=med(res(L.WAY[2][1],5)),街道=med(res([p for p in L.R1W+L.R1E if -1130<p[0]<-870],8)),潮道=med([p for p in res(L.R0,8) if p[1]<1735]),釜場=med(res(L.SALT,5)),塩浜の畦=med([(x,1505) for x in(-1111,-1091.5,-1072,-1052)]+[(x,1465) for x in(-1111,-1091.5,-1072)]))
i0=slice(0,601);H1=h[i0];S1=np.hypot(*np.gradient(H1,C));bb=b0[i0]
def relief(a):k=a[::4,::4];return (maximum_filter(k,51)-minimum_filter(k,51))[25:-25,25:-25]
R['100m四方の高低差（中央。元→今）']=(round(float(np.median(relief(bb))),1),round(float(np.median(relief(H1))),1));sb=np.hypot(*np.gradient(bb,C))
R['傾き5度未満の割合（元→今）']=(round(float((sb<.0875).mean()),2),round(float((S1<.0875).mean()),2));R['35度以上の割合（元→今）']=(round(float((sb>.7).mean()),3),round(float((S1>.7).mean()),3))
q=res([p for p in L.MAINW if p[1]<1722],10);up=[];dn=[]
for p in q:
    y=L.val(hb,*p)+1.6;U=0;V=0
    for t in range(48):
        a=t*math.pi/24;m=-9
        for r in np.arange(2,110,1.):
            x,zz=p[0]+math.cos(a)*r,p[1]+math.sin(a)*r
            if not(L.BX[0]<x<L.BX[2] and L.BX[1]<zz<L.BX[3]):break
            v=L.val(h,x,zz);e=(v-y)/r
            if e>m:
                m=e
                if v>y+12 and e>.3:U=1
                if v<y-9:V=1
    up.append(U);dn.append(V)
R['主の道の長さ m']=len(q)*10;R['12m以上を見上げる所の割合']=round(float(np.mean(up)),2);R['9m以上を見下ろす所の割合']=round(float(np.mean(dn)),2)
def worst(f):
    b=c=0
    for v in f:c=0 if v else c+10;b=max(b,c)
    return b
R['見上げも見下ろしも無い、いちばん長い続き m']=worst([a or b for a,b in zip(up,dn)])
A=[q for q in L.H if q[0][0]=='A'];gp=lambda a,b:round(math.hypot(a[1]-b[1],a[2]-b[2])-a[3]/2-b[3]/2,1);R['家の間 m（0前後=壁を分け合う）']=[(a[0]+'–'+b[0],gp(a,b)) for a,b in zip(A,A[1:])]
json.dump(R,open(L.HERE+'/check.json','w'),ensure_ascii=False,indent=1)
for k,v in R.items():print(k,v)
