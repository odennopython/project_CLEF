"""山道の上に岩を置かない。道は sando.npz（山の班の道。1m ごとの点と道の番号）。
決まり（統括）：道の中心から左右 2.5m・高さ 3m の中に、岩の面を入れない。カメラの通る 5m も、なるべく空ける。
焼き（pack_world.py）から：  import yokeru; YO=yokeru.Yokeru()     YO.box(P,y) … 点が箱の中か   YO.cam(P,y) … 点がカメラの通り道か   YO.sift(list,GE,raw) … 箱に入る岩を捨てる
検査：  python yokeru.py <根>    game/assets/world の inst.bin・height.bin と部品の形から数える。0 でなければ終わりの値が 1"""
import os,sys,json,zlib,glob,numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro
HERE=os.path.dirname(os.path.abspath(__file__)); W_,H_,CAM=2.5,3.,5.
IWA=('shorerock','cliff_a','cliff_b','face_a','face_b','boulder','greyrock','mossrock','slab_a','stack_','basalt','kiwa_iwa','kiwa_ishi','v_iwa','ice_spire','salt_pillar','coral_','mangrove','slag')
KI=('tree_','pine_dead','willow','roots_a','log_','stub')      # 幹の立つ物は、中心が道から 2m 以内なら捨てる（枝は上を覆ってよい）
def iwa(m): return m.startswith(IWA)
class Yokeru:
    def __init__(s,f=HERE+'/sando.npz'):
        d=np.load(f); s.P=d['p']; s.id=d['id']; s.n=int(d['id'].max())+1; s.t=cKDTree(s.P); s.S={}; s.B=[]      # B：吊り橋（x,z,向き,長さ,板の端の高さ−真ん中の地面）
        for g in glob.glob(HERE+'/../*_hashi_ume.json'):
            for q in json.load(open(g)).get('sites',[]): s.B+=[(q['x'],q['z'],b['a'],float(b['m'].split('_')[-1]),b['y']) for b in q['build'] if b['m'].startswith('sus_')]
    def dist(s,P,r=6.): P=np.asarray(P); return s.t.query(P[...,[0,2]].reshape(-1,2),distance_upper_bound=r)[0].reshape(P.shape[:-1])
    def box(s,P,y): return (s.dist(P)<W_)&(y>.12)&(y<H_)          # y：地面からの高さ
    def cam(s,P,y): return (s.dist(P)<CAM)&(y>1.2)&(y<5.)
    def ok(s,P,y):
        """P=[n,k,3]：点が箱に一つも入らず、カメラの道に入る点が2%までの行。道から 40m より遠い行は調べない"""
        r=np.ones(len(P),bool); c=np.nonzero(s.t.query(P[:,0][:,[0,2]],distance_upper_bound=40.)[0]<40.)[0]
        if len(c): d=s.dist(P[c]); v=y[c]; r[c]=~((d<W_)&(v>.12)&(v<H_)).any(1)&(((d<CAM)&(v>1.2)&(v<5.)).mean(1)<.02)
        return r
    def pts(s,m,GE,n=900):
        """部品の面の上に、面積どおりにばらまいた点（頂点も足す）"""
        if m not in s.S:
            P,I=np.asarray(GE[m][0],float),np.asarray(GE[m][1]); T=P[I]; A=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1); R=np.random.default_rng(5); k=R.choice(len(A),n,p=A/A.sum()); a=R.random((n,2)); f=a.sum(1)>1; a[f]=1-a[f]; Q=T[k,0]+(T[k,1]-T[k,0])*a[:,:1]+(T[k,2]-T[k,0])*a[:,1:]; s.S[m]=np.concatenate([Q,P[R.permutation(len(P))[:n//2]]])
        return s.S[m]
    def cap(s,L,n=14,q=64.):
        """貼る岩を、面の広い順に 64m 区画で n 枚まで（描く数を、前と同じに保つ）"""
        W=dict(cliff_a=92.,cliff_b=145.,face_a=70.,face_b=45.); c={}; o=[]
        for v in sorted(L,key=lambda v:-W.get(v[0],50.)*v[5]**2):
            k=(int((v[1]+2560)//q),int((v[3]+2560)//q)); c[k]=c.get(k,0)+1
            if c[k]<=n: o.append(v)
        return o
    def uku(s,L,GE,raw,lim=.5):
        """下の縁が斜面から lim m 以上浮く貼り岩を捨てる（貼り物に見える元）。L＝(部品,x,y,z,a,s,寝かせ,横の傾き)"""
        o=[]; R=np.random.default_rng(4); M=np.array([v[0] for v in L]); keep=np.ones(len(L),bool)
        for m in np.unique(M):
            P=np.asarray(GE[m][0],float); P=P[P[:,1]<np.percentile(P[:,1],12)]; P=P[R.permutation(len(P))[:160]]; i=np.nonzero(M==m)[0]; V=np.array([L[u][1:8] for u in i],float); c=np.sin(np.clip(-V[:,5]/.92,0,1.5))      # 寝かせ -(90度-傾き)*.92 から、斜面の cos を戻す
            W=np.einsum('nij,kj->nki',Ro.from_euler('YXZ',V[:,[3,5,6]]).as_matrix(),P)*V[:,4][:,None,None]+V[:,None,:3]; keep[i]=np.percentile((W[...,1]-raw(W[...,0],W[...,2]))*c[:,None],80,axis=1)<lim
        return [v for v,k in zip(L,keep) if k]
    def cap2(s,L,n=14,q=64.,same=2,r=62.):
        """cap と同じ上限に、同じ形は半径 r m に same 枚まで、の決まりを足した物。同じ画に同じ形を並べない"""
        W=dict(cliff_a=92.,cliff_b=100.,face_a=70.,face_b=45.); c={}; g={}; o=[]
        for v in sorted(L,key=lambda v:-W.get(v[0],50.)*v[5]**2):
            k=(int((v[1]+2560)//q),int((v[3]+2560)//q))
            if c.get(k,0)>=n: continue
            a,b=int(v[1]//r),int(v[3]//r); R=r*min(1.,.6+.4*v[5])      # 小さい岩は、近くにあってよい
            if sum(1 for i in(-1,0,1) for j in(-1,0,1) for w in g.get((v[0],a+i,b+j),()) if (w[1]-v[1])**2+(w[3]-v[3])**2<R*R)>=same: continue
            c[k]=c.get(k,0)+1; g.setdefault((v[0],a,b),[]).append(v); o.append(v)
        return o
    def hit(s,m,V,GE,raw,yo=0.):
        """V=[n,8] (x,y,z,a,s,rx,rz) の岩が、箱に面を入れるか。戻り値：(箱に入るか, カメラの道に入るか, 一番近い道の番号)"""
        V=np.asarray(V,float); q=s.pts(m,GE); R=np.abs(q[:,[0,2]]).max()*V[:,4]*1.5+W_; d,k=s.t.query(V[:,[0,2]]); near=np.nonzero(d<R+CAM)[0]; a=np.zeros(len(V),bool); b=a.copy()
        for c in np.array_split(near,max(1,len(near)//400)):
            if not len(c): continue
            P=np.einsum('nij,kj->nki',Ro.from_euler('YXZ',V[c][:,[3,5,6]]).as_matrix(),q)*V[c][:,4][:,None,None]+V[c][:,None,:3]; y=P[...,1]-raw(P[...,0],P[...,2]); a[c]=((s.dist(P)<W_+yo)&(y>.12-yo)&(y<H_+yo)).any(1); b[c]=s.cam(P,y).mean(1)>.02
        return a,b,s.id[k]
    def hashi(s,m,V,GE,raw):
        """吊り橋の上（板の左右 1.7m・板から上 2.8m・両岸の先 4m まで）に、岩の面が入るか"""
        V=np.asarray(V,float); o=np.zeros(len(V),bool); q=s.pts(m,GE); R=np.abs(q).max()*V[:,4]*1.5
        for x,z,a,L,dy in s.B:
            for u in np.nonzero(~o&(np.hypot(V[:,0]-x,V[:,2]-z)<R+L/2+4))[0]:
                P=q@Ro.from_euler('YXZ',V[u,[3,5,6]]).as_matrix().T*V[u,4]+V[u,:3]; X,Z=P[:,0]-x,P[:,2]-z; v=X*np.sin(a)+Z*np.cos(a); w=X*np.cos(a)-Z*np.sin(a); i=(np.abs(v)<L/2+4)&(np.abs(w)<1.7)
                if not i.any(): continue
                t=np.clip(v[i]/L+.5,0,1); yb=float(raw(np.array(x),np.array(z)))+dy-1.45*4*t*(1-t)*L/27; e=np.abs(v[i])>L/2+1; yb=np.where(e,np.maximum(raw(P[i,0],P[i,2]),yb-.6),yb); d=P[i,1]-yb; o[u]=((d>-.25)&(d<2.8)).any()
        return o
    def sift(s,L,GE,raw,log=print):
        """L＝(部品,x,y,z,a,s,rx,rz) の列から、道の箱に入る岩を捨てる"""
        out=np.zeros(len(L),bool); M=np.array([v[0] for v in L]) if len(L) else np.array([])
        for m in np.unique(M):
            if m in GE and iwa(m): i=np.nonzero(M==m)[0]; out[i]=s.hit(m,[L[u][1:8] for u in i],GE,raw,.04)[0]|s.hashi(m,[L[u][1:8] for u in i],GE,raw)
            elif m.startswith(KI): i=np.nonzero(M==m)[0]; out[i]=s.t.query(np.array([[L[u][1],L[u][3]] for u in i],float))[0]<2.
        log('山道の箱に入る岩を捨てた',int(out.sum()),'/',len(L)); return [v for v,o in zip(L,out) if not o]
def main(root):
    sys.path.insert(0,root+'/tools'); import bake_gi; bake_gi.ROOT=root; GE=bake_gi.geo(); G=root+'/game/assets/world/'; I=json.load(open(G+'index.json')); U=lambda f:zlib.decompress(open(G+f,'rb').read(),-15); N=2561
    b=np.frombuffer(U('height.bin'),np.uint8); n2=N*N; z=b[:n2].astype(np.int64)|(b[n2:2*n2].astype(np.int64)<<8); d=(z>>1)^-(z&1); h=(np.cumsum(np.cumsum(d.reshape(N,N),0),1)&65535)*640/65535-64
    def raw(x,z):
        x=np.clip((x+2560)*.5,0,N-1.001); z=np.clip((z+2560)*.5,0,N-1.001); i=x.astype(int); j=z.astype(int); a=x-i; b=z-j; A=h[j,i]; B=h[j,i+1]; C=h[j+1,i]; D=h[j+1,i+1]; return np.where(a+b<1,A+(B-A)*a+(C-A)*b,D+(C-D)*(1-a)+(B-D)*(1-b))
    b=U('inst.bin'); off=np.frombuffer(b[:1604],'<u4'); r=np.frombuffer(b[1604:],dtype=[('x','<u2'),('z','<u2'),('y','<u2'),('s','<u2'),('q','<i2',4),('k','<u2'),('t','u1'),('f','u1')]); t=np.searchsorted(off,np.arange(len(r)),side='right')-1; X=r['x']/65535*256+(t%20)*256-2560; Z=r['z']/65535*256+(t//20)*256-2560; Y=r['y']/65535*640-64; E=Ro.from_quat(r['q']/32767).as_euler('YXZ'); V=np.stack([X,Y,Z,E[:,0],r['s']/8192,E[:,1],E[:,2]],1); K=np.array(I['kinds']); Yo=Yokeru(); tot=0; hs=0; cam=0; road=set(); W=[]
    for k in np.unique(r['k']):
        m=str(K[k])
        if not iwa(m) or m not in GE: continue
        i=np.nonzero(r['k']==k)[0]; a,c,w=Yo.hit(m,V[i],GE,raw); bh=Yo.hashi(m,V[i],GE,raw); hs+=int(bh.sum()); a=a|bh; tot+=a.sum(); cam+=c.sum(); road|=set(w[a].tolist()); W+=[(m,round(V[u,0],1),round(V[u,2],1)) for u in i[a][:3]]; a.any() and print('  %-12s 道の箱 %4d　カメラの道 %4d　／ %d'%(m,a.sum(),c.sum(),len(i)))
    print('道と橋の上の岩の数',int(tot),'（うち橋',hs,'）','　岩に掛かる道',len(road),'/',Yo.n,'　カメラの道(5m)に入る岩',int(cam)); print('  例',W[:8]) if W else 0; return int(tot)
if __name__=='__main__': sys.exit(1 if main(os.path.abspath(sys.argv[1] if len(sys.argv)>1 else HERE+'/../../..')) else 0)
