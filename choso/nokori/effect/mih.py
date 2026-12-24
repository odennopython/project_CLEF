import sys,numpy as np
from PIL import Image
S=256
a=np.fromfile(sys.argv[1],np.uint8); n=len(a)//(S*S*4); a=a[:n*S*S*4].reshape(n,S,S,4).astype(np.float32)/255
idx=[int(x) for x in sys.argv[3].split(',')]; W=np.zeros((((len(idx)+5)//6)*S,6*S,3),np.float32)+.05
for q,i in enumerate(idx):
    y,x=q//6*S,q%6*S; al=a[i,...,0:1]; h=a[i,...,1:2]*al; c=np.concatenate([h*(1.1+1.5*h),h*h*(.55+.75*h),h**4*.55],2)*float(sys.argv[4]); W[y:y+S,x:x+S]=W[y:y+S,x:x+S]*(1-al*.42)+c
x=W*1.4; x=np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1); Image.fromarray((x**(1/2.2)*255).astype(np.uint8)).save(sys.argv[2],quality=92)
