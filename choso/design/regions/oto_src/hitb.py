"""区画の中の部品の、めり込み・浮き・段差を調べる"""
import json,math,sys,numpy as np
from terr import *; from kit import MOD
J=json.load(open('b.json')); t=T(); t.h=np.load('t_b.npy'); hh=lambda x,z:float(t.at(np.array([float(x)]),np.array([float(z)]))[0]); B=(-210,520,90,820)
P=[]
for s in J['sites']:
    y0=hh(s['x'],s['z'])
    for b in s['build']:
        x,z=s['x']+b['x'],s['z']+b['z']
        if not(B[0]<=x<=B[2] and B[1]<=z<=B[3]): continue
        y=y0+b['y'] if 'y' in b else hh(x,z)-b.get('sink',0); k=b.get('s',1); a=b.get('a',0); C=[]
        for c in MOD.get(b['m'],(0,[]))[1]:
            X=x+(c['x']*math.cos(a)+c['z']*math.sin(a))*k; Z=z+(-c['x']*math.sin(a)+c['z']*math.cos(a))*k
            C.append((X,Z,c.get('r',0)*k,c.get('w',0)*k,c.get('l',0)*k,a,y+max(c.get('b',-3),-3)*k,y+c.get('h',9)*k))
        P.append(dict(s=s['id'],v=b.get('v'),m=b['m'],x=x,z=z,y=y,k=k,C=C,lie='rx' in b,hy='y' in b))
big=('cityhouse','house','citywall','citygate','wall','stairs','butt_tower','bridge')
W=[(p,c) for p in P if p['m'].startswith(big) and p['k']>.5 for c in p['C']]
n=0
for p in P:
    if p['m'].startswith(big) and p['k']>.5: continue
    for q,c in W:
        X,Z=p['x']-c[0],p['z']-c[1]; lx=X*math.cos(c[5])-Z*math.sin(c[5]); lz=X*math.sin(c[5])+Z*math.cos(c[5]); rad=max([.15]+[max(d[2],min(d[3],d[4]))*.6 for d in p['C'][:3]])
        ins=(math.hypot(X,Z)<c[2]+rad) if c[2] else abs(lx)<c[3]+rad*.6 and abs(lz)<c[4]+rad*.6
        if ins and p['y']<c[7]-.3 and p['y']+.5>c[6]: n+=1; print('壁の中',p['v'],p['m'],round(p['x'],1),round(p['z'],1),'←',q['v'],q['m']); break
for p in P:
    g=hh(p['x'],p['z'])
    if p['hy'] and p['y']>g+.5 and p['v'] and p['m'] in('cityhouse_a','cityhouse_c','house','reedhut'): print('家が浮く',p['v'],p['m'],round(p['y']-g,1))
    if p['hy'] and p['y']<g-.6 and not p['lie'] and p['k']<1 and p['m'] not in('pier',): print('埋もれる',p['v'],p['m'],round(p['y']-g,1))
# 坂の上の大きな物
for p in P:
    r=max([0]+[max(c[2],c[3],c[4]) for c in p['C']])
    if r<1.2 or p['hy']: continue
    h=[hh(p['x']+r*math.cos(q),p['z']+r*math.sin(q)) for q in np.linspace(0,6.28,8)]
    if max(h)-min(h)>1.6: print('坂に掛かる',p['v'],p['m'],round(max(h)-min(h),1),(round(p['x']),round(p['z'])))
print(n)
