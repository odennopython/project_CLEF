from sim import *; from paths import P; from view import render; import time
t=time.time(); s=Sim(); out=[]
for id,w,m,W in P:
    c=invert(W); f=final(c); from scipy.spatial import cKDTree
    e=cKDTree(spline(W,2.)).query(f)[0]; s.carve('kuro_p_'+id,c,w,m); pr=s.prof['kuro_p_'+id]; g=np.abs(np.diff(pr[:,2]))/np.maximum(.5,np.hypot(*np.diff(pr[:,:2],axis=0).T)); out.append((id,round(e.max(),1),round(g.max(),2),round(pr[:,2].min(),1),round(pr[:,2].max(),1)))
print(out,time.time()-t); s.save('p.npz')
im,D,Pp=render(860,2460,-1300,1740,.62,20,f='p.npz'); im.save('p.png')
