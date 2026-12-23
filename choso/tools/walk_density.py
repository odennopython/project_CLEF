#!/usr/bin/env python3
"""歩く密度。遊ぶ人の足もとと目の前に、人の手で作った物がどれだけ在るかを測る（拠点の間隔ではなく）。持ち場：審査役。
python tools/walk_density.py [--only shima,shio] [--block shima | --box x0,z0,x1,z1] [--log]
→ build/walk_density.md と .json（写真の道具 tools/review/walk.cjs も .json を読む）。--log で design/density_log.json に推移。不合格なら終了コード1。
数える物：正しい「場面」（vignettes）に属し、世界に本当に置かれ、見える大きさで、埋まっても沈んでもいない部品だけ。撒いた草や石（scatter）は数えない。
続いた壁・柵・杭の列と、1m以内に固めた同じ種類は、一つの物と数える。一場面で同じ種類は四つまで。引き潮と満ち潮の両方で測り、悪い方で決める。"""
import json,sys,os,time,math,re,collections,numpy as np
from scipy.spatial import cKDTree
from scipy import sparse,ndimage
A=sys.argv; arg=lambda k,d=None: A[A.index(k)+1] if k in A else d
if arg('--root'): os.chdir(arg('--root'))
else: os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')
ld=lambda p,d=None: json.load(open(p)) if os.path.exists(p) else d
ALL='shima shio ashi oto kuro sake shimo'.split(); BL={b['id']:b for b in (ld('design/blocks.json',{}) or {}).get('blocks',[])}; bk=BL.get(arg('--block')) if arg('--block') else None
if arg('--block') and not bk: sys.exit('区画が無い：'+arg('--block')+'　ある物：'+'・'.join(BL))
ONLY=(arg('--only') or (','.join(bk['regions']) if bk else ','.join(ALL))).split(','); BOX=[float(v) for v in arg('--box').split(',')] if arg('--box') else bk['box'] if bk else None
inbox=lambda x,z: np.ones(len(np.atleast_1d(x)),bool) if BOX is None else (np.atleast_1d(x)>=BOX[0])&(np.atleast_1d(x)<=BOX[2])&(np.atleast_1d(z)>=BOX[1])&(np.atleast_1d(z)<=BOX[3])
# 合格線。前からある線を緩めるのは禁止（変えるのはオーナーだけ）。★は審査役が穴を塞ぐために足した線
GATE={'road8_empty':('道：8m以内が空の割合',.15,-1),'road20_med':('道：20m以内の物 中央',12,1),'road20_empty':('道：20m以内が空の割合',.02,-1),'road40_kinds':('道：40m以内の種類 中央',12,1),'gap_med':('道：次の出来事まで 中央m',30,-1),'gap_max':('道：次の出来事まで 最大m',80,-1),
 'field20_empty':('★野：20m以内が空の割合',.02,-1),'field40_kinds':('★野：40m以内の種類 中央',12,1),'floor8_empty':('★上の階：8m以内が空の割合',.15,-1),'room_empty':('★屋内：4m以内が3つ未満の割合',.15,-1),
 'site_parts_p10':('拠点の部品 少ない方から10%',30,1),'site_parts_med':('拠点の部品 中央',60,1),'site_kinds_med':('拠点の中の種類 中央',14,1),'kinds':('地方の部品の種類',160,1),'own_kinds':('地方の固有の種類',40,1),'dup':('同じ置き方の使い回し',.02,-1),'mono':('一望で同じ物が並びすぎる地点',.05,-1),
 'vig_bad':('★数えられない場面の割合',.02,-1),'vig_copy':('★焼き直しの場面（文か置き方）',0,-1),'vig_unseen':('★文の物が置かれていない場面の割合',.02,-1),'tone':('★隣り合う場面が同じ調子の割合',.05,-1),'loose':('★場面に属さない部品の割合',.02,-1)}
WHOLE={'kinds','own_kinds'}; OPT={'floor8_empty','room_empty'}   # 地方全体でしか意味の無い項目／上の階や屋内が無い区画では測らない項目
ROW=re.compile(r'^(wall|citywall|ice_wall|fence|rail|barricade|pier|pew|torch|grave|column|pillar|plank|chain_post|lantern_post|stub|rope_post|post|stake|pole|boardwalk|jetty|stairs|bridge|curb|hedge|net_rack)')
fam=lambda m: re.sub(r'(@far|_ruin)$','',re.sub(r'(_?[0-9]+|_[a-d])$','',{'walla':'wall','wallb':'wall','wallc':'wall','archb':'arch'}.get(m,m)))
ROOM=re.compile(r'house|hut|hall|shack|cabin|tent|crypt|cave|chapel|shed|roof')
txt=lambda v: v.strip() if isinstance(v,str) else ''
# ---------- 部品の大きさ
KIT=(ld('design/kit.json',{}) or {}).get('modules',{}); ENV=ld('game/assets/env.json',{}) or {}; SZ={}; eb=open('game/assets/env.bin','rb').read() if os.path.exists('game/assets/env.bin') else b''
for k,e in ENV.items():
    if e.get('v') and e['o']+e['v']*12<=len(eb): q=np.frombuffer(eb,'<f4',e['v']*3,e['o']).reshape(-1,3); SZ[k]=(q.min(0),q.max(0))
for k,v in KIT.items():
    s=v.get('bbox') or v.get('size')
    if v.get('built',True) and s: SZ[k]=(np.array([-s[0]/2,0.,-s[2]/2]),np.array([s[0]/2,s[1],s[2]/2]))
# ---------- 地形
Z=np.load('build/world.npz'); H=Z['h'].astype('f4'); N=H.shape[0]; HF=2560.; ST=2*HF/(N-1); wl=[ndimage.zoom(Z[k],N/Z[k].shape[0],order=0)[:N,:N].astype('f4') for k in('low','high')]; REG=Z['reg'].argmax(-1); RN='shio ashi oto kuro sake shimo'.split(); W=ld('design/world.json'); isl=W['start_island']
def at(G,x,z): return ndimage.map_coordinates(G,[(np.atleast_1d(z)+HF)/ST,(np.atleast_1d(x)+HF)/ST],order=1 if G is H else 0,mode='nearest')
def rid(x,z): x,z=np.atleast_1d(x),np.atleast_1d(z); q=at(REG,x,z)+1; return np.where(np.hypot(x-isl['x'],z-isl['z'])<250,0,q)   # ALL の番号
D={r:ld(f'design/regions/{r}.json') for r in ALL if os.path.exists(f'design/regions/{r}.json')}; MISS=[r for r in ONLY if r not in D]; ONLY=[r for r in ONLY if r in D]
stale=max([os.path.getmtime(f'design/regions/{r}.json') for r in D]+[0])>os.path.getmtime('build/world.npz')
BE=ld('design/bestiary.json',{}) or {}; PAPER={f['id'] for f in BE.get('foes',[]) if f.get('state')=='paper'}
for r in ALL:
    PAPER|={b['id'] for b in (ld(f'design/bosses/{r}.json',{}) or {}).get('bosses',[]) if b.get('state') in(None,'paper')}-{'boss_oldrek','boss_salt'}
# ---------- 部品・場面・出来事を集める
pt=[];V=[];EV=[];FL=[];RM=[];why=collections.defaultdict(collections.Counter)
for r,d in D.items():
    for s in d['sites']:
        gy=float(at(H,s['x'],s['z'])[0]); vs={}; ow=lambda p:(p['x']+(0 if p.get('abs') else s['x']),p['z']+(0 if p.get('abs') else s['z']))
        for v in s.get('vignettes',[]):
            if v.get('id') in vs or not v.get('id'): why[r]['場面の id が無い・重なる']+=1; continue
            x,z=ow({'x':v.get('x',0),'z':v.get('z',0),'abs':v.get('abs')}); vs[v['id']]=len(V); V.append(dict(r=r,s=s['id'],id=v['id'],x=x,z=z,R=float(v.get('r') or 0),line=txt(v.get('line')),who=txt(v.get('who')),what=txt(v.get('what')),bad=[],P=[]))
        for b in s.get('build',[]):
            x,z=ow(b); g=float(at(H,x,z)[0]); y=gy+b['y'] if b.get('y') is not None else g-(b.get('sink') or 0); m=b['m']; sc=b.get('s') or 1; vi=vs.get(b.get('v'),-1); drop=None
            if m not in SZ: drop='まだ無い部品'
            else:
                lo,hi=SZ[m]; h=(hi[1]-min(0,lo[1]))*sc; w=max(hi[0]-lo[0],hi[2]-lo[2])*sc
                if max(h,w)<.12: drop='小さすぎて見えない'
                elif y+hi[1]*sc<g+.03 and b.get('y') is None or y+hi[1]*sc<g-.5: drop='地面に埋まっている'
            if drop: why[r][drop]+=1; continue
            i=len(pt); pt.append((x,z,y,y+hi[1]*sc,w/2,m,fam(m),r,s['id'],vi,{'low':0,'high':1}.get(b.get('tide'),2),math.hypot(x-s['x'],z-s['z'])<=(s.get('r') or 20)+10,bool(ROW.match(fam(m)))))
            if vi>=0: V[vi]['P'].append(i)
            c_,s_=math.cos(b.get('a') or 0),math.sin(b.get('a') or 0)
            for q in KIT.get(m,{}).get('plat') or []:
                t=y+max(q['y0'],q['y1'])*sc
                if t-g<1.5 or q['w']*q['l']*4*sc*sc<12: continue
                nx,nz=max(1,int(q['w']*2*sc/4)),max(1,int(q['l']*2*sc/4))
                for a_ in range(nx):
                    for b_ in range(nz): u,v_=q['x']*sc+(-q['w']+(a_+.5)*2*q['w']/nx)*sc,q['z']*sc+(-q['l']+(b_+.5)*2*q['l']/nz)*sc; FL.append((x+u*c_+v_*s_,z-u*s_+v_*c_,t,i))
            if ROOM.search(m) and min(hi[0]-lo[0],hi[2]-lo[2])*sc>3 and h>2.4: RM.append((x,z,max(y,g),i))
        for k,L in(('敵',s.get('foes',[])),('物',s.get('items',[])),('仕掛け',s.get('mech',[])),('扉',s.get('gates',[])),('鐘',[s['bell']] if isinstance(s.get('bell'),dict) else [])):
            for f in L:
                if k=='敵' and f.get('k') in PAPER: why[r]['紙だけの敵（出来事に数えない）']+=1; continue
                EV.append((s['x']+(f.get('x') or 0),s['z']+(f.get('z') or 0),k+str(f.get('k') or f.get('kind') or f.get('type') or ''),{'low':0,'high':1}.get(f.get('tide'),2),r))
P={k:np.array([p[i] for p in pt]) for i,k in enumerate('x z y top w m f r s v tide near row'.split())} if pt else None
if P is None: sys.exit('部品が一つも無い')
n=len(pt)
# ---------- 物のまとまり：続いた列と、固めた同じ種類は一つ
fi,fc=np.unique(P['f'],return_inverse=True); rr=np.where(P['row'].astype(bool),np.clip(P['w'].astype(float),.5,8)*1.25+.4,.5); pr=cKDTree(np.c_[P['x'],P['z']]).query_pairs(20,output_type='ndarray') if n>1 else np.zeros((0,2),int)
k_=fc[pr[:,0]]==fc[pr[:,1]]; pr=pr[k_]; d_=np.hypot(P['x'][pr[:,0]]-P['x'][pr[:,1]],P['z'][pr[:,0]]-P['z'][pr[:,1]]); pr=pr[(d_<=rr[pr[:,0]]+rr[pr[:,1]])&(np.abs(P['y'][pr[:,0]]-P['y'][pr[:,1]])<3)]
mi,mc=np.unique(P['m'],return_inverse=True); tid=sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(pr)),(pr[:,0],pr[:,1])),(n,n)),directed=False)[1]
# ---------- 場面の検め
# 文に出る物が、その場面に本当に置いてあるか。左の語が文にあれば、右の部品が場面に要る（部品がまだ世界に無い語は、作るまで満たせない）
NEED=[(r'棺|柩',r'coffin'),(r'墓|塚',r'grave|cairn|coffin'),(r'骨|髑髏',r'bones|whale|skull'),(r'舟|船|筏',r'boat|hulk|wreck|ship|raft'),(r'櫂|艪|竿',r'oar|paddle|pole|rod'),(r'帆',r'sail|banner|tent|ship'),(r'錨',r'anchor'),(r'鎖',r'chain'),(r'鐘',r'bell|belfry'),(r'旗|幟',r'banner|flag'),(r'網',r'net'),(r'椅子|腰掛け|長椅子|寝床|寝台',r'pew|bed|chair|stool|bench|tent|log|slab|stump'),(r'荷車|車輪|片輪|駕籠|輿',r'cart|wheel|litter|palanquin'),(r'箱|樽|桶|壺|甕|籠',r'crate|barrel|pot|jar|basket|bucket|bin'),(r'灯|燭|蝋|松明|篝',r'torch|lantern|candle|campfire|lamp|brazier'),(r'焚き火|竈|炉|灰',r'campfire|crucible|foundry|stove|kiln|ash'),(r'梯子|石段|階段',r'ladder|stairs|ledge'),(r'井戸',r'well'),(r'扉|戸口|戸板|門',r'door|gate|arch'),(r'像|地蔵',r'statue|figure'),(r'柱|杭|支柱',r'pier|column|stub|post|pillar|pole|stake|log|stump'),(r'鍬|鋤|鑿|槌|鎌|鋸|斧|刃物|道具',r'tool|axe|hammer|chisel|saw|spade|anvil|shovel|sickle'),(r'剣|槍|矢|弓|盾|鎧|兜',r'sword|spear|arrow|bow|shield|armor|helm|axe'),(r'靴|草履|草鞋|手袋|釦|服|衣|着物|帯|袖|布',r'cloth|shoe|glove|rag|banner|garment|laundry|sail|tent'),(r'椀|皿|匙|鍋|釜|杯|茶碗',r'bowl|plate|spoon|cup|kettle|dish|cookpot'),(r'手紙|帳面|紙|札|書物',r'letter|book|paper|tag|ledger|sign|plaque|fuda'),(r'楽器|笛|太鼓|琴|弦',r'instrument|flute|drum|harp'),(r'足跡|手形|足形|手の跡|歯形|擦り?れ?た?跡|轍',r'footprint|print|track|decal|rut|scuff'),(r'縄|綱|紐|結び目',r'rope|cord|net|chain_post|bell_rope'),(r'玩具|人形|独楽',r'toy|doll'),(r'髪の毛|結い髪|血の|血痕',r'hair|blood|stain'),(r'貝|珊瑚|海藻|藻',r'coral|shell|kelp|weed'),(r'花束|供え花|苗',r'flower|plant|sprout|herb'),(r'瓦|屋根',r'roof|house|hut|tile'),(r'瓶|硝子',r'bottle|glass')]
def unseen(v):
    t=v['line']; k=' '.join(sorted({P['m'][i] for i in v['P']})); w=[(re.search(a,t).group(0),bool(re.search(b,k))) for a,b in NEED if re.search(a,t)]; no=[x for x,o in w if not o]; return no if w and len(no)*2>=len(w) else []
norm=lambda t: re.sub(r'[\s、。・「」『』（）()0-9０-９一二三四五六七八九十]','',t); grams=lambda t,k: {t[i:i+k] for i in range(len(t)-k+1)}
def sim_pairs(S,th,mn):   # 集合どうしの似かた（重なり÷和）が th 以上の組。疎行列で全部の組を調べる
    vo={}; I=[];J=[]
    for i,s in enumerate(S):
        if len(s)>=mn:
            for g in s: I.append(i); J.append(vo.setdefault(g,len(vo)))
    if not I: return []
    X=sparse.csr_matrix((np.ones(len(I),'f4'),(I,J)),(len(S),len(vo))); l=np.array([len(s) for s in S]); o=[]
    for a in range(0,len(S),1500): C=(X[a:a+1500]@X.T).tocoo(); i=C.row+a; q=(i<C.col)&(C.data/(l[i]+l[C.col]-C.data)>=th); o+=list(zip(i[q],C.col[q]))
    return o
sk=lambda t: re.sub(r'[^ぁ-ん]','＿',norm(t)); COPY={}; LN=[norm(v['line']) for v in V]
for i,j in sim_pairs([grams(t,3) for t in LN],.42,5): COPY.setdefault(j,(i,'文が似すぎ'))
for i,j in sim_pairs([{re.sub('＿+','＿',sk(v['line']))[a:a+5] for a in range(max(0,len(re.sub('＿+','＿',sk(v['line'])))-4))} for v in V],.62,6): COPY.setdefault(j,(i,'名詞だけ替えた文'))
FM=[[P['f'][i] for i in v['P']] for v in V]
def copied(a,b):   # 向き・鏡写し・少しのずれを許して、部品の並びが重なるか
    A_,B_=[(P['f'][i],P['x'][i]-V[a]['x'],P['z'][i]-V[a]['z']) for i in V[a]['P']],[(P['f'][i],P['x'][i]-V[b]['x'],P['z'][i]-V[b]['z']) for i in V[b]['P']]
    if min(len(A_),len(B_))<4: return False
    AX=np.array([q[1:] for q in A_]); BX=np.array([q[1:] for q in B_]); af=np.array([q[0] for q in A_]); bf=np.array([q[0] for q in B_]); best=0; rare=collections.Counter(bf)
    aa=sorted(range(len(af)),key=lambda i:rare[af[i]] or 99)[:5]; need=.6*min(len(af),len(bf))
    for i in aa:
        for j in aa:
            L=AX[j]-AX[i]; l=math.hypot(*L)
            if i==j or l<.8: continue
            for p in np.where(bf==af[i])[0][:6]:
                for q in np.where(bf==af[j])[0][:6]:
                    M=BX[q]-BX[p]; m_=math.hypot(*M)
                    if p==q or abs(m_-l)>.9: continue
                    for mir in(1,-1):
                        X=(AX-AX[i])*[1,mir]; t=math.atan2(M[1],M[0])-math.atan2(L[1]*mir,L[0]); c,s=math.cos(t),math.sin(t); Y=np.c_[X[:,0]*c-X[:,1]*s,X[:,0]*s+X[:,1]*c]+BX[p]
                        dd=np.hypot(Y[:,None,0]-BX[None,:,0],Y[:,None,1]-BX[None,:,1]); dd[af[:,None]!=bf[None,:]]=9; hit=min((dd.min(1)<.7).sum(),(dd.min(0)<.7).sum()); best=max(best,hit)
                        if best>=need: return True
    return False
for i,j in sim_pairs([{(f,k) for f,c in collections.Counter(F).items() for k in range(c)} for F in FM],.55,4):
    if j not in COPY and copied(i,j): COPY[j]=(i,'置き方が同じ')
for i,v in enumerate(V):
    q=v['P']; ok=[a for a in q if math.hypot(P['x'][a]-v['x'],P['z'][a]-v['z'])<=v['R']+1]; b=v['bad']
    if len(ok)<len(q): v['far']=len(q)-len(ok)
    if len(v['line'])<14: b.append('line が無いか短い')
    if len(v['who'])<1 or len(v['what'])<1: b.append('who か what が無い')
    if not 0<v['R']<=14: b.append('半径が0か14m超')
    T_={int(tid[a]) for a in ok}; g=at(H,P['x'][ok],P['z'][ok]) if ok else np.zeros(0); tp=P['top'][ok]-g if ok else np.zeros(0); fl=min([P['y'][a] for a in ok],default=0); tp2=P['top'][ok]-np.minimum(P['y'][ok],P['top'][ok]) if ok else tp
    if len(T_)<5: b.append(f'物が{len(T_)}つ（5つ以上）')
    if len({P['f'][a] for a in ok})<3: b.append('種類が3未満')
    if ok and tp2.max()<1.1: b.append('目を引く高さの物が無い')
    if ok and not (tp2<=.6).any(): b.append('足もとの物が無い')
    if i in COPY: b.append(f"{COPY[i][1]}：{V[COPY[i][0]]['s']}/{V[COPY[i][0]]['id']}")
    v['ok']=set(ok) if not b else set()
cnt=np.zeros(n,bool); capn=collections.defaultdict(set); over=set()
for v in V:
    for a in sorted(v['ok']):
        c=capn[(id(v),P['f'][a])]
        if tid[a] in c or len(c)<4: c.add(tid[a]); cnt[a]=True
        else: over.add(a)
for i in range(n):
    if cnt[i]: continue
    v=int(P['v'][i]); why[P['r'][i]]['場面に属さない（v が無い）' if v<0 else '一場面で同じ種類の五つ目から' if i in over else '場面の半径の外' if not V[v]['bad'] else '場面そのものが数えられない']+=1
# ---------- 歩く点を作る
RB=(ld('build/roads.json',{}) or {}).get('roads',{}); LN_=[np.array(p,float)[:,:2] for p in RB.values()]+[np.array(q['p'],float)[:,:2] for q in W['roads'] if q['id'] not in RB]
def pts(q): L=q.get('p',q.get('pts',q.get('points',[]))); return np.array([(p[0],p[1]) if isinstance(p,(list,tuple)) else (p['x'],p['z']) for p in L],float).reshape(-1,2)
LN_+=[pts(q) for d in D.values() for q in (d.get('roads') or [])+(d.get('paths') or [])]; RP=[]
for X in LN_:
    if len(X)<2: continue
    c=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))]; u=np.arange(0,c[-1]+1e-6,10.); RP.append(np.c_[np.interp(u,c,X[:,0]),np.interp(u,c,X[:,1])])
gx=np.abs(np.gradient(H,ST)[0]); gz=np.abs(np.gradient(H,ST)[1]); FLAT=np.hypot(gx,gz)<.9; res={}; OUT={}
allroad=cKDTree(np.vstack(RP)); sx=np.array([(s['x'],s['z']) for d in D.values() for s in d['sites']])
def field(t):
    w=FLAT&(H>wl[t]-.9); lb,k=ndimage.label(w); keep=np.unique(np.r_[lb[tuple(np.clip(np.round((np.vstack(RP)[:,::-1]+HF)/ST).astype(int),0,N-1).T)],lb[tuple(np.clip(np.round((sx[:,::-1]+HF)/ST).astype(int),0,N-1).T)]]); ok=np.isin(lb,keep[keep>0]); g=np.arange(4,N,8); I,J=np.meshgrid(g,g,indexing='ij'); q=ok[I,J]; x,z=J[q]*ST-HF,I[q]*ST-HF; q=inbox(x,z); x,z=x[q],z[q]; q=allroad.query(np.c_[x,z])[0]>12; return x[q],z[q]
FLD=[field(0),field(1)]
def look(X,Y,Zy,R,up,t,skip=None):   # 各点から R 以内の（物の印, 部品）。上下の階を分け、沈んだ物とその潮に無い物を除く
    k=np.where(cnt&(P['tide']!=1-t)&(P['top']>at(wl[t],P['x'],P['z'])+.1))[0]
    if len(k)==0 or len(X)==0: return np.zeros(0,int),np.zeros(0,int)
    M=cKDTree(np.c_[X,Y]).sparse_distance_matrix(cKDTree(np.c_[P['x'][k],P['z'][k]]),R,output_type='coo_matrix'); i,j=M.row,k[M.col]; q=(P['top'][j]>Zy[i]-1.5)&(P['y'][j]<Zy[i]+up); 
    if skip is not None: q&=j!=skip[i]
    return i[q],j[q]
uq=lambda i,key,m: np.bincount(np.unique(i.astype('i8')*10**7+key)//10**7,minlength=m)
famof={int(t):f for t,f in zip(tid,mc)}   # 並びすぎは、形の違う岩どうしを同じとは見ない（種類の数では同じと見る）
def meas(r,t):
    R_=ALL.index(r); o={}; L=[]; gaps=[]; e=[x for x in EV if x[3]!=1-t]; near=collections.defaultdict(int); ee=[]
    for x in e:   # 60m四方に同じ種類が四つ以上なら、三つまで
        k=(int(x[0]//60),int(x[1]//60),x[2]); near[k]+=1
        if near[k]<=3: ee.append(x[:2])
    TE=cKDTree(np.array(ee) if ee else np.array([[1e9,1e9]]))
    for q in RP:
        m=(rid(q[:,0],q[:,1])==R_)&inbox(q[:,0],q[:,1])&(at(H,q[:,0],q[:,1])>at(wl[t],q[:,0],q[:,1])-.9); run=0
        nr=TE.query(q)[0]<12
        for a,b in zip(m,nr):
            if not a: gaps.append(run) if run else None; run=0; continue
            if b: gaps.append(run) if run else None; run=0
            else: run+=10
        if run: gaps.append(run)
        L.append(q[m])
    L=np.vstack(L) if L else np.zeros((0,2)); m=len(L); y=at(H,L[:,0],L[:,1]) if m else np.zeros(0)
    if m:
        c={k:look(L[:,0],L[:,1],y,k,u,t) for k,u in((8,3),(20,12),(40,60))}; n8=uq(c[8][0],tid[c[8][1]],m); n20=uq(c[20][0],tid[c[20][1]],m); k40=uq(c[40][0],fc[c[40][1]],m); i,j=c[40]; u=np.unique(i.astype('i8')*10**7+tid[j]); ii=u//10**7; ff=np.array([famof[int(v)] for v in u%10**7],int); nrw=~np.array([bool(ROW.match(fam(mi[f]))) for f in ff],bool) if len(ff) else np.zeros(0,bool); mono=np.zeros(m,bool)
        if nrw.any(): v,w=np.unique(ii[nrw]*10**5+ff[nrw],return_counts=True); mono[np.unique((v//10**5)[w>6])]=True
        o.update(road_km=round(m/100,2),road8_empty=float((n8==0).mean()),road20_med=float(np.median(n20)),road20_empty=float((n20==0).mean()),road40_kinds=float(np.median(k40)),gap_med=float(np.median(gaps)) if gaps else 0.,gap_max=float(max(gaps,default=0)),mono=float(mono.mean()),worst=[[round(float(v)) for v in L[q]] for q in np.argsort(n20*100+n8,kind='stable')[:3]])
    x,z=FLD[t]; q=rid(x,z)==R_; x,z=x[q],z[q]
    if len(x): i,j=look(x,z,at(H,x,z),20,12,t); n20=uq(i,tid[j],len(x)); i,j=look(x,z,at(H,x,z),40,60,t); bad=np.where(n20==0)[0]; o.update(field_ha=round(len(x)*.0256,1),field20_empty=float((n20==0).mean()),field40_kinds=float(np.median(uq(i,fc[j],len(x)))))
    if len(x) and len(bad):   # 空き地の真ん中（いちばん物から遠い所）
        k=np.where(cnt)[0]; d=cKDTree(np.c_[P['x'][k],P['z'][k]]).query(np.c_[x,z])[0] if len(k) else np.full(len(x),999.); a=int(np.argmax(d)); o['hole']=[round(float(x[a])),round(float(z[a])),round(float(d[a]))]
    for nm,S_,R,up,mn in(('floor8_empty',FL,8,3,1),('room_empty',RM,4,4,3)):
        S_=[f for f in S_ if pt[f[3]][7]==r and inbox(f[0],f[1])[0] and pt[f[3]][10]!=1-t]
        if S_: a=np.array(S_); i,j=look(a[:,0],a[:,1],a[:,2],R,up,t,a[:,3].astype(int)); o[nm]=float((uq(i,tid[j],len(a))<mn).mean())
    return o
ANY=False
for r in ONLY:
    a=[meas(r,t) for t in(0,1)]; o={}
    for k in {**a[0],**a[1]}:
        v=[(q.get(k),t) for t,q in enumerate(a) if q.get(k) is not None]
        if k in GATE: w=min(v,key=lambda x:x[0]*GATE[k][2]); o[k]=w[0]; o.setdefault('tide',{})[k]=w[1]
        else: o[k]=v[0][0] if k!='worst' and k!='hole' else [x[0] for x in v]
    S=[s for s in D[r]['sites'] if inbox(s['x'],s['z'])[0]]; ids={s['id'] for s in S}; mk=(P['r']==r)&inbox(P['x'],P['z']); mv=[i for i,v in enumerate(V) if v['r']==r and inbox(v['x'],v['z'])[0]]
    if S:
        by=collections.defaultdict(set); bf=collections.defaultdict(set)
        for i in np.where(cnt&(P['r']==r)&P['near'].astype(bool))[0]: by[P['s'][i]].add(int(tid[i]) if P['row'][i] else -int(i)-1); bf[P['s'][i]].add(P['f'][i])
        z=[len(by[s['id']]) for s in S]; k_={f for i,f in enumerate(P['f']) if cnt[i] and P['r'][i]==r}; oth={f for i,f in enumerate(P['f']) if P['r'][i]!=r}
        o.update(sites=len(S),site_parts_p10=float(np.percentile(z,10)),site_parts_med=float(np.median(z)),site_kinds_med=float(np.median([len(bf[s['id']]) for s in S])),thin=[f"{s['id']}({len(by[s['id']])})" for s in sorted(S,key=lambda s:len(by[s['id']]))[:6]])
        if BOX is None: o.update(kinds=len(k_),own_kinds=len(k_-oth))
    o['loose']=float((P['v'][mk].astype(int)<0).mean()) if mk.any() else 1.; o['parts']=int(mk.sum()); o['counted']=int((mk&cnt).sum()); o['vigs']=len(mv)
    if mv:
        o['vig_bad']=float(np.mean([bool(V[i]['bad']) for i in mv])); o['vig_copy']=float(sum(i in COPY for i in mv)); us=[(V[i]['s']+'/'+V[i]['id'],unseen(V[i])) for i in mv]; o['vig_unseen']=float(np.mean([bool(u) for _,u in us])); o['unseen']=[[a,'・'.join(u)] for a,u in us if u]; o['unseen_words']=collections.Counter(x for _,u in us for x in u).most_common(24); g=[i for i in mv if V[i]['ok']]; t2=[]
        for i,j in (cKDTree([(V[i]['x'],V[i]['z']) for i in g]).query_pairs(25) if len(g)>1 else []):
            a_,b_=[collections.Counter(P['f'][q] for q in V[g[k]]['ok']) for k in(i,j)]; cs=sum(a_[f]*b_[f] for f in a_)/math.sqrt(sum(v*v for v in a_.values())*sum(v*v for v in b_.values())); hh=[max(P['top'][q]-P['y'][q] for q in V[g[k]]['ok']) for k in(i,j)]; ta=[max(V[g[k]]['ok'],key=lambda q:P['top'][q]-P['y'][q]) for k in(i,j)]; t2.append(cs>.7 or P['f'][ta[0]]==P['f'][ta[1]] and abs(hh[0]-hh[1])<.2*max(hh))
        o['tone']=float(np.mean(t2)) if t2 else 0.
    # 置き方の指紋（前からの検査。場面を書いていない部品にも効く）
    res[r]=o
sig=collections.defaultdict(list)
for r,d in D.items():
    for s in d['sites']:
        B=s.get('build',[]); q=[(p['x'],p['z']) for p in B]
        if len(q)<4: continue
        dd,ii=cKDTree(q).query(q,4)
        for i in range(len(q)):
            if dd[i][3]>7 or ROW.match(fam(B[i]['m'])): continue
            b=[math.atan2(q[j][0]-q[i][0],q[j][1]-q[i][1]) for j in ii[i][1:]]; sig[(fam(B[i]['m']),)+tuple((fam(B[j]['m']),round(dd[i][k+1]*2),round(((b[k]-b[0])%(2*math.pi))/.35)) for k,j in enumerate(ii[i][1:]))].append((r,s['id'],i))
for r in ONLY:
    ids={s['id'] for s in D[r]['sites'] if inbox(s['x'],s['z'])[0]}; al=[(x,len(v)>1) for v in sig.values() for x in v if x[0]==r and x[1] in ids]; res[r]['dup']=float(np.mean([b for _,b in al])) if al else 0.
# ---------- 書き出し
f=lambda k,v: f'{v:.0%}' if 0<GATE[k][1]<1 else f'{v:.0f}'; fails={}
def cell(r,k):
    global ANY; o=res[r]; v=o.get(k); t='' if o.get('tide',{}).get(k,0)==0 else '満'
    if BOX is not None and k in WHOLE: return '（地方全体で）'
    if v is None:
        if k in OPT: return '在る所なし'
        fails.setdefault(r,[]).append(k); return '**測る物が無い ×**'
    g,sg=GATE[k][1:]; ok=(v-g)*sg>=0
    if not ok: fails.setdefault(r,[]).append(k)
    return f(k,v)+t if ok else f'**{f(k,v)}{t} ×**'
T=[f"| {nm} | {'以上' if sg>0 else '以下'} {f(k,g)} | "+' | '.join(cell(r,k) for r in ONLY)+' |' for k,(nm,g,sg) in GATE.items()]
nmr={'shima':'始まりの島','shio':'白塩の原','ashi':'葦の沈み森','oto':'段々の王都','kuro':'黒砂の炉浜','sake':'大裂け目','shimo':'霜鳴きの嶺'}
out=[f"# 歩く密度（{time.strftime('%Y-%m-%d %H:%M')}{'　区画 '+(bk['name'] if bk else str(BOX)) if BOX else ''}）",'','**'+('不合格' if fails or MISS else '数の関門は通過（合否は審査役が写真を見て決める）')+'**　'+'　'.join(f"{nmr[r]}：不合格 {len(fails.get(r,[]))}項目" for r in ONLY)+(f"　未提出：{'・'.join(MISS)}" if MISS else ''),'']
if stale: out+=['地形（build/world.npz）が設計より古い。埋まり・水の判定は `tools/build_world.py` の後にもう一度。','']
out+=['数えるのは、正しい場面に属し、見える部品だけ（決まりは道具の頭と docs/17）。「満」は満ち潮の時の方が悪かった値。','','| 項目 | 合格線 | '+' | '.join(nmr[r] for r in ONLY)+' |','|---|---|'+'---|'*len(ONLY)]+T
out+=['','## 数えた部品と、落とした理由','','| | '+' | '.join(nmr[r] for r in ONLY)+' |','|---|'+'---|'*len(ONLY),'| 置いた部品（この範囲） | '+' | '.join(str(res[r]['parts']) for r in ONLY)+' |','| 数えた部品 | '+' | '.join(str(res[r]['counted']) for r in ONLY)+' |','| 場面 | '+' | '.join(str(res[r]['vigs']) for r in ONLY)+' |']
for k in sorted({k for r in ONLY for k in why[r]}): out.append(f'| 落とした：{k}（地方全体） | '+' | '.join(str(why[r][k]) for r in ONLY)+' |')
out+=['','## 直しに行く所','']
for r in ONLY:
    o=res[r]; out+=[f"- **{nmr[r]}**　道でいちばん薄い地点：{o.get('worst','道が無い（paths を書く）')}　野でいちばん広い空き（x, z, 物までm）：{o.get('hole','なし')}　部品の少ない拠点：{'・'.join(o.get('thin',[])) or '拠点なし'}"]
B_=[(v,i) for i,v in enumerate(V) if v['bad'] and v['r'] in ONLY and inbox(v['x'],v['z'])[0]]
if B_: out+=['','## 数えられない場面','','| 地方 | 拠点/場面 | 理由 |','|---|---|---|']+[f"| {nmr[v['r']]} | {v['s']}/{v['id']} | {'、'.join(v['bad'])} |" for v,_ in B_[:80]]+([f'ほか {len(B_)-80} 件'] if len(B_)>80 else [])
for r in ONLY:
    if res[r].get('unseen'): out+=['',f"## 文にあって、置かれていない物（{nmr[r]}　{len(res[r]['unseen'])}場面）",'','多い順：'+'、'.join(f'{a} {b}' for a,b in res[r]['unseen_words']),'','| 場面 | 無い物 |','|---|---|']+[f'| {a} | {b} |' for a,b in res[r]['unseen'][:60]]
name='build/walk_density'+('_'+(bk['id'] if bk else 'box') if BOX else ''); os.makedirs('build',exist_ok=True); open(name+'.md','w').write('\n'.join(out)+'\n'); print('\n'.join(out[:60]))
rows=[dict(m=str(P['m'][i]),f=str(P['f'][i]),x=round(float(P['x'][i]),2),z=round(float(P['z'][i]),2),y=round(float(P['y'][i]),2),top=round(float(P['top'][i]),2),w=round(float(P['w'][i]),2),g=round(float(at(H,P['x'][i],P['z'][i])[0]),2),tide=int(P['tide'][i]),ok=bool(cnt[i]),s=str(P['s'][i])) for i in np.where(inbox(P['x'],P['z']) if BOX else np.isin(P['r'],ONLY))[0]]
json.dump(dict(at=time.strftime('%Y-%m-%dT%H:%M'),box=BOX,res=res,fails=fails,gate={k:v[1] for k,v in GATE.items()},parts=rows if BOX else []),open(name+'.json','w'),ensure_ascii=False)
if '--log' in A:
    p='design/density_log.json'; h=ld(p,[]); h.append(dict(at=time.strftime('%Y-%m-%dT%H:%M'),box=BOX,block=bk['id'] if bk else None,rule=2,**{r:{k:v for k,v in o.items() if k in GATE} for r,o in res.items()})); json.dump(h,open(p,'w'),ensure_ascii=False,indent=0)
sys.exit(1 if fails or MISS else 0)
