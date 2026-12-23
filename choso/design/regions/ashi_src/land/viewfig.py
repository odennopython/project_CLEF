from stations import *; from PIL import Image,ImageDraw,ImageFont; import json
FP='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'; F=lambda s:ImageFont.truetype(FP,s); OUT='/home/user/project_CLEF/choso/docs/regions/ashi_block1/'
def sky(e,yaw,pit,sea,w=240,h=130):   # 空と、15m以内の囲まれ
    o=np.zeros((h,w,3),np.float32); lib.view(fp(G),fp(C_),G.shape[0],F_(.5),F_(CX-HF),F_(CZ-HF),F_(e[0]),F_(e[1]),F_(e[2]),F_(yaw),F_(pit),F_(FOV),w,h,F_(sea),F_(.0),F_(9.),fp(o)); t=np.arange(h)/h; s=np.stack([.42+.40*t,.52+.30*t,.64+.18*t],-1)[:,None]; return float((np.abs(o-s).max(-1)<.004).mean())
def ring(e,gy):
    n=0
    for a in np.arange(72)*np.pi/36: r=np.arange(.8,15,.4); g=mc(G,[(e[2]+r*np.cos(a)-CZ+HF)/.5,(e[0]+r*np.sin(a)-CX+HF)/.5],order=0); n+=(g>gy+.5).any()
    return n/72
R_=[];cw,ch=720,390; N_=3; rows=-(-len(ST)//N_); im=Image.new('RGB',(cw*N_+20,rows*(ch+150)+80),(250,248,242)); d=ImageDraw.Draw(im); d.text((16,14),'図8　眺めの設計　歩く順の画（本番の地形の下見と同じ描き方。家・葦・大樹・橋は仮の箱と線、霧は仮の濃さ）',font=F(30),fill=(30,28,24))
for i,(no,nm,sea,e,to,pit,dan,see,hid,nxt) in enumerate(ST):
    yaw=aim(e,(to[0],0,to[1])); w_,_=shot(e,yaw,pit,sea,cw,ch); X=10+(i%N_)*cw; Y=70+(i//N_)*(ch+150); im.paste(w_.resize((cw-8,ch-4)),(X,Y)); vis=[]
    for t,p in TG:
        ds=np.hypot(p[0]-e[0],p[2]-e[2]); da=(aim(e,p)-yaw+np.pi)%(2*np.pi)-np.pi
        if ds>3 and clear(e,p,1.0): vis.append((t,round(float(np.degrees(np.arctan2(p[1]-e[1],ds)))),round(float(ds)),abs(da)<.72))
    sk=sky(e,yaw,pit,sea); rg_=ring(e,e[1]-1.6); R_.append(dict(no=no,name=nm,dan=dan,sky=round(sk,2),ring=round(rg_,2),vis=vis,x=e[0],z=e[2],yaw=yaw)); c={'溜め':(60,50,120),'開け':(180,60,30),'一歩':(150,110,20)}.get(dan[:2],(60,60,60))
    d.rectangle([X,Y+ch-2,X+cw-8,Y+ch+34],fill=c); d.text((X+8,Y+ch+3),f'{no}　{nm}　【{dan}】　空{sk:.0%}　囲まれ{rg_:.0%}',font=F(23),fill=(255,255,255)); y=Y+ch+40
    for t in('見える：'+see,'隠れる：'+hid,'次に：'+nxt):
        cur=''
        for q_ in t:
            if d.textlength(cur+q_,font=F(18))>cw-20: d.text((X+6,y),cur,font=F(18),fill=(40,36,30)); y+=21; cur=q_
            else: cur+=q_
        d.text((X+6,y),cur,font=F(18),fill=(40,36,30)); y+=22
im.save(OUT+'8_views.jpg',quality=87); json.dump(R_,open('views.json','w'),ensure_ascii=False)
for q_ in R_: print(q_['no'],q_['name'],q_['dan'],'空',q_['sky'],'囲',q_['ring'],'｜画の中：',[f'{t}{a}度{s}m' for t,a,s,i in q_['vis'] if i],'｜背や横：',[t for t,a,s,i in q_['vis'] if not i])
