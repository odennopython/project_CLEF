import numpy as np,json; from land import *; from view import shade; from PIL import Image,ImageDraw,ImageFont
q=np.load('land.npz'); N,H=q['N'].astype(float),q['H'].astype(float); FP='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'; F=lambda s:ImageFont.truetype(FP,s)
OUT='/home/user/project_CLEF/choso/docs/regions/ashi_block1/'; import os; os.makedirs(OUT,exist_ok=True)
hs=lambda G,a,b:mc(G,[(np.atleast_1d(b)-Z0)/D,(np.atleast_1d(a)-X0)/D],order=1,mode='nearest')
class Sheet:
    def __init__(q,title,sub,box=(X0,Z0,X1,Z1),k=6,G=None,side=560,water=None,pale=0.,cont=1.):
        q.tt=(title,sub); q.b=box; q.k=k; W=int((box[2]-box[0])*k); Hh=int((box[3]-box[1])*k); q.W,q.Hh=W,Hh; q.oy=96
        q.im=Image.new('RGB',(W+side,Hh+q.oy+20),(250,248,242)); q.d=ImageDraw.Draw(q.im)
        if G is not None:
            X,Z=np.meshgrid(box[0]+(np.arange(W)+.5)/k,box[1]+(np.arange(Hh)+.5)/k); g=hs(G,X.ravel(),Z.ravel()).reshape(X.shape); C=shade_(G,X,Z,g,k).astype(float)
            if water is not None: w=np.clip((water-g)/2.2,0,1)[...,None]; C=np.where(g[...,None]<water,(np.array([150,196,214])*(1-w)+np.array([52,104,140])*w)*.85+C*.15,C)
            C=C*(1-pale)+250*pale
            if cont:
                for st,al in((cont,.30),(10.,.5)):
                    f=np.floor((np.minimum(g,12) if st<9 else g)/st+.001); e=(f!=np.roll(f,1,0))|(f!=np.roll(f,1,1)); e[0]=e[:,0]=0; C[e]*=1-al
            q.im.paste(Image.fromarray(np.clip(C,0,255).astype('u1')),(0,q.oy))
        q.d.text((16,12),title,font=F(38),fill=(30,28,24)); q.d.text((18,60),sub,font=F(21),fill=(90,84,74)); q.ly=q.oy+6
        # 方位と物差し
        x,y=W-60,q.oy+22; q.d.polygon([(x,y),(x-10,y+30),(x+10,y+30)],fill=(30,28,24)); q.txt(x,y+44,'北',22,px=1)
        L=20 if k<8 else 10; q.d.rectangle([W-40-L*k,q.oy+Hh-26,W-40,q.oy+Hh-18],fill=(30,28,24)); q.txt(W-40-L*k/2,q.oy+Hh-42,f'{L}m',20,px=1)
    def T(q,x,z): return ((x-q.b[0])*q.k,(z-q.b[1])*q.k+q.oy)
    def line(q,P,c,w=3,dash=0,arrow=0):
        P=[q.T(*p[:2]) for p in P]
        if dash:
            c_=np.r_[0,np.cumsum([np.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(P,P[1:])])]; A=np.array(P)
            for u in np.arange(0,c_[-1],dash*2): v=np.linspace(u,min(u+dash,c_[-1]),4); q.d.line([(np.interp(t,c_,A[:,0]),np.interp(t,c_,A[:,1])) for t in v],fill=c,width=w)
        else: q.d.line(P,fill=c,width=w,joint='curve')
        if arrow: a,b=np.array(P[-2 if len(P)<4 else -3]),np.array(P[-1]); u=(b-a)/(np.hypot(*(b-a))+1e-6); m=np.array([-u[1],u[0]]); e=b; q.d.polygon([tuple(e+u*arrow*.6),tuple(e-u*arrow+m*arrow*.7),tuple(e-u*arrow-m*arrow*.7)],fill=c)
    def poly(q,P,fill=None,out=(40,30,20),w=2): P=[q.T(*p) for p in P]; q.d.polygon(P,fill=fill); q.d.line(P+[P[0]],fill=out,width=w)
    def txt(q,x,z,t,s=20,c=(25,22,18),px=0,bg=(255,253,246),an='mm'):
        p=(x,z) if px else q.T(x,z); f=F(s); b=q.d.multiline_textbbox(p,t,font=f,anchor=an if '\n' not in t else 'ma',align='center',spacing=2)
        if bg: q.d.rectangle([b[0]-4,b[1]-2,b[2]+4,b[3]+2],fill=bg)
        q.d.multiline_text(p,t,font=f,fill=c,anchor=an if '\n' not in t else 'ma',align='center',spacing=2)
    def num(q,x,z,t,c=(170,40,30),r=15): p=q.T(x,z); q.d.ellipse([p[0]-r,p[1]-r,p[0]+r,p[1]+r],fill=c,outline=(255,255,255),width=2); q.d.text(p,str(t),font=F(int(r*1.25)),fill=(255,255,255),anchor='mm')
    def leg(q,t,s=20,c=(40,36,30),sw=None,num=None):
        x=q.W+18
        if num is not None: q.d.ellipse([x,q.ly,x+28,q.ly+28],fill=(170,40,30)); q.d.text((x+14,q.ly+14),str(num),font=F(18),fill=(255,255,255),anchor='mm'); x+=38
        if sw: q.d.line([(x,q.ly+13),(x+34,q.ly+13)],fill=sw[0],width=sw[1]); x+=44
        cur='';w=q.im.width-x-14
        for ch in t:
            if ch=='\n' or q.d.textlength(cur+ch,font=F(s))>w: q.d.text((x,q.ly),cur,font=F(s),fill=c); q.ly+=int(s*1.35); cur='' if ch=='\n' else ch
            else: cur+=ch
        q.d.text((x,q.ly),cur,font=F(s),fill=c); q.ly+=int(s*1.35)+7
    def clip(q):
        q.d.rectangle([q.W,0,q.im.width,q.im.height],fill=(250,248,242)); q.d.rectangle([0,0,q.im.width,q.oy-1],fill=(250,248,242)); q.d.rectangle([0,q.oy+q.Hh,q.im.width,q.im.height],fill=(250,248,242)); q.d.text((16,12),q.tt[0],font=F(38),fill=(30,28,24)); q.d.text((18,60),q.tt[1],font=F(21),fill=(90,84,74))
    def save(q,n): q.im.save(OUT+n,quality=88); print(n,q.im.size)
def shade_(G,X,Z,g,k):
    e=.5; gx=(hs(G,(X+e).ravel(),Z.ravel())-hs(G,(X-e).ravel(),Z.ravel())).reshape(X.shape)/(2*e); gz=(hs(G,X.ravel(),(Z+e).ravel())-hs(G,X.ravel(),(Z-e).ravel())).reshape(X.shape)/(2*e); s=np.clip(.78-.8*np.tanh(gx/2)-.8*np.tanh(gz/2),.35,1.25); C=np.zeros(X.shape+(3,))
    for a,b,c0,c1 in[(-9,-.55,(96,132,146),(124,142,140)),(-.55,1.2,(146,142,122),(162,156,130)),(1.2,2.75,(150,166,118),(170,180,124)),(2.75,4.6,(206,194,142),(222,208,164)),(4.6,14,(206,190,166),(226,214,196)),(14,95,(212,202,188),(250,247,242))]:
        m=(g>=a)&(g<b); t=np.clip((g-max(a,-2.5))/(min(b,75)-max(a,-2.5)),0,1)[...,None]; C[m]=(np.array(c0)*(1-t)+np.array(c1)*t)[m]
    return C*s[...,None]
def rect(b,g=0): (a0,a1),(o0,o1)=b['s'],b['o']; n_=5; return [P(a0+(a1-a0)*t/n_,o0) for t in range(n_+1)]+[P(a1-(a1-a0)*t/n_,o1) for t in range(n_+1)]
AL=[(-1558,1118),P(70,44),P(70,-122)]; AM=[P(45,60),P(45,-60)]; BB=[(-1470,960.5),(-1457.7,1259.5)]
def seclines(S):
    for Q,n_ in((AL,'A'),(BB,'B')):
        S.line(Q,(150,30,30),3,dash=14); a,b=Q[0],Q[-1]
        for p,t in((a,n_),(b,n_+"'")): S.txt(min(max(p[0],X0+4),X1-5),min(max(p[1],Z0+4),Z1-5),t,28,(150,30,30))
# ---------------- 図1 土地
S=Sheet('図1　土地の成り立ち（人の手が入る前）','葦の沈み森・区画1「葦の口」　300m×300m　等高線1m（12m以上は10mごと）　高さは海面基準、引き潮 −0.55m／満ち潮 2.75m',G=N,water=LO)
seclines(S)
for a,b,t in[(-1462,986,'① 耳立て岩 70m'),(-1386,996,'① 向かい岩 48m'),(-1410,1130,'① 番所岩 40m'),(-1518,1206,'① 猪首岩 60m'),(-1403,1203,'① 舫い岩 31m'),(-1303,1068,'① 波食い岩 43m'),(-1545,1118,'① 屏風岩 30m'),(-1541,990,'② 湧き淵 底−2.4m'),(-1427,1000,'③ 寄り洲'),(-1390,1066,'葦川 幅13〜24m'),(-1408,1090,'④ 石灰岩の低い背 11.6m'),(-1515,1112,'⑤ 裏の低い湿地 1.9〜2.4m'),(-1492,1034,'⑥ 塔の土の扇'),(-1392,1153,'⑦ 貝殻の砂の堤 3.75m'),(-1478,1187,'⑧ 入り江'),(-1345,1018,'⑨ 川向こうの湿地 2.1m'),(-1290,1046,'⑩ 泥の崖 1.8m'),(-1330,1250,'⑪ 南の山 45〜100m')]: S.txt(a,b,t,19)
for n_,t in enumerate(['石灰岩の塔。もとは一枚の台地で、雨と潮が割れ目から溶かし、固い芯だけ残った。水平の層が、5〜9mごとに棚を作る。水ぎわは潮でえぐれ、庇になる。','森の下の割れ目を流れてきた川が、段丘の崖の足もとから湧く。だから川はここで始まる。','塔の陰で流れが緩み、砂がたまる。舟を着けられる唯一の自然の浜。','台地の溶け残り。西は層なりに緩く、東は川が削って高さ9mの壁。村と川を隔てる。','背の裏の低地。満ち潮で0.4〜0.8m浸かる。葦が生えるのは、この高さだけ。','塔から崩れた石と土。塔の割れ目を落ちた雨水が、足もとで泉になる。塩の無い土はここだけ。','沿岸の流れが西から東へ伸ばした砂と貝。川の口を東へ押し曲げた。','堤に閉じ込められた古い川。波が来ない。引き潮でも真ん中だけ水が残る。','枝分かれした澪筋から潮が入り、同じ道で抜ける。溶け残りの小さな岩（7〜20m）が立つ。','南東の波が足もとを食い、塊で崩れ落ちる。岸は年に一歩ずつ退く。','ディレクターが彫った大地をそのまま受け継ぐ。土手とのあいだは、幅30〜50mの海の谷になる。'],1): S.leg(t,19,num=n_)
g2=N[::4,::4]; r100=[np.ptp(np.maximum(g2[i:i+50,j:j+50],LO)) for i in range(0,101,10) for j in range(0,101,10)]; S.leg('\n100m四方の高低差　中央 %.0fm（最小 %.0fm）'%(np.median(r100),min(r100)),20,(110,60,40))
S.leg('傾きの割合（引き潮で出る地面。水平に見た面積）',19,(110,60,40))
gz,gx=np.gradient(N,D); sl=np.degrees(np.arctan(np.hypot(gx,gz))); Ld=N>LO; S.leg('　'.join(f'{a}〜{b}度 {((sl>=a)&(sl<b)&Ld).sum()/Ld.sum():.0%}' for a,b in((0,2),(2,6),(6,15),(15,35),(35,90))),19)
S.save('1_land.jpg')
# ---------------- 図2 水（二つの潮）
for tide,wl,nm in(('引き潮 −0.55m',LO,'low'),('満ち潮 2.75m',HI,'high')):
    S=Sheet(f'図2　水の道（{tide}）','青＝海の水　水色の線＝泉の真水　矢印＝流れる向き',G=H,water=wl,cont=1.)
    AR=[([(-1545,991),(-1528,986),(-1500,980)],1),([(-1440,967),(-1420,985),(-1408,1010)],1),([(-1392,1062),(-1380,1090),(-1364,1112)],1),([(-1330,1132),(-1300,1142)],1)]
    lowf=[[P(58,0),P(30,0),P(8,0)],[P(70,0),P(95,0),P(118,0)],[P(33,34),P(33,8)],[P(80.2,34),P(80.2,8)],[(-1518,1068),(-1506,1100),(-1494,1130),(-1478,1156)],[(-1340,1000),(-1358,1036),(-1386,1056)],[(-1312,1022),(-1345,1036)],[(-1460,1202),(-1441,1209),(-1424,1214)],[(-1518,1250),(-1506,1222),(-1496,1213)],[(-1477,1252),(-1474,1240),(-1477,1228)],[tuple(BD[4]),tuple(BD[2]),tuple(BD[1])],[tuple(BD[6]),tuple(BD[9]),(-1488,1145)]]
    c=(20,70,130) if nm=='high' else (30,90,150)
    for p in lowf: S.line(p if nm=='low' else p[::-1],c,5,arrow=13)
    for p,_ in AR: S.line(p,(255,255,255),4,arrow=12) if nm=='low' else S.line(p[::-1],(255,255,255),4,arrow=12)
    fw=(0,150,190); S.line([(-1467,1014)]+[tuple(p[:2]) for p in AQ.P],fw,5,arrow=12); S.line([(-1469,1017),(-1480,1031),(-1491,1036),(-1489,1044)],fw,4,arrow=11); S.line([(-1489,1056),(-1487,1065)],fw,4,arrow=9); S.num(-1467,1014,'泉',fw,18); S.num(*P(11,11),'汲',fw,16)
    for p,t in(((-1494.5,1077.5),'木橋'),((-1517,1059),'木橋'),(P(33,24),'入り堀ア'),(P(80.2,24),'入り堀イ'),(P(64,-1),'会い潮'),((-1441,1209),'切り通し'),((-1489,1049),'生け簀'),((-1487.5,1062),'落とし樋')): S.txt(*p,t,18)
    if nm=='low':
        for t in['大堀は両端から引く。真ん中の「会い潮」だけ底が高く（+0.35m）、水が動かないので泥がたまる。浚わないと二年で舟が通れない。','湿地の水は、刈り分けの溝 → 澪筋 → 入り江・大堀の順に落ちる。葦原は歩ける。','堀の底は、村の床から3.7m下の泥の通り。両側は杭と柵の壁。','入り江の底だけ水が残る（深さ0.5m）。満ち潮を待つ舟がここに集まる。','泉（底3.9m）は海より1m以上高く、潮で塩が入らない。土手の上の溝で汲み場へ、余りは田を四枚くだって生け簀へ。']: S.leg(t,20)
        S.leg('\n海へ落ちない窪みの検算（40㎡以上）：14か所。会い潮・生け簀・扇の田は意図どおり。残りは湿地の浅い水溜まり（深さ0.3〜0.5m）。直す所：東の縁の658㎡と352㎡は、隣の区画の地面が高くて抜けない。',19,(110,60,40))
    else:
        for t in['大堀へは、葦川と入り江の両方から同時に入り、「会い潮」でぶつかる。ごみも舟も人も、ここで止まる。','深さ：大堀2.4〜3.2m（歩けない）、入り堀と裏堀1.8〜2.3m（泳ぐ）、葦原0.4〜0.8m（膝）。','屋敷・荷揚げ場・土手・田は沈まない。残る高さは荷揚げ場0.5m、裏の畑の溝0.1m。大潮の夜は畑から浸かる。','刈った葦は、この時間だけ舟で運べる。葦原の縁から束ね場まで、一度も持ち上げずに着く。','満ち潮の間、村は大堀で東西に、入り堀で四つに切れる。渡れるのは橋と、入り堀に渡した引き板（舟を通す時は外す）だけ。']: S.leg(t,20)
    d_=HI-H; S.save(f'2_water_{nm}.jpg')
