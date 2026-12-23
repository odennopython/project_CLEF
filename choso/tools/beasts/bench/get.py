import json,urllib.request,os,sys
from concurrent.futures import ThreadPoolExecutor
G=lambda u: urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch'}),timeout=90).read()
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def one(n):
    f=json.loads(G('https://api.polyhaven.com/files/'+n)); low={k.lower():k for k in f}; o=[]
    for m,ks in dict(d=('diffuse','diff','col','col_01','col_1','coll1'),r=('rough',),h=('displacement','disp')).items():
        k=next((low[x] for x in ks if x in low),None)
        if k is None: continue
        p=f'{n}_{m}.jpg'
        if not os.path.exists(p): open(p,'wb').write(G(f[k]['1k']['jpg']['url']))
        o.append(m)
    return n,o
with ThreadPoolExecutor(4) as e:
    for r in e.map(one,sys.argv[1:]): print(*r)
