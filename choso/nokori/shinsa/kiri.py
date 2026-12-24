import sys
from PIL import Image,ImageDraw,ImageFont
# 画面の画素のままの切り抜きを並べる： out x y w h f1 f2 …
o,x,y,w,h=sys.argv[1],*map(int,sys.argv[2:6]);F=sys.argv[6:];c=2;r=(len(F)+1)//2
I=Image.new('RGB',(w*c+8,(h+8)*r))
for i,f in enumerate(F): I.paste(Image.open(f).convert('RGB').crop((x,y,x+w,y+h)),((w+8)*(i%c),(h+8)*(i//c)))
I.save(o)
