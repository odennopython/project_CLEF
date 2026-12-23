"""平面（箱・道・休み棚・葬れる五人）と、北から見た立面（高さの目盛りつき）"""
import math,json,numpy as np,land as L,boxes as B,mini as M
from PIL import Image,ImageDraw
OUT='/home/user/project_CLEF/choso/docs/regions/sake_kudari/'; F=M.FT; K=5.; X0,Z0,X1,Z1=-1205,-1010,-912,-655; W,H=int((X1-X0)*K),int((Z1-Z0)*K); U=lambda x,z:((x-X0)*K,(z-Z0)*K+56); INK=(38,34,30)
from scipy.ndimage import map_coordinates
hh=map_coordinates(L.h,np.meshgrid((np.linspace(Z0,Z1,H)-L.Z0)*2,(np.linspace(X0,X1,W)-L.X0)*2,indexing='ij'),order=1); gz,gx=np.gradient(hh,1/K); g=np.hypot(gx,gz); sh=np.clip(.86-(gx*.42-gz*.42)/np.sqrt(1+g*g),.3,1.25); c=np.where((hh<-14)[...,None],[168,190,196],np.where((g>1.)[...,None],[206,192,168],[214,214,186])).astype(float); m=L.MAN[((np.linspace(Z0,Z1,H)-L.Z0)*2).astype(int)[:,None],((np.linspace(X0,X1,W)-L.X0)*2).astype(int)[None]]; c[m>0]=[222,212,196]; c[m==6]=[120,160,190]; c*=sh[...,None]*.7+.33; k=np.floor(hh/5); e=((k!=np.roll(k,1,0))|(k!=np.roll(k,1,1)))&(g<3); c[e]*=.72
im=Image.new('RGB',(W+520,H+70),(250,248,243)); im.paste(Image.fromarray(np.clip(c,0,255).astype('u1')),(0,56)); d=ImageDraw.Draw(im,'RGBA'); d.text((10,6),'底揚げの村　箱の段の平面',fill=INK,font=F(27)); d.text((10,36),'等高線5m。茶＝道、橙＝木の折れ段、赤い旗＝登る人の休み棚、紫＝葬れる五人',fill=(90,82,74),font=F(14))
ln=lambda P,f,w:d.line([U(p[0],p[1]) for p in P],fill=f,width=w,joint='curve')
for P,w in((L.R6,13),(L.CART,11),(L.RIMR,9),(L.CLEFT+L.LOOK[1:],6),(L.RIME,8)): ln(P,(150,96,50,220),w)
for P in L.STAIR.values(): ln(P,(40,38,36,230),7)
for P in L.WAYS.values(): ln(P,(130,100,70,170),4)
al=list(M.B.ROOF)
for x,z,a,hw,hl,t in al: C_,S_=math.cos(a),math.sin(a); d.polygon([U(x+u*C_+v*S_,z-u*S_+v*C_) for u,v in((-hw,-hl),(hw,-hl),(hw,hl),(-hw,hl))],fill=(150,118,92,235),outline=INK)
for P in L.SCAF.values(): ln(P,(205,80,20,240),4)
def lab(x,z,t,f=14,col=INK): d.multiline_text(U(x,z),t,fill=col,font=F(f),anchor='mm',align='center',stroke_width=3,stroke_fill=(255,255,255,220))
for x,z,_ ,_r in [(a[0],a[2],0,0) for a in B.AKARI]: u,v=U(x,z); d.ellipse([u-3,v-3,u+3,v+3],fill=(255,205,90),outline=(120,70,10))
for i,(n,x,z,y) in enumerate(L.NICHES): u,v=U(x,z); d.polygon([(u,v),(u,v-16),(u+13,v-11),(u,v-7)],fill=(200,30,20),outline=INK); d.text((u+3,v+1),f'{y:+.0f}',fill=(150,20,10),font=F(12),stroke_width=2,stroke_fill=(255,255,255))
hito=json.load(open('hito.json'))['hito']
for h in hito: u,v=U(h['x'],h['z']); d.ellipse([u-10,v-10,u+10,v+10],fill=(110,40,140),outline=(255,255,255),width=2); lab(h['x'],h['z']-5,h['who'],15,(90,20,120))
for x,z,t in((-1016,-840,'宙の船 84m'),(-1040,-803,'頭の家\n二つの段にまたがる'),(-1067,-821,'子ども宿\n三・四の段'),(-1021,-804,'舌の岩'),(-1050,-829,'崩れて一つになった坂'),(-1096,-828,'西の柱 39m'),(-930,-820,'東の柱 44m\n船の綱を回した溝'),(-1127,-717,'迎え灯'),(-1064,-706,'風の割れ目'),(-1070,-722,'見下ろし台'),(-960,-722,'縁の灯皿 六十'),(-1075,-755,'足場の街 一+42 二+58 三+74'),(-1100,-787,'荷場'),(-990,-872,'揚げ坂'),(-985,-968,'底の大船'),(-1176,-945,'木場の窪'),(-1141,-856,'切り通し 95m'),(-1168,-880,'墓の段'),(-975,-692,'風の干し場'),(-1125,-690,'五つ折れの道'),(-1040,-895,'潮の段'),(-1077,-838,'五の段'),(-1088,-853,'洗い場')): lab(x,z,t,14)
y=70
for t in ['段は五つ。形はどれも違う：岩をよけて曲がる三の段、崩れて一つの坂になった所、船の斜路が斜めに断ち切った東の端、二つの段にまたがる大きい家が二軒。','','道は「楽な道」。壁はどこでも登れる（満タンで約24m）。休み棚は17、赤い布が目印。','登る縦の並び（足もと→棚→棚→頂）：']+[f'・{a}' for a in ['東の柱 北：−12 → +2 → +25（23m。届くか届かないか）→ 頂 +44','東の柱 西：−4 → +14 → 頂（30m。先に西の棚で休む）','西の柱：−12 → +4 → +19／+24 → 頂 +39','大壁：+26 → +33 → 岩棚 +42 → +58 → +74 → +83 → 縁 +91','大壁の東：+27 → +44 → +59 → +71 → 縁 +80','尾根の崖：−41 → −23 → −8 → 尾根 +3（満ちると沈む）','宙の船：支え柱 → 舷 → 折れた帆柱の先（−12 → +18）']]+['','葬れる五人は、紫の点。一人葬ると縁の灯皿に十二、火が走る。','','見えている者は全員が敵。組の者23人は今ある体の仮。']:
    w='';out=[]
    for ch in t:
        if d.textlength(w+ch,font=F(15))>490: out.append(w); w=ch
        else: w+=ch
    for o in out+[w]: d.text((W+14,y),o,fill=INK,font=F(15)); y+=21
im.save(OUT+'11_heimen.png')
# 立面：遠くから細い画角で見る＝ほぼ平行
D=3000.; cx,cy=-1040,30; q,_=M.shot((cx,cy,-840-D),(cx,cy,-840),None,1500,950,2*math.degrees(math.atan(112/D)),mist=0,near=D-165,air=.12); im=Image.new('RGB',(1600,1000),(250,248,243)); im.paste(q,(90,46)); d=ImageDraw.Draw(im,'RGBA'); d.text((10,8),'立面　北（谷の底の側）から。縦横同じ縮尺',fill=INK,font=F(24)); s=950/224.
for v in(-46,-14,-12,26,42,58,74,91,112): y=46+475-(v-cy)*s; d.line([84,y,1590,y],fill=(200,40,30,120) if v==-14 else (0,0,0,46)); d.text((80,y),f'{v:+d}m',fill=(180,30,20) if v==-14 else INK,font=F(14),anchor='rm')
d.text((96,46+475+44*s-19),'満ちの面 −14',fill=(200,30,20),font=F(15),stroke_width=2,stroke_fill=(255,255,255)); im.save(OUT+'12_ritsumen.png')
