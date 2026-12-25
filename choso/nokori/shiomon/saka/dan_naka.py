# 全部の石段で、段の石の中心と、その下の地面の差（足が段に載るか）
s=open('/tmp/claude-0/s/678062605581/scratchpad/tomo/saka/jimen.py').read();import sys
H0='/tmp/claude-0/s/678062605581/scratchpad/tomo/saka';s=open(H0+'/old/soba.py').read();s=s[:s.index("OUT={};tot=0")].replace("os.path.dirname(os.path.abspath(__file__))",'H0');sys.argv=['x',sys.argv[1]];exec(s)
for q in np.flatnonzero((x>B[0])&(x<B[2])&(z>B[1])&(z<B[3])):
    n=kn[r['k'][q]]
    if not n.startswith('v_dan_'): continue
    Q,C,k,ar=mesh(n);qq=r['q'][q].astype(float);P=Q@Ro.from_quat(qq/np.linalg.norm(qq)).as_matrix().T*(r['s'][q]/8192)+[x[q],y[q],z[q]];o=[]
    so_=np.argsort(C,kind='stable');P=P[so_];cut=np.searchsorted(C[so_],np.arange(k+1))
    for c in range(k):
        p=P[cut[c]:cut[c+1]]
        if len(p)<12 or np.ptp(p,0).max()<.5: continue
        ce=p.mean(0);o.append((ce[0],ce[2],p[:,1].max()-gr(ce[:1],ce[2:3])[0]))
    o=np.array(o);w=o[o[:,2]>.6];print(n,len(o),'段の上面−地面 中央値',np.median(o[:,2]).round(2),'0.6超',len(w),[tuple(v.round(1)) for v in w[:12]])
