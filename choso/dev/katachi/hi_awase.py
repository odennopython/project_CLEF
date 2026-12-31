# 敵の立つ所・巡る道と、焚き火の重なりを数える（全土地）。先に hi_dasu.js の返り値を json で渡す：python3 hi_awase.py out.json
import json,sys,glob,math
F=[]
for p in glob.glob('../design/regions/*.json'):
    d=json.load(open(p))
    if isinstance(d,dict):
        for s in d.get('sites',[]):
            for b in s.get('build') or []:
                if b['m'] in('campfire','hearth_pot'): F.append((s['x']+b['x'],s['z']+b['z'],s['id'],b['m']))
G={}
for f in F: G.setdefault((int(f[0]//10),int(f[1]//10)),[]).append(f)
def near(x,z,r):
    i,j=int(x//10),int(z//10)
    return [f for a in(-1,0,1) for b in(-1,0,1) for f in G.get((i+a,j+b),[]) if math.hypot(f[0]-x,f[1]-z)<r]
def seg(p,q,f):
    dx,dz=q[0]-p[0],q[1]-p[1];l=dx*dx+dz*dz or 1;t=max(0,min(1,((f[0]-p[0])*dx+(f[1]-p[1])*dz)/l));return math.hypot(p[0]+dx*t-f[0],p[1]+dz*t-f[1])
D=json.load(open(sys.argv[1]))['f'];tatsu=[];michi=[];soba=[]
for k,kd,x,z,j,po,at,P in D:
    X,Z=at or (x,z)
    n=near(X,Z,.75)
    if n: tatsu.append((k,kd,j or po,round(X,1),round(Z,1),n[0][2]))
    for a,b in zip(P,P[1:]):
        m=[f for f in F if abs(f[0]-a[0])<80 and seg(a,b,f)<.75]
        if m: michi.append((k,kd,m[0][2]));break
    if not P and j in('','watch') and near(X,Z,3.6): soba.append(k)
print('火',len(F),'敵',len(D));print('火の中に立つ',len(tatsu));[print(' ',t) for t in tatsu];print('巡る道が火を通る',len(michi));[print(' ',t) for t in michi[:60]];print('見張りの歩き（半径 3.2m）が火に掛かり得る',len(soba))
