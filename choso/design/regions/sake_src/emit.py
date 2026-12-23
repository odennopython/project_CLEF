"""拠点を検査して design/regions/<id>.json と design/bosses/<id>.json を書く。 emit.py sake|shimo"""
import sys, importlib, time
from dsl import *
import cover, natives
BK={f['id']:f for f in json.load(open(P+'/design/bestiary.json'))['foes']}
RP={'塞ぎ手':1.5,'届かせ手':1.5,'精鋭':4,'盾役':3,'遠間手':2,'呼び手':2,'沈み手':1.5,'巨体':4.5,'狩り手':1.5,'奪い手':1,'縛り手':2,'運び手':3,'囮':1,'番人':2.5,'待ち伏せ手':1.5,'分かれ手':2,'域を張る手':2,'爆ぜ手':1,'支え手':1.5,'落とし手':1.5,'掴み手':2,'突き手':3,'術師':2,'群れ':2}
import sim, lib
for k,f in BK.items(): lib.PT.setdefault(k,4.5 if f['body']=='giant' else RP.get(f['role'],2))
def beat(t):
    v=[c.strip() for c in t.split('|')]
    if len(v)!=8: return None
    K=('see','hear','feel','decide'); return dict(approach=dict(zip(K,v[:4])),climax=dict(zip(K,v[4:])))
def diag(s,E):
    if not hasattr(s,'sim'): return
    m=s.sim
    for q in s.spaces:
        for t,c in((0,'引き'),(1,'満ち')):
            if not any(x.startswith(q['id']+' ') and c in x for x in E): continue
            if any(x.startswith(q['id']+' ') and c in x and '戻れ' in x for x in E):
                V=m.reach(back=True)[t]; fw=m.v[t]; print('   行けるが戻れない升',[(round(float(m.X[a,b])),round(float(m.Z[a,b])),round(float(m.tide[t][0][l,a,b])-s.Y,1)) for l,a,b in list(zip(*np.nonzero(fw&~V)))[::max(1,int((fw&~V).sum()/12))]][:14]); print('   境の升',[(round(float(m.X[a,b])),round(float(m.Z[a,b]))) for l,a,b in list(zip(*np.nonzero(fw&V&(np.hypot(m.X-q['x'],m.Z-q['z'])<32)[None])))[::9]][:14])
            Y,fr,wd,_=m.tide[t]; d=np.hypot(m.X-q['x'],m.Z-q['z'])[None]+999*(~m.v[t]); k=np.unravel_index(np.argmin(d),d.shape); A=(float(m.X[k[1],k[2]]),float(m.Z[k[1],k[2]])); print('   診',q['id'],c,'最も近い届く所',A,'高さ',round(float(Y[k])-s.Y,2),'水',round(float(m.lev[t][k[1],k[2]])-s.Y,2)); n=int(min(26,math.hypot(A[0]-q['x'],A[1]-q['z'])+3))
            for i in range(n+1):
                x=A[0]+(q['x']-A[0])*i/max(1,n); z=A[1]+(q['z']-A[1])*i/max(1,n); a,b=int(round(z+m.R)),int(round(x+m.R)); print('      ',(round(x),round(z)),' '.join(f"{Y[l,a,b]-s.Y:.2f}{'o' if fr[l,a,b] else 'x'}{'R' if m.v[t][l,a,b] else ''}" for l in range(len(Y)) if not np.isnan(Y[l,a,b])),'水',round(float(m.lev[t][a,b])-s.Y,1))
def run(R,rid,ri,rules,quiet,natives,lvmap=None):
    t0=time.time(); bad=0; near=0
    for s in R.sites:
        try: e,i=check(s)
        except Exception as ex: e,i=[f'例外 {ex!r}'],{}
        bad+=len(e)
        for a_,b_ in i.get('扉',{}).items(): print('  扉',a_,b_)
        if e: print(s.id,s.name,i.get('starts'),'\n    '+'\n    '.join(e)); diag(s,e)
    for k,v in R.roadcheck().items(): print('街道',k,v[:4])
    B=[(s.x+s.bell['x'],s.z+s.bell['z']) for s in R.sites if s.bell]
    arms={b['reward'].split('%')[1].strip() for b in BOSS.get(rid,[]) if '%' in b['reward']}
    for s in R.sites: s.items=[i for i in s.items if i.get('arm') not in arms]
    out=dict(id=R.id,name=R.name,thesis=R.thesis,rules=rules,quiet=quiet,paths=R.paths,sites=[])
    for s in R.sites:
        Y=T(s.x,s.z); k=s.k; bl=[]
        for b in s.build:
            b=dict(b)
            if '_y' in b: b['y']=round(b.pop('_y')-Y,2)
            bl.append(b)
        F=[]
        for f in s.foes:
            if '_yy' not in f: continue
            g={a:v for a,v in f.items() if a not in('g','_yy')}; g['y']=round(f['_yy']-Y,2)
            if g.get('named'): g['name']=g['named']; g['named']=True
            F.append(g)
        I=[{a:v for a,v in f.items() if a!='_yy'}|{'y':round(f['_yy']-Y,2)} for f in s.items if '_yy' in f]
        o=dict(id=s.id,name=s.name,kind=s.kind,x=s.x,z=s.z,r=s.r,level=s.level,hook=k['hook'],idea=k['idea'],patterns=k.get('lp','').split(),avoids=k.get('ap','').split(),tide=dict(low=k['tide'][0],high=k['tide'][1]) if k.get('tide') else None,landmark=dict(h=k['mark'][0],**{'from':min(k['mark'][1],int(k['mark'][0]*37))}) if k.get('mark') else None,beats=beat(k.get('beats','')),ground=s.ground,build=bl,foes=F,items=I,bell=dict(s.bell,warp=bool(k.get('warp'))) if s.bell else None,gates=s.gates,lights=s.lights,mech=s.mech,spaces=[{a:v for a,v in q.items() if a!='_y'} for q in s.spaces],links=s.links,entry=[list(e) for e in s.entry][:4],story=k['story'])
        if not o['beats']: print('間合いの文が無い',s.id)
        for q in('after','est_min','layer'):
            if k.get(q): o[q]=k[q]
        if k.get('warn'): o['warn']=True
        if k.get('required'): o['required']=True
        if isinstance(k.get('clues'),list) and k['clues'] and isinstance(k['clues'][0],dict): o['clues']=k['clues']
        if getattr(s,'arena',None) or k.get('boss'):
            o['boss']=k['boss'] if len(k['boss'])<3 else dict(k=k['boss']['k'],name=k['boss']['name'])
            if getattr(s,'arena',None): o['arena']=s.arena
            else:
                f=[f for f in s.foes if f['k'].startswith('boss')][0]; a=k['boss']['arena']; o['arena']=dict(x=round(f['x'],1),z=round(f['z'],1),w=a['w']/2,l=a.get('d',a['w'])/2)
            A=o['arena']; d=min(math.hypot(s.x+A['x']-x,s.z+A['z']-z) for x,z in B)
            if d>64: near+=1; q=(A['x'],A['z']+A['l']+5); o['retry']=dict(x=round(q[0],1),z=round(q[1],1))
        out['sites'].append(o)
    import os
    if os.path.exists(f'nature_{rid}.json'): out['scatter']=json.load(open(f'nature_{rid}.json'))
    json.dump(out,open(f'{P}/design/regions/{rid}.json','w'),ensure_ascii=False,separators=(',',':'))
    n=lambda f:sum(1 for s in R.sites for g in s.foes if f(g))
    print(f"{rid}: 拠点{len(R.sites)} 誤り{bad} 部品{sum(len(s.build) for s in R.sites)} 主{len(BOSS.get(rid,[]))} 鐘{len(B)} 敵{n(lambda g:not g['k'].startswith('boss'))} 種{len({g['k'] for s in R.sites for g in s.foes if not g['k'].startswith('boss')})} 強敵{n(lambda g:g.get('named'))} 鐘の遠い主{near} {time.time()-t0:.0f}秒")
    unk={g['k'] for s in R.sites for g in s.foes if g['k'] not in BK and not g['k'].startswith('boss') and g['k'] not in KIND}; 
    if unk: print('図鑑に無い種',unk)
    cover.cover(R,ri)
    try: json.dump(bossjson(rid,natives),open(f'{P}/design/bosses/{rid}.json','w'),ensure_ascii=False,indent=1)
    except Exception as ex: print('主の書き出し',repr(ex))
if __name__=='__main__':
    if sys.argv[1]=='sake':
        import run_sake; R=run_sake.go(); b=[s for s in R.sites if s.id=='sake_tei'][0].k['boss']
        BOSS['sake'].insert(0,dict(id='boss_sake_uro',name=b['name'],site='sake_tei',body=b['concept'],silhouette='丸い潜り衣と、床を引く鎖の束',asks='どの床板を、最後まで残すか',moves=[],arena=dict(site='sake_tei',w=30,l=34,note='大船の甲板30×34m。戦いの途中で28m上がる。床板九枚は鎖が外れると浮いて動く。縁に腰の高さの欄干'),tide='主が自分で鐘を打ち、甲板ごと水面へ上がる。二度目からは水面で始まり、先に沈む',reward='ウロの底鎖',story='船が転ばぬよう自分を底荷にし、もう一度沈むのを待っている',height=3.6))
        for s in R.sites:
            for f in s.foes:
                if f['k']=='boss_uro': f['k']='boss_sake_uro'
            if s.id=='sake_tei': s.k['boss']['k']='boss_sake_uro'
        run(R,'sake',4,['鐘を打ってから水が届くまでに、乗るか登るか決める','深さで自分と敵の重さが変わる','水面が二十八メートル上に道を作る'],json.load(open('quiet_sake.json')) if __import__('os').path.exists('quiet_sake.json') else [],natives.SAKE)
    else:
        import run_shimo; R=run_shimo.go(); run(R,'shimo',5,['満ちると凍って地になり、引くと割れて底が開く','氷は重い技で割れ、落とす相手を選べる','声と足音で雪が落ちる'],run_shimo.QUIET,[])
