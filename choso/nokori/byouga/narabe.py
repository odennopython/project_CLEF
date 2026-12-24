import sys
from PIL import Image,ImageDraw
d,pl,names,box,out=sys.argv[1:6];Z=int(sys.argv[6]) if len(sys.argv)>6 else 2
x,y,w,h=map(int,box.split('+'));N=names.split(',');I=Image.new('RGB',(w*Z,(h*Z+4)*len(N)))
for i,n in enumerate(N):
    im=Image.open(f'{d}/{pl}_{n}.png' if '/' not in n else n).convert('RGB')
    if im.width!=2556: im=im.resize((2556,1179),0)
    c=im.crop((x,y,x+w,y+h)).resize((w*Z,h*Z),0);ImageDraw.Draw(c).text((5,5),n,fill=(255,255,0));I.paste(c,(0,i*(h*Z+4)))
I.save(out)
