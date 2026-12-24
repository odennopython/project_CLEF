from PIL import Image
import sys,os
N=['ashimoto','kabe','michi','gake'];o=Image.new('RGB',(1800,4*416))
for i,n in enumerate(N):
    for k,m in enumerate(['mae3','ato3']):
        f=f't/y_{n}_{m}.jpg'
        if os.path.exists(f):
            a=Image.open(f); o.paste(a.resize((900,415),3),(k*900,i*416))
o.save('t/_z.jpg',quality=92)
# 等倍の切り抜き
o=Image.new('RGB',(1800,4*400))
for i,n in enumerate(N):
    for k,m in enumerate(['mae3','ato3']):
        f=f't/y_{n}_{m}.jpg'
        if os.path.exists(f):
            a=Image.open(f);w,h=a.size;o.paste(a.crop((w//2-300,h-300,w//2+300,h-34)).resize((900,399),3),(k*900,i*400))
o.save('t/_z2.jpg',quality=92)
