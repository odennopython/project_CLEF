import json,math,collections,numpy as np
from sim import *
import c
KIT=json.load(open(c.ROOT+'/design/kit.json'))['modules']
ENVC=dict(wall=[dict(w=3.05,l=.65,h=5,b=-3)],wallb=[dict(w=3.05,l=.65,h=4,b=-3)],house=[dict(x=-3.15,w=.3,l=2.7,h=5),dict(x=3.15,w=.3,l=2.7,h=5),dict(z=-2.6,w=3.2,l=.3,h=5)],gate=[dict(x=-4.9,r=2,h=11),dict(x=4.9,r=2,h=11)],arch=[dict(x=-2,r=.6,h=6),dict(x=2,r=.6,h=6)],archb=[dict(x=-2,r=.6,h=6)],shrine=[dict(r=1.2,h=3)],stub=[dict(w=1.2,l=.8,h=2)],grave=[dict(w=.5,l=.4,h=1.2)],wreck=[dict(w=2.5,l=5,h=4)],hulk=[dict(w=1.9,l=6,h=2)],tree=[dict(r=.4,h=5)])
def cols(s,sim):
    o=[]; cy=sim.H(s['x'],s['z'])
    for b in s['build']:
        m=b['m']; k=KIT.get(m); L=(k.get('col') if k else ENVC.get(m)) or ([dict(r=max(k['size'][0],k['size'][2])*.42,h=k['size'][1])] if k and k['size'][1]>.6 else [])
        x,z=s['x']+b['x'],s['z']+b['z']; sc=b.get('s',1); a=b['a']; y=(cy+b['y'] if 'y' in b else sim.H(x,z))-b.get('sink',0); ca,sa=math.cos(a),math.sin(a)
        for q in L:
            dx,dz=q.get('x',0)*sc,q.get('z',0)*sc; o.append((x+dx*ca+dz*sa,z-dx*sa+dz*ca,a+q.get('a',0),q.get('r',0)*sc,q.get('w',0)*sc,q.get('l',0)*sc,y+q.get('h',3)*sc,y+q.get('b',-3)*sc,b.get('tide'),m))
    return o
def hit(C,x,z,y,pad,t=None):
    for q in C:
        if q[8] and t and q[8]!=t: continue
        if q[6]<y+.55 or q[7]>y+1.6: continue
        dx,dz=x-q[0],z-q[1]
        if q[3]:
            if math.hypot(dx,dz)<q[3]+pad: return q
        else:
            ca,sa=math.cos(q[2]),math.sin(q[2]); u=dx*ca-dz*sa; v=dx*sa+dz*ca
            if abs(u)<q[4]+pad and abs(v)<q[5]+pad: return q
    return None
def slope(sim,x,z): a=sim.at([[x-1.5,z],[x+1.5,z],[x,z-1.5],[x,z+1.5]]); return math.hypot(a[1]-a[0],a[3]-a[2])/3
def shift(R):
    # 道の真上にある小さな拠点は、道から12mの、よりなだらかな側へ寄せる
    from scipy.spatial import cKDTree
    sim=Sim(); [sim.carve(p['id'],p['p'],p['w'],p['slope']) for p in R['paths']]; RB=json.load(open(c.ROOT+'/build/roads.json'))['roads']; PR=np.vstack([p[:,:2] for p in sim.prof.values()]+[np.array(RB[r])[:,:2] for r in('r2','r5','r7')]); T=cKDTree(PR)
    for s in R['sites']:
        i=s['id'][5:]
        if s['kind'] in('legacy','dungeon','boss') or i in('kuchi',): continue
        need=9 if s.get('bell') else 12; d,_=T.query([s['x'],s['z']])
        if d>=need or i in('bell_koshi','bell_niage'): continue
        best=None
        for a in np.linspace(0,6.283,24,endpoint=False):
            for r in(4,7,10,13,16):
                x,z=s['x']+r*math.cos(a),s['z']+r*math.sin(a); e=T.query([x,z])[0]
                if e<need or sim.H(x,z)<sim.H(s['x'],s['z'])-4: continue
                q=slope(sim,x,z)*14+r; best=min(best or (9e9,),(q,x,z))
        if best: s['x'],s['z']=round(best[1],1),round(best[2],1)
def run(R,write=True):
    sim=Sim(); sim.region(R); sim.save('k.npz'); S=R['sites']; log=[]; C={}
    for s in S:
        C[s['id']]=cols(s,sim); cy=sim.H(s['x'],s['z'])
    BELL=[(s['x']+s['bell']['x'],s['z']+s['bell']['z'],s['id']) for s in S if s.get('bell')]
    from scipy.spatial import cKDTree
    RB=json.load(open(c.ROOT+'/build/roads.json'))['roads']; PL=[(p[:,:2],1.3+0*p[:,0]+0) for p in sim.prof.values()]+[(np.array(RB[r])[:,:2],2.2) for r in('r2','r5','r7')]
    PTS=np.vstack([p for p,_ in PL]); LIM=np.concatenate([np.full(len(p),float(np.max(l))) for p,l in PL]); TT=cKDTree(PTS)
    for s in S:
        if s['kind'] in('legacy','dungeon'): continue
        for n,b in enumerate(s['build']):
            for it in range(12):
                one=dict(s,build=[b]); bad=None
                for q in cols(one,sim):
                    r=q[3] or max(q[4],q[5]); y=sim.H(q[0],q[1])
                    if q[6]<y+.55 or q[7]>y+1.6: continue
                    d,i=TT.query([q[0],q[1]])
                    if d<r+LIM[i]: bad=(PTS[i],r+LIM[i]-d,q); break
                if not bad: break
                p,m,q=bad; vx,vz=s['x']+b['x']-p[0],s['z']+b['z']-p[1]; L=math.hypot(vx,vz) or 1; b['x']=round(b['x']+vx/L*(m+.3),2); b['z']=round(b['z']+vz/L*(m+.3),2)
        C[s['id']]=cols(s,sim)
    allc={s['id']:C[s['id']]+[q for t in S if t is not s and math.hypot(t['x']-s['x'],t['z']-s['z'])<s['r']+t['r']+10 for q in C[t['id']]] for s in S}
    spiral=[(r*math.cos(a),r*math.sin(a)) for r in np.arange(0,11,.75) for a in np.linspace(0,6.283,max(1,int(r*5)),endpoint=False)]
    for s in S:
        placed=[]
        for kind,L in (('foe',s['foes']),('item',s['items'])):
            for f in L:
                if f.get('y') is not None: continue
                t={'low':-.55,'high':2.75}.get(f.get('tide')); boss=str(f.get('k','')).startswith('boss'); ok=None; t=-.55 if boss else t
                big={'giant':1.6,'bellowsman':1.4,'ironbull':1.3,'kilnwalker':1.6}.get(f.get('k'),.7) if kind=='foe' else .5
                if boss: big=1.5
                y0=sim.H(s['x']+f['x'],s['z']+f['z'])
                for dx,dz in spiral:
                    x,z=s['x']+f['x']+dx,s['z']+f['z']+dz; y=sim.H(x,z)
                    if abs(y-y0)>2.5 or slope(sim,x,z)>.8: continue
                    dep=(t if t is not None else (-.55 if kind=='item' else 2.75))-y
                    if dep>(.6 if kind=='foe' else .4) : continue
                    if hit(allc[s['id']],x,z,y,big,f.get('tide')): continue
                    if kind=='foe' and not boss:
                        if any(math.hypot(x-b[0],z-b[1])<15.4 for b in BELL): continue
                        if any(math.hypot(x-p[0],z-p[1])<1.8 and (p[2] is None or f.get('tide') is None or p[2]==f.get('tide')) for p in placed): continue
                    ok=(dx,dz); break
                if ok is None: log.append((s['id'],kind,f.get('k') or f['name'],'置けない',round(y0,1),f.get('tide')))
                else:
                    if ok!=(0,0) and math.hypot(*ok)>.1: f['x']=round(f['x']+ok[0],2); f['z']=round(f['z']+ok[1],2); (math.hypot(*ok)>5) and log.append((s['id'],kind,f.get('k') or f['name'],'大きく動いた',round(math.hypot(*ok),1)))
                if kind=='foe': placed.append((s['x']+f['x'],s['z']+f['z'],f.get('tide')))
    # 群れ（7m でつながる数）
    F=[(s['x']+f['x'],s['z']+f['z'],f.get('tide'),s['id'],f['k']) for s in S for f in s['foes'] if not f['k'].startswith('boss')]
    for t in('low','high'):
        A=[f for f in F if f[2] in(None,t)]; p=np.array([[f[0],f[1]] for f in A]); D=np.hypot(p[:,None,0]-p[None,:,0],p[:,None,1]-p[None,:,1])<7; seen=set()
        for i in range(len(A)):
            if i in seen: continue
            q=[i]; comp={i}
            while q:
                for j in np.where(D[q.pop()])[0]:
                    if j not in comp: comp.add(j); q.append(j)
            seen|=comp
            if len(comp)>3: log.append((A[i][3],'群れ',t,[(A[j][3],A[j][4]) for j in comp]))
    # 鐘と主
    B=[(s,f) for s in S for f in s['foes'] if f['k'].startswith('boss')]
    for s,f in B:
        x,z=s['x']+f['x'],s['z']+f['z']; a=s['arena']; d=min((math.hypot(x-b[0],z-b[1])-min(a['w'],a['l']),b[2]) for b in BELL)
        if d[0]>58: log.append((s['id'],f['k'],'鐘が遠い',round(d[0]),d[1]))
    for x,z,i in BELL:
        if sim.H(x,z)<3.4: log.append((i,'低い鐘',round(sim.H(x,z),2)))
    # 道と重なる部品
    from scipy.spatial import cKDTree
    PR=np.vstack([p for p in sim.prof.values()]); T=cKDTree(PR[:,:2])
    import json as J; RB=J.load(open(c.ROOT+'/build/roads.json'))['roads']; main=np.vstack([np.array(RB[r]) for r in('r2','r5','r7')]); TM=cKDTree(main[:,:2])
    for s in S:
        n=0
        for q in C[s['id']]:
            r=q[3] or min(q[4],q[5])
            for tr_,lim in((T,1.3),(TM,2.0)):
                d,_=tr_.query([q[0],q[1]])
                y=sim.H(q[0],q[1])
                if d<r+lim and q[6]>y+.55 and q[7]<y+1.6: n+=1; w=q[9]
        if n: log.append((s['id'],'道に掛かる部品',n,w))
    for l in log: print(*l)
    if callable(write): write(R,sim)
    if write:
        import os
        for s in S:
            s['ground_y']=round(sim.H(s['x'],s['z']),2)
        J.dump(R,open(c.ROOT+'/design/regions/kuro.json','w'),ensure_ascii=False,separators=(',',':'))
    return sim
