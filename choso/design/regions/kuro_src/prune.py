# 埋め草を原稿から外す：場面の文が石・板・枝に触れていないのに置いた石・平石・枝だけを、40m以内に同じ種類が7つ以上並ぶ所から外す。足すことはしない
import sys,re,json,collections,numpy as np; from scipy.spatial import cKDTree
D='/home/user/project_CLEF/choso/design/regions/kuro_src/blocks'; sys.path.insert(0,D); import lib,os
OV=lib.V; rec=[]
fam=lambda m: re.sub(r'(_?[0-9]+|_[a-d])$','',m)
SAY={'greyrock':'石|岩|礫','slab':'石|板|台|段|卓|縁|窓|座|敷|皿|棚|畝','branch':'枝|棒|竿|柄|杭|薪|茎|樋|木','boulder':'石|岩|塊|壁|的','stump':'座|椅子|腰掛|台|切り株|掛け|席','log':'木|薪|縄|輪|梁|丸太|枕木|ころ','crates':'箱|升|荷|籠|棚|銭|札','bones':'骨|犬|飯|食|弁当'}
KM=json.load(open(lib.C+'/design/kit.json'))['modules']
def V(id,x,z,r,who,what,line,parts,tags=''):
    vid=lib.T['id'][5:]+'_'+id
    for q in filter(None,(t.strip() for t in parts.replace('\n',';').split(';'))):
        w=q.split(); n=[float(v) for v in w[1:] if '=' not in v]; m=w[0].lstrip('+'); s=n[3] if len(n)>3 else 1; ht=(KM.get(m,{}).get('bbox') or KM.get(m,{}).get('size') or [1,2,1])[1]*s
        rec.append(dict(v=vid,file=sys._getframe(1).f_code.co_filename,tok=q,m=m,f=fam(m),x=x+n[0],z=z+n[1],new=w[0][0]=='+',low=ht<=.6,tall=ht>=1.1,fill=fam(m) in SAY and not re.search(SAY[fam(m)],who+what+line),anch=f"V('{id}',{x},{z},"))
    return OV(id,x,z,r,who,what,line,parts,tags)
lib.V=V
for f in sorted(os.listdir(D)):
    if f[0]=='n' and f.endswith('.py'): __import__(f[:-3])
P=[p for p in rec if not p['new']]; B=(1335,755,1645,1065); g=np.array([(x,z) for x in range(1340,1641,10) for z in range(760,1061,10)],float); out=[]
for fm in SAY:
    while 1:
        F=[p for p in P if p['f']==fm]; X=np.array([(p['x'],p['z']) for p in F]); n=np.array([len(a) for a in cKDTree(X).query_ball_point(g,40)]); bad=g[n>5]
        if len(bad)==0: break
        near=np.array([len(a) for a in cKDTree(bad).query_ball_point(X,40)]); ok=[]
        for i,p in enumerate(F):
            if not p['fill'] or near[i]==0: continue
            r=[q for q in P if q['v']==p['v'] and q is not p]
            if len(r)>=5 and len({q['f'] for q in r})>=3 and any(q['low'] for q in r) and any(q['tall'] for q in r): ok.append((near[i],i))
        if not ok: print(fm,'これ以上は外せない。残り',len(bad)); break
        p=F[max(ok)[1]]; P.remove(p); out.append(p)
print(collections.Counter(p['f'] for p in out),len(out))
T=collections.defaultdict(list); [T[p['file']].append(p) for p in out]
for f,L in T.items():
    s=open(f).read()
    for p in L:
        i=s.index(p['anch']); j=s.index(p['tok'],i); assert j-i<1500; k=j+len(p['tok']); s=s[:j]+(s[k+1:].lstrip(' ') if s[k:k+1]==';' else s[k:]) if True else s
    open(f,'w').write(s)
