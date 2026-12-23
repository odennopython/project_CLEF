"""段5：家・倉・橋・棚道・吊り橋・大樹・舟・葦の壁を、単純な形で kit と同じ書式に書き出す（下見用。造形班の部品が揃ったら差し替える）。
python boxes.py <写し>   写しの game/assets/kit/kuchi.bin・kit.json、design/kit.json、regions/ashi.json、fine/ashi_kuchi.npz を書く。形の組み方は始まりの島の段5（mura/boxes.py の M）に合わせた"""
import sys,os,json,math; import numpy as np; from land import *; from matplotlib_free import inside
q_=np.load('land.npz'); H=q_['H'].astype(float); HG=lambda a,b:float(mc(H,[[(b-Z0)/D],[(a-X0)/D]],order=1,mode='nearest')[0])
class M:
    def __init__(s): s.P={}; s.col=[]; s.plat=[]
    def tri(s,m,a,b,c):
        a,b,c=[np.array(q,float) for q in(a,b,c)]; nn=np.cross(b-a,c-a); l=np.linalg.norm(nn)
        if l>1e-9: s.P.setdefault(m,[]).append((a,b,c,nn/l))
    def quad(s,m,a,b,c,d): s.tri(m,a,b,c); s.tri(m,a,c,d)
    def two(s,m,*p): 
        q=[np.array(v,float) for v in p]; nn=np.cross(q[1]-q[0],q[2]-q[0]); l=np.linalg.norm(nn)
        if l<1e-9: return
        e=nn/l*.035; f=s.quad if len(p)==4 else s.tri; f(m,*[v+e for v in q]); f(m,*[v-e for v in q[::-1]])
    def box(s,m,c,h,a=0.,rx=0.,rz=0.,col=0):
        ca,sa=math.cos(a),math.sin(a); Rx=np.array([[1,0,0],[0,math.cos(rx),-math.sin(rx)],[0,math.sin(rx),math.cos(rx)]]); Rz=np.array([[math.cos(rz),-math.sin(rz),0],[math.sin(rz),math.cos(rz),0],[0,0,1]]); R=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]])@Rx@Rz
        V=[np.array(c)+R@np.array([x_*h[0],y_*h[1],z_*h[2]]) for x_ in(-1,1) for y_ in(-1,1) for z_ in(-1,1)]
        for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): s.quad(m,*[V[i] for i in f])
        if col: s.col.append(dict(x=round(c[0],2),z=round(c[2],2),a=round(a,3),w=round(h[0],2),l=round(h[2],2),h=round(c[1]+h[1],2),b=round(c[1]-h[1],2)))
    def beam(s,m,p0,p1,w,h=None):
        p0,p1=np.array(p0,float),np.array(p1,float); d=p1-p0; l=np.linalg.norm(d); s.box(m,(p0+p1)/2,(w,h or w,l/2),math.atan2(d[0],d[2]),rx=-math.asin(d[1]/l))
    def tube(s,m,Q,n=7):   # Q=[(x,y,z,r)…] 幹や根
        R=[]
        for i,(x_,y_,z_,r_) in enumerate(Q):
            a=np.array(Q[min(i+1,len(Q)-1)][:3])-np.array(Q[max(i-1,0)][:3]); a=a/np.linalg.norm(a); u=np.cross(a,[0,0,1.] if abs(a[2])<.8 else [1.,0,0]); u/=np.linalg.norm(u); v=np.cross(a,u); R.append([np.array([x_,y_,z_])+r_*(1+.12*math.sin(k*2.3+i))*(u*math.cos(k*2*math.pi/n)+v*math.sin(k*2*math.pi/n)) for k in range(n)])
        for A_,B_ in zip(R,R[1:]): [s.quad(m,A_[k],A_[(k+1)%n],B_[(k+1)%n],B_[k]) for k in range(n)]
    def pack(s,o):
        P_=[];N_=[];I=[];g=[]
        for m,T in s.P.items():
            a=len(I)
            for A_,B_,C_,nn in T: k=len(P_); P_+=[A_,B_,C_]; N_+=[np.r_[nn,1.]]*3; I+=[k,k+1,k+2]
            g.append([m,a,len(I)-a])
        P_=np.array(P_,'f4'); assert len(P_)<65535,len(P_); N_=np.round(np.array(N_)*127).astype('i1'); b=P_.tobytes()+N_.tobytes()+np.array(I,'u2').tobytes(); b+=b'\0'*((-len(b))%4); lo,hi=P_.min(0),P_.max(0)
        return b,dict(f='kit/kuchi.bin',mat=g[0][0],v=len(P_),i=len(I),o=o,r=round(float(np.linalg.norm(P_,axis=1).max()),2),g=g),[round(float(v),2) for v in 2*np.maximum(abs(lo),abs(hi))]
MODS={}; PUT=[]
def put(n_,m,x_,y_,z_,a=0.,tide=None): MODS[n_]=m; PUT.append((n_,x_,y_,z_,a,tide))
rng=np.random.default_rng(12)
# ---- 家と倉
WALL=dict(家='timber_grey',作業小屋='timber_grey',倉='timber_tar',番所='timber_tar',束ね場=None); WX=dict(C1='timber',B1='timber',D3='timber_tar',A3='timber_tar',C2='timber_tar',D2='thatch',A1='timber'); RX=dict(C1='slate',G='slate',B1='thatch',E3='slate')
for b in BL:
    s0,s1=b['s']; o0,o1=b['o']; sm,om=(s0+s1)/2,(o0+o1)/2; c0,u=K.at(sm,om); a=math.atan2(u[0],u[1]); hz,hx=(s1-s0)/2,(o1-o0)/2; sg=-1.   # 部品の +z＝堀に沿って南、−x＝西（o の＋）
    L_=lambda o,y,s,_s=sm,_o=om: (sg*(o-_o),y,s-_s)
    m=M(); fl,ev,rg,sh=b['floor'],b['eave'],b['ridge'],b['shape']; y0=0.; wm=WX.get(b['id'],WALL[b['kind']]); rm=RX.get(b['id'],'thatch'); G=lambda o,s:HG(*P(s,o)); T_w=.11
    pts=[(o,s) for o in np.linspace(o0+.25,o1-.25,max(3,int((o1-o0)/2.4)+1)) for s in np.linspace(s0+.25,s1-.25,max(2,int((s1-s0)/2.8)+1))]
    for o,s in pts: g=G(o,s); m.box('timber_tar',L_(o,(fl+g-1.2)/2,s),(.13,(fl-g+1.2)/2,.13),rz=.02*math.sin(o*3+s)); 
    if b['kind']!='作業小屋' and b['kind']!='束ね場': m.box('timber',L_(om,fl-.09,sm),(hx,.09,hz)); m.plat.append(dict(x=0,z=0,a=0,w=round(hx,2),l=round(hz,2),y0=round(fl,2),y1=round(fl,2)))
    zz=lambda o,s:float(roof(b,s,o))
    if sh=='cone':
        n_=14; C_=[(om+hx*.93*math.sin(k*2*math.pi/n_),sm+hx*.93*math.cos(k*2*math.pi/n_)) for k in range(n_)]
        for k in range(n_):
            p,q=C_[k],C_[(k+1)%n_]
            if k!=11: m.two('timber_grey',L_(p[0],fl,p[1]),L_(q[0],fl,q[1]),L_(q[0],ev+.15,q[1]),L_(p[0],ev+.15,p[1])); m.col.append(dict(x=round(sg*((p[0]+q[0])/2-om),2),z=round((p[1]+q[1])/2-sm,2),r=.6,h=round(ev,2),b=round(fl-.2,2)))
            e=1.22; m.two('thatch',L_(om+(p[0]-om)*e,ev-.45,sm+(p[1]-sm)*e),L_(om+(q[0]-om)*e,ev-.45,sm+(q[1]-sm)*e),L_(om,rg,sm))
    else:
        E_=.55; 
        # 壁：四面。戸口は路地側（o1）、水口は堀側（o0）
        if wm:
            for side in('o0','o1','s0','s1'):
                along=[s0,s1] if side[0]=='o' else [o0,o1]; N_=8; ed=np.linspace(*along,N_+1); mid=(along[0]+along[1])/2
                for p,q in zip(ed,ed[1:]):
                    f=(p+q)/2; door=side[0]=='o' and abs(f-mid)<.62 and b['kind'] in('家','番所','倉') or b['id']=='D3' and side=='o0'; at=(lambda t:(o0 if side=='o0' else o1,t)) if side[0]=='o' else (lambda t:(t,s0 if side=='s0' else s1)); g0=fl if b['kind']!='作業小屋' else fl-.6; b0=g0+(2.05 if door else 0)
                    A_,B_=at(p),at(q); ta,tb=min(zz(*A_)+.02,99),min(zz(*B_)+.02,99)
                    if min(ta,tb)>b0+.05: m.two(wm,L_(A_[0],b0,A_[1]),L_(B_[0],b0,B_[1]),L_(B_[0],tb,B_[1]),L_(A_[0],ta,A_[1]))
                    if not door: c=at(f); m.col.append(dict(x=round(sg*(c[0]-om),2),z=round(c[1]-sm,2),a=0,w=T_w if side[0]=='o' else round((q-p)/2,2),l=round((q-p)/2,2) if side[0]=='o' else T_w,h=round(max(ta,ev),2),b=round(g0-.1,2)))
            for f in np.linspace(o0,o1,4): [m.box('timber_tar',L_(f,(fl+ev)/2,s_),(.09,(ev-fl)/2+.1,.09)) for s_ in(s0-.03,s1+.03)]
            for f in np.linspace(s0,s1,4): [m.box('timber_tar',L_(o_,(fl+ev)/2,f),(.09,(ev-fl)/2+.1,.09)) for o_ in(o0-.03,o1+.03)]
        # 屋根：面を張る（軒は外へ伸ばす）
        so=lambda o,s:(o,zz(o,s),s); I_=[]
        O0,O1,S0,S1=o0-E_,o1+E_,s0-.45,s1+.45; sl=(rg-ev)
        def ex(o,s):   # 軒の外も同じ勾配で下げる
            y=zz(min(max(o,o0),o1),min(max(s,s0),s1)); d=0
            if sh in('para','hip'): d=max(o0-o,o-o1,0)*sl/hx
            if sh=='hip': return ev-sl*E_/min(hx,hz)
            if sh=='across': d=max(d,max(s0-s,s-s1,0)*sl/hz)
            if sh=='shed+': d=(o-o1)*sl/(2*hx) if o>o1 else -(o0-o)*sl/(2*hx) if o<o0 else 0
            if sh=='shed-': d=(o0-o)*sl/(2*hx) if o<o0 else -(o-o1)*sl/(2*hx) if o>o1 else 0
            return y-d
        no,ns=(8,1) if sh in('para','shed+','shed-') else (1,8) if sh=='across' else (8,8); go=np.linspace(O0,O1,no+1); gs=np.linspace(S0,S1,ns+1)
        if sh=='para': go=np.array([O0,o0,(o0+om)/2,om,(om+o1)/2,o1,O1])
        if sh=='across': gs=np.array([S0,s0,(s0+sm)/2,sm,(sm+s1)/2,s1,S1])
        if sh=='hip': h_=min(hx,hz); go=np.unique(np.round([O0,o0,o0+h_/2,o0+h_,o1-h_,o1-h_/2,o1,O1],3)); gs=np.unique(np.round([S0,s0,s0+h_/2,s0+h_,s1-h_,s1-h_/2,s1,S1],3))
        sag=(lambda o,s:-.38*max(0,1-abs(s-sm)/hz)) if b['id']=='C2' else (lambda o,s:0)
        th=.3 if rm=='thatch' else .12
        if sh=='hip':
            h_=min(hx,hz); lo_=ev-sl*E_/h_; q=[(O0,S0),(O1,S0),(O1,S1),(O0,S1)]; r0,r1=((om,s0+h_),(om,s1-h_)) if hz>=hx else ((o0+h_,sm),(o1-h_,sm)); F4=[(q[3],q[0],r0,r1),(q[1],q[2],r1,r0),(q[0],q[1],r0),(q[2],q[3],r1)] if hz>=hx else [(q[0],q[1],r1,r0),(q[2],q[3],r0,r1),(q[3],q[0],r0),(q[1],q[2],r1)]
            for f4 in F4:
                up=[L_(p[0],(rg if p in(r0,r1) else lo_)+th,p[1]) for p in f4]; dn=[(a_,y_-th,c_) for a_,y_,c_ in up]; n_=np.cross(np.array(up[1])-up[0],np.array(up[2])-up[0]); (m.quad if len(up)==4 else m.tri)(rm,*(up if n_[1]>0 else up[::-1])); (m.quad if len(up)==4 else m.tri)('timber_tar',*(dn[::-1] if n_[1]>0 else dn))
        for i in range(len(go)-1 if sh!='hip' else 0):
            for j in range(len(gs)-1):
                q4=[(go[i],gs[j]),(go[i+1],gs[j]),(go[i+1],gs[j+1]),(go[i],gs[j+1])]; Y=[ex(*q)+sag(*q) for q in q4]; up=[L_(q[0],y+th,q[1]) for q,y in zip(q4,Y)]; dn=[L_(q[0],y,q[1]) for q,y in zip(q4,Y)]
                m.quad(rm,*up); m.quad('timber_tar',*dn[::-1]); 
                n_=np.cross(np.array(up[1])-up[0],np.array(up[2])-up[0])
                if n_[1]<0: m.quad(rm,*up[::-1]); m.quad('timber_tar',*dn)
        R4=[(O0,S0),(O1,S0),(O1,S1),(O0,S1)]
        for p,q in zip(R4,R4[1:]+R4[:1]):
            for t in range(8): a_,b_=[(p[0]+(q[0]-p[0])*v,p[1]+(q[1]-p[1])*v) for v in(t/8,(t+1)/8)]; ya,yb=ex(*a_)+sag(*a_),ex(*b_)+sag(*b_); m.two(rm,L_(a_[0],ya,a_[1]),L_(b_[0],yb,b_[1]),L_(b_[0],yb+th,b_[1]),L_(a_[0],ya+th,a_[1]))
    # 一軒ずつの違い
    k=b['id']
    if b['kind']=='家':   # 水口の段と、舟をつなぐ杭
        w0=min(G(o0-.5,sm),2.2); [m.box('timber',L_(o0-.25-.28*t,fl-.35*(t+1),sm),(.17,.04,.55)) for t in range(int((fl-w0)/.35))]; m.box('timber_tar',L_(o0-1.3,(fl+.6+w0-1)/2,sm+1.1),(.1,(fl+1.6-w0)/2,.1)); gl=G(o1+.6,sm); [m.box('timber',L_(o1+.2+.27*t,fl-.24*(t+1),sm),(.16,.04,.6)) for t in range(max(1,int((fl-gl)/.24)))]
    if k=='B3': [m.box('timber_tar',L_(om+a_*1.1,9.2,sm+c_*1.1),(.08,1.6,.08)) for a_ in(-1,1) for c_ in(-1,1)]; m.box('timber',L_(om,9.6,sm),(1.4,.06,1.4)); m.box('thatch',L_(om,11.0,sm),(1.5,.1,1.5),.1)
    if k=='B1': m.box('timber',L_(o0-.6,6.6,sm),(.6,.07,hz-.4)); [m.box('timber_tar',L_(o0-1.15,7.1,s0+.5+t*(s1-s0-1)/5),(.05,.55,.05)) for t in range(6)]; m.box('timber_tar',L_(o0-1.15,7.6,sm),(.05,.05,hz-.4))
    if k=='C1': m.box('timber',L_(o0-.7,6.9,sm),(.7,.08,hz-.2)); m.box('masonry',L_(o1-1.6,11.5,sm+1.6),(.45,3.2,.45)); m.box('timber_tar',L_(om,8.2,s0-.06),(1.2,.5,.06))
    if k=='A2': [m.beam('timber',L_(o0-1.2+t*.25,ev-.2,s1-.4-t*.12),L_(o1-.5,ev+.9+t*.1,s1-.4-t*.12),.05) for t in range(5)]
    if k=='D3': m.box('timber_tar',L_(o0-1.6,8.6,sm),(2.0,.13,.13)); m.beam('rope' if 0 else 'thatch',L_(o0-3.3,8.5,sm),L_(o0-3.3,3.2,sm),.03)
    if k=='G': m.box('timber_tar',L_(o0+1.3,7.6,s1-1.5),(1.05,4.4,1.05)); m.box('timber',L_(o0+1.3,11.4,s1-1.5),(1.4,.08,1.4)); [m.box('timber_tar',L_(o0+1.3+a_*1.2,12.3,s1-1.5+c_*1.2),(.07,.95,.07)) for a_ in(-1,1) for c_ in(-1,1)]; m.box('slate',L_(o0+1.3,13.3,s1-1.5),(1.65,.14,1.65))
    if k=='M': [m.beam('timber_tar',L_(o,3.2,s_),L_(o,6.2,s_),.16) for o in(o0+.4,om,o1-.4) for s_ in np.linspace(s0+.4,s1-.4,4)]; [m.box('thatch',L_(o0+1.4+(t%3)*2,3.9,s0+1.6+(t//3)*3),(.5,.6,.9),.2*t) for t in range(7)]
    if b['kind']=='倉': m.box('timber_tar',L_(o0-.5,ev+1.2,sm),(.7,.1,.1)); m.box('timber',L_(o0-.4,fl-.1,sm),(.5,.06,1.1))
    put('kuchi_ie_'+k,m,float(c0[0]),0.,float(c0[1]),a)
# ---- 杭の土留め（大堀・入り堀・裏堀）
def pile(nm,Q,top,mt='timber_tar',dep=3.4):
    A_=np.array(Q,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(A_,axis=0).T))]; n_=int(d[-1]/.62)
    for ch in range(0,n_,60):
        m=M(); o=None
        for t in range(ch,min(ch+60,n_)):
            u=t*.62; x_,z_=np.interp(u,d,A_[:,0]),np.interp(u,d,A_[:,1]); o=o or (x_,z_); y=top+.10*math.sin(t*1.9)+(.35 if t%7==0 else 0); m.box(mt,(x_-o[0],y-dep/2,z_-o[1]),(.13,dep/2,.13),t*.7,rz=.03*math.sin(t*2.7))
            if t%2==0 and t+2<n_: x2,z2=np.interp(u+1.24,d,A_[:,0]),np.interp(u+1.24,d,A_[:,1]); m.beam('timber_grey',(x_-o[0],top-.45,z_-o[1]),(x2-o[0],top-.45,z2-o[1]),.06,.22); m.beam('timber_grey',(x_-o[0],top-1.3,z_-o[1]),(x2-o[0],top-1.3,z2-o[1]),.06,.26)
        if o: put(f'kuchi_kui_{nm}_{ch//60}',m,o[0],0.,o[1])
line=lambda s0,s1,o,n_=0:[P(s,o) for s in np.linspace(s0,s1,max(2,int(abs(s1-s0)/3)))]
pile('e',line(2,117,-3.15),3.35); pile('w1',line(11,31.6,5.9),3.25); pile('w2',line(34.4,54.8,5.9),3.25); pile('w3',line(58.8,78.8,5.9),3.25); pile('w4',line(81.6,103.5,5.9),3.25)
for nm,s_ in(('ia',31.7),('ib',34.3),('ic',78.9),('id',81.5)): pile(nm,[P(s_,o) for o in np.linspace(6,37,10)],3.2,dep=2.9)
pile('u',[tuple(BDL.at(s,-1.75)[0]) for s in np.arange(2,88,3)],3.05,'timber_grey',2.4)
# ---- 橋（大堀）・引き板・木橋
def deck(nm,p,q,y0,y1,w,rail=1,mid=0.,mt='timber'):
    p,q=np.array(p,float),np.array(q,float); L0=np.hypot(*(q-p)); an=math.atan2(*(q-p)); m=M(); n_=max(3,int(L0/.28)); c=(p+q)/2; y=lambda t:y0+(y1-y0)*t+mid*4*t*(1-t); yc=y(.5); si,co=math.sin(an),math.cos(an)
    for t in range(n_): f=(t+.5)/n_; u=(f-.5)*L0; m.box(mt,(si*u,y(f)-yc-.05,co*u),(w/2*(.95+.05*math.sin(t*3)),.05,.125),an)
    for sd in(-1,1):
        for t in range(6): f0,f1=t/6,(t+1)/6; m.beam('timber_tar',(co*sd*w*.42+si*(f0-.5)*L0,y(f0)-yc-.22,-si*sd*w*.42+co*(f0-.5)*L0),(co*sd*w*.42+si*(f1-.5)*L0,y(f1)-yc-.22,-si*sd*w*.42+co*(f1-.5)*L0),.1,.14)
        if rail:
            for t in range(5): f=t/4; m.box('timber_tar',(co*sd*w*.5+si*(f-.5)*L0,y(f)-yc+.45,-si*sd*w*.5+co*(f-.5)*L0),(.06,.55,.06),an)
            for t in range(4): f0,f1=t/4,(t+1)/4; m.beam('timber',(co*sd*w*.5+si*(f0-.5)*L0,y(f0)-yc+.95,-si*sd*w*.5+co*(f0-.5)*L0),(co*sd*w*.5+si*(f1-.5)*L0,y(f1)-yc+.95,-si*sd*w*.5+co*(f1-.5)*L0),.05)
    N2=6 if mid else 1
    for t in range(N2): f0,f1=t/N2,(t+1)/N2; u=((f0+f1)/2-.5)*L0; m.plat.append(dict(x=round(si*u,2),z=round(co*u,2),a=round(an,3),w=round(w/2,2),l=round(L0/N2/2+.05,2),y0=round(y(f0)-yc,2),y1=round(y(f1)-yc,2)))
    put(nm,m,c[0],yc,c[1]); return m
mb=deck('kuchi_hashi',P(56.8,-3.6),P(56.8,6.4),4.75,4.75,3.4,mid=.18)
m=M(); c_=P(56.8,1.4); u=K.at(56.8,0)[1]; [m.box('timber_tar',(( -u[1])*o*1.+u[0]*s_, -.9,u[0]*o*1.+u[1]*s_),(.16,3.1,.16),0) for o in(-4.2,1.2,4.4) for s_ in(-1.4,1.4)]; put('kuchi_hashi_ashi',m,c_[0],2.6,c_[1])
for nm,s_ in(('a',33.0),('c',80.2)): deck('kuchi_hikiita_'+nm,P(s_-1.7,11.7),P(s_+1.7,11.7),3.32,3.32,1.9,0); deck('kuchi_ura_'+nm,tuple(np.array(P(s_,41.6))+0),tuple(np.array(P(s_,36.6))),3.1,3.1,1.1,0)
i_=lambda bx,bz:DIKE.c[int(np.argmin(np.hypot(DIKE.P[:,0]-bx,DIKE.P[:,1]-bz)))]
for t,(bx,bz) in enumerate(((-1494.5,1077.5),(-1517,1059))): s_=i_(bx,bz); deck(f'kuchi_kibashi_{t}',DIKE.at(s_-2.3)[0],DIKE.at(s_+2.3)[0],3.12,3.12,2.6,1)
deck('kuchi_ura_hashi',P(56.8,42.2),P(56.8,36.4),3.15,3.2,3.2,1)
# ---- 大戸
m=M(); pa,pb=np.array(P(103.1,-3.4)),np.array(P(103.1,-8.3)); c=(pa+pb)/2; an=math.atan2(*(pb-pa)); w_=np.hypot(*(pb-pa))/2; si,co=math.sin(an),math.cos(an)
for sd in(-1,1): m.box('timber_tar',(si*sd*w_,2.6,co*sd*w_),(.24,3.2,.24),an,col=1); m.box('timber',(si*sd*w_/2,1.9,co*sd*w_/2),(.09,2.,w_/2-.1),an,col=1); [m.box('iron',(si*sd*w_/2,y,co*sd*w_/2),(.12,.08,w_/2-.1),an) for y in(.8,2.6)]
m.box('timber_tar',(0,5.2,0),(.3,.22,w_+.7),an); m.box('thatch',(0,5.75,0),(1.1,.16,w_+1.0),an,rz=.12); put('kuchi_oodo',m,c[0],3.25,c[1])
# ---- 棚道（杭で張り出した板）と吊り橋
def tana(nm,G_,w=1.5,rope=1):
    Q=np.array(G_,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(Q[:,:2],axis=0).T))]; 
    for i in range(len(Q)-1):
        p,q=Q[i],Q[i+1]; L0=d[i+1]-d[i]; n_=max(2,int(round(max(L0/.42,abs(q[2]-p[2])/.2)))); an=math.atan2(q[0]-p[0],q[1]-p[1]); si,co=math.sin(an),math.cos(an); m=M(); o=p
        for t in range(n_+1):
            f=t/n_; x_,z_,y_=p[0]+(q[0]-p[0])*f-o[0],p[1]+(q[1]-p[1])*f-o[1],p[2]+(q[2]-p[2])*f-o[2]; m.box('timber',(x_,y_-.05,z_),(w/2*(.94+.06*math.sin(t*2.1)),.045,max(.12,L0/n_/2-.01)),an)
            if t%5==0:
                for sd in(-1,1):
                    e=(x_+co*sd*w/2,z_-si*sd*w/2); g=HG(o[0]+e[0],o[1]+e[1])-o[2]
                    if g<y_-.3: m.box('timber_tar',(e[0],y_+.45,e[1]),(.05,.55,.05)); m.beam('timber_tar',(e[0],y_-.1,e[1]),(x_-co*sd*w*.6,y_-1.7,z_+si*sd*w*.6),.07)
                m.beam('timber_tar',(x_-co*w*.55,y_-.14,z_+si*w*.55),(x_+co*w*.55,y_-.14,z_-si*w*.55),.08)
        for sd in(-1,1):
            mx=(p[0]+q[0])/2+co*sd*w/2,(p[1]+q[1])/2-si*sd*w/2
            if HG(*mx)<(p[2]+q[2])/2-.3: m.beam('thatch',(co*sd*w/2,.95,-si*sd*w/2),(q[0]-o[0]+co*sd*w/2,q[2]-o[2]+.95,q[1]-o[1]-si*sd*w/2),.03)
        m.plat.append(dict(x=round((q[0]-p[0])/2,2),z=round((q[1]-p[1])/2,2),a=round(an,3),w=round(w/2,2),l=round(L0/2+.45,2),y0=0.,y1=round(q[2]-p[2],2))); put(f'kuchi_tana_{nm}_{i}',m,o[0],o[2],o[1])
tana('1',G1); tana('2',G2); tana('3',G3,1.3); tana('4',G4,.95)
Bq=cr(BR,1.); m=M(); o=Bq[len(Bq)//2]; dl=np.r_[0,np.cumsum(np.hypot(*np.diff(Bq[:,:2],axis=0).T))]
for u in np.arange(0,dl[-1],.36):
    x_,z_,y_=[np.interp(u,dl,Bq[:,k]) for k in range(3)]; i=min(np.searchsorted(dl,u),len(Bq)-1); t_=Bq[i]-Bq[max(i-1,0)]; an=math.atan2(t_[0],t_[1]) if np.hypot(*t_[:2])>0 else math.pi/2
    if int(u/.36)%17!=9: m.box('timber',(x_-o[0],y_-o[2]-.04,z_-o[1]),(.6*(.93+.07*math.sin(u*5)),.035,.13),an,rz=.03*math.sin(u))
for a_,b_ in zip(Bq,Bq[1:]):
    d_=b_-a_; n2=np.array([-d_[1],d_[0]])/np.hypot(d_[0],d_[1]); an=math.atan2(d_[0],d_[1]); L0=np.hypot(d_[0],d_[1])
    for sd in(-1,1): [m.beam('thatch',(a_[0]-o[0]+n2[0]*sd*.62,a_[2]-o[2]+h_,a_[1]-o[1]+n2[1]*sd*.62),(b_[0]-o[0]+n2[0]*sd*.62,b_[2]-o[2]+h_,b_[1]-o[1]+n2[1]*sd*.62),.035) for h_ in(-.08,1.15)]; m.beam('thatch',(a_[0]-o[0]+n2[0]*sd*.62,a_[2]-o[2],a_[1]-o[1]+n2[1]*sd*.62),(a_[0]-o[0]+n2[0]*sd*.62,a_[2]-o[2]+1.15,a_[1]-o[1]+n2[1]*sd*.62),.02)
    m.plat.append(dict(x=round((a_[0]+b_[0])/2-o[0],2),z=round((a_[1]+b_[1])/2-o[1],2),a=round(an,3),w=.6,l=round(L0/2+.1,2),y0=round(a_[2]-o[2],2),y1=round(b_[2]-o[2],2)))
for e in(Bq[0],Bq[-1]): [m.box('timber_tar',(e[0]-o[0],e[2]-o[2]+.6,e[1]-o[1]+sd*.75),(.14,1.5,.14)) for sd in(-1,1)]
put('kuchi_tsuribashi',m,o[0],o[2],o[1])
# ---- 根守の大樹
T=TREE; m=M(); g=HG(T['x'],T['z']); h=T['h']; bend=lambda y:(1.6*math.sin(y/19),1.1*math.sin(y/14+1))
m.tube('bark',[(bend(y)[0],y,bend(y)[1],r_) for y,r_ in((-2,6.4),(1.2,5.6),(4,4.7),(9,4.1),(16,3.7),(24,3.2),(30,2.6))],11); m.col.append(dict(x=0,z=0,r=4.3,h=30,b=-3))
def limb(p,a,el,L0,r_,dep,live):
    Q=[(*p,r_)]; x_,y_,z_=p
    for t in range(4): a+=rng.uniform(-.35,.35); el+=rng.uniform(-.1,.22); l=L0/4; x_+=math.cos(el)*math.sin(a)*l; z_+=math.cos(el)*math.cos(a)*l; y_+=math.sin(el)*l; Q.append((x_,y_,z_,r_*(1-.2*(t+1))))
    m.tube('bark',Q,5 if dep<2 else 3)
    if dep<2: [limb(Q[2+k%3][:3],a+rng.uniform(-1.1,1.1),el+rng.uniform(-.3,.4),L0*.62,r_*.42,dep+1,live) for k in range(3 if dep==0 else 3)]
    elif live: [m.box('moss' if 0 else 'thatch',(x_+rng.uniform(-1.4,1.4),y_+rng.uniform(-.6,.8),z_+rng.uniform(-1.4,1.4)),(rng.uniform(.8,1.5),.12,rng.uniform(.6,1.2)),rng.uniform(0,3),rx=rng.uniform(-.5,.5),rz=rng.uniform(-.5,.5)) for _ in range(2)]
for k in range(9): a=k*2.4; y=22+k*1.05; limb((bend(y)[0],y,bend(y)[1]),a,.35+.35*rng.random(),17+rng.uniform(-3,5),1.25-.05*k,0,math.sin(a)>-.1)
limb((bend(30)[0],30,bend(30)[1]),1.,1.35,22,2.0,0,True)
for rx_,rz_ in T['root']+[(-1558,1033),(-1553,1049)]:
    dx,dz=rx_-T['x'],rz_-T['z']; l=math.hypot(dx,dz); Q=[]
    for t in np.linspace(0,1.25,7): Q.append((dx*(.25+.75*t),(3.6*(1-t)**1.7 if t<1 else 0)+HG(T['x']+dx*(.25+.75*t),T['z']+dz*(.25+.75*t))-g-(.2 if t<1 else .9),dz*(.25+.75*t),max(1.5*(1-.62*t),.35)))
    m.tube('bark',Q,6)
for (p0,q0,r_) in(((-2,9.0,-3),(17,-1.2,2.5),1.25),((1,11.0,-5),(12.5,-1.0,-14.5),1.05),((4,12.5,1),(20,-1.4,12),1.1)):   # 道をまたぐ根
    Q=[]
    for t in np.linspace(0,1,9): x_,z_=p0[0]+(q0[0]-p0[0])*t,p0[2]+(q0[2]-p0[2])*t; y=(p0[1]+2.2)*(1-t**2.3)+q0[1]*t**2.3; Q.append((x_,y,z_,r_*(1-.45*t)))
    m.tube('bark',Q,7); m.col.append(dict(x=q0[0]*.97,z=q0[2]*.97,r=.9,h=3,b=-3))
put('kuchi_taiju',m,T['x'],g,T['z'])
# ---- 葦の壁（生えている高さにだけ。刈り終えた筋は株だけ）
import scene_reed as SR
for i,(o,pts) in enumerate(SR.tufts(H)):
    m=M()
    for x_,z_,y_,hh,a in pts:
        n_=5 if hh>1 else 3
        for k in range(n_):
            b_=a+k*2.4; rr=.16+.30*((k*.618+a)%1); px,pz=x_+math.cos(b_)*rr,z_+math.sin(b_)*rr; h_=hh*(.72+.28*((k*.37+a*1.7)%1)); w=.045 if hh>1 else .03; lx,lz=.22*math.sin(x_*.6+z_*.4)+.10*math.cos(b_*3),.16*math.cos(x_*.5)+.10*math.sin(b_*5); dx,dz=math.cos(b_*1.7)*w,math.sin(b_*1.7)*w
            A_,B_=(px-dx,y_-.2,pz-dz),(px+dx,y_-.2,pz+dz); C_,D_=(px+lx*.45+dx,y_+h_*.62,pz+lz*.45+dz),(px+lx*.45-dx,y_+h_*.62,pz+lz*.45-dz); m.quad('thatch',A_,B_,C_,D_); m.quad('thatch',D_,C_,B_,A_)
            if hh>1: m.two('thatch',(px+lx*.45-dx*2.2,y_+h_*.62,pz+lz*.45-dz*2.2),(px+lx*.45+dx*2.2,y_+h_*.62,pz+lz*.45+dz*2.2),(px+lx*1.3,y_+h_,pz+lz*1.3))
    put(f'kuchi_ashi_{i:03d}',m,o[0],0.,o[1])
# 風よけの葦垣：杭に編んだ葦を立て並べる。頭は不ぞろい
def fence(nm,Q):
    Q=np.array(Q); d=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; o=Q[0]; m=M(); u=0.; t=0
    while u<d[-1]-.5:
        l=.7; a_=np.array([np.interp(u,d,Q[:,k]) for k in(0,1)]); b_=np.array([np.interp(u+l,d,Q[:,k]) for k in(0,1)]); g0,g1=HG(*a_),HG(*b_); h0,h1=2.75+.35*math.sin(t*1.7)+.2*math.sin(t*4.1),2.75+.35*math.sin((t+1)*1.7)+.2*math.sin((t+1)*4.1); f=lambda v,y:(v[0]-o[0],y,v[1]-o[1]); m.two('thatch',f(a_,g0-.3),f(b_,g1-.3),f(b_,g1+h1),f(a_,g0+h0))
        if t%3==0: m.box('timber_tar',f(a_,g0+1.2),(.07,1.7,.07)); m.beam('timber',f(a_,g0+1.9),f(b_*1.,g1+1.9),.03)
        for k in range(3): e=a_+(b_-a_)*(k+.5)/3; yy=g0+h0-.2; m.two('thatch',f(e-(b_-a_)*.08,yy),f(e+(b_-a_)*.08,yy),f(e+(b_-a_)*.12*math.sin(t+k),yy+.55+.2*math.sin(t*3+k)))
        u+=l; t+=1
    m.col+= [dict(x=round((p[0]+q[0])/2-o[0],2),z=round((p[1]+q[1])/2-o[1],2),a=round(math.atan2(q[0]-p[0],q[1]-p[1]),3),w=.12,l=round(float(np.hypot(*(q-p)))/2,2),h=round(HG(*p)+2.6,2),b=0) for p,q in zip(Q,Q[1:])]; put('kuchi_kaki_'+nm,m,o[0],0.,o[1])
for nm,a_,b_ in(('a',66,128),('b',136,162),('c',173,205)): fence(nm,[tuple(C.at(s_,-5.6)[0]) for s_ in np.arange(a_,b_,4)])
# ---- 舟（空の舟が、同じ順で並ぶ）
BOATS=[(P(24,-1.6),.0),(P(43,1.2),.1),(P(66,-1.5),-.05),(P(90,1.4),.08),(P(71,4.4),.0),(P(36.5,4.3),.05),((-1474,1181),.8),((-1463,1190),1.9),(P(107,8),1.4),((-1509,1104),.3),((-1418,1003),.6)]
def main(W):
    b=b''; J=json.load(open(W+'/game/assets/kit.json')); K_=json.load(open(W+'/design/kit.json')); J={k:v for k,v in J.items() if not k.startswith('kuchi_')}; K_['modules']={k:v for k,v in K_['modules'].items() if not k.startswith('kuchi_')}
    for k,m in MODS.items(): d_,e,bb=m.pack(len(b)); b+=d_; J[k]=e; K_['modules'][k]=dict(size=bb,origin='',material=e['mat'],tris=e['i']//3,col=m.col,plat=m.plat,built=True,file='kit/kuchi.bin',bbox=bb)
    open(W+'/game/assets/kit/kuchi.bin','wb').write(b); json.dump(J,open(W+'/game/assets/kit.json','w')); json.dump(K_,open(W+'/design/kit.json','w'),ensure_ascii=False)
    F=W+'/design/regions/ashi.json'; R=json.load(open(F)); s=next(q for q in R['sites'] if q['id']=='ashi_kuchi'); y0=HG(s['x'],s['z'])
    s['build']=[dict(m=k,x=round(x-s['x'],3),z=round(z-s['z'],3),y=round(y-y0,3),a=round(a,4),**({'tide':t} if t else {})) for k,x,y,z,a,t in PUT]+[dict(m='boat',x=round(p[0]-s['x'],2),z=round(p[1]-s['z'],2),a=round(math.atan2(*K.at(50,0)[1])+a,2)) for p,a in BOATS]
    B=lambda s_,o,y,r=9,c=[1,.52,.2]:dict(x=round(P(s_,o)[0]-s['x'],2),z=round(P(s_,o)[1]-s['z'],2),y=y,c=c,r=r); Lg=[(q[0],q[1],q[2]+1.0) for q in[(-1476,1006,11.5),(-1470,1002,11.5),(-1463,1001.5,11.5),(-1456,1002.5,11.5),(-1450,1004,11.5),(-1441,1003,15.5),(-1435,999.5,20),(-1435.5,994,25.5)]]
    s['lights']=[B(91.5,2.6,2.2),B(98,-8.2,2.4),B(57,-4.5,2.6),B(20,-9,2.6),B(28,11.7,1.8),B(70,11.7,1.8),B(44,11.7,1.8)]+[dict(x=round(a-s['x'],2),z=round(b_-s['z'],2),y=round(y-HG(a,b_),2),c=[1,.52,.2],r=8) for a,b_,y in Lg]
    json.dump(R,open(F,'w'),ensure_ascii=False); print(len(MODS),'部品',sum(len(v) for m in MODS.values() for v in m.P.values()),'三角',len(b)//1024,'KB')
if __name__=='__main__': main(sys.argv[1])
