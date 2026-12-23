"""何も見えない方角を島だけで測る（tools/audit_world.py の seen_arcs と同じ条件。草は数えない）"""
from terr import *; import math,sys,zlib
K=json.load(open(ROOT+'/design/kit.json'))['modules']; sz={k:max(v['size'])/2 for k,v in K.items() if v.get('size')}; hh={k:v['size'][1] for k,v in K.items() if v.get('size')}
E=json.load(open(ROOT+'/game/assets/env.json')); eb=open(ROOT+'/game/assets/env.bin','rb').read()
for k,e in E.items(): q=np.frombuffer(eb,'<f4',e['v']*3,e['o']).reshape(-1,3); d=q.max(0)-q.min(0); sz.setdefault(k,float(max(d))/2); hh.setdefault(k,float(d[1]))
R=json.load(open(ROOT+'/design/regions/shima.json')); O=[]
SW={'rock1':('boulder_a',.8),'rock2':('boulder_c',1.05),'rock3':('greyrock_1',.75),'tree':('tree_a',.95),'stack':('stack_a',.8)}
for q in R['scatter']:
    m,s=SW.get(q[0],(q[0],1)); O.append((q[1],q[2],float(h(q[1],q[2]))-q[5],sz.get(m,1)*q[4]*s,hh.get(m,1)*q[4]*s))
for s in R['sites']:
    y0=float(h(s['x'],s['z']))
    for b in s['build']:
        x,z=s['x']+b['x'],s['z']+b['z']; m=b['m']; O.append((x,z,y0+b['y'] if 'y' in b else float(h(x,z)),sz[m]*b.get('s',1),hh[m]*b.get('s',1)))
O=np.array(O)
ix=json.load(open(ROOT+'/game/assets/world/index.json')); B=zlib.decompress(open(ROOT+'/game/assets/world/inst.bin','rb').read(),-15); off=np.frombuffer(B,'<u4',401); rec=np.frombuffer(B,np.dtype([('p','<u2',4),('q','<i2',4),('k','<u2'),('f','u1',2)]),int(off[400]),1604); tl=np.repeat(np.arange(400),np.diff(off)); c=rec['p'][:,3]/8192.; kn=ix['kinds']
F=np.c_[rec['p'][:,0]/65535*256+(tl%20)*256-2560,rec['p'][:,1]/65535*256+(tl//20)*256-2560,rec['p'][:,2]/65535*ix['yr']+ix['yb'],np.array([sz.get(k,1.) for k in kn])[rec['k']]*c,np.array([hh.get(k,1.) for k in kn])[rec['k']]*c]
r_=np.hypot(F[:,0]-CX,F[:,1]-CZ); O=np.r_[O,F[(r_>262)&(r_<1150)]]; O=O[O[:,2]+O[:,4]>-1]
g=np.arange(-248,250,16.); X,Y=np.meshgrid(CX+g+2,CZ+g+4); H=h(X,Y); ok=(np.hypot(X-CX,Y-CZ)<250)&((np.hypot(X-CX,Y-CZ-20)<212)|(H>9))&(H>-.9)&(slope(X,Y)<1.25); X,Y,H=X[ok],Y[ok],H[ok]+1.6
def gaps(O):
    out=[]
    for x,y,e in zip(X,Y,H):
        d=np.maximum(np.hypot(O[:,0]-x,O[:,1]-y),.5); k=d<=np.minimum(O[:,3]*57,900); o,D=O[k],d[k]; far=D>60; v=np.ones(len(D),bool)
        if far.any():
            t=np.linspace(.02,.98,56)[:,None]; p=o[far]; Gx=x+(p[:,0]-x)*t; Gz=y+(p[:,1]-y)*t; ry=e+(p[:,2]+p[:,4]*.8-e)*t; v[far]=~((h(Gx,Gz)>ry+.3)&(D[far]*t>8)&(D[far]*(1-t)>12)).any(0)
        o,D=o[v],D[v]; az=np.degrees(np.arctan2(o[:,0]-x,o[:,1]-y))%360; w=np.degrees(np.arctan(o[:,3]/D)); hit=np.zeros(72,bool)
        for a,b in zip(np.floor((az-w)/5).astype(int),np.floor((az+w)/5).astype(int)): hit[np.arange(a,b+1)%72]=True
        s=''.join('1' if t else '0' for t in hit); m=max(len(t) for t in (s+s).split('1'))*5; mid=0
        if m>=25: i=(s+s).index('0'*(m//5)); mid=(i*5+m/2)%360
        out.append((m,x-CX,y-CZ,mid))
    return out
if __name__=='__main__':
    G=gaps(O); print('地点',len(G),'30度以上',sum(q[0]>=30 for q in G)); 
    for q in sorted(G,reverse=True)[:40]: print('%d度 L(%d,%d) 向き%d'%q)
