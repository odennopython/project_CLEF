from sim import *; from plan import plan; import json
s=Sim('p.npz'); d=json.load(open('draft.json'))
for i,R in (('kuro_tatara',118),('kuro_minato',70),('kuro_kama',88)):
    t=next(q for q in d['sites'] if q['id']==i); s.region(dict(sites=[t])); t=dict(t); t.pop('arena',None); t['build']=[{k:v for k,v in b.items() if v is not None} for b in t['build']]
    if t.get('bell') is None: t.pop('bell',None)
    print(i,t.get('spaces') and [(q['id'],q['name'],q['x'],q['z']) for q in t['spaces']],t['ground'] if i!='kuro_tatara' else '',t['gates'],t.get('links'),t.get('boss'),t.get('entry'),t['bell'] if 'bell' in t else '',t['foes'])
    plan(s,t,R,i+'.png',sc=5)
