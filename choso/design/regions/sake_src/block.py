"""区画の文章（場面の一覧）から、拠点・場面・部品を組み、地方の JSON の中のその区画だけを書き換える。
 block.py <区画の置き場> [--write]   …… 置き方は全部、手で書いた文章にある。ここでするのは、地面に合わせた傾き・道からの退避・重なりの解消だけ（自動で物は足さない）"""
import sys,os,json,math,re,glob
O='/tmp/claude-0/s/678062605581/scratchpad/outer'; os.chdir(O); sys.path.insert(0,O)
from dsl import *
import lib
from scipy.spatial import cKDTree
DIR=sys.argv[1]; RID=sys.argv[2] if len(sys.argv)>2 and not sys.argv[2].startswith('-') else 'sake'
CFG=json.load(open(DIR+'/block.json'))
KS={k:v['size'] for k,v in KIT.items()}
import numpy as np
ENVJ=json.load(open(P+'/game/assets/env.json')); eb=open(P+'/game/assets/env.bin','rb').read()
for k,e in ENVJ.items(): q=np.frombuffer(eb,'<f4',e['v']*3,e['o']).reshape(-1,3); KS.setdefault(k,list(q.max(0)-q.min(0)))
AL={'boat','coffin','log_a','log_b','cart','crates','slab_a','bones','pew','campfire','hulk','crucible','barricade','coral_b','coral_a','slag','boardwalk','stump_a','stump_b','boulder_a','boulder_b','boulder_c','boulder_d','boulder_e','shorerock_a','roots_a','branch_1','branch_2','branch_3','net_rack','whale_rib','whale_skull','sword','axe','anchor','giant_anchor','column_fallen','door_leaf','grave'}|{f'greyrock_{i}' for i in range(1,8)}|{f'mossrock_{i}' for i in range(1,7)}
LV={'house','reedhut','roof_ruin','tent','jetty','cityhouse_c','gantry','well','shrine','wreck','ship_broken','ledge_stairs','statue','salt_pillar','face_a','face_b'}
SK=dict(tree_a=.25,tree_b=.25,tree_c=.25,pine_dead=.3,willow=.3,pier=.6,stub=.5,chain_post=.3,lantern_post=.2,torch=.15,banner=.2,giant_anchor=.5,net_rack=.12,barricade=.12,face_a=1.,face_b=.9,boulder_a=.3,boulder_b=.22,boulder_c=.2,boulder_d=.12,boulder_e=.12,shorerock_a=.25,coral_a=.15,coral_b=.12,whale_rib=.9,whale_skull=.35,wreck=.6,hulk=.2,crucible=.1,salt_pillar=.3,statue=.1,spear=.1)
def parts(t):
    L=[]
    for q in t.split(';'):
        w=q.split()
        if not w: continue
        d=dict(m=w[0],x=0,z=0,a=0.,s=1.); n=['x','z','a','s']; i=0
        for v in w[1:]:
            if re.match(r'^[yrqk]-?[.\d]',v): d['f'+v[0]]=float(v[1:])
            elif v in('tL','tH'): d['tide']={'L':'low','H':'high'}[v[1]]
            else: d[n[i]]=float(v); i+=1
        if i<3: d['a']=(hash_(w[0]+str(d['x'])+str(d['z']))%628)/100
        if d['m'] not in KS: raise Exception('無い部品 '+d['m'])
        L.append(d)
    return L
def hash_(s): 
    h=0
    for c in s: h=(h*131+ord(c))%1000003
    return h
def load_block():
    S=[];cur=None;v=None
    for f in sorted(glob.glob(DIR+'/*.txt')):
        for ln in open(f):
            ln=ln.rstrip('\n')
            if not ln or ln[0]=='#': continue
            if ln[:2]=='=+': cur=next(s for s in S if s['id']==ln[2:].strip()); v=None; continue
            if ln[0]=='=': c=ln[1:].split('|'); cur=dict(id=c[0],x=float(c[1]),z=float(c[2]),r=float(c[3]),kind=c[4],name=c[5],mod=c[6].split(),L={},V=[]); S.append(cur); v=None; continue
            if ln[0]=='+': v=next(q for s in S for q in s['V'] if q['id']==ln[1:].strip()); continue
            if ln[0]=='*': c=ln[1:].split('|'); x,z,r=map(float,c[1].split(',')); v=dict(id=c[0],x=x,z=z,r=r,who=c[2],what=c[3],line=c[4],P=[],t=[],f=[],X=[]); cur['V'].append(v); continue
            k,_,t=ln.partition('|')
            if v is None: cur['L'][k]=cur['L'].get(k,'')+(';' if k in cur['L'] and k in'xf' else '')+t
            elif k=='p': v['P']+=parts(t)
            elif k in'tf': v[k].append(t)
            elif k=='x': v['X'].append(t)
    return S
def main():
    if RID=='sake': import run_sake as M
    else: import run_shimo as M
    R=M.go(); B=load_block(); ov={b['id'] for b in B}; old={s.id.split('_',1)[1]:s for s in R.sites}
    # ---- 地形を、区画の拠点の整地を外して作り直す
    G=[]; lib.reset()
    for p in R.paths: lib.W['carve'](p['p'],p['w'],p.get('floor',False),p['slope'])
    for s in R.sites:
        k=s.id.split('_',1)[1]; b=next((b for b in B if b['id']==k),None)
        if b and 'ground' not in b['L'].get('keep',''): continue
        for g in s.ground: lib.W['pad'](s.x+g['x'],s.z+g['z'],g['r'],g.get('y'),g.get('e'),g.get('rect'),g.get('a',0.))
    T=lib.T; roads=[np.array(p)[:,:2] for p in lib.ROADS.values()]
    N=[]; newS=[]
    host={}
    for b in B:
        o=old.get(b['id']); keep=b['L'].get('keep','').split(); s=lib.Site(R,f'{RID}_{b["id"]}',b['name'],b['kind'],b['x'],b['z'],b['r'],3 if RID=='sake' else 4,dict(o.k) if o else {}); s.Y=T(b['x'],b['z'])
        if o:
            dx,dz=o.x-b['x'],o.z-b['z']; mv=lambda q:{**q,'x':q['x']+dx,'z':q['z']+dz}
            assert abs(dx)+abs(dz)<.01 or not keep or keep==['meta'],b['id']
            if 'ground' in keep: s.ground=list(o.ground)
            if 'mech' in keep: s.mech=list(o.mech); s.spaces=list(o.spaces); s.links=list(o.links)
            if 'bell' in keep: s.bell=o.bell
        L=b['L']; 
        for a,c in(('h','hook'),('i','idea'),('s','story'),('b','beats'),('after','after')):
            if a in L: s.k[c]=L[a]
        if 'L' in L: s.k['tide']=(L['L'],L['H'])
        s.k.setdefault('lp',''); s.k.setdefault('ap',''); s.b=b; newS.append(s); host[b['id']]=s
    ter=newS[0]
    for r in CFG.get('ramps',[]):
        pt=r['p']; h_=host[r['site']]; D=[0]
        for a,c in zip(pt,pt[1:]): D.append(D[-1]+math.hypot(c[0]-a[0],c[1]-a[1]))
        roads.append(np.array([[q[0],q[1]] for q in pt]))
        for d in np.arange(0,D[-1]+.1,3.5):
            i=max(k for k in range(len(D)-1) if D[k]<=d+1e-6); t=(d-D[i])/(D[i+1]-D[i]); q=[pt[i][k]+(pt[i+1][k]-pt[i][k])*t for k in range(3)]; h_.disc(q[0]-h_.x,q[1]-h_.z,r['w'],round(q[2],2),r.get('e',4),abs=True)
    for d in CFG.get('discs',[]): h_=host[d['site']]; h_.disc(d['x']-h_.x,d['z']-h_.z,d['r'],d['y'],d.get('e',4),abs=True)
    RD=[]
    for q in roads+[np.array(p['want']) for p in R.paths]:
        for a,c in zip(q,q[1:]): n=max(1,int(math.hypot(*(c-a))/1.)); RD+=[a+(c-a)*i/n for i in range(n+1)]
    RT=cKDTree(np.array(RD))
    A=[]
    for s in newS:
        for v in s.b['V']:
            for p in v['P']: p.update(X=v['x']+p['x'],Z=v['z']+p['z'],v=v,site=s); sz=KS[p['m']]; p['hw'],p['hl'],p['ht']=sz[0]/2*p['s'],sz[2]/2*p['s'],sz[1]*p['s']; p['rad']=(p['hw']+p['hl'])/2; A.append(p)
    # ---- 道からの退避と、重なりの解消（手で書いた位置から動かすのは最大でも 3m）
    for p in A: p['X0'],p['Z0']=p['X'],p['Z']
    fixed=lambda p:'fy' in p
    for it in range(40):
        for p in A:
            d,i=RT.query([p['X'],p['Z']]); need=(CFG.get('roadw',2.0)+min(p['rad'],2.6)*.85) if p['ht']>.35 else 1.2
            if d<need and not fixed(p): u=np.array([p['X'],p['Z']])-RT.data[i]; n=math.hypot(*u); u=u/n if n>.05 else np.array([1.,0]); p['X']+=u[0]*(need-d)*.6; p['Z']+=u[1]*(need-d)*.6
        tr=cKDTree([(p['X'],p['Z']) for p in A]); mv=0
        for i,j in tr.query_pairs(9):
            a,c=A[i],A[j]
            if fixed(a) or fixed(c): continue
            d=math.hypot(a['X']-c['X'],a['Z']-c['Z']); need=min(a['rad'],5)*.8+min(c['rad'],5)*.8
            if a['v'] is c['v'] and a['m'].split('_')[0]==c['m'].split('_')[0]: need*=.75
            if d<need:
                if d<.05: d=.05
                u=((a['X']-c['X'])/d,(a['Z']-c['Z'])/d); k=(need-d)*.5; wa=c['rad']/(a['rad']+c['rad']); wc=1-wa; a['X']+=u[0]*k*wa; a['Z']+=u[1]*k*wa; c['X']-=u[0]*k*wc; c['Z']-=u[1]*k*wc; mv+=1
        for p in A:
            dx,dz=p['X']-p['X0'],p['Z']-p['Z0']; n=math.hypot(dx,dz); mx=max(3.2,p['rad']+1)
            if n>mx: p['X']=p['X0']+dx/n*mx; p['Z']=p['Z0']+dz/n*mx
    tr0=cKDTree([(p['X'],p['Z']) for p in A])
    # 立てない坂に載った物は、3.5m 以内のなだらかな所へ寄せる
    def grad(x,z,r): return math.hypot(T(x+r,z)-T(x-r,z),T(x,z+r)-T(x,z-r))/(2*r)
    for i,p in enumerate(A):
        r=max(.7,min(p['rad'],2.5))
        if fixed(p) or p['m'] in('face_a','face_b') or grad(p['X'],p['Z'],r)<1.05: continue
        best=None
        for q in np.arange(.5,4.1,.5):
            for t in np.arange(0,6.28,.4):
                x,z=p['X']+q*math.sin(t),p['Z']+q*math.cos(t)
                if grad(x,z,r)>.95 or RT.query([x,z])[0]<1.9+min(p['rad'],2.6)*.8: continue
                if any(j!=i and not fixed(A[j]) and math.hypot(A[j]['X']-x,A[j]['Z']-z)<.6*(min(A[j]['rad'],4)+min(p['rad'],4)) for j in tr0.query_ball_point([x,z],7)): continue
                best=(x,z); break
            if best: break
        if best: p['X'],p['Z']=best
    # y を持つ物は、いちばん近い土台と一緒に動かす
    for p in A:
        if fixed(p):
            b_=min((q for q in p['v']['P'] if not fixed(q) and (p['fy']>0 or q['m'] in LV) or q is p['v']['P'][0]),key=lambda q:math.hypot(q['X0']-p['X0'],q['Z0']-p['Z0'])); 
            if math.hypot(b_['X0']-p['X0'],b_['Z0']-p['Z0'])<b_['rad']+1.2: p['X']+=b_['X']-b_['X0']; p['Z']+=b_['Z']-b_['Z0']
    for p in A:
        if p['m'] in LV:
            r=p['rad']; H_=[T(p['X']+r*math.sin(t),p['Z']+r*math.cos(t)) for t in np.arange(0,6.28,.52)]
            if max(H_)-min(H_)>.7 and RT.query([p['X'],p['Z']])[0]>r+4: s=p['site']; s.disc(round(p['X']-s.x,1),round(p['Z']-s.z,1),round(r+.8,1),round(float(np.median(H_)) if p['m'] not in('face_a','face_b') else min(H_)+.3,2),4,abs=True)
    # 名も無い石と枝は、近くに同じ形が並ばない形を選ぶ（数も場所も変えない）
    GR=[[f'greyrock_{i}' for i in range(1,8)],['branch_1','branch_2','branch_3'],[f'mossrock_{i}' for i in range(1,7)]]; tr=cKDTree([(p['X'],p['Z']) for p in A])
    for _ in range(2):
        for i,p in enumerate(A):
            g=next((g for g in GR if p['m'] in g),None)
            if not g or (p['m'].startswith('branch') and p['s']>1.05): continue
            c={k:0 for k in g}
            for j in tr.query_ball_point([p['X'],p['Z']],46):
                if j!=i and A[j]['m'] in c: c[A[j]['m']]+=1+(math.hypot(A[j]['X']-p['X'],A[j]['Z']-p['Z'])<14)
            m=min(g,key=lambda k:(c[k],k!=p['m']))
            if m!=p['m']:
                h0=p['ht']; p['m']=m; sz=KS[m]; p['s']=round(max(.55,min(1.7,h0/sz[1])),2) if not m.startswith('branch') else p['s']; p['hw'],p['hl'],p['ht']=sz[0]/2*p['s'],sz[2]/2*p['s'],sz[1]*p['s']; p['rad']=(p['hw']+p['hl'])/2
    rep=[]
    for s in newS:
        s.build=[]; Y0=T(s.x,s.z)
    for p in A:
        s=p['site']; X,Z=p['X'],p['Z']; y=T(X,Z); b=dict(m=p['m'],x=round(X-s.x,2),z=round(Z-s.z,2),a=round(p['a']%(2*math.pi),3),v=p['v']['id'])
        if p['s']!=1: b['s']=round(p['s'],2)
        rx,rz=p.get('fr',0),p.get('fq',0); hw,hl=max(.4,p['hw']*.8),max(.4,p['hl']*.8); c_,s_=math.cos(p['a']),math.sin(p['a']); g=lambda u,w:T(X+u*c_+w*s_,Z-u*s_+w*c_)
        sx=(g(hw,0)-g(-hw,0))/(2*hw); sz=(g(0,hl)-g(0,-hl))/(2*hl); sink=p.get('fk',SK.get(p['m'],min(.12,.12*p['ht']))*(min(1.3,p['s']) if p['m'] in SK else 1))
        if p['m'] in AL: rx-=math.atan(sz)*.95; rz+=math.atan(sx)*.95
        elif p['m'] not in LV: sink+=min(1.2,math.hypot(sx*min(hw,1.5),sz*min(hl,1.5))*.6)
        if abs(rx)>.01: b['rx']=round(rx,3)
        if abs(rz)>.01: b['rz']=round(rz,3)
        if 'fy' in p: b['_y']=y+p['fy']
        else: b['sink']=round(sink,2)
        if p.get('tide'): b['tide']=p['tide']
        s.build.append(b)
        gr=math.hypot(sx,sz)
        if gr>1.15 and p['m'] not in('face_a','face_b'): rep.append((p['v']['id'],p['m'],'急な坂',round(gr,2)))
        d=RT.query([X,Z])[0]
        if d<1.3+min(p['rad'],2.6)*.6 and p['ht']>.35 and 'fy' not in p: rep.append((p['v']['id'],p['m'],'道の上',round(d,1)))
        if math.hypot(X-p['v']['x'],Z-p['v']['z'])>p['v']['r']+1: p['v']['r']=min(14,math.ceil(math.hypot(X-p['v']['x'],Z-p['v']['z'])))
    tr=cKDTree([(p['X'],p['Z']) for p in A]); ovl=[(A[i],A[j]) for i,j in tr.query_pairs(6) if not fixed(A[i]) and not fixed(A[j]) and math.hypot(A[i]['X']-A[j]['X'],A[i]['Z']-A[j]['Z'])<.5*(min(A[i]['rad'],4)+min(A[j]['rad'],4))*(.8)]
    print('重なり',len(ovl),[(a['v']['id'],a['m'],c['v']['id'],c['m']) for a,c in ovl[:14]]); print('要確認',len(rep),rep[:40])
    # ---- 敵・物・仕掛け
    SOL=cKDTree([(p['X'],p['Z']) for p in A]); rads=np.array([min(p['rad'],3) for p in A])
    def snap(X,Z,clear=.7,mx=6):
        for r in np.arange(0,mx,.5):
            for t in np.arange(0,6.28,.6 if r else 7):
                x,z=X+r*math.sin(t),Z+r*math.cos(t); g=math.hypot(T(x+1,z)-T(x-1,z),T(x,z+1)-T(x,z-1))/2
                if g>.95: continue
                q=SOL.query_ball_point([x,z],4)
                if all(math.hypot(A[i]['X']-x,A[i]['Z']-z)>rads[i]*.8+clear for i in q): return x,z
        return None
    for s in newS:
        b=s.b; env=lambda:dict(s=s,math=math,pi=math.pi,chime=s.chime,flt=s.flt,put=s.put,gate=s.gate)
        X=b['L'].get('x','')
        if X: exec(X,env())
        if 'f' in b['L']: foes(s,b['L']['f'])
        s.F=(0,0,0)
        for v in b['V']:
            dx,dz=v['x']-s.x,v['z']-s.z
            for t in v['X']: exec(t,dict(env(),DX=dx,DZ=dz))
            s.F=(dx,dz,0)
            for t in v['t']:
                n=len(s.items); items(s,t); K=CFG.get('keep_items')
                if K is not None: s.items[n:]=[i for i in s.items[n:] if i['kind'] in('weapon','lore','key') or i['kind'] in('charm','flask') and v['id'] in K or i['kind']=='echo' and (i['value']>=CFG.get('echo_min',250) or v['id'] in K)]
                [i.update(v=v['id']) for i in s.items[n:]]
            for t in v['f']: foes(s,t)
            s.F=(0,0,0)
        for L_,c in((s.foes,.5),(s.items,.35)):
            for f in L_:
                q=snap(s.x+f['x'],s.z+f['z'],c)
                if not q: rep.append((s.id,f.get('k') or f.get('name'),'置けない')); q=(s.x+f['x'],s.z+f['z'])
                f['x'],f['z']=round(q[0]-s.x,1),round(q[1]-s.z,1); f['_yy']=T(*q)
        if not s.bell and s.kind=='bell': rep.append((s.id,'鐘なし'))
        s.k['vig']=[dict(id=v['id'],x=round(v['x']-s.x,1),z=round(v['z']-s.z,1),r=v['r'],who=v['who'],what=v['what'],line=v['line']) for v in b['V']]
    print('置けない等',[r for r in rep if r[-1]=='置けない'])
    # ---- 書き出し（区画の拠点だけ入れ替える）
    from emit import beat
    J=json.load(open(f'{P}/design/regions/{RID}.json')); by={s['id']:i for i,s in enumerate(J['sites'])}; arms=set(); n=0
    for s in newS:
        k=s.k; Y=T(s.x,s.z); bl=[]
        for q in s.build:
            q=dict(q)
            if '_y' in q: q['y']=round(q.pop('_y')-Y,2)
            bl.append(q)
        F=[]
        for f in s.foes:
            g={a:c for a,c in f.items() if a not in('g','_yy')}; g['y']=round(f['_yy']-Y,2)
            if g.get('named'): g['name']=g['named']; g['named']=True
            F.append(g)
        I=[{a:c for a,c in f.items() if a!='_yy'}|{'y':round(f['_yy']-Y,2)} for f in s.items]; arms|={i['arm'] for i in I if i.get('arm')}
        o=dict(id=s.id,name=s.name,kind=s.kind,x=s.x,z=s.z,r=s.r,level=s.level,mod=s.b['mod'],hook=k['hook'],idea=k['idea'],patterns=k.get('lp','').split(),avoids=k.get('ap','').split(),tide=dict(low=k['tide'][0],high=k['tide'][1]) if k.get('tide') else None,landmark=dict(h=k['mark'][0],**{'from':min(k['mark'][1],int(k['mark'][0]*37))}) if k.get('mark') else None,beats=beat(k.get('beats','')),vignettes=k['vig'],ground=s.ground,build=bl,foes=F,items=I,bell=dict(s.bell,warp=bool(k.get('warp'))) if s.bell else None,gates=s.gates,lights=s.lights,mech=s.mech,spaces=[{a:c for a,c in q.items() if a!='_y'} for q in s.spaces],links=s.links,story=k['story'])
        for q in('after','warn','required','clues'):
            if k.get(q): o[q]=k[q]
        if s.id in by: J['sites'][by[s.id]]=o
        else: J['sites'].append(o)
        n+=len(bl)
    mine={s.id for s in newS}
    for q in J['sites']:
        if q['id'] not in mine: q['items']=[i for i in q['items'] if i.get('arm') not in arms]
        for i in q['items']:
            if i['kind']=='key' and i['id'] in CFG.get('unkey',{}): i['kind'],t_=CFG['unkey'][i['id']][0],CFG['unkey'][i['id']][1]; i['text']=t_ or i['text']
    J.pop('scatter',None); J['paths']=R.paths
    print('拠点',len(newS),'場面',sum(len(s.b['V']) for s in newS),'部品',n,'品',sum(len(s.items) for s in newS),'敵',sum(len(s.foes) for s in newS),'仕掛け',sum(len(s.mech) for s in newS))
    if '--write' in sys.argv: t_=json.dumps(J,ensure_ascii=False,separators=(',',':'),default=lambda v:round(float(v),3)); open(f'{P}/design/regions/.{RID}.tmp','w').write(t_); os.replace(f'{P}/design/regions/.{RID}.tmp',f'{P}/design/regions/{RID}.json')
    # 手もとの検査用の世界：全体の世界に、この区画の地形だけ重ねる
    os.makedirs('root/build',exist_ok=True); Z=dict(np.load(P+'/build/world.npz')); H_=Z['h'].astype('f4'); x0,z0,x1,z1=CFG['box']; f=lambda v:int((v+2560)/2); sl=(slice(f(z0)-20,f(z1)+20),slice(f(x0)-20,f(x1)+20)); H_[sl]=lib.W['h'][sl]; Z['h']=H_; np.savez('root/build/world.npz',**Z)
main()
