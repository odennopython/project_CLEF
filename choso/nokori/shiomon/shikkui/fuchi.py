"""剥げた漆喰の縁を、細かく欠けさせ、厚みと、下の石へ薄く残る膜をつける。形は今の部品（kit/*.bin）から直に作り直す。
python3 fuchi.py <game/assets> [部品の名…] [--out 置き場]   漆喰（v_plaster・v_plaster2）を持つ部品だけ。直した部品は kit.json に fk:1 が付き、二度目は飛ばす"""
import sys,os,json,math,numpy as np
from collections import defaultdict
PL=('v_plaster','v_plaster2');nrm=lambda v:v/max(np.linalg.norm(v),1e-9)
def hs(s): return (math.sin(s*127.1+311.7)*43758.5453)%1
def n1(x,s): i=math.floor(x);f=x-i;f=f*f*(3-2*f);return (hs(i*1.37+s)*(1-f)+hs((i+1)*1.37+s)*f)*2-1
def naosu(P,N,U,I,G,seed):
    """P (n,3) N (n,4 i8) U (n,2 u2) I 添字 G [[材,始,数]] → 新しい同じ組。戻りの最後は 直した縁の長さ"""
    P=P.astype(float);U=U.astype(float);Nf=N[:,:3]/127.;Vx=[P];Vn=[N.astype(int)];Vu=[U.astype(float)];nv=len(P);out=[];tot=0;NG=[]
    def add(p,n,ao,u):
        nonlocal nv;Vx.append(np.array([p]));Vn.append(np.array([[*np.clip(np.round(np.array(n)*127),-127,127),int(np.clip(ao,8,127))]],int));Vu.append(np.array([u]));nv+=1;return nv-1
    for mt,a0,c0 in G:
        T=I[a0:a0+c0].reshape(-1,3).astype(int)
        if mt not in PL: NG.append([mt,T]);continue
        key=np.round(P*2500).astype(np.int64);_,w=np.unique(key[T.ravel()],axis=0,return_inverse=True);W=w.reshape(-1,3);nn=Nf[T];film=((nn[:,0]*nn[:,1]).sum(1)>.9995)&((nn[:,0]*nn[:,2]).sum(1)>.9995)&(np.linalg.norm(nn[:,0],axis=1)>.9)
        fnv=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);ar=np.linalg.norm(fnv,axis=1);film&=((fnv*nn[:,0]).sum(1)>ar*.80)
        E=defaultdict(list)
        for t in range(len(T)):
            for k in range(3): E[tuple(sorted((W[t,k],W[t,(k+1)%3])))].append((t,k))
        kill=set();new=[];cut=defaultdict(list)          # cut[膜の三角]=[(辺 k, 途中の点の列)]
        for e,L in E.items():
            F=[q for q in L if film[q[0]]];S=[q for q in L if not film[q[0]]]
            if len(F)!=1 or len(S)!=1: continue
            t,k=F[0];s,ks=S[0];ia,ib=T[t,k],T[t,(k+1)%3];ic=T[t,(k+2)%3];pa,pb,pc=P[ia],P[ib],P[ic];l=np.linalg.norm(pb-pa)
            if l<.075: continue
            # 断面の相方：s は a,b を持つ三角。もう一枚は、a か b と、下の点を共に持つ
            sb=T[s,(ks+2)%3];wb=W[s,(ks+2)%3];mate=None
            for z in(e[0],e[1]):
                for q,_ in E.get(tuple(sorted((z,wb))),[]):
                    if q!=s and not film[q] and q not in kill: mate=(q,z)
            if mate is None or s in kill: continue
            q,z=mate;o3=[i for i,ww in zip(T[q],W[q]) if ww not in(z,wb)]
            if len(o3)!=1: continue
            wa=W[t,k];lowA,lowB=(sb,o3[0]) if z==W[t,(k+1)%3] else (o3[0],sb)       # z に付く三角の残りの点は、もう一方の端の下。z=b なら o3 は b の下でなく…距離で確かめる
            if np.linalg.norm(P[lowA]-pa)+np.linalg.norm(P[lowB]-pb)>np.linalg.norm(P[lowB]-pa)+np.linalg.norm(P[lowA]-pb): lowA,lowB=lowB,lowA
            fn=nrm(nn[t,0]);ed=(pb-pa)/l;ow=nrm(np.cross(ed,fn));ow=-ow if ow@(pc-pa)>0 else ow;hgt=abs((pc-pa)@ow);dA,dB=(P[lowA]-pa)@fn,(P[lowB]-pb)@fn
            if max(abs(dA),abs(dB))>.16: continue          # 開口の抱きなど、深い断面は触らない
            kill|={s,q};tot+=l;hi_=(pa[1]+pb[1])/2>2.5;m=max(1 if hi_ else 2,int(math.ceil(l/(.13 if hi_ else .062))));sd=hs(seed+pa.sum()*3.1+pb.sum()*1.7)*100;base=(pa@np.array([1.,2.3,1.7]));chips=[(hs(sd+i*7.7),.030+.080*hs(sd+i*3.3)**1.6,.045+.10*hs(sd+i*5.1)) for i in range(int(l/.30)+1) if hs(sd+i*9.9)<.62]
            du=(U[ib]-U[ia]).astype(float)/l;ph=(pc-pa)-((pc-pa)@ed)*ed;uo=(U[ic].astype(float)-U[ia]-du*((pc-pa)@ed))/max(hgt,1e-6)*-1.;pts=[];sec=[]
            for i in range(m+1):
                f=i/m;x=f*l;tp=min(1,min(f,1-f)*m/1.6)
                d=.078*n1(x*2.7+sd%7,sd+1)-.012+.036*n1(x*6.1,sd)+.019*n1(x*15.,sd+5)+.007*n1(x*37.,sd+9)
                for c_,dp,wd in chips: d-=dp*max(0,1-((x-c_*l)/wd)**2)
                d=max(-.60*hgt,min(.062,d))*tp;aoe=(N[ia,3]*(1-f)+N[ib,3]*f)
                if i in(0,m): it=ia if i==0 else ib
                else: it=add(pa+ed*x+ow*d,fn,aoe*.97,U[ia]+du*x+uo*d)
                dep=dA*(1-f)+dB*f;b1=d+.006+.004*n1(x*31.,sd+2)*tp;b2=d+.022+(.022+.120*max(0,n1(x*4.3,sd+3)+.12)**1.3)*tp
                pm=add(pa+ed*x+ow*b1+fn*(dep*.30),nrm(ow*.85+fn*.55),aoe*.80,U[ia]+du*x+uo*(b1+.008));pl=add(pa+ed*x+ow*b2+fn*dep,nrm(ow*.45+fn*.9),aoe*.58,U[ia]+du*x+uo*(b2+.02))
                top=add((pa+ed*x+ow*d) ,nrm(ow*.5+fn),aoe*.95,U[ia]+du*x+uo*d);pts.append(it);sec.append((top,pm,pl))
            for i in range(m):
                for j in((0,1) if not hi_ else (2,)):
                    j,j2=(j,j+1) if j<2 else (0,2);p,q2,r_,u_=sec[i][j],sec[i+1][j],sec[i+1][j2],sec[i][j2]
                    for tr in((p,q2,r_),(p,r_,u_)): new.append((tr,ow+fn*.6))
            cut[t].append((k,pts))
        if not cut: NG.append([mt,T]);continue
        allP=np.concatenate(Vx);R=[]
        for t in range(len(T)):
            if t in kill: continue
            if t not in cut: R.append(tuple(T[t]));continue
            ring=[]
            for k in range(3):
                ring.append(T[t,k]);h=[p for kk,p in cut[t] if kk==k]
                if h: ring+=h[0][1:-1]
            # 縁が一辺だけなら向かいの点から扇に、二辺以上なら重心から
            if len(cut[t])==1: k=cut[t][0][0];c=T[t,(k+2)%3];j=ring.index(c);ring=ring[j:]+ring[:j];R+=[(ring[0],ring[i],ring[i+1]) for i in range(1,len(ring)-1)]
            else:
                c=allP[T[t]].mean(0);ci=add(c,nn[t,0],N[T[t],3].mean(),U[T[t]].astype(float).mean(0));allP=np.concatenate(Vx);R+=[(ci,ring[i],ring[(i+1)%len(ring)]) for i in range(len(ring))]
        allP=np.concatenate(Vx)
        for tr,dr in new:
            p=allP[list(tr)];n_=np.cross(p[1]-p[0],p[2]-p[0]);R.append(tr if n_@dr>0 else (tr[0],tr[2],tr[1]))
        NG.append([mt,np.array(R,int)])
    Px=np.concatenate(Vx);Nx=np.concatenate(Vn);Ux=np.concatenate(Vu);J=np.concatenate([t.reshape(-1) for _,t in NG]);us,inv=np.unique(J,return_inverse=True);g=[];o=0
    for mt,t in NG: g.append([mt,o,t.size]);o+=t.size
    return Px[us].astype('<f4'),Nx[us].astype('i1'),np.clip(np.round(Ux[us]),0,65535).astype('<u2'),inv,g,tot
if __name__=='__main__':
    av=[a for a in sys.argv[1:] if not a.startswith('--')];A=av[0];only=set(av[1:]);O=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else A;only.discard(O);K=json.load(open(A+'/kit.json'));F=defaultdict(list)
    for n,e in K.items(): F[e['f']].append(n)
    todo=[n for n,e in K.items() if e.get('uv') and any(g[0] in PL for g in e.get('g') or []) and not e.get('fk') and (not only or n in only)];fs={K[n]['f'] for n in todo};st=[0,0,0.,0]
    for f in sorted(fs):
        b=open(f'{A}/{f}','rb').read();nb=b'';NE={}
        for n in sorted(F[f],key=lambda n:K[n]['o']):
            e=dict(K[n]);sz=20 if e.get('uv') else 16;raw=b[e['o']:e['o']+e['v']*sz+e['i']*2]
            if n in todo:
                v,i=e['v'],e['i'];P=np.frombuffer(raw,'<f4',v*3).reshape(-1,3);N=np.frombuffer(raw,'i1',v*4,v*12).reshape(-1,4);U=np.frombuffer(raw,'<u2',v*2,v*16).reshape(-1,2);I=np.frombuffer(raw,'<u2',i,v*20);P2,N2,U2,I2,g,L=naosu(P,N,U,I,e['g'],len(n)*3.7+sum(map(ord,n))*.13)
                if L>0 and len(P2)<65535: raw=P2.tobytes()+N2.tobytes()+U2.tobytes()+I2.astype('<u2').tobytes();st[0]+=1;st[1]+=(len(I2)-i)//3;st[2]+=L;e.update(v=len(P2),i=len(I2),g=g,fk=1)
                elif L>0: st[3]+=1;print('点が多すぎて触らない',n,len(P2))
            e['o']=len(nb);nb+=raw+b'\0'*(-len(raw)%4);NE[n]=e
        os.makedirs(os.path.dirname(f'{O}/{f}'),exist_ok=True);open(f'{O}/{f}.t','wb').write(nb);os.replace(f'{O}/{f}.t',f'{O}/{f}');K.update(NE)
    json.dump(K,open(O+'/kit.json','w'),ensure_ascii=False);print(f'直した部品 {st[0]}　増えた三角 {st[1]}　直した縁 {st[2]:.0f}m　触らない {st[3]}')
