"""炉浜の区画。置く物はすべて場面 V(...) に属し、座標は世界座標。書き方は島の班（shima_src/build.py）に揃えた。
部品は「名 dx dz 向き 倍率 k=v…」を ; で区切り、場面の中心からの相対で手で書く。頭の + は、まだ無い部品（design/kit_requests/kuro.json）。kit.json に入った時から自動で出る。
I(...) は拾う物、F(...) は敵、M(...) は仕掛け。どれも世界座標。乱数は使わない。"""
import json,os,math,collections
HERE=os.path.dirname(os.path.abspath(__file__)); C=os.path.abspath(HERE+'/../../../..'); PI=math.pi
KNOWN=set(json.load(open(C+'/design/kit.json'))['modules'])|set(json.load(open(C+'/game/assets/env.json')))
if os.environ.get('FULL'): KNOWN|=set(json.load(open(C+'/design/kit_requests/kuro.json'))['modules'])   # 部品が届いた後の姿を測る時だけ
SITES={}; NEW=[]; WANT=collections.defaultdict(list); PATHS=[]; T=None
def S(id,name=None,kind=None,x=None,z=None,r=None,mod='',**k):
    """拠点を開く。前からある id なら、文・主・鐘はそのままに、部品だけを場面へ書き直す（k で欄を上書き）"""
    global T; T=dict(id='kuro_'+id,_new=name is not None,vignettes=[],build=[],foes=[],items=[],mech=[],lights=[],gates=[],mod=mod.split(),**k)
    for a,b in(('name',name),('kind',kind),('x',x),('z',z),('r',r)):
        if b is not None: T[a]=b
    SITES[T['id']]=T; return T
def V(id,x,z,r,who,what,line,parts,tags=''):
    vid=T['id'][5:]+'_'+id; T['vignettes'].append(dict(id=vid,x=x,z=z,r=r,who=who,what=what,line=line,**({'tags':tags.split()} if tags else {}))); T['_at']=(x,z)
    for q in filter(None,(t.strip() for t in parts.replace('\n',';').split(';'))):
        w=q.split(); m=w[0]; n=[float(v) for v in w[1:] if '=' not in v]; k={a:b if a=='tide' else float(b) for a,b in (v.split('=') for v in w[1:] if '=' in v)}
        if m[0]=='+':
            m=m[1:]; WANT[m].append((vid,round(x+n[0],1),round(z+n[1],1)))
            if m not in KNOWN: continue
        assert m in KNOWN,(vid,m); T['build'].append(dict(m=m,x=x+n[0],z=z+n[1],a=n[2] if len(n)>2 else 0,s=n[3] if len(n)>3 else 1,v=vid,**k))
def I(kind,name,dx,dz,q,**k):
    """直前の場面の中心からの相対。q は echo なら値、ほかは言葉"""
    x,z=T['_at']; T['items'].append(dict(kind=kind,name=name,x=x+dx,z=z+dz,**({'value':q} if kind=='echo' else {'text':q}),**k))
def F(k,dx,dz,a,role,**o): x,z=T['_at']; T['foes'].append(dict(k=k,x=x+dx,z=z+dz,a=a,role=role,**{'pose':'idle',**o}))
def M(type,dx,dz,**o): x,z=T['_at']; T['mech'].append(dict(type=type,x=x+dx,z=z+dz,y_low=0,y_high=0,**o))
def L(dx,dz,y=1.6,r=9,c=(1,.6,.3)): x,z=T['_at']; T['lights'].append(dict(x=x+dx,y=y,z=z+dz,c=list(c),r=r))
def G(x,z,r,y=None,e=8,**k): T.setdefault('ground',[]).append(dict(x=x,z=z,r=r,e=e,**({} if y is None else dict(y=y,abs=True)),**k))
def R(id):
    """前に開いた拠点へ、場面を書き足す"""
    global T; T=SITES['kuro_'+id]; return T
