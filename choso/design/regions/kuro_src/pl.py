import json,sys; from sim import *; from plan import plan
s=Sim('k.npz'); d=json.load(open('/home/user/project_CLEF/choso/design/regions/kuro.json')); T={q['id']:q for q in d['sites']}
for a in sys.argv[1:]:
    i,R=a.split(':'); t=T['kuro_'+i]; o=[q for q in d['sites'] if q is not t and abs(q['x']-t['x'])<float(R)+40 and abs(q['z']-t['z'])<float(R)+40]; plan(s,t,float(R),f'pl_{i}.png',sc=min(9,620/float(R)/2),others=o)
