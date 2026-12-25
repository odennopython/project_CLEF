"""並び立つ灯の鐘の西、凍った滝の段。細かい地面（tochi.py の narabi）の段の面に、氷の幕と柱を掛ける。原点は滝の裾 (-446,-1880)、y は 297。 python koori.py"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));K=H+'/../shiomon/kit';sys.path[:0]=[H,K];ARG=sys.argv[1:];sys.argv=['x']
import ibara as I;from ibara import *;import tochi as TC
I.PART.clear();I.HERE=H;I.MAT.clear();I.MAT['v_koori']=dict(tex='ice',scale=.30,bump=.7,tint=[1.44,1.0,.93],soil=0,note='凍った滝。白く濁った氷');B.MATS.update(I.MAT);OX,OY,OZ=-446.,297.,-1880.;d_=TC.tsukuru('narabi');g=lambda x,z:float(TC._at(d_,d_['Q'],x,z))
if os.path.exists(H+'/kitc/meta.json'): os.remove(H+'/kitc/meta.json')
def taki(m):
    r=rng(5150);T=TC.BASHO['narabi'][1];f1=B.vn2(3,1.);f2=B.vn2(8,1.);n=lambda f,a,b:float(f(A([a]),A([b]))[0])
    for k,(P,hw) in enumerate(T):
        P=A(P);zz=np.arange(P[0,1]-.3,P[-1,1]+.31,.13);W=[];U=[];top=[];kire=r.uniform(.2,.8)
        for z in zz:
            xc=float(np.interp(z,P[:,1],P[:,0]));xs=np.arange(xc-.6,xc+3.2,.08);hs_=A([g(x,z) for x in xs]);y0=np.median(hs_[4:12]);e=int(np.argmax(hs_<y0-.40)) or 20;e=max(e,4);xe=float(xs[e])-.05;yt=float(hs_[e-3]);yb=g(xe+.75,z)      # 縁と、下の段の面
            u=(z-zz[0])/(zz[-1]-zz[0]);w=max(0,.5+1.1*n(f1,z*.9+k*7,k*3.)-.9*abs(u-.5)**2*2)                     # 氷の厚み。所々で切れて岩が見える
            col=abs(math.sin(z*5.2+k+1.3*n(f2,z*1.3,k)))**.7;th=min(1,w*1.6)*(.07+.20*col+.10*n(f2,z*4,k+5.));row=[];L=max(yt-yb,.4)
            row.append((xe-1.15,yt-.10,z));row.append((xe-.55,yt+.03*min(1,w)+.02*col-.05*(w<.15),z));row.append((xe-.02,yt+.02-.05*(w<.15),z))
            for j in range(1,8):
                t=j/7;fl=.55*max(0,t-.72)**1.4*4.;row.append((xe+.23+th*(.7+.5*math.sin(t*3.))+fl*(.35+.4*col)+.03*n(f2,z*7,t*6+k)-.35*(w<.12),yt-L*t*(1. if t<1 else 1.02)-.02,z+.03*n(f1,z*9,t*8)))
            W.append([(x-OX,y-OY,q-OZ) for x,y,q in row]);U.append([(z*.4,t*.4) for t in range(len(row))]);top.append((xe,yt,yb,z,w,col))
        W=A(W);nn=np.cross(W[1:, :-1]-W[:-1,:-1],W[:-1,1:]-W[:-1,:-1]);grid(m,'v_koori',W,U,flip=int(nn[len(nn)//2,5,0]<0))
        # 縁から垂れる氷柱：太い柱は下まで届き、細い物は途中で折れている
        for xe,yt,yb,z,w,col in top:
            if w<.2 or r.random()>.40: continue
            L=(yt-yb)*(1.02 if r.random()<.22 else r.uniform(.18,.75));R=r.uniform(.025,.075)*(1.5 if L>(yt-yb)*.95 else 1);x0=xe+.24+.20*col+r.uniform(0,.08);yt=yt-.16;L=min(L,yt-g(x0,z)+.06);bk=r.random()<.35 and L<(yt-yb)*.7;pts=[(x0-OX+r.normal(0,.012),yt-.05-L*t-OY,z-OZ+r.normal(0,.012)) for t in(0,.3,.65,1)];L>.25 and m.tube(pts,[R*1.25,R,R*.72,R*(.60 if bk or L>(yt-yb)*.95 else .12)],7,'v_koori',rough=.10,seed=int(r.integers(9999)))
        for _ in range(16): z=r.uniform(zz[2],zz[-3]);q=min(top,key=lambda t:abs(t[3]-z));x=q[0]+r.uniform(.5,1.3);R=r.uniform(.05,.16);v=r.normal(size=(9,3));m.hull(A([x-OX,g(x,z)-OY+R*.3,z-OZ])+v/np.linalg.norm(v,axis=1)[:,None]*R*A([1.3,.6,.8]),'v_koori')      # 折れた氷
    return m,dict(aod=.5,rays=24)
I.PART['shimo_koori_dan']=dict(f=taki,size=(22,18,12),desc='凍った滝の段。五つの棚に氷の幕と氷柱が掛かる。足は地形が受ける',col=[],plat=[])
if __name__=='__main__':
    I.meta();[I.bake(n) for n in ARG or I.PART]
