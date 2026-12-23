"""区割りの一軒ずつを、壁・戸口・窓・張り出し・屋根・屋上の庭まで形にする（段5の箱。窓の向こうと家の中はまだ無い）"""
from draw import *; from solid import *
from scipy.ndimage import distance_transform_edt
rnd=lambda n,k=0: np.random.default_rng(zlib.crc32((n+str(k)).encode()))
gh=lambda x,z: float(H[int(np.clip((z-Z0)/G,0,N-1)),int(np.clip((x-X0)/G,0,N-1))]); ow=lambda x,z: int(own[int(np.clip((z-Z0)/G,0,N-1)),int(np.clip((x-X0)/G,0,N-1))]) if X0<x<X1 and Z0<z<Z1 else -1
GAP=[]   # 屋上の手すりを切る所 (x,z,半径)
STY={ # 一階, 上, 枠, 骨組みの木（None なら石の家）
 '石':('masonry','masonry','stone',None),'白':('masonry','og_plaster','stone',None),'木骨':('masonry','og_plaster','stone','timber_tar'),'煉':('og_brick','og_brick','stone',None),'煉木':('masonry','og_brick','stone','timber_tar'),'板':('masonry','timber_grey','timber_tar','timber_tar')}
WHO={'番屋':'石','荷改め所':'煉','板履き屋':'木骨','餅搗き':'白','門の組頭':'石','待合宿':'煉木','水量り会所':'石','箍鍛冶':'煉','灯油屋':'白','髪結い':'木骨','送り支度':'板','角の茶屋':'煉木','巻き上げ番':'石','客の待ち間':'白','大家':'白','桶の仕事場':'煉','洗い場番':'木骨','水番所':'石','布問屋':'煉木','共同竈':'石','桶屋の親方':'煉木','水担ぎ・兄':'石','水担ぎ・弟':'白','樽屋':'煉','両替':'石','炭屋':'板','青物屋':'白','豆腐屋':'白'}
def cw(q): return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(q,q[1:]+q[:1]))
def grow(q,k):
    """凸多角形を外へ k 広げる"""
    s=1 if cw(q)>0 else -1; n=len(q); o=[]
    for i in range(n):
        a,b,c=np.array(q[i-1]),np.array(q[i]),np.array(q[(i+1)%n]); u=(b-a)/math.dist(a,b); v=(c-b)/math.dist(b,c); nu=V(u[1],-u[0])*s; nv=V(v[1],-v[0])*s; m=nu+nv; o.append(tuple(b+m*k/max(1+nu@nv,.4)))
    return o
def slices(q,d,w=1.6):
    """凸多角形を、向き d に沿って幅 w の短冊へ。(中心, 半幅, 半奥)"""
    d=np.array(d); n=np.array([-d[1],d[0]]); u=[float(np.dot(p,d)) for p in q]; o=[]; u0,u1=min(u),max(u); k=max(1,int(round((u1-u0)/w)))
    for i in range(k):
        a=u0+(u1-u0)*i/k; b=u0+(u1-u0)*(i+1)/k; iv=[]
        for t in(a+.02,(a+b)/2,b-.02):
            v=[]
            for p,r in zip(q,q[1:]+q[:1]):
                pu,ru=np.dot(p,d),np.dot(r,d)
                if (pu-t)*(ru-t)<=0 and abs(pu-ru)>1e-9: f=(t-pu)/(ru-pu); v.append(np.dot(p,n)+(np.dot(r,n)-np.dot(p,n))*f)
            if len(v)>1: iv.append((min(v),max(v)))
        if iv: lo=sum(x[0] for x in iv)/len(iv); hi=sum(x[1] for x in iv)/len(iv); c=d*(a+b)/2+n*(lo+hi)/2; o.append((c,(b-a)/2,(hi-lo)/2))
    return o
def windows(R,L,f,side,arc=False,door=None):
    """一つの階の窓。(u0,u1,v0,v1,深さ,奥の材,枠)"""
    o=[]; k=int(L/ (2.3 if side=='表' else 3.3)); 
    if k<1: return o
    for i in range(k):
        u=L*(i+.5)/k+R.uniform(-.18,.18); w=R.choice([.62,.74,.9]); h=R.choice([1.05,1.25,1.4]); v=.95+R.uniform(-.06,.06); t=R.random()
        if door and abs(u-door)<1.45: continue
        if side!='表' and t<.35: continue
        if t<.52: b,k_=('timber_tar',.34)
        elif t<.74: b,k_=('timber_grey',.10)
        elif t<.86: b,k_=('masonry',.14)
        else: w,h,v,b,k_=.34,.62,1.4,'timber_tar',.34
        o.append((u-w/2,u+w/2,v,v+h,k_,b,'stone'))
    return o
def house(S,p):
    n=p['name']; R=rnd(n); q=[tuple(map(float,a)) for a in p['poly']]; sg=1 if cw(q)>0 else -1; y=p['y']; fl=p['fl']; top=topy(p); m=len(q); fa,fb=np.array(p['front'][0]),np.array(p['front'][-1])
    d=(fb-fa)/math.dist(fa,fb); c0=np.mean(q,0)
    if p['row'] in('門外','塀下'): return shack(S,p,q,sg,R)
    if fl==0:
        for a in q: S.box((a[0],y+1.2,a[1]),(.14,1.7,.14),mat='timber_tar',col=True)
        g=grow(q,.5); S.poly(g,y+2.95,True,'slate'); S.poly(g,y+2.8,False,'timber_tar'); [S.quad([V(a[0],y+2.8,a[1]),V(b[0],y+2.8,b[1]),V(b[0],y+2.95,b[1]),V(a[0],y+2.95,a[1])],V(b[1]-a[1],0,a[0]-b[0])*sg,'timber_tar') for a,b in zip(g,g[1:]+g[:1])]; return
    ks=list(STY); st=WHO.get(n) or ks[int(R.integers(len(ks)))]; g0,g1,fr,wd=STY[st]; arc=p.get('arc',0); front=[i for i in range(m) if abs(np.cross(d,np.array(q[(i+1)%m])-np.array(q[i])))/math.dist(q[i],q[(i+1)%m])<.42 and np.dot(np.array(q[i])+q[(i+1)%m]-2*c0,(fa+fb)/2-c0)>0 and abs(np.cross(d,np.array(q[i])-fa))<2.6]
    jet=.55 if wd and p['rf']=='切' and not arc and R.random()<.8 else (.45 if wd and not arc and R.random()<.4 else 0); fc=(fa+fb)/2
    dst=[math.dist(fc,(np.array(q[i])+q[(i+1)%m])/2) for i in front] or [0]; df=front[int(np.argmin(dst))] if front else 0
    up=[list(a) for a in q]
    if jet:
        nn=(fc-c0); nn=np.array([-d[1],d[0]]); nn=nn if nn@(fc-c0)>0 else -nn
        for i in front:
            for k in(i,(i+1)%m): up[k]=list(np.array(q[k])+nn*jet)
    up=[tuple(a) for a in up]
    for i in range(m):
        a,b=np.array(q[i]),np.array(q[(i+1)%m]); L=math.dist(a,b)
        if L<.25: continue
        e=(b-a)/L; nv=np.array([e[1],-e[0]])*sg; mid=(a+b)/2; nb=ow(*(mid+nv*.55)); nt=topy(P[nb]) if nb>=0 and P[nb]['row']!='岩倉' and P[nb]['fl'] and P[nb] is not p else -99; isf=i in front
        lo=min(gh(*(a+e*t*L+nv*.7)) for t in(.1,.5,.9)); lo=max(min(lo,y)-.6,y-16.)
        if nt>=top-.05: continue
        side='表' if isf else '脇'
        ya=max(lo,nt-.3) if nt>-50 else lo
        # 一階から下（石の根）
        y1=y+FH
        if ya<y1:
            if arc and isf:
                k=max(1,int(round(L/3.1))); y1a=y+4.2; A2,B2=a-nv*arc,b-nv*arc; D_=L/2; ops=[(D_-.6,D_+.6,.05,2.25,.35,'timber_tar',fr)]+[(L*(j+.5)/k-.45,L*(j+.5)/k+.45,1.1,2.3,.3,'timber_tar',fr) for j in range(k) if abs(L*(j+.5)/k-D_)>1.4]; S.wall(A2,B2,y-.3,y1a,nv,g0,ops); S.quad([V(a[0],y1a,a[1]),V(b[0],y1a,b[1]),V(B2[0],y1a,B2[1]),V(A2[0],y1a,A2[1])],(0,-1,0),'timber_tar')
                for j in range(k+1): c=a+e*(L*j/k)*1.-nv*.3; c=c+e*(.3 if j==0 else -.3 if j==k else 0); S.box((c[0],y+1.35,c[1]),(.3,1.75,.3),e,'stone',col=True); S.box((c[0],y+3.0,c[1]),(.4,.12,.4),e,'stone')
                for j in range(k): S.arch(a+e*(L*j/k+(.6 if j==0 else .3))-nv*.3,a+e*(L*(j+1)/k-(.6 if j==k-1 else .3))-nv*.3,.6,y+3.1,y1a-.12,y1a,g0,8)
                for j in range(int(L/.8)): t=.4+j*.8; S.beam(V(*(a+e*t)[:1],y1a-.1,(a+e*t)[1]),V((A2+e*t)[0],y1a-.1,(A2+e*t)[1]),.14,.18)
                y1=y1a
            else:
                door=L/2 if i==df else None; w=windows(R,L,0,side,door=door)
                w=[(u0,u1,v0+y-ya,v1+y-ya,k,bk,f_) for u0,u1,v0,v1,k,bk,f_ in w]
                if door: dw=.56 if L<8 else .68; w.append((door-dw,door+dw,y-ya-.05 if y>ya else 0,y-ya+2.15,.36,'timber_tar',fr))
                # 石垣の中へ下りる階の窓
                w+=[(u-.3,u+.3,v,v+.7,.35,'timber_tar',fr) for v in np.arange(1.6,y-ya-1.5,3.) for u in np.arange(1.6+R.uniform(0,1),L-1,3.4) if y-ya>4 and R.random()<.7]
                S.wall(a,b,ya,y1,nv,g0,w)
                if door: c=a+e*door+nv*.22; S.box((c[0],y-.12,c[1]),(dw+.25,.13,.3),e,'stone'); c=a+e*door+nv*.05; S.box((c[0],y+2.3,c[1]),(dw+.25,.12,.12),e,fr)
        # 上の階
        ua,ub=np.array(up[i]),np.array(up[(i+1)%m]); yb=max(y1,nt-.3 if nt>-50 else -99)
        if yb<top:
            L2=math.dist(ua,ub); e2=(ub-ua)/L2; n2=np.array([e2[1],-e2[0]])*sg; wins=[]
            for f in range(1,fl):
                v=y+FH*f-yb
                if v<-.5 or (arc and isf and f==1): continue
                wins+=[(u0,u1,v0+v,v1+v,k,bk,f_) for u0,u1,v0,v1,k,bk,f_ in windows(R,L2,f,side)]
            S.wall(ua,ub,yb,top,n2,g1 if not isf or st!='板' else g1,wins)
            if isf:
                if jet: S.quad([V(a[0],y1,a[1]),V(b[0],y1,b[1]),V(ub[0],y1,ub[1]),V(ua[0],y1,ua[1])],(0,-1,0),'timber_tar'); [S.beam(V(*(a+e*t-nv*.2)[:1],y1-.12,(a+e*t-nv*.2)[1]),V((a+e*t+nv*(jet+.12))[0],y1-.12,(a+e*t+nv*(jet+.12))[1]),.16,.2) for t in np.arange(.4,L,.95)]
                if wd:
                    P3=lambda u,v,k=.03: V((ua+e2*u+n2*k)[0],v,(ua+e2*u+n2*k)[1])
                    for f in range(1,fl): yy=y+FH*f; S.beam(P3(0,yy+.1),P3(L2,yy+.1),.12,.22,wd) if yy>=yb-.1 else None
                    S.beam(P3(0,top-.12),P3(L2,top-.12),.12,.22,wd); kk=max(2,int(round(L2/1.55)))
                    for j in range(kk+1): u=min(max(L2*j/kk,.1),L2-.1); S.beam(P3(u,max(yb,y+FH)),P3(u,top),.12,.2,wd) if all(not(w_[0]-.06<u<w_[1]+.06) for w_ in wins) else None
                    if R.random()<.7: S.beam(P3(.1,y+FH+.2),P3(L2/kk,y+2*FH-.05),.12,.16,wd); S.beam(P3(L2-.1,y+FH+.2),P3(L2-L2/kk,y+2*FH-.05),.12,.16,wd)
                else:
                    c=(ua+ub)/2+n2*.05; S.box((c[0],y+FH+.02 if not arc else y1+.06,c[1]),(L2/2,.12,.1),e2,fr,skip='k')
                    if fl>4: S.box((c[0],y+FH*(fl-1),c[1]),(L2/2,.08,.07),e2,fr,skip='k')
            if nt<top-.6: c=(ua+ub)/2+n2*.06; S.box((c[0],top-.02,c[1]),(L2/2,.14,.14),e2,fr,skip='k')
    # 当たり
    qq=up if not arc else q
    if arc:
        nn=np.array([-d[1],d[0]]); nn=nn if nn@(fc-c0)>0 else -nn; q2=[tuple(np.array(a)-nn*arc) if any(math.dist(a,q[k])<.01 for i in front for k in(i,(i+1)%m)) else a for a in q]
        for c,hw,hd in slices(q2,d): S.cbox(c[0],c[1],hw,hd,y-3,y+4.2,d)
        for c,hw,hd in slices(q,d): S.cbox(c[0],c[1],hw,hd,y+4.2,top,d)
    else:
        for c,hw,hd in slices(q,d): S.cbox(c[0],c[1],hw,hd,y-9,top-.02,d)
    # 屋根
    if p['rf']=='平':
        S.poly(up,top,True,'cobble')
        for c,hw,hd in slices(q,d): S.flat(c[0],c[1],hw,hd,top,d)
        for i in range(m):
            a,b=np.array(up[i]),np.array(up[(i+1)%m]); L=math.dist(a,b)
            if L<.4: continue
            e=(b-a)/L; nv=np.array([e[1],-e[0]])*sg; mid=(a+b)/2; nb=ow(*(mid+nv*.7)); 
            if nb>=0 and P[nb] is not p and P[nb]['row']!='岩倉' and topy(P[nb])>top-.3 and not(abs(topy(P[nb])-top)<.3 and i%2): 
                if topy(P[nb])>top+.3: continue
            cut=sorted((max(0,(np.array(g[:2])-a)@e-g[2]),min(L,(np.array(g[:2])-a)@e+g[2])) for g in GAP if abs(np.cross(e,np.array(g[:2])-a))<1.6 and -g[2]<(np.array(g[:2])-a)@e<L+g[2] and (len(g)<4 or abs(g[3]-top)<3)); u=0
            for u0,u1 in cut+[(L,L)]:
                if u0-u>.2: c=a+e*(u+u0)/2-nv*.14; S.box((c[0],top+.42,c[1]),((u0-u)/2,.46,.14),e,g1 if not wd else g0,col=True); S.box((c[0],top+.93,c[1]),((u0-u)/2+.02,.06,.19),e,'stone')
                u=max(u,u1)
        # 屋上の畑：人の胸壁の内側に寄せる
        inn=grow(q,-1.7)
        if cw(inn)*sg>14:
            for k,(c,hw,hd) in enumerate(slices(inn,d,2.6)):
                if k%2==0 and hd>1 and all(math.dist(c,g[:2])>2.6 for g in GAP): S.box((c[0],top+.2,c[1]),(.75,.22,hd*.8),d,'timber_grey',col=True,skip='b'); S.box((c[0],top+.44,c[1]),(.68,.03,hd*.8-.08),d,'peat',skip='b')
    else: roof(S,p,up,sg,top,R,d,q,g1,fr)
def roof(S,p,q,sg,top,R,d,q0,g1,fr):
    m=len(q); quadl=p['n'] is not None; 
    if quadl:
        A_,B_=np.array(q[0]),np.array(q[m-3]); C_,D_=np.array(q[m-2]),np.array(q[m-1]); W=math.dist(A_,B_); E_=(math.dist(B_,C_)+math.dist(A_,D_))/2; street=(R.random()<.45 or W>E_) if p['name'] not in('大家','桶屋の親方','髪結い') else False
        if street: a,b,c,e=A_,B_,C_,D_; rh=.42*E_
        else: a,b,c,e=B_,C_,D_,A_; rh=.62*W
        # 棟は (a,e) の中点 → (b,c) の中点。軒は a-b と c-e
        r0,r1=(a+e)/2,(b+c)/2; ov=.42; ru=(r1-r0)/math.dist(r0,r1); y=top; rh=min(rh,5.2); ext=.32 if not street else .04
        P2=lambda v,yy: V(v[0],yy,v[1])
        for s0,s1,f0,f1 in((a,b,r0,r1),(e,c,r0,r1)):
            o0=(s0-f0); o1=(s1-f1); l0,l1=np.hypot(*o0),np.hypot(*o1); k0,k1=ov/l0,ov/l1; e0,e1=s0+o0*k0-ru*ext,s1+o1*k1+ru*ext; t0,t1=f0-ru*ext,f1+ru*ext; yl=y-rh*ov/((l0+l1)/2); n=V(o0[0],0,o0[1])/l0*rh+V(0,l0,0)
            S.quad([P2(e0,yl+.16),P2(e1,yl+.16),P2(t1,y+rh+.16),P2(t0,y+rh+.16)],n,'slate'); S.quad([P2(e0,yl),P2(e1,yl),P2(t1,y+rh),P2(t0,y+rh)],-n,'timber_tar'); S.quad([P2(e0,yl),P2(e1,yl),P2(e1,yl+.16),P2(e0,yl+.16)],V(o0[0],0,o0[1]),'timber_tar')
            for x0,x1,sn in((e0,t0,-1),(e1,t1,1)): S.quad([P2(x0,yl),P2(x1,y+rh),P2(x1,y+rh+.16),P2(x0,yl+.16)],V(ru[0],0,ru[1])*sn,'timber_tar')
        for u,v,w,sn in((a,e,r0,-1),(b,c,r1,1)): S.quad([P2(u,y),P2(v,y),P2(w,y+rh)],V(ru[0],0,ru[1])*sn,g1)
        S.beam(P2(r0-ru*ext,y+rh+.2),P2(r1+ru*ext,y+rh+.2),.3,.16,'stone')
        ch=r0+(r1-r0)*R.uniform(.15,.85)
        if p['name'] not in('炭屋',): S.box((ch[0],y+rh+.3,ch[1]),(.38,1.5,.32),ru,'masonry'); S.box((ch[0],y+rh+1.85,ch[1]),(.48,.08,.42),ru,'stone')
    else:
        g=grow(q,.42); c=np.mean(q,0); L=[math.dist(a,b) for a,b in zip(q,q[1:]+q[:1])]; X=np.array(q)-c; w,v=np.linalg.eigh(X.T@X); ax=v[:,1]; ln=max(np.ptp(X@ax)*.5-np.ptp(X@v[:,0])*.5,0)*.9; r=[c-ax*ln,c+ax*ln]; rh=min(.5*np.ptp(X@v[:,0]),4.6); yl=top-.12
        for a,b in zip(g,g[1:]+g[:1]):
            a,b=np.array(a),np.array(b); i,j=[int(math.dist(k,r[1])<math.dist(k,r[0])) for k in(a,b)]; o=(a+b)/2-c; n=V(o[0],np.hypot(*o)*1.2,o[1]); Q=[V(a[0],yl+.16,a[1]),V(b[0],yl+.16,b[1]),V(r[j][0],top+rh,r[j][1])]+([V(r[i][0],top+rh,r[i][1])] if i!=j else []); S.quad(Q,n,'slate'); S.quad([V(a[0],yl,a[1]),V(b[0],yl,b[1]),V(b[0],yl+.16,b[1]),V(a[0],yl+.16,a[1])],V(o[0],0,o[1]),'timber_tar')
        S.poly(g,yl,False,'timber_tar'); S.box((c[0]+ax[0]*.8,top+rh+.1,c[1]+ax[1]*.8),(.42,1.4,.36),ax,'masonry')
def shack(S,p,q,sg,R):
    y=p['y']; a,b,c,e=[np.array(q[k]) for k in(0,-3,-2,-1)]; d=(b-a)/math.dist(a,b); back=1.95+R.uniform(0,.5); fr=2.55+R.uniform(0,.4); P2=lambda v,yy: V(v[0],yy,v[1]); m='timber_grey' if R.random()<.6 else 'timber_tar'; cc=np.mean(q,0); L=math.dist(a,b)
    nf=np.array([d[1],-d[0]]); nf=nf if nf@((a+b)/2-cc)>0 else -nf
    S.wall(a,b,y-.4,y+back,nf,m,[(L*.5-.5,L*.5+.5,.4,2.2,.25,'timber_tar',m)]); S.wall(c,e,y-.4,y+back,-nf,m)
    for u,v,sn in((b,c,1),(e,a,-1)): S.wall(u,v,y-.4,y+back,d*sn,m)
    g=.35; f0,f1,b0,b1=a+nf*g-d*g,b+nf*g+d*g,e-nf*.1-d*g,c-nf*.1+d*g; S.quad([P2(f0,y+back),P2(f1,y+back),P2(b1,y+fr),P2(b0,y+fr)],(0,1,0),'timber_grey'); S.quad([P2(f0,y+back-.07),P2(f1,y+back-.07),P2(b1,y+fr-.07),P2(b0,y+fr-.07)],(0,-1,0),'timber_tar'); S.quad([P2(e,y+back),P2(c,y+back),P2(c,y+fr),P2(e,y+fr)],V(-nf[0],0,-nf[1]),m)
    for u,v,sn in((a,e,-1),(b,c,1)): S.quad([P2(u,y+back),P2(v,y+back),P2(v,y+fr)],V(d[0],0,d[1])*sn,m)
    for k,hw,hd in slices(q,d,2.5): S.cbox(k[0],k[1],hw,hd,y-2,y+back,d)
