import terr,numpy as np,json,paths
terr.start(); out=[]
D=json.load(open('draft_orig.json'))
for r in D['paths']:
    p,y=terr.carve(r['p'],r.get('w',2.2),r.get('floor',False),r.get('slope',.22)); terr.prof[r['id']]=np.c_[p,y].round(1)[::4].tolist()+[np.r_[p[-1],y[-1]].round(1).tolist()]; e={k:r[k] for k in r if k!='want'}; out.append(e); print(r['id'],r['p'][0],r['p'][-1],r.get('floor'))
def near(p):
    b=None
    for k,v in terr.prof.items():
        a=np.array(v)[:,:2]; a=np.vstack([a[:-1]+(a[1:]-a[:-1])*t for t in (0,.25,.5,.75)]+[a[-1:]]); d=np.hypot(*(a-p).T); i=d.argmin()
        if b is None or d[i]<b[0]: b=(d[i],a[i],k)
    return b
for id_,w,f,sl,name,P in paths.PATHS:
    P=list(P)
    if P[0]=='*': q=near(P[1]); P[0]=tuple(q[1]) ; print(id_,'始',q[2],round(q[0]))
    if P[-1]=='*': q=near(P[-2]); P[-1]=tuple(q[1]); print(id_,'終',q[2],round(q[0]))
    P=[P[0]]+[p for a,p in zip(P,P[1:]) if np.hypot(p[0]-a[0],p[1]-a[1])>6]
    P=[[round(float(a),1),round(float(b),1)] for a,b in P]; p,y=terr.carve(P,w,bool(f),sl); terr.prof['ashi_'+id_]=np.c_[p,y].round(1)[::4].tolist()+[np.r_[p[-1],y[-1]].round(1).tolist()]
    e=dict(id='ashi_'+id_,w=w,slope=sl,p=P); 
    if f: e['floor']=True
    out.append(e)
json.dump(out,open('paths.json','w'))
np.save('h_paths.npy',terr.h)
for s_ in D['sites']:
    for q in s_.get('ground',[]): terr.pad(s_['x']+q.get('x',0),s_['z']+q.get('z',0),q.get('r',12),None if q.get('y') is None else (q['y'] if q.get('abs') else terr.hat(s_['x'],s_['z'])+q['y']),q.get('e'),q.get('rect'),q.get('a',0.))
np.save('h1.npy',terr.h); np.save('path1.npy',terr.path); json.dump(terr.prof,open('prof.json','w'))
print('長さ',{k['id']:int(sum(np.hypot(a[0]-b[0],a[1]-b[1]) for a,b in zip(k['p'],k['p'][1:]))) for k in out})
