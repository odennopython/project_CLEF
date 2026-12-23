"""道の通し歩き（焼く前の JSON から。ゲームの world.js の move と ground と同じ当たりの式）。敵・仕掛け・細かい地面・満ち潮だけの物は見ない。
  python aruku.py <地面.npz> <oto の JSON> [地方]   → 詰まった所（道・世界座標・当たっている部品）"""
import json,math,sys,collections,os; import numpy as np
C=os.path.abspath(os.path.dirname(__file__)+'/../../..'); REG=sys.argv[3] if len(sys.argv)>3 else 'oto'
h=np.load(sys.argv[1])['h'].tolist(); K=json.load(open(C+'/design/kit.json'))['modules']; E=json.load(open(C+'/game/assets/env.json'))
_L=open(C+'/tools/pack_world.py').read().split('\n'); _a=next(i for i,l in enumerate(_L) if l.startswith('ENV=')); _b=next(i for i,l in enumerate(_L) if l.startswith('# ---- 拠点')); _d=[l for l in _L[:_a] if l.startswith(('pc=','wc=','pc,','wc,'))]
_g=dict(KIT=json.load(open(C+'/design/kit.json')),ROOT=C,load=lambda f,d=None:json.load(open(f)) if os.path.exists(f) else d,json=json,os=os,math=math,np=np); exec('\n'.join(_d+_L[_a:_b]),_g); MOD=_g['MOD']   # env の部品（門・壁・柱）の当たりも、pack_world と同じ表で
def raw(x,z):
    u,v=(x+2560)/2,(z+2560)/2; i,j=int(u),int(v); f,g=u-i,v-j; A,B,D,F=h[j][i],h[j][i+1],h[j+1][i],h[j+1][i+1]; return A+(B-A)*f+(D-A)*g if f+g<1 else F+(D-F)*(1-f)+(B-F)*(1-g)
G=collections.defaultdict(lambda:([],[]))
def put(L,k,o,R):
    for a in range(int((o[0]-R)//4),int((o[0]+R)//4)+1):
        for b in range(int((o[1]-R)//4),int((o[1]+R)//4)+1): G[(a,b)][k].append(o)
for f in(sys.argv[2],C+f'/design/regions/{REG}_ume.json',C+f'/design/regions/{REG}_michi_ume.json'):
    if not os.path.exists(f): continue
    for s in json.load(open(f))['sites']:
        y0=raw(s['x'],s['z'])
        for b in s.get('build') or []:
            m=MOD.get(b['m']) or {}; sc=b.get('s',1); a=b.get('a',0); ca,sa=math.cos(a),math.sin(a); X,Z=s['x']+b.get('x',0),s['z']+b.get('z',0)
            if b.get('tide')=='high' or max(abs(X),abs(Z))>2540: continue
            Y=y0+b['y'] if b.get('y') is not None else raw(X,Z)-b.get('sink',0); T=lambda p:(X+(p.get('x',0)*ca+p.get('z',0)*sa)*sc,Z+(-p.get('x',0)*sa+p.get('z',0)*ca)*sc)
            for p in m.get('col') or []:
                if sc<p.get('min',0): continue
                x,z=T(p); aa=a+p.get('a',0); top=Y+p.get('h',9)*sc; bot=Y+p.get('b',-3)*sc
                if 'r' in p: put(0,0,(x,z,p['r']*sc,0,0,1,0,top,bot,b['m'],s['id']),p['r']*sc+1)
                else: w,l=p['w']*sc,p['l']*sc; put(0,0,(x,z,0,w,l,math.cos(aa),math.sin(aa),top,bot,b['m'],s['id']),math.hypot(w,l)+1)
            for p in m.get('plat') or []:
                x,z=T(p); aa=a+p.get('a',0); w,l=p['w']*sc,p['l']*sc; put(0,1,(x,z,w,l,math.cos(aa),math.sin(aa),Y+p['y0']*sc,Y+p['y1']*sc),math.hypot(w,l))
def ground(x,z,y):
    g=raw(x,z); pl=False
    for X,Z,w,l,c,s,y0,y1 in G[(int(x//4),int(z//4))][1]:
        dx,dz=x-X,z-Z; lx,lz=dx*c-dz*s,dx*s+dz*c
        if abs(lx)>w or abs(lz)>l: continue
        q=y0+(y1-y0)*(lz/l*.5+.5)
        if q<y+.9 and q>g: g=q; pl=True
    return g,pl
def move(p,dx,dz,r=.35):
    y0=p[1]; hit=None
    def step(ax,az):
        d=math.hypot(ax,az); g0,_=ground(p[0],p[2],y0); g,pl=ground(p[0]+ax,p[2]+az,y0)
        if g-g0>d*1.25+.02 and g>y0-.3 and not(pl and g-y0<.5): return False
        p[0]+=ax; p[2]+=az; return True
    if not step(dx,dz): hit='坂'; step(dx,0); step(0,dz)
    for k in range(1):
        for X,Z,R,w,l,c,s,top,bot,m,sid in G[(int(p[0]//4),int(p[2]//4))][0]:
            if p[1]>top or p[1]+1.7<bot: continue
            dx_,dz_=p[0]-X,p[2]-Z
            if R:
                d=math.hypot(dx_,dz_)
                if 1e-4<d<R+r: p[0]=X+dx_/d*(R+r); p[2]=Z+dz_/d*(R+r); hit=(m,sid)
                continue
            lx,lz=dx_*c-dz_*s,dx_*s+dz_*c; qx,qz=min(max(lx,-w),w),min(max(lz,-l),l); ex,ez=lx-qx,lz-qz; d=math.hypot(ex,ez)
            if d>=r: continue
            hit=(m,sid)
            if d<1e-4:
                if w-abs(lx)<l-abs(lz): lx=math.copysign(w+r,lx)
                else: lz=math.copysign(l+r,lz)
            else: lx,lz=qx+ex/d*r,qz+ez/d*r
            p[0]=X+lx*c+lz*s; p[2]=Z-lx*s+lz*c
    p[1]=ground(p[0],p[2],p[1])[0]; return hit
stuck=[]; tot=0
for k,P in json.load(open(C+'/build/roads.json'))['roads'].items():
    if not k.startswith(REG): continue
    p=[P[0][0],0,P[0][1]]; p[1]=ground(p[0],p[2],P[0][2]+1)[0]; i=1
    L=[]; 
    for a,b in zip(P,P[1:]):
        d=math.dist(a[:2],b[:2]); n=max(1,int(d/1.5)); L+=[(a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n,a[2]+(b[2]-a[2])*t/n) for t in range(1,n+1)]; tot+=d
    n=0
    while n<len(L):
        best=1e9; still=0; side=0; hit=None; off=0
        for t in range(400):   # この点へ 1.2m まで近づく。動けなければ左右へよけてみる
            tx,tz,_=L[n]; dx,dz=tx-p[0],tz-p[2]; d=math.hypot(dx,dz)
            if d<1.2: break
            if d<best-.05: best=d; still=0
            else: still+=1
            if still>14: side=1 if side<=0 else -1; off=34; still=0
            a=math.atan2(dx,dz)+(1.35*side if off>0 else 0); off-=1; q=move(p,math.sin(a)*.12,math.cos(a)*.12); hit=q or hit
        else:
            stuck.append((k,round(p[0]),round(p[1],1),round(p[2]),hit)); n=min(n+3,len(L)-1) if n<len(L)-1 else len(L); 
            if n<len(L): p=[L[n][0],0,L[n][1]]; p[1]=ground(p[0],p[2],L[n][2]+1.2)[0]
            continue
        n+=1
print('歩いた道',round(tot),'m　詰まり',len(stuck)); c=collections.Counter(str(s[4]) for s in stuck); print(c.most_common(12)); json.dump(stuck,open('/tmp/claude-0/s/678062605581/scratchpad/aruku_%s.json'%os.path.basename(sys.argv[2]).split('.')[0],'w'),ensure_ascii=False); [print(s) for s in stuck[:12]]
