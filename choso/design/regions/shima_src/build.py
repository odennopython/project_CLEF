"""漂着の島の置き方。座標はすべて島の中心 (-1150,1960) からの相対（L座標）で書き、最後に拠点からの相対へ直す。
python build.py → ../shima.json （scatter は前の版から引き継ぎ、拠点の物と重なる石だけ外す）"""
import math, json, sys, os
from terr import *
L=lambda x,z:float(h(CX+x,CZ+z)); SL=lambda x,z:float(slope(CX+x,CZ+z)); PI=math.pi
SITES=[]; C=None
class Site(dict): pass
def S(id,name,kind,x,z,r,**k):
    global C; C=Site(id='shima_'+id,name=name,kind=kind,x=x,z=z,r=r,level=1,**k); C.update(build=[],foes=[],items=[],gates=[],lights=[]); SITES.append(C); return C
def b(m,x,z,a=0,s=1,**k): C['build'].append(dict(m=m,x=x,z=z,a=a,s=s,**k))
def foe(k,x,z,a=0,**o): C['foes'].append(dict(k=k,x=x,z=z,a=a,**o))
def item(id,kind,name,x,z,**o): C['items'].append(dict(id='shima_'+id if not o.pop('raw',0) else id,kind=kind,name=name,x=x,z=z,**o))
def bell(id,name,x,z,a,**o): C['bell']=dict(id=id,name=name,x=x,z=z,a=a,**o)
def light(x,z,y,r=9,c=(1,.6,.3)): C['lights'].append(dict(x=x,y=y,z=z,c=list(c),r=r))
def mech(type,x,z,**o): C.setdefault('mech',[]).append(dict(type=type,x=x,z=z,**o))
aim=lambda x,z,tx,tz: math.atan2(tx-x,tz-z)
# 水の跡：高さごとに決まった物が付く。島のどこでも同じ約束
MARK={2.75:[('log_a',.8,.12),('branch_1',1.3,.05),('branch_2',1.6,.02),('branch_3',1.7,.02)],1.8:[('coral_b',.24,.1),('coral_a',.2,.1),('coral_b',.19,.08)],1.2:[('salt_pillar',.15,.08),('salt_pillar',.11,.05)],.6:[('mossrock_3',.55,.12),('mossrock_5',.6,.1),('mossrock_2',.45,.1)]}
def contour(level,x0,x1,z0,z1,gap,seed=0,mx=99,skip=()):
    """等高線の上に、その高さの印を並べる"""
    P=[]; n=0
    for i in range(int((z1-z0)*2)+1):
        for j in range(int((x1-x0)*2)+1):
            x=x0+j*.5; z=z0+i*.5; e=L(x,z)-level
            if abs(e)<max(.03,SL(x,z)*.26) and all(math.hypot(x-p[0],z-p[1])>=gap*(.8+.5*abs(math.sin(p[0]*3.1+p[1]*1.7))) for p in P) and all(math.hypot(x-p[0],z-p[1])>p[2] for p in skip): P.append((x,z))
    for k,(x,z) in enumerate(P[:mx]):
        m,s,sk=MARK[level][(k*5+seed)%len(MARK[level])]; t=math.sin(x*12.9+z*78.2)*43758.5; t-=math.floor(t); gxx,gzz=L(x+.5,z)-L(x-.5,z),L(x,z+.5)-L(x,z-.5); a=math.atan2(gxx,gzz)+(PI/2 if 'log' not in m and 'branch' in m else 0)+(t-.5)*.7
        b(m,round(x,2),round(z,2),round(a,2),round(s*(.85+.4*t),2),sink=sk)
def row(m,pts,s=1,j=.0,**k):
    for i,(x,z,a) in enumerate(pts): b(m,x,z,a+j*math.sin(i*2.7),s*(1+.12*math.sin(i*1.9)),**k)
old=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/prev.json')); OLD={s['id']:s for s in old['sites']}
def keep(id,only=None,drop=lambda q:False):
    s=OLD['shima_'+id]
    for q in s['build']:
        if (only is None or q['m'] in only) and not drop(q): C['build'].append(dict(q,x=q['x']+s['x']-CX,z=q['z']+s['z']-CZ))
exec(open(os.path.dirname(os.path.abspath(__file__))+'/sites.py').read())
out=[]; order='id name kind x z r level hook idea patterns avoids tide landmark est_min required clues after warn build foes items gates lights bell mech arena story beats'.split()
for s in SITES:
    X,Zc=s['x'],s['z']; o={}
    for k in order:
        if k not in s: continue
        v=s[k]
        if k in('build','foes','items','gates','lights','mech'):
            w=[]
            for q in v:
                q=dict(q); q['x']=round(q['x']-X,3); q['z']=round(q['z']-Zc,3)
                if 'path' in q: q['path']=[[round(p[0]-X,2),round(p[1]-Zc,2)] for p in q['path']]
                for t in('a','s','sink','rx','rz','y'): 
                    if t in q and isinstance(q[t],float): q[t]=round(q[t],3)
                if q.get('s')==1: q.pop('s')
                w.append(q)
            v=w
            if k=='mech' and not v: continue
        if k=='bell': v=dict(v,x=round(v['x']-X,3),z=round(v['z']-Zc,3))
        o[k]=v
    o['x']=round(CX+X,3); o['z']=round(CZ+Zc,3); out.append(o)
big=[(q['x']+s['x'],q['z']+s['z'],2.6) for s in out for q in s['build'] if q['m'] not in('arch','archb') and not q['m'].startswith(('mossrock','salt','branch','grey'))]
sc=[q for q in old['scatter'] if all(math.hypot(q[1]-p[0],q[2]-p[1])>p[2] for p in big) and not any(math.hypot(q[1]-CX-x,q[2]-CZ-z)<r for x,z,r in CLEAR)]
R=dict(id='shima',name='漂着の島',thesis='海が、流された棺を返してくる島。水の跡を読み、自分で鐘を打つと、通れる所と敵の居る所が入れ替わる',rules=RULES,note='島の中心は (-1150,1960)。地面は terrain.bin の埋め込みなので ground は効かない。元は design/regions/shima_src/',paths=PATHS,sites=out,scatter=sc+[[q[0]]+[round(float(v),3) for v in q[1:]] for q in EXTRA])
json.dump(R,open(os.path.dirname(os.path.abspath(__file__))+'/../shima.json','w'),ensure_ascii=False,indent=None,separators=(',',':'))
import collections; print(len(out),'拠点',sum(len(s['build']) for s in out),'部品',sum(len(s['foes']) for s in out),'敵','散らし',len(sc),'/',len(old['scatter'])); print({s['id'][6:]:len(s['build']) for s in out})
