import sys
from PIL import Image
p,k,o=sys.argv[1:4]; n=sys.argv[4:] or ['0_ima','a','a_kao','b','c','d','d_kao']
im=Image.new('RGB',(1440,300*((len(n)+2)//3)))
for i,q in enumerate(n): im.paste(Image.open(f'{p}_{k}_{q}.jpg'),(i%3*480,i//3*300))
im.save(o)
