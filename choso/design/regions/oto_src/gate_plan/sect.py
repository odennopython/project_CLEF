"""断面三本。地面は計画の高さ、家は階ごと、地下と水位も。"""
from draw import *
yl=yards()
def beds(D,X,Y,x0,x1,ylo,yhi):
    for a,b,t in BEDS:
        c=(205,194,172) if t=='硬' else (158,138,112); pt=[]
        for i in range(61): u=x0+(x1-x0)*i/60; dy=.35*math.sin(u*.09)+.18*math.sin(u*.31); pt.append((X(u),Y(min(b,yhi)+dy)))
        for i in range(60,-1,-1): u=x0+(x1-x0)*i/60; dy=.35*math.sin(u*.09)+.18*math.sin(u*.31); pt.append((X(u),Y(max(a,ylo)+dy)))
        if a<yhi and b>ylo: D.polygon(pt,fill=c)
def section(name,title,sub,A_,B_,ylo,yhi,lab,extra=None,facade=None,nohouse=False,hx=lambda u,x,z:u,sc=10,hr=None):
    L=math.dist(A_,B_); W_=int(L*sc)+160; Hh=int((yhi-ylo)*sc)+220; I=Image.new('RGB',(W_*SS,Hh*SS),(233,240,244)); D=ImageDraw.Draw(I); X=lambda u:(90+u*sc)*SS; Y=lambda y:(100+(yhi-y)*sc)*SS
    n=int(L/G)+1; u=np.linspace(0,L,n); px_=A_[0]+(B_[0]-A_[0])*u/L; pz=A_[1]+(B_[1]-A_[1])*u/L; i=np.clip(((pz-Z0)/G).astype(int),0,N-1); j=np.clip(((px_-X0)/G).astype(int),0,N-1); g=H[i,j]; o=own[i,j]; g=np.where((o>=0)&nohouse,np.interp(pz,[556,579,612,690],[43.8,43.6,42.9,42]),g); ln=LAND[i,j]
    D.rectangle([0,0,W_*SS,96*SS],fill=(250,247,240)); beds(D,X,Y,0,L,ylo,yhi)
    D.polygon([(X(0),Y(yhi+14))]+[(X(a),Y(b)) for a,b in zip(u,g)]+[(X(L),Y(yhi+14))],fill=(233,240,244)); D.rectangle([0,0,W_*SS,96*SS],fill=(250,247,240))
    if facade: facade(D,X,Y)
    # 土：畑と庭
    gr=(yl[i,j]>=0)|((o<0)&~RD[i,j]); 
    for k in range(n-1):
        if gr[k] and abs(g[k+1]-g[k])<.5: D.polygon([(X(u[k]),Y(g[k])),(X(u[k+1]),Y(g[k+1])),(X(u[k+1]),Y(g[k+1]-.6)),(X(u[k]),Y(g[k]-.6))],fill=(120,112,70))
        elif RD[i[k],j[k]] and abs(g[k+1]-g[k])<.9: D.polygon([(X(u[k]),Y(g[k]+.03)),(X(u[k+1]),Y(g[k+1]+.03)),(X(u[k+1]),Y(g[k+1]-.35)),(X(u[k]),Y(g[k]-.35))],fill=(110,104,100))
    D.line([(X(a),Y(b)) for a,b in zip(u,g)],fill=(50,40,30),width=2*SS); dash(D,[(X(a),Y(b)) for a,b in zip(u[::8],ln[::8])],(170,60,40),1.5,5,5)
    # 家
    k=0
    while k<n:
        if o[k]<0 or nohouse: k+=1; continue
        e=k
        while e+1<n and o[e+1]==o[k]: e+=1
        p=P[o[k]]; a,b=u[k],u[e]
        if b-a>1.5:
            y=p['y']; nf=max(1,p['fl']); top=topy(p) if p['fl'] else y+3; rock=p['row']=='岩倉'
            if p['dn']: D.rectangle([X(b-5.2),Y(y),X(b+1.6),Y(y-FH*p['dn'])],fill=(238,222,196),outline=(60,35,25),width=4*SS); [D.line([(X(b-5.2),Y(y-FH*f)),(X(b+1.6),Y(y-FH*f))],fill=(110,70,40),width=3*SS) for f in range(1,p['dn'])]; text(D,X(b-1.8),Y(y-FH*p['dn']/2),f"下へ{p['dn']}階",10,(90,50,30),'mm')
            D.rectangle([X(a),Y(top),X(b),Y(y)],fill=(246,236,214) if not rock else (90,78,66),outline=(60,35,25),width=4*SS)
            for f in range(1,nf): D.line([(X(a),Y(y+FH*f)),(X(b),Y(y+FH*f))],fill=(110,70,40),width=3*SS)
            if not rock:
                if p['rf']=='切': D.polygon([(X(a)-5*SS,Y(top)),(X((a+b)/2),Y(top+min(4.2,(b-a)*.32))),(X(b)+5*SS,Y(top))],fill=(104,92,96),outline=(40,30,30))
                else:
                    D.rectangle([X(a),Y(top+.35),X(b),Y(top)],fill=(120,130,70)); D.rectangle([X(a),Y(top+1.1),X(a+.4),Y(top)],fill=(120,100,80)); D.rectangle([X(b-.4),Y(top+1.1),X(b),Y(top)],fill=(120,100,80))
                D.rectangle([X(a),Y(y),X(b),Y(y-.6)],fill=(140,120,96))
            text(D,X((a+b)/2),Y(y+1.6),p['name'],12,(40,20,10) if not rock else (250,240,220),'mm')
            text(D,X((a+b)/2),Y(y)-3*SS,f'{y:.1f}',9,(120,60,40),'mb')
        k=e+1
    if extra: extra(D,X,Y)
    for y in range(int(ylo),int(yhi)+1):
        if y%10==0: D.line([(X(0)-14*SS,Y(y)),(X(0),Y(y))],fill=(60,60,60),width=SS); text(D,X(0)-18*SS,Y(y),f'{y}m',11,(60,60,60),'rm')
    for v in range(0,int(L)+1,10): D.line([(X(v),Y(ylo)),(X(v),Y(ylo)+6*SS)],fill=(60,60,60),width=SS); text(D,X(v),Y(ylo)+8*SS,(hr or (lambda v:str(v)))(v),10,(60,60,60),'ma')
    D.rectangle([0,Y(ylo)+26*SS,W_*SS,Hh*SS],fill=(250,247,240)); text(D,90*SS,12*SS,title,24); text(D,90*SS,50*SS,sub,13,(90,80,70)); 
    for uu,y,s in lab: text(D,X(uu),Y(y),s,12,(20,50,100),'mm',(255,253,245))
    def dimv(uu,y0,y1,s): 
        arrow(D,(X(uu),Y(y0)),(X(uu),Y(y1)),(180,40,30),1.5,7); arrow(D,(X(uu),Y(y1)),(X(uu),Y(y0)),(180,40,30),1.5,7); text(D,X(uu)+5*SS,Y((y0+y1)/2),s,11,(180,40,30),'lm',(255,250,240))
    return I,D,X,Y,dimv,Hh
def man(D,X,Y,u,y,w=1,c=(30,30,40)):
    D.ellipse([X(u-.13),Y(y+1.72),X(u+.13),Y(y+1.46)],fill=c); D.line([(X(u),Y(y+1.46)),(X(u),Y(y+.8))],fill=c,width=4*SS); D.line([(X(u),Y(y+.8)),(X(u-.2),Y(y))],fill=c,width=2*SS); D.line([(X(u),Y(y+.8)),(X(u+.2),Y(y))],fill=c,width=2*SS)
BL=(60,130,205)

def bridge_u(D,X,Y,u0,u1,y,th=.8,arch=0,n=1,lab=''):
    D.rectangle([X(u0),Y(y),X(u1),Y(y-th)],fill=(150,134,116),outline=(50,40,30),width=2*SS)
    if arch:
        w=(u1-u0)/n
        for i in range(n):
            a=u0+w*i; pts=[(X(a),Y(y-th))]+[(X(a+w*k/16),Y(y-th-arch+arch*math.sin(math.pi*k/16)*.92)) for k in range(17)]+[(X(a+w),Y(y-th))]; D.polygon(pts,fill=(176,160,140),outline=(60,50,40))
    if lab: text(D,X((u0+u1)/2),Y(y+1.6),lab,12,(0,70,80),'mm',(235,250,250))
def foot(D,Y,ylo,L):
    y0=Y(ylo)+46*SS
    for k,s in enumerate(L): text(D,90*SS,y0+k*22*SS,'・'+s,13)
if __name__=='__main__':
    f=lambda y:float(F(y)); SHE,TOI,T3=f(45.5),f(53),f(60)
    x=-116.; I,D,X,Y,dim,Hh=section('A','断面A 西の段・二案目（x = -116、北の丘から南の塀まで）','赤い点線＝手を入れる前の地面。茶色の縞＝軟らかい泥の層（水が滲む）。人の背は1.7m',(x,546),(x,690),30,100,
        [(5,92.6,'溜め 88'),(37,89.6,'樋道 82'),(56,79.6,'棚の小路 74'),(64.6,60.6,'裏小路 64'),(73,60.4,'裏庭'),(87.4,67.6,'汲み坂 62'),(114.5,41.4,'塀内の溝 44'),(132,62,'岩の瘤 52〜62')],hr=lambda v:f'z{546+v}',sc=12)
    D.polygon([(X(0),Y(88.2)),(X(10),Y(88.2)),(X(8.2),Y(85.6)),(X(0),Y(85.6))],fill=BL)
    for u,y in((42.2,TOI+.4),(52,SHE+.2),(64.6,64),(86.5,62),(89,62),(111,44.8),(57,73.6)): man(D,X,Y,u,y)
    D.rectangle([X(110),Y(44.85),X(116),Y(44.5)],fill=BL); dash(D,[(X(107.5),Y(46)),(X(119),Y(46))],BL,2); text(D,X(120.5),Y(47.8),'満ち 46.0',11,BL,'lm')
    dim(106.6,44.7,62,'擁壁 17.3m'); dim(50.4,SHE,TOI,f'{TOI-SHE:.0f}m'); dim(66.8,64,SHE,f'{SHE-64:.0f}m'); dim(103.4,44.7,74,'溝から見る壁 29m')
    foot(D,Y,30,['裏小路の家（三階）の屋上が、棚の小路の庭。棚の家（三階）の屋上が、樋道の前庭。上の人の鉢の水が、下の人の屋根に落ちる。','汲み坂の南の家は、道の下へさらに五階。床を一つ降りるたび部屋が狭く、湿り、安くなった。いちばん下の戸口は、溝の家賃と呼ばれた。','塀内の溝に立つと、片側は屋根の先まで 33m の一枚の壁。窓の灯の高さで、誰がどれだけ貧しいかが読めた。'])
    save(I,'5_danmen_A')
    z=603.6; I,D,X,Y,dim,Hh=section('B','断面B 谷を横切る・二案目（z = 604、西の二段目から東の裏段まで）','谷の底（43m）と二段目（62〜64m）の間を、六階の家が埋める。屋上どうしを板でつないだ「屋根渡り」が谷を越える',(-150,z),(0,z),28,98,
        [(60.6,72,'棚の段 66〜78'),(91.6,50,'奥の通り 43'),(119,67,'裏段の庭 63'),(128,71,'樽転がし段')],hr=lambda v:f'x{-150+v}',sc=11)
    bridge_u(D,X,Y,68.4,76.4,62.4,.5); bridge_u(D,X,Y,88.6,93.4,62.4,.5); bridge_u(D,X,Y,106,110.6,62.4,.5); text(D,X(91),Y(66.4),'屋根渡り 62m',13,(0,70,80),'mm',(235,250,250))
    for u,y in((90,43),(92,43),(91,62.4),(60.8,66.5),(82,61.6),(114,62.7)): man(D,X,Y,u,y)
    D.rectangle([X(71),Y(43.2),X(72.6),Y(35)],fill=(70,64,60)); D.rectangle([X(71.1),Y(36),X(72.5),Y(35)],fill=BL); text(D,X(73.4),Y(37),'奥の井戸 引き36／満ち39',11,BL,'lm',(255,253,245))
    dash(D,[(X(88.8),Y(43.4)),(X(93.4),Y(43.4))],BL,2); dim(69.4,43.3,63.6,'谷の壁 20.3m'); dim(111,43.3,62.6,'19.3m')
    foot(D,Y,28,['奥の通りは幅 4.2m、両側の壁は 18m。底から見える空は、頭の真上の一筋だけ。その一筋を、板橋を渡る足の裏が横切る。','火が出た時の逃げ道は上。だから六階が一番高い家賃を取り、一階は水の来る倉になった。','井戸の庭は谷の西の壁の根。二十軒が使い、桶を落とす音が六階まで上がった。'])
    save(I,'6_danmen_B')
    def fac(D,X,Y):
        for p in P:
            f=np.array(p['front'])
            if p['row'] in('大門西','辻','奥西','門外') or p['name']=='巻き上げ番':
                z=sorted([690-f[0][1],690-f[1][1]]); y=p['y']; t=topy(p); D.rectangle([X(z[0]),Y(t),X(z[1]),Y(y-.2)],fill=(222,206,176),outline=(120,95,75),width=2*SS); m=sum(z)/2
                if p['rf']=='切': D.polygon([(X(z[0])-4*SS,Y(t)),(X(z[0]+.9),Y(t+3)),(X(z[1]-.9),Y(t+3)),(X(z[1])+4*SS,Y(t))],fill=(134,122,124),outline=(80,70,70))
                else: D.rectangle([X(z[0]),Y(t+.9),X(z[1]),Y(t)],fill=(150,140,96),outline=(110,90,70))
                D.rectangle([X(m-.6),Y(y+2.1),X(m+.6),Y(y)],fill=(110,70,50))
                for fl in range(1,p['fl']): 
                    for q in(-1.8,0,1.8): D.rectangle([X(m+q-.35),Y(y+FH*fl+2),X(m+q+.35),Y(y+FH*fl+.9)],fill=(120,110,110))
                text(D,X(m),Y(y+2.8),p['name'],11,(60,30,20),'mm',(240,228,204))
        a,b=690-626.2,690-622.6; D.rectangle([X(a),Y(61),X(b),Y(43)],fill=(196,180,150)); 
        for k in range(1,14): D.line([(X(a),Y(43+k*1.35)),(X(b),Y(43+k*1.35))],fill=(150,134,110),width=SS)
        text(D,X((a+b)/2),Y(63),'西の汲み段（100段）',11,(20,50,100),'mm',(255,253,245))
    I,D,X,Y,dim,Hh=section('C','断面C 門から籠前まで・二案目（x = -60、西の並びの正面を見る）','歩く順は左から右。最後に、頭の上 38m を水の橋が渡り、45m に籠見の張り出しが突き出す',(-60,690),(-60,541),30,128,
        [(9,50,'門の外'),(26,48,''),(72,64,'井戸の辻'),(143,93,'籠見の張り出し 89')],hr=lambda v:f'z{690-v}',facade=fac,nohouse=True,sc=11)
    gx=690-668.; D.rectangle([X(gx-3.2),Y(63),X(gx+3.2),Y(49)],fill=(150,140,132),outline=(60,50,50),width=2*SS); D.rectangle([X(gx-3.2),Y(49),X(gx+3.2),Y(42)],outline=(60,50,50),width=2*SS); text(D,X(gx),Y(57),'最初の門',13,(140,30,20),'mm'); D.rectangle([X(gx+3.2),Y(62.6),X(gx+6.2),Y(61.6)],fill=(130,116,100),outline=(50,40,30)); man(D,X,Y,gx+5,62.6); text(D,X(gx+7),Y(66),'門の露台 62.6m',12,(0,70,80),'lm',(235,250,250)); [D.line([(X(gx-2.6+(k%2)*5.2),Y(42+k*1.7)),(X(gx+2.6-(k%2)*5.2),Y(43.7+k*1.7))],fill=(70,60,56),width=2*SS) for k in range(12)]
    u0,u1=690-613.8,690-608.6; bridge_u(D,X,Y,u0,u1,53.6,.8,3.2); D.rectangle([X(u0),Y(59.6),X(u1),Y(53.6)],fill=(232,216,186),outline=(70,45,30),width=3*SS); D.polygon([(X(u0)-4*SS,Y(59.6)),(X((u0+u1)/2),Y(62)),(X(u1)+4*SS,Y(59.6))],fill=(104,92,96)); text(D,X((u0+u1)/2),Y(56.6),'住み橋',12,(0,70,80),'mm')
    u=690-603.6; D.rectangle([X(u-.9),Y(62.4),X(u+.9),Y(61.9)],fill=(120,90,60)); text(D,X(u),Y(65),'屋根渡り',11,(0,70,80),'mm',(235,250,250))
    u=690-563.8; D.rectangle([X(u-1.3),Y(81.6),X(u+1.3),Y(44)],fill=(188,172,150),outline=(80,66,54),width=2*SS); D.rectangle([X(u-1.3),Y(82.6),X(u+1.3),Y(80)],fill=(150,134,116),outline=(50,40,30),width=2*SS); D.rectangle([X(u-.6),Y(82.4),X(u+.6),Y(81.7)],fill=BL); text(D,X(u)-6*SS,Y(85),'樋の大橋 82m',13,(0,70,80),'rm',(235,250,250))
    lx=690-560.4; D.line([(X(lx),Y(119)),(X(lx),Y(47))],fill=(60,60,60),width=2*SS); D.rectangle([X(lx-1.9),Y(46.8),X(lx+1.9),Y(43.8)],fill=(150,110,70),outline=(60,40,20),width=2*SS); D.rectangle([X(lx-1.9),Y(92),X(lx+1.9),Y(89)],outline=(150,110,70),width=2*SS)
    D.polygon([(X(lx+4),Y(89)),(X(lx+9),Y(89)),(X(lx+6),Y(124)),(X(lx-1),Y(120)),(X(lx-1),Y(118)),(X(lx+4),Y(119.6))],fill=(96,72,54),outline=(40,30,20)); text(D,X(lx+7),Y(121),'首なが（籠の櫓）',12,(20,50,100),'lm',(255,253,245))
    dim(690-568.5,43.8,80,'36m'); dim(690-571.5,43.8,89,'籠の道 45m')
    D.rectangle([X(690-617.9),Y(42.8),X(690-616.7),Y(35)],fill=(70,64,60)); dash(D,[(X(27),Y(42.6)),(X(130),Y(44.2))],BL,2); text(D,X(46),Y(40.6),'満ち潮の水面：底から 0.3m',11,BL,'mm',(255,253,245))
    for u,y in((12,42),(38,42.3),(60,42.6),(70,42.9),(74,42.9),(96,43.2),(114,43.7)): man(D,X,Y,u,y)
    foot(D,Y,30,['低い小屋 → 塔の中の暗い段（110段）→ 門の露台（都の全部）→ 塀の段を下りて大門通り（12〜21m の壁）→ 辻（空が開く）→ 住み橋をくぐる → 奥の通り（18m の壁）→ 籠前（いちばん高い空）。','谷底は門へ 1.8% 下り、満ちた水は必ず門の下から抜ける。戸口の敷居はどれも通りより 15cm 高い。','籠前から見上げると、六階の屋上・樋の大橋・張り出し・首ながが、四つの高さで重なる。'])
    save(I,'7_danmen_C')
