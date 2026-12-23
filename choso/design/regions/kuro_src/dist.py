import json,math
S=json.load(open('/home/user/project_CLEF/choso/design/regions/kuro.json'))['sites']; B=[(s['x']+s['bell']['x'],s['z']+s['bell']['z'],s['id'][10:]) for s in S if s.get('bell')]
o=[]
for s in S:
    for f in s['foes']:
        if f['k'].startswith('boss'): x,z=s['x']+f['x'],s['z']+f['z']; a=s['arena']; o.append(sorted((round(math.hypot(x-b[0],z-b[1])-min(a['w'],a['l'])),b[2]) for b in B)[0]+(f['k'][10:],round(x),round(z)))
print(sorted(o,reverse=True)[:14]); print([(b[2],round(b[0]),round(b[1])) for b in B])
