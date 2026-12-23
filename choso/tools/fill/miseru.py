#!/usr/bin/env python3
"""隠れている敵を、遊ぶ人の目に入る所へ動かす。--all（と saki.py）の後、--tsugi の前に回す。
  python tools/fill/miseru.py --meate shimo sake   saki.py の後に、目当てだけを足す（煙は半分まで）
  python tools/fill/miseru.py [地方…]        design/regions/<地方>_ume.json の敵の置き場だけを書き換え、足りない道には歩く二人組を <地方>_yuku_ume.json へ足す
やる事：道と開けた地面の点（mieru.py とは別の種）から、敵の見える向きを数え、場面の敵のうち「見張り・立っている者」を、場面から28m以内の、見える尾根・道端へ動かす。
動かさない者：高い台の上の者、棚の番、火に当たる・割る・掘る・眠るなど物と組の者、道を歩く者。場面ごとに一人は必ず中に残す。
守る事：傾き30度まで、水の外、物と重ならない、体は75m以内に8人、互いに3m以上。"""
import sys,os,json,math,re,collections,glob; import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.dirname(HERE),HERE]
import fill,mieru,shigoto; from fill import N,ROOT,NAMES,PI; from scipy.spatial import cKDTree
STAY=re.compile('座|火|鍋|眠|寝|伏せ|うずくま|割|切|彫|打|砕|削|叩|研|磨|掘|埋|耕|編|洗|漁る|数え|量|祈|待つ|番。|潜|水の|巣|根もと|中の者|殻|混じ|なりす|人形|立つ塩|列の一人')
HALF=mieru.HF; G=np.array([0,1.,1.7,2.8,2.95,3.,3.05,3.05,3.05]); AX=np.arange(8)*PI/4
def mask(q): return np.abs((AX-q+PI)%(2*PI)-PI)<HALF
def main(regs,meate=0):
    for r in regs if not meate else []:
        p=f'{ROOT}/design/regions/{r}_yuku_ume.json'
        if os.path.exists(p): os.remove(p)
    S=mieru.See(); W=S.W; J={r:json.load(open(f'{ROOT}/design/regions/{r}_ume.json')) for r in regs}
    par=[(q['x']+b['x'],q['z']+b['z'],max(W.size[b['m']][0],W.size[b['m']][2])*b.get('s',1)*(.5 if b['m'] not in fill.TREE else .15)) for f in fill.glob.glob(ROOT+'/design/regions/*.json') for q in json.load(open(f)).get('sites',[]) for b in q.get('build') or [] if b['m'] in W.col and b['m'] in W.size]; PA=np.array(par); kA=cKDTree(PA[:,:2])
    for r in regs:
        X,Z=mieru.points(W,r,14000,777); P=np.c_[X,Z]; w=np.r_[np.full(7000,.7),np.full(7000,.5)]; kP=cKDTree(P); PY=np.array([W.H(*p)+2.2 for p in P]); cnt=np.zeros((len(P),8),np.int16)
        U25=np.linspace(0,1,26)[None,:]; Bx=S.B
        def rays(E,x,y,z,big):      # E＝目の位置の列(k,3)。目から(x,y,z)までが、地面にも大きな物にも塞がれない印の列。S.clear を一度にまとめて計算する
            d=np.hypot(E[:,0]-x,E[:,2]-z); lo=np.minimum(.5,1.5/np.maximum(d,.1))[:,None]; u=lo+(.97-lo)*U25; xx=E[:,0:1]+(x-E[:,0:1])*u; zz=E[:,2:3]+(z-E[:,2:3])*u; yy=E[:,1:2]+(y-E[:,1:2])*u; ok=~(S.at(xx,zz)>yy).any(1)
            if big and ok.any():
                b=Bx[S.kB.query_ball_point((x,z),82)] if len(Bx) else Bx
                if len(b): b=b[(x-b[:,0])**2+(z-b[:,1])**2>b[:,2]**2*1.3]
                if len(b):
                    k=np.nonzero(ok)[0]; nr=(E[k,0][:,None]-b[:,0])**2+(E[k,2][:,None]-b[:,1])**2<45*45; h=((xx[k][:,:,None]-b[:,0])**2+(zz[k][:,:,None]-b[:,1])**2<b[:,2]**2)&(yy[k][:,:,None]<b[:,3]); ok[k]=~(h.any(1)&nr).any(1)
            return ok
        PE=np.c_[P[:,0],PY,P[:,1]]
        def cover(x,y,z,fh):
            i=ring_(x,z,max(6,min(75,fh/(.04*mieru.VF)-4.6)))
            if not len(i): return []
            i=i[np.hypot(P[i,0]-x,P[i,1]-z)>1.5]; i=i[rays(PE[i],x,y+fh*.62,z,1)] if len(i) else i
            return [(int(k),mask(math.atan2(x-P[k,0],z-P[k,1]))) for k in i]
        ring_=lambda x,z,R: np.array(kP.query_ball_point((x,z),R),int)
        def add(c,s):
            for i,m in c: cnt[i]+=s*m
        def gain(c): return sum(w[i]*(G[((cnt[i]>0)|m).sum()]-G[(cnt[i]>0).sum()]) for i,m in c)
        pos=[list(f) for f in S.F]; own={}      # 全部の敵の今の見え方
        idx={(round(f[0],1),round(f[2],1)):n for n,f in enumerate(pos)}; inn=np.array([W.reg8[W.ij(f[0],f[2])]==NAMES.index(r) for f in pos])&(not meate); cov={n:cover(*pos[n]) for n in np.nonzero(inn)[0]}; [add(c,1) for c in cov.values()]
        c0=(cnt>0).sum(1); mv=[]
        for q in J[r]['sites']:
            if meate or not q.get('build'): continue
            F=[f for f in q['foes'] if f.get('y') is None and not f.get('perch') and not f.get('job') and not f.get('path') and not f.get('tide') and not(fill.body(f['k'])=='soldier' and STAY.search(f.get('role','')))]
            mv+=[(q,f) for f in (F if len(F)<len(q['foes']) else F[1:])]
        A=np.array([[f[0],f[2]] for f in pos]); cp=np.array([len(k_) for k_ in cKDTree(A).query_ball_point(P,75)]); cp0=cp.copy(); ring=lambda x,z:np.array(kP.query_ball_point((x,z),75),int)     # cp＝その点から75m以内の人数。8人の上限は、遊ぶ人の立つ所で数える
        def shift(a_,b_):      # a_ から b_ へ移した時、8人を超える点が増えるか
            i0,i1=ring(*a_),ring(*b_); cp[i0]-=1; o0=int((cp[i0]>7).sum()); o1=int((cp[i1]>7).sum()); cp[i0]+=1; return o1>o0
        moved=0; rng=np.random.default_rng(4)
        for sweep in range(2):
            for t in rng.permutation(len(mv)):
                q,f=mv[t]; x0,z0=q['x']+f['x'],q['z']+f['z']; n=f.get('_n',idx.get((round(x0,1),round(z0,1))))
                if n is None or n not in cov: continue
                f['_n']=n; add(cov[n],-1); fh=pos[n][3]; hm=f.setdefault('_h',(f['x'],f['z'])); best=(gain(cov[n])+.35,None)
                for rr in(9,15,21,27):
                    for a in np.arange(9)*2*PI/9+rng.uniform(0,.7):
                        x,z=q['x']+math.sin(a)*rr,q['z']+math.cos(a)*rr; j,i=W.ij(x,z)
                        if max(abs(x),abs(z))>2490 or fill.SHIMA(x,z) or math.hypot(W.H(x+1.5,z)-W.H(x-1.5,z),W.H(x,z+1.5)-W.H(x,z-1.5))/3>.55: continue
                        if float(W.high[j,i])>W.H(x,z)+(-.1 if f['k'] not in fill.SWIM else 3): continue
                        if any(math.hypot(PA[k][0]-x,PA[k][1]-z)<PA[k][2]+.7 for k in kA.query_ball_point((x,z),14)): continue
                        d=np.hypot(A[:,0]-x,A[:,1]-z); d[n]=99
                        if d.min()<3: continue
                        c=cover(x,W.H(x,z),z,fh); g=gain(c)-.012*rr
                        if g>best[0] and not shift(A[n],(x,z)): best=(g,(x,z,c,a))
                if best[1]:
                    x,z,c,a=best[1]; cov[n]=c; cp[ring(*A[n])]-=1; cp[ring(x,z)]+=1; A[n]=x,z; f.update(x=round(x-q['x'],2),z=round(z-q['z'],2)); moved+=1; k=min((math.hypot(P[i][0]-x,P[i][1]-z),i) for i,_ in c)[1] if c else None; f['a']=round(math.atan2(P[k][0]-x,P[k][1]-z)%(2*PI),2) if k is not None else f['a']
                    if fill.body(f['k'])=='soldier': f['role']='場面の外で、道の方を見張る'
                add(cov[n],1)
        c1=(cnt>0).sum(1)
        # 8人を超える所の、どこからも見えない者は外す（三人以上の場面だけ。二人は残す）。空いた席は、見える仕事の者へ回す
        gone=[]
        for q,f in mv:
            n=f.get('_n')
            if n is None or cov.get(n) or len(q['foes'])<3 or not len(ring(*A[n])) or (cp[ring(*A[n])]>8).mean()<.3: continue
            q['foes'].remove(f); cp[ring(*A[n])]-=1; A[n]=9e4,9e4; gone.append(n)
        # 足りない道・野：仕事をしている者（shigoto.py）を一つずつ。体の枠に空きがある所だけ。同じ仕事は200m以内に二つまで
        Y=[]; kd=[fill.body(k) for k in S.K]; o=np.argsort(c1*10+rng.random(len(P))-w*2); R_=shigoto.R[r]; use=collections.defaultdict(list); kk=dict(name='仕事',deep=0,r=4,mid=0,slope=(0,30)); lvl=J[r]['sites'][0]['level']; fail=collections.Counter()
        fill.ARMED.clear()
        # 席を譲る者：三人以上の場面の、台の上でない者。8人の上限が埋まっている所では、見えない者を一人外して、その席で見える仕事を置く（人は増えない）
        don=[(q,f,f['_n'] if '_n' in f else idx.get((round(q['x']+f['x'],1),round(q['z']+f['z'],1)))) for q in J[r]['sites'] if q.get('build') for f in q['foes'] if f.get('y') is None and not f.get('perch')]; don=[d_ for d_ in don if d_[2] in cov and A[d_[2]][0]<9e3]; swap=0
        def loss(n): return sum(w[i]*(G[(cnt[i]>0).sum()]-G[((cnt[i]-m)>0).sum()]) for i,m in cov[n])
        lose=lambda n,s_:(add(cov[n],s_),np.add.at(cp,ring(*A[n]),s_))
        for t in o if not meate else []:
            if len(Y)>=520: break
            if (cnt[t]>0).sum()>=3: continue
            x,z=P[t]; d=np.hypot(A[:,0]-x,A[:,1]-z)
            if fill.SHIMA(x,z) or max(abs(x),abs(z))>2450 or d.min()<11: continue
            best=None
            for a in np.arange(8)*PI/4+rng.uniform(0,.7):
                q=[(x+math.sin(a)*k,z+math.cos(a)*k) for k in(9,17,25,33)]; ok=0
                for u,v in q:
                    j,i=W.ij(u,v)
                    if W.sl[j,i]>28 or W.high[j,i]>W.h[j,i]-.05 or W.hit(u,v,1.) or any(math.hypot(PA[k][0]-u,PA[k][1]-v)<PA[k][2]+.6 for k in kA.query_ball_point((u,v),14)): break
                    ok+=1
                if ok<2: continue
                q=q[:ok]; c=cover(q[1][0],W.H(*q[1]),q[1][1],1.75); g=gain(c)
                if best is None or g>best[0]: best=(g,q,a,c)
            if not best or best[0]<3: continue
            g,q,a,c=best; u,v=q[1]; dk=np.hypot(A[:,0]-u,A[:,1]-v); have={kd[n] for n in np.nonzero(dk<120)[0]}; room=8-int(cp[ring(u,v)].max(initial=0)); give=[]
            if room<1:
                for l_,k_ in sorted((loss(d_[2]),k_) for k_,d_ in sorted(((k_,d_) for k_,d_ in enumerate(don) if len(d_[0]['foes'])>2 and math.hypot(A[d_[2]][0]-u,A[d_[2]][1]-v)<130),key=lambda t_:math.hypot(A[t_[1][2]][0]-u,A[t_[1][2]][1]-v))[:24]):
                    if g-l_<2.5: break
                    if not shift(A[don[k_][2]],(u,v)): give=[k_]; break
                if not give: continue
                room=1
            path=[[round(p[0]-u,2),round(p[1]-v,2),1] if k in(0,len(q)-1) else [round(p[0]-u,2),round(p[1]-v,2)] for k,p in enumerate(q)]
            for n_ in sorted((n for n in R_['仕'] if sum(math.hypot(u-b0,v-b1)<200 for b0,b1 in use[n])<2),key=lambda n:(len(use[n])*(3 if n=='一人の強い者' else 1),rng.random()))[:7]:
                if room<1: break
                T=shigoto.J[n_]
                if give and n_ in('争う','火を囲む'): continue
                if T['walk'] and len(q)<3: continue
                if not T['walk'] and (W.sl[W.ij(u,v)]>15 or (W.path[W.ij(u,v)]>.35 and n_ not in('倒れたふり','道の見張り','争う','亡骸を漁る'))): continue
                s=fill.Scene(W,dict(kk),float(u),float(v),int(rng.integers(1<<30)),r,f'y{len(Y)}',len(use[n_])); s.lv=lvl; s.a=float(a)
                try: T['f'](s,path,R_)
                except fill.Fail as e: fail[n_]+=1; s.undo(); continue
                b_={fill.body(f['k']) for f in s.F_}
                if give and len(s.F_)>1: s.F_=s.F_[:1]; b_={fill.body(s.F_[0]['k'])}
                if not s.F_ or len(have|b_)>max(3,len(have)): fail[n_+'：体の種類']+=1; continue
                s.F_=s.F_[:max(1,room)]
                for k_ in give: q_,f_,n0=don.pop(k_); lose(n0,-1); q_['foes'].remove(f_); A[n0]=9e4,9e4; swap+=1
                s.k['name']='仕事：'+n_; o_=s.out(); o_['r']=5 if s.B else 4; Y.append(o_); use[n_].append((u,v)); A=np.r_[A,[[u+f['x'],v+f['z']] for f in s.F_]]; [np.add.at(cp,ring(u+f['x'],v+f['z']),1) for f in s.F_]; kd+=[fill.body(f['k']) for f in s.F_]
                for f in s.F_:
                    fx,fz=u+f['x'],v+f['z']; add(cover(fx,W.H(fx,fz),fz,mieru.TALL.get(f['k'],1.75)),1)
                break
        print('   仕事',len(Y),{n:len(v) for n,v in use.items()},'置けず',dict(fail.most_common(6)))
        c2=(cnt>0).sum(1)
        # 目当て：道と野の点から、空へ抜ける形の見える向きが4つに足りない所へ、煙を足す（場面の焚き火。帆で昇れる柱にもなる）。既に多く見える所には足さない
        q_=rng.permutation(len(P))[:2600]; tc=np.zeros((len(q_),8),np.int16); Q=P[q_]; kQ=cKDTree(Q); QY=PY[q_]
        def tcover(tx,ty,tz,th):
            o=[]
            i=np.array(kQ.query_ball_point((tx,tz),min(330,th/(.08*mieru.VF)-4.6)),int)
            if not len(i): return o
            i=i[np.hypot(Q[i,0]-tx,Q[i,1]-tz)>=6]
            if not len(i): return o
            d=np.hypot(Q[i,0]-tx,Q[i,1]-tz); n=.08*(d+4.6)*mieru.VF; E=np.c_[Q[i,0],QY[i],Q[i,1]]; y=ty+th-n; u=np.linspace(.01,.97,80)[None,:]; S_=lambda u,y: S.at(E[:,0:1]+(tx-E[:,0:1])*u,E[:,2:3]+(tz-E[:,2:3])*u)>E[:,1:2]+(y[:,None]-E[:,1:2])*u
            ok=~S_(u,y).any(1); t_=np.r_[np.arange(4,60,4.),np.arange(60,150,8.)]; ok&=~S_((d[:,None]+t_)/d[:,None],ty+th-n*.45).any(1)
            o=[(int(k),mask(math.atan2(tx-Q[k,0],tz-Q[k,1]))) for k in i[ok]]
            return o
        for T in S.T:
            if S.kT is not None and kQ.query((T[0],T[2]))[0]<330:
                for i,m in tcover(T[0],T[1],T[2],T[3]): tc[i]+=m
        t0=(tc>0).sum(1); GT=np.array([0,1.,2.,3.1,4.2,4.2,3.8,3.2,2.6]); cand=[]
        for q in J[r]['sites']:
            if not q.get('build') or any(l['k']=='smoke' and l.get('s',.7)>=l.get('h',9)/9.6 for l in q.get('life') or []): continue
            np_=0
            for a in np.arange(12)*PI/6+rng.uniform(0,.5):
                for rr in(5.,8.,11.):
                    x,z=q['x']+math.sin(a)*rr,q['z']+math.cos(a)*rr; j,i=W.ij(x,z)
                    if W.high[j,i]>W.H(x,z)-.1 or W.path[j,i]>.3 or math.hypot(W.H(x+1,z)-W.H(x-1,z),W.H(x,z+1)-W.H(x,z-1))/2>.35 or any(math.hypot(PA[k][0]-x,PA[k][1]-z)<PA[k][2]+1.1 for k in kA.query_ball_point((x,z),14)): continue
                    cand.append((q,x,z,tcover(x,W.H(x,z),z,14.))); np_+=1; break
                if np_>=4: break
        ALT=dict(shio=[('watch_wood',1.,8.2),('salt_pillar',1.7,10.),('wind_mark',1.15,8.5)],ashi=[('pine_dead',1.,14.),('watch_wood',1.,8.2),('wind_mark',1.15,8.5)],oto=[('wind_mark',1.15,8.5),('watch_ruin',1.,10.5)],kuro=[('watch_ruin',1.,10.5),('wind_mark',1.2,8.9)],sake=[('pine_dead',1.,14.),('watch_wood',1.,8.2)],shimo=[('pine_dead',1.,14.),('watch_wood',1.,8.2)])[r]
        nk=fl=0; ns=collections.Counter(); sm0=fm0=0
        if meate:      # 後から足す時：その地方の煙と、形のある目当て（saki.py の物）を先に数え、煙が半分を超えないようにする
            for f_ in glob.glob(f'{ROOT}/design/regions/*_ume.json'):
                for q in json.load(open(f_))['sites']:
                    if W.reg8[W.ij(q['x'],q['z'])]!=NAMES.index(r): continue
                    k_=any(l['k']=='smoke' and l.get('s',.7)>=l.get('h',9)/9.6 for l in q.get('life') or []); sm0+=k_; fm0+=('_saki_' in f_ and not k_)
            print(f'   {r}　いまの煙 {sm0}　形の目当て {fm0}')
        placed=[]; bk=W.bigs
        while nk<(70 if meate or r not in('shimo','sake') else 0) and cand:
            g_=[sum(GT[((tc[i]>0)|m).sum()]-GT[(tc[i]>0).sum()] for i,m in c[3]) for c in cand]; b=int(np.argmax(g_))
            if g_[b]<9: break
            q,x,z,c=cand.pop(b); dx,dz=round(x-q['x'],2),round(z-q['z'],2); done=0
            for m_,sc,th in ([ALT[nk%len(ALT)]]+ALT if nk%2 else []):      # 二つに一つは、煙でない形（物見・立ち枯れ・塩の柱・風の印）
                hs=[W.H(x+u_*W.size[m_][0]*.42*sc,z+v_*W.size[m_][2]*.42*sc) for u_ in(-1,0,1) for v_ in(-1,0,1)]; near={k for a0,b0,k in bk if abs(a0-x)<300 and abs(b0-z)<300}
                if max(hs)-min(hs)>(1.6 if m_ in('pine_dead','salt_pillar') else .8) or sum(math.hypot(x-a0,z-b0)<200 for k,a0,b0 in placed if k==m_)>=1 or (W.big(m_,sc) and m_ not in near and len(near)>=25) or any(math.hypot(PA[k][0]-x,PA[k][1]-z)<PA[k][2]+max(W.size[m_][0],W.size[m_][2])*sc*.4 for k in kA.query_ball_point((x,z),14)) or W.path[tuple(np.clip(np.array(W.ij(x,z))+[[0,2,-2,0,0],[0,0,0,2,-2]][0][0],0,N-1))]>.3: continue
                c=tcover(x,min(hs),z,th)
                q['build'].append(dict(m=m_,x=dx,z=dz,a=round(.55 if m_=='wind_mark' else float(rng.uniform(0,6)),2),s=sc,sink=round(W.H(x,z)-min(hs),2))); placed.append((m_,x,z)); bk.append((x,z,m_)); ns[m_]+=1; done=1; break
            if not done:
                if nk%2 or ns['煙']>=max(4,sum(ns.values())*.5+1) or meate and sm0+ns['煙']+1>.5*(sm0+fm0+sum(ns.values())+1): fl+=1; nk+=fl>6; fl=0 if fl>6 else fl; continue
                q['build'].append(dict(m='campfire',x=dx,z=dz,a=round(float(rng.uniform(0,6)),2))); q.setdefault('life',[]).append(dict(k='smoke',x=dx,z=dz,h=22,s=2.45)); ns['煙']+=1
            nk+=1; cand=[c_ for c_ in cand if c_[0] is not q]
            for i,m in c: tc[i]+=m
        t1=(tc>0).sum(1); print(f'   足した目当て {dict(ns)}　目当て4向き以上 {(t0>=4).mean()*100:.0f}%→{(t1>=4).mean()*100:.0f}%　7向き以上 {(t0>=7).mean()*100:.0f}%→{(t1>=7).mean()*100:.0f}%')
        def st(x,z): return math.hypot(W.H(x+1.5,z)-W.H(x-1.5,z),W.H(x,z+1.5)-W.H(x,z-1.5))/3
        ns_=0
        for q in J[r]['sites']+Y:
            for f in q['foes']:
                f.pop('_n',None); f.pop('_h',None)
                if f.get('y') is not None or f.get('perch') or f.get('job') or f.get('path') or st(q['x']+f['x'],q['z']+f['z'])<.8: continue      # 急な坂に立つ者は、8m以内のゆるい所へ
                L=[(d_,x_,z_) for d_ in(1.5,3,5,8) for a_ in np.arange(12)*PI/6 for x_,z_ in [(q['x']+f['x']+math.sin(a_)*d_,q['z']+f['z']+math.cos(a_)*d_)] if st(x_,z_)<.6 and float(W.high[W.ij(x_,z_)])<W.H(x_,z_)+.1 and not any(math.hypot(PA[k][0]-x_,PA[k][1]-z_)<PA[k][2]+.6 for k in kA.query_ball_point((x_,z_),14))]
                if L: _,x_,z_=L[0]; f.update(x=round(x_-q['x'],2),z=round(z_-q['z'],2)); ns_+=1
        print('   急な坂から下ろした',ns_)
        for n_,o_ in((f'{r}_ume',J[r]),(f'{r}_yuku_ume',None) if meate else (f'{r}_yuku_ume',dict(id=r,fill=1,note='tools/fill/miseru.py が書く。手で直さない',ground=[],sites=Y))):
            if o_ is None: continue
            p=f'{ROOT}/design/regions/{n_}.json'; json.dump(o_,open(p+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(p+'.t',p)
        if meate: continue
        f=lambda c:'平均 %.1f　3向き以上 %.0f%%　無し %.0f%%'%(c.mean(),(c>=3).mean()*100,(c==0).mean()*100); print(f'{r}　動かせる {len(mv)}　動かした {moved}　外した {len(gone)}　席を譲った {swap}　8人超の点 {(cp0>8).mean()*100:.0f}%→{(cp>8).mean()*100:.0f}%　足した組 {len(Y)}｜前 {f(c0)}｜動かした後 {f(c1)}｜足した後 {f(c2)}',flush=True)
if __name__=='__main__':
    L=[a for a in sys.argv[1:] if a in NAMES] or list(NAMES)
    if '--meate' in sys.argv: main(L,1)      # 目当てだけを足す（saki.py の後に、shimo sake へ）。敵と歩く者には触らない
    elif len(L)==1: main(L)
    else:      # 地方ごとに別の道筋で、三つずつ
        import subprocess; from concurrent.futures import ThreadPoolExecutor
        for r in L:
            p=f'{ROOT}/design/regions/{r}_yuku_ume.json'
            if os.path.exists(p): os.remove(p)
        def go(r): o=subprocess.run([sys.executable,__file__,r],capture_output=True,text=True); print(o.stdout+(o.stderr[-1500:] if o.returncode else ''),flush=True); return o.returncode
        with ThreadPoolExecutor(3) as e: rc=max(e.map(go,L))
        import teire; teire.kasanari(); sys.exit(rc)
