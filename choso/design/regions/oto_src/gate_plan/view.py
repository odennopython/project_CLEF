"""眺めの設計：門の前・中・一歩先・その後。歩いた順に look_land の画を並べる"""
from tall import *
import massif
build(); L0=L.copy(); talls()
GOAL=[('座の櫓の灯',-60.2,618,51.5,'沈む座の上に立つ三本足の釣瓶の櫓。体と水（休む）'),('首ながの水籠',-60,560,92,'三段目への近道。いまは上がったまま（後で開く）'),('屋根渡りの人影',-59,603.8,63.6,'板橋を桶を担いで渡る人。追えば二段目の両側がつながる（道）'),('樽の番の窓',-146.6,634,85,'傾き樽の東の面に開いた、町でいちばん高い窓。水の順を決める者（人）'),('継ぎ目の滝',-51,563,79,'光が揺れる。裏に、流された荷（宝）'),
('西の落とし',-141.7,602.6,69,'樋道から落ちる水。裏小路の先の、豆腐屋の一の口（宝）'),('塀の龕の灯',-99.3,665.6,45.6,'石切り段の下、塀の内側の灯。塀の歩廊へ上がる口（道）'),('塀の歩廊の見張り',-90.6,667.4,56,'水担ぎの屋上から塀へ渡る橋の先（人）'),('二の棚の揚げ荷',-43,592,56.5,'腕木に吊られたままの荷。段々のいちばん上（宝・戦い）')]
C=[('1 門の外 85m',-79,752,None,3.14,.16),('2 門の外 45m',-60,714,None,3.14,.22),('3 門の前 16m',-60,686,None,3.14,.42),('4 塔の中の段（45秒）',0,0,0,0,0),
('5 門の露台・一歩目',-46,661.4,64.4,3.14,.30),('6 露台で左を向く',-46,661.4,64.4,3.14+.95,.06),('7 露台で足もと',-46,661.4,64.4,3.14,-.42),('8 塀の段の途中',-39.5,660.4,54,3.14+.35,.16),
('9 大門通り',-60.6,653,None,3.14,.22),('10 荷馬の中庭の口',-62,637,None,2.75,.22),('11 井戸の辻・北',-60,620,None,3.14,.30),('12 西の汲み段の下',-65,623.6,None,-1.53,.46),
('13 奥の通り・段々の下',-57.6,604,None,2.75,.24),('14 籠前',-60,579,None,3.14,.62),('15 石切り段の口から南',-101,633.4,None,.06,-.42),('16 汲み坂',-106,631.6,None,-1.52,.34),
('17 汲み場の広場・西',-134,637,None,-1.72,.42),('17b 汲み場の広場・北',-139.6,641,None,3.2,.22),('18 裏小路の東の端',-90.5,606.5,None,2.75,.30),('19 棚の小路から振り返る',-106,594.2,None,.55,-.16),('20 樋道の東の端',-82.5,569.5,None,1.35,-.12),('21 籠見の張り出し（籠で着く）',-60,556.6,None,.0,-.28),('22 張り出しから北',-60,552,None,3.14,.34)]
o=[]; ims=[]; f42=ImageFont.truetype(FONT,20); f28=ImageFont.truetype(FONT,16)
def sky(ex,ez,ey,yaw,pit):
    a=yaw+np.linspace(-.55,.55,45); r=np.concatenate([np.arange(.6,60,.5),np.arange(60,1200,3.)]); X=ex+np.sin(a)[:,None]*r; Z=ez+np.cos(a)[:,None]*r; ins=(np.abs(X-CX)<HF-1)&(np.abs(Z-CZ)<HF-1); hh=np.where(ins,lat(X,Z),at(h1,X,Z)); hz=np.arctan((hh-ey)/r).max(1); v=.30; return float(np.clip((pit+v-np.maximum(hz,pit-v))/(2*v),0,1).mean())
for nme,x,z,ey,yaw,pit in C:
    if ey==0: ims.append((nme,None,'空 0%。水の滴りと、低い鐘が一つ。矢狭間から白い光だけ')); o.append((nme,'','','')); continue
    y=float(ey or lat(x,z)+1.7); pth=OUT+'/_v.jpg'; massif.shots(L,[(x-CX,z-CZ,yaw,y-float(lat(x,z)),pit)],pth,GS,HF); im=Image.open(pth).crop((0,0,900,420)); s=sky(x,z,y,yaw,pit)
    vis=[]; ang=0
    for t in TA:
        v,u,sz,d=see(x,z,y,t); brg=abs((math.degrees(math.atan2(t[1]-x,t[2]-z)-yaw)+180)%360-180)
        if t[0]=='大鐘楼': bell=(round(max(v,0)),round(u))
        if v>5 and sz>.6 and brg<33 and d>12: vis.append(t[0])
    g_=[]
    for q in GOAL:
        d=math.hypot(q[1]-x,q[2]-z); k=np.arange(1.,max(d-3.5,1.5),.5); hh=lat(x+(q[1]-x)*k/d,z+(q[2]-z)*k/d); 
        if (hh<y+(q[3]-y)*k/d).all() and d>4 and abs((math.degrees(math.atan2(q[1]-x,q[2]-z)-yaw)+180)%360-180)<38: g_.append(q[0]+f'({d:.0f}m)')
    cap=f"空 {s*100:.0f}%　鐘楼：{'上から%dm見える・仰角%d度'%bell if bell[0]>4 else '隠れる'}　見上げる物：{'・'.join(v for v in vis if v!='大鐘楼') or 'なし'}　行き先：{'・'.join(g_) or 'なし'}"
    ims.append((nme,im,cap)); o.append((nme,s,bell,vis,g_)); print(nme,cap)
W_,Hh=450,210; I=Image.new('RGB',(4*W_+50,150+((len(ims)+3)//4)*(Hh+92)),(250,247,240)); D=ImageDraw.Draw(I); D.text((20,14),'眺めの設計 — 歩いた順。溜め（塔の中）→ 一歩 → 開け（露台）→ 隠す → 曲がるたびに別の顔',font=ImageFont.truetype(FONT,26),fill=(20,20,20)); D.text((20,56),'地形の下見の道具で描いた粗い箱。質感・灯・水・人はまだ無い。橋の下・塔の中・張り出しの下は、この道具では描けない（住み橋・屋根渡り・樋の大橋の床は画に出ない）',font=f28,fill=(110,60,40)); D.text((20,82),'露台＝門の塔の段を登り切った所（高さ62.6m）。ここだけで、三段目の縁 → 四段目 → 五段目 → 頂 → 大鐘楼が、下から順に全部重ならずに積み上がる',font=f28,fill=(60,60,60))
fs=ImageFont.truetype(FONT,14)
for i,(nme,im,cap) in enumerate(ims):
    x=10+(i%4)*(W_+10); y=120+(i//4)*(Hh+92); 
    if im is None: D.rectangle([x,y,x+W_,y+Hh],fill=(14,14,18)); D.rectangle([x+300,y+60,x+306,y+100],fill=(210,214,220)); [D.line([x+60+k*18,y+Hh-8-k*13,x+78+k*18,y+Hh-8-k*13],fill=(52,50,54),width=3) for k in range(12)]
    else: I.paste(im.resize((W_,Hh),Image.LANCZOS),(x,y))
    if nme[:2] in('5 ',): D.rectangle([x-3,y-3,x+W_+3,y+Hh+3],outline=(200,30,20),width=4)
    D.text((x,y+Hh+4),nme,font=f28,fill=(20,40,90)); ln=''; yy=y+Hh+26
    for ch in cap:
        if fs.getlength(ln+ch)>W_: D.text((x,yy),ln,font=fs,fill=(50,50,50)); yy+=17; ln=''
        ln+=ch
    D.text((x,yy),ln,font=fs,fill=(50,50,50))
I.save(OUT+'/9_nagame_aruku.png'); print(I.size); os.remove(OUT+'/_v.jpg')
json.dump([[str(v) for v in q] for q in o],open(OUT+'/view.json','w'),ensure_ascii=False)
