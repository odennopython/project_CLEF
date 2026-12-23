import sys; from hor import *
b=next(s for s in S if s['id']=='kuro_bell_'+sys.argv[1]); x,z=b['x'],b['z']
for dx,dz in ((0,0),(-10,-14),(10,-14),(18,6),(-6,14)):
    y=H(x+dx,z+dz)+EYE; o=[]
    for s in S:
        if s['kind'] in('legacy','boss','dungeon','field','bell') and s is not b:
            D_=math.hypot(s['x']-x-dx,s['z']-z-dz)
            if s['r']+15<D_<520:
                for q in(6,14,22,40):
                    if vis([x+dx],[z+dz],y,[s['x']],[s['z']],[H(s['x'],s['z'])+q])[0]: o.append((s['name'],round(D_),q,round(math.degrees(math.atan2(s['x']-x,s['z']-z))))); break
    print((dx,dz),round(y,1),o)
