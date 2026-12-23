"""段5：底揚げの村の箱。家・船・足場・巻き上げ・灯を単純な形で、kit と同じ書式に書き出す。
 python boxes.py <写し>   写しの kit・sake.json・fine・land を書き替える（本物には触らない）。 raster() は眺めの計算用に、箱の頂の高さを返す"""
import numpy as np, math, json, os, sys, shutil
import land as L
R0='/home/user/project_CLEF/choso'; rnd=np.random.default_rng(77); HT=lambda x,z:float(L.HT(x,z)[0])
class M:
    def __init__(s,n,o): s.n=n; s.o=np.array(o,float); s.P={}; s.col=[]; s.plat=[]
    def tri(s,m,a,b,c):
        a,b,c=[np.array(q,float) for q in(a,b,c)]; nn=np.cross(b-a,c-a); l=np.linalg.norm(nn)
        if l>1e-9: s.P.setdefault(m,[]).append((a,b,c,nn/l))
    def quad(s,m,a,b,c,d,two=0):
        s.tri(m,a,b,c); s.tri(m,a,c,d)
        if two: s.tri(m,a,c,b); s.tri(m,a,d,c)
    def ob(s,m,c,ax,h):   # 中心・三つの軸・半分の大きさ
        c=np.array(c,float); V=[c+ax[0]*x*h[0]+ax[1]*y*h[1]+ax[2]*z*h[2] for x in(-1,1) for y in(-1,1) for z in(-1,1)]
        for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): s.quad(m,*[V[i] for i in f])
    def box(s,m,c,h,a=0.,rx=0.,rz=0.):
        ca,sa=math.cos(a),math.sin(a); Rx=np.array([[1,0,0],[0,math.cos(rx),-math.sin(rx)],[0,math.sin(rx),math.cos(rx)]]); Rz=np.array([[math.cos(rz),-math.sin(rz),0],[math.sin(rz),math.cos(rz),0],[0,0,1]]); q=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]])@Rx@Rz; s.ob(m,c,(q[:,0],q[:,1],q[:,2]),h)
    def beam(s,m,p,q,w=.12,t=None):
        p,q=np.array(p,float),np.array(q,float); d=q-p; l=np.linalg.norm(d); d/=max(l,1e-6); u=np.array([0,1,0.]) if abs(d[1])<.95 else np.array([1.,0,0]); r=np.cross(u,d); r/=np.linalg.norm(r); s.ob(m,(p+q)/2,(r,np.cross(d,r),d),(w,t or w,l/2))
    def wall(s,x,z,hw,hl,y0,y1,a=0.): s.col.append(dict(x=x,z=z,a=a,w=hw,l=hl,h=y1,b=y0))
    def floor(s,x,z,hw,hl,y0,y1=None,a=0.): s.plat.append(dict(x=x,z=z,a=a,w=hw,l=hl,y0=y0,y1=y0 if y1 is None else y1))
    def pack(s,o):
        P=[];N_=[];I=[];g=[]
        for m,T in s.P.items():
            a=len(I)
            for A_,B_,C_,nn in T: k=len(P); P+=[A_-s.o,B_-s.o,C_-s.o]; N_+=[np.r_[nn,1.]]*3; I+=[k,k+1,k+2]
            g.append([m,a,len(I)-a])
        P=np.array(P,'f4'); assert len(P)<65535,(s.n,len(P)); N_=np.round(np.array(N_)*127).astype('i1'); b=P.tobytes()+N_.tobytes()+np.array(I,'u2').tobytes(); b+=b'\0'*((-len(b))%4); lo,hi=P.min(0),P.max(0)
        c=[{**q,'x':round(q['x']-s.o[0],2),'z':round(q['z']-s.o[2],2),'a':round(q['a'],4),'h':round(q['h']-s.o[1],2),'b':round(q['b']-s.o[1],2),'w':round(q['w'],2),'l':round(q['l'],2)} for q in s.col]; p=[{**q,'x':round(q['x']-s.o[0],2),'z':round(q['z']-s.o[2],2),'a':round(q['a'],4),'y0':round(q['y0']-s.o[1],2),'y1':round(q['y1']-s.o[1],2),'w':round(q['w'],2),'l':round(q['l'],2)} for q in s.plat]
        return b,dict(f='kit/soko.bin',mat=g[0][0],v=len(P),i=len(I),o=o,r=round(float(np.linalg.norm(P,axis=1).max()),2),g=g),[round(float(v),2) for v in 2*np.maximum(abs(lo),abs(hi))],c,p
MODS=[]; LIGHTS=[]; AKARI=[]; LIFE=[]; ROOF=[]   # ROOF: 眺めの計算用 (x,z,a,hw,hl,top)
def mod(n,x,y,z): m=M('soko_'+n,(x,y,z)); MODS.append(m); return m
WOOD=['timber_grey','timber','timber_tar']
def house(m,x,z,a,w,d,y0,h,roof='gable',wm='timber_grey',rm='slate',base=None,door=0.,win=2,ruin=False,ridge=None,axis='z',jut=0.,op=False,chim=False):
    """x z=中心、a=向き（戸は局所 +z の面）、w 間口、d 奥行き、h 軒の高さ。中へ入れる（床と四方の壁）"""
    c,s=math.cos(a),math.sin(a); W=lambda u,y,v:np.array([x+u*c+v*s,y0+y,z-u*s+v*c]); hw,hd=w/2,d/2; b0=(base if base is not None else y0-1.6); T=.14; dw=.62
    def wl(u0,v0,u1,v1,lo,hi,mt=wm,solid=True):
        p,q=W(u0,0,v0),W(u1,0,v1); l=math.hypot(q[0]-p[0],q[2]-p[2])/2; an=math.atan2(q[0]-p[0],q[2]-p[2]); m.box(mt,((p[0]+q[0])/2,(lo+hi)/2,(p[2]+q[2])/2),(T,(hi-lo)/2,l+T),an); solid and m.wall((p[0]+q[0])/2,(p[2]+q[2])/2,T,l,lo,hi,an)
    top=y0+h; stone='masonry'
    if b0<y0-.3: [wl(*q,b0,y0+.35,stone) for q in((-hw,-hd,hw,-hd),(hw,-hd,hw,hd),(hw,hd,-hw,hd),(-hw,hd,-hw,-hd))] if base is None else None
    hh=lambda k:top-(h*.45 if ruin and k%2 else 0)
    wl(-hw,-hd,hw,-hd,y0,hh(0)); wl(hw,-hd,hw,hd,y0,hh(1)); wl(-hw,hd,-hw,-hd,y0,hh(2))
    if not op:
        if door-dw>-hw+.2: wl(-hw,hd,door-dw,hd,y0,hh(3))
        if door+dw<hw-.2: wl(door+dw,hd,hw,hd,y0,hh(3))
        wl(door-dw,hd,door+dw,hd,y0+2.15,hh(3),wm,False); [m.box('timber_tar',W(door+q*(dw+.08),1.1,hd+.05),(.09,1.15,.13),a) for q in(-1,1)]; m.box('timber_tar',W(door,2.25,hd+.05),(dw+.2,.1,.14),a); m.box('timber_tar',W(door+dw*1.0,1.05,hd-dw+.05),(.05,1.05,dw),a)
    else: [m.beam('timber_tar',W(q*(hw-.15),0,hd-.1),W(q*(hw-.15),h,hd-.1),.13) for q in(-1,1)]
    m.box('timber',W(0,-.06,0),(hw,.08,hd),a); m.floor(x,z,hw-.1,hd-.1,y0+.02,a=a)
    for k in range(1,int(h/2.7)): m.box('timber_tar',W(0,k*2.7,0),(hw+.05,.1,hd+.05),a)   # 階の境の梁
    for k in range(int(h//2.6)):
        for q in range(win):
            u=(q+.5)/win*w-hw
            for v,sg in((hd,1),(-hd,-1)):
                if k==0 and sg==1 and abs(u-door)<1.1: continue
                m.box('blackcut',W(u,1.45+k*2.7,v+sg*.15),(.33,.42,.03),a); m.box('timber_tar',W(u+.48,1.45+k*2.7,v+sg*.2),(.17,.44,.04),a+.3*sg)
    [m.beam('timber_tar',W(u,0 if base is None else -.2,v),W(u,h if not ruin else h*.6,v),.13) for u in(-hw,hw) for v in(-hd,hd)]
    O=.45; rg=ridge or (.42*(w if axis=='z' else d)+.5); y1=h; th=.14
    def slab(P): n0=[q+np.array([0,th,0]) for q in P]; m.quad(rm,*n0,1); m.quad('timber_tar',*P,1); [m.quad(rm,P[k],P[(k+1)%4],n0[(k+1)%4],n0[k],1) for k in range(4)]
    if ruin: [m.beam('timber_tar',W(-hw,h*.75,-hd+.4+k*(d-.8)/4),W(0,h+rg*.7,-hd+.4+k*(d-.8)/4),.09) for k in range(5) if k!=2]; [m.beam('timber_tar',W(hw,h*.6,-hd+.4+k*(d-.8)/4),W(0,h+rg*.7,-hd+.4+k*(d-.8)/4),.09) for k in(0,1,4)]
    elif roof=='gable':
        if axis=='z':
            sl=rg/hw; [slab([W(sg*(hw+O),y1-O*sl,-hd-O),W(sg*(hw+O),y1-O*sl,hd+O),W(0,y1+rg,hd+O),W(0,y1+rg,-hd-O)]) for sg in(-1,1)]; [m.tri(wm,W(-hw,y1,v),W(hw,y1,v),W(0,y1+rg,v)) or m.tri(wm,W(hw,y1,v),W(-hw,y1,v),W(0,y1+rg,v)) for v in(-hd,hd)]
        else:
            sl=rg/hd; [slab([W(-hw-O,y1-O*sl,sg*(hd+O)),W(hw+O,y1-O*sl,sg*(hd+O)),W(hw+O,y1+rg,0),W(-hw-O,y1+rg,0)]) for sg in(-1,1)]; [m.tri(wm,W(u,y1,-hd),W(u,y1,hd),W(u,y1+rg,0)) or m.tri(wm,W(u,y1,hd),W(u,y1,-hd),W(u,y1+rg,0)) for u in(-hw,hw)]
    elif roof=='shed':   # 背（-z）が高い
        rg=ridge or .3*d; slab([W(-hw-O,y1+rg,-hd-O),W(hw+O,y1+rg,-hd-O),W(hw+O,y1-O*rg/d,hd+O),W(-hw-O,y1-O*rg/d,hd+O)]); [m.tri(wm,W(u,y1,-hd),W(u,y1,hd),W(u,y1+rg,-hd)) or m.tri(wm,W(u,y1,hd),W(u,y1,-hd),W(u,y1+rg,-hd)) for u in(-hw,hw)]; m.quad(wm,W(-hw,y1,-hd),W(hw,y1,-hd),W(hw,y1+rg,-hd),W(-hw,y1+rg,-hd),1)
    elif roof=='hip':
        i_=max(0,hd-hw) if axis=='z' else 0; j_=max(0,hw-hd) if axis!='z' else 0; sl=rg/min(hw,hd); e=y1-O*sl; A=[W(-hw-O,e,-hd-O),W(hw+O,e,-hd-O),W(hw+O,e,hd+O),W(-hw-O,e,hd+O)]; B=[W(-j_,y1+rg,-i_),W(j_,y1+rg,-i_),W(j_,y1+rg,i_),W(-j_,y1+rg,i_)]; [slab([A[k],A[(k+1)%4],B[(k+1)%4],B[k]]) for k in range(4)]
    if chim: m.box('masonry',W(hw*.55,h/2+rg*.8,-hd*.4),(.42,h/2+rg*.8+.6,.42),a); LIFE.append(dict(k='smoke',p=W(hw*.55,h+rg*1.6+1.2,-hd*.4)))
    ROOF.append((x,z,a,hw+.3,hd+.3,top+(rg*.6 if not ruin else 0)))
def rail(m,p,q,h=1.05,wm='timber_grey',n=None,solid=True):
    l=math.dist(p,q); n=n or max(1,int(l/2)); p,q=np.array(p,float),np.array(q,float)
    for k in range(n+1): r=p+(q-p)*k/n; m.beam(wm,r-np.array([0,.2,0]),r+np.array([0,h,0]),.06)
    m.beam(wm,p+np.array([0,h,0]),q+np.array([0,h,0]),.05); m.beam(wm,p+np.array([0,h*.5,0]),q+np.array([0,h*.5,0]),.035)
    if solid: c=(p+q)/2; m.wall(c[0],c[2],.06,math.hypot(q[0]-p[0],q[2]-p[2])/2,min(p[1],q[1])-.3,max(p[1],q[1])+h,math.atan2(q[0]-p[0],q[2]-p[2]))
def sail(m,p,q,h,sag=.5,mt='linen',n=6,tear=0.,k=3,dr=(0,-1)):
    """p→q の綱から垂れる帆布。h 下へ、dr へふくらむ"""
    p,q=np.array(p,float),np.array(q,float); g=lambda u,v:p+(q-p)*u+np.array([dr[0]*sag*math.sin(math.pi*v)*(.6+.4*math.sin(u*9)),-h*v*(1-.05*math.sin(u*7)),dr[1]*sag*math.sin(math.pi*v)*(.6+.4*math.sin(u*9))])
    for i in range(n):
        for j in range(k):
            if tear and j==k-1 and math.sin(i*12.9+p[0]*3+h)*.5+.5<tear: continue
            kz=math.sin(i*5.3+j*9.1+p[0]*1.7+p[1])*.5+.5; mm=mt if kz>.16 else ('burlap' if mt!='burlap' else 'linen') if kz>.03 else 'dyed'
            m.quad(mm,g(i/n,j/k),g((i+1)/n,j/k),g((i+1)/n,(j+1)/k),g(i/n,(j+1)/k),1)
    for i in range(0,n+1,2): [m.beam('thatch',g(i/n,j/k),g(i/n,(j+1)/k),.022) for j in range(k) if not tear or j<k-1]
    m.beam('thatch',p,q,.035)
def rope(m,p,q,sag=.8,n=10,w=.04,mt='thatch'):
    p,q=np.array(p,float),np.array(q,float); f=lambda t:p+(q-p)*t-np.array([0,sag*4*t*(1-t),0]); [m.beam(mt,f(i/n),f((i+1)/n),w) for i in range(n)]
def stairs(m,P,w,mt='timber',step=.2,rails=(1,1),under=True,solid=True):
    """木の折れ段。P=(x,z,y) の列"""
    for a,b in zip(P,P[1:]):
        l=math.hypot(b[0]-a[0],b[1]-a[1]); dy=b[2]-a[2]; n=max(1,int(round(max(abs(dy)/step,l/.6)))); an=math.atan2(b[0]-a[0],b[1]-a[1]); c,s=math.cos(an),math.sin(an)
        for k in range(n): f=(k+.5)/n; m.box(mt,(a[0]+(b[0]-a[0])*f,a[2]+dy*(k+(1 if dy>0 else 0))/n-.05,a[1]+(b[1]-a[1])*f),(w/2,.045,l/n/2+.03),an)
        for sg in(-1,1):
            off=np.array([c*sg*w/2,0,-s*sg*w/2]); p,q=np.array([a[0],a[2],a[1]])+off,np.array([b[0],b[2],b[1]])+off; under and m.beam('timber_tar',p-np.array([0,.18,0]),q-np.array([0,.18,0]),.06,.16)
            if rails[(sg+1)//2]: rail(m,p,q,1.0,'timber_grey',max(1,int(l/1.6)),False); m.wall((p[0]+q[0])/2,(p[2]+q[2])/2,.05,l/2-.3,min(a[2],b[2])-.2,max(a[2],b[2])+1.0,an) if solid else None
        m.floor((a[0]+b[0])/2,(a[1]+b[1])/2,w/2,l/2+.25,a[2]-dy/l*.25 if l>.1 else a[2],b[2]+dy/l*.25 if l>.1 else b[2],an)
def along(P,ds):
    P=np.array(P,float); l=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]; s=np.arange(0,l[-1],ds); return np.c_[[np.interp(s,l,P[:,k]) for k in range(P.shape[1])]].T,l[-1]
# ================= 1 足場の街：岩棚の家は、外へ張り出して柱が受ける。路地は岩と家の間
NAMES={}
def ledge(key,P,seed,spec):
    r=np.random.default_rng(seed); Q=np.array(P,float); l=np.r_[0,np.cumsum(np.hypot(*np.diff(Q[:,:2],axis=0).T))]; at=lambda s:np.array([np.interp(s,l,Q[:,k]) for k in range(3)]); wd=dict(一=5.4,二=4.8,三=4.2)[key[0]]; m=mod(key,*[at(l[-1]/2)[i] for i in(0,2,1)]); s=.6; k=0
    RES=[(T[0]-T[1]-1.7,T[0]+T[1]+1.7) for T in L.TOWER.values() if T[8]==key]+[(T[0]-T[2]*T[1]-1.9,T[0]-T[2]*T[1]+1.2) for T in L.TOWER.values() if T[9]==key]; xat=lambda s:float(at(s)[0])
    for w,h,roof,mt,rm,gap,kind in spec*2:
        while s<l[-1] and any(xat(s+w+.2)>a_ and xat(max(s-.2,0))<b_ for a_,b_ in RES): s+=.4
        if s+w>l[-1]-.3: break
        c=at(s+w/2); t=at(min(s+w,l[-1]))-at(s); an=math.atan2(-t[1],t[0]); nx,nz=(math.sin(an),math.cos(an)); 
        if nz>0: nx,nz=-nx,-nz
        dep=4.3 if key[0]!='三' else 3.8; off=wd/2-1.9+dep/2-.3+(.7 if kind==2 else 0); x,z=c[0]+nx*off,c[1]+nz*off; y=c[2]; a=math.atan2(-nx,-nz)   # 戸は岩の側
        if kind==9:   # 開いた作業床：綱打ち・籠
            m.box('timber',(x,y-.08,z),(w/2,.1,dep/2),a); m.floor(x,z,w/2,dep/2,y+.02,a=a); e=lambda u,v:np.array([x+math.cos(a)*u+math.sin(a)*v,y,z-math.sin(a)*u+math.cos(a)*v]); rail(m,e(-w/2,-dep/2),e(w/2,-dep/2)); [m.beam('timber_tar',e(u,v),e(u,v)+np.array([0,3.2,0]),.1) for u in(-w/2,w/2) for v in(-dep/2,dep/2)]; sail(m,e(-w/2,-dep/2)+np.array([0,3.2,0]),e(w/2,-dep/2)+np.array([0,3.2,0]),2.2,.35,['burlap','linen'][k%2],5,.35)
        else: house(m,x,z,a,w-.25,dep,y,h,roof,mt,rm,base=y-.25,door=(w*.22 if k%2 else -w*.2),win=2 if w>6 else 1,axis='x' if roof=='gable' and k%3 else 'z',chim=kind==1)
        # 張り出しを受ける柱と、斜めの突っ張り
        for u in(-w/2+.3,0,w/2-.3):
            for v in(-dep/2+.2,):
                px,pz=x+math.cos(a)*u+math.sin(a)*v,z-math.sin(a)*u+math.cos(a)*v; g=HT(px,pz); yb=max(g-.4,y-15.); m.beam('timber_tar',(px,yb,pz),(px,y,pz),.14); q=(px-nx*3.2,y-4.2,pz-nz*3.2); m.beam('timber_tar',(px,y-.2,pz),q,.1); [m.beam('timber_tar',(px,yy,pz),(px-nx*2.6,yy,pz-nz*2.6),.08) for yy in np.arange(y-4.5,yb+1,-4.2)]
        if gap>.4:   # 隙間は帆布でふさぐ（所々、破れ）
            g0,g1=at(s+w),at(min(s+w+gap,l[-1])); o=wd/2-.1; a0,a1=np.array([g0[0]+nx*o,g0[2],g0[1]+nz*o]),np.array([g1[0]+nx*o,g1[2],g1[1]+nz*o]); rail(m,a0,a1); sail(m,a0+np.array([0,2.7,0]),a1+np.array([0,2.7,0]),1.9 if k%3 else 1.2,.2,'linen',2,.3)
        s+=w+gap; k+=1
    # 端の手すり
    e=at(l[-1]); return m
S1=[(7.2,3.0,'gable','timber_grey','slate',.8,1),(5.4,5.6,'shed','timber','timber_grey',.3,0),(8.4,2.8,'gable','timber_tar','slate',1.6,0),(6.2,3.2,'gable','timber','thatch',.4,1),(9.,5.8,'hip','timber_grey','slate',2.2,2),(5.6,2.7,'shed','timber_tar','timber_grey',.4,0),(7.4,3,'gable','timber_grey','slate',.6,0)]
S1e=[(8.,3.1,'gable','timber','slate',.5,0),(5.2,2.8,'shed','timber_grey','timber_grey',2.4,0),(9.4,0,'','','',.6,9),(6.6,5.4,'gable','timber_grey','slate',.4,1),(7.2,2.8,'gable','timber_tar','thatch',1.4,0),(6.,3,'shed','timber','timber_grey',.5,0),(8,0,'','','',.6,9)]
S2_=[(8.6,0,'','','',.6,9),(6.4,2.9,'gable','timber_grey','slate',.4,0),(5.,5.2,'shed','timber_tar','timber_grey',.9,1),(8.2,3.,'gable','timber','slate',.4,2),(6.6,2.7,'gable','timber_grey','thatch',1.2,0),(7,2.8,'shed','timber','slate',.4,0)]
S2e=[(6.2,2.9,'gable','timber_tar','slate',.5,0),(7.8,5.3,'hip','timber_grey','slate',1.8,2),(5.4,2.8,'shed','timber','timber_grey',.4,1),(9,0,'','','',.6,9),(6.4,2.8,'gable','timber_grey','slate',.6,0)]
S3=[(6.,2.7,'shed','timber_grey','timber_grey',.5,1),(7.6,2.9,'gable','timber','slate',1.,0),(5.4,2.7,'gable','timber_tar','slate',.4,0),(6.4,0,'','','',.5,9),(5,2.6,'shed','timber','slate',.4,0)]
ledge('一の岩棚',L.LED['一の岩棚'],1,S1); ledge('一の岩棚東',L.LED['一の岩棚東'],2,S1e); ledge('二の岩棚',L.LED['二の岩棚'],3,S2_); ledge('二の岩棚東',L.LED['二の岩棚東'],4,S2e); ledge('三の岩棚',L.LED['三の岩棚'],5,S3); ledge('三の岩棚東',L.LED['三の岩棚東'],6,S3[:3])
def flight(m,a,b,w,trim,rails):
    """一つの段。rails=(北,南)。踊り場から trim m は手すりを置かない"""
    l=abs(b[0]-a[0]); dy=b[2]-a[2]; n=max(1,int(round(dy/.2))); sx=1 if b[0]>a[0] else -1; z=a[1]
    for k in range(n): m.box('timber',(a[0]+sx*l*(k+.5)/n,a[2]+dy*(k+1)/n-.05,z),(l/n/2+.03,.045,w/2))
    for sg in(-1,1): m.beam('timber_tar',(a[0],a[2]-.18,z+sg*w/2),(b[0],b[2]-.18,z+sg*w/2),.06,.16)
    m.floor((a[0]+b[0])/2,z,w/2,l/2+.05,a[2],b[2],math.pi/2*sx)
    for sg,on in zip((-1,1),rails):
        if not on: continue
        n_=4
        for k in range(n_):
            u0=trim+(l-2*trim)*k/n_; u1=trim+(l-2*trim)*(k+1)/n_; p=np.array([a[0]+sx*u0,a[2]+dy*u0/l,z+sg*(w/2+.05)]); q=np.array([a[0]+sx*u1,a[2]+dy*u1/l,z+sg*(w/2+.05)]); rail(m,p,q,1.0,'timber_grey',1,False); m.wall((p[0]+q[0])/2,p[2],(u1-u0)/2,.05,min(p[1],q[1])-.1,max(p[1],q[1])+1.0)
for n,T in L.TOWER.items():
    xc,w,sg,za,zb,y0,y1,zu,lo,up=T; P=L.SCAF[n]; N=L.NF; m=mod(n,xc,(y0+y1)/2,za); W_=1.7
    for i in range(N):
        a,b_=P[2*i],P[2*i+1]; flight(m,a,b_,W_,1.15,(1,i%2))
        if i<3 or True:   # 踊り場：二つの列をつなぐ
            x=b_[0]+(1 if b_[0]>xc else -1)*.95; y=b_[2]; z0,z1=(zb-.95,za+.95) if i<N-1 else (zb-.95,zu+.6); m.box('timber',(x,y-.06,(z0+z1)/2),(1.15,.07,(z1-z0)/2)); m.floor(x,(z0+z1)/2,1.15,(z1-z0)/2,y+.01); e=x+(1 if b_[0]>xc else -1)*1.12
            rail(m,(e,y,z0),(e,y,z1 if i<N-1 else za+.8)); rail(m,(x-1.1,y,z0),(x+1.1,y,z0))
    X0_,X1_=xc-w-2.1,xc+w+2.1; zf=zb-1.25
    for i in range(5):
        x=X0_+(X1_-X0_)*i/4; g=max(HT(x,zf)-.4,y0-9); m.beam('timber_tar',(x,g,zf),(x,y1+(2.4 if up!='縁' else .4),zf),.14); (i in(0,4)) and m.beam('timber_tar',(x,y0-.3,za+1.0),(x,y1+(2.4 if up!='縁' else -.2),za+1.0),.12)
    for k in range(1,5): y=y0+(y1-y0)*k/4; [m.beam('timber_tar',(X0_,y-.25,z),(X1_,y-.25,z),.09) for z in(zf,)]; [m.beam('timber_tar',(x,y-.25,zf),(x,y-.25,za+1.),.09) for x in(X0_,X1_)]
    for i in range(3):   # 外を覆う古い帆。段ごとに長さが違い、所々抜けている
        y=y0+(y1-y0)*(i+1)/3+(1.6 if up!='縁' or i<2 else -.4); mt=['linen','burlap','linen','dyed'][(i+len(n)+int(X0_))%4]; u0,u1=[(0,.72),(.2,1),(0,1)][(i+int(-X0_))%3]; sail(m,(X0_+(X1_-X0_)*u0,y,zf-.12),(X0_+(X1_-X0_)*u1,y,zf-.12),[4.2,3.4,4.8][(i+int(xc))%3],.45,mt,6,.3,3)
m=mod('sotomichi',-1051,74.2,-734.4); m.box('timber',(-1050,74.12,-734.5),(7.6,.08,.75)); m.floor(-1050,-734.5,7.6,.75,74.22); rail(m,(-1057.6,74.2,-735.2),(-1042.4,74.2,-735.2))
for k,P in L.SCAF.items():
    if '筋' in k: m=mod(k,P[0][0],P[0][2],P[0][1]); stairs(m,P,1.7)
# ================= 2 五つの段：石垣を背に、隣と壁を分ける
G=lambda n,x,z,y:mod(n,x,y,z)
yaw=lambda dx,dz:math.atan2(dx,dz)
m=G('kashira',-1041,-798.5,8.8)   # 頭の家：一の段と二の段をまたぐ
house(m,-1041.5,-800.2,0.06,15,9.,8.8,10.2,'gable','masonry','slate',door=-4.6,win=4,axis='x',ridge=4.6,chim=True); house(m,-1030.6,-798.6,.06,6.,7,8.8,14.,'hip','masonry','slate',door=0,win=2,ridge=3.6); [m.beam('timber_tar',(-1048+i*2.4,13.2,-804.9),(-1048+i*2.4,16.4,-805.9),.09) for i in range(6)]; m.box('timber',(-1042,16.3,-805.6),(7,.09,.9),.06); rail(m,(-1049,16.4,-806.3),(-1035,16.4,-807.2),solid=False)
m=G('ichi',-1017,-789,13.4); house(m,-1019,-792.6,.05,7,5.4,13.4,3.1,'gable','stone','slate',door=1,win=2,axis='x'); house(m,-1011.6,-791.6,-.1,5.6,5,13.4,5.4,'shed','timber_grey','timber_grey',door=-1,win=1,chim=True)
m=G('ni_nishi',-1066,-801,8.8); house(m,-1068.8,-798.2,math.pi+.1,6.4,4.6,8.8,3,'gable','stone','thatch',door=.8,win=1,axis='x',chim=True); house(m,-1061.6,-805.8,.05,6.6,5.2,8.8,3.,'gable','timber_grey','slate',door=-1.5,win=2,axis='x')
m=G('ni_higashi',-995,-799,7.6); house(m,-993,-801.4,-.12,8.5,5.4,7.6,5.6,'gable','timber','slate',door=-2.4,win=3,axis='x'); house(m,-1007.4,-803.6,.2,5.,4.6,7.6,2.8,'shed','stone','slate',door=.6,win=1)
m=G('kodomo',-1067,-824,-1.4)   # 子ども宿と湯：三の段と四の段をまたぐ
house(m,-1067.5,-822.6,math.pi+.03,13.5,8.4,-1.4,10.6,'gable','timber_grey','slate',door=3.4,win=4,axis='x',ridge=4.4,chim=True); house(m,-1057.4,-823.,math.pi,5.4,6.6,-1.4,8.,'shed','masonry','slate',door=0,win=1,ridge=2)
m=G('san',-1040,-814,3.8); house(m,-1057.6,-818.6+0,.0,5.2,3.8,3.8,2.8,'shed','timber_tar','timber_grey',door=.8,win=1); house(m,-1037.6,-819.9,-.06,8.8,4.6,3.8,5.8,'gable','timber','slate',door=-2.6,win=3,axis='x'); house(m,-1029.6,-821.8,-.32,5.6,4.4,3.8,3.,'gable','stone','slate',door=.6,win=1,chim=True); house(m,-1040.6,-812.6,math.pi-.04,7.,2.6,3.8,2.7,'shed','timber_grey','slate',door=1,win=2); house(m,-1064.,-810.2,math.pi+.12,5.2,3.4,3.8,3,'shed','stone','timber_grey',door=.4,win=1)
m=G('san_higashi',-1000,-809,3.8); house(m,-1015.8,-811.2,.62,4.6,3.2,3.8,2.7,'shed','timber_grey','timber_grey',door=0,win=1)
m=G('yon',-1035,-829,-1.4); house(m,-1036,-831.2,.12,7.4,4,-1.4,3,'gable','timber_tar','slate',door=1.6,win=2,axis='x'); house(m,-1027.8,-830.4,.45,5.4,4,-1.4,2.8,'gable','stone','thatch',door=0,win=1,ruin=True)
m=G('go',-1068,-838,-6.4); house(m,-1080.4,-839.4,.05,8,5.2,-6.4,3,'gable','timber_grey','timber_grey',door=2,win=2,axis='x',op=True); house(m,-1059.6,-843,-.05,8.6,4.6,-6.4,5.4,'gable','timber','slate',door=-2.8,win=3,axis='x',chim=True)
# 石垣（段の縁）：一枚ずつ高さの違う石積み
for i,(n_,yy,P) in enumerate(L.TPOLY):
    m=mod(f'ishigaki_{i}',P[len(P)//2][0],yy,P[len(P)//2][1]); Q,_=along([p for p in P]+[P[0]],1.5)
    for k,(a_,b_) in enumerate(zip(Q,np.roll(Q,-1,0))):
        c=(a_+b_)/2; t=b_-a_; l_=math.hypot(*t); 
        if l_>3 or l_<.2: continue
        nx,nz=t[1]/l_,-t[0]/l_; s1=HT(c[0]+nx*1.6,c[1]+nz*1.6); s2=HT(c[0]-nx*1.6,c[1]-nz*1.6); lo,ox=(s1,1) if s1<s2 else (s2,-1)
        if yy-lo<1.6 or L.TM[min(L.h.shape[0]-1,int((c[1]-L.Z0)*2)),min(L.h.shape[1]-1,int((c[0]-L.X0)*2))]<0: continue
        hh=(yy-lo)/2+.35+.12*math.sin(k*2.1); m.box('masonry',(c[0]+nx*ox*.25,yy-hh+.42+.14*math.sin(k*1.7),c[1]+nz*ox*.25),(.42,hh,l_/2+.06),math.atan2(t[0],t[1])); m.wall(c[0],c[1],.3,l_/2,yy-1,yy+.42,math.atan2(t[0],t[1])) if k%5 and yy-lo>2.2 and not any(math.hypot(c[0]-q[0],c[1]-q[1])<2.2 for S_ in L.STAIR.values() for q in along(S_,1.)[0]) and math.hypot(c[0]+1048,c[1]+822)>8 and math.hypot(c[0]+1008,c[1]+817)>3 else None
# 石段の踏み石
for k,P in L.STAIR.items():
    Q,l_=along(P,.42); m=mod('dan_'+k,Q[len(Q)//2][0],Q[len(Q)//2][2],Q[len(Q)//2][1]); w=L.WD.get(k,1.8)/2
    for a_,b_ in zip(Q,Q[1:]): t=b_-a_; m.box('stone',((a_[0]+b_[0])/2+.04*math.sin(a_[0]*9),max(a_[2],b_[2])-.12,(a_[1]+b_[1])/2),(w+.1*math.sin(a_[1]*7),.17,.25),math.atan2(t[0],t[1]))
# ================= 3 宙の船：斜路の途中で止まった、いちばん大きな船
SL_=84.; su,sw=L.su_; SP=lambda u,v,y:np.array([L.SA_[0]+su*u-sw*v,y,L.SA_[1]+sw*u+su*v]); YK=lambda u:float(L.YK(u))
def hb(u):   # 半分の幅
    t=u/SL_; return 9.9*min(1,(.62+.38*math.sin(min(1,t/.34)*math.pi/2)) if t<.34 else 1 if t<.62 else max(.03,1-((t-.62)/.38)**2.1))
RAILH=lambda u:np.interp(u,[-3,0,16,18,54,56,76,84,88],[25,24.5,22.5,17,16.2,20.5,22.5,25,26.5])
def sec(u,t):   # t 0 竜骨 → 1 舷。外へふくらみ、上で少し内へ
    b=hb(u); y=YK(u)+(0 if u<70 else ((u-70)/14)**2*8)+(RAILH(u)-(0 if u<70 else ((u-70)/14)**2*8))*t; f=(1-(1-min(1,t/.5))**2.4)*(1-.16*max(0,(t-.55)/.45)**1.5); f=max(f,.06); return b*f,y
US=np.arange(0,SL_+.1,2.); TS=np.linspace(0,1,15); m1=mod('fune_minami',*SP(42,0,4)); m2=mod('fune_kita',*SP(42,0,4)); m3=mod('fune_naka',*SP(42,0,2)); m4=mod('fune_kanpan',*SP(42,0,12)); du=lambda u:(sec(u,.55)[1])
def hole(side,i,j):
    u=US[i]; t=(TS[j]+TS[j+1])/2; y=sec(u+1,t)[1]
    if side>0 and 51<=u<55 and 3.4<y<6.6: return True            # 三の段からの渡り口
    if side<0 and u<4 and y<YK(u)+4.2: return True               # 船尾の抜け穴
    if side<0 and 38<=u<44 and YK(u)+1<y<YK(u)+5: return True    # 揚げ坂から荷を入れる口
    r=math.sin(i*7.3+j*3.1+side*2)*.5+.5; r2=math.sin(i*1.7+j*.9+side)*.5+.5; return (r<.10 and j>2) or (side>0 and 26<=u<36 and 6<=j<=10 and r2<.8) or (side<0 and 58<=u<70 and 4<=j<=9 and r2<.75)
for side,mm in((1,m1),(-1,m2)):
    for i in range(len(US)-1):
        for j in range(len(TS)-1):
            if hole(side,i,j): continue
            q=[]
            for u,t,o_ in((US[i],TS[j],.13),(US[i+1],TS[j],.13),(US[i+1],TS[j+1],0),(US[i],TS[j+1],0)): b,y=sec(u,t); q.append(SP(u,(b+o_)*side,y))   # 鎧張り：板の下の縁が、下の板へかぶさる
            e=np.array([0,.05*math.sin(j*2.),0]); mt='timber_tar' if j<5 else ['timber_grey','timber','timber_grey'][(i*3+j)%3] if (i+j*5)%11==0 else 'timber_grey'; mm.quad(mt,*q,1); b0_,y0_=sec(US[i],TS[j]); b1_,y1_=sec(US[i+1],TS[j]); mm.quad('timber_tar',q[0],q[1],SP(US[i+1],(b1_-.02)*side,y1_),SP(US[i],(b0_-.02)*side,y0_),1)
            if (i*5+j*3)%7==0: mm.beam('timber_tar',(q[0]*.97+q[1]*.03),(q[3]*.97+q[2]*.03),.05,.09)   # 板の継ぎ目の当て木
        for k_ in(5,9,13):
            q=[SP(u,(sec(u,TS[k_])[0]+.12)*side,sec(u,TS[k_])[1]) for u in(US[i],US[i+1])]; mm.beam('timber_tar',q[0],q[1],.14,.2)
    for u in np.arange(1,SL_-2,2.6):   # 肋
        q=[SP(u,(sec(u,t)[0]-.25)*side,sec(u,t)[1]) for t in TS[::2]]; [mm.beam('timber_tar',a,b,.13,.17) for a,b in zip(q,q[1:])]
    for u in np.arange(4,74,7.):   # 支え柱
        b,y=sec(u,.42); a=SP(u,b*side,y); p=SP(u,(b+4.2)*side,0); p[1]=HT(p[0],p[2])-.3
        if p[1]<a[1]-1: mm.beam('timber',a,p,.2); mm.box('timber_tar',a,(.5,.25,.5),0)
    # 当たり：舷側
    for u in np.arange(2,SL_-4,4.):
        b,_=sec(u,.5); c=SP(u,b*side,0); lo=YK(u)+1.5
        if side>0 and 50<u<56: continue
        if side<0 and (u<5 or 37<u<45): lo=YK(u)+5
        mm.wall(c[0],c[2],.25,2.05,lo,YK(u)+RAILH(u),math.atan2(su,sw)); q=SP(u,b*.35*side,0); mm.wall(q[0],q[2],.3,2.05,YK(u)-1,YK(u)+3,math.atan2(su,sw)) if not(side<0 and (u<5 or 37<u<45)) else None
ay=math.atan2(su,sw)
[m3.beam('timber_tar',SP(u,0,YK(u)-.1),SP(u+2,0,YK(u+2)-.1),.4,.5) for u in np.arange(0,70,2.)]; q=[SP(u,0,sec(u,0)[1]) for u in np.arange(70,SL_+1,2)]+[SP(86,0,YK(84)+25)]; [m3.beam('timber_tar',a,b,.35) for a,b in zip(q,q[1:])]
for u in np.arange(-1,82,3.4): c=SP(u,0,float(L.RAMP(u))+.35); m3.box('timber',c,(.35,.3,7.5),ay+math.pi/2-math.pi/2) if 0 else m3.beam('timber',SP(u,-7.5,float(L.RAMP(u))+.35),SP(u,7.5,float(L.RAMP(u))+.35),.3)
# 中の床（傾いた一枚）：渡り口→船尾。五つの選り場に低い仕切り
def deck(mm,u0,u1,dy,holes,mt='timber',thick=.09,wid=.96,plat=True):
    for u in np.arange(u0,u1,1.4):
        for v0 in range(-9,9,3):
            if any(a<=u+.7<=b and c<=v0+1.5<=d for a,b,c,d in holes): continue
            if math.sin(u*3.7+v0*2.1)*.5+.5<.05: continue
            y=YK(u)+dy; t=(dy)/RAILH(u); b=sec(u,min(.99,t))[0]*wid; a_,b_=max(v0,-b),min(v0+3,b)
            if b_-a_<.3: continue
            mm.quad(mt,SP(u,a_,y),SP(u+1.36,a_,YK(u+1.36)+dy),SP(u+1.36,b_,YK(u+1.36)+dy),SP(u,b_,y),1)
        if int(u/1.4)%2==0: b=sec(u,min(.99,dy/RAILH(u)))[0]*.97; mm.beam('timber_tar',SP(u,-b,YK(u)+dy-.25),SP(u,b,YK(u)+dy-.25),.14)
    if plat:
        for u in np.arange(u0,u1,6.):
            for v0 in range(-9,9,3):
                if any(a<u+6 and b>u and c<=v0+1.5<=d for a,b,c,d in holes): continue
                e=min(u+6,u1); b=sec((u+e)/2,min(.99,dy/RAILH(u)))[0]
                if abs(v0+1.5)>b: continue
                c=SP((u+e)/2,v0+1.5,0); mm.floor(c[0],c[2],1.54,(e-u)/2+.08,YK(u)+dy+.02,YK(e)+dy+.02,ay)
deck(m3,10,72,7.,[(10,16,-1.6,1.6),(38,46,-3.1,3.1)])
for u in(24,31.5,48,60): [m3.box('timber_grey',SP(u,v,YK(u)+7.6),(.08,.6,1.5),ay+math.pi/2) for v in(-6.7,6.7)]; [m3.wall(*SP(u,v,0)[[0,2]],.1,1.5,YK(u)+6.8,YK(u)+8.2,ay+math.pi/2) for v in(-6.7,6.7)]
[m3.beam('timber_tar',SP(u,v,YK(u)+.4),SP(u,v,YK(u)+13.4),.2) for u in(20,28,36,47,56,64) for v in(-3.4,3.4)]
stairs(m3,[(*SP(16.3,0,0)[[0,2]],YK(16.3)+7),(*SP(15.5,0,0)[[0,2]],YK(15.5)+7),(*SP(9.5,0,0)[[0,2]],YK(9.5)+3.2),(*SP(4.6,0,0)[[0,2]],YK(4.6)+1.1)],1.8); deck(m3,2,9,1.1,[]); m3.floor(*SP(3.6,-.4,0)[[0,2]],1.7,2.2,YK(1.4)+1.13,YK(5.8)+1.13,ay); m3.box('timber',SP(3.6,-.4,YK(3.6)+1.05),(1.7,.05,2.2),ay); stairs(m3,[(*SP(3.2,-1,0)[[0,2]],YK(3)+1.1),(*SP(2.4,-7.2,0)[[0,2]],HT(*SP(2.4,-7.2,0)[[0,2]])+.05)],1.8,rails=(0,0))
deck(m4,17,55,13.4,[(38,47,-4.6,4.6)],'timber_grey',plat=False); deck(m4,0,17,18.6,[],'timber_grey',plat=False); deck(m4,55,79,16.8,[(60,64,-1.6,1.6)],'timber_grey',plat=False)
for u,dy0,dy1 in((17,13.4,18.6),(55,13.4,16.8)): b=sec(u,.8)[0]*.95; m4.quad('timber_grey',SP(u,-b,YK(u)+dy0),SP(u,b,YK(u)+dy0),SP(u,b,YK(u)+dy1),SP(u,-b,YK(u)+dy1),1); [m4.box('blackcut',SP(u+(.1 if u<20 else -.1),v,YK(u)+dy0+1.4),(.45,1.0,.05),ay) for v in(-4,4)]
# 船尾の飾り窓
for j in range(len(TS)-1):
    (b0,y0),(b1,y1)=sec(0,TS[j]),sec(0,TS[j+1]); 
    if j>1: m4.quad('timber_grey',SP(-.6*TS[j]*3,-b0,y0),SP(-.6*TS[j]*3,b0,y0),SP(-.6*TS[j+1]*3,b1,y1),SP(-.6*TS[j+1]*3,-b1,y1),1)
for y,n in((11.5,4),(15.6,5),(19.8,5)):
    for k in range(n): v=(k-(n-1)/2)*2.5; m4.box('blackcut' if (k+n)%3 else 'wax',SP(-.6*y/24.5*3-.15,v,YK(0)+y),(.7,1.1,.1),ay); m4.box('timber_tar',SP(-.6*y/24.5*3-.25,v+1.25,YK(0)+y),(.12,1.5,.12),ay)
    b=sec(0,y/24.5)[0]+.3; m4.beam('timber_tar',SP(-.6*y/24.5*3-.3,-b,YK(0)+y-1.6),SP(-.6*y/24.5*3-.3,b,YK(0)+y-1.6),.22)
# 二叉の腕（二の巻き）と、折れた帆柱、柱へ回した綱
U0=59.; top=SP(U0+3,0,YK(U0)+38); [m4.beam('timber',SP(U0,v,YK(U0)+16.8),top,.3) for v in(-6,6)]; m4.beam('timber_tar',SP(U0+.6,-4.6,YK(U0)+22),SP(U0+.6,4.6,YK(U0)+22),.15); ST_=np.array([-1006.,31.5,-780.]); rope(m4,top,ST_,2.2,18,.07); kago=top+(ST_-top)*.55-np.array([0,2.2,0]); m4.beam('thatch',kago,kago-np.array([0,2.6,0]),.05); m4.box('timber_grey',kago-np.array([0,3.4,0]),(1.2,.8,.9),.3)
m4.beam('timber',SP(29,0,YK(29)+1),SP(30,0,YK(29)+24),.55); c_=SP(29.5,0,0); m4.col.append(dict(x=c_[0],z=c_[2],a=0,w=.55,l=.55,b=YK(29),h=YK(29)+24)); m4.beam('timber',SP(30,0,YK(29)+23.4),SP(20,-9,YK(20)+18.6),.4); PIL=(-966.5,None,-815.); [rope(m4,SP(80,v,YK(80)+20),(PIL[0]-3,17+k,PIL[2]-4+k*3),1.4,12,.16) for k,v in enumerate((-2.4,0,2.4))]
sail(m4,SP(20,-9.5,YK(20)+23),SP(29.5,-1,YK(29)+23.4),7,1.2,'linen',7,.45,4,(-.4,-.9)); 
for u in(6,34,52,68): LIGHTS.append((*SP(u,0,YK(u)+(9.2 if u>16 else 20.5)),11))
for u in np.arange(-1,86,3): b=sec(min(max(u,0),SL_),.8)[0]; c=SP(u,0,0); ROOF.append((c[0],c[2],ay,b,1.7,YK(min(max(u,0),84))+float(RAILH(u))))
# 渡り板
m=mod('watari',-1010,3.8,-822.5); stairs(m,[(-1008,-815.6,3.85),(-1011.6,-829.5,YK(53)+7.02)],2.2)
# ================= 4 大巻き
m=mod('oomaki',-1040,91,-722); wc=np.array([-1040.,97.6,-713.5]); 
for x in(-1.6,1.6):
    pts=[wc+np.array([x,5.4*math.sin(k*math.pi/8),5.4*math.cos(k*math.pi/8)]) for k in range(17)]; [m.beam('timber_tar',a,b,.14,.2) for a,b in zip(pts,pts[1:])]; [m.beam('timber',wc+np.array([x,0,0]),p,.1) for p in pts[:16:2]]
[m.box('timber_grey',wc+np.array([0,5.3*math.sin(k*math.pi/16),5.3*math.cos(k*math.pi/16)]),(1.6,.05,.42),0,-k*math.pi/16+math.pi/2) for k in range(32)]
[m.beam('timber',(x,90.5,-713.5+dz),(x,97.6,-713.5),.24) for x in(-1042.6,-1037.4) for dz in(-3,3)]; m.beam('timber_tar',(-1043.4,97.6,-713.5),(-1036.6,97.6,-713.5),.26)
tip=np.array([-1040.,104.,-744.]); [m.beam('timber',(x,90.6,-724.5),(-1040,104.4,-728),.26) for x in(-1044.4,-1035.6)]; m.beam('timber',(-1040,96,-719),tip,.32); m.beam('thatch',(-1040,108,-727.5),tip,.07); m.beam('timber',(-1040,103,-727.5),(-1040,108.4,-727.5),.18); rope(m,(-1040,108,-727.5),wc+np.array([0,5.2,0]),.4,8,.07)
m.beam('thatch',tip,(-1040,33,-744),.08); m.box('timber_grey',(-1040,31.8,-744),(1.7,1.1,1.5),.2); m.beam('thatch',(-1037.8,103,-742),(-1037.8,68,-742),.06); m.box('timber_tar',(-1037.8,66.6,-742),(.9,1.3,.9),0); LIFE.append(dict(k='drip',p=np.array([-1037.8,65,-742]))); LIGHTS.append((-1043.5,94,-722,10)); ROOF.append((-1040,-713.5,0,1.8,5.6,103))
m=mod('oomaki_shita',-1040,25,-758); house(m,-1049.6,-761.5,.2,7.4,5,HT(-1049.6,-761.5),3.2,'gable','timber_tar','slate',door=1.6,win=2,axis='x',op=True); [m.beam('timber',(x,HT(x,-752)-.3,-752),(x,31,-752),.2) for x in(-1043.4,-1036.6)]; m.beam('timber',(-1043.8,31,-752),(-1036.2,31,-752),.2); LIGHTS.append((-1043.6,29.6,-753,10))
# 索の上駅と荷場の納屋
m=mod('ueeki',-1006,22,-780); g=HT(-1006,-780); [m.beam('timber',(-1006+x,g-.4,-780+z),(-1006,32,-780),.24) for x in(-2.6,2.6) for z in(-2.2,2.2)]; m.beam('timber_tar',(-1009,31.4,-780),(-1003,31.4,-780),.2); house(m,-998.6,-777.6,-.3,8,5.6,HT(-998.6,-777.6),3.4,'gable','timber_grey','slate',door=2,win=2,axis='x',op=True); LIGHTS.append((-1007.4,g+3,-782,10))
m=mod('niba',-1094,22,-786); house(m,-1108,-796.4,2.9,11,6.4,HT(-1108,-796.4),4.2,'gable','timber_tar','slate',door=3,win=3,axis='x',op=True,base=HT(-1108,-796)-1); house(m,-1079.6,-797,3.2,9,6,HT(-1079.6,-797),5.6,'gable','masonry','slate',door=-2.6,win=3,axis='x',chim=True); house(m,-1086.8,-773.4,.1,6.6,4.8,HT(-1086.8,-773.4),3,'shed','timber_grey','slate',door=1,win=2); LIGHTS.append((-1078,24,-792.6,10))
# ================= 5 縁：灯の列・干し場・迎え灯
m=mod('akari_a',-1016,88,-716); m_=mod('akari_b',-965,76,-708); n_=0
for k in range(60):   # 縁の道の谷側に、端まで一列。葬るごとに、西の端から十二ずつ火が走る
    x=-1033.5+k*1.72; z=float(np.interp(x,[-1034,-1012,-984,-958,-934],[-723.4,-714.6,-709,-709.2,-703]))-.9; g=HT(x,z)
    mm=m if k<20 else m_; hh=2.3+.35*math.sin(k*2.3); mm.beam('timber_tar',(x,g-.5,z),(x+.12*math.sin(k*5),g+hh,z),.12); mm.box('iron',(x,g+hh+.05,z),(.52,.08,.52),k*.7); [mm.beam('iron',(x+.5*math.cos(q+k),g+hh,z+.5*math.sin(q+k)),(x+.72*math.cos(q+k),g+hh+.75,z+.72*math.sin(q+k)),.035) for q in (0,1.57,3.14,4.71)]
    if n_<60: AKARI.append((x,g+hh+.7,z,36)); 
    n_+=1
m=mod('hoshiba',-975,78,-692)
for i in range(6):
    x=-1000+i*11.5; z=-690+3*math.sin(i*2.); g=HT(x,z); w=4.4
    if g<55: continue
    [m.beam('timber_tar',(x+sx*w,g-.5,z+sz*1.6),(x+sx*w,g+6.4,z),.13) for sx in(-1,1) for sz in(-1,1)]; m.beam('timber_tar',(x-w-.5,g+6.3,z),(x+w+.5,g+6.3,z),.13); [m.beam(['timber','timber_grey'][k%2],(x-w+.5+k*.8,g-.1,z+(1.3 if k%2 else -1.3)),(x-w+.5+k*.8,g+7.2+.8*math.sin(k*3+i),z+(.12 if k%2 else -.12)),.17,.05) for k in range(11)]; ROOF.append((x,z,0,w,1.2,g+6.5))
MK=(-1127.,-724.6); g=HT(*MK); m=mod('mukaebi',MK[0],g,MK[1]); [m.beam('timber_tar',(MK[0]+x,g-.6,MK[1]+z),(MK[0],g+8,MK[1]),.15) for x in(-1.6,1.6) for z in(-1.4,1.4)]; m.box('iron',(MK[0],g+8.2,MK[1]),(.9,.25,.9),.4); [m.box('iron',(MK[0]+.85*math.cos(k),g+8.8,MK[1]+.85*math.sin(k)),(.05,.6,.05)) for k in np.arange(0,6.2,.78)]; LIGHTS.append((MK[0],g+9.2,MK[1],24)); LIFE+=[dict(k='fire',p=np.array([MK[0],g+8.5,MK[1]]),s=1.7),dict(k='smoke',p=np.array([MK[0],g+10.4,MK[1]]),s=2.6,h=46)]; BEACON=(MK[0],g+9,MK[1])
# ================= 6 棚と底：揚げ坂・台船・大船・鐘・札場・橋
m=mod('ageсaka'.replace('с','c'),-990.5,-16,-872); [m.beam('timber',(-995,float(np.interp(z,[-893,-872,-850],[-20,-15.6,-12.3]))+.08,z),(-986,float(np.interp(z,[-893,-872,-850],[-20,-15.6,-12.3]))+.08,z),.2) for z in np.arange(-892,-849,2.2)]
def barge(m,x,z,a,y,load):
    c,s=math.cos(a),math.sin(a); W=lambda u,v,h:np.array([x+u*c+v*s,y+h,z-u*s+v*c]); m.box('timber_tar',W(0,0,.55),(9,.6,3.1),a); m.box('timber_grey',W(0,0,1.2),(9.1,.07,3.2),a); m.floor(x,z,9,3.1,y+1.28,a=a); [m.box(['timber','timber_grey','iron'][k%3],W(-6+k*2.1,(-1)**k*.7,1.6+.2*(k%2)),(1.2,.35+.15*(k%3),.8),a+k*.3) for k in range(load)]
m=mod('daisen',-990,-16,-866); barge(m,-990.4,-868,math.pi/2,-14.6,6); m=mod('daisen_b',-988,-45,-958); [barge(m,a_,b_,-math.radians(t_),HT(a_,b_)-.1,4 if i%2 else 0) for i,(a_,b_,t_) in enumerate(L.CR[:3])]
m=mod('ofune',L.SX,-40,L.SZ); al=L.SA; WS=lambda u,v,y:np.array([L.SX+u*math.cos(al)-v*math.sin(al),y,L.SZ+u*math.sin(al)+v*math.cos(al)]); wb=lambda u:7.6*max(.05,1-(abs(u)/33)**2.6); K0=HT(L.SX,L.SZ)-1.2
[m.beam('timber_tar',WS(u,0,K0),WS(u+3,0,K0),.4,.5) for u in np.arange(-31,30,3.)]
for i,u in enumerate(np.arange(-30,31,2.)):
    H_=9.5-1.6*abs(math.sin(i*1.9))*(u<-4)+(2.5 if u>20 else 0)
    for sg in(-1,1):
        q=[WS(u,sg*wb(u)*(1-(1-min(1,t/.55))**2.2)*(1-.12*max(0,t-.6)),K0+H_*t) for t in np.linspace(0,1,7)]; q=q[:7 if u>-8 or (i*5+sg)%4 else 4]; [m.beam('timber_tar',a,b,.2,.24) for a,b in zip(q,q[1:])]
        if u>4 and u<30:
            for j in range(6): 
                if j>1 and (i*3+j*7+sg)%6==0: continue
                p=lambda uu,t:WS(uu,sg*(wb(uu)+.1)*(1-(1-min(1,t/.55))**2.2)*(1-.12*max(0,t-.6)),K0+H_*t); m.quad('timber_tar' if j<3 else 'timber_grey',p(u,j/6),p(u+2,j/6),p(u+2,(j+1)/6),p(u,(j+1)/6),1)
        elif -8<u<=4 and sg>0: [m.quad('timber_grey',*[WS(uu,sg*(wb(uu)+.1)*(1-(1-min(1,t/.55))**2.2),K0+H_*t) for uu,t in((u,j/6),(u+2,j/6),(u+2,(j+1)/6),(u,(j+1)/6))],1) for j in range(3 if u>-2 else 1)]
m.beam('timber_tar',WS(12,0,K0),WS(15,1.5,K0+21),.4); LIGHTS.append((*WS(20,0,K0+4),9))
m=mod('kane',-1172,4,-992); g=HT(-1175,-995); 
for x,z in((-1179,-998.4),(-1171,-998.4),(-1171,-991),(-1179,-991)): m.beam('timber',(x,g-.6,z),(x*.8+-1175*.2,g+9,z*.8+-994.7*.2),.3)
m.beam('timber_tar',(-1179,g+8.7,-994.7),(-1171,g+8.7,-994.7),.34); house(m,-1163.4,-984.6,-2.2,5.4,4.4,HT(-1163.4,-984.6),3,'gable','stone','slate',door=0,win=1,chim=True); [m.quad('slate',np.array([-1175,g+13.2,-994.7]),np.array([-1175+7*math.cos(k*math.pi/2+.785),g+9.2,-994.7+7*math.sin(k*math.pi/2+.785)]),np.array([-1175+7*math.cos(k*math.pi/2+2.356),g+9.2,-994.7+7*math.sin(k*math.pi/2+2.356)]),np.array([-1175,g+13.2,-994.7]),1) for k in range(4)]; m.box('bronze',(-1175,g+6.4,-994.7),(1.1,1.4,1.1),.4); LIGHTS.append((-1168.4,g+3,-990,10))
m=mod('fudaba',-1127,4,-908); house(m,-1122.4,-912.6,-1.1,6.6,4.8,HT(-1122.4,-912.6),3,'hip','timber_grey','slate',door=-1.4,win=2,base=HT(-1122.4,-912.6)-2.5); [m.beam('timber_tar',(-1128.6+x,3,-903.4),(-1128.6+x,6.2,-903.4),.1) for x in(-1.8,1.8)]; m.box('timber',(-1128.6,4.9,-903.4),(1.8,.9,.05)); LIGHTS.append((-1126.4,6.2,-906.4,11))
for nm,P,w in(('hashi_r6',[(-1127.8,-790.5,22.2),(-1131.5,-798.2,21.3),(-1136,-808,19.2)],4.6),('hashi_r8',[(-1110,-909.2,-3.6),(-1103,-906.5,-6.3),(-1096.5,-902.8,-8.6)],4.8),('hashi_dou',[(-1099,-923,-22.5),(-1095,-920.6,-22.45),(-1090,-917.4,-22.3)],1.7)): m=mod(nm,P[1][0],P[1][2],P[1][1]); stairs(m,P,w,'timber',.6)
m=mod('mizugoya',-1078,-11,-858); house(m,-1079.6,-853.6,.0,8.6,5,HT(-1079.6,-856),3,'gable','stone','slate',door=2,win=2,axis='x',chim=True); [m.beam('timber_tar',(-1072+i*4.5,HT(-1072,-859)-.3,-857.6),(-1072+i*4.5,HT(-1072,-859)+3.4,-857.6),.1) for i in range(2)]; sail(m,(-1072.4,-8.3,-857.6),(-1067,-8.3,-857.6),2.4,.3,'burlap',4,.2)
m=mod('barashi',-960,-12,-858); house(m,-962,-852.8,.02,12,5.6,HT(-962,-855),4,'shed','timber_tar','timber_grey',door=3,win=2,op=True); [m.beam('timber',(-976+x,-12.6,-862),(-976,-3,-862),.2) for x in(-2.4,2.4)]; m.beam('timber',(-976,-3.2,-862),(-981.6,-1.2,-862.4),.2); LIGHTS.append((-968,-9,-858.4,10))
m=mod('ido',-1123,3,-846); house(m,-1131.4,-839.4,-1.3,4.4,3.8,HT(-1131.4,-839.4),2.7,'shed','stone','slate',door=0,win=1)
m=mod('mihari',-1174,25,-762); house(m,-1176,-761,1.4,5.6,4.6,HT(-1176,-761),5.6,'gable','stone','slate',door=0,win=1,chim=True); m.beam('timber',(-1171.4,24,-765),(-1171.4,36,-765),.14)
for x,y,z,w in((-1058,3.8,-814.8,1),(-1032,3.8,-817.4,1),(-1046.5,13.4,-787.6,1),(-1059,8.8,-801.6,1),(-1072,-1.4,-827,1),(-1069,-6.4,-840.6,1),(-1006,3.8,-812,1),(-1082,-11.4,-861,1),(-1066,42.4,-744,1),(-1074.6,58.7,-736.6,1),(-1056,74.4,-731.4,1),(-1010,41.4,-731,1),(-1016,57.7,-726.4,1)): LIGHTS.append((x,y+2.1,z,7))
# 息つきの踊り場の手鐘。登って来る人が、次の踊り場を目で拾う
for i,(a_,b_,y_) in enumerate(L.LAND): m=mod(f'tegane_{i}',a_+1.7,y_,b_); g=HT(a_+1.7,b_+.6); m.beam('timber_tar',(a_+1.7,g-.4,b_+.6),(a_+1.7,g+2.3,b_+.6),.08); m.beam('timber_tar',(a_+1.7,g+2.2,b_+.6),(a_+.9,g+2.3,b_+.6),.06); m.box('bronze',(a_+1.0,g+1.85,b_+.6),(.17,.24,.17)); LIFE.append(dict(k='flag',p=np.array([a_+1.7,g+2.2,b_+.6]),w=.5,h=.3,c=[.30,.045,.035]))
# 休み棚：先に登った者の残した杭と、赤い布。下から見て、次に休める所が分かる
for i,(n_,x_,z_,y_) in enumerate(L.NICHES): m=mod(f'yasumi_{i}',x_,y_,z_); m.beam('timber_tar',(x_,y_-.3,z_),(x_+.12,y_+1.5,z_+.1),.07); m.box('burlap',(x_+.4,y_+.14,z_),(.3,.16,.22),i); LIFE.append(dict(k='flag',p=np.array([x_,y_+1.5,z_]),w=.55,h=.32,c=[.30,.045,.035]))
rope(MODS[-1],(-1036.5,86,-736.5),(-1036.5,51.5,-735.6),.2,8,.05)
# 生きている物：船と柱を回る鳥、煙、溝の水、縁の下を吹き上がる塵
C_=lambda u,v,y:np.array(SP(u,v,YK(u)+y)); A_=lambda x,y,z:np.array([x,y,z],float)
LIFE+=[dict(k='smoke',p=C_(66,2,18.5),s=1.5,h=26),dict(k='smoke',p=C_(20,-3,19.4),s=.9,h=14),dict(k='gull',p=C_(42,0,30),n=12,r=9,fly=1,R=46,up=16),dict(k='gull',p=A_(-930,47,-820),n=8,r=12),dict(k='gull',p=A_(-1097,41,-828),n=5,r=5),dict(k='crow',p=C_(74,0,23),n=5,r=4),dict(k='gull',p=A_(-985,-34,-962),n=7,r=14),dict(k='crow',p=A_(-1186,12,-868),n=5,r=9),dict(k='dust',p=A_(-1060,88,-733),box=[14,9,5]),dict(k='drip',p=C_(34,0,.8),h=1.2),dict(k='drip',p=C_(16,1,.8),h=1.)]
for n_,w_ in(('沢の水路',.5),('湧き水の溝',.5),('長屋の溝',.4),('船の下の溝',.4)): LIFE.append(dict(k='flow',pts=L.DITCH[n_],w=w_,deep=.08))
LIFE.append(dict(k='flow',pts=[q[:2] for q in L.GU[2:]],w=1.1,deep=.12)); [LIFE.append(dict(k='flow',pts=[q[:2] for q in P],w=.35,deep=.05)) for P in L.OUTLET]
def raster(G,OX,OZ,st=1.):
    """箱の頂の高さを格子に写す（眺めの計算用）"""
    T=G.copy()
    for x,z,a,hw,hl,top in ROOF:
        r=math.hypot(hw,hl)+1; i0,i1,j0,j1=int((z-r-OZ)/st),int((z+r-OZ)/st)+1,int((x-r-OX)/st),int((x+r-OX)/st)+1; Zz,Xx=np.meshgrid(OZ+st*np.arange(i0,i1),OX+st*np.arange(j0,j1),indexing='ij'); dx,dz=Xx-x,Zz-z; c,s=math.cos(a),math.sin(a); q=(np.abs(dx*c-dz*s)<=hw)&(np.abs(dx*s+dz*c)<=hl); T[i0:i1,j0:j1]=np.where(q,np.maximum(T[i0:i1,j0:j1],top),T[i0:i1,j0:j1])
    return T
def main(W):
    b=b''; J=json.load(open(W+'/game/assets/kit.json')); K=json.load(open(W+'/design/kit.json')); J={k:v for k,v in J.items() if not k.startswith('soko_')}; K['modules']={k:v for k,v in K['modules'].items() if not k.startswith('soko_')}; nt=0
    for m in MODS:
        if not m.P: continue
        d,e,bb,c,p=m.pack(len(b)); b+=d; J[m.n]=e; nt+=e['i']//3; K['modules'][m.n]=dict(size=[min(bb[0],7),bb[1],min(bb[2],7)] if any(q in m.n for q in('akari','dan_','ishigaki','岩棚','足場','筋')) else bb,origin='',material=e['mat'],tris=e['i']//3,col=c,plat=p,built=True,file='kit/soko.bin',bbox=bb)
    open(W+'/game/assets/kit/soko.bin','wb').write(b); json.dump(J,open(W+'/game/assets/kit.json','w')); json.dump(K,open(W+'/design/kit.json','w'),ensure_ascii=False)
    s=json.load(open(W+'/design/regions/sake.json')); V=[a for a in s['sites'] if a['id']=='sake_kudari'][0]; sy=HT(V['x'],V['z'])
    V['build']=[dict(m=m.n,x=round(m.o[0]-V['x'],3),z=round(m.o[2]-V['z'],3),y=round(m.o[1]-sy,3),a=0) for m in MODS if m.P]; V['ground']=[]
    fy=lambda x,z:HT(x,z); V['lights']=[dict(x=round(x-V['x'],2),z=round(z-V['z'],2),y=round(y-fy(x,z),2),c=[1,.55,.22],r=r) for x,y,z,r in LIGHTS]; V['life']=[]
    for q in LIFE:
        e={k_:v_ for k_,v_ in q.items() if k_ not in('p','pts')}
        if 'pts' in q: e.update(x=0,z=0,pts=[[round(p[0]-V['x'],2),round(p[1]-V['z'],2)] for p in q['pts']])
        else: x,y,z=[float(v) for v in q['p']]; e.update(x=round(x-V['x'],2),z=round(z-V['z'],2),y=round(y-fy(x,z),2))
        V['life'].append(e)
    import naka; naka.fill(V,sy)
    json.dump(s,open(W+'/design/regions/sake.json','w'),ensure_ascii=False,separators=(',',':')); print(len(MODS),'部品',nt,'三角',len(b)//1024,'KB 灯',len(LIGHTS))
if __name__=='__main__': main(sys.argv[1])
