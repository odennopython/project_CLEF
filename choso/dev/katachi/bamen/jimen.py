#!/usr/bin/env python3
"""始まりの道の地面の形（docs/81 §30）：jimen.py <dump.json（jimen_yomu.cjs の出力）> [確かめの画]　→ jimen.bin
0.5m の高さの升に足す差（i16、65535 が 640m）と、地面の種類（255＝元のまま）。awase.mjs が、組み立ての時に fine.bin と置き物の両方へ当てる。
足す形：岩の層の段・雨の溝・崩れた縁・根元に溜まった土・踏まれて窪んだ道。拠点・品・鐘・人の作った物の足もとは 0"""
import json,sys,os,re,zlib,hashlib,numpy as np
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__)); D=json.load(open(sys.argv[1])); X0,Z0,nx,nz=(D[k] for k in('X0','Z0','nx','nz')); H=np.array(D['H']).reshape(nz,nx); C=np.array(D['C']).reshape(nz,nx); FI=np.array(D['fine']).reshape(nz,nx)>0
xs=X0+np.arange(nx)/2; zs=Z0+np.arange(nz)/2; X,Z=np.meshgrid(xs,zs); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); G=lambda a,s:nd.gaussian_filter(a,s*2,mode='nearest')
rng=np.random.default_rng(7); TB=rng.random((256,256))
def vn(x,z):
    i=np.floor(x).astype(int);j=np.floor(z).astype(int);u=x-i;v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);a=lambda p,q:TB[(j+q)&255,(i+p)&255];return (a(0,0)*(1-u)+a(1,0)*u)*(1-v)+(a(0,1)*(1-u)+a(1,1)*u)*v
fb=lambda f,o=0:(vn(X*f+o,Z*f+o*1.7)+.5*vn(X*f*2.1+o+9,Z*f*2.1)+.25*vn(X*f*4.3,Z*f*4.3+o+3))/1.75
def iwakire(g,o):   # 割れた岩の塊：不揃いの升ごとに、面の高さと傾きが違う
    b=np.full(H.shape,1e9); v=np.zeros_like(b); x=X/g+.35*vn(X*.7+o,Z*.7); z=Z/g+.35*vn(X*.7,Z*.7+o); i0=np.floor(x).astype(int); j0=np.floor(z).astype(int)
    for i in(-1,0,1):
        for j in(-1,0,1):
            I=i0+i;J=j0+j; a=TB[(J+o)&255,I&255]; c=TB[(J+o+91)&255,(I+37)&255]; dx=x-I-a; dz=z-J-c; dd=dx*dx+dz*dz; m=dd<b; h9=TB[(J+o+13)&255,(I+171)&255]-.5+(a-.5)*dx*.5+(c-.5)*dz*.5; b=np.where(m,dd,b); v=np.where(m,h9,v)
    return v
tan=lambda h:np.hypot(np.gradient(h,.5,axis=1),np.gradient(h,.5,axis=0))
# ---- 動かさない覆い
NAT=re.compile(r'(boulder|greyrock|mossrock|rock\d|shorerock|log_|stub|coral|driftwood|slab_a|shoe_one|fish_bone|bones|shell_heap|tree_a)')
W=np.ones_like(H)
def nuku(x,z,r,s):
    global W; W=np.minimum(W,sm(r,r+s,np.hypot(X-x,Z-z)))
for k,i,x,y,z,s,r,h,dy,a in D['O']:
    if NAT.match(k) : continue
    if k.startswith('hama_suna'): continue     # 浜の丘は、下の覆い（浜の口）でまとめて外す
    if dy>1.6 or y>999: continue               # ほかの物の上に載っている物
    nuku(x,z,min(r,15)*(.8 if r>4 else 1)+.6,1.8 if r>1.2 else 1.5)
for q in D['Q']:
    n,k,x,z,r,*y=q
    if k=='items': nuku(x,z,1.6,2)
    elif k in('doors','talk','npc'): nuku(x,z,2.2,2)
    elif k=='foes' and y and y[0] is not None: nuku(x,z,1.2,1.5)
for b in D['B']: nuku(b[1],b[2],5.5,3)
nuku(-1104.8,2071,3.5,3)   # やぐらの射手の居る棚
for l in D['L']: nuku(l[0],l[2],.9,1.2)
W*=sm(.5,7,nd.distance_transform_edt(np.pad(FI,1))[1:-1,1:-1]/2)                 # 升の外の縁は、元の面へ戻す
W*=1-nd.gaussian_filter((nd.binary_dilation(np.isin(C,(1,3,4,10)),iterations=3)).astype(float),1.2)   # 石積み・石畳・土間
mura=(X>-1192)&(X<-1112)&(Z<2012); W*=1-nd.gaussian_filter(mura.astype(float),3)       # 村の段々
# 浜：掘り込んだ砦の口と桟橋の中は触らない
W*=sm(0,.22,np.hypot((X+1140)/25,(Z-2178)/33)-1+.5*(vn(X*.09,Z*.09)-.5))
mizu=sm(-.9,.0,H)                                        # 水の道の底は動かさない
W=np.clip(W,0,1)
# ---- 道（踏まれた筋）。元の道と、鐘から やぐらの丘の上まで（いちばん緩い筋を探す）
P=[(-1147,2150),(-1144.5,2139),(-1141,2128),(-1141.5,2110),(-1144,2101),(-1146.5,2092),(-1148,2078),(-1150,2066),(-1153,2050),(-1155,2036),(-1159,2026),(-1164,2020)]
def nurui(h,a,b,lim=.95):   # 坂の緩い方を選ぶ道すじ（ダイクストラ）
    import heapq; st=1; ia=lambda p:(int(round((p[1]-Z0)*2)),int(round((p[0]-X0)*2))); s,e=ia(a),ia(b); T=G(h,.6); d={s:0};fr={};q=[(0,s)]; N8=[(i,j,np.hypot(i,j)/2) for i in(-2,-1,0,1,2) for j in(-2,-1,0,1,2) if (i or j) and np.gcd(i,j)==1]
    while q:
        c,k=heapq.heappop(q)
        if k==e:break
        if c>d[k]:continue
        for i,j,l in N8:
            m=(k[0]+i,k[1]+j)
            if not(2<m[0]<nz-3 and 2<m[1]<nx-3):continue
            g=abs(T[m]-T[k])/l; w=c+l*(1+(g/.45)**3+ (40*(g-lim) if g>lim else 0)+5*(1-W[m]))
            if w<d.get(m,1e9): d[m]=w;fr[m]=k;heapq.heappush(q,(w,m))
    o=[e]
    while o[-1]!=s:o.append(fr[o[-1]])
    return [(X0+j/2,Z0+i/2) for i,j in o[::-1]]
oka=nurui(H,(-1147,2084),(-1095,2080)); oka=[oka[i] for i in range(0,len(oka),5)]+[oka[-1]]; yumi=nurui(H,(-1095,2080),(-1104.8,2071)); yumi=yumi[::4]+[yumi[-1]]
def kyori(P,am=.7):
    P=np.array(P,float); dm=np.full(H.shape,1e9)
    wx=X+am*(vn(X*.21,Z*.21+40)-.5)*2; wz=Z+am*(vn(X*.21+70,Z*.21)-.5)*2
    for a,b in zip(P[:-1],P[1:]):
        v=b-a; t=np.clip(((wx-a[0])*v[0]+(wz-a[1])*v[1])/(v@v+1e-9),0,1); dm=np.minimum(dm,np.hypot(wx-a[0]-v[0]*t,wz-a[1]-v[1]*t))
    return dm
dm=kyori(P); do=np.minimum(kyori(oka,.35),kyori(yumi,.3)); dP=np.minimum(dm,do)
# ---- 1 粗い三角を均す（自然の斜面だけ）
S0=tan(G(H,1.2)); W*=1-nd.gaussian_filter(((S0>1.75)&(np.hypot(X+1092,Z-2078)>34)&(np.hypot(X+1228,Z-2074)>30)).astype(float),3)       # 元から切り立つ崖は触らない
h=H.copy(); w0=sm(.22,.5,S0)*W; h=h+(G(H,1.8)-h)*w0
# 大きな張り出しと谷：丸い丘を、背と谷の有る形へ
yoko=(fb(.085,21)-.5)*2; tate=1-np.abs(2*vn(X*.11+1.4*vn(X*.05,Z*.05),Z*.11+61)-1); wk=sm(.35,.8,S0)*(1-.9*sm(5,2,do)); h=h+(2.6*yoko-2.1*np.clip(tate-.62,0,1)/.38*sm(.3,.6,vn(X*.05+8,Z*.05)))*wk*np.minimum(S0,1.1)*W
# ---- 2 岩の層：厚さの違う棚。斜面だけ。所々は崩れて消える
q=h+.055*X+.03*Z+80+3.0*vn(X*.030+9,Z*.030)+1.3*vn(X*.11,Z*.11+3)+.35*vn(X*.45+4,Z*.45); th=np.array([2.6,1.1,3.4,1.6,2.9,.9,3.8,1.3,2.4,1.4]*12); cu=np.concatenate([[0],np.cumsum(th)])-20
L=np.clip(np.searchsorted(cu,q)-1,0,len(th)-1); t=(q-cu[L])/th[L]; hard=TB[L%256,5]*.25+.85
f=.26*t+.74*sm(.60,.86,t)                             # 棚は緩く、段の顔は急
nokori=.25+.75*sm(.26,.46,vn(X*.075+L*7.3,Z*.075+L*3.1))     # 筋ごとに、残る所と崩れた所
w1=sm(.38,.75,S0)*(1-.93*sm(3.6,1.5,do))*(1-.8*sm(3,1.2,dm))
dan=(f-t)*th[L]*nokori*hard*w1; h=h+dan*W; h=h+(.45*(fb(.33,51)-.5)+.62*iwakire(2.6,5)+.30*iwakire(1.3,60))*sm(.6,1.1,tan(h))*(1-.9*sm(3.6,1.5,do))*W
# ---- 3 雨の溝：水の集まる筋を、傾きに沿って何度も掘る
def nagare(h,it=0):
    n=h.size; hh=(h+.55*vn(X*.55+it*7.3,Z*.55+it*3.7)+.12*rng.random(h.shape)).ravel(); o=np.argsort(-hh); J=np.arange(n).reshape(h.shape); best=np.full(n,-1); bs=np.zeros(n); B=hh.reshape(h.shape); 
    for i,j in((0,1),(1,0),(0,-1),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1)):
        s=(B-np.roll(B,(-i,-j),(0,1)))/(.5*np.hypot(i,j)); k=np.roll(J,(-i,-j),(0,1)); m=(s.ravel()>bs); bs[m]=s.ravel()[m]; best[m]=k.ravel()[m]
    A=np.ones(n); bl=best.tolist(); A=A.tolist()
    for i in o.tolist():
        if bl[i]>=0: A[bl[i]]+=A[i]
    return np.array(A).reshape(h.shape),bs.reshape(h.shape)
h1=h.copy(); lim=(.35+.95*sm(.3,.9,S0))
for it in range(14):
    A,s=nagare(h,it); d=.036*np.sqrt(np.clip(A-14-30*vn(X*.2,Z*.2+3),0,1600))*np.minimum(s,1.3)*sm(.06,.35,s); d=nd.gaussian_filter(d,.8); h=h-d*W*mizu*(1-.85*sm(2.6,1.2,dP)); h=np.maximum(h,h1-lim*W)
    c=nd.gaussian_filter(h,.8)-h; h=h+.12*c*W*sm(1.9,2.8,tan(h))       # 立ちすぎた溝の壁は崩れる
mizo=np.clip(h1-h,0,9)
# ---- 4 平らな所：砂の下から覗く岩の縁（片側が切れ、片側は砂に沈む）、低い起伏
hira=sm(.40,.18,S0)*sm(.25,.7,H)
def fuchi(f,o,hi,am,cut):
    n=fb(f,o)-.5; g=np.hypot(np.gradient(n,.5,axis=1),np.gradient(n,.5,axis=0))+.004; d=n/g+.55*(vn(X*.8+o,Z*.8)-.5)+.25*(vn(X*2.1,Z*2.1+o)-.5); a=sm(cut,cut+.12,vn(X*.045+o*3,Z*.045+o))*(.5+.5*vn(X*.35,Z*.35+o)); up=sm(-.25,.30,d)*np.exp(-np.maximum(d,0)/hi); up2=sm(1.3,1.8,d+.5*(vn(X*.6+o,Z*.6+5)-.5))*np.exp(-np.maximum(d,0)/hi)
    return am*a*(up+.7*up2),a*np.exp(-np.abs(d-.5)/.8)
e1,r1=fuchi(.032,11,6.5,.80,.18); e2,r2=fuchi(.05,37,4.5,.55,.32); e1*=sm(7,16,dP); e2*=sm(6,13,dP); r1*=sm(7,16,dP); r2*=sm(6,13,dP); mi=1-.88*sm(3.4,1.6,dP);      # 道のそばは、下で置く縁だけにする（砂の山が道を塞いで見えた）
# 道の脇に置く岩の縁（折れ線、左が高い側、高さ）。道をまたぐ所は、踏まれて切れている
IWA=[([(-1127,2114),(-1134,2111.5),(-1139,2112.5),(-1146,2110),(-1153,2112)],1.15),([(-1125,2095),(-1131,2091),(-1137,2093.5)],.8),([(-1149,2093),(-1155,2089),(-1163,2091)],.75),([(-1137,2072),(-1143,2069.5),(-1149,2070.5),(-1157,2067)],.85),([(-1161,2055),(-1165,2047),(-1163,2039),(-1167,2032)],1.0),([(-1143,2047),(-1146,2040),(-1143,2033),(-1145,2025)],.8),([(-1127,2084),(-1124,2077),(-1126,2071)],.8),([(-1133,2136),(-1139,2131),(-1146,2133.5),(-1153,2130)],.9)]
for a9,(P9,am) in enumerate(IWA):
    p=np.array(P9,float); wx=X+1.5*(vn(X*.33+a9*9,Z*.33)-.5)+.6*(vn(X*1.1,Z*1.1+a9*5)-.5); wz=Z+1.8*(vn(X*.30,Z*.30+a9*7)-.5)+.7*(vn(X*1.0+a9*3,Z*1.0)-.5); bd=np.full(H.shape,1e9); sd=bd.copy(); tt=np.zeros_like(bd); L9=np.hypot(*np.diff(p,axis=0).T); al=np.concatenate([[0],np.cumsum(L9)])
    for a,b,l,s0 in zip(p[:-1],p[1:],L9,al):
        v=(b-a)/l; t0=(wx-a[0])*v[0]+(wz-a[1])*v[1]; t1=np.clip(t0,0,l); dd=np.hypot(wx-a[0]-v[0]*t1,wz-a[1]-v[1]*t1); m=dd<bd; bd=np.where(m,dd,bd); sd=np.where(m,np.where((wx-a[0])*v[1]-(wz-a[1])*v[0]>0,1,-1)*dd,sd); tt=np.where(m,s0+t0,tt)
    a=sm(0,3.5,tt)*sm(al[-1],al[-1]-3.5,tt)*(.55+.45*vn(tt*.5+a9*4,tt*0+a9)); hi=5.5; ex=np.exp(-np.maximum(sd,0)/hi); e=am*a*ex*(.62*sm(-.25,.35,sd)+.38*sm(1.0,1.45,sd+.7*(vn(X*.7+a9,Z*.7)-.5))); u9=e>e1; e1=np.where(u9,e,e1); r1=np.maximum(r1,a*sm(-.9,-.3,sd)*sm(2.3,1.0,sd+1.4*(vn(X*.5,Z*.5+a9*3)-.5)))
led=np.maximum(e1,e2)*sm(.55,.30,S0)*sm(-.2,.3,H)*mi; iwa=np.maximum(r1,r2)*sm(.55,.30,S0)*mi
h=h+led*W+iwa*(.42*iwakire(2.1,21)+.22*iwakire(1.1,40))*W*sm(0,.6,H)
WX,WZ=.93,.37      # 風の向き。砂の筋・波の跡（terrain.js の namiato）・吹きだまりは、みなこの向きに従う
kz=(X*WX+Z*WZ)/6.2+1.9*vn(X*.045+3,Z*.045)+.55*vn(X*.17,Z*.17+8); kt=kz-np.floor(kz); suji=np.where(kt<.80,np.clip(kt/.80,0,1)**1.5,1-np.clip((kt-.80)/.20,0,1)**.8)-.4     # 風上は緩く、風下は急に落ちる
suji*=.30*sm(.30,.55,vn(X*.05+17,Z*.05))*(.55+.8*vn(-X*WZ*.16+Z*WX*.16+31,X*.03)); h=h+suji*hira*(C!=2)*W*sm(.45,1.0,H)*sm(1.2,4,dP)
uneri=hira*((vn(X*.16+3,Z*.16)-.5)*.34+(vn(X*.42+8,Z*.36)-.5)*.17+(vn(X*1.0,Z*1.0+6)-.5)*.06); h=h+uneri*W*(1-.7*sm(9,2,dP))*sm(.1,.8,H)
# ---- 5 踏まれて窪んだ道：底は平ら、脇に寄せた土、所々に轍
r=1.35+.5*(vn(X*.13,Z*.13+8)-.5); k=sm(r+.75,r-.25,dP); fuka=.30+.16*vn(X*.09+5,Z*.09); lo=G(h,.9); h=h+((lo-fuka-h)*k*.9+.10*np.exp(-((dP-r-1.0)/.42)**2)*(.4+1.2*vn(X*.5,Z*.5+31)))*W*sm(.05,.6,H)
h=h-.05*np.exp(-((np.abs(dP-.62))/.17)**2)*W*sm(.2,.8,H)
# ---- 横へ分かれる細い踏み跡（沈んだ船へ、網の岸へ、舟小屋へ）
FU=[[(-1142,2106),(-1136,2101),(-1130,2099),(-1123.5,2093)],[(-1146.5,2091),(-1153,2087),(-1161,2087),(-1167,2091)],[(-1150,2064),(-1143,2058),(-1137,2054),(-1131,2054)],[(-1142.5,2126),(-1131,2125),(-1119,2131)]]; df=np.minimum.reduce([kyori(q,.9) for q in FU]); kf=sm(.95,.45,df+.35*(vn(X*.7,Z*.7+4)-.5)); h=h-(.11*kf-.05*np.exp(-((df-1.15)/.3)**2))*W*sm(.1,.7,H)
# ---- 6 根元に溜まった土：段の下の隅を埋める
cl=nd.grey_closing(h,footprint=np.hypot(*np.mgrid[-3:4,-3:4])<=3.2); foot=np.clip(G(cl,.35)-h,0,.55)*(.35+.65*vn(X*.3+2,Z*.3+9))*(.2+.8*sm(.3,.6,S0)); h=h+foot*W*(1-k)
d=(h-H); d[~FI]=0; d=np.where(W>.001,d,0)
ds=kyori([(-1159.5,2001.5),(-1162,2005.5),(-1165.5,2012)],.2); d=d+.075*(.35+1.3*vn(X*1.1+6,Z*1.1))*sm(2.4,1.3,ds)     # 村の下の踏み石：土を寄せて半分埋める
# ---- 種類：段の顔と、掘れた岩は岩肌、窪んだ道は踏み固め
T=tan(H+d); K=np.full(H.shape,255,np.uint8); NU=np.clip(255*(.46*k*(.55+.9*vn(X*.21,Z*.21+77))*sm(.7,.4,T)+.30*sm(.12,.45,mizo)*sm(.7,.3,T))*W,0,200).astype(np.uint8); far=np.isin(C,(0,11))&(W>.35)
K[far&(T>.95)&(S0>.35)]=7; K[far&((k>.62)&(np.abs(d)>.03)|(kf>.55))&(T<.5)&(K!=7)]=2
kd=(ds<1.0+.5*(vn(X*.5,Z*.5+17)-.5))&(T<.95); K[kd&(C!=1)&(C!=3)]=2; NU=np.where(kd,np.maximum(NU,(70+70*vn(X*.6+8,Z*.6)).astype(np.uint8)),NU)   # 踏み石の間は、踏まれた土
# ---- 岩の縁の、割れた岩（0.5m の目では角が出ないので、既にある岩の部品を縁に沿って並べる）。js/iwafuchi.js
hh=H+d; gz9,gx9=np.gradient(G(led,.45),.5); gg=np.hypot(gx9,gz9); ST=[]
def oku(cand,sp,fn,mx):
    o=np.argwhere(cand); o=o[rng.permutation(len(o))]; n=0
    for j,i in o:
        x,z=xs[i],zs[j]
        if n>=mx: break
        if any((x-a[1])**2+(z-a[3])**2<sp*sp for a in ST): continue
        q=fn(j,i,x,z); R=.62*q[5]*(1.6 if q[0]=='shorerock_a' else 1); m=np.hypot(X[j-9:j+10,i-9:i+10]-q[1],Z[j-9:j+10,i-9:i+10]-q[3])<=max(R,.5); g=hh[j-9:j+10,i-9:i+10]
        if g.shape!=(19,19): continue
        q[2]=min(q[2],float(g[m].min())+.02)          # 底が、足もとのいちばん低い所より上に出ない（宙に浮く・台座が覗くのを防ぐ）
        if q[2]+HT[q[0]]*q[5]<float(np.median(g[m]))+.06: continue
        ST.append(q); n+=1
    return n
TAIRA=['greyrock_7','greyrock_1','greyrock_4','greyrock_7','greyrock_7','shorerock_a']; HT={'greyrock_7':.5,'greyrock_1':.5,'greyrock_4':.4,'greyrock_5':.4,'slab_a':.8,'shorerock_a':1.2,'boulder_d':.9,'boulder_e':1.0,'greyrock_3':.3,'greyrock_2':.8,'greyrock_6':.8}
def heri(j,i,x,z):
    g=gg[j,i]+1e-6; ux,uz=gx9[j,i]/g,gz9[j,i]/g; n=TAIRA[int(rng.integers(6))]; s=float(rng.uniform(1.5,2.5))*(.42 if n=='shorerock_a' else 1); a=np.arctan2(ux,uz)+rng.normal(0,.16)+(np.pi if rng.random()<.5 else 0); ue=hh[min(nz-1,int(j+uz*2+.5)),min(nx-1,int(i+ux*2+.5))]; return [n,float(x+ux*.25),float(ue+rng.uniform(-.04,.14)-HT[n]*s*.93),float(z+uz*.25),float(a),s,float(-uz*.10+rng.normal(0,.05)),float(ux*.10+rng.normal(0,.05))]
def koro(j,i,x,z):
    n=['greyrock_3','greyrock_5','greyrock_1','boulder_e','greyrock_2','boulder_d'][int(rng.choice(6,p=[.3,.2,.2,.1,.12,.08]))]; s=float(rng.uniform(.55,1.25)); return [n,float(x),float(hh[j,i]-HT[n]*s*rng.uniform(.22,.5)),float(z),float(rng.uniform(0,6.28)),s,float(rng.normal(0,.14)),float(rng.normal(0,.14))]
base=(W>.75)&(dP>2.3)&(hh>.15); kire=vn(X*.19+5,Z*.19)*.7+vn(X*.55,Z*.55+9)*.3>.44; a1=oku(base&kire&(gg>.16)&(led>.08)&(dP<18),1.25,heri,95)+oku(base&kire&(gg>.22)&(led>.12)&(dP<48),1.45,heri,75)     # 縁の岩も、所々で切れる
moto=nd.maximum_filter((T>.95)&(S0>.35),11)&(T<.62)&base&(dP<62)     # 崖や段の足もとへ転がり落ちた石
# 転がった石は群れで置く：大きい一つに、大小の石が片側へ寄る。群れの間は空ける（一定以上離すだけの撒き方は、等間隔に見えた。§44）
def oya(j,i,x,z): q=koro(j,i,x,z); s=float(rng.uniform(1.25,2.1)); q[2]=float(hh[j,i]-HT[q[0]]*s*rng.uniform(.25,.42)); q[5]=s; return q
def mure(cand,sp,mx):
    m0=len(ST); oku(cand,sp,oya,mx)
    for q in ST[m0:]:
        a0=rng.uniform(0,6.28); n=int(rng.choice([1,2,4,6,8],p=[.16,.22,.28,.22,.12]))
        for k9 in range(n):
            s=float(q[5]*rng.uniform(.22,.62)*(1-.05*k9)); a=a0+rng.normal(0,.75); r9=.50*q[5]+.45*s+abs(rng.normal(0,.55))+.12*k9; x,z=q[1]+np.cos(a)*r9,q[3]+np.sin(a)*r9; i=int((x-X0)*2+.5); j=int((z-Z0)*2+.5)
            if not(10<j<nz-10 and 10<i<nx-10) or not base[j,i] or any((x-b[1])**2+(z-b[3])**2<(.36*(s+b[5]))**2 for b in ST): continue
            p=koro(j,i,x,z); p[2]=float(hh[j,i]-HT[p[0]]*s*rng.uniform(.18,.45)); p[5]=s; ST.append(p)
    return len(ST)-m0
a2=mure(moto,6.5,34); a3=mure(base&(iwa>.25)&(gg<.3)&(dP<45),8.5,16)
import collections; print('並べた岩',a1,a2,a3,dict(collections.Counter(q[0] for q in ST)))
def at(x,z): return float(hh[int(np.clip((z-Z0)*2+.5,0,nz-1)),int(np.clip((x-X0)*2+.5,0,nx-1))])
T9=tan(G(hh,.5)); ok=(W>.45)&(hh>.2)
# ---- 流れ着いた物：満ち潮の線に沿う藻の帯と、所々の溜まり。ほかには撒かない
HY=[]; me9=1.62+.35*(vn(X*.06,Z*.06+50)-.5); gh=np.hypot(np.gradient(hh,.5,axis=1),np.gradient(hh,.5,axis=0))+1e-3; sen=np.abs(hh-me9)/gh; tuzu=vn(X*.05+77,Z*.05); hama9=ok&(sen<.35)&(dP<62)&(dP>2.2)&(T9<.55)&np.isin(C,(0,5,8,11))&(hh<2.4)
def nagi(cand,sp,mx,fn):
    o=np.argwhere(cand); o=o[rng.permutation(len(o))]; n=0
    for j,i in o:
        if n>=mx: break
        x,z=xs[i],zs[j]
        if any((x-a[1])**2+(z-a[3])**2<sp*sp for a in HY) or any((x-a[1])**2+(z-a[3])**2<(.8*a[5]+.5)**2 for a in ST): continue
        q=fn(j,i,x,z); HY.append(q); n+=1
    return n
def mo9(j,i,x,z): gx,gz=np.gradient(hh[j-1:j+2,i-1:i+2],.5)[1][1,1],np.gradient(hh[j-1:j+2,i-1:i+2],.5)[0][1,1]; return ['weed_line',x,at(x,z)-.02,z,float(np.arctan2(gx,gz)+rng.normal(0,.12)),float(rng.uniform(.75,1.15)),float(gx*.9),float(gz*.9)]
b1=nagi(hama9&(tuzu>.52),2.5,60,mo9)
tame=[]
for j,i in np.argwhere(hama9&(tuzu>.50))[rng.permutation(int((hama9&(tuzu>.50)).sum()))]:
    if len(tame)<9 and all((xs[i]-a)**2+(zs[j]-b)**2>13**2 for a,b in tame): tame.append((xs[i],zs[j]))
for x0,z0 in tame:
    for n9,R9,s9 in(('driftwood_a',.5,1.15),('weed_line',.9,.8),('driftwood_b',1.3,1.0),('rope_tangle',1.5,1.0),('shell_heap',1.9,.9)):
        a=rng.uniform(0,6.28); x,z=x0+np.cos(a)*R9,z0+np.sin(a)*R9
        if 2<(z-Z0)*2<nz-3 and 2<(x-X0)*2<nx-3 and rng.random()<.85: HY.append([n9,x,at(x,z)-.05,z,float(rng.uniform(0,6.28)),s9*rng.uniform(.85,1.15),0.,0.])
NU=np.maximum(NU,(95*sm(1.3,.2,sen)*sm(.48,.60,tuzu)*(hh<2.6)*W).astype(np.uint8)); print('藻の線',b1,'溜まり',len(tame),'物',len(HY))
open(HERE+'/../../js/hajimari_oki.js','w').write('// 始まりの道に足した物（docs/81 §30・31）：[部品, x, y, z, 向き, 大きさ, 傾き, 傾き]。katachi/bamen/jimen.py が書き出す。手で直さない\nexport const HAJIMARI_OKI = '+json.dumps([[q[0]]+[round(float(v),2) for v in q[1:]] for q in ST+HY],separators=(',',':'))+';\n')
# ---- 彫った岩肌（js/iwahada.js）を張る所：急な自然の斜面。1m の升に 0〜15
import base64
def haru(x0,z0,w,h,g,sib):
    a=np.zeros((h,w)); wm=nd.gaussian_filter(np.clip(sm(.30,.62,W)*sm(1.9,3.4,dP)*sib*FI,0,1),1.0)
    for j in range(h):
        for i in range(w):
            v=int((z0+j-Z0)*2); u=int((x0+i-X0)*2)
            if 0<v<nz-1 and 0<u<nx-1: a[j,i]=wm[v,u]*(tan9[max(0,v-3):v+4,max(0,u-3):u+4].max()>.5)
    b=np.round(np.clip(a,0,1)*15).astype(np.uint8).ravel(); b=np.append(b,np.uint8(0)) if len(b)&1 else b; return {'x':x0,'z':z0,'w':w,'h':h,'g':g,'dip':[.13,.07],'m':base64.b64encode((b[0::2]|b[1::2]<<4).tobytes()).decode()}
tan9=tan(G(hh,.9)); maru=lambda x,z,r:sm(r,r-4,np.hypot(X-x,Z-z)); HA={'shima_yagura':haru(-1130,2040,78,78,.155,maru(-1092,2078,38)),'shima_shiomachi':haru(-1246,2044,46,62,.25,maru(-1228,2074,31)),'shima_mika':haru(-1090,1990,62,64,.25,((X>-1089)&(Z<2053)&(np.hypot(X+1092,Z-2078)>36)).astype(float))}
open(HERE+'/../../js/iwahada_oki.js','w').write('// 彫った岩肌を張る所（docs/81 §31）。katachi/bamen/jimen.py が書き出す。手で直さない\nexport const HADA_OKI = '+json.dumps(HA,separators=(',',':'))+';\n')
# ---- 岩の根もとの吹きだまり：海から来る風の、風下に長く。風上は少しえぐれる
mo=np.zeros_like(H)
for n9,x,y,z,a,s9,*_ in ST:
    R=.55*s9*(1.7 if n9=='shorerock_a' else 1); dx=X-x; dz=Z-z; al=dx*WX+dz*WZ; ac=np.abs(-dx*WZ+dz*WX); e=np.hypot(np.where(al>0,al/2.1,al),ac)/max(R,.45); top=y+HT[n9]*s9; g=np.exp(-np.clip(e-.75,0,9)**2/.32)*np.where(al>0,1,.55); mo=np.maximum(mo,np.clip((top-hh)*.62,0,.34)*g)
d=d+mo*W*np.where(dP<1.9,0,1)
u=np.round(d/640*65535).astype('<i2'); raw=json.dumps({'x':X0,'z':Z0,'w':nx,'h':nz,'moto':D['sha']}).encode().ljust(128)+np.diff(u,axis=1,prepend=0).astype('<i2').tobytes()+K.tobytes()+NU.tobytes(); co=zlib.compressobj(9,zlib.DEFLATED,-15); z=co.compress(raw)+co.flush(); open(HERE+'/jimen.bin','wb').write(z)
print('jimen.bin',len(z)//1000,'KB　動いた升',int((u!=0).sum()),'最大',d.max().round(2),d.min().round(2),'岩',int((K==7).sum()),'道',int((K==2).sum()))
# ---- 歩けるか：鐘から歩いて行ける升が、前より狭くなっていないか（1.35 を越える坂は立てない）
def iku(h):
    g=nd.convolve1d(h,[1,0,-1],axis=1),nd.convolve1d(h,[1,0,-1],axis=0); m=np.hypot(*g); ok=~((m>1.35)&(nd.maximum_filter(h,3)-h>.4)&(h-nd.minimum_filter(h,3)>.4)); l,_=nd.label(ok); return l==l[int((2084-Z0)*2),int((-1143-X0)*2)],ok
a,oa=iku(H); b,ob=iku(H+d); print('歩いて行ける升 前',int(a.sum()),'後',int(b.sum()),'　届かなくなった',int((a&~b).sum())); 
for n,kk,x,zz,rr,*y in D['Q']:
    i,j=int((zz-Z0)*2),int((x-X0)*2)
    if (kk in('foes','items','bell','camp')) and a[i-2:i+3,j-2:j+3].any() and not b[i-2:i+3,j-2:j+3].any(): print('  届かない',n,x,zz)
if len(sys.argv)>2: np.save(sys.argv[2]+'.npy',d); print('やぐらへの道',json.dumps([[round(a,1),round(b,1)] for a,b in oka]))
if len(sys.argv)>2:
    from PIL import Image
    def sh(h):
        gx=np.gradient(h,.5,axis=1);gz=np.gradient(h,.5,axis=0);n=1/np.sqrt(1+gx**2+gz**2);return (np.clip((gx*.55+gz*.35+.75)*n/.99,0,1)*255).astype(np.uint8)
    a=np.stack([sh(H+d)]*3,-1); a[K==7]=a[K==7]*[.95,.7,.55]; a[K==2]=a[K==2]*[.7,.85,.6]; a[W<.5]=a[W<.5]*[.75,.8,1]
    Image.fromarray(a.astype(np.uint8)).resize((nx*3,nz*3),1).save(sys.argv[2])
