#!/usr/bin/env python3
"""「組」を、画と同じ見え方で作り直す（kumi.py の見え方の計算は、画と合わなかった。便3の12枚中2枚）。
  python tools/fill/kumi2.py <焼いた根> [地方…] [--n 7]      今居る敵の立ち所だけを、*_ume.json に書く。敵は増やさない。形も部品も動かさない（灯の無い組に、その土地の灯を足す事だけある）
見え方：焼いた世界を遊ぶカメラから写し（utsusu.py）、線は kotae.py と同じ物を使う。
立ち所の決まり：
 ・組の二人は、その形に合う仕事をしている（SHIGOTO）。棒立ちで並べない。一人は手を動かし、一人は別の向きを見る
 ・寄る道：14m先の輪に、組から見えない所が二つ以上ある（隠れて寄れる）所を先に選ぶ
 ・空の線の上に立つ組は、三つに一つまで
 ・相手が足りない時は、75m以内の一人仕事の者を呼ぶ（五分の一まで。空いた仕事場は片づける）
 ・合格して固定した場面（kotei.py）には触らない。どの場面も、敵を0にしない
 ・よそから移すのは、どの点からも読めない敵だけ。土地ごとに、その四分の一まで（隠れていて現れる敵を残す）。一つの場面から一人まで。場面を空にしない"""
import sys,os,json,math,glob,collections; import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.dirname(HERE),HERE]
import fill,mieru,kumi,utsusu,kotae; from fill import ROOT,NAMES,PI; from scipy.spatial import cKDTree
REGD=ROOT+'/design/regions/'; W_,H_=422,195
# 形の部品ごとの仕事：(一人目の仕事, 役の文, 二人目の仕事, 役の文)。仕事の名は life.js の job
SHIGOTO={
 'giant_anchor':('dig','錨の爪の下を掘り、鎖を探す','watch','掘る者の背で、来る者を数える'),'whale_rib':('net','肋に網を張り、干した肉を守る','loot','骨の根もとの脂を掻き取る'),'whale_jaw_gate':('cairn','門の足もとに、通った者の数だけ石を積む','watch','門の口に立ち、通る者を止める'),
 'pine_dead':('chop','枯れ松の根を割り、倒そうとしている','watch','倒れる向きを見ている'),'tree_a':('chop','古木の根を割る','sit','切り口に腰を下ろし、交代を待つ'),'tree_b':('chop','二股の枝を落とす','loot','落ちた枝を集める'),'tree_c':('chop','枯れ木を割る','watch','木の向こうの道を見る'),
 'salt_pillar':('chop','塩の柱を欠き、袋に詰める','watch','欠く音に寄る者を待つ'),'salt_pillar_c':('chop','塩の柱の根を欠く','loot','落ちた塩を拾う'),'shio_yama':('dig','塩の山を掻き崩す','watch','崩れる塩の下から人が出るのを待つ'),
 'watch_wood':('chop','物見の脚を直す','watch','物見の下で、交代の刻を待つ'),'watch_wood_b':('chop','落ちた梯子の段を割り直す','watch','上に残した者の合図を待つ'),'watch_ruin':('cairn','塔の崩れた口を石で塞ぐ','watch','塞ぎ残した口に立つ'),'watch_ruin_b':('cairn','崩れた石を積み直す','sit','積み終わるのを待つ'),
 'viaduct_arch':('cairn','落ちた迫り石を積み直す','watch','橋の上から落ちる物を見張る'),'pier_broken':('cairn','橋脚の割れ目に石を詰める','watch','橋の無い橋で、渡る者を待つ'),'root_arch':('chop','根を割り、門を広げる','watch','門の下に立つ'),'statue':('cairn','像の足もとに石を供える','sit','像の足もとに座り、顔を上げない'),
 'ice_spire':('chop','氷を割る。中の影と同じ形に腕を上げる','watch','割れ目から出て来る物を待つ'),'ho_zori':('chop','橇の折れた足を継ぐ','watch','綱を肩に、出る合図を待つ'),'yuki_goya':('dig','戸口の雪を掻く','sit','掻き出された雪に腰を下ろす'),
 'ookane':('dig','落ちた鐘の縁を掘り起こす','watch','鐘の中へ耳を向けている'),'fune_haka':('dig','次の舟を立てる穴を掘る','sit','穴の深さが足りるのを待つ'),'yake_ato':('loot','灰の中から鍋を探す','watch','煙突の陰で、戻って来る家の者を待つ'),'yotsude':('net','四手網の破れを繕う','watch','網を上げる刻を待つ'),
 'ori_bashira':('watch','檻の中の者に、同じ事を尋ねる','sit','檻の番。鍵を膝に置いている'),'nageishi':('chop','折れた腕木を削り直す','dig','次に投げる石を掘り出す'),'seme_yagura':('dig','車輪の砂を掘る','watch','櫓の陰から、もう無い城を見ている'),'ro_entotsu':('chop','炉へくべる薪を割る','watch','火の色を見て、次の薪を待つ'),'chain_post':('chop','鎖の輪を叩き、鳴らない輪を探す','watch','鳴る音の数を数える'),'gantry':('chop','渡りの脚を割って薪にする','watch','渡りの端から落ちる荷を待つ'),
 'citywall_ruin':('cairn','壁の割れ目を石で塞ぐ','watch','塞ぐ前に来た者を止める'),'citywall':('cairn','壁の根に石を足す','watch','門の刻を待つ'),'roof_ruin':('loot','落ちた瓦の下を漁る','watch','屋根の下の物音を聞く'),'wall':('cairn','崩れた窓を石で塞ぐ','watch','窓の奥を見張る'),'wall_b':('cairn','窓を石で塞ぐ','watch','窓の火の跡を見ている'),'wall_c':('sit','布の像の前で動かない','watch','像の布の下を覗く'),'stack_b':('chop','岩に手掛かりを刻む','watch','上の巣を見上げる'),'hata_bashira':('net','裂けた布を綱へ結び直す','watch','布の向きで風を読む')}
HOKA=[('dig','形の影の下を掘り、埋めた物を探す','watch','掘る者に背を向け、道を見る'),('cairn','寄った印に石を積む','watch','積む数を間違えないか見ている'),('loot','前に来た者の荷を漁る','watch','荷の持ち主が戻るのを待つ'),('sit','形にもたれて座り、動かない','watch','座る者が起きるのを待っている')]
def main(root,regs,npt,dry=0):
    M=kumi.Mi(); W=M.W; U=utsusu.Sekai(root,ROOT); kotae.prep(U,ROOT); J={f:json.load(open(f)) for f in glob.glob(REGD+'*_ume.json') if not any(q in f for q in('_michi_','_hashi_'))}; ALL=[(f,q) for f in J for q in J[f]['sites']]
    PA=np.array([(q['x']+b['x'],q['z']+b['z'],max(W.size[b['m']][0],W.size[b['m']][2])*b.get('s',1)*(.45 if b['m'] not in fill.TREE else .12)) for f in glob.glob(REGD+'*.json') for q in json.load(open(f)).get('sites',[]) for b in q.get('build') or [] if b['m'] in W.col and b['m'] in W.size]); kA=cKDTree(PA[:,:2]); SX=cKDTree(np.array([(q['x'],q['z']) for _,q in ALL]))
    F=[[q,e,q['x']+e['x'],q['z']+e['z']] for _,q in ALL for e in q.get('foes') or []]; A=np.array([[a[0],a[2]] for a in U.F]); kU=cKDTree(A)      # A＝全部の敵（手置きも）
    def ok_at(x,z):
        if max(abs(x),abs(z))>2480 or fill.SHIMA(x,z): return False
        j,i=W.ij(x,z); return math.hypot(W.H(x+1.5,z)-W.H(x-1.5,z),W.H(x,z+1.5)-W.H(x,z-1.5))/3<.5 and float(W.high[j,i])<W.H(x,z)-.1 and not any(math.hypot(PA[k][0]-x,PA[k][1]-z)<PA[k][2]+.6 for k in kA.query_ball_point((x,z),12))
    KOID=lambda q: q['id'].rsplit('_',1)[-1][:1]=='k' and q['id'].rsplit('_',1)[-1][1:].isdigit(); KO=cKDTree(np.array([(q['x'],q['z']) for _,q in ALL if KOID(q)] or [(9e5,9e5)]))      # 合格して固定した場面（kotei.py）は、敵も形も触らない
    for r in regs:
        dark=r=='kuro'; X,Z=mieru.points(W,r,16000,4111); rng=np.random.default_rng(97); kP=cKDTree(np.c_[X,Z]); FV=collections.defaultdict(list); rd=collections.Counter()
        # 見る形：高さ4m以上の部品を、45m に一つ（高い物から）。それぞれを、20〜58m 離れた道・野の点 npt 個から見る
        I_=np.nonzero((U.hh>=4)&(U.rr<=30)&(np.abs(U.C[:,0])<2480)&(np.abs(U.C[:,2])<2480))[0]; I_=[k for k in I_ if W.reg8[W.ij(U.C[k,0],U.C[k,2])]==NAMES.index(r)]; I_.sort(key=lambda k:-min(U.hh[k],16)+rng.uniform(0,3)); keep=[]; cell=collections.defaultdict(list)
        for k in I_:
            x,z=U.C[k,0],U.C[k,2]; c=(int(x//45),int(z//45))
            if any(math.hypot(x-U.C[q,0],z-U.C[q,2])<45 for a in(-1,0,1) for b in(-1,0,1) for q in cell[c[0]+a,c[1]+b]) or not SX.query_ball_point((x,z),30): continue
            cell[c].append(k); keep.append(k)
        got=np.zeros(len(X),int); wt=np.r_[np.full(8000,2. if r in('shimo','sake') else 1.2),np.full(8000,1.)]; seenp=set()      # 点の重み：道を先に。霜と裂け目は、道の点がいちばん低いので、さらに重く
        for j in keep:
            c=U.C[j]; ii=[i for i in kP.query_ball_point((c[0],c[2]),58) if math.hypot(X[i]-c[0],Z[i]-c[2])>20]
            if len(ii)<3: continue
            for n in rng.choice(ii,min(npt,len(ii)),replace=False):
                x,z=X[n],Z[n]; yaw=math.atan2(c[0]-x,c[2]-z)+rng.uniform(-.55,.55); g,fo,fm,ku=kotae.look(U,x,z,yaw,dark); rd.update([f['i'] for f in fo]); seenp.add(int(n)); got[n]|=bool(ku)
                if not any(q==j for q,_ in fm): continue
                e=g['e']; c1=np.array([c[0],c[1]+1,c[2]])-e; cp_=math.cos(.05); dr=np.array([math.sin(yaw)*cp_,-math.sin(.05),math.cos(yaw)*cp_]); rt=np.array([-math.cos(yaw),0,math.sin(yaw)]); Rm=np.stack([rt,np.cross(rt,dr),dr]); q=Rm@c1; TX=utsusu.TY*W_/H_; uu=(q[0]/(q[2]*TX)*.5+.5)*W_; vv=(.5-q[1]/(q[2]*utsusu.TY)*.5)*H_; hw=int(15/(q[2]*TX)*W_*.5)+3; hh=int(9/(q[2]*utsusu.TY)*H_*.5)+3
                a0,a1,b0,b1=max(0,int(uu)-hw),min(W_,int(uu)+hw),max(0,int(vv)-hh),min(H_,int(vv)+hh)
                if a1-a0<4 or b1-b0<4: continue
                FV[j].append((int(n),e,Rm,a0,b0,g['Z'][b0:b1,a0:a1].astype(np.float32).copy(),(g['ID'][b0:b1,a0:a1]==-1).copy()))
        SN=np.array(sorted(seenp))
        g0=got[SN].mean(); X6,Z6=mieru.points(W,r,6000,555); k6=cKDTree(np.c_[X6,Z6]); cp=np.array([len(k) for k in cKDTree(A).query_ball_point(np.c_[X6,Z6],75)]); ring=lambda x,z:np.array(k6.query_ball_point((x,z),75),int)
        def px(v,x,y,z,h):      # その目から、背 h の体が何画素（844×390 の画で）見えるか。空を背にした割合も
            n,e,Rm,a0,b0,Zb,sk=v; q=Rm@(np.array([x,y,z])-e); t=Rm@(np.array([x,y+h,z])-e)
            if q[2]<2: return 0,0.
            TX=utsusu.TY*W_/H_; u=(q[0]/(q[2]*TX)*.5+.5)*W_-a0; y1=(.5-q[1]/(q[2]*utsusu.TY)*.5)*H_-b0; y_0=(.5-t[1]/(t[2]*utsusu.TY)*.5)*H_-b0; w=.27*(y1-y_0)*1.78/max(h,.6); i0,i1,j0,j1=int(round(u-w/2)),int(round(u+w/2)),int(round(y_0)),int(round(y1)); i1=max(i1,i0+1)
            if i0<0 or j0<0 or i1>Zb.shape[1] or j1>Zb.shape[0] or j1<=j0: return 0,0.
            b=Zb[j0:j1,i0:i1]<1/q[2]; return float(b.sum())*4*.85,float((sk[j0:j1,i0:i1]&b).sum()/max(1,b.sum()))
        # 動かしてよい敵：読めた事の無い者（隠れ）と、形のすぐそばの者
        near_=lambda f:kU.query((f[2],f[3])); hid=[]
        for n_,f in enumerate(F):
            if W.reg8[W.ij(f[2],f[3])]!=NAMES.index(r): continue
            d,i=near_(f); f_=dict(read=rd.get(int(i),0) if d<1 else 0); F[n_]=f[:4]+[f_]
            if not f_['read'] and kumi.free(f[1],f[0]) and len(f[0]['foes'])>=2: hid.append(n_)
        cap=int(len(hid)*.25); yk=0; gone_=[]; ycap=sum(1 for q in ALL if str(q[1].get('sc','')).startswith('仕事') and W.reg8[W.ij(q[1]['x'],q[1]['z'])]==NAMES.index(r))//5; took=0; tk=set(); usedsite=set(); forms=[]; made=moved=lamp=sky_=0; why=collections.Counter(); jobs=collections.Counter(); akl=[]; akn=collections.Counter(); dist=[]
        for j,L in FV.items(): forms.append((j,L))
        left=dict(forms)
        while left:
            j=max(left,key=lambda j:sum(wt[n] for n in {v[0] for v in left[j]} if not got[n])); L=left.pop(j); L=[v for v in L if not got[v[0]]]
            if len({v[0] for v in L})<2:
                if not left: break
                continue
            cx,cz=U.C[j,0],U.C[j,2]; rad=min(U.rr[j]*.55,7.); nm=U.kn[U.k[j]]; j1,t1,j2,t2=SHIGOTO.get(nm) or SHIGOTO.get(nm.rsplit('_',1)[0]) or HOKA[made%len(HOKA)]; h1,h2=1.78*kotae.LOW.get(j1,1),1.78*kotae.LOW.get(j2,1); best=None; mx=np.mean([v[1][0] for v in L]),np.mean([v[1][2] for v in L]); ax=math.atan2(mx[0]-cx,mx[1]-cz); lit=bool(U.kG.query_ball_point((cx,cz),6))
            for rr in(rad+1.4,rad+3.2,rad+5.4):
                for a in ax+np.arange(-5,6)*.38:
                    x,z=cx+math.sin(a)*rr,cz+math.cos(a)*rr
                    if not ok_at(x,z): continue
                    for w2,s2 in((2.6,1),(2.6,-1),(3.6,1)):      # 二人目は横へ、少し奥に
                        x2,z2=x+math.cos(a)*w2*s2-math.sin(a)*.9,z-math.sin(a)*w2*s2-math.cos(a)*.9
                        if ok_at(x2,z2): break
                    else: continue
                    ns=set(); sk=[]; y,y2=U.H(x,z),U.H(x2,z2)
                    for v in L:
                        p,s=px(v,x,y,z,h1); q,s_=px(v,x2,y2,z2,h2); nd=lambda s:(70 if dark else 38) if lit or 1 else 70      # 灯は後で足せるので、灯のある線で見る
                        if p>=nd(s) and q>=nd(s_): ns.add(v[0]); sk.append((s+s_)/2)
                    if len(ns)<2: continue
                    # 寄る道：14m の輪の16点のうち、組から見えない所の数
                    R_=np.array([[x+math.sin(b)*14,W.H(x+math.sin(b)*14,z+math.cos(b)*14)+1.,z+math.cos(b)*14] for b in np.arange(16)*PI/8]); hi=int((~M.rays(R_,x,y+1.4,z)).sum()); s_=float(np.mean(sk)); sc=sum(wt[n] for n in ns)*(1. if hi>=2 else .55)*(1. if s_<.4 or sky_<=made/3. else .3)
                    if best is None or sc>best[0]: best=(sc,x,z,x2,z2,ns,a,s_,hi)
            if not best or best[0]<2: why['読める立ち所が無い']+=1; continue
            sc,x,z,x2,z2,ns,a,s_,hi=best; d_,si=SX.query((x,z)); q=ALL[int(si)][1]
            if KO.query((x,z))[0]<34: why['合格した場面のそば']+=1; continue
            if d_>40: why['書き込む場面が遠い']+=1; continue
            pick=[]
            cand=sorted((math.hypot(f[2]-x,f[3]-z),n_) for n_,f in enumerate(F) if len(f)>4 and n_ not in tk and math.hypot(f[2]-x,f[3]-z)<170 and f[1]['k']!='giant' and not KOID(f[0]) and kumi.free(f[1],f[0]) and (math.hypot(f[2]-cx,f[3]-cz)<14+rad or not f[4]['read']))
            for d,n_ in cand:
                f=F[n_]; own=math.hypot(f[2]-cx,f[3]-cz)<14+rad
                if f[0] is not q and len(f[0]['foes'])-sum(F[p][0] is f[0] for p in pick)<2: continue      # 場面を空にしない
                if not own and (took>=cap or id(f[0]) in usedsite or len(f[0]['foes'])<2 or len(f[0]['foes'])-sum(F[p][0] is f[0] for p in pick)<2): continue
                i0,i1=ring(f[2],f[3]),ring(x,z); cp[i0]-=1; over=np.maximum(cp[i1]+1-8,0).sum()-np.maximum(cp[i1]-8,0).sum(); cp[i0]+=1; un=np.maximum(cp[i0]-8,0).sum()-np.maximum(cp[i0]-1-8,0).sum()
                if over>un: continue
                pick.append(n_)
                if len(pick)==2: break
            if len(pick)<2:      # 足りない分は、75m以内で一人で仕事をしている者（shigoto.py）を、組の相手に呼ぶ。土地ごとに五分の一まで
                for d,n_ in sorted((math.hypot(f[2]-x,f[3]-z),n_) for n_,f in enumerate(F) if len(f)>4 and n_ not in tk and str(f[0].get('sc','')).startswith('仕事') and len(f[0]['foes'])==1 and fill.body(f[1]['k'])=='soldier' and math.hypot(f[2]-x,f[3]-z)<75):
                    if len(pick)>=2 or yk>=ycap: break
                    pick.append(n_); yk+=1; gone_.append(id(F[n_][0]))
            if len(pick)<2: why['動かせる敵が居ない']+=1; continue
            for n_,(px_,pz_),jb,tx,fa in zip(pick,((x,z),(x2,z2)),(j1,j2),(t1,t2),(math.atan2(cx-x,cz-z),a+(.6 if made%2 else -.6))):
                f=F[n_]; e=f[1]; own=math.hypot(f[2]-cx,f[3]-cz)<14+rad
                if id(f[0]) in gone_: dist.append(math.hypot(f[2]-px_,f[3]-pz_))
                elif not own: took+=1; usedsite.add(id(f[0])); dist.append(math.hypot(f[2]-px_,f[3]-pz_))
                i=int(np.argmin(np.hypot(A[:,0]-f[2],A[:,1]-f[3]))); cp[ring(f[2],f[3])]-=1; cp[ring(px_,pz_)]+=1; A[i]=px_,pz_; f[0]['foes'].remove(e); [e.pop(k,None) for k in('job','path')]; e.update(x=round(px_-q['x'],2),z=round(pz_-q['z'],2),a=round(fa%(2*PI),2))
                if fill.body(e['k'])=='soldier': e['role']=tx; e['job']=dict(k=jb,at=[e['x'],e['z'],e['a']]); jobs[jb]+=1
                q.setdefault('foes',[]).append(e); F[n_]=[q,e,px_,pz_,dict(read=9)]; tk.add(n_); moved+=1
            if not U.kG.query_ball_point((x,z),6) and s_<.4:      # 灯が要る組へ、その土地の灯
                for da in(2.4,-2.4,PI,1.7,-1.7):
                    lx,lz=x+math.sin(a+da)*2.,z+math.cos(a+da)*2.
                    if not ok_at(lx,lz) or math.hypot(lx-x2,lz-z2)<1.1: continue
                    far=lambda n_:min([math.hypot(lx-u,lz-w) for m_,u,w in akl if m_==n_] or [9e3]); nm_=max((n_ for n_ in kumi.AKR[r].split() if any(p[0] in kotae.LITP for p in kumi.AK[n_][0])),key=lambda n_:(min(far(n_),700),-akn[n_])); parts,fire,ly,lr=kumi.AK[nm_]; c_,s_n=math.cos(a),math.sin(a)
                    for m_,u,w,k_ in parts:
                        if m_ in W.size: q.setdefault('build',[]).append(dict(m=m_,x=round(lx+u*c_+w*s_n-q['x'],2),z=round(lz-u*s_n+w*c_-q['z'],2),a=round((a+u)%(2*PI),2),**({'s':k_} if k_!=1 else {})))
                    if fire: q.setdefault('life',[]).append(dict(k='fire',x=round(lx-q['x'],2),z=round(lz-q['z'],2),y=fire[0],s=fire[1]))
                    q.setdefault('lights',[]).append(dict(x=round(lx-q['x'],2),z=round(lz-q['z'],2),y=ly,r=lr,c=[1,.52,.2])); akl.append((nm_,lx,lz)); akn[nm_]+=1; lamp+=1; break
            made+=1; sky_+=s_>=.4; got[list(ns)]=1
        for f in J: J[f]['sites']=[q for q in J[f]['sites'] if id(q) not in gone_ or q.get('foes')]      # 相手に呼ばれて空いた仕事場は片づける
        print(f'{r}　形 {len(keep)}（見えた {len(forms)}）　作った組 {made}（空を背 {sky_}）　動かした敵 {moved}（よその隠れた敵から {took}／隠れ {len(hid)}、一人仕事から {yk}、中央 {np.median(dist) if dist else 0:.0f}m）　灯 {lamp}　仕事 {dict(jobs)}　選ぶ点での値 {g0*100:.0f}%→{got[SN].mean()*100:.0f}%　できない訳 {dict(why)}',flush=True)
    return J
if __name__=='__main__':
    a=sys.argv[1:]; g=lambda n,d:next((b for q,b in zip(a,a[1:]) if q==n),d); regs=[q for q in a if q in NAMES] or list(NAMES); J=main(a[0],regs,int(g('--n',7)))
    for f in J:
        if json.dumps(J[f])!=json.dumps(json.load(open(f))): json.dump(J[f],open(f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(f+'.t',f)
