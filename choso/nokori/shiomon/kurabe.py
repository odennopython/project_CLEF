"""設計から並べた場面の物（nb）が、焼いた inst.bin に在るか。 python kurabe.py nb.pkl <game> x0,z0,x1,z1"""
import sys,json,zlib,pickle,numpy as np
nb,G,R=sys.argv[1:4];R=list(map(float,R.split(',')));sys.argv=['x'];sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');import sashikae as SK
IX=json.load(open(G+'/assets/world/index.json'));k_=IX['kinds'];d=zlib.decompress(open(G+'/assets/world/inst.bin','rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D);t=np.repeat(np.arange(400),np.diff(off));x=t%20*256-2560+r['x']/65535*256;z=t//20*256-2560+r['z']/65535*256;y=r['y']/65535*640-64
q=pickle.load(open(nb,'rb'));n=0;NA=[]
for v in q['I']:
    if not(R[0]<v[1]<R[2] and R[1]<v[3]<R[3]): continue
    n+=1;j=np.flatnonzero((abs(x-v[1])<.3)&(abs(z-v[3])<.3)&(r['k']==(k_.index(v[0]) if v[0] in k_ else -1)))
    if not len(j): NA.append([v[0],round(v[1],2),round(v[3],2)]);si=min(q['sites'],key=lambda s:np.hypot(s['x']-v[1],s['z']-v[3])-s.get('r',10));print('無い',v[0],*[round(a,1) for a in v[1:4]],si['id'])
    elif abs(y[j]-v[2]).min()>.25: print('高さ',v[0],*[round(a,1) for a in v[1:4]],'焼き',round(float(y[j[0]]),1))
print('見た',n)
json.dump(NA,open(sys.path[1] and __import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/nai.json','w')) if __import__('os').environ.get('KAKU') else None
