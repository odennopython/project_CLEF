import sys;sys.path.insert(0,'tools');import numpy as np,io,bake_gi,os
from PIL import Image
g=bake_gi.pack(np.load('build/gi_7bf0c422c32c.npz')['g']);W='/home/user/project_CLEF/choso/game/assets/world/'
pl=[(l,c) for l in(0,1,3,4) for c in range(4)]+[(l,c) for l in(2,5) for c in range(2)]
for i in range(5):
    A=np.zeros((2592,2592),np.uint8)
    for k in range(4):
        l,c=pl[i*4+k]; A[(k//2)*1296:(k//2+1)*1296,(k%2)*1296:(k%2+1)*1296]=np.pad(g[l,:,:,c],((0,15),(0,15)),'edge')
    if not os.path.exists(W+f'gi{i}.webp'): Image.fromarray(A).convert('RGB').save(W+f'gi{i}.webp',quality=95,method=4)
