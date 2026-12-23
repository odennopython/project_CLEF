import json,numpy as np; from scipy.ndimage import map_coordinates as mc
W=np.load('../hw.npy').astype(float); at=lambda x,z:mc(W,[(np.atleast_1d(z)+2560)/2,(np.atleast_1d(x)+2560)/2],order=1)
R=json.load(open('/home/user/project_CLEF/choso/build/roads.json'))['roads']; reg=np.load('/home/user/project_CLEF/choso/build/world.npz')['reg'].argmax(-1); PT=[]
for k,p in R.items():
    a=np.array(p)[:,:2]; d=np.r_[0,np.cumsum(np.hypot(*np.diff(a,axis=0).T))]
    for u in np.arange(0,d[-1],40): x_,z_=np.interp(u,d,a[:,0]),np.interp(u,d,a[:,1]); (reg[int((z_+2560)/2),int((x_+2560)/2)]==1) and PT.append((x_,z_,k))
M=[('根守の大樹',-1551,1038,54),('千帆柱の鐘楼',-1440,-478,78),('耳塔',-1968,800,92),('舟吊りの大天秤',-1846,664,64),('霧取りの帆',-2004,-516,46),('縄すだれの門',-1896,-984,70),('水揚げの大輪',-2072,1080,44),('供え束の塔',-1486,612,41)]
def vis(e,x,z,y):
    n=max(int(np.hypot(x-e[0],z-e[2])/3),4); t=np.linspace(0,1,n)[1:-1]; return not (at(e[0]+(x-e[0])*t,e[2]+(z-e[2])*t)>e[1]+(y-e[1])*t)[:-4].any()
out=[]
for n_,x,z,h in M:
    best=None
    for dx in range(-60,61,20):
        for dz in range(-60,61,20): 
            g=float(at(x+dx,z+dz)[0]); best=max(best or (-9,),(g,x+dx,z+dz))
    g=float(at(x,z)[0]); V=[]; 
    for px,pz,k in PT:
        d=np.hypot(px-x,pz-z)
        if d<1500: e=(px,float(at(px,pz)[0])+1.6,pz); vis(e,x,z,g+h*.8) and V.append((round(d),k))
    q=sum(1 for p in PT if np.hypot(p[0]-x,p[1]-z)<1500); print(n_,(x,z),'地面%.1f 頂%.0f'%(g,g+h),'見える道の点',len(V),'/',q,'最も遠く',max([v[0] for v in V] or [0]),'道',sorted({v[1] for v in V})[:8],'近くの高所',[round(float(v)) for v in best])
print('地方の道の点',len(PT))
