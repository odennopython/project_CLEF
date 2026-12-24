import sys
from PIL import Image,ImageDraw
S='/tmp/claude-0/s/678062605581/scratchpad/shinsa/'
a,b,out=sys.argv[1:4];L=[q.split(':') for q in sys.argv[4:]]
M=Image.new('RGB',(1640,420*len(L)))
for r,(i,box) in enumerate(L):
    x,y,w=map(int,box.split(','));h=w//2
    for c,d in enumerate([a,b]):
        im=Image.open(f'{S}{d}/{i}.jpg').convert('RGB').crop((x,y,x+w,y+h)).resize((816,408),Image.LANCZOS);ImageDraw.Draw(im).text((5,5),f'{i} {d}',fill=(255,255,0));M.paste(im,(c*824,r*420))
M.save(S+out,quality=92)
