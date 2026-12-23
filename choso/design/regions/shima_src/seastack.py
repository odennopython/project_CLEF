"""沖の岩を、何も見えない方角が無くなるまで一つずつ選ぶ → stacks.json"""
import gap, math, json, numpy as np
from terr import *
O=gap.O; rng=np.random.default_rng(11); cand=[]
for a in range(0,360,4):
    for r in (225,255,290,325):
        r2=r+rng.uniform(-12,12); a2=math.radians(a+rng.uniform(-2,2)); x,z=math.sin(a2)*r2,20+math.cos(a2)*r2; y=float(h(CX+x,CZ+z))
        if -6.5<y<-1.2: cand.append((x,z,y))
out=[tuple(p) for p in json.load(open('stacks.json'))]
for x,z,a,k in out: O=np.vstack([O,[CX+x,CZ+z,float(h(CX+x,CZ+z))-k,7.5*a,18.7*a]])
score=lambda G: sum(max(0,q[0]-25)**1.3 for q in G)
best=score(gap.gaps(O)); print(len(cand),best)
while best>0 and len(out)<22:
    b=None; rng.shuffle(cand)
    for x,z,y in cand[:45]:
        if any(math.hypot(x-p[0],z-p[1])<38 for p in out): continue
        s=round(float(.62+.5*abs(math.sin(x*.7+z))),2); sink=round(18.7*s-9-3.5*abs(math.sin(z))+y-0,2); sink=max(.8,sink) ; o=np.array([CX+x,CZ+z,y-sink,7.5*s,18.7*s]); v=score(gap.gaps(np.vstack([O,o])))
        if b is None or v<b[0]: b=(v,x,z,s,sink,o)
    if not b or b[0]>=best: break
    best=b[0]; out.append((b[1],b[2],b[3],b[4])); O=np.vstack([O,b[5]]); json.dump([[round(float(v),2) for v in p] for p in out],open('stacks.json','w')); print(len(out),round(best),[round(v,1) for v in b[1:5]])
G=gap.gaps(O); print('残り30度以上',sum(q[0]>=30 for q in G),sorted(G,reverse=True)[:8])
json.dump([[round(float(v),2) for v in p] for p in out],open('stacks.json','w'))
