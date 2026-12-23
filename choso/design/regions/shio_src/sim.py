"""大きな拠点を 0.5m 格子で歩く。game.js と同じ規則（傾き1.25、段差0.1mごと、水深1.3mで溺れる、足場は足もと+0.9mまで）"""
import numpy as np, math
from collections import deque
from lib import COL,PLAT,DIM,w2
import terrain as T
LOW,HIGH=-.55,2.75
class Sim:
    def __init__(s,h,sites,box,cell=.5,r=.34):
        s.h=h;s.sites=sites;s.x0,s.x1,s.z0,s.z1=box;s.c=cell;s.nx=int((s.x1-s.x0)/cell)+1;s.nz=int((s.z1-s.z0)/cell)+1;s.r=r
        X,Z=np.meshgrid(s.x0+np.arange(s.nx)*cell,s.z0+np.arange(s.nz)*cell);s.G=T.raw(h,X,Z);s.pieces=[]
        for q in sites:
            d=q.d
            for b in d['build']:
                x,z=d['x']+b['x'],d['z']+b['z'];y=b['_y'] if '_y' in b else float(T.raw(h,x,z))-b.get('sink',0);s.pieces.append((b['m'],x,z,b.get('a',0),b.get('s',1),y,b.get('float',False),b))
        s.gates=[(g['id'],d.d['x']+g['x'],d.d['z']+g['z'],g['a'],g['w'],g['open']) for d in sites for g in d.d['gates']]
    def build(s,tide,open_):
        """塞ぐ物と足場を格子へ焼く"""
        s.tide=tide;s.bl={};s.pl={};s.P=[]
        def rast(cx,cz,a,w,l,fn,pad):
            R=math.hypot(w,l)+pad;c,sn=math.cos(a),math.sin(a)
            for j in range(max(0,int((cz-R-s.z0)/s.c)),min(s.nz,int((cz+R-s.z0)/s.c)+2)):
                for i in range(max(0,int((cx-R-s.x0)/s.c)),min(s.nx,int((cx+R-s.x0)/s.c)+2)):
                    X=s.x0+i*s.c-cx;Z=s.z0+j*s.c-cz;lx=X*c-Z*sn;lz=X*sn+Z*c;fn(j*s.nx+i,lx,lz)
        for m,x,z,a,sc,y,fl,b in s.pieces:
            if b.get('tide') and (b['tide']=='high')!=(tide>1):continue
            if fl: y=max(y,tide-.1)
            for q in COL.get(m,[]):
                cx,cz=w2(x,z,a,q['x']*sc,q['z']*sc);t=y+q['h']*sc;bo=y+q['b']*sc
                if 'r' in q:
                    R=q['r']*sc+s.r;rast(cx,cz,0,R,0,lambda k,lx,lz:(s.bl.setdefault(k,[]).append((t,bo)) if lx*lx+lz*lz<R*R else None),0)
                else:
                    w,l=q['w']*sc,q['l']*sc
                    def f(k,lx,lz):
                        ex=max(abs(lx)-w,0);ez=max(abs(lz)-l,0)
                        if ex*ex+ez*ez<s.r*s.r:s.bl.setdefault(k,[]).append((t,bo))
                    rast(cx,cz,a+q.get('a',0),w,l,f,s.r)
            pls=PLAT.get(m,[]) if m!='hulk' else [dict(x=0,z=0,a=0,w=2.5/1.28,l=7.9/1.28,y0=.22/sc,y1=.22/sc)]
            for q in pls:
                cx,cz=w2(x,z,a,q['x']*sc,q['z']*sc);n=len(s.P);s.P.append((cx,cz,a+q['a'],q['w']*sc,q['l']*sc,y+q['y0']*sc,y+q['y1']*sc))
                rast(cx,cz,a+q['a'],q['w']*sc,q['l']*sc,lambda k,lx,lz:s.pl.setdefault(k,[]).append(n) if abs(lx)<q['w']*sc+.6 and abs(lz)<q['l']*sc+.6 else None,.7)
        s.gc={}
        for id,x,z,a,w,o in s.gates:
            if id in open_ or (o=='tide:high' and tide>1) or (o=='tide:low' and tide<1):continue
            y=float(T.raw(s.h,x,z));rast(x,z,a,w/2,.3,lambda k,lx,lz:s.bl.setdefault(k,[]).append((y+6,y-4)) if abs(lx)<w/2+s.r and abs(lz)<.3+s.r else None,s.r)
    def surf(s,x,z,y,k):
        g=float(T.raw(s.h,x,z)) if s._exact else None
        for n in s.pl.get(k,()):
            cx,cz,a,w,l,y0,y1=s.P[n];X=x-cx;Z=z-cz;c,sn=math.cos(a),math.sin(a);lx=X*c-Z*sn;lz=X*sn+Z*c
            if abs(lx)<=w+.02 and abs(lz)<=l+.02:
                p=y0+(y1-y0)*(lz+l)/(2*l)
                if p<y+.9 and p>g:g=p
        return g
    def walk(s,start,y=None,trap=False):
        """到達できる (格子→高さの一覧)。start は一点か点の一覧。trap=True なら、入口へ戻れない所を s.stuck に入れる"""
        s._exact=True;c=s.c;nx=s.nx;G=s.G;Gf=G.ravel();lim=1.25*c+.02;st=start if isinstance(start,list) else [start]
        seen={};ys=[];ks=[];rev=[];Q=deque();dist={};out={};s.prev={}
        def add(k,yy,d):
            n=(k,round(yy*4))
            if n in seen:return seen[n]
            seen[n]=len(ys);ys.append(yy);ks.append(k);rev.append([]);out.setdefault(k,[]).append(yy);dist.setdefault(k,d);Q.append(seen[n]);return seen[n]
        for p in st:
            i=round((p[0]-s.x0)/c);j=round((p[1]-s.z0)/c);k=j*nx+i;yy=s.surf(p[0],p[1],y if y is not None else 99,k)
            if s.tide-yy<=1.3 and not any(yy<=t and yy+1.7>=bo for t,bo in s.bl.get(k,())):add(k,yy,0.)
        ns=len(ys)
        while Q:
            u0=Q.popleft();k=ks[u0];y=ys[u0];d0=dist[k];i=k%nx;j=k//nx
            for di,dj in((1,0),(-1,0),(0,1),(0,-1)):
                a=i+di;b=j+dj
                if not(0<=a<nx and 0<=b<s.nz):continue
                q=b*nx+a
                if q in s.pl or k in s.pl:
                    yy=y;ok=True;X=s.x0+i*c;Z=s.z0+j*c
                    for t in range(1,6):
                        u=s.surf(X+di*c*t/5,Z+dj*c*t/5,yy,q if t>2 else k)
                        g0=float(T.raw(s.h,X+di*c*(t-1)/5,Z+dj*c*(t-1)/5));g1=float(T.raw(s.h,X+di*c*t/5,Z+dj*c*t/5))
                        if u-yy>(.129 if abs(u-g1)<1e-3 and abs(yy-g0)<1e-3 else .145) and not(abs(u-g1)>1e-3 and u-y<.5):ok=False;break
                        yy=u
                    if not ok:continue
                else:
                    yy=float(Gf[q])
                    if yy-y>lim:continue
                if s.tide-yy>1.3:continue
                if any(yy<=t and yy+1.7>=bo for t,bo in s.bl.get(q,())):continue
                nw=(q,round(yy*4)) not in seen;n=add(q,yy,d0+c);rev[n].append(u0)
                if nw:s.prev.setdefault(q,k)
        s.dist=dist;s.out=out;s.stuck=[]
        if trap:
            ok=[False]*len(ys);Q=deque(range(ns))
            for n in range(ns):ok[n]=True
            while Q:
                n=Q.popleft()
                for m in rev[n]:
                    if not ok[m]:ok[m]=True;Q.append(m)
            SL=np.hypot(*np.gradient(G,c)).ravel()
            s.stuck=[(s.x0+(ks[n]%nx)*c,s.z0+(ks[n]//nx)*c,ys[n]) for n in range(len(ys)) if not ok[n] and not(abs(ys[n]-Gf[ks[n]])<.05 and SL[ks[n]]>1.1)]
        return out
    def at(s,x,z,y=None,rad=1.0):
        """その場所（高さ y 付近）に着けるか。着ければ道のり"""
        best=None;R=int(rad/s.c);i=round((x-s.x0)/s.c);j=round((z-s.z0)/s.c)
        for b in range(j-R,j+R+1):
            for a in range(i-R,i+R+1):
                k=b*s.nx+a
                if 0<=a<s.nx and k in s.out and (y is None or any(abs(v-y)<.8 for v in s.out[k])):best=min(1e9 if best is None else best,s.dist[k])
        return best
    def trace(s,x,z,ox=0,oz=0,rad=1.5,step=16):
        i=round((x-s.x0)/s.c);j=round((z-s.z0)/s.c);R=int(rad/s.c);c=[b*s.nx+a for b in range(j-R,j+R+1) for a in range(i-R,i+R+1) if b*s.nx+a in s.out]
        if not c:return None
        k=min(c,key=lambda q:s.dist[q]);p=[k]
        while k in s.prev and len(p)<9000:k=s.prev[k];p.append(k)
        return [(round(s.x0+(q%s.nx)*s.c-ox),round(s.z0+(q//s.nx)*s.c-oz),round(s.out[q][0],1)) for q in p[::-step]]
    def draw(s,path,layers,sc=4,title=''):
        """layers=[(out,color)]。整地・部品・敵・品を重ねた平面図"""
        from PIL import Image,ImageDraw
        G=s.G;gz,gx=np.gradient(G,s.c);sh=np.clip(.8-gx*.5+gz*.35,.3,1.3)[...,None];C=np.zeros(G.shape+(3,))
        for lo,hi,col in((-99,-1.85,(.05,.12,.25)),(-1.85,1.45,(.42,.58,.62)),(1.45,2.4,(.78,.78,.5)),(2.4,4.2,(.74,.70,.58)),(4.2,8,(.66,.56,.42)),(8,99,(.8,.72,.62))):C[(G>=lo)&(G<hi)]=col
        C=C*sh
        for out,col in layers:
            m=np.zeros(G.size,bool);m[list(out)]=True;m=m.reshape(G.shape)[...,None];C=np.where(m,C*.55+np.array(col)*.45,C)
        im=Image.fromarray((np.clip(C,0,1)*255).astype(np.uint8)).resize((int(s.nx*s.c*sc),int(s.nz*s.c*sc)),0);d=ImageDraw.Draw(im,'RGBA');f=lambda X,Z:((X-s.x0)*sc,(Z-s.z0)*sc)
        ox,oz=s.sites[0].d['x'],s.sites[0].d['z']
        for X in range(int((s.x0-ox)//20+1)*20,int(s.x1-ox),20):a=f(X+ox,s.z0);d.line([a,f(X+ox,s.z1)],fill=(0,0,0,40));d.text((a[0]+1,1),str(X),fill=(255,255,255,255))
        for Z in range(int((s.z0-oz)//20+1)*20,int(s.z1-oz),20):a=f(s.x0,Z+oz);d.line([a,f(s.x1,Z+oz)],fill=(0,0,0,40));d.text((1,a[1]+1),str(Z),fill=(255,255,255,255))
        for m,x,z,a,k,y,fl,b in s.pieces:
            w,_,l=DIM[m];w*=k/2;l*=k/2;P=[f(*w2(x,z,a,u,v)) for u,v in((-w,-l),(w,-l),(w,l),(-w,l))];col=(60,150,255,150) if fl else (120,80,40,130) if m in PLAT and PLAT[m] else (30,30,30,120);d.polygon(P,fill=col,outline=(0,0,0,200));p0=f(x,z);p1=f(*w2(x,z,a,0,l));d.line([p0,p1],fill=(255,255,255,160))
        for _,x,z,a,w,o in s.gates:d.line([f(*w2(x,z,a,-w/2,0)),f(*w2(x,z,a,w/2,0))],fill=(255,0,0,255) if o!='tide:high' else (255,255,255,255),width=4)
        for q in s.sites:
            for e in q.d['foes']:u,v=f(q.d['x']+e['x'],q.d['z']+e['z']);d.ellipse([u-5,v-5,u+5,v+5],fill={'low':(0,220,255,255),'high':(200,120,255,255)}.get(e.get('tide'),(255,80,40,255)),outline=(0,0,0,255));d.text((u+6,v-6),e['k'],fill=(255,255,255,255))
            for e in q.d['items']:u,v=f(q.d['x']+e['x'],q.d['z']+e['z']);d.rectangle([u-4,v-4,u+4,v+4],fill=(255,240,0,255),outline=(0,0,0,255))
            if 'bell' in q.d:u,v=f(q.d['x']+q.d['bell']['x'],q.d['z']+q.d['bell']['z']);d.ellipse([u-7,v-7,u+7,v+7],fill=(255,200,0,255),outline=(0,0,0,255))
        im.save(path)
