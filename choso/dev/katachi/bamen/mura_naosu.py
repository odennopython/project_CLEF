#!/usr/bin/env python3
"""忘れ村の傷みを、地震の傷みから、時の傷みへ（docs/111）。焼いた部品をほどき、要る三角を抜き、手で直した跡を足して詰め直す。
mura_naosu.py <project_soul の写し> → w/（CHOSO_KIT）。詰めるのは yaku.py。形の大枠・当たりは変えない
 v_hitsugi_yane：屋根の抜けた穴を、板で塞いで石で押さえる　v_kaji：斜めの割れを塗り直し、蔦を這わせ、窓を板で塞ぐ　v_hei_09：足もとに落ちた石を片づけ、低くなった所に蔦を掛ける"""
import sys,os,json,zlib; from nuno import *; from bake_kit import Tr,Rx,Ry,Rz,Mesh
S=os.path.abspath(sys.argv[1])+'/assets/world/'; KJ=json.load(open(S+'k.json'))
def hodoku(n):
    m=KJ[n]; b=np.frombuffer(zlib.decompress(open(f'{S}k/{n}.bin','rb').read(),-15),np.uint8); v=m['v']; o=0
    def w(c):
        nonlocal o; z=b[o:o+c].astype(np.int64)|b[o+c:o+2*c].astype(np.int64)<<8; o+=2*c; return np.cumsum((z>>1)^-(z&1))&65535
    P=np.stack([w(v) for _ in range(3)],1)/65535*m['sc']+np.array(m['lo']); N=np.zeros((v,4),np.int64)
    for c in range(4): N[:,c]=np.cumsum(b[o:o+v].astype(np.int64))&255; o+=v
    N=((N+128)%256-128).astype(np.int8); U=np.stack([w(v),w(v)],1) if m.get('uv') else None; return P,N,U,w(m['i']).reshape(-1,3),m['g']
def awaseru(n,m,nuku=None,shikkui=None):
    """元の形に、m（Mesh）と塗り直しの面を足す。nuku(材,三角の点)=真 の三角は抜く"""
    P,N,U,I,g=hodoku(n); G={}; o=0
    for a,c in g:
        t=I[o:o+c//3]; o+=c//3
        if nuku is not None: t=t[~nuku(a,P[t])]
        G.setdefault(a,[]).append(t)
    d=k.finish(m,ang=45,aod=.4); n0=len(P); u=d['U'].astype(np.int64) if 'U' in d else np.zeros((len(d['P']),2),np.int64); P=np.vstack([P,d['P']]); N=np.vstack([N,d['N']]); U=np.vstack([U,u])
    for a,s,c in json.loads(d['g']): G.setdefault(a,[]).append(d['I'][s:s+c].reshape(-1,3).astype(np.int64)+n0)
    if shikkui:   # 塗り直し：壁の面に平行な一枚。絵の座標は、まわりの漆喰と続ける
        q,uv,F,mt=shikkui; n0=len(P); P=np.vstack([P,q]); N=np.vstack([N,np.tile(np.array([0,0,127,112],np.int8),(len(q),1))]); U=np.vstack([U,uv]); G.setdefault(mt,[]).append(np.array(F)+n0)
    I=[];gg=[];o=0
    for a in G:
        t=np.concatenate(G[a]).ravel(); I.append(t); gg.append([a,o,len(t)]); o+=len(t)
    np.savez(os.environ['CHOSO_KIT']+f'/{n}.npz',P=P.astype('<f4'),N=N.astype(np.int8),I=np.concatenate(I).astype('<u4'),U=U.astype('<u2'),g=json.dumps(gg)); print(n,len(P),'点',o//3,'三角')
def tsuta(m,michi,n,haba,sd,muki=(0,0,1)):
    """蔦：点の列に沿って這う細い茎と、葉。muki は壁の外"""
    q=rng(sd); M=A(muki,float); X=np.cross([0,1,0],M); L=[A(p,float) for p in michi]
    def at(t): u=t*(len(L)-1); i=min(len(L)-2,int(u)); return L[i]+(L[i+1]-L[i])*(u-i)
    for s in range(3): m.tube([at(t)+X*(s-1)*haba*.45*math.sin(t*5+s)+M*.02 for t in np.linspace(0,1,14)],[.011-.006*t for t in np.linspace(0,1,14)],4,'bark',cap=False)
    V=[];F=[]
    for i in range(n):
        t=q.random()**.8; c=at(t)+X*q.normal(0,haba*(.5+.5*t if t<.8 else .6))+A([0,q.normal(0,.05),0])+M*q.uniform(.015,.075); r=q.uniform(.034,.062); a=q.uniform(-.7,.7); d=X*math.sin(a)-A([0,1,0])*math.cos(a); e=np.cross(d,M); k_=len(V); h=M*r*.35
        V+=[c-d*r*.9,c+e*r*.85-d*r*.1+h*.2,c+d*r*1.15-h,c-e*r*.85-d*r*.1+h*.2,c+h*.5]; F+=[(k_+4,k_,k_+1),(k_+4,k_+1,k_+2),(k_+4,k_+2,k_+3),(k_+4,k_+3,k_)]
    m.add(V,F,'weed')
def kaji():
    q=rng(3); m=Mesh('greywood'); L=[(.36,3.14),(.62,3.16),(1.02,3.13),(1.18,2.86),(1.28,2.45),(1.40,2.10),(1.60,1.92),(1.72,1.62),(1.74,1.28),(1.62,1.02),(1.32,1.00),(1.05,1.08),(.90,1.36),(.74,1.72),(.62,2.10),(.44,2.50),(.34,2.84)]
    R=[]
    for i,p in enumerate(L):   # 縁は手で均した丸み
        b=L[(i+1)%len(L)]
        for t in(0,.34,.67): x,y=p[0]+(b[0]-p[0])*t,p[1]+(b[1]-p[1])*t; R.append((x+q.uniform(-.018,.018),y+q.uniform(-.018,.018)))
    cx,cy=1.0,2.05; V=[(cx,cy,2.585)]+[((x-cx)*.72+cx,(y-cy)*.80+cy,2.580+q.uniform(-.004,.004)) for x,y in R]+[(x,y,2.565) for x,y in R]+[(x+.02*(1 if x>cx else -1),y,2.50) for x,y in R]; n=len(R); F=[]
    for i in range(n): j=(i+1)%n; F+=[(0,1+j,1+i)]+[f for r in(0,1) for a,b in [(1+r*n+i,1+r*n+j)] for f in((a,b,b+n),(a,b+n,a+n))]
    V=A(V); uv=np.stack([UVF[0][0]*V[:,0]+UVF[0][1],UVF[1][0]*V[:,1]+UVF[1][1]],1).clip(0,65535).round().astype(np.int64)
    for i in range(4): m.push(Tr(2.18+q.uniform(-.02,.02),1.30+i*.155,2.60),Rz(q.uniform(-.03,.03))); m.box((0,0,0),(.46+q.uniform(-.03,.03),.070,.014),'greywood',ch=.004); m.S.pop()   # 窓を塞いだ板
    for x in(1.86,2.50): m.box((x,1.54,2.575),(.035,.36,.014),'greywood',ch=.003)
    tsuta(m,[(1.85,.02,2.56),(1.62,.7,2.58),(1.36,1.4,2.60),(1.12,2.1,2.60),(.92,2.7,2.60),(.80,3.05,2.60)],230,.17,11); return 'v_kaji',m,None,(V,uv,F,'v_plaster2')
def yane():
    q=rng(5); m=Mesh('greywood'); f=lambda x: 2.83-1.02*(x+.0)   # 南東の斜面の高さ
    x0,x1=.72,2.62; a=math.atan(1.02); L=(x1-x0)/math.cos(a)
    for i in range(7):
        z=-1.92+i*.235; xm=(x0+x1)/2+q.uniform(-.05,.05); m.push(Tr(xm,f(xm)+.17+.012*(i%2),z),Rz(-a+q.uniform(-.01,.01)),Ry(q.uniform(-.02,.02))); m.box((0,0,0),(L/2+q.uniform(-.07,.07),.018,.112),'greywood',ch=.005,j=.006,seed=i); m.S.pop()
    for x in(1.02,2.28): m.beam((x,f(x)+.235,-2.08),(x+.02,f(x+.02)+.235,-.34),.075,.05,'greywood')
    for i,(x,z) in enumerate(((1.02,-1.7),(1.03,-.62),(2.27,-1.2),(2.28,-1.95))): m.push(Tr(x,f(x)+.25,z)); k.pebble_(m,.13,.09,.12,rng(40+i),'rock',14); m.S.pop()
    return 'v_hitsugi_yane',m,None,None
def hei():
    m=Mesh('greywood'); tsuta(m,[(6.9,-1.25,.16),(7.5,-1.55,.20),(8.1,-1.2,.20),(8.6,-.5,.18),(9.0,.4,.16)],260,.22,21); tsuta(m,[(8.2,-2.95,.24),(8.0,-2.2,.24),(7.9,-1.5,.20)],150,.20,22)
    def nuku(a,T): c=T.mean(1); return (a in('v_cut','rock'))&(c[:,0]>7.05)&(c[:,0]<8.75)&(c[:,1]<-.75) if a in('v_cut','rock') else np.zeros(len(T),bool)
    return 'v_hei_09',m,nuku,None
UVF=((4101.,16376.),(4108.,16368.))   # 漆喰の絵の座標：まわりの壁と同じ割り付け（元の形から測った）
if __name__=='__main__':
    for f in(kaji,yane,hei): n,m,nk,sh=f(); awaseru(n,m,nk,sh)
