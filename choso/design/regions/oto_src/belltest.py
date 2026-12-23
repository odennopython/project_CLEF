import json,math,numpy as np,glob
from terr import *
J=json.load(open(R+'design/regions/oto.json')); t=T()
for p in J['paths']: t.carve(p['p'],p['w'],p['slope'])
for s in J['sites']:
    for q in s.get('ground',[]): t.pad(s['x']+q['x'],s['z']+q['z'],q['r'],q['y'],q['e'],q.get('rect'),q.get('a',0.))
H=lambda x,z:float(t.at(np.array([float(x)]),np.array([float(z)]))[0]); K={'legacy','boss','dungeon','field','bell'}
def fan(s0,x,z):
    y=H(x,z)+1.6; o=[]
    for s in J['sites']:
        lm=s['landmark']; d=math.hypot(s['x']-x,s['z']-z); rng=lm['from'] if lm else 400
        if s['kind'] not in K or not s['r']+15<d<=rng: continue
        ty=H(s['x'],s['z'])+(lm['h'] if lm else 6); k=np.linspace(.02,.98,56); r=y+(ty-y)*k
        if not ((t.at(x+(s['x']-x)*k,z+(s['z']-z)*k)>r+.3)&(d*k>8)&(d*(1-k)>12)).any(): o.append((s['id'],math.atan2(s['x']-x,s['z']-z)))
    return o,any(abs(math.remainder(a[1]-b[1],2*math.pi))>=math.pi/3 for a in o for b in o)
if __name__=='__main__':
    for k in('oto_n_cistern','oto_n_court','oto_n_quarry','oto_r_e6'):
        s=next(s for s in J['sites'] if s['id']==k); print(k,s['bell'],[x[0] for x in fan(s,s['x']+s['bell']['x'],s['z']+s['bell']['z'])[0]])
        for r in((26,30,34) if 'e6' not in k else (4,9,14)):
            for a in range(0,360,20):
                x,z=r*math.sin(math.radians(a)),r*math.cos(math.radians(a)); f,w=fan(s,s['x']+x,s['z']+z)
                if w or(len(f) and r==30): print('  ',r,a,(round(x),round(z)),w,[q[0][4:] for q in f])
