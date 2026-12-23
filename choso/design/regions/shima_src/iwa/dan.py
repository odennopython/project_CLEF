# 段の直し跡の置き場：道の線の上に、段の高さで。向きは道に沿う
import sys,json,math; sys.path.insert(0,'/home/user/project_CLEF/choso/design/regions/shima_src/mura'); from land import LANES,along; import numpy as np
R=np.random.default_rng(8); o=[]
def at(k,s,side,n):
    q=along(np.array(LANES[k]),.05); c=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))]; i=min(int(np.searchsorted(c,s)),len(q)-2); d=q[min(i+4,len(q)-1)]-q[max(i-4,0)]; a=math.atan2(d[0],d[1]); y=math.ceil((q[i,2]-q[0,2])/.2-.5)*.2+q[0,2]; w=q[i,3]/2; o.append([n,round(float(q[i,0]+math.cos(a)*side*w),2),round(float(q[i,1]-math.sin(a)*side*w),2),round(float(y)+.02,2),round(a+R.uniform(-.25,.25),2)])
for k,s,sd,n in(('大石段・一',2.4,.62,'iwa_dan_kake_a'),('大石段・一',5.1,-.6,'iwa_dan_kake_c'),('大石段・一',7.6,0.,'iwa_dan_ita'),('大石段・一',10.4,.55,'iwa_dan_kake_b'),('大石段・二',5.4,-.55,'iwa_dan_kake_a'),('大石段・二',8.2,.6,'iwa_dan_kake_b'),('大石段・二',11.6,0.,'iwa_dan_ita'),('裂け目の石段',6.,-.5,'iwa_dan_kake_b'),('裂け目の石段',10.2,.55,'iwa_dan_kake_c'),('裂け目の石段',15.5,-.5,'iwa_dan_kake_a'),('裂け目の石段',26.,.5,'iwa_dan_kake_b'),('頂への石段',4.5,.5,'iwa_dan_kake_c'),('頂への石段',9.5,-.55,'iwa_dan_kake_a'),('頂への石段',17.,0.,'iwa_dan_ita'),('頂への石段',24.,.55,'iwa_dan_kake_b'),('頂への石段',31.,-.5,'iwa_dan_kake_a'),('頂への石段',38.,.5,'iwa_dan_kake_c')): at(k,s,sd,n)
json.dump(o,open('/home/user/project_CLEF/choso/design/regions/shima_src/iwa/dan.json','w')); print(len(o))
