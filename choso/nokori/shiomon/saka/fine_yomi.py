import zlib,numpy as np
class F:
    """焼いた fine.bin をそのまま読む"""
    def __init__(s,p):
        b=np.frombuffer(zlib.decompress(open(p,'rb').read(),-15),np.uint8);n=int(np.frombuffer(b[:4].tobytes(),'<u4')[0]);s.t=b[4:4+n*2].reshape(n,2);o=4+n*2;m=n*65*65;lo=b[o:o+m].astype(np.int64);hi=b[o+m:o+2*m].astype(np.int64);z=(lo|hi<<8).reshape(n,65,65);d=(z>>1)^-(z&1);s.H=(np.cumsum(np.cumsum(d,1),2)&65535)*640/65535-64;s.M=b[o+2*m:o+3*m].reshape(n,65,65);s.W=b[o+3*m:o+4*m].reshape(n,65,65);s.ix={tuple(q):i for i,q in enumerate(s.t.tolist())}
    def grid(s,x0,z0,x1,z1):
        xs=np.arange(x0,x1+.01,.5);zs=np.arange(z0,z1+.01,.5);H=np.full((len(zs),len(xs)),np.nan);M=np.zeros(H.shape,int)
        for j,z in enumerate(zs):
            for i,x in enumerate(xs):
                a=(x+2560)/32;b=(z+2560)/32;k=s.ix.get((int(a),int(b)))
                if k is not None: u=int(round((a-int(a))*64));v=int(round((b-int(b))*64));H[j,i]=s.H[k,v,u];M[j,i]=s.M[k,v,u]
        return xs,zs,H,M
if __name__=='__main__':
    f=F('/home/user/project_CLEF/choso/game/assets/world/fine.bin');xs,zs,H,M=f.grid(-1155,1960,-1139,1976);print(len(f.t));print('      '+''.join(f'{x+1147:4.0f}' if x%1==0 else '    ' for x in xs))
    for j,z in enumerate(zs): print(f'{z-1968:5.1f} '+''.join(f'{m:4d}' for m in M[j]))
