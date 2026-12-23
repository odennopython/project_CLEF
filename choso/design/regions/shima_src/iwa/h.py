import sys; sys.path.insert(0,'/home/user/project_CLEF/choso/design/regions/shima_src/mura'); import land as L, numpy as np
np.savez('mura_h.npz',H=L.H[::2,::2],K=L.KIND[::2,::2],E=L.E0[::2,::2],LANE=L.LANE[::2,::2],W=L.STREAM[::2,::2]); H=L.H[::2,::2]
print('x→',list(range(-24,60,4)))
for z in range(10,-80,-3): print(z,' '.join('%5.0f'%H[int((z+80)*2),int((x+43)*2)] for x in range(-24,60,4)))
