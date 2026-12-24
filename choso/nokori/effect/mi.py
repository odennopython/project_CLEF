import sys,numpy as np
from PIL import Image
def sheet(raw,out,kind,idx=None,S=256,z=1):
    a=np.fromfile(raw,np.uint8); n=len(a)//(S*S*2); a=a[:n*S*S*2].reshape(n,S,S,2).astype(np.float32)/255
    idx=idx or [i for i in range(0,n,max(1,n//16))][:16]
    W=np.zeros((((len(idx)+5)//6)*S,6*S,3),np.float32)+np.array([.13,.15,.13])
    for q,i in enumerate(idx):
        y,x=q//6*S,q%6*S; al=a[i,...,0:1]; g=a[i,...,1:2]
        if kind==1:
            h=al*g; c=np.concatenate([np.clip(h*3.2,0,3),np.clip(h*h*4.2,0,3),np.clip(h**3*5,0,2)],2); W[y:y+S,x:x+S]=W[y:y+S,x:x+S]*(1-al*.5)+c
        else:
            col=np.array([.42,.36,.29])*(.28+1.25*g)+np.array([.05,.07,.10]); W[y:y+S,x:x+S]=W[y:y+S,x:x+S]*(1-al)+col*al
    Image.fromarray((np.clip(W,0,1)**(1/2.2)*255).astype(np.uint8)).save(out,quality=92)
if __name__=='__main__': sheet(sys.argv[1],sys.argv[2],int(sys.argv[3]),[int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None)
