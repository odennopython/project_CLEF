import sys,json,os; from PIL import Image,ImageDraw,ImageFont
O='/tmp/claude-0/s/678062605581/scratchpad/ashi/shot/'; k,out,N=sys.argv[1],sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 3
V=json.load(open(f'views_{k}.json')); F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',24); I=[(i,v[0]) for i,v in enumerate(V) if os.path.exists(f'{O}{k}_{i:02d}.jpg')]
W,H=720,450; im=Image.new('RGB',(N*(W+8),-(-len(I)//N)*(H+42)),(16,16,18)); d=ImageDraw.Draw(im); C={'溜め':(110,140,200),'一歩':(230,160,60),'開け':(245,225,150),'越えた':(245,225,150)}
for q,(i,n) in enumerate(I):
    x,y=q%N*(W+8),q//N*(H+42); im.paste(Image.open(f'{O}{k}_{i:02d}.jpg').resize((W,H),Image.LANCZOS),(x,y)); c=next((v for t,v in C.items() if t in n),(120,120,120)); d.rectangle([x,y+H+5,x+8,y+H+33],fill=c); d.text((x+16,y+H+7),n,font=F,fill=(240,240,240))
im.save(out,quality=86); print(im.size,len(I))
