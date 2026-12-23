"""図6 眺めの設計：街道を南から北へ歩いた順に、見える物・隠れる物・次に現れる物。python view.py"""
from route import *; from draw import F,Image,ImageDraw
import tempfile
OUT=C+'/docs/regions/plan1/6_nagame.png'; SCR='/tmp/claude-0/s/678062605581/scratchpad/kuro/'
# d=道のり m。(見える, 隠れる, 次に)
ST_=[(12,'裂け目の口。左右の岩が寄る','鋳場の全部。遠くの槌の音だけ','道が左へ折れる'),
(45,'一つ目の曲がり。煙が天井になって溜まる','空のほとんど','赤い噴気の光が岩に映る'),
(88,'二つ目の曲がり。足もとの孔が三つ鳴って噴く','出口','風が正面から来る'),
(125,'出口の光。逆光の岩の縁','立ち岩（右の壁の裏）','畑と岩島の端だけ'),
(146,'最後の岩の角。あと一歩','煙突の列','――'),
(152,'開け。煙突の列・帆・索道の籠','炉の大屋と宿の灯','右下に、砂の段の人の声'),
(172,'下り坂。奥まで三層に並ぶ','帆の足もと','右から黒い岩が寄ってくる'),
(193,'衝立岩の陰。畑で働く者・北の岩塔','立ち岩の全部','橋と、頭の上を渡る籠の影'),
(222,'岩が切れる。前より倍の大きさで現れる','宿の棚の家並み','橋の下に湯の流れ'),
(262,'橋を渡り、積み荷の台。煙突が頭の上','帆（煙突の裏へ回る）','仕上げ小屋の火花'),
(318,'表店の前。滓の滝が正面に落ちている','鋳込み場','滝の裏へ入る細い隙間'),
(372,'北の出口。振り返ると滓の滝と一番煙突','裂け目','街道の先に、大鋳所の釣り台（案）と王都の山')]
EX=[('冷まし場から見上げる',1505,908,1.75,1.7,.42,'谷の底から帆まで90m。宿の灯が棚に並ぶ'),('東の段丘から隧道へ（二度目の溜め）',1630,874,-1.9,1.7,.18,'裏からは、ただの岩山にしか見えない'),('隧道を出た屑の棚（二度目の開け）',1566.5,889,-1.75,1.7,-.12,'暗い34mを抜けた足もとに、仕事の全部が見下ろせる'),('息の頂から北',1612,886,2.55,3.,-.04,'大鋳所816m・火口の縁1206m。南に煤の鐘238m')]
def shot(vs):
    n=tempfile.mktemp('.jpg'); massif.shots(H1,[(x-cx,z-cz,a,u,p) for x,z,a,u,p in vs],n,1.,RR,col=(.52,.47,.42)); im=Image.open(n); im.load(); os.remove(n); return [im.crop(((k%2)*900,(k//2)*420,(k%2)*900+900,(k//2)*420+420)) for k in range(len(vs))]
A=shot([(*at_(d),yaw(d),1.7,.12) for d,*_ in ST_]+[e[1:6] for e in EX])
def sky(im): a=np.asarray(im).astype(int); return float(((a[...,2]>a[...,0]+18)&(a[...,2]>110)).mean())
D_=np.arange(0,L[-1]-22,2.); VS=np.array([[vis(*at_(d),t)[0] for d in D_] for t in TG])
op=next(d for d,v in zip(D_,VS[1]) if v>.5 and d>100); hid=[d for d,v,w_ in zip(D_,VS[1],VS[0]) if d>op and v<.15 and w_<.35]; tm=4.25
print('溜め 0〜%.0fm（%.0f秒）　隠れる %s〜%s'%(op,op/tm,hid[0] if hid else '',hid[-1] if hid else ''))
W_,CW,CH=2560,640,299; top=1010; im=Image.new('RGB',(W_,top+4*(CH+92)+40),(250,248,243)); D=ImageDraw.Draw(im); T_=lambda x,y,t,s=18,c=(30,30,30),a='la',b=0: D.text((x,y),t,font=F(s),fill=c,anchor=a,stroke_width=b,stroke_fill=(250,248,243))
T_(30,16,'図6　眺めの設計（街道を南から北へ、人の足で歩いた順）',33)
# 平面
from draw import base,P,PW,PH,line,curve as _c
pl,_=base(S_ if False else h,inter=5.); pl=pl.crop((0,0,PW,PH)); d2=ImageDraw.Draw(pl)
for q in HOUSE: d2.polygon([P(*p) for p in q['p']],fill=(168,140,112),outline=(50,40,35))
for t,n,q,ht in BLD: d2.polygon([P(*p) for p in q],fill=(150,128,108),outline=(50,40,35))
for x,z,*_r in CHIM: a,b=P(x,z); d2.ellipse([a-13,b-13,a+13,b+13],fill=(40,35,35),outline=(255,240,220),width=3)
for i in range(len(D_)-1):
    a,b=P(*at_(D_[i])),P(*at_(D_[i+1])); v=max(VS[0][i],VS[1][i]); c=(70,70,80) if D_[i]<op else (225,120,30) if v>.35 else (60,90,160); d2.line([a,b],fill=c,width=20)
for i,(d,*_r) in enumerate(ST_):
    x,z=at_(d); a,b=P(x,z); y=yaw(d); e=(a+np.sin(y)*62,b+np.cos(y)*62)
    for s in(-.5,.5): d2.line([(a,b),(a+np.sin(y+s)*62,b+np.cos(y+s)*62)],fill=(170,0,0),width=4)
    d2.ellipse([a-19,b-19,a+19,b+19],fill=(255,255,255),outline=(170,0,0),width=4); d2.text((a,b),str(i+1),font=F(25),fill=(170,0,0),anchor='mm')
for i,q in enumerate(EX): a,b=P(q[1],q[2]); d2.rectangle([a-19,b-19,a+19,b+19],fill=(255,255,255),outline=(20,60,140),width=4); d2.text((a,b),'アイウエ'[i],font=F(24),fill=(20,60,140),anchor='mm')
s_=900/PH; im.paste(pl.resize((int(PW*s_),900),Image.LANCZOS),(30,70)); x0=int(PW*s_)+70
# 見え方の帯
T_(x0,72,'道のり（m）と、見える・隠れる（上から三分の一が見えれば色が付く。濃いほど全部見える。目の高さ1.7m）',19); bx,bw,by=x0+190,1330,130; X_=lambda d:bx+bw*d/D_[-1]
D.rectangle([X_(0),by-8,X_(op),by+34*len(TG)],fill=(226,226,232))
for i,t in enumerate(TG):
    T_(bx-12,by+i*34+15,t[0],19,a='rm')
    for d,v in zip(D_,VS[i]):
        if v>0: k=.25+.75*v; c=tuple(int(250-(250-q)*k) for q in((205,95,25) if i<2 else (40,95,150))); D.rectangle([X_(d),by+i*34+3,X_(d+2),by+i*34+29],fill=c)
    D.line([(bx,by+i*34+33),(bx+bw,by+i*34+33)],fill=(215,215,215))
yb=by+34*len(TG)
for d in range(0,int(D_[-1]),50): D.line([(X_(d),yb),(X_(d),yb+8)],fill=(80,80,80),width=2); T_(X_(d),yb+10,f'{d}m',16,a='ma')
for i,(d,*_r) in enumerate(ST_): D.line([(X_(d),by-10),(X_(d),yb)],fill=(170,0,0),width=1); T_(X_(d),by-12,str(i+1),18,(170,0,0),'mb')
T_(X_(op/2),yb-60,'溜め %.0f秒'%(op/tm),24,(70,70,90),'mm',3); T_(X_(op)+6,yb-26,'← 一歩（%.0fm）で開く'%op,19,(170,0,0),'lm',3)
if hid: T_(X_((hid[0]+hid[-1])/2),by+17*2,'隠れる',19,(40,60,120),'mm',3)
ya_=yb+48; colL=['組み立て（溜め→一歩→開け）',f'・溜め：息の裂け目。幅6m・壁30m、{op:.0f}mを{op/tm:.0f}秒。煙が天井になり、','　三つ鳴って噴く孔で足が止まる。主役は槌の音だけ漏れる','・一歩：右の岩の角。3mで煙突の列が全部出る','・開け：近＝砂の五段と籠、中＝橋と鋳場、遠＝大鋳所の釣り台（案）。','　動く物＝煙突の煙・渡る籠・帆の布と滴・砂の段の人・煤鴉','・余韻：下りの20mは敵も道具も置かない。風と槌だけ',f'・隠す：衝立岩で{hid[0]:.0f}〜{hid[-1]:.0f}m、全部消える。その間に畑の人と岩塔が出る' if hid else '','・着いて違う：工場に見えた崖は、42人の寝床だった','・二度目：東の隧道。暗がりから、上から見下ろす形で開く','・帰り：満ちると裂け目は白い湯気で埋まり、灯だけが並ぶ']
colR=['引力（役割と得、手に入りにくさ）','1 煙突の列と湯取りの帆（目的・見晴らし）','　得＝帆の水で器が一つ増え、頂から次の三つが見える。','　崖の段二つと、42人の前の廊下道を通る','2 空を渡る籠（近道）','　得＝乗れば屑の棚へ直に着く。乗り場は裂け目の手前の','　分かれ道の先。籠は撃たれると止まる','3 砂の五段（戦い・素）','　得＝底の段の銅。上の段を崩すと下の者が埋まる','4 滓の滝の赤い割れ目（危ない得）','　得＝中に固まった取鍋の刃。引き（熱い時）だけ取れる','','見上げる物：一番煙突70m（天端98m）、帆45m（天端106m）']
for i,t in enumerate(colL): T_(x0,ya_+i*27,t,19 if i else 22)
for i,t in enumerate(colR): T_(x0+800,ya_+i*27,t,19 if i else 22)
for a,(c,t) in enumerate((((70,70,80),'主役が見えない（溜め）'),((225,120,30),'主役が見える'),((60,90,160),'一度隠れる'))): D.rectangle([x0+a*320,ya_+390,x0+a*320+40,ya_+410],fill=c); T_(x0+a*320+50,ya_+388,t,19)
rows=[]
for i,a in enumerate(A):
    x=(i%4)*CW; y=top+(i//4)*(CH+92); im.paste(a.resize((CW-8,CH-4),Image.LANCZOS),(x+4,y))
    if i<len(ST_):
        d,s1,s2,s3=ST_[i]; e=float(hh([at_(d)[0]],[at_(d)[1]],G1)[0])+1.7; v,el,ds=vis(*at_(d),TG[1]); m_=max(vis(*at_(d),TG[0])[:2] and [(vis(*at_(d),TG[0])[1] if vis(*at_(d),TG[0])[0]>.3 else 0),(el if v>.3 else 0)]); sk=sky(a); rows.append((i+1,d,round(d/tm),f'{sk:.0%}',round(m_)))
        T_(x+10,y+CH+2,f'{i+1}　{d}m・{d/tm:.0f}秒　空{sk:.0%}'+(f'　主役を見上げる角 {m_:.0f}度' if m_>0 else '　主役は見えない'),18,(170,0,0)); T_(x+10,y+CH+25,'見える：'+s1,17); T_(x+10,y+CH+46,'隠れる：'+s2,17,(70,70,90)); T_(x+10,y+CH+67,'次に：'+s3,17,(20,70,120))
    else: q=EX[i-len(ST_)]; T_(x+10,y+CH+2,f'{"アイウエ"[i-len(ST_)]}　{q[0]}　空{sky(a):.0%}',18,(20,60,140)); T_(x+10,y+CH+27,q[6],17)
T_(30,im.height-30,'画は tools/look_land.py と同じ描き方で、この設計の土地に建物・煙突を箱で立てた下見。煙・灯・人・草・色は入っていない。',18,(90,90,90))
im.save(OUT,optimize=True); im.save(SCR+'6.png'); [print(r_) for r_ in rows]
