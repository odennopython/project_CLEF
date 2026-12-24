from PIL import Image
import os
W=Image.new('RGB',(1704,1200))
for k,i in enumerate([1,2,3]):
    a=Image.open(f'ga/ato/時_斬り_{i}.png').convert('RGB'); W.paste(a.crop((800,330,1560,1030)).resize((566,521),Image.LANCZOS),(k*569,0))
for k,i in enumerate([1,2]): W.paste(Image.open(f'ga/ato/時_斬り_{i}.png').convert('RGB').resize((852,393),Image.LANCZOS),(k*852,530))
W.save('kiri.jpg',quality=92); Image.open('ga/ato/時_斬り_2.png').convert('RGB').resize((852,393),Image.LANCZOS).save('kiri_tesize.png')
