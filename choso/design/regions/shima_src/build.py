"""漂着の島の置き方。座標は島の中心 (-1150,1960) からの相対（L座標）。
置く物はすべて場面 V(...) に属する。場面の中の部品は「名 dx dz 向き 倍率 k=v…」を ; で区切って手で書く。
名の頭に + が付くのは、まだ無い部品（design/kit_requests/shima.json）。造形班が kit.json に足した時から、書いてある場所に自動で出る。
python build.py → ../shima.json"""
import math, json, sys, os, re, collections
from terr import *
HERE=os.path.dirname(os.path.abspath(__file__)); L=lambda x,z:float(h(CX+x,CZ+z)); SL=lambda x,z:float(slope(CX+x,CZ+z)); PI=math.pi
KNOWN=set(json.load(open(ROOT+'/design/kit.json'))['modules'])|set(json.load(open(ROOT+'/game/assets/env.json')))
# 頼んだ物のうち、似た働きの物が先に届いた分の置き換え（手で決めた。並びの順に使い、続けて同じ姿にしない）
ALIAS={k:v.split() for k,v in dict(oke='bucket_over bucket_split bucket_over trough',oke_broken='bucket_split barrel_burst',wan='pot_bowls',wan_fuse='pot_bowls',pot='hearth_pot',pot_big='hearth_pot',tansu='crate_coffer',trunk='crate_coffer',kutsu='shoe_one',sawhorse='tools_carp',kanna='tools_carp',nokogiri='tools_carp',shovel='tools_dig',soil_mound='tools_dig',kuwa='scythe_hooks tools_dig',bed='bed_straw bed_plank',bed_double='bed_straw',moufu='bedroll',pack='bedroll',clothesline='clothes_line',table='table_supper',isu='chair_broken stool_pair',net_mend='net_half',uo_kago='creels eel_trap',basket='basket_shell',kago='basket_shell creels',rope_line='rope_span rope_tangle',chain_line='chain_span',coffin_stand='coffin_trestle',coffin_broken='coffin_lid_broken',kai='oar_broken oars_lean',helmet='helm_spear',arrow_ground='arrows_ground',shield='shield_broken',candle='candles',lamp_hand='lantern_ground',lamp_broken='lantern_ground',axe_stump='chopping_block',firewood='chopping_block driftwood_b',scarecrow='scarecrow_net',tenbin='brine_yoke',salt_bag='sack_salt_open sack_salt_torn sack_stack',shell_row='shell_heap',uki='float_glass',kaji='rudder',hatch='deck_slab',desk='tally_desk book_stand',shelf='crate_trays',wara='bed_straw',mooring_post='stakes_row',salt_crust='salt_line',flower_dry='offering_grave',flower_shell='offering_grave prayer_strips',nuno_long='canvas_heap',flag_folded='canvas_folded',sail_shed='canvas_heap',spear_leaning='helm_spear',stone_carry='handcart_tipped rubble_small',plank_single='plank_path',plank_stack='ladder_fallen',medicine_box='crate_open',tub='trough',oil_jar='jars_row jar_tall',tsubo='jar_tall',fuda_bundle='prayer_strips',hocho='trestle_fishtable',palanquin='bier',basket_big='creels',fish_dry='fish_rack',wheel='crate_smashed',rope_rack='rope_span',mokushi_board='sign_post',knot_cord='prayer_strips',masu='market_scale',firepot='firepan',cage='cage_bird').items()}; _al=collections.Counter()
def alias(m,vid):
    if m in KNOWN or m not in ALIAS: return m
    L_=[k for k in ALIAS[m] if k in KNOWN and not any(q['m']==k and q['v']==vid for q in C['build'])]
    if not L_: return None
    _al[m]+=1; return L_[_al[m]%len(L_)]
ALIASED=collections.Counter()
SITES=[]; C=None; EXTRA=[]; CLEAR=[]; PATHS=[]; WANT=collections.defaultdict(list)
def S(id,name,kind,x,z,r,**k):
    global C; C=dict(id='shima_'+id,name=name,kind=kind,x=x,z=z,r=r,level=1,**k); C.update(vignettes=[],build=[],foes=[],items=[],gates=[],lights=[]); SITES.append(C)
def V(id,x,z,r,who,what,line,parts,tags=''):
    """who 誰が / what 何をして / line どうなった跡か（遊び手には見せない）"""
    vid=C['id'][6:]+'_'+id; C['vignettes'].append(dict(id=vid,x=x,z=z,r=r,who=who,what=what,line=line,**({'tags':tags.split()} if tags else {})))
    n0=len(C['build'])
    for q in filter(None,(t.strip() for t in parts.replace('\n',';').split(';'))):
        w=q.split(); m=w[0]; n=[float(v) for v in w[1:] if '=' not in v]; k={a:float(b) if a not in('tide',) else b for a,b in (v.split('=') for v in w[1:] if '=' in v)}
        if m[0]=='+':
            o_=m[1:]; m=alias(o_,vid)
            if m is None: continue   # 同じ場面にもう代わりが在る
            if m!=o_: ALIASED[o_]+=1; k={}; n=n[:3]
            if m not in KNOWN: WANT[m].append((vid,round(x+n[0],1),round(z+n[1],1))); continue
        assert m in KNOWN,(vid,m); C['build'].append(dict(m=m,x=x+n[0],z=z+n[1],a=n[2] if len(n)>2 else 0,s=n[3] if len(n)>3 else 1,v=vid,**k))
    C['vignettes'][-1]['r']=round(min(14,max([r]+[math.hypot(q['x']-x,q['z']-z) for q in C['build'][n0:]])),1)
def P(v,m,x,z,a=0,s=1,**k): C['build'].append(dict(m=m,x=x,z=z,a=a,s=s,v=C['id'][6:]+'_'+v,**k))   # 列（ころ・石積み）を場面 v に足す
def foe(k,x,z,a=0,**o): C['foes'].append(dict(k=k,x=x,z=z,a=a,**o))
def item(id,kind,name,x,z,**o): C['items'].append(dict(id=id if o.pop('raw',0) else 'shima_'+id,kind=kind,name=name,x=x,z=z,**o))
def bell(id,name,x,z,a,**o): C['bell']=dict(id=id,name=name,x=x,z=z,a=a,**o)
def light(x,z,y,r=9,c=(1,.6,.3)): C['lights'].append(dict(x=x,y=y,z=z,c=list(c),r=r))
def mech(type,x,z,**o): assert o.get('m','hulk')=='hulk'; C.setdefault('mech',[]).append(dict(type=type,x=x,z=z,**o))
def move(vids,to):
    '''場面を別の拠点へ移す'''
    A={s['id'][6:]:s for s in SITES}
    for w in vids.split():
        o,n=w.split('.'); s=A[o]; d=A[to]; v=o+'_'+n; nv=to+'_'+n
        for q in [q for q in s['vignettes'] if q['id']==v]: s['vignettes'].remove(q); d['vignettes'].append(dict(q,id=nv))
        for q in [q for q in s['build'] if q['v']==v]: s['build'].remove(q); d['build'].append(dict(q,v=nv))
def gate(id,x,z,a,w,open): C['gates'].append(dict(id=id,x=x,z=z,a=a,w=w,open=open))
aim=lambda x,z,tx,tz: math.atan2(tx-x,tz-z)
def drift(level,x0,x1,z0,z1,gap,mx,K):
    """自然の漂着物（場面ではない。scatter に入り、密度には数えない）"""
    P=[]
    for i in range(int((z1-z0)*2)+1):
        for j in range(int((x1-x0)*2)+1):
            x=x0+j*.5; z=z0+i*.5
            if abs(L(x,z)-level)<max(.03,SL(x,z)*.26) and all(math.hypot(x-p[0],z-p[1])>=gap*(.75+.6*abs(math.sin(p[0]*3.1+p[1]*1.7))) for p in P): P.append((x,z))
    for n,(x,z) in enumerate(P[:mx]): t=abs(math.sin(x*12.9+z*78.2)); m,s=K[n%len(K)]; EXTRA.append([m,CX+x,CZ+z,round(n*2.4+t,2),round(s*(.8+.5*t),2),.06,0,0])
old=json.load(open(HERE+'/prev.json')); OLD={s['id']:s for s in old['sites']}
def keep(id,vid,sel=lambda q,x,z:True):
    """前からある建物を、場面へ入れて引き継ぐ"""
    s=OLD['shima_'+id]
    for q in s['build']:
        x,z=q['x']+s['x']-CX,q['z']+s['z']-CZ
        if sel(q,x,z): C['build'].append(dict(q,x=x,z=z,v=C['id'][6:]+'_'+vid))
def at_site(id):
    global C; C=next(s for s in SITES if s['id']=='shima_'+id)
def swap(v,*L):
    '''同じ物の並びを崩す手直し。'元の部品>新しい部品 倍率 [rz]' 場面 v の中の最初の一つを替える'''
    s=next(s for s in SITES if any(q['id']==v for q in s['vignettes']))
    for t in L:
        o,n=t.split('>'); n=n.split(); q=next((q for q in s['build'] if q['v']==v and q['m']==o),None); assert q,(v,t)
        if n[0]=='-': s['build'].remove(q); continue
        assert n[0] in KNOWN,t; [q.pop(k,None) for k in('rz','rx','sink','dark','y')]; q.update(m=n[0],s=float(n[1]))
        if len(n)>2: q['rz']=float(n[2])
        if len(n)>3: q['sink']=float(n[3])
def more(v,x,z,parts):
    '''場面 v に部品を足す（x,z は L座標そのまま）'''
    global C; C0=C; C=next(s for s in SITES if any(q['id']==v for q in s['vignettes'])); g=next(q for q in C['vignettes'] if q['id']==v); V('_t',x,z,1,'','','',parts); t=C['vignettes'].pop(); n=0
    for q in C['build']:
        if q['v']==t['id']: q['v']=v
    for m in WANT: WANT[m]=[(v,)+w[1:] if w[0]==t['id'] else w for w in WANT[m]]
    g['r']=round(min(14,max([g['r']]+[math.hypot(q['x']-g['x'],q['z']-g['z']) for q in C['build'] if q['v']==v])),1); C=C0
def tag(t,vs):
    for v in vs.split(): g=next(q for s in SITES for q in s['vignettes'] if q['id']==v); g['tags']=sorted(set(g.get('tags',[])+[t]))
for f in('area1.py','area2.py','area3.py','area4.py'):
    if os.path.exists(HERE+'/'+f): exec(open(HERE+'/'+f).read())
KEEPF={'kujira_honemichi','oki_n1','oki_n2','oki_n3','oki_n4','west_bell_suiban','kojima_kai','beach_ishidan','dan_sei','west_one'}
OLDK=set('''whale_rib whale_skull salt_pillar lighthouse jetty boat net_rack mangrove willow reedhut boardwalk root_arch lantern_post cityhouse_a cityhouse_b cityhouse_c stairs bridge citywall citywall_ruin citygate butt_tower belfry statue fountain roof_ruin foundry chimney crucible slag basalt chain_post gantry coral_a coral_b sunken_hall giant_anchor ship_broken ledge_stairs ice_spire frozen_ship ice_wall pine_dead cairn tent barricade cart crates banner campfire torch bones coffin pew door door_leaf well column_fallen'''.split())
isnew=lambda m: m not in OLDK and m in _KN and 'スキャン' not in _KN[m].get('desc','')
_KN=json.load(open(ROOT+'/design/kit.json'))['modules']; DROPPED=0
for s in SITES:
    for v in s['vignettes']:
        P_=[q for q in s['build'] if q['v']==v['id']]; n_=sum(isnew(q['m']) for q in P_)
        if v['id'] in KEEPF or '屋内' in v.get('tags',[]) or n_<1 or v['who']=='': continue
        for m in('bones','crates','slab_a','branch_1','branch_2','branch_3','stump_a','log_a')[:8]:
            if n_<=0 or len(P_)<=7: break
            q=next((q for q in P_ if q['m']==m and not(m=='log_a' and 'またぐ' in v.get('tags',[]))),None)
            low=lambda k:(_KN[k['m']].get('bbox') or _KN[k['m']]['size'])[1]*k['s']<=.6 if k['m'] in _KN else False
            if q and low(q) and sum(map(low,P_))<2: continue
            if q: s['build'].remove(q); P_.remove(q); n_-=1; DROPPED+=1
exec(open(HERE+'/settle.py').read())
# 場面の近くの敵・拾い物も、いちばん近い場面の拠点へ付け替える（場面を移した拠点だけ）
MV={'okuriba','kujira','shiomachi','kitahama','watari','nanzan','shiohama','nishi','minamise','kitase','okise','kaizuka'}
for s in [s for s in SITES if s['id'][6:] in MV]:
    for k in('foes','items'):
        for q in list(s[k]):
            d=min((t for t in SITES if t['id'][6:] in MV),key=lambda t:min([math.hypot(q['x']-v['x'],q['z']-v['z']) for v in t['vignettes']] or [1e9]))
            if d is not s: s[k].remove(q); d[k].append(q)
for i,(x,z,a,k) in enumerate(json.load(open(HERE+'/stacks.json'))):   # 沖の岩と沈んだ船（seastack.py が選んだ位置）
    if i in(3,8,11,15): EXTRA.append(['ship_broken',CX+x,CZ+z,round(i*2.1,2),round(a*.95,2),round(min(k,3.),2),.06,.16-.05*(i%3)])
    elif i in(5,13): EXTRA.append(['tower',CX+x,CZ+z,round(i*1.3,2),round(a*.8,2),round(k+4,2),.05,.14])
    else: EXTRA.append(['stack_a',CX+x,CZ+z,round(i*1.9,2),a,k,.03*(i%3-1),.04*(i%2)])
for m,x,z,a,s_,k in[('cliff_b',-57,-67,2.4,.8,.8),('shorerock_a',-67,-181,1,2.,.3),('shorerock_a',188,-24,2,2.4,.4),('shorerock_a',151,-72,.6,2.2,.4),('coast_b',176,26,-1.9,.35,.6),('shorerock_a',138,-97,1.4,2.,.3),('boulder_c',128,-82,.3,1.9,.4)]: EXTRA.append([m,CX+x,CZ+z,a,s_,k,0,0])
order='id name kind x z r level hook idea patterns avoids tide landmark est_min required clues after vignettes build foes items gates lights bell mech arena story'.split(); out=[]
for s in SITES:
    if s.get('landmark'): s['landmark']={'h':s['landmark'][0],'from':s['landmark'][1]}
    o={}
    for k in order:
        if k not in s or (k=='mech' and not s[k]): continue
        v=s[k]
        if k in('build','foes','items','gates','lights','mech'):
            v=[]
            for q in s[k]:
                q=dict(q); q['x']-=s['x']; q['z']-=s['z']
                if 'path' in q: q['path']=[[round(p[0]-s['x'],2),round(p[1]-s['z'],2)] for p in q['path']]
                if q.get('s')==1: q.pop('s')
                v.append({a:round(b,3) if isinstance(b,float) else b for a,b in q.items()})
        elif k=='bell': v=dict(v,x=round(v['x']-s['x'],3),z=round(v['z']-s['z'],3))
        elif k=='vignettes': v=[dict(q,x=round(q['x']-s['x'],2),z=round(q['z']-s['z'],2)) for q in v]
        o[k]=v
    o['x']=round(CX+s['x'],3); o['z']=round(CZ+s['z'],3); out.append(o)
big=[(q['x']+s['x'],q['z']+s['z'],2.2) for s in out for q in s['build'] if q['m'] not in('arch','archb')]
near=lambda x,z:any(math.hypot(x-p[0],z-p[1])<p[2] for p in big) or any(math.hypot(x-CX-a,z-CZ-b)<r for a,b,r in CLEAR)
sc=[q for q in old['scatter'] if not near(q[1],q[2])]+[[q[0]]+[round(float(v),3) for v in q[1:]] for q in EXTRA if q[4]>.7 or not near(q[1],q[2])]
R=dict(id='shima',name='漂着の島',thesis='海へ送られた者と、送った者が、まだ仕事の続きをしている島。どの相手も、どの場所も、ここに居た誰かの姿勢と持ち物でできている',
 rules=['人夫は戦うために立っていない。生前の仕事の続きをしていて、手を止めた時だけこちらを向く','同じ人の持ち物が、離れた場所にもう一度出てくる','引けば底の道、満ちれば舟の道。どちらの潮にも先へ行く道が一本ある'],
 note='島の中心は (-1150,1960)。地面は terrain.bin の埋め込みなので ground は効かない。元は design/regions/shima_src/',paths=[dict(q,p=[[round(CX+a,1),round(CZ+b,1)] for a,b in q['p']]) for q in PATHS],sites=out,scatter=sc)
json.dump(R,open(HERE+'/../shima.json','w'),ensure_ascii=False,separators=(',',':')); json.dump({k:v for k,v in sorted(WANT.items())},open(HERE+'/want.json','w'),ensure_ascii=False,indent=0)
n=sum(len(s['build']) for s in out); print(len(out),'拠点',sum(len(s['vignettes']) for s in out),'場面',n,'部品',len({q['m'] for s in out for q in s['build']}),'種',sum(len(s['foes']) for s in out),'敵｜待ち',len(WANT),'種',sum(map(len,WANT.values())),'個')
c=collections.Counter(q['v'] for s in out for q in s['build']); print('代わりに使った',sum(ALIASED.values()),'外したつなぎ',DROPPED); print({s['id'][6:]:len(s['build']) for s in out}); print('5個未満の場面',[v['id'] for s in out for v in s['vignettes'] if c[v['id']]<5])
