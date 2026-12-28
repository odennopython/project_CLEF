# 人の大きさの敵の絵を 1024² に（画面で実際に引かれるのは、いちばん寄っても 1024² の段まで）。主・巨人・主人公は 2048² のまま
import glob,os
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
D='ot/assets/chars/'; OK=('player','boss','boss_salt','giant','chichi','haha','horse')
def f(p):
    n=os.path.basename(p); b=n.rsplit('_',1)[0]
    if b in OK: return 0
    a=Image.open(p)
    if max(a.size)<=1024: return 0
    a=a.convert('RGBA' if a.mode=='RGBA' else 'RGB').resize((1024,1024),Image.LANCZOS); a.save('nana/ko/'+n,quality=90 if 'normal' in n else 88,method=5); return os.path.getsize(p)-os.path.getsize('nana/ko/'+n)
with ThreadPoolExecutor(4) as e: r=list(e.map(f,sorted(glob.glob(D+'*_*.webp'))))
print(sum(1 for x in r if x),'枚',sum(r)/1e6,'MB減')
