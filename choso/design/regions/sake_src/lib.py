import numpy as np, json, os, math, re, zlib
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import breadth_first_order
HERE=os.path.dirname(os.path.abspath(__file__)); P='/home/user/project_CLEF/choso'
KIT=json.load(open(P+'/design/kit.json'))['modules']; ROADS=json.load(open(HERE+'/base_roads.json'))['roads']
ST=2; H=2560; N=2561
_b=np.load(HERE+'/base.npz')
_src=open(P+'/tools/build_world.py').read()
_defs=_src[_src.index('def spline'):_src.index("for r in W['roads']:\n    if 'tidal'")]+_src[_src.index('def pad('):_src.index("for p in W['pads']")]
S_=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)).astype(np.float32)
W={}  # 地形の名前空間（build_world と同じ関数を使う）
def reset():
    z,x=np.meshgrid(np.arange(N)*ST-H,np.arange(N)*ST-H,indexing='ij')
    W.clear(); W.update(np=np,gaussian_filter=gaussian_filter,map_coordinates=map_coordinates,distance_transform_edt=distance_transform_edt,S=S_,ST=ST,H=H,N=N,h=_b['h'].copy(),path=_b['path'].copy(),x=x.astype(np.float32),z=z.astype(np.float32),fine=np.zeros((N,N),np.float32))
    exec(_defs,W)
LOWA=_b['low']; HIGHA=_b['high']
def T(x,z): return float(map_coordinates(W['h'],[[(z+H)/ST],[(x+H)/ST]],order=1,mode='nearest')[0])
def road(rid,x,z):
    p=min(ROADS[rid],key=lambda q:math.hypot(q[0]-x,q[1]-z)); return [p[0],p[1]]
# 道：build_world.carve は途中を最大25mゆらすので、通したい線になるよう逆算した制御点を書き出す
def warp(n):
    t=np.arange(n)/max(1,n-1); an=np.clip(np.sin(np.pi*t)*6,0,1); i=np.arange(n)
    return np.c_[an*(16*np.sin(i*.071)+9*np.sin(i*.19+1)),an*(16*np.cos(i*.063+.5)+9*np.sin(i*.17))]
def precomp(want):
    D=W['spline'](want,9.) if len(want)>1 else np.array(want); keep=[0]
    D=np.array(D,float); Pt=D.copy()
    for _ in range(60):
        sp=W['spline'](Pt); cnt=[max(2,int(np.hypot(*(Pt[i+1]-Pt[i]))/4)) for i in range(len(Pt)-1)]; idx=np.r_[0,np.cumsum(cnt)]; w=warp(len(sp)); new=D-w[np.minimum(idx,len(sp)-1)]; Pt=.5*Pt+.5*new
    sp=W['spline'](Pt); act=sp+warp(len(sp)); err=np.array([np.min(np.hypot(*(act-d).T)) for d in D]).max(); return Pt,err
class Region:
    def __init__(s,id,name,thesis): s.id=id;s.name=name;s.thesis=thesis;s.paths=[];s.sites=[];s.lines=None;s.ln=-1;reset()
    def roadcheck(s):
        B=_b['h']; out={}
        for rid,P in ROADS.items():
            for a,b in zip(P,P[1:]):
                for t in (0,.5):
                    q=[a[k]+(b[k]-a[k])*t for k in range(2)]; c=[[(q[1]+H)/ST],[(q[0]+H)/ST]]; d=float(map_coordinates(W['h'],c,order=1)[0]-map_coordinates(B,c,order=1)[0])
                    if abs(d)>2.4:
                        n=min(s.sites,key=lambda o:math.hypot(o.x-q[0],o.z-q[1])); out.setdefault((rid,n.id),[]).append((round(q[0]-n.x),round(q[1]-n.z),round(d,1)))
        return out
    def path(s,name,pts,w=2.2,slope=.22,floor=False):
        Pt,err=precomp(pts); d=dict(id=f'{s.id}_{name}',w=w,slope=slope,p=[[round(float(a),1),round(float(b),1)] for a,b in Pt],want=[[round(float(a),1),round(float(b),1)] for a,b in pts])
        if floor: d['floor']=True
        W['carve'](d['p'],w,floor,slope); s.paths.append(d)
        if err>4: print('  道のずれ',d['id'],round(err,1))
        return d
    def site(s,id,name,kind,x,z,r,level,**k):
        o=Site(s,f'{s.id}_{id}',name,kind,x,z,r,level,k); s.sites.append(o); return o
# ---- 当たり
EC={'wall':[dict(w=3.05,l=.62,h=11),dict(x=-3,w=.45,l=1.6,h=7),dict(x=3,w=.45,l=1.6,h=7)],'wallb':[dict(w=3.05,l=.65,h=4)],'pier':[dict(r=.8,h=10)],'stub':[dict(r=.85,h=3)],
'arch':[dict(x=-5,r=.8,h=9),dict(x=5,r=.8,h=9)],'archb':[dict(x=-5,r=.8,h=9),dict(x=5,r=.8,h=5)],'tower':[dict(w=4.6,l=4.6,h=30)],
'gate':[dict(x=-4.9,r=2,h=11),dict(x=4.9,r=2,h=11),dict(x=-3.1,w=1.45,l=1.5,h=9),dict(x=3.1,w=1.45,l=1.5,h=9)],
'house':[dict(x=-3.15,w=.3,l=2.7,h=5),dict(x=3.15,w=.3,l=2.7,h=3),dict(z=-2.5,w=3.4,l=.3,h=3.5),dict(x=-1.75,z=2.5,w=1.6,l=.3,h=3.5),dict(x=2.3,z=2.5,w=1.1,l=.3,h=3.5)],
'shrine':[dict(x=-.95,r=.4,h=3),dict(x=.95,r=.4,h=3)],'grave':[dict(w=.36,l=.12,h=1.2)],'rock1':[dict(r=1.02,h=.7)],'rock2':[dict(r=1.45,h=1.2)],'rock3':[],'stack':[dict(r=4.6,h=9)],'cliff':[dict(w=8.5,l=4.4,h=5)],
'wreck':[dict(w=2.6,l=11,h=4)],'hulk':[dict(w=1.8,l=5,h=1)],'tree':[dict(r=.3,h=5)]}
def cols(m): return EC[m] if m in EC else KIT[m]['col']
def plats(m): return [] if m in EC else KIT[m]['plat']
RAD={'wall':3.2,'wallb':3.2,'pier':1.1,'stub':1.1,'arch':6,'archb':6,'tower':5.6,'gate':7,'house':4.2,'shrine':1.4,'grave':.5,'rock1':1.5,'rock2':2.2,'rock3':.8,'stack':6,'cliff':10,'wreck':8,'hulk':5,'tree':1}
def rad(m): return RAD.get(m) or max(KIT[m]['size'][0],KIT[m]['size'][2])/2
pi_=math.pi
rot=lambda x,z,a:(x*math.cos(a)+z*math.sin(a),-x*math.sin(a)+z*math.cos(a))
NOFILL=("bones","grave","crates")
PT=dict(axe=1,spear=1.5,archer=2,monk=2,diver=1.5,hound=1.5,knight=3,elite=4,giant=4.5); CAP={1:3,2:4.5,3:5.5,4:6.5,5:7}
class Site:
    def __init__(s,R,id,name,kind,x,z,r,level,k):
        s.R=R;s.id=id;s.name=name;s.kind=kind;s.x=x;s.z=z;s.r=r;s.level=level;s.k=k;s.ground=[];s.build=[];s.foes=[];s.items=[];s.bell=None;s.gates=[];s.lights=[];s.mech=[];s.spaces=[];s.entry=[];s.links=[];s.keeps=[];s.F=(0,0,0);s.rng=np.random.default_rng(zlib.crc32(id.encode()));s.Y=0. if k.get('abs') else T(x,z);s.fgroups=[]
    # 座標：枠 F の中 → 拠点相対
    def frame(s,x=0,z=0,a=0): s.F=(x,z,a); return s
    def L(s,x,z): X,Z=rot(x,z,s.F[2]); return X+s.F[0],Z+s.F[1]
    def h(s,x,z): X,Z=s.L(x,z); return T(s.x+X,s.z+Z)
    def u(s,a,b): return float(s.rng.uniform(a,b))
    # 整地（y は s.Y からの差）
    def _pad(s,g): 
        W['pad'](s.x+g['x'],s.z+g['z'],g['r'],g.get('y'),g.get('e'),g.get('rect'),g.get('a',0.)); s.ground.append(g)
    def disc(s,x,z,r,y=None,e=None,abs=False):
        X,Z=s.L(x,z); g=dict(x=round(X,2),z=round(Z,2),r=r)
        if y is not None: g.update(y=round((0 if abs else s.Y)+y,2),abs=True)
        if e: g['e']=e
        s._pad(g)
    def pad(s,x,z,hw,hd,y,e=3,a=0,abs=False):
        X,Z=s.L(x,z); s._pad(dict(x=round(X,2),z=round(Z,2),r=round(math.hypot(hw,hd),1),y=round((0 if abs else s.Y)+y,2),abs=True,e=e,rect=[hw,hd],a=round(a+s.F[2],3)))
    def way(s,p0,p1,w,y,e=3,abs=False): # 帯状の平場（引き潮の道など）
        d=math.hypot(p1[0]-p0[0],p1[1]-p0[1]); s.pad((p0[0]+p1[0])/2,(p0[1]+p1[1])/2,w,d/2,y,e,math.atan2(p1[0]-p0[0],p1[1]-p0[1]),abs)
    def reroad(s,rid,w=3.6,e=5,pad=14): # 整地で切れた街道を、元の高さで通し直す
        F=s.F; s.F=(0,0,0); P=ROADS[rid]
        for a,b in zip(P,P[1:]):
            n=max(1,round(math.hypot(b[0]-a[0],b[1]-a[1])/6))
            for i in range(n):
                q=[a[k]+(b[k]-a[k])*i/n for k in range(3)] 
                if math.hypot(q[0]-s.x,q[1]-s.z)<s.r+pad: s.disc(round(q[0]-s.x,1),round(q[1]-s.z,1),w,q[2],e,abs=True)
        s.F=F
    # 部品（y は s.Y からの差。無ければ地面に置く）
    def put(s,m,x,z,a=0,sc=1,y=None,sink=0,rx=0,rz=0,abs=False):
        X,Z=s.L(x,z); b=dict(m=m,x=round(X,2),z=round(Z,2),a=round((a+s.F[2])%(2*math.pi),3))
        if sc!=1: b['s']=round(sc,2)
        if y is not None: b['_y']=(0 if abs else s.Y)+y
        elif sink: b['sink']=round(sink,2)
        if rx: b['rx']=round(rx,3)
        if rz: b['rz']=round(rz,3)
        s.build.append(b); return b
    def wall(s,p0,p1,gaps=(),tall=.6,gw=2.6,j=.05,sink=.35,sc=None,kinds=('wall','wallb'),miss=0):
        sc=sc or s.k.get('wsc',1)
        d=math.hypot(p1[0]-p0[0],p1[1]-p0[1]); n=max(1,round(d/(6*sc))); ux,uz=(p1[0]-p0[0])/d,(p1[1]-p0[1])/d; a=math.atan2(-uz,ux)
        for i in range(n):
            t=(i+.5)*d/n
            if any(abs(t-g)<gw+2.0*sc for g in gaps) or s.rng.random()<(miss or s.k.get('wmiss',0)): continue
            s.put(kinds[0] if s.rng.random()<tall else kinds[1],p0[0]+ux*t+s.u(-.15,.15),p0[1]+uz*t+s.u(-.15,.15),a+s.u(-j,j)+(math.pi if s.rng.random()<.5 else 0),sc*s.u(.98,1.06),sink=sink+s.u(0,.35))
    def enclose(s,x,z,hw,hd,doors=(),**k): # doors: ('N',0) など。N=-z
        D={'N':[],'S':[],'E':[],'W':[]}; [D[a].append(b) for a,b in doors]
        s.wall((x-hw,z-hd),(x+hw,z-hd),[hw+t for t in D['N']],**k); s.wall((x-hw,z+hd),(x+hw,z+hd),[hw+t for t in D['S']],**k); s.wall((x-hw,z-hd),(x-hw,z+hd),[hd+t for t in D['W']],**k); s.wall((x+hw,z-hd),(x+hw,z+hd),[hd+t for t in D['E']],**k)
    def row(s,ms,p0,p1,n,j=.6,aj=.15,a=None,s0=.92,s1=1.1,sink=.3,tilt=.05,miss=.0):
        A=math.atan2(p1[0]-p0[0],p1[1]-p0[1]) if a is None else a; ms=ms.split()
        for i in range(n):
            if s.rng.random()<miss: continue
            t=i/max(1,n-1); s.put(ms[int(s.rng.integers(len(ms)))],p0[0]+(p1[0]-p0[0])*t+s.u(-j,j),p0[1]+(p1[1]-p0[1])*t+s.u(-j,j),A+s.u(-aj,aj),s.u(s0,s1),sink=sink,rx=s.u(-tilt,tilt),rz=s.u(-tilt,tilt))
    def stairs(s,x,z,a,y0,y1,m='stairs'): # 上端の中心が (x,z)、a の向きへ登る。y0→y1（s.Y からの差）
        rise,run=(4,9) if m=='stairs' else (6,12); y=y1; q=0; dx,dz=math.sin(a),math.cos(a)
        while y>y0+.05:
            c=q+run/2-.5; s.put(m,x-dx*c,z-dz*c,a,y=y-rise); y-=rise; q+=run-.05
        # 段の上下が地面から浮いていたら、足場を足す
        d=(y1-y0)*run/rise-.5
        if s.h(x-dx*d,z-dz*d)<s.Y+y0-.12: s.pad(x-dx*(d+.6),z-dz*(d+.6),3,1.7,y0,1.3,a)
        if s.h(x+dx*.9,z+dz*.9)<s.Y+y1-.12: s.pad(x+dx*1.6,z+dz*1.6,3,1.5,y1,1.3,a)
        return q
    def board(s,p0,p1,y,abs=False,j=.05):
        d=math.hypot(p1[0]-p0[0],p1[1]-p0[1]); n=max(1,math.ceil(d/7.8)); a=math.atan2(p1[0]-p0[0],p1[1]-p0[1])
        for i in range(n): t=(i+.5)/n; s.put('boardwalk',p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t,a+(math.pi if s.rng.random()<.4 else 0)+s.u(-j,j)*.4,y=y-.7,abs=abs)
    def gantry(s,p0,p1,y,m='gantry',deck=5,ln=12,abs=False):
        d=math.hypot(p1[0]-p0[0],p1[1]-p0[1]); n=max(1,math.ceil((d-.6)/ln)); a=math.atan2(p1[0]-p0[0],p1[1]-p0[1])
        for i in range(n): t=(i+.5)/n; s.put(m,p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t,a,y=y-deck,abs=abs)
    def keep(s,w,*pts): s.keeps+= [(s.L(*pts[i]),s.L(*pts[i+1]),w) for i in range(len(pts)-1)]
    def scatter(s,ms,n,x=0,z=0,r0=0,r1=20,s0=.8,s1=1.3,sink=.25,tilt=.08,gap=.6,lo=None,hi=None,clear=2.4):
        ms=[m for m in ms.split() if m not in NOFILL] or ["rock1","rock3"]; X0,Z0=s.L(x,z); k=0
        for _ in range(n*14):
            if k>=n: break
            q=math.sqrt(s.u((r0/r1)**2,1))*r1; t=s.u(0,2*math.pi); X=X0+q*math.sin(t); Z=Z0+q*math.cos(t); m=ms[int(s.rng.integers(len(ms)))]; sc=s.u(s0,s1); R=rad(m)*sc*.8
            if any(math.hypot(X-b['x'],Z-b['z'])<R+rad(b['m'])*b.get('s',1)*.8+gap for b in s.build): continue
            if any(math.hypot(X-p[0],Z-p[1])<R+clear for p in [s.L(0,0)]*0+[(q_['x'],q_['z']) for q_ in s.spaces]+[(e[0],e[1]) for e in s.entry]+[(f[0],f[1]) for f in s.fgroups]): continue
            def seg(p,q_,w): 
                vx,vz=q_[0]-p[0],q_[1]-p[1]; t_=max(0,min(1,((X-p[0])*vx+(Z-p[1])*vz)/(vx*vx+vz*vz+1e-6))); return math.hypot(X-p[0]-vx*t_,Z-p[1]-vz*t_)<w+R
            if any(seg(*q_) for q_ in s.keeps): continue
            if s.R.lines is None or s.R.ln!=len(s.R.paths):
                Q=[]; s.R.ln=len(s.R.paths)
                for P_ in list(ROADS.values())+[p['want'] for p in s.R.paths]:
                    for a_,b_ in zip(P_,P_[1:]):
                        n_=max(1,int(math.hypot(b_[0]-a_[0],b_[1]-a_[1])/2)); Q+=[(a_[0]+(b_[0]-a_[0])*i/n_,a_[1]+(b_[1]-a_[1])*i/n_) for i in range(n_+1)]
                s.R.lines=np.array(Q)
            if np.hypot(s.R.lines[:,0]-s.x-X,s.R.lines[:,1]-s.z-Z).min()<R+2.4: continue
            hh=T(s.x+X,s.z+Z)
            if lo is not None and hh<lo or hi is not None and hh>hi: continue
            F=s.F; s.F=(0,0,0); s.put(m,X,Z,s.u(0,6.28),sc,sink=sink,rx=s.u(-tilt,tilt),rz=s.u(-tilt,tilt)); s.F=F; k+=1
    # 中身
    def foe(s,x,z,ks,role='',tide=None,pose=None,spread=3.2,a=None,path=None):
        X,Z=s.L(x,z); s.fgroups.append((X,Z,tide)); ks=ks.split(); roles=role.split('/') if role else []
        t0=s.u(0,6.28)
        for i,k in enumerate(ks):
            t=t0+i*2*math.pi/max(1,len(ks)); q=0 if len(ks)==1 else spread*s.u(.8,1.2)
            f=dict(k=k,x=X+q*math.sin(t),z=Z+q*math.cos(t),a=round((s.u(0,6.28) if a is None else a+s.u(-.3,.3)),2),role=roles[min(i,len(roles)-1)] if roles else '')
            if pose: f['pose']=pose
            if path and i==0: f['path']=[[round(q_,1) for q_ in s.L(*p_)] for p_ in path]
            if tide: f['tide']=tide
            f['g']=len(s.fgroups)-1; s.foes.append(f)
    def item(s,x,z,kind,name,text,value=None,tide=None,id=None):
        X,Z=s.L(x,z); d=dict(id=f"{s.id}_i{len(s.items)+1}" if not id else id,x=X,z=Z,kind=kind)
        if value: d['value']=value
        d.update(name=name,text=text)
        if tide: d['tide']=tide
        s.items.append(d)
    def setbell(s,x,z,a,name): X,Z=s.L(x,z); s.bell=dict(x=round(X,2),z=round(Z,2),a=round(a+s.F[2],2),name=name)
    def gate(s,x,z,a,w,open,id=None,jamb=.8,**k):
        X,Z=s.L(x,z)
        if jamb:
            for q in(-1,1): e=rot(q*(w/2+3*jamb),0,a); s.put('wall',x+e[0],z+e[1],a+(pi_ if q>0 else 0),jamb,sink=.3)
        s.gates.append(dict(id=id or f'{s.id}_g{len(s.gates)+1}',x=round(X,2),z=round(Z,2),a=round((a+s.F[2]),3),w=w,open=open,**k))
    def light(s,x,z,y=2.5,c=(1,.6,.3),r=9): X,Z=s.L(x,z); s.lights.append(dict(x=round(X,2),z=round(Z,2),y=y,c=list(c),r=r))
    def fire(s,x,z): s.put('campfire',x,z,s.u(0,6)); s.light(x,z,1.)
    def m(self,type,x=0,z=0,**k):
        X,Z=self.L(x,z); d=dict(type=type,x=round(X,2),z=round(Z,2)); f=self.F
        if 'a' in k or 'rect' in k: d['a']=round(k.pop('a',0)+f[2],3)
        for q in ('low','high'):
            if type=='float' and q in k: v=list(k[q]); v[:2]=[round(c,2) for c in self.L(*v[:2])]; k[q]=v
        if 'p' in k: k['p']=[[round(c,2) for c in self.L(*v[:2])]+list(v[2:]) for v in k['p']]
        if 'lever' in k: k['lever']=[round(c,2) for c in self.L(*k['lever'])]
        d.update(k); self.mech.append(d); return d
    def basin(s,x,z,lo,hi,rect=None,r=None,a=0,**k): # 水位の別区画（絶対高は書き出し時）
        kw=dict(rect=rect,a=a) if rect else dict(r=r); return s.m('basin',x,z,low=round(s.Y+lo,2),high=round(s.Y+hi,2),abs=True,**kw,**k)
    def skin(s,x,z,y,on,mat,rect=None,r=None,a=0,**k): kw=dict(rect=rect,a=a) if rect else dict(r=r); return s.m('skin',x,z,y=round(s.Y+y,2),abs=True,on=on,mat=mat,**kw,**k)
    def chime(s,x,z): s.m('chime',x,z)
    def flt(s,x,z,a=0,m='hulk',sc=1.28,**k): return s.m('float',x,z,a=a,m=m,s=sc,**k)
    def ent(s,x,z): s.entry.append(tuple(round(v,1) for v in s.L(x,z)))
    def space(s,id,name,x,z,at='LH',low='',high='',y=None): X,Z=s.L(x,z); s.spaces.append(dict(id=id,name=name,x=round(X,1),z=round(Z,1),at=at,low=low,high=high,**({} if y is None else {'_y':s.Y+y})))
    def link(s,a,b,via,at='LH',oneway=False): s.links.append(dict(a=a,b=b,via=via,at=at,**({'oneway':True} if oneway else {})))
