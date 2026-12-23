"""島の地形を見る。x,z は世界座標。"""
import numpy as np, json, os
ROOT=os.path.abspath(os.path.dirname(__file__)+'/../../..')
Z=np.load(ROOT+'/build/world.npz'); W=Z['h'].astype('f4'); CX,CZ=-1150,1960
def h(x,z):
    x=np.asarray(x,float);z=np.asarray(z,float); u=(x+2560)/2;v=(z+2560)/2; i=np.floor(v).astype(int);j=np.floor(u).astype(int); a=v-i;b=u-j
    return W[i,j]*(1-a)*(1-b)+W[i,j+1]*(1-a)*b+W[i+1,j]*a*(1-b)+W[i+1,j+1]*a*b
def slope(x,z): return np.hypot(h(x+1,z)-h(x-1,z),h(x,z+1)-h(x,z-1))/2
