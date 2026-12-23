"""見上げる物の輪郭を同じ縮尺で並べる（形が全部違うかを見るため。部品ではない）"""
import math, json, os
from PIL import Image, ImageDraw, ImageFont
from miage import T, R
F=lambda n:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',n); K=3.; CW=290; HH=400; INK=(52,46,42)
im=Image.new('RGB',(CW*7+20,(HH+70)*2+60),(250,248,243)); d=ImageDraw.Draw(im,'RGBA'); d.text((14,8),'見上げる物　同じ縮尺の輪郭（横線は20mごと、赤い点が人）',fill=INK,font=F(26)); d.text((14,40),'上：大裂け目　下：霜鳴きの嶺　灰色は岩と氷の土地',fill=(90,82,74),font=F(15))
def cell(i,j,n,h):
    ox,oy=10+i*CW,60+j*(HH+70)+HH; X=lambda a:ox+CW/2+a*K; Y=lambda b:oy-b*K
    for b in range(0,121,20): d.line([ox+4,Y(b),ox+CW-6,Y(b)],fill=(0,0,0,28)); d.text((ox+4,Y(b)-14),f'{b}',fill=(0,0,0,90),font=F(11))
    P=lambda q,f=INK: d.polygon([(X(a),Y(b)) for a,b in q],fill=f); L=lambda q,w=1.,f=INK: d.line([(X(a),Y(b)) for a,b in q],fill=f,width=max(1,int(w*K)),joint='curve'); C=lambda a,b,r,w=1.,f=None: d.ellipse([X(a-r),Y(b+r),X(a+r),Y(b-r)],outline=INK,width=max(1,int(w*K)),fill=f); G=(150,146,138); ICE=(150,176,196)
    if n=='足場の街':
        P([(-44,0),(-40,66),(44,66),(44,0)],G)
        for l,(y,a,b) in enumerate(((16,-38,34),(32,-34,26),(48,-28,30))): L([(a,y),(b,y)],.8); [P([(x,y),(x,y+4+x%3),(x+7,y+6),(x+7,y)]) for x in range(a,b-6,9+l)]
        for k,x in enumerate((-22,10,-12,4)): L([(x+(9 if q%2 else 0),k*16+q*4) for q in range(5)],.8,(150,60,20))
        L([(-3,0),(-3,72),(8,75)],.9); C(12,72,6,1)
    elif n=='折れた量り':
        L([(0,0),(3,52)],5.5); [L([(-5,y),(9,y)],.7) for y in range(6,50,6)]; L([(3,52),(24,86)],.8); P([(20,88),(27,85),(16,40),(10,42)]); L([(-14,0),(1,30)],1.2); L([(16,0),(3,30)],1.2); C(-10,18,3,1)
    elif n=='大網':
        P([(-48,0),(-48,100),(-40,96),(-36,0)],G); P([(48,0),(48,92),(41,90),(36,0)],G); t=lambda u,v:(-42+84*u,95-14*math.sin(math.pi*u)-v*(78-8*math.sin(math.pi*u)))
        for k in range(13): u=k/12; L([t(u+.02*math.sin(v*9+k),v) for v in [q/12 for q in range(13)] if not(.45<u<.75 and .35<v<.8)][: 5 if .45<u<.75 else 13],.45)
        for k in range(8): L([t(u/24,k/7) for u in range(25) if not(k in(3,4,5) and 10<u<18)][:11 if k in(3,4,5) else 25],.45); 
        for k in(3,4,5): L([t(u/24,k/7) for u in range(18,25)],.45)
        [L([t(.18+.03*q,.35),t(.16+.03*q,.6)],.9) for q in range(5)]
    elif n=='逆さの鐘楼':
        P([(-48,0),(-48,100),(30,100),(24,90),(-20,80),(-34,40),(-38,0)],G); P([(-6,86),(14,90),(11,60),(8,40),(2,40),(-3,60)]); L([(5,40),(5,33)],1); P([(0,26),(10,26),(8,34),(2,34)]); L([(-10,86),(-3,66)],.8); [L([(-5,y),(12,y+1)],.6,(250,248,243)) for y in(56,68,78)]
    elif n=='水車の梯子':
        P([(-48,0),(-46,90),(-22,86),(-26,0)],G); [C(x,y,r,1.1) or [L([(x,y),(x+r*math.cos(q*.785+k),y+r*math.sin(q*.785+k))],.5) for q in range(8)] for k,(x,y,r) in enumerate(((-14,74,8),(-6,58,9),(-15,43,7),(-4,28,10),(-14,11,9)))]; P([(8,2),(17,14),(14,16),(5,4)])
    elif n=='立ち船':
        P([(-13,95),(12,92),(15,60),(11,25),(1,0),(-6,8),(-12,40)]); L([(15,70),(40,74)],1); L([(13,45),(36,40)],1); L([(40,74),(36,40)],.3); [d.rectangle([X(-9+q%3*7),Y(80-q*7),X(-6+q%3*7),Y(76-q*7)],fill=(250,200,90)) for q in range(8)]; P([(-30,0),(-16,12),(0,6),(18,14),(30,0)],G)
    elif n=='魚の螺旋':
        for q in range(26): a=q*.62; x=(17-q*.35)*math.cos(a); y=q*2.4; w=6.5-q*.08; P([(x-w,y+2),(x+w,y+2),(x+w*.6,y-1.4),(x-w*.6,y-1.4)],INK if math.sin(a)<0.2 else (110,102,94))
        L([(0,0),(0,62)],3); P([(24,0),(38,0),(35,4),(26,3)])
    elif n=='凍った満帆':
        L([(0,0),(0,84)],1.6); L([(-34,0),(-32,60)],1.3); L([(32,0),(34,66)],1.3); [P([(x,y0),(x+s,(y0+y1)/2+4),(x+2,y1),(x-3,(y0+y1)/2)],ICE) for x,y0,y1,s in((0,12,44,24),(0,48,80,17),(-33,10,34,18),(-32,36,58,12),(33,12,38,16))]; P([(-46,6),(46,6),(38,0),(-40,0)])
    elif n=='滝の宿':
        P([(-46,0),(-46,112),(46,108),(46,0)],G); [P([(x,108),(x+7,108),(x+4,h_),(x+2,h_)],ICE) for x,h_ in((-30,20),(-23,2),(-16,0),(-9,8),(-2,0),(5,0),(12,14),(19,30))]; [L([(a,y),(b,y)],1) for a,b,y in((-36,-20,30),(10,34,44),(-34,-8,62),(4,30,80))]; [d.rectangle([X(a),Y(y+5),X(a+4),Y(y+1)],fill=(250,200,90)) for a,y in((-32,30),(26,44),(-28,62),(22,80))]
    elif n=='氷の滑り橋':
        c=lambda x:58*math.exp(-((x+44)/52)**2)+6+4*math.sin(x*.09); L([(x,c(x)) for x in range(-46,20)],1.6); L([(x,c(x)) for x in range(31,47)],1.6); [L([(x-3,0),(x,c(x)),(x+3,0)],.8) or L([(x-2,c(x)*.5),(x+9,c(x+12)*.5 if x<4 else 6)],.4) for x in range(-42,18,12)]; P([(22,0),(30,0),(30,5),(24,6)],ICE)
    elif n=='陸の竜骨':
        L([(-46,14),(-40,3),(40,3),(46,20)],2); [L([(x,3),(x-7-(x%5),24),(x-5,46+(x*x)%9)],1.1) or L([(x,3),(x+6,20),(x+5,40+(x*x)%13)],1.1) for x in range(-36,40,9)]; L([(-46,0),(-46,52)],.6)
    elif n=='継ぎ帆柱':
        L([(0,0),(-3,26),(4,52),(-2,78),(5,104)],2.2); [L([(p,y),(s*w,0)],.3) for p,y in((-3,26),(4,52),(-2,78)) for s,w in((1,40),(-1,44))]; [P([(p,y),(p+9,y-2),(p,y-4)],(150,60,40)) for p,y in((-3,34),(4,58),(-1,84),(5,102))]
    elif n=='息の角':
        for x,h_,b in((-20,48,-12),(0,70,14),(22,36,10)): P([(x-7,0),(x-5+b*.3,h_*.5),(x-2+b,h_),(x+3+b,h_),(x+4+b*.4,h_*.5),(x+8,0)],ICE); [d.ellipse([X(x+b+q*5-4-q),Y(h_+6+q*6+4+q),X(x+b+q*5+4+q),Y(h_+6+q*6-4-q)],fill=(120,120,125,70)) for q in range(4)]
    elif n=='星の皿':
        P([(-46,0),(-20,34),(4,30),(40,0)],G); L([(-6,30),(0,48)],3); d.polygon([(X(-34+72*(.5-.5*math.cos(t*math.pi/24))+0*t,),Y(30+44*(.5-.5*math.cos(t*math.pi/24))-10*math.sin(t*math.pi/24))) for t in range(25)]+[(X(38-72*(.5-.5*math.cos(t*math.pi/24))),Y(74-44*(.5-.5*math.cos(t*math.pi/24))+4*math.sin(t*math.pi/24))) for t in range(25)],fill=INK); L([(10,44),(24,40)],.5)
    d.ellipse([X(-45)-2,Y(1.7)-2,X(-45)+2,Y(0)],fill=(210,30,30)); d.text((ox+CW/2,oy+8),n,fill=INK,font=F(21),anchor='ma'); d.text((ox+CW/2,oy+36),f'{h}m',fill=(90,82,74),font=F(15),anchor='ma')
for j,k in enumerate(('sake','shimo')):
    for i,(n,_,_,h,_) in enumerate(T[k]): cell(i,j,n,h)
im.save(R+'/docs/regions/miage_sake_shimo.png')
