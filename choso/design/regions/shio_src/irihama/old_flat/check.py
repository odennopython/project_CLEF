"""図の約束を数で確かめる：堤が切れ目なく囲うか、溝と窪みがつながるか、全部の戸口と仕事場へ歩けるか、路地の幅、囲まれ度"""
import math,json,numpy as np,land as L
from scipy.ndimage import label
z=np.load(L.HERE+'/land.npz');h=z['h'].astype(float);ins=z['ins'];C=L.C;ix=lambda x,zz:(int(round((zz-L.BX[1])/C)),int(round((x-L.BX[0])/C)));R={}
# 樋を閉めた時の堤：門の所だけ 4.2 とみなす
g=h.copy()
for P,w in(([(-1099,1645.5),(-1090,1658.5)],3),([(-894.2,1533),(-895.6,1547)],2)):d,l,_=L.seg(P);g=np.where(d<w,np.maximum(g,4.2),g)
def sea(lv,H):lb,n=label(H<lv);e=np.zeros(H.shape,bool);i,j=ix(-1045,1700);k=lb[i,j];e=lb==k;b=np.unique(np.r_[lb[0],lb[:,0]]);return e|np.isin(lb,b[b>0])
from saddle import saddles
s=saddles(g,(-1045,1700),(-1060,1520));R['樋を閉めた堤で、水がいちばん先に越える高さと場所']=s
s=saddles(h,(-1045,1705),(-1118,1604));R['樋を開けた時、外の澪と古澪がつながる底']=s
R['引き潮でも外の澪は南の海へつながる（底）']=saddles(h,(-1045,1705),(-1028,1719))[0]
# 堤内の水：0.45 と 0.95
for nm,lv in(('引き0.45',.45),('満ち0.95',.95)):
    lb,n=label((h<lv)&ins&(L.X>-1147)&(L.Z<1672)|((h<lv)&(np.hypot(L.X+895,L.Z-1540)<8)));k=lb[ix(-1118,1560)];tot=(lb>0).sum();con=(lb==k).sum();oth=[(int((lb==q).sum()*C*C),int(L.X[lb==q].mean()),int(L.Z[lb==q].mean())) for q in range(1,n+1) if q!=k and (lb==q).sum()*C*C>3];R[f'堤内の水 {nm}']=dict(つながる割合=round(float(con/tot),3),孤立=oth[:8]);
q=(h<.95)&ins;R['満ちの時に濡れない塩浜（1.12m）']=all(L.val(h,s,1475)>1.0 for i,s in enumerate(L.SX) if i!=L.SUNK)
# 歩き：傾き1.25、段0.5まで、家は壁
wall=np.zeros(h.shape,bool)
for nm,cx,cz,wd,dp,a,fl,rg,who in L.H:
    if nm in('G1','O1'):continue
    b=L.box(cx,cz,wd,dp,math.radians(a));wall|=(b<0)
gz,gx=np.gradient(h,C);ok=~wall&(h>-1.2)
BR=[((L.SX[i]+L.SX[i+1])/2,L.mainz((L.SX[i]+L.SX[i+1])/2),0) for i in range(L.NS-1)]+[(-889.3,1509.2,1),(-889.3,1476,1),(-1098,1521,0),(-1040,1547,0),(-1086,1503.5,0)]
hb=h.copy()
for x,zz,o in BR:
    b=L.box(x,zz,*((1.6,9) if not o else (9,1.6)));hb=np.where(b<0,np.maximum(hb,1.7),hb)
import collections
for P in L.PARA:wall|=L.seg(P)[0]<.3
for x,zz in L.NUI:wall|=L.box(x,zz,1.5,3)<0
def walk(st):
    s=ix(*st);D=np.full(h.shape,-1.);D[s]=0;Q=collections.deque([s])
    while Q:
        i,j=Q.popleft()
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            u,v=i+a,j+b
            if 0<=u<h.shape[0] and 0<=v<h.shape[1] and D[u,v]<0 and ok[u,v] and abs(hb[u,v]-hb[i,j])<=.64:D[u,v]=D[i,j]+C;Q.append((u,v))
    return D
D=walk((-911,1700));DOOR={}
for nm,cx,cz,wd,dp,a,fl,rg,who in L.H:
    a_=math.radians(a);DOOR[nm]=(cx-math.sin(a_)*(dp/2+1)*(1 if 1 else 0),cz-math.cos(a_)*(dp/2+1))
PT=dict(鐘=(-994,1547),泉=(-861.5,1514),押堀の岸=(-946,1563),墓=(-1014,1531),水塚=(-1077,1577),荷揚げ場=(-1078,1653),古澪の岸=(-1086,1628),**{f'塩浜{i+1}':(s,1475) for i,s in enumerate(L.SX)},裏堤=(-1000,1437.6),旧釜屋=(-1038,1552),樋の上=(-1096,1653),灰塚=(-861,1457));bad=[]
def near(p,r=2.5):
    i,j=ix(*p);k=int(r/C);q=D[max(0,i-k):i+k+1,max(0,j-k):j+k+1];q=q[q>=0];return float(q.min()) if len(q) else None
for k,p in {**{'戸口 '+a:b for a,b in DOOR.items()},**PT}.items():
    v=near(p);R.setdefault('潮道の口からの道のり m',{})[k]=None if v is None else round(v)
    if v is None:bad.append(k)
R['着けない所']=bad
# 囲まれ度：目の高さ1.6m、15m 以内に膝（0.5m）より高い段か家。村の小路と、塩浜の畦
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
lane=[(x,L.lanez(x)) for x in np.arange(-980,-902,4)];R['囲まれ度 小路（中央。家と段だけ、小物なし）']=round(float(np.median([enc(p) for p in lane])),2)
dyke=[p for p in L.R1W[2:]+L.R1E];R['囲まれ度 堤の上']=round(float(np.median([enc(p) for p in dyke])),2);R['囲まれ度 塩浜の畦']=round(float(np.median([enc(((L.SX[i]+L.SX[i+1])/2,1470)) for i in range(8)])),2);R['囲まれ度 潮道']=round(float(np.median([enc(p) for p in L.R0[::4] if p[1]<1715])),2)
A=[q for q in L.H if q[0][0]=='A'];R['路地の幅 m']=[(a[0]+'–'+b[0],round(b[1]-b[3]/2-a[1]-a[3]/2,2)) for a,b in zip(A,A[1:]) if b[1]-b[3]/2-a[1]-a[3]/2>.05];R['壁を分け合う家']=[a[0]+'='+b[0] for a,b in zip(A,A[1:]) if b[1]-b[3]/2-a[1]-a[3]/2<.05]
s=np.hypot(gx,gz);R['平らと一定の斜面：堤内を除く土地で、傾きが1/50未満の割合']=round(float((s[(~ins)]<.02).mean()),3)
json.dump(R,open(L.HERE+'/check.json','w'),ensure_ascii=False,indent=1)
for k,v in R.items():print(k,v)
