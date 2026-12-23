#!/usr/bin/env python3
"""「組」を作る：大きな形一つ＋敵の一組（2体）が、同じ向きで30〜60m先に、間を隠されずに見える点を増やす。katachi.py・saki.py の後、--tsugi の前に回す。
  python tools/fill/kumi.py [地方…]          今ある形のそばへ、今ある敵を動かす（敵の数は増やさない。形も足さない。灯・旗の無い組には、その土地の灯を一つ）
  python tools/fill/kumi.py --hakaru [--n 300 --seed 21]   組が見える点の割合を測るだけ
数え方：形＝高さ4m以上、遊ぶカメラで画の高さの8%以上、先が空か150m以上先。敵の組＝形から14m以内に2体以上、頭まで隠れず、画の4%以上か、空を背にするか、6m以内に灯・火・煙・旗がある。"""
import sys,os,json,math,glob,collections; import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.dirname(HERE),HERE]
import fill,mieru; from fill import N,ROOT,NAMES,PI; from scipy.spatial import cKDTree
VF=mieru.VF; D0,D1=28.,62.; REGD=ROOT+'/design/regions/'
class Mi:
    def __init__(s,W=None):
        s.S=mieru.See(W); s.W=s.S.W; s.G=[]
        for f in glob.glob(REGD+'*.json'):
            for q in json.load(open(f)).get('sites',[]):
                s.G+=[(q['x']+l['x'],q['z']+l['z']) for l in q.get('life') or [] if l.get('k') in('fire','smoke','flag') and 'x' in l]+[(q['x']+l['x'],q['z']+l['z']) for l in q.get('lights') or [] if 'x' in l and l.get('r',8)>=8]+[(q['x']+b['x'],q['z']+b['z']) for b in q.get('build') or [] if b['m'] in('banner','banner_c','torch','campfire','wind_mark','wind_mark_b','wind_mark_c','firepan','lantern_post','signal_fire')]
        s.kG=cKDTree(np.array(s.G))
    def H(s,x,z): return s.W.H(x,z)
    def rays(s,E,x,y,z,big=1):      # E(k,3) の目から (x,y,z) が見えるか
        S=s.S; d=np.hypot(E[:,0]-x,E[:,2]-z); u=np.linspace(.02,.97,34)[None,:]; X=E[:,0:1]+(x-E[:,0:1])*u; Z=E[:,2:3]+(z-E[:,2:3])*u; y=np.broadcast_to(np.asarray(y,float),d.shape); Y=E[:,1:2]+(y[:,None]-E[:,1:2])*u; ok=~(S.at(X,Z)>Y).any(1)
        if big and ok.any() and len(S.B):
            b=S.B[S.kB.query_ball_point((x,z),70)]
            if len(b): b=b[(x-b[:,0])**2+(z-b[:,1])**2>b[:,2]**2*1.3]
            if len(b): k=np.nonzero(ok)[0]; h=((X[k][:,:,None]-b[:,0])**2+(Z[k][:,:,None]-b[:,1])**2<b[:,2]**2)&(Y[k][:,:,None]<b[:,3]); ok[k]=~h.any((1,2))
        return ok
    def sky(s,E,x,y,z):
        d=np.hypot(E[:,0]-x,E[:,2]-z); t=np.r_[np.arange(3,60,4.),np.arange(60,150,8.)]; u=(d[:,None]+t)/d[:,None]; y=np.broadcast_to(np.asarray(y,float),d.shape); return ~(s.S.at(E[:,0:1]+(x-E[:,0:1])*u,E[:,2:3]+(z-E[:,2:3])*u)>E[:,1:2]+(y[:,None]-E[:,1:2])*u).any(1)
    def tall(s,E,tx,ty,tz,th):      # 形が、30〜60m先に、空へ抜けて見えるか
        d=np.hypot(E[:,0]-tx,E[:,2]-tz); n=.08*(d+4.6)*VF; ok=(d>=D0)&(d<=D1)&(th>=n); i=np.nonzero(ok)[0]
        if len(i): ok[i]=s.rays(E[i],tx,ty+th-n[i],tz)&s.sky(E[i],tx,ty+th-n[i]*.45,tz)
        return ok
    def foe(s,E,x,y,z,fh,lit):
        d=np.hypot(E[:,0]-x,E[:,2]-z); ok=s.rays(E,x,y+fh*.62,z)
        if not lit: ok&=(fh/((d+4.6)*VF)>=.04)|s.sky(E,x,y+fh*.8,z)
        return ok
    def seen(s,X,Z):      # 点ごとに、組が一つでも見えるか
        E=np.c_[X,[s.H(x,z)+2.2 for x,z in zip(X,Z)],Z]; kE=cKDTree(E[:,[0,2]]); got=np.zeros(len(E),int); S=s.S
        for T in S.T:
            i=np.array(kE.query_ball_point((T[0],T[2]),D1),int)
            if not len(i): continue
            f=[j for j in S.kF.query_ball_point((T[0],T[2]),14)]
            if len(f)<2: continue
            i=i[s.tall(E[i],*T[:4])]
            if not len(i): continue
            c=np.zeros(len(i),int)
            for j in f: x,y,z,fh=S.F[j]; c+=s.foe(E[i],x,y,z,fh,bool(s.kG.query_ball_point((x,z),6)))
            got[i]+=c>=2
        return got
def measure(n,seed):
    M=Mi(); r_={}
    for r in NAMES: X,Z=mieru.points(M.W,r,n,seed); g=M.seen(X,Z)>0; h=len(g)//2; r_[r]=round(g.mean()*100); print(f'{r:5s} 組が見える点 {g.mean()*100:.0f}%（道 {g[:h].mean()*100:.0f}%　野 {g[h:].mean()*100:.0f}%）',flush=True)
    return r_
# 組に添える灯：土地ごとに別の顔ぶれ。(名前, 部品の並び(部品,横,奥,大きさ), 炎の高さと大きさ(無ければ None), 灯の高さ, 灯の半径)
AK=dict(
 骨の皿の灯=([('whale_vert',0,0,1.1),('bones',.9,.5,1.)],(.95,.75),1.3,10),
 かがり火=([('firepan',0,0,1.25)],(2.2,.8),2.3,12), 傾いた灯り柱=([('lantern_post',0,0,1.1)],None,2.6,11), 倒れかけの灯り柱=([('lantern_post_b',0,0,1.1),('oil_jar',.7,.3,1.2)],None,2.4,11),
 迷わせ灯=([('lantern_string',0,0,1.)],None,1.9,11), 鐘守の提灯=([('bell_gate',0,0,1.25),('v_akari_3',.1,.2,1.5)],None,.6,9), 松明の番い=([('torch',-.5,0,1.1),('torch',.6,.3,.9)],(2.3,.45),2.3,11), 一本松明=([('torch',0,0,1.),('sack_stack',.9,.2,.8)],(2.1,.45),2.1,10),
 煮炊きの火=([('hearth_pot',0,0,1.2),('stool_pair',1.1,.4,1.)],(.35,.6),.7,10), 棺の灯=([('coffin_trestle',0,0,1.),('candles',0,.1,1.4)],(.95,.35),1.1,9), 壊れた灯の山=([('lamp_broken',.4,.2,1.4),('v_akari_1',0,0,1.6),('v_akari_2',-.6,.3,1.6)],(.6,.4),.8,9), 祭壇の灯=([('shrine_small',0,0,1.5),('candle',.7,.4,1.8)],(1.2,.35),1.2,9))
AKR=dict(shio='骨の皿の灯 倒れかけの灯り柱 かがり火 迷わせ灯 壊れた灯の山',ashi='鐘守の提灯 迷わせ灯 一本松明 傾いた灯り柱 祭壇の灯',oto='傾いた灯り柱 棺の灯 かがり火 壊れた灯の山 祭壇の灯',kuro='かがり火 煮炊きの火 松明の番い 倒れかけの灯り柱 棺の灯',sake='迷わせ灯 祭壇の灯 傾いた灯り柱 骨の皿の灯 鐘守の提灯',shimo='松明の番い 煮炊きの火 かがり火 棺の灯 倒れかけの灯り柱')
def free(f,q=None):      # 動かせる者。物の仕事・歩く道の者は、三人以上の場面からだけ（仕事と道は外す）
    return f.get('y') is None and not f.get('perch') and not f.get('tide') and (not f.get('job') and not f.get('path') or q is not None and len(q['foes'])>=3)
def run(regs):
    M=Mi(); W,S=M.W,M.S
    J={f:json.load(open(f)) for f in glob.glob(REGD+'*_ume.json') if not any(q in f for q in('_michi_','_hashi_'))}; ALL=[(f,q) for f in J for q in J[f]['sites']]
    PA=np.array([(q['x']+b['x'],q['z']+b['z'],max(W.size[b['m']][0],W.size[b['m']][2])*b.get('s',1)*(.45 if b['m'] not in fill.TREE else .12)) for f in glob.glob(REGD+'*.json') for q in json.load(open(f)).get('sites',[]) for b in q.get('build') or [] if b['m'] in W.col and b['m'] in W.size]); kA=cKDTree(PA[:,:2])
    F=[[q,e,q['x']+e['x'],q['z']+e['z']] for _,q in ALL for e in q.get('foes') or []]; A=np.array([[a[0],a[2]] for a in S.F])      # A＝全部の敵（手置きも）
    def ok_at(x,z):
        if max(abs(x),abs(z))>2480 or fill.SHIMA(x,z): return False
        j,i=W.ij(x,z); g=W.H(x,z)
        return math.hypot(W.H(x+1.5,z)-W.H(x-1.5,z),W.H(x,z+1.5)-W.H(x,z-1.5))/3<.55 and float(W.high[j,i])<g-.1 and not any(math.hypot(PA[k][0]-x,PA[k][1]-z)<PA[k][2]+.6 for k in kA.query_ball_point((x,z),12))
    for r in regs:
        X,Z=mieru.points(W,r,6000,555); PY=np.array([W.H(x,z)+2.2 for x,z in zip(X,Z)]); E=np.c_[X,PY,Z]; kE=cKDTree(E[:,[0,2]]); cp=np.array([len(k) for k in cKDTree(A).query_ball_point(E[:,[0,2]],75)]); got=M.seen(X,Z)>0; g0=got.mean(); ring=lambda x,z:np.array(kE.query_ball_point((x,z),75),int)
        forms=[]
        for f,q in ALL:
            if W.reg8[W.ij(q['x'],q['z'])]!=NAMES.index(r): continue
            L=[(W.size[b['m']][1]*b.get('s',1),b) for b in q.get('build') or [] if b['m'] in W.size and W.size[b['m']][1]*b.get('s',1)>=4 and max(W.size[b['m']][0],W.size[b['m']][2])*b.get('s',1)>=1]
            if not L: continue
            h,b=max(L,key=lambda t:t[0]); tx,tz=q['x']+b['x'],q['z']+b['z']; ty=W.H(q['x'],q['z'])+(b.get('y') or 0) if b.get('y') is not None else W.H(tx,tz); i=np.array(kE.query_ball_point((tx,tz),D1),int)
            if not len(i): continue
            i=i[M.tall(E[i],tx,ty,tz,h)]
            if len(i)>=3: forms.append([q,tx,tz,i,max(W.size[b['m']][0],W.size[b['m']][2])*b.get('s',1)*.5])
        for q,tx,tz,i,rad in forms:
            L_=[t for t in F if math.hypot(t[2]-tx,t[3]-tz)<14]
            if len(L_)>=2 and got[i].sum()>=3:
                for t in L_: t[1]['_k']=1
        akl=[]; akn=collections.Counter(); made=moved=torch=0; why=collections.Counter(); left=forms[:]
        while left:
            left.sort(key=lambda t:-(~got[t[3]]).sum()); q,tx,tz,i,rad=left.pop(0); i=i[~got[i]]
            if len(i)<3: break
            ax=math.atan2(X[i].mean()-tx,Z[i].mean()-tz); best=None
            for rr in(rad+1.6,rad+3.4,rad+5.6):
                if rr>12: continue
                for a in ax+np.arange(-4,5)*.42:
                    x,z=tx+math.sin(a)*rr,tz+math.cos(a)*rr
                    if not ok_at(x,z): continue
                    for sg in(1,-1):
                        x2,z2=x+math.cos(a)*2.3*sg,z-math.sin(a)*2.3*sg
                        if ok_at(x2,z2): break
                    else: continue
                    v=M.rays(E[i],x,W.H(x,z)+1.1,z)&M.rays(E[i],x2,W.H(x2,z2)+1.1,z2); sk=M.sky(E[i],x,W.H(x,z)+1.4,z); s_=v.sum()+.25*(v&sk).sum()
                    if best is None or s_>best[0]: best=(s_,x,z,x2,z2,v,a)
            if not best or best[5].sum()<3: why['見える立ち所が無い']+=1; continue
            _,x,z,x2,z2,v,a=best; near=sorted((math.hypot(t[2]-x,t[3]-z)-(60 if t[0] is q else 0)+(45 if t[1].get('job') or t[1].get('path') else 0),n) for n,t in enumerate(F) if free(t[1],t[0]) and (t[0] is q or t[0].get('sc','')[:2]!='仕事') and math.hypot(t[2]-x,t[3]-z)<190 and (t[0] is q or len(t[0]['foes'])>=2) and not t[1].get('_k')); pick=[]
            for _,n in near:
                t=F[n]
                if t[0] is not q and sum(F[p][0] is t[0] for p in pick)+1>=len(t[0]['foes']): continue
                if t[1]['k'] in('giant',): continue
                i0,i1=ring(t[2],t[3]),ring(x,z); cp[i0]-=1; over=(cp[i1]>7).sum(); cp[i0]+=1
                if over>(cp[i0]>7).sum(): continue
                pick.append(n)
                if len(pick)==2: break
            if len(pick)<2: why['動かせる敵が居ない']+=1; continue
            for n,(px,pz) in zip(pick,((x,z),(x2,z2))):
                s0,e=F[n][0],F[n][1]; k=int(np.argmin(np.hypot(A[:,0]-F[n][2],A[:,1]-F[n][3]))); cp[ring(F[n][2],F[n][3])]-=1; cp[ring(px,pz)]+=1; A[k]=px,pz; s0['foes'].remove(e); e.pop('job',None); e.pop('path',None); e.update(x=round(px-q['x'],2),z=round(pz-q['z'],2),a=round((a+(.5 if n==pick[0] else -.9))%(2*PI),2),_k=1)
                if s0 is not q: e['role']=('形の下で、道の方を見張る' if n==pick[0] else '見張りと低い声で話している')
                q.setdefault('foes',[]).append(e); F[n][0]=q; F[n][2:]=[px,pz]; moved+=1
            if not M.kG.query_ball_point((x,z),6):      # 灯・旗が近くに無い組には、その土地の灯を一つ（同じ灯は、いちばん遠い物から選ぶ）
                for da in(2.4,-2.4,PI,1.7,-1.7):
                    lx,lz=x+math.sin(a+da)*2.,z+math.cos(a+da)*2.
                    if not ok_at(lx,lz) or math.hypot(lx-x2,lz-z2)<1.1: continue
                    far=lambda n_:min([math.hypot(lx-u,lz-w) for m_,u,w in akl if m_==n_] or [9e3]); nm=max(AKR[r].split(),key=lambda n_:(min(far(n_),700),-akn[n_])); parts,fire,ly,lr=AK[nm]
                    if far(nm)<260: break
                    c_,s_n=math.cos(a),math.sin(a)
                    for m_,u,w,k_ in parts:
                        px,pz=lx+u*c_+w*s_n,lz-u*s_n+w*c_
                        if m_ in W.size: q['build'].append(dict(m=m_,x=round(px-q['x'],2),z=round(pz-q['z'],2),a=round((a+u)%(2*PI),2),**({'s':k_} if k_!=1 else {})))
                    if fire: q.setdefault('life',[]).append(dict(k='fire',x=round(lx-q['x'],2),z=round(lz-q['z'],2),y=fire[0],s=fire[1]))
                    q.setdefault('lights',[]).append(dict(x=round(lx-q['x'],2),z=round(lz-q['z'],2),y=ly,r=lr,c=[1,.52,.2])); akl.append((nm,lx,lz)); akn[nm]+=1; torch+=1; break
            got[i[v]]=True; made+=1
        for q,*_ in F: [e.pop('_k',None) for e in q['foes']]
        print(f'{r}　形 {len(forms)}　作った組 {made}　動かした敵 {moved}　灯 {torch} {dict(akn)}　選ぶ点での値 {g0*100:.0f}%→{got.mean()*100:.0f}%　できなかった訳 {dict(why)}',flush=True)
    for f in J: json.dump(J[f],open(f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(f+'.t',f)
if __name__=='__main__':
    A_=sys.argv[1:]; g=lambda n,d:next((b for a,b in zip(A_,A_[1:]) if a==n),d)
    if '--hakaru' in A_: measure(int(g('--n',300)),int(g('--seed',21)))
    else: run([a for a in A_ if a in NAMES] or list(NAMES))
