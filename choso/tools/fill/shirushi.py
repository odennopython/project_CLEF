#!/usr/bin/env python3
"""組の頭に、旗持ち（kaname:hata）・灯持ち（kaname:akari）の印を付ける（敵の班の game/js/shirushi.js）。敵は増やさない。kumi2.py の後に回す。
  python tools/fill/shirushi.py [地方…]
決まり：三組に一組まで。印どうしは KAN m 以上離す。旗は、空を背にする高みだけ（周り32mより2.5m以上高い）。灯はそれ以外。
・屋外だけ：頭の上5m・周り2.2mに物が無い。14m以内・高さの差7m以内に、人の仲間が二人以上
・遊び：灯は「遠くから見えて、避けるか先に倒すかを選べる」所を先に選ぶ。道の点から35〜70mで玉が見え、組に気づかれずに回り込める道がある所（回り道あり。31m、射手の居る組は38m より近い所は、岩や丘で見通しが切れるか、高さが9m以上違う所だけを通る）。土地ごとに必ず一つは作る。無ければ、その事を書き出す
・灯持ちの組に置いてある灯は外す（地面を照らす灯は、同時に四つまで）。忘れ村と、合格して固定した場面には付けない"""
import sys,os,json,math,glob,collections; import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.dirname(HERE),HERE]
import fill,mieru,kumi; from fill import ROOT,NAMES; from scipy.spatial import cKDTree; from scipy.ndimage import label
KAN=dict(shio=170,ashi=170,oto=150,kuro=150,sake=160,shimo=170); HITO={'axe','spear','elite','resident','archer','knight'}; REGD=ROOT+'/design/regions/'; MAWARI=(31.,38.)      # 灯の下の者が気づく距離（敵の班の測り。平らで遮る物なし）。後ろは射手の居る組
def main(regs):
    M=kumi.Mi(); W=M.W; J={f:json.load(open(f)) for f in glob.glob(REGD+'*.json')}; SZ=W.size; P=[]; H=[]
    for f,j in J.items():
        for q in j.get('sites',[]) if isinstance(j,dict) else []:
            y0=W.H(q['x'],q['z'])
            for b in q.get('build') or []:
                s=SZ.get(b['m'])
                if s and s[1]*b.get('s',1)>1.2: P.append((q['x']+b['x'],q['z']+b['z'],max(s[0],s[2])*b.get('s',1)*(.42 if b['m'] not in fill.TREE else .3)))
            for e in q.get('foes') or []:
                if e['k'] in HITO: H.append((q['x']+e['x'],q['z']+e['z'],y0+e['y'] if e.get('y') is not None else W.H(q['x']+e['x'],q['z']+e['z']),f,q,e))
    P=np.array(P); kP=cKDTree(P[:,:2]); A=np.array([h[:3] for h in H]); kH=cKDTree(A[:,:2]); done=[]; tot=collections.Counter(); walk=(W.sl<36)&(W.high<W.h+1.1); road=W.path>.3
    def mawari(x,z,view,far):      # 見える点から、気づかれない所だけを通って、組の向こう側の道へ出られるか（200m四方の中で）
        j,i=W.ij(x,z); R=50; lim=MAWARI[bool(far)]; j0,i0=j-R,i-R
        if j0<0 or i0<0 or j+R>=W.h.shape[0] or i+R>=W.h.shape[1]: return False
        s=np.s_[j0:j+R+1,i0:i+R+1]; g=walk[s].copy(); a,b=np.mgrid[-R:R+1,-R:R+1]; d=np.hypot(a,b)*2; n_=np.argwhere(g&(d<lim)&(d>1)); y0=W.H(x,z); hh=W.h[s][n_[:,0],n_[:,1]]; E_=np.c_[x+(n_[:,1]-R)*2.,hh+1.5,z+(n_[:,0]-R)*2.]; bad=M.rays(E_,x,y0+1.6,z)&(np.abs(hh-y0)<9) if len(n_) else np.zeros(0,bool); g[d<6]=0; g[n_[bad,0],n_[bad,1]]=0; L,_=label(g,np.ones((3,3))); rd=road[s]&g&(d>30)
        for px,pz in view:
            pj,pi=W.ij(px,pz); u,v=pj-j0,pi-i0
            if not(0<=u<=2*R and 0<=v<=2*R) or not L[u,v]: continue
            if (rd&(L==L[u,v])&((a*(pj-j)+b*(pi-i))<0)).any(): return True      # 反対側の道
        return False
    for r in regs:
        X,Z=mieru.points(W,r,14000,2323); E=np.c_[X,[W.H(x,z)+2.2 for x,z in zip(X,Z)],Z]; kE=cKDTree(E[:,[0,2]]); C=[]; why=collections.Counter(); grp=0; seen=np.zeros(len(H),bool)
        for n,(x,z,y,f,q,e) in enumerate(H):
            if W.reg8[W.ij(x,z)]!=NAMES.index(r): continue
            m=[i for i in kH.query_ball_point((x,z),14) if i!=n and abs(A[i,2]-y)<7]
            if len(m)>=1 and not seen[n]: grp+=1; seen[[n]+m]=1
            if not f.endswith('_ume.json') or '_michi_' in f or len(m)<2 or e.get('y') is not None or e.get('perch') or e.get('kaname') or fill.SHIMA(x,z): continue
            t=q['id'].rsplit('_',1)[-1]
            if t[:1]=='k' and t[1:].isdigit(): continue
            # 立ち所：今の所か、5m以内の、周り2.2mが空いて、ゆるく、水の外の所（仕事中の者は、仕事を置いて印を持つ）
            def aki(u,v): return not any(math.hypot(P[i,0]-u,P[i,1]-v)<P[i,2]+2.2 for i in kP.query_ball_point((u,v),14)) and math.hypot(W.H(u+1.5,v)-W.H(u-1.5,v),W.H(u,v+1.5)-W.H(u,v-1.5))/3<.5 and float(W.high[W.ij(u,v)])<W.H(u,v)-.1
            at=next(((u,v) for d_ in(0,1.8,3.2,5.) for b in(np.arange(10)*.628 if d_ else(0,)) for u,v in [(x+math.sin(b)*d_,z+math.cos(b)*d_)] if aki(u,v)),None)
            if at is None: why['周りが空かない']+=1; continue
            x,z=at; y=W.H(x,z)
            i=np.array(kE.query_ball_point((x,z),70),int)
            if not len(i): why['点が無い']+=1; continue
            d=np.hypot(X[i]-x,Z[i]-z); i=i[d>35]
            if not len(i): continue
            ok=i[M.rays(E[i],x,y+3.2,z)]
            if len(ok)<3: why['遠くから見えない']+=1; continue
            rise=y-np.mean([W.H(x+math.sin(b)*32,z+math.cos(b)*32) for b in np.arange(12)*math.pi/6]); sk=float(M.sky(E[ok],x,y+3.4,z).mean()); C.append((n,len(ok),rise,sk,ok[:40],at))
        c=collections.Counter(); cap=grp//3; D=[]
        AT={}
        for n,v,rise,sk,ok,at in C:
            x,z=at; AT[n]=at; hata=rise>2.5 and sk>.6; mw=mawari(x,z,list(zip(X[ok],Z[ok]))[:12],any(H[i][5]['k']=='archer' for i in kH.query_ball_point((x,z),14))); D.append((mw,min(v,40)*(1.4 if hata else 1.),n,hata))
        D.sort(key=lambda t:(-t[0],-t[1])); nh=0
        for mw,s,n,hata in D:
            if sum(c[k] for k in('旗','灯'))>=cap: break
            f,q,e=H[n][3:]; x,z=AT[n]
            if any(math.hypot(x-a,z-b)<KAN[r] for a,b in done): continue
            k='旗' if hata and c['旗']<=c['灯']+3 else '灯'; e['kaname']={'旗':'hata','灯':'akari'}[k]; mv=math.hypot(x-H[n][0],z-H[n][1])>.5
            if mv: e.update(x=round(x-q['x'],2),z=round(z-q['z'],2)); e.pop('job',None); c['少し動いた']+=1
            done.append((x,z)); c[k]+=1; c[k+'・回り道あり']+=mw
            if k=='灯' and q.get('lights'):
                L=[l for l in q['lights'] if math.hypot(q['x']+l['x']-x,q['z']+l['z']-z)<7]
                if L: q['lights']=[l for l in q['lights'] if l not in L]; c['外した灯']+=len(L)
        print(r,'組',grp,'印を付けられる者',len(C),'付けられない訳',dict(why),dict(c),'' if c['灯・回り道あり'] else '★回り道のある灯が一つも無い',flush=True)
    for f,j in J.items():
        if f.endswith('_ume.json') and json.dumps(j)!=json.dumps(json.load(open(f))): json.dump(j,open(f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(f+'.t',f)
if __name__=='__main__': main([a for a in sys.argv[1:] if a in NAMES] or list(NAMES))
