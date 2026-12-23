"""道30mごとに、高低差・屋内・くぐる・またぐ・見下ろす のどれかが 14m 以内に在るか"""
import json,math,os
R=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/../shima.json')); T=[(s['x']+v['x']+1150,s['z']+v['z']-1960,v['r'],v['tags'],v['id']) for s in R['sites'] for v in s['vignettes'] if v.get('tags')]
n=m=0
for p in R['paths']:
    q=[(a+1150,b-1960) for a,b in p['p']]; S=[]
    for (a,b),(c,d) in zip(q,q[1:]): k=max(1,round(math.hypot(c-a,d-b)/5)); S+=[(a+(c-a)*i/k,b+(d-b)*i/k) for i in range(k)]
    miss=[]
    for i in range(0,len(S),6):
        g=S[i:i+6]; n+=1; ok=[t for t in T if any(math.hypot(x-t[0],z-t[1])<max(8,min(t[2],14)) for x,z in g)]
        if not ok: miss.append((round(g[0][0]),round(g[0][1])))
        else: m+=1
    print(p['id'],len(S)*5,'m 無い区間',miss)
print(m,'/',n)
