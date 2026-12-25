import json,numpy as np
k=json.load(open('/home/user/project_CLEF/choso/game/assets/kit.json'));r=json.load(open('/home/user/project_CLEF/choso/design/regions/oto.json'))
from collections import Counter
c=Counter(b['m'] for s in r['sites'] for b in s.get('build',[]));print(c.most_common(150))
m=json.load(open('/home/user/project_CLEF/choso/design/kit.json'))['modules']
for n in m:
    if any(q in n for q in('stair','dan','kaidan','rubble','gareki','block','ruin','rail','tesuri','column','hashira','ishi','butt','para','kasa','statue','zou','step','pier','stub')): print(n,m[n].get('size'),m[n].get('plat','')and len(m[n]['plat']),(m[n].get('note')or m[n].get('desc')or'')[:90])
