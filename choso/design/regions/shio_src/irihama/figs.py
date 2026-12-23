"""断崖の塩浜の図。すべて land.py の高さから描く。python figs.py [fig1 …]"""
import math,json,numpy as np,land as L,sys
import draw
from draw import *
RAMP[:]=[(-3,(28,52,78)),(-.56,(80,122,142)),(-.55,(150,162,150)),(1.1,(206,198,170)),(2.75,(190,190,140)),(6,(160,172,110)),(11,(190,170,125)),(14,(186,160,112)),(20,(205,186,152)),(34,(228,216,196)),(50,(250,248,240))]
O=L.HERE+'/../../../../docs/regions/shio_gate/';z=np.load(L.HERE+'/land.npz');h=z['h'].astype(float);ins=z['ins'];V=lambda x,zz:L.val(h,x,zz)
insf=lambda U,W:map_coordinates(ins.astype(float),[(W-L.BX[1])/L.C,(U-L.BX[0])/L.C],order=0)>.5
def water(t):return lambda U,W,G:np.where(insf(U,W),L.INN[t],L.SEA[t])
IN=(30,20,15,255);RED=(170,40,24,255);TP=176;ROW=3;STP=1;SKIP=()
def title(m,t,s=''):
    m.d.rectangle([0,0,m.im.size[0],50],fill=(40,34,30));m.d.text((16,10),t,font=font(28),fill=(255,250,240));m.d.text((16+font(28).getlength(t)+24,18),s,font=font(17),fill=(220,210,196))
def houses(m,al=150,lab=0):
    for q in L.H:
        m.rect(q[1],q[2],q[3],q[4],math.radians(q[5]),(164,70,46,al) if q[0]!='O1' else (120,110,100,al))
        if lab:m.text(q[1],q[2],q[0],lab,bg=None,an='mm',c=(255,250,240))
    for x,zz in L.NUI:m.rect(x,zz,1.5,3,0,(110,84,60,220),wd=1)
def fence(m,w):
    for nm,P,H_ in L.FENCE:m.line(P,(40,32,26,255),w if H_>1 else max(2,w//2))
def clip(m):
    W,H=m.im.size;x1=m.pd[0]+(m.b[2]-m.b[0])*m.sc;y1=m.pd[1]+(m.b[3]-m.b[1])*m.sc;m.d.rectangle([0,y1,W,H],fill=(250,248,242,255));m.d.rectangle([x1,0,W,H],fill=(250,248,242,255))
def works(m,sz=0):
    m.line(L.AQ,(90,80,120,120),9);m.line(L.AQ,(250,248,255,255),2,dash=7);x,zz,r,_=L.CHIM;p=m.p(x,zz);r=max(4,r*m.sc);m.d.ellipse([p[0]-r,p[1]-r,p[0]+r,p[1]+r],fill=(150,60,40,255),outline=IN);x,zz,b,_=L.YAG;m.rect(x,zz,2*b,2*b,0,(60,46,36,150));p=m.p(*L.WATERFALL);m.d.ellipse([p[0]-6,p[1]-6,p[0]+6,p[1]+6],fill=(40,160,200,255),outline=IN);m.line([(-957,1478.5),(-973.6,1478.5)],(40,30,24,255),4)
def lab(m,C,sz=16):
    for x,zz,t,l in C:m.text(x,zz,t,sz,lead=l)
def fig1():
    m=Map(h,L.BX,5.2,water=water(0),cont=(1,5),pad=(48,84,10,120),shade=.75);title(m,'1 土地　断崖・潟・人の切った段','白潟の入口「断崖の塩浜」300×330m　等高線 1m（太線 5m）　青＝引き潮の水');m.grid()
    for P,t in SEC:
        m.line(P,(200,30,20,210),2,dash=9)
        for q in(P[0],P[-1]):m.text(min(max(q[0],-1146),-854),min(max(q[1],1424),1745),t,20,c=RED,an='mm')
    lab(m,[(-1146,1577,'西の岩 34m\n固い白い層と柔い層が\n2.6m ごとに重なる',(-1130,1590)),(-1048,1676,'南の岩 37m\n北西の面は石切り場。高さ3.3m・奥行3.4m の段',(-1022,1640)),(-884,1560,'東の岩 32m',(-880,1585)),(-906,1480,'北の岩 33m',(-900,1475)),
     (-1120,1510,'締め切った潟 +1.12m\n＝潮の真ん中の高さ',(-1092,1500)),(-1078,1430,'裏堤 3.6m',(-1070,1438.5)),(-1040,1500,'古澪 底 -1.05\n潟の本流だった溝',(-1014,1505)),(-1046,1572,'古い小さな浜',(-1056,1578)),
     (-990,1430,'灰塚 9.4m　崩れる角度33度',(-982,1447)),(-1002,1492,'釜場の台 +3.6\n灰と石くずで埋めた。西は石垣',(-990,1500)),(-938,1486,'上の段 +20.3',(-952,1480)),(-926,1522,'中腹の段 +11.5　奥行9m\n石を切り出した跡に住んだ',(-912,1507)),
     (-978,1590,'淵 底 -2.4\n樋から落ちる水が掘った',(-995,1578)),(-912,1590,'岩の袖 27m',(-930,1616)),(-946,1688,'岩の袖 27m\n二枚が谷を互い違いに閉じる',(-948,1665)),(-1012,1700,'引き潮の細澪',(-945,1712)),(-890,1700,'南東の岩 55m',(-868,1712)),(-930,1558,'干上がった入り江 +1',(-940,1552))],16)
    Y=m.im.size[1]-104;m.scale(60,Y+20);m.text(330,Y,'順番：①白い岩の台地を、海と沢が割って四つの岩が残る → ②岩の間に泥が溜まり、北は潟になる → ③人が三つのすき間を堤で閉じ、潟を塩の畑にする →\n④堤と樋の石は南の岩から切った。石切り場だけが、いま四角い → ⑤北の岩は段に切って住み、釜の灰で足もとを埋めて仕事場を広げた →\n⑥淵と灰塚は、その後も毎日少しずつ大きくなった',18,raw=True,bg=None);m.im.save(O+'1_土地.png')
def fig2():
    I=[];b=(-1150,1420,-900,1640)
    for t in(0,1):
        m=Map(h,b,4.6,tint=.55,water=water(t),cont=(0,5),pad=(10,54,10,70),shade=.75);title(m,'2 水　'+('引き潮　海 -0.55／堤の内 +0.45' if t==0 else '満ち潮　海 +2.75／堤の内 +0.95'));W=(14,54,130,255)
        for P in(L.R1W+L.R1E[1:7],L.BACK,L.WEST):m.line(P,(96,60,36,170),4)
        if t:
            m.line([(-985,1612),(-993,1590),(-996,1567),(-1002,1551),(-1007,1532),(-1012,1509),(-1021,1487)],W,4,arrow=70);m.line(L.MAIN,W,4,arrow=70)
            for n,x,z0,z1,w,a in L.F:
                if n!=L.SUNK:e=x+w/2+.7;m.line([(e,L.mainz(e)),(e,z0+3 if n<5 else z1-3)],W,2,arrow=50)
            for x,zz,q in((-1050,1586,'①満ちの三分の一で一の樋を開け、\n海を古澪へ入れる'),(-1090,1470,'②本溝へ'),(-1118,1502,'③枝の浜溝へ。\n砂の下から畑の表へ上がる'),(-960,1600,'潮道は沈む\n深さ 2.3m'),(-1048,1556,'④真ん中の高さで閉める。\nあとは海だけが 1.8m 高くなる')):m.text(x,zz,q,16)
        else:
            m.line(L.DRAIN,W,4,arrow=70);m.line([(-1038.5,1586)]+L.GULLY,W,4,arrow=50);m.line(L.RUN1[1:12],W,4,arrow=60);m.line([(-1021,1487),(-1012,1509),(-1007,1532),(-1002,1551),(-996,1567)],W,3,arrow=60);m.line(L.AQ,(40,150,140,255),3,arrow=60)
            for x,zz,q in((-1112,1440,'①雨と苦い水は畑を一周して'),(-1062,1541,'②古い浜の溝を通り'),(-1066,1598,'③二の樋から沢へ、淵へ'),(-968,1612,'④細澪で海へ'),(-976,1548,'天水橋の真水。\n欠けた所で淵へ落ちる'),(-1048,1498,'古澪の余りは\n一の樋から出し、淵を掘る')):m.text(x,zz,q,16)
            lab(m,[(-948,1474,'水槽　村と釜と牛の水',(-951.5,1489.5))])
        clip(m);m.scale(20,m.im.size[1]-40);I.append(m.im)
    w=Image.new('RGB',(sum(i.size[0] for i in I),I[0].size[1]));w.paste(I[0],(0,0));w.paste(I[1],(I[0].size[0],0));w.save(O+'2_水.png')
def stairs(m,k=2):
    for nm,w,P,to in L.WAYS3:
        if nm in('切り場の口','塩の坂'):continue
        for a,b in zip(P,P[1:]):
            l=math.dist(a[:2],b[:2]);n=max(1,int(l/1.6))
            if abs(a[2]-b[2])<.05:continue
            nx,nz=-(b[1]-a[1])/l,(b[0]-a[0])/l
            for i in range(n+1):q=(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);m.d.line([m.p(q[0]-nx*w/2,q[1]-nz*w/2),m.p(q[0]+nx*w/2,q[1]+nz*w/2)],fill=(20,16,14,255),width=k)
def fig3():
    m=Map(h,L.BX,5.2,tint=.42,water=water(0),cont=(0,5),pad=(48,84,10,200),shade=.75);title(m,'3 道　毎日どこからどこへ歩いたか','線の太さ＝幅　黄の丸＝戸口　横縞＝石段');m.grid();works(m);houses(m,120)
    for(x,zz),w,d,a,nm in L.BRIDGE:m.rect(x,zz,w,d,a,(100,70,40,255),wd=1)
    for t,P,w,c in L.WAY:m.line([p for p in P if p[1]<1749],c,max(3,int(w*1.5)))
    stairs(m)
    for q in L.H:a=math.radians(q[5]);X_=m.p(q[1]-math.sin(a)*(q[4]/2+.3),q[2]-math.cos(a)*(q[4]/2+.3));m.d.ellipse([X_[0]-5,X_[1]-5,X_[0]+5,X_[1]+5],fill=(255,240,120,255),outline=IN)
    s1=math.dist(L.WAYS3[0][2][2][:2],L.WAYS3[0][2][3][:2]);K=L.WAYS3[1][2];sl=sum(math.dist(a[:2],b[:2]) for a,b in zip(K,K[1:]))
    lab(m,[(-898,1522,f'崖の下段　4.4→11.5m\n岩の外を回る。幅2.8',(-918,1516)),(-934,1494,f'崖の切り通し　11.5→20.3m\n長さ{sl:.0f}m・幅2.0。岩の中で四度曲がる',(-943.7,1484)),(-990,1424,'灰は毎朝ここへ',(-982,1446)),(-1046,1476,'潮橋。鹹水を担いで渡る',(-1022,1480)),(-1128,1546,'墓は西の岩の棚。\n村から正面に見える',(-1074.8,1576)),(-1050,1656,'石切り場。冬だけの仕事',(-1032,1632)),(-1048,1514,'樋守の道',(-1021,1520)),(-912,1690,'潮道は二枚の岩の袖を\n縫って二度曲がる',(-926,1641)),(-890,1440,'櫓へ。風の強い日は\n鎖を持って登る',(-884,1455)),(-990,1606,'荷揚げ場',(-1005,1589))])
    clip(m);Y=m.im.size[1]-188
    for i,(t,P,w,c) in enumerate(L.WAY):x=60+(i%3)*520;y=Y+(i//3)*28;m.d.line([(x,y+10),(x+44,y+10)],fill=c,width=max(3,int(w*1.5)));m.d.text((x+54,y),t,font=font(17),fill=(30,26,22))
    R=json.load(open(L.HERE+'/check.json'));m.scale(60,Y+146);m.d.text((420,Y+136),'着けない戸口・仕事場：'+('なし' if not R['着けない所'] else str(R['着けない所']))+'（格子の上で、段46cm までとして計算。遊んでは確かめていない）',font=font(17),fill=(30,26,22));m.im.save(O+'3_道.png')
def fig4():
    m=Map(h,L.BX,5.2,tint=.5,water=water(0),cont=(0,5),pad=(48,84,10,120),shade=.75);title(m,'4 区割り　誰の土地か','溝と畦は隣どうしで分け合う。岩の上と下で、持ち主が違う');m.grid();works(m);OW=[((200,90,60,80),'浜頭の家（A3）'),((70,120,170,80),'夫婦・兄弟（A2・A7）'),((110,150,70,80),'若い三人（A4）'),((120,120,120,100),'持ち主なし（沈んだ）')]
    for n,x,z0,z1,w,a in L.F:
        c=OW[3 if n==L.SUNK else (0,0,1,1,3,2,1,0,2)[n-1]][0];m.rect(x,(z0+z1)/2,w,z1-z0,a,c,wd=1);m.text(x,(z0+z1)/2-8,f'{n}\n{w:.1f}×\n{z1-z0:.0f}m'+('\n葦' if n==L.SUNK else ''),15,an='mt',bg=None)
    for P,y in L.OLDP:A=abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(P,P[1:]+P[:1])))/2;c=(sum(p[0] for p in P)/len(P),sum(p[1] for p in P)/len(P));m.line(P+[P[0]],(90,70,40,220),3);m.text(*c,f'古い浜\n{A:.0f}㎡',13,an='mm',bg=None)
    houses(m,190);fence(m,4)
    lab(m,[(-1140,1540,'古澪と樋：樋守。葦を刈る権利つき',(-1016,1530)),(-1060,1434,'沼井：塩を漉す枠 1.5×3m。13mごと',(L.NUI[6][0],L.NUI[6][1])),(-1010,1424,'釜場：二つの釜屋・薪受け・牛・灰',(-986,1467)),(-938,1486,'上の段：薪場・巻き上げ機・水槽（村の共有）',(-951,1476)),(-920,1524,'中腹：八軒が三つの列で壁を分け合う',(-918,1508)),(-1000,1518,'塩倉（浜頭の鍵）',(-980.5,1511)),(-1060,1600,'荷揚げ場（浜の全員）\n9×24m のうち 7×16m が残る' if 0 else '荷揚げ場（浜の全員）\n岸壁 7×16m 高さ+3.35',(-1009,1585)),(-1132,1586,'墓（家ごとに一段）',(-1074.8,1580)),(-1046,1660,'石切り場（浜頭が石工に貸した）',(-1030,1632)),(-962,1562,'淵の網場（だれでも）',(-986,1579)),(-908,1446,'櫓（王都の役人の持ち物。\n浜のものではない）',(-902,1471))])
    Y=m.im.size[1]-108;m.scale(60,Y+24)
    for i,(c,t) in enumerate(OW):m.d.rectangle([420+i*280,Y+10,450+i*280,Y+32],fill=c[:3],outline=IN);m.d.text((460+i*280,Y+11),t,font=font(18),fill=(30,26,22))
    L_=[z1-z0 for _,_,z0,z1,_,_ in L.F];m.d.text((60,Y+64),f'畑の幅約15m・まわりを囲む浜溝・並ぶ沼井は、実在の入浜式塩田の形（出典は本文）。長さはこの潟に合わせて {min(L_):.0f}〜{max(L_):.0f}m。',font=font(17),fill=(30,26,22));m.im.save(O+'4_区割り.png')
def fig4b():
    b=(-1012,1440,-880,1546);m=Map(h,b,12.5,tint=.62,water=water(1),cont=(0,1),pad=(10,60,10,240),shade=.8);title(m,'4b 岩の村の拡大　釜場・中腹・上の段','満ち潮の水　等高線 1m　数字＝間口×奥行・床の高さ');works(m)
    for t,P,w,c in L.WAY:
        if t[:2] in('中腹','塩を','薪の','水汲','鹹水'):m.line(P,c[:3]+(150,),max(2,int(w*12.5*.25)))
    stairs(m,3);fence(m,8)
    for q in L.H:
        nm,cx,cz,w,d,a,fl,rg,who=q
        if not(b[0]<cx<b[2] and b[1]<cz<b[3]):continue
        m.rect(cx,cz,w,d,math.radians(a),(166,74,50,215));m.text(cx,cz,f'{nm}\n{w:g}×{d:g}\n{fl:.1f}',14 if w>5.6 else 12,bg=None,c=(255,250,236),an='mm');r=math.radians(a);X_=m.p(cx-math.sin(r)*d/2,cz-math.cos(r)*d/2);m.d.ellipse([X_[0]-6,X_[1]-6,X_[0]+6,X_[1]+6],fill=(255,236,130,255),outline=IN)
    lab(m,[(-1009,1444,'灰塚',(-984,1448)),(-1011,1528,'潮橋から担いで上がり、釜へ',(-1005,1479)),(-976,1492,'崖 16.7m\n上は薪、下は火',(-966.5,1486)),(-972,1442,'煙の背骨（煙突）\n二つの釜の煙道が崖を這って集まる',(-960.5,1458.5)),(-978,1520,'巻き上げ機の真下。\n籠は 16.7m を上下する',(-973,1481)),(-938,1470,'切り通し。両側の壁 最大8.8m。\n水桶のしずくで真ん中だけ黒い',(-943.6,1484)),(-1000,1540.5,'風よけの塀 2.5m：塩浜を村から隠す',(-950,1508.6)),(-960,1530,'天水橋が村の角の上を渡る',(-959,1505)),(-914,1528,'崖の下段。手すりの石は無く、\n担ぎ手の肩で壁が磨れている',(-918,1516.2)),(-906,1494,'裏の壁は岩のまま。屋根の上は崖',(-912,1505)),(-937,1444,'薪場。上の松を切り尽くし、\nいまは切り株',(-950,1458)),(-970,1470.5,'出口：初めて塩浜の全部が見える',(-960.5,1470.5))],15)
    clip(m);Y=m.im.size[1]-228;m.scale(30,Y+14,10)
    for i,q in enumerate(q for q in L.H if b[0]<q[1]<b[2] and b[1]<q[2]<b[3]):m.d.text((30+(i%3)*555,Y+44+(i//3)*28),f'{q[0]}　{q[8]}',font=font(17),fill=(30,26,22))
    m.im.save(O+'4b_岩の村.png')
SEC=[([(-1148,1474),(-1012,1478.5),(-852,1478.5)],'B'),([(-925,1424),(-925,1746)],'A'),(L.AQ,'C')]
def section(P,kx,ky,y0,y1,tl,notes,hs=(),extra=None):
    """P に沿った断面。kx,ky は px/m"""
    P=np.array(P,float);D=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];LL=D[-1];n=int(LL*kx);s=np.linspace(0,LL,n);x=np.interp(s,D,P[:,0]);zz=np.interp(s,D,P[:,1]);g=map_coordinates(h,[(zz-L.BX[1])/L.C,(x-L.BX[0])/L.C],order=1,mode='nearest');i_=insf(x,zz)
    im=Image.new('RGB',(n+110,int((y1-y0)*ky)+94+TP),(250,248,242));d=ImageDraw.Draw(im,'RGBA');X=lambda a:70+a*kx;Y=lambda v:TP+(y1-v)*ky
    hi=np.where(i_,L.INN[1],L.SEA[1]);lo=np.where(i_,L.INN[0],L.SEA[0]);top=Y(y0)
    for k in range(n):
        a=70+k
        if hi[k]>g[k]:d.line([(a,Y(hi[k])),(a,Y(g[k]))],fill=(150,200,220,150))
        if lo[k]>g[k]:d.line([(a,Y(lo[k])),(a,Y(g[k]))],fill=(40,104,150,220))
        d.line([(a,Y(g[k])),(a,top)],fill=(172,150,116));d.line([(a,Y(g[k])),(a,Y(g[k])+3)],fill=(70,56,40))
    # 岩と砂と泥の層
    for v in np.arange(math.ceil(y0/STP)*STP,y1+.1,STP):d.line([(62,Y(v)),(70+n,Y(v))],fill=(0,0,0,26));d.text((30,Y(v)-8),f'{v:g}',font=font(14),fill=(60,60,60))
    for q in L.H:
        nm,cx,cz,w,dd,a,fl,rg,who=q;a=math.radians(a);dx,dq=x-cx,zz-cz;u=dx*math.cos(a)-dq*math.sin(a);v=dx*math.sin(a)+dq*math.cos(a);k=np.nonzero((np.abs(u)<=w/2)&(np.abs(v)<=dd/2))[0]
        if len(k)<4 or nm in SKIP:continue
        a0,a1=70+k[0],70+k[-1];ev=fl+(rg-fl)*.58;d.polygon([(a0,Y(fl)),(a0,Y(ev)),((a0+a1)/2,Y(rg)),(a1,Y(ev)),(a1,Y(fl))],fill=(178,92,64,230),outline=IN);d.text(((a0+a1)/2-10,Y(fl)-20),nm,font=font(15),fill=(255,250,240))
    if extra:extra(d,X,Y,s,x,zz,g)
    used=[[] for _ in range(ROW)]
    for a,t in sorted(notes):
        ls=t.split('\n');w=max(font(16).getlength(l) for l in ls);xx=min(max(X(a)-w/2,72),70+n-w);r=next((k for k in range(ROW) if all(xx>e+10 or xx+w<c-10 for c,e in used[k])),0);used[r].append((xx,xx+w));yt=44+(ROW-1-r)*44;gy=Y(float(np.interp(a,s,g)));d.line([(X(a),yt+20*len(ls)+2),(X(a),gy)],fill=(150,40,20,150),width=1);d.rectangle([xx-3,yt-1,xx+w+3,yt+20*len(ls)+1],fill=(255,252,244,240))
        for j,l in enumerate(ls):d.text((xx,yt+j*20),l,font=font(16),fill=(30,26,22))
    for a in hs:gy=float(np.interp(a,s,g));d.rectangle([X(a)-max(2,.22*kx),Y(gy+1.72),X(a)+max(2,.22*kx),Y(gy)],fill=(20,20,20,255));d.ellipse([X(a)-max(2,.13*kx),Y(gy+1.95),X(a)+max(2,.13*kx),Y(gy+1.66)],fill=(20,20,20,255))
    d.rectangle([0,0,n+110,38],fill=(40,34,30));d.text((12,7),tl,font=font(22),fill=(255,250,240))
    for m_ in range(0,int(LL)+1,10 if LL<120 else 20):d.line([(X(m_),top),(X(m_),top+7)],fill=IN,width=2);d.text((X(m_)-10,top+9),f'{m_}',font=font(13),fill=(60,60,60))
    d.text((72,top+34),f'横 {kx:g}px/m・縦 {ky:g}px/m（縦は {ky/kx:.1f}倍）　濃い青＝引き潮　薄い青＝満ち潮　黒い人＝身の丈1.75m　横軸 m',font=font(15),fill=(60,60,60));return im
def bridge(d,X,Y,s,x,zz,g):
    import lm;D_=0
    y=np.array([L.aqy(v) for v in s]);far=np.hypot(x-L.WATERFALL[0],zz-L.WATERFALL[1])>9.5;i0=int(np.argmax(~far));i1=len(s)-int(np.argmax(~far[::-1]));[d.line([(X(a),Y(b)) for a,b in zip(s[k],y[k])],fill=(120,108,90,255),width=10) for k in(slice(0,i0),slice(i1,None))]
    for a in np.arange(2,s[-1],11.6):
        gy=float(np.interp(a,s,g));px,pz=np.interp(a,s,x),np.interp(a,s,zz);c=math.hypot(px-L.WATERFALL[0],pz-L.WATERFALL[1])<9
        if L.aqy(a)-gy>1.5:d.rectangle([X(a)-6,Y(L.aqy(a)-1 if not c else gy+7),X(a)+6,Y(gy)],fill=(150,138,116,255),outline=IN)
def tall(d,X,Y,s,x,zz,g):
    a=float(s[np.argmin(np.hypot(x-L.YAG[0],zz-L.YAG[1]))])
    if min(np.hypot(x-L.YAG[0],zz-L.YAG[1]))<9:
        y=32.6
        for e in(-7.5,7.5):d.line([(X(a+e),Y(y)),(X(a+e*.3),Y(y+36))],fill=(60,46,36,255),width=4)
        for k in range(6):f=k/6;w=7.5*(1-.7*f);w2=7.5*(1-.7*(f+1/6));d.line([(X(a-w),Y(y+36*f)),(X(a+w2),Y(y+36*(f+1/6)))],fill=(60,46,36,255),width=2);d.line([(X(a+w),Y(y+36*f)),(X(a-w2),Y(y+36*(f+1/6)))],fill=(60,46,36,255),width=2)
        d.rectangle([X(a-3.2),Y(y+41),X(a+3.2),Y(y+36)],fill=(60,46,36,255))
    if min(np.hypot(x+957.5,zz-1478.5))<2:
        a=float(s[np.argmin(np.hypot(x+957.5,zz-1478.5))]);d.line([(X(a+3),Y(27)),(X(a-16),Y(28))],fill=(60,46,36,255),width=4);d.line([(X(a-15.3),Y(28)),(X(a-15.3),Y(11.3))],fill=(40,30,24,255),width=2);d.rectangle([X(a-16.6),Y(11.3),X(a-14),Y(11)],fill=(40,30,24,255));c=a-3;d.polygon([(X(c-1.8),Y(20.3)),(X(c-1.2),Y(54)),(X(c+1.2),Y(54)),(X(c+1.8),Y(20.3))],outline=(150,60,40,255));d.text((X(c-1),Y(58)),'煙突（18m 北）',font=font(14),fill=(150,60,40))
def fig5():
    global TP,ROW,STP,SKIP;TP=180;ROW=3;STP=5
    a=section(SEC[0][0],5.6,5.6,-4,75,'断面 B–B′（西 → 東、縦横同じ。誇張なし）　裏堤 → 塩浜 → 古澪 → 釜場 → 崖 → 上の段 → 櫓',[(6,'裏堤 3.6'),(40,'塩浜 1.12\n一枚 幅15m'),(100,'畑のへり'),(119,'古澪 底-1.05\n幅16m'),(140,'釜場の台 3.6'),(163,'釜屋 棟8.2'),(182,'崖 16.7m\n3.6 → 20.3'),(195,'上の段 20.3'),(204.6,'切り通し\n深さ最大8.8'),(246,'潮見の大櫓 41m\n頂は海から 73.6m'),(285,'北の岩の裏')],hs=(60,150,186,240),extra=tall)
    STP=5;SKIP=('T1','W1');b=section(SEC[1][0],5.6,5.6,-4,40,'断面 A–A′（北 → 南、x = -925、縦横同じ）　北の岩 → 中腹の村 → 街道 → 入り江 → 岩の袖 → 潮道 → 細澪',[(30,'北の岩 24〜33m'),(84,'中腹の家 床11.5'),(90,'小路 幅3.1'),(93.5,'崖の下段'),(107,'街道 4.2'),(130,'入り江 +1〜3'),(160,'東の岩の裾'),(191,'岩の袖 ここは24m'),(217,'潮道 +0.42'),(227,'細澪'),(280,'株 1.75'),(306,'小さな尾根')],hs=(91,107,217));SKIP=()
    c=section(L.AQ,5.6,5.6,-4,40,'断面 C–C′（天水橋の線に沿って。縦横同じ）　西の岩 → 街道 → 南の岩 → 淵 → 街道 → 北の岩',[(20,'西の岩 34m\n溝を切って通す'),(85,'一つ目の谷：街道 4.2\n橋の高さ 25m'),(118,'石切り場の段'),(143,'南の岩'),(182,'欠けた所。真水が\n28m 落ちて淵へ'),(208,'潮道の坂'),(243.5,'街道・鐘のわき\n橋の高さ 23m'),(283,'村の角'),(303,'水槽 床20.6')],hs=(82,208,243.5),extra=bridge)
    STP=1;TP=136;ROW=2;d=section([(-925,1494),(-925,1548)],24,24,-1,22,'断面 A の拡大（中腹の村。縦横同じ）　海は満ちても 2.75m。村は 8.7m 上で乾いている',[(3,'上の段 20.3〜24'),(13.2,'A4 床11.5 棟15.8\n背は岩のまま'),(18.8,'小路 3.1m'),(20.8,'崖の下段\nここで高さ約9m'),(29,'崩れた石の裾'),(39,'街道 4.2　荷車がすれ違う 4.6m'),(50,'入り江')],hs=(18.6,20.8,39))
    ims=[a,b,c,d];W=max(i.size[0] for i in ims);o=Image.new('RGB',(W,sum(i.size[1]+14 for i in ims)),(250,248,242));y=0
    for i in ims:o.paste(i,(0,y));y+=i.size[1]+14
    o.save(O+'5_断面.png')
if __name__=='__main__':
    for f in(sys.argv[1:] or ['fig1','fig2','fig3','fig4','fig4b','fig5']):globals()[f]();print(f)
