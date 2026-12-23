"""眺めの設計：道に沿って人の目の高さで進み、2mごとに「何が見え、何が隠れ、空がどれだけか」を測り、地点ごとの画を並べる。
 土地は land.py（0.5m）を世界（2m）にはめ込んだもの。線で描いた足場・船・灯は大きさの目安で、部品ではない"""
import numpy as np, math, os, sys, json, ctypes
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image, ImageDraw, ImageFont
import land as L
R='/home/user/project_CLEF/choso'; sys.path.insert(0,R+'/tools'); import massif
OUT=R+'/docs/regions/sake_kudari/'; F=lambda n:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',n); INK=(38,34,30)
OX,OZ,N=-2060,-2100,2560; gx=OX+np.arange(N); gz=OZ+np.arange(N); GX,GZ=np.meshgrid(gx,gz)
G=map_coordinates(L.WH,[(GZ+2560)/2,(GX+2560)/2],order=1); a,b=slice(L.Z0-OZ,L.Z1-OZ+1),slice(L.X0-OX,L.X1-OX+1); G[a,b]=L.h[::2,::2]; G=np.ascontiguousarray(G.astype('f4'))
s,n=massif.shade(G,1.); C=np.where((n>.78)[...,None],np.array([.44,.42,.29]),np.array([.60,.53,.44])); C=np.where((G<-13)[...,None],np.array([.50,.44,.37]),C); C=np.where((G<-38)[...,None],np.array([.56,.52,.45]),C); M=np.zeros(G.shape,'u1'); M[a,b]=L.MAN[::2,::2]
for k,c in {1:(.55,.50,.43),2:(.46,.43,.39),3:(.42,.39,.36),4:(.50,.41,.31),5:(.52,.43,.33),6:(.38,.36,.33)}.items(): C[M==k]=c
ao=np.clip(1+(G-gaussian_filter(G,7))*.05,.55,1.15); C=np.ascontiguousarray((C*(.9+.1*np.sin(G*1.3))[...,None]*(.30+.95*s)[...,None]*ao[...,None]).astype('f4')); LIB=massif.lib(); fl=ctypes.c_float; FOV=1.05
g=lambda x,z:float(map_coordinates(G,[[z-OZ],[x-OX]],order=1)[0])
def view(x,y,z,yaw,pit,W,H,sea=-48.):
    o=np.full((H,W,3),-1,'f4'); LIB.view(massif.P(G),massif.P(C),N,fl(1.),fl(OX),fl(OZ),fl(x),fl(y),fl(z),fl(yaw),fl(pit),fl(FOV),W,H,fl(sea),massif.P(o)); return o
def proj(p,e,yaw,pit,W,H):
    dx,dz=p[0]-e[0],p[2]-e[2]; d=dx*math.sin(yaw)+dz*math.cos(yaw)
    if d<1: return None
    t=math.tan(FOV/2); sx=(-dx*math.cos(yaw)+dz*math.sin(yaw))/d; return ((sx/(t*W/H)+1)/2*W,(1-(((p[1]-e[1])/d-math.tan(pit))/t*.5+.5))*H,d)
def los(p,e,tol=1.2,sea=-48.):
    d=math.hypot(p[0]-e[0],p[2]-e[2]); m=max(2,int(d/1.5)); u=np.linspace(0,1,m)[1:-1]; q=map_coordinates(G,[e[2]+(p[2]-e[2])*u-OZ,e[0]+(p[0]-e[0])*u-OX],order=1); r=e[1]+(p[1]-e[1])*u; k=(u*d<max(0,d-4))&(u*d>1.5); return not (q[k]>r[k]+.05).any()
# 引力
A=dict(灯=((-1108,107,-711),'迎え灯','(230,120,20)'),船=((-1015,-6,-892),'宙の船',''),鐘=((-1172,10,-990),'尾根の鐘',''),腹=((-972,-39,-957),'大船の腹',''))
COL=dict(灯=(225,110,10),船=(150,60,30),鐘=(110,50,160),腹=(0,110,150))
# 二つの道
sc=L.SCAF
def leg(P): return [(p[0],p[1],p[2] if len(p)>2 else None) for p in P]
P1=[(-1180,-640,None),(-1171,-660,None),(-1162,-684,None)]+[(x,z,None) for x,z,_ in L.RIMR+L.CLEFT[1:]+L.LOOK[1:]]
P1+=sc['四の足場'][::-1]+[(-1062,-732,None)]+sc['三の足場'][::-1]+[(-1070,-737.5,None)]+sc['二の足場'][::-1]+[(-1072,-743,None)]+sc['一の足場'][::-1]+[(-1056,-768,None),(-1050,-778,None)]+leg(L.STAIR['上坂'])+[(-1034,-794,None)]+[q for k in('中坂1','中坂2','中坂3','中坂4','中坂5') for q in leg(L.STAIR[k])]+[(-1033,-853,None),(-1012,-856,None)]+sc['腹の梯子'][::-1][1:]+[(-1033,-901,None)]+leg(L.STAIR['潮の段下'])+[(-1003,-944,None),(-990,-950,None)]
P2=[(-1180,-640,None),(-1171,-660,None)]+[(x,z,None) for x,z,_ in L.R6[1:15]]+[(-1126,-903,None)]+leg(L.STAIR['降り段'])+[(-1090,-863,None),(-1060,-864,None),(-1040,-864,None),(-1024,-862,None)]
def walk(P,st=2.):
    P=[(x,z,g(x,z) if y is None else y,y is not None) for x,z,y in P]; o=[]; acc=0
    for p,q in zip(P,P[1:]):
        d=math.hypot(q[0]-p[0],q[1]-p[1]); m=max(1,int(d/st)); fixed=p[3] and q[3]
        for i in range(m): x,z=p[0]+(q[0]-p[0])*i/m,p[1]+(q[1]-p[1])*i/m; o.append([x,p[2]+(q[2]-p[2])*i/m if fixed else g(x,z),z,acc+d*i/m])
        acc+=d
    o=np.array(o); k=np.array([1.]*7); X=np.convolve(np.pad(o[:,0],3,'edge'),k/7,'valid'); Z=np.convolve(np.pad(o[:,2],3,'edge'),k/7,'valid'); dx,dz=np.gradient(X),np.gradient(Z); return o,np.unwrap(np.arctan2(dx,dz))
def measure(o,yaw):
    r=[]
    for (x,y,z,l),t in zip(o,yaw):
        e=(x,y+1.65,z); v=view(*e,t,0,96,44); 
        far=0 # 空：塗られた空の色か
        sky=(np.abs(v[...,0]-(.42+.40*np.arange(44)[:,None]/44))<1e-4).mean(); vis={k:los(p[0],e) for k,p in A.items()}
        fr={k:(lambda q:q is not None and 0<=q[0]<96 and 0<=q[1]<44)(proj(p[0],e,t,0,96,44)) for k,p in A.items()}; r.append((l,y,float(sky),vis,fr))
    return r

V=lambda o,yaw,l:(lambda i:(i,o[i],yaw[i]))(int(np.argmin(np.abs(o[:,3]-l))))
SHIP=lambda u,v,y:(L.S2[0]+u*math.sin(L.S2[2])+v*math.cos(L.S2[2]),y,L.S2[1]-u*math.cos(L.S2[2])+v*math.sin(L.S2[2]))
HULL=[(-23,4.5),(-16,5.9),(4,6.2),(16,4.6),(25,0)]
def ghosts():
    Q=[]
    for s in(1,-1): Q.append(((120,50,20),[SHIP(u,v*s,-3) for u,v in HULL])); Q.append(((120,50,20),[SHIP(u-(2 if u>0 else 0),v*s*.5,-12) for u,v in HULL]))
    for u,v in HULL[:-1]: Q+=[((120,50,20),[SHIP(u,v*s,-3),SHIP(u,v*s*.5,-12)]) for s in(1,-1)]
    Q.append(((120,50,20),[SHIP(25,0,-1),SHIP(21,0,-12)])); Q.append(((120,50,20),[SHIP(-8,0,-12),SHIP(-8,0,16)]))
    for k,P in L.SCAF.items():
        if '腹' not in k: Q.append(((190,70,20),[(p[0],p[2]+.3,p[1]) for p in P]))
    al=math.radians(-19); ax=lambda u,v,y:(-985+u*math.cos(al)-v*math.sin(al),y,-962+u*math.sin(al)+v*math.cos(al))
    for s in(1,-1): Q.append(((70,50,36),[ax(u,v*s,-35) for u,v in((-31,4),(-24,6.6),(-6,7.5),(12,7),(24,4.5),(31,0))]))
    for u,v in((-24,6.6),(-12,7.2),(0,7.4),(12,7),(24,4.5)): Q.append(((70,50,36),[ax(u,v,-35),ax(u,v*.5,-42),ax(u,-v*.5,-42),ax(u,-v,-35)]))
    return Q
GH=ghosts(); LAMP=[(x,float(max(g(x,z),L.HT(x,z)[0]))+1.2,z) for x in np.arange(-1088,-934,2.6) for z in[float(np.interp(x,[-1088,-1062,-1050,-1034,-1012,-984,-958,-934],[-722.5,-726,-728.5,-723,-714.5,-709,-712,-706]))]]
def pic(e,yaw,pit,W=940,H=440,tag=True):
    o=view(*e,yaw,pit,W,H); im=Image.fromarray((np.clip(o,0,1)**.8*255).astype('u1')); d=ImageDraw.Draw(im,'RGBA')
    for c,P in GH:   # 隠れた所は描かない
        q=[]
        for a,b in zip(P,P[1:]): m=max(1,int(math.dist(a,b)/1.5)); q+=[tuple(a[k]+(b[k]-a[k])*i/m for k in range(3)) for i in range(m)]
        q.append(P[-1]); pr=[(lambda r:r if r and math.dist(p,e)>2.5 and los(p,e) else None)(proj(p,e,yaw,pit,W,H)) for p in q]
        for a,b in zip(pr,pr[1:]):
            if a and b and abs(a[0])<4000 and abs(b[0])<4000: d.line([a[:2],b[:2]],fill=c+(235,),width=max(1,min(4,int(260/max(a[2],1)))))
    nl=0
    for p in LAMP:
        r=proj(p,e,yaw,pit,W,H)
        if r and 0<=r[0]<W and 0<=r[1]<H and los(p,e): nl+=1; s=max(1.6,min(6,320/r[2])); d.ellipse([r[0]-s,r[1]-s,r[0]+s,r[1]+s],fill=(255,190,50))
    seen=[]
    for k,(p,t_,_) in A.items():
        r=proj(p,e,yaw,pit,W,H)
        if r and 0<=r[0]<W and 0<=r[1]<H and los(p,e):
            seen.append(k); s=7; d.ellipse([r[0]-s,r[1]-s,r[0]+s,r[1]+s],outline=COL[k],width=3)
            if tag: d.text((min(max(r[0],50),W-50),r[1]-12),t_,fill=COL[k],font=F(17),anchor='mb',stroke_width=3,stroke_fill=(255,255,255))
    return im,seen,nl
# 地点：(道, 進んだ距離, 見る先 None=進む向き, 上下, 名前, 見える, 隠れる, 次に現れる)
ST=[(1,(-1373,-505),(-1108,-711),.04,'街道（340m 手前）','岩山の上の迎え灯','谷があることも、海の音も','近づくほど、灯は真上へ逃げる'),
 (1,128,None,.12,'二つ目の折れ','登ってきた街道と、南の原。頭上に灯','谷。岩の耳が北を塞ぐ','自分がもう高い所に居ること'),
 (1,236,None,.05,'四つ目の折れ','いちばん広い空。南の岩山','谷。風の音だけが来る','空が消える'),
 (1,268,None,.10,'五つ目の折れ【溜め】','両側の岩。頭上に灯の柱','空（一割以下）','割れ目の口'),
 (1,322,None,.05,'風の割れ目【溜め】','2.5m 先の岩。床の荷ずれの溝','すべて。灯も消える。六度曲がる','巻き手の歌の始めの一節'),
 (1,358,None,.0,'最後の角【一歩】','岩の隙間に、霜の山の頂だけ','谷','一歩で、谷の全部'),
 (1,375,(-1015,-900),-.30,'見下ろし台【開け】','底・大船・宙の船・鐘・霜の山','足もとの街（床の下に居る）','下の段から人の声'),
 (1,428,(-985,-960),-.30,'三の岩棚','宙の船の帆柱、底の筋','見下ろし台','家と家の隙間でだけ谷が見える'),
 (1,543,(-1015,-890),-.22,'一の岩棚','宙の船の甲板。二の巻きの籠','底の道（家が建てば）','上の棚の荷場と馬'),
 (1,606,(-1040,-735),.45,'上の棚（振り返る）','降りて来た街の全部と灯の列','底','舌の縁から五つの段'),
 (1,700,(-1014,-890),-.05,'三の段の路地','屋根の先に船の帆柱だけ','大船・底（家が建てばさらに）','路地の先で、船の腹が壁になる'),
 (1,800,(-1050,-735),.40,'下の棚（振り返る）','壁一面の足場と、灯の列','底は縁の下','船の中へ。暗くなる【二度目の溜め】'),
 (1,872,(-1012,-884),.42,'斜路','頭上に、くぐって来た船の腹','足もとの底の道','踊り場ごとに大船が大きくなる'),
 (1,949,(-1050,-735),.36,'底（見上げる）','縁の灯。いま降りた自分のぶんが一つ増える','街道・割れ目','大船の、手付かずの腹'),
 (2,246,None,.05,'切り通し（下の道）【溜め・短い】','両側の岩。空は2〜3%','谷','札場の敷石'),
 (2,287,(-1050,-790),.24,'札場（下の道）【見上げる開け】','柱・五つの段・足場の街・灯・宙の船','大船の半分','降り段で、一度ぜんぶ隠れる')]
def main():
    D={}; 
    for n_,P in((1,P1),(2,P2)): o,yaw=walk(P); D[n_]=(o,yaw,measure(o,yaw))
    # ---- 10 歩いた順の画
    W,H=940,440; cap=62; cols=2; rows=(len(ST)+1)//2; im=Image.new('RGB',(W*cols+10,(H+cap)*rows+66),(250,248,243)); d=ImageDraw.Draw(im); d.text((14,8),'歩いた順の眺め　街道から底まで（土地と、線で描いた船・足場・灯だけ）',fill=INK,font=F(27)); d.text((14,42),'目の高さ1.65m・画角60度。丸は引力。名前が出ていない引力は、岩に隠れているか、画の外。まわりは今の世界の地形（2m格子）',fill=(90,82,74),font=F(15)); info=[]
    for i,(n_,l,to,pit,nm,a,b,c) in enumerate(ST):
        o,yaw,r=D[n_]; far=isinstance(l,tuple); k,p,t=V(o,yaw,0 if far else l); p=np.array([l[0],g(*l),l[1],-340.]) if far else p
        if to: t=math.atan2(to[0]-p[0],to[1]-p[2])
        q,seen,nl=pic((p[0],p[1]+1.65,p[2]),t,pit); x,y=i%2*(W+10),i//2*(H+cap)+66; im.paste(q,(x,y)); d.text((x+8,y+H+5),f'{i+1}　{nm}',fill=INK,font=F(21)); d.text((x+8,y+H+33),f'{"入口の手前" if far else f"道のり{p[3]:.0f}m"}　高さ{p[1]:+.0f}m　空{"—" if far else f"{r[k][2]*100:.0f}%"}　縁の灯 {nl}個　'+('・'.join(A[s][1] for s in seen) or '引力は見えない'),fill=(90,82,74),font=F(15)); info.append((p,r[k][2],seen,nl))
    im.save(OUT+'10_aruita_jun.jpg',quality=86)
    # ---- 9 眺めの設計
    K=3.1; x0,z0,x1,z1=-1210,-1010,-930,-640; MW,MH=int((x1-x0)*K),int((z1-z0)*K); sub=G[z0-OZ:z1-OZ,x0-OX:x1-OX]; sc=C[z0-OZ:z1-OZ,x0-OX:x1-OX]; TW=1180; im=Image.new('RGB',(MW+TW+30,MH+560),(250,248,243)); d=ImageDraw.Draw(im,'RGBA')
    m=Image.fromarray((np.clip(sc*.75+.32,0,1)*255).astype('u1')).resize((MW,MH),1); im.paste(m,(10,70)); U=lambda a,b:(10+(a-x0)*K,70+(b-z0)*K)
    d.text((14,8),'眺めの設計　何が見え、何が隠れ、次に何が現れるか',fill=INK,font=F(27)); d.text((14,42),'道の色＝空の広さ（黒：15%以下＝溜め／橙：15〜30%／水色：30%以上）。番号は「歩いた順の眺め」と同じ',fill=(90,82,74),font=F(15))
    sky=lambda v:(20,20,20) if v<=.15 else (225,130,40) if v<=.30 else (70,150,205)
    for n_,w_ in((2,4),(1,7)):
        o,_,r=D[n_]
        for a,b,q in zip(o,o[1:],r): d.line([U(a[0],a[2]),U(b[0],b[2])],fill=sky(q[2]),width=w_)
    for k,(p,t,_) in A.items(): u,v=U(p[0],p[2]); d.ellipse([u-11,v-11,u+11,v+11],fill=COL[k],outline=(255,255,255),width=3); d.text((u,v-14),t,fill=COL[k],font=F(18),anchor='mb',stroke_width=4,stroke_fill=(255,255,255))
    for i,(p,s,seen,nl) in enumerate(info):
        u,v=U(max(p[0],x0+6),min(p[2],z1-6)); d.ellipse([u-12,v-12,u+12,v+12],fill=(255,255,255),outline=INK,width=2); d.text((u,v),str(i+1),fill=INK,font=F(15),anchor='mm')
    # 表
    x=MW+26; y=70; cw=[36,206,300,276,300]; hd=['','地点','見える','隠れている','次に現れる']
    def cell(xx,yy,w,t,f,c=INK):
        ln='';out=[]
        for ch in t:
            if d.textlength(ln+ch,font=F(f))>w-10: out.append(ln); ln=ch
            else: ln+=ch
        out.append(ln); [d.text((xx+4,yy+j*(f+4)),s,fill=c,font=F(f)) for j,s in enumerate(out)]; return len(out)*(f+4)
    xx=x
    for w,t in zip(cw,hd): d.text((xx+4,y),t,fill=(120,50,30),font=F(16)); xx+=w
    y+=26
    for i,(n_,l,_,_,nm,a,b,c) in enumerate(ST):
        d.line([x,y,x+sum(cw),y],fill=(0,0,0,60)); xx=x; hh=0
        if '溜め' in nm or '一歩' in nm: d.rectangle([x,y+1,x+sum(cw),y+45],fill=(40,36,34,28))
        if '開け' in nm: d.rectangle([x,y+1,x+sum(cw),y+45],fill=(250,190,60,60))
        for w,t in zip(cw,(str(i+1),nm,a,b,c)): hh=max(hh,cell(xx,y+5,w,t,15)); xx+=w
        y+=max(47,hh+8)
    y+=10; d.text((x,y),'引力（四つ）と、行った人の得',fill=(120,50,30),font=F(19)); y+=28
    for k,t in(('灯','迎え灯　500m 手前の街道から見える（世界の地形だけで計算）。登ると谷の見取り（地図）が開き、灯守がこちらの分を一つ点す。以後、底で死んでも灯が消えるまで落とし物が流されない（案）'),('船','宙の船　名のある物と引き替えに、鉄と綱で武器を鍛え直せる唯一の場所。底と棚の近道を兼ねる'),('鐘','尾根の鐘　潮を自分で動かせるようになる。鳴らす前に、札場で誰が下に居るかを見る'),('腹','大船の腹　兄の札と、都へ届かなかった剣。満ちるまでの時間でしか行けない')): d.ellipse([x+2,y+3,x+16,y+17],fill=COL[k]); y+=cell(x+24,y,sum(cw)-24,t,15)+5
    # 時間の線
    o,_,r=D[1]; Y0=MH+100; WW=MW+TW-60; X=lambda l:60+l/o[-1,3]*WW; d.text((14,Y0-18),'上の道（縁を通る）の移り変わり　横は道のり。下の細い帯は、その地点から岩に隠れずに見えるか（濃い＝画の中、薄い＝横を向けば見える）',fill=INK,font=F(16))
    yh=lambda v:Y0+190-(v+50)/145*165
    for v in(-46,-12,24,91): d.line([60,yh(v),60+WW,yh(v)],fill=(0,0,0,30)); d.text((56,yh(v)),f'{v:+d}',fill=INK,font=F(13),anchor='rm')
    for (l,yy,s,vis,fr),(l2,yy2,*_) in zip(r,r[1:]): d.rectangle([X(l),yh(yy),X(l2)+1,yh(-50)],fill=sky(s)+(70,)); d.line([X(l),yh(yy),X(l2),yh(yy2)],fill=sky(s),width=4)
    for i,(n_,l,*_) in enumerate(ST):
        if n_==1 and not isinstance(l,tuple): k=int(np.argmin(np.abs(o[:,3]-l))); d.line([X(l),yh(o[k,1]),X(l),yh(-50)],fill=(0,0,0,70)); d.text((X(l),yh(o[k,1])-6),str(i+1),fill=INK,font=F(16),anchor='mb',stroke_width=3,stroke_fill=(255,255,255))
    for j,k in enumerate(A):
        yy=Y0+206+j*22; d.text((56,yy+8),k,fill=COL[k],font=F(15),anchor='rm')
        for (l,_,_,vis,fr),q in zip(r,r[1:]):
            if vis[k]: d.rectangle([X(l),yy,X(q[0])+1,yy+16],fill=COL[k]+((235,) if fr[k] else (90,)))
    # 溜めの長さ
    out=[]
    for n_ in(1,2):
        o,_,r=D[n_]; a=None
        for q in r+[(o[-1,3],0,1,{},{})]:
            if q[2]<=.15 and a is None: a=q[0]
            elif q[2]>.15 and a is not None:
                if q[0]-a>25: out.append((n_,round(a),round(q[0]),round((q[0]-a)/4.25,1)))
                a=None
    yy=Y0+306; t=(-1000.,g(-1000,-938)+1.65,-938.); up=math.degrees(math.atan2(92-t[1],math.dist((t[0],t[2]),(-1050,-726.5)))); o1=D[1][0]; i0=int(np.argmin(np.abs(o1[:,3]-375)))
    sp=[(b[3]-a[3])/(3.2 if abs(b[1]-a[1])/max(b[3]-a[3],.1)>.3 and i>i0 else 4.25) for i,(a,b) in enumerate(zip(o1,o1[1:]))]; Tm=np.r_[0,np.cumsum(sp)]
    L_=['空が15%以下で続く所：'+'／'.join(f'{"上の道" if n_==1 else "下の道"} {a}〜{b}m（小走りで{s}秒）' for n_,a,b,s in out),f'街道の入口から開けまで {Tm[i0]:.0f}秒、開けから底まで {Tm[-1]-Tm[i0]:.0f}秒（止まらず走った場合）。降りる道 {o1[-1,3]-o1[i0,3]:.0f}m で {o1[i0,1]-o1[-1,1]:.0f}m 下がる',f'底から縁を見上げる角 {up:.0f}度。縁の灯は底の{len(info)-2}番から {info[13][3]}個、札場から {info[15][3]}個、画に入る（全部で{len(LAMP)}個。船と家が隠す分は数えていない）','下の道の開けは溜めが短い。規則の「溜め→一歩→開け」に数えるのは上の道の一回だけで、下の道は「見上げて行き先を知る」役。']
    for s in L_: yy+=cell(14,yy,MW+TW,s,17)+5
    im=im.crop((0,0,im.size[0],int(yy+12))); im.save(OUT+'9_nagame.png'); print(L_); print([(i+1,round(float(a[1]),2),a[2],a[3]) for i,a in enumerate(info)])
if __name__=='__main__': main()
