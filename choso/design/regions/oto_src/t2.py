import time; from sim import *; from nav import *
t=T(); 
for q in scarps(T()): app(t,q)
for e in E:
    for q in pads_edge(e): app(t,q)
for r in sorted(ROOM.values(),key=lambda r:-r['y']): app(t,room_pad(r))
P=[]
for e in E:
    for f in e['fl']: X,Z,a=pos(e,f+4.5); P.append(dict(m='stairs',x=X,z=Z,a=a,Y=yy(e,f)))
    if bridge(e): X,Z,a=pos(e,bridge(e)); P.append(dict(m='bridge',x=X,z=Z,a=a,Y=yy(e,bridge(e))))
t0=time.time(); n=Nav(t,P); G=n.graph(np.full(n.g.shape,-.55)); print(time.time()-t0)
nd={i:n.node(r['x'],r['z'],r['y']) for i,r in ROOM.items()}
v=reach(G,nd['s0']); print('到達',[i for i in nd if not v[nd[i]]],time.time()-t0)
for e in E: # 各街路だけで確かめる
    if e.get('road'): continue
bad=[]
for e in E:
    if e.get('road'): continue
    A,B=nd[e['lo']],nd[e['hi']]
    s=np.arange(e['s0'],e['s1'],1.); 
    cur=e['prof'][0,1]; 
    for u in np.arange(e['s0'],e['s1'],.25):
        X,Z,_=pos(e,u); g=float(t.at(X,Z)[0]); d=[q for q in ((yq0+(yq1-yq0)*np.clip((((X-x_)*math.sin(a_)+(Z-z_)*math.cos(a_))+l_)/(2*l_),0,1)) for p in P if abs(p['x']-X)<14 and abs(p['z']-Z)<14 for x_,z_,a_,w_,l_,yq0,yq1 in plats(p) if abs((X-x_)*math.cos(a_)-(Z-z_)*math.sin(a_))<w_ and abs((X-x_)*math.sin(a_)+(Z-z_)*math.cos(a_))<l_) if q<cur+.9]
        y=max([g]+d); 
        if abs(y-cur)>.25*1.25+.02 and u>e['s0']+1: bad.append((e['a'],e['b'],round(u-e['s0'],1),round(y-cur,2)))
        cur=y
print(len(bad),bad[:60])
# 漏れ：二段目(T2)から階段なしで三段目へ
n0=Nav(t,[]); 
