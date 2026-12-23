import json, math, hashlib, sys
sys.setrecursionlimit(5000)
ROOT='/home/user/project_CLEF/choso'; ARS={w['id']:w for w in json.load(open(ROOT+'/design/arsenal/weapons.json'))['items']}
DRAFT={s['id']:s for s in json.load(open('/tmp/claude-0/s/678062605581/scratchpad/kuro/draft.json'))['sites']}
SITES=[]; AL=dict(fui='kuro_fuigo',yuk='kuro_yukumi',kani='kuro_sunagani',hachi='kuro_hachi',hebi='kuro_yuhebi',ushi='kuro_hikiushi',tobi='kuro_tobi',tsuchi='kuro_tsuchi',ware='kuro_warekane',hai='kuro_haifuse',tako='kuro_tako',roku='kuro_rokkaku',kata='kuro_katawaku',hina='kuro_hinawa')
NAT={'rock1','rock2','rock3','basalt','slag','bones','salt_pillar','coral_a','coral_b','pine_dead','tree','cairn','crates'}
def jit(*k): return int(hashlib.md5(repr(k).encode()).hexdigest()[:6],16)/0xffffff*2-1
def B(txt,key=''):
    out=[]
    for n,t in enumerate(q.strip() for q in txt.replace('\n','|').split('|')):
        if not t: continue
        head,*fl=t.split(';'); m,rest=head.split(None,1); v=[float(u) for u in rest.split(',')]; b=dict(m=m,x=v[0],z=v[1],a=v[2] if len(v)>2 else 0.)
        if len(v)>3 and v[3]!=1: b['s']=v[3]
        if len(v)>4 and v[4]: b['sink']=v[4]
        if m in NAT: b['a']=round(b['a']+.12*jit(key,n,'a'),3); b['s']=round(b.get('s',1)*(1+.05*jit(key,n,'s')),2); b.setdefault('sink',{'basalt':.5,'rock1':.35,'rock2':.4,'slag':.15}.get(m,.08))
        for f in fl:
            f=f.strip()
            if f=='L': b['tide']='low'
            elif f=='H': b['tide']='high'
            elif f=='dark': b['dark']=True
            elif '=' in f: k,w=f.split('='); b[k]=float(w)
        out.append(b)
    return out
def run(m,P,step=None,s=1.,sink=.3,key='',skip=(),flip=0,wob=.05):
    """折れ線に沿って壁を並べる。skip は抜く番号（戸口）"""
    L=dict(wall=6.05,wallb=6.05,citywall=12,basalt=6,barricade=4.1,ice_wall=12,chain_post=5,pier=3).get(m,6)*s if step is None else step; out=[]; n=0
    for (x0,z0),(x1,z1) in zip(P,P[1:]):
        d=math.hypot(x1-x0,z1-z0); k=max(1,round(d/L)); a=math.atan2(-(z1-z0),x1-x0)+flip*math.pi
        for i in range(k):
            t=(i+.5)/k
            if n not in skip: out.append(dict(m=m,x=round(x0+(x1-x0)*t,2),z=round(z0+(z1-z0)*t,2),a=round(a+wob*jit(key,m,n),3),s=round(s*max(1,d/k/L if s*L*0==0 else 1)*(1+.03*jit(key,n)),2),sink=round(sink*(1+.4*jit(key,n,'k')),2)))
            n+=1
    return out
def F(txt):
    out=[]
    for t in (q.strip() for q in txt.replace('\n','|').split('|')):
        if not t: continue
        h,*fl=t.split(';'); k,p,*role=h.split(None,2); v=[float(u) for u in p.split(',')]; f=dict(k=AL.get(k,k),x=v[0],z=v[1],a=v[2] if len(v)>2 else 0.,role=role[0].strip() if role else '',pose='idle')
        for q in fl:
            q=q.strip()
            if q in('L','H'): f['tide']={'L':'low','H':'high'}[q]
            elif q in('sleep','kneel'): f['pose']=q
            elif q[:1]=='!': f['named']=q[1:]
            elif q[:2]=='y=': f['y']=float(q[2:])
        out.append(f)
    return out
def BT(t):
    out=[]; bs=t.strip().split('‖')
    for i,b in enumerate(bs):
        v=[q.strip() for q in b.strip().split('／')]; assert len(v)==4,(len(v),b); out.append(dict(at='近づく30秒' if i==0 else '山場' if i==1 else '静けさ',see=v[0],hear=v[1],feel=v[2],decide=v[3])); 
        if i==0: out[-1]['sec']=[0,30]
    return out
def IT(sid,L):
    out=[]
    for n,i in enumerate(L):
        k=i[0]; o=dict(id=f'{sid}_i{n+1}',kind=k)
        if k=='weapon': w=ARS[i[1]]; o.update(id='kuro_w_'+i[1],name=w['name'],text=w['text'],x=i[2],z=i[3]); r=i[4:]
        elif k=='echo': o.update(value=i[1],name=i[2],x=i[3],z=i[4]); r=i[5:]
        elif k=='charm': o.update(stat=i[1],name=i[2],text=i[3],x=i[4],z=i[5]); r=i[6:]
        elif k=='key': o.update(id=i[1],name=i[2],text=i[3],x=i[4],z=i[5]); r=i[6:]
        else: o.update(name=i[1],text=i[2],x=i[3],z=i[4]); r=i[5:]
        for q in r:
            if q in('L','H'): o['tide']={'L':'low','H':'high'}[q]
            elif isinstance(q,(int,float)): o['y']=q
        out.append(o)
    return out
def S(id,name,kind,x,z,r,hook,idea,low,high,story,beats,build,foes='',items=(),lp='',ap='',flat=None,y=None,ground=None,after=None,mech=(),bell=None,arena=None,lm=None,lights=(),gates=(),warn=0,est=None,required=0,clues=None,lv=2,spaces=None,links=None,extra=()):
    sid='kuro_'+id; b=(B(build,id) if isinstance(build,str) else build)+list(extra)
    g=ground if ground is not None else [dict(x=0,z=0,r=flat or max(5,min(r*.55,14)),e=max(8,(flat or r*.5)*.7),**({} if y is None else dict(y=y,abs=True)))]
    s=dict(id=sid,name=name,kind=kind,x=x,z=z,r=r,level=lv,hook=hook,idea=idea,patterns=['LP-%02d'%int(q) for q in lp.split()],avoids=['AP-%02d'%int(q) for q in ap.split()],tide=None if low is None else dict(low=low,high=high),landmark=None if lm is None else dict(h=lm[0],**{'from':lm[1]}),est_min=est or dict(legacy=40,dungeon=9,boss=5,field=3,camp=2,bell=1).get(kind,1),ground=g,build=b,foes=F(foes),items=IT(sid,items),gates=[dict(id=sid+'_'+q[0],x=q[1],z=q[2],a=q[3],w=q[4],open=q[5],**({'y':q[6]} if len(q)>6 else {})) for q in gates],lights=[dict(x=q[0],y=q[1],z=q[2],c=q[3] if len(q)>3 else [1,.55,.25],r=q[4] if len(q)>4 else 9) for q in lights],story=story,beats=BT(beats),mech=[dict(q,id=f'{sid}_m{n+1}') for n,q in enumerate(mech)])
    if bell: s['bell']=dict(x=bell[0],z=bell[1],a=bell[2],name=bell[3],warp=bool(bell[4]) if len(bell)>4 else False)
    if arena: s['arena']=dict(x=arena[0],z=arena[1],w=arena[2],l=arena[3])
    if after: s['after']=after
    if warn: s['warn']=True
    if required: s['required']=True
    if clues: s['clues']=[dict(type=a,text=t) for a,t in clues]
    if spaces: s['spaces']=[dict(id=q[0],name=q[1],x=q[2],z=q[3],low=q[4],high=q[5]) for q in spaces]
    if links: s['links']=[dict(a=q[0],b=q[1],via=q[2],tide=q[3] if len(q)>3 else 'both') for q in links]
    SITES.append(s); return s
def vent(x,z,r=1.8,push=7,d=None,up=0,per=6,ph=0,dur=1.,on='both',**k): return dict(type='vent',x=x,z=z,r=r,dir=d or [0,0],push=push,up=up,period=per,phase=ph,dur=dur,warn=1.2,on=on,y_low=0,y_high=0,**k)
