"""建物・岩・難破船・武器を造形して軽量化し、env.bin にまとめる。python bake_env.py [名前…]"""
import sys, os, json, time
import numpy as np, bpy
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sdfkit import *
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'../game/assets'); CACHE=os.environ.get('CHOSO_CACHE','/tmp/choso_env'); os.makedirs(CACHE,exist_ok=True)
A=np.array
def shell(d,t): return np.abs(d)-t
def rub(p,seed=0,a=.05): return a*fbm([c+seed for c in p],.9,4)+.012*noise([c+seed for c in p],7)
def lancet(p,x,y0,y1,w,ax=0):
    """尖頭アーチの開口（正で外側）。yは起拱点 y1"""
    u=np.abs(p[ax]-x); R=w*2.4; arc=L(u+R-w,np.maximum(p[1]-y1,0))-R
    return np.maximum(np.where(p[1]>y1,arc,u-w),y0-p[1])
def broken(p,y,amp,seed): return p[1]-y-amp*fbm([p[0]+seed,p[1]*.0,p[2]+seed],.22,3)*1.6-.25*np.round(2*noise([p[0]*1.+seed,p[1]*0,p[2]],.7))
def solid(lo,hi,h,f): 
    g=Grid(lo,hi,h); i=g.part('a',0,['a']); g.add(i,f,lo,hi); return g
def m_wall():
    def f(p):
        d=box(p,(0,5,0),(3.02,5.6,.55)); 
        w=lancet(p,0,2.4,6.4,1.15); d=np.maximum(d,-w); d=np.minimum(d,np.maximum(np.maximum(np.abs(w+.0)-.16,np.abs(p[2])-.72),p[1]-10.6))
        for x in(0,): d=np.minimum(d,np.maximum(np.maximum(np.abs(p[0])-.09,np.abs(p[2])-.13),np.maximum(p[1]-7.1,2.3-p[1])))
        for x in(-.58,.58): d=np.minimum(d,np.maximum(np.maximum(np.abs(lancet(p,x,2.4,5.9,.5))-.07,np.abs(p[2])-.12),2.3-p[1]))
        for y,t in((.5,.16),(2.2,.12),(9.9,.17)): d=np.minimum(d,box(p,(0,y,0),(3.02,t,.55+t),.05))
        for s in(-3,3):
            for y,z,t in((2,1.5,2.4),(5,1.15,2.),(7.5,.85,1.8)): d=np.minimum(d,box(p,(s,y*.62,0),(.42,y*.62+.4,z),.06))
        return np.maximum(d,broken(p,10.2,1.,1))+rub(p,1)
    return solid((-3.5,-.6,-1.8),(3.5,11.6,1.8),.075,f),5200,'masonry'
def m_wallb():
    def f(p):
        d=np.maximum(box(p,(0,4,0),(3.02,5.6,.55)),-lancet(p,0,2.4,6.4,1.15)); d=np.minimum(d,box(p,(0,.5,0),(3.02,.16,.72),.05))
        for s in(-3,3): d=np.minimum(d,box(p,(s,1.8,0),(.42,2.4,1.2),.06))
        return np.maximum(d,broken(p,4.4-.6*p[0],1.6,9))+rub(p,4,.07)
    return solid((-3.5,-.6,-1.6),(3.5,8,1.6),.075,f),2600,'masonry'
def pier(p,x,z,y,seed=0,r=.55):
    q=[p[0]-x,p[1],p[2]-z]; d=L(q[0],q[2])-r
    for i in range(4): a=i*np.pi/2; d=np.minimum(d,L(q[0]-np.cos(a)*r,q[2]-np.sin(a)*r)-.2)
    for i in range(4): a=i*np.pi/2+np.pi/4; d=np.minimum(d,L(q[0]-np.cos(a)*r*.98,q[2]-np.sin(a)*r*.98)-.1)
    for yy,h,w in((.25,.3,.42),(.75,.12,.25),(y-.9,.1,.16),(y-.3,.2,.32)): d=np.minimum(d,np.maximum(L(q[0],q[2])-r-w,np.abs(p[1]-yy)-h))
    return np.maximum(d,p[1]-y)
def m_pier():
    return solid((-1.4,-.6,-1.4),(1.4,10.6,1.4),.06,lambda p: pier(p,0,0,10.2)+rub(p,3,.03)),2600,'masonry'
def m_stub():
    return solid((-1.4,-.6,-1.4),(1.4,5,1.4),.06,lambda p: np.maximum(pier(p,0,0,9),broken(p,3.2+.5*p[0],.9,6))+rub(p,3,.04)),1400,'masonry'
def m_arch():
    def f(p):
        d=np.minimum(pier(p,-5,0,8.2),pier(p,5,0,8.2)); w=lancet(p,0,-9,8.,4.7)
        for o,t,z in((.35,.36,.3),(.2,.16,.5),(.62,.14,.42)): d=np.minimum(d,np.maximum(np.maximum(np.abs(w-o)-t,np.abs(p[2])-z),7.9-p[1]))
        return d+rub(p,7,.05)
    return solid((-6.5,-.6,-1.4),(6.5,16.6,1.4),.085,f),5200,'masonry'
def m_archb():
    def f(p):
        d=np.minimum(pier(p,-5,0,8.2),np.maximum(pier(p,5,0,8.2),broken(p,5.4,1.2,3))); w=lancet(p,0,-9,8.,4.7)
        for o,t,z in((.35,.36,.3),(.2,.16,.5),(.62,.14,.42)): d=np.minimum(d,np.maximum(np.maximum(np.maximum(np.abs(w-o)-t,np.abs(p[2])-z),7.9-p[1]),p[0]+1.6+.5*noise(p,1.3)))
        return d+rub(p,8,.05)
    return solid((-6.5,-.6,-1.4),(6.5,16.6,1.4),.085,f),4200,'masonry'
def m_tower():
    def f(p):
        d=box(p,(0,14,0),(4.2,16,4.2))
        for sx in(-1,1):
            for sz in(-1,1):
                for y,o,t in((7,.8,8),(16,.5,17),(26,.25,28)): d=np.minimum(d,box(p,(sx*4.2,t/2,sz*4.2),(.75+o*.6,t/2+.6,.75+o*.6),.08))
        for y,t in((1.,.3),(9.5,.25),(18.5,.25),(28,.3)): d=np.minimum(d,box(p,(0,y,0),(4.2+t*1.6,t,4.2+t*1.6),.1))
        for a,b in((0,2),(2,0)):
            for x in(-1.7,1.7):
                for y0,y1 in((11,15.5),(20.,25.)):
                    w=lancet(p,x,y0,y1,.95,a); d=np.maximum(d,-np.maximum(w,3.1-np.abs(p[b]))); d=np.minimum(d,np.maximum(np.abs(w)-.14,np.abs(np.abs(p[b])-4.25)-.16)); d=np.minimum(d,np.maximum(np.abs(p[a]-x)-.08,np.maximum(np.abs(np.abs(p[b])-4.)-.1,np.maximum(p[1]-y1-1,y0-p[1]))))
        d=np.maximum(d,-np.maximum(lancet(p,0,-2,3.4,1.5),-p[2])) 
        return np.maximum(d,broken(p,28.5+.75*p[0]+.35*p[2],2.6,2))+rub(p,2,.07)
    return solid((-6,-.6,-6),(6,36,6),.12,f),9500,'masonry'
def m_gate():
    def f(p):
        d=box(p,(0,3.6,0),(4.6,4.2,1.5)); w=lancet(p,0,-2,2.7,1.6); d=np.maximum(d,-w); d=np.minimum(d,np.maximum(np.maximum(np.abs(w-.1)-.2,np.abs(p[2])-1.68),-.5-p[1]))
        for s in(-1,1): d=np.minimum(d,np.maximum(L(p[0]-s*4.9,p[2])-1.75-.25*np.exp(-np.maximum(p[1],0)),p[1]-10-s)); d=np.minimum(d,np.maximum(L(p[0]-s*4.9,p[2])-1.95,np.abs(p[1]-7.6)-.18))
        for x in np.arange(-3.6,3.7,1.2): d=np.minimum(d,box(p,(x,8.1,1.2),(.36,.65,.3),.04))
        return np.maximum(d,broken(p,9.6,1.2,5))+rub(p,5)
    return solid((-7.2,-.6,-2.4),(7.2,12.5,2.4),.09,f),5600,'masonry'
def m_house():
    def f(p):
        d=np.maximum(box(p,(0,2,0),(3.4,4.6,2.7)),-box(p,(0,3,0),(2.95,6,2.25))); d=np.maximum(d,p[1]-3.1-np.maximum(2.4-np.abs(p[2])*1.05,0)*(np.abs(p[0])>2.7))
        d=np.maximum(d,-box(p,(.6,.9,2.5),(.6,1.2,.8))); d=np.maximum(d,-box(p,(-1.6,1.7,2.5),(.42,.5,.8))); d=np.maximum(d,-box(p,(3.2,1.8,0),(.8,.5,.4)))
        d=np.minimum(d,box(p,(.6,2.25,2.5),(.95,.14,.32),.03)); d=np.minimum(d,box(p,(-3.,3.4,-1.),(.5,2.2,.6),.05))
        return np.maximum(d,broken(p,3.3-.35*p[0]-.25*p[2],1.3,14))+rub(p,6,.06)
    return solid((-4,-.6,-3.3),(4,6.6,3.3),.075,f),3600,'masonry'
def m_shrine():
    def f(p):
        d=9.
        for s in(-1,1): d=np.minimum(d,box(p,(s*.95,1.3,0),(.2,1.5,.24),.04)); d=np.minimum(d,box(p,(s*.95,.2,0),(.32,.25,.36),.04))
        w=lancet(p,0,-3,2.2,.78); d=np.minimum(d,np.maximum(np.maximum(np.abs(w-.14)-.17,np.abs(p[2])-.2),2.1-p[1])); d=np.minimum(d,box(p,(0,-.05,0),(1.6,.2,1.1),.04)); d=np.minimum(d,cap(p,(0,3.6,0),(0,4.3,0),.07)); d=np.minimum(d,cap(p,(-.25,4.05,0),(.25,4.05,0),.06))
        return d+rub(p,2,.02)
    return solid((-1.8,-.35,-1.3),(1.8,4.6,1.3),.035,f),2600,'masonry'
def m_bell():
    def f(p):
        t=np.clip((2.6-p[1])/.85,0,1); r=.13+.13*t+.14*t**5; d=(shell(L(p[0],p[2])-r,.022))*.8; d=np.maximum(d,np.abs(p[1]-2.18)-.43); d=np.minimum(d,np.maximum(L(p[0],p[2])-.16,np.abs(p[1]-2.6)-.03)); d=np.minimum(d,L(L(p[0],p[1]-2.72)-.07,p[2])-.02)
        d=np.minimum(d,cap(p,(0,2.6,0),(0,1.85,0),.018)); return np.minimum(d,L(p[0],p[1]-1.8,p[2])-.055)
    return solid((-.5,1.65,-.5),(.5,2.9,.5),.014,f),1500,'metal'
def m_grave():
    def f(p):
        d=np.maximum(np.maximum(np.maximum(lancet(p,0,-1,.75,.34),np.abs(p[2])-.09),-1),p[1]-1.35); c=np.minimum(box(p,(0,.75,.1),(.035,.3,.03)),box(p,(0,.85,.1),(.15,.035,.03))); return np.maximum(d,-c)+rub(p,9,.03)
    return solid((-.5,-.3,-.25),(.5,1.5,.25),.022,f),420,'rock'
def rock(seed,r,sq,h,tris):
    def f(p):
        q=[p[0]/r[0],p[1]/r[1],p[2]/r[2]]; d=(L(*q)-1)*min(r)
        rr=np.random.default_rng(seed); s=max(r)
        for _ in range(9):
            n=rr.normal(size=3); n/=np.linalg.norm(n); d=np.maximum(d,(sum(p[i]*n[i] for i in range(3))-s*rr.uniform(.42,.75)*np.abs(n*A(r)/s).sum()**.5))
        ridge=1-np.abs(fbm([c/s*1. for c in p],2.6,5))*2; strat=np.sin((p[1]+.25*p[0]+.3*s*noise(p,1.2/s))*9/s)
        return d-.16*s*fbm([c+seed for c in p],1.3/s,5)-.05*s*ridge+sq*s*np.maximum(strat,0)
    lo=-A(r)*1.35; return solid(lo,-lo,h,f),tris,'rock'
def m_rock1(): return rock(1,(1.5,1.,1.2),.02,.035,1100)
def m_rock2(): return rock(5,(2.2,1.7,1.7),.035,.05,1400)
def m_rock3(): return rock(8,(.8,.5,.7),.0,.02,380)
def m_stack(): return rock(12,(6,11,5.4),.045,.17,4200)
def m_cliff(): return rock(21,(11,7,6),.05,.18,4600)
def m_wreck():
    """横たわる廃船。肋材・竜骨・残った外板"""
    LZ=11.
    def prof(p):
        t=np.clip(np.abs(p[2])/LZ,0,1); w=3.5*(1-t**2.6)+.05; k=.2+2.9*t**3; return w,k
    def f(p):
        w,k=prof(p); y=p[1]-k; H=4.3; q=L(p[0]/np.maximum(w,.2),np.minimum(y-H*.72,0)/(H*.72)); hull=(q-1)*np.minimum(w,2.)*.8
        side=np.where(y>H*.72,np.abs(p[0])-w,hull)
        z=(p[2]+.55)%1.1-.55; rib=np.maximum(np.maximum(np.abs(side)-.13,np.abs(z)-.12),y-(4.6+1.3*noise([np.floor((p[2]+.55)/1.1)*1.7,p[1]*0+np.sign(p[0])*3,p[0]*0],1.)))
        row=np.floor(y/.36); pl=np.maximum(np.abs(side-.15)-.05,np.abs((y%.36)-.18)-.165); keep=noise([row*1.3+np.sign(p[0])*7,p[2]*.16,row*.4],1.)+.55-.32*np.clip(y,0,5)+.25*noise(p,2.); pl=np.maximum(pl,-keep*.6)
        d=np.minimum(rib,pl); d=np.maximum(d,np.abs(p[2])-LZ+.3)
        d=np.minimum(d,np.maximum(np.maximum(np.abs(p[0])-.17,np.abs(y+.05)-.28),np.abs(p[2])-LZ-.2))
        for zz in(-6,-3.6,-1.3,3.,5.5): d=np.minimum(d,np.maximum(box(p,(0,3.9+.2*abs(zz)*.2,zz),(3.3,.13,.13)),np.abs(p[0])-w))
        d=np.minimum(d,cap(p,(0,.6,1.8),(.9,9.5,2.6),.26,.19)+.1*np.maximum(p[1]-9.2+noise(p,3),0)); d=np.minimum(d,cap(p,(-2.6,7.4,2.9),(3.6,6.7,1.8),.11,.08))
        return d+.018*np.sin(p[2]*3+22*(p[1]+p[0]))*0+.02*fbm(p,3,3)
    return solid((-4.2,-.5,-11.6),(4.4,10,11.6),.075,f),15000,'wood'
def m_hulk():
    """潮で浮く平底船。上に乗れる"""
    def f(p):
        t=np.clip(np.abs(p[2])/6,0,1); w=2.1*(1-.45*t**4); sh=.35*t**3
        d=np.maximum(np.maximum(np.abs(p[0])-w,np.abs(p[2])-6),np.abs(p[1]-.0-sh)-.55); d=np.maximum(d,-np.maximum(np.maximum(np.abs(p[0])-w+.14,np.abs(p[2])-5.8),.16+sh-p[1])); d=np.maximum(d,.012-np.abs((p[0]%.34)-.17))
        for z in(-4,-1.4,1.4,4): d=np.minimum(d,np.maximum(np.maximum(np.abs(np.abs(p[0])-w)-.09,np.abs(p[2]-z)-.1),np.abs(p[1]-.4)-.55-.2*noise(p,.7)))
        return d+.015*fbm(p,3,3)
    return solid((-2.5,-.8,-6.4),(2.5,1.7,6.4),.05,f),3600,'wood'
def m_tree():
    r=np.random.default_rng(3); g=Grid((-3.6,-.4,-3.6),(3.6,7.2,3.6),.042); i=g.part('a',0,['a'])
    def br(p0,d,l,rad,n):
        d=d/np.linalg.norm(d); p=p0
        for k in range(4):
            q=p+d*l/4; r1=rad*(1-.09*(k+1)); lo=np.minimum(p,q)-rad-.12; hi=np.maximum(p,q)+rad+.12
            g.add(i,lambda P:cap(P,p,q,rad*(1-.09*k),r1)+.18*rad*noise(P,5)+.1*rad*np.sin(8*np.arctan2(P[0]-p[0],P[2]-p[2])+P[1]*3),lo,hi,k=rad*.5); p=q; d=d+r.normal(0,.13,3)+A([.05,.02,0]); d/=np.linalg.norm(d)
        if n: 
            for _ in range(r.integers(2,4)): br(p,d+r.normal(0,.55,3)+A([.1,.12,0]),l*r.uniform(.6,.85),rad*r.uniform(.5,.68),n-1)
    br(A([0,-.3,0]),A([.1,1,.04]),2.3,.27,4)
    for a in range(5): g.add(i,lambda P:cap(P,(0,.35,0),(np.cos(a*1.3)*.75,-.15,np.sin(a*1.3)*.75),.16,.05),(-1,-.4,-1),(1,.8,1),k=.12)
    return g,4200,'wood'
# 武器：柄の握りが原点、刃は +Y
def m_sword():
    def f(p):
        t=np.clip((p[1]-.12)/.86,0,1); w=.027*(1-.35*t)*np.where(t>.9,np.sqrt(np.maximum((1-t)/.1,0)),1); b=np.maximum(np.abs(p[0])/np.maximum(w,.002)*.0065+np.abs(p[2])-.0065,np.maximum(.1-p[1],p[1]-.98))*.6; b=np.maximum(b,-(L(p[0],(np.abs(p[2])-.0085)*1.2)-.0045)*(p[1]<.7)) 
        d=np.minimum(b,box(p,(0,.105,0),(.115,.013,.013),.006)); 
        for s in(-1,1): d=np.minimum(d,L(p[0]-s*.115,p[1]-.11,p[2])-.02)
        d=np.minimum(d,cap(p,(0,-.12,0),(0,.1,0),.0145,.0165)+.0018*np.sin(p[1]*420+np.arctan2(p[0],p[2]))); return np.minimum(d,ell(p,(0,-.145,0),(.029,.029,.019)))
    return solid((-.16,-.19,-.05),(.16,1.0,.05),.0042,f),1300,'metal'
def m_axe():
    def f(p):
        d=cap(p,(0,-.35,0),(0,.95,0),.016,.018)+.003*noise(p,20); u=p[0]-.02; h=.05+.42*np.maximum(u,0); b=np.maximum(np.maximum(np.abs(p[1]-.82+.35*np.maximum(u,0))-h,np.abs(p[2])-.016*np.clip(1-u/.23,.1,1)),np.maximum(-.03-u,L(p[0]+.05,p[1]-.76)-.3)); b=np.maximum(b,-.05+.0*p[0]) 
        return np.minimum(d,b*.7+.004*fbm(p,16,3))
    return solid((-.08,-.4,-.05),(.3,1.1,.05),.006,f),900,'metal'
def m_spear():
    def f(p):
        d=cap(p,(0,-.9,0),(0,1.15,0),.015,.014)+.002*noise(p,20); t=np.clip((p[1]-1.12)/.42,0,1); w=.05*np.sqrt(np.maximum(1-t,0))*np.clip(t*7,.3,1); b=np.maximum(np.abs(p[0])/np.maximum(w,.002)*.011+np.abs(p[2])-.011,np.maximum(1.1-p[1],p[1]-1.54))*.6
        return np.minimum(np.minimum(d,b),cap(p,(0,1.0,0),(0,1.16,0),.022,.018))
    return solid((-.08,-.95,-.05),(.08,1.6,.05),.006,f),700,'metal'
def m_anchor():
    """司教の錨。人の寸法で作り、ゲーム側で拡大する"""
    def f(p):
        d=cap(p,(0,-.55,0),(0,1.35,0),.026,.043,.9); R=.42; q=L(p[0],p[1]-.98); arc=np.maximum(L(q-R,p[2])-.045-.02*np.clip((p[1]-1.0)*3,-1,1)*0,.92-p[1]+.12*np.abs(p[0])*0); d=np.minimum(d,arc)
        for s in(-1,1):
            c=(s*.42,.94,0); q=rot(p,c,2,s*38); d=np.minimum(d,np.maximum(np.maximum(np.abs(q[2])-.13*np.clip((q[1]-c[1]+.24)/.3,0,1),np.abs(q[0]-c[0]+s*.0)-.02),np.abs(q[1]-c[1]+.05)-.2)); d=np.minimum(d,cap(p,(s*.42,.98,0),(s*.50,.72,0),.04,.008))
        d=np.minimum(d,cap(p,(0,.12,-.33),(0,.12,.33),.026,.03)); 
        for s in(-1,1): d=np.minimum(d,L(p[0],p[1]-.12,p[2]-s*.34)-.045)
        d=np.minimum(d,L(L(p[0],p[1]+.63)-.085,p[2])-.02); return d+.009*fbm(p,13,4)
    return solid((-.6,-.78,-.42),(.6,1.5,.42),.011,f),2600,'metal'
ALL=[k[2:] for k in list(globals()) if k.startswith('m_')]
def ao(g,P,N,h):
    d=np.clip(g.d,-1,3); r=np.ones(len(P))
    for s,w in((2,.5),(5,.6),(11,.65),(22,.6)):
        q=((P+N*h*s)-g.lo)/h; v=map_coordinates(d,q.T,order=1,mode='nearest'); r*=1-w*np.clip(1-v/(h*s),0,1)
    return r
def one(n):
    bpy.ops.wm.read_factory_settings(use_empty=True); t=time.time(); g,tris,mat=globals()['m_'+n](); v,f,_=g.mesh()
    from bake_chars import mkmesh
    o=mkmesh('m',v,f); bpy.context.view_layer.objects.active=o; o.select_set(True); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tris/len(f)); bpy.ops.object.modifier_apply(modifier='d')
    me=o.data; me.calc_loop_triangles(); k=len(me.vertices); c=np.empty(k*3,np.float32); me.vertices.foreach_get('co',c); c=c.reshape(-1,3); nn=np.empty(k*3,np.float32); me.vertices.foreach_get('normal',nn); nn=nn.reshape(-1,3); P=np.stack([c[:,0],c[:,2],-c[:,1]],1); N=np.stack([nn[:,0],nn[:,2],-nn[:,1]],1)
    ix=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',ix); a=ao(g,P,N,g.h)
    np.savez(f'{CACHE}/{n}.npz',P=P.astype('<f4'),N=np.concatenate([np.round(N*127),np.round(a[:,None]*127)],1).astype(np.int8),I=ix.astype('<u2' if k<65536 else '<u4'),mat=mat); return f'{n}: hi {len(f)} -> {len(ix)//3} tris {time.time()-t:.1f}s'
if __name__=='__main__':
    with Pool(3) as p:
        for r in p.imap_unordered(one,sys.argv[1:] or ALL): print(r,flush=True)
    blob=b'';idx={}
    for n in ALL:
        z=np.load(f'{CACHE}/{n}.npz'); e=dict(mat=str(z['mat']),v=len(z['P']),i=len(z['I']),o=len(blob)); b=z['P'].tobytes()+z['N'].tobytes()+z['I'].astype('<u2').tobytes(); b+=b'\0'*(-len(b)%4); blob+=b; idx[n]=e
    open(OUT+'/env.bin','wb').write(blob); json.dump(idx,open(OUT+'/env.json','w')); print('env.bin',len(blob))
