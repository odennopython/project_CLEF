# 石段の外へ一升だけ飛び出した、土の瘤になる升を外す
import json,uki_yuka
A='/home/user/project_CLEF/choso/game/assets/';J=json.load(open('jimen.json'));D={(q[0],q[1]):q for q in J}
h=lambda x,z:D[(x,z)][2] if (x,z) in D else uki_yuka.yuka(A,[x],[z])[0]
while 1:
    k=[p for p,q in D.items() if q[2]-q[3]<.9 and sum(q[2]-h(p[0]+a,p[1]+b)>.25 for a,b in((.5,0),(-.5,0),(0,.5),(0,-.5)))>=3]
    if not k: break
    for p in k: print('外す',D.pop(p))
json.dump(list(D.values()),open('jimen.json','w'));print(len(J),'→',len(D))
