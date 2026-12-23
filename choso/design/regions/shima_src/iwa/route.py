import sys,json; sys.path.insert(0,'/home/user/project_CLEF/choso/design/regions/shima_src/mura'); from land import *
KS=['大石段・一','大石段・二','裂け目の石段','滝の落ち口','東へ抜ける裂け目','崖の足場','頂への石段']; P=[]
for k in KS: P+=[p[:3]+(k,) for p in LANES[k] if not P or math.hypot(p[0]-P[-1][0],p[1]-P[-1][1])>.3]
P+=[(20,-67.6,103.6,'前庭'),(10,-66.8,103.6,'前庭'),(3,-62,103.6,'前庭'),(0,-66.8,103.6,'扉')]
q=np.array([p[:3] for p in P]); s=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))]; R=[]
for u in np.arange(0,s[-1]+.1,5.):
    x,z,y=[float(np.interp(u,s,q[:,i])) for i in range(3)]; t=min(u+5,s[-1]); a,b=[float(np.interp(t,s,q[:,i])) for i in range(2)]
    if t-u<1: a,b=0,-80
    i=min(int(np.searchsorted(s,u,side='right'))-1,len(P)-1); R.append([f'{u:.0f}m {P[i][3]}',round(x,2),round(z,2),round(a,2),round(b,2),.10 if P[i][3]!='扉' else -.05,round(y,2)])
json.dump(R,open('route.json','w'),ensure_ascii=False); print(len(R),s[-1])
M=[['見返し 折り返しから村',8.6,5.0,1,24,.42,38.7],['見返し 折り返しから海',8.6,5.0,0,60,.12,38.7],['見返し 橋の上から南',16.4,-11.6,16,30,.25,59.9],['足場から海',50.3,-39,75,-30,.3,74.4],['足場から来た浜',50.3,-39,30,200,.15,74.4],['頂から村',26,-66,0,30,.2,103.4],['頂から本土の逆',10,-60,0,60,.15,103.6],['扉の前から見返す',0,-64,0,60,.1,103.6],['扉 正面20m',0,-46,0,-80,-.05,None],['大石段を下から',12.2,8.4,12.6,-12,-.15,23.5]]
json.dump(M,open('mikaeshi.json','w'),ensure_ascii=False)
