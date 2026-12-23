import numpy as np
def inside(P,x,z):
    m=np.zeros(x.shape,bool); P=np.asarray(P)[:,:2]
    for a,b in zip(P,np.roll(P,-1,0)):
        c=(a[1]>z)!=(b[1]>z)
        if a[1]!=b[1]: m^=c&(x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])
    return m
