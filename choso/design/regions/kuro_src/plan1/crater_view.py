# 一番煙突が火口の山を背にする地点を道の上で探し、見かけの高さを比べる
from landmarks import P,N,f,np
cx,cz=1571,858; r=np.hypot(P[:,0]-cx,P[:,1]-cz); e=f(P[:,0],P[:,1])+1.7; a=np.arctan2(cx-P[:,0],cz-P[:,1]); t=np.linspace(-.35,.35,29); o=[]
R_=np.arange(30,2600,12.)
for i in np.where((r<900)&(r>60))[0]:
    dx,dz=np.sin(a[i]),np.cos(a[i]); y=f(P[i,0]+dx*R_,P[i,1]+dz*R_); el=np.degrees(np.arctan2(y-e[i],R_)); far=R_>r[i]+120; k=int(np.argmax(np.where(far,el,-99))); c=np.degrees(np.arctan2(84-e[i],r[i])); xk,zk=P[i,0]+dx*R_[k],P[i,1]+dz*R_[k]
    if np.hypot(xk-1960,zk+300)<420: o.append((round(float(r[i])),N[i],round(float(P[i,0])),round(float(P[i,1])),round(float(c),1),round(float(el[k]),1)))
o.sort(); print('火口を背にする道の地点',len(o)); [print(q) for q in o[::max(1,len(o)//14)]]
