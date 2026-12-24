import sys; sys.path.insert(0,'/home/user/project_CLEF/choso/tools'); import bake_foes as b, numpy as np
g,_=b.knight()
for y in (1.45,1.4,1.35,1.3,1.25,1.2,1.1):
    i=round((0.05-g.lo[0])/g.h); j=round((y-g.lo[1])/g.h); c=g.d[i,j]; ids=g.id[i,j]; out=[]
    for k in range(len(c)-1,1,-1):
        if c[k]<0 and (not out or out[-1][1]!=g.parts[ids[k]][0]): out.append((round(g.lo[2]+k*g.h,3),g.parts[ids[k]][0]))
    print(y,out[:5])
