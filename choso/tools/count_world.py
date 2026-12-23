"""広さ・見つかる物・体験の種類を数える（docs/17「広さと体験の種類の関門」）。持ち場：審査役。
python tools/count_world.py [--root D]  → build/count_world.md と .json。不合格なら終了コード1。tools/parity.py もここの数を使う。
「設計」は書いてある数、「動く」はそのうち本物のゲームに在る物（紙だけの敵・主・作られていない仕掛け・まだ無い部品を除く）。合否は動く方で決める。
見つかる物＝拠点・拾う物・扉・人・主・名のある強敵。仕掛けと雑兵は入れない。8m以内の同じ種類の拾う物は一つ、名前と文の無い物は数えない。
体験の種類は担当の札 mod を信じない。札ごとの条件（下の MODS）を、部品・敵・仕掛け・潮・地形で満たした札だけを数える。一つの拠点に三つまで、同じ一騎を L5・L7・L16 に使い回せない。"""
import json,os,sys,re,math,time,glob,collections,numpy as np
A=sys.argv; ROOT=A[A.index('--root')+1] if __name__=='__main__' and '--root' in A else os.path.dirname(os.path.abspath(__file__))+'/..'
def J(p,d=None):
    p=ROOT+'/'+p; return json.load(open(p)) if os.path.exists(p) else d
fam=lambda m: re.sub(r'(@far|_ruin)$','',re.sub(r'(_?[0-9]+|_[a-d])$','',str(m)))
WALL=re.compile(r'^(wall|citywall|ice_wall|barricade|citygate|gate|tower|butt_tower|pier|cliff|face|coast|stack|boulder|fence|house|cityhouse|hulk|wreck|ship_broken|slab)'); HOME=re.compile(r'^(house|cityhouse|reedhut|hut|tent|shack|cabin|sunken_hall)'); GRAVE=re.compile(r'grave|coffin|bones|tomb|crypt|urn|skull')
def pts(q): L=q.get('p',q.get('pts',[])); return [(p[0],p[1]) if isinstance(p,(list,tuple)) else (p['x'],p['z']) for p in L]
class World:
    def __init__(W):
        W.reg={r:J(f'design/regions/{r}.json') for r in 'shima shio ashi oto kuro sake shimo'.split()}; W.reg={k:v for k,v in W.reg.items() if v}; W.S=[(r,s) for r,d in W.reg.items() for s in d['sites']]
        W.kit=(J('design/kit.json',{}) or {}).get('modules',{}); W.env=J('game/assets/env.json',{}) or {}; W.has=lambda m: W.kit[m].get('built',True) if m in W.kit else m in W.env
        b=J('design/bestiary.json',{}) or {}; W.beast={f['id']:f for f in b.get('foes',[])}; W.boss={x['id']:x for f in glob.glob(ROOT+'/design/bosses/[a-z]*.json') for x in json.load(open(f)).get('bosses',[])}
        ob={'boss_oldrek','boss_salt'}; W.live=lambda k: k in ob or (W.boss.get(k) or W.beast.get(k) or {}).get('state') in('candidate','ready')
        p=ROOT+'/game/js/mech.js'; W.mt=set(re.findall(r'(\w+)(?=\s*:)|\b(act)\b',open(p).read().split('TYPES = {',1)[1].split('\n};',1)[0]) and [a or c for a,c in re.findall(r'(\w+)(?=\s*:)|\b(act)\b',open(p).read().split('TYPES = {',1)[1].split('\n};',1)[0])]) if os.path.exists(p) and 'TYPES = {' in open(p).read() else {'lift','sluice','floodroom','floatship'}
        z=np.load(ROOT+'/build/world.npz'); W.h=z['h'].astype('f4'); W.N=W.h.shape[0]; W.st=5120/(W.N-1); k=W.N/z['low'].shape[0]; ix=np.minimum((np.arange(W.N)/k).astype(int),z['low'].shape[0]-1); W.wl=[z[q][np.ix_(ix,ix)] for q in('low','high')]; W.isl=J('design/world.json')['start_island']; W.rn='shio ashi oto kuro sake shimo'.split(); W.rg=z['reg'].argmax(-1)
        rb=(J('build/roads.json',{}) or {}).get('roads',{}); W.roads=[[(q[0],q[1]) for q in p] for p in rb.values()]+[pts(q) for q in J('design/world.json')['roads'] if q['id'] not in rb]+[pts(q) for d in W.reg.values() for q in (d.get('paths') or [])]; W.rp=np.array([(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t) for L in W.roads for a,b in zip(L,L[1:]) for t in np.linspace(0,1,max(2,int(math.dist(a,b)/10)))]) if W.roads else np.zeros((1,2))
    def H(W,x,z): return float(W.h[min(W.N-1,max(0,round((z+2560)/W.st))),min(W.N-1,max(0,round((x+2560)/W.st)))])
    def area(W):
        from scipy import ndimage
        g=np.hypot(*np.gradient(W.h,W.st)); o={}; ok=(g<.9)&(W.h>W.wl[0]-.9); lb,_=ndimage.label(ok); q=lambda x,z:lb[np.clip(np.round((z+2560)/W.st).astype(int),0,W.N-1),np.clip(np.round((x+2560)/W.st).astype(int),0,W.N-1)]; s=np.array([(s['x'],s['z']) for _,s in W.S],float); keep=set(q(W.rp[:,0],W.rp[:,1]))|set(q(s[:,0],s[:,1])); ok&=np.isin(lb,[k for k in keep if k]); y,x=np.ogrid[:W.N,:W.N]; isl=(x*W.st-2560-W.isl['x'])**2+(y*W.st-2560-W.isl['z'])**2<250**2; a=W.st**2/1e6
        o['shima']=float((ok&isl).sum()*a)
        for i,r in enumerate(W.rn): o[r]=float((ok&~isl&(W.rg==i)).sum()*a)
        return o
    # ---- 見つかる物。返り値：地方ごとの {種類:(設計, 動く)}
    def finds(W):
        out={}
        for r in W.reg:
            c=collections.Counter(); l=collections.Counter(); seen=collections.defaultdict(list)
            for s in [s for q,s in W.S if q==r]:
                nb=sum(W.has(b['m']) for b in s.get('build',[])); c['拠点']+=1; l['拠点']+=nb>=5
                for i in s.get('items',[]):
                    x,z=s['x']+(i.get('x') or 0),s['z']+(i.get('z') or 0); k=i.get('kind')
                    if not i.get('name') or any(math.hypot(x-a,z-b)<8 for a,b in seen[k]): continue
                    seen[k].append((x,z)); c['拾う物']+=1; l['拾う物']+=1
                g=len(s.get('gates',[])); c['扉']+=g; l['扉']+=g
                p=s.get('people') or ([1] if s['kind']=='npc' else []); c['人']+=len(p); l['人']+=sum(isinstance(q,dict) and W.live(q.get('k','')) for q in p)
                for f in s.get('foes',[]):
                    k=str(f.get('k')); t='主' if k.startswith('boss_') else '名のある強敵' if f.get('named') and (isinstance(f['named'],str) or f.get('name')) else None
                    if t: c[t]+=1; l[t]+=W.live(k)
            out[r]={k:(c[k],l[k]) for k in('拠点','拾う物','扉','人','主','名のある強敵')}
        return out
    # ---- 体験の種類
    def facts(W,r,s):
        o=type('F',(),{})(); y0=W.H(s['x'],s['z']); o.r=s.get('r') or 20; o.kind=s['kind']; B=[b for b in s.get('build',[]) if W.has(b['m'])]; o.B=B; o.n=len(B); w=lambda p:(s['x']+(p.get('x') or 0),s['z']+(p.get('z') or 0)); o.f=collections.Counter(fam(b['m']) for b in B)
        o.has=lambda p,B=B: sum(bool(re.search(p,b['m'])) for b in B); o.my=[(y0+b['y'] if b.get('y') is not None else W.H(*w(b))) for b in B]; o.dep=[W.H(*w(b))-y for b,y in zip(B,o.my)]
        o.M=[m for m in s.get('mech',[]) if m.get('type') in W.mt]; o.mt=collections.Counter(m['type'] for m in o.M); o.mech=lambda t: sum(o.mt[k] for k in t.split())
        o.foes=[f for f in s.get('foes',[]) if W.live(str(f.get('k')))]; o.bosses=[f for f in o.foes if f['k'].startswith('boss_')]; o.named=[f for f in o.foes if f.get('named') and not f['k'].startswith('boss_')]; o.mob=[f for f in o.foes if f not in o.bosses]
        o.items=[i for i in s.get('items',[]) if i.get('name')]; o.loot=[i for i in o.items if i['kind'] in('weapon','charm','flask','key')]; o.gates=s.get('gates',[]); o.inside=[g for g in o.gates if g.get('open')=='inside']; o.s=s
        lv=sorted(set(round(y/3) for y in o.my)); o.levels=len(lv); o.span=(max(o.my)-min(o.my)) if o.my else 0
        o.under=sum(d>2.5 for d in o.dep)+3*o.mech('floodroom airpocket'); o.room=o.has(r'house|hut|hall|crypt|tent|shack|cabin|frozen_ship|ship_broken|hulk|roof|tower')
        o.tide=sum(bool(x.get('tide')) for x in B+s.get('foes',[])+s.get('items',[]))+sum(m.get('low')!=m.get('high') or m.get('y_low')!=m.get('y_high') for m in o.M)
        a=s.get('arena'); o.arena=a; o.wall=0; o.open=0
        if a:
            bn=set()
            for b in B:
                if WALL.match(b['m']):
                    dx,dz=b['x']-(a.get('x') or 0),b['z']-(a.get('z') or 0)
                    if .6<max(abs(dx)/max(1,a['w']),abs(dz)/max(1,a['l']))<1.6: t=int((math.atan2(dx,dz)+math.pi)/math.tau*16)%16; bn|={t,(t+1)%16}
            o.wall=len(bn)/16
        bn=np.zeros(24,bool)
        for b in B:
            if WALL.match(b['m']) and math.hypot(b['x'],b['z'])>o.r*.3: t=int((math.atan2(b['x'],b['z'])+math.pi)/math.tau*24)%24; bn[t]=True
        o.barr=int(bn.sum()); o.ways=int(sum(bn[i] and not bn[i-1] for i in range(24)))
        o.road=float(np.hypot(W.rp[:,0]-s['x'],W.rp[:,1]-s['z']).min()); o.vig=len(s.get('vignettes',[])); o.W=W; o.reg=r; return o
    def views(W,s):   # 高さ6m以上で、ここから見え、互いに40度以上離れた目印の数
        x0,z0=s['x'],s['z']; y0=max(W.H(x0,z0),0)+1.7+max([b.get('y') or 0 for b in s.get('build',[])],default=0); az=[]
        for _,q in W.S:
            d=math.hypot(q['x']-x0,q['z']-z0); L=(q.get('landmark') or {}); hh=L.get('h') or 0
            if not 120<d<1800 or hh<6: continue
            y1=W.H(q['x'],q['z'])+hh*.8; t=np.linspace(.02,.97,40); X=x0+(q['x']-x0)*t; Z=z0+(q['z']-z0)*t; g=W.h[np.clip(np.round((Z+2560)/W.st).astype(int),0,W.N-1),np.clip(np.round((X+2560)/W.st).astype(int),0,W.N-1)]
            if (g<y0+(y1-y0)*t).all():
                a=math.atan2(q['x']-x0,q['z']-z0)
                if all(abs(math.remainder(a-b,math.tau))>.7 for b in az): az.append(a)
        return len(az)
TRAP='snare drop jaw gas floodroom fuse fire beam sink bolt breath'; MOVE='float ferry ride lift walker spin zip floatship turn dune'; CROSS='float zip drop hole kelp vent surge rope airpocket tilt sink lift swing fold spin gust ferry'; SOLVE='act chime lever plate sluice basin pour scale fogdam rope pulse beam decoy ferry fuse turn silence ring_mark'
near=lambda a,b,d: math.hypot((a.get('x') or 0)-(b.get('x') or 0),(a.get('z') or 0)-(b.get('z') or 0))<d
def trail(o):
    t=o.s.get('trail') or []; to=o.s.get('trail_to'); w=[(o.s['x']+p[0],o.s['z']+p[1]) for p in t]; q=[s for _,s in o.W.S if s['id']==to]
    if len(w)<5 or not q: return False
    B=[(s['x']+b['x'],s['z']+b['z']) for _,s in o.W.S if math.hypot(s['x']-o.s['x'],s['z']-o.s['z'])<400 for b in s.get('build',[]) if o.W.has(b['m'])]
    return sum(any(math.dist(p,b)<4 for b in B) for p in w)>=.8*len(w) and math.dist(w[-1],(q[0]['x'],q[0]['z']))<(q[0].get('r') or 20)+15
Q=lambda o: {q.get('site') for q in sum([x.get('steps',[]) for x in (J('design/quests.json',{}) or {}).get('quests',[])],[])}
# 札 → [(足りないときに言う言葉, 条件)]。全部そろって一つと数える
MODS={'L1':[('kind が legacy',lambda o:o.kind=='legacy'),('部品120以上',lambda o:o.n>=120),('3m以上離れた階が4つ以上',lambda o:o.levels>=4),('内から開く扉が2つ以上',lambda o:len(o.inside)>=2)],
'L2':[('屋内か地下',lambda o:o.room>=1 or o.under>=3),('墓・棺・骨が4つ以上',lambda o:o.has(GRAVE.pattern)>=4),('動く仕掛け',lambda o:len(o.M)>=1),('灯り',lambda o:len(o.s.get('lights',[]))>=1)],
'L3':[('地面より2.5m以上低い部品が3つ以上か水没する部屋',lambda o:o.under>=3),('部品20以上',lambda o:o.n>=20),('潮か息で変わる物',lambda o:o.tide>=1)],
'L4':[('掘る・焼く道具と残土が3種以上',lambda o:sum(bool(o.has(k)) for k in('crane|gantry','cart','slag|ore','crucible|foundry','chimney|kiln','salt_pillar|saltpan','scaffold','ledge','crates'))>=3),('持ち帰る物',lambda o:len(o.loot)>=1),('崩れる・割れる足場や壁',lambda o:o.mech('drop sink tilt lift hole fuse skin fold')>=1)],
'L5':[('動く主か名のある一騎',lambda o:bool(o.bosses or o.named)),('arena の周り7割以上が塞がる',lambda o:o.wall>=.7)],
'L6':[('高さ12m以上',lambda o:o.span>=12),('3m刻みの階が4つ以上',lambda o:o.levels>=4),('登る物',lambda o:o.has('stairs|ladder|ledge|scaffold')+o.mech('lift zip rope')>=1)],
'L7':[('動く主が野外に居る',lambda o:bool(o.bosses) and o.wall<.5),('地形の仕掛けか5m以上の高低差',lambda o:len(o.M)>=1 or o.span>=5)],
'L8':[('敵5体・3種以上',lambda o:len(o.mob)>=5 and len({f['k'] for f in o.mob})>=3),('囲む物が全周の4割以上',lambda o:o.barr>=10),('入り口が3つ以上（囲みの切れ目か扉）',lambda o:o.ways+len(o.gates)>=3)],
'L9':[('家が3軒以上',lambda o:sum(v for k,v in o.f.items() if HOME.match(k))>=3),('家ごとに違う場面（3つ以上）',lambda o:o.vig>=3)],
'L10':[('敵2〜6体',lambda o:2<=len(o.mob)<=6 and not o.bosses),('寝起きの跡が3つ以上',lambda o:o.has('campfire|tent|crates|torch|banner|barrel|lantern')>=3),('先に見つけられる（眠り・巡回）',lambda o:any(f.get('pose') in('sleep','kneel','sit') or f.get('path') for f in o.mob))],
'L11':[('敵が居ない',lambda o:not o.s.get('foes')),('祈る物',lambda o:isinstance(o.s.get('bell'),dict) or o.has('statue|shrine|fountain|belfry|well|altar')>=1),('休む・聴く・供える用',lambda o:isinstance(o.s.get('bell'),dict) or o.mech('chime listen sound act')>=1)],
'L12':[('地面より2.5m以上低い所か船底',lambda o:o.under>=1 or o.has('frozen_ship|ship_broken|hulk')>=1),('隠れた入口',lambda o:o.mech('skin hole act floodroom')>=1 or o.has('door_leaf|well')>=1),('見つけた物',lambda o:len(o.items)>=1)],
'L13':[('解く仕掛けが2つ以上',lambda o:o.mech(SOLVE)>=2),('解けて開く物か取れる物',lambda o:bool(o.gates or o.loot)),('敵は2体まで',lambda o:len(o.s.get('foes',[]))<=2)],
'L14':[('乗る・追う物',lambda o:o.mech(MOVE)>=1),('行き先（扉か物か階）',lambda o:bool(o.loot or o.gates) or o.levels>=2)],
'L15':[('名のある人が動く（people に k と name）',lambda o:any(isinstance(p,dict) and p.get('name') and o.W.live(p.get('k','')) for p in o.s.get('people') or [])),('design/quests.json に、選択が返る筋',lambda o:o.s['id'] in Q(o))],
'L16':[('名のある一騎が一人で居る',lambda o:len(o.named)==1 and len(o.foes)<=2),('人の体',lambda o:(o.W.beast.get(o.named[0]['k'],{}).get('body') if o.named else '')in('humanoid','human')),('遊び手と同じ技を持つ（named の foe に duel の武器）',lambda o:bool(o.named and o.named[0].get('duel')))],
'L17':[('換える物が2つ以上（trade:[{give,get,why}]）',lambda o:len([t for t in o.s.get('trade') or [] if t.get('give') and t.get('get') and t.get('why')])>=2),('店の場',lambda o:o.has('crates|cart|tent|boat|net_rack')>=2)],
'L18':[('内から開く扉か片道の戸',lambda o:bool(o.inside) or o.mech('oneway sluice lift')>=1),('別の場所へ出る（links）',lambda o:bool(o.s.get('links')))],
'L19':[('体で越える仕掛け2つ以上か、2m以上違う足場が4段以上',lambda o:o.mech(CROSS)>=2 or o.levels>=5)],
'L20':[('6m以上の目印が、40度以上離れて3つ見える',lambda o:o.W.views(o.s)>=3)],
'L21':[('潮で変わる部品・敵・物・仕掛けが3つ以上',lambda o:o.tide>=3)],
'L22':[('良い物の6m以内に、取ると動く罠か待つ敵',lambda o:any(any(m['type'] in TRAP.split()+['act','skin'] and near(i,m,6) for m in o.M) or sum(near(i,f,7) for f in o.foes)>=2 for i in o.loot))],
'L23':[('道から80m以上',lambda o:o.road>80),('部品60以上・半径25m以上',lambda o:o.n>=60 and o.r>=25),('隠れた入口',lambda o:o.mech('skin hole act oneway airpocket')>=1)],
'L24':[('地面より2.5m以上低い部品が40以上',lambda o:sum(d>2.5 for d in o.dep)>=40),('差し渡し120m以上',lambda o:o.r>=60)],
'L25':[('trail（5点以上）に沿って跡の部品があり、trail_to の拠点へ着く',trail)],
'L26':[('敵3体以上',lambda o:len(o.mob)>=3),('騙す・隠れる・待つ手だて',lambda o:o.mech('silence listen decoy shadow fog gas chime kelp fogdam')>=1 or sum(bool(f.get('path') or f.get('pose')=='sleep') for f in o.mob)>=2),('別の抜け道',lambda o:o.ways>=2 or bool(o.gates) or o.levels>=2)]}
def mods(W,items):
    cnt=collections.defaultdict(collections.Counter); say=collections.defaultdict(collections.Counter); bad=[]; can=collections.defaultdict(collections.Counter)
    for r,s in W.S:
        o=W.facts(r,s); L=s.get('mod') or []; duel=0
        for m in L[3:]: bad.append((r,s['id'],m,'札は三つまで'))
        for m in L: say[r][m]+=1
        for m in L[:3]:
            if m not in MODS: bad.append((r,s['id'],m,'知らない札')); continue
            miss=[t for t,f in MODS[m] if not f(o)]
            if m in('L5','L7','L16'):
                duel+=1
                if duel>len(o.bosses)+len(o.named): miss.append('同じ一騎を別の札でも数えている')
            if miss: bad.append((r,s['id'],m,'、'.join(miss)))
            else: cnt[r][m]+=1
        if not L:
            for m in MODS:
                if m!='L20' and all(f(o) for _,f in MODS[m]): can[r][m]+=1
    return cnt,say,bad,can
def main():
    W=World(); M=J('design/modality.json',{'items':[]})['items']; ar=W.area(); fd=W.finds(); cnt,say,bad,can=mods(W,M); RS=list(W.reg); N={'shima':'始まりの島','shio':'白塩の原','ashi':'葦の沈み森','oto':'段々の王都','kuro':'黒砂の炉浜','sake':'大裂け目','shimo':'霜鳴きの嶺'}
    A_=sum(ar.values()); D=sum(v[0] for q in fd.values() for v in q.values()); L=sum(v[1] for q in fd.values() for v in q.values()); PA=float(((np.hypot(*np.gradient(W.h,W.st))<.9)&(W.h>W.wl[0]-.9)).sum()*W.st**2/1e6)
    full=[m for m in M if all(cnt[r][m['id']]>=m['min'] for r in RS if r!='shima')]; g=[('歩ける広さ km²（拠点か道からつながる所）',27,A_,A_),('見つかる物',5000,D,L),('1km² あたり',400,D/A_,L/A_),('体験の種類（全地方で最低数を満たす）',26,len(full),len(full))]; ok=all(v[3]>=v[1] for v in g)
    x=lambda v,t: (f'{v:.1f}' if isinstance(v,float) and v<100 else f'{v:.0f}')+('' if v>=t else ' ×')
    o=[f"# 広さ・見つかる物・体験の種類（{time.strftime('%Y-%m-%d %H:%M')}）",'',f"**{'数の関門は通過' if ok else '不合格'}**　合否は「動く」で決める。",'','| 項目 | 合格線 | 設計 | 動く |','|---|---:|---:|---:|']+[f'| {a} | {b} | {x(c,b)} | {x(d,b)} |' for a,b,c,d in g]
    o+=['','## 見つかる物（設計／動く）','','| 種類 | '+' | '.join(N[r] for r in RS)+' | 計 |','|---|'+'---|'*(len(RS)+1)]+[f'| {k} | '+' | '.join(f'{fd[r][k][0]}／{fd[r][k][1]}' for r in RS)+f" | {sum(fd[r][k][0] for r in RS)}／{sum(fd[r][k][1] for r in RS)} |" for k in('拠点','拾う物','扉','人','主','名のある強敵')]+['| 歩ける km² | '+' | '.join(f'{ar[r]:.2f}' for r in RS)+f' | {A_:.2f} |','| 1km² あたり（動く） | '+' | '.join(f'{sum(v[1] for v in fd[r].values())/max(ar[r],.01):.0f}' for r in RS)+f' | {L/A_:.0f} |']
    o+=['','## 体験の種類（中身で確かめた数。かっこは札の数。札の無い拠点で条件に合う物は「候」）','','| 種類 | 最低 | '+' | '.join(N[r] for r in RS if r!='shima')+' |','|---|---:|'+'---|'*(len(RS)-('shima' in RS))]+[f"| {m['id']} {m['name']} | {m['min']} | "+' | '.join(f"{cnt[r][m['id']]}{'' if cnt[r][m['id']]>=m['min'] else ' ×'}（{say[r][m['id']]}）"+(f" 候{can[r][m['id']]}" if can[r][m['id']] else '') for r in RS if r!='shima')+' |' for m in M]
    if bad: o+=['','## 中身と合わない札','','| 地方 | 拠点 | 札 | 足りない物 |','|---|---|---|---|']+[f'| {N[r]} | {a} | {m} | {w} |' for r,a,m,w in bad[:120]]+([f'ほか {len(bad)-120} 件'] if len(bad)>120 else [])
    o+=['','## 札の条件（どれも、部品・敵・仕掛け・潮・地形から道具が確かめる）','']+[f"- {m['id']} {m['name']}：{'／'.join(t for t,_ in MODS[m['id']])}" for m in M if m['id'] in MODS]
    os.makedirs(ROOT+'/build',exist_ok=True); open(ROOT+'/build/count_world.md','w').write('\n'.join(o)+'\n'); R=dict(at=time.strftime('%Y-%m-%dT%H:%M'),area=A_,area_by=ar,finds=D,finds_live=L,per_km2=L/A_,kinds=len(full),people=[sum(fd[r]['人'][i] for r in RS) for i in(0,1)],mods={r:dict(cnt[r]) for r in RS},bad=len(bad)); json.dump(R,open(ROOT+'/build/count_world.json','w'),ensure_ascii=False); return o,ok,R
if __name__=='__main__':
    o,ok,_=main(); print('\n'.join(o[:62])); sys.exit(0 if ok else 1)
