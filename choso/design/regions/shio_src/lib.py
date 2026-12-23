import math,random,json
PI=math.pi
KIT=json.load(open('/home/user/project_CLEF/choso/design/kit.json'))['modules']
def B(w,l,h,x=0,z=0,b=-3): return dict(x=x,z=z,w=w,l=l,h=h,b=b)
def C(r,h,x=0,z=0,b=-3): return dict(x=x,z=z,r=r,h=h,b=b)
ENV={ # 既存 env の部品：world.js の当たりと同じ
 'wall':([6.1,11,3.6],[B(3.05,.62,11),B(.45,1.6,7,-3),B(.45,1.6,7,3)]),'wallb':([6.1,6,2.4],[B(3.05,.65,4)]),'pier':([2.6,10,2.6],[C(.9,9)]),'stub':([2.4,4,2.4],[C(.85,3)]),
 'arch':([12.4,16,2.6],[C(.8,9,-5),C(.8,9,5)]),'archb':([12.4,16,2.6],[C(.8,9,-5),C(.8,9,5)]),'tower':([11,32,11],[B(5,5,30)]),'gate':([14,12,4.4],[C(2,11,-4.9),C(2,11,4.9),B(1.45,1.5,9,-3.1),B(1.45,1.5,9,3.1)]),
 'house':([7.4,6,6],[B(.3,2.7,5,-3.15),B(.3,2.7,3,3.15),B(3.4,.3,3.5,0,-2.5),B(1.6,.3,3.5,-1.75,2.5),B(1.1,.3,3.5,2.3,2.5)]),'shrine':([3.2,4.6,2.2],[C(.4,3,-.95),C(.4,3,.95)]),'grave':([.9,1.4,.4],[B(.36,.12,1.2)]),
 'rock1':([3,2,2.4],[C(1.02,.7)]),'rock2':([4.4,3.4,3.4],[C(1.45,1.2)]),'rock3':([1.6,1,1.4],[]),'stack':([12,20,11],[C(4.6,9)]),'cliff':([22,13,12],[]),
 'wreck':([8.4,10,23],[B(2.6,12,4)]),'hulk':([4.2,1.6,12.4],[]),'tree':([7,7,7],[C(.3,5)])}
DIM={k:v['size'] for k,v in KIT.items()};DIM.update({k:v[0] for k,v in ENV.items()})
COL={k:v.get('col',[]) for k,v in KIT.items()};COL.update({k:v[1] for k,v in ENV.items()})
SCAN={'rock1':[('boulder_a',1.05),('boulder_b',1.),('boulder_e',1.35)],'rock2':[('boulder_a',1.6),('boulder_c',1.65),('boulder_b',1.5)],'rock3':[('greyrock_%d'%i,1.2) for i in range(1,8)],'tree':[('tree_a',1.05),('tree_b',1.05),('tree_c',1.05)],'stack':[('stack_a',.9)]}
PLAT={k:v.get('plat',[]) for k,v in KIT.items()}
def w2(px,pz,a,x,z): c,s=math.cos(a),math.sin(a);return px+x*c+z*s,pz-x*s+z*c
def dirA(dx,dz): return math.atan2(-dz,dx)         # 部品の +x をこの向きへ
def faceA(dx,dz): return math.atan2(dx,dz)          # +z をこの向きへ
class Site:
    all=[]
    def __init__(s,id,name,kind,x,z,r,hook,idea,story,patterns=(),avoids=(),low=None,high=None,landmark=None,est=1,**kw):
        s.d=dict(id=id,name=name,kind=kind,x=x,z=z,r=r,level=1,hook=hook,idea=idea,patterns=list(patterns),avoids=list(avoids),tide=dict(low=low,high=high) if low else None,landmark=dict(h=landmark[0],**{'from':landmark[1]}) if landmark else None,est_min=est,ground=[],build=[],foes=[],items=[],gates=[],lights=[],story=story);s.d.update(kw);s.R=random.Random(id);Site.all.append(s)
    def pad(s,x,z,y,r=None,rect=None,e=None,a=0): 
        q=dict(x=x,z=z,y=y,abs=True)
        if rect:q['rect']=list(rect);q['r']=max(rect)
        else:q['r']=r
        if e is not None:q['e']=e
        if a:q['a']=round(a,3)
        s.d['ground'].append(q);return s
    def put(s,m,x,z,a=0,sc=1,y=None,sink=None,j=0,**k):
        """y は絶対の高さ（後で拠点中心からの差へ直す）。j は乱れの大きさ"""
        if m in SCAN:
            q=random.Random(f"{s.d['id']}{x:.1f}{z:.1f}");m,k_=q.choice(SCAN[m]);sc*=k_;sink=None if sink is None else min(sink,.3*sc)
        R=s.R;o=dict(m=m,x=round(x+R.uniform(-j,j),2),z=round(z+R.uniform(-j,j),2),a=round((a+R.uniform(-j,j)*.35)%(2*PI),3))
        if sc!=1:o['s']=round(sc,2)
        if y is not None:o['_y']=y
        elif sink is not None:o['sink']=round(sink,2)
        for kk,v in k.items():o[kk]=round(v,3) if isinstance(v,float) else v
        s.d['build'].append(o);return o
    def line(s,m,x0,z0,x1,z1,gaps=(),step=None,alt=None,p=.35,sink=.4,j=.12,sj=.05,flip=False,y=None):
        """m を x 方向に連ねる。gaps は始点からの m で (始,終)。alt は p の確率で入れ替わる崩れた版"""
        L=math.hypot(x1-x0,z1-z0);st=step or DIM[m][0]*.98;n=max(1,math.ceil(L/st-.12));a=dirA(x1-x0,z1-z0)+(PI if flip else 0)
        for i in range(n):
            t=(i+.5)/n*L
            if any(g0-st*.28<t<g1+st*.28 for g0,g1 in gaps):continue
            k=alt if alt and s.R.random()<p else m
            s.put(k,x0+(x1-x0)*t/L,z0+(z1-z0)*t/L,a+(PI if s.R.random()<.5 and alt else 0),1+s.R.uniform(-sj,sj),sink=sink+s.R.uniform(0,.35) if y is None else None,y=y,j=j)
    def edge(s,x0,z0,x1,z1,ox,oz,top,mode='flush',gaps=(),out=-.9):
        """岸の石積み。citywall を連ね、面を (ox,oz) の外へ向ける。parapet は胸壁が岸の上に残り、flush は胸壁の上端が岸と同じ高さ"""
        L=math.hypot(x1-x0,z1-z0);ux,uz=(x1-x0)/L,(z1-z0)/L;a=faceA(ox,oz);y=top-12.4 if mode=='parapet' else top-14.05
        seg=[];c=0.
        for g0,g1 in sorted(gaps)+[(L,L)]:
            if g0-c>2.4:seg.append((c,g0))
            c=g1
        for g0,g1 in seg:
            n=max(1,round((g1-g0)/12));w=(g1-g0)/n;sc=1.
            for i in range(n):
                t=g0+(i+.5)*w;k=min(1.,w/12*1.004) if w<12 else 1.
                yy=y if k==1. else (top-12.4*k if mode=='parapet' else top-14.05*k)
                s.put('citywall',x0+ux*t+ox*out,z0+uz*t+oz*out,a,round(k,3),y=round(yy,2))
    def ring(s,m,n,R,a0=0.,a1=2*PI,sc=1.,face='in',cx=0,cz=0,j=.15,**k):
        """輪に並べる。face in/out/tan で向き"""
        for i in range(n):
            a=a0+(a1-a0)*i/(n if abs(a1-a0-2*PI)<1e-6 else max(1,n-1));x,z=cx+math.cos(a)*R,cz+math.sin(a)*R
            f={'in':faceA(cx-x,cz-z),'out':faceA(x-cx,z-cz),'tan':dirA(cx-x,cz-z)+PI/2}[face];s.put(m,x,z,f,(sc(i) if callable(sc) else sc),j=j,**{q:(v(i) if callable(v) else v) for q,v in k.items()})
    def saltplug(s,x,z,a,w,y=None):
        """塩の栓：引き潮の間だけ在る塩の柱の列。満ちると溶けて通れる"""
        n=max(2,math.ceil(w/1.25))
        for i in range(n):
            u=(i+.5)/n*w-w/2;X,Z=w2(x,z,a,u,s.R.uniform(-.1,.1));s.put('salt_pillar',X,Z,s.R.uniform(0,6.2),.72+s.R.uniform(-.05,.09),sink=.35,tide='low')
    def scatter(s,ms,n,box,keep=2.2,avoid=(),sc=(.8,1.2),sink=(.05,.3),tilt=.0):
        R=s.R;pts=[];tr=0
        while len(pts)<n and tr<900:
            tr+=1;x=R.uniform(box[0],box[1]);z=R.uniform(box[2],box[3])
            if any(math.hypot(x-p[0],z-p[1])<keep for p in pts) or any(math.hypot(x-q[0],z-q[1])<q[2] for q in avoid):continue
            m=R.choice(ms);pts.append((x,z));k={}
            if tilt:k=dict(rx=R.uniform(-tilt,tilt),rz=R.uniform(-tilt,tilt))
            s.put(m,x,z,R.uniform(0,6.28),R.uniform(*sc),sink=R.uniform(*sink),**k)
        return pts
    def foe(s,k,x,z,a=0,role='',pose='idle',tide=None,path=None,named=None):
        f=dict(k=k,x=round(x,1),z=round(z,1),a=round(a,2),role=role,pose=pose)
        if named:f['named']=named;f['name']=named
        if tide:f['tide']=tide
        if path:f['path']=path
        s.d['foes'].append(f)
    def item(s,id,x,z,kind,name='',text='',value=None,y=None,stat=None):
        o=dict(id=s.d['id']+'_'+id,x=x,z=z,kind=kind)
        if kind=='echo' and not name:name='残響のかけら'
        if stat:o['stat']=stat
        if value:o['value']=value
        if name:o['name']=name
        if text:o['text']=text
        if y is not None:o['_y']=y
        s.d['items'].append(o)
    def gate(s,id,x,z,a,w,open,note=''):
        s.d['gates'].append(dict(id=s.d['id']+'_'+id,x=x,z=z,a=round(a,3),w=w,open=open,**({'note':note} if note else {})))
    def light(s,x,y,z,c=(1,.6,.3),r=9): s.d['lights'].append(dict(x=x,y=y,z=z,c=list(c),r=r))
    def bell(s,x,z,a,name,warp=False): s.d['bell']=dict(id=s.d['id'],x=x,z=z,a=round(a,3),name=name,warp=warp)
    def hulk(s,x,z,a,seabed,sc=1.28): 
        """潮で浮く平底船。引き潮は海底に座り、満ち潮は甲板が 2.87 へ上がる（既存の廃船と同じ式）"""
        s.put('hulk',x,z,a,sc,y=round(seabed+.55,2),float=True)
