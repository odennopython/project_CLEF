import json,math,collections,re,sys
from scipy.spatial import cKDTree
fam=lambda m: re.sub(r'(@far|_ruin)$','',re.sub(r'(_?[0-9]+|_[a-d])$','',{'walla':'wall','wallb':'wall','wallc':'wall','archb':'arch'}.get(m,m)))
ROW=re.compile(r'^(wall|citywall|ice_wall|fence|rail|barricade|pier|pew|torch|grave|column|pillar|plank|chain_post|lantern_post|stub|rope_post|post|stake|pole|boardwalk|jetty|stairs|bridge|curb|hedge|net_rack)')
F=sys.argv[1] if len(sys.argv)>1 else '/home/user/project_CLEF/choso/design/regions/oto.json'
d=json.load(open(F)); sig=collections.defaultdict(list)
for s in d['sites']:
    B=s.get('build',[]); q=[(p['x'],p['z']) for p in B]
    if len(q)<4: continue
    dd,ii=cKDTree(q).query(q,4)
    for i in range(len(q)):
        if dd[i][3]>7 or ROW.match(fam(B[i]['m'])): continue
        b=[math.atan2(q[j][0]-q[i][0],q[j][1]-q[i][1]) for j in ii[i][1:]]; sig[(fam(B[i]['m']),)+tuple((fam(B[j]['m']),round(dd[i][k+1]*2),round(((b[k]-b[0])%(2*math.pi))/.35)) for k,j in enumerate(ii[i][1:]))].append((s['id'],i,round(s['x']+B[i]['x']),round(s['z']+B[i]['z'])))
D=[(k,v) for k,v in sig.items() if len(v)>1]; print(len(D),sum(len(v) for _,v in D),sum(len(v) for v in sig.values()))
c=collections.Counter()
for k,v in D: c[k[0]]+=len(v)
print(c)
if len(sys.argv)>2:
    for k,v in D: print(k,v)
