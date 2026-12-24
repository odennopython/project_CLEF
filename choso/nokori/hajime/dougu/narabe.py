import sys,glob,os
from PIL import Image
D=sys.argv[1]; ids=sys.argv[2].split(','); out=sys.argv[3]; R=[]
for i in ids:
    for v in('me','ue'):
        L=[f'{D}/{i}_{v}_{t}.jpg' for t in('0mae','1sugu','2ato')]; ims=[Image.open(f).resize((640,295)) if os.path.exists(f) else Image.new('RGB',(640,295)) for f in L]
        w=Image.new('RGB',(1930,295)); [w.paste(m,(k*645,0)) for k,m in enumerate(ims)]; R.append(w)
o=Image.new('RGB',(1930,300*len(R))); [o.paste(w,(0,k*300)) for k,w in enumerate(R)]; o.save(out,quality=88)
