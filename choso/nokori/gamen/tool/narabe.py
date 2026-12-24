import sys
from PIL import Image
o=sys.argv[1]; w=int(sys.argv[2]); L=[Image.open(f).convert('RGB') for f in sys.argv[3:]]; L=[i.resize((w,i.height*w//i.width),3) for i in L]
c=Image.new('RGB',(w,sum(i.height+6 for i in L))); y=0
for i in L: c.paste(i,(0,y)); y+=i.height+6
c.save(o,quality=92)
