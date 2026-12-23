import json
R='/home/user/project_CLEF/choso/'
K=json.load(open(R+'design/kit.json'))['modules']
B=lambda x,z,w,l,h,b=-3:dict(x=x,z=z,w=w,l=l,h=h,b=b)
C=lambda x,z,r,h,b=-3:dict(x=x,z=z,r=r,h=h,b=b)
OLD={'wall':([7,11.6,3.6],[B(0,0,3.05,.65,11)]),'wallb':([7,8,3.2],[B(0,0,3.05,.65,4)]),'pier':([2.8,10.6,2.8],[C(0,0,.9,9)]),'stub':([2.8,5,2.8],[C(0,0,.85,3)]),
'arch':([13,16.6,2.8],[C(-5,0,.9,9),C(5,0,.9,9)]),'archb':([13,16.6,2.8],[C(-5,0,.9,9),C(5,0,.9,5)]),'tower':([12,36,12],[B(0,0,5,5,30)]),
'gate':([14.4,12.5,4.8],[C(-4.9,0,2,11),C(4.9,0,2,11),B(-3.1,0,1.45,1.5,9),B(3.1,0,1.45,1.5,9)]),
'house':([8,6.6,6.6],[B(-3.15,0,.3,2.7,5),B(3.15,0,.3,2.7,3),B(0,-2.5,3.4,.3,3.5),B(-1.75,2.5,1.6,.3,3.5),B(2.3,2.5,1.1,.3,3)]),
'shrine':([3.6,4.6,2.6],[C(-.95,0,.4,9),C(.95,0,.4,9)]),'grave':([1,1.5,.5],[B(0,0,.36,.12,1.2)]),'rock1':([3,2,2.4],[C(0,0,1.1,1.2)]),'rock2':([4.4,3.4,3.4],[C(0,0,1.6,2.4)]),'rock3':([1.6,1,1.4],[]),
'stack':([12,22,11],[C(0,0,4.6,9)]),'cliff':([22,14,12],[B(0,0,8,4,6)]),'tree':([5,8,5],[C(0,0,.3,5)])}
MOD={n:(v[0],v[1],[]) for n,v in OLD.items()}
for n,m in K.items(): MOD[n]=(m['size'],m['col'],m['plat'])
for n in('bell','sword','axe','spear','anchor','hulk','shrine','wreck','stack'): MOD.setdefault(n,([1,1,1],[],[]))
_K=json.load(open('/home/user/project_CLEF/choso/design/kit.json'))['modules']
for n,m in _K.items():
    if n not in MOD: MOD[n]=(m.get('size'),m.get('col') or [],m.get('plat') or [])
