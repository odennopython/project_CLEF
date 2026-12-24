from PIL import Image,ImageDraw
import glob,sys
for nm in sys.argv[1:]:
    g=sorted(glob.glob(f't/kw_{nm}_*.jpg')); g=[x for x in g if 'mae.jpg' in x]+[x for x in g if 'mae.jpg' not in x]
    if len(g)<2: print(nm,len(g)); continue
    o=Image.new('RGB',(1600,2000))
    for i,p in enumerate(g):
        m=Image.open(p).convert('RGB'); c=m.crop((330,20,650,220)).resize((800,500),Image.LANCZOS); ImageDraw.Draw(c).text((8,8),p.split('_')[-1],fill='white'); o.paste(c,((i%2)*800,(i//2)*500))
    o.save(f't/kwS_{nm}.jpg',quality=90); print(nm,'ok',len(g))
