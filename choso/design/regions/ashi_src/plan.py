"""大きい主の間の下見図：部品の当たり・敵・道・水位"""
import json,sys,math,numpy as np
from PIL import Image,ImageDraw
sys.path.insert(0,'../outer'); import lib
from post import rad,KIT
d=json.load(open('ashi.json')); h=np.load('h2.npy'); prof=json.load(open('prof.json')); BO={s['id'][5:]:s for s in d['sites']}
n=sys.argv[1:] or [k for k,s in BO.items() if s['kind']=='boss']; T=[]
for k in n:
    s=BO[k]; R=40; px=400; f=px/(2*R); c=(np.arange(px)+.5)/f-R; X,Z=np.meshgrid(c+s['x'],c+s['z']); from scipy.ndimage import map_coordinates; g=map_coordinates(h,[(Z+2560)/2,(X+2560)/2],order=1); im=np.zeros((px,px,3))
    im[:]=(150,140,110); im[g<2.75]=(110,150,160); im[g<1.45]=(50,90,130); im[g>5]=(170,160,120); gz,gx=np.gradient(g); im*=np.clip(1-gx*6+gz*4,.5,1.4)[...,None]; I=Image.fromarray(np.clip(im,0,255).astype('u1')); q=ImageDraw.Draw(I); U=lambda x,z:((x+R)*f,(z+R)*f)
    for v in prof.values(): q.line([U(p[0]-s['x'],p[1]-s['z']) for p in v],fill=(200,120,60),width=int(2.4*f))
    a=s.get('arena'); 
    if a: q.rectangle([*U(a['x']-a['w'],a['z']-a['l']),*U(a['x']+a['w'],a['z']+a['l'])],outline=(255,255,0))
    for b in s['build']:
        sz=KIT.get(b['m'],{}).get('size') or [2*rad(b)]*3; w,l=[min(v,14)/2*b.get('s',1) for v in(sz[0],sz[2])]; A=b.get('a',0); P=[lib.rot(i*w,j*l,A) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]; q.polygon([U(b['x']+p[0],b['z']+p[1]) for p in P],fill=(50,40,50) if b['m'] not in('mangrove','willow','pine_dead') else (60,90,50),outline=(0,0,0))
    for e in s['foes']: u,v=U(e['x'],e['z']); r=7 if e['k'].startswith('boss') else 4; q.ellipse([u-r,v-r,u+r,v+r],fill=(230,40,40))
    for e in s['items']: u,v=U(e['x'],e['z']); q.rectangle([u-3,v-3,u+3,v+3],fill=(255,230,0))
    q.text((4,4),k,fill=(255,255,255),font_size=18); T.append(I)
W=5; O=Image.new('RGB',(W*404,math.ceil(len(T)/W)*404))
for i,t in enumerate(T): O.paste(t,((i%W)*404,(i//W)*404))
O.save('bossplans.png')
