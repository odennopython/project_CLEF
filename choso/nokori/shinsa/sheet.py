import sys; from PIL import Image,ImageDraw
import glob,os
d,o=sys.argv[1:3]; ids=sys.argv[3:]; M=Image.new('RGB',(852*2+6,399*((len(ids)+1)//2))); 
for j,i in enumerate(ids):
    f=f'{d}/{i}.jpg'
    if not os.path.exists(f): continue
    im=Image.open(f).resize((852,393)); M.paste(im,((j%2)*858,(j//2)*399)); ImageDraw.Draw(M).text(((j%2)*858+6,(j//2)*399+4),str(j+1),fill=(255,60,60))
M.save(o,quality=86)
