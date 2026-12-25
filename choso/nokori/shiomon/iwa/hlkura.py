import zlib,numpy as np,sys
def L(p):
    b=zlib.decompress(open(p,'rb').read(),-15);o=np.frombuffer(b[:4800],'<u4').reshape(400,3);n=int(o[:,1].sum());B=np.frombuffer(b,np.uint8);c=4800;V=[];e=np.r_[0,np.cumsum(o[:,1])].astype(int)
    def cs(d): q=np.r_[0,np.cumsum(d)];return q[1:]-np.repeat(q[e[:-1]],o[:,1])
    for k in range(3):
        z=B[c:c+n].astype(np.int64)|B[c+n:c+2*n].astype(np.int64)<<8;c+=2*n;V.append(cs((z>>1)^-(z&1))&65535)
    C=[]
    for k in range(3): C.append(cs(B[c:c+n].astype(np.int64))&255);c+=n
    return o,np.array(V).T,np.array(C).T
A=L(sys.argv[1]);B=L(sys.argv[2]);sa=np.r_[0,np.cumsum(A[0][:,1])];sb=np.r_[0,np.cumsum(B[0][:,1])];r=[]
for t in range(400):
    a=slice(sa[t],sa[t+1]);b=slice(sb[t],sb[t+1])
    if sa[t+1]==sa[t] or sb[t+1]==sb[t]: 
        if (sa[t+1]==sa[t])!=(sb[t+1]==sb[t]): print('片方だけ',t,A[0][t],B[0][t])
        continue
    r.append((t,A[0][t][2]//3,B[0][t][2]//3,*(A[2][a].mean(0)-B[2][b].mean(0)),*((A[1][a].mean(0)-B[1][b].mean(0))*[512/65535,640/65535,512/65535]),(A[1][a,1].max()-B[1][b,1].max())*640/65535.))
r=np.array(r);print(len(r),'色の差 平均',np.abs(r[:,3:6]).mean(0),'最大',np.abs(r[:,3:6]).max(0),'中心の差',np.abs(r[:,6:9]).mean(0));i=np.argsort(-np.abs(r[:,3:6]).max(1))[:8];np.set_printoptions(precision=1,suppress=True);print(r[i]);print('同じ形',int((r[:,1]==r[:,2]).sum()))
