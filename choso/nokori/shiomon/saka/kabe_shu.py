"""村の細かい地面：段の面の、上と下の升の種類をそろえる（片方が石、片方が岩だと、石積みを岩が縦に突き抜けて見える）。 python kabe_shu.py 元.npz 先.npz"""
import sys,numpy as np
a,b=sys.argv[1:3];z=np.load(a);D={k:z[k] for k in z.files};H=D['h'];K0=D['kind'].copy();K=K0.copy();HITO=[1,2,3,5,8,10,11];n={'石垣に':0,'岩に':0};mz=0
def pair(s0,s1):
    global mz
    h0,h1=H[s0],H[s1];ok=np.isfinite(h0)&np.isfinite(h1);dh=np.abs(np.nan_to_num(h0)-np.nan_to_num(h1));k0,k1=K0[s0],K0[s1];face=ok&(dh>=.9);mz+=int((face&(((k0==5)|(k0==10)|(k0==1))!=((k1==5)|(k1==10)|(k1==1)))&(k0!=4)&(k1!=4)).sum())
    up=np.where(h0>h1,k0,k1);lo=np.where(h0>h1,k1,k0);hito=np.isin(up,list(HITO));ishi=face&(dh<=4.6)&(hito|(up==5)|(lo==5)|((up==4)&np.isin(lo,HITO+[6,0])));iwa=face&~ishi
    return ishi,iwa
I=np.zeros(K.shape,bool);W=np.zeros(K.shape,bool)
for s0,s1 in((np.s_[:-1,:],np.s_[1:,:]),(np.s_[:,:-1],np.s_[:,1:])):
    i,w=pair(s0,s1);I[s0]|=i;I[s1]|=i;W[s0]|=w;W[s1]|=w
W&=~I;I&=(K0!=4);W&=(K0!=4);n['石垣に']=int((I&(K0!=5)).sum());n['岩に']=int((W&~np.isin(K0,(0,6))).sum());K[I]=5;K[W&(K0!=0)]=6
D['kind']=K;np.savez_compressed(b,**D);print('種類の食い違う面（升の組）',mz,n,K0.shape)
