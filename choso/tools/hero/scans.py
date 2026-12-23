"""Poly Haven（CC0）の写真素材を $CHOSO_HERO/scan へ取る。"""
import json,urllib.request,os
D=os.environ['CHOSO_HERO']+'/scan'; os.makedirs(D,exist_ok=True); os.chdir(D)
from concurrent.futures import ThreadPoolExecutor
G=lambda u: urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch'}),timeout=90).read()
N='rough_linen hessian_230 caban brown_leather fabric_leather_01 fabric_leather_02 leather_white rusty_metal_02 rusty_metal_03 rusty_metal_04 rusty_metal_05 metal_plate_02 rust_coarse_01 green_metal_rust coral_stone_wall quatrefoil_jacquard_fabric floral_jacquard coral_gravel bark_willow_02'.split()
def one(n):
    f=json.loads(G('https://api.polyhaven.com/files/'+n)); low={k.lower():k for k in f}; o=[]
    for m,ks in dict(d=('diffuse','diff','col','col_01','col_1','coll1'),n=('nor_gl',),r=('rough',),h=('displacement','disp'),a=('ao',),m=('metal',)).items():
        k=next((low[x] for x in ks if x in low),None)
        if k is None: continue
        p=f'{n}_{m}.jpg'
        if not os.path.exists(p): open(p,'wb').write(G(f[k]['2k']['jpg']['url']))
        o.append(m)
    return n,o
with ThreadPoolExecutor(4) as e:
    for r in e.map(one,N): print(*r)
