s=open('/tmp/claude-0/s/678062605581/scratchpad/tomo/saka/old/soba.py').read();import sys
H0='/tmp/claude-0/s/678062605581/scratchpad/tomo/saka';s=s[:s.index("OUT={};tot=0")].replace("os.path.dirname(os.path.abspath(__file__))",'H0');sys.argv=['x','/home/user/project_CLEF/choso/game'];exec(s);R_={}
for q in np.flatnonzero((x>B[0])&(x<B[2])&(z>B[1])&(z<B[3])):
    n=kn[r['k'][q]]
    if not n.startswith('v_dan_'): continue
    Q,C,k,ar=mesh(n);qq=r['q'][q].astype(float);P=Q@Ro.from_quat(qq/np.linalg.norm(qq)).as_matrix().T*(r['s'][q]/8192)+[x[q],y[q],z[q]];so_=np.argsort(C,kind='stable');P=P[so_];cut=np.searchsorted(C[so_],np.arange(k+1));o=[]
    for c in range(k):
        p=P[cut[c]:cut[c+1]]
        if len(p)>=12 and np.ptp(p,0).max()>.5 and np.ptp(p[:,1])>.1: o.append([*p.mean(0)[[0,2]],p[:,1].max(),np.ptp(p,0).max()])
    o=np.array(sorted(o,key=lambda v:v[2]));lv=np.cumsum(np.r_[0,np.diff(o[:,2])>.09]);w=[np.average(o[lv==l],axis=0,weights=o[lv==l,3]) for l in range(lv[-1]+1)];R_[n]=[[round(float(v),2) for v in u[:3]] for u in w]
    print(n,len(w),R_[n][0],R_[n][-1])
json.dump(R_,open(H0+'/michi_dan.json','w'))
