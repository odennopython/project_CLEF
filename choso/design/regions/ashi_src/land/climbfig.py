import json,numpy as np; from omap import shade; from PIL import Image,ImageDraw,ImageFont; from towers import T as TT,TREE as TB
H=np.load('full.npz')['H'].astype(float); CL=json.load(open('climb.json')); k=3; im=shade(H,.5,-1760,830,1).resize((1001*2,865*2),Image.LANCZOS); W=Image.new('RGB',(2002+760,1730),(18,18,20)); W.paste(im,(0,0)); d=ImageDraw.Draw(W); F=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',s); p=lambda x,z:((x+1760)*4,(z-830)*4)
y=16; d.text((2020,y),'登る塔：棚の高さ（m）と、次に行きたい所',font=F(26),fill=(255,240,200)); y+=44
for i,(n,o) in enumerate(CL.items()):
    pts=[p(*o['foot'])]; 
    for l in o['legs']: pts+=[p(*l['arrive']),p(*l['leave'])]
    t=p(o['top'][0],o['top'][2]); d.line(pts+[t],fill=(255,120,40),width=4); [d.ellipse([a-6,b-6,a+6,b+6],fill=(255,220,90)) for a,b in pts[1:]]; a,b=pts[0]; d.ellipse([a-7,b-7,a+7,b+7],fill=(90,220,120))
    g=o.get('gamble',{}); 
    if g.get('at'): a,b=p(*g['at']); c=p(*g['foot']); d.line([c,(a,b)],fill=(255,50,80),width=3); d.rectangle([a-6,b-6,a+6,b+6],fill=(255,50,80))
    a,b=t; d.ellipse([a-15,b-15,a+15,b+15],fill=(30,30,30),outline=(255,255,255),width=2); d.text(t,str(i+1),font=F(19),fill=(255,255,255),anchor='mm')
    d.text((2020,y),f"{i+1} {n} 頂{o['top'][1]:.0f}　棚 "+'・'.join(f"{l['y']:.0f}" for l in o['legs'])+(f"　賭け{g['y']:.0f}" if g.get('at') else ''),font=F(22),fill=(255,255,255)); d.text((2046,y+27),'→ '+'／'.join(o['goals']),font=F(18),fill=(150,215,255)); d.text((2046,y+50),'得 '+o['top_find'][:34],font=F(17),fill=(235,210,150)); y+=84
d.text((2020,y),'根守の大樹 頂54　棚 17・31・44',font=F(22),fill=(255,255,255)); d.text((2046,y+27),'→ '+'／'.join(TB['goals']),font=F(18),fill=(150,215,255)); y+=80
for c,s in (((90,220,120),'登り口'),((255,220,90),'休む棚（棚から棚へ岩を回る縁）'),((255,50,80),'賭け：丈19.6m。満タンでぎりぎり、棚を一つ飛ばす')): d.rectangle([2024,y+4,2040,y+20],fill=c); d.text((2050,y),s,font=F(20),fill=(230,230,230)); y+=28
W.save('climb.jpg',quality=88)
