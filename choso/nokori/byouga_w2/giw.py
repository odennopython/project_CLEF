import sys;sys.path.insert(0,'tools');import numpy as np,io,bake_gi
from PIL import Image
g=bake_gi.pack(np.load('build/gi_7bf0c422c32c.npz')['g']);print(g.shape,g.dtype)
pl=[(l,c) for l in(0,1,3,4) for c in range(4)]+[(l,c) for l in(2,5) for c in range(2)]
for q in(80,90,95):
    tot=0;er=[]
    for i in range(5):
        A=np.zeros((2592,2592),np.uint8)
        for k in range(4):
            l,c=pl[i*4+k]; A[(k//2)*1296:(k//2+1)*1296,(k%2)*1296:(k%2+1)*1296]=np.pad(g[l,:,:,c],((0,15),(0,15)),'edge')
        b=io.BytesIO(); Image.fromarray(A).convert('RGB').save(b,'WEBP',quality=q,method=4); tot+=len(b.getvalue()); D=np.asarray(Image.open(b).convert('RGB'))[...,1].astype(int); e=np.abs(D-A); er.append((round(e.mean(),2),int(np.percentile(e,99.9)),e.max()))
    print(q,tot,er)
