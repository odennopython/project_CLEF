"""区画の文章（b*/ *.txt）を拠点へ組む。座標は世界座標、場面の中の部品は場面の中心から（m、向きは度）。
頭に + の付く部品は、まだ無い物（design/kit_requests/ashi.json）。造形班が kit.json に足した時から、書いてある場所に自動で出る。
~名 は、その部品ができたら代わりのこれを引っ込める印。
c=高さ は、傾けた物の中心の高さで置く（鈴のように原点が下に無い物）。"""
import json,math,re,glob,os,collections
import numpy as np,post
D2R=math.pi/180; R2=lambda v:round(float(v),2)
HERE=os.path.dirname(os.path.abspath(__file__))
SINK=('stub','pier','wallb','mangrove','willow','pine_dead','cairn','lantern_post','statue','coral_a','coral_b','rock3','grave','tree','house')
SK=dict(house=.35)
CY=dict(bell=2.25)
WANT=collections.defaultdict(list)
def rot(v,a,rx,rz):   # three.js の YXZ
    x,y,z=v; x,y=x*math.cos(rz)-y*math.sin(rz),x*math.sin(rz)+y*math.cos(rz); y,z=y*math.cos(rx)-z*math.sin(rx),y*math.sin(rx)+z*math.cos(rx); return x*math.cos(a)+z*math.sin(a),y,-x*math.sin(a)+z*math.cos(a)
def load(folder):
    S=[];s=None
    for fn in sorted(glob.glob(HERE+'/'+folder+'/*.txt')):
        for ln,l in enumerate(open(fn),1):
            l=l.rstrip('\n')
            if not l.strip(): continue
            if l.startswith('@'):
                a=[q.strip() for q in l[1:].split('|')]; x,z,r=map(float,a[3].split()); s=dict(id=a[0],name=a[1],kind=a[2],x=x,z=z,r=r,mod=a[4].split(),V=[],raw=collections.defaultdict(list)); S.append(s); continue
            if l.startswith('V '):
                a=[q.strip() for q in l[2:].split('|')]; h=a[0].split(); assert len(a)==4,(fn,ln); s['V'].append(dict(id=h[0],x=float(h[1]),z=float(h[2]),r=float(h[3]),who=a[1],what=a[2],line=a[3],parts='')); continue
            if l[0]==' ': s['V'][-1]['parts']+=l.strip()+';'; continue
            s['raw'][l[0]].append(l[2:])
    return S
OPEN=('root_arch','archb','tent','reedhut','house','roof_ruin','jetty','boardwalk','slab_a','bell','gantry','door','stairs')
def nudge(s,rad):   # 敵と拾う物が部品にめり込まないよう、いちばん近い空いた所へずらす（1.8m まで）
    C=[(b['x'],b['z'],rad(b)) for b in s['build'] if b['m'] not in OPEN and rad(b)>.32]
    for k,p in(('foes',.45),('items',.25)):
        for f in s[k]:
            best=None
            for d in np.arange(0,2.6,.2):
                for t in range(16 if d else 1):
                    x,z=f['x']+d*math.cos(t*math.pi/8),f['z']+d*math.sin(t*math.pi/8)
                    if all(math.hypot(x-a,z-b)>r*.85+p for a,b,r in C): best=(x,z); break
                if best: break
            if best: f['x'],f['z']=R2(best[0]),R2(best[1])
            else: print('ずらせない',s['id'],k,f.get('name') or f['k'])
def apply(folder,SITES,hget,pad,KIT,ENV,beats,light,seg=None):
    KNOWN=set(KIT)|set(ENV); B=load(folder); new=[]
    for q in B:   # 地面を先に
        old=next((s for s in SITES if s['id']==q['id']),None); q['old']=old; q['ground']=[]
        for g in (q['raw'].get('G') or [''])[0].split(';'):
            if not g.strip(): continue
            w=g.split(); gx,gz,r=map(float,w[:3]); y=float(w[3][2:]); d=dict(x=R2(gx-q['x']),z=R2(gz-q['z']),r=r,y=y,abs=True,e=float(w[4]))
            if 'rect' in w: i=w.index('rect'); d.update(rect=[float(w[i+1]),float(w[i+2])],a=float(w[i+3]))
            q['ground'].append(d)
            if not old: pad(gx,gz,r,y,d['e'],d.get('rect'),d.get('a',0.))
    for q in B:
        X,Z=q['x'],q['z']; raw=q['raw']; T=lambda k:(raw.get(k) or [''])[0]; gy=hget(X,Z); short=q['id'][5:]
        s=dict(id=q['id'],name=q['name'],kind=q['kind'],x=X,z=Z,r=q['r'],level=2,mod=q['mod'],hook=T('H'),idea=T('I'),patterns=['LP-'+p for p in T('P').split()],avoids=['AP-05','AP-17','AP-38'],tide=dict(low=T('L'),high=T('T')),landmark=(q['old'] or {}).get('landmark'),est_min=3,ground=q['ground'],vignettes=[],build=[],foes=[],items=[],gates=[],lights=[],mech=[])
        for v in q['V']:
            vid=short+'_'+v['id']; s['vignettes'].append(dict(id=vid,x=R2(v['x']-X),z=R2(v['z']-Z),r=v['r'],who=v['who'],what=v['what'],line=v['line']))
            for p in v['parts'].split(';'):
                w=p.split()
                if not w: continue
                if any(t[0]=='~' and t[1:] in KNOWN for t in w): continue
                w=[t for t in w if t[0]!='~']; m=w[0]; n=[float(t) for t in w[1:] if '=' not in t]; k={a:float(b) for a,b in (t.split('=') for t in w[1:] if '=' in t)}; wx,wz=v['x']+n[0],v['z']+n[1]
                if m[0]=='+':
                    m=m[1:]
                    if m not in KNOWN: WANT[m].append((vid,R2(wx),R2(wz))); continue
                assert m in KNOWN,(vid,m); a=(n[2] if len(n)>2 else 0)*D2R; sc=n[3] if len(n)>3 else 1; b=dict(m=m,a=round(a%(2*math.pi),3),v=vid)
                if sc!=1: b['s']=sc
                for t in('rx','rz'):
                    if t in k: b[t]=round(k[t]*D2R,3)
                g=hget(wx,wz)
                if 'c' in k: ox,oy,oz=rot((0,CY[m]*sc,0),a,b.get('rx',0),b.get('rz',0)); wx-=ox; wz-=oz; b['y']=R2(g+k['c']-oy-gy)
                elif 'y' in k: b['y']=R2(g+k['y']-gy)
                elif 'sink' in k: b['sink']=k['sink']
                elif m in SINK: b['sink']=SK.get(m,.2)
                b['x'],b['z']=R2(wx-X),R2(wz-Z); s['build'].append(b); q_=light(b); q_ and s['lights'].append(q_)
        for t in T('F').split(';'):
            if not t.strip(): continue
            nm=None
            if '!' in t: t,nm=t.split('!')
            w=t.split(); f=dict(k=w[0],x=R2(float(w[1])-X),z=R2(float(w[2])-Z),a=round(float(w[3])*D2R%(2*math.pi),2)); w=w[4:]
            if '-' in w: i=w.index('-'); f['pose']=w[i+1]; w=w[:i]
            for td in('low','high'):
                if td in w: f['tide']=td; w.remove(td)
            f['role']=' '.join(w); nm and f.update(named=nm.strip()); s['foes'].append(f)
        for t in T('X').split(';'):
            if not t.strip(): continue
            h,_,text=t.strip().partition('|'); h=h.split(' ',4); i=dict(x=R2(float(h[1])-X),z=R2(float(h[2])-Z),kind=h[0])
            if h[0]=='echo': i.update(id=f"{q['id']}_echo{sum(o['kind']=='echo' for o in s['items'])+1}",value=180,name='残響のかけら')
            else: i.update(id=f"{q['id']}_{h[3]}",name=h[4],text=text)
            s['items'].append(i)
        for n_,t in enumerate(raw.get('M',[]),1):
            w=t.split(); d=dict(id=f"{q['id']}_m{n_}",type=w[0],x=R2(float(w[1])-X),z=R2(float(w[2])-Z))
            if len(w)>3 and w[3]!='0' and '=' not in w[3]: d['r']=float(w[3])
            for t in w[4:]:
                if '=' in t: a,b=t.split('='); d[a]=b
                elif w[0]=='sound': d['mat']=t
            s['mech'].append(d)
        if T('N'): a=T('N').split('|'); s['npc']=dict(name=a[0],who=a[1],wants=a[2],returns=a[3])
        s['story']=T('S'); s['beats']=beats(T('1'),T('2')); s['ground_y']=R2(gy)
        if q['old']: SITES[SITES.index(q['old'])]=s
        else: SITES.append(s)
        nudge(s,post.rad); new.append(s)
    return new
