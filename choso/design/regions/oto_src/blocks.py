"""手で書いた場面（block*/ *.txt）を、base の地方 JSON に入れる。箱の中の自動の飾りは捨て、骨組みは場面へ移す。
python blocks.py base.json out.json"""
import json,math,re,sys,glob,os
import numpy as np
from terr import *
from kit import MOD
HERE='/home/user/project_CLEF/choso/design/regions/oto_src'; BASE,OUT=sys.argv[1:3]
CODE=dict(ba='barricade',bo='boat',bn='bones',b1='boulder_a',b2='boulder_b',b3='boulder_d',b4='boulder_c',br='branch_1',bs='branch_2',bt='branch_3',cn='cairn',cf='campfire',ct='cart',cp='chain_post',co='coffin',cl='column_fallen',cr='crates',cu='crucible',dl='door_leaf',dr='door',fo='fountain',ga='gantry',an='anchor',ax='axe',sw='sword',sp='spear',gr='grave',je='jetty',bw='boardwalk',lp='lantern_post',la='log_a',lb='log_b',nr='net_rack',pw='pew',pi='pier',rh='reedhut',rr='roof_ruin',ra='roots_a',sl='slab_a',su='statue',sb='stub',st='stump_a',sc='stump_b',te='tent',to='torch',ta='tree_a',tb='tree_b',tc='tree_c',we='well',wi='willow',wr='whale_rib',ws='whale_skull',sh='shrine',bf='banner',be='bell',ha='cityhouse_a',hb='cityhouse_b',hc='cityhouse_c',ho='house',bu='butt_tower',lt='lighthouse',sa='salt_pillar',sg='slag',xa='coral_a',xb='coral_b',s8='stairs',wa='wall',wb='wallb',rk='rock3',r1='rock1',hu='hulk',gt='gate',ar='arch',cg='citygate',cw='citywall',cx='citywall_ruin',gn='giant_anchor',ro='root_arch',mg='mangrove',br1='bridge',wk='wreck',sr='shorerock_a',ca='cliff_a',pd='pine_dead',sj='ship_broken',ls='ledge_stairs',ic='basalt')
for i in range(1,8): CODE['g%d'%i]='greyrock_%d'%i
for i in range(1,7): CODE['m%d'%i]='mossrock_%d'%i
D2=math.pi/180; r2=lambda v:round(float(v),2)
J=json.load(open(BASE)); t=T(); t.h=np.load('t_b.npy' if os.path.exists('t_b.npy') else 't_final.npy'); hh=lambda x,z:float(t.at(np.array([float(x)]),np.array([float(z)]))[0]); S={s['id']:s for s in J['sites']}
KEEP=('gate','citygate','citywall','citywall_ruin','stairs','bridge','butt_tower','boardwalk','belfry','ledge_stairs')
ER=[]; NV=0; NP=0; NI=0
def part(s,c,X,Z,A,k,o,v,base,floor=None):
    b=dict(m=CODE[c],x=r2(X-s['x']),z=r2(Z-s['z']),a=round((A+math.pi)%(2*math.pi)-math.pi,3))
    if k!=1: b['s']=k
    g=hh(X,Z)
    if 'y' in o: b['y']=r2(o['y']-base)
    elif floor is not None: b['y']=r2(floor+o.get('h',0)-o.get('k',0)-base)
    elif 'h' in o: b['y']=r2(g+o['h']-o.get('k',0)-base)
    elif 'k' in o: b['sink']=o['k']
    for q in('rx','rz'):
        if q in o: b[q]=o[q]
    if 'tide' in o: b['tide']=o['tide']
    b['v']=v; s['build'].append(b); return b
def opts(w):
    k=1.; o={}; n=0
    for q in w:
        if q in('L','H'): o['tide']='low' if q=='L' else 'high'; continue
        m=re.match(r'^(rx|rz|h|k|y)(-?[\d.]+)$',q)
        if m: o[m[1]]=float(m[2])
        else: k=float(q); n+=1; assert n<2,w
    return k,o
for d in sorted(glob.glob(HERE+'/block*/')):
    cfg=json.load(open(d+'block.json')); B=cfg['box']; I=lambda x,z:B[0]<=x<=B[2] and B[1]<=z<=B[3]
    HY=[]  # 元の家の高さ
    for s in J['sites']:
        n=[]
        for b in s['build']:
            x,z=s['x']+b['x'],s['z']+b['z']
            if I(x,z) and b['m'] not in KEEP:
                if 'house' in b['m']: HY.append((x,z,hh(s['x'],s['z'])+b.get('y',0),b['m'],b['a'],b.get('s',1)))
                continue
            n.append(b)
        s['build']=n; s['lights']=[l for l in s['lights'] if not I(s['x']+l['x'],s['z']+l['z'])]
        s['items']=[q for q in s['items'] if not(I(s['x']+q['x'],s['z']+q['z']) and q['id'] not in cfg.get('keep_items',[]))]
    used=set(); s=None; v=None
    for fn in sorted(glob.glob(d+'*.txt')):
        for ln in open(fn):
            ln=ln.rstrip('\n')
            if not ln or ln.startswith('# '): continue
            if ln[0]=='@':
                w=ln[1:].split(); s=S.get(w[0])
                if s is None: s=dict(id=w[0],name='',kind='field',x=float(w[1]),z=float(w[2]),r=float(w[3]),level=3,hook='',idea='',patterns=[],avoids=[],tide={},landmark=None,ground=[],build=[],foes=[],items=[],gates=[],mech=[],lights=[],spaces=[],story='',beats=[]); S[w[0]]=s; J['sites'].append(s); new=True
                else:
                    if len(w)>3: s['r']=float(w[3])
                if len(w)>4: s['mod']=w[4].split(',')
                base=hh(s['x'],s['z']); continue
            if ln.startswith('+sites '):
                q=ln[7:].split(' | '); n_,k_,pt,av=(q[0].split()+['LP-07,LP-13','AP-07,AP-49'])[:4] if len(q[0].split())<4 else q[0].split(); s.update(name=n_,kind=k_,patterns=pt.split(','),avoids=av.split(','),hook=q[1],idea=q[2],tide=dict(low=q[3],high=q[4]),story=q[5]); bt=q[6].split('|'); assert len(bt)==12,(s['id'],len(bt))
                s['beats']=[dict(zip(('at','see','hear','feel','decide'),['近づく30秒' if i==0 else '山場' if i==1 else '静けさ']+bt[i*4:i*4+4]),**({'sec':[0,30]} if i==0 else {'where':'端の低い所','sec':25} if i==2 else {})) for i in range(3)]; continue
            if ln[0]=='#':
                p=[q.strip() for q in ln[1:].split(' | ')]; w=p[0].split(); assert len(p)==4,ln; vx,vz,va,vr=map(float,w[1:5]); va*=D2; v=dict(id=w[0],x=r2(vx-s['x']),z=r2(vz-s['z']),r=vr,who=p[1],what=p[2],line=p[3]); s.setdefault('vignettes',[]).append(v); NV+=1; floor=None; continue
            c_,s_=math.cos(va),math.sin(va); W=lambda x,z:(vx+x*c_+z*s_,vz-x*s_+z*c_)
            if ln[0]=='I':
                m=re.match(r'I (\S+) (\S+) (\S+) (\S+) (.+?) \| (.+?)(?: @(low|high|st|at|hp))?$',ln); assert m,ln; X,Z=W(float(m[3]),float(m[4])); it=dict(id='oto_i_'+m[1],kind=m[2],x=r2(X-s['x']),z=r2(Z-s['z']),name=m[5],text=m[6])
                if m[2]=='echo': it['value']=int(re.search(r'\d+',m[6])[0])
                if m[2]=='charm': it['stat']='st'
                if m[7] in('low','high'): it['tide']=m[7]
                if floor is not None: it['y']=r2(floor-base)
                s['items'].append(it); NI+=1; continue
            if ln[0]=='F': w=ln.split(); f=dict(k=w[1],x=r2(float(w[2])-s['x']),z=r2(float(w[3])-s['z']),a=float(w[4])); r_=[q for q in w[5:] if q not in('low','high','sleep','kneel','idle')]; f['role']=''.join(r_); [f.__setitem__('tide',q) for q in w if q in('low','high')]; [f.__setitem__('pose',q) for q in w if q in('sleep','kneel')]; s['foes'].append(f); continue
            if ln[0]=='G': w=[float(q) for q in ln.split()[1:]]; X,Z=W(w[0],w[1]); s['ground'].append(dict(x=r2(X-s['x']),z=r2(Z-s['z']),r=w[3],y=r2(hh(X,Z)+w[2]),abs=True,e=w[4])); continue
            for q in ln.split(';'):
                w=q.split()
                if not w: continue
                if w[0]=='H':   # 家そのもの。床の高さは元の家から取る
                    X,Z=vx,vz; k,o=opts(w[5:]); near=min(HY,key=lambda h:math.hypot(h[0]-X,h[1]-Z)); dd=math.hypot(near[0]-X,near[1]-Z)
                    floor=near[2] if dd<6 and 'y' not in cfg else hh(X,Z); 
                    if dd<6: used.add(near[:2])
                    part(s,w[1],X,Z,va,k,dict(o),v['id'],base,floor); gf=hh(X,Z); floor=max(floor,gf); NP+=1; continue
                x,z=float(w[1]),float(w[2]); a=float(w[3])*D2 if len(w)>3 else 0; k,o=opts(w[4:]); X,Z=W(x,z)
                if w[0] not in CODE: ER.append((v['id'],w[0])); continue
                b=part(s,w[0],X,Z,a+va,k,o,v['id'],base,floor if floor is not None and abs(x)<4.4 and abs(z)<4 else None); NP+=1
                if math.hypot(x,z)>vr+1: ER.append((v['id'],w[0],'半径の外',round(math.hypot(x,z),1)))
                if w[0] in('lp','to','cf') and not o.get('rx') and k>=.55: 
                    li=dict(lp=(2.42,9),to=(2.06,8),cf=(.65,7))[w[0]]; s['lights'].append(dict(x=b['x'],z=b['z'],y=r2(li[0]*k+(b.get('y',hh(X,Z)-base)-(hh(X,Z)-base) if 'y' in b else 0)),c=[1,.6,.3],r=max(3,round(li[1]*k,1))))
    # 骨組みを場面へ入れる（場面の半径の内）
    left=[]
    for s in J['sites']:
        for b in list(s['build']):
            x,z=s['x']+b['x'],s['z']+b['z']
            if b.get('v') or not I(x,z): continue
            c=[(math.hypot(q_['x']+q['x']-x,q_['z']+q['z']-z)-q['r'],q['id'],q_) for q_ in J['sites'] for q in q_.get('vignettes',[]) if math.hypot(q_['x']+q['x']-x,q_['z']+q['z']-z)<=q['r']+.9]
            if c:
                _,vid,q_=min(c,key=lambda q:(q[2] is not s,q[0])); b['v']=vid
                if q_ is not s:
                    y0=hh(s['x'],s['z']); s['build'].remove(b)
                    if 'y' in b: b['y']=r2(b['y']+y0-hh(q_['x'],q_['z']))
                    b['x'],b['z']=r2(x-q_['x']),r2(z-q_['z']); q_['build'].append(b)
            else: left.append((s['id'],b['m'],round(x),round(z)))
    print(cfg['id'],'場面に入らない骨組み',left); print('使わなかった家',[(round(h[0]),round(h[1]),h[3]) for h in HY if h[:2] not in used])
# ---- 一望で同じ物が七つ以上並ばないよう、同じ意味の別の代用品へ替える（意味は変えない。替えられない余りは外す）
from scipy.spatial import cKDTree
from scipy import sparse
WANT={}   # 本当に欲しい部品 → [(場面, x, z)]
fam=lambda m: re.sub(r'(@far|_ruin)$','',re.sub(r'(_?[0-9]+|_[a-d])$','',{'wallb':'wall','archb':'arch'}.get(m,m)))
ROW=re.compile(r'^(wall|citywall|barricade|pier|pew|torch|grave|column|chain_post|lantern_post|stub|boardwalk|jetty|stairs|bridge|net_rack)')
def meaning(b):
    m,k=b['m'],b.get('s',1); f=fam(m)
    if f=='fountain' and k<=.24: return '椀・皿' if k<=.09 else '桶・盥'
    if f=='crucible' and k<=.3: return '甕・壺・鍋'
    if m=='branch_3' and k<=.3: return '板履き'
    if f=='branch': return '縄・棒・布'
    if f=='greyrock' and k<=1: return '小石・印石'
    if f=='crates' and k<=.55: return '箱・袋'
    if f=='roots' and k<=.55: return '苗・束ねた草'
    if f=='slab' and k<=.7: return '敷石・札石'
    if f=='stump' and k<=.6: return '腰掛け・臼'
    if f=='bones' and k<=.35: return '骨・食べ残し'
    if m=='jetty' and k<=.42: return '卓・台'
    if m=='gantry' and k<=.45: return '棚・物干し'
    if m=='boardwalk' and k<=.4: return '寝台・縁台'
    if m=='whale_rib' and k<=.32: return '桶の輪'
    if m=='banner' and k<=.5: return '小旗・掛け布'
    if f=='log' and k<=.8: return '薪・丸太'
    if f=='slag' and k<=.3: return '灰・土の山'
    if f=='coral' and k<=.2: return '貝・珊瑚の供え'
    if f=='door_leaf' and k<=.5: return '板・戸板'
    if f=='boulder' and k<=.6: return '小石・印石'
    if f=='mossrock' and k<=.5: return '苔石'
    if f=='coffin' and k<=.5: return '箱・袋'
    return None
ALT={'椀・皿':[('bell',lambda k:(6.4*k/.8*.8,'inv')),('coral_b',lambda k:(6.4*k/4.6,'')),('hulk',lambda k:(.55*k,'')),('stub',lambda k:(6.4*k/1.9*.8,''))],
'桶・盥':[('bell',lambda k:(6.4*k/.8*.62,'inv')),('hulk',lambda k:(.7*k,'')),('boat',lambda k:(1.5*k,''))],
'甕・壺・鍋':[('bell',lambda k:(4.4*k/.8*.85,'inv')),('salt_pillar',lambda k:(1.1*k,'')),('stub',lambda k:(4.4*k/1.9*.8,''))],
'板履き':[('boat',lambda k:(.06,'')),('hulk',lambda k:(.03,'')),('spear',lambda k:(.14,'lie'))],
'縄・棒・布':[('log_a',lambda k:(.33*k,'x')),('spear',lambda k:(.62*k,'lie')),('pine_dead',lambda k:(.11*k,'lie')),('willow',lambda k:(.15*k,'lie')),('log_b',lambda k:(.26*k,'x')),('mangrove',lambda k:(.14*k,'lie'))],
'小石・印石':[('mossrock_5',lambda k:(.62*k,'')),('boulder_d',lambda k:(.45*k,'')),('shorerock_a',lambda k:(.24*k,'')),('rock3',lambda k:(.62*k,'')),('basalt',lambda k:(.12*k,'')),('boulder_a',lambda k:(.42*k,'')),('salt_pillar',lambda k:(.22*k,'')),('slag',lambda k:(.18*k,''))],
'箱・袋':[('coffin',lambda k:(.85*k,'')),('stub',lambda k:(.62*k,'')),('boat',lambda k:(.4*k,''))],
'苗・束ねた草':[('mangrove',lambda k:(.36*k,'')),('willow',lambda k:(.34*k,'')),('tree_b',lambda k:(.42*k,'')),('pine_dead',lambda k:(.24*k,'')),('mossrock_3',lambda k:(.9*k,''))],
'敷石・札石':[('grave',lambda k:(1.3*k,'lie')),('boulder_d',lambda k:(.7*k,'')),('door_leaf',lambda k:(.35*k,'lie')),('shorerock_a',lambda k:(.45*k,''))],
'腰掛け・臼':[('pew',lambda k:(.8*k,'')),('stub',lambda k:(.5*k,''))],
'小旗・掛け布':[('net_rack',lambda k:(.62*k,'')),('willow',lambda k:(.5*k,''))],'桶の輪':[('arch',lambda k:(.42*k,'')),('stub',lambda k:(1.2*k,''))],'薪・丸太':[('column_fallen',lambda k:(.3*k,'x')),('pine_dead',lambda k:(.25*k,'lie')),('branch_1',lambda k:(1.6*k,''))],'灰・土の山':[('shorerock_a',lambda k:(1.2*k,'')),('mossrock_3',lambda k:(2.2*k,''))],'貝・珊瑚の供え':[('shorerock_a',lambda k:(.6*k,'')),('bones',lambda k:(1.2*k,'')),('mossrock_6',lambda k:(1.8*k,''))],'板・戸板':[('boardwalk',lambda k:(.5*k,'')),('grave',lambda k:(2*k,'lie'))],'苔石':[('greyrock_6',lambda k:(1.1*k,'')),('shorerock_a',lambda k:(.45*k,'')),('rock3',lambda k:(1.1*k,'')),('basalt',lambda k:(.2*k,''))],
'骨・食べ残し':[('coral_a',lambda k:(.45*k,'')),('whale_skull',lambda k:(.3*k,'')),('branch_1',lambda k:(.8*k,''))]}
def balance():
    U=[(s_,b) for s_ in J['sites'] for b in s_['build'] if b.get('v')]; X=np.array([(s_['x']+b['x'],s_['z']+b['z']) for s_,b in U]); vc={}; ns=nd=0
    for s_,b in U: vc.setdefault((s_['id'],b['v']),[]).append(b)
    rs_=lambda A:(lambda c:np.c_[np.interp(np.arange(0,c[-1]+.01,10),c,A[:,0]),np.interp(np.arange(0,c[-1]+.01,10),c,A[:,1])])(np.r_[0,np.cumsum(np.hypot(*np.diff(A,axis=0).T))]); RD=[rs_(wob(q['p'])) for q in J['paths']]+[rs_(np.array(q['p'],float)) for q in J['paths']]+[rs_(np.array(q,float)[:,:2]) for k_,q in json.load(open(R+'build/roads.json'))['roads'].items() if k_[0]=='r' and k_[1:].isdigit()]; G=np.vstack(RD); G=np.vstack([G[[I(*q) for q in G]],np.array([(x,z) for x in np.arange(B[0]+5,B[2],14) for z in np.arange(B[1]+5,B[3],14)])]); TG=cKDTree(G); near=cKDTree(X).query_ball_point(G,40); alive=np.ones(len(U),bool)
    dead=set()
    for it in range(4000):
        F=np.array([fam(b['m']) if alive[i] else '' for i,(_,b) in enumerate(U)]); worst=None; cl=np.zeros(len(U),int); C={}
        for f in set(F)-{''}:
            if ROW.match(f): continue
            q=np.where(F==f)[0]; pr=cKDTree(X[q]).query_pairs(1.,output_type='ndarray'); t_=sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(pr)),(pr[:,0],pr[:,1])),(len(q),len(q))),directed=False)[1]; cl[q]=t_
            pos=np.full(len(U),-1); pos[q]=t_; C[f]=np.array([len({pos[i] for i in L if pos[i]>=0}) for L in near])
        over=[(int((c-6).clip(0).sum()),f) for f,c in C.items() if (c>6).any() and f not in dead]
        if not over: break
        _,f=max(over); 
        c=C[f]; hot=G[c>6]; TH=cKDTree(hot); q=[i for i in np.where(F==f)[0]]; sc=[]
        for i in q:
            n_=len(TH.query_ball_point(X[i],40)); mean=meaning(U[i][1])
            if n_ and U[i][1].get('_t',0)<3: sc.append((n_ + (0 if mean else -999)+rd_(i),i,mean))
        sc.sort(reverse=True); done=0
        for n_,i,mean in sc[:max(1,len(sc)//12)]:
            s_,b=U[i]; opt=[]
            for m2,fn in ALT.get(mean,[]):
                f2=fam(m2); 
                if f2==f: continue
                loc=TG.query_ball_point(X[i],40); mx=max([C[f2][j] for j in loc] or [0]) if f2 in C else (0 if not ROW.match(f2) else 3); same=sum(fam(o['m'])==f2 for o in vc[(s_['id'],b['v'])]); 
                if mx<6: opt.append((mx+same*2,m2,fn))
            if opt:
                _,m2,fn=min(opt,key=lambda o:o[0]); k,md=fn(b.get('s',1)); xw,zw=X[i]; g=hh(xw,zw); y=b['y']+hh(s_['x'],s_['z']) if 'y' in b else g-b.get('sink',0); inside='y' in b
                WANT.setdefault(mean,set()).add((b['v'],round(xw,1),round(zw,1)))
                b['m0']=mean; b['m']=m2; b['s']=round(max(k,.03),3); b['_t']=b.get('_t',0)+1; b.pop('sink',None); b.pop('rx',None); b.pop('rz',None)
                if md=='inv': b['rx']=3.14; y+=2.8*b['s']
                elif md=='lie': b['rx']=1.5; y+=.06
                elif md=='x': b['a']=round(b['a']+math.pi/2,3)
                if md=='inv' or inside or md=='lie': b['y']=r2(y-hh(s_['x'],s_['z']))
                ns+=1; done+=1
            else:
                L=[o for o in vc[(s_['id'],b['v'])]]; 
                if len(L)>=9 and n_>0 and (mean or f in('greyrock','branch','mossrock','slab','roots','bones','coral','slag','boulder')): L=vc[(s_['id'],b['v'])]; L.remove(b); s_['build'].remove(b); alive[i]=False; nd+=1; done+=1
                else: b['_t']=9
        if not done: dead.add(f)
    print('同じ物の並び：替えた',ns,'外した',nd,'替えられない種類',dead)
rd_=lambda i:((i*2654435761)%1000)/1000*8
balance()
for s_ in J['sites']:
    for b in s_['build']:
        if b.get('v'):
            w_=b.pop('m0',None) or meaning(b); b.pop('_t',None)
            if w_: WANT.setdefault(w_,set()).add((b['v'],round(s_['x']+b['x'],1),round(s_['z']+b['z'],1)))
json.dump({k:sorted(v) for k,v in WANT.items()},open(HERE+'/want.json','w'),ensure_ascii=False)
print({k:len(v) for k,v in WANT.items()})
J.pop('scatter',None); json.dump(J,open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
print('場面',NV,'部品',NP,'品',NI,'誤り',ER)
