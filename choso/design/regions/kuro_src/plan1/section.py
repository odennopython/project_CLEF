# ================= 図5 断面（縦横同じ縮尺）
def inside(q,x,z):
    c=False; n=len(q)
    for i in range(n):
        (a,b),(c_,d)=q[i],q[i-1]
        if (b>z)!=(d>z) and x<(c_-a)*(z-b)/(d-b)+a: c=not c
    return c
def bld(x,z):
    for q in HOUSE:
        if inside(q['p'],x,z): return q['name'],q['y'],q['h']
    for t,n,q,ht in BLD:
        if inside(q,x,z): return n,T[t]['y'],ht
E0=np.array([1398.,962.]); side_=lambda x,z:0<(x-E0[0])*al[0]+(z-E0[1])*al[1]<112
def section(D,L,ox,oy,ya,yb,kx,title):
    q=np.array(L,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; s=np.arange(0,d[-1],.1); x=np.interp(s,d,q[:,0]); z=np.interp(s,d,q[:,1]); f=lambda G,o=1: nd.map_coordinates(np.asarray(G,float),[(z-Z0)/ST,(x-X0)/ST],order=o); n0,h1=f(natural),f(h); XX=lambda v:ox+v*kx; YY=lambda v:oy-(v-ya)*kx; a_,b_,t_,k_,dn=f(dA),f(dB),f(dT),f(dK),f(dw)
    for yv in range(int(np.ceil(ya/10))*10,int(yb)+1,10): D.line([(ox-10,YY(yv)),(XX(d[-1])+10,YY(yv))],fill=(196,200,214),width=1); D.text((ox-16,YY(yv)),f'{yv}m',font=F(17),fill=(80,80,80),anchor='rm')
    for i in range(len(s)):
        top=h1[i]; px=XX(s[i])
        def bar(lo,hi,c):
            if hi>lo: D.line([(px,YY(hi)),(px,YY(max(lo,ya)))],fill=c,width=2)
        bar(ya,top,(198,192,178))
        if k_[i]<=0: bar(ya,top,(150,92,84))
        elif b_[i]<=1.2: bar(ya,min(top,13.4),(186,100,72)); bar(13.4,top,(122,120,130))
        elif a_[i]<1.2: bar(ya,min(top,14.8),(170,160,150)); bar(14.8,min(top,16.8),(186,100,72)); bar(16.8,top,(150,150,158))
        elif side_(x[i],z[i]) and a_[i]<37: bar(max(ya,16.8-a_[i]*.2),top,(222,200,140))
        elif t_[i]<=1.: bar(12.2,min(top,15.5),(122,120,130))
        if dn[i]>.3: bar(8.2,top,(206,188,140))
        if top>n0[i]+.35: bar(max(n0[i],ya),top,(176,150,120))
    for i in range(0,len(s)-9,16):
        if abs(n0[i]-h1[i])>.4: D.line([(XX(s[i]),YY(n0[i])),(XX(s[i+8]),YY(n0[i+8]))],fill=(120,20,120),width=2)
    D.line([(XX(a),YY(b)) for a,b in zip(s,h1)],fill=(30,20,15),width=4); last=None; G=[]
    for i in range(0,len(s),2):
        b=bld(x[i],z[i])
        if b!=last:
            if last: G[-1][2]=s[i]
            if b: G.append([b,s[i],s[i]])
            last=b
    if last and G: G[-1][2]=s[-1]
    for (n,y,ht),a,b in G:
        if b-a<1.5: continue
        m=(a+b)/2; D.line([(XX(a),YY(y)),(XX(a),YY(y+ht*.68)),(XX(m),YY(y+ht)),(XX(b),YY(y+ht*.68)),(XX(b),YY(y))],fill=BRN,width=4,joint='curve')
    D.text((ox-60,YY(yb)-40),title,font=F(27),fill=BLK)
    for v in range(0,int(d[-1])+1,10): D.line([(XX(v),YY(ya)),(XX(v),YY(ya)+(12 if v%50==0 else 6))],fill=(80,80,80),width=2)
    [D.text((XX(v),YY(ya)+16),f'{v}m',font=F(16),fill=(80,80,80),anchor='ma') for v in range(0,int(d[-1])+1,50)]
    hs=lambda v: float(np.interp(v,s,h1))
    def man(v,y=None): y=hs(v) if y is None else y; a=XX(v); D.line([(a,YY(y+1.75)),(a,YY(y))],fill=(200,20,20),width=5); D.ellipse([a-4,YY(y+1.8)-3,a+4,YY(y+1.8)+5],fill=(200,20,20))
    near=lambda px_,pz_: float(s[np.hypot(x-px_,z-pz_).argmin()])
    return XX,YY,man,d,hs,near
def lab(D,XX,YY,L):
    for v,y,t,*c in L:
        co=c[0] if c else BLK
        if len(c)>1: D.line([(XX(v),YY(y)),(XX(c[1]),YY(c[2]))],fill=co,width=2)
        D.text((XX(v),YY(y)),t,font=F(19),fill=co,anchor='mm',stroke_width=3,stroke_fill=(250,248,243))
def tower(D,XX,YY,v,x,y0,y1,w,c=(70,60,58)): D.polygon([(XX(v-w/2),YY(y0)),(XX(v-w*.36),YY(y1)),(XX(v+w*.36),YY(y1)),(XX(v+w/2),YY(y0))],fill=c,outline=(30,25,25))
im=Image.new('RGB',(2700,2480),(250,248,243)); D=ImageDraw.Draw(im); D.text((40,16),'図5　断面（縦横同じ縮尺。赤い人の背は1.75m。紫の点線＝人が触る前の地面）',font=F(31),fill=BLK); W_=BLU; R_=(170,30,10); kx=8.4
def behind(D,XX,YY,near):   # 切り口の奥に立つ物：煙突・帆・索道
    for x,z,y0,y1,w,n,_ in sorted(CHIM,key=lambda c:-c[0]): tower(D,XX,YY,near(x,z),x,y0,y1,w)
    v=near(MAST[0],MAST[1]); D.line([(XX(v),YY(MAST[2])),(XX(v),YY(MAST[3]))],fill=(50,40,35),width=6)
    for i,yy in enumerate((70,76,82,88,94)): w=9-i*1.2; D.polygon([(XX(v-w),YY(yy)),(XX(v+w),YY(yy)),(XX(v+w*.7),YY(yy+4.6)),(XX(v-w*.7),YY(yy+4.6))],fill=(206,200,186),outline=(90,80,70))
XX,YY,man,d,hs,near=section(D,SA,130,1010,4,102,kx,"A−A'　砂は西から、銅は東の高みから降りて、谷の真ん中で出会う（折れ線。図4の桃色）"); behind(D,XX,YY,near); n_=near
lab(D,XX,YY,[(10,40,'古い流れ A 34m'),(n_(1452,980),34,'掘り段と砂の坂'),(n_(1470,979),32,'篩い場 22.4'),(n_(1498,966),10,'赤い土と湧き水',(140,40,20)),(n_(1512,957),29,'型場 16.4'),(n_(1536,936),21,'道 15.9'),(n_(1537,906)-3,32,'坑の上屋'),(n_(1537,906),8,'坑 深さ4.2m'),(n_(1553,879)-1,9,'溶岩の面 12.4',R_),(n_(1553,879)-6,37,'炉の大屋'),(n_(1570,876)-4,46,'屑の棚 27.6',BLK,n_(1570,876)-2,28),(n_(1588,872)-7,58,'宿の棚 44.4',BLK,n_(1588,872)-5,45),(n_(1571,858)-9,86,'一番 84m'),(n_(1573,872)-9,72,'二番 76m'),(n_(1600,872)-9,97,'四番 96m'),(n_(1606,894)+16,96,'湯取りの帆 100m'),(n_(1606,868)+9,52,'立ち岩'),(d[-1]-9,33,'流れ B 27m'),(n_(1606,868)+13,20,'屑の隧道（27.6m）',BLK,n_(1600,872),28)])
D.line([(XX(n_(1598,872)),YY(29)),(XX(n_(1612,866)+4),YY(29))],fill=(40,35,35),width=22)
for v in(6,n_(1470,979),n_(1510,958),n_(1537,912),n_(1546,884),n_(1570,876),n_(1583,873),n_(1600,868)): man(v)
XX,YY,man,d,hs,near=section(D,SB,130,2010,4,102,kx,"B−B'　鐘は、坑から街道まで一度も持ち上がらずに出る（z=892の直線。図4の青）"); behind(D,XX,YY,near); o=1340
for a,b in zip(ROPE,ROPE[1:]): t=np.linspace(0,1,24); D.line([(XX(a[0]+(b[0]-a[0])*u-o),YY(a[2]+(b[2]-a[2])*u-9*4*u*(1-u)*.5)) for u in t],fill=(30,30,30),width=3)
tower(D,XX,YY,PYL[0]-o,0,PYL[2],PYL[3],3.,(110,84,60)); D.rectangle([XX(1521-o),YY(13.4),XX(1533-o),YY(11.2)],fill=(70,55,50))
for t in(.3,.72): x_=ROPE[1][0]+(ROPE[2][0]-ROPE[1][0])*t; yy=ROPE[1][2]+(ROPE[2][2]-ROPE[1][2])*t-18*t*(1-t); D.rectangle([XX(x_-o)-9,YY(yy-2.),XX(x_-o)+9,YY(yy-4)],fill=(110,84,60),outline=(30,30,30)); D.line([(XX(x_-o),YY(yy)),(XX(x_-o),YY(yy-2))],fill=(30,30,30),width=2)
q_=WATER['toi']; D.line([(XX(p[0]-o),YY(p[2])) for p in q_],fill=(45,110,200),width=5)
for x_,y in((1577,42.),(1545.5,23.5),(1512,14.2)): a,b=XX(x_-o),YY(y); D.ellipse([a-15,b-15,a+15,b+15],outline=(20,60,140),width=5)
lab(D,XX,YY,[(1356-o,18,'畑'),(1396-o,29,'岩島'),(1449-o,5.6,'本沢 8.2',W_),(1441-o,17,'街道の橋 10.6'),(1478-o,17,'割り出し場 10.9'),(1506-o,20,'冷まし場 11.2'),(1527-o,8,'横穴と坑 11.2',R_),(1532-o,31.5,'鋳込み場 15.4'),(1494-o,52,'綱の柱 47m'),(1530-o,50,'索道の籠'),(1552-o,8,'炉床 17.4'),(1562-o,60,'崖の樋：61.5mから三つの水車へ',W_),(1481-o,28,'残し岩 24m'),(1622-o,60,'立ち岩'),(1632-o,34,'裏の坂'),(1580-o,103,'')])
for v in(1386,1446,1478,1504,1529,1541,1572,1589,1607): man(v-o)
kx=9.; SCq=[tuple(E0+al*43+np.array([al[1],-al[0]])*k) for k in(-12,46)]; XX,YY,man,d,hs,near=section(D,SCq,130,2420,8,38,kx,'C　掘り段（台地の縁から谷へ直角に58m）')
lab(D,XX,YY,[(5,38,'34m')]+[(12+(34-y)/.62+3.4,y+3.6,f'{y:.1f}') for y in(30.2,26.6,23.,19.4,15.8)]+[(52,17,'谷の底'),(47,31,'丸太の山留め 高さ3m')]); [man(12+(34-y)/.62-2.4) for y in(30.2,26.6,23.,19.4,15.8)]
q=[pt(48,-14),pt(48,-6),pt(48,0),pt(48,7),pt(48,20)]; XX,YY,man,d,hs,near=section(D,q,790,2420,24,72,kx*.86,'D　宿の棚（崖に直角）'); 
lab(D,XX,YY,[(7,70,'岩の背'),(18,55,'大竈の家'),(28,49,'廊下道2.2m'),(27,33,'屑の棚')]); man(near(*pt(48,8.)))
x0,y0=1290,2130
for i,(c,t) in enumerate((((150,150,158),'古い流れ A'),((122,120,130),'新しい流れ B と舌'),((150,92,84),'立ち岩（岩脈）'),((186,100,72),'赤い土'),((222,200,140),'崩れる砂'),((198,192,178),'降り灰と岩屑'),((176,150,120),'人が積んだ土（石垣で受ける）'))): D.rectangle([x0,y0+i*34,x0+40,y0+22+i*34],fill=c,outline=(60,60,60)); D.text((x0+54,y0+i*34),t,font=F(20),fill=(30,30,30))
for i,t in enumerate(('読み方','・谷底の坑から帆の天端まで、およそ90m。その間に六つの床がある：','　坑11 → 鋳込み場15 → 屑の棚28 → 宿44 → 頂61 → 帆100。','・重い物は上から下へしか動かない。上へ行くのは、人と、蒸気と、煙だけ。','・水は岩の中を湯気で昇り、外の樋を水で降りる。','・煙突・帆・索道は切り口の奥や手前にある物を、同じ高さで重ねて描いた。','','地層の境は設計のための想定。見える崖と段の高さは、図の値で作る。')): D.text((x0+420,y0+i*32),t,font=F(20),fill=(30,30,30))
im.save(OUT+'/5_danmen.png',optimize=True); im.resize((1800,1653),Image.LANCZOS).save(SCR+'5_danmen.png')
