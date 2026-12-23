"""山を、歩ける棚と、切り立った登る面と、道の三つに分ける。 python yama.py [--view]
読む：yama_src/moto.npz（刻む前の build/world.npz の控え）と拠点。書く：yama_src/yama.npz（下見用）。渡す時は watasu.py が build/world_tsugi.npz へ
決まり：棚の間は 13〜20m（一気に登れる高さ）、棚は幅3m以上、面は 65度より急。棚は岩の層に沿うので傾き、途切れ、広がる。道は勾配 0.38 まで、頂から近い道へ"""
import numpy as np, json, glob, os, sys, ctypes, subprocess, math, time
from scipy.ndimage import gaussian_filter, distance_transform_edt, maximum_filter, map_coordinates, zoom, label, minimum_filter
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../../..'); F=np.float32; N=2561; ST=2.; H0=2560; T0=time.time(); log=lambda *a:print('%5.1f'%(time.time()-T0),*a,flush=True)
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)).astype(F)
so='/tmp/claude-0/s/678062605581/scratchpad/outer/yama_c.so'
if not os.path.exists(so) or os.path.getmtime(so)<os.path.getmtime(HERE+'/yama.c'): subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC','-o',so,HERE+'/yama.c','-lm'])
C=ctypes.CDLL(so); PF=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); PB=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_ubyte)); fl=ctypes.c_float
R=['shio','ashi','oto','kuro','sake','shimo']
def fbm(f,o,sd):
    out=np.zeros((N,N),F); a=1.; g=np.random.default_rng(sd); t=0
    for k in range(o): n=int(5120*f*2**k)+4; r=g.normal(size=(n,n)).astype(F); out+=a*zoom(r,N/n,order=3 if n<700 else 1,mode='nearest')[:N,:N]; t+=a*a; a*=.5
    return out/math.sqrt(t)*.9
BLD=[]
def load():
    p=HERE+'/moto.npz'
    if not os.path.exists(p): import shutil; shutil.copy(ROOT+'/build/world.npz',p)
    w=np.load(p); return {k:w[k] for k in w}
def sites():
    L=[]
    for f in sorted(glob.glob(ROOT+'/design/regions/*.json')):
        g=json.load(open(f))
        if not isinstance(g,dict) or 'sites' not in g or f.endswith('_ume.json'): continue
        K=json.load(open(ROOT+'/design/kit.json'))['modules'] if not L else K
        for s in g['sites']:
            r=6.
            for q in s.get('build') or []: z_=K.get(q['m'],{}).get('size') or [2,0,2]; BLD.append((s['x']+q.get('x',0),s['z']+q.get('z',0),max(z_[0],z_[2])*.5*q.get('s',1)))
            for k in('build','foes','items','gates','ground','mech'):
                for q in s.get(k) or []:
                    if isinstance(q,dict) and 'x' in q: r=max(r,math.hypot(q['x'],q['z'])+((K.get(q.get('m'),{}).get('size') or [2,0,2])[0]*.5 if k=='build' else 3)+(q.get('r',0) if k=='ground' else 0))
            BLD.append((float(s['x']),float(s['z']),2.2))   # 拠点の中心の高さは、置き物の高さの基準なので動かさない
            L.append((g['id'],s['id'],s.get('kind'),float(s['x']),float(s['z']),min(r,120.)))
    return L
def guard(w,L):
    """触らない重み（1＝触らない）：道、拠点の足もと、始まりの島、王都の丘、裂け目の底の水、細かく描いた区画"""
    x=np.arange(N)*ST-H0; X,Z=np.meshgrid(x,x); X=X.astype(F); Z=Z.astype(F); m=w['path']>.12
    from PIL import Image,ImageDraw; im=Image.new('L',(N,N),0); D=ImageDraw.Draw(im); q=lambda v:(v+H0)/ST
    for _,_,_,sx,sz,r in L: r=(r+3)/ST; D.ellipse([q(sx)-r,q(sz)-r,q(sx)+r,q(sz)+r],fill=255)
    for f in glob.glob(ROOT+'/design/fine/*.npz'): z=np.load(f); nz,nx=z['h'].shape; D.rectangle([q(float(z['x0']))-2,q(float(z['z0']))-2,q(float(z['x0'])+nx*.5)+2,q(float(z['z0'])+nz*.5)+2],fill=255)
    for bx,bz,r in BLD: r=(r+3)/ST; D.ellipse([q(bx)-r,q(bz)-r,q(bx)+r,q(bz)+r],fill=255)
    ib=Image.new('L',(N,N),0); D=ImageDraw.Draw(ib)
    for bx,bz,r in BLD: r=(r+.8)/ST; D.ellipse([q(bx)-r,q(bz)-r,q(bx)+r,q(bz)+r],fill=255)
    for f in glob.glob(ROOT+'/design/fine/*.npz'): z=np.load(f); nz,nx=z['h'].shape; D.rectangle([q(float(z['x0']))-2,q(float(z['z0']))-2,q(float(z['x0'])+nx*.5)+2,q(float(z['z0'])+nz*.5)+2],fill=255)
    global SB; SB=np.array(ib)>0
    si=np.array(im)>0; e=distance_transform_edt(~(m|si))*ST; g=1-S(3,13,e); isl=np.hypot(X+1150,Z-1980); g=np.maximum(g,1-S(300,340,isl)); g=np.maximum(g,1-S(4,24,np.hypot(np.maximum(np.abs(X+1170)-170,0),np.maximum(np.abs(Z-1980)-280,0)))); g=np.maximum(g,1-S(840,900,np.hypot(X,Z-80))); return g,X,Z,si,m
def cells(X,Z,m,sc,sd):
    """岩の塊：ゆがめた格子点のボロノイ。戻り値：塊ごとの乱数と、境目（割れ目）までの距離"""
    from scipy.spatial import cKDTree
    g=np.random.default_rng(sd); n=int(5120/sc)+3; A,B=np.meshgrid(np.arange(n),np.arange(n)); P=np.stack([(A+g.uniform(.12,.88,A.shape))*sc-H0-sc,(B+g.uniform(.12,.88,B.shape))*sc-H0-sc],-1).reshape(-1,2); u,v=fbm(.012,2,sd+1)*sc*.24,fbm(.012,2,sd+2)*sc*.24; r=np.zeros(X.shape,F); e=np.full(X.shape,99.,F); q=np.stack([(X+u)[m],(Z+v)[m]],1); d,k=cKDTree(P).query(q,k=2,workers=4); r[m]=g.random(len(P))[k[:,0]]; w=P[k[:,1]]-P[k[:,0]]; e[m]=((d[:,1]**2-d[:,0]**2)/(2*np.hypot(*w.T))); return r,e
def terrace(h,g,X,Z,reg):
    hs=gaussian_filter(h,3.); gz,gx=np.gradient(gaussian_filter(h,5.),ST); s=np.hypot(gx,gz); s0=gaussian_filter(s,3.); M=S(.42,.66,s0)*S(2.5,7,h)*(1-g)          # 山の重み：均した傾きが 23度〜33度を超える所
    # 大きな一枚の斜面には、尾根と沢を起こす（一枚岩の斜面だけ。細かい山にはもう尾根がある）
    big=S(6,26,distance_transform_edt(M>.5)*ST)*M; rid=1-2*np.abs(fbm(.0048,3,31)); hs=hs+big*(22*rid+5*fbm(.016,2,32)-6)*S(14,60,h); log('尾根と沢')
    # 層：高さに、ゆるい傾きと波を足した物。棚はそれに沿うので、上り下りしながら山を巻く。岩の塊ごとに段の高さがずれるので、棚は30〜110mで途切れ、塊の境目は割れ目（沢）になる
    mk=M>.02; c1,e1=cells(X,Z,mk,92.,41); c2,e2=cells(X,Z,mk,38.,51)
    Wp=.09*X*np.sin(.5)+.09*Z*np.cos(.5)+7*fbm(.0035,2,21)+3.5*fbm(.012,2,22)+1.*fbm(.035,2,23)+16*c1+5.5*(c2-.5)
    hs=hs-M*(7.5*np.exp(-(e1/6.5)**2)+2.6*np.exp(-(e2/3.)**2))*S(.5,.9,s0)
    P=np.where(np.mod(c1*13.7,1.)<.30,8.,16.).astype(F); q=(hs+Wp)/P; n=np.floor(q); f=q-n; lv=np.mod(n*7.31+c1*3.7+c2*1.9,1.); var=fbm(.011,2,24)*.6+(lv-.5)*1.7              # 棚ごとに広い・細い・ほとんど無い
    s1=np.clip(s0,.35,4); fr=np.clip(1-s1/2.7,0,.78); fm=np.clip(3.4*s1/P,0,.6); fr=np.clip(np.maximum(fr,fm)*np.clip(1+.65*var,.48,1.6),.10,.84); bigl=(np.mod(n+np.floor(c1*3),3)==0)&(s0>1.15); fr=np.where(bigl,np.maximum(fr,np.clip(7.5*s1/P,0,.72)),fr)   # 切り立った大きな壁には、三段に一つ、幅7m の大棚（場面が乗る）
    fr=gaussian_filter(fr,.6)
    t=np.clip((f-fr)/(1-fr),0,1); up=np.where(f<fr,.07*f/fr,.07+.93*(.8*t+.2*t*t*(3-2*t))); h2=(n+up)*P-Wp; det=h-gaussian_filter(h,3.); face=(f>=fr)
    jag=(fbm(.05,3,25)*1.2+np.abs(fbm(.03,2,26))*1.8-1.1)*S(.5,1.2,s0)*S(0,.2,t)*S(1,.8,t); h2=h2+det*.25*face+jag+.18*fbm(.09,2,27); return h*(1-M)+h2*M,M,hs,s0
def hills(h,g,w,X,Z,L):
    """中くらいの三角（docs/30 の2章）：平らな野に 120m ごと、高さ12〜24m・幅40〜80m の丘。片側は登る崖（8か16m）、反対は歩いて上がる坂。道と拠点と水と、眺めの軸は避ける"""
    W=json.load(open(ROOT+'/design/world.json')); r=np.random.default_rng(77); lo=minimum_filter(h[::4,::4],17); hi=maximum_filter(h[::4,::4],17); rel=np.kron(hi-lo,np.ones((4,4)))[:N,:N].astype(F); dp=distance_transform_edt(w['path']<.12)*ST; hold=0
    from scipy.spatial import cKDTree; tr=cKDTree(np.array([(q[3],q[4]) for q in L])); rs=np.array([min(q[5],45.) for q in L])*.72+3; dsb=distance_transform_edt(~SB)*ST; add=np.zeros_like(h); H_=[]; ang=w['reg']; no=W.get('no_rock',[])
    for a in np.arange(-2420,2421,84.):
        for b in np.arange(-2420,2421,84.):
            best=None
            for _ in range(7):
                x,z=a+r.uniform(-30,30),b+r.uniform(-30,30); j,i=int((z+H0)/ST),int((x+H0)/ST)
                if not(20<j<N-20 and 20<i<N-20) or h[j,i]<1.6 or rel[j,i]>15: continue
                if math.hypot(x+1150,z-1980)<400 or math.hypot(x,z-80)<900: continue
                if any(c[0]-15<x<c[1]+15 and c[2]-15<z<c[3]+15 for c in no): continue
                d,k=tr.query([x,z],k=5); free=min(float((d-rs[k]).min()),float(dp[j,i])-3,float(dsb[j,i])-2); wet=h[max(0,j-16):j+17,max(0,i-16):i+17].min()
                if wet<.9: free=min(free,20 if wet>.2 else 0)
                if best is None or free>best[0]: best=(free,x,z)
            if best is None or best[0]<13.5: continue
            free,x,z=best; R_=min(free*.95,r.uniform(20,40)); hh=min(r.choice([12.,16.,20.,24.],p=[.25,.35,.25,.15]),R_*.56); H_.append((x,z,R_,hh))
    wu,wv,nb=fbm(.020,3,61),fbm(.020,3,62),fbm(.045,3,63)                       # 輪郭のゆがみと、岩肌のむら
    for n,(x,z,R_,hh) in enumerate(H_):   # 傾いた岩の板：後ろから緩く上がり、先で切れ落ちる。先は、近い道の側か、風上を向く
        j,i=int((z+H0)/ST),int((x+H0)/ST); k=int(R_*1.7/ST)+2; sl=np.s_[max(0,j-k):j+k+1,max(0,i-k):i+k+1]; dx,dz=X[sl]-x,Z[sl]-z; th=r.uniform(0,2*np.pi); w1,w2=wu[sl]*R_*.20,wv[sl]*R_*.20; u=dx*np.cos(th)+dz*np.sin(th)+w1; v=-dx*np.sin(th)+dz*np.cos(th)+w2; el=r.uniform(.46,.82); uu,vv=u/R_,np.abs(v)/(R_*el)
        cut=r.uniform(.30,.58); back=np.clip((uu+1.15)/(cut+1.15),0,1)**r.uniform(1.0,1.5); drop=np.clip(1-(uu-cut)*R_/(hh*.40),0,1); side=1-S(.35,1.05,vv+.10*nb[sl]); up=back*drop*side
        lv=up*hh/8.; q=np.floor(lv)+np.clip((lv-np.floor(lv))/.55,0,1); t=S(.25,.7,vv); up=(up*hh*(1-t*.55)+q*8.*t*.55)*(1+.10*nb[sl]); add[sl]=np.maximum(add[sl],np.maximum(up,0))
    keep=S(1,8,dp)*S(1,6,dsb)*(1-(np.hypot(np.maximum(np.abs(X+1170)-170,0),np.maximum(np.abs(Z-1980)-280,0))<24)); return add*keep,H_
def flat(h): r=int(15/ST); return (maximum_filter(h,2*r+1)-minimum_filter(h,2*r+1))<4.
def uneri(h,w,X,Z):
    """霜と裂け目の平らが30m続く所を切る：高さ3〜7m の、割れて傾いた岩盤の段と、風下へ急なうねり（ほかの地方は fill.py --tsugi が当てる）。道・置き物・拠点の中心は避ける"""
    reg=w['reg'].argmax(-1); dp=distance_transform_edt(w['path']<.12)*ST; db=distance_transform_edt(~SB)*ST; m=flat(h)&(reg>=4)&(h>-46.5); m=gaussian_filter(m.astype(F),5.)*S(1,8,dp)*S(1,8,db); th=.55; u=X*np.cos(th)+Z*np.sin(th)+13*fbm(.008,2,81); q=u/44.; f=q-np.floor(q); lev=np.mod(np.floor(q)*.618,1.)*.6+.4
    dune=np.where(f<.72,f/.72,1-(f-.72)/.28); dune=dune*dune*(3-2*dune); r,e=cells(X,Z,m>.02,26.,91); slab=(r*4.6)*(.6+.4*S(.4,3.2,e)); a=S(-.5,.6,fbm(.006,2,83)); return m*((dune*5.6*lev*(.7+.5*fbm(.02,2,82)))*a+slab*(1-a))
def summits(hs,h,X,Z,g,w):
    """頂：周り110mで一番高く、低い所より35m以上高い（霜と裂け目は周り65m・22m）"""
    a=gaussian_filter(h,4.); reg=w['reg'].argmax(-1); nf=(reg>=4); pk=((a==maximum_filter(a,size=int(220/ST)+1))&(a-minimum_filter(a,size=int(260/ST))>35)|(a==maximum_filter(a,size=int(130/ST)+1))&nf&(a-minimum_filter(a,size=int(150/ST))>22))&(a>25)&(g<.5); j,i=np.nonzero(pk); return [(int(p),int(q)) for p,q in zip(j,i) if np.hypot(q*ST-H0+1150,p*ST-H0-1980)>330 and np.hypot(q*ST-H0,p*ST-H0-80)>880]
def run(view=False):
    w=load(); h=w['h'].astype(F); L=sites(); g,X,Z,si,rd=guard(w,L); log('拠点',len(L)); ha,HL=hills(h,g,w,X,Z,L); log('中くらいの丘',len(HL),'高さの中央 %.0f'%np.median([q[3] for q in HL])); h2,M,hs,s0=terrace(h,g,X,Z,w['reg']); ha=ha*(1-S(.05,.4,M))+uneri(h,w,X,Z); h2=h2+ha; h_=h; h=h+ha; hs=hs+ha; log('棚 山の広さ %.2fkm2'%(M.sum()*4e-6))
    # 道を探す：6m の目
    c=3; hb=h*(1-M)+hs*M; hc=np.ascontiguousarray(gaussian_filter(hb,2.)[::c,::c].astype(F)); sc=np.ascontiguousarray(np.hypot(*np.gradient(hc,ST*c)).astype(F)); n=hc.shape[0]; goal=np.ascontiguousarray((maximum_filter(w['path'],3)[::c,::c]>.35).astype(np.uint8)); pen=np.ascontiguousarray((np.where(h[::c,::c]<1.2,99,0)+np.where(maximum_filter(si,3)[::c,::c],7,0)).astype(F)); gx=X[::c,::c]; gz=Z[::c,::c]; pen[(np.hypot(gx+1150,gz-1980)<320)]=99; pen[(np.abs(gx+1170)<186)&(np.abs(gz-1980)<296)]=99; pen[np.hypot(gx,gz-80)<860]=99
    pk=summits(hs,hb,X,Z,g,w); log('頂',len(pk)); pk.sort(key=lambda p:-hb[p]); KD={'bell':0,'boss':1,'legacy':1,'dungeon':2}; dp=distance_transform_edt(w['path']<.3)*ST; pl=[(int(round((z_+H0)/ST)),int(round((x_+H0)/ST)),i_,r_) for _,i_,k_,x_,z_,r_ in sorted(L,key=lambda q:KD.get(q[2],3)) if abs(x_)<2500 and abs(z_)<2500]; pl=[p for p in pl if h[p[0],p[1]]>1.5 and dp[p[0],p[1]]>p[3]+6 and np.hypot(X[p[0],p[1]]+1150,Z[p[0],p[1]]-1980)>330 and np.hypot(X[p[0],p[1]],Z[p[0],p[1]]-80)>880]; log('道の無い拠点',len(pl)); pk=[(a_,b_,None) for a_,b_ in pk]+[(a_,b_,i_) for a_,b_,i_,_ in pl]; reg=w['reg'].argmax(-1); T=[]; out=np.zeros(20000,np.int32); cost=ctypes.c_float()
    for (j,i,sid) in pk:
        a,b=min(n-6,j//c),min(n-6,i//c)
        if goal[a,b]: continue
        gm,cx,wn=(.40,5200.,150) if sid is None else (.42,1500.,90)
        m=C.trail(PF(hc),PF(sc),PF(pen),PB(goal),n,fl(ST*c),b,a,wn,fl(gm),fl(cx),out.ctypes.data_as(ctypes.POINTER(ctypes.c_int)),20000,ctypes.byref(cost))
        if m<3: T.append(dict(top=(i*ST-H0,j*ST-H0),y=float(h[j,i]),reg=R[reg[j,i]],p=None,sid=sid)); continue
        q=out[:m].copy(); pt=np.stack([(q%n)*ST*c-H0,(q//n)*ST*c-H0],1).astype(float); T.append(dict(top=(i*ST-H0,j*ST-H0),y=float(h[j,i]),reg=R[reg[j,i]],p=pt,sid=sid)); 
        for a_,b_ in zip(pt[:-1],pt[1:]):
            for t in np.linspace(0,1,5): u=a_+(b_-a_)*t; goal[int(round((u[1]+H0)/(ST*c))),int(round((u[0]+H0)/(ST*c)))]=1   # できた道にも合流してよい
    ok=[t for t in T if t['p'] is not None]; log('道の付いた頂',sum(t['sid'] is None for t in ok),'／',sum(t['sid'] is None for t in T),'拠点',sum(t['sid'] is not None for t in ok),'／',sum(t['sid'] is not None for t in T),'長さ計 %.1fkm'%(sum(np.hypot(*np.diff(t['p'],axis=0).T).sum() for t in ok)/1e3))
    keep=(distance_transform_edt(~SB)*ST).astype(F)
    for go in range(5):   # 直しても詰まる道は、そこから先の枝ごと外す（詰まる道を世界に残さない）
        h3,pa=lay(h2,hb,ok,w['path'],SB); h3,bad=mend(h3,ok,keep); cut={n_ for n_,_,_ in bad}
        while True:
            more={n_ for n_,t in enumerate(ok) if t['pa'] in cut}-cut
            if not more: break
            cut|=more
        log('道',len(ok),'詰まる道と、その枝',len(cut))
        if not cut or go==4: break
        for n_ in cut: ok[n_]['p0']=ok[n_]['p']
        ok=[t for n_,t in enumerate(ok) if n_ not in cut]
    for t in T:
        if not any(t is o for o in ok): t['p']=None
    log('残った道',len(ok),'頂',sum(t['sid'] is None for t in ok),'拠点',sum(t['sid'] is not None for t in ok),'長さ計 %.1fkm'%(sum(np.hypot(*np.diff(t['q'],axis=0).T).sum() for t in ok)/1e3))
    return dict(w=w,h0=h_,HL=HL,h2=h2,h=h3,path=pa,M=M,T=T,g=g,X=X,Z=Z,L=L,s0=s0)
def apart(q,gap=9.5,it=110):
    """折り返しの足どうしが重ならないよう、横へ押し広げる。曲がり角は、丸い踊り場になる"""
    from scipy.spatial import cKDTree
    q=q.copy(); n=len(q); k0=q[[0,-1]].copy()
    for _ in range(it):
        p=cKDTree(q).query_pairs(gap,output_type='ndarray'); p=p[np.abs(p[:,0]-p[:,1])>9]
        if len(p): v=q[p[:,0]]-q[p[:,1]]; d=np.hypot(*v.T)+1e-3; m=(v/d[:,None])*((gap-d)*.5*.35)[:,None]; mv=np.zeros_like(q); ct=np.zeros(n); np.add.at(mv,p[:,0],m); np.add.at(mv,p[:,1],-m); np.add.at(ct,p.ravel(),1); q+=mv/np.maximum(ct,1)[:,None]*1.6
        q[1:-1]+=.22*(q[:-2]+q[2:]-2*q[1:-1]); q[[0,-1]]=k0
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; s=np.linspace(0,d[-1],max(4,int(d[-1]/1.5))); return np.stack([np.interp(s,d,q[:,i]) for i in(0,1)],1)
def lay(h2,h,T,path,si):
    hs=gaussian_filter(h,2.); at=lambda f,p:map_coordinates(f,[(p[:,1]+H0)/ST,(p[:,0]+H0)/ST],order=1,mode='nearest'); Q=[];Y=[]; keep=(distance_transform_edt(~si)*ST).astype(F)
    for t in T:
        p=t['p'][::-1]   # 道の側から頂へ。行き先の拠点は、縁までで止める
        if t.get('sid') is not None:
            kp=at(keep,p); c_=len(p); 
            while c_>2 and kp[c_-1]<.3: c_-=1
            p=p[:min(len(p),c_+1)]
        jn=None; t['pa']=-1
        if Q:
            A_=np.concatenate(Q); pn=np.concatenate([[k_]*len(v_) for k_,v_ in enumerate(Q)]); d_=np.hypot(*(A_-p[0]).T); m_=int(d_.argmin())
            if d_[m_]<14 and at(path,p[:1])[0]<.3: t['pa']=int(pn[m_]); jn=float(np.concatenate(Y)[m_]); p=np.vstack([A_[m_],p[1:]])   # 先にできた道へ、同じ高さでつなぐ
        d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; k=max(4,int(d[-1]/1.5)); s=np.linspace(0,d[-1],k); q=np.stack([np.interp(s,d,p[:,i]) for i in(0,1)],1); q=np.stack([gaussian_filter(q[:,i],2.6,mode='nearest') for i in(0,1)],1); q=apart(q); y=gaussian_filter(at(hs,q),3,mode='nearest'); dd=np.r_[0,np.hypot(*np.diff(q,axis=0).T)]
        fx=(at(keep,q)<.6)|(at(path,q)>.2); y=np.where(fx,at(h2,q),y); k=len(q); v=np.gradient(gaussian_filter(q,(1.2,0)),axis=0); v/=np.hypot(*v.T)[:,None]+1e-9; w_=4; ca=np.ones(k); ca[w_:-w_]=(v[:-2*w_]*v[2*w_:]).sum(1); pin=fx.copy()
        if jn is not None: y[:2]=jn; pin[:2]=True
        for _ in range(4):
            for i in range(1,k):
                if not pin[i]: y[i]=min(max(y[i],y[i-1]-.52*dd[i]),y[i-1]+.52*dd[i])
            for i in range(k-2,-1,-1):
                if not pin[i]: y[i]=min(max(y[i],y[i+1]-.52*dd[i+1]),y[i+1]+.52*dd[i+1])
        y=np.where(pin,y,gaussian_filter(y,1.2,mode='nearest')); t['q']=q; t['yq']=y; Q.append(q); Y.append(y)
    Q=np.concatenate(Q); Y=np.concatenate(Y); idx=np.full((N,N),-1,np.int32); a=np.clip(np.round((Q+H0)/ST).astype(int),0,N-1); idx[a[:,1],a[:,0]]=np.arange(len(Q)); e,(ia,ib)=distance_transform_edt(idx<0,return_indices=True); nr=idx[ia,ib]
    x=np.arange(N)*ST-H0; XX,ZZ=np.meshgrid(x,x); near=e*ST<40; yy=np.where(near,Y[nr],h2); e=np.where(near,np.hypot(XX-Q[nr,0],ZZ-Q[nr,1]),99).astype(F); cut=np.abs(yy-h2); wd=np.clip(cut*.42,2.2,11); b=1-S(0,1,np.clip((e-2.6)/wd,0,1)); b=b*S(-.2,1.,keep); o=h2*(1-b)+yy*b; pa=np.maximum(path,(1-S(1.6,3.4,e))*.62*S(0,4,keep)); return o.astype(F),pa.astype(F)
def test(h,T):
    """全部の道を、本編と同じ決まりで歩く。詰まった所 [(道の番号, 点の番号, 場所)]"""
    h=np.ascontiguousarray(h.astype(F)); bad=[]; st_=ctypes.c_float(); wh=np.zeros(2,F)
    for n,t in enumerate(T):
        q=t['q'][::2]; L=len(q)
        for rv in(0,1):
            Q=np.ascontiguousarray((q[::-1] if rv else q).astype(F))
            for off in(-.8,0,.8):
                for v in(1.6,5.):
                    m=C.walk(PF(h),N,PF(Q),L,fl(v),fl(off),ctypes.byref(st_),PF(wh))
                    if m<L: bad.append((n,(L-1-m if rv else m)*2,tuple(np.round(wh).tolist())))
    return bad
def mend(h,T,keep,rounds=6):
    """詰まる所だけ、その道の前後を刻み直す。減らなければ戻す"""
    b=test(h,T); log('歩きの試験　詰まり',len(b))
    for r in range(rounds):
        if not b: break
        h1=h.copy()
        for n,m in sorted({(n,m//6*6) for n,m,_ in b}):
            t=T[n]; a=max(0,m-9-2*r); z=min(len(t['q']),m+12+2*r); q=t['q'][a:z]; y=t['yq'][a:z].copy()
            if len(q)<3: continue
            x0,x1=q[:,0].min()-9,q[:,0].max()+9; z0,z1=q[:,1].min()-9,q[:,1].max()+9; i0,i1,j0,j1=[int((v+H0)//ST) for v in(x0,x1,z0,z1)]; XX,ZZ=np.meshgrid(np.arange(i0,i1+1)*ST-H0,np.arange(j0,j1+1)*ST-H0); d=np.hypot(XX[...,None]-q[:,0],ZZ[...,None]-q[:,1]); k=d.argmin(-1); e=d.min(-1); w=(1-S(3.2,6.2,e))*S(-.2,1.,keep[j0:j1+1,i0:i1+1]); h1[j0:j1+1,i0:i1+1]=h1[j0:j1+1,i0:i1+1]*(1-w)+y[k]*w
        b1=test(h1,T); log('　直し',r+1,'詰まり',len(b1))
        if len(b1)<len(b): h,b=h1,b1
        else: break
    return h,b
def stats(h,reg,M,name):
    """2m の目の三角の面ごとの傾き（W.move が見る傾きに近い）"""
    a,b,c,d=h[:-1,:-1],h[:-1,1:],h[1:,:-1],h[1:,1:]; g=np.degrees(np.arctan(np.stack([np.hypot(b-a,c-a),np.hypot(d-c,d-b)],-1)/ST)); L=(a>.8); r=reg[:-1,:-1]; MM=M[:-1,:-1]>.5; print(name)
    for n,i in enumerate(R+['山の重み>.5']):
        m=(L&(r==n)) if n<6 else MM; print('  %-10s'%i,' '.join('%d-%d:%.0f%%'%(p,q,100*((g[m]>=p)&(g[m]<q)).mean()) for p,q in((0,20),(20,35),(35,53),(53,65),(65,90))))
def hira(h,h0,reg,hi):
    a,b=flat(h0),flat(h); print('平ら（半径15mの高低差4m未満）の割合　'+'　'.join('%s %.0f%%→%.0f%%'%(i,a[m].mean()*100,b[m].mean()*100) for n,i in enumerate(R) for m in [(reg==n)&(h0>hi+.3)]))
def view(D,path):
    from PIL import Image,ImageDraw
    h=D['h']; gz,gx=np.gradient(h,2.); sh=np.clip(.62-gx*.35+gz*.25,.12,1.25); C_=np.stack([sh]*3,-1)*.8; C_[h<.8]=[.1,.17,.25]; k=D['path']>.3; C_[k]=[.9,.8,.3]; im=Image.fromarray((np.clip(C_,0,1)*255).astype('u1')); d=ImageDraw.Draw(im)
    for t in D['T']: x,y=[(v+H0)/2 for v in t['top']]; d.ellipse([x-6,y-6,x+6,y+6],outline=(60,255,120) if t['p'] is not None else (255,40,40),width=3)
    im.save(path,quality=88)
if __name__=='__main__':
    D=run(); reg=D['w']['reg'].argmax(-1); stats(D['h0'],reg,D['M'],'前'); stats(D['h'],reg,D['M'],'後'); hi=np.kron(D['w']['high'],np.ones((4,4)))[:N,:N]; hi=np.pad(hi,((0,N-hi.shape[0]),(0,N-hi.shape[1])),'edge'); hira(D['h'],D['h0'],reg,hi); O='/tmp/claude-0/s/678062605581/scratchpad/outer/'; view(D,O+'yv.jpg'); np.savez(O+'yama.npz',h=D['h'],path=D['path'],M=D['M'],h0=D['h0']); import pickle; pickle.dump([{k:v for k,v in t.items()} for t in D['T']],open(O+'yama_T.pkl','wb')); pickle.dump(D['HL'],open(O+'yama_HL.pkl','wb')); log('終')
