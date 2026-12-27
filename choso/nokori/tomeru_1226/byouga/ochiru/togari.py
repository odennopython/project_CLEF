import json,collections
p=json.load(open('hoso.prof.json')); N={n['id']:n for n in p['nodes']}; par={c:n['id'] for n in p['nodes'] for c in n.get('children',[])}
def nm(i): f=N[i]['callFrame']; return f"{f['functionName'] or '無名'}:{f['lineNumber']}:{f['columnNumber']}"
def path(i):
    o=[]
    while i in N:
        o.append(nm(i)); i=par.get(i,-1)
    return o
C={i:path(i) for i in N}; F=[];cur=None;gap=0
for i,d in zip(p['samples'],p['timeDeltas']):
    d/=1000; q=C[i]; inl=any(x.startswith('loop:') for x in q) or q[0].startswith('(garbage')
    if inl:
        if cur is None: cur=[0,collections.Counter()]
        cur[0]+=d
        for x in set(q): cur[1][x]+=d
        gap=0
    else:
        gap+=d
        if cur and gap>1.0: F.append(cur); cur=None
F=[f for f in F if f[0]>3]; F.sort(key=lambda f:-f[0]); n=len(F); md=sorted(f[0] for f in F)[n//2]; print(n,'中',round(md,1),[round(f[0]) for f in F[:25]])
av=collections.Counter()
for f in F:
    for k,v in f[1].items(): av[k]+=v/n
ex=collections.Counter()
for f in F[:25]:
    for k,v in f[1].items(): ex[k]+=(v-av[k])/25
for k,v in ex.most_common(45): print(round(v,2),round(av[k],2),k)
