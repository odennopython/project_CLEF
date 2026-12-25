"""塩門の石垣：細かい地面（tochi.py）の段の縁に沿わせる。原点は線の始まり。 python dote.py"""
import os,sys;H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);sys.path.insert(0,H+'/..');sys.argv=['x']
import ibara as I;from ibara import *;import tochi as TC
from scipy.ndimage import gaussian_filter1d as g1
I.PART.clear();HF=TC.H*TC.w+TC.E0*(1-TC.w);hh=lambda x,z:float(TC.at(x,z,HF))
L={'v_dote_kama':([(-839.4,1590.6),(-839.4,1596.5),(-839.2,1600.4),(-838.2,1602.3),(-836.4,1603.1)],'釜屋の庭の縁'),
 'v_dote_ie':([(-847.4,1602.2),(-847.1,1598.6),(-846.4,1595.6),(-845.2,1592.6),(-843.6,1590.4),(-842.6,1587.4)],'家の前の道の縁'),
 'v_dote_haka':([(-862.0,1616.4),(-861.6,1613.4),(-859.0,1611.6),(-855.6,1610.4),(-851.6,1609.4)],'秤屋の東の道の縁'),
 'v_dote_hama':([(-872.6,1614.6),(-871.2,1617.2),(-868.2,1619.4),(-864.9,1619.4)],'秤屋の浜の面')}
OK={}
def dote(n,P):
    def f(m):
        r=rng(sum(map(ord,n)));q=TC.along([(a,b,0.) for a,b in P],dz=.02)[:,:2];s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];U=np.arange(0,s[-1],.38);C=np.stack([np.interp(U,s,q[:,k]) for k in(0,1)],1);T=np.gradient(C,axis=0);T/=np.hypot(*T.T)[:,None];Nn=np.stack([-T[:,1],T[:,0]],1);off=np.arange(-2.2,2.21,.1)
        A0=np.array([[hh(*(c+k*o)) for o in off] for c,k in zip(C,Nn)]);sg=1 if A0[:,:12].mean()>A0[:,-12:].mean() else -1                                 # Nn の向く方が低い側
        if sg<0: Nn=-Nn;A0=A0[:,::-1]
        hi=np.median(A0[:,4:16],axis=1);lo=np.median(A0[:,-13:],axis=1);jump=hi-lo;ce=np.array([off[np.argmin(abs(a-(l+.18*j)))] for a,l,j in zip(A0,lo,jump)]);ce=g1(np.clip(ce,-1.4,1.9),2.2);hi=g1(np.minimum(hi,lo+3.4),2.4);D=C+Nn*(ce+.12)[:,None];O=(D[0,0],D[0,1],hh(*D[0]));OK[n]=O
        ok_=jump>.60;idx=np.flatnonzero(ok_);best=max(np.split(idx,np.flatnonzero(np.diff(idx)>2)+1),key=len);k0,k1=best[0],best[-1]+1;U,D,Nn,T,hi,lo=U[k0:k1]-U[k0],D[k0:k1],Nn[k0:k1],T[k0:k1],hi[k0:k1],lo[k0:k1];O=(D[0,0],D[0,1],hh(*D[0]));OK[n]=O      # 段のある所だけ
        bt=np.array([min(hh(*(d+k*.25)),hh(*(d+k*.6))) for d,k in zip(D,Nn)])-.35;tp=np.maximum(hi+.05,bt+.5);fn=B.vn2(int(r.integers(99)),1.4);nv=6;W=[]
        for j in range(nv+1):
            t=j/nv;y=bt+(tp-bt)*t;o=.17*(1-t)+A([.09*float(fn(A([u*1.2]),A([j*.6]))[0]) for u in U])+r.normal(0,.012,len(U));W.append([(d[0]+k[0]*a-O[0],yy-O[2],d[1]+k[1]*a-O[1]) for d,k,a,yy in zip(D,Nn,o,y)])
        W=A(W);Uv=np.stack([np.broadcast_to(U[None]/2.1+.3,W.shape[:2]),-W[...,1]/2.1+3.],-1);flip=np.dot(np.cross(W[1,1]-W[0,1],W[0,2]-W[0,1]),[Nn[1,0],0,Nn[1,1]])<0;grid(m,'v_rubble',W,Uv,flip=flip)
        # 裏の面（土の側）と、両端の隅の石。どちらから見ても抜けない
        Wb=[[(d[0]-k[0]*.36-O[0],yy-O[2],d[1]-k[1]*.36-O[1]) for d,k,yy in zip(D,Nn,y)] for y in(tp-1.1,tp)];grid(m,'v_rubble',Wb,[[(u/2.1+.3,2.6) for u in U],[(u/2.1+.3,2.1) for u in U]],flip=not flip)
        for e in(0,-1):
            y=bt[e];j=0;d=D[e];k=Nn[e];t_=T[e]
            while y<tp[e]-.05: h=min(r.uniform(.24,.38),tp[e]+.02-y);l=.20 if j%2 else .32;q_=d-k*.12+t_*(l-.12)*(1 if e==0 else -1);m.push(Tr(q_[0]-O[0],y+h/2-O[2],q_[1]-O[1]),Ry(math.atan2(-t_[1],t_[0])));kiriishi(m,(0,0,0),(l,h/2-.006,.31+.02*(j%2)),r);m.S.pop();y+=h;j+=1
        u=.0
        while u<U[-1]-.15:           # 頂の石：道の側へ少しはみ出し、所々欠ける。裏は土へ入る
            l=min(r.uniform(.32,.82),U[-1]-u);l=U[-1]-u if U[-1]-u-l<.22 else l;c=u+l/2;ip=lambda Y:np.array([np.interp(c,U,Y[:,e]) for e in(0,1)]);p,k,t=ip(D),ip(Nn),ip(T);y=float(np.interp(c,U,tp));h=float(np.interp(c,U,tp-bt))
            if h>.6 and r.random()>.05:
                with m.push(Tr(p[0]-k[0]*.17-O[0],y+.03-O[2],p[1]-k[1]*.17-O[1]),Ry(math.atan2(-t[1],t[0])+r.normal(0,.03)),Rz(math.atan2(float(np.interp(c+.2,U,tp)-np.interp(c-.2,U,tp)),.4)+r.normal(0,.02)),Rx(r.normal(0,.035))): kiriishi(m,(0,0,0),(l/2-.010,r.uniform(.10,.15),r.uniform(.25,.33)),r)
            u+=l
        for _ in range(int(U[-1]*.5)): c=r.uniform(.3,U[-1]-.3);ip=lambda Y:np.array([np.interp(c,U,Y[:,e]) for e in(0,1)]);p=ip(D)+ip(Nn)*r.uniform(.35,1.1);R=r.uniform(.07,.19);v=r.normal(size=(14,3));m.hull(A([p[0]-O[0],hh(*p)+R*.25-O[2],p[1]-O[1]])+v/np.linalg.norm(v,axis=1)[:,None]*R*A([1.2,.7,.95]),'v_cut')
        print(n,'長さ',round(float(U[-1]),1),'高さ',round(float((tp-bt).min()),1),round(float((tp-bt).max()),1),'向き',sg);return m,dict(aod=.7,rays=26)
    return f
for n,(P,ds) in L.items(): I.PART[n]=dict(f=dote(n,P),size=(16,5,16),desc='塩門の石垣：'+ds,col=[],plat=[])
if __name__=='__main__':
    I.HERE=H;I.meta();[I.bake(n) for n in L];json.dump({k:[float(x) for x in v] for k,v in OK.items()},open(H+'/kitc/dote.json','w'))
