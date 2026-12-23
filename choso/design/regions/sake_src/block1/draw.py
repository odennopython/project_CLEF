"""段1〜4の図を描く：平面4枚（土地・水・道・区割り）と断面2本、斜め上2枚。 出力 docs/regions/sake_kudari/"""
import numpy as np, math, os, heapq, json, sys
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import map_coordinates, gaussian_filter, zoom
import land as L
from land import h,MAN,X0,Z0,X1,Z1,S,HT,LAY,off,TER,C,STAIR,WAYS,R6,CART,SL,CAVE,POOL,DITCH,SPR,CR,LAND,SHY,EDGE,TW,GU,KB,DOL,VAL,RIMR,CLEFT,LOOK,RIME,LED,SCAF,BED,HARD,S2
np.savez_compressed(L.HERE+'/land.npz',h=h.astype('f4'),man=MAN)
OUT='/home/user/project_CLEF/choso/docs/regions/sake_kudari/'; os.makedirs(OUT,exist_ok=True); K=5.2; PW=470; TOP=64
F=lambda n:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',n)
W,H=int((X1-X0)*K),int((Z1-Z0)*K); U=lambda a,b:((a-X0)*K,(b-Z0)*K+TOP)
INK=(38,34,30)
hh=map_coordinates(h,np.meshgrid(np.linspace(0,h.shape[0]-1,H),np.linspace(0,h.shape[1]-1,W),indexing='ij'),order=1); gz,gx=np.gradient(hh,1/K); gr=np.hypot(gx,gz)
nn=lambda A:A[np.linspace(0,A.shape[0]-1,H).round().astype(int)[:,None],np.linspace(0,A.shape[1]-1,W).round().astype(int)[None]]
sh=np.clip(.86-(gx*.42-gz*.42)/np.sqrt(1+gr**2),.35,1.25); man=nn(MAN)
def sheet(title,sub,color):
    c=color*sh[...,None]*.62+255*.36
    for st,al in((1,.16),(5,.62)):
        k=np.floor(hh/st); e=(k!=np.roll(k,1,0))|(k!=np.roll(k,1,1)); e&=gr<(3.2 if st==5 else 1.0)
        if st==5: e|=np.roll(e,1,0)
        c[e]=c[e]*(1-al)+np.array([60,44,30])*al
    im=Image.new('RGB',(W+PW,H+TOP+14),(250,248,243)); im.paste(Image.fromarray(np.clip(c,0,255).astype('u1')),(0,TOP)); d=ImageDraw.Draw(im,'RGBA')
    d.text((14,8),title,fill=INK,font=F(27)); d.text((14,41),sub,fill=(90,82,74),font=F(15))
    for a in range(-1200,X1,50): d.line([U(a,Z0),U(a,Z1)],fill=(0,0,0,22)); d.text((U(a,Z0)[0]+2,TOP+1),f'x{a}',fill=(0,0,0,130),font=F(11))
    for b in range(-1000,Z1,50): d.line([U(X0,b),U(X1,b)],fill=(0,0,0,22)); d.text((2,U(X0,b)[1]+1),f'z{b}',fill=(0,0,0,130),font=F(11))
    u,v=W-150,H+TOP-26; d.rectangle([u,v,u+20*K,v+6],fill=INK); d.rectangle([u+10*K,v+1,u+20*K-1,v+5],fill=(255,255,255)); d.text((u,v-17),'0      10     20m',fill=INK,font=F(13)); d.polygon([(W-24,TOP+12),(W-32,TOP+40),(W-24,TOP+34),(W-16,TOP+40)],fill=INK); d.text((W-29,TOP+42),'北',fill=INK,font=F(14))
    return im,d
def elev(d,P): 
    for a,b in P: y=HT(a,b)[0]; u,v=U(a,b); d.ellipse([u-2,v-2,u+2,v+2],fill=INK); d.text((u+4,v-6),f'{y:+.1f}',fill=INK,font=F(12),stroke_width=2,stroke_fill=(255,255,255,190))
def lab(d,a,b,t,f=15,c=INK,anc='mm'): u,v=U(a,b); d.multiline_text((u,v),t,fill=c,font=F(f),anchor=anc,align='center',stroke_width=3,stroke_fill=(255,255,255,205),spacing=2)
def pl(d,P,c,w,dash=0,arrow=0):
    q=[U(p[0],p[1]) for p in P]
    if dash:
        for a,b in zip(q,q[1:]):
            l=math.hypot(b[0]-a[0],b[1]-a[1]); n=max(1,int(l/dash))
            for i in range(0,n,2): d.line([(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n),(a[0]+(b[0]-a[0])*min(1,(i+1)/n),a[1]+(b[1]-a[1])*min(1,(i+1)/n))],fill=c,width=w)
    else: d.line(q,fill=c,width=w,joint='curve')
    if arrow:
        a,b=q[-2],q[-1]; t=math.atan2(b[1]-a[1],b[0]-a[0]); s=arrow; d.polygon([b,(b[0]-s*math.cos(t-.45),b[1]-s*math.sin(t-.45)),(b[0]-s*math.cos(t+.45),b[1]-s*math.sin(t+.45))],fill=c)
def panel(d,L_,y=TOP+4):
    x=W+16
    for q in L_:
        if q is None: y+=10; continue
        if isinstance(q,str): q=(q,)
        t=q[0]; f=q[2] if len(q)>2 else 15; col=q[1] if len(q)>1 else None
        if col is not None: d.rectangle([x,y+2,x+22,y+15],fill=col,outline=INK); tx=x+30
        else: tx=x
        w=PW-26-(tx-x); ln='';out=[]
        for ch in t:
            if ch=='\n' or d.textlength(ln+ch,font=F(f))>w: out.append(ln); ln='' if ch=='\n' else ch
            else: ln+=ch
        out.append(ln)
        for o in out: d.text((tx,y),o,fill=INK,font=F(f)); y+=f+5
        y+=3
    return y
SC=dict(石灰=(214,206,176),上=(196,164,120),泥=(158,160,152),下=(186,140,100),頁=(172,158,140),礁=(112,110,108),砂=(218,204,170))
e=hh-nn(off); strata=np.zeros(hh.shape+(3,)); names=list(SC.values())
for (t,b,_,_),col in zip(LAY,names): strata[(e<=t)&(e>b)]=col
for i_ in range(len(HARD)): strata[(e>26)&(e>BED[i_])&(e<=BED[i_+1])]=np.array(SC['石灰'])*(.80+.24*HARD[i_])
strata=np.clip(strata,0,255); soil=(gr<.42)&(hh>4)&(man==0); strata[soil]=strata[soil]*.45+np.array([150,166,110])*.55
bed=(man>0); cut=np.array([[0,0,0],[196,188,174],[128,118,108],[214,206,192],[196,170,136],[184,166,146],[142,134,124]])
# ---- 1 土地
im,d=sheet('段1　土地の成り立ち','色は地表に出ている岩の層。等高線は細線1m・太線5m。人の手はまだ入れていない順に読む',strata)
pl(d,GU,(170,30,20,230),4,14); pl(d,[(-1086,-1006),(-1092,-930)],(170,30,20,120),3,14)
t=np.linspace(-46,48,40); pl(d,[(C[0]+19*math.sin(math.radians(q)),C[1]-19*math.cos(math.radians(q))) for q in t],(140,40,120,230),4); 
for q in t[::4]: a,b=C[0]+19*math.sin(math.radians(q)),C[1]-19*math.cos(math.radians(q)); pl(d,[(a,b),(C[0]+24*math.sin(math.radians(q)),C[1]-24*math.cos(math.radians(q)))],(140,40,120,230),2)
pl(d,[(C[0]+r*math.sin(math.radians(a)),C[1]-r*math.cos(math.radians(a))) for r,a in((30,-42),(52,-40),(76,-36),(92,-20),(96,4),(90,24),(74,36),(50,40),(30,46))],(140,40,120,200),3,12)
pl(d,CAVE,(20,20,20,220),4,10)
for a,b,t_,f in((-1143,-792,'①断層\n東が6m落ちた割れ目',15),(-1105,-918,'②沢\n砕けた岩を雨が掘った',14),(-1030,-771,'③滑り落ちた崖の跡',14),(-1032,-822,'④地滑りの舌\n泥岩の上を滑って棚へ乗った',16),(-1064,-857,'⑤中棚：硬い下の砂岩の上面',15),(-956,-857,'中棚の東',13),(-991,-884,'⑥縁の欠け\n舌の先が割った',13),(-1062,-881,'⑦頁岩の低い段',13),(-1185,-940,'⑧天井の落ちた\n海の洞',15),(-1138,-934,'⑨残った天井\n（尾根）',13),(-1056,-941,'礁の背',13),(-938,-934,'礁の背',13),(-1072,-957,'⑩石の扇',13),(-1008,-962,'⑪礁の平',14),(-985,-1000,'⑫引く潮の掘った筋　東へ下る',14),(-968,-763,'⑬溶けた窪地',13),(-1046,-734,'⑮縁の大壁　高さ 26→91m\n固い石灰の層が垂直に、軟らかい層が棚に残った',17),(-1066,-707,'⑯岩頭 頂112m\n割れ目が一本通る',13),(-1040,-752,'大巻きの筋',12),(-1097,-827,'⑰西の柱\n39m',14),(-934,-824,'⑱東の柱\n44m',14),(-1186,-812,'墓の上の岩\n57m',14),(-1144,-880,'⑲街道が\n切り通す岩',12),(-1125,-690,'五つ折れの道',14),(-940,-812,'⑭雨の溝と、昔の汀の段',13),(-1172,-1002,'尾根の頭',13)): lab(d,a,b,t_,f)
elev(d,[(-1128,-908),(-1172,-988),(-1183,-952),(-1070,-868),(-945,-862),(-1062,-890),(-985,-962),(-1012,-991),(-932,-983),(-1100,-787),(-1150,-752),(-930,-776),(-1050,-726),(-1010,-715),(-940,-705),(-1070,-696),(-1070,-743),(-1070,-737.5),(-1062,-732),(-1040,-750),(-968,-770),(-935,-830),(-1030,-790),(-1112,-880),(-1200,-840)])
SA=[(-985,-1008),(-985,-962),(-1010,-912),(-1013,-868),(-1015,-848),(-1030,-836),(-1030,-792),(-1049,-757),(-1049,-652)]; SB=[(-1208,-927),(-912,-927)]
for P,n in((SA,'A'),(SB,'B')): pl(d,P,(0,70,160,210),2,18); [lab(d,P[i][0]+o[0],P[i][1]+o[1],n+("'" if i else ''),20,(0,70,160)) for i,o in((0,(4,3)),(-1,(-4,-2)))]
panel(d,[('岩の層（上から）',None,18),*[(f'{n}　{"" if b<-59 else f"{t:+.0f}〜{b:+.0f}m　"}{dict(soft="軟らかい→斜面",hard="硬い→崖と棚",step="硬軟の重なり→細い段",mid="硬い→背と平",flat="溜まる")[k]}',c) for (t,b,k,n),c in zip(LAY,names)],('土と草が載る所',(178,184,140)),None,('できた順',None,18),
 '1. 硬い砂岩2枚と軟らかい泥岩が重なる。海が軟らかい層をえぐり、硬い層が棚に残った。中棚の床は、下の砂岩の上面そのもの。','2. 断層①が岩を砕き、雨が沢②に掘った。崖で唯一ゆるい切れ目なので、人は最初ここから降りた。','3. 泥岩の上面から水が湧き、上の石灰が滑った③④。舌は棚を越え、先の重みで縁を割った⑥。','4. 波が西に洞をうがち、天井が落ちて窪⑧になった。残った天井が尾根⑨で、今の街道が通る。尾根の下に洞の残りが45m抜けている（黒の破線）。','　上の石灰は、海が引いてから風と雨が割った。割れ目の少ない所だけが壁⑮と柱⑰⑱に残り、いちばん深い割れ目が縁の岩頭を貫いている⑯。','5. 引く潮は東の口へ抜けるので、底は東へ下り、いちばん低い所に水が残る⑫。','6. 台地の雨は石灰を溶かして窪地⑬を作り、水の無い谷で沢へ集まる。',None,('平らなだけの面・一様な斜面を残さないための確かめ',None,16),f'傾き0.02未満の面は全体の{(np.hypot(*np.gradient(h,S))<.02).mean()*100:.0f}%。ほぼ人が切った平場（棚・長屋・荷場・窪の底）で、残りは水の底。',None,('断面の位置',(0,70,160)),"A-A'：底の船→宙の船→下の棚→長屋→上の棚→足場の街→縁　B-B'：窪→洞と尾根→崖→底"])
im.save(OUT+'1_tochi.png')
# ---- 2 水（雨の流れは高さから計算）
g1=gaussian_filter(h,.8)[::2,::2]; n,m=g1.shape; fill=np.full((n,m),1e9); q=[];
for i in range(n):
    for j in(0,m-1): fill[i,j]=g1[i,j]; heapq.heappush(q,(g1[i,j],i,j))
for j in range(m):
    for i in(0,n-1): fill[i,j]=g1[i,j]; heapq.heappush(q,(g1[i,j],i,j))
par=np.full((n,m,2),-1); order=[]; done=np.zeros((n,m),bool)
while q:
    v,i,j=heapq.heappop(q)
    if done[i,j]: continue
    done[i,j]=1; order.append((i,j))
    for a in(-1,0,1):
        for b in(-1,0,1):
            y,x_=i+a,j+b
            if (a or b) and 0<=y<n and 0<=x_<m and not done[y,x_] and max(g1[y,x_],v+1e-4)<fill[y,x_]: fill[y,x_]=max(g1[y,x_],v+1e-4); par[y,x_]=(i,j); heapq.heappush(q,(fill[y,x_],y,x_))
acc=np.ones((n,m))
for i,j in reversed(order):
    if par[i,j,0]>=0: acc[tuple(par[i,j])]+=acc[i,j]
wat=np.where((hh<-14)[...,None],np.array([150,182,192]),np.where((hh<-12.6)[...,None],np.array([186,198,190]),np.array([226,220,206]))).astype(float); wat[bed&(hh>-14)]=[206,200,188]
im,d=sheet('段2　水：雨・湧き水・潮','青い線は高さから計算した雨の道（太いほど多い）。破線は人が掘った溝',wat)
for i in range(1,n-1):
    for j in range(1,m-1):
        if acc[i,j]>190 and par[i,j,0]>=0 and g1[i,j]>-44.5: 
            w=1+min(5,int(math.log2(acc[i,j]/170))); a=U(X0+j,Z0+i); b=U(X0+par[i,j,1],Z0+par[i,j,0]); d.line([a,b],fill=(30,90,170,210),width=w)
k=hh<-14; e_=(k!=np.roll(k,1,0))|(k!=np.roll(k,1,1)); ys,xs=np.nonzero(e_); 
for y,x_ in zip(ys[::1],xs[::1]): d.point((x_,y+TOP),fill=(180,20,20)); d.point((x_+1,y+TOP),fill=(180,20,20)); d.point((x_,y+TOP+1),fill=(180,20,20))
for a,b,r in POOL: u,v=U(a,b); d.ellipse([u-r*K,v-r*K*.77,u+r*K,v+r*K*.77],fill=(40,96,130,190),outline=(20,60,90))
for k_,P in DITCH.items(): pl(d,P,(0,120,200),4 if k_!='水溜' else 6,7,9)
for a,b,t_ in SPR: u,v=U(a,b); d.ellipse([u-8,v-8,u+8,v+8],fill=(0,150,220),outline=(255,255,255),width=2); lab(d,a,b-4,t_,13,(0,70,130))
pl(d,CAVE,(0,60,120),7,12); lab(d,-1132,-936,'洞　満ちると水深1〜6m',13,(0,60,120))
for P in([(-915,-984),(-938,-986),(-962,-994),(-990,-999),(-1016,-990),(-1040,-979),(-1064,-981)],): pl(d,P,(0,70,160,170),9,0,26)
for a,b,t_,f in((-960,-1003,'満ちる潮はここから：筋を上って西へ',14),(-1183,-944,'窪の池\n引き 0m／満ち 0.7m',14),(-1123,-846,'水溜め\n8m×深さ1.6',13),(-1094,-914,'沢の落ち口\n棚の水も雨もここで底へ',13),(-1072,-957,'真水の溜まり\n底でただ一つ塩気が無い',13),(-996,-868,'溝の水は揚げ坂を濡らし\n荷が滑る',13),(-1052,-861,'棚は東へ1%　雨は溝へ',13),(-968,-770,'窪地に溜まり、地下へ',12),(-1012,-829,'二の湧き口が長屋の井戸',12)): lab(d,a,b,t_,f,(16,50,90))
rows=[('底の筋',-47),('船のまわり',-44.4),('一の踊り場',-38.4),('二の踊り場',-31),('斜路を横切る所',-24.4),('三の踊り場',-18.4),('揚げ坂の先',-20),('窪の底・洞',-15),('満ちの面',-14)]
panel(d,[('二つの水面',None,18),('引き：底は干く。残るのは溜まり5つ',(40,96,130)),('満ち：−14.0m（赤い線）。中棚の縁より 2.4〜0.9m 低い＝船着き場になる',(180,20,20)),('しぶきの帯 −14〜−12.6m：いつも濡れて黒い。家も木の床もここには作らない',(186,198,190)),None,('鐘が鳴ってから水が来るまで（毎秒0.8m、初めの12秒は音と風だけ）',None,16),*[f'{a}　{b:+.1f}m　……　{12+(b+48)/.8:.0f}秒' for a,b in rows],None,'大船から三の踊り場まで走って33秒、棚まで40秒。いちばん遠い溜まりからは、途中で3.7秒ぶん水に追いつかれる。行ける遠さが、鐘を任せられる仲間の有無で決まる土地。',None,('雨と湧き水',None,18),'台地の窪地→水の無い谷→沢→水溜め（飲み水）→溢れは沢の滝→底の真水の溜まり→筋→東の口。','泥岩の上面（±0m）の湧き水が一本の線に並ぶ。棚の奥の溝がそれを受け、洗い場→縄を漬ける槽→長屋の下→揚げ坂へ流す。切れ目は無い。','窪の池は雨と満ち潮だけの水。流れ出る先は洞。',None,('濡れの違いが見た目になる',None,18),'−44〜−36 黒い藻とフジツボ／−36〜−14 白い塩の筋が満ち引きの数だけ／−14〜−12.6 黒く濡れる／上は乾いた砂岩。',None,('高さの表の必要な変更',None,16),'引きの水位を −60→−48 に。今は鐘のあと最初の15秒、何も見えない。'])
im.save(OUT+'2_mizu.png')
# ---- 3 道
road=np.full(hh.shape+(3,),0.)+np.array([230,226,216]); road[hh<-14]=[208,216,216]; road[bed]=[220,212,198]
im,d=sheet('段3　道：毎日歩いた所','太さは一日に通る人数。数字は幅／いちばん急な傾き。黒は石段、茶は車、灰は踏み跡',road)
def slope(P): 
    P=np.array(P,float)[:,:2]; q=[]; 
    for a,b in zip(P,P[1:]): n_=max(1,int(math.hypot(*(b-a))/2)); q+=[a+(b-a)*i/n_ for i in range(n_)]
    q.append(P[-1]); q=np.array(q); y=HT(q[:,0],q[:,1]); s=np.abs(np.diff(y))/np.maximum(.5,np.hypot(*np.diff(q,axis=0).T)); return np.percentile(s,90),np.hypot(*np.diff(q,axis=0).T).sum()
BR=(130,78,36,235); BK=(30,28,28,235); GY=(108,104,98,235)
pl(d,[p for p in R6 if p[1]>-1009 and p[1]<-690]+[],BR,13); pl(d,[p for p in CART if p[0]<-912],BR,11)
for (a,b,_),w_ in L.BRG: u,v=U(a,b); d.rectangle([u-15,v-15,u+15,v+15],outline=(200,30,120),width=4)
lab(d,-1112,-802,'橋（沢を渡る）6m',13,(150,20,90)); lab(d,-1093,-916,'石橋 5m',13,(150,20,90)); pl(d,SL,(150,96,50),30); pl(d,[p for p in RIMR],BR,9); pl(d,RIME,BR,8); pl(d,CLEFT+LOOK[1:],BK,8); [pl(d,P,GY,8) for P in LED.values()]; [pl(d,P,(170,60,20,235),4) for P in SCAF.values()]; 
NW=dict(降り段=9,潮の段=9,潮の段下=9,東坂=5,洞の口の段=4)
for k_,P in STAIR.items(): pl(d,P,BK,NW.get(k_,5))
TH={'底の道':8,'棚の表道':9,'棚の裏道':5,'荷場の道':7,'縁の道':3,'鐘の道':4,'窪へ下りる道':5,'墓の道':3,'見張りの道':3,'水汲み道':3,'大船の南':6,'大船の北':5}
for k_,P in WAYS.items(): pl(d,P,GY,TH.get(k_,4))
CAB=[(-1014,-860),(-1012,-820),(-1008,-781)]; pl(d,CAB,(0,110,70),5,16); [d.ellipse([U(*p)[0]-9,U(*p)[1]-9,U(*p)[0]+9,U(*p)[1]+9],fill=(0,110,70)) for p in CAB]
pl(d,[(-1040,-755),(-1040,-719)],(0,110,70),7); CAB2=[(-1000,-846),(-1003,-822),(-1008,-786)]
pl(d,CAVE,(20,20,20),6,10); 
for a,b,_ in LAND: u,v=U(a,b); d.ellipse([u-10,v-10,u+10,v+10],fill=(210,60,30),outline=(255,255,255),width=2)
for n_,(a,b),t_ in(('街道',(-1150,-820),'街道 4.2m／0.24\n沢の西岸に沿って曲がる'),('斜',(-1012,-912),'荷車の斜路 4.4m／0.36\n頁岩の段を削った古い本道'),('降',(-1107,-893),'降り段 2.6m\n札場→棚　52m・15m下りる'),('潮',(-1062,-884),'潮の段 2.2m\n棚→斜路'),('潮2',(-1049,-925),'潮の段 下\n斜路→底　56m'),('棚',(-1070,-868.5),'棚の表道 3m：車が擦れ違う'),('裏',(-1072,-846),'裏道 1.6m：女と子の道'),('東',(-976,-818),'東坂 1.8m\n崩れて途中で飛び下りる'),('揚',(-975,-878),'揚げ坂 9.6m／0.18'),('索',(-1002,-808),'二の巻き（空中の索）\n船の帆柱→上の棚 34m'),('大',(-1026,-751),'三の巻き「大巻き」\n筋の中を真上へ 65m'),('五',(-1124,-690),'五つ折れの道 3.4m／0.30\n221m で 67m 登る'),('割',(-1072,-703),'風の割れ目 2.5m\n74m・六度曲がる'),('見',(-1050,-721),'見下ろし台'),('東',(-960,-703),'都への道 3.2m'),('足',(-1090,-752),'足場の街：折り返す木の段 7本\n＋渡り 3本。一段 16m'),('腹',(-1003,-880),'腹の梯子\n斜路→船の中→棚'),('窪',(-1197,-884),'窪へ下りる道 2m'),('洞口',(-1083,-921),'洞の口の段 1.6m\n沢は渡り板'),('洞',(-1134,-921),'洞の抜け道 45m\n引きの時だけ乾く'),('鐘',(-1160,-980),'鐘の道'),('水',(-1046,-953),'水汲み道'),('底',(-994,-937),'底の道 3m'),('墓',(-1187,-851),'墓の道'),('縁',(-985,-778),'縁の道：見張りと犬だけ'),('長',(-1034,-835),'段の路地 1.8〜2.6m')): lab(d,*[a for a in(a,b)] if 0 else (a,),b if 0 else b,t_,13) if False else lab(d,a,b,t_,13)
tab=[]
for n_,P in(('街道',R6[2:]),('荷車の斜路',CART[:-1]),('降り段',STAIR['降り段']),('潮の段（上・下）',STAIR['潮の段']+STAIR['潮の段下']),('五つ折れの道',RIMR),('風の割れ目',CLEFT),('都への道',RIME),('東坂',STAIR['東坂']),('棚の表道',WAYS['棚の表道']),('窪へ下りる道',WAYS['窪へ下りる道'])): s_,l_=slope(P); tab.append(f'{n_}　{l_:.0f}m　傾き{s_:.2f}')
panel(d,[('一日に通る人数',None,18),('街道・斜路：車12台と40人',BR[:3]),('石段：潮ごとに60人が降りて上がる',BK[:3]),('踏み跡',GY[:3]),('索：人は乗らない。荷と声だけ',(0,110,70)),('息つきの踊り場（手鐘が一つずつ）',(210,60,30)),None,('曲がる理由',None,18),'街道は沢を一度だけ橋で渡り、あとは西岸に沿って折れる。札場で初めて谷が見える。','降り段は沢の壁を避けて三度折れる。折れるたび、下の者の声が聞こえなくなる。','五つ折れの道は、壁の裏の緩い背を使う。車が曲がれるよう、折れ目だけ平ら。割れ目は風が掘ったままの幅で、人と背負い荷だけが通る。車は岩頭の東を回って都へ。','潮の段は、頁岩の硬い段（4mおき）に踊り場を合わせた。だから高さがそろう。','中坂の五つの石段は一直線に並べない。上から水と荷が一気に落ちないため。戸口から戸口へ、必ず路地を歩いて次の石段へ行く。',None,('擦り減り',None,18),'潮の段は谷側だけ減る（人は壁に手を付いて上がる）。揚げ坂は中央に二本の溝。棚の表道は選り場の前で広がる。',None,('近道',None,18),'★腹の梯子：下の棚へ、宙の船の中を抜けて登る　①東坂：崩れた三の段から2.4m飛び下りる（戻れない）　②洞：引きの間だけ、窪から底の口へ　③索の籠：上から石を載せると一人ぶん下りる　④水溜めの溢れ口：沢の中を棚の裏へ',None,('長さと傾き',None,16),*tab])
im.save(OUT+'3_michi.png')
# ---- 4 区割り
par_=np.full(hh.shape+(3,),0.)+np.array([233,229,220]); par_[hh<-14]=[206,214,216]; par_[man==2]=[120,112,104]
im,d=sheet('段4　区割り：一続きの仕事の形','①〜⑩の順に、船の板一枚が海の底から縁の上まで 137m 動く。建物は隣と壁を分け合い、段の石垣を背にする',par_)
POL=lambda r0,r1,a0,a1,n_=8:[(C[0]+r*math.sin(math.radians(a)),C[1]-r*math.cos(math.radians(a))) for r,a in [(r0,a0+(a1-a0)*i/n_) for i in range(n_+1)]+[(r1,a1+(a0-a1)*i/n_) for i in range(n_+1)]]
def pg(P,c,t=None,f=13,o=INK,w=2,at=None):
    d.polygon([U(*p[:2]) for p in P],fill=c+(150,) if len(c)==3 else c); q=[U(*p[:2]) for p in P]; d.line(q+[q[0]],fill=o,width=w)
    if t: a=at or (sum(p[0] for p in P)/len(P),sum(p[1] for p in P)/len(P)); lab(d,*a,t,f)
def box(cx,cz,w_,l_,a=0): a=math.radians(a); return [(cx+u*math.cos(a)-v*math.sin(a),cz+u*math.sin(a)+v*math.cos(a)) for u,v in((-w_/2,-l_/2),(w_/2,-l_/2),(w_/2,l_/2),(-w_/2,l_/2))]
HO=(206,150,120); WK=(226,196,120); HL=(150,186,196); GD=(170,190,140); ST=(190,178,206)
# 大船と台船
sx,sz,sa=-985,-962,-19; al=math.radians(sa); ax=lambda u,v:(sx+u*math.cos(al)-v*math.sin(al),sz+u*math.sin(al)+v*math.cos(al))
hull=[ax(u,v) for u,v in((-31,-4),(-24,-6.6),(-6,-7.5),(12,-7),(24,-4.5),(31,0),(24,4.5),(12,7),(-6,7.5),(-24,6.6),(-31,4))]; pg(hull,(150,120,96),None,14,INK,3)
for u in(-10,10): pl(d,[ax(u,-7.6),ax(u,7.6)],INK,3,8)
lab(d,*ax(-20,0),'解き終えた尾\n竜骨と肋だけ',12); lab(d,*ax(0,0),'①解き場\n外板を剥ぐ',14); lab(d,*ax(20,0),'手付かずの腹\n名のある物',12)
for i,(a,b,t_) in enumerate(CR): pg(box(a,b,18,6.2,t_),(170,150,120),'②台船' if i in(0,3) else None,13)
pg([(-995.3,-893),(-986.6,-893),(-985.6,-866),(-986,-851),(-994.5,-851),(-994.8,-866)],(200,170,130),'③揚げ坂\n満ち潮で乗せる',14)
pg([(-1006,-868),(-996,-867),(-996,-852),(-1006,-852)],WK,'④ばらし場',12); pg([(-984,-867),(-958,-867),(-957,-855),(-984,-854)],WK,'④ばらし場 東\n大物・錨・鎖',13)
s2=lambda u,v:(S2[0]+u*math.sin(S2[2])+v*math.cos(S2[2]),S2[1]-u*math.cos(S2[2])+v*math.sin(S2[2]))
pg([s2(u,v) for u,v in((-23,-4.5),(-16,-5.9),(4,-6.2),(16,-4.6),(25,0),(16,4.6),(4,6.2),(-16,5.9),(-23,4.5))],WK,None,12,INK,3)
bays=[('木',-19.5),('鉄',-12.5),('布と綱',-5.5),('壺と油',1.5),('名のある物',9)]
for i_,(t_,a) in enumerate(bays): lab(d,*s2(a,0),t_,12); pl(d,[s2(a+3.6,-6),s2(a+3.6,6)],INK,2)
lab(d,-1041,-880,'⑤縁に座った船「宙の船」\n肋の間を五つの選り場に使う\n舳先は縁から 23m 宙へ',14)
pg([(-1072,-868),(-1058,-868),(-1058,-858),(-1072,-858)],WK,'綱と帆の\n干し場',12); pg([(-1094,-866),(-1077,-868),(-1075,-855),(-1090,-853)],HL,'亡骸の間\n湧き水で洗う',14)
pg([(-1056,-853),(-1048,-853),(-1048,-848.6),(-1056,-849)],HL,'漬け槽',11)
hn=[('一の段',3,'頭の家・鐘番の家・見習い小屋'),('二の段',4,''),('三の段',5,''),('四の段',5,''),('五の段',3,'')]
own=[['頭','鐘番','薬師'],['潜り手 兄弟','巻き手 三人','寡婦 縫い','札番'],['挽き手','潜り手 新','子ども宿','縛り手','（落ちた）'],['選り手','選り手 母娘','名改め','竈と湯','（傾く）'],['綱干し場','網と浮き','台船の道具']]
for (a,b,yy,t_,nm),(nm2,k_,_),ow in zip(TER,hn,own):
    e0,e1=-t_+6,t_-4
    if nm in('三の段','四の段'): e1=t_-2
    ws=np.linspace(e0,e1,k_+1); gap=1.3
    for i in range(k_):
        ow=ow; dead='（' in ow[i]; a0,a1=ws[i],ws[i+1]-(gap if i==k_//2-1 else 0); dep=6.2 if nm!='五の段' else 5.2; pg(POL(a+.5,a+.5+dep,a0+2,a1+2),(150,140,132) if dead else (HO if nm!='五の段' else WK),ow[i],11,INK,3)
    lab(d,C[0]+(a+b)/2*math.sin(math.radians(-t_-4)),C[1]-(a+b)/2*math.cos(math.radians(-t_-4)),f'{nm}\n{yy:+.1f}m',13,(120,50,30))
pg([(-1090,-802),(-1070,-797),(-1069,-786),(-1086,-785)],WK,'車の輪直し',12); pg(box(-1007,-781,12,8,0),(150,196,160),'⑥索の上駅',13); pg(box(-1040,-759,16,8,0),(150,196,160),'⑦大巻きの足もと',12); pg(box(-1036,-719,15,7,0),(150,196,160),'⑦大巻き\n踏み車',12)
for k_,P in LED.items():
    L_=np.hypot(*np.diff(np.array(P)[:,:2],axis=0).T).sum(); nn_=int(L_/9); q=np.linspace(0,L_,nn_*6+1); c_=np.r_[0,np.cumsum(np.hypot(*np.diff(np.array(P)[:,:2],axis=0).T))]; X_=np.interp(q,c_,[p[0] for p in P]); Z_=np.interp(q,c_,[p[1] for p in P])
    for i_ in range(nn_):
        a_=slice(i_*6,i_*6+(6 if i_%3==1 else 7)); f_=[(x_,z_+2.6) for x_,z_ in zip(X_[a_],Z_[a_])]; b_=[(x_,z_-(1.2 if i_%2 else 2.2)) for x_,z_ in zip(X_[a_],Z_[a_])]; pg(f_+b_[::-1],HO if '東' not in k_ else ((226,196,120) if i_%2 else HO),None,11,INK,2)
for P in SCAF.values(): pl(d,P,(170,60,20,235),4)
for k_ in range(60): x_=-1088+k_*2.6; z_=float(np.interp(x_,[-1088,-1062,-1050,-1034,-1012,-984,-958,-934],[-722.5,-726,-728.5,-723,-714.5,-709,-712,-706])); u,v=U(x_,z_); d.ellipse([u-3,v-3,u+3,v+3],fill=(250,190,40),outline=(120,60,10))
lab(d,-972,-717,'縁の灯　六十の灯皿\n降りている人の数だけ点る',14,(140,70,0)); lab(d,-1108,-705,'迎え灯',13,(140,70,0)); pg([(-1000,-707),(-975,-701),(-950,-703),(-930,-697),(-932,-680),(-960,-684),(-1000,-690)],WK,'風の干し場：塩を抜いた材を二年立てる',13); lab(d,-1086,-752,'一の岩棚 +42　竈・湯・子ども',13,(120,50,30)); lab(d,-1099,-731,'二 +58\n綱打ち・籠編み',12,(120,50,30)); lab(d,-1092,-725,'三 +74　巻き手・灯守',12,(120,50,30)); pg([(-1116,-796),(-1093,-801),(-1089,-784),(-1098,-777),(-1112,-784)],WK,'⑧荷場\n車12台',14)
pg(box(-1127,-908,9,7,20),ST,'⑨札場',14); pg(box(-1172,-993,14,13,0),ST,'⑩鐘',17); lab(d,-1172,-982,'札場から合図の綱60m',12)
pg(L.KB,(150,190,204),'木場：外した板を満ち潮で\n洞から入れ、浮かべて塩を抜く',14); pg([(-1168,-934),(-1162,-914),(-1156,-915),(-1160,-936)],WK,'挽き場',12)
pg([(-1204,-884),(-1186,-868),(-1172,-854),(-1168,-859),(-1182,-874),(-1200,-890)],GD,'帰らなかった者の墓',12); pg([(-1206,-872),(-1188,-856),(-1174,-843),(-1170,-848),(-1184,-862),(-1203,-878)],GD,'名の無い者の墓',12)
pg(box(-1176,-761,10,8,8),HO,'見張り小屋\n谷の息を読む',12); pg(box(-1123,-846,8,8,0),HL,'水溜め',12)
for r,n_ in((13,'塩に強い草の畑'),(9,'')): pass
pg([(-1092,-768),(-1076,-758),(-1062,-760),(-1062,-769),(-1080,-775)],GD,'窪地の畑',12); pg([(-980,-772),(-968,-778),(-956,-770),(-958,-756),(-974,-752)],GD,'窪地の畑\n風が当たらない',12)
CH=[ax(0,0),(-998,-945),(-991,-893),(-990,-862),(-1002,-858),s2(-19,0),s2(9,0),s2(-4,0),(-1012,-820),(-1008,-781),(-1022,-768),(-1040,-757),(-1040,-719),(-1010,-712),(-975,-705),(-940,-703),(-914,-707)]; pl(d,CH,(200,30,30,200),5,0,20)
pl(d,[(-1003,-958),(-1040,-950),(-1085,-938),(-1108,-931),(-1160,-924),(-1178,-935)],(0,90,160,200),4,12,16)
pl(d,[(-1127,-908),(-1150,-950),(-1172,-986)],(120,60,160,220),3,8)
panel(d,[('板一枚の道のり（赤）',None,18),'①引き潮：腹の中で外板を剥ぎ、綱を掛ける　②台船に縛る　鐘→満ちる　③一の巻き＝潮が台船ごと28m持ち上げ、揚げ坂へ乗せる　鐘→引く　④ばらす　⑤宙の船の肋の間で五つに選る　⑥二の巻き＝船の帆柱から索で34m、家々の屋根の上を越えて上の棚へ　⑦三の巻き＝大巻きで筋の中を65m、縁へ　風の干し場→都への道。','安い物（綱・壺・古い鉄）は上の棚で止まり、⑧荷場から車で街道へ。だから出口が二つある。','長い材だけは青の道：満ち潮に浮かべ、洞をくぐらせて木場へ。',None,('持ち主',None,18),('住まい：石垣を背に、隣と壁を分ける',HO),('仕事場：天井は無いか布',WK),('水を使う所',HL),('索と荷',(150,196,160)),('知らせる所',ST),('墓と畑',GD),('落ちた家',(150,140,132)),None,('寸法の決まり',None,18),'段の高さ 4.4〜5.3m（石垣で受ける）／奥行き 10〜12m＝家6.2＋路地2.2＋縁石0.6＋前庭／家の間口 7〜11m、壁は共有／路地の抜けは段に一か所、幅1.3m相当','宙の船 長さ48・幅12・舷の高さ9m。縁に25m載り、23mが宙に出る','岩棚の家 間口9m・奥行き4〜5m。二軒ごとに壁を共有し、背は岩。床の先は宙に出て、足場の柱が受ける','足場 一折れ4m、四折れで16m。踏み板1.4m','揚げ坂 9.6×43m、傾き0.18。台船 18×6.2m が乗る','棚の縁から水面まで：引き 32m、満ち 2.4m（西）〜0.9m（東）',None,('孤立した建物が無いことの確かめ',None,18),'戸口はすべて路地か表道に面する。鐘と見張り小屋だけが離れるが、鐘は札場と綱で、見張りは沢の音でつながる。',None,('鐘の意味（紫の線）',None,18),'札場に全員の札が戻るまで、綱は引かれない。札が一枚足りないまま、最後の鐘が鳴った。'])
im.save(OUT+'4_kuwari.png')
# ---- 断面
def section(P,name,sub,out,marks,extra=None,k=5.6,top=38):
    P=np.array(P,float); D=[0]; 
    for a,b in zip(P,P[1:]): D.append(D[-1]+math.hypot(*(b-a)))
    s=np.arange(0,D[-1],.25); xs=np.interp(s,D,P[:,0]); zs=np.interp(s,D,P[:,1]); y=HT(xs,zs); of=map_coordinates(off,[(zs-Z0)/S,(xs-X0)/S],order=1)
    TOPY,BOT=top,-62; W_=int(D[-1]*k)+120; H_=int((TOPY-BOT)*k)+150; im=Image.new('RGB',(W_,H_),(250,248,243)); d=ImageDraw.Draw(im,'RGBA'); u=lambda a:70+a*k; v=lambda b:70+(TOPY-b)*k
    d.text((14,8),name,fill=INK,font=F(26)); d.text((14,40),sub,fill=(90,82,74),font=F(15))
    d.rectangle([u(0),v(-14),u(D[-1]),v(BOT)],fill=(150,186,198,120))
    for i in range(len(s)-1):
        a,b=u(s[i]),u(s[i+1])+1
        for (t,bt,_,_),c in zip(LAY,names):
            t_,b_=min(y[i],t+of[i]),bt+of[i]
            if t_>b_: d.rectangle([a,v(t_),b,v(max(b_,BOT))],fill=c)
    for i in range(len(s)-1):
        for j_ in range(len(HARD)):
            lo_,hi_=max(26+of[i],BED[j_]),min(y[i],BED[j_+1])
            if hi_>lo_: d.rectangle([u(s[i]),v(hi_),u(s[i+1])+1,v(lo_)],fill=tuple(int(q_*(.80+.24*HARD[j_])) if q_*(.80+.24*HARD[j_])<255 else 255 for q_ in SC['石灰']))
    d.line([(u(a),v(b)) for a,b in zip(s,y)],fill=INK,width=4)
    d.line([u(0),v(-14),u(D[-1]),v(-14)],fill=(180,20,20),width=2); d.text((u(D[-1])-190,v(-14)-20),'満ちの面 −14.0m',fill=(180,20,20),font=F(15))
    d.line([u(0),v(-48),u(D[-1]),v(-48)],fill=(30,80,140),width=1); d.text((u(D[-1])-190,v(-48)+3),'引きの水位（案）−48m',fill=(30,80,140),font=F(13))
    for b in range(-60,TOPY,10): d.line([u(0)-8,v(b),u(0),v(b)],fill=INK); d.text((6,v(b)-9),f'{b:+d}m',fill=INK,font=F(14)); d.line([u(0),v(b),u(D[-1]),v(b)],fill=(0,0,0,26))
    for a in range(0,int(D[-1])+1,20): d.line([u(a),v(BOT),u(a),v(BOT)+7],fill=INK); d.text((u(a)-10,v(BOT)+9),f'{a}m',fill=INK,font=F(12))
    ground=lambda a:float(np.interp(a,s,y)); dist=lambda X_,Z_:float(s[np.argmin(np.hypot(xs-X_,zs-Z_))])
    if extra: extra(d,u,v,ground,dist,k)
    for (X_,Z_),t,dy in marks: a=dist(X_,Z_); g=ground(a); d.line([u(a),v(g),u(a),v(g+dy)],fill=(60,60,60),width=1); d.multiline_text((u(a),v(g+dy)),t,fill=INK,font=F(14),anchor='md',align='center',stroke_width=3,stroke_fill=(255,255,255,215))
    im.save(OUT+out)
def man_(d,u,v,a,g,k,c=(200,30,30)): d.ellipse([u(a)-2.2,v(g+1.75)-2,u(a)+2.2,v(g+1.45)+2],fill=c); d.line([u(a),v(g+1.45),u(a),v(g)],fill=c,width=3)
def exA(d,u,v,g,D,k):
    W_=(90,60,40); B_=lambda P,f=None,w=2: (d.polygon([(u(a),v(b)) for a,b in P],fill=f,outline=W_),d.line([(u(a),v(b)) for a,b in list(P)+[P[0]]],fill=W_,width=w)); T_=lambda a,b,t_,f=13,c=INK: d.multiline_text((u(a),v(b)),t_,fill=c,font=F(f),anchor='md',align='center',stroke_width=3,stroke_fill=(255,255,255,215))
    a=D(-985,-962); y=g(a)-1.6; B_([(a-7.5,y+9),(a-6.5,y+3),(a-3,y),(a+3,y),(a+6.5,y+3),(a+7.5,y+9)],(150,120,96,150))
    # 宙の船：軸に沿って切れている
    b0,b1=D(-1016,-848),D(-1011,-895); K_=-12.4; B_([(b0,K_+1.5),(b0,K_+11),(b0-8,K_+9),(b1+10,K_+9),(b1,K_+12),(b1+3,K_+4),(b1+9,K_+.4),(b0-4,K_)],(150,120,96,190),3)
    for q in range(1,6): a=b0-1-q*7; d.line([u(a),v(K_),u(a),v(K_+9)],fill=W_,width=3)
    for a,yb in((b1+7,0),(b1+12,0),(b1+17,0)): d.line([u(a),v(K_+.4),u(a+1),v(g(a+1))],fill=(150,60,20),width=4)
    m=D(-1014,-862); d.line([u(m),v(K_),u(m),v(16)],fill=W_,width=5); T_(m-1,17,'帆柱＝二の巻きの腕',13); e=D(-1030,-786); d.line([u(m),v(15.5),u(e),v(25)],fill=(0,110,70),width=3); d.rectangle([u((m+e)/2-1),v(20.2),u((m+e)/2+1),v(18.2)],fill=(170,140,100),outline=INK); d.line([u(e),v(g(e)),u(e),v(26)],fill=W_,width=5)
    for z_,t_ in((-793.5,'一の段'),(-803.5,'二'),(-814.5,'三'),(-825.5,'四'),(-834.5,'五')):
        b=D(-1030,z_); y=g(b); B_([(b-3,y),(b-3,y+3.4),(b,y+5.6),(b+3,y+3.4),(b+3,y)],(206,150,120,190))
    # 足場の街：岩棚の家と、折り返す段
    for z_,yy,n_ in((-743.5,42.2,'一の岩棚 +42'),(-737.3,58.2,'二の岩棚 +58'),(-731,74.3,'三の岩棚 +74')):
        b=D(-1049,z_); B_([(b-6.5,yy),(b-6.5,yy+5.2),(b-1.5,yy+6.8),(b+1.6,yy+5.6),(b+1.6,yy)],(206,150,120,200)); T_(b-22,yy+1,n_,14,(120,50,30)); d.line([u(b-6),v(yy),u(b-6),v(max(g(b-6),yy-16))],fill=(150,60,20),width=3)
    for z0,y0,z1,y1 in((-756,26.5,-749.5,42.2),(-749.5,42.2,-743,58.2),(-743,58.2,-736.5,74.3),(-736.5,74.3,-729,91)):
        a0,a1=D(-1049,z0)-2,D(-1049,z1)-2
        for q in range(4): c0,c1=(a0,a1) if q%2==0 else (a1,a0); d.line([u(c0-2 if q%2==0 else c0),v(y0+(y1-y0)*q/4),u(c1 if q%2==0 else c1-2),v(y0+(y1-y0)*(q+1)/4)],fill=(170,60,20),width=3)
    b=D(-1049,-727); d.line([u(b-7),v(96.5),u(b+3),v(99),u(b+3),v(91)],fill=W_,width=4); d.line([u(b-7),v(96.5),u(b-7),v(27)],fill=(0,110,70),width=2); d.ellipse([u(b+1),v(100),u(b+9),v(92)],outline=W_,width=3); T_(b-40,97,'大巻き（奥の筋の中）\n踏み車と水の重し　65m',14,(0,90,60))
    b=D(-1049,-700); d.line([u(b),v(g(b)),u(b),v(g(b)+8)],fill=W_,width=4); d.ellipse([u(b)-6,v(g(b)+9)-6,u(b)+6,v(g(b)+9)+6],fill=(250,170,40)); T_(b+22,g(b)+7,'迎え灯（60m 西の岩の上）',14,(150,80,0))
    for X_,Z_ in((-985,-990),(-1000,-932),(-1013,-906),(-1025,-841),(-1040,-774),(-1049,-725.5)): man_(d,u,v,D(X_,Z_),g(D(X_,Z_)),k)
section(SA,"断面 A-A'　底の船から縁まで　高さの差 137m（縦横同じ縮尺）",'赤い人は身長1.75m。線は途中で折れる（位置は段1の図）。船・家・足場は大きさを見るための輪郭で、部品ではない','5_danmen_A.png',[((-985,-1002),'引く潮の筋',6),((-985,-962),'大船（底で解く）\n長さ62・幅15・高さ9m',13),((-1012,-905),'荷車の斜路\n船の腹の下をくぐる',-9),((-1014,-885),'',0),((-1030,-766),'上の棚 +20〜26m\n幅 45m　荷場・畑・馬',9),((-1049,-712),'風の割れ目\n幅2.5・深さ15m',24)],exA,4.7,124)
def exB(d,u,v,g,D,k):
    P=[(D(a,-927),y) for a,b,y in CAVE]; up=[(u(a),v(y+5.2+.6*math.sin(i*2))) for i,(a,y) in enumerate(P)]; lo_=[(u(a),v(y)) for a,y in P]; d.polygon(up+lo_[::-1],fill=(46,44,48),outline=INK); d.polygon([(u(P[0][0]),v(-14)),(u(P[-1][0]),v(-14))]+[(u(a),v(y)) for a,y in P[::-1]],fill=(90,130,150,160)); d.text((u((P[0][0]+P[-1][0])/2),v(-11.6)),'洞 45m・高さ5m',fill=(255,255,255),font=F(14),anchor='mm')
    for X_ in(-1180,-1143,-1060,-1000,-940): man_(d,u,v,D(X_,-927),g(D(X_,-927)),k)
section(SB,"断面 B-B'　西の窪・尾根・崖・底（縦横同じ縮尺）",'海が掘った洞の、天井が落ちた所が窪、残った所が尾根。尾根の上を街道が、下を板が通る','6_danmen_B.png',[((-1180,-927),'木場の窪\n底 −14.7m',11),((-1137,-927),'尾根　街道 +3.4m\n頂の幅 約14m',7),((-1112,-927),'崖 20m',12),((-1092,-927),'沢の口と断層',9),((-1053,-927),'礁の背',7),((-1025,-927),'潮の段（下）',12),((-985,-927),'斜路の下の崖錐',7),((-940,-927),'礁の背',9)],exB)
import oblique; oblique.render(OUT+'7_naname_hiki.png',180,24); oblique.render(OUT+'8_naname_michi.png',150,22,water=-14.)
print(os.listdir(OUT))
