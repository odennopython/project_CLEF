#!/usr/bin/env python3
"""武器の形の直し（docs/81 §9）。全 111 点を見て、直す物だけ shisan/assets/arsenal へ書く：
   buki_naosu.py <project_soul の assets/arsenal/w> [--miru]（--miru は数えるだけ）
 一、裏返り：ひとつながりの塊の体積が負なら、面が内向き。表が描かれず内側が見え、穴に見える。面の順と法線を返し、影（AO）を外から測り直す
   （布と帆は表裏二枚の組なので除く。組は、面積が同じで向きが逆）
 二、裏返っていた刀は、鍔の穴と刃の間も素通し。切羽（薄い座金）を足して塞ぐ
 三、握りの太さ：指の輪は半径 4.8cm までしか開かない（char.js の nigiru）。それより太い柄は、縄を巻いた所だけ細く削る。長さは変えない"""
import sys,json,os,numpy as np
A=os.path.dirname(os.path.abspath(__file__))+'/../../shisan/assets/arsenal'; SRC=sys.argv[1]; MIRU='--miru' in sys.argv; J=json.load(open(A+'/pick.json')); w=J['weapon']; kaeta=[]; ds=[]
NIGI={'hobashira':(-.44,.32,.043),'sokotsuki':(-.33,.33,.042),'kujiraago':(-.46,.02,.041)}  # 縄を巻いた所の下・上、細くした半径
def yomu(k):
    f=f'{A}/w/{k}.bin'; f=f if os.path.exists(f) else f'{SRC}/{k}.bin'; n=w[k]['m']['v']; b=open(f,'rb').read(); g=lambda t,c,o: np.frombuffer(b,t,n*c,o).reshape(-1,c).copy()
    return dict(P=g('<f4',3,0),U=g('<f4',2,n*12),N=g('i1',4,n*20),M=g('u1',4,n*24),I=np.frombuffer(b,'<u2',offset=n*28).reshape(-1,3).copy())
def kaku(k,G):
    n=len(G['P']); assert n<65536; open(f'{A}/w/{k}.bin','wb').write(b''.join((G['P'].astype('<f4').tobytes(),G['U'].astype('<f4').tobytes(),G['N'].astype('i1').tobytes(),G['M'].astype('u1').tobytes(),G['I'].astype('<u2').tobytes()))); m=w[k]['m']; m['v']=n; m['i']=int(G['I'].size); m['lo']=[round(float(x),3) for x in G['P'].min(0)]; m['hi']=[round(float(x),3) for x in G['P'].max(0)]; m['mats']=sorted({int(x)&15 for x in G['M'][:,0]}); kaeta.append(k)
def katamari(G):
    d={}; W=np.array([d.setdefault(tuple(np.round(p,4)),len(d)) for p in G['P']]); par=list(range(len(d)))
    def r(x):
        while par[x]!=x: par[x]=par[par[x]]; x=par[x]
        return x
    T=W[G['I']]
    for t in T: par[r(t[1])]=r(t[0]); par[r(t[2])]=r(t[0])
    return np.array([r(t[0]) for t in T])
def ura(G):
    P,I=G['P'].astype(float),G['I']; R=katamari(G); X=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])/2; L=[]
    for c in np.unique(R): q=R==c; o=P[I[q]].mean((0,1)); L.append((q,np.linalg.norm(X[q],axis=1).sum(),X[q].sum(0),np.einsum('ij,ij->i',P[I[q,0]]-o,X[q]).sum()/3))
    o=[]
    for i,(q,a,v,V) in enumerate(L):
        if a<5e-5 or V>-1e-8 or -V<3e-4*a: continue
        if any(j!=i and abs(b-a)<a*.01 and np.linalg.norm(v)>.15*a and np.linalg.norm(v+u)<.05*np.linalg.norm(v) for j,(_,b,u,_2) in enumerate(L)): continue
        o.append((q,a,V))
    return o
def kage(G,vs,rng=np.random.default_rng(7)):  # 外から見た影：点ごとに 40 本、12cm まで
    P,I=G['P'].astype(float),G['I']; A0=P[I[:,0]]; E1=P[I[:,1]]-A0; E2=P[I[:,2]]-A0
    for i in vs:
        n=G['N'][i,:3]/127; n/=np.linalg.norm(n)+1e-9; D=rng.normal(size=(40,3)); D/=np.linalg.norm(D,axis=1)[:,None]; D=D+n; D/=np.linalg.norm(D,axis=1)[:,None]; o=P[i]+n*.002; c=(np.abs(A0-o).max(1)<.35); a0,e1,e2=A0[c],E1[c],E2[c]; hit=0
        h=np.cross(D[:,None],e2[None]); det=(h*e1[None]).sum(2); s=o-a0; f=1/np.where(abs(det)<1e-12,1e9,det); u=f*(h*s[None]).sum(2); q=np.cross(s,e1); v=f*(D@q.T); t=f*(e2*q).sum(1)[None]; k=(u>=0)&(v>=0)&(u+v<=1)&(t>1e-4)&(t<.12); tm=np.where(k,t,9).min(1); G['N'][i,3]=round(127*(.30+.70*np.minimum(1,tm/.12).mean()))
def seppa(G):  # 切羽：鍔の穴（半径 1.5cm まで）を塞ぐ楕円の座金。縁は少し落とす
    m=24; a=np.arange(m)/m*2*np.pi; R=[(.0218,.0182,.0955),(.0218,.0182,.1036),(.0205,.0169,.1046)]; P=[];N=[];I=[]
    def wa(p,q,n1): 
        b=len(P); 
        for i in range(m):
            for z in(p,q): P.append((z[0]*np.cos(a[i]),z[2],z[1]*np.sin(a[i]))); v=np.array([np.cos(a[i])*n1[0]/z[0]*.02,n1[1],np.sin(a[i])*n1[0]/z[1]*.02]); N.append(v/np.linalg.norm(v))
        for i in range(m): j=(i+1)%m; I.extend([(b+2*i,b+2*i+1,b+2*j),(b+2*j,b+2*i+1,b+2*j+1)])
    wa(R[0],R[1],(1,0)); wa(R[1],R[2],(1,1)); b=len(P); P.append((0,.1046,0)); N.append((0,1,0))
    for i in range(m): P.append((R[2][0]*np.cos(a[i]),.1046,R[2][1]*np.sin(a[i]))); N.append((0,1,0))
    I.extend([(b,b+1+(i+1)%m,b+1+i) for i in range(m)]); P=np.array(P);N=np.array(N);I=np.array(I); X=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); assert ((X*N[I[:,0]]).sum(1)>0).all(); n0=len(G['P'])
    G['P']=np.vstack([G['P'],P]); G['U']=np.vstack([G['U'],P[:,:2]]); G['N']=np.vstack([G['N'],np.c_[np.round(N*127),np.full(len(P),108)]]); e=np.zeros(len(P)); e[m*2:m*4]=.6; G['M']=np.vstack([G['M'],np.c_[np.full(len(P),2),e*255,0*e,60+e*120]]); G['I']=np.vstack([G['I'].astype(int),I+n0])
def futo(G,y):
    P,I=G['P'],G['I']; L=[]
    for a,b in((0,1),(1,2),(2,0)): p,q=P[I[:,a]],P[I[:,b]]; u=p[:,1]-y; h=q[:,1]-y; m=u*h<0; t=(u[m]/(u[m]-h[m]))[:,None]; x=p[m]+(q[m]-p[m])*t; L+=list(np.hypot(x[:,0],x[:,2]))
    return float(np.median(L)) if len(L)>5 else 0
dame=0
for k,v in w.items():
    if 'm' not in v: continue
    G=yomu(k); f=0; O=ura(G) if v['class']!='shield' else []
    if O:
        dame+=len(O); vs=np.unique(np.concatenate([G['I'][q].ravel() for q,_,_ in O])); print(k,v['name'],'裏返り',len(O),'塊 点',len(vs))
        if not MIRU:
            for q,_,_ in O: G['I'][q]=G['I'][q][:,[0,2,1]]
            G['N'][vs,:3]=-np.clip(G['N'][vs,:3],-127,127); kage(G,vs); f=1
            if k in('noubi','taruhi','enrai','hikishio'): seppa(G)
    if k in NIGI:
        a,b,r1=NIGI[k]; ys=np.arange(a,b+.001,.04); r0=np.array([futo(G,y) for y in ys])
        if r0.max()>.0485:
            print(k,v['name'],'握り',round(r0.max()*100,1),'cm →',r1*100); dame+=1
            if not MIRU:
                s=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1)); y=G['P'][:,1]; W=s((y-a+.10)/.10)*s((b+.10-y)/.10); kk=np.minimum(1,r1/np.interp(y,ys,np.maximum(r0,r1))); K=1-W*(1-kk); G['P'][:,[0,2]]*=K[:,None].astype('f4'); f=1
    if f: kaku(k,G)
if kaeta: open(A+'/pick.json','w').write(json.dumps(J,ensure_ascii=False,separators=(',',':')))
print('武器',len(w),'直す所',dame,'書いた',' '.join(kaeta))
