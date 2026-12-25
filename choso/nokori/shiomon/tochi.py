"""塩門の峠：0.5m の細かい地面。世界座標（+x 東、+z 南）。python tochi.py [出す npz]  import すると H・KD・各層の印。
仕事の流れ：潮の畑で濃くした塩水 → 天秤で担いで岩の上へ → 茨の壁の上から垂らす → 壁の下の樋 → 溜め → 釜屋 → 秤屋 → 塩蔵 → 綱で浜へ → 舟"""
import sys,os,json,zlib,math,numpy as np
from scipy.ndimage import gaussian_filter
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
G='/home/user/project_CLEF/choso/game/assets/world/height.bin'
N=2561;b=np.frombuffer(zlib.decompress(open(G,'rb').read(),-15),np.uint8);n2=N*N;z=b[:n2].astype(np.int64)|(b[n2:2*n2].astype(np.int64)<<8);d=(z>>1)^-(z&1);HC=(np.cumsum(np.cumsum(d.reshape(N,N),0),1)&65535)*640/65535-64
X0,Z0,X1,Z1,ST=-938.,1518.,-778.,1704.,.5;nx,nz=int((X1-X0)/ST)+1,int((Z1-Z0)/ST)+1;xs=X0+np.arange(nx)*ST;zs=Z0+np.arange(nz)*ST;X,Z=np.meshgrid(xs,zs)
def coarse(x,z):
    u=(np.asarray(x)+2560)/2;v=(np.asarray(z)+2560)/2;i=np.minimum(u.astype(int),N-2);j=np.minimum(v.astype(int),N-2);f=u-i;g=v-j;return np.where(f+g<1,HC[j,i]+(HC[j,i+1]-HC[j,i])*f+(HC[j+1,i]-HC[j,i])*g,HC[j+1,i+1]+(HC[j+1,i]-HC[j+1,i+1])*(1-f)+(HC[j,i+1]-HC[j+1,i+1])*(1-g))
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def noise(sc,seed): r=np.random.default_rng(seed).normal(size=(nz,nx));g=gaussian_filter(r,sc/ST,mode='reflect');return g/g.std()
E0=coarse(X,Z);H=gaussian_filter(E0,.9/ST);W=np.zeros((nz,nx));KD=np.zeros((nz,nx),np.uint8);WET=np.zeros((nz,nx),np.uint8)
# ---- 岩：固い層と柔い層が2.6mごと。急な所だけ、棚と庇に刻む
gz,gx=np.gradient(H,ST);sl=np.hypot(gx,gz);kr=S(1.0,1.8,gaussian_filter(sl,1.));KT=1.9+.9*S(-.6,.8,noise(16,2));w1=.42*noise(7,3)+.13*noise(1.6,4);w2=.36*noise(9,13)+.12*noise(1.4,14)
def tana(h,kt,wv,a,b_): t=h/kt+wv;f=t-np.floor(t);return (np.floor(t)+S(a,b_,f)-wv)*kt
mx=S(-.35,.5,noise(6,6));st=tana(H,3.1,w1,.42,.78)*mx+tana(H,1.7,w2,.35,.85)*(1-mx);av=S(-1.1,.3,noise(4.5,7))      # 棚の厚さは二通り。所々は、崩れて棚が無い
k_=kr*.78*av;H=H*(1-k_)+st*k_+kr*(.16*noise(.8,5)+.22*noise(2.4,15));W=np.maximum(W,S(.02,.4,kr));KD[kr>.5]=6
def put(m,y,kind=0,wt=1.):
    """m 0〜1 の重みで y へ。kind は半分より内だけ"""
    global H,W
    H=H*(1-m)+y*m;W=np.maximum(W,S(0,.25,m));KD[m>.5]=kind
def inside(P):
    P=np.array(P,float);r=np.zeros((nz,nx),bool);j=len(P)-1
    for i in range(len(P)): a,b_=P[i],P[j];r^=((a[1]>Z)!=(b_[1]>Z))&(X<(b_[0]-a[0])*(Z-a[1])/(b_[1]-a[1]+1e-9)+a[0]);j=i
    return r
from scipy.ndimage import distance_transform_edt as edt
def sd(M): return (edt(M)-edt(~M))*ST          # 内が正
def rect(cx,cz,w,l,a):    # w は横、l は奥行き。a は yaw（game と同じ：正面 +z を a だけ回す）
    c,s=math.cos(a),math.sin(a);return [(cx+u*c+v*s,cz-u*s+v*c) for u,v in((-w/2,-l/2),(w/2,-l/2),(w/2,l/2),(-w/2,l/2))]
def dai(P,y,kind,e=.6): put(S(-e,0,sd(inside(P))),y,kind)
def along(P,k=3,dz=.15):
    P=np.array(P,float);s=np.r_[0,np.cumsum(np.hypot(np.diff(P[:,0]),np.diff(P[:,1])))];u=np.linspace(0,s[-1],max(2,int(s[-1]/dz)));return np.stack([PchipInterpolator(s,P[:,i])(u) for i in range(P.shape[1])],1)
GP=np.c_[X.ravel(),Z.ravel()]
def michi(P,w,kind,e=1.2,cut=0):
    q=along(P);dd,i=cKDTree(q[:,:2]).query(GP,distance_upper_bound=w/2+e+1);i=np.minimum(i,len(q)-1);dd=dd.reshape(nz,nx);y=q[i,2].reshape(nz,nx);m=1-S(w/2,w/2+e,dd)
    if cut: m=m*(H>y)
    put(m,y,kind);return q
# ---- 1 潮の畑（床 +0.9、畦の上 +2.95＝満ち 2.75 でも細い道が残る）。岸に沿って少し曲がった、大きさの違う九枚。角の点を動かして形を決める
ND={(0,0):(-909.5,1624.6),(1,0):(-898.4,1626.2),(2,0):(-887.8,1625.2),(3,0):(-875.4,1627.4),(0,1):(-911.6,1636.4),(1,1):(-899.2,1637.6),(2,1):(-886.6,1636.8),(3,1):(-874.2,1637.2),
    (0,2):(-911.0,1649.4),(1,2):(-898.6,1648.2),(2,2):(-887.4,1647.4),(3,2):(-878.6,1645.4),(0,3):(-907.2,1660.2),(1,3):(-897.0,1660.8),(2,3):(-886.4,1657.0)}
PAN=[(c,r) for r in range(3) for c in range(3) if (c+1,r+1) in ND and (c,r+1) in ND];q4=lambda c,r:[ND[c,r],ND[c+1,r],ND[c+1,r+1],ND[c,r+1]]
u=np.zeros((nz,nx),bool)
for c,r in PAN: u|=inside(q4(c,r))
hb=.72+.16*noise(3.,21)                                                                          # 畦の半分の幅 0.55〜1.0m
put(S(-3.0,-.7,sd(u)),2.95+.05*noise(1.5,22),8)
for n,(c,r) in enumerate(PAN):
    M=sd(inside(q4(c,r)));k=S(-.25,.35,M-hb);y=.84+.035*n%.21+.05*noise(.8,40+n);put(k,y+.014*np.sin((X*math.cos(n*1.3)+Z*math.sin(n*1.3))*5.5),0);WET[k>.9]=60+45*(n%4)
# 浜子の筋：畑の床に、舟の形に掻いた溝。上の干し棚からだけ形になる。座る所は十一、三つは空けてある
BC=(-892.6,1641.8);BA=.62;bu=(X-BC[0])*math.sin(BA)+(Z-BC[1])*math.cos(BA);bv=(X-BC[0])*math.cos(BA)-(Z-BC[1])*math.sin(BA);bw=4.3*np.clip(1-np.abs(bu/12.6)**2.3,0,1);yk=(np.abs(bu)<12.6)&(H<1.4)
mz=np.where(yk,np.exp(-((np.abs(bv)-bw)/.34)**2)*(bw>.15),0);nn_=np.where(yk&(np.abs(bv)<bw-.8),np.exp(-(((bu+60)%4.4-2.2)/.22)**2),0);H-=.2*mz+.08*nn_;WET[mz>.3]=220;KD[mz>.3]=7;KD[nn_>.5]=7
SEKI=[(BC[0]+u_*math.sin(BA)+v_*math.cos(BA),BC[1]+u_*math.cos(BA)-v_*math.sin(BA)) for u_,v_ in((-8.6,0),(-5.6,-1.7),(-5.6,1.7),(-2.2,-2.2),(-2.2,2.2),(2.2,-2.2),(2.2,2.2),(5.6,-1.7),(5.6,1.7),(8.6,0),(0,0))]
# 畦の背：どの畦も、幅 1.1m 以上・高さ 2.9m 以上を保つ（満ち潮 2.75m で切れるのは、下の崩れた二か所だけ）
EDG={tuple(sorted((a_,b_))) for c_,r_k in PAN for a_,b_ in(((c_,r_k),(c_+1,r_k)),((c_,r_k+1),(c_+1,r_k+1)),((c_,r_k),(c_,r_k+1)),((c_+1,r_k),(c_+1,r_k+1)))};dz_=np.full((nz,nx),99.)
for a_,b_ in EDG: A_,B_=np.array(ND[a_]),np.array(ND[b_]);t_=np.clip(((X-A_[0])*(B_[0]-A_[0])+(Z-A_[1])*(B_[1]-A_[1]))/((B_-A_)**2).sum(),0,1);dz_=np.minimum(dz_,np.hypot(X-A_[0]-t_*(B_[0]-A_[0]),Z-A_[1]-t_*(B_[1]-A_[1])))
se=2.93+.035*noise(1.5,22);k=(dz_<1.5)&(H<se-S(.62,1.35,dz_)*2.2);H=np.where(k,se-S(.62,1.35,dz_)*2.2,H);KD[(dz_<.7)]=8;W=np.maximum(W,1-S(.9,1.5,dz_))
KUZURE=[(-893.2,1637.2),(-898.9,1654.4)]                                                          # 崩れた畦が二か所。満ちると、そこだけ切れる
for x,z in KUZURE: k=1-S(1.,2.2,np.hypot(X-x,Z-z));put(k*.9,1.7,7)
# ---- 2 浜の石の台（+3.6）と、舟を引き上げる石の坂
KISHI=[(-882.5,1656.4),(-879.6,1648.5),(-870,1643.5),(-860,1644),(-858.5,1653),(-862.5,1661.5),(-871,1664),(-878.6,1662.6)];dai(KISHI,3.6,10,1.0)
FUNA=[(-898,1678,-.5),(-891,1671,1.2),(-884,1664,3.1),(-880,1660,3.6)];michi(FUNA,5.,10,1.4)
# ---- 3 主の道（導きの光の通る所）
MICHI=[(-880,1660,3.6),(-875,1655,3.6),(-868,1648.4,3.6),(-863.4,1640,3.5),(-860,1630,3.8),(-853,1616,5.8),(-846.4,1603,8.0),(-840.6,1590,10.1),(-837.2,1580,11.0),(-833.6,1571.6,10.9),(-830,1566,10.2),(-828,1560,9.7),(-825.4,1555,9.6),(-820,1550.4,9.5),(-810,1546,9.5)]
AZE=[(-863.4,1639,3.5),(-873.4,1637.4,2.95)];michi(AZE,2.,8,1.)
# ---- 台：釜屋・溜め・家三軒・秤屋・塩蔵・上の干し棚
dai([(-841.5,1586.5),(-836,1583.6),(-822.3,1589.2),(-819.6,1598.6),(-831,1604.6),(-838.6,1601.6),(-840.4,1594)],10.3,2,.7)      # 釜屋の庭
KAMA=rect(-829,1595.6,15,12,-.38);dai(KAMA,10.4,4,.5)
dai([(-826,1563.5),(-814,1565),(-814,1571.5),(-826,1571.5)],9.9,2,1.)
TAME=[(-824.2,1571.4),(-818.6,1571.8),(-818.9,1582),(-824.4,1581.8)];dai(rect(-821.4,1576.8,8.4,13.2,0),10.2,10,.8);dai(TAME,7.9,5,.45)   # 塩水の溜め（縁 10.2、底 7.9）
MISE=[(-847.4,1606.8,7.75),(-849.4,1604.0,8.35),(-850.4,1600.4,9.2),(-850.4,1595,10.4),(-850,1588.6,11.7),(-845.4,1582.4,12.1),(-838.4,1578.6,11.1)];michi(MISE,3.,10,.45)     # 掘った家の前の上の道
dai([(-835,1588.5),(-826.5,1587.5),(-825.4,1583),(-825.4,1571),(-824.6,1566.4),(-829,1564),(-835,1572)],10.45,2,1.3)      # 門の手前：道と溜めの間を、荷を下ろす平らな場に（元の岩の瘤は削った）
michi(MICHI[3:],4.4,1,1.1)
IE=[(-856,1601.4,9.2),(-856,1594.8,10.6),(-855.8,1588.2,12.0)]
for x,z,y in IE: dai(rect(x,z,5.4,6.8,math.pi/2),y,4,.4)
for (x,z,y),b_ in zip(IE,(9.15,10.42,11.9)): dai(rect(x+4.35,z,4.4,1.9,math.pi/2),b_,2,.5)      # 戸口の前の踏み場
HAK=rect(-867,1612.6,9.4,7.4,-.32);dai(HAK,8.6,4,.45);dai(rect(-865.6,1616.8,9,2.6,-.32),8.55,10,.45)
michi([(-849.6,1604.6,8.3),(-855.5,1608.2,8.5),(-862,1611,8.6)],2.6,1,.6);michi([(-855.6,1621.4,5.0),(-860.4,1618.9,7.3),(-863,1617.4,8.5)],2.4,10,.45)
dai(rect(-881.1,1609.9,8,5.4,.42),13.42,2,.6);KURA=rect(-885.4,1605.2,10,8.4,.42);dai(KURA,13.5,4,.45);michi([(-871,1615.4,8.6),(-876.4,1615,10.9),(-881.6,1611.4,13.4)],2.2,10,.45)
UE=[(-880.2,1611.0,13.45),(-877.4,1609.2,13.9),(-875.4,1605.8,15.2),(-870.4,1602.6,16.8),(-867.4,1601.2,17.4),(-866.1,1599.8,17.5),(-867.2,1598.6,17.6),(-874,1598.1,20.9),(-880.0,1597.5,24.2),(-881.7,1596.2,24.3),(-880.5,1595.0,24.4),(-874.6,1593.0,28.1),(-868.8,1590.6,31.2),(-864.4,1587.2,33.6)]
HOSHI=rect(-864.6,1583.6,13,8.6,.3);dai(HOSHI,33.6,2,.8);michi(UE,2.0,10,.45)
KABE_A=.089;kz=lambda x:1560+(x+825)*KABE_A;KABE=[(-838.6,-792)]
WATARI=[(-859,1581,33.6),(-853.6,1574,31.4),(-847.8,1567,28.2),(-843.4,1562.6,25.3),(-840.4,1560.0,23.6),(-838,1558.9,23.5)];michi(WATARI,1.8,10,.5)
# ---- 茨の壁の足もと：前後に樋の溝（幅1.2m、深さ0.6m）
dai([(-832,1557),(-831.4,1552),(-828.6,1546.6),(-822,1543.4),(-815,1546),(-814,1556)],9.55,2,1.8)                                   # 門の外の前庭
q=np.array([(x,kz(x)) for x in np.arange(-836,-794,.2)]);dw=(Z-(1560+(X+825)*KABE_A));ins=(X>-832.5)&(X<-797.6);put(S(5.6,4.4,abs(dw)) if 0 else (1-S(4.4,6.2,abs(dw)))*S(-835,-831,X)*(1-S(-799.4,-795.6,X)),9.55,2)
for s_ in(-1,1): k=(1-S(.6,1.1,abs(dw-s_*3.4)))*S(-831.6,-830.6,X)*(1-S(-800,-799,X))*S(2.7,3.3,abs(X+828));WET[k>.4]=205     # 木の樋の下と脇は、滴りでいつも濡れている
michi(MICHI[-5:],4.0,1,.5)
MIZO=[(-820.5,1565.0,9.1),(-820.8,1567,8.9),(-821.4,1571.4,8.7)];michi(MIZO,.9,3,.4)
# ---- 外からの道
NISHI=[(-936,1531.6,3.4),(-920,1530,3.6),(-905,1532.4,4.3),(-885,1533.4,5.7),(-865,1532.6,6.9),(-848,1530.4,7.8),(-837.4,1530.6,8.9),(-829.6,1536,9.4),(-822.6,1545.6,9.6),(-818,1552,9.5)];michi(NISHI,3.6,1,1.6)
HIGASHI=[(-812,1680,5.0),(-830,1673,4.1),(-838,1662.6,3.7),(-845.6,1657,3.7),(-847.4,1645,5.6),(-844.6,1632,6.6),(-843.4,1618,7.5),(-843.6,1608.6,7.8)];michi(HIGASHI,1.8,6,.8)
# ---- 灰塚（釜屋の南。捨てた年月の分だけ高い）
# 安息角（約34度）の円い裾：崖に寄りかかって積もる。道の上へは出ない
r_=np.hypot(X+835.0,(Z-1609.4)*.94);mi_=np.min([np.hypot(X-a,Z-c_) for a,c_,_ in along(MICHI[3:9])[::6]],0);niwa=sd(inside([(-841.5,1586.5),(-836,1583.6),(-822.3,1589.2),(-819.6,1598.6),(-829.5,1603.9),(-836.6,1602.9),(-839.4,1600.8),(-840.4,1594)]))
hc=13.1-.67*r_+.16*noise(1.1,61)+.10*noise(2.6,62)-2.6*(1-S(1.9,3.6,mi_))-3.*S(-.6,.6,niwa);k=hc-H;H=np.where(k>0,hc,H);KD[k>.12]=12;W=np.maximum(W,S(-.1,.25,k))
# 人の歩く所：谷の底の、平らな塩の土。草は道の脇の溜まりだけに残る
SATO=[(-884,1664),(-876,1640),(-874,1622),(-862,1618),(-852,1606),(-848,1583),(-838,1570),(-833,1552),(-815,1544),(-796,1552),(-797,1566),(-815,1586),(-822,1604),(-840,1612),(-846,1640),(-846,1656),(-866,1666)]
g3=np.hypot(*np.gradient(gaussian_filter(H,1.),ST));fumi=inside(SATO)&(KD==0)&(g3<.62)&(noise(2.6,81)>-.55);KD[fumi]=2;W=np.maximum(W,fumi*.3)
# 轍：塩の車が通る二本（間は1.36m）。門の口から浜まで、西の荷車道も
for P_,a_ in((MICHI[1:-2],1.),(NISHI,.8)):
    q=along(P_,dz=.12);t_=np.gradient(q[:,:2],axis=0);t_/=np.hypot(*t_.T)[:,None];dd,ii_=cKDTree(q[:,:2]).query(GP,distance_upper_bound=3.2);ii_=np.minimum(ii_,len(q)-1);sd_=((GP[:,0]-q[ii_,0])*t_[ii_,1]-(GP[:,1]-q[ii_,1])*t_[ii_,0]).reshape(nz,nx);dd=dd.reshape(nz,nx);ww=.72+.10*noise(3.,91);ru=np.exp(-((np.abs(sd_)-ww)/.24)**2)*(dd<2.2)*np.clip(.75+.5*noise(2.2,92),.15,1.2)*a_
    H-=.105*ru*np.isin(KD,(1,2,10));H+=.03*np.exp(-(sd_/.35)**2)*(dd<1.)*(KD==1)*a_;KD[(ru>.62)&np.isin(KD,(1,2))]=7;WET[(ru>.62)]=np.maximum(WET[(ru>.62)],90)
# 縁と、踏まれた面の小さなうねり
fl=np.isin(KD,(1,2,12));H+=fl*np.where(KD==1,.32,1.)*(.035*noise(.9,7)+.05*noise(2.8,8));WET[(H<3.0)&(W>.3)&(KD!=8)]=np.maximum(WET[(H<3.0)&(W>.3)&(KD!=8)],120)
from scipy.ndimage import maximum_filter,minimum_filter
g2=np.hypot(*np.gradient(H,ST));sa=maximum_filter(H,9)-minimum_filter(H,9);kyu=(g2>1.6)&np.isin(KD,(1,2,4,8,10));KD[kyu&(sa<4.2)]=5;KD[kyu&(sa>=4.2)]=6                # 人の積んだ石垣は4m まで。それより高い切り口は岩
from scipy.ndimage import binary_closing,binary_opening,label;m5=binary_opening(binary_closing(KD==5,np.ones((3,3)),2),np.ones((3,3)));lb,nl=label(m5);ar=np.bincount(lb.ravel());m5&=ar[lb]>=60;KD[(KD==5)&~m5]=6;KD[m5&np.isin(KD,(0,2,6,7,10))&(g2>1.)]=5;KD[(KD==5)&(gaussian_filter(g2,1.)<.85)]=2     # 石垣は、続いた一枚だけ（細切れの筋を残さない）
edge=np.minimum.reduce([X-X0,X1-X,Z-Z0,Z1-Z]);W*=S(0,5,edge);w=np.where(W>.01,W,0.)
def at(x,z,F=None):
    F=H if F is None else F;i=(x-X0)/ST;j=(z-Z0)/ST;a,b_=int(i),int(j);f,g=i-a,j-b_;return float((F[b_,a]*(1-f)+F[b_,a+1]*f)*(1-g)+(F[b_+1,a]*(1-f)+F[b_+1,a+1]*f)*g)
if __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else 'fine/shio_shiomon.npz';HO=np.where(w>0,H,np.nan).astype('f4');np.savez_compressed(out,h=HO,x0=X0,z0=Z0,step=ST,w=w.astype('f4'),kind=np.where(w>.05,KD,0).astype('u1'),wet=np.where(w>.05,WET,0).astype('u1'),michi=np.concatenate([along(P,dz=1.)[:,:2] for P in(FUNA,MICHI)]).astype('f4'),michi_kesu=np.array([-905,1555,-785,1685],'f4'))      # 導きの道（tools/yaku_michi1b.py が読む）：この四角の前の道の絵を消し、この線を道に数える
    print('描いた㎡',int((w>.05).sum()*ST*ST),os.path.getsize(out)//1024,'KB')
    for n,P in dict(畑=[(*ND[0,1],0),(*ND[1,1],0),(*ND[2,1],0),(*ND[3,1],0)],舟の坂=FUNA,主の道=MICHI,家の前=MISE,上へ=UE,岩の上=WATARI,西=NISHI,東=HIGASHI).items():
        q=along(P,dz=.5);y=np.array([at(a,c) for a,c,_ in q]);ds=np.hypot(np.diff(q[:,0]),np.diff(q[:,1]));gr=np.diff(y)/ds;print(n,'長さ',round(ds.sum()),'高さ',round(y[0],1),'→',round(y[-1],1),'いちばん急',round(float(np.abs(gr).max()),2),'0.7超',int((abs(gr)>.7).sum()),'幅の内の横の傾き',round(float(np.median([abs(at(a+.7,c)-at(a-.7,c))/1.4 for a,c,_ in q])),2))
