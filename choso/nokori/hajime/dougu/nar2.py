import sys
from PIL import Image
D,ids,out=sys.argv[1],sys.argv[2].split(','),sys.argv[3]; R=[]
for i in ids:
    for v in('to','ch'):
        w=Image.new('RGB',(1524,351)); [w.paste(Image.open(f'{D}/{i}_{v}_{t}.jpg'),(k*764,0)) for k,t in enumerate(('0mae','2ato'))]; R.append(w)
o=Image.new('RGB',(1524,355*len(R))); [o.paste(w,(0,k*355)) for k,w in enumerate(R)]; o.save(out,quality=90)
