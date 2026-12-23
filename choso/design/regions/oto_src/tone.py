import json,re,math,collections,sys
sys.argv=['x','b.json','/dev/null']
J=json.load(open('b.json')); K=json.load(open('/home/user/project_CLEF/choso/design/kit.json'))['modules']; from kit import MOD
fam=lambda m: re.sub(r'(@far|_ruin)$','',re.sub(r'(_?[0-9]+|_[a-d])$','',{'wallb':'wall','archb':'arch'}.get(m,m)))
EH=dict(wall=10.6,wallb=6.6,pier=10.2,stub=4.1,arch=16.7,house=5.1,shrine=4.3,bell=2.8,grave=1.4,rock1=.9,rock2=1.8,rock3=.6,tree=4.9,sword=1,axe=.9,spear=1.6,anchor=1.5,gate=10.3,hulk=.9,cliff=7.8,wreck=9.6)
H=lambda b:((K[b['m']]['bbox'] if K[b['m']].get('bbox') else K[b['m']]['size'])[1] if b['m'] in K else EH[b['m']])*b.get('s',1)
V={}
for s in J['sites']:
    for v in s.get('vignettes',[]): V[s['id'],v['id']]=[s['x']+v['x'],s['z']+v['z'],[]]
    for b in s['build']:
        if b.get('v'): V[s['id'],b['v']][2].append((fam(b['m']),H(b)))
I=list(V.items()); n=0;t=0
for i in range(len(I)):
    for j in range(i+1,len(I)):
        a,b=I[i][1],I[j][1]
        if math.hypot(a[0]-b[0],a[1]-b[1])>25: continue
        n+=1; A,B=[collections.Counter(f for f,_ in q[2]) for q in(a,b)]; cs=sum(A[f]*B[f] for f in A)/math.sqrt(sum(v*v for v in A.values())*sum(v*v for v in B.values())); ta,tb=[max(q[2],key=lambda u:u[1]) for q in(a,b)]
        if cs>.7 or(ta[0]==tb[0] and abs(ta[1]-tb[1])<.2*max(ta[1],tb[1])): t+=1; print(I[i][0][1],I[j][0][1],round(cs,2),ta[0],round(ta[1],1),round(tb[1],1))
print(t,n)
