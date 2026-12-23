"""平面図の線から、壁・床・天井・段・屋根と、歩ける面・当たりを起こす小さな道具。座標は世界の m。最後に部品ごとの原点へ移す"""
import numpy as np, math, zlib, json
V=lambda *a: np.array(a,float)
class Solid:
    def __init__(s,name,o,desc): s.name=name; s.o=np.array(o,float); s.desc=desc; s.P={}; s.col=[]; s.plat=[]
    # ---- 面
    def quad(s,q,n,mat,uv=None):
        """四角か三角。n は外の向き。uv は木目用（長手が v）"""
        q=[np.asarray(p,float) for p in q]; c=np.cross(q[1]-q[0],q[2]-q[0])
        if len(q)==4 and np.linalg.norm(c)<1e-9: c=np.cross(q[2]-q[0],q[3]-q[0])
        if np.linalg.norm(c)<1e-9: return
        n=np.asarray(n,float)
        if c@n<0: q=q[::-1]; uv=uv[::-1] if uv is not None else None; c=-c
        c/=np.linalg.norm(c); b=s.P.setdefault(mat,[[],[],[],[],0]); k=b[4]; m=len(q)
        if mat.startswith('timber') and uv is None:   # 木目は長い辺に通す
            e=[np.linalg.norm(q[(i+1)%m]-q[i]) for i in range(m)]; i=int(np.argmax(e)); d=(q[(i+1)%m]-q[i])/e[i]; w=np.cross(c,d); h=abs(q[0][0]*3.1+q[0][2]*1.7+q[0][1]*.9)%1; uv=[(((p-q[i])@w)*.55,((p-q[i])@d)*.55) for p in q]; u0=min(u for u,_ in uv); v0=min(v for _,v in uv); uv=[(min(u-u0+h*2.4,7.9),min(v-v0+h*1.7,7.9)) for u,v in uv]
        b[0]+=q; b[1]+=[c]*m; b[2]+=list(uv) if uv is not None else [(0,0)]*m; b[3]+=[(k,k+1,k+2)]+([(k,k+2,k+3)] if m==4 else []); b[4]+=m
    def poly(s,q,y,up,mat):
        """凸の多角形の水平面"""
        q=[V(x,y,z) for x,z in q]; n=(0,1 if up else -1,0)
        for i in range(1,len(q)-1): s.quad([q[0],q[i],q[i+1]],n,mat)
    def box(s,c,h,d=(1,0),mat='masonry',col=False,plat=False,skip=''):
        """c=中心(x,y,z) h=(半幅:dの向き, 半高, 半奥) d=長手の水平の向き。skip は省く面 t上 b下 l r f k"""
        d=np.array(d,float); d/=np.hypot(*d); u=V(d[0],0,d[1]); w=V(-d[1],0,d[0]); up=V(0,1,0); c=np.array(c,float)
        for ax,sg,a,b,ha,hb,hc,k in((u,1,w,up,h[2],h[1],h[0],'r'),(u,-1,w,up,h[2],h[1],h[0],'l'),(w,1,u,up,h[0],h[1],h[2],'f'),(w,-1,u,up,h[0],h[1],h[2],'k'),(up,1,u,w,h[0],h[2],h[1],'t'),(up,-1,u,w,h[0],h[2],h[1],'b')):
            if k in skip: continue
            o=c+ax*sg*hc; s.quad([o-a*ha-b*hb,o+a*ha-b*hb,o+a*ha+b*hb,o-a*ha+b*hb],ax*sg,mat)
        if col: s.cbox(c[0],c[2],h[0],h[2],c[1]-h[1],c[1]+h[1],d)
        if plat: s.flat(c[0],c[2],h[0],h[2],c[1]+h[1],d)
    def beam(s,a,b,w,t,mat='timber_tar'):
        a=np.array(a,float); b=np.array(b,float); d=b-a; L=np.linalg.norm(d); d/=L; up=V(0,1,0) if abs(d[1])<.95 else V(1,0,0); x=np.cross(up,d); x/=np.linalg.norm(x); y=np.cross(d,x); c=(a+b)/2
        for ax,sg,p,q,hp,hq,hc in((x,1,y,d,t/2,L/2,w/2),(x,-1,y,d,t/2,L/2,w/2),(y,1,x,d,w/2,L/2,t/2),(y,-1,x,d,w/2,L/2,t/2),(d,1,x,y,w/2,t/2,L/2),(d,-1,x,y,w/2,t/2,L/2)): o=c+ax*sg*hc; s.quad([o-p*hp-q*hq,o+p*hp-q*hq,o+p*hp+q*hq,o-p*hp+q*hq],ax*sg,mat)
    # ---- 当たり
    def cbox(s,x,z,hx,hz,b,t,d=(1,0)): s.col.append(dict(x=x,z=z,w=hx,l=hz,a=math.atan2(-d[1],d[0]),b=b,h=t))
    def ccyl(s,x,z,r,b,t): s.col.append(dict(x=x,z=z,r=r,b=b,h=t))
    def lathe(s,c,prof,n,mat,tilt=None,a0=0,a1=2*math.pi):
        """(半径,高さ) の輪郭を c のまわりに回す。tilt=(角,向き) で根もとから傾ける。面の向きは、輪郭の進む向きの右を外とする"""
        c=np.array(c,float); an=[a0+(a1-a0)*i/n for i in range(n+1)]
        def T(p):
            if not tilt: return c+p
            t,h=tilt; ax=V(math.cos(h),0,math.sin(h)); u=p@ax; r=p-ax*u-V(0,p[1],0); return c+r+ax*(u*math.cos(t)+p[1]*math.sin(t))+V(0,p[1]*math.cos(t)-u*math.sin(t),0)
        for (r0,y0),(r1,y1) in zip(prof[:-1],prof[1:]):
            for g,h in zip(an[:-1],an[1:]):
                q=[T(V(math.cos(g)*r0,y0,math.sin(g)*r0)),T(V(math.cos(h)*r0,y0,math.sin(h)*r0)),T(V(math.cos(h)*r1,y1,math.sin(h)*r1)),T(V(math.cos(g)*r1,y1,math.sin(g)*r1))]; m=(g+h)/2; nn=V(math.cos(m)*(y1-y0),r0-r1,math.sin(m)*(y1-y0)); nn=T(nn)-T(V(0,0,0)); q=[p for i,p in enumerate(q) if np.linalg.norm(p-q[i-1])>1e-6]
                if len(q)>2: s.quad(q,nn,mat)
    def flat(s,x,z,hx,hz,y,d=(1,0)): s.plat.append(dict(x=x,z=z,w=hx,l=hz,a=math.atan2(-d[1],d[0]),y0=y,y1=y))
    def slope(s,a,b,w):
        """a(x,z,y)→b(x,z,y) へ上がる歩ける面"""
        d=np.array(b[:2])-a[:2]; L=np.hypot(*d); s.plat.append(dict(x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,w=w/2,l=L/2,a=math.atan2(d[0],d[1]),y0=a[2],y1=b[2]))
    # ---- 開口のある壁
    def wall(s,a,b,y0,y1,n,mat,op=(),top=None):
        """a→b の縦の面。op=(u0,u1,v0,v1,深さ,奥の材,枠の材) u は a からの長さ、v は y0 からの高さ。n=(nx,nz) 外"""
        a=np.array(a,float); b=np.array(b,float); L=np.hypot(*(b-a)); 
        if L<.02 or y1-y0<.02: return
        d=(b-a)/L; n=np.array(n,float); n3=V(n[0],0,n[1]); H=y1-y0; op=[(max(o[0],.05),min(o[1],L-.05),max(o[2],0),min(o[3],H))+tuple(o[4:]) for o in op]; op=[o for o in op if o[1]-o[0]>.15 and o[3]-o[2]>.15]; pt=lambda u,v,k=0: V(a[0]+d[0]*u-n[0]*k,y0+v,a[1]+d[1]*u-n[1]*k)
        vs=sorted({0.,H}|{o[2] for o in op}|{o[3] for o in op})
        for v0,v1 in zip(vs[:-1],vs[1:]):
            if v1-v0<1e-4: continue
            cur=sorted((o[0],o[1]) for o in op if o[2]<=v0+1e-6 and o[3]>=v1-1e-6); u=0
            for u0,u1 in cur+[(L,L)]:
                if u0-u>1e-3: s.quad([pt(u,v0),pt(u0,v0),pt(u0,v1),pt(u,v1)],n3,mat)
                u=max(u,u1)
        for o in op:
            u0,u1,v0,v1,k,bk,fr=o; D3=V(d[0],0,d[1])
            s.quad([pt(u0,v0),pt(u0,v0,k),pt(u0,v1,k),pt(u0,v1)],D3,fr); s.quad([pt(u1,v0),pt(u1,v0,k),pt(u1,v1,k),pt(u1,v1)],-D3,fr); s.quad([pt(u0,v1),pt(u1,v1),pt(u1,v1,k),pt(u0,v1,k)],(0,-1,0),fr); s.quad([pt(u0,v0),pt(u1,v0),pt(u1,v0,k),pt(u0,v0,k)],(0,1,0),fr)
            if bk: s.quad([pt(u0,v0,k),pt(u1,v0,k),pt(u1,v1,k),pt(u0,v1,k)],n3,bk)
    # ---- 段：斜路に石の踏み面を載せる（歩く面は斜路。見える段はその±半段）
    def steps(s,a,b,w,mat='stone',rise=.18,under=None,wob=0):
        """a(x,z,y) から b(x,z,y) へ。under は下の面の深さ（None なら地面へ埋める 0.5m）"""
        if a[2]>b[2]: a,b=b,a
        d=np.array(b[:2],float)-a[:2]; L=np.hypot(*d); d/=L; nn=np.array([-d[1],d[0]]); H=b[2]-a[2]; n=max(1,int(round(H/rise))); r=H/n; t=L/n; dp=under if under is not None else .5
        for i in range(n):
            y1=a[2]+r*(i+.5); y0=y1-r; u0,u1=t*i,t*(i+1); p=lambda u,v,y: V(a[0]+d[0]*u+nn[0]*v,y,a[1]+d[1]*u+nn[1]*v); h=w/2
            s.quad([p(u0,-h,y1),p(u1,-h,y1),p(u1,h,y1),p(u0,h,y1)],(0,1,0),mat); s.quad([p(u0,-h,y0),p(u0,h,y0),p(u0,h,y1),p(u0,-h,y1)],(-d[0],0,-d[1]),mat)
            for sg in(-1,1): s.quad([p(u0,sg*h,y0-dp),p(u1,sg*h,y0-dp+(r if under is not None else 0)),p(u1,sg*h,y1),p(u0,sg*h,y1)],(nn[0]*sg,0,nn[1]*sg),mat)
        if under is not None:
            q=lambda u,v,y: V(a[0]+d[0]*u+nn[0]*v,y,a[1]+d[1]*u+nn[1]*v); h=w/2; s.quad([q(0,-h,a[2]-dp),q(L,-h,b[2]-dp),q(L,h,b[2]-dp),q(0,h,a[2]-dp)],(d[0]*H,-L,d[1]*H),mat)
    # ---- 迫り（半円か扁平）。a→b の間、奥行 dep、立ち上がり y0、頂 y1、上の塊の天辺 top
    def arch(s,a,b,dep,y0,y1,top,mat='masonry',n=10,rim='stone',inner=True):
        a=np.array(a,float); b=np.array(b,float); L=np.hypot(*(b-a)); d=(b-a)/L; nn=np.array([-d[1],d[0]]); p=lambda u,y,k: V(a[0]+d[0]*u+nn[0]*k,y,a[1]+d[1]*u+nn[1]*k); q=[(L*(1-math.cos(math.pi*i/n))/2,y0+(y1-y0)*math.sin(math.pi*i/n)) for i in range(n+1)]
        for (u0,v0),(u1,v1) in zip(q[:-1],q[1:]):
            for k,sg in((-dep/2,-1),(dep/2,1)): s.quad([p(u0,v0,k),p(u1,v1,k),p(u1,top,k),p(u0,top,k)],(nn[0]*sg,0,nn[1]*sg),mat)
            m=V(a[0]+d[0]*L/2,y0,a[1]+d[1]*L/2)-p((u0+u1)/2,(v0+v1)/2,0); s.quad([p(u0,v0,-dep/2),p(u1,v1,-dep/2),p(u1,v1,dep/2),p(u0,v0,dep/2)],m,rim)
    # ---- 書き出し
    def data(s,order):
        P=[];N=[];U=[];I=[];g=[];k=0;i0=0
        for m in sorted(s.P,key=lambda m:order.index(m)):
            b=s.P[m]; P+=b[0]; N+=b[1]; U+=b[2]; f=np.array(b[3])+k; I.append(f.ravel()); g.append([m,i0,int(f.size)]); i0+=f.size; k+=b[4]
        P=np.array(P)-s.o; return P.astype('<f4'),np.array(N),np.array(U),np.concatenate(I),g
    def meta(s):
        r=lambda v: round(float(v),3); ox,oy,oz=s.o
        return [dict(x=r(c['x']-ox),z=r(c['z']-oz),r=r(c['r']),h=r(c['h']-oy),b=r(c['b']-oy)) if 'r' in c else dict(x=r(c['x']-ox),z=r(c['z']-oz),w=r(c['w']),l=r(c['l']),a=round(c['a'],4),h=r(c['h']-oy),b=r(c['b']-oy)) for c in s.col],[dict(x=r(c['x']-ox),z=r(c['z']-oz),a=round(c['a'],4),w=r(c['w']),l=r(c['l']),y0=r(c['y0']-oy),y1=r(c['y1']-oy)) for c in s.plat]
