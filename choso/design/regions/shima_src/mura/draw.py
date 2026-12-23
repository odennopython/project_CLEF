import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from land import *
from PIL import Image,ImageDraw,ImageFont
OUT=ROOT+'/docs/regions/mura'; os.makedirs(OUT,exist_ok=True); F=lambda s: ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',s)
PX=15; M=70; W=int(SX*PX)+M*2+470; HH=int(SZ*PX)+M*2
up=lambda A,o=1: map_coordinates(A.astype('f4'),np.meshgrid(np.linspace(0,nz-1,int(SZ*PX)),np.linspace(0,nx-1,int(SX*PX)),indexing='ij'),order=o)
h=up(H); g=np.gradient(h,1/PX); sh=np.clip(.72+(.55*-g[1]+ .55*-g[0])*.42,.35,1.12); st_=np.hypot(*g)
col=np.zeros(h.shape+(3,)); 
grass=np.array([150,152,104.]);rock=np.array([146,136,122.]);sand=np.array([205,190,150.]);lane=np.array([214,203,180.]);mud=np.array([176,160,128.])
col[:]=grass; r_=S(.55,1.0,st_)[...,None]; col=col*(1-r_)+rock*r_; b_=S(3.3,2.6,h)[...,None]; col=col*(1-b_)+sand*b_
l_=up(gaussian_filter(LANE.astype(float),.6))[...,None]; col=col*(1-l_)+lane*l_
for k,(P,y) in YARDS.items(): m=up((inside(P)&~STREAM&(HOUSE==0)).astype(float))[...,None]; col=col*(1-m)+(mud if k in('舟の段','干し場','墓') else lane)*m
w_=up((WATER).astype(float))[...,None]; col=col*(1-w_)+np.array([96,142,160.])*w_
s_=((h<-.55))[...,None]; col=np.where(s_,np.array([110,150,170.]),col); hi=((h<2.75)&(h>=-.55))[...,None]; col=np.where(hi,col*.86+np.array([90,140,170.])*.14,col); col=col*sh[...,None]
im=Image.new('RGB',(W,HH),(244,240,230)); im.paste(Image.fromarray(np.clip(col,0,255).astype('u1')),(M,M)); D=ImageDraw.Draw(im); p=lambda x,z:(M+(x-X0)*PX,M+(z-Z0)*PX)
# 等高線 1m
hv=np.array(im).copy(); sub=hv[M:M+h.shape[0],M:M+h.shape[1]]
for l in range(-2,112): e=h>l; q=np.zeros_like(e); q[1:,1:]=(e[1:,1:]!=e[:-1,1:])|(e[1:,1:]!=e[1:,:-1]); sub[q]=(sub[q]*(.55 if l%5==0 else .8)).astype('u1')
e=h>2.75; q=np.zeros_like(e); q[1:,1:]=(e[1:,1:]!=e[:-1,1:])|(e[1:,1:]!=e[1:,:-1]); sub[q]=(40,90,170); im=Image.fromarray(hv); D=ImageDraw.Draw(im)
for nm,a,b,c,e,t,k in WALLS: D.line([p(a,b),p(c,e)],fill=(70,60,50),width=max(3,int(k*PX*.8)))
ARR={'S':(0,1),'E':(1,0),'W':(-1,0),'N':(0,-1)}
FREE={'抜けた若者の家','宿','舟小屋','燻し小屋','鐘直しの鍛冶','網小屋'}
for k,b in HOUSES.items():
    fc={'宿':(188,140,96),'父の家':(196,92,72),'抜けた若者の家':(150,168,150)}.get(k,(168,128,100) if b['no'] not in('小屋',) else (140,124,104))
    for q in b['blocks']:
        cx,cz,a_,w,d_=blk(b,q); w/=2; d_/=2; c,s=math.cos(a_),math.sin(a_); R=lambda u,v:p(cx+u*c+v*s,cz-u*s+v*c); f=q[6]; ln=lambda *t:D.line([R(*t[:2]),R(*t[2:])],fill=(90,64,48),width=2)
        D.polygon([R(-w,-d_),R(w,-d_),R(w,d_),R(-w,d_)],fill=fc if f!='tower' else (150,146,140)); D.line([R(-w,-d_),R(w,-d_),R(w,d_),R(-w,d_),R(-w,-d_)],fill=(50,38,30),width=4)
        if f=='gable': ln(0,-d_,0,d_)
        elif f=='hip': i_=max(0,d_-w); ln(0,-i_,0,i_); [ln(0,sy*i_,sx*w,sy*d_) for sx in(-1,1) for sy in(-1,1)]
        elif f=='tower': ln(-w,-d_,w,d_); ln(-w,d_,w,-d_)
        elif f=='ruin': [ln(-w,-d_+2*d_*t,w,-d_+2*d_*t) for t in(.12,.3,.5,.72,.88)]
        else: [ln(-w+2*w*t,-d_,-w+2*w*t,d_) for t in(.33,.66)]
    if k=='宿': c,s=math.cos(b['a']),math.sin(b['a']); R=lambda u,v:p(b['x']+u*c+v*s,b['z']-u*s+v*c); w,d_=b['fw']/2,b['fd']/2; D.line([R(-w,d_),R(-w,d_+.5),R(w,d_+.5),R(w,d_)],fill=(120,60,30),width=3)
    q=p(*door(b,0)); D.ellipse([q[0]-6,q[1]-6,q[0]+6,q[1]+6],fill=(60,170,90) if k in FREE else (220,40,30) if k=='父の家' else (30,30,30)); q=p(b['x'],b['z']); t=str(b['no']); D.text((q[0]-(7 if len(t)<2 else 14 if len(t)==2 else 18),q[1]-12),t,font=F(20),fill=(255,250,240))
for nm,a,b,c,e,k,y in BRIDGES: D.line([p(a,b),p(c,e)],fill=(225,220,205),width=int(k*PX)); D.line([p(a,b-k/2),p(c,e-k/2)],fill=(60,50,40),width=2); D.line([p(a,b+k/2),p(c,e+k/2)],fill=(60,50,40),width=2)
q=p(*MAST[:2]); D.ellipse([q[0]-7,q[1]-7,q[0]+7,q[1]+7],fill=(250,220,120),outline=(60,30,10),width=3)
q=p(*WELL); D.ellipse([q[0]-15,q[1]-15,q[0]+15,q[1]+15],fill=(120,110,100),outline=(30,30,30),width=3); D.ellipse([q[0]-8,q[1]-8,q[0]+8,q[1]+8],fill=(60,100,120))
q=p(*FATHER); [D.arc([q[0]-r,q[1]-r,q[0]+r,q[1]+r],100,260,fill=(210,40,30),width=3) for r in(14,24,36)]
# 溝
GUT=[[(-6.2,26.6),(-3.2,20.9),(4,20.7),(9,20.9),(13.6,21.4)],[(-13,11.8),(-2,10.5),(4,10.3),(10.4,10.0),(14.4,9.6)],[(-5,36.9),(2,36.3),(8,36.0),(14.6,35.6)],[(-2,45.2),(8,44.8),(14.4,44.6)],[(-.2,11.4),(-.2,19)]]
for g_ in GUT: D.line([p(*a) for a in g_],fill=(70,130,165),width=4)
def lab(x,z,t,s=15,f=(30,25,20),bg=(250,247,238)):
    q=p(x,z); b=D.textbbox(q,t,font=F(s)); D.rectangle([b[0]-3,b[1]-2,b[2]+3,b[3]+2],fill=bg); D.text(q,t,font=F(s),fill=f)
for x,z,t in[(-20.4,47.6,'堰（格子）10'),(-5.6,25.0,'井戸の広場 18.5'),(2.6,26.2,'父の庭 8×6'),(-20,-9.8,'墓 35.5'),(29.4,8.2,'干し場 23.5'),(.4,49.2,'舟の段 3.5'),(3.4,55,'舟揚げの坂'),(17.6,12.0,'洗い場'),(-40,14,'西の斜面'),(-28.8,34,'西の入り江（海）'),(-4.6,-8,'岩山 約100m'),(-10,-60,'聖堂の台地 104'),(40,-55,'東の崖（下は海）'),(23,-67.6,'頂へ出る口'),(-3,-20,'②裂け目の石段 39→60'),(17.6,-15.6,'大滝 19m'),(24,-18.4,'東へ抜ける裂け目 60→66'),(39,-19.4,'窓'),(52,-33,'崖の足場 66→80'),(52,-40.6,'昇降籠の跡'),(53,-58,'頂への石段 80→103'),(-8,56,'岬・水見の鐘へ'),(30,34,'東の浜'),(17.9,21.2,'橋'),(-6.8,1.2,'帆柱の旗竿 16m'),(22.6,-2,'裏の石段')]: lab(x,z,t)
for x,z,t in[(-13.6,38.6,'①②③の分かれ目 13.5'),(-29.6,22.6,'③風の側の細道'),(1.2,36.0,'②中の道 13.5'),(1.6,44.0,'下の道 8.5'),(4.0,18.6,'①井戸の道'),(-1.8,10.6,'上の道 23.5'),(9.8,1.6,'大石段 23.5→38.7'),(2.0,7.6,'見返り'),(-20.6,3.2,'長の段 28.5')]: lab(x,z,t,14,(140,30,20))
for v in range(-40,95,10): a=p(v,Z0); D.line([a,(a[0],a[1]-8)],fill=(0,0,0)); D.text((a[0]-12,a[1]-28),str(v),font=F(14),fill=(0,0,0))
for v in range(-80,61,10): a=p(X0,v); D.line([a,(a[0]-8,a[1])],fill=(0,0,0)); D.text((a[0]-38,a[1]-9),str(v),font=F(14),fill=(0,0,0))
for nm,x0_,z0_,x1_,z1_ in[('A',.6,-30,.6,60),('B',-30,24,37,24)]:
    a,b=p(x0_,z0_),p(x1_,z1_); L=math.hypot(b[0]-a[0],b[1]-a[1]); [D.line([(a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L),(a[0]+(b[0]-a[0])*(t+9)/L,a[1]+(b[1]-a[1])*(t+9)/L)],fill=(190,30,120),width=2) for t in range(0,int(L),22)]; D.text((a[0]+4,a[1]+2),nm,font=F(24),fill=(190,30,120)); D.text((b[0]-20,b[1]-28),nm+'′',font=F(24),fill=(190,30,120))
D.text((M,8),'忘れ村　平面図（L座標、1目盛10m、上が北。等高線1m、太線5m、青線は満ち潮の水際2.75m）',font=F(20),fill=(0,0,0))
x=M+int(SX*PX)+20; y=M; D.line([(x+20,y+60),(x+20,y)],fill=(0,0,0),width=3); D.polygon([(x+20,y-12),(x+12,y+6),(x+28,y+6)],fill=(0,0,0)); D.text((x+36,y),'北',font=F(20),fill=(0,0,0)); D.line([(x+90,y+40),(x+90+10*PX,y+40)],fill=(0,0,0),width=4); D.text((x+90,y+12),'10m',font=F(16),fill=(0,0,0)); y+=80
D.text((x,y),'冬の風：西北西（岩壁と塀が受ける）',font=F(16),fill=(0,0,0)); y+=30
for k,b in HOUSES.items():
    st__={'父の家':'外から釘','抜けた若者の家':'開いたまま','鐘直しの鍛冶':'仕事場は開く'}.get(k,'開いている' if k in FREE else '内から釘'); D.text((x,y),f"{b['no'] if b['no']!='小屋' else '・'}　{k}　床{b['y']:.1f}　高さ{b['h']:.1f}　{st__}",font=F(16),fill=(170,30,20) if k=='父の家' else (30,25,20)); D.text((x+34,y+20),b['style'],font=F(13),fill=(110,95,80)); y+=42
y+=12
for c,t in[((214,203,180),'道・石段・平場'),((96,142,160),'沢'),((70,130,165),'溝（沢へ流す）'),((70,60,50),'石垣・塀・胸壁'),((30,30,30),'●戸（黒＝内から釘、赤＝外から、緑＝入れる）'),((210,40,30),'槌の音の元')]: D.rectangle([x,y+3,x+22,y+19],fill=c); D.text((x+30,y),t,font=F(16),fill=(30,25,20)); y+=27
im.save(OUT+'/plan.png')
# ---- 断面
def section(nm,x0_,z0_,x1_,z1_,title,notes,yt=112):
    L=math.hypot(x1_-x0_,z1_-z0_); m=int(L/.1); t=np.linspace(0,1,m); sx,sz=x0_+(x1_-x0_)*t,z0_+(z1_-z0_)*t; a,b,c=at(H,sx,sz),at(HB,sx,sz),at(E0,sx,sz); P=18; w=int(L*P)+120; y0,y1=-3,yt; hh=int((y1-y0)*P)+150; im=Image.new('RGB',(w,hh),(244,240,230)); D=ImageDraw.Draw(im); q=lambda s,y:(60+s*P,60+(y1-y)*P); s=t*L
    D.rectangle([q(0,2.75),q(L,-.55)],fill=(214,228,234)); D.rectangle([q(0,-.55),q(L,y0)],fill=(170,200,214))
    D.polygon([q(u,v) for u,v in zip(s,b)]+[q(L,y0),q(0,y0)],fill=(188,140,110)); D.polygon([q(u,v) for u,v in zip(s,a)]+[q(L,y0),q(0,y0)],fill=(150,138,120)); D.line([q(u,v) for u,v in zip(s,b)],fill=(60,40,30),width=3); D.line([q(u,v) for u,v in zip(s,a)],fill=(60,50,40),width=2)
    for i in range(0,m-6,12): D.line([q(s[i],c[i]),q(s[i+6],c[i+6])],fill=(200,60,60),width=2)
    for v in range(0,yt,10): D.line([q(0,v),q(L,v)],fill=(205,200,190)); D.text((14,q(0,v)[1]-9),f'{v}m',font=F(14),fill=(0,0,0))
    for v,t_ in((2.75,'満ち潮 2.75'),(-.55,'引き潮 -0.55')): D.line([q(0,v),q(L,v)],fill=(40,90,170),width=2); D.text((q(L,v)[0]-120,q(L,v)[1]-20),t_,font=F(14),fill=(40,90,170))
    for u,y,t_ in notes: a_=q(u,y); D.text((a_[0]-len(t_)*7,a_[1]),t_,font=F(15),fill=(30,20,10)); 
    for u in range(0,int(L)+1,10): D.text((q(u,y0)[0]-8,q(u,y0)[1]+4),str(u),font=F(13),fill=(0,0,0))
    D.text((60,12),title+'　（縦横同じ縮尺。赤い点線＝いまの地面）',font=F(20),fill=(0,0,0)); im.save(OUT+f'/section_{nm}.png')
section('A',.6,-30,.6,60,'断面A：岩山 → 上の道 → くぐり路地 → 井戸の段 → 中の段 → 下の段 → 舟の段 → 海',[(14,99,'岩山 約100m'),(34.0,36.6,'11 若者の家'),(39.5,26,'上の道 23.5'),(45,24.2,'くぐり路地'),(53.5,21.2,'井戸の段 18.5'),(60.6,24.4,'8 魚を干す女'),(65.4,16,'中の道 13.5'),(70.2,15,'6 棺屋'),(74.4,10.8,'下の道 8.5'),(79.4,6,'舟の段 3.5')])
section('B',-30,24,37,24,'断面B：西の入り江 → 細道 → 塀 → 4の家 → 井戸の広場 → 父の庭と戸 → 沢 → 沢向こう',[(7,5.4,'西の入り江'),(12.4,22.6,'細道 20'),(18,25.6,'4の家'),(27,21.2,'井戸の広場'),(33.2,22.4,'父の庭'),(38.4,26.2,'5 父の家'),(45.7,20.6,'沢'),(52,21.2,'沢向こう')],32)
print('ok',OUT)
