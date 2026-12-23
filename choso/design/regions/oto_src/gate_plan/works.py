"""門と塔、露台、塀の段、沈む座、荷上げの段々、橋、見上げる物。橋の下・塔の中も本物の床と天井"""
from houses import *
Pt=lambda v,y: V(v[0],y,v[1])
def railing(S,a,b,y0,y1,h=.95,t=.24,mat='masonry',col=True,cap='stone'):
    """手すり壁。a→b、足もと y0→y1"""
    a=np.array(a,float); b=np.array(b,float); L=math.dist(a,b); d=(b-a)/L; n=np.array([-d[1],d[0]])*t/2
    for sg in(-1,1): S.quad([Pt(a+n*sg,y0-.3),Pt(b+n*sg,y1-.3),Pt(b+n*sg,y1+h),Pt(a+n*sg,y0+h)],V(n[0],0,n[1])*sg,mat)
    m=n*1.35; S.quad([Pt(a-m,y0+h+.1),Pt(b-m,y1+h+.1),Pt(b+m,y1+h+.1),Pt(a+m,y0+h+.1)],(0,1,0),cap)
    for sg in(-1,1): S.quad([Pt(a+m*sg,y0+h-.02),Pt(b+m*sg,y1+h-.02),Pt(b+m*sg,y1+h+.1),Pt(a+m*sg,y0+h+.1)],V(n[0],0,n[1])*sg,cap)
    for q,yy,s_ in((a,y0,-1),(b,y1,1)): S.quad([Pt(q-n,yy-.3),Pt(q+n,yy-.3),Pt(q+n,yy+h),Pt(q-n,yy+h)],V(d[0],0,d[1])*s_,mat)
    if col:
        k=max(1,int(abs(y1-y0)/.8)+1)
        for i in range(k): u=(i+.5)/k; c=a+(b-a)*u; yy=y0+(y1-y0)*u; S.cbox(c[0],c[1],L/k/2,t/2,yy-1.2,yy+h,d)
def slab(S,a,b,w,y0,y1,th,mat='timber_grey',under='timber_tar',plat=True,boards=False):
    a=np.array(a,float); b=np.array(b,float); L=math.dist(a,b); d=(b-a)/L; n=np.array([-d[1],d[0]])*w/2; q=lambda v,y: Pt(v,y)
    if boards:
        k=int(L/.32); R=rnd(str(a))
        for i in range(k): 
            if R.random()<.05 and 1<i<k-2: continue
            u=(i+.5)/k; j=R.uniform(-.07,.07); c=a+d*L*u+n*j; y=y0+(y1-y0)*u; S.box((c[0],y-.035,c[1]),(.145,.035,w/2+R.uniform(-.05,.08)),d,mat)
        for sg in(-.7,.7): S.beam(q(a+n*sg,y0-.18),q(b+n*sg,y1-.18),.18,.24,under)
    else:
        S.quad([q(a-n,y0),q(b-n,y1),q(b+n,y1),q(a+n,y0)],(0,1,0),mat); S.quad([q(a-n,y0-th),q(b-n,y1-th),q(b+n,y1-th),q(a+n,y0-th)],(0,-1,0),under)
        for sg in(-1,1): S.quad([q(a+n*sg,y0-th),q(b+n*sg,y1-th),q(b+n*sg,y1),q(a+n*sg,y0)],V(n[0],0,n[1])*sg,mat)
        for v,yy,sg in((a,y0,-1),(b,y1,1)): S.quad([q(v-n,yy-th),q(v+n,yy-th),q(v+n,yy),q(v-n,yy)],V(d[0],0,d[1])*sg,mat)
    if plat: S.slope((a[0],a[1],y0),(b[0],b[1],y1),w)
# ================= 門・塔・露台・塀の段
def gate():
    S=Solid('og_gate',(-60,42,668),'王都の入口の門。東の塔の中を回り段で20.5m登り、門の露台（y=20.6）へ出る。正面は落とし格子が半ばで止まる'); T=TOW; x0,x1,z0,z1=T['x0'],T['x1'],T['z0'],T['z1']; t=T['t']; yb,yt=41.4,T['y1']; top=yt+3.6
    # 外の壁。戸口：西の面の南寄り（門の口の中）、北の面の東寄り（露台）
    dz0,dz1=z1-t-1.75,z1-t-.35; ex=x1-t-1.0
    slit=lambda L,ys,us: [(u-.11,u+.11,y-yb,y-yb+1.25,t,None,'stone') for y,u in zip(ys,us)]
    S.wall((x0,z0),(x0,z1),yb,top,(-1,0),'masonry',[(dz0-z0,dz1-z0,42.05-yb,44.2-yb,t,None,'stone')]); S.wall((x0+t,z0+t),(x0+t,z1-t),yb,top,(1,0),'masonry',[(dz0-z0-t,dz1-z0-t,42.05-yb,44.2-yb,.02,None,'stone')])
    LW=x1-x0; LD=z1-z0; ys=[45.2,49.9,54.5,59.1]
    S.wall((x1,z0),(x1,z1),yb,top,(1,0),'masonry',slit(LD,[y+.6 for y in ys],[LD/2]*4)); S.wall((x1-t,z0+t),(x1-t,z1-t),yb,top,(-1,0),'masonry',[(LD/2-t-.11,LD/2-t+.11,y+.6-yb,y+1.85-yb,.02,None,'stone') for y in ys])
    S.wall((x0,z1),(x1,z1),yb,top,(0,1),'masonry',slit(LW,[y-.6 for y in ys],[LW/2]*4)); S.wall((x0+t,z1-t),(x1-t,z1-t),yb,top,(0,-1),'masonry',[(LW/2-t-.11,LW/2-t+.11,y-.6-yb,y+.65-yb,.02,None,'stone') for y in ys])
    dn=[(ex-.7-x0,ex+.7-x0,yt-yb,yt+2.2-yb,t,None,'stone')]; S.wall((x0,z0),(x1,z0),yb,top,(0,-1),'masonry',dn); S.wall((x0+t,z0+t),(x1-t,z0+t),yb,top,(0,1),'masonry',[(ex-.7-x0-t,ex+.7-x0-t,yt-yb,yt+2.2-yb,.02,None,'stone')])
    cb=lambda a,b,c,d,y0,y1: S.cbox((a+b)/2,(c+d)/2,(b-a)/2,(d-c)/2,y0,y1)
    cb(x0,x0+t,z0,dz0,39,top); cb(x0,x0+t,dz1,z1,39,top); cb(x0,x0+t,dz0,dz1,44.25,top); cb(x1-t,x1,z0,z1,39,top); cb(x0,x1,z1-t,z1,39,top); cb(x0,ex-.7,z0,z0+t,39,top); cb(ex+.7,x1,z0,z0+t,39,top); cb(ex-.7,ex+.7,z0,z0+t,39,yt-.05); cb(ex-.7,ex+.7,z0,z0+t,yt+2.25,top)
    # 芯柱と、回り段（18本の段、1本 1.142m）
    cx,cz=(x0+x1)/2,(z0+z1)/2; k=T['core']; S.box((cx,(yb+top)/2,cz),(k,(top-yb)/2,k),col=True,skip='tb'); ix0,ix1,iz0,iz1=x0+t,x1-t,z0+t,z1-t
    C=[((ix0+cx-k)/2,(iz1+cz+k)/2,(cx-k-ix0)/2,(iz1-cz-k)/2),((ix1+cx+k)/2,(iz1+cz+k)/2,(ix1-cx-k)/2,(iz1-cz-k)/2),((ix1+cx+k)/2,(iz0+cz-k)/2,(ix1-cx-k)/2,(cz-k-iz0)/2),((ix0+cx-k)/2,(iz0+cz-k)/2,(cx-k-ix0)/2,(cz-k-iz0)/2)]   # 南西→南東→北東→北西
    E_=[((cx-k,C[0][1]),(cx+k,C[1][1]),2*C[0][3]),((C[1][0],cz+k),(C[2][0],cz-k),2*C[1][2]),((cx+k,C[2][1]),(cx-k,C[3][1]),2*C[2][3]),((C[3][0],cz-k),(C[0][0],cz+k),2*C[3][2])]
    n=18; r=(yt-42.05)/n; S.poly([(ix0,iz0),(ix1,iz0),(ix1,iz1),(ix0,iz1)],42.05,True,'cobble'); S.flat(cx,cz,(ix1-ix0)/2,(iz1-iz0)/2,42.05)
    for i in range(n):
        ya=42.05+r*i; a,b,w=E_[i%4]; S.steps((*a,ya),(*b,ya+r),w,'stone',.165,under=.22); S.slope((*a,ya),(*b,ya+r),w); c=C[(i+1)%4]; y=ya+r; S.box((c[0],y-.15,c[1]),(c[2],.15,c[3]),mat='stone',plat=True)
    S.poly([(ix0,iz0),(ix1,iz0),(ix1,iz1),(ix0,iz1)],top-.5,False,'masonry')
    # 塔の頭
    S.box((cx,top+.25,cz),(LW/2+.35,.25,LD/2+.35),mat='stone'); 
    for i in range(5):
        for sx in(-1,1):
            u=(i-2)*1.95
            if abs(u)<LW/2: S.box((cx+u,top+1.2,cz+sx*(LD/2+.1)),(.55,.75,.25)); 
            if abs(u)<LD/2: S.box((cx+sx*(LW/2+.1),top+1.2,cz+u*.9),(.25,.75,.5))
    S.quad([Pt((x0,z0),top+.52),Pt((x1,z0),top+.52),Pt((x1,z1),top+.52),Pt((x0,z1),top+.52)],(0,1,0),'cobble')
    for zz in(z1,): S.box((cx,49,zz+.12),(LW/2+.15,.2,.2),mat='stone'); S.box((cx,57,zz+.12),(LW/2+.1,.16,.16),mat='stone')
    # 門の口（幅4.4m）と、西の塔
    gx0,gx1=-61.2,x0; ga,gz=665.2,672.2
    S.arch((gx0,(ga+gz)/2),(gx1,(ga+gz)/2),gz-ga,46.2,48.6,62.05,n=12); S.poly([(gx0-.02,ga),(gx1,ga),(gx1,gz),(gx0,gz)],62.05,True,'cobble'); S.cbox((gx0+gx1)/2,(ga+gz)/2,(gx1-gx0)/2,(gz-ga)/2,48.4,62.05)
    wx0=-70.4; S.wall((wx0,z1-.2),(gx0,z1-.2),yb,top-1,(0,1),'masonry',[(4.4,4.7,12,13.3,.4,'timber_tar','stone'),(4.4,4.7,6,7.3,.4,'timber_tar','stone')]); S.wall((wx0,z0+.3),(wx0,z1-.2),yb,top-1,(-1,0),'masonry'); S.wall((gx0,z0+.3),(gx0,z1-.2),yb,top-1,(1,0),'masonry'); S.wall((wx0,z0+.3),(gx0,z0+.3),yb,top-1,(0,-1),'masonry',[(6.6,8.,62.6-yb,64.8-yb,.4,'timber_tar','stone')]); S.cbox((wx0+gx0)/2,(z0+z1)/2,(gx0-wx0)/2,(z1-z0)/2-.25,39,top-1)
    S.box(((wx0+gx0)/2,top-.8,(z0+z1)/2),((gx0-wx0)/2+.3,.22,(z1-z0)/2+.1),mat='stone'); [S.box((wx0+.6+i*1.75,top+.1,z1-.1),(.5,.7,.25)) for i in range(6)]
    # 落とし格子（下は 1.0m 空き。そこを荷と車が塞ぐ）
    for i in range(8): x=gx0+.35+i*.53; S.box((x,46.1,667.3),(.05,3.,.06),mat='iron')
    for y in(43.5,44.7,45.9,47.1): S.box(((gx0+gx1)/2,y,667.3),((gx1-gx0)/2,.06,.05),mat='iron')
    S.cbox((gx0+gx1)/2,667.0,(gx1-gx0)/2,.6,39,48.6)
    R=rnd('荷'); 
    for i in range(9): S.box((gx0+.5+R.uniform(0,3.4),42.35+(i%3)*.62,667.9+R.uniform(-.3,.5)),(R.uniform(.35,.6),.31,R.uniform(.3,.45)),(1,R.uniform(-.4,.4)),'timber_grey')
    S.cbox((gx0+gx1)/2,668.,(gx1-gx0)/2,.8,39,44)
    # 門の露台
    g=GAL; y=g['y']; xe=g['x1']; S.box(((g['x0']+xe)/2,y-.25,(g['z0']+g['z1'])/2),((xe-g['x0'])/2,.25,(g['z1']-g['z0'])/2),mat='stone',plat=True); S.box((xe-1.1,y-.25,665.35),(1.1,.25,.75),mat='stone',plat=True)
    railing(S,(g['x0'],g['z0']+.14),(xe,g['z0']+.14),y,y); railing(S,(g['x0']+.14,g['z0']),(g['x0']+.14,g['z1']),y,y); railing(S,(xe-.14,g['z0']),(xe-.14,664.2),y,y)
    for x in np.arange(g['x0']+1.2,xe,2.9): S.beam(V(x,y-3.4,g['z1']),V(x,y-.6,g['z0']+.5),.3,.34); S.beam(V(x,y-.62,g['z1']),V(x,y-.62,g['z0']+.2),.3,.3)
    S.box((-43.,(41.4+y-.5)/2,665.4),(4.8,(y-.5-41.4)/2,.8),col=True,skip='t')          # 塔の東の壁台
    # 塀の段（露台→塀の歩廊 y=54.4 → 塀内）
    a,b,w=SA; S.steps((a[0]-0,a[1],a[2]),(b[0],b[1],b[2]),w,'stone',.17,under=13.); S.slope(b,a,w); railing(S,(a[0],a[1]-w/2+.12),(b[0],b[1]-w/2+.12),a[2],b[2])
    S.box((-20.8,54.15,664.2),(1.1,.25,1.95),mat='stone',plat=True); S.box((-20.8,47.6,664.2),(1.05,6.3,1.9),col=True); railing(S,(-19.8,662.3),(-19.8,665.9),54.4,54.4)
    a,b,w=SB; S.steps(b,a,w,'stone',.17,under=1.2); S.slope(b,a,w); railing(S,(a[0],a[1]-w/2+.12),(b[0],b[1]-w/2+.12),a[2],b[2]); 
    for i in range(6): u=(i+.5)/7.2; x=a[0]+(b[0]-a[0])*u; yy=a[2]+(b[2]-a[2])*u; S.box((x,(41.6+yy-1.)/2,663.3),(.5,(yy-1.-41.6)/2,.85),col=True,skip='t')
    L=6
    for i in range(12): u=(i+.5)/12; x=SA[0][0]+(SA[1][0]-SA[0][0])*u; yy=62.6+(54.4-62.6)*u; S.cbox(x,665.2,.65,.85,40,yy-.4); x=SB[0][0]+(SB[1][0]-SB[0][0])*u; yy=54.4+(43.1-54.4)*u; S.cbox(x,663.2,.87,.9,yy-1.6,yy-.55)
    return S
# ================= 沈む座と釣瓶の櫓
def seat():
    cx,cz,Rb,nb,rs,tr=BOWL; S=Solid('og_za',(cx,42,cz),'井戸の辻。四段の円い座がぜんぶ内を向き、底に井戸。三本足の釣瓶の櫓'); y=42.95
    for k in range(nb):
        r1=Rb-k*tr; r0=r1-tr if k<nb-1 else 0; yy=y-rs*(k+1); S.lathe((cx,0,cz),[(r1,yy+.012),(max(r0,.0),yy+.012)],40,'stone'); S.lathe((cx,0,cz),[(r1,yy+rs+.012),(r1,yy)],40,'stone')
        for i in range(0,40,4): pass
    S.lathe((cx,0,cz),[(Rb+.42,y-.02),(Rb+.4,y+.05),(Rb,y+.05),(Rb,y-.1)],40,'stone')
    yb=y-rs*nb; S.lathe((cx,0,cz),[(1.12,yb-.1),(1.08,yb+.78),(.80,yb+.78),(.78,yb-6)],20,'masonry'); S.lathe((cx,0,cz),[(1.18,yb+.70),(1.18,yb+.86),(.76,yb+.86),(.76,yb+.70)],20,'stone'); S.ccyl(cx,cz,1.12,yb-3,yb+.86)
    tp=y+8.6
    for i in range(3): a=2*math.pi*i/3+.5; q=V(cx+math.cos(a)*(Rb+.15),y-.3,cz+math.sin(a)*(Rb+.15)); e=V(cx-math.cos(a)*.25,tp,cz-math.sin(a)*.25); S.beam(q,e,.34,.34); S.ccyl(q[0],q[2],.3,y-1,y+2.2); S.lathe((q[0],0,q[2]),[(.5,y-.2),(.46,y+.28),(0,y+.3)],8,'stone')
    S.beam(V(cx,tp-.2,cz),V(cx,yb+1.6,cz),.05,.05,'timber_grey'); S.lathe((cx,0,cz),[(.0,yb+1.1),(.26,yb+1.1),(.32,yb+1.6)],10,'timber_grey'); S.lathe((cx,0,cz),[(.32,yb+1.6),(.26,yb+1.12)],10,'timber_tar')
    for k in(3.2,5.6): R_=(Rb+.15)*(1-(k)/(tp-y)); q=[V(cx+math.cos(2*math.pi*i/3+.5)*R_,y+k,cz+math.sin(2*math.pi*i/3+.5)*R_) for i in range(3)]; [S.beam(q[i],q[(i+1)%3],.14,.16) for i in range(3)] if k>5 else None
    return S
# ================= 荷上げの段々
def terrace():
    S=Solid('og_dan',(-48,43,592),'荷上げの段々。谷底から棚二枚（+3.2m・+6.6m）を荷段と滑りで登り、岩刻みの段で二段目の裏段へ出る')
    def ret(a,b,y0,y1,n,k=3.1,arcs=True,cop=True):
        L=math.dist(a,b); m=int(L/k); op=[(L*(i+.5)/m-1.,L*(i+.5)/m+1.,.0,min(2.35,y1-y0-.6),.8,'timber_tar','stone') for i in range(m)] if arcs and m else []
        S.wall(a,b,y0-.6,y1,n,'masonry',[(o[0],o[1],0,o[3]+.6)+o[4:] for o in op]); d=(np.array(b)-a)/L; c=(np.array(a)+b)/2+np.array(n)*.03
        if cop: S.box((c[0],y1-.02,c[1]),(L/2,.13,.2),d,'stone')
    ret((-51.4,580.6),(-51.4,587.7),43.55,46.75,(-1,0)); ret((-51.4,590.3),(-51.4,596.3),43.55,46.75,(-1,0)); ret((-46.2,587.4),(-46.2,603.8),46.75,50.1,(-1,0)); 
    a,b,w=RAMP[0][1:4]; S.steps(a,b,w,'stone',.18); a,b,w=RAMP[2][1:4]; S.steps(a,b,w,'stone',.18)
    # 荷段の脇と、滑りの溝
    S.quad([V(-49.2,43.5,602.3),V(-49.2,43.5,596.4),V(-49.2,46.75,596.4),V(-49.2,46.75,602.3)],(-1,0,0),'masonry'); S.quad([V(-44.05,46.7,581.1),V(-44.05,46.7,587.3),V(-44.05,50.1,587.3),V(-44.05,50.1,581.1)],(-1,0,0),'masonry')
    a,b,w=RAMP[1][1:4]; S.quad([V(a[0],a[2]+.03,a[1]-1.3),V(b[0],b[2]+.03,b[1]-1.3),V(b[0],b[2]+.03,b[1]+1.3),V(a[0],a[2]+.03,a[1]+1.3)],(0,1,0),'stone')
    for z in(587.7,590.3):
        s=1 if z<589 else -1; S.quad([V(-51.4,43.4,z),V(-48.4,43.4,z),V(-48.4,46.75,z),V(-51.4,46.75,z)],(0,0,s),'masonry'); y_=43.5+3.25*(3.2/6.2); S.quad([V(-54.6,43.3,z),V(-51.4,43.3,z),V(-51.4,y_,z),V(-54.6,43.5,z)],(0,0,-s),'masonry')
        S.beam(V(-54.6,43.62,z+s*.12),V(-48.4,46.87,z+s*.12),.22,.2,'timber_tar')
    [S.beam(V(-54.6+6.2*i/9,43.56+3.25*i/9,587.75),V(-54.6+6.2*i/9,43.56+3.25*i/9,590.25),.16,.1,'timber_grey') for i in range(1,9)]
    # 裏の崖の岩刻みの段
    for r in RAMP[3:5]: S.steps(r[1],r[2],r[3],'stone',.18,under=1.4)
    a,b,w=RAMP[3][1:4]; railing(S,(a[0]-.8,a[1]-3),(b[0]-.8,b[1]),a[2]+(b[2]-a[2])*3/19.6,b[2],.55,.3)
    S.wall((-38.9,603),(-39.9,580),49.5,62.35,(-1,0),'masonry',[(u,u+1.3,v,v+2.,.5,'timber_tar','stone') for u,v in((14,7.4),(18,8.6))]); 
    # 南北の壁と、腕木
    ret((-57.4,580.6),(-46.2,580.6),43.3,50.4,(0,1),4.,False); ret((-46.2,580.6),(-41.6,580.6),50.1,53.2,(0,1),4.,False,True)
    S.beam(V(-43.4,50.,593.4),V(-43.4,58.2,593.4),.42,.42); S.beam(V(-42.6,57.6,593.4),V(-49.4,58.6,592.6),.3,.34); S.beam(V(-43.4,54.4,593.4),V(-46.6,58.,593.),.2,.22); S.ccyl(-43.4,593.4,.35,49,58); S.beam(V(-49.,58.4,592.65),V(-49.,55.2,592.65),.05,.05,'timber_grey'); S.box((-49.,54.6,592.65),(.75,.55,.6),(1,.3),'timber_grey')
    for x,z,y in((-52.6,599.6,43.55),(-48.2,583.4,46.75),(-42.9,599.8,50.1)): S.box((x,y+.45,z),(1.1,.5,.7),(1,.25),'timber_grey',col=True); S.box((x+.2,y+1.3,z),(.6,.36,.5),(1,-.2),'timber_grey')
    return S
# ================= 通りの橋と渡し、中庭の塀、高い歩道、水路の渡し、西の汲み段
def street():
    S=Solid('og_tori',(-60,43,615),'大門通りから奥の通りまでの、頭の上と足もと。住み橋・渡し廊・高い歩道・水路の渡し・中庭の塀')
    # 高い歩道
    a,b=np.array(WALK[0]),np.array(WALK[1]); d=(b-a)/math.dist(a,b); L=math.dist(a,b); n=np.array([-1.,0]) ; y0=lambda u: 42.4+(42.75-42.4)*u/L; k=2.6
    P0=[(0,0),(k,1.6),(L-k,1.6),(L,0)]
    for (u0,h0),(u1,h1) in zip(P0[:-1],P0[1:]):
        p,q=a+d*u0,a+d*u1; S.quad([Pt(p,41.9),Pt(q,41.9),Pt(q,y0(u1)+h1+.02),Pt(p,y0(u0)+h0+.02)],(-1,0,0),'masonry')
        if h0==h1: railing(S,p+np.array([.16,0]),q+np.array([.16,0]),y0(u0)+h0,y0(u1)+h1,.5,.3)
    e=np.array([.86,0]); S.steps((*(a+e),y0(0)),(*(a+d*k+e),y0(k)+1.6),1.6,'stone',.18); S.steps((*(b+e),y0(L)),(*(b-d*k+e),y0(L-k)+1.6),1.6,'stone',.18)
    # 客の渡し廊
    a,b=np.array([-63.4,646.6]),np.array([-55.9,645.4]); d=(b-a)/math.dist(a,b); n=np.array([-d[1],d[0]]); y=49.1; L=math.dist(a,b); slab(S,a,b,2.4,y,y,.2,'timber_grey',plat=False)
    for sg in(-1,1): S.wall(a+n*1.2*sg,b+n*1.2*sg,y-.1,y+2.3,n*sg,'og_plaster',[(L*(i+.5)/3-.42,L*(i+.5)/3+.42,.9,1.9,.12,'timber_tar','timber_tar') for i in range(3)]); [S.beam(Pt(a+d*u+n*1.23*sg,y-.2),Pt(a+d*u+n*1.23*sg,y+2.3),.13,.13) for u in np.linspace(.1,L-.1,4)]
    S.beam(Pt(a,y-.4),Pt(b,y-.4),.3,.4); [S.quad([Pt(a+n*1.6*sg,y+2.2),Pt(b+n*1.6*sg,y+2.2),Pt(b,y+3.2),Pt(a,y+3.2)],V(n[0]*sg,1.4,n[1]*sg),'slate') for sg in(-1,1)]; S.quad([Pt(a+n*1.6,y+2.2),Pt(b+n*1.6,y+2.2),Pt(b-n*1.6,y+2.2),Pt(a-n*1.6,y+2.2)],(0,-1,0),'timber_tar'); c=(a+b)/2; S.cbox(c[0],c[1],L/2,1.3,y-.6,y+3,d)
    # 住み橋：石の迫りの上に二階建て
    z0,z1=608.6,613.8; zc=(z0+z1)/2; xw,xe=-63.4,-56.6; S.arch((xw,zc),(xe,zc),z1-z0,45.6,48.7,50.1,n=12)
    for x0,x1 in((-66.9,xw),(xe,-55.2)):
        S.wall((x0,z1),(x1,z1),42.2,50.1,(0,1),'masonry'); S.wall((x0,z0),(x1,z0),41.,50.1,(0,-1),'masonry'); S.wall((x1 if x1==xw else x0,z0),(x1 if x1==xw else x0,z1),42.2,50.1,(1 if x1==xw else -1,0),'masonry',[(1.6,3.6,.6,2.9,.7,'masonry','stone')]); S.cbox((x0+x1)/2,zc,(x1-x0)/2,(z1-z0)/2,40,50)
    S.cbox(-61,zc,6,(z1-z0)/2,48.6,56); x0,x1=-66.9,-53.6; L=x1-x0; S.quad([V(x0,50.1,z0),V(x1,50.1,z0),V(x1,50.1,z1),V(x0,50.1,z1)],(0,1,0),'stone')
    for z,sg in((z1+.45,1),(z0-.45,-1)):
        w=[(L*(i+.5)/5-.4,L*(i+.5)/5+.4,1.+3*f,2.2+3*f,.3,['timber_tar','timber_grey','masonry'][(i*2+f)%3],'timber_tar') for i in range(5) for f in(0,1)]; S.wall((x0,z),(x1,z),50.1,56.1,(0,sg),'og_plaster',w); S.quad([V(x0,50.1,z),V(x1,50.1,z),V(x1,50.1,z-.45*sg),V(x0,50.1,z-.45*sg)],(0,-1,0),'timber_tar')
        for u in np.linspace(.1,L-.1,9): S.beam(V(x0+u,50.1,z+.04*sg),V(x0+u,56.1,z+.04*sg),.12,.2)
        for yy in(50.2,53.1,56.): S.beam(V(x0,yy,z+.05*sg),V(x1,yy,z+.05*sg),.12,.22)
        [S.beam(V(x0+u,50.,z+.05*sg),V(x0+u,48.9,z-.45*sg),.16,.18) for u in np.linspace(.6,L-.6,8)]
        S.quad([V(x0,56.0,z+.4*sg),V(x1,56.,z+.4*sg),V(x1,58.9,zc),V(x0,58.9,zc)],(0,1.05,sg),'slate'); S.quad([V(x0,55.98,z+.4*sg),V(x1,55.98,z+.4*sg),V(x1,55.98,z),V(x0,55.98,z)],(0,-1,0),'timber_tar')
    for x,sg in((x0,-1),(x1,1)): S.wall((x,z0-.45),(x,z1+.45),50.1,56.1,(sg,0),'og_plaster'); S.quad([V(x,56.1,z0-.45),V(x,56.1,z1+.45),V(x,58.9,zc)],(sg,0,0),'og_plaster')
    for x in(-64.2,-58.9): S.box((x,59.2,zc),(.36,1.2,.34),mat='masonry')
    # 中庭の塀
    for (p,q),h in WALLS2:
        p,q=np.array(p),np.array(q); L=math.dist(p,q); d=(q-p)/L; n=np.array([-d[1],d[0]])*.3; yb=42.4
        for sg in(-1,1): S.wall(p+n*sg,q+n*sg,yb,yb+h+.4,n*sg/.3,'masonry',[(L*(i+.5)/2-.5,L*(i+.5)/2+.5,1.5,3.4,.25,'masonry','stone') for i in range(2)] if L>5 else [])
        for u,s_ in((p,-1),(q,1)): S.quad([Pt(u-n,yb),Pt(u+n,yb),Pt(u+n,yb+h+.4),Pt(u-n,yb+h+.4)],V(d[0],0,d[1])*s_,'masonry')
        c=(p+q)/2; S.box((c[0],yb+h+.45,c[1]),(L/2+.1,.1,.42),d,'stone'); S.cbox(c[0],c[1],L/2,.3,40,yb+h+.4,d)
    S.arch((-59.88,635.7),(-60.28,630.3),.62,45.2,46.6,47.3); S.box((-60.08,47.4,633),(2.8,.1,.42),(-.074,-.997),'stone'); S.cbox(-60.08,633,2.7,.31,46.4,47.4,(-.074,-.997))
    # 水路の縁と、戸口ごとの渡し
    for off_ in(-CANW/2-.02,CANW/2+.02):
        pts=[(x+off_,z) for x,z in CANAL]
        for p,q in zip(pts[:-1],pts[1:]):
            p,q=np.array(p),np.array(q); d=(q-p)/math.dist(p,q); z_=(p[1]+q[1])/2; y=np.interp(z_,[584,609.4],[43.65,42.95]); c=(p+q)/2+np.array([.17*np.sign(off_),0]); S.box((c[0],y-.05,c[1]),(math.dist(p,q)/2,.16,.2),d,'stone'); S.quad([Pt(p,y-1.4),Pt(q,y-1.4),Pt(q,y),Pt(p,y)],(-np.sign(off_),0,0),'masonry')
    for p in P:
        if p.get('can'): c=(np.array(p['front'][0])+p['front'][-1])/2; y=np.interp(c[1],[584,609.4],[43.65,42.95]); S.box((c[0]+1.15,y+.02,c[1]),(1.35,.12,.75),mat='stone',plat=True)
    S.box((-62.5,43.05,593.9),(1.5,.1,1.0),mat='stone',plat=True)
    # 屋根渡り（三つの板橋）
    xs_=[(-81.6,-74.2),(-65.0,-56.2),(-44.6,-38.9)]
    for x0,x1 in xs_:
        z=lambda x: 603.6+(x+82)/42.6; h0,h1=[max(gh(x,z(x)),61.0) if x in(-81.6,-38.9) else 61.12 for x in(x0,x1)]; slab(S,(x0,z(x0)),(x1,z(x1)),1.5,h0+.06,h1+.06,.1,boards=True)
        for sg in(-.72,.72): S.beam(V(x0,h0+1.05,z(x0)+sg),V(x1,h1+1.0,z(x1)+sg),.05,.05,'timber_grey')
    # 物干し渡り
    slab(S,(-32.4,611.8),(-33.6,634.5),1.3,64.6,64.6,.1,boards=True)
    # 西の汲み段：まん中を水の筋が落ちる
    r=next(r for r in R if r[0]=='西の汲み段')[1]
    for a,b in zip(r[:-1],r[1:]):
        if b[2]-a[2]<1: continue
        a2,b2=np.array(a[:2]),np.array(b[:2]); d=(b2-a2)/math.dist(a2,b2); n=np.array([-d[1],d[0]])
        for sg in(-1,1): o=n*sg*1.0; S.steps((*(a2+o),a[2]),(*(b2+o),b[2]),1.2,'stone',.18)
        for sg in(-1,1): S.beam(Pt(a2+n*sg*.34,a[2]+.12),Pt(b2+n*sg*.34,b[2]+.12),.16,.42,'stone')
    # 段の頭の灯籠
    y=gh(-99.6,629.2); S.box((-99.6,y+1.1,629.0),(.16,1.3,.16),mat='stone',col=True); S.box((-99.6,y+2.7,629.0),(.3,.32,.3),mat='timber_tar'); S.box((-99.6,y+3.12,629.0),(.42,.08,.42),mat='slate')
    return S
def paths():
    S=Solid('og_dango',(-85,62,620),'段の街と踊り場、塀の龕、塀渡り、棚渡り')
    for n,q,w,k in R:
        if k!='段' or n in('西の汲み段',): continue
        for a,b in zip(q[:-1],q[1:]):
            if abs(b[2]-a[2])/max(math.dist(a[:2],b[:2]),.1)>.14: S.steps(tuple(a),tuple(b),w-.1,'stone',.18)
    for n,a,b,w,st in RAMP:
        if n.startswith('樋の刻み段'): S.steps(a,b,w,'stone',.18)
    # 塀の龕（石切り段の下）と塀へ上がる口
    x,z,y=-99.3,666.0,gh(-99.3,664.6); S.wall((x-1.6,z),(x+1.6,z),y-.5,y+4,(0,-1),'masonry',[(1.,2.2,1.4,3.2,.45,'timber_tar','stone')]); S.box((x,y+4.05,z+.1),(1.7,.1,.3),mat='stone'); [S.wall((x+s*1.6,z),(x+s*1.6,z+.6),y-.5,y+4,(s,0),'masonry') for s in(-1,1)]
    # 塀渡り：水担ぎの屋上から塀の歩廊へ
    ya=topy(next(p for p in P if p['name']=='水担ぎ・弟')); a,b=(-90.6,655.9),(-90.6,666.4); slab(S,a,b,1.9,ya,54.42,.35,'stone','masonry'); [railing(S,(a[0]+s*.85,a[1]+.4),(b[0]+s*.85,b[1]),ya,54.42,.6,.2) for s in(-1,1)]; S.arch((-90.6,656.8),(-90.6,665.9),1.9,ya-4.6,ya-1.1,ya-.33,n=10)
    a,b=(-143.3,599.2),(-147.6,590.4); slab(S,a,b,1.4,73.05,max(gh(*b),73),.1,boards=True)
    return S
def aqueduct():
    S=Solid('og_tobi',(-58.5,62,563.8),'樋の大橋。長さ44m・谷底から38m。まん中の迫りは落ち、舟の板で樋だけがつながる'); a,b=np.array([-80.5,566.5]),np.array([-36.5,561.]); L=math.dist(a,b); d=(b-a)/L; y=81.6; us=[0,10.2,28.8,L]; w=2.6; pt=lambda u: a+d*u
    for u in us[1:3]: c=pt(u); g=min(gh(*c),50); S.box((c[0],(g-1+y-4.4)/2,c[1]),(1.15,(y-4.4-g+1)/2,1.25),d,col=True); [S.box((c[0],yy,c[1]),(1.35,.16,1.45),d,'stone') for yy in(56,68)]
    for u0,u1 in((us[0],us[1]-1.1),(us[2]+1.1,us[3])):
        S.arch(pt(u0),pt(u1),w,y-4.6,y-1.2,y-.2,n=12); c0,c1=pt(u0),pt(u1); c=(c0+c1)/2; S.cbox(c[0],c[1],(u1-u0)/2,w/2,y-1.6,y-.2,d)
        if u1-u0>8: S.arch(pt(u0),pt(u1),1.6,y-19,y-15.4,y-14.4,n=12)
    for u in us[1:3]: c=pt(u); S.box((c[0],y-2.3,c[1]),(1.15,2.1,1.3),d)
    for u0,u1,m in((0,11.2,'stone'),(27.8,L,'stone')): slab(S,pt(u0),pt(u1),w,y,y,.3,m); [railing(S,pt(u0)+s*1.15*np.array([-d[1],d[0]]),pt(u1)+s*1.15*np.array([-d[1],d[0]]),y,y,.7,.25) for s in(-1,1)]
    slab(S,pt(11.2),pt(27.8),1.5,y,y,.2,boards=True); n=np.array([-d[1],d[0]])
    for s in(-1,1):
        S.beam(Pt(pt(11)+n*s*.8,y-4.2),Pt(pt(19.5)+n*s*.8,y-.5),.26,.3); S.beam(Pt(pt(28)+n*s*.8,y-4.2),Pt(pt(19.5)+n*s*.8,y-.5),.26,.3); S.beam(Pt(pt(11)+n*s*.72,y+.95),Pt(pt(28)+n*s*.72,y+.9),.05,.05,'timber_grey')
    # 折れた迫りの歯
    for u,q in((12.4,-1),(26.6,1)): c=pt(u); S.box((c[0],y-2.6,c[1]),(.75,.9,1.2),d); 
    return S
def talls3():
    from tall import h1,at
    o=[]
    S=Solid('og_kubi',(-71,89,553),'首なが：水籠を吊る木の腕。高さ35m'); y=float(at(h1,-71,553)); t=y+35
    for sx,sz in((-3.2,-2.6),(-3.2,2.6),(1.6,-2.4),(1.6,2.4)): S.beam(V(-71+sx,y-.8,553+sz),V(-71.3+sx*.12,t-6,553+sz*.12),.7,.75); S.ccyl(-71+sx,553+sz,.5,y-2,y+3)
    for k in(.2,.42,.64,.84):
        q=[V(-71+sx*(1-k)+(-.3+sx*.12)*k,y+k*29,553+sz*(1-k)+sz*.12*k) for sx,sz in((-3.2,-2.6),(1.6,-2.4),(1.6,2.4),(-3.2,2.6))]; [S.beam(q[i],q[(i+1)%4],.3,.34) for i in range(4)]
    S.beam(V(-77.2,t-7.6,549.4),V(-66,t-2.4,556.4),.9,1.); S.beam(V(-66,t-2.4,556.4),V(-60.3,t-5.6,560.6),.7,.8); S.beam(V(-71.3,t-6,553),V(-68.6,t+.4,554.8),.5,.5); S.beam(V(-68.6,t+.4,554.8),V(-60.3,t-5.4,560.6),.1,.1,'iron'); S.beam(V(-68.6,t+.4,554.8),V(-77,t-7.3,549.5),.1,.1,'iron'); S.lathe((-76.6,0,549.8),[(0,t-13.2),(1.5,t-13.2),(1.8,t-9.4),(1.8,t-9.2),(0,t-9.)],12,'timber_grey'); S.beam(V(-60.3,t-5.8,560.6),V(-60.3,90.5,560.6),.09,.09,'timber_grey'); o.append(S)
    S=Solid('og_taru',(-157,62,634),'傾き樽：煉瓦の水塔。頂が樽の形で七度傾く。東の面に番の窓'); y=float(at(h1,-157,634)); tl=(math.radians(7),0.); S.lathe((-157,y,634),[(5.4,-2),(5.2,1),(4.5,2),(4.1,14),(3.8,27),(5.2,28.6),(5.2,29.2)],22,'og_brick',tl); S.lathe((-157,y,634),[(5.2,29.2),(6.1,31),(6.9,35),(6.9,38),(6.1,42.6),(6.4,42.8),(6.4,43.4)],22,'timber_grey',tl); S.lathe((-157,y,634),[(6.4,43.4),(.2,47.4)],22,'slate',tl)
    for yy,r in((31.4,6.32),(35,6.98),(38.4,6.95),(41.4,6.45)): S.lathe((-157,y,634),[(r,yy),(r+.12,yy),(r+.12,yy+.34),(r,yy+.34)],22,'iron',tl)
    for k in(5,11,17,23): S.lathe((-157,y,634),[(4.5-.03*k,k),(4.9-.03*k,k+.1),(4.9-.03*k,k+.4),(4.5-.03*k,k+.5)],22,'stone',tl)
    bx=-157+24*math.sin(tl[0])+4.0; S.box((bx+.5,y+22.6,634),(1.3,.16,2.6),mat='timber_grey'); S.box((bx+.1,y+24,634),(.95,1.3,1.5),mat='timber_tar'); S.quad([V(bx-.9,y+25.9,632.1),V(bx+1.5,y+25.2,632.1),V(bx+1.5,y+25.2,635.9),V(bx-.9,y+25.9,635.9)],(0,1,0),'slate'); [S.beam(V(bx+1.6,y+22.4,634+s*2),V(bx-.9,y+19.8,634+s*1.6),.22,.24) for s in(-1,1)]; S.ccyl(-157,634,5.3,y-3,y+27); o.append(S)
    S=Solid('og_futago',(28,140,330),'拍の双塔。西が吸い、東が吐く。東は中で樹が育って止まった'); 
    for dx,b_ in((-10,0),(11,1)):
        x=28+dx; y=float(at(h1,x,330)); S.lathe((x,y,330),[(4.6,-3),(4.2,3),(3.3,20),(3.1,40),(3.7,44),(3.7,45)]+([(3.4,50),(2.9,57),(1.2,61.5),(0,62)] if not b_ else [(5.2,49),(5.8,53),(4.6,58),(1.6,61),(0,62)]),16,'masonry'); [S.lathe((x,y,330),[(3.6,k),(4.2,k+.2),(4.2,k+.7),(3.5,k+.9)],16,'stone') for k in(12,28,44)]; S.ccyl(x,330,4.4,y-3,y+50)
        if b_: [S.beam(V(x+math.cos(a)*2.6,y+h,330+math.sin(a)*2.6),V(x+math.cos(a+.3)*7.6,y+h+3.4,330+math.sin(a+.3)*7.6),.5,.5) for a,h in((.4,50),(1.9,53),(3.2,47),(4.6,51),(5.5,55))]
    o.append(S)
    S=Solid('og_sakasa',(-132,90,500),'さかさ塔。上ほど太く、窓も扉も逆さに付く'); y=float(at(h1,-132,500)); S.lathe((-132,y,500),[(3.4,-3),(3.0,2),(2.6,8),(3.2,18),(4.6,30),(6.2,42),(7.4,50),(7.8,50.4),(7.8,52),(0,52.4)],18,'masonry',(math.radians(2.2),1.)); [S.lathe((-132,y,500),[(r,k),(r+.35,k+.15),(r+.35,k+.6),(r,k+.8)],18,'stone',(math.radians(2.2),1.)) for k,r in((14,2.95),(26,4.15),(38,5.65))]; S.ccyl(-132,500,3.2,y-3,y+30); o.append(S)
    return o
