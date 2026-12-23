"""野の出会い。名前を呼ぶと、その場所に合う敵の組（index.json の foes に入る行）を返す。
使い方：
    from deai import foe, deai, NAMES
    foe('axe', x, z, a, '漁る')                 … 一人ぶん。役目の名は ROLE（下）。知らない言葉は、そのまま role に残り、本体が言葉から仕事を選ぶ
    deai('列', 'yama', x, z, a, seed, path=None) … 一組ぶんの list。x, z は拠点（場面）の中心からの相対 m、a は向き（道の向き、または見下ろす向き）
    NAMES[地方]                                  … その地方で使える出会いの名の一覧
座標は全部、拠点の中心からの相対。path も同じ。高さは本体が地面へ合わせる。
決まり：立って待つ者は居ない／一度に攻めるのは2体まで（本体が守る。残りは囲んで回り込む）／同じ名を 500m 以内に続けない（seed を変えると、人数・道具・道の形が変わる）。
"""
import math, random
# 役目の名 → 仕事（game/js/jobs.js）。k が人型（axe・spear・elite・resident）の時だけ効く
ROLE = {
 '見張り': lambda x,z,a: dict(k='watch', at=[x,z,a]), '眠る': lambda x,z,a: dict(k='sleep', at=[x,z,a]), '火に当たる': lambda x,z,a: dict(k='sit', at=[x,z,a], fire=[round(x+.95*math.sin(a),2),round(z+.95*math.cos(a),2),.2]),
 '漁る': lambda x,z,a: dict(k='loot', at=[x,z,a]), '割る': lambda x,z,a: dict(k='chop', at=[x,z,a]), '木を割る': lambda x,z,a: dict(k='chop', at=[x,z,a], mat='wood'), '氷を割る': lambda x,z,a: dict(k='chop', at=[x,z,a], mat='ice'),
 '掘る': lambda x,z,a: dict(k='dig', at=[x,z,a]), '石を積む': lambda x,z,a: dict(k='cairn', at=[x,z,a]), '綱を結ぶ': lambda x,z,a: dict(k='net', at=[x,z,a,1.42]), '鋸を引く': lambda x,z,a: dict(k='saw', at=[x,z,a]), '舟底を詰める': lambda x,z,a: dict(k='caulk', at=[x,z,a]) }
# 棚の番：同じ仕事をしながら、棚から離れず下へ石を投げる
PERCH = {'石を投げる':'石を積む', '落とす':'綱を結ぶ'}
r2 = lambda v: round(v, 2)
def foe(k, x, z, a=0., role='', **o):
    x,z,a = r2(x),r2(z),round(a,3); f = dict(k=k, x=x, z=z, a=a, role=role)
    if k in ('axe','spear','elite','resident'):
        if role in PERCH: f['perch']=1; f['job']=ROLE[PERCH[role]](x,z,a)
        elif role in ROLE: f['job']=ROLE[role](x,z,a)
        elif k=='resident' and 'job' not in o: raise ValueError('resident には役目が要る：'+role)
    f.update(o); return f
def _path(x,z,a,L,r,bend=.35,n=5):
    """道の向き a へ、緩く曲がりながら進む行き来の道"""
    P=[]; t=a+r.uniform(-.1,.1); px,pz=x-math.sin(a)*L/2,z-math.cos(a)*L/2
    for i in range(n): P.append([r2(px),r2(pz)]+([1] if i in(0,n-1) or r.random()<.25 else [])); t=a+r.uniform(-bend,bend); px+=math.sin(t)*L/(n-1); pz+=math.cos(t)*L/(n-1)
    return P
def _ring(x,z,R,r,n=6): s=r.uniform(0,6.28); return [[r2(x+R*r.uniform(.8,1.15)*math.sin(s+i*6.283/n)),r2(z+R*r.uniform(.8,1.15)*math.cos(s+i*6.283/n))] for i in range(n)]
# 地方ごとの顔ぶれ。獣：群れる獣／大：遠くから見える大きな者／強：一人で強い者／奇：その地方だけの者／水：水辺から
REG = {   # 体と動きの有る種類だけ（まだ無い種類を書くと、本体で姿が出ない）
 'shima': dict(獣=['hound'], 大=['giant'], 強=['knight','elite'], 奇=['saltstatue','monk','ringer'], 水=['diver']),
 'shio':  dict(獣=['hound','saltcrab','funamushi'], 大=['giant','backpullers'], 強=['elite','knight'], 奇=['saltstatue','panfrog','rootman','slug'], 水=['diver','potocto','handcrawler']),
 'ashi':  dict(獣=['ashi_kawauso','hound','funamushi'], 大=['giant','heron'], 強=['reedknight','elite'], 奇=['ashi_tsubo','ashi_doro','fogtoad','lurelight','reedhands'], 水=['diver','eelbell','leechrope']),
 'kuro':  dict(獣=['cindergoat','slagcrab','hound'], 大=['giant','tiderider'], 強=['hammerer','elite'], 奇=['ashghoul','cinderfly','tubeworm','sandfin'], 水=['crabhelm','handcrawler']),
 'oto':   dict(獣=['lanternhound','hound','gutterbeast'], 大=['giant','backpullers'], 強=['knight','headsman'], 奇=['mourner','cagebird','chainworm','ringer'], 水=['laundress','diver']),
 'sake':  dict(獣=['kani','hound','ashi_kawauso'], 大=['cliffeater','giant'], 強=['chamberknight','knight'], 奇=['nagare','sumi','belljelly'], 水=['ama','handcrawler']),
 'shimo': dict(獣=['frostwolf','frostflea'], 大=['giant','rimeweaver'], 強=['elite','knight'], 奇=['icehusk','mourner','frostflea','ringer'], 水=['holeseal']) }
REG['yama']=REG['sake']; TOOL_ICE={'shimo':'氷を割る'}
D={}
def D_(name):
    def g(f): D[name]=f; return f
    return g
@D_('列')            # 道を行く列：先頭が灯、間に荷、しんがりが槍。戦うと、前から順に気づく
def _(R,x,z,a,r,path):
    P=path or _path(x,z,a,r.uniform(34,48),r); i=f'retsu{r.randrange(99999)}'; n=r.choice([3,4,4,5]); L=[]
    for q in range(n):
        k='resident' if q==0 else 'spear' if q==n-1 else r.choice(['axe','axe','spear']); j=dict(k='march',path=P); L.append(dict(k=k,x=P[0][0],z=P[0][1],a=round(a,3),role='列の先頭。灯を提げて道を行く' if q==0 else '列の者',job=dict(j,id=i,snd='keys',prop='lantern') if q==0 else dict(j,**{'with':i},back=r2(1.9*q+r.uniform(-.2,.4)))))
    return L
@D_('見張り')          # 高みの見張りと、火のそばの控え。見張りの声で控えが起きる
def _(R,x,z,a,r,path): return [foe('spear',x,z,a,'見張り'), foe('axe',x-3.4*math.sin(a)+1.2,z-3.4*math.cos(a),a+r.uniform(-1,1),'火に当たる')]+([foe('archer',x+2.6*math.cos(a),z-2.6*math.sin(a),a,'射手')] if r.random()<.5 else [])
@D_('眠る群れ')         # 火を囲んで眠る四〜五人と、うつらうつらする一人。静かに一人ずつ斬れる
def _(R,x,z,a,r,path):
    n=r.choice([4,5]); L=[]
    for i in range(n): t=a+i*6.283/n+r.uniform(-.25,.25); q=r.uniform(1.7,2.3); L.append(foe('axe' if i%2 else 'spear',x+q*math.sin(t),z+q*math.cos(t),t+3.1416,'火に当たる' if i==0 else '眠る'))
    for f in L[:1]: f['job']['fire']=[r2(x),r2(z),.2]
    return L
@D_('獣の追い')         # 群れの獣が、決まった獣道を回って狩りをする
def _(R,x,z,a,r,path):
    k=r.choice(R['獣']); C=path or _ring(x,z,r.uniform(9,14),r); return [dict(k=k,x=C[i*2%len(C)][0],z=C[i*2%len(C)][1],a=0.,role='獣道を回る群れ',path=C[i*2%len(C):]+C[:i*2%len(C)]) for i in range(r.choice([2,3,3]))]
@D_('獣と亡骸')         # 亡骸を漁る人の背へ、獣が輪を描いて寄る。どちらも敵。先に音を立てた方が相手をする
def _(R,x,z,a,r,path): C=_ring(x,z,8,r); k=r.choice(R['獣']); return [foe('axe',x,z,a,'漁る')]+[dict(k=k,x=C[i*3][0],z=C[i*3][1],a=0.,role='漁る者を囲む獣',path=C[i*3:]+C[:i*3]) for i in range(2)]
@D_('崖の上')          # 棚の上から石を投げる二人。a は見下ろす向き。棚の幅1.5m以上、裏から上がる道を一本
def _(R,x,z,a,r,path): return [foe('axe',x,z,a,'石を投げる')]+([foe('spear',x+4.5*math.cos(a),z-4.5*math.sin(a),a,'落とす')] if r.random()<.6 else [])
@D_('一人の強い者')      # 道を行き来する、一人の強い者。遠くから見え、避けて通れる
def _(R,x,z,a,r,path): P=path or _path(x,z,a,r.uniform(16,24),r,.25,4); k=r.choice(R['強']); return [dict(k=k,x=P[0][0],z=P[0][1],a=round(a,3),role='一人で道を守る強い者',path=[q[:2] for q in P],**({'job':dict(k='march',path=P,sp=.95)} if k=='elite' else {}))]
@D_('大きな者')         # 150m から見える大きな者。ゆっくり歩き回る
def _(R,x,z,a,r,path): P=path or _path(x,z,a,r.uniform(22,30),r,.5,4); return [dict(k=r.choice(R['大']),x=r2(x),z=r2(z),a=round(a,3),role='遠くから見える大きな者。ゆっくり歩く',path=[q[:2] for q in P])]
@D_('漁る者たち')        # 荷を漁る三人と、背を見張る一人
def _(R,x,z,a,r,path): return [foe('axe',x+1.3*math.sin(a+t),z+1.3*math.cos(a+t),a+t+3.1416,'漁る') for t in(0.,2.0+r.uniform(-.2,.2),4.2+r.uniform(-.2,.2))][:r.choice([2,3])]+[foe('spear',x+5.5*math.sin(a+.7),z+5.5*math.cos(a+.7),a+.7,'見張り')]
@D_('割る者たち')        # 石・木・氷を割る音が遠くから聞こえる
def _(R,x,z,a,r,path): t=R.get('割',r.choice(['割る','木を割る'])); return [foe('axe',x+i*2.6*math.cos(a)+r.uniform(-.4,.4),z-i*2.6*math.sin(a)+r.uniform(-.5,.5),a+r.uniform(-.3,.3),t) for i in range(r.choice([2,3]))]+[foe('elite',x-5*math.sin(a),z-5*math.cos(a),a,'見張り')]
@D_('墓を掘る')         # 一人が掘り、一人が座って待つ番
def _(R,x,z,a,r,path): return [foe('axe',x,z,a,'掘る'), foe('spear',x+2.4*math.cos(a),z-2.4*math.sin(a),a-1.2,'火に当たる')]
@D_('渡しの者')         # 水辺：水から来る者と、岸で綱を結ぶ者。岸の線に沿って置く（a は水の向き）
def _(R,x,z,a,r,path): return [foe('resident',x-1.5*math.sin(a),z-1.5*math.cos(a),a,'綱を結ぶ')]+[dict(k=r.choice(R['水']),x=r2(x+q*math.sin(a+.3*i)),z=r2(z+q*math.cos(a+.3*i)),a=round(a+3.14,3),role='水の中から来る者') for i,q in enumerate([5.,7.][:r.choice([1,2])])]
@D_('地方の者')         # その地方にしか居ない者を二、三体
def _(R,x,z,a,r,path): k=r.choice(R['奇']); C=_ring(x,z,5,r); return [dict(k=k,x=C[i*2][0],z=C[i*2][1],a=round(r.uniform(-3,3),3),role='この土地の者',path=C[i*2:]+C[:i*2]) for i in range(r.choice([2,3]))]
@D_('射手の塔')         # 高い所の射手と、下で上がり口を守る槍
def _(R,x,z,a,r,path): return [foe('archer',x,z,a,'塔の射手'), foe('spear',x+4*math.sin(a),z+4*math.cos(a),a,'見張り')]
@D_('幟の組')          # 要：背に幟の指図の者。火を囲む控え二人と、漁る者。幟を先に倒すと残りが崩れる。a は幟の者が向く側（背は空く）
def _(R,x,z,a,r,path): return [dict(foe('elite',x,z,a,'見張り'),kaname='sashizu')]+[foe('axe' if i else 'spear',x+3.2*math.sin(a+t),z+3.2*math.cos(a+t),a+t+3.1416,w) for i,(t,w) in enumerate([(1.3+r.uniform(-.2,.2),'火に当たる'),(-1.4+r.uniform(-.2,.2),'漁る'),(2.6,'木を割る')][:r.choice([2,3])])]+([foe('spear',x+7.5*math.sin(a+.4),z+7.5*math.cos(a+.4),a+.4,'見張り')] if r.random()<.6 else [])
@D_('鐘の番')          # 要：手鐘の者が一段離れた所で見張り、仲間は仕事をしている。鐘を鳴らさせずに倒せば、残りは気づかない
def _(R,x,z,a,r,path): return [dict(foe('spear',x,z,a,'見張り'),kaname='kane')]+[foe('axe' if i%2 else 'resident',x-(5.5+i*1.3)*math.sin(a+t),z-(5.5+i*1.3)*math.cos(a+t),a+t+r.uniform(-1,1),w) for i,(t,w) in enumerate([(-.5,'綱を結ぶ'),(.45,'漁る'),(0.,'掘る'),(.9,'割る')][:r.choice([3,4])])]
@D_('狙う者')          # 要：高い所の射手。下で二人が荷を漁る。a は射手が見下ろす向き。射手の所は 3m 以上高い棚か屋根
def _(R,x,z,a,r,path): return [dict(foe('archer',x,z,a,'高い所の射手'),kaname='yumi')]+[foe('axe' if i else 'spear',x+(8+2*i)*math.sin(a+t),z+(8+2*i)*math.cos(a+t),a+t+r.uniform(-2,2),w) for i,(t,w) in enumerate([(-.3,'漁る'),(.35,'掘る')])]
_no={'yama':['渡しの者'],'shima':[]}
NAMES={g:[n for n in D if n not in _no.get(g,[])] for g in REG}
def deai(name, region, x, z, a=0., seed=0, path=None):
    R=dict(REG[region]); 
    if region in TOOL_ICE: R['割']=TOOL_ICE[region]
    r=random.Random(f'{name}/{region}/{r2(x)}/{r2(z)}/{seed}'); return D[name](R,x,z,a,r,path)
if __name__=='__main__':
    n=0
    for g in REG:
        print(g,'・'.join(NAMES[g]))
        for nm in NAMES[g]:
            for s in range(6): L=deai(nm,g,3.,-4.,.7,s); assert L and all({'k','x','z','a','role'}<=set(f) for f in L),(g,nm); n+=len(L)
    print('合格',n)
