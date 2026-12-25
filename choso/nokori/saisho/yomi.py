import json,collections
J=json.load(open('tome.json'))
R=J['rows'];ks=list(max(R,key=len));print('\t'.join(ks))
for r in R: print('\t'.join(str(r.get(x,'')) for x in ks))
G=collections.OrderedDict()
for r in J['row2']: G.setdefault((r['相手'],r['技']),[]).append(r)
for k,L in G.items(): print(k,len(L),'傷',L[0]['傷'],'止め',L[0]['止め'],'揺れ',L[0]['揺れcm'],'傷の時cm',[r['傷の時の刃と体cm'] for r in L][:6],'触れるms',[r['刃が触れるms'] for r in L][:6],L[0]['音'],L[0]['振動'])
