"""段5：家・石段・橋・塀・足場・旗竿を、単純な形で kit と同じ書式に書き出す（下見用。造形班の v_ 部品が揃ったら差し替える）。
python boxes.py <写し>   写し/game/assets/kit/mura_box.bin・kit.json と 写し/design/kit.json・regions/shima.json を書き替える。元の choso には触らない"""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from land import *
class M:
    def __init__(s): s.P={}; s.col=[]; s.plat=[]
    def tri(s,m,a,b,c):
        a,b,c=[np.array(q,float) for q in(a,b,c)]; nn=np.cross(b-a,c-a); l=np.linalg.norm(nn)
        if l<1e-9: return
        s.P.setdefault(m,[]).append((a,b,c,nn/l))
    def quad(s,m,a,b,c,d): s.tri(m,a,b,c); s.tri(m,a,c,d)
    def box(s,m,c,h,a=0.,rx=0.,rz=0.,base=None,top=None):
        """中心 c、半分の大きさ h。a は y まわり、rx rz は傾き"""
        ca,sa=math.cos(a),math.sin(a); Rx=np.array([[1,0,0],[0,math.cos(rx),-math.sin(rx)],[0,math.sin(rx),math.cos(rx)]]); Rz=np.array([[math.cos(rz),-math.sin(rz),0],[math.sin(rz),math.cos(rz),0],[0,0,1]]); Ry=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]]); R=Ry@Rx@Rz
        V=[np.array(c)+R@np.array([x*h[0],y*h[1],z*h[2]]) for x in(-1,1) for y in(-1,1) for z in(-1,1)]
        for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): s.quad(m,*[V[i] for i in f])
    def pack(s,o):
        P=[];N_=[];I=[];g=[];r=0.
        for m,T in s.P.items():
            a=len(I)
            for A_,B_,C_,nn in T:
                k=len(P); P+=[A_,B_,C_]; N_+=[np.r_[nn,1.]]*3; I+=[k,k+1,k+2]
            g.append([m,a,len(I)-a])
        P=np.array(P,'f4'); assert len(P)<65535,len(P); N_=np.round(np.array(N_)*127).astype('i1'); b=P.tobytes()+N_.tobytes()+np.array(I,'u2').tobytes(); b+=b'\0'*((-len(b))%4); lo,hi=P.min(0),P.max(0)
        return b,dict(f=KF,mat=g[0][0],v=len(P),i=len(I),o=o,r=round(float(np.linalg.norm(P,axis=1).max()),2),g=g),[round(float(v),2) for v in 2*np.maximum(abs(lo),abs(hi))]
MODS={}; PUT=[]; KUMI=set(json.load(open(ROOT+'/design/kit.json')).get('mura_kumi',{})); KF='mura_box.bin'
OPENH={'宿','抜けた若者の家','鐘直しの鍛冶','燻し小屋'}
def DOORS(k,b):
    if k in('舟小屋','網小屋'): return []
    r=[({'S':(0,1),'E':(1,0),'W':(-1,0)}[b['door'][0]],b['door'][1])]
    if k=='父の家': r.append(((1,0),-.1))
    return r
def put(name,m,x,y,z,a=0.): MODS[name]=m; PUT.append((name,x,y,z,a))
WM={'宿':'timber','長の家':'masonry','鐘直しの鍛冶':'masonry','舟小屋':'timber_tar','網小屋':'timber_grey','燻し小屋':'timber_tar','父の家':'stone','機を織る女':'timber_grey','魚を干す女':'timber_grey','抜けた若者の家':'timber'}
RM_={'宿':'slate','長の家':'slate','鐘直しの鍛冶':'slate','父の家':'thatch','舟大工':'timber_grey','舟小屋':'timber_grey','燻し小屋':'timber_tar','網小屋':'timber_grey','機を織る女':'timber_grey','魚を干す女':'timber_grey'}
def nails(m):
    # 戸（局所 x=-2.0, z=-.1）の足もとに、曲がった釘が帯になって積もる。長さ16〜22cm の大釘。戸の幅だけは踏み分けられて薄い
    g=np.random.default_rng(5); n=0
    hill=lambda d,z: .46*math.exp(-(d/.42)**2)*(math.exp(-((z-1.15)/.62)**2)+.75*math.exp(-((z+1.3)/.5)**2)+.22)   # 戸の南（z=1.15）が高い
    for zc,hw in((1.15,.75),(-1.3,.6)):
        for k in range(7): f=1-k/7; m.box('iron',(-2.02-.55*f*.5,.44*(1-f)*(1 if zc>0 else .75)+.02,zc),(.55*f*.5+.05,.04,hw*f),.06*k)
    while n<420:
        d=abs(g.normal(0,.75)); z=g.uniform(-2.5,2.6); p=(math.exp(-((z-1.15)/.8)**2)+.8*math.exp(-((z+1.3)/.65)**2)+.35)*math.exp(-(d/1.3)**2)
        if g.random()>p: continue
        y=hill(d,z)+.02; a=g.uniform(0,6.28); l=g.uniform(.065,.10); t=g.normal(0,.35); x=-2.03-d; ca,sa=math.sin(a),math.cos(a); m.box('iron',(x,y,z),(.013,.013,l),a,rx=t); b2=a+g.choice([-1,1])*g.uniform(.5,1.3); e=np.array([x+ca*l,y-math.sin(t)*l,z+sa*l]); m.box('iron',(e[0]+math.sin(b2)*l*.8,e[1]+.012,e[2]+math.cos(b2)*l*.8),(.013,.013,l*.8),b2,rx=-t*.6); n+=1
        if n%3==0: m.box('iron',(x-ca*l,y+.004,z-sa*l),(.032,.032,.010),a,rx=t)
for i,(k,b) in enumerate(HOUSES.items()):
    m=M(); wm=WM.get(k,'stone'); rm=RM_.get(k,'thatch'); openf=k in('舟小屋','網小屋')
    for bi,q in enumerate(b['blocks']):
        u0,v0,w,d,r,fl,f,ex=q; a=math.pi/2 if r==1 else r; e,rg=heights(q); c,s=math.cos(a),math.sin(a); L=lambda u,y,v:(u0+u*c+v*s,y,v0-u*s+v*c)
        under=2.5 if k=='魚を干す女' else 0; B0=-1.6-under; hw,hd=w/2,d/2; T=.27
        def wall(mt,u,v,hu,hv,y0,y1): m.box(mt,L(u,(y0+y1)/2,v),(hu,(y1-y0)/2,hv),a); m.col.append(dict(x=round(L(u,0,v)[0],2),z=round(L(u,0,v)[2],2),a=round(a,3),w=round(hu,2),l=round(hv,2),h=round(y1,2),b=round(y0,2)))
        if f=='tower':
            for su,sv in((1,0),(-1,0),(0,1),(0,-1)): wall('masonry',su*(hw-T),sv*(hd-T),T if su else hw,T if sv else hd,B0,e+.5)
            if w>3:
                for su in(-1,0,1):
                    for sv in(-1,0,1):
                        if su or sv: m.box('masonry',L(su*(hw-.35),e+.85,sv*(hd-.35)),(.35,.35,.35),a)
                for y in(3,6,8.6): m.box('timber_tar',L(0,y,hd),(.16,.55,.06),a); m.box('timber_tar',L(hw,y,0),(.06,.55,.16),a)
            continue
        jet=.5 if k=='宿' else 0
        for su,sv in((1,0),(-1,0),(0,1),(0,-1)):
            if openf and ((k=='網小屋' and sv==1) or (k=='舟小屋' and sv==-1)): continue
            y1=e if f!='shed' else (e if su==1 else rg if su==-1 else e); y1=y1 if f!='ruin' else e*(.55+.4*abs(math.sin(su*2+sv*3+1)))
            top=min(y1,2.5) if fl>=2 else y1; mt=wm if fl<2 else 'stone'; ds=[(D_,o_) for D_,o_ in DOORS(k,b) if bi==0 and tuple(np.round([c*D_[0]-s*D_[1],s*D_[0]+c*D_[1]]).astype(int))==(su,sv)]
            if not ds: wall(mt,su*(hw-T),sv*(hd-T),T if su else hw,T if sv else hd,B0,top); continue
            D_,o_=ds[0]; full=hd if su else hw; t0=(o_*(-s if D_[1] else c)) if not su else (o_*(s if D_[1] else c)); t0=(o_*c if D_[1] else -o_*s) if not su else (o_*s if D_[1] else o_*c); g_=.55
            for a0,a1 in((-full,t0-g_),(t0+g_,full)):
                if a1-a0>.05: wall(mt,su*(hw-T) if su else (a0+a1)/2,sv*(hd-T) if sv else (a0+a1)/2,T if su else (a1-a0)/2,T if sv else (a1-a0)/2,B0,top)
            m.box(mt,L(su*(hw-T) if su else t0,(2.1+top)/2,sv*(hd-T) if sv else t0),(T if su else g_,(top-2.1)/2,T if sv else g_),a); m.box('stone',L(su*(hw-T) if su else t0,B0/2-.02,sv*(hd-T) if sv else t0),(T if su else g_,-B0/2,T if sv else g_),a)
        if fl>=2: m.box(wm,L(-0. if not jet else jet/2 ,2.5+(e-2.5)/2,0),(hw+jet/2,(e-2.5)/2,hd),a); [m.box('timber_tar',L(jet/2,2.5,-hd+.4+t*(d-.8)/6),(hw+jet/2+.12,.11,.1),a) for t in range(7)]
        # 屋根
        O=.4; sl=(rg-e)/hw; eL,eR=e-O*sl,e-O*sl; j=jet; th=.16
        def slab(P): n0=[(x,y+th,z) for x,y,z in P]; (m.quad if len(P)==4 else m.tri)(rm,*n0); (m.quad if len(P)==4 else m.tri)('timber_tar',*P[::-1]); [m.quad(rm,P[t],P[(t+1)%len(P)],n0[(t+1)%len(P)],n0[t]) for t in range(len(P))]
        if f=='gable':
            H1,W1=hd+O,hw+O; slab([L(-W1,eL,-H1),L(-W1,eL,H1),L(0,rg,H1),L(0,rg,-H1)]); slab([L(W1+j,eR,H1),L(W1+j,eR,-H1),L(0,rg,-H1),L(0,rg,H1)])
            for sv in(1,-1):
                if openf and sv==(1 if k=='網小屋' else -1): continue
                P=[L(-hw,e,sv*(hd-.02)),L(hw+j,e,sv*(hd-.02)),L(0,rg,sv*(hd-.02))]; m.tri(wm,*(P if sv>0 else P[::-1])); Q=[(p_[0],p_[1],p_[2]) for p_ in P]; m.tri(wm,*(Q[::-1] if sv>0 else Q))
            m.box(rm,L(0,rg+th,0),(.14,.12,H1),a)
        elif f=='hip':
            H1,W1=hd+O,hw+O; i_=max(0,hd-hw); slab([L(-W1,eL,-H1),L(-W1,eL,H1),L(0,rg,i_),L(0,rg,-i_)]); slab([L(W1,eR,H1),L(W1,eR,-H1),L(0,rg,-i_),L(0,rg,i_)]); slab([L(-W1,eL,H1),L(W1,eL,H1),L(0,rg,i_)]); slab([L(W1,eL,-H1),L(-W1,eL,-H1),L(0,rg,-i_)])
        elif f in('shed','lean'):
            lo_,hi_=(e,rg) if f=='shed' else (e,rg); sg=1 if f=='shed' else -1; H1,W1=hd+O,hw+O; sl=(hi_-lo_)/w; P=[L(-W1,(hi_ if sg>0 else lo_)+sg*sl*O,-H1),L(-W1,(hi_ if sg>0 else lo_)+sg*sl*O,H1),L(W1,(lo_ if sg>0 else hi_)-sg*sl*O,H1),L(W1,(lo_ if sg>0 else hi_)-sg*sl*O,-H1)]; slab(P)
            for sv in(1,-1):
                if f=='lean': continue
                P=[L(-hw,e,sv*(hd-.02)),L(hw,e,sv*(hd-.02)),L(-hw,rg,sv*(hd-.02))]; m.tri(wm,*(P if sv>0 else P[::-1])); m.tri(wm,*(P[::-1] if sv>0 else P))
        elif f=='ruin':
            for t in range(6): z_=-hd+.5+t*(d-1)/5; rr=.785; [m.box('timber_tar',L(sg*hw/2*(1 if t%2 else .9),e-.3+hw/2*.9,z_),(hw*.68,.08,.09),a,rz=-sg*rr*(1 if t!=2 else .6)) for sg in((1,-1) if t not in(3,) else (1,))]
            m.box('timber_tar',L(.6,.5,.4),(.12,.12,2.2),a+.5,rx=.3); m.box('thatch',L(.2,.25,-.6),(1.7,.35,1.5),a+.2)
    # 戸と窓
    q=b['blocks'][0]; hx,hz=b['fw']/2,b['fd']/2
    for D,o in DOORS(k,b):
        ax=0 if D[1] else math.pi/2; px=q[0]+(D[0]*hx if D[0] else o); pz=q[1]+(D[1]*hz if D[1] else o)
        m.box('timber',(px,2.16,pz),(.75,.1,.34),ax); [m.box('timber',(px+(t*.62 if D[1] else 0),1.05,pz+(t*.62 if D[0] else 0)),(.08,1.1,.34),ax) for t in(-1,1)]
        if k in OPENH: m.box('timber_tar',(px+(-.62 if D[1] else D[0]*.5),1.0,pz+(D[1]*.5 if D[1] else -.62)),(.5,1.02,.05),ax+1.35)
        else:
            m.box('timber_tar',(px-D[0]*.12,1.03,pz-D[1]*.12),(.56,1.05,.06),ax); m.col.append(dict(x=round(px,2),z=round(pz,2),a=round(ax,3),w=.6,l=.3,h=2.2,b=0)); [m.box('timber_grey',(px+D[0]*.1,y,pz+D[1]*.1),(.8,.09,.03),ax,rz=t) for y,t in((.55,.2),(1.2,-.16),(1.75,.1))]
        for t in(-1,1):
            wx=(px-t*1.75 if D[1] else px); wz=(pz if D[1] else pz-t*1.75)
            if (D[1] and abs(wx-q[0])<hx-.5) or (D[0] and abs(wz-q[1])<hz-.5): m.box('timber_tar',(wx,1.45,wz),(.34,.36,.06),ax); m.box('timber_grey',(wx+D[0]*.05,1.45,wz+D[1]*.05),(.42,.07,.04),ax,rz=.2*t)
    if q[5]>=2: [m.box('timber_tar',(q[0]+t*hx*.5,3.7,q[1]+hz+(.5 if k=='宿' else .03)),(.36,.42,.06)) for t in(-1,1)]
    if k=='父の家': m.box('masonry',(1.3,2.8,-2.3),(.4,4.0,.4)); [m.box('timber_grey',(-2.15,.4+.27*t,-.1+.03*t),(.03,.09,.95+.08*math.sin(t*3)),0,rx=.25*math.sin(t*2.3+.5)) for t in range(7)]; nails(m); [m.box('timber',(.4+.95*t,.45,1.6),(.32-.05*t,.28-.05*t,1.0-.22*t)) for t in(-.6,.3,1.1)]
    if k=='魚を干す女':
        [m.box('timber',(-1.9+.32*n_,-2.5+.25*(n_+1)-.05,b['fd']/2+.62),(.17,.05,.55)) for n_ in range(10)]; m.box('timber',(1.8,-.08,b['fd']/2+.62),(.9,.06,.6)); [m.box('timber_tar',(x_,-1.3,b['fd']/2+1.1),(.08,1.3,.08)) for x_ in(1.0,2.6)]; vz=b['fd']/2+.62; m.plat+=[dict(x=-.46,z=vz,a=round(math.pi/2,4),w=.55,l=1.61,y0=-2.5,y1=0),dict(x=1.8,z=vz,a=0,w=.9,l=.6,y0=0,y1=0)]
        # 段の下はくぐれない。上る人には当たらないよう、当たりの上端は足より0.36m低い
        m.col+=[dict(x=round(-1.27+.32*j,2),z=vz,a=0,w=.16,l=.55,h=round(-2.5+.7763*(.64+.32*j)-.36,2),b=-3) for j in range(2,8)]+[dict(x=1.95,z=vz,a=0,w=.75,l=.5,h=-.3,b=-3)]
        # 向かいの干し棚：道をここだけ1.9mに絞る（刃が壁で止まる所）。当たりは棚の面、魚は面の少し内側に吊る
        rz_=vz+.55+1.9+.12
        for x_ in(-1.9,-.4,1.1,2.6): m.box('timber_tar',(x_,-1.2,rz_),(.07,1.35,.07),0,rz=.04*math.sin(x_*3))
        for y_ in(-2.2,-1.1,-.25): m.box('timber_grey',(.35,y_,rz_),(2.4,.045,.05),0,rz=.012*math.sin(y_*5))
        for j in range(26): m.box('timber_grey',(-1.78+.17*j,-.62-.05*math.sin(j*1.9),rz_+.03*math.sin(j*2.7)),(.055,.32+.06*math.sin(j*3.1),.018),.5*math.sin(j*1.3)) if j not in(7,8,17) else None
        for j in range(13): m.box('timber_tar',(-1.7+.34*j,-1.62-.06*math.sin(j*2.3),rz_),(.08,.46,.02),.4*math.sin(j*2.1)) if j not in(4,) else None
        m.col.append(dict(x=.35,z=round(rz_,2),a=0,w=2.45,l=.12,h=.1,b=-3))
    if k not in KUMI: put('mura_ie_%02d'%i,m,b['x'],b['y'],b['z'],b['a'])   # 造形班の組（kit.json の mura_kumi）がある家は、箱を作らない
# ---- 屋根の足場：登った者が立てる面。見える形は、棟の押さえ石だけ
def roofs():
    for i,(k,b) in enumerate(HOUSES.items()):
        m=M(); n=0
        for q in b['blocks']:
            u0,v0,w,d,r,fl,f,ex=q; e,rg=heights(q); a=math.pi/2 if r==1 else r; c,s=math.cos(a),math.sin(a); L=lambda u,v:(u0+u*c+v*s,v0-u*s+v*c); ov=.3; P=lambda u,v,hw,hl,ang,y0,y1: m.plat.append(dict(x=round(L(u,v)[0],2),z=round(L(u,v)[1],2),a=round(ang,3),w=round(hw,2),l=round(hl,2),y0=round(y0,2),y1=round(y1,2)))
            if f in('gable','hip'):
                for sg in(-1,1): P(sg*(w/4+ov/2),0,d/2+ov,w/4+ov/2,a-sg*math.pi/2,e-ov,rg)      # 局所の +z が棟へ向く面
                for t in np.arange(-d/2+.5,d/2-.2,1.1): x_,z_=L(.12*math.sin(t*5),t); m.box('stone',(x_,rg+.1,z_),(.17,.11,.15),t*2.1); n+=1
            elif f in('shed','lean'):
                lo,hi=(e,rg); ang=a-math.pi/2 if f=='shed' else a+math.pi/2; P(0,0,d/2+ov,w/2+ov,ang,lo-ov*(hi-lo)/w,hi+ov*(hi-lo)/w)   # 片流れは +u へ下る
                for t in np.arange(-d/2+.6,d/2-.2,1.5): x_,z_=L((-w/2+.4) if f=='shed' else (w/2-.4),t); m.box('stone',(x_,hi-(.4)*(hi-lo)/w+.12,z_),(.19,.11,.16),t*1.7); n+=1
            elif f=='tower': P(0,0,w/2,d/2,a,e,e); x_,z_=L(0,0); m.box('stone',(x_,e+.05,z_),(.3,.06,.3)); n+=1
        if m.plat and n: put('mura_ya_%02d'%i,m,b['x'],b['y'],b['z'],b['a'])
# roofs() は使わない：造形班の屋根（v_*_yane）に歩ける面が入った
# ---- 石段：道の中心線に沿って、蹴上げ0.2mの段を置く
def flights(k):
    q=along(LANES[k],.05); s_=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))]; y0=q[0,2]; out=[]; last=0
    for j in range(1,len(q)):
        if abs(q[j,2]-q[last,2])>=.2: out.append((last,j)); last=j
    return q,s_,out
WOOD={'崖の足場'}; WORN={'くぐり路地','裂け目の石段','東へ抜ける裂け目','狭い口','頂への石段'}
for ki,k in enumerate(LANES):
    q,s_,fl=flights(k)
    if k in('舟揚げの坂','風の側の細道','堰から上る道'): continue
    for ch in range(0,len(fl),40):
        F_=[f for f in fl[ch:ch+40] if (s_[f[1]]-s_[f[0]])<.75]
        if len(F_)<3: continue
        o=q[F_[len(F_)//2][0]]; m=M(); mt='timber' if k in WOOD else 'stone'
        for a_,b_ in F_:
            A_,B_=q[a_],q[b_]; hi_=max(A_[2],B_[2]); an=math.atan2(B_[0]-A_[0],B_[1]-A_[1]); c_=(A_+B_)/2; L_=math.hypot(B_[0]-A_[0],B_[1]-A_[1]); m.box(mt,(c_[0]-o[0],hi_-o[2]-.16+.02,c_[1]-o[1]),((A_[3]/2+.04)*(1 if k not in WOOD else 1.25),.18 if k not in WOOD else .05,L_/2+.05),an)
            if k in WORN: up_=1 if B_[2]>A_[2] else -1; e_=A_ if up_>0 else B_; W5=A_[3]/2*.86; [m.box('salt',(e_[0]-o[0]+math.cos(an)*W5*c5,hi_-o[2]+.041,e_[1]-o[1]-math.sin(an)*W5*c5),(W5*w5,.006,.022+.010*math.sin(a_*1.7+c5*9)),an+.03*math.sin(a_+c5*5)) for c5,w5 in((-.62+.1*math.sin(a_),.22),(-.05+.12*math.sin(a_*.7),.30),(.62+.08*math.sin(a_*1.3),.20)) if math.sin(a_*12.9+c5*40)<.72]
        put('mura_dan_%02d_%d'%(ki,ch//40),m,o[0],o[2],o[1])
# ---- 塀・胸壁、橋、足場の柱、昇降籠の跡、旗竿、滝
for wi,(nm,a,b,c,e,t,k) in enumerate(WALLS):
    L_=math.hypot(c-a,e-b); m=M(); an=math.atan2(c-a,e-b); N_=max(1,round(L_/1.2)); y0=float(at(H,a,b))
    for j in range(N_): f=(j+.5)/N_; x_,z_=a+(c-a)*f,b+(e-b)*f; y_=float(at(H,x_,z_)); hh=t*(1+.09*math.sin(j*2.3+wi)); m.box('masonry',(x_-a,y_-y0+hh/2-.5,z_-b),(k/2,hh/2+.5,L_/N_/2+.03),an); m.col.append(dict(x=round(x_-a,2),z=round(z_-b,2),a=round(an,3),w=k/2,l=round(L_/N_/2,2),h=round(y_-y0+hh,2),b=-3))
    put('mura_hei_%02d'%wi,m,a,y0,b)
for bi,(nm,a,b,c,e,k,y) in enumerate(BRIDGES):
    L_=math.hypot(c-a,e-b)+1.; an=math.atan2(c-a,e-b); m=M(); mt='stone' if bi==0 else 'timber'
    if bi==0: m.box('stone',(0,-.2,0),(k/2,.2,L_/2),an)
    else: [m.box('timber',(math.sin(an)*(-L_/2+(j+.5)*.3),-.05,math.cos(an)*(-L_/2+(j+.5)*.3)),(k/2*(.92+.08*math.sin(j*3)),.05,.13),an) for j in range(int(L_/.3))]; [m.box('timber_tar',(math.cos(an)*sg*k*.4,-.2,-math.sin(an)*sg*k*.4),(.1,.12,L_/2),an) for sg in(-1,1)]; [m.box('thatch',(math.cos(an)*sg*k*.55,.95,-math.sin(an)*sg*k*.55),(.03,.03,L_/2),an) for sg in(-1,1)]
    m.plat.append(dict(x=0,z=0,a=round(an,3),w=k/2,l=round(L_/2,2),y0=.0,y1=.0)); put('mura_hashi_%d'%bi,m,(a+c)/2,y,(b+e)/2)
q=along(LANES['崖の足場'],.1); s_=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))]; m=M(); o=q[len(q)//2]
for d_ in np.arange(1,s_[-1],2.2):
    j=int(np.searchsorted(s_,d_)); p_=q[j]; t_=q[min(j+3,len(q)-1)]-q[max(j-3,0)]; an=math.atan2(t_[0],t_[1]); ox,oz=(math.cos(an),-math.sin(an)); ox,oz=(ox,oz) if ox>0 else (-ox,-oz); w_=p_[3]/2; X_=lambda r_:(p_[0]-o[0]+ox*r_,p_[1]-o[1]+oz*r_); y=p_[2]-o[2]
    a1=X_(w_+.75); m.box('timber_tar',(a1[0],y+.3,a1[1]),(.08,.85,.08)); a2=X_(w_-.2); m.box('timber_tar',(a2[0],y-.16,a2[1]),(1.1,.1,.09),math.atan2(-oz,ox)); a3=X_(w_+.1); m.box('timber_tar',(a3[0],y-1.05,a3[1]),(1.15,.08,.08),math.atan2(-oz,ox),rz=.95); a4=X_(w_+.4); m.box('timber',(a4[0],y+.0,a4[1]),(.55,.05,1.12),an); m.box('thatch',(a1[0],y+1.0,a1[1]),(.03,.03,1.12),an)
put('mura_ashiba',m,o[0],o[2],o[1])
m=M(); m.box('timber_tar',(0,2.2,0),(.16,2.6,.16)); m.box('timber_tar',(1.6,4.6,0),(2.4,.14,.14)); m.box('timber_tar',(.8,3.6,0),(1.2,.09,.09),rz=.9); m.box('iron',(3.6,4.4,0),(.3,.3,.09)); m.box('thatch',(3.6,-3.,0),(.04,7.2,.04)); m.box('timber_grey',(3.6,-10.6,0),(.9,.06,.9)); [m.box('timber_grey',(3.6+sx*.85,-9.6,sz*.85),(.05,1.,.05)) for sx in(-1,1) for sz in(-1,1)]; put('mura_kago',m,51.0,74.2,-38,0)
m=M()
for j in range(8): m.box('timber',(0,1+j*2,0),(.24-.02*j,1.02,.24-.02*j),j*.1)
m.box('timber',(0,12.4,0),(2.6,.1,.1),.5); m.box('timber',(0,9.0,0),(1.5,.08,.08),.5)
def rope(p0,p1,n_=10,sag=.8,cl=None):
    p0,p1=np.array(p0,float),np.array(p1,float); f=lambda t:p0+(p1-p0)*t-np.array([0,sag*4*t*(1-t),0]); yaw=math.atan2(p1[0]-p0[0],p1[2]-p0[2])
    for j in range(n_): a_,b_=f(j/n_),f((j+1)/n_); d_=b_-a_; l_=np.linalg.norm(d_); m.box('thatch',(a_+b_)/2,(.025,.025,l_/2),yaw,rx=-math.asin(d_[1]/l_)); cl and m.box(cl[j%len(cl)],(a_+b_)/2-np.array([0,.36,0]),(.02,.32,.2),yaw+.2*math.sin(j*2))
R_=lambda x,y,z:(x-MAST[0],y-MAST[2],z-MAST[1]); T_=(0,15.2,0)
rope(T_,R_(-2.8,21.6,22.4),26,2.2,['dyed','linen','burlap']); rope(T_,R_(12.4,25.2,8.6),22,2.,['linen','dyed']); rope(T_,R_(-14.6,34.6,-1),12,.8,['linen','burlap']); rope(T_,R_(-10,26,13.6),12,.6)
put('mura_hata',m,MAST[0],MAST[2],MAST[1])
# 滝と沢は life の fall・flow（描画班）が描く。people.py
def kamado():
    # 石の竈（口が二つ）と煙突と差し掛け。局所 +z が海、-z が広場
    m=M(); col=lambda x,z,w,l,h: m.col.append(dict(x=x,z=z,a=0,w=w,l=l,h=h,b=-1))
    m.box('masonry',(-.2,.5,-.75),(1.35,.55,.5)); m.box('stone',(-.2,1.09,-.78),(1.45,.06,.58)); m.box('masonry',(-.2,1.7,-.5),(1.05,.6,.34)); m.box('masonry',(-.2,3.4,-.42),(.42,1.6,.3)); m.box('stone',(-.2,5.03,-.42),(.52,.07,.4)); col(-.2,-.72,1.4,.58,2.3)
    for x_ in(-.85,.45): m.box('timber_tar',(x_,.42,-1.262),(.3,.3,.012)); m.box('stone',(x_,.80,-1.27),(.42,.09,.04)); m.box('basalt',(x_,.06,-1.45),(.34,.05,.24))
    for x_ in(-2.0,-.1,1.9): m.box('timber_tar',(x_,1.35,-1.75),(.075,1.35,.075)); m.col.append(dict(x=x_,z=-1.75,r=.1,h=2.7,b=-1)) if x_!=-.1 else None
    m.box('timber_tar',(-.05,2.68,-1.75),(2.15,.08,.09)); [m.box('timber_tar',(x_,2.98,-.85),(.05,.06,1.05),0,rx=.32) for x_ in np.arange(-2.0,2.0,.5)]
    [m.box('thatch' if j%3 else 'timber_grey',(-1.95+.3*j,3.07+.012*math.sin(j*2.7),-.87),(.145,.045,1.14),0,rx=.32) for j in range(14) if j not in(5,6,10)]
    m.box('timber',(1.45,.42,-1.0),(.42,.05,.5)); [m.box('timber',(1.45+a_*.33,.2,-1.0+b_*.4),(.05,.2,.05)) for a_ in(-1,1) for b_ in(-1,1)]; col(1.45,-1.0,.42,.5,.45)
    [m.box('timber',(-1.86+.05*math.sin(j),.09+.13*(j//4),-.95+.2*(j%4)),(.34,.06,.075),.08*math.sin(j*3)) for j in range(16)]; col(-1.86,-.65,.34,.45,.6)
    [m.box('stone',(-1.3+.62*j,1.18+.05,-1.05),(.13,.09,.13),.3*j) for j in range(5) if j!=2]
    put('mura_kamado',m,-2.35,18.5,27.75)
kamado()
def hari():
    # 7の家の梁へ降りる板：広場の口（18.5）から、抜けた屋根の梁（17.0）へ
    m=M(); [m.box('timber_grey',(-.36+.24*j,-1.45,1.05),(.105,.04,1.25),.02*math.sin(j*3)) for j in range(4)]; m.box('timber_tar',(0,-1.56,2.1),(.7,.08,.08)); m.box('timber_tar',(0,-1.56,.2),(.7,.08,.08)); m.plat.append(dict(x=0,z=1.05,a=0,w=.5,l=1.25,y0=-1.41,y1=-1.41)); put('mura_hari',m,-4.6,18.5,28.1)
hari()
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../hama'); import hama as Hm
def ship():
    sh=Hm.SHIP; roll=.19; cr,sr=math.cos(roll),math.sin(roll); hl=sh['L']/2; Ht=sh['H']
    def pt(t,v,sd,out=0.): wd=(Hm.hullw(t)+out)*min(1,(v+.02)**.42); u=sd*wd; y=v*Ht; return np.array([u*cr+y*sr*.55-.6,-u*sr+y*cr+.2,t*hl])
    A_=M(); B_=M(); C_=M()
    def bar(m,mt,p,q_,w1,w2):
        d_=q_-p; l_=np.linalg.norm(d_); yaw=math.atan2(d_[0],d_[2]); m.box(mt,(p+q_)/2,(w1,w2,l_/2+.02),yaw,rx=-math.asin(max(-1,min(1,d_[1]/l_))))
    for j in range(15):
        t=-.95+j*.133
        for sd in(-1,1):
            vv=np.linspace(0,1 if not(j>11 and sd>0) else .7,8); [bar(A_,'timber_tar',pt(t,vv[i],sd,-.16),pt(t,vv[i+1],sd,-.16),.13,.13) for i in range(7)]
        if j%2==0 and j<13: bar(A_,'timber_tar',pt(t,.72,-1,-.1),pt(t,.72,1,-.1),.13,.15)
    N=20
    for sd in(-1,1):
        for i in range(13):
            v0,v1=i/13+.004,(i+1)/13-.006
            for j in range(N):
                if (i*7+j*5+(sd>0)*3)%19==0 or (j>16 and i>8 and (i+j)%2) or (sd>0 and i in(9,10) and j in(7,8,9)): continue
                t0,t1=-.98+j*1.98/N,-.98+(j+1)*1.98/N; P=[pt(t0,v0,sd),pt(t1,v0,sd),pt(t1,v1,sd),pt(t0,v1,sd)]; m_=B_ if sd<0 else C_; m_.quad('timber_tar',*P); m_.quad('timber_grey',*P[::-1])
    for j in range(46):
        t=-.95+j*.0405
        if j%9 in(4,) or j in(20,21,22,31,40): continue
        bar(A_,'timber_grey',pt(t,.74,-1,-.15),pt(t,.74,1,-.15),.2,.03)
    for i in range(6): v0,v1=i/6*1.0,(i+1)/6*1.0; P=[pt(-.98,v0,-1),pt(-.98,v0,1),pt(-.98,v1,1),pt(-.98,v1,-1)]; B_.quad('timber_tar',*P); B_.quad('timber_tar',*P[::-1])
    # 砂の壁へ渡した、折れた舷側。隙間のある板の束で、曲がりの上の空をふさぐ
    for si,(ds,hh) in enumerate(Hm.STRAKES):
        if si in getattr(Hm,'NASHI',()): continue
        g=np.random.default_rng(40+si); D_=M(); k=int(np.searchsorted(Hm.u,ds)); a_,b_=Hm.q[k-4,:2],Hm.q[k+4,:2]; t=(b_-a_)/np.hypot(*(b_-a_)); an=math.atan2(-t[1],t[0]); o=Hm.q[k,:3]; tl=.16*math.sin(si*2.1+.6)   # an：道に直角
        def reach(sg):   # 道の芯から、板の高さで砂の壁に当たるまで。両端は壁に0.5m食い込ませる
            for r in np.arange(1.5,7.6,.1):
                if float(Hm.at(Hm.H,o[0]+math.sin(an)*r*sg,o[1]+math.cos(an)*r*sg))>o[2]+hh+.05: return r
            return 7.6
        dr,dl=reach(1),reach(-1); print('  舷側の板',si,'右',round(dr,1),'左',round(dl,1)); hl,md=(dr+dl)/2,(dr-dl)/2
        N3=9
        for j in range(N3):
            if (j*5+si)%9 in(3,): continue
            off=(j-(N3-1)/2)*.40; kk=(j+si)%4==0; L_=hl+.45+.3*g.random()-(hl*.36 if kk else 0); sf=md+(-1 if (j+si)%8==0 else 1)*(hl*.36 if kk else 0); ya=.06*math.sin(j*1.9+si)
            D_.box('timber_tar' if j%3 else 'timber_grey',(t[0]*off+math.sin(an+ya)*sf,hh+.10*math.sin(j*1.3)+tl*off,t[1]*off+math.cos(an+ya)*sf),(.175,.035,L_),an+ya,rx=.05*math.sin(j*2.2+si),rz=.10*math.sin(j*1.1))
        for e in(-1.5,1.4): D_.box('timber_tar',(math.sin(an)*e,hh-.14,math.cos(an)*e),(.09,.11,1.9),math.atan2(t[0],t[1])+.05*e,rx=-tl)
        put('mura_ita_%d'%si,D_,o[0],o[2],o[1])
    # 船腹は造形班の組（kit.json の mura_kumi「始まりの船」）を浜の拠点に置く。ここの A_ B_ C_ は寸法の控え
ship()
KITONLY="kit" in sys.argv[2:]
def sao():
    # 竿と二本の柱：魚を干す女（干し場）と、縫い物の老女（戸口）。竿の高さ1.66m
    for n,x,y,z,a in people.SAO: m=M(); [m.box('timber_tar',(u,.9,0),(.05,.95,.05),0,rz=.03*u) for u in(-.45,1.75)]; m.box('timber_grey',(.65,1.68,0),(1.35,.028,.028),0,rz=.012); m.col+=[dict(x=u,z=0,r=.07,h=1.8,b=-1) for u in(-.45,1.75)]; put(n,m,x,float(at(H,x,z)) if y is None else y,z,a)
def noboru():
    # 屋根の筋。はしごは軒の外に立て、本体の登り（climb.js）で上がる。板は歩ける面
    def hashigo(n,x,y,z,a,h):   # a：登る人が向く向き
        m=M(); [m.box('timber_grey',(sg*.24,h/2+.1,0),(.035,h/2+.15,.04),0,rz=.01*sg) for sg in(-1,1)]; [m.box('timber',(0,.28+.31*j,.0),(.25,.022,.028),0,rz=.03*math.sin(j*2.3)) for j in range(int(h/.31))]; [m.box('thatch',(sg*.24,h*.62,0),(.05,.06,.055),0) for sg in(-1,1)]
        m.col.append(dict(x=0,z=.06,a=0,w=.30,l=.07,h=round(h,2),b=-.4)); put(n,m,x,y,z,a)
    def ita(n,p0,p1,w=.68):
        (x0,y0,z0),(x1,y1,z1)=p0,p1; L_=math.hypot(x1-x0,z1-z0); an=math.atan2(x1-x0,z1-z0); m=M(); sl=math.atan2(y1-y0,L_); [m.box('timber_grey' if j%2 else 'timber',((j-2)*.27*math.cos(an),-.03+.004*(j%3),-(j-2)*.27*math.sin(an)),(.125,.03,math.hypot(L_,y1-y0)/2+.1-.07*(j%3==2)),an+.012*(j-2),rx=-sl) for j in range(5)]
        for t in(-.7,.05,.72): m.box('timber_tar',(math.sin(an)*t*L_/2,-.085+(y1-y0)/2*t,math.cos(an)*t*L_/2),(.66,.03,.05),an)
        m.plat.append(dict(x=0,z=0,a=round(an,3),w=w,l=round(L_/2+.05,2),y0=round(-(y1-y0)/2,2),y1=round((y1-y0)/2,2))); put(n,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2)
    G=lambda nm,u,v:(lambda h:(h['x']+u*math.cos(h['a'])+v*math.sin(h['a']),h['z']-u*math.sin(h['a'])+v*math.cos(h['a']),h['a']))(HOUSES[nm])
    # い：下の石段 → 棺屋の下屋 → 棟 → 中の道
    ita('mura_wataru_0',(-8.7,10.75,41.0),(-5.7,10.95,40.6)); ita('mura_wataru_1',(-.7,14.04,40.4),(-.7,14.98,36.5))   # 胸壁の天端14.44を、足の遅れの分まで越す
    # ろ：中の道 → 家8の外階段 → 屋根 → 父の庭の真上
    x,z,a=G('魚を干す女',2.35,3.04); hashigo('mura_hashigo_0',x,16.,z,a+math.pi,2.55)
    # は：井戸の広場 → 漁師の家の屋根 → 上の道
    x,z,a=G('漁師の夫婦',-1.75,3.02); hashigo('mura_hashigo_1',x,float(at(H,x,z)),z,a+math.pi,2.75); ita('mura_wataru_2',(-4.6,24.02,15.2),(-4.6,24.85,11.7))
noboru()
import people; sao()
def docase(s,Hm):
    # 船から干潟までの筋の上に置いた物を、脇へ寄せる（人が真っすぐ歩いて引っかからない）
    q_=Hm.q; K_=json.load(open(ROOT+'/design/kit.json'))['modules']
    for q in s['build']:
        if q.get('fune') or q['m'].startswith(('v_','mura_')): continue
        x,z=s['x']+q['x']-CX,s['z']+q['z']-CZ; d=np.hypot(q_[:,0]-x,q_[:,1]-z); i=int(d.argmin()); sz=K_.get(q['m'],{}).get('size') or [1.2,1,1.2]; need=1.5+min(max(sz[0],sz[2])*q.get('s',1)/2,2.)
        if d[i]>=need or K_.get(q['m'],{}).get('col')==[]: continue
        t=q_[min(i+3,len(q_)-1),:2]-q_[max(i-3,0),:2]; t/=np.hypot(*t); n=np.array([-t[1],t[0]]); sg=1 if (x-q_[i,0])*n[0]+(z-q_[i,1])*n[1]>=0 else -1; p=q_[i,:2]+n*sg*need; print('筋の脇へ',q['m'],(round(x,1),round(z,1)),'→',tuple(np.round(p,1).tolist())); q['x'],q['z']=round(float(p[0])+CX-s['x'],2),round(float(p[1])+CZ-s['z'],2)
def swap(p,d): open(p+'.tmp','wb' if isinstance(d,bytes) else 'w').write(d); os.replace(p+'.tmp',p)   # 途中を読ませない
def main(W):
    IND=open(W+'/design/regions/shima.json').read(3).startswith('{\n')
    b=b''; J=json.load(open(W+'/game/assets/kit.json')); K=json.load(open(W+'/design/kit.json')); J={k:v for k,v in J.items() if not k.startswith('mura_')}; K['modules']={k:v for k,v in K['modules'].items() if not k.startswith('mura_')}
    KAE0=K.get('mura_kae',{})
    import glob,shutil   # ほかの班の部品（../bin/<班>_kit.json）：造形班の書き出しで消えないよう、便のたびに足す
    for f in sorted(glob.glob(ROOT+'/design/regions/shima_src/bin/*_kit.json')):
        E_=json.load(open(f)); [(J.pop(q_),K['modules'].pop(q_,None)) for q_ in [q_ for q_,e_ in J.items() if e_.get('f') in E_.get('files',{}) and q_ not in E_['kit']]]   # 便から消えた部品は、部品表からも消す（残すと、短くなった bin の外を指して焼きが止まる）
        J.update(E_.get('kit',{})); K['modules'].update(E_.get('modules',{})); K['materials'].update(E_.get('materials',{})); print('部品の便',os.path.basename(f),len(E_.get('kit',{})))
        for a_,t_ in E_.get('files',{}).items(): os.makedirs(os.path.dirname(W+'/'+t_),exist_ok=True); shutil.copy(ROOT+'/design/regions/shima_src/bin/'+a_,W+'/'+t_)
    for k,m in MODS.items():
        if k in KAE0: continue   # 造形班の石に替わった物は、箱を入れない
        d_,e,bb=m.pack(len(b)); b+=d_; J[k]=e; K['modules'][k]=dict(size=bb,origin='',material=e['mat'],tris=e['i']//3,col=m.col,plat=m.plat,built=True,file=KF,bbox=bb)
    swap(W+'/game/assets/'+KF,b); swap(W+'/game/assets/kit.json',json.dumps(J)); ml=K['modules']; hd={k:v for k,v in K.items() if k not in('modules','planned')}; tx=json.dumps(hd,ensure_ascii=False,indent=1)[:-2]+',\n "modules":{\n'+',\n'.join(f'  {json.dumps(n)}:{json.dumps(v,ensure_ascii=False,separators=(",",":"))}' for n,v in ml.items())+'\n },\n "planned":'+json.dumps(K.get('planned',[]),ensure_ascii=False)+'\n}\n'; assert json.loads(tx)==K|{'planned':K.get('planned',[])}; swap(W+'/design/kit.json',tx)
    if KITONLY: return # 部品の形だけ差し替える（世界は焼き直さない。続けて patch_copy.py）
    R=json.load(open(W+'/design/regions/shima.json')); near_=lambda x,z: (-30<x-CX<58 and -76<z-CZ<62) or (-46<x-CX<30 and 184<z-CZ<252); gone=0; first=not any(q['id']=='shima_mura' for q in R['sites'])   # 古い置き物を外すのは最初の一回だけ（後から入る本物の家や小物を消さない）
    inb=lambda x,z: X0<x-CX<X0+SX and Z0<z-CZ<Z0+SZ
    # 新しい土地で埋まる・宙に浮く拾い物は、意味の合う、歩いて届く所へ
    MOVE={'shima_beach_futa':(-5.2,235.2),'shima_village_tsuna':(-5.3,24.9),'shima_village_kugi':(6.4,26.4),'shima_village_ningyo':(-3.5,9.0),'shima_village_kagi':(22.8,21.2),'shima_seki_kusari':(-13.6,47.6)}
    for s in(R['sites'] if first else []):
        for f in s.get('items',[]):
            if f['id'] in MOVE: f.pop('y',None); f['x'],f['z']=round(MOVE[f['id']][0]+CX-s['x'],2),round(MOVE[f['id']][1]+CZ-s['z'],2)
    # 頂：墓は皆、王都の鐘の方（北から東へ30.2度）を向いて並ぶ。その列の先の、空いた所に鐘楼が立つ。視線を遮っていた小屋と井戸は脇へ
    if first:
        c=next(q for q in R['sites'] if q['id']=='shima_cathedral'); AX,AZ,TH=26.4,-66.6,math.radians(30.2); fx_,fz_=math.sin(TH),-math.cos(TH); rx_,rz_=math.cos(TH),math.sin(TH); gr=[q for q in c['build'] if q['m']=='grave' and 20<c['x']+q['x']-CX<36 and -92<c['z']+q['z']-CZ<-66]; W0=np.load(ROOT+'/build/world.npz')['h']; g_=np.random.default_rng(9); sl=[(sg*(2.5+2.9*lane),3.2+3.1*j+1.2*lane) for lane in range(3) for j in range(6) for sg in(-1,1)]
        for q,(u_,v_) in zip(gr,sl): u_+=g_.normal(0,.12); v_+=g_.normal(0,.2); q['x']=round(AX+rx_*u_+fx_*v_+CX-c['x'],2); q['z']=round(AZ+rz_*u_+fz_*v_+CZ-c['z'],2); q['a']=round(math.atan2(fx_,fz_)+g_.normal(0,.05),3); q.pop('y',None)
        print('墓を並べ直した',len(gr))
        for q in c['build']:
            x,z=c['x']+q['x']-CX,c['z']+q['z']-CZ
            if q in gr: continue
            if 34.5<x<42 and -99<z<-89: q['x']=round(q['x']+17,2); q['z']=round(q['z']-6,2)
            elif q['m']=='well' and 44<x<47: q['x']=round(q['x']+9,2)
    keep_=lambda s:s['id']=='shima_fune'   # 難破船の櫃の仕掛けは、土地が変わらない所にある
    for s in(R['sites'] if first else []):
        if keep_(s):
            n0=len(s['build']); s['build']=[q for q in s['build'] if not(near_(s['x']+q['x'],s['z']+q['z']) and s['z']+q['z']-CZ<53)]; gone+=n0-len(s['build']); continue
        n0=len(s['build']); s['build']=[q for q in s['build'] if not(near_(s['x']+q['x'],s['z']+q['z']) and not(s['id']=='shima_cathedral' and s['z']+q['z']-CZ<-68))]; gone+=n0-len(s['build']); s['foes']=[f for f in s['foes'] if not near_(s['x']+f['x'],s['z']+f['z'])]; s['mech']=[f for f in s.get('mech',[]) if not near_(s['x']+f['x'],s['z']+f['z'])]; s['gates']=[f for f in s['gates'] if not near_(s['x']+f['x'],s['z']+f['z'])]; s['lights']=[f for f in s['lights'] if not near_(s['x']+f['x'],s['z']+f['z'])]
    def ok(q):
        x,z=q[1]-CX,q[2]-CZ
        if not inb(q[1],q[2]): return True
        i,j=int((z-Z0)/ST),int((x-X0)/ST); return not HOUSE[i,j] and near_(q[1],q[2]) is False
    if first:
        n0=len(R['scatter']); R['scatter']=[q for q in R['scatter'] if ok(q)]; print('撒いた物を外した',n0-len(R['scatter']))
        for s in R['sites']: s['life']=[f for f in s['life'] if not near_(s['x']+f['x'],s['z']+f['z'])] if 'life' in s else None; s['life'] is None and s.pop('life')
    if not R.get('teire'): import riyu; w_,o_,n_=riyu.teire(R,ROOT); R['teire']=1; print('理由の点検　残した',dict(w_),'外した',sum(o_.values()),'撒いた草木',n_)
    be=next(q for q in R['sites'] if q['id']=='shima_beach'); bl=be['bell'][0] if isinstance(be.get('bell'),list) else be['bell']; bl.pop('y',None); bl.update(x=round(Hm.BELL[0]+CX-be['x'],2),z=round(Hm.BELL[1]+CZ-be['z'],2),a=round(math.atan2(-6.4,0.),3)); q_=Hm.SHIP; E_=K['mura_kumi']['始まりの船']; c__,s__=math.cos(E_['a']),math.sin(E_['a']); by=float(Hm.at(Hm.H,be['x']-CX,be['z']-CZ)); be['build']=[q for q in be['build'] if not q.get('fune')]+[dict(m=q['m'],x=round(E_['o'][0]+q['x']*c__+q['z']*s__-be['x'],3),z=round(E_['o'][2]-q['x']*s__+q['z']*c__-be['z'],3),y=round(E_['o'][1]+q['y']-by,3),a=round(E_['a']+q['a'],4),fune=1) for q in E_['put']]; be['build']+=[dict(m='plank_stack',x=round(-15.5+CX-be['x'],3),z=round(237.85+CZ-be['z'],3),y=round(1.36-by,3),a=1.45,s=.8,fune=1),dict(m='crate_open',x=round(-15.6+CX-be['x'],3),z=round(237.7+CZ-be['z'],3),y=round(1.74-by,3),a=.35,rx=.05,rz=-.08,fune=1)]; be['sprouts']=[dict(x=round(-15.65+CX-be['x'],3),z=round(237.65+CZ-be['z'],3),y=round(2.47-by,3),h=.17)]; docase(be,Hm); be['inside']=[dict(x=round(E_['o'][0]-be['x'],2),z=round(E_['o'][2]-be['z'],2),w=6.6,d=26,a=round(E_['a'],3),calm=1)]; be['start']=dict(x=round(-22.6+CX-be['x'],2),z=round(237.2+CZ-be['z'],2),a=round(q_['a'],3),tide=1.95)
    sx_,sz_=-4.,20.4; y0=float(at(H,sx_,sz_)); R['sites']=[q for q in R['sites'] if q['id']!='shima_mura']; V=dict(id='shima_mura',name='忘れ村の箱',kind='field',x=sx_+CX,z=sz_+CZ,r=60,level=1,build=[],foes=[],items=[],gates=[],lights=[]); R['sites'].append(V)
    KAE=K.get('mura_kae',{}); V['build']=[dict(m=KAE.get(k,k),x=round(x-sx_,3),z=round(z-sz_,3),y=round(y-y0,3),a=round(a,4)) for k,x,y,z,a in PUT]+[dict({'m':'well','a':.5,'s':.9}|{k:v for k,v in(KAE.get('well') or {}).items() if k!='site'},x=WELL[0]-sx_,z=WELL[1]-sz_)]
    import people; people.fill(V,sx_,sz_,y0,K,at); people.soto(R,CX,CZ); import kiwa; kiwa.main(V,sx_,sz_,y0,K)
    # 画の主役（父の戸と背中）から目を奪う拾い物の光を、入口の画の外へ。庭の中の物は、葬った後に出る
    for s in R['sites']:
        for f in s.get('items',[]):
            if f['id']=='shima_village_tsuna': f['x'],f['z']=round(-6.5+CX-s['x'],2),round(19.3+CZ-s['z'],2)
            if f['id']=='shima_village_kugi': f['when']='laid:mura_chichi'
    import noseru; noseru.main(R,CX,CZ,at,H)
    R['paths']=[q for q in R.get('paths',[])]; swap(W+'/design/regions/shima.json',json.dumps(R,ensure_ascii=False,indent=1) if IND else json.dumps(R,ensure_ascii=False)); save(); Hm.save(); import higata; higata.save(); shutil_=1; import shutil; os.makedirs(W+'/design/fine',exist_ok=True); [shutil.copy(ROOT+'/design/fine/'+f,W+'/design/fine/') for f in('shima_mura.npz','shima_hama.npz') if os.path.realpath(W)!=os.path.realpath(ROOT)]
    print(len(MODS),'部品',sum(len(v) for m in MODS.values() for v in m.P.values()),'三角',len(b)//1024,'KB｜外した前の置き物',gone)
if __name__=='__main__': main(sys.argv[1])
