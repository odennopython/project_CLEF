"""区画の外の西と北：何も無かった平らな緑の野を、山の足もとから川まで一続きの土地にする。0.5m 格子、-1760,830..-1260,1262。
北＝段々の田（山の沢の水が上から一枚ずつ落ちる）　西＝古い川の曲がりを挟む短冊の田と葦　南西＝捨てられた段畑　石灰岩の塔が点々と残る（溶け残り）"""
import numpy as np, json, land as LD
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc, distance_transform_edt as edt
OX0,OZ0,OX1,OZ1=-1760.,830.,-1260.,1262.; D=.5; X,Z=np.meshgrid(np.arange(OX0,OX1+.1,D),np.arange(OZ0,OZ1+.1,D)); LD.x,LD.z=X,Z; S=LD.S; L=LD.L
def nz(f,o,seed):
    g=np.random.default_rng(seed); t=0;a=1.;s=0
    for i in range(o): q=g.random((int(500*f)+5,int(500*f)+5))*2-1; t=t+a*mc(q,[(Z-OZ0)*f+1,(X-OX0)*f+1],order=3,mode='nearest'); s+=a; a*=.5; f*=2
    return t/s
nA,nB,nC=1.9*nz(.02,3,41),1.9*nz(.08,3,42),1.6*nz(.4,2,43); LD.nA,LD.nB,LD.nC=nA,nB,nC
B0=np.load('base2.npy'); base=mc(B0,[(Z+2560)/2,(X+2560)/2],order=1)
W=json.load(open('../w2/build/roads.json'))['roads']; rp=lambda k:[tuple(q) for q in (W[k]['p'] if isinstance(W[k],dict) else W[k])]
inb=lambda p:[q for q in p if OX0-30<q[0]<OX1+30 and OZ0-30<q[1]<OZ1+30]
RD={k:L([q[:2] for q in inb(rp(k))][::3]+[inb(rp(k))[-1][:2]],False) for k in('r3','ashi_a14','ashi_a4','ashi_a5','ashi_p_mimi','ashi_a17') if len(inb(rp(k)))>4}
LD.x,LD.z=X,Z
road=np.minimum.reduce([q.r for q in RD.values()]); keep=[(-1602,884,30),(-1740,985,27),(-1652,1048,13),(-1688,1112,25),(-1712,1140,13),(-1412,838,15),(-1404,884,13),(-1624,1290,20),(-1700,826,66)]
free=np.minimum.reduce([np.hypot(X-a,Z-b)-r for a,b,r in keep])   # ほかの拠点の土は動かさない
hsh=lambda a,b=0,c=0:np.modf(np.abs(np.sin(a*12.9898+b*78.233+c*37.719)*43758.5453))[0]
# ---- 山の足もとからの緩い斜面 f（三つ）
toe=L([(-1640,895),(-1600,884),(-1560,870),(-1500,850),(-1450,824),(-1410,800)]); LD.x,LD.z=X,Z
fN=3.7+12.5*np.clip(1-np.maximum(toe.d,0)/(98+9*nA),0,1)**1.2*S(-1412,-1462,X+6*nA)*S(3,34,RD['r3'].r+4*nB)*np.where(X<-1500,np.where(RD['r3'].d<0,1,1),1)
wst=RD['r3']; west=X<np.interp(Z,wst.P[np.argsort(wst.P[:,1]),1],wst.P[np.argsort(wst.P[:,1]),0]); fN=np.where(west,0,fN)
fW=np.where(west,3.7+10.5*np.clip(1-(Z-905-.10*(X+1640)-5*nA)/72,0,1.15)**1.25*S(3,26,wst.r+3*nB)*S(-1560,-1600,X+0*Z),0)*(Z<1000)
yS=1262-Z; fS=np.where(X<-1530,S(-1548,-1580,X+5*nB)*3.9+13*np.clip(1-(yS+6*nA+.10*(X+1650))/104,0,1)**1.3*S(4,24,np.minimum(RD['ashi_a5'].r,RD['ashi_a17'].r+6)+2*nB),0)*S(1112,1128,Z)
f=np.maximum.reduce([fN,fW,fS]); f=gf(f,4)
STR=[L(p) for p in([(-1556,862,.8),(-1546,884,.8),(-1552,905,.9),(-1541,925,1.),(-1546,947,1.1),(-1538,964,1.3),(-1537,984,1.4)],[(-1478,836,.7),(-1484,862,.8),(-1474,888,.9),(-1481,908,1.),(-1468,934,1.2),(-1463,955,1.4),(-1465,969,1.8)],[(-1655,908,.7),(-1642,930,.8),(-1650,952,.9),(-1637,975,1.),(-1645,1003,1.1),(-1634,1022,1.2),(-1640,1050,1.3),(-1637,1064,1.5)],[(-1628,1262,.7),(-1618,1236,.8),(-1626,1212,.9),(-1612,1186,1.),(-1618,1160,1.1),(-1600,1138,1.2),(-1590,1106,1.2),(-1594,1080,1.6)])]; LD.x,LD.z=X,Z
strm=np.minimum.reduce([q.r/q.val(2) for q in STR])
# ---- 段：高さの等しい線に沿って石を積む。段の丈は下ほど低く、広い
def steps(f,seed):
    lv=[3.7]; g=np.random.default_rng(seed)
    while lv[-1]<19: lv.append(lv[-1]+g.uniform(.75,1.05)+.055*(lv[-1]-3.7))
    lv=np.array(lv); k=np.clip(np.searchsorted(lv,f)-1,0,len(lv)-2); gx,gz=np.gradient(f,D); sl=np.hypot(gx,gz)+1e-3; up=(lv[k+1]-f)/sl; dn=(f-lv[k])/sl; return lv,k,up,dn,np.arctan2(gz,gx)
lv,k,up,dn,_=steps(f,5); on=(f>4.05)&(free>1)
# 一枚の区切り：段ごとに、下りの向きの畦を不ぞろいに入れる。北は x、西も x、南は x を斜めに
ua=X+.25*Z+7*nA+2.*nB; wd=np.array([17,23,13.5,20,15.5,26,12,18.5,14.5,22])[k%10]; cell=np.floor(ua/wd+hsh(k)); cu=np.abs((ua/wd+hsh(k))%1-.5); cb=(.5-cu)*wd
yy=lv[k]+.0*f+(hsh(cell,k)-.5)*.34; ter=yy+.30*np.maximum(S(1.05,.35,dn),S(.55,.2,cb))   # 縁の畦は、谷側の端（水を止める）
ter=np.where(up<.5,yy+(lv[k+1]-yy)*S(.5,.12,up),ter)
# 捨てられた所：段が崩れて草の斜面へ戻る。上の段ほど、沢から遠いほど。
ab=np.clip(S(9.2,12.5,f+1.6*nA+.8*nB)+S(.18,.5,nA)*S(5.5,8,f)+np.where(Z>1120,S(5.2,7.5,f+1.5*nB),0),0,1)
SL=[(-1520,897,13,34,.15),(-1458,872,9,26,-.1),(-1690,930,11,30,.1),(-1676,1218,12,26,3.0)]   # 地すべりの跡：上がえぐれ、下に舌
slide=np.zeros(X.shape); tong=np.zeros(X.shape)
for a,b,r1,r2,an in SL: u=(X-a)*np.cos(an)+(Z-b)*np.sin(an); v=-(X-a)*np.sin(an)+(Z-b)*np.cos(an); q=np.hypot(u/r1,v/r2)+.16*nB; slide=np.maximum(slide,S(1.05,.8,q)); tong=np.maximum(tong,S(1,.6,np.hypot(u/(r1*.95),(v-r2*.85)/(r1*.8))+.15*nB))
rough=f+.34*nB+.10*nC-1.5*slide+1.5*tong; ab=np.maximum(ab,slide); ab=np.maximum(ab,tong)
H=np.where(on,np.maximum(ter*(1-ab)+(rough*.72+ter*.28)*ab,np.where(base>f+.6,base,-9)),base)
H=np.where(on&(base<f+.6),ter*(1-ab)+(rough*.72+ter*.28)*ab,H); w_=S(3.75,4.3,f)*S(0,7,free); H=base*(1-w_)+H*w_
# ---- 西の低い野：古い川の曲がりの両岸に、川へ直角の短冊の田。岸は土手で高く、奥ほど低い
OLD=L([(-1553,1012),(-1558,1040),(-1566,1062),(-1586,1076),(-1618,1077),(-1645,1064),(-1668,1068),(-1690,1082),(-1730,1078),(-1770,1066)]); LD.x,LD.z=X,Z
flat=(f<4.2)&(free>2)&(base<5.4)&(base>2.9); wf=flat&(X<-1550)&(Z>960)&(OLD.r<92); t=OLD.s+3.5*nA; per=np.where(OLD.d>0,10.5,8.8); c_=np.floor(t/per); b=.5*per-np.abs((t/per)%1-.5)*per; b=np.minimum(b,np.abs((OLD.r+9*hsh(c_,3))%31-15.5))
lvf=3.95+1.25*np.exp(-((OLD.r-9)/5.5)**2)-1.05*S(12,58,OLD.r)+.9*S(62,90,OLD.r)+.22*(hsh(c_,7)-.5)+.12*nA; fl=lvf+.34*S(.75,.3,b)*(OLD.r>15); wW=S(0,5,edt(wf)*D)*S(0,6,free); H=H*(1-wW)+fl*wW
ds=OLD.s[(OLD.r<1)&(np.abs(X+1625)<12)]; 
old=np.where((OLD.r<12.5)&(X<-1551)&(free>1),1.15+1.9*S(17,8,np.abs(X+1626+4*nB))+.024*OLD.r**2+.12*nB+.35*S(.2,.8,nA),99); H=np.where(old<90,np.minimum(H,np.maximum(old,base-9)),H)   # 泥の埋まった古い川。底は葦と蓮
# ---- 北東の湿地：葦の生える低い皿。三本の畦と、排水の筋
ne=(X>-1428)&(Z<1000)&(X<-1290)&(free>2); rN=L([(-1300,968),(-1296,930),(-1294,890),(-1300,850),(-1306,820)]); LD.x,LD.z=X,Z; m=S(0,16,edt(ne)*D)*S(0,8,free)*S(2,12,RD['ashi_a14'].r); wl=2.12+.30*nA+.14*nB+1.0*np.exp(-((rN.r-10)/5)**2); H=np.where(base>2.4,H*(1-m)+wl*m,H)
bk=S(-1546,-1534,X)*S(-1395,-1425,X); H=np.where((Z>925)&(base>2.),H*(1-bk)+np.minimum(H,2.1+.075*np.maximum(961-Z,0)**1.12+.16*nB+.1*nA)*bk,H)   # 川の北の岸へ下りる
DR=[L(p) for p in([(-1398,944,.9,1.5),(-1376,930,1.2,1.2),(-1352,934,1.4,.8),(-1330,922,1.7,.4),(-1312,926,2.,-.2),(-1298,922,2.,-.6)],[(-1372,868,.9,1.5),(-1360,890,1.1,1.2),(-1357,912,1.2,1.),(-1352,934,1.4,.8)],[(-1330,872,.8,1.6),(-1322,898,1.1,1.),(-1330,922,1.4,.4)])]; LD.x,LD.z=X,Z
for q in DR: r=q.r/q.val(2); H=np.where((r<2.6)&(X>-1424)&(free>1),np.minimum(H,q.val(3)+2.2*S(.5,2.3,r)*1.),H)
BU=[L([(-1398,962),(-1372,951),(-1342,955),(-1306,948)]),L([(-1410,915),(-1385,905),(-1350,899),(-1318,906),(-1304,902)]),L([(-1366,950),(-1360,925),(-1366,900),(-1382,872),(-1394,852)])]; LD.x,LD.z=X,Z
for q in BU: H=np.where((q.r<4.5)&(H>.9)&(H<4)&(free>1),np.maximum(H,3.15-.0*q.s-np.maximum(q.r-1.1,0)/1.3+.12*nB),H)
# ---- 沢：段の縁ごとに小さな落ち。石で縁を組む
sm=gf(H,6); H=np.where((strm<1.15)&(H>1.2),np.minimum(H,sm-.55-.25*(1-strm)+.10*nC),H); lip=(strm>=1.15)&(strm<1.75)&(f>4.05); H=np.where(lip,np.maximum(H,sm+.12),H)
# 上の用水：沢の頭から段の上の縁を回る
# ---- 街道と小径：人と荷車が通った分だけ、なめらかに切り盛りする
for kn,hw in(('r3',2.3),('ashi_a14',1.2),('ashi_a5',1.6),('ashi_a4',1.1),('ashi_p_mimi',1.1),('ashi_a17',1.2)):
    if kn not in RD: continue
    q=RD[kn]; pr=np.array([mc(gf(H,3),[[(b-OZ0)/D],[(a-OX0)/D]],order=1,mode='nearest')[0] for a,b in q.P[:,:2]]); cs=q.c; g=np.arange(0,q.len,1.); y=np.interp(g,cs,pr); y=gf(y,9); y=np.maximum(y,3.0); y_=np.interp(q.s,g,y); w=S(hw+2.6,hw+.1,q.r)*(free>-6); H=H*(1-w)+(y_-.10*S(hw,hw*.4,q.r))*w
# ---- 溶け残った石灰岩の塔（区画の外の、靄から頭だけ出る列）
TO=[('田守岩',-1503,905,15,11,.35,43,31),('影踏みの岩',-1462,876,7,9,.1,20,32),('沖の一つ岩',-1346,884,12,16,-.2,52,33),('蓋岩',-1625,940,9,13,.4,27,34),('馬つなぎの岩',-1598,1118,11,16,-.25,37,35),('南の屏風',-1668,1190,9,21,1.1,44,36),('井戸岩',-1574,1212,8,10,.2,24,37),
 ('石の子a',-1549,912,3.6,4.6,.3,8,41),('石の子b',-1434,936,4.4,5.5,0,12,42),('石の子c',-1384,926,5,4,.2,15,43),('石の子d',-1612,1010,4.2,5.6,.4,10.5,44),('石の子e',-1672,965,5.5,7,.1,17,45),('石の子f',-1640,1150,4,5,.3,9,46),('石の子g',-1318,945,4,5.5,.1,13,47),('石の子h',-1575,935,3.6,4.2,.6,7,48),('石の子i',-1704,1052,4.6,6,.2,14,49),('石の子j',-1566,1150,3.8,5,.5,11,50),('石の子k',-1520,868,5,6,.1,14,51)]
class Rz: pass
LD.TW=TO; R_=Rz(); R_.r=np.full(X.shape,99.); R_.val=lambda k:np.ones(X.shape); oR=LD.R; LD.R=R_; g0=(road>2.6)&(free>0); T_=LD.tower(H.copy()); LD.R=oR; H=np.where(g0,T_,H)
rock=(T_-H>-.01)&(T_>gf(base,1)+5)
if __name__=='__main__':
    gx,gz=np.gradient(H,D); sl=np.hypot(gx,gz); K=np.zeros(X.shape,np.uint8)
    T=np.zeros(X.shape,bool)
    for q in TO: u=(X-q[1])*np.cos(q[5])+(Z-q[2])*np.sin(q[5]); v=-(X-q[1])*np.sin(q[5])+(Z-q[2])*np.cos(q[5]); T|=np.hypot(u/q[3],v/q[4])<1.12
    K[on&(ab<.5)]=8; K[on&(ab>=.5)]=9; K[wW>.5]=8; K[(wW>.5)&(OLD.r<15)]=9; K[(m>.3)]=9; K[(bk>.4)&(Z>925)&(H<2.75)]=9; K[H<1.7]=7; K[(strm<1.3)&(H>1)&(f>4)]=3; K[on&(sl>.9)&(ab<.8)]=5; K[(sl>1.)&T]=6; K[(T)&(H>f+3)&(H>7)]=6; K[(H>1.2)&(road<1.5)]=1
    wt=np.zeros(X.shape); wt=np.where((K==8)&(on|(wW>.5))&(cb*0+dn>1.1)&(hsh(cell,k,2)<.62)&(sl<.12),215,wt); wt=np.where((wW>.5)&(K==8)&(b>1.0)&(hsh(c_,5)<.55)&(sl<.12),215,wt); wt=np.where((K==3)|(K==7),205,wt); wt=np.where(K==9,60,wt)
    np.savez_compressed('outer.npz',H=H.astype('f4'),K=K,wet=wt.astype('u1'),ab=(ab*255).astype('u1'),f=f.astype('f4'),slide=(slide*255).astype('u1'))
    from omap import shade; from PIL import ImageDraw; im=shade(H,.5,OX0,OZ0,1); im.save('om2.png'); from collections import Counter; print(Counter(K.ravel().tolist()),'水の張った田 %.0f m2'%((wt==215).sum()*.25),H.max())
