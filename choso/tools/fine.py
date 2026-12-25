"""人の住む区画だけの細かい地面（0.5m 格子）。design/fine/<id>.npz を読み、32m のタイルへ切り分けて、2m の全域地形へ継ぎ目なく差し替える。
npz の中身
  h     float32 [nz,nx]  地面の高さ（世界の m）。描かない所は nan
  x0,z0 float            左上の世界座標（0.5 の倍数）
  step  float            0.5
  w     float32 [nz,nx]  任意。混ぜる重み 0〜1（1 で h そのまま）。無ければ、縁の 3m で自動になだらかにする
  kind  uint8  [nz,nx]   任意。設計の番号：0 触っていない 1 道 2 広場・庭 3 沢 4 建物の床 5 石垣の面 6 岩肌 7 泥 8 畑 9 草 10 石畳 11 貝殻 12 灰 13 砂（急な面は砂の壁になる）
  wet   uint8  [nz,nx]   任意。濡れ 0〜255（200 以上で平らなら水溜まり）
縁は全域地形へなだらかに合わせる（書く側は縁を気にしなくてよい）。0.5m で 1m 以上の段は、側面が石積み（kind=5）か土に見える"""
import numpy as np, glob, os, zlib
CODE={0:'地方まかせ',1:'石垣・石積み',2:'踏み固めた道',3:'石畳',4:'畑・耕した土',5:'溝・泥',6:'草',7:'岩肌',8:'貝殻の層',9:'灰・炭',10:'土間',11:'砂'}
KIND=np.array([0,2,10,5,10,1,7,5,4,6,3,8,9,11],np.uint8); T=32; S=65; NC=160; H0=2560
class Fine:
    def __init__(self,root,coarse,log=print,cliff=None):
        self.idx=np.zeros((NC,NC),np.uint16); self.t=[]; self.H=[]; self.M=[]; self.W=[]; self.coarse=coarse; self.names=[]; acc={}
        for f in sorted(glob.glob(os.environ.get('FINE_DIR',root+'/design/fine')+'/*.npz')):
            z=np.load(f); h=z['h'].astype(np.float64); st=float(z['step']); x0=float(z['x0']); z0=float(z['z0']); nz,nx=h.shape; name=os.path.basename(f)[:-4]
            assert abs(st-.5)<1e-6,(name,'step は 0.5'); assert (x0*2)%1==0 and (z0*2)%1==0,(name,'x0,z0 は 0.5 の倍数'); m=KIND[np.clip(z['kind'],0,13)] if 'kind' in z else z['m'] if 'm' in z else np.zeros((nz,nx),np.uint8); w=z['wet'] if 'wet' in z else np.where((z['kind']==3)|(z['kind']==7),170,0).astype(np.uint8) if 'kind' in z else np.zeros((nz,nx),np.uint8)
            ok=np.isfinite(h)
            from scipy.ndimage import distance_transform_edt
            d=distance_transform_edt(np.pad(ok,1))[1:-1,1:-1]*st; k=np.clip((d-st)/3,0,1); k=k*k*(3-2*k)
            if 'w' in z and z['w'].dtype.kind=='f': k=np.clip(z['w'],0,1)*(d>0)
            X,Z=np.meshgrid(x0+np.arange(nx)*st,z0+np.arange(nz)*st); c=coarse(X,Z); H=np.where(ok,np.nan_to_num(h)*k+c*(1-k),c); ok&=(k>0)|(m>0); self.names.append((name,int(ok.sum()*st*st)))
            for tz in range(int((z0+H0)//T),int((z0+(nz-1)*st+H0)//T)+1):
                for tx in range(int((x0+H0)//T),int((x0+(nx-1)*st+H0)//T)+1):
                    if not(0<=tx<NC and 0<=tz<NC): continue
                    if (tx,tz) not in acc:
                        A,B=np.meshgrid(tx*T-H0+np.arange(S)*.5,tz*T-H0+np.arange(S)*.5); acc[tx,tz]=[coarse(A,B),np.zeros((S,S),np.uint8),np.zeros((S,S),np.uint8),0]
                    a=acc[tx,tz]; i0=round((tx*T-H0-x0)/st); j0=round((tz*T-H0-z0)/st); i=np.arange(S)+i0; j=np.arange(S)+j0; I=(i>=0)&(i<nx); J=(j>=0)&(j<nz)
                    if not I.any() or not J.any(): continue
                    sl=np.ix_(J,I); src=np.ix_(j[J],i[I]); u=ok[src]; a[0][sl]=np.where(u,H[src],a[0][sl]); a[1][sl]=np.where(u,m[src],a[1][sl]); a[2][sl]=np.where(u,w[src],a[2][sl]); a[3]+=int(u.sum())
        if cliff: cliff.tiles(acc,coarse)
        for (tx,tz),a in sorted(acc.items(),key=lambda q:(q[0][1],q[0][0])):
            if not a[3]: continue
            self.t.append((tx,tz)); self.H.append(a[0]); self.M.append(a[1]); self.W.append(a[2]); self.idx[tz,tx]=len(self.t)
        assert len(self.t)<=961,'細かい地面は 961 タイル（約0.98km²）まで'
        self.q=[np.clip(np.round((h+64)/640*65535),1,65535).astype(np.int64) for h in self.H]; self.HQ=np.stack(self.q)/65535*640-64 if self.t else np.zeros((0,S,S))
        if self.t:      # 段の面の上と下の升で種類が違うと、石積みを岩が縦に突き抜けて見える
            for f in sorted(glob.glob(os.environ.get('FINE_DIR',root+'/design/fine')+'/*.npz')):      # 札 ishi の升は石積み
                z=np.load(f)
                if 'ishi' not in z: continue
                for j,i in zip(*np.nonzero(z['ishi'])):
                    a=round((float(z['x0'])+i*.5+H0)*2); b=round((float(z['z0'])+j*.5+H0)*2)
                    for tx in {a//64,(a-1)//64}:
                        for tz in {b//64,(b-1)//64}:
                            if (tx,tz) in self.t and 0<=a-tx*64<=64 and 0<=b-tz*64<=64: self.M[self.t.index((tx,tz))][b-tz*64,a-tx*64]=1
            import soroeru; M_,n_=soroeru.soroeru(self.t,self.HQ,np.stack(self.M)); self.M=list(M_); log('段の面の種類をそろえた 石積みへ',n_[0],'岩へ',n_[1])
        if self.t: log('細かい地面',len(self.t),'タイル',self.names)
    def raw(self,x,z,base):
        """base（全域地形の高さ）の上から、細かい所だけ差し替える"""
        if not self.t: return base
        x=np.asarray(x,np.float64); z=np.asarray(z,np.float64); base=np.array(base,np.float64); gx=np.clip((x+H0)/T,0,NC-1e-6); gz=np.clip((z+H0)/T,0,NC-1e-6); i=gx.astype(int); j=gz.astype(int); k=self.idx[j,i].astype(int); m=k>0
        if not np.any(m): return base
        u=(gx-i)*64; v=(gz-j)*64; a=np.minimum(u.astype(int),63); b=np.minimum(v.astype(int),63); fx=u-a; fz=v-b; K=np.where(m,k-1,0); Q=self.HQ; A=Q[K,b,a]; B=Q[K,b,a+1]; C=Q[K,b+1,a]; D=Q[K,b+1,a+1]; h=np.where(fx+fz<1,A+(B-A)*fx+(C-A)*fz,D+(C-D)*(1-fx)+(B-D)*(1-fz)); return np.where(m,h,base)
    def nodes(self,h):
        """2m の格子点にも、細かい高さを写す（遠くの粗い地形・影・照り返しが同じ形を見る）"""
        for (tx,tz),H in zip(self.t,self.HQ): h[tz*16:tz*16+17,tx*16:tx*16+17]=H[::4,::4]
        return h
    def mask(self,N):
        m=np.zeros((N,N),bool)
        for (tx,tz),M in zip(self.t,self.M): m[tz*16:tz*16+17,tx*16:tx*16+17]|=(M[::4,::4]>0)
        return m
    def blob(self):
        zz=lambda d:(((d<<1)^(d>>31))&65535); P=[]
        for q in self.q: d=q.copy(); d[:,1:]-=q[:,:-1]; d[1:]-=q[:-1]; d[1:,1:]+=q[:-1,:-1]; d=((d+32768)&65535)-32768; P.append(zz(d))
        n=len(self.t); P=np.stack(P) if n else np.zeros((0,S,S),np.int64); return np.uint32(n).tobytes()+np.array(self.t,np.uint8).tobytes()+(P&255).astype(np.uint8).tobytes()+(P>>8).astype(np.uint8).tobytes()+(np.stack(self.M).tobytes()+np.stack(self.W).tobytes() if n else b'')
