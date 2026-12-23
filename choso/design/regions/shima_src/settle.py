# 手で書いた置き方の仕上げ：物を足したり場面を作ったりはしない。①建物を斜面の平らな側へ寄せる ②道の上の物を道ばたへ ③食い込みを離す ④地面の傾きに寝かせ、根もとを埋める
_K=json.load(open(ROOT+'/design/kit.json'))['modules']; _E=json.load(open(ROOT+'/game/assets/env.json')); _eb=open(ROOT+'/game/assets/env.bin','rb').read(); SZ={}
for k,e in _E.items(): _q=np.frombuffer(_eb,'<f4',e['v']*3,e['o']).reshape(-1,3); SZ[k]=(_q.max(0)-_q.min(0)).tolist()
for k,v in _K.items(): SZ.setdefault(k,v.get('bbox') or v['size'])
HOUSE='house reedhut roof_ruin tent shrine cityhouse_c fountain'.split()
PASS='arch archb root_arch gate whale_rib boardwalk jetty bridge stairs ledge_stairs log_a log_b branch_1 branch_2 branch_3 bones slab_a cliff_a cliff_b lighthouse slag'.split()+HOUSE[:4]+['cityhouse_c']
BIG='tent roof_ruin reedhut house cityhouse_c lighthouse arch archb root_arch whale_rib wreck ship_broken cliff_a cliff_b hulk shrine gate wall wallb boardwalk jetty bridge stairs ledge_stairs butt_tower chimney gantry'.split()
LIE='log_a log_b branch_1 branch_2 branch_3 boat cart coffin slab_a barricade crates pew bones net_rack campfire stump_a stump_b column_fallen hulk roots_a boulder_d greyrock_1 greyrock_2 greyrock_3 greyrock_4 greyrock_5 greyrock_6 greyrock_7 shorerock_a boardwalk tent'.split()
FIX={'beach_teko','flat_nami','kojima_kai','okuriba_saka','ishihimi_kabe','kitase_se_b','kitahama_kita_d','village_ura','oki_n3','okimi_ura_oka','dan_koushi','cathedral_minami','cathedral_naka','cathedral_oku','beach_ishidan','west_bell_suiban','fune_kakoi'}
TOUCH={('cart','coffin')}
def grad(x,z,r=.8): return (L(x+r,z)-L(x-r,z))/(2*r),(L(x,z+r)-L(x,z-r))/(2*r)
def rng(x,z,a,w,l): c,s=math.cos(a),math.sin(a); H_=[L(x+u*c+t*s,z-u*s+t*c) for u in(-w,0,w) for t in(-l,0,l)]; return min(H_),max(H_)
_sg=[(a[0],a[1],b[0],b[1]) for p in PATHS for a,b in zip(p['p'],p['p'][1:])]
def near_path(x,z):
    best=(9e9,0,0)
    for a,b,c,d in _sg:
        t=max(0,min(1,((x-a)*(c-a)+(z-b)*(d-b))/max(1e-9,(c-a)**2+(d-b)**2))); px,pz=a+t*(c-a),b+t*(d-b); q=math.hypot(x-px,z-pz)
        if q<best[0]: n=((x-px)/q,(z-pz)/q) if q>.05 else ((d-b)/max(1e-6,math.hypot(c-a,d-b)),-(c-a)/max(1e-6,math.hypot(c-a,d-b))); best=(q,*n)
    return best
for s in SITES:
    for q in s['build']: q.setdefault('s',1); q.setdefault('a',0)
A_=[(s,q) for s in SITES for q in s['build'] if q['m'] in SZ and q.get('y') is None]
# ①
for s in SITES:
    for v in s['vignettes']:
        P_=[q for q in s['build'] if q['v']==v['id']]; h_=[q for q in P_ if q['m'] in HOUSE and q['s']*SZ[q['m']][0]>3.4]
        if not h_ or v['id'] in FIX: continue
        q=h_[0]; w,l=[SZ[q['m']][i]*q['s']*.4 for i in(0,2)]; lo,hi=rng(q['x'],q['z'],q['a'],w,l)
        if hi-lo<1.3: continue
        best=min(((lambda e:e[1]-e[0])(rng(q['x']+i*.5,q['z']+j*.5,q['a'],w,l))+.12*math.hypot(i,j)*.5+(3 if near_path(q['x']+i*.5,q['z']+j*.5)[0]<min(w,l)+.6 else 0),i*.5,j*.5) for i in range(-8,9) for j in range(-8,9))
        for k in P_: k['x']+=best[1]; k['z']+=best[2]
        for k in s['foes']+s['items']:
            if min((math.hypot(k['x']-w_['x'],k['z']-w_['z']),w_['id']) for w_ in s['vignettes'])[1]==v['id']: k['x']+=best[1]; k['z']+=best[2]
        v['x']+=best[1]; v['z']+=best[2]
def rect(q,f=.72): c,s=math.cos(q['a']),math.sin(q['a']); w,l=SZ[q['m']][0]*q['s']/2*f,SZ[q['m']][2]*q['s']/2*f; return [(q['x']+u*c+t*s,q['z']-u*s+t*c) for u,t in((-w,-l),(w,-l),(w,l),(-w,l))]
def hit(P,Q):
    for A in(P,Q):
        for i in range(4):
            nx,nz=A[i][1]-A[(i+1)%4][1],A[(i+1)%4][0]-A[i][0]; p=[x*nx+z*nz for x,z in P]; q=[x*nx+z*nz for x,z in Q]
            if max(p)<=min(q) or max(q)<=min(p): return False
    return True
TRUNK={'tree_a':.22,'tree_b':.2,'tree_c':.2,'tree':.2,'pine_dead':.2,'banner':.5,'net_rack':.8}
rad=lambda q: min(SZ[q['m']][0],SZ[q['m']][2])*q['s']/2*(TRUNK.get(q['m'],.85))
def off_path(q):
    if q['m'] in PASS or q['v'] in FIX: return
    d,nx,nz=near_path(q['x'],q['z']); need=rad(q)+.75
    if d<need: q['x']+=nx*(need-d); q['z']+=nz*(need-d)
for r_ in range(6):
    for s,q in A_: off_path(q)
    n_=0
    for i in range(len(A_)):
        a=A_[i][1]
        if a['m'] in BIG: continue
        for j in range(i+1,len(A_)):
            b=A_[j][1]
            if abs(a['x']-b['x'])>8 or abs(a['z']-b['z'])>8 or b['m'] in BIG or a['m']==b['m'] or (a['m'],b['m']) in TOUCH or (a['v']==b['v'] and a['v'] in FIX): continue
            f=.35 if a['m'].startswith(('tree','pine')) or b['m'].startswith(('tree','pine')) else .72
            if hit(rect(a,f),rect(b,f)):
                n_+=1; g=lambda q:SZ[q['m']][0]*SZ[q['m']][2]*q['s']**2; m_,o_=(a,b) if (g(a)<g(b) and a['v'] not in FIX) or b['v'] in FIX else (b,a)
                dx,dz=m_['x']-o_['x'],m_['z']-o_['z']; d=math.hypot(dx,dz) or 1; dx,dz=(dx/d,dz/d) if d>.05 else (1,0); m_['x']+=dx*.45; m_['z']+=dz*.45
for s,q in A_: off_path(q)
for s in SITES:   # 敵と拾う物を、物の中から出す
    for k in('foes','items'):
        for f in s[k]:
            if 'y' in f or f.get('k','').startswith('boss'): continue
            for r_ in range(8):
                for _,q in A_:
                    if q['m'] in PASS and q['m'] not in('slag','slab_a','cityhouse_c','log_a') or q['m']=='shorerock_a': continue
                    if q['m']=='cityhouse_c': continue
                    need=(rad(q)+(.65 if k=='foes' else .3)); dx,dz=f['x']-q['x'],f['z']-q['z']; d=math.hypot(dx,dz)
                    if d<need: dx,dz=(dx/d,dz/d) if d>.05 else (1,0); f['x']+=dx*(need-d+.02); f['z']+=dz*(need-d+.02)
# ④
for s,q in A_:
    m=q['m']
    if m in('wall','wallb','cliff_a','cliff_b','coast_b','arch','archb','gate','tower','bridge') or q['v'] in('ishihimi_kabe','cathedral_naka','cathedral_oku'): continue
    gx,gz=grad(q['x'],q['z']); c,sn=math.cos(q['a']),math.sin(q['a']); lx,lz=gx*c-gz*sn,gx*sn+gz*c; g=math.hypot(gx,gz)
    if m in LIE and abs(q.get('rz',0))<1.1:
        k=.7 if m in('crates','pew','net_rack','cart') else .5 if m=='tent' else 1.; q['rx']=q.get('rx',0)-max(-.6,min(.6,math.atan(lz)*k)); q['rz']=q.get('rz',0)+max(-.6,min(.6,math.atan(lx)*k))
        if k<1: q['sink']=q.get('sink',0)+(1-k)*g*min(SZ[m][0],SZ[m][2])*q['s']*.3
    elif m in HOUSE: lo,hi=rng(q['x'],q['z'],q['a'],SZ[m][0]*q['s']*.4,SZ[m][2]*q['s']*.4); q['sink']=max(q.get('sink',0),min(1.1,(L(q['x'],q['z'])-lo)*.75))
    else: q['sink']=q.get('sink',0)+min(.9,g*rad(q)*(1.6 if m.startswith(('tree','pine')) else .8))
for s in SITES:
    for v in s['vignettes']: v['r']=round(min(14,max([v['r']]+[math.hypot(q['x']-v['x'],q['z']-v['z']) for q in s['build'] if q['v']==v['id']])),1)
