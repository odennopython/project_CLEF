"""人の居場所・道具・戸の前・登りの棚が、組や部品の当たりに埋まっていないか（埋まる深さm）。 clash.py <根>"""
import json,sys,math
W=sys.argv[1]+'/'; K=json.load(open(W+'design/kit.json'))['modules']; V=next(s for s in json.load(open(W+'design/regions/shima.json'))['sites'] if s['id']=='shima_mura'); C=[]
for q in V['build']:
    m=K.get(q['m']); 
    if not m: continue
    c,s=math.cos(q.get('a',0)),math.sin(q.get('a',0)); S=q.get('s',1)
    for o in m.get('col',[]):
        x,z=o.get('x',0)*S,o.get('z',0)*S; C.append((q['m'],q.get('kumi',''),q['x']+x*c+z*s,q['z']-x*s+z*c,q.get('a',0)+o.get('a',0),o.get('r'),o.get('w',0)*S,o.get('l',0)*S,(q.get('y') if q.get('y') is not None else None),o.get('b',-3),o.get('h',9)))
def hit(x,z,r,y=None):
    out=[]
    for m,k,cx,cz,a,rr,w,l,qy,b,h in C:
        dx,dz=x-cx,z-cz; ca,sa=math.cos(a),math.sin(a); lx,lz=dx*ca-dz*sa,dx*sa+dz*ca
        d=math.hypot(dx,dz)-rr if rr else math.hypot(max(abs(lx)-w,0),max(abs(lz)-l,0))
        if d<r and (y is None or qy is None or qy+b<y+1.6 and qy+h>y+.3): out.append((m,k,round(r-d,2)))
    return out
from land import H,at,CX,CZ
g=lambda x,z:float(at(H,x+V['x']-CX,z+V['z']-CZ))-float(at(H,V['x']-CX,V['z']-CZ)); bad=0
for f in V['foes']:
    P=[('立つ所',f['x'],f['z'])]+[('道',p[0],p[1]) for p in f['job'].get('path',[])]
    for n,x,z in P:
        h=hit(x,z,.34,g(x,z)); h=[t for t in h if t[2]>.04]
        if h: bad+=1; print('埋まる',f['job'].get('k') or f['k'],n,(round(x+V['x']-CX,1),round(z+V['z']-CZ,1)),h[:3])
print('埋まる所',bad)
