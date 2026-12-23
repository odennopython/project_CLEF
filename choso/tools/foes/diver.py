"""潜り：長い腕の、泥に暮らす者。顔は富士壺に塞がれ、背から昆布が垂れる。"""
from archer import *
ST=dict(pad=.010,roll=.0026,etch=[],lames=3,seed=701)
def body(): return starve(rigged({'armL':(.190,1.452,-.012),'foreL':(.430,1.120,-.030),'handL':(.650,.800,.012)},lv=2,grip=(.016,.016)),1.1)
def surfpts(b,mask,n,seed,mind=.012):
    r=np.random.default_rng(seed); v,q=b['v'],b['q']; N=normals(v,q); k=np.nonzero(mask(v,N))[0]; r.shuffle(k); o=[]
    for i in k:
        if all(np.linalg.norm(v[i]-c)>mind for c,_ in o): o.append((v[i],N[i]))
        if len(o)>=n: break
    return o
def nearw(b): # 体の重みを写す
    G=merge_w(b['W'],b['names']); t=cKDTree(b['v'])
    def w(P): D,I=t.query(P,k=3); x=1/(D+1e-4); x/=x.sum(1,keepdims=True); return (G[I]*x[...,None]).sum(1)
    return w
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); w=nearw(b); H0=J['head']
    skin_parts(K,b,lambda v,G:~((v[:,1]>.80)&(v[:,1]<1.0)&(np.abs(v[:,0])<.12)),4600); r=np.random.default_rng(7)
    # 顔を塞ぐ壺の群れ：中央の大きな一つは口の上に開く
    c=H0+V(.004,-.004,.104); barnacles(K,'maw',[(c,V(.05,-.10,1))],{'head':1.},seed=3,R=(.056,.057),dens=1.8)
    face=surfpts(b,lambda v,n:(v[:,1]>H0[1]-.055)&(n[:,2]>.05)&(np.linalg.norm(v-c,axis=1)>.050),105,5,.0098); barnacles(K,'face',face,{'head':1.},seed=8,R=(.007,.020),dens=1.35)
    crown=surfpts(b,lambda v,n:(v[:,1]>H0[1]+.02)&(n[:,2]<.2),48,6,.014); barnacles(K,'crown',crown,{'head':1.},seed=9,R=(.007,.015))
    for s,n in((1,'L'),(-1,'R')):
        q=surfpts(b,lambda v,nr:(v[:,0]*s>.13)&(v[:,1]>1.05)&(v[:,1]<1.52)&(nr[:,1]>-.1)&(nr[:,2]<.4),54,20+s,.014); barnacles(K,'shoulder'+n,q,w,seed=30+s,R=(.007,.017)); q=surfpts(b,lambda v,nr:(v[:,0]*s>.42)&(v[:,0]*s<.62)&(nr[:,1]>.0),22,24+s,.014); barnacles(K,'arm_b'+n,q,w,seed=33+s,R=(.006,.013))
    i=0
    for (p,n) in surfpts(b,lambda v,nr:(v[:,1]>1.36)&(v[:,1]<1.55)&(np.abs(v[:,0])<.26)&(nr[:,2]<.1),22,41,.045)+surfpts(b,lambda v,nr:(v[:,1]>H0[1]+.05)&(nr[:,2]<-.1),7,42,.040): kelp(K,f'kb{i}',p,n*V(1,.3,1),r.uniform(.42,.78),r.uniform(.026,.046),w,seed=60+i,nv=9); i+=1
    for (p,n) in surfpts(b,lambda v,nr:(np.abs(v[:,0])>.28)&(v[:,1]>.90)&(nr[:,1]>-.2),12,43,.055): kelp(K,f'ka{i}',p,n,r.uniform(.16,.34),r.uniform(.014,.026),w,seed=60+i,nv=6); i+=1
    a=np.linspace(-180,180,33)*D2; tt=T['tor']
    for k in range(3): pts=tt.P(ty(1.012+.018*k+.010*np.sin(a*1+k*2)),a,.0095+.001*k); tube(K,f'rp{k}','rope',pts[:-1],.0085,{'hips':1.},nl=25,nc=6,closed=True,hl=420,hc=14,disp=lambda s,f,u:.0016*np.sin(s/.013*2*np.pi+f*3))
    for k in range(15):
        f=(k+.5)/15*2*np.pi-np.pi; p=tt.P(ty(1.01),f,.016); kelp(K,f'kw{k}',p,nz(p*V(1,0,1)),r.uniform(.26,.46),r.uniform(.045,.070),lambda P:skirt_w(P),seed=140+k,nv=8)
    return K,T
CFG=dict(water=1.0,wet=1.,salt=.0,saltk=.35)
V_=[([((0,.95,0),22,4,3.7),((0,.95,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.66,.05),25,2,.8),((-.64,.80,.05),-40,5,.6)],dict(W=440,HH=440))]
if __name__=='__main__': stage('diver',body,build,[],lambda K,b,T:None,V_)
