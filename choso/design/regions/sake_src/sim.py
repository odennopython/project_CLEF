from lib import *
from PIL import Image, ImageDraw, ImageFont
FONT=lambda n:ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',n)
KL=4
class Sim:
    def __init__(s,site,res=1.0):
        s.S=site; R=max([site.r]+[math.hypot(o['x'],o['z'])+4 for o in site.build+site.spaces+site.mech]+[math.hypot(*e)+4 for e in site.entry]); s.R=R=math.ceil(R)+4; s.res=res; n=int(2*R/res)+1; s.n=n
        c=np.arange(n)*res-R; s.X,s.Z=np.meshgrid(c,c); wx=s.X+site.x; wz=s.Z+site.z
        s.G=map_coordinates(W['h'],[(wz+H)/2,(wx+H)/2],order=1,mode='nearest')
        a=[np.clip(((wz+H)/8+.5).astype(int),0,640),np.clip(((wx+H)/8+.5).astype(int),0,640)]; s.lev=[LOWA[a[0],a[1]].copy(),HIGHA[a[0],a[1]].copy()]
        for m in site.mech:
            if m['type']=='basin': q=s.inside(m); s.lev[0][q]=m['low']; s.lev[1][q]=m['high']
        s.G=s.G.astype(np.float32); s.tide=[s.build(t) for t in (0,1)]
    def loc(s,o): dx=s.X-o['x']; dz=s.Z-o['z']; a=o.get('a',0); return dx*math.cos(a)-dz*math.sin(a),dx*math.sin(a)+dz*math.cos(a)
    def inside(s,m,g=0):
        if m.get('rect'): x,z=s.loc(m); return (abs(x)<m['rect'][0]+g)&(abs(z)<m['rect'][1]+g)
        return np.hypot(s.X-m['x'],s.Z-m['z'])<m['r']+g
    def gy(s,x,z): return T(s.S.x+x,s.S.z+z)
    def ymod(s,b): return b['_y'] if '_y' in b else s.gy(b['x'],b['z'])-b.get('sink',0)
    def deck(s,m,t):
        p=m.get('high' if t else 'low') or [m['x'],m['z']]; x,z=p[0],p[1]; a=p[3] if len(p)>3 else m.get('a',0); g=s.gy(x,z); i=int(round((z+s.R)/s.res)),int(round((x+s.R)/s.res)); i=[min(max(v,0),s.n-1) for v in i]; lv=s.lev[t][i[0],i[1]]
        y=p[2] if len(p)>2 and p[2] is not None else max(g+.55,lv-.1)+.22
        w,l=m.get('deck') or (1.953*m['s'],6.17*m['s']); return dict(x=x,z=z,a=a,w=w,l=l,y=y)
    def build(s,t,shut=False):
        S=s.S; L=[]; own=np.full(s.G.shape,-1,np.int16)
        def add(o,w,l,y0,y1,tag=None):
            x,z=s.loc(o); q=(abs(x)<=w+.05)&(abs(z)<=l+.05); L.append((np.where(q,y0+(y1-y0)*(z+l)/(2*l) if y0!=y1 else y0,np.nan),tag))
        for b in S.build:
            sc=b.get('s',1); 
            for p in plats(b['m']):
                X,Z=rot(p['x']*sc,p['z']*sc,b['a']); y=s.ymod(b); add(dict(x=b['x']+X,z=b['z']+Z,a=b['a']+p.get('a',0)),p['w']*sc,p['l']*sc,y+p['y0']*sc,y+p['y1']*sc)
        for i,m in enumerate(S.mech):
            if m['type']=='float': d=s.deck(m,t); add(d,d['w'],d['l'],d['y'],d['y'],i)
            if m['type']=='skin' and m['on'] in ('high','both')[:1+0]*(t==1)+('low',)*(t==0)+('both',): L.append((np.where(s.inside(m),m['y'],np.nan),None))
        P=[s.G]
        if L:
            A=np.stack([q[0] for q in L]); tg=np.array([-1 if q[1] is None else q[1] for q in L]); A=np.where(A<=s.G[None],np.nan,A); o=np.argsort(np.where(np.isnan(A),1e9,A),0)[:KL-1]; A2=np.take_along_axis(A,o,0); P=[s.G]+list(A2); TG=[own]+[np.where(np.isnan(a),-1,tg[k]) for a,k in zip(A2,o)]
        else: TG=[own]
        Y=np.stack(P).astype(np.float32); TG=np.stack(TG)
        ok=~np.isnan(Y); ok&=(s.lev[t][None]-Y)<1.2
        # 頭上：1.7m 未満の隙間は歩けない
        for i in range(len(Y)-1):
            for j in range(i+1,len(Y)): d=Y[j]-Y[i]; ok[i]&=~((d<1.7)&(d>.5))
        fr=ok.copy(); wide=ok.copy()
        def solid(o,c,y,sc=1):
            nonlocal fr,wide
            X,Z=rot(c.get('x',0)*sc,c.get('z',0)*sc,o.get('a',0)); q=dict(x=o['x']+X,z=o['z']+Z,a=o.get('a',0)); top=y+c.get('h',9)*sc; bot=y+c.get('b',-3)
            if c.get('r'): d=np.hypot(s.X-q['x'],s.Z-q['z'])-c['r']*sc
            else: x,z=s.loc(q); d=np.hypot(np.maximum(abs(x)-c['w']*sc,0),np.maximum(abs(z)-c['l']*sc,0))
            v=(Y<=top)&(Y+1.7>=bot); fr&=~((d<.36)[None]&v); wide&=~((d<.95)[None]&v)
        for b in S.build:
            if abs(b.get('rz',0))>1.2 or abs(b.get('rx',0))>1.2: continue
            y=s.ymod(b)
            for c in cols(b['m']): solid(b,c,y,b.get('s',1))
        s.nogate=fr.copy()
        if shut:
            for g in S.gates:
                if shut is not True and g['id'] not in shut: continue
                solid(g,dict(w=g['w']/2,l=.3,h=5),s.gy(g['x'],g['z']) if g.get('y') is None else g['y'])
        return Y,fr,wide,TG
    def edges(s,Y,fr):
        K,n,m=Y.shape; E=[]
        id=np.arange(K*n*m).reshape(K,n,m)
        for dj,di in((0,1),(1,0),(0,-1),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1)):
            d=math.hypot(di,dj)*s.res; a=(slice(max(0,-dj),n-max(0,dj)),slice(max(0,-di),m-max(0,di))); b=(slice(max(0,dj),n-max(0,-dj)),slice(max(0,di),m-max(0,-di)))
            Yb=Y[:,b[0],b[1]]; fb=fr[:,b[0],b[1]]; ib=id[:,b[0],b[1]]
            for i in range(K):
                ya=Y[i][a]; fa=fr[i][a]
                if not fa.any(): continue
                best=np.zeros(ya.shape,int); hb=Yb[0].copy()
                for j in range(1,K): q=(Yb[j]<ya+.9)&(Yb[j]>hb); best[q]=j; hb[q]=Yb[j][q]
                ft=np.take_along_axis(fb,best[None],0)[0]; it=np.take_along_axis(ib,best[None],0)[0]; up=hb-ya
                ok=fa&ft&~((up>d*1.25+.02)&(up>-.3))&(up>-8)
                # 面の継ぎ目の段は 0.5m まで
                ok&=~((best!=i)&(best>0)&(up>.5)&~(np.nan_to_num(abs(Yb[i]-hb),nan=9)<.5)); E.append((id[i][a][ok],it[ok]))
        return E
    def reach(s,shut=False,wide=False,back=False,toll=True):
        S=s.S; B=[s.build(t,shut) for t in (0,1)] if shut else s.tide; Off=[0,B[0][0].size]; src=[];dst=[]
        for t in (0,1):
            for a,b in s.edges(B[t][0],B[t][2 if wide else 1]): src.append(a+Off[t]); dst.append(b+Off[t])
        ch=[(m['x'],m['z']) for m in S.mech if m['type']=='chime']+([(S.bell['x'],S.bell['z'])] if S.bell else [])
        def nodes(t,mask): return np.nonzero((B[t][1]&mask).ravel())[0]+Off[t]
        n=s.n
        if toll:
            for cx,cz in ch:
                q=np.hypot(s.X-cx,s.Z-cz)<2.6; A=nodes(0,q[None]); C=nodes(1,q[None])
                if len(A) and len(C): src+= [np.repeat(A,1),np.full(1,C[0]),np.full(len(A),A[0]),]; dst+=[np.full(len(A),C[0]),np.array([A[0]]),A]; src.append(C);dst.append(np.full(len(C),C[0])); src.append(np.full(len(C),C[0]));dst.append(C)
            if ch or S.k.get('ride'):
                for i,m in enumerate(S.mech):
                    if m['type']!='float': continue
                    A=nodes(0,B[0][3]==i); C=nodes(1,B[1][3]==i)
                    if len(A) and len(C): src+=[A,np.array([C[0]]),np.full(len(A),A[0]),C,np.full(len(C),C[0])]; dst+=[np.full(len(A),C[0]),np.array([A[0]]),A,np.full(len(C),C[0]),C]
        st=[]
        for ex,ez in S.entry:
            for t in (0,1): st+=list(nodes(t,(np.hypot(s.X-ex,s.Z-ez)<2.2)[None]))
        M=Off[1]+B[1][0].size; src.append(np.full(len(st),M)); dst.append(np.array(st,int)); a=np.concatenate(src); b=np.concatenate(dst)
        if back: a,b=b,a; k=a!=M; a,b=np.r_[a,np.full(len(st),M)],np.r_[b,np.array(st,int)]
        g=coo_matrix((np.ones(len(a),np.int8),(a,b)),shape=(M+1,M+1)).tocsr(); o,s.pred=breadth_first_order(g,M,return_predecessors=True); s.M=M; s.Off=Off[1]; v=np.zeros(M+1,bool); v[o]=True; s.starts=len(st)
        return v[:Off[1]].reshape(B[0][0].shape),v[Off[1]:M].reshape(B[1][0].shape)
    def snap(s,x,z,t,mask,rmax=7,depth=.6,avoid=(),deep=False):
        Y,fr,wd,_=s.tide[t]; ok=(~np.isnan(Y) if deep else wd)&mask&((s.lev[t][None]-Y)<depth); d=np.hypot(s.X-x,s.Z-z)
        for a in avoid: d=d+20*(np.hypot(s.X-a[0],s.Z-a[1])<1.5)
        d=np.where(ok,d[None],1e9); i=np.unravel_index(np.argmin(d),d.shape); return (None if d[i]>rmax else (float(s.X[i[1],i[2]]),float(s.Z[i[1],i[2]]),float(Y[i])))
def trace(S,t,x,z,last=14):
    m=S.sim; v=m.reach(); Y=m.tide[t][0]; d=np.hypot(m.X-x,m.Z-z)[None]+99*(~v[t]); k=int(np.argmin(d)); K,n,_=Y.shape; i=k+t*m.Off; out=[]
    while i>=0 and i!=m.M:
        tt=int(i>=m.Off); q=i-tt*m.Off; l,j,c=np.unravel_index(q,m.tide[tt][0].shape); out.append(('引満'[tt],int(l),float(m.X[j,c]),float(m.Z[j,c]),round(float(m.tide[tt][0][l,j,c]),2))); i=int(m.pred[i])
    for o in out[:last]: print('   ',o)
def check(site,res=1.0):
    S=site
    if S.k.get('auto_ent'):
        import dsl; dsl.autoent(S)
    m=Sim(S,res); err=[]; info={}
    v=m.reach(); w=m.reach(wide=True); bk=m.reach(back=True); info['starts']=m.starts
    if not m.starts: err.append('入口が立てない場所')
    full=[v[0],v[1]]; other=[m.tide[0][1],m.tide[1][1]]
    fp=lambda t,x,z,V,r=2.5,y=None: bool((V[t]&(np.hypot(m.X-x,m.Z-z)<r)[None]&((abs(m.tide[t][0]-y)<1.2) if y is not None else True)).any())
    vs=m.reach(shut=True) if S.gates else v
    for q in S.spaces:
        for t,c in ((0,'L'),(1,'H')):
            y=q.get('_y',m.gy(q['x'],q['z']) if q['at']=='L' else None); r_=fp(t,q['x'],q['z'],v,y=y)
            if c in q['at'] and not r_: err.append(f"{q['id']} {q['name']}：{'引き満ち'[t*2:t*2+2]}で届かない")
            elif c in q['at'] and not fp(t,q['x'],q['z'],bk,y=y): err.append(f"{q['id']} {q['name']}：{'引き満ち'[t*2:t*2+2]}で戻れない")
            elif c in q['at'] and not fp(t,q['x'],q['z'],w,y=y): info.setdefault('狭い',[]).append(q['id']+c)
            if c not in q['at'] and fp(t,q['x'],q['z'],vs,r=1.6,y=y): err.append(f"{q['id']} {q['name']}：{'引き満ち'[t*2:t*2+2]}で行けてしまう")
    if S.gates and S.kind in('legacy','dungeon'):
        lost=[q['id'] for q in S.spaces if any(c in q['at'] and not fp(t,q['x'],q['z'],vs,y=q.get('_y')) for t,c in((0,'L'),(1,'H')))]; info['扉を閉じると']=lost
        nt=m.reach(toll=False)
    # 扉：どちらの側から開くか、閉じたままだとどれだけ遠回りか
    if S.gates:
        ids=[g['id'] for g in S.gates]; opened=set(); info['扉']={}
        def side(g,V,q):
            X=g['x']+q*1.9*math.sin(g['a']); Z=g['z']+q*1.9*math.cos(g['a']); y=g.get('y',m.gy(X,Z)); return [bool((V[t]&(np.hypot(m.X-X,m.Z-Z)<1.5)[None]&(abs(m.tide[t][0]-y)<1.6)).any()) for t in(0,1)]
        def depth(g,q): # 入口からの歩数
            X=g['x']+q*1.9*math.sin(g['a']); Z=g['z']+q*1.9*math.cos(g['a']); y=g.get('y',m.gy(X,Z)); b=9999
            for t in(0,1):
                for l,j,c in zip(*np.nonzero(m.vv[t]&(np.hypot(m.X-X,m.Z-Z)<1.5)[None]&(abs(m.tide[t][0]-y)<1.6))):
                    i=int(np.ravel_multi_index((l,j,c),m.tide[t][0].shape)+t*m.Off); n=0
                    while i>=0 and i!=m.M and n<3000: i=int(m.pred[i]); n+=1
                    b=min(b,n); break
            return b
        for g in S.gates: # 初めは全部閉じて、浅い側・深い側を決める
            pass
        for _ in range(6):
            V=m.reach(shut=set(ids)-opened); m.vv=V; new=set()
            for g in S.gates:
                if g['id'] in opened: continue
                A,Bk=side(g,V,1),side(g,V,-1); o=g['open']
                if o=='inside':
                    if any(A) and any(Bk):
                        da,db=depth(g,1),depth(g,-1)
                        if da>db: g['a']=round((g['a']+math.pi)%(2*math.pi),3); da,db=db,da
                        info['扉'][g['id']]=f'浅い側{da}歩・開く側{db}歩'; new.add(g['id'])
                        if db-da<14: err.append(f"扉 {g['id']}：近道になっていない（{da}歩と{db}歩）")
                    elif any(A): g['a']=round((g['a']+math.pi)%(2*math.pi),3); new.add(g['id']); info['扉'][g['id']]='奥へ続く唯一の口（開く側しか届かない）'
                    elif any(Bk): new.add(g['id']); info['扉'][g['id']]='奥へ続く唯一の口（開く側しか届かない）'
                elif o.startswith('tide:'):
                    t=int(o.endswith('high')); 
                    if A[t] or Bk[t]: new.add(g['id']); info['扉'][g['id']]='両側から届く' if (any(A) and any(Bk)) else '奥を塞ぐ'
                elif any(A) or any(Bk): new.add(g['id']); info['扉'][g['id']]='両側から届く' if (any(A) and any(Bk)) else '奥を塞ぐ'
            if not new: break
            opened|=new
        for g in S.gates:
            if g['id'] not in opened: err.append(f"扉 {g['id']}（{g['open']}）：開ける側へ着けない")
    # 敵
    pl=[]
    for f in S.foes:
        t=1 if f.get('tide')=='high' else 0; t2=[t] if f.get('tide') else [0,1]; any_=np.ones(1,bool)[:,None,None]; bk=f.get('as',f['k']); dv=bk=='diver'; gi=bk=='giant'; q=m.snap(f['x'],f['z'],t2[-1],v[t2[-1]],avoid=pl,depth=1.0 if dv else .5) or ((dv or gi) and m.snap(f['x'],f['z'],t2[-1],any_,avoid=pl,depth=2.8,deep=True)) 
        if not q: err.append(f"敵 {f['k']} ({f['x']:.0f},{f['z']:.0f}) 置けない"); continue
        f['x'],f['z']=round(q[0],1),round(q[1],1); f['_yy']=q[2]; pl.append(q)
    for q in S.items:
        t=1 if q.get('tide')=='high' else 0; p=m.snap(q['x'],q['z'],t,v[t],rmax=5,depth=.9) or m.snap(q['x'],q['z'],1-t,v[1-t],rmax=5,depth=.9)
        if not p: err.append('品 '+q['name']+' 届かない'); continue
        q['x'],q['z']=round(p[0],1),round(p[1],1); q['_yy']=p[2]
    if S.bell:
        for f in S.foes:
            if math.hypot(f['x']-S.bell['x'],f['z']-S.bell['z'])<15: err.append(f"鐘から15m以内に敵 {f['k']}")
        t_=[fp(t,S.bell['x'],S.bell['z'],v) for t in(0,1)]
        if not all(t_): err.append('鐘に両方の潮で届かない '+str(t_))
        if T(S.x+S.bell['x'],S.z+S.bell['z'])<2.4 and S.R.id in('ashi','kuro'): err.append('鐘が陸の帯より低い')
    G={}
    for f in S.foes: G.setdefault(f['g'],[]).append(f)
    boss=any(f['k'].startswith('boss') for f in S.foes)
    for g,F in G.items():
        p=sum(PT.get(f.get('as',f['k']),0) for f in F)
        if p>CAP[S.level]: err.append(f"敵の点 {p}>{CAP[S.level]} 群{g}")
        if sum(f.get('as',f['k']) in('elite','giant') for f in F)>1: err.append(f'精鋭2体 群{g}')
        for g2,F2 in G.items():
            if g2>g:
                a,b=F[0].get('tide'),F2[0].get('tide')
                if a and b and a!=b: continue
                d=min(math.hypot(f['x']-q['x'],f['z']-q['z']) if abs(f.get('_yy',0)-q.get('_yy',0))<4 else 99 for f in F for q in F2)
                if d<12 and not S.k.get('chain'): info.setdefault('近い群れ',[]).append((g,g2,round(d)))
    m.v=v; S.sim=m; S.err=err; S.info=info; return err,info
def draw(S,out,px=880,labels=True):
    m=S.sim; ims=[]
    for t in (0,1):
        Y=np.nanmax(np.where(np.isnan(m.tide[t][0]),-99,m.tide[t][0]),0); g=m.G; gz,gx=np.gradient(g,m.res); sh=np.clip(.8-gx*.35+gz*.25,.3,1.25); rel=np.clip((Y-np.percentile(g,3))/(np.percentile(g,97)-np.percentile(g,3)+1),0,1)[...,None]
        c=(np.array([.50,.44,.36])*(1-rel)+np.array([.93,.9,.82])*rel)*sh[...,None]; dep=m.lev[t]-Y; q=dep>0; c[q]=c[q]*.45+np.array([.1,.42,.6])*.55; c[dep>1.2]=[.07,.17,.33]
        r=m.v[t].any(0); c[~r]*=.62; im=Image.fromarray((np.clip(c,0,1)*255).astype('u1')).resize((px,px),Image.BICUBIC); d=ImageDraw.Draw(im,'RGBA'); k=px/(2*m.R); U=lambda x,z:((x+m.R)*k,(z+m.R)*k)
        for me in S.mech:
            col={'basin':(80,160,255,60),'float':(255,180,60,200),'skin':(200,240,255,130),'vent':(255,90,30,150),'pour':(255,60,0,220),'mire':(90,60,30,150),'sound':(230,230,60,50),'chime':(255,255,0,255)}.get(me['type'],(160,120,255,60))
            if me['type']=='float': dk=m.deck(me,t); me2=dict(x=dk['x'],z=dk['z'],a=dk['a'],rect=[dk['w'],dk['l']])
            elif me['type']=='skin' and me['on']=='high' and t==0: continue
            else: me2=me
            if me2.get('rect'): d.polygon([U(me2['x']+rot(a*me2['rect'][0],b*me2['rect'][1],me2.get('a',0))[0],me2['z']+rot(a*me2['rect'][0],b*me2['rect'][1],me2.get('a',0))[1]) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],fill=col)
            elif me.get('p'): d.line([U(*p[:2]) for p in me['p']],fill=col,width=int(3*k))
            else: rr=max(me.get('r',1),.8)*k; u,v=U(me['x'],me['z']); d.ellipse([u-rr,v-rr,u+rr,v+rr],fill=col)
        for b in S.build:
            w,l=(KIT[b['m']]['size'][0]/2,KIT[b['m']]['size'][2]/2) if b['m'] not in EC else {'wall':(3,.7),'wallb':(3,.6),'pier':(.8,.8),'stub':(.8,.8),'arch':(5.6,.7),'archb':(5.6,.6),'tower':(5,5),'gate':(6.8,1.8),'house':(3.7,3),'shrine':(1.4,1),'grave':(.4,.2),'rock1':(1.5,1.2),'rock2':(2.2,1.7),'rock3':(.8,.7),'stack':(6,5.4),'cliff':(11,6),'wreck':(3.8,11),'hulk':(2.1,6),'tree':(1,1)}[b['m']]
            s_=b.get('s',1); w*=s_; l*=s_; d.polygon([U(b['x']+rot(p*w,q_*l,b['a'])[0],b['z']+rot(p*w,q_*l,b['a'])[1]) for p,q_ in((-1,-1),(1,-1),(1,1),(-1,1))],fill=(40,30,45,150) if b['m'] in EC or cols(b['m']) else (90,120,60,120),outline=(15,10,20,255))
        for g_ in S.gates: a=g_['a']; e=rot(g_['w']/2,0,a); d.line([U(g_['x']-e[0],g_['z']-e[1]),U(g_['x']+e[0],g_['z']+e[1])],fill=(255,0,255,255),width=5)
        for e in S.entry: u,v=U(*e); d.ellipse([u-7,v-7,u+7,v+7],outline=(0,255,0,255),width=3)
        for f in S.foes:
            if f.get('tide') and (f['tide']=='high')!=(t==1): continue
            u,v=U(f['x'],f['z']); d.ellipse([u-5,v-5,u+5,v+5],fill=(230,30,30,255)); d.text((u+5,v-6),f['k'][:7],fill=(255,170,170),font=FONT(11))
        for f in S.items: u,v=U(f['x'],f['z']); d.rectangle([u-4,v-4,u+4,v+4],fill=(255,225,0,255))
        if S.bell: u,v=U(S.bell['x'],S.bell['z']); d.polygon([(u,v-10),(u-9,v+7),(u+9,v+7)],fill=(255,240,120,255),outline=(0,0,0,255))
        for q in S.spaces: u,v=U(q['x'],q['z']); on='LH'[t] in q['at']; d.text((u-8,v-8),q['id'],fill=(255,255,255) if on else (150,150,160),font=FONT(17),stroke_width=2,stroke_fill=(0,0,0))
        d.text((6,4),f"{S.name} {'満ち潮' if t else '引き潮'}  {2*m.R:.0f}m四方",fill=(255,255,255),font=FONT(18),stroke_width=2,stroke_fill=(0,0,0)); ims.append(im)
    I=Image.new('RGB',(2*px+8,px)); I.paste(ims[0],(0,0)); I.paste(ims[1],(px+8,0)); I.save(out)
def sheet(L,out,px=430,cols=2):
    ims=[]
    for S in L: draw(S,'/tmp/claude-0/s/678062605581/scratchpad/outer/_t.png',px); ims.append(Image.open('/tmp/claude-0/s/678062605581/scratchpad/outer/_t.png').convert('RGB'))
    r=math.ceil(len(ims)/cols); I=Image.new('RGB',(cols*(2*px+16),r*(px+8)))
    for i,im in enumerate(ims): I.paste(im,((i%cols)*(2*px+16),(i//cols)*(px+8)))
    I.save(out)
def export(R,intro):
    out=dict(id=R.id,name=R.name,thesis=R.thesis,**intro,paths=R.paths,sites=[])
    for S in R.sites:
        Y=T(S.x,S.z); B=[]
        for b in S.build: b=dict(b); 
        for b in S.build:
            b=dict(b)
            if '_y' in b: b['y']=round(b.pop('_y')-Y,2)
            B.append(b)
        F=[{k:v for k,v in f.items() if k not in('g','_yy')}|{'y':round(f['_yy']-Y,2)} for f in S.foes if '_yy' in f]
        I=[{k:v for k,v in f.items() if k!='_yy'}|{'y':round(f['_yy']-Y,2)} for f in S.items if '_yy' in f]
        sp=[{k:v for k,v in q.items() if k!='_y'} for q in S.spaces]
        k=S.k; o=dict(id=S.id,name=S.name,kind=S.kind,x=S.x,z=S.z,r=S.r,level=S.level,groundY=round(Y,2),hook=k['hook'],idea=k['idea'],patterns=k.get('lp','').split(),avoids=k.get('ap','').split(),tide=None if not k.get('tide') else dict(low=k['tide'][0],high=k['tide'][1]),landmark=None if not k.get('mark') else dict(h=k['mark'][0],**{'from':k['mark'][1]}),ground=S.ground,build=B,foes=F,items=I,bell=S.bell,gates=S.gates,lights=S.lights,mech=S.mech,spaces=sp,links=S.links,entry=[list(e) for e in S.entry],story=k['story'])
        for q in('boss','after','warn','layer','est_min','clues'):
            if k.get(q): o[q]=k[q]
        if o['bell'] and k.get('warp'): o['bell']['warp']=True
        out['sites'].append(o)
    json.dump(out,open(f'{P}/design/regions/{R.id}.json','w'),ensure_ascii=False,separators=(',',':')); return out
def line(S,t,p,q,frame=0):
    m=S.sim; Y,fr,wd,_=m.tide[t]; n=int(math.hypot(q[0]-p[0],q[1]-p[1]))
    F=S.F; S.F=(0,0,frame)
    for i in range(n+1):
        x,z=S.L(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n); a,b=int(round(z+m.R)),int(round(x+m.R)); print('  ',i,(round(x),round(z)),[(round(float(Y[l,a,b])-S.Y,2),'o' if fr[l,a,b] else 'x','R' if m.v[t][l,a,b] else '') for l in range(len(Y)) if not np.isnan(Y[l,a,b])])
    S.F=F
