import numpy as np,sys
d=np.load('p.npz');h=d['h'];o=d['o']
for n,x,z in [('sendai',2205,1235),('haigura',2070,1095),('hitomi',2225,640),('happa',1745,-790),('fuigo',1630,-470),('sumi',1165,-540),('sunanobe',1880,600),('kanade',1040,-20),('yuke',1625,-895),('okamado',1215,25),('minato',1122,482),('kama',1966,-296)]:
    print(n,x,z,'列 dx=-60..60, 行 dz=-60..60')
    for dz in range(-60,61,20): print('%4d'%dz,' '.join('%6.1f'%h[int((z+dz-o[1])/2),int((x+dx-o[0])/2)] for dx in range(-60,61,20)))
