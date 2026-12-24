"""塩門の石段：細かい地面（tochi.py）の坂に合わせて、一段ずつ据えた石。原点は道の始まり。 python dan16.py"""
import os,sys;H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);sys.path.insert(0,H+'/..');a0=sys.argv[:];sys.argv=['x']
import ibara as I;from ibara import *;import tochi as TC
I.PART.clear();HF=TC.H*TC.w+TC.E0*(1-TC.w);R={'v_shio_dan_ue':(TC.UE,1.95,'塩蔵の脇から上の干し棚へ'),'v_shio_dan_kura':([(-871,1615.4,8.6),(-876.4,1615,10.9),(-881.6,1611.4,13.4)],2.1,'秤屋から塩蔵へ'),'v_shio_dan_hakari':([(-855.6,1621.4,5.0),(-860.4,1618.9,7.3),(-863,1617.4,8.5)],2.2,'道から秤屋へ')};OK={}
for n,(P,w,ds) in R.items():
    q=TC.along(P,dz=.02);s=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))];O=(q[0,0],q[0,1],TC.at(q[0,0],q[0,1],HF));OK[n]=O
    def f(m,q=q,s=s,O=O,w=w,seed=len(n)*7):
        r=rng(seed);u=.1;y0=None
        while u<s[-1]-.1:
            i=np.searchsorted(s,u);x,z=q[i,:2];j=min(i+12,len(q)-1);k=max(i-12,0);d=norm(q[j,:2]-q[k,:2]);sl=(TC.at(*q[j,:2],HF)-TC.at(*q[k,:2],HF))/max(np.hypot(*(q[j,:2]-q[k,:2])),.05);t=float(np.clip(.19/max(abs(sl),.12),.30,.95));u2=u+t/2;i=min(np.searchsorted(s,u2),len(q)-1);x,z=q[i,:2];y=TC.at(x,z,HF);a=math.atan2(d[0],d[1])
            # 一段は石一つか二つ。真ん中が擦り減り、時々欠けて土が見える
            W=w*r.uniform(.93,1.04);c=[(0,W)] if r.random()<.45 else (lambda k_:[(-W/2+k_*W/2,k_*W),(k_*W/2,(1-k_)*W)])(r.uniform(.38,.62))
            for cx,cw in c:
                if r.random()<.05: continue
                with m.push(Tr(x-O[0],y-O[2]+.035,z-O[1]),Ry(a+r.normal(0,.03)),Rz(r.normal(0,.018)),Rx(r.normal(0,.02))):
                    nx=4;hw=cw/2-.008;D_=t/2+.05;X=np.linspace(-hw,hw,nx+1);top=lambda xx:-.028*np.exp(-((cx+xx)/.42)**2)+r.normal(0,.004);V=[];F=[]
                    for xx in X:
                        yy=float(top(xx));e=r.uniform(.012,.034);V+=[(xx,-.26,-D_+r.normal(0,.01)),(xx,yy-e*1.3,-D_+r.normal(0,.008)),(xx,yy,-D_+e*1.6),(xx,yy+r.normal(0,.003),D_*.9),(xx,-.12,D_)]
                    for a_ in range(nx):
                        for b_ in range(4): p=a_*5+b_;F+=[(p,p+1,p+6),(p,p+6,p+5)]
                    for a_,sg in((0,1),(nx,-1)):
                        p=a_*5
                        for b_ in range(1,4): F.append((p,p+b_+1,p+b_) if sg>0 else (p,p+b_,p+b_+1))
                    V=A(V);t0=V[A(F)];vol=(np.cross(t0[:,0],t0[:,1])*t0[:,2]).sum();F=F if vol>0 else [g[::-1] for g in F];m.add(V,F,'v_cut')
            if r.random()<.16: sd=r.choice([-1,1]);rr=r.uniform(.09,.2);c0=A([x-O[0]+math.cos(a)*sd*(w/2+.18),y-O[2]+.02,z-O[1]-math.sin(a)*sd*(w/2+.18)]);v_=r.normal(size=(14,3));m.hull(c0+v_/np.linalg.norm(v_,axis=1)[:,None]*rr*A([1.1,.7,.95]),'v_cut')
            u+=t
        return m,dict(aod=.45,rays=24)
    I.PART[n]=dict(f=f,size=(10,20,20),desc='塩門の石段：'+ds,col=[],plat=[])
if __name__=='__main__':
    I.meta();[I.bake(n) for n in R];json.dump({k:[float(x) for x in v] for k,v in OK.items()},open(H+'/kitc/dan.json','w'))
