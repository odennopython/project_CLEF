"""世界の検査：design/ontology.json の auto 項目と、壊れた置き方（到達・水没・扉・部品）を調べる。
使い方： python tools/audit_world.py [--root 別の作業場] [--only shio,oto]
出力： build/audit.json・build/audit.md（いちばん上が密度の関門の合否表）・build/density.png（空白地帯の地図）。止める不合格が一つでもあれば終了コード 1。
測れない項目は「測定不能」と書き、合格には数えない。作りかけ・未提出は不合格と同じに扱う。"""
import numpy as np, json, os, sys, time, glob, re, math, collections
from scipy import sparse, ndimage
from scipy.sparse import csgraph
from scipy.spatial import cKDTree
T0=time.time(); arg=lambda k,d=None: sys.argv[sys.argv.index(k)+1] if k in sys.argv else d
ROOT=os.path.abspath(arg('--root',os.path.dirname(os.path.abspath(__file__))+'/..')); ONLY=set(filter(None,(arg('--only') or '').split(',')))
def log(*a): print(f'{time.time()-T0:5.1f}s',*a,flush=True)
JOG=4.25; SLOPE=1.25; WADE=1.30; SHALLOW=.35; EYE=1.6
BIG={'legacy','boss'}; MID={'dungeon','field','bell'}; KINDS=BIG|MID|{'vista','npc','secret','camp'}; EST=dict(legacy=8,boss=4,dungeon=8,field=3,bell=1,camp=2,vista=1,npc=1,secret=1)
FOES={'axe','spear','elite','knight','archer','monk','diver','giant','hound'}
SITE_KEYS=set('id name kind x z r level hook idea patterns avoids tide landmark ground build foes items bell gates lights story arena required clues after warn est_min note notes ground_y size spaces layer mech beats scatter links'.split()); ITEM_KINDS={'echo','flask','weapon','charm','key','lore'}
SEV=['止める','高','中','低']; FIND=[]; MET=[]; NM=[]
def find(sev,ap,check,region,site,value,limit,fix,at=None): FIND.append(dict(severity=sev,ap=ap,check=check,region=region,site=site,value=value,threshold=limit,fix=fix,**({'at':[round(float(v)) for v in at]} if at is not None else {})))
def load(p,need=True):
    q=os.path.join(ROOT,p)
    if not os.path.exists(q):
        if need: NM.append(dict(ap=None,metric=p,missing=p,why='ファイルが無い'))
        return None
    try: return json.load(open(q,encoding='utf-8'))
    except Exception as e: find('止める',None,'読めないファイル',None,p,str(e)[:120],'正しい JSON','カンマ・引用符・コメントの混入を直す'); return None
num=lambda v: isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v)
txt=lambda v: isinstance(v,str) and v.strip()!=''
W=load('design/world.json') or {}; ONT=load('design/ontology.json') or {'antipatterns':[]}; KIT=(load('design/kit.json') or {}).get('modules',{}); ENV=load('game/assets/env.json',False) or {}; RB=(load('build/roads.json') or {}).get('roads',{}); QU=load('design/quests.json',False); FS=load('design/foes.json',False); FOES|={k for k in ((FS or {}).get('foes',FS) or {}) if not k.startswith('boss')}
AP={}
for a in ONT['antipatterns']:
    for c_ in [a['check']]+a.get('also',[]):
        if c_['type']=='auto': AP[c_['metric']]=dict(id=a['id'],name=a['name'],check=c_)
MAIN=set(AP); APID={a['id'] for a in ONT['antipatterns']}
LEVEL={r['id']:r['level'] for r in W.get('regions',[])}; RID=[r['id'] for r in W.get('regions',[])]; RNAME={r['id']:r['name'] for r in W.get('regions',[])}; RNAME['shima']='始まりの島'; LEVEL['shima']=1
CHECKED=set(); OPS={'<':lambda v,t:v<t,'>=':lambda v,t:v>=t-1e-9,'<=':lambda v,t:v<=t+1e-9,'==':lambda v,t:abs(v-t)<1e-9}
def limit(metric,scope=None):
    t=AP[metric]['check']['threshold']; return t['op'],t.get('overrides',{}).get(scope,t['value']),t['unit']
def metric(m,value,scope='全体',note='',prov=False):
    CHECKED.add(m)
    if m not in AP: NM.append(dict(ap=None,metric=m,missing='ontology.json にこの項目が無い',why='検査の定義が無い')); return True
    op,t,u=limit(m,scope); ok=OPS[op](value,t); MET.append(dict(ap=AP[m]['id'],metric=m,name=AP[m]['name'],scope=scope,value=round(float(value),3),op=op,threshold=t,unit=u,ok=bool(ok),provisional=prov,note=note)); return ok
def nm(m,missing,why):
    CHECKED.add(m); NM.append(dict(ap=AP[m]['id'] if m in AP else None,metric=m,missing=missing,why=why))
apid=lambda m: AP[m]['id'] if m in AP else None
def lim(m,scope=None):
    if m not in AP: return '—'
    op,t,u=limit(m,scope); return {'>=':'≧','<=':'≦','==':'＝','<':'＜'}[op]+f'{t:g}'+('' if u=='割合' else u)
def gram(s): s=re.sub(r'[\s、。・「」『』（）()]','',s or ''); return {s[i:i+2] for i in range(len(s)-1)} or {s}
def jac(a,b): a,b=gram(a),gram(b); return len(a&b)/max(1,len(a|b))
# ---------- 読み込みと整形
REG=[]; seen_site={}; seen={}
files=sorted(glob.glob(ROOT+'/design/regions/*.json'))
for f in files:
    g=load('design/regions/'+os.path.basename(f))
    if not isinstance(g,dict): continue
    rid=g.get('id') or os.path.basename(f)[:-5]; g['id']=rid
    if ONLY and rid not in ONLY: continue
    if rid not in LEVEL: find('高',None,'知らない地方',rid,None,rid,'world.json の regions','id を '+'・'.join(RID)+'・shima のどれかに直す')
    REG.append(g)
MISSING=[r for r in RID if r not in {g['id'] for g in REG}]; PROV=bool(MISSING)
S=[]; PATHS=[]
def lst(o,k,rid,sid):
    v=o.get(k) or []
    if not isinstance(v,list): find('止める',None,'形の誤り',rid,sid,f'{k} が配列でない','配列',f'{k} を [...] にする'); return []
    return [q for q in v if isinstance(q,dict)]
def dup(kind,i,rid,sid):
    if not txt(i): find('止める',None,f'{kind}の id が無い',rid,sid,i,'文字列',f'{kind}に id を付ける'); return
    if (kind,i) in seen: find('止める',None,'id の重複',rid,sid,f'{kind} {i}（先に {seen[kind,i]}）','一つだけ',f'「{i}」を {rid}_ で始まる別の名前に変える')
    else: seen[kind,i]=f'{rid}/{sid}'
for g in REG:
    rid=g['id']
    for p in lst(g,'paths',rid,None):
        dup('道',p.get('id'),rid,p.get('id'))
        if isinstance(p.get('p'),list) and len(p['p'])>1 and all(isinstance(q,list) and len(q)==2 and num(q[0]) and num(q[1]) for q in p['p']): PATHS.append(dict(id=p.get('id'),w=p.get('w',2.2),p=p['p'],rid=rid,floor=p.get('floor')))
        else: find('止める',None,'形の誤り',rid,p.get('id'),'paths.p','[[x,z],…] が2点以上','道の点を直す')
    for s in lst(g,'sites',rid,None):
        sid=s.get('id'); dup('拠点',sid,rid,sid)
        if not (num(s.get('x')) and num(s.get('z'))): find('止める',None,'形の誤り',rid,sid,f"x={s.get('x')} z={s.get('z')}",'数値','x と z に世界座標を入れる'); continue
        s=dict(s); s['rid']=rid; s['r']=s['r'] if num(s.get('r')) and s['r']>0 else 20; s['kind']=s.get('kind'); s['level']=s['level'] if num(s.get('level')) else LEVEL.get(rid,1)
        for k in('foes','items','gates','build','ground'): s[k]=lst(s,k,rid,sid)
        if s['kind'] not in KINDS: find('高',None,'知らない kind',rid,sid,s['kind'],'・'.join(sorted(KINDS)),'決めた種類のどれかに直す')
        unk=set(s)-SITE_KEYS-{'rid'}
        if unk: find('低',None,'約束に無い欄',rid,sid,'・'.join(sorted(unk)),'docs/10 の欄','読まれない欄なので消すか、ディレクターに追加を頼む')
        for k in('name','hook','idea','story'):
            if not txt(s.get(k)): find('中' if s['kind'] in BIG|MID else '低',None,'空の欄',rid,sid,k,'文字列',f'{k} を一文で書く')
        for a in s.get('avoids') or []:
            if a not in APID: find('低',None,'知らない番号',rid,sid,a,'AP-01〜','ontology.json の番号に直す')
        for a in s.get('patterns') or []:
            if not re.fullmatch(r'LP-(0[1-9]|1\d|2[0-6])',str(a)): find('低',None,'知らない番号',rid,sid,a,'LP-01〜LP-26','docs/12 の番号に直す')
        if rid in LEVEL and abs(s['level']-LEVEL[rid])>1: find('中',None,'段階のずれ',rid,sid,s['level'],f'地方の段階 {LEVEL[rid]}±1','level を直すか、境目に warn を置く')
        S.append(s)
BY=collections.defaultdict(list); [BY[s['rid']].append(s) for s in S]; have=[g['id'] for g in REG]
def world(s,o): return s['x']+(o.get('x') or 0),s['z']+(o.get('z') or 0)
BELL=[dict(s=s,x=world(s,s['bell'])[0],z=world(s,s['bell'])[1],warp=s['bell'].get('warp',True) is not False) for s in S if isinstance(s.get('bell'),dict)]
for s in S:
    if s['kind']=='bell' and not isinstance(s.get('bell'),dict): find('止める',None,'鐘の無い鐘の拠点',s['rid'],s['id'],'bell が無い','bell:{x,z,a,name}','bell を書くか kind を変える')
log('読み込み',len(REG),'地方',len(S),'拠点',len(PATHS),'脇道')
# ---------- 数合わせ（数だけ満たした拠点）。ここで落ちた拠点は、密度のどの数にも入れない
PIECES=dict(legacy=120,dungeon=40,boss=25,field=15,camp=12,bell=8,npc=6,secret=6,vista=5); PAD=collections.defaultdict(list)
def trig(t,n=3): t=re.sub(r'[\s、。・「」『』（）()]','',t or ''); return {t[i:i+n] for i in range(len(t)-n+1)}
def similar(sets,th,mn=6):
    ix={}; R_=[];C_=[]; ok=[len(q)>=mn for q in sets]
    for i,q in enumerate(sets):
        if ok[i]:
            for g_ in q: R_.append(i); C_.append(ix.setdefault(g_,len(ix)))
    if not R_: return []
    M=sparse.csr_matrix((np.ones(len(R_),'f4'),(R_,C_)),shape=(len(sets),len(ix))); I=sparse.triu(M@M.T,1).tocoo(); n_=np.array([len(q) for q in sets]); j=I.data/(n_[I.row]+n_[I.col]-I.data); k=j>=th; return list(zip(I.row[k],I.col[k],j[k]))
def layout(s):
    # 部品どうしの組と距離の分布。回しても、裏返しても、ずらしても変わらない
    B_=[(str(b.get('m')).replace('@far',''),b.get('x') or 0,b.get('z') or 0) for b in s['build'] if num(b.get('x',0)) and num(b.get('z',0))]
    if len(B_)<5: return None
    if len(B_)>90: c_=np.mean([b[1:] for b in B_],0); B_=sorted(B_,key=lambda b:(b[0],math.hypot(b[1]-c_[0],b[2]-c_[1])))[::max(1,len(B_)//90)][:90]
    X=np.array([[b[1],b[2]] for b in B_]); D=np.hypot(*(X[:,None]-X[None]).transpose(2,0,1)); v=collections.Counter(); nm_=[b[0] for b in B_]
    for i in range(len(B_)):
        for j in range(i): d=D[i,j]/1.5; k=int(d); key='|'.join(sorted((nm_[i],nm_[j]))); v[f'{key}:{k}']+=1-(d-k); v[f'{key}:{k+1}']+=d-k
    return v
def near_layout(th=.75):
    V=[layout(s) for s in S]; ix={}; R_=[];C_=[];D_=[]
    for i,v in enumerate(V):
        for k,x in (v or {}).items(): R_.append(i); C_.append(ix.setdefault(k,len(ix))); D_.append(math.sqrt(x))
    if not R_: return []
    M=sparse.csr_matrix((D_,(R_,C_)),shape=(len(V),len(ix)),dtype='f4'); n_=np.sqrt(np.asarray(M.multiply(M).sum(1)).ravel()); n_[n_==0]=1; M=sparse.diags(1/n_)@M; I=sparse.triu(M@M.T,1).tocoo(); k=I.data>=th; return list(zip(I.row[k],I.col[k],I.data[k]))
def decisions(s):
    o=[]; k=s['kind']
    if s['foes']: o.append('戦い')
    if s['gates']: o.append('扉')
    if lst(s,'mech',s['rid'],s['id']): o.append('仕掛け')
    if any(i.get('kind') in ITEM_KINDS-{'echo'} for i in s['items']): o.append('報酬')
    if isinstance(s.get('bell'),dict): o.append('鐘')
    if k=='npc': o.append('人')
    if k=='vista' and s.get('landmark'): o.append('眺め')
    if any(q.get('tide') in('low','high') for q in s['foes']+s['build']+s['items']+lst(s,'ground',s['rid'],s['id'])): o.append('潮')
    return o
pad=lambda s,why,fix,lim_: (PAD[s['id']].append(why),find('止める','AP-49' if 'AP-49' in APID else None,'数合わせ',s['rid'],s['id'],why,lim_,fix))
for s in S:
    if s['rid']=='shima': pass
    n_=len(s['build']); mn=PIECES.get(s['kind'],10); d=decisions(s); need=2 if s['kind'] in BIG|{'dungeon','field'} else 1
    if n_<mn: pad(s,f'置いた部品が {n_} 個',f"{s['kind']} に見合う場所を作る。あと {mn-n_} 個以上、出来事の跡が読める置き方で",f'{mn}個以上')
    if len(d)<need: pad(s,f"判断が無い（あるのは：{'・'.join(d) or 'なし'}）",'戦い・扉・仕掛け・潮の入れ替わり・人・残響でない報酬のうち、足りない分を作る',f'{need}種類以上')
    if len(trig(s.get('idea')))<8: pad(s,'仕掛けの文が無いか短すぎる','idea に、ここだけで起きる事を書き、置き方で実現する','10字以上の固有の文')
for i,j,v in similar([trig(s.get('idea')) for s in S],.42): pad(S[j],f"{S[i]['id']} と仕掛けの文が {v*100:.0f}% 同じ",'言い換えでなく、別の仕掛けにする','42%未満')
for i,j,v in similar([trig(re.sub(r'[^ぁ-ん、。]','',s.get('idea') or ''),4) for s in S],.62,9): pad(S[j],f"{S[i]['id']} と文の型が同じ（名詞だけ差し替え、{v*100:.0f}%）",'型に流し込んだ文をやめ、この場所の出来事から書く','62%未満')
for i,j,v in near_layout(): pad(S[j],f"{S[i]['id']} と間取りが {v*100:.0f}% 同じ（回転・反転を含む）",'部品の配置を作り直す。通り道・高さ・見え方まで変える','75%未満')
sigs=collections.defaultdict(list)
for s in S:
    if s['foes'] and s.get('patterns'): sigs[(tuple(sorted(map(str,s['patterns']))),tuple(sorted(collections.Counter(str(f.get('k')) for f in s['foes']).items())),tuple(sorted(collections.Counter(str(b.get('m')) for b in s['build'][:400]))) [:6],tuple(sorted({str(f.get('tide')) for f in s['foes']})))].append(s)
for L_ in sigs.values():
    for s in L_[1:]: pad(s,f"{L_[0]['id']} と『型×敵×地形×潮』が同じ",'敵の組・使う型・地形・潮のうち二つ以上を変える','重複0')
if '--similar' in sys.argv:
    for t_,L_ in (('仕掛け',similar([trig(s.get('idea')) for s in S],.12)),('文の型',similar([trig(re.sub(r'[^ぁ-ん、。]','',s.get('idea') or ''),4) for s in S],.2,9)),('間取り',near_layout(.5))): print(t_,[(S[i]['id'],S[j]['id'],round(float(v),2)) for i,j,v in sorted(L_,key=lambda q:-q[2])[:8]])
REAL=[s for s in S if s['id'] not in PAD]; log('数合わせ',len(PAD),'/',len(S))
# ---------- 地形
Z=None; wp=ROOT+'/build/world.npz'
if os.path.exists(wp) and W:
    Z=np.load(wp); h=Z['h'].astype('f4'); SZ=W['size']; HF=SZ/2; ST=SZ/(h.shape[0]-1); regm=Z['reg'].argmax(-1).astype('i1') if Z['reg'].shape[:2]==h.shape else None; lo,hi=Z['low'],Z['high']; path_m=Z['path']
    newest=max([os.path.getmtime(f) for f in files]+[os.path.getmtime(ROOT+'/design/world.json')]); STALE=newest>os.path.getmtime(wp)+1
    if STALE: find('止める',None,'古い地形',None,None,'design が build/world.npz より新しい','同じか古い','tools/build_world.py を回してからもう一度検査する。個々の地形の指摘は暫定なので「高」へ下げてある')
else: STALE=False; NM.append(dict(ap=None,metric='地形に関わる全項目',missing='build/world.npz',why='先に tools/build_world.py を回す'))
def tsev(): return '高' if STALE else '止める'
def at(f,x,z,o=1):
    k=(f.shape[0]-1)/SZ; return ndimage.map_coordinates(f,[(np.asarray(z,float)+HF)*k,(np.asarray(x,float)+HF)*k],order=o,mode='nearest')
def H(x,z): return float(at(h,[x],[z])[0])
def rgn(x,z):
    i=np.clip(np.round((np.asarray(z,float)+HF)/ST).astype(int),0,h.shape[0]-1); j=np.clip(np.round((np.asarray(x,float)+HF)/ST).astype(int),0,h.shape[0]-1); return regm[i,j]
def rot(a,x,z): c,s=math.cos(a),math.sin(a); return x*c+z*s,-x*s+z*c
# 部品 → 当たりと歩ける面（世界座標）
ENVCOL=dict(wall=[dict(w=3.05,l=.65,h=5,b=-3)],wallb=[dict(w=3.05,l=.65,h=4,b=-3)],tower=[dict(w=5,l=5,h=30,b=-3)],gate=[dict(x=-4.9,r=2,h=11),dict(x=4.9,r=2,h=11),dict(x=-3.1,w=1.45,l=1.5,h=9),dict(x=3.1,w=1.45,l=1.5,h=9)],house=[dict(x=-3.15,w=.3,l=2.7,h=5),dict(x=3.15,w=.3,l=2.7,h=5)])
COLS=[]; PLATS=[]; unknown=collections.Counter(); known=set(KIT)|set(ENV)
for s in S:
    cy=H(s['x'],s['z']) if Z is not None else 0.
    for n,b in enumerate(s['build']):
        m=str(b.get('m')); base=m.replace('@far','')
        if (KIT or ENV) and base not in known: unknown[(s['rid'],s['id'],m)]+=1; continue
        if not all(num(b.get(k,0)) for k in('x','z','a','s','y','sink')): find('止める',None,'形の誤り',s['rid'],s['id'],f'build[{n}] {m}','数値','x・z・a・s・y を数値にする'); continue
        if Z is None: continue
        x,z=world(s,b); a=b.get('a') or 0; sc=b.get('s') or 1; y=(cy+b['y'] if num(b.get('y')) else H(x,z))-(b.get('sink') or 0); k=KIT.get(base,{})
        for c in k.get('col') or ENVCOL.get(base,[]):
            dx,dz=rot(a,c.get('x',0)*sc,c.get('z',0)*sc); COLS.append((x+dx,z+dz,a+c.get('a',0),c.get('r',0)*sc,c.get('w',0)*sc,c.get('l',0)*sc,y+c.get('h',3)*sc,y+c.get('b',-3)*sc,s,m))
        for c in k.get('plat') or []:
            dx,dz=rot(a,c.get('x',0)*sc,c.get('z',0)*sc); PLATS.append((x+dx,z+dz,a+c.get('a',0),c['w']*sc,c['l']*sc,y+c['y0']*sc,y+c['y1']*sc,s))
for (rid,sid,m),n in unknown.items():
    near=sorted(known,key=lambda k:-jac(k+k[:1],m+m[:1]))[:3]; find('止める',None,'知らない部品',rid,sid,f'{m}×{n}','kit.json か env.json の名前',f"近い名前：{'・'.join(near)}。無ければ docs/regions/{rid}.md の「欲しい部品」へ")
foejs=''.join(open(f,encoding='utf-8').read() for f in glob.glob(ROOT+'/game/js/*.js')); bossless=set()
try: FOES=FOES|{f['id'] for f in json.load(open(ROOT+'/design/bestiary.json')).get('foes',[])}   # 種類の正は図鑑
except Exception as e: find('高',None,'読めない',None,'design/bestiary.json',str(e)[:80],'JSON','直す')
for s in S:
    for f in s['foes']:
        k=str(f.get('k'))
        if k.startswith('boss_'):
            if foejs and k not in foejs and k not in bossless: bossless.add(k); find('低',None,'未実装のボス',s['rid'],s['id'],k,'game/js に登録','敵と戦闘の班に作りを頼む（置き方の誤りではない）')
        elif k not in FOES: find('止める',None,'知らない敵',s['rid'],s['id'],k,'design/bestiary.json の id・boss_*','決めた種類に直す')
        if f.get('tide') not in(None,'low','high'): find('止める',None,'形の誤り',s['rid'],s['id'],f"foes.tide={f.get('tide')}",'low か high','書かなければ両方の潮で居る')
# ---------- 道
def dens(P,ds=2.):
    P=np.asarray(P,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]; t=np.arange(0,d[-1]+1e-6,ds); return np.stack([np.interp(t,d,P[:,k]) for k in range(P.shape[1])],1),t
LINES=[]
for r in W.get('roads',[]): LINES.append(dict(id=r['id'],w=r.get('w',3.5),main=True,rid=None,tidal='tidal' in r,p=RB.get(r['id']) or r['p']))
for r in PATHS: LINES.append(dict(id=r['id'],w=r['w'],main=False,rid=r['rid'],tidal=False,p=RB.get(r['id']) or r['p']))
for L in LINES: L['q'],L['t']=dens(L['p'])
if S and not LINES: nm('road_event_gap_p95','world.roads','道が無い')
RTREE=cKDTree(np.vstack([L['q'][:,:2] for L in LINES])) if LINES else None
def droad(x,z): return float(RTREE.query([x,z])[0]) if RTREE else 1e9
def on_line(L,s,margin=60.):
    d=np.hypot(L['q'][:,0]-s['x'],L['q'][:,1]-s['z']); i=int(d.argmin()); return (i,d[i]) if d[i]-s['r']<=margin else None
# 道のつながり
nodes=list(range(len(LINES))); par=nodes[:]
def root(i):
    while par[i]!=i: i=par[i]
    return i
trees=[cKDTree(L['q'][:,:2]) for L in LINES]
for i,L in enumerate(LINES):
    for j in range(len(LINES)):
        if i!=j and min(trees[j].query(L['q'][0,:2])[0],trees[j].query(L['q'][-1,:2])[0])<=15: par[root(i)]=root(j)
if LINES:
    mainroot=collections.Counter(root(i) for i,L in enumerate(LINES) if L['main'] and not L['tidal']).most_common(1); mainroot=mainroot[0][0] if mainroot else None
    for i,L in enumerate(LINES):
        if not L['main'] and root(i)!=mainroot:
            e=min((trees[j].query(L['q'][k,:2])[0],LINES[j]['id'],k) for j in range(len(LINES)) if root(j)==mainroot for k in(0,-1)); find('高',None,'つながらない道',L['rid'],L['id'],f'いちばん近い {e[1]} まで {e[0]:.0f}m','端が15m以内',f"{'始' if e[2]==0 else '終'}点を {e[1]} の上へ延ばす",L['q'][e[2],:2])
    for s in S:
        d=droad(s['x'],s['z'])-s['r']
        if s['kind'] in BIG|MID and d>120: find('中',None,'道の無い拠点',s['rid'],s['id'],f'道まで {d:.0f}m','120m以内','paths に脇道を足して、近い道と結ぶ',(s['x'],s['z']))
# ---------- 道具・扉の中身
items=[(s,i) for s in S for i in s['items']]; keyneed=collections.defaultdict(list); bossneed=collections.defaultdict(list); gates=[(s,g) for s in S for g in s['gates']]
useg=(re.search(r'function useGate.*',foejs) or [''])[0]
bosskinds={f.get('k') for s in S for f in s['foes'] if str(f.get('k')).startswith('boss_')}; keyids={i.get('id') for s,i in items if i.get('kind')=='key'}
for s,g in gates:
    dup('扉',g.get('id'),s['rid'],s['id']); o=str(g.get('open','inside'))
    if o.startswith('key:'): keyneed[o[4:]].append((s,g)); 
    elif o.startswith('boss:'): bossneed[o[5:]].append((s,g))
    elif o!='inside' and not (o.startswith('tide:') and "'tide'" in useg): find('止める',None,'開かない扉',s['rid'],s['id'],f"{g.get('id')} open={o}",'inside・key:<道具id>・boss:<敵k>','game.js の useGate はこの書き方を開けない。'+('潮で通れる道は、扉でなく高さ（浮く部品・沈む床）で作るか、ディレクターに tide: の追加を頼む' if o.startswith('tide:') else 'open を直す'))
    if o.startswith('key:') and o[4:] not in keyids: find('止める',None,'鍵の無い扉',s['rid'],s['id'],f"{g.get('id')} は {o[4:]} を待つ",'その id の kind:key の道具','鍵を置くか、open の id を直す')
    if o.startswith('boss:') and o[5:] not in bosskinds: find('止める',None,'倒す相手の無い扉',s['rid'],s['id'],f"{g.get('id')} は {o[5:]} を待つ",'その k のボス','boss_ で始まる敵の k と揃える')
for s,i in items:
    dup('道具',i.get('id'),s['rid'],s['id']); k=i.get('kind'); bad=None
    if k not in ITEM_KINDS: bad=(f'kind={k}','echo・flask・weapon・charm・key・lore','拾っても何も起きない。種類を直す')
    elif k=='echo' and not (num(i.get('value')) and i['value']>0): bad=('value が無い残響','正の数','value に残響の量を書く')
    elif k=='key' and i.get('id') not in keyneed: bad=(f"鍵 {i.get('id')} を使う扉が無い",'key:<id> の扉が一つ以上','gates の open に key:'+str(i.get('id'))+' と書くか、lore にする')
    elif k=='lore' and not txt(i.get('text')): bad=('text が無い記録','60字までの文','text を書く')
    elif k=='charm' and i.get('stat','st') not in('hp','st','at'): bad=(f"stat={i.get('stat')}",'hp・st・at','効く能力に直す')
    if bad: find('止める',None,'効き目の無い道具',s['rid'],s['id'],f"{i.get('id')}：{bad[0]}",bad[1],bad[2])
    if not txt(i.get('name')): find('中',None,'空の欄',s['rid'],s['id'],f"道具 {i.get('id')} の name",'文字列','拾った時に出る名前を書く')
# ---------- 到達（4m 格子・引き潮と満ち潮の二枚・鐘でだけ行き来できる）
reach=None
if Z is not None:
    G4=h[::2,::2]; n=G4.shape[0]; CS=ST*2; wl=[np.kron(a,np.ones((2,2),'f4'))[:n,:n] for a in(lo,hi)] if lo.shape[0]*2-1==n else [ndimage.zoom(a,n/a.shape[0],order=0)[:n,:n] for a in(lo,hi)]
    cid=lambda x,z:(int(np.clip(round((z+HF)/CS),0,n-1)),int(np.clip(round((x+HF)/CS),0,n-1)))
    P=[]; # 歩ける面の節
    for x,z,a,w,l,y0,y1,s in PLATS:
        for t in np.linspace(-1,1,max(2,int(l)+1)):
            for u in((0,) if w<1.6 else (-.8,0,.8)): dx,dz=rot(a,u*w,t*l); P.append((x+dx,z+dz,y0+(y1-y0)*(t+1)/2))
    P=np.array(P,float).reshape(-1,3); np_=len(P); N=n*n+np_; ii=np.arange(n*n).reshape(n,n); E_=[]
    for di,dj in((0,1),(1,0),(1,1),(1,-1)):
        A=(slice(0,n-di),slice(max(0,-dj),n-max(0,dj))); B=(slice(di,n),slice(max(0,dj),n+min(0,dj))); 
        I0,J0=np.mgrid[0:n-di,max(0,-dj):n-max(0,dj)]; hm=h[I0*2+di,J0*2+dj]; ha,hb=G4[A],G4[B]; d=CS*math.hypot(di,dj); e=d/2*SLOPE+.06; up=(hm-ha<=e)&(hb-hm<=e); dn=(hm-hb<=e)&(ha-hm<=e); E_.append((ii[A].ravel(),ii[B].ravel(),up.ravel(),dn.ravel(),d))
    pl=[[],[],[]]
    if np_:
        gi=np.clip(np.round((P[:,[1,0]]+HF)/CS).astype(int),1,n-2)
        for di in(-1,0,1):
            for dj in(-1,0,1):
                i,j=gi[:,0]+di,gi[:,1]+dj; d=np.hypot(j*CS-HF-P[:,0],i*CS-HF-P[:,1]); k=np.arange(np_)+n*n; q=ii[i,j]; dy=P[:,2]-G4[i,j]; m=d<4.6; a=m&(dy>-1.0); pl[0].append(k[a]);pl[1].append(q[a]);pl[2].append(d[a]+.1); b=m&(np.abs(dy)<np.maximum(1.0,d*SLOPE*.6)); pl[0].append(q[b]);pl[1].append(k[b]);pl[2].append(d[b]+.1)
        pr=cKDTree(P[:,:2]).query_pairs(2.6,output_type='ndarray')
        if len(pr):
            dy=P[pr[:,1],2]-P[pr[:,0],2]; d=np.hypot(*(P[pr[:,1],:2]-P[pr[:,0],:2]).T)+.1; m=dy<=np.maximum(.6,d*SLOPE); pl[0].append(pr[m,0]+n*n);pl[1].append(pr[m,1]+n*n);pl[2].append(d[m]); m=-dy<=np.maximum(.6,d*SLOPE); pl[0].append(pr[m,1]+n*n);pl[1].append(pr[m,0]+n*n);pl[2].append(d[m])
    pl=[np.concatenate(q) if q else np.zeros(0,int) for q in pl]; GR=[]; PASS=[]
    for w in wl:
        ok=np.r_[(G4>w-WADE).ravel(),P[:,2]>w[tuple(np.clip(np.round((P[:,[1,0]]+HF)/CS).astype(int),0,n-1).T)]-WADE] if np_ else (G4>w-WADE).ravel(); a=[];b=[];c=[]
        for A,B,u,d,ds in E_:
            m=ok[A]&ok[B]; q=m&u; a.append(A[q]);b.append(B[q]);c.append(np.full(q.sum(),ds,'f4')); q=m&d; a.append(B[q]);b.append(A[q]);c.append(np.full(q.sum(),ds,'f4'))
        if len(pl[0]): m=ok[pl[0].astype(int)]&ok[pl[1].astype(int)]; a.append(pl[0][m]);b.append(pl[1][m]);c.append(pl[2][m].astype('f4'))
        GR.append(sparse.csr_matrix((np.concatenate(c),(np.concatenate(a).astype('i4'),np.concatenate(b).astype('i4'))),shape=(N,N))); PASS.append(ok)
    log('格子',int(PASS[0].sum()),int(PASS[1].sum()),'面の節',np_)
    def near(x,z,t,R=12.):
        i,j=cid(x,z); k=int(R//CS)+1; I,J=np.mgrid[max(0,i-k):min(n,i+k+1),max(0,j-k):min(n,j+k+1)]; d=np.hypot(J*CS-HF-x,I*CS-HF-z); m=(d<=R); q=ii[I[m],J[m]]; o=np.argsort(d[m]); q=q[o]; q=q[PASS[t][q]]
        if np_: e=np.where((np.hypot(P[:,0]-x,P[:,1]-z)<=R))[0]+n*n; q=np.r_[q,e[PASS[t][e]]]
        return q
    def bfs(G,seeds):
        r=np.zeros(N,bool)
        if len(seeds)==0: return r
        X=sparse.csr_matrix((np.r_[G.data,np.ones(len(seeds),'f4')],np.r_[G.indices,np.asarray(seeds,'i4')],np.r_[G.indptr,G.indptr[-1]+len(seeds)]),shape=(N+1,N+1)); o=csgraph.breadth_first_order(X,N,return_predecessors=False); r[o[o<N]]=True; return r
    sb=[b for b in BELL if b['s']['rid']=='shima']; start=(sb[0]['x'],sb[0]['z']) if sb else (W['start_island']['x'],W['start_island']['z']+200) if W.get('start_island') else (0,0)
    bn=[[near(b['x'],b['z'],t,6)[:1] for b in BELL] for t in(0,1)]; reach=[np.zeros(N,bool)]*2; seeds=[list(near(*start,0,30)[:1]),[]]
    if len(seeds[0])==0:
        find('高',None,'始点が歩けない',None,None,f'({start[0]:.0f},{start[1]:.0f})','歩ける地面','始まりの鐘か start_island を陸に置く。この回は道の始点から歩いたとみなして調べた')
        for L in LINES:
            seeds[0]=list(near(L['q'][0,0],L['q'][0,1],0,30)[:1])
            if seeds[0]: break
    for it in range(8):
        new=[bfs(GR[t],seeds[t]) if len(seeds[t]) else reach[t] for t in(0,1)]; grown=[set(map(int,seeds[t])) for t in(0,1)]
        for k,b in enumerate(BELL):
            if any(len(bn[t][k]) and new[t][bn[t][k][0]] for t in(0,1)):
                for t in(0,1): grown[t]|=set(map(int,bn[t][k]))
        done=all(len(grown[t])==len(seeds[t]) for t in(0,1)); reach=new; seeds=[sorted(q) for q in grown]
        if done: break
    back=[bfs(GR[t].T.tocsr(),np.concatenate([q for q in bn[t] if len(q)]) if any(len(q) for q in bn[t]) else []) for t in(0,1)]
    log('到達',int(reach[0].sum()),int(reach[1].sum()))
    for s in S:
        L=[H(s['x'],s['z'])-float(at(w,[s['x']],[s['z']],0)[0]) for w in(lo,hi)]; c=(s['x'],s['z'])
        if max(abs(s['x']),abs(s['z']))+s['r']>HF-60: find('高',None,'世界の端',s['rid'],s['id'],f"({s['x']:.0f},{s['z']:.0f})",f'端から60m以上','内側へ寄せる',c)
        PL=[p for p in PLATS if p[7] is s]
        if max(L)<-WADE and not any(max(p[5],p[6])>H(*c)-max(L)-WADE for p in PL): find(tsev(),None,'どちらの潮でも沈む',s['rid'],s['id'],f'水深 引き{-L[0]:.1f}m／満ち{-L[1]:.1f}m',f'どちらかで {WADE}m 以下',f'ground で {-max(L)-.3:.1f}m 以上持ち上げるか、陸へ移す',c)
        R=float(np.clip(s['r']*.5,8,40)); q=[near(*c,t,R) for t in(0,1)]; s['reach']=[bool(len(q[t]) and reach[t][q[t]].any()) for t in(0,1)]
        if not any(s['reach']):
            if max(L)>=-WADE:
                a=np.where((reach[0]|reach[1])[:n*n])[0]; e=''
                if len(a): zi,xi=np.divmod(a,n); d=np.hypot(xi*CS-HF-c[0],zi*CS-HF-c[1]); m=int(d.argmin()); e=f'行ける所の端は ({xi[m]*CS-HF:.0f},{zi[m]*CS-HF:.0f})、あと {d[m]:.0f}m・高さの差 {H(*c)-G4.ravel()[a[m]]:.0f}m'
                find(tsev(),None,'行けない拠点',s['rid'],s['id'],e or '到達0','どちらかの潮で歩いて着く','paths で道を彫る（勾配0.22まで）か、階段の部品を置く',c)
        elif BELL and not any(s['reach'][t] and back[t][q[t][reach[t][q[t]]]].any() for t in(0,1)): find('高',None,'戻れない拠点',s['rid'],s['id'],'降りたら鐘へ帰れない','着いた潮のまま、どれかの鐘へ歩ける','登り道・階段か、その場に鐘を足す',c)
        for f in s['foes']:
            if not(num(f.get('x')) and num(f.get('z'))): find('止める',None,'形の誤り',s['rid'],s['id'],f"敵 {f.get('k')} の x,z",'数値','座標を入れる'); continue
            x,z=world(s,f); ts=[0] if f.get('tide')=='low' else [1] if f.get('tide')=='high' else [0,1]; dp=[float(at(w,[x],[z],0)[0])-H(x,z) for w in(lo,hi)]
            if min(dp[t] for t in ts)>.7 and f.get('k')!='diver' and not any(math.hypot(x-p[0],z-p[1])<p[3]+p[4] for p in PL): find('高',None,'水の中の敵',s['rid'],s['id'],f"{f.get('k')} 水深 {min(dp[t] for t in ts):.1f}m",'0.7m以下','陸へ動かすか、tide を付け替える',(x,z))
        for i in s['items']:
            if not(num(i.get('x')) and num(i.get('z'))): find('止める',None,'形の誤り',s['rid'],s['id'],f"道具 {i.get('id')} の x,z",'数値','座標を入れる'); continue
            x,z=world(s,i); q2=[near(x,z,t,6) for t in(0,1)]; got=any(len(q2[t]) and reach[t][q2[t]].any() for t in(0,1)); y=i.get('y')
            if any(s['reach']) and not got: find(tsev(),None,'拾えない道具',s['rid'],s['id'],i.get('id'),'6m以内に歩いて行ける','足場を置くか、道具を動かす',(x,z))
            elif num(y) and y>1.8:
                yy=H(s['x'],s['z'])+y; top=[p for p in PLATS if math.hypot(x-p[0],z-p[1])<math.hypot(p[3],p[4])+1 and abs((p[5]+p[6])/2-yy)<abs(p[5]-p[6])/2+1.2]
                if not top and abs(H(x,z)-yy)>1.8: find('高',None,'宙に浮く道具',s['rid'],s['id'],f"{i.get('id')} 地面から {yy-H(x,z):.1f}m",'歩ける面の1.2m以内','y を消すか、plat のある部品に載せる',(x,z))
    cut=[s for s in S if not any(s['reach'])]; broken=len(S)>4 and len(cut)>.6*len(S)
    if broken:
        for f in FIND:
            if f['check']=='行けない拠点': f['severity']='中'
        find('止める' if not STALE else '高',None,'始点から先が切れている',None,None,f'{len(S)}箇所のうち {len(cut)} 箇所へ行けない','ほぼ全部','まず始まりの島と本土をつなぐ道（r0）と、最初の鐘の位置を直す。個別の「行けない拠点」はその後で見る',start)
    for b in BELL:
        s=b['s']; y=H(b['x'],b['z']); need=float(at(hi,[b['x']],[b['z']],0)[0])+.65
        for p in PLATS:
            if math.hypot(b['x']-p[0],b['z']-p[1])<min(p[3],p[4])+1: y=max(y,min(p[5],p[6]))
        if y<need-.02: find(tsev(),None,'低すぎる鐘',s['rid'],s['id'],f'高さ {y:.2f}m',f'{need:.1f}m以上',f'ground を y:{need+.2:.1f}, abs:true で鐘の下に敷く',(b['x'],b['z']))
        for f in s['foes']:
            if num(f.get('x')) and not str(f.get('k')).startswith('boss') and math.hypot(world(s,f)[0]-b['x'],world(s,f)[1]-b['z'])<15: find('中',None,'鐘のそばの敵',s['rid'],s['id'],f"{f.get('k')} まで {math.hypot(world(s,f)[0]-b['x'],world(s,f)[1]-b['z']):.0f}m",'15m以上','休む所が戦場になる。敵を離す'); break
# ---------- 道を塞ぐ部品
def inside(c,x,z,pad=0.):
    dx,dz=x-c[0],z-c[1]
    if c[3]: return np.hypot(dx,dz)<c[3]+pad
    u,v=rot(-c[2],dx,dz); return (np.abs(u)<c[4]+pad)&(np.abs(v)<c[5]+pad)
if Z is not None and COLS and LINES:
    C=np.array([[c[0],c[1],c[3]+c[4]+c[5]] for c in COLS]); ct=cKDTree(C[:,:2]); mr=C[:,2].max()
    for L in LINES:
        q=L['q']; d=np.gradient(q[:,:2],axis=0); d/=np.hypot(*d.T)[:,None]+1e-9; y=at(h,q[:,0],q[:,1]); off=np.arange(-L['w']/2-4,L['w']/2+4.01,.25); on_=np.abs(off)<=L['w']/2+.01; hit=None
        cand=ct.query_ball_point(q[:,:2],mr+L['w']+4)
        for i,cs in enumerate(cand):
            if not cs: continue
            x=q[i,0]-d[i,1]*off; z=q[i,1]+d[i,0]*off; b=np.zeros(len(off),bool); who=collections.Counter()
            pt=[(p[5]+p[6])/2 for p in PLATS if abs(p[0]-q[i,0])+abs(p[1]-q[i,1])<30 and inside((p[0],p[1],p[2],0,p[3],p[4]),q[i,0],q[i,1])]; yb=max([y[i]]+[v for v in pt if v-y[i]<14])
            for k in cs:
                c=COLS[k]
                if c[6]>yb+.55 and c[7]<yb+1.6:
                    m=inside(c,x,z,.3)
                    if (m&on_).any(): who[(c[8]['rid'],c[8]['id'],c[9])]+=int((m&on_).sum())
                    b|=m
            if not who: continue
            gap=lambda v:max((len(r) for r in ''.join('1' if k else '0' for k in v).split('1')),default=0)*.25; run=gap(b[on_])
            if run<min(1.2 if L['main'] else .75,L['w']*.6):
                side=gap(b|(np.abs(at(h,x,z)-y[i])>1.2)); new=(i,run,who.most_common(1)[0][0],side)
                if hit is None or side<hit[3]: hit=new
        if hit: i,run,(rid,sid,m),side=hit; find(('止める' if L['id'] in RB and not STALE else '高') if side<.75 else '高' if L['main'] else '中',None,'道を塞ぐ部品',rid,sid,f"{L['id']} の上に {m}。道の上で通れる幅 {run:.1f}m・脇を含めて {side:.1f}m",'1.2m以上' if L['main'] else '0.75m以上','部品を道の外へずらすか、門の開口を道の中心に合わせる',q[i,:2])
# ---------- 扉の詰み（扉のある拠点を 0.5m 格子で塗り分ける）
def zones(s,strict):
    R=min(s['r']+30,150); k=int(R*2)+1; xs=s['x']-R+np.arange(2*k-1)*.5; X,Y=np.meshgrid(xs,s['z']-R+np.arange(2*k-1)*.5); G=at(h,X,Y); sl=np.hypot(*np.gradient(G,.5)); wm=np.minimum(at(lo,X,Y,0),at(hi,X,Y,0)); free=G>wm-WADE
    if strict: free&=sl<SLOPE*1.05
    def cells(cx,cz,rad): i0=max(0,int((cz-s['z']+R-rad)*2)); i1=min(len(Y),int((cz-s['z']+R+rad)*2)+2); j0=max(0,int((cx-s['x']+R-rad)*2)); j1=min(len(X),int((cx-s['x']+R+rad)*2)+2); return slice(i0,max(i0,i1)),slice(j0,max(j0,j1))
    pt=np.full(G.shape,-1e9)
    for p in PLATS:
        q=cells(p[0],p[1],p[3]+p[4])
        if pt[q].size==0: continue
        u,v=rot(-p[2],X[q]-p[0],Y[q]-p[1]); m=(np.abs(u)<p[3])&(np.abs(v)<p[4]); yy=p[5]+(p[6]-p[5])*(v+p[4])/(2*p[4]); pt[q]=np.where(m,np.maximum(pt[q],yy),pt[q])
    on=np.zeros(G.shape,bool); op=pt>-1e8
    for c in COLS:
        q=cells(c[0],c[1],c[3]+c[4]+c[5]+.6)
        if G[q].size==0: continue
        m=inside(c,X[q],Y[q],.3); on[q]|=m&(c[6]>G[q]+.55)&(c[7]<G[q]+1.6); op[q]&=~(m&(c[6]>pt[q]+.55)&(c[7]<pt[q]+1.6))
    free&=~on; gs=[(o,g) for o,g in gates if num(g.get('x')) and num(g.get('z')) and abs(world(o,g)[0]-s['x'])<R-4 and abs(world(o,g)[1]-s['z'])<R-4]
    for o,g in gs:
        x,z=world(o,g); w=g.get('w') or 3; c=(x,z,g.get('a') or 0,0,w/2+.35,.45); q=cells(x,z,w+1); m=inside(c,X[q],Y[q]); free[q]&=~m; op[q]&=~(m&(np.abs(pt[q]-G[q])<2.5))
    NN=G.size; id_=np.arange(NN).reshape(G.shape); a_=[];b_=[];dr=[]
    for A,B in((np.s_[:,:-1],np.s_[:,1:]),(np.s_[:-1],np.s_[1:])):
        m=free[A]&free[B]; a_.append(id_[A][m]);b_.append(id_[B][m]); m=op[A]&op[B]&(np.abs(pt[A]-pt[B])<.55); a_.append(id_[A][m]+NN);b_.append(id_[B][m]+NN)
        for C_,D_ in((A,B),(B,A)): d=pt[C_]-G[D_]; m=op[C_]&free[D_]; k=m&(np.abs(d)<.7); a_.append(id_[C_][k]+NN);b_.append(id_[D_][k]); k=m&(d>=.7); dr.append((id_[C_][k]+NN,id_[D_][k]))
    a_=np.concatenate(a_);b_=np.concatenate(b_); cc=csgraph.connected_components(sparse.coo_matrix((np.ones(len(a_),'i1'),(a_,b_)),shape=(2*NN,)*2),directed=False)[1]+1; lab=np.where(free.ravel(),cc[:NN],0).reshape(G.shape); lap=np.where(op.ravel(),cc[NN:],0).reshape(G.shape); cell=lambda x,z:(int(np.clip((z-s['z']+R)*2+.5,0,len(Y)-1)),int(np.clip((x-s['x']+R)*2+.5,0,len(X)-1)))
    def lb(x,z,rad=1.5,y=None):
        i,j=cell(x,z); k=int(rad*2); use=lap if op[i,j] and (not free[i,j] or num(y) and y>1.8) else lab; w=use[max(0,i-k):i+k+1,max(0,j-k):j+k+1]; v=w[w>0]; return int(use[i,j]) or (int(np.bincount(v).argmax()) if len(v) else 0)
    edge=np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]; ex=np.r_[X[0],X[-1],X[:,0],X[:,-1]]; ez=np.r_[Y[0],Y[-1],Y[:,0],Y[:,-1]]; ok=np.zeros(len(edge),bool)
    if reach is not None: ci=np.clip(np.round((ez+HF)/CS).astype(int),0,n-1)*n+np.clip(np.round((ex+HF)/CS).astype(int),0,n-1); ok=reach[0][ci]|reach[1][ci]
    G2=[]
    for o,g in gs:
        x,z=world(o,g); a=g.get('a') or 0; sd=[]
        for sg in(1,-1):
            v=0
            for d in(1.2,1.8,2.6): v=v or lb(x+sg*d*math.sin(a),z+sg*d*math.cos(a),.5)
            sd.append(v)
        G2.append((o,g,sd[0],sd[1]))
    ds=[(cc[a],cc[b]) for a,b in dr]; ds=np.unique(np.c_[np.concatenate([a for a,_ in ds]),np.concatenate([b for _,b in ds])],axis=0); return dict(lb=lb,drop=[(int(a),int(b)) for a,b in ds if a!=b],seed=set(map(int,edge[ok&(edge>0)])),gates=G2)
if Z is not None and gates and reach is not None:
    res={}
    for strict in(True,False):
        zs={s['id']:zones(s,strict) for s in S if s['gates']}; R_={k:set(v['seed']) for k,v in zs.items()}; keys={i.get('id') for s,i in items if i.get('kind')=='key' and s['id'] not in zs and any(s.get('reach',[1]))}; slain={f['k'] for s in S if s['id'] not in zs and any(s.get('reach',[1])) for f in s['foes'] if str(f.get('k')).startswith('boss_')}; opened=set()
        for _ in range(60):
            b4=(len(opened),len(keys),len(slain),sum(map(len,R_.values())))
            for s in S:
                if s['id'] not in zs: continue
                v=zs[s['id']]; r=R_[s['id']]
                for i in s['items']:
                    if i.get('kind')=='key' and num(i.get('x')) and v['lb'](*world(s,i),1.5,i.get('y')) in r: keys.add(i['id'])
                for f in s['foes']:
                    if str(f.get('k')).startswith('boss_') and num(f.get('x')) and v['lb'](*world(s,f)) in r: slain.add(f['k'])
                while True:
                    k_=len(r); r|={b for a,b in v['drop'] if a in r}
                    if len(r)==k_: break
                for o,g,fr,bk in v['gates']:
                    q=str(g.get('open','inside')); can=(bk in r) if q=='inside' else (fr in r or bk in r) if q[:4]!='key:' and q[:5]!='boss:' else (q[4:] in keys if q[:4]=='key:' else q[5:] in slain) and (fr in r or bk in r)
                    if can or g.get('id') in opened: opened.add(g.get('id')); r|={x for x in(fr,bk) if x}
            if b4==(len(opened),len(keys),len(slain),sum(map(len,R_.values()))): break
        res[strict]=(zs,R_,keys,slain,opened)
    zs,R_,keys,slain,opened=res[True]; o2=res[False][4]; k2=res[False][2]
    for s,g in gates:
        i=g.get('id'); q=str(g.get('open','inside')); me=next((v for v in zs[s['id']]['gates'] if v[1] is g),None)
        if me is None: find('中',None,'範囲の外の扉',s['rid'],s['id'],i,'拠点の r の中','座標を確かめる。x,z は拠点からの相対'); continue
        if me[2] and me[2]==me[3]: gx,gz=world(s,g); vague=sorted({str(b.get('m')) for t in S for b in t['build'] if b.get('m') in ENV and b.get('m') not in ENVCOL and b.get('m') not in KIT and num(b.get('x')) and math.hypot(world(t,b)[0]-gx,world(t,b)[1]-gz)<20}); find('低' if vague else '中',None,'回り込める扉',s['rid'],s['id'],f'{i} は閉じていても裏へ歩ける'+(f"（当たりの大きさが分からない部品が近くにある：{'・'.join(vague)}）" if vague else ''),'扉だけが通り道','扉の両脇を壁の部品でふさぐ',(gx,gz))
        if i in opened: continue
        hard=i not in o2; own=q[:4]=='key:' and q[4:] in keyids and q[4:] not in k2
        if own: ks=next(t for t,it in items if it.get('id')==q[4:]); find(tsev(),None,'扉の詰み',s['rid'],s['id'],f"{i} の鍵 {q[4:]} は、開かない扉の奥（{ks['id']}）",'扉の手前で鍵が手に入る','鍵を扉の手前へ移すか、裏からの道を作る',world(s,g))
        elif q[:4]=='key:' and q[4:] not in keyids or q[:5]=='boss:' and q[5:] not in bosskinds: pass
        else: find(tsev() if hard and q!='inside' else '高',None,'開けられない扉',s['rid'],s['id'],f'{i}（{q}）','条件を満たせる側へ着ける','inside は局所の -z 側から開く。a の向きと、裏へ回る道を確かめる',world(s,g))
    log('扉',len(gates))
# ---------- 見通し
MARK=[]
if Z is not None:
    for s in S:
        l=s.get('landmark'); y=H(s['x'],s['z'])
        if isinstance(l,dict) and num(l.get('h')) and num(l.get('from')) and l['from']>0: MARK.append((s,y+l['h'],l['from'],l['h']))
        elif l: find('高',None,'形の誤り',s['rid'],s['id'],'landmark','{h,from} の数値','見える高さと距離を書く')
def vis(x,z,y,tx,tz,ty):
    x,z,y,tx,tz,ty=np.broadcast_arrays(*[np.asarray(v,float) for v in(x,z,y,tx,tz,ty)]); t=np.linspace(.02,.98,56)[:,None]; gx=x+(tx-x)*t; gz=z+(tz-z)*t; r=y+(ty-y)*t; D=np.hypot(tx-x,tz-z); return ~((at(h,gx,gz)>r+.3)&(D*t>8)&(D*(1-t)>12)).any(0)
def fan(x,z,y):
    out=[]
    for s in S:
        if s['kind'] not in BIG|MID: continue
        d=math.hypot(s['x']-x,s['z']-z); m=next((m for m in MARK if m[0] is s),None); rng=m[2] if m else 400
        if s['r']+15<d<=rng: out.append((s,math.atan2(s['x']-x,s['z']-z),(m[1] if m else H(s['x'],s['z'])+6)))
    if not out: return []
    v=vis(x,z,y,[o[0]['x'] for o in out],[o[0]['z'] for o in out],[o[2] for o in out]); return [(o[0],o[1]) for o,k in zip(out,v) if k]
wide=lambda F: any(abs(math.remainder(a[1]-b[1],2*math.pi))>=math.pi/3 for a in F for b in F)
# ---------- 密度の関門（docs/17）。一つでも外れたら、その地方は未完成
TABLE=[]; COLT=['歩ける km²','拠点/km²','最寄り 中央/95%/最大 m','敵/km²','敵の種類','固有の敵','主','名のある強敵/km²','見える物の無い方角','数合わせ','紙だけの敵と主']
isb=lambda f: str(f.get('k')).startswith('boss_'); named=lambda f: bool(f.get('named')) and not isb(f)
KSET={r_:{f.get('k') for s in BY[r_] for f in s['foes'] if not isb(f)} for r_ in have}
# 設計の紙にあるだけで、まだ動く物が無い敵。数の関門を紙で満たしても、遊ぶ人の前には居ない（docs/17 規則6）
_bs=load('design/bestiary.json',False) or {}; PST={f['id']:f.get('state') for f in _bs.get('foes',[])}
for _f in sorted(glob.glob(ROOT+'/design/bosses/[a-z]*.json')):
    try: PST.update({x['id']:x.get('state') or 'paper' for x in json.load(open(_f)).get('bosses',[])})
    except Exception as e: find('高',None,'読めない',None,os.path.basename(_f),str(e)[:80],'JSON','直す')
PST.update({k:'candidate' for k in('boss_oldrek','boss_salt')}); OLDK={'axe','spear','elite','knight','archer','monk','diver','giant','hound'}
paper=lambda k: PST.get(k,'candidate' if k in OLDK else 'paper')=='paper'
def gate(r_,m,v,scope,fix,show=None,at_=None):
    ok=metric(m,v,scope,note='密度の関門'); 
    if not ok: find('止める',apid(m),'密度の関門：'+AP[m]['check'].get('label',m),r_,None,show or f'{v:g}',lim(m,scope),fix,at_)
    return ok
def seen_arcs(X,Y,Hy,step=5):
    # 目の高さから、岩・残骸・建物・草のどれかが見える方角。1度より小さく見える物と、地形に隠れた物は数えない
    O=[]; sz={k:max(v['size'])/2 for k,v in KIT.items() if v.get('size')}; hh_={k:v['size'][1] for k,v in KIT.items() if v.get('size')}
    try:
        eb=open(ROOT+'/game/assets/env.bin','rb').read()
        for k,e in ENV.items(): q=np.frombuffer(eb,'<f4',e['v']*3,e['o']).reshape(-1,3); d=q.max(0)-q.min(0); sz.setdefault(k,float(max(d))/2); hh_.setdefault(k,float(d[1]))
    except Exception: pass
    ip,ii_=ROOT+'/game/assets/world/inst.bin',load('game/assets/world/index.json',False)
    if ii_ and os.path.exists(ip):
        b=open(ip,'rb').read(); b=__import__('zlib').decompress(b,-15) if len(b)%20!=1604%20 or int(np.frombuffer(b,'<u4',401)[400])*20+1604!=len(b) else b; off=np.frombuffer(b,'<u4',401); n_=int(off[400]); rec=np.frombuffer(b,np.dtype([('p','<u2',4),('q','<i2',4),('k','<u2'),('f','u1',2)]),n_,1604); tl=np.repeat(np.arange(400),np.diff(off)); kn=ii_['kinds']; sc=rec['p'][:,3]/8192.
        rs=np.array([sz.get(k,1.) for k in kn])[rec['k']]*sc; O.append(np.c_[rec['p'][:,0]/65535*256+(tl%20)*256-2560,rec['p'][:,1]/65535*256+(tl//20)*256-2560,rec['p'][:,2]/65535*ii_['yr']+ii_['yb'],rs,np.array([hh_.get(k,1.) for k in kn])[rec['k']]*sc])
    L_=[]
    for s in S:
        cy=H(s['x'],s['z'])
        for b in s['build']:
            k=str(b.get('m')).replace('@far','')
            if num(b.get('x',0)) and num(b.get('z',0)) and k in sz: x,z=world(s,b); L_.append((x,z,(cy+b['y'] if num(b.get('y')) else H(x,z)),sz[k]*(b.get('s') or 1),hh_[k]*(b.get('s') or 1)))
    if L_: O.append(np.array(L_))
    nb=360//step; hit=np.zeros((len(X),nb),bool)
    if O:
        O=np.vstack(O); O=O[O[:,2]+O[:,4]>-1]
        for a,b in((0,.6),(.6,1.5),(1.5,4),(4,10),(10,30),(30,200)):
            o=O[(O[:,3]>=a)&(O[:,3]<b)]
            if len(o)==0: continue
            R_=min(900,max(8,b*45 if b<200 else 900)); tr=cKDTree(o[:,:2]); 
            if len(o)>4000 and a>=1.5: pass
            pr=cKDTree(np.c_[X,Y]).sparse_distance_matrix(tr,R_,output_type='coo_matrix'); i,j,d=pr.row,pr.col,np.maximum(pr.data,.5); k=d<=o[j,3]*57; i,j,d=i[k],j[k],d[k]
            # 同じ方角の近い物だけ残す（遠い物を何度も調べない）
            az=np.degrees(np.arctan2(o[j,0]-X[i],o[j,1]-Y[i]))%360; b_=(az//step).astype(int); q=np.lexsort((d,b_,i)); key=i[q].astype('i8')*nb+b_[q]; rk=np.ones(len(q),bool); 
            if len(q)>3: rk[3:]=key[3:]!=key[:-3]
            q=q[rk]; i,j,d,az=i[q],j[q],d[q],az[q]; far_=d>60; ok=np.ones(len(d),bool)
            for c0 in range(0,int(far_.sum()),40000): f_=np.where(far_)[0][c0:c0+40000]; ok[f_]=vis(X[i[f_]],Y[i[f_]],Hy[i[f_]]+EYE,o[j[f_],0],o[j[f_],1],o[j[f_],2]+o[j[f_],4]*.8)
            i,j,d,az=i[ok],j[ok],d[ok],az[ok]; w=np.degrees(np.arctan(o[j,3]/d)); lo_=np.floor((az-w)/step).astype(int); hi_=np.floor((az+w)/step).astype(int)
            for t in range(int((hi_-lo_).max(initial=0))+1): m_=lo_+t<=hi_; hit[i[m_],(lo_[m_]+t)%nb]=True
    # 草：world.js の生え方（高さの帯・斜面・道・地方）と同じ条件。近くの草むらが見える方角だけを埋める
    GP={'shio':(3.1,60.),'ashi':(.5,90.),'oto':(4.2,240.),'shimo':(4.,190.)}
    for k in range(nb):
        a=np.radians((k+.5)*step); n_=np.zeros(len(X))
        for D_ in(4.,8.,14.,22.):
            x,z=X+np.sin(a)*D_,Y+np.cos(a)*D_; hy=at(h,x,z); gr=np.hypot(at(h,x+1,z)-at(h,x-1,z),at(h,x,z+1)-at(h,x,z-1))/2; rr_=rgn(x,z); g0=np.zeros(len(X),bool)
            for q,(y0,y1) in GP.items(): g0|=(rr_==RID.index(q) if q in RID else False)&(hy>y0)&(hy<y1)
            n_+=g0&(gr<.5)&(at(path_m,x,z)<.3)
        hit[:,k]|=n_>=3
    out_=np.zeros(len(X))
    for q in range(len(X)):
        v=''.join('1' if t else '0' for t in hit[q]); out_[q]=360 if '1' not in v else max(len(t) for t in (v+v).split('1'))*step
    return out_
if Z is not None and regm is not None and 'nearest_thing_max' in AP:
    G_sl=np.hypot(*np.gradient(h,ST)); wk=[((h[::2,::2]>w-SHALLOW)&(G_sl[::2,::2]<=SLOPE)) for w in wl]; rm_=(reach[0]|reach[1])[:n*n].reshape(n,n); use=rm_.sum()>.5*wk[0].sum(); wk=[w&reach[t][:n*n].reshape(n,n) if use and reach[t].sum()>1000 else w for t,w in enumerate(wk)]
    si=W.get('start_island') or {'x':1e9,'z':1e9}; yy,xx=np.ogrid[:n,:n]; isle=(xx*CS-HF-si['x'])**2+(yy*CS-HF-si['z'])**2<250**2; R4=regm[::2,::2]; DS=[]
    for t in(0,1):
        m_=np.ones((n,n),bool)
        for s in REAL:
            P_=[(s['x'],s['z'])]+[world(s,q) for q in s['foes']+s['items']+s['gates'] if num(q.get('x')) and num(q.get('z')) and q.get('tide') in(None,('low','high')[t])]
            for x,z in P_: i,j=cid(x,z); m_[i,j]=False
        DS.append(ndimage.distance_transform_edt(m_)*CS if not m_.all() else np.full((n,n),9999.))
    sp=16; I,J=np.mgrid[sp//2:n:sp,sp//2:n:sp]; k_=wk[0][I,J]; I,J=I[k_],J[k_]; PX,PY=J*CS-HF,I*CS-HF; ARC=seen_arcs(PX,PY,h[::2,::2][I,J]); log('密度')
    for r_ in RID+(['shima'] if 'shima' in have else []):
        lab_=isle if r_=='shima' else (R4==RID.index(r_))&~isle; w0,w1=wk[0]&lab_,wk[1]&lab_; A_=float(w0.sum()*CS*CS/1e6); nR=[s for s in REAL if s['rid']==r_]; fo=[f for s in BY[r_] for f in s['foes'] if not isb(f)]; row=[f'{A_:.2f}']; okk=[None]
        if A_<=0: continue
        v=len(nR)/A_; okk.append(gate(r_,'region_site_density',v,r_,f"固有の中身を持つ拠点が、あと {max(0,math.ceil(limit('region_site_density',r_)[1]*A_)-len(nR))} 箇所要る",f'{v:.1f}（{len(nR)}箇所）')); row.append(f'{v:.1f}')
        d0,d1=DS[0][w0],DS[1][w1] if w1.any() else DS[0][w0]; med,p95,mx_=[max(float(q(d0)),float(q(d1))) for q in(np.median,lambda a:np.percentile(a,95),np.max)]; t=int(d1.max()>d0.max()); c_=np.where((w1 if t else w0),DS[t],-1); k_=int(c_.argmax()); hole=((k_%n)*CS-HF,(k_//n)*CS-HF)
        g3=[gate(r_,m,v_,r_,f'{"満ち潮" if t else "引き潮"}のいちばん大きな空白は右の座標。そこから拠点を置いていく',f'{v_:.0f}m',hole) for m,v_ in(('nearest_thing_median',med),('nearest_thing_p95',p95),('nearest_thing_max',mx_))]; okk.append(all(g3)); row.append(f'{med:.0f}/{p95:.0f}/{mx_:.0f}')
        v=len(fo)/A_; okk.append(gate(r_,'foe_density',v,r_,f"敵をあと {max(0,math.ceil(limit('foe_density')[1]*A_)-len(fo))} 体、役の組を変えて置く",f'{v:.0f}（{len(fo)}体）')); row.append(f'{v:.0f}')
        if r_!='shima':
            K_=KSET.get(r_,set()); own=[k for k in K_ if not any(k in KSET[q] for q in KSET if q!=r_)]; okk+= [gate(r_,'foe_kinds',len(K_),r_,f'あと {max(0,18-len(K_))} 種作る（形・予備動作・音・解き方が違うもの）',f'{len(K_)}種'),gate(r_,'native_foe_kinds',len(own),r_,f'この土地にしか居ない敵を、あと {max(0,10-len(own))} 種作る',f"{len(own)}種（{'・'.join(own[:8]) or 'なし'}）")]; row+=[str(len(K_)),str(len(own))]
            nb_=sum(isb(f) for s in BY[r_] for f in s['foes']); okk.append(gate(r_,'boss_per_region',nb_,r_,f'主をあと {max(0,28-nb_)} 体、固有の設計で作る',f'{nb_}体')); row.append(str(nb_))
        else: okk+=[None]*3; row+=['—']*3
        ne=sum(named(f) for f in fo); v=ne/A_; okk.append(gate(r_,'named_elite_density',v,r_,f"名のある一騎を、あと {max(0,math.ceil(limit('named_elite_density')[1]*A_)-ne)} 体。foes に named:true と name を書く",f'{v:.1f}（{ne}体）')); row.append(f'{v:.1f}')
        k_=lab_[I,J]
        if k_.any(): a_=ARC[k_]; q_=np.where(k_)[0][int(a_.argmax())]; bad_=float((a_>=30).mean()); okk.append(gate(r_,'horizon_gap_max',float(a_.max()),r_,f'歩ける所の {bad_*100:.0f}% で、何も見えない方角が30度以上ある。右の座標がいちばんひどい',f'{a_.max():.0f}度',(PX[q_],PY[q_]))); row.append(f'{a_.max():.0f}度（{bad_*100:.0f}%の地点）')
        else: okk.append(False); row.append('測れない')
        np_=sum(1 for s in BY[r_] if s['id'] in PAD); okk.append(gate(r_,'padding_sites',np_,r_,'下の「数合わせ」の一件ずつを作り直す',f'{np_}箇所') if BY[r_] else False); row.append(str(np_) if BY[r_] else '拠点なし')
        ALLF=[f for s in BY[r_] for f in s['foes']]; pp=[str(f.get('k')) for f in ALLF if paper(str(f.get('k')))]; pk=sorted(set(pp)); okk.append(not pp and bool(ALLF)); row.append(f'{len(pp)}/{len(ALLF)}体（{len(pk)}種）')
        if pp: find('止める','AP-49','密度の関門：紙だけの敵と主',r_,None,f"{len(pp)}/{len(ALLF)}体・{len(pk)}種（{'・'.join(pk[:6])}…）",'0体','形・動き・音・解き方を作って動かす。`design/bestiary.json` と `design/bosses/` の state が paper の物は、数を満たしたことにならない')
        if r_ not in have: find('止める',apid('region_site_density'),'未提出の地方',r_,None,f'design/regions/{r_}.json が無い','全地方','地方を書く。未提出は不合格')
        TABLE.append((r_,row,okk))
    allb=[f['k'] for s in S for f in s['foes'] if isb(f)]; tot_ok=[gate(None,'boss_total',len(allb),'全体',f'主があと {max(0,166-len(allb))} 体足りない',f'{len(allb)}体'),gate(None,'boss_designs',len(set(allb)),'全体',f'固有の設計があと {max(0,113-len(set(allb)))} 足りない',f'{len(set(allb))}種')]
    for s in S:
        for f in s['foes']:
            if f.get('named') and not txt(f.get('name')) and not isinstance(f.get('named'),str): find('高',None,'名の無い強敵',s['rid'],s['id'],f"{f.get('k')} に name が無い",'名前と由来','name を書く')
    from PIL import Image
    t_=np.clip(DS[0]/220,0,1); c_=np.stack([.15+.85*t_,.75*(1-t_)+.1,.2+0*t_],-1)*np.where(wk[0],1,.25)[...,None]; c_=np.where((h[::2,::2]<wl[0])[...,None],[.06,.09,.12],c_); im=Image.fromarray((np.clip(c_,0,1)*255).astype(np.uint8)).resize((1280,1280)); from PIL import ImageDraw; dw=ImageDraw.Draw(im)
    for x,y,a_ in zip(PX,PY,ARC):
        if a_>=30: u,v=(x+HF)/SZ*1280,(y+HF)/SZ*1280; dw.rectangle([u-1,v-1,u+1,v+1],fill=(255,255,255))
    os.makedirs(ROOT+'/build',exist_ok=True); im.save(ROOT+'/build/density.png')
elif 'nearest_thing_max' in AP: find('止める',None,'検査の材料が無い',None,None,'build/world.npz','密度の関門に要る','tools/build_world.py を回す')
# ---------- ここから ontology の auto 項目
if not S:
    for m in AP: nm(m,'design/regions/*.json','拠点がまだ無い')
else:
    lm=[s for s in S if s['kind'] in BIG|MID]; md=lambda s:f"{s['rid']}/{s['id']}"
    # AP-01 写し迷宮
    m='dungeon_idea_unique'; D=[s for s in S if s['kind'] in('legacy','dungeon')]; bad=set()
    for s in D:
        o=max(((jac(s.get('idea'),t.get('idea')),t) for t in S if t is not s and txt(t.get('idea'))),default=(0,None),key=lambda v:v[0])
        if not txt(s.get('idea')) or o[0]>=.5: bad.add(s['id']); find('止める',apid(m),'写し迷宮',s['rid'],s['id'],'仕掛けが空' if not txt(s.get('idea')) else f"{md(o[1])} と {o[0]*100:.0f}% 同じ",'重なり50%未満','idea をこの場所だけの仕掛けに作り直す')
    if D: metric(m,1-len(bad)/len(D),prov=PROV)
    else: nm(m,'kind が legacy/dungeon の拠点','まだ無い')
    # AP-02 ボス
    m='boss_unique_ratio'; B=[(s,f['k']) for s in S for f in s['foes'] if str(f.get('k')).startswith('boss_')]; c=collections.Counter(k for _,k in B)
    if B:
        if not metric(m,len(c)/len(B),prov=PROV):
            for k,v in c.items():
                if v>1: L=[md(s) for s,q in B if q==k]; find('高',apid(m),'ボスの使い回し',L[1].split('/')[0],L[1].split('/')[1],f"{k} が {v} 回（{'、'.join(L)}）",lim(m)+' の割合','二体目以降を、固有の設計の別の相手に作り直す')
    else: nm(m,'foes.k の boss_*','ボスがまだ無い')
    # AP-03 土地の顔
    # 道に沿う項目 AP-05 10 20 43
    gaps=[]; quiet=tot=0; runs=[]
    EXT=cKDTree(np.array([[s['x'],s['z']] for s in S]))
    for L in LINES:
        if L['rid'] and L['rid'] not in have: continue
        q,t=L['q'],L['t']; ln=t[-1]; owner=np.array([RID[v] for v in rgn(q[:,0],q[:,1])]) if Z is not None and regm is not None else np.array([L['rid'] or '?']*len(q)); live=np.isin(owner,have)|(not L['main'])
        if not live.any(): continue
        near_=[]
        for s in S:
            o=on_line(L,s)
            if o: near_.append((t[o[0]],s,math.sqrt(max(0,s['r']**2-min(o[1],s['r'])**2))))
        near_.sort(key=lambda v:v[0]); run=1
        for a,b in zip(near_,near_[1:]):
            run=run+1 if a[1]['kind']==b[1]['kind'] else 1; runs.append(run)
            if run==3: find('中',apid('same_kind_run'),'同じ種類の連続',b[1]['rid'],b[1]['id'],f"{L['id']} 沿いで {b[1]['kind']} が3つ目",lim('same_kind_run'),'間に別の種類（眺め・人・謎）を挟むか、この拠点の種類を変える')
        iv=[(0,0)]+[(max(0,p-e),min(ln,p+e)) for p,_,e in near_]+[(ln,ln)]; end=0
        iv.sort()
        for a,b in iv:
            if a>end:
                i0,i1=int(end/2),min(int(a/2),len(q)-1); mid=(i0+i1)//2; frac=live[i0:i1+1].mean()
                if frac>.5: gaps.append(((a-end)/JOG,L['id'],q[mid,:2],owner[mid]))
            end=max(end,b)
        d=np.min([np.hypot(q[:,0]-s['x'],q[:,1]-s['z'])-s['r'] for s in S],0); quiet+=((d>=42)&live).sum(); tot+=live.sum()
    m='same_kind_run'; metric(m,max(runs,default=1),prov=PROV)
    if gaps:
        m='road_event_gap_p95'; v=float(np.percentile([g[0] for g in gaps],95)); metric(m,v,prov=PROV,note=f'最大 {max(g[0] for g in gaps):.0f}秒'); lm_=limit(m)[1]
        for g_ in sorted(gaps,key=lambda g:-g[0]):
            if g_[0]>lm_: find('高' if g_[0]>2*lm_ else '中',apid(m),'空白の道',str(g_[3]),None,f"{g_[1]} で {g_[0]:.0f}秒（{g_[0]*JOG:.0f}m）何も無い",'≦40秒',f'この付近に小さな拠点を {math.ceil(g_[0]/lm_)-1} つ足す（直前と違う種類）',g_[2])
        m='quiet_road_share'
        if not metric(m,quiet/max(1,tot),prov=PROV): find('低',apid(m),'詰めすぎの道',None,None,f'{quiet/max(1,tot):.2f}',lim(m),'道沿いの小さな拠点を道から離し、大きな拠点の前後を空ける')
    else: nm('road_event_gap_p95','提出済みの地方を通る道','まだ無い'); nm('quiet_road_share','提出済みの地方を通る道','まだ無い')
    if Z is not None:
        # AP-07 08 密度
        sl=np.hypot(*np.gradient(h,ST)); lf=np.kron(lo,np.ones((4,4),'f4'))[:h.shape[0],:h.shape[1]] if (lo.shape[0]-1)*4+1==h.shape[0] else ndimage.zoom(lo,h.shape[0]/lo.shape[0],order=0); walk=(h>lf-SHALLOW)&(sl<=SLOPE); i=W.get('start_island') or {'x':1e9,'z':1e9}; yy,xx=np.ogrid[:h.shape[0],:h.shape[0]]; isl=(xx*ST-HF-i['x'])**2+(yy*ST-HF-i['z'])**2<250**2; area={}
        for k,r in enumerate(RID):
            area[r]=float((walk&(regm==k)&~isl).sum()*ST*ST/1e6)
        m='late_density_ratio'; mx=max(LEVEL.values()); E1=[r for r in RID if LEVEL[r]<=2 and r in have]; L1=[r for r in RID if LEVEL[r]>=min(4,mx) and r in have]
        if E1 and L1:
            f=lambda rs,t:sum(sum(1 for s in BY[r] if t(s)) for r in rs)/max(.01,sum(area[r] for r in rs)); a=f(L1,lambda s:1)/max(1e-6,f(E1,lambda s:1)); dd=lambda s:s['kind'] in('legacy','dungeon'); b=f(L1,dd)/f(E1,dd) if f(E1,dd) else 9.; v=min(a,b)
            if not metric(m,v,note=f'拠点 {a:.2f}・迷宮 {b:.2f}',prov=PROV): find('止める',apid(m),'終盤が薄い','・'.join(L1),None,f'{v:.2f}倍（拠点 {a:.2f}・迷宮 {b:.2f}）',lim(m),'終盤の拠点・迷宮を足す')
        else: nm(m,'design/regions/'+('・'.join(r for r in RID if r in MISSING and (LEVEL[r]<=2 and not E1 or LEVEL[r]>=min(4,mx) and not L1)))+'.json','序盤か終盤の地方が未提出')
        # AP-41 どちらつかずの斜面
        m='ambiguous_slope_share'; dg=np.degrees(np.arctan(sl)); nr=ndimage.zoom((ndimage.distance_transform_edt(~(ndimage.maximum_filter(path_m[::4,::4],3)>.5))*ST*4<=40).astype('u1'),(h.shape[0])/((h.shape[0]-1)//4+1),order=0)[:h.shape[0],:h.shape[1]].astype(bool)
        for k,r in enumerate(RID):
            q=nr&(regm==k)&(h>lf-SHALLOW)
            if q.any():
                v=float((q&(dg>46)&(dg<56)).sum()/q.sum())
                if not metric(m,v,r): find('中',apid(m),'登れそうで登れない斜面',r,None,f'{v:.2f}',lim(m),'道の脇の斜面を、40度以下か65度以上に彫り分ける（build_world.py）')
        # AP-14 目印
        m='landmark_visible_share'
        if MARK:
            sp=int(64/ST); I,J=np.mgrid[0:h.shape[0]:sp,0:h.shape[0]:sp]; I,J=I.ravel(),J.ravel(); ok=walk[I,J]; ci=np.clip(np.round(I*ST/CS).astype(int),0,n-1)*n+np.clip(np.round(J*ST/CS).astype(int),0,n-1); ok&=(reach[0]|reach[1])[ci] if (reach[0]|reach[1]).sum()>1000 else True; I,J=I[ok],J[ok]; X,Y=J*ST-HF,I*ST-HF; seen_=np.zeros(len(X),bool); hh=h[I,J]
            for s,ty,rg,_ in MARK:
                q=np.where(~seen_&(np.hypot(X-s['x'],Y-s['z'])<=rg))[0]
                if len(q): seen_[q]=vis(X[q],Y[q],hh[q]+EYE,s['x'],s['z'],ty)
            for k,r in enumerate(RID):
                q=regm[I,J]==k
                if r in have and q.any():
                    v=float(seen_[q].mean())
                    if not metric(m,v,r,prov=PROV):
                        b=np.where(q&~seen_)[0]; cnt=cKDTree(np.c_[X[b],Y[b]]).query_ball_point(np.c_[X[b],Y[b]],300,return_length=True); w=b[int(cnt.argmax())]; find('高',apid(m),'目印の見えない土地',r,None,f'{v*100:.0f}%',f'≧{limit(m,r)[1]*100:.0f}%','この付近から見える高い物を足すか、既にある目印の h・from を上げる。いちばん大きな死角の中心は右の座標',(X[w],Y[w]))
        else: nm(m,'sites[].landmark','目印がまだ一つも無い')
        # AP-13 42 鐘からの眺め
        if BELL:
            F=[]; V=[]; TS=[s for s in S if isinstance(s.get('tide'),dict)]
            for b in BELL:
                y=H(b['x'],b['z'])+EYE; f=fan(b['x'],b['z'],y); F.append(wide(f)); s=b['s']
                if not F[-1]: find('中',apid('choice_fan'),'次を選べない鐘',s['rid'],s['id'],'見える行き先：'+('・'.join(o[0]['id'] for o in f) or 'なし'),'60度以上離れた2方向','別の方角の拠点に landmark を付けるか、鐘を見晴らしへ上げる',(b['x'],b['z']))
                q=[t for t in TS if t is s or math.hypot(t['x']-b['x'],t['z']-b['z'])-t['r']<=300]; V.append(any(t is s for t in q) or bool(q) and bool(vis(b['x'],b['z'],y,[t['x'] for t in q],[t['z'] for t in q],[H(t['x'],t['z'])+2 for t in q]).any()))
                if not V[-1]: find('中',apid('bell_effect_visible_share'),'打っても何も変わらない鐘',s['rid'],s['id'],'300m以内に潮で変わる物が見えない','一つ以上','すぐ前に、潮で現れる道か沈む物を置く',(b['x'],b['z']))
            metric('choice_fan',np.mean(F),prov=PROV); metric('bell_effect_visible_share',np.mean(V),prov=PROV)
            DB=[]; SRC=[]
            for t in(0,1):
                sd=np.array([q[0] if len(q) else -1 for q in bn[t]]); u=np.unique(sd[sd>=0])
                if len(u)==0: DB.append(np.full(N,np.inf)); SRC.append(None); continue
                d,_,sr=csgraph.dijkstra(GR[t],indices=u,min_only=True,return_predecessors=True,limit=1600); DB.append(d); SRC.append((sd,sr))
            log('鐘からの距離'); best=np.minimum(*DB)
            def dist(x,z,R): 
                q=np.unique(np.r_[near(x,z,0,R),near(x,z,1,R)]).astype(int); return float(best[q].min()) if len(q) else np.inf
            # AP-24
            m='boss_retry_seconds'; w=[]
            for s,k in B:
                f=next(f for f in s['foes'] if f['k']==k); x,z=world(s,f); a=s.get('arena') or {}; ar=min(a.get('w',12),a.get('l',12)) if isinstance(a,dict) else 12; d=max(0,dist(x,z,6)-ar)/JOG; e=min(math.hypot(b['x']-x,b['z']-z) for b in BELL)/JOG; w.append(min(d,999))
                if d>limit(m)[1]: find('高',apid(m),'再挑戦が遠い',s['rid'],s['id'],f"{k} まで {'歩いて着けない' if d==np.inf else f'{d:.1f}秒'}（直線 {e:.0f}秒）",lim(m),'間の入口から60m以内に鐘（warp:false でよい）を置くか、裏から開く近道を作る',(x,z))
            metric(m,max(w),prov=PROV) if w else nm(m,'foes.k の boss_*','ボスがまだ無い')
            # AP-25
            m='tide_bell_seconds'; w=[]
            for s in TS:
                d=max(0,dist(s['x'],s['z'],float(np.clip(s['r']*.5,8,40)))-s['r'])/JOG; w.append(min(d,999))
                if d>limit(m)[1]: find('中',apid(m),'潮の鐘が遠い',s['rid'],s['id'],'376秒以上' if d==np.inf else f'{d:.0f}秒',lim(m),'510m以内に鐘を足すか、この場所を潮に頼らない作りにする',(s['x'],s['z']))
            metric(m,max(w),prov=PROV) if w else nm(m,'sites[].tide','潮で変わる拠点がまだ無い')
            # AP-21
            m='warp_node_spacing'; pair={}
            for t in(0,1):
                if SRC[t] is None: continue
                sd,sr=SRC[t]; G=GR[t].tocoo(); a,b=sr[G.row],sr[G.col]; q=(a!=b)&(a>=0)&(b>=0); w=DB[t][G.row[q]]+DB[t][G.col[q]]+G.data[q]; key=np.minimum(a[q],b[q]).astype('i8')*N+np.maximum(a[q],b[q]); o=np.argsort(w,kind='stable'); u,ix=np.unique(key[o],return_index=True); nm_={int(v):k for k,v in enumerate(sd) if v>=0}
                for uu,ww in zip(u,w[o][ix]): p_=(nm_[int(uu//N)],nm_[int(uu%N)]); pair[p_]=min(pair.get(p_,1e9),float(ww))
            wp_=[(d,a,b) for (a,b),d in pair.items() if BELL[a]['warp'] and BELL[b]['warp']]
            nw=collections.Counter(b['s']['rid'] for b in BELL if b['warp'])
            if sum(b['warp'] for b in BELL)>1: metric(m,min([d for d,_,_ in wp_],default=1600),prov=PROV)
            else: nm(m,'飛べる鐘が二つ以上','まだ一つ以下')
            for d,a,b in sorted(wp_):
                if d<limit(m)[1]: find('中',apid(m),'飛べる鐘が近すぎる',BELL[b]['s']['rid'],BELL[b]['s']['id'],f"{md(BELL[a]['s'])} まで {d:.0f}m",lim(m),'片方の bell に "warp":false を付けて、休むだけの鐘にする')
            for r,k in nw.items():
                if k>3: find('中',apid(m),'飛べる鐘が多い',r,None,f'{k}箇所','3箇所まで','大きな拠点の鐘だけ残し、他は "warp":false にする')
            # AP-43
            m='rest_gap_minutes'; w=[]
            for L in LINES:
                if not L['main'] or L['tidal']: continue
                pos=sorted([L['t'][i] for b in BELL for i in [int(np.hypot(L['q'][:,0]-b['x'],L['q'][:,1]-b['z']).argmin())] if np.hypot(*(L['q'][i,:2]-(b['x'],b['z'])))<100]); cut=[0]+pos+[L['t'][-1]]; ow={RID[v] for v in rgn(L['q'][:,0],L['q'][:,1])}
                if not ow&set(have): continue
                for a,b in zip(cut,cut[1:]):
                    mn=(b-a)/JOG/60+sum(min(8,s.get('est_min') if num(s.get('est_min')) else EST.get(s['kind'],1)) for s in S for o in [on_line(L,s,20)] if o and a<=L['t'][o[0]]<b); w.append(mn)
                    if mn>limit(m)[1]: p_=L['q'][int((a+b)/4)][:2]; find('中',apid(m),'区切りが遠い',RID[int(rgn(*p_))],None,f"{L['id']} で {mn:.0f}分",lim(m),'この付近に休むだけの鐘（warp:false）か、近道の扉を足す',p_)
            metric(m,max(w),prov=PROV,note='拠点の時間は kind ごとの見込み') if w else nm(m,'道','地方の道が無い')
        else:
            for m in('choice_fan','bell_effect_visible_share','boss_retry_seconds','tide_bell_seconds','warp_node_spacing','rest_gap_minutes'): nm(m,'sites[].bell','鐘がまだ一つも無い')
        # AP-27 30 境目
        m='unwarned_level_jump'; ent=collections.defaultdict(set); jumps=[]; warn=[s for s in S if s.get('warn') is True]
        for L in LINES:
            r=rgn(L['q'][:,0],L['q'][:,1]); r=ndimage.median_filter(r,15,mode='nearest'); c=np.where(np.diff(r)!=0)[0]
            for i_ in c:
                a,b=RID[r[i_]],RID[r[i_+1]]; ent[a].add(L['id']); ent[b].add(L['id']); p_=L['q'][i_,:2]
                if abs(LEVEL[a]-LEVEL[b])>=2 and not any(math.hypot(s['x']-p_[0],s['z']-p_[1])-s['r']<=120 for s in warn):
                    hi_=a if LEVEL[a]>LEVEL[b] else b; lo_=b if hi_==a else a; pend=lo_ not in have and hi_ not in have; jumps.append((L['id'],lo_,hi_)); find('止める',apid(m),'予告の無い段差',lo_ if lo_ in have or hi_ not in have else hi_,None,f"{L['id']} で {RNAME[lo_]}（{LEVEL[lo_]}）→{RNAME[hi_]}（{LEVEL[hi_]}）",'境目120m以内に warn','手前に、危険が見て分かる拠点を置き "warn":true を付ける',p_)
        metric(m,len(jumps),prov=PROV); m='region_entry_count'
        for r in have:
            if r in('shio','shima'): continue
            if not metric(m,len(ent[r]),r,'・'.join(sorted(map(str,ent[r]))),PROV): find('中',apid(m),'入口が一つ',r,None,f'{len(ent[r])}本',lim(m),'隣の地方へ抜ける脇道を足す（片方は潮で開閉する道に）')
        # AP-31 最初の分かれ目
        m='first_choice_seconds'; s0=near(*start,0,30)[:1]
        if len(s0) and 'shima' in have:
            d=csgraph.dijkstra(GR[0],indices=int(s0[0]),limit=1500)[:n*n]; q=np.where(np.isfinite(d))[0]; q=q[(q//n%8==0)&(q%n%8==0)]; q=q[np.argsort(d[q])]; v=None
            for c_ in q:
                x,z=(c_%n)*CS-HF,(c_//n)*CS-HF
                if wide(fan(x,z,float(G4.ravel()[c_])+EYE)): v=d[c_]/JOG; break
            if not metric(m,v if v is not None else 999,note='戦いの時間は含まない'): find('高',apid(m),'最初の選択が遅い','shima',None,'353秒以内に無い' if v is None else f'{v:.0f}秒',lim(m),'始まりの近くの高みから、二つの拠点が別の方角に見えるようにする')
        else: nm(m,'design/regions/shima.json','始まりの島が未提出')
    else:
        for m in('region_site_density','late_density_ratio','ambiguous_slope_share','landmark_visible_share','choice_fan','bell_effect_visible_share','boss_retry_seconds','tide_bell_seconds','warp_node_spacing','rest_gap_minutes','unwarned_level_jump','region_entry_count','first_choice_seconds'): nm(m,'build/world.npz','地形が無い')
    # AP-15 隠しすぎ
    m='core_hidden_share'; C=[(s,i) for s,i in items if i.get('kind') in('flask','weapon','charm')]
    if C:
        X=[(s,i) for s,i in C if s['kind']=='secret']
        if not metric(m,len(X)/len(C),prov=PROV): find('高',apid(m),'強さの芯を隠しすぎ',X[0][0]['rid'],X[0][0]['id'],f'{len(X)}/{len(C)} が secret の中',lim(m),'杯・武器・護符を見える拠点へ移し、secret には記録や近道を置く')
    else: nm(m,'items の flask・weapon・charm','まだ無い')
    # AP-16 重なり
    m='stack_layers_max'
    if Z is not None:
        w=[0]
        for s in S:
            q=[p for p in PLATS if p[7] is s]
            if not q: continue
            mx_=0
            for p in q:
                y=sorted([H(p[0],p[1])]+[(o[5]+o[6])/2 for o in q if inside((o[0],o[1],o[2],0,o[3],o[4]),p[0],p[1])]); k=1; b=y[0]
                for v in y[1:]:
                    if v-b>=3: k+=1; b=v
                mx_=max(mx_,k)
            c=3 if s['kind'] in('legacy','dungeon') else 2; w.append(mx_ if c==3 else mx_+1)
            if mx_>c: find('中',apid(m),'重なりすぎ',s['rid'],s['id'],f'{mx_}層',f'{c}層まで','上下の道をずらして、真上に重ならないようにする')
        metric(m,max(w),note='迷宮3層・野2層まで（野は1を足して比べる）',prov=PROV)
    else: nm(m,'build/world.npz','地形が無い')
    # AP-17 褒美
    m='meaningful_reward_share'; good=lambda s: any(i.get('kind') in ITEM_KINDS-{'echo'} for i in s['items']) or bool(s['gates']) or isinstance(s.get('bell'),dict)
    if lm:
        ok=metric(m,np.mean([good(s) for s in lm]),prov=PROV)
        for s in lm:
            if not good(s): find('低' if ok else '中',apid(m),'甲斐の無い場所',s['rid'],s['id'],'残響だけ' if s['items'] else '何も無い',lim(m)+' の割合','武器・杯・護符・鍵・記録・近道のどれかを置く')
    else: nm(m,'大・中の拠点','まだ無い')
    m='collectible_set_max'; c=collections.Counter(i.get('name') for _,i in items if i.get('kind') not in('echo','flask') and txt(i.get('name'))); k=c.most_common(1)
    if not metric(m,k[0][1] if k else 0,note='同じ名の道具の数で数える',prov=PROV): find('中',apid(m),'集め物が多い',None,None,f'{k[0][0]} が {k[0][1]} 個',lim(m),'数を24までに減らす')
    # AP-22 戦う理由
    m='stake_share'; E=[s for s in S if s['foes']]
    if E:
        st=lambda s: bool(s['items'] or s['gates'] or isinstance(s.get('bell'),dict)) or droad(s['x'],s['z'])-s['r']<=40 or any(str(f.get('k')).startswith('boss_') for f in s['foes']); ok=metric(m,np.mean([st(s) for s in E]),prov=PROV)
        for s in E:
            if not st(s): find('低' if ok else '中',apid(m),'素通りできる敵',s['rid'],s['id'],f"敵{len(s['foes'])}体・守る物なし",lim(m)+' の割合','道を塞ぐ所へ動かすか、守る物を置く')
    else: nm(m,'foes','敵がまだ無い')
    # 約束の欄に無いことで確かめる項目（書かれていたら数える）
    for m,k in(('player_scaled_sites','scale'),('icon_reveal_sites','reveals')):
        L=[s for s in S if s.get(k)]; metric(m,len(L),note=f'docs/10 の形式に {k} は無い。書かれた拠点を数えた',prov=PROV)
        for s in L: find('止める',apid(m),AP[m]['name'] if m in AP else m,s['rid'],s['id'],f'{k}={s[k]}','0箇所',f'{k} を消す')
    # required の要る項目
    M=[s for s in S if s.get('required') is True]
    if not M:
        for m in('required_path_minutes','required_clue_count','optional_power_lead'): nm(m,'sites[].required','本筋の拠点に "required":true が一つも無い')
    else:
        m='required_path_minutes'; t=sum(s.get('est_min') if num(s.get('est_min')) else {'legacy':40,'boss':8}.get(s['kind'],EST.get(s['kind'],1)) for s in M); P_=sorted(M,key=lambda s:(s['level'],s['rid'],s['x'])); wk=sum(math.hypot(a['x']-b['x'],a['z']-b['z']) for a,b in zip(P_,P_[1:]))*1.35/JOG/60
        if not metric(m,t+wk,prov=PROV,note='拠点の時間は見込み、道のりは直線×1.35'): find('中',apid(m),'本筋が長い',None,None,f'{t+wk:.0f}分',lim(m),'required を減らす')
        m='required_clue_count'; w=[]
        for s in M:
            c=sorted({str(q.get('type')) for q in lst(s,'clues',s['rid'],s['id']) if txt(q.get('text')) and q.get('type') in('見える','聞く','拾う')}); w.append(len(c))
            if len(c)<limit(m)[1]: find('高',apid(m),'手掛かり不足',s['rid'],s['id'],f"{len(c)}種類（{'・'.join(c) or 'なし'}）",lim(m),'clues に type が 見える・聞く・拾う のうち違う二つを、text 付きで書く')
        metric(m,min(w),prov=PROV); m='optional_power_lead'; w=[]
        for lv in range(1,max(LEVEL.values())+1):
            def pw(sel):
                a=collections.Counter()
                for s,i in items:
                    if s['level']<=lv and sel(s): a[{'weapon':'at','charm':i.get('stat','st'),'flask':'fl'}.get(i.get('kind'),'')]+=1
                b=3*lv; return (100+14*(b+a['hp']))*(1+.25*(4+a['fl'])/4)*(1+.11*(b+a['at']))
            w.append(pw(lambda s:True)/pw(lambda s:s.get('required') is True))
        if not metric(m,max(w),note='game.js の伸びで計算。素の強化は1段階につき各3回と仮定',prov=PROV): lv=int(np.argmax(w))+1; find('中',apid(m),'寄り道で強くなりすぎ',None,None,f'段階{lv}で {max(w):.2f}倍',lim(m),f'段階{lv}までの任意の拠点の weapon・charm を減らし、近道や記録に替える')
    # AP-34
    m='after_state_share'; A=[s for s in S if s['kind'] in BIG]
    if A:
        if not any(txt(s.get('after')) for s in A): nm(m,'sites[].after','大きな拠点に after が一つも無い')
        else: metric(m,np.mean([txt(s.get('after')) for s in A]),prov=PROV); [find('中',apid(m),'跡が残らない',s['rid'],s['id'],'after が空','全部','終えた後に何が変わるかを after に一文で書く') for s in A if not txt(s.get('after'))]
    else: nm(m,'kind が legacy/boss の拠点','まだ無い')
    # AP-35 36
    m='site_story_unique'; w=[]
    for s in lm:
        o=next((t for t in S if t is not s and (txt(s.get('story')) and jac(s['story'],t.get('story'))>=.6 or txt(s.get('hook')) and jac(s['hook'],t.get('hook'))>=.6)),None); ok=txt(s.get('story')) and txt(s.get('hook')) and o is None; w.append(ok)
        if o is not None: find('中',apid(m),'同じ話',s['rid'],s['id'],f'{md(o)} と hook か story が重なる','重なり60%未満','この場所だけの出来事に書き直す')
    if w: metric(m,np.mean(w),prov=PROV)
    else: nm(m,'大・中の拠点','まだ無い')
    m='tide_change_share'
    for r in have:
        def ch(s): t=s.get('tide'); return isinstance(t,dict) and txt(t.get('low')) and txt(t.get('high')) and jac(t['low'],t['high'])<.8
        q=[s for s in BY[r] if s['kind']!='vista']
        if not q: continue
        v=np.mean([ch(s) for s in q])
        if not metric(m,v,r): no=[s['id'] for s in q if not ch(s)]; find('高',apid(m),'潮で変わらない',r,None,f'{v*100:.0f}%（{len(q)-len(no)}/{len(q)}）','≧60%',f"あと {math.ceil(limit(m)[1]*len(q))-(len(q)-len(no))} 箇所に、敵・道・褒美の入れ替わりを作る。候補：{'・'.join(map(str,no[:6]))}")
    # AP-06
    m='region_rule_unique'; RU={g['id']:g.get('rules') for g in REG if g['id']!='shima'}
    if not any(isinstance(v,list) and v for v in RU.values()): nm(m,'regions[].rules','土地の理屈の札が一つも無い')
    else:
        for r,v in RU.items():
            u=[x for x in (v or []) if not any(x in (o or []) for k,o in RU.items() if k!=r)]
            if not metric(m,len(u),r,'・'.join(map(str,u)),PROV): find('高',apid(m),'色違いの土地',r,None,f'固有の理屈 {len(u)}',lim(m),'rules に、ここだけの歩き方・戦い方を二つ書き、拠点の idea に使う')
    # AP-39 群れ
    m='alert_group_max'; w=[(0,0)]
    for s in S:
        for td in('low','high'):
            F=[world(s,f) for f in s['foes'] if num(f.get('x')) and num(f.get('z')) and f.get('tide') in(None,td) and not str(f.get('k')).startswith('boss')]
            if not F: continue
            t=cKDTree(F); q=t.query_pairs(7,output_type='ndarray'); c=csgraph.connected_components(sparse.coo_matrix((np.ones(len(q)),(q[:,0],q[:,1])),shape=(len(F),)*2),directed=False)[1]; k=int(np.bincount(c).max()); cap=limit(m,f"level{int(s['level'])}")[1]; w.append((k-cap,k))
            if k>cap: find('高' if k>cap+2 else '中',apid(m),'群れが大きい',s['rid'],s['id'],f'{k}体がつながって気づく',f"段階{int(s['level'])}は{cap}体まで",'群れの間を7m以上空けるか、片方を反対の潮に回す'); break
    metric(m,max(v for _,v in w),prov=PROV)
    # AP-47
    m='landmark_min_angle'
    if MARK:
        w=[math.degrees(math.atan(q[3]/q[2])) for q in MARK]; metric(m,min(w),prov=PROV)
        for q,v in zip(MARK,w):
            if v<limit(m)[1]: find('中',apid(m),'小さくて見えない目印',q[0]['rid'],q[0]['id'],f'{v:.1f}度',lim(m),f"高さを {q[2]*math.tan(math.radians(limit(m)[1])):.0f}m にするか、from を {q[3]/math.tan(math.radians(limit(m)[1])):.0f}m に縮める")
    else: nm(m,'sites[].landmark','目印がまだ一つも無い')
    # 別の班のファイルが要る項目
    if FS:
        f=FS.get('foes',FS); m='normal_hit_fraction'; w=[]
        for s in S:
            for k in {q.get('k') for q in s['foes']}:
                d=f.get(k) or {}
                if num(d.get('hit')) and not str(k).startswith('boss'): lv=1+(s['level']-1)*.28; v=d['hit']*(1+(lv-1)*.7)/(100+14*3*(s['level']-1)); w.append(v); v>limit(m)[1] and find('高',apid(m),'一撃が重い',s['rid'],s['id'],f'{k} が体力の {v*100:.0f}%','≦35%','威力を下げるか、level を下げる')
        metric(m,max(w),prov=PROV,note='体力は段階ごとに3回強化した想定') if w else nm(m,'design/foes.json の hit','置いた敵の値が無い')
        m='arena_height_ratio'; w=[]
        for s,k in B:
            d=f.get(k) or {}; a=s.get('arena') if isinstance(s.get('arena'),dict) else {}
            if num(d.get('height')): v=min(a.get('w',24),a.get('l',24))/d['height']; w.append(v); v<limit(m)[1] and find('高',apid(m),'巨体に狭い間',s['rid'],s['id'],f'{v:.1f}倍',lim(m),f"arena の w・l を {2*d['height']:.0f} 以上にする")
        metric(m,min(w),prov=PROV) if w else nm(m,'design/foes.json の height','置いたボスの値が無い')
    else: nm('normal_hit_fraction','design/foes.json（{k:{hit,height}}）','敵と戦闘の班が書く'); nm('arena_height_ratio','design/foes.json（{k:{hit,height}}）','敵と戦闘の班が書く')
    for s,k in B:
        a=s.get('arena')
        if not isinstance(a,dict) or not(num(a.get('w')) and num(a.get('l'))): find('中',None,'間の無いボス',s['rid'],s['id'],'arena が無い（24m四方とみなされる）','{x,z,w,l}','戦う間の半分の幅 w と半分の奥行 l を書く')
        elif min(a['w'],a['l'])*2<24: find('高',None,'狭いボスの間',s['rid'],s['id'],f"短辺 {min(a['w'],a['l'])*2:.0f}m",'24m以上','arena を広げる（docs/12）')
    if QU is None:
        for m in('repeatable_quest_count','unchanged_revisit','quest_step_clue_share'): nm(m,'design/quests.json','人物の筋がまだ書かれていない')
    else:
        Q=QU.get('quests',QU) if isinstance(QU,dict) else QU; sid={s['id']:s for s in S}; m='repeatable_quest_count'; R1=[q for q in Q if q.get('repeatable')]; metric(m,len(R1)); [find('高',apid(m),'終わらない頼まれ事',None,q.get('id'),'repeatable','0件','終わりのある筋にする') for q in R1]
        w=[]; bad=0
        for q in Q:
            st=q.get('steps') or []; seen_s={}
            for i_,p_ in enumerate(st):
                w.append(txt(p_.get('clue')) or i_==len(st)-1)
                if not w[-1]: find('高',apid('quest_step_clue_share'),'次の分からない段',None,q.get('id'),f'{i_+1}段目','全段に clue','次に行く場所の見える物を、人に言わせる')
                a=p_.get('site')
                if a in seen_s and q.get('required') and not p_.get('changed') and not isinstance((sid.get(a) or {}).get('tide'),dict) and not txt((sid.get(a) or {}).get('after')): bad+=1; find('高',apid('unchanged_revisit'),'変わらない再訪',None,q.get('id'),a,'0件','潮か跡で姿を変えるか、再訪をなくす')
                if a and a not in sid and not PROV: find('止める',None,'筋の行き先が無い',None,q.get('id'),a,'sites の id','id を直す')
                seen_s[a]=1
        metric('unchanged_revisit',bad); metric('quest_step_clue_share',np.mean(w)) if w else nm('quest_step_clue_share','quests[].steps','段が無い')
SRC_=open(os.path.abspath(__file__),encoding='utf-8').read()
for m in AP:
    if m not in CHECKED: nm(m,*(('対象になる地方のファイル','始まりの島以外の地方がまだ無い') if m in SRC_ else ('検査が書かれていない','audit_world.py に実装が要る')))
log('項目')
# ---------- 書き出し
for f,g_ in(('design/world.json',W),('design/ontology.json',AP),('design/kit.json',KIT),('build/roads.json',RB),('build/world.npz',Z)):
    if g_ is None or len(g_)==0: find('止める',None,'検査の材料が無い',None,None,f,'読めること','このファイルを作ってから検査し直す。測れないまま合格にはしない')
if not S: find('止める',None,'検査の材料が無い',None,None,'design/regions/*.json','拠点が一つ以上','地方ファイルを書いてから検査する')
FIND.sort(key=lambda f:(SEV.index(f['severity']),f['region'] or '~',str(f['site']),f['check'])); cnt=collections.Counter(f['severity'] for f in FIND); block=cnt['止める']
out=dict(density=[dict(region=a,values=dict(zip(COLT,b)),ok=all(x is not False for x in c)) for a,b,c in TABLE],generated=time.strftime('%Y-%m-%d %H:%M:%S'),regions=have,missing_regions=MISSING,sites=len(S),terrain_stale=STALE,counts={k:cnt[k] for k in SEV},not_measurable_count=len(NM),blocking=bool(block),metrics=MET,findings=FIND,not_measurable=NM)
os.makedirs(ROOT+'/build',exist_ok=True); json.dump(out,open(ROOT+'/build/audit.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
esc=lambda v: str('' if v is None else v).replace('|','／').replace('\n',' '); mk=lambda v,o: f'{v}' if o is None else f'{v} ○' if o else f'**{v} ×**'
TB=['','## 密度の関門（docs/17。一つでも × なら、その地方は未完成）','','| 地方 | 判定 | '+' | '.join(COLT)+' |','|---'*(len(COLT)+2)+'|']+[f"| {RNAME.get(a,a)} | {'合格' if all(x is not False for x in c) else '**未完成**'} | "+' | '.join(mk(v,o) for v,o in zip(b,c))+' |' for a,b,c in TABLE]
if TABLE: TB+=['',f'全域：主 {mk(len(allb),tot_ok[0])}（166以上）・固有の設計 {mk(len(set(allb)),tot_ok[1])}（113以上）。合格線：拠点40（霜の嶺60）/km²、最寄り 55/110/180m、敵90/km²・18種・固有10種、主28体、強敵3/km²、何も見えない方角30度未満、数合わせ0。空白の地図は build/density.png（赤いほど遠い、白い点は何も見えない方角がある所）。']
else: TB+=['| — | **測れない** |'+' |'*len(COLT)]
L=[f"# 世界の検査（{out['generated']}）",'',f"**{'不合格：止める問題が '+str(block)+' 件' if block else '止める問題は無し'}**　高 {cnt['高']}・中 {cnt['中']}・低 {cnt['低']}・測定不能 {len(NM)}",'',f"提出済み：{'・'.join(RNAME.get(r,r)+f'（{len(BY[r])}箇所）' for r in have) or 'なし'}"]
if MISSING: L+=[f"未提出：{'・'.join(RNAME[r] for r in MISSING)}。未提出は不合格"]
L+=TB
L+=['','数値の合格線は私たちの制作目標（docs/11）。格子は4mなので、細い足場や屋内の階は見落とすことがある。','']
for sv in SEV:
    F=[f for f in FIND if f['severity']==sv]
    if F: L+=[f'## {sv}（{len(F)}件）','','| 地方 | 拠点 | 問題 | 測った値 | 合格線 | 直し方 | 座標 | 型 |','|---|---|---|---|---|---|---|---|']+[f"| {esc(RNAME.get(f['region'],f['region']))} | {esc(f['site'])} | {esc(f['check'])} | {esc(f['value'])} | {esc(f['threshold'])} | {esc(f['fix'])} | {esc(','.join(map(str,f['at'])) if 'at' in f else '')} | {esc(f['ap'])} |" for f in F]+['']
L+=[f'## 測定不能（{len(NM)}件。合格ではない）','','| 型 | 項目 | 欠けているもの | 理由 |','|---|---|---|---|']+[f"| {esc(q['ap'])} | {q['metric']} | {esc(q['missing'])} | {esc(q['why'])} |" for q in NM]
L+=['','## 測った値','','| 型 | 項目 | 範囲 | 値 | 合格線 | 結果 | 備考 |','|---|---|---|---|---|---|---|']+[f"| {q['ap']} {esc(q['name'])} | {q['metric']} | {esc(RNAME.get(q['scope'],q['scope']))} | {q['value']:g} | {q['op']} {q['threshold']:g} | {'合格' if q['ok'] else '**不合格**'}{'（暫定）' if q['provisional'] else ''} | {esc(q['note'])} |" for q in MET]
open(ROOT+'/build/audit.md','w',encoding='utf-8').write('\n'.join(L)+'\n')
log(f"止める {block}・高 {cnt['高']}・中 {cnt['中']}・低 {cnt['低']}・測定不能 {len(NM)} → build/audit.md"); sys.exit(1 if block else 0)
