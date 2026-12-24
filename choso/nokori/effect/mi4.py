import sys,numpy as np
from PIL import Image
S=256
def light(a,sun=(.6,.5,.45),col=(1,1,1),amb=(.28,.33,.40),sc=(1.6,1.25,.85)):
    al,r,l,u=[a[...,i:i+1] for i in range(4)]; x,y,z=sun
    s=(r*max(x,0)**2+l*max(-x,0)**2+u*max(y,0)**2+(1-u)*.4*max(-y,0)**2+.5*(np.maximum(np.maximum(r,l),u))*z*z)
    return al,(s*np.array(sc)+np.array(amb)*(.45+.55*u))*np.array(col)
def sheet(raw,out,idx,**k):
    a=np.fromfile(raw,np.uint8); n=len(a)//(S*S*4); a=a[:n*S*S*4].reshape(n,S,S,4).astype(np.float32)/255; idx=[i for i in idx if i<n]
    W=np.zeros((((len(idx)+5)//6)*S,6*S,3),np.float32)+np.array([.10,.12,.10])
    for q,i in enumerate(idx):
        y,x=q//6*S,q%6*S; al,c=light(a[i],**k); W[y:y+S,x:x+S]=W[y:y+S,x:x+S]*(1-al)+c*al
    Image.fromarray((np.clip(W,0,1)**(1/2.2)*255).astype(np.uint8)).save(out,quality=92)
if __name__=='__main__': sheet(sys.argv[1],sys.argv[2],[int(x) for x in sys.argv[3].split(',')],col=[float(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else (1,1,1))
