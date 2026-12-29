# 焼いた png を webp に詰める：tsumeru.py <png の所> <…/chizu/sora>　→ sora.webp（全体）・sora_kage.webp・sora_kiri.webp・sora/段/縦_横.webp
import sys,os,glob
from multiprocessing import Pool
from PIL import Image
a,o=sys.argv[1:3]
def f1(f):
    n=os.path.relpath(f,a)[:-4]; p=(o+'/'+n if '/' in n else o+('' if n=='all' else '_'+n))+'.webp'; os.makedirs(os.path.dirname(p),exist_ok=True); lv=n[0] if '/' in n else n; q=dict(all=84,kage=60,kiri=60,umi=72).get(lv,{'0':82,'1':78}.get(lv)); Image.open(f).save(p,quality=q,method=6,alpha_quality=70); return lv,os.path.getsize(p)
if __name__=='__main__':
    R=Pool(4).map(f1,glob.glob(a+'/**/*.png',recursive=True)); print('詰めた',{k:round(sum(n for l,n in R if l==k)/1e6,2) for k in sorted({l for l,_ in R})},round(sum(n for _,n in R)/1e6,2),'MB')
