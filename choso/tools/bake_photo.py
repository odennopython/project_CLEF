"""Poly Haven（CC0）の実写素材を、この世界の色に揃えて書き出す。bake_tex.py の後に実行する。"""
import json, os, io, sys, urllib.request
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../game/assets/tex'); CA=os.environ.get('CHOSO_PHOTO','/tmp/choso_photo'); os.makedirs(CA,exist_ok=True)
def G(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch'}),timeout=60).read()
def load(n):
    f=json.loads(G('https://api.polyhaven.com/files/'+n)); low={k.lower():k for k in f}; r={}
    for m,ks in dict(d=('diffuse','diff','col','col_01','col_1','coll1'),n=('nor_gl',),r=('rough',),a=('ao',)).items():
        k=next((low[x] for x in ks if x in low),None)
        if k is None: continue
        p=f'{CA}/{n}_{m}.jpg'
        if not os.path.exists(p): open(p,'wb').write(G(f[k]['1k']['jpg']['url']))
        r[m]=np.asarray(Image.open(p).convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(np.float32)/255
    return r
def out(n,c,nx,ny,ro):
    Image.fromarray((np.clip(c,0,1)**(1/2.2)*255+.5).astype(np.uint8)).save(f'{OUT}/{n}_c.webp',quality=84,method=6); Image.fromarray((np.clip(np.stack([nx,ny,ro],-1),0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/{n}_n.webp',quality=84,method=6)
def grade(o,src,mean,sat,tint=(1,1,1),con=1.):
    m=load(src); c=m['d']**2.2; 
    if 'a' in m: c=c*(m['a'][...,:1]**.8)
    l=c@np.array([.3,.6,.1]); c=l[...,None]+(c-l[...,None])*sat; c=c*np.array(tint); av=c.mean(); c=av*(np.maximum(c,1e-5)/av)**con; c*=mean/c.mean(); out(o,c,m['n'][...,0],m['n'][...,1],m['r'][...,0]); return o,src
def masonry():
    m=load('rock_boulder_dry'); b=np.asarray(Image.open(f'{OUT}/masonry_c.webp').convert('RGB')).astype(np.float32)/255; n=np.asarray(Image.open(f'{OUT}/masonry_n.webp').convert('RGB')).astype(np.float32)/255
    c=b**2.2; q=m['d']**2.2; l=q@np.array([.3,.6,.1]); q=l[...,None]+(q-l[...,None])*.6; q/=q.mean((0,1)); out('masonry',c*np.clip(q,.15,2.4)**.85,n[...,0]+(m['n'][...,0]-.5)*.8,n[...,1]+(m['n'][...,1]-.5)*.8,.5*n[...,2]+.5*m['r'][...,0]); return 'masonry','rock_boulder_dry'
J=[('mud','brown_mud_03',.105,.8,(1.03,1,.94),1.),('turf','grass_path_3',.072,.95,(1,1.02,.86),1.1),('rock','rock_face_03',.135,.38,(.98,1,1.02),1.15),('cobble','cobblestone_floor_04',.125,.55,(1,1,.97),1.05),('bark','bark_willow',.07,.6,(1,1,1),1.),('iron','rusty_metal_04',.085,.75,(1,1,1),1.)]
with ThreadPoolExecutor(6) as ex:
    for r in [ex.submit(grade,*j) for j in J]+[ex.submit(masonry)]: print(*r.result())
