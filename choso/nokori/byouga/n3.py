import sys
from PIL import Image
d,n,us,box,out=sys.argv[1:6];x,y,w,h=map(int,box.split('+'));Z=int(sys.argv[6]);U=us.split(',')
I=Image.new('RGB',((w*Z+4)*len(U),h*Z))
for i,u in enumerate(U): I.paste(Image.open(f'{d}/{n}_{u}.png').convert('RGB').crop((x,y,x+w,y+h)).resize((w*Z,h*Z),0),(i*(w*Z+4),0))
if len(sys.argv)>7: I=I.point(lambda v:min(255,int(v*float(sys.argv[7]))))
I.save(out)
