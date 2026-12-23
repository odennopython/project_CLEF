"""段5：家・倉・橋・棚道・吊り橋・大樹・舟・葦の壁を、単純な形で kit と同じ書式に書き出す（下見用。造形班の部品が揃ったら差し替える）。
python boxes.py <写し>   写しの game/assets/kit/kuchi.bin・kit.json、design/kit.json、regions/ashi.json、fine/ashi_kuchi.npz を書く。形の組み方は始まりの島の段5（mura/boxes.py の M）に合わせた"""
import sys,os,json,math; import numpy as np; from land import *; from matplotlib_free import inside
FU=np.load('full.npz')['H'].astype(float); H=FU[260:861,400:1001]
def HG(a,b): u,v=min(max((a+1760)*2,0),FU.shape[1]-1.01),min(max((b-830)*2,0),FU.shape[0]-1.01); i,j=int(u),int(v); f,g=u-i,v-j; return float((FU[j,i]*(1-f)+FU[j,i+1]*f)*(1-g)+(FU[j+1,i]*(1-f)+FU[j+1,i+1]*f)*g)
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
MODS={}; PUT=[]; N_LIGHT=[]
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
            for f in np.arange(o0+.55,o1-.3,.62): [m.box('timber_grey' if wm!='timber_grey' else 'timber_tar',L_(f+.06*math.sin(f*9),(fl+ev)/2+.1*math.sin(f*5),s_),(.03,(ev-fl)/2-.05,.05)) for s_ in(s0-.03,s1+.03)]
            for f in np.arange(s0+.55,s1-.3,.62):
                if abs(f-sm)>.75: [m.box('timber_grey' if wm!='timber_grey' else 'timber_tar',L_(o_,(fl+ev)/2+.1*math.sin(f*5),f+.06*math.sin(f*9)),(.05,(ev-fl)/2-.05,.03)) for o_ in(o0-.03,o1+.03)]
            for y_ in(fl+.25,fl+(ev-fl)*.55): [m.box('timber_tar',L_(om,y_,s_),(hx,.07,.08)) for s_ in(s0-.04,s1+.04)]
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
    if k=='D1': [m.box('timber_tar',L_(om+a_*1.1,9.2,sm+c_*1.1),(.08,1.6,.08)) for a_ in(-1,1) for c_ in(-1,1)]; m.box('timber',L_(om,9.6,sm),(1.4,.06,1.4)); m.box('thatch',L_(om,11.0,sm),(1.5,.1,1.5),.1)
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
tana('1',G1); tana('2',G2); tana('3',G3,1.3); tana('4',G4,.95); tana('5',[(-1435.4,988.6,25.5),(-1435.5,994.6,25.5)],1.1); _m=MODS['kuchi_tana_5_0']; _m.plat[0]['x']-=.5; _m.P={k:[(p+[-.5,0,0],q+[-.5,0,0],r+[-.5,0,0],nn) for p,q,r,nn in v] for k,v in _m.P.items()}   # 階段の頭をふさがないよう、西へ寄せる
_m=MODS['kuchi_tana_3_0']; [_m.box('timber',(-.2,-.05,-3.9+k*.42),(1.2*(.95+.05*math.sin(k*3)),.045,.19)) for k in range(11)]; [_m.beam('timber_tar',(-.2+s_*1.,-.2,-4.),(-.2+s_*1.,-.2,.6),.1) for s_ in(-1,1)]; [_m.beam('timber_tar',(-.2+s_*1.,-.2,z_),(1.9,-2.4,z_),.09) for s_ in(-1,1) for z_ in(-3.4,-.6)]; _m.plat.append(dict(x=-.2,z=-1.75,a=0,w=1.2,l=2.2,y0=0,y1=0))   # 吊り橋の東の受け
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
for (p0,q0,r_) in(((-1,8.0,-1),(17,-1.2,2.5),1.25),((.5,10.0,-1.5),(12.5,-1.0,-14.5),1.05),((1.2,11.0,.6),(20,-1.4,12),1.1)):   # 道をまたぐ根
    Q=[]
    for t in np.linspace(0,1,9): x_,z_=p0[0]+(q0[0]-p0[0])*t,p0[2]+(q0[2]-p0[2])*t; y=(p0[1]+2.2)*(1-t**2.3)+q0[1]*t**2.3; Q.append((x_,y,z_,r_*(1-.45*t)))
    m.tube('bark',Q,7); m.col.append(dict(x=q0[0]*.97,z=q0[2]*.97,r=.9,h=3,b=-3))
put('kuchi_taiju',m,T['x'],g,T['z'])
# ---- 葦の壁（生えている高さにだけ。刈り終えた筋は株だけ）
import scene_reed as SR
for i,(o,pts) in enumerate(SR.tufts(HG)):
    m=M()
    for x_,z_,y_,hh,a,ag,far in pts:
        n_=(6,3,2)[far] if ag else (3,2,1)[far]; wd=((.019,.05,.12) if ag else (.03,.06,.1))[far]; sp=(.36,.6,1.1)[far]
        for k in range(n_):
            b_=a+k*2.4; rr=sp*(.3+.7*((k*.618+a)%1)); px,pz=x_+math.cos(b_)*rr,z_+math.sin(b_)*rr; h_=hh*(.72+.28*((k*.37+a*1.7)%1)); ln=1.5 if ag==3 else .3; lx,lz=ln*(.22*math.sin(x_*.6+z_*.4)+.25*math.cos(b_*3))+.12*h_,ln*(.16*math.cos(x_*.5)+.25*math.sin(b_*5))+.05*h_; dx,dz=math.cos(b_*1.7)*wd,math.sin(b_*1.7)*wd; q=h_*.62
            if ag==0: m.two('thatch',(px-dx,y_-.15,pz-dz),(px+dx,y_-.15,pz+dz),(px+dx*.7,y_+h_,pz+dz*.7),(px-dx*.7,y_+h_,pz-dz*.7)); continue
            mt='weed' if ag==1 or (ag==2 and k%2) else 'thatch'; A_,B_=(px-dx,y_-.2,pz-dz),(px+dx,y_-.2,pz+dz); T_=(px+lx,y_+h_*(.8 if ag==3 else 1),pz+lz); m.two(mt,A_,B_,T_)
            if ag>1 and far<2: M_=np.array(A_)*.35+np.array(T_)*.65; m.two('thatch',M_-[dx*2.6,.2,dz*2.6],M_+[dx*2.6,-.2,dz*2.6],np.array(T_)+[lx*.3,.12,lz*.3])
    put(f'kuchi_ashi_{i:03d}',m,o[0],0.,o[1])
# 風よけの葦垣：杭に編んだ葦を立て並べる。頭は不ぞろい
def fence(nm,Q):
    Q=np.array(Q); d=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; o=Q[0]; m=M(); u=0.; t=0
    while u<d[-1]-.5:
        l=.7; a_=np.array([np.interp(u,d,Q[:,k]) for k in(0,1)]); b_=np.array([np.interp(u+l,d,Q[:,k]) for k in(0,1)]); g0,g1=HG(*a_),HG(*b_); h0,h1=2.75+.35*math.sin(t*1.7)+.2*math.sin(t*4.1),2.75+.35*math.sin((t+1)*1.7)+.2*math.sin((t+1)*4.1); f=lambda v,y:(v[0]-o[0],y,v[1]-o[1]); 
        for e_ in range(13):
            if (e_*7+t*3)%11==0: continue
            t0,t1=(e_-.15)/13,(e_+.95)/13; hh=h0+(h1-h0)*e_/13+.5*math.sin(t*2.9+e_*2.3)*math.sin(e_*1.1+t); o_=.03*math.sin(e_*2.1+t); c0,c1=a_+(b_-a_)*t0,a_+(b_-a_)*t1; n__=np.array([-(b_-a_)[1],(b_-a_)[0]])/l*o_; ln=.07*math.sin(t*1.3+e_*1.7); m.two(('thatch','weed','thatch','burlap','thatch','timber_grey')[(e_+t*5)%6],f(c0+n__,g0-.2),f(c1+n__,g0-.2),f(c1+n__+(b_-a_)*ln,g0+hh*.93),f(c0+n__+(b_-a_)*(ln+.04),g0+hh))
        if t%3==0: m.box('timber_tar',f(a_,g0+1.2),(.07,1.7,.07)); m.beam('timber',f(a_,g0+1.9),f(b_*1.,g1+1.9),.03)
        for yy in(.8,1.9): m.beam('timber_grey',f(a_,g0+yy,),f(b_,g1+yy),.035)
        u+=l; t+=1
    m.col+= [dict(x=round((p[0]+q[0])/2-o[0],2),z=round((p[1]+q[1])/2-o[1],2),a=round(math.atan2(q[0]-p[0],q[1]-p[1]),3),w=.12,l=round(float(np.hypot(*(q-p)))/2,2),h=round(HG(*p)+2.6,2),b=0) for p,q in zip(Q,Q[1:])]; put('kuchi_kaki_'+nm,m,o[0],0.,o[1])
for nm,a_,b_ in(('a',66,128),('b',136,162),('c',173,205)): fence(nm,[tuple(C.at(s_,-5.6)[0]) for s_ in np.arange(a_,b_,4)])
# ---- 外の野：段々の田と三日月の淵で、死んだ後も続いている仕事の跡
def hut(nm,cx,cz,a,w,l,h,rg,wm='timber_grey',rm='thatch',up=.4):
    m=M(); g=min(HG(cx+i*w,cz+j*l) for i in(-1,1) for j in(-1,1)); y=HG(cx,cz)-g+up; [m.box('timber_tar',(i*w,(y+h)/2-.5,j*l),(.09,(y+h)/2+.5,.09)) for i in(-1,0,1) for j in(-1,1)]; m.box('timber',(0,y,0),(w,.07,l)); m.two(wm,(-w,y,-l),(w,y,-l),(w,y+h,-l),(-w,y+h,-l)); m.two(wm,(-w,y,-l),(-w,y+h,-l),(-w,y+h,l),(-w,y,l)); m.two(wm,(w,y,-l),(w,y+h,-l),(w,y+h,l),(w,y,l)); m.two(wm,(-w,y,l),(-w*.25,y,l),(-w*.25,y+h,l),(-w,y+h,l))
    for sd in(-1,1): e=1.28; p=[(sd*w*e,y+h-.45,-l*1.2),(0,y+h+rg,-l*1.2),(0,y+h+rg,l*1.2),(sd*w*e,y+h-.45,l*1.2)]; m.two(rm,*p); m.two('timber_tar',*[(q[0],q[1]-.16,q[2]) for q in p])
    [m.two(wm,(-w,y+h,s_*l),(w,y+h,s_*l),(0,y+h+rg,s_*l)) for s_ in(-1,1)]; m.col.append(dict(x=0,z=-l,a=0,w=w,l=.12,h=y+h,b=-1)); m.plat.append(dict(x=0,z=0,a=0,w=w,l=l,y0=round(y,2),y1=round(y,2))); put('kuchi_no_'+nm,m,cx,g,cz,a)
hut('mizuban',-1549,871,.5,1.7,1.4,2.1,1.3); hut('tagoya',-1486,922,-.35,1.5,2.1,1.9,1.5,'timber_grey'); hut('oshidori',-1606,1056,1.9,1.4,1.4,1.8,1.6,'thatch'); hut('nogoya',-1655,1170,2.6,1.9,2.4,1.9,1.2,'timber_tar','slate')
# 葦架：刈った葦を掛ける長い棚。筋の口に一つずつ、向きは風に直角。九つ掛かり、十の所が空く
def hasa(nm,p,q,full=.9):
    p,q=np.array(p,float),np.array(q,float); L0=np.hypot(*(q-p)); n_=int(L0/1.5); m=M(); f=lambda t,y,o=0.:((q-p)[0]*t+o*(q-p)[1]/L0,HG(*(p+(q-p)*t))-HG(*p)+y,(q-p)[1]*t-o*(q-p)[0]/L0)
    for k in range(n_+1): t=k/n_; m.beam('timber_grey',f(t,-.3,-.55),f(t,2.35,.06),.05); m.beam('timber_grey',f(t,-.3,.55),f(t,2.35,-.06),.05)
    for k in range(n_):
        m.beam('timber_grey',f(k/n_,2.1),f((k+1)/n_,2.1),.05); m.beam('timber_grey',f(k/n_,1.3,.2),f((k+1)/n_,1.3,.2),.04)
        if (k%10)/10<full: [m.two('thatch',f((k+.1)/n_,2.25),f((k+.9)/n_,2.25),f((k+.95)/n_,.55+.2*math.sin(k*3),o_),f((k+.05)/n_,.5+.2*math.cos(k*2),o_)) for o_ in(-.42,.42)]
    put('kuchi_no_hasa_'+nm,m,p[0],HG(*p),p[1])
hasa('a',(-1503,1093),(-1505,1078)); hasa('b',(-1522,924),(-1508,930)); hasa('c',(-1470,926),(-1454,920)); hasa('d',(-1588,1092),(-1574,1098),.4); hasa('e',(-1352,1050),(-1338,1044)); hasa('f',(-1378,920),(-1364,912),.6); hasa('g',(-1663,1100),(-1655,1086))
# 掛樋：東の沢の水を、街道の上をまたいで西の野へ。途中の一つが外れて、そこだけ土が黒く草が濃い
def toi(nm,G,cut=()):
    Q=np.array(G,float)
    for i,(p,q) in enumerate(zip(Q,Q[1:])):
        L0=np.hypot(*(q-p)[:2]); m=M(); an=math.atan2(q[0]-p[0],q[1]-p[1]); d=(q-p); u=np.array([d[0],d[2],d[1]]); n2=np.array([d[1],0,-d[0]])/L0
        if i not in cut: m.beam('timber_grey',(0,-.12,0),tuple(u+[0,-.12,0]),.30,.05); [m.beam('timber_grey',tuple(n2*s_*.3),tuple(u+n2*s_*.3),.04,.18) for s_ in(-1,1)]
        else: m.beam('timber_grey',(0,-.1,0),(u[0]*.7,HG(p[0]+d[0]*.7,p[1]+d[1]*.7)-p[2],u[2]*.7),.3,.05)
        g=HG(p[0],p[1])-p[2]; [m.beam('timber_tar',(n2[0]*s_*(.35+.12*-g),g-.4,n2[2]*s_*(.35+.12*-g)),(n2[0]*s_*.34,.1,n2[2]*s_*.34),.08) for s_ in(-1,1)]; m.beam('timber_tar',tuple(n2*-.6+[0,-.25,0]),tuple(n2*.6+[0,-.25,0]),.06); put(f'kuchi_no_toi_{nm}_{i}',m,p[0],p[2],p[1])
def lift(P_,y0,y1): c=np.r_[0,np.cumsum([math.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(P_,P_[1:])])]; return [(a,b,max(y0+(y1-y0)*t/c[-1],HG(a,b)+.5)) for (a,b),t in zip(P_,c)]
toi('a',lift([(-1552,925),(-1558,933),(-1565,941),(-1572,949),(-1579,957),(-1586,965),(-1592,974),(-1597,983),(-1600,992)],9.2,5.6),(6,))
# 小径の板橋
for nm,q in(('a',SMX:=(-1542,947)),('b',(-1465,928)),('c',(-1640,1024))): 
    a_=dict(a=1.35,b=1.2,c=1.4)[nm]; dx,dz=math.sin(a_)*2.4,math.cos(a_)*2.4; y=max(HG(q[0]-dx,q[1]-dz),HG(q[0]+dx,q[1]+dz))+.08; deck('kuchi_no_itabashi_'+nm,(q[0]-dx,q[1]-dz),(q[0]+dx,q[1]+dz),y,y,1.3,0)
# 田の頭の分け石：六枚の板。五枚は上がり、一枚を、水番の姉が押さえている
m=M(); a_=.35; [m.box('stone',(math.sin(a_+1.57)*k*.9,.35,math.cos(a_+1.57)*k*.9),(.14,.75,.45),a_) for k in range(-3,4)]; [m.box('timber',(math.sin(a_+1.57)*(k+.5)*.9,.95 if k!=1 else .2,math.cos(a_+1.57)*(k+.5)*.9),(.32,.4,.05),a_+1.57) for k in range(-3,3)]; put('kuchi_no_wakeishi',m,-1555,HG(-1555,880),880)
# 土手の東の端：乗り上げた葦舟と、継ぎ目の杭
m=M(); [m.tube('thatch',[(s_*.45*math.cos(t*.5),.35+.5*abs(t/2.6)**3,t,.34-.05*abs(t)) for t in np.linspace(-2.6,2.6,7)],6) for s_ in(-1,1)]; m.tube('thatch',[(0,.12+.5*abs(t/2.6)**3,t,.36-.06*abs(t)) for t in np.linspace(-2.6,2.6,7)],6); m.beam('timber',(.2,.6,-1.),(1.9,.1,1.6),.04); put('kuchi_no_fune',m,-1259,HG(-1259,1186.5),1186.5,.9)
for k in range(5): m=M(); x_=-1300+k*2.; m.box('timber_tar',(0,1.1+.3*(k%2),0),(.15,1.7,.15),rz=.06*math.sin(k*2)); m.beam('thatch',(0,1.9,0),(2.,1.7,0),.05); put(f'kuchi_no_kui_{k}',m,x_,HG(x_,1188.),1188.)
# 墓の棚：家ごとに一つの灯石が十二、離れて十三番目。奥の壁ぎわに舟の形の墓石と、担ぎ上げたままの棺
for k in range(13):
    m=M(); x_=-1474.2+k*1.72 if k<12 else -1452.2; z_=1010.6+.35*math.sin(k*2.1) if k<12 else 1003.2; h_=.75+.12*(k*7%4); m.box('stone',(0,h_/2,0),(.24,h_/2,.24),k*.5,rz=.05*math.sin(k*3)); m.box('stone',(0,h_+.45,0),(.36,.07,.36),k*.5); [m.box('stone',(.2*a_,h_+.2,.2*c_),(.05,.2,.05)) for a_ in(-1,1) for c_ in(-1,1)]; put(f'kuchi_haka_hi_{k}',m,x_,11.5,z_); N_LIGHT.append((x_,z_,11.5+h_+.25))
for r_ in range(2):
    m=M()
    for k in range(9): x_=k*2.45+(.9 if r_ else 0)+.4*math.sin(k*3+r_); h_=.9+.5*((k*5+r_*3)%4)/3; m.box('stone',(x_,h_/2,r_*2.6+.4*math.sin(k*1.7)),(.42,h_/2,.13),.2*math.sin(k*2.3),rx=.09*math.sin(k*1.9),rz=.07*math.sin(k*2.9)); m.box('v_cut' if 0 else 'stone',(x_,.06,r_*2.6+1.0),(.5,.08,.75),.1*math.sin(k))
    put(f'kuchi_haka_ishi_{r_}',m,-1474.5,11.5,1000.4)
m=M(); [m.box('timber_grey',(k*1.9,.45+.02*k,.2*k),(.42,.3,1.0),1.4+.2*k) for k in range(3)]; m.box('linen',(0,.8,0),(.5,.03,.8),1.4); put('kuchi_haka_kan',m,-1457.8,11.5,1008.2)
# 刈った筋に立つ束。九つ立ち、十の所は地面に丸い跡だけ
for nm,(cx,cz),a_ in(('a',(-1507,1096),.1),('b',(-1514,1104),.15),('c',(-1350,1026),.6)):
    m=M(); g0=HG(cx,cz)
    for k in range(9): px,pz=(k%5)*2.3,(k//5)*2.6; X_,Z_=px*math.cos(a_)+pz*math.sin(a_),-px*math.sin(a_)+pz*math.cos(a_); g=HG(cx-X_,cz+Z_)-g0; n_=7; [m.two('thatch',(-X_+.62*math.cos(t*2*math.pi/n_),g-.1,Z_+.62*math.sin(t*2*math.pi/n_)),(-X_+.62*math.cos((t+1)*2*math.pi/n_),g-.1,Z_+.62*math.sin((t+1)*2*math.pi/n_)),(-X_+.16*math.cos((t+1)*2*math.pi/n_),g+1.65,Z_+.16*math.sin((t+1)*2*math.pi/n_)),(-X_+.16*math.cos(t*2*math.pi/n_),g+1.65,Z_+.16*math.sin(t*2*math.pi/n_))) for t in range(n_)]; m.two('thatch',(-X_-.5,g+2.2,Z_),(-X_+.5,g+2.2,Z_),(-X_,g+1.5,Z_))
    put('kuchi_no_taba_'+nm,m,cx,g0,cz)
# ---- 塔の棚と頂の物（目印の箱。中身は towers.py の言葉）。形で「何かある」と下から分かる
from towers import T as TT,TREE as TB
CL=json.load(open('climb.json')); 
def find(nm,f,x_,y_,z_,a,big=1.):
    m=M(); b=lambda mt,c,h,**k:m.box(mt,tuple(np.array(c)*big),tuple(np.array(h)*big),**k); bm=lambda mt,p,q,w:m.beam(mt,tuple(np.array(p)*big),tuple(np.array(q)*big),w*big)
    if f=='kan': b('timber_tar',(0,.35,0),(.32,.3,.95)); b('timber',(0,.68,0),(.36,.05,1.),a=.12); bm('iron',(.0,.7,.9),(0,2.6,1.2),.03); b('iron',(.5,.25,.9),(.09,.2,.09)); N_LIGHT.append((x_,z_,y_+.6))
    if f=='su': [bm('timber_grey',(.75*math.cos(t),.1+.1*(t%2),.75*math.sin(t)),(.75*math.cos(t+1.1),.3+.1*math.sin(t*3),.75*math.sin(t+1.1)),.06) for t in range(14)]; b('bone',(.1,.25,.1),(.12,.1,.09))
    if f=='mise': b('timber_grey',(0,1.7,-.3),(1.1,.05,.8),rx=.18); [bm('timber_tar',(s_*1.,0,.4),(s_*1.,1.65,.4),.06) for s_ in(-1,1)]; b('linen',(-.2,.12,0),(.75,.08,.35)); b('stone',(.8,.2,.3),(.2,.2,.2))
    if f=='hako': b('timber',(0,.3,0),(.5,.3,.33)); b('timber_tar',(0,.62,-.1),(.53,.05,.36),rx=.35); [b('iron',(s_*.3,.31,0),(.03,.32,.35)) for s_ in(-1,1)]
    if f=='kago': [bm('timber_grey',(.5*math.cos(t),0,.5*math.sin(t)),(.62*math.cos(t),.8,.62*math.sin(t)),.04) for t in np.arange(0,6.2,.8)]; bm('thatch',(0,.8,0),(.2,4.5,-.4),.03); b('timber',(0,.05,0),(.45,.04,.45))
    if f=='hone': [bm('bone',(.5*math.sin(k*1.3),0,.5*math.cos(k*1.3)),(.25*math.sin(k*1.3+1),.8+.15*(k%3),.25*math.cos(k*1.3+1)),.05) for k in range(9)]
    if f=='fune': b('timber_tar',(0,.3,0),(.12,.12,2.4)); [m.two('timber',tuple(np.array((s_*.1,.2,-2.2))*big),tuple(np.array((s_*.1,.2,2.2))*big),tuple(np.array((s_*.75,.8,1.6))*big),tuple(np.array((s_*.75,.8,-1.6))*big)) for s_ in(-1,1)]; bm('thatch',(0,.8,2),(.3,3.6,2.4),.04)
    if f=='kane': [bm('timber_tar',(s_*1.1,0,0),(s_*.75,3.6,0),.12) for s_ in(-1,1)]; bm('timber_tar',(-1.1,3.5,0),(1.1,3.5,0),.13); [b('iron',(0,2.9-.35*k,0),(.28+.13*k,.18,.28+.13*k)) for k in range(4)]
    if f=='hata': bm('timber_tar',(0,0,0),(.3,6.5,.2),.1); [m.two('linen',tuple(np.array((.25+k*.55,6.2-.12*k,.2+.1*math.sin(k)))*big),tuple(np.array((.8+k*.55,6.1-.12*k,.2+.1*math.sin(k+1)))*big),tuple(np.array((.8+k*.55,5.1-.2*k,.2+.1*math.sin(k+1)))*big),tuple(np.array((.25+k*.55,5.2-.2*k,.2+.1*math.sin(k)))*big)) for k in range(4)]; b('stone',(0,.25,0),(.5,.4,.5))
    if f=='ki': m.tube('bark',[(0,-.3,0,.42),(.3,1.8,.1,.34),(1.1,3.6,.3,.25),(2.4,4.9,.6,.14)],6); [m.box('weed',(2.0+1.1*math.cos(k*1.9),4.9+.35*(k%3),.5+1.1*math.sin(k*1.9)),(1.,.13,.7),k*.8,rx=.1) for k in range(6)]
    if f=='ishi': b('stone',(0,.4,0),(.55,.4,.5)); b('stone',(0,1.3,-.42),(.5,.9,.12)); b('stone',(1.6,.6,.5),(.2,.9,.2),a=.3)
    if f=='hi': [bm('iron',(.4*math.cos(t),0,.4*math.sin(t)),(.5*math.cos(t),1.3,.5*math.sin(t)),.04) for t in np.arange(0,6.2,1.05)]; b('timber_tar',(0,1.1,0),(.35,.2,.35)); N_LIGHT.append((x_,z_,y_+1.6))
    if m.P: put(nm,m,x_,y_,z_,a)
for i,(nm,o) in enumerate(CL.items()):
    w=TT[nm]
    for j,(l,(f,_)) in enumerate(zip(o['legs'],w[0])): find(f'kuchi_to_{i:02d}_{j}',f,l['leave'][0]*.5+l['arrive'][0]*.5 if 0 else l['arrive'][0],l['y'],l['arrive'][1],i*1.3+j)
    t=o['top']; find(f'kuchi_to_{i:02d}_t',w[1][0],t[0],HG(t[0],t[2]),t[2],i*.9,1.35)
    if o.get('gamble',{}).get('at'): g_=o['gamble']; find(f'kuchi_to_{i:02d}_k','hako',g_['at'][0],g_['y'],g_['at'][1],i)
# 大樹の休む棚：洞・割れ目・大枝
g=HG(TREE['x'],TREE['z'])
for k,((y_,_),a_) in enumerate(zip(TB['ledges'],(2.2,5.4,1.5))):
    m=M(); bx,bz=1.6*math.sin(y_/19),1.1*math.sin(y_/14+1); r_=(4.0,3.0,1.6)[k]; [m.box('bark',(bx+math.sin(a_+d)*(r_+.7),y_-.25+.05*j,bz+math.cos(a_+d)*(r_+.7)),(.8,.28,1.1),a_+d,rz=.05*j) for j,d in enumerate(np.linspace(-.7,.7,5))]; [m.beam('bark',(bx+math.sin(a_+d)*r_*.8,y_-3.,bz+math.cos(a_+d)*r_*.8),(bx+math.sin(a_+d)*(r_+1.),y_-.4,bz+math.cos(a_+d)*(r_+1.)),.3) for d in(-.5,.1,.6)]; m.plat.append(dict(x=round(bx+math.sin(a_)*(r_+.7),2),z=round(bz+math.cos(a_)*(r_+.7),2),a=a_,w=2.6,l=1.1,y0=y_,y1=y_)); 
    if k==0: [m.beam('thatch',(bx+math.sin(a_+d)*(r_+1.1),y_-.5,bz+math.cos(a_+d)*(r_+1.1)),(bx+math.sin(a_+d)*(r_+1.1),y_-2.2-.9*math.sin(d*9)**2,bz+math.cos(a_+d)*(r_+1.1)),.05) for d in np.linspace(-.8,.8,11)]
    put(f'kuchi_taiju_tana_{k}',m,TREE['x'],g,TREE['z'])
# ---- 舟（空の舟が、同じ順で並ぶ）
STUCK=[('boulder_c',-1395.6,1127.0,8.6,.7,.85),('boulder_a',-1399.,1118.6,7.2,2.1,.7),('boulder_d',-1415.6,1143.2,9.4,1.,.8)]   # 割れ目に落ちて挟まった石。頭の上に二つ、曲がりに一つ
BOATS=[(P(24,-1.6),.0),(P(43,1.2),.1),(P(66,-1.5),-.05),(P(90,1.4),.08),(P(71,4.4),.0),(P(36.5,4.3),.05),((-1474,1181),.8),((-1463,1190),1.9),(P(107,8),1.4),((-1509,1104),.3),((-1418,1003),.6)]
def main(W):
    b=b''; J=json.load(open(W+'/game/assets/kit.json')); K_=json.load(open(W+'/design/kit.json')); J={k:v for k,v in J.items() if not k.startswith('kuchi_')}; K_['modules']={k:v for k,v in K_['modules'].items() if not k.startswith('kuchi_')}
    for k,m in MODS.items(): d_,e,bb=m.pack(len(b)); b+=d_; J[k]=e; K_['modules'][k]=dict(size=bb,origin='',material=e['mat'],tris=e['i']//3,col=m.col,plat=m.plat,built=True,file='kit/kuchi.bin',bbox=bb)
    open(W+'/game/assets/kit/kuchi.bin','wb').write(b); json.dump(J,open(W+'/game/assets/kit.json','w')); json.dump(K_,open(W+'/design/kit.json','w'),ensure_ascii=False)
    F=W+'/design/regions/ashi.json'; R=json.load(open(F)); s=next(q for q in R['sites'] if q['id']=='ashi_kuchi'); y0=HG(s['x'],s['z'])
    s['build']=[dict(m=k,x=round(x-s['x'],3),z=round(z-s['z'],3),y=round(y-y0,3),a=round(a,4),**({'tide':t} if t else {})) for k,x,y,z,a,t in PUT]+[dict(m=k,x=round(a-s['x'],2),z=round(b_-s['z'],2),y=round(y-y0,2),a=t,s=c) for k,a,b_,y,t,c in STUCK]+[dict(m='boat',x=round(p[0]-s['x'],2),z=round(p[1]-s['z'],2),a=round(math.atan2(*K.at(50,0)[1])+a,2)) for p,a in BOATS]
    B=lambda s_,o,y,r=9,c=[1,.52,.2]:dict(x=round(P(s_,o)[0]-s['x'],2),z=round(P(s_,o)[1]-s['z'],2),y=y,c=c,r=r); Lg=[(q[0],q[1],q[2]+1.0) for q in[(-1476,1006,11.5),(-1470,1002,11.5),(-1463,1001.5,11.5),(-1456,1002.5,11.5),(-1450,1004,11.5),(-1441,1003,14.9),(-1434.3,1000.2,18.2),(-1431.2,995.4,20.7),(-1435.5,994,25.5)]]
    s['lights']=[B(91.5,2.6,2.2),B(98,-8.2,2.4),B(57,-4.5,2.6),B(20,-9,2.6),B(28,11.7,1.8),B(70,11.7,1.8),B(44,11.7,1.8)]+[dict(x=round(a-s['x'],2),z=round(b_-s['z'],2),y=round(y-HG(a,b_),2),c=[1,.52,.2],r=8) for a,b_,y in Lg]+[dict(x=round(a-s['x'],2),z=round(b_-s['z'],2),y=1.9,c=[1,.52,.2],r=9) for a,b_ in((-1322,1184),(-1524,1099),(-1549,871.5),(-1606,1057),(-1360,1062))]+[dict(x=round(a-s['x'],2),z=round(b_-s['z'],2),y=round(y-HG(a,b_),2),c=[1,.52,.2],r=10) for a,b_,y in N_LIGHT]
    from hito import HITO,MURE; YY=lambda a,c,y:round((HG(a,c) if y is None else y)-y0,2); s['foes']=[dict(k=h['k'],x=round(h['at'][0]-s['x'],2),z=round(h['at'][1]-s['z'],2),y=YY(*h['at'],h['y']),a=1.2,role=h['who'],who=dict(id='ashi_'+h['id'],see=h['see'],who=h['who'],name='〔仮〕')) for h in HITO]+[dict(k=k,x=round(a-s['x'],2),z=round(c-s['z'],2),y=YY(a,c,y),a=round(a*.7%6.28,2),role=t) for k,a,c,y,t in MURE]
    json.dump(R,open(F,'w'),ensure_ascii=False); print(len(MODS),'部品',sum(len(v) for m in MODS.values() for v in m.P.values()),'三角',len(b)//1024,'KB')
if __name__=='__main__': main(sys.argv[1])
