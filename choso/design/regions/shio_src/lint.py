import build as B
for s in B.Site.all:
    d=s.d
    if d['kind'] not in('legacy','dungeon') and 'stair' not in d['id'] :continue
    for q in d['ground']:
        if 'rect' not in q or q.get('e',9)>2:continue
        L=[d['x']+q['x']-q['rect'][0],d['x']+q['x']+q['rect'][0],d['z']+q['z']-q['rect'][1],d['z']+q['z']+q['rect'][1]]
        bad=[round(v,1) for v in L if abs(v/2-round(v/2))>.01]
        if bad and min(q['rect'])>=1:print(d['id'],q)
