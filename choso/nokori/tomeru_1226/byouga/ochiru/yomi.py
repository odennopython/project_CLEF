import json,sys,glob,collections
p=json.load(open(sorted(glob.glob(sys.argv[1]+'/*.cpuprofile'))[-1])); N={n['id']:n for n in p['nodes']}; par={}
for n in p['nodes']:
    for c in n.get('children',[]): par[c]=n['id']
own=collections.Counter()
for i,d in zip(p['samples'],p['timeDeltas']): own[i]+=d/1000
def nm(n): f=n['callFrame']; return f"{f['functionName'] or '無名'}:{f['url'].split('/')[-1]}:{f['lineNumber']+1}:{f['columnNumber']}"
S=collections.Counter();I=collections.Counter()
for i,t in own.items():
    S[nm(N[i])]+=t; seen=set(); j=i
    while j in N:
        k=nm(N[j])
        if k not in seen: seen.add(k); I[k]+=t
        if j not in par: break
        j=par[j]
T=sum(own.values()); print('計 %.0fms'%T); n=int(sys.argv[2]) if len(sys.argv)>2 else 30
print('== 自分'); [print('%5.1f%% %6.0f %s'%(t/T*100,t,k)) for k,t in S.most_common(n)]
print('== 含む'); [print('%5.1f%% %6.0f %s'%(t/T*100,t,k)) for k,t in I.most_common(n*2)]
