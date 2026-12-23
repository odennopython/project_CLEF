import json,math,sys,numpy as np
from terr import *
from kit import MOD
from PIL import Image,ImageDraw
F=sys.argv[1]; bx=[float(v) for v in sys.argv[2].split(',')]; out=sys.argv[3]; sc=float(sys.argv[4]) if len(sys.argv)>4 else 5
J=json.load(open(F)); t=T(); t.h=np.load('t_final.npy'); X=np.arange(bx[0],bx[2],1/sc); Z=np.arange(bx[1],bx[3],1/sc); XX,ZZ=np.meshgrid(X,Z)
h=t.at(XX.ravel(),ZZ.ravel()).reshape(XX.shape); gz,gx=np.gradient(h,1/sc); g=np.hypot(gx,gz); sh=np.clip(.55+.5*(gx*.7+gz*.5),.15,1)
im=np.stack([sh*190,sh*190,sh*180],-1); im[g>.9]=im[g>.9]*[1,.5,.45]; c=(np.floor(h)!=np.floor(np.roll(h,1,0)))|(np.floor(h)!=np.floor(np.roll(h,1,1))); im[c]*=.8
I=Image.fromarray(im.clip(0,255).astype('u1')); D=ImageDraw.Draw(I); P=lambda x,z:((x-bx[0])*sc,(z-bx[1])*sc)
for p in J['paths']: D.line([P(*q) for q in wob(p['p'])],fill=(215,185,120),width=int(p['w']*sc*.8))
def fam(m): 
    import re; return m
for s in J['sites']:
    for b in s['build']:
        x,z=s['x']+b['x'],s['z']+b['z']
        if not(bx[0]-9<x<bx[2]+9 and bx[1]-9<z<bx[3]+9): continue
        m=b['m']; k=b.get('s',1); cc=MOD.get(m,(0,[]))[1]; w=max([abs(c['x'])+c.get('r',c.get('w',0)) for c in cc] or [.5])*k; l=max([abs(c['z'])+c.get('r',c.get('l',0)) for c in cc] or [.5])*k
        a=b.get('a',0); q=[P(x+u*math.cos(a)+v*math.sin(a),z-u*math.sin(a)+v*math.cos(a)) for u,v in((-w,-l),(w,-l),(w,l),(-w,l))]
        D.polygon(q,outline=(20,20,90) if not b.get('v') else (0,90,0),fill=(235,225,205) if 'house' in m else (240,140,60) if 'city' in m else (240,240,90) if m in('stairs','bridge') else None)
        f=P(x+math.sin(a)*l*.9,z+math.cos(a)*l*.9)
        if 'house' in m: D.ellipse([f[0]-3,f[1]-3,f[0]+3,f[1]+3],fill=(200,0,0))
        if len(sys.argv)>5: D.text(P(x,z),m[:6],fill=(0,0,120))
    for v in s.get('vignettes',[]):
        x,z=P(s['x']+v['x'],s['z']+v['z']); r=v['r']*sc; D.ellipse([x-r,z-r,x+r,z+r],outline=(0,130,0)); D.text((x-8,z-4),v['id'][-8:],fill=(0,80,0))
    for f in s['foes']: x,z=P(s['x']+f['x'],s['z']+f['z']); D.ellipse([x-4,z-4,x+4,z+4],fill=(230,40,40) if f.get('tide')!='high' else (60,90,255))
    for f in s['items']: x,z=P(s['x']+f['x'],s['z']+f['z']); D.rectangle([x-3,z-3,x+3,z+3],fill=(255,0,255))
for x in range(int(math.ceil(bx[0]/20)*20),int(bx[2])+1,20):
    D.line([P(x,bx[1]),P(x,bx[3])],fill=(90,90,90)); D.text((P(x,bx[1])[0]+2,1),str(x),fill=(255,255,0))
for z in range(int(math.ceil(bx[1]/20)*20),int(bx[3])+1,20):
    D.line([P(bx[0],z),P(bx[2],z)],fill=(90,90,90)); D.text((1,P(bx[0],z)[1]+1),str(z),fill=(255,255,0))
    for x in range(int(math.ceil(bx[0]/20)*20),int(bx[2])+1,20): D.text((P(x,z)[0]+2,P(x,z)[1]+2),'%.0f'%t.at(np.array([float(x)]),np.array([float(z)]))[0],fill=(255,255,255))
I.save(out)
