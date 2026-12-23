"""断面三本。地面は計画の高さ、家は階ごと、地下と水位も。"""
from draw import *
yl=yards()
def beds(D,X,Y,x0,x1,ylo,yhi):
    for a,b,t in BEDS+[(14,24,'硬')]:
        c=(205,194,172) if t=='硬' else (158,138,112); pt=[]
        for i in range(61): u=x0+(x1-x0)*i/60; dy=.35*math.sin(u*.09)+.18*math.sin(u*.31); pt.append((X(u),Y(min(b,yhi)+dy)))
        for i in range(60,-1,-1): u=x0+(x1-x0)*i/60; dy=.35*math.sin(u*.09)+.18*math.sin(u*.31); pt.append((X(u),Y(max(a,ylo)+dy)))
        if a<yhi and b>ylo: D.polygon(pt,fill=c)
def section(name,title,sub,A_,B_,ylo,yhi,lab,extra=None,facade=None,nohouse=False,hx=lambda u,x,z:u,sc=13,hr=None):
    L=math.dist(A_,B_); W_=int(L*sc)+160; Hh=int((yhi-ylo)*sc)+220; I=Image.new('RGB',(W_*SS,Hh*SS),(233,240,244)); D=ImageDraw.Draw(I); X=lambda u:(90+u*sc)*SS; Y=lambda y:(100+(yhi-y)*sc)*SS
    n=int(L/G)+1; u=np.linspace(0,L,n); px_=A_[0]+(B_[0]-A_[0])*u/L; pz=A_[1]+(B_[1]-A_[1])*u/L; i=np.clip(((pz-Z0)/G).astype(int),0,N-1); j=np.clip(((px_-X0)/G).astype(int),0,N-1); g=H[i,j]; o=own[i,j]; g=np.where((o>=0)&nohouse,np.interp(pz,[556,579,612,690],[31.6,31.5,30.85,30]),g); ln=LAND[i,j]
    D.rectangle([0,0,W_*SS,96*SS],fill=(250,247,240)); beds(D,X,Y,0,L,ylo,yhi)
    D.polygon([(X(0),Y(yhi+9))]+[(X(a),Y(b)) for a,b in zip(u,g)]+[(X(L),Y(yhi+9))],fill=(233,240,244)); D.rectangle([0,0,W_*SS,96*SS],fill=(250,247,240))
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
            y=p['y']; nf=max(1,p['fl']); top=y+3.1*nf
            rock=p['row'] in('岩倉',)
            D.rectangle([X(a),Y(top),X(b),Y(y)],fill=(246,236,214) if not rock else (90,78,66),outline=(60,35,25),width=4*SS)
            for f in range(1,nf): D.line([(X(a),Y(y+3.1*f)),(X(b),Y(y+3.1*f))],fill=(110,70,40),width=4*SS)
            if not rock:
                D.polygon([(X(a)-6*SS,Y(top)),(X((a+b)/2),Y(top+2.6)),(X(b)+6*SS,Y(top))],fill=(104,92,96),outline=(40,30,30))
                D.rectangle([X(a),Y(y)-0,X(b),Y(y-.5)],fill=(140,120,96))
            text(D,X((a+b)/2),Y(y+1.6),p['name'],12,(40,20,10) if not rock else (250,240,220),'mm')
            text(D,X((a+b)/2),Y(y)-3*SS,f'{y:.1f}',9,(120,60,40),'mb')
        k=e+1
    if extra: extra(D,X,Y)
    for y in range(int(ylo),int(yhi)+1):
        if y%5==0: D.line([(X(0)-14*SS,Y(y)),(X(0),Y(y))],fill=(60,60,60),width=SS); text(D,X(0)-18*SS,Y(y),f'{y}m',11,(60,60,60),'rm')
    for v in range(0,int(L)+1,10): D.line([(X(v),Y(ylo)),(X(v),Y(ylo)+6*SS)],fill=(60,60,60),width=SS); text(D,X(v),Y(ylo)+8*SS,(hr or (lambda v:str(v)))(v),10,(60,60,60),'ma')
    D.rectangle([0,Y(ylo)+26*SS,W_*SS,Hh*SS],fill=(250,247,240)); text(D,90*SS,12*SS,title,24); text(D,90*SS,50*SS,sub,13,(90,80,70)); 
    for uu,y,s in lab: text(D,X(uu),Y(y),s,12,(20,50,100),'mm',(255,253,245))
    def dimv(uu,y0,y1,s): 
        arrow(D,(X(uu),Y(y0)),(X(uu),Y(y1)),(180,40,30),1.5,7); arrow(D,(X(uu),Y(y1)),(X(uu),Y(y0)),(180,40,30),1.5,7); text(D,X(uu)+5*SS,Y((y0+y1)/2),s,11,(180,40,30),'lm',(255,250,240))
    return I,D,X,Y,dimv,Hh
def man(D,X,Y,u,y,w=1,c=(30,30,40)):
    D.ellipse([X(u-.13),Y(y+1.72),X(u+.13),Y(y+1.46)],fill=c); D.line([(X(u),Y(y+1.46)),(X(u),Y(y+.8))],fill=c,width=4*SS); D.line([(X(u),Y(y+.8)),(X(u-.2),Y(y))],fill=c,width=2*SS); D.line([(X(u),Y(y+.8)),(X(u+.2),Y(y))],fill=c,width=2*SS)
BL=(60,130,205)
if __name__=='__main__':
    # A 南北 x=-116
    x=-116.; I,D,X,Y,dim,Hh=section('A','断面A 西の段（x = -116、北の丘から南の塀まで）','上の段の屋根の下に、次の段の屋根が来る。赤い点線＝手を入れる前の地面。茶色の縞＝軟らかい泥の層（ここから水が滲む）',(x,546),(x,690),26,72,
        [(6,63.6,'溜め 61.5'),(41.5,55.6,'樋道 53.4'),(51.6,47.6,'棚の小路 45.5'),(64.5,41.8,'裏小路 39.6'),(70.6,41.5,'裏庭'),(87,40.6,'汲み坂 38'),(114,30.2,'塀内の溝 31.7'),(131,41,'岩の瘤 36〜38')],hr=lambda v:f'z{546+v}')
    D.polygon([(X(-0),Y(61.6)),(X(10),Y(61.6)),(X(8.4),Y(60)),(X(0),Y(60))],fill=BL)
    for u,y in((42.2,53.4),(52,45.5),(64.6,39.6),(86.5,38),(89,38),(111,31.7)): man(D,X,Y,u,y)
    D.polygon([(X(40.4),Y(54)),(X(41.2),Y(54)),(X(41.1),Y(53.45)),(X(40.5),Y(53.45))],fill=BL)
    D.rectangle([X(110),Y(31.65),X(116),Y(31.45)],fill=BL); dash(D,[(X(107.5),Y(32.75)),(X(119),Y(32.75))],BL,2); text(D,X(120.5),Y(36.2),'満ち 32.8',11,BL,'lm')
    dim(27,38.2,45.5,'') if False else None; dim(107.2,31.7,37.9,'石垣 6.2m'); dim(36.6,53.4,60.2,'崖 6.8m'); dim(56.4,39.8,45.5,'5.7m')
    y0=Y(26)+46*SS; 
    for k,s in enumerate(['棚の家は奥の半分が岩の中。前の小路は、下の家の屋根と同じ高さ（45.5m と 46〜48m）。夏も冬も奥の部屋は同じ冷たさ。','裏庭は裏小路の家と汲み坂の家の間にある 6〜8m の帯。境の石積み 1.6m を、隣どうしが半分ずつ直した。','南の家は石垣の上に建つ。床下に一段低い仕事場があり、桶を洗った水が石垣の口から溝へ落ちる。']): text(D,90*SS,y0+k*22*SS,'・'+s,13)
    save(I,'5_danmen_A')
    # B 東西 z=604
    z=604.; I,D,X,Y,dim,Hh=section('B','断面B 谷を横切る（z = 604、西の二段目から東の裏段まで）','谷の家の軒（37〜40m）が、二段目の裏庭（38.4〜39.6m）と同じ高さ。上の庭から、下の家の屋根へ手が届く',(-150,z),(0,z),22,54,
        [(61,43.5,'棚の段'),(93.4,32.9,''),(91.6,42.2,'奥の通り 31.0'),(120,41,'裏段の庭 38.4'),(127.6,42.6,'樽転がし段')],hr=lambda v:f'x{-150+v}')
    for u,y in((91,31.05),(92.6,31.05),(60.8,40.5)): man(D,X,Y,u,y)
    D.rectangle([X(71),Y(31.2),X(72.6),Y(24.6)],fill=(70,64,60)); D.rectangle([X(71.1),Y(26),X(72.5),Y(24.6)],fill=BL); dash(D,[(X(70.6),Y(28.5)),(X(73),Y(28.5))],BL,2); text(D,X(73.4),Y(27),'奥の井戸 引き26.0／満ち28.5',11,BL,'lm',(255,253,245))
    D.rectangle([X(91.4),Y(31.02),X(92),Y(30.8)],fill=BL); dash(D,[(X(89.2),Y(31.3)),(X(94),Y(31.3))],BL,2)
    dim(69.6,31.3,39.4,'谷の壁 8.1m'); dim(110.6,31.2,38.4,'7.2m')
    y0=Y(22)+46*SS
    for k,s in enumerate(['奥の通りは幅 4.2m、両側の軒は 6.2〜9.3m。目の高さから空が見えるのは真上の帯だけ。','谷の西の壁の根に、家どうしで使う井戸の庭。井戸は軟らかい層（24〜30m）まで掘って止めた。','東の三階建て（染み抜き・産着屋）は、三階の裏口から短い板橋で裏段の道へ出る。火が出た時の逃げ道で、恋人の道でもあった。']): text(D,90*SS,y0+k*22*SS,'・'+s,13)
    save(I,'6_danmen_B')
    # C 谷に沿う x=-60、西の並びの正面を見る
    def fac(D,X,Y):
        for p in P:
            f=np.array(p['front']); 
            if p['row'] in('大門西','辻','奥西','門外') or p['name']=='巻き上げ番':
                z=sorted([690-f[0][1],690-f[1][1]]); y=p['y']; t=y+3.1*max(1,p['fl']); k=(222,206,176)
                D.rectangle([X(z[0]),Y(t),X(z[1]),Y(y-.2)],fill=k,outline=(120,95,75),width=2*SS); D.polygon([(X(z[0])-5*SS,Y(t)),(X(z[0])+8*SS,Y(t+1.9)),(X(z[1])-8*SS,Y(t+1.9)),(X(z[1])+5*SS,Y(t))],fill=(134,122,124),outline=(80,70,70)); m=sum(z)/2; D.rectangle([X(m-.6),Y(y+2.1),X(m+.6),Y(y)],fill=(110,70,50))
                for fl in range(1,p['fl']): 
                    for q in(-1.8,0,1.8): D.rectangle([X(m+q-.35),Y(y+3.1*fl+2),X(m+q+.35),Y(y+3.1*fl+.9)],fill=(120,110,110))
                text(D,X(m),Y(t+.9),p['name'],11,(255,250,240),'mm')
        a,b=X(690-626.2),X(690-622.6); D.rectangle([a,Y(37),b,Y(30.8)],fill=(196,180,150)); text(D,(a+b)/2,Y(38.2),'西の汲み段',11,(20,50,100),'mm',(255,253,245))
    I,D,X,Y,dim,Hh=section('C','断面C 門から籠前まで（x = -60、西の並びの正面を見る）','歩く順は左から右。谷底は門へ 1.8% 下り、満ちた水は必ず門の下から抜ける',(-60,690),(-60,541),24,72,
        [(9,41,'門の外'),(31,41.5,'大門通り'),(72,41,'井戸の辻'),(100,43,'奥の通り'),(121,37,'籠前'),(141,67.6,'籠見の張り出し 64.5')],hr=lambda v:f'z{690-v}',facade=fac,nohouse=True)
    gx=690-668.; D.rectangle([X(gx-3.2),Y(51),X(gx+3.2),Y(37)],fill=(150,140,132),outline=(60,50,50),width=2*SS); D.rectangle([X(gx-3.2),Y(37),X(gx+3.2),Y(30)],outline=(60,50,50),width=2*SS); text(D,X(gx),Y(45),'最初の門',13,(140,30,20),'mm')
    lx=690-561.5
    D.line([(X(lx),Y(68)),(X(lx),Y(35))],fill=(60,60,60),width=2*SS); D.rectangle([X(lx-2.6),Y(34.4),X(lx+2.6),Y(31.6)],fill=(150,110,70),outline=(60,40,20),width=2*SS); text(D,X(lx),Y(33),'水籠（引き）',10,(255,250,240),'mm'); D.rectangle([X(lx-2.6),Y(67.3),X(lx+2.6),Y(64.5)],outline=(150,110,70),width=2*SS); text(D,X(lx)-3*SS,Y(66),'満ち',10,(150,80,40),'mm')
    dim(690-565,31.6,64.5,'籠の道 32.9m')
    D.rectangle([X(690-617.9),Y(30.8),X(690-616.7),Y(23.9)],fill=(70,64,60)); D.rectangle([X(690-617.8),Y(26),X(690-616.8),Y(24)],fill=BL); dash(D,[(X(690-619),Y(28.5)),(X(690-616),Y(28.5))],BL,2)
    dash(D,[(X(27),Y(30.35)),(X(130),Y(31.85))],BL,2); text(D,X(52),Y(29),'満ち潮の水面：底から 0.3m',11,BL,'mm',(255,253,245))
    for u,y in((12,30),(38,30.2),(60,30.6),(70,30.8),(74,30.8),(96,31.2),(118,31.6)): man(D,X,Y,u,y)
    y0=Y(24)+46*SS
    for k,s in enumerate(['門の外（低い小屋）→ 門（暗い 6m）→ 大門通り（三階の壁）→ 辻（空が開く）→ 奥の通り（絞る）→ 籠前（真上に張り出し）。狭い・広いを三度くり返す。','門から籠前は見通せない。通りは沢の跡をなぞって二度曲がり、辻で初めて上の町の屋根が見える。','満ちると谷底は足首まで。戸口の敷居はどれも通りより 15cm 高く、その下に黒い線が一本残る。']): text(D,90*SS,y0+k*22*SS,'・'+s,13)
    save(I,'7_danmen_C')
