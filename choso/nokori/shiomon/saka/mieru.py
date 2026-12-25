import numpy as np,sys
from fine_yomi import F
f=F('/home/user/project_CLEF/choso/game/assets/world/fine.bin')
for x0,z0,x1,z1 in((-1157,1889,-1133,1912),(-1156,1874,-1132,1897)):
    xs,zs,H,M=f.grid(x0,z0,x1,z1);print('x',x0,'..',x1);print('       '+' '.join(f'{x:5.0f}' for x in xs[::2]))
    for j in range(0,len(zs),2): print(f'{zs[j]:6.0f} '+' '.join(f'{h:5.1f}' for h in H[j][::2]),' ',''.join('.123456789AB'[m&63] if (m&63)<12 else '?' for m in M[j]))
