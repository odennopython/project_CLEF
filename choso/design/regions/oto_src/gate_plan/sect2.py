"""歩く順の、通りの断面（大門から籠前まで）。高さは地面と区割りから切る。迫り・柱廊・橋の下は、作る寸法を手で重ねる"""
from measure import *
from p123 import *
from sect import man
ST=[('ア 塔の中の回り段',None,'暗い。空0%。一段ごとに矢狭間の光が左右で入れ替わる'),
('イ 大門通り・柱廊  z656',656,'西の一階が柱廊（奥行3.2m）。片側だけ、横へ暗く深い'),
('ウ 大門通り・二段の通り  z645.5',645.5,'東が1.6m高い歩道。頭の上に客の渡し廊。人の目の高さが二つになる'),
('エ 荷馬の中庭  z632',632,'西は18mの一枚壁、東は迫り口の奥に中庭。幅が5m→17m'),
('オ 井戸の辻  z618',618,'足もとが円く1.2m沈み、段がぜんぶ内を向く。座って待つ形'),
('カ 住み橋の下  z611.5',611.5,'天井6mの暗がり。水路が右の縁から左の縁へ移る'),
('キ 奥の通り・水路  z598',598,'西は水路と石の渡し、東は空へ開いた棚。戦いの場の下'),
('ク 荷上げの段々  z586',586,'棚二枚（+3.2・+6.6m）と岩刻みの段で、62mの裏段まで登れる'),
('ケ 籠前  z572',572,'いちばん深い底。首ながと樋の大橋が真上。奥行は滝で終わる')]
s=9.2; W=1000; Hh=560; I=Image.new('RGB',((2*W+60)*SS,(110+5*(Hh+30))*SS),(250,247,240)); D=ImageDraw.Draw(I); text(D,26*SS,14*SS,'通りの断面 — 歩く順（南から北を見る。左が西）',26); text(D,26*SS,54*SS,'小走り(4.2m/秒)で、イからケまで約95m・23秒。断面は3〜5秒ごとに替わる。数字は幅と高さ(m)。人の背は1.7m',14,(90,80,70))
xa,xb=-92,-30
for i,(t,z,c) in enumerate(ST):
    ox=(20+(i%2)*(W+20))*SS; oy=(100+(i//2)*(Hh+30))*SS; D.rectangle([ox,oy,ox+W*SS,oy+Hh*SS],fill=(226,236,240)); y0,y1=36,84 if z and z<575 else 78; sc=min(W/(xb-xa),(Hh-60)/(y1-y0))*SS
    X=lambda x: ox+(x-xa)*sc; Y=lambda y: oy+(Hh-20)*SS-(y-y0)*sc
    if z is None:
        D.rectangle([ox,oy,ox+W*SS,oy+Hh*SS],fill=(236,232,224)); sc=(Hh-70)/26*SS; Y=lambda y: oy+(Hh-24)*SS-(y-41)*sc; X=lambda x: ox+W*SS/2+(x+52.2)*sc; T=TOW
        for a,b in((T['x0'],T['x0']+1.2),(T['x1']-1.2,T['x1']),(-53.35,-51.05)): D.rectangle([X(a),Y(66),X(b),Y(42)],fill=(120,110,104))
        y=42.05; k=0
        while y<62.4:
            l=(k//1)%2; xq=(T['x0']+1.2,-53.35) if l==0 else (-51.05,T['x1']-1.2); D.rectangle([X(xq[0]),Y(y+.0),X(xq[1]),Y(y-.35)],fill=(150,120,80)); man(D,X,Y,(xq[0]+xq[1])/2,y) if k in(1,6,11) else None; y+=1.32*1.; k+=1
        D.rectangle([X(T['x1']-1.2),Y(65),X(T['x1']+4.4),Y(62.25)],outline=(20,80,90),width=2*SS); text(D,X(T['x1']+2),Y(65.6),'門の露台 62.6',13,(0,70,80),'mm'); text(D,X(T['x0'])-8*SS,Y(44),'小さな戸（門の口の東の壁）',13,(40,40,40),'rm'); text(D,X(T['x1'])+8*SS,Y(52),'20.5m を 65m 歩いて登る',13,(150,30,30),'lm')
    else:
        r=int((z-Z0)/G); xx=np.asarray(xs); pts=[(X(x),Y(h)) for x,h in zip(xx,H[r]) if xa<=x<=xb]; top=TOP[r]; m=own[r]
        for j in range(len(P)):
            k=np.nonzero(m==j)[0]
            if not len(k): continue
            a,b=max(xx[k[0]],xa),min(xx[k[-1]],xb); p=P[j]
            if b-a<.6: continue
            yb=p['y']; yt=yb+3*max(p['fl'],1); D.rectangle([X(a),Y(yt),X(b),Y(yb)],fill=(236,226,200),outline=(70,40,30),width=3*SS); [D.line([X(a),Y(yb+3*q),X(b),Y(yb+3*q)],fill=(150,120,90),width=SS) for q in range(1,p['fl'])]
            if p['rf']=='切': D.polygon([(X(a-.4),Y(yt)),((X(a)+X(b))/2,Y(yt+2.6)),(X(b+.4),Y(yt))],fill=(104,96,104))
            if p.get('arc') and abs(b+62.6)<4.6: D.rectangle([X(b-p['arc']),Y(yb+4.2),X(b)+2*SS,Y(yb)],fill=(200,196,186)); D.rectangle([X(b-.5),Y(yb+4.2),X(b),Y(yb)],fill=(120,110,104))
            text(D,(X(a)+X(b))/2,Y(yb+1.2 if not p.get('arc') else yb+5.5),p['name'],12,(60,30,20),'mm')
        D.polygon(pts+[(X(xb),oy+Hh*SS),(X(xa),oy+Hh*SS)],fill=(176,158,130)); D.line(pts,fill=(60,46,34),width=3*SS)
        def slab(a,b,y,h,n,c=(110,84,56)): D.rectangle([X(a),Y(y),X(b),Y(y-h)],fill=c,outline=(30,30,30)); text(D,(X(a)+X(b))/2,Y(y)-12*SS,n,12,(0,70,80),'mm')
        if z==645.5: slab(-63.4,-57,51.9,2.8,'客の渡し廊')
        if z==611.5: slab(-66.6,-53.2,59.6,6,'住み橋（二階建て）',(226,206,170)); slab(-66.6,-53.2,53.6,.7,'',(120,110,104))
        if z==586: slab(-73,-63,62.6,.1,'')
        if z==632: q=(-60.4,-60.0); D.rectangle([X(q[0]),Y(47.5),X(q[1]),Y(46.4)],fill=(120,110,104)); text(D,X(-59),Y(48.4),'迫り口',12,(40,40,40),'mm')
        if z==572: slab(-79,-37,82,1.4,'樋の大橋 82')
        for u in{656:(-60,-64.2),645.5:(-60.5,-57.2),632:(-62.5,-54),618:(-60.2,-55,-64),611.5:(-60.5,),598:(-56.5,-48.7,-43),586:(-56,-48.5,-43),572:(-60,-56)}[z]: man(D,X,Y,u,float(H[r,int((u-X0)/G)]))
        if z in(598,586): q=canal_x=np.interp(z,[v[1] for v in CANAL[::-1]],[v[0] for v in CANAL[::-1]]); g_=float(H[r,int((q-X0)/G)]); D.rectangle([X(q-.9),Y(g_+.45),X(q+.9),Y(g_)],fill=(70,130,190))
    D.rectangle([ox,oy,ox+W*SS,oy+50*SS],fill=(250,247,240)); text(D,ox+8*SS,oy+4*SS,t,18,(20,40,90)); text(D,ox+8*SS,oy+28*SS,c,13,(60,60,60)); D.rectangle([ox,oy,ox+W*SS,oy+Hh*SS],outline=(90,90,90),width=SS)
save(I,'10_dansho')
