import sys
from PIL import Image,ImageDraw,ImageFont
import glob
F=[f for f in glob.glob('/usr/share/fonts/**/*.*tc',recursive=True)+glob.glob('/usr/share/fonts/**/*.otf',recursive=True)+glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if any(k in f for k in('CJK','Noto Sans JP','ipa','takao','wqy','IPA'))];ft=ImageFont.truetype(F[0],17) if F else None
src,nat,out,cases,vs=sys.argv[1:6];Z=int(sys.argv[6]);R=[]
for c in cases.split('/'):
    n,b,g=c.split(':');x,y,w,h=map(int,b.split('+'))
    for z,zn in (('a','2倍'),('b','0.70')):
        row=[]
        for v in vs.split(','):
            f=f'{nat}/{n}_t1_0.png' if v=='手本' else f'{src}/{n}_{z}_{v}.png'
            i=Image.open(f).convert('RGB').crop((x,y,x+w,y+h)).resize((w*Z,h*Z),0).point(lambda q:min(255,int(q*float(g))));d=ImageDraw.Draw(i);d.rectangle((0,0,150,22),fill=(0,0,0));d.text((4,2),f'{v} {zn if v!="手本" else "3倍"}',fill=(255,255,120),font=ft);row.append(i)
        I=Image.new('RGB',(sum(i.width+3 for i in row),row[0].height+3));X=0
        for i in row: I.paste(i,(X,0));X+=i.width+3
        R.append(I)
O=Image.new('RGB',(max(i.width for i in R),sum(i.height for i in R)));Y=0
for i in R: O.paste(i,(0,Y));Y+=i.height
O.save(out);print(O.size)
