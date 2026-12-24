import sys
from PIL import Image
S='/tmp/claude-0/s/678062605581/scratchpad/shinsa/'
a,b,out=sys.argv[1:4];L=sys.argv[4:]
M=Image.new('RGB',(1704,394*len(L)))
for r,i in enumerate(L):
    for c,d in enumerate([a,b]): M.paste(Image.open(f'{S}{d}/{i}.jpg').convert('RGB').resize((852,393),Image.LANCZOS),(c*853,r*394))
M.save(S+out,quality=90)
