#!/usr/bin/env python3
"""歩く密度。遊ぶ人の足もとと目の前に何があるかを測る（拠点の間隔ではなく）。
python tools/walk_density.py [--only shima,shio] [--box x0,z0,x1,z1] [--log]   → build/walk_density.md（--log で design/density_log.json に記録）
道：10mごと。野：道から離れた歩ける所を16m格子で。数えるのは人の手で置いた物（build）だけ。撒いた草や石（scatter）は数えない。"""
import json,sys,os,time,math,collections,numpy as np
from scipy.spatial import cKDTree
A=sys.argv; arg=lambda k,d=None: A[A.index(k)+1] if k in A else d
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..'); ALL='shima shio ashi oto kuro sake shimo'.split(); ONLY=(arg('--only') or ','.join(ALL)).split(','); BOX=[float(v) for v in arg('--box').split(',')] if arg('--box') else None
# 合格線。変えるのはディレクターだけ（緩める変更は理由と一緒に docs/17 に残す）
GATE={'road8_empty':('道：8m以内が空の割合',.15,-1),'road20_med':('道：20m以内の物 中央',12,1),'road20_empty':('道：20m以内が空の割合',.02,-1),'road40_kinds':('道：40m以内の種類 中央',12,1),'gap_med':('道：次の出来事まで 中央m',30,-1),'gap_max':('道：次の出来事まで 最大m',80,-1),
 'site_parts_p10':('拠点の部品 少ない方から10%',30,1),'site_parts_med':('拠点の部品 中央',60,1),'site_kinds_med':('拠点の中の種類 中央',14,1),'kinds':('地方の部品の種類',160,1),'dup':('同じ置き方の使い回し',.02,-1),'mono':('一望で同じ物が並びすぎる地点',.05,-1)}
ROW=set('wall walla wallb wallc citywall citywall_ruin ice_wall fence rail barricade pier pew torch grave column pillar plank chain_post lantern_post stub rope_post'.split()) # 並ぶのが自然な物（一望の重なりでは数えない）
W=lambda s,p:(p['x']+(0 if p.get('abs') else s['x']),p['z']+(0 if p.get('abs') else s['z']))
def pts(q):
    L=q.get('p',q.get('pts',q.get('points',[]))); return np.array([(p[0],p[-1]) if isinstance(p,(list,tuple)) else (p['x'],p['z']) for p in L],float).reshape(-1,2)
D={r:json.load(open(f'design/regions/{r}.json')) for r in ALL if os.path.exists(f'design/regions/{r}.json')}; P=[];M=[];E=[];sig=collections.defaultdict(list)
for r,d in D.items():
    for s in d['sites']:
        B=s.get('build',[]); q=[W(s,p) for p in B]; P+=q; M+=[p['m'] for p in B]
        E+=[(s['x'],s['z'])]+[W(s,f) for f in s.get('foes',[])]+[W(s,f) for f in s.get('items',[])]+[(s['x']+(m.get('x') or 0),s['z']+(m.get('z') or 0)) for m in s.get('mech',[])]
        if len(q)>3: # 置き方の指紋：自分と近い三つの、種類・距離0.5m・向き20度（全体の回転には影響されない）
            t=cKDTree(q); dd,ii=t.query(q,4)
            for i in range(len(q)):
                if dd[i][3]>7 or B[i]['m'] in ROW: continue
                b=[math.atan2(q[j][0]-q[i][0],q[j][1]-q[i][1]) for j in ii[i][1:]]; sig[(B[i]['m'],)+tuple((B[j]['m'],round(dd[i][k+1]*2),round(((b[k]-b[0])%(2*math.pi))/.35)) for k,j in enumerate(ii[i][1:]))].append((r,s['id']))
P=np.array(P);M=np.array(M);T=cKDTree(P);TE=cKDTree(np.array(E)); res={}
for r in ONLY:
    d=D[r]; S=d['sites']; L=[]; gaps=[]
    for q in d.get('roads',[])+d.get('paths',[]):
        X=pts(q); run=0
        for a,b in zip(X,X[1:]):
            n=max(1,int(np.hypot(*(b-a))/10))
            for i in range(n):
                c=a+(b-a)*i/n
                if BOX and not(BOX[0]<=c[0]<=BOX[2] and BOX[1]<=c[1]<=BOX[3]): continue
                L.append(c); near=TE.query(c)[0]<12
                if near: gaps.append(run) if run else None; run=0
                else: run+=np.hypot(*(b-a))/n
        if run: gaps.append(run)
    if BOX: S=[s for s in S if BOX[0]<=s['x']<=BOX[2] and BOX[1]<=s['z']<=BOX[3]]
    o={}; 
    if L:
        L=np.array(L); c={k:T.query_ball_point(L,k) for k in (8,20,40)}; n=lambda k:np.array([len(x) for x in c[k]])
        mono=np.mean([max([v for m,v in collections.Counter(M[x]).items() if m not in ROW],default=0)>6 for x in c[40]])
        o=dict(road_km=round(len(L)/100,1),road8_empty=float((n(8)==0).mean()),road20_med=float(np.median(n(20))),road20_empty=float((n(20)==0).mean()),road40_kinds=float(np.median([len(set(M[x])) for x in c[40]])),gap_med=float(np.median(gaps)) if gaps else 0.,gap_max=float(max(gaps,default=0)),mono=float(mono))
        w=np.argsort(n(40))[:3]; o['worst']=[[round(float(v)) for v in L[i]] for i in w]
    if S:
        z=[len(s.get('build',[])) for s in S]; ids={s['id'] for s in S}; du=[x for v in sig.values() if len({b for a,b in v})>1 for x in v if x[0]==r and x[1] in ids]; al=sum(1 for v in sig.values() for x in v if x[0]==r and x[1] in ids)
        o|=dict(sites=len(S),site_parts_p10=float(np.percentile(z,10)),site_parts_med=float(np.median(z)),site_kinds_med=float(np.median([len({p['m'] for p in s.get('build',[])}) for s in S])),kinds=len({p['m'] for s in S for p in s.get('build',[])}),dup=len(du)/max(1,al),thin=[s['id'] for s in sorted(S,key=lambda s:len(s.get('build',[])))[:5]])
    res[r]=o
f=lambda k,v:'—' if v is None else f'{v:.0%}' if GATE[k][1]<1 else f'{v:.0f}'
out=['# 歩く密度（'+time.strftime('%Y-%m-%d %H:%M')+'）','','| 項目 | 合格線 | '+' | '.join(res)+' |','|---|---|'+'---|'*len(res)]
for k,(nm,g,sg) in GATE.items(): out.append(f"| {nm} | {'以上' if sg>0 else '以下'} {f(k,g)} | "+' | '.join('—' if o.get(k) is None else (f(k,o[k]) if (o[k]-g)*sg>=0 else f'**{f(k,o[k])} ×**') for o in res.values())+' |')
out+=['','いちばん薄い道の地点：'+'　'.join(f"{r} {o.get('worst')}" for r,o in res.items()),'','部品の少ない拠点：'+'　'.join(f"{r} {'・'.join(o.get('thin',[]))}" for r,o in res.items())]
os.makedirs('build',exist_ok=True); open('build/walk_density.md','w').write('\n'.join(out)); print('\n'.join(out))
if '--log' in A:
    p='design/density_log.json'; h=json.load(open(p)) if os.path.exists(p) else []; h.append(dict(at=time.strftime('%Y-%m-%dT%H:%M'),box=BOX,**{r:{k:v for k,v in o.items() if k in GATE} for r,o in res.items()})); json.dump(h,open(p,'w'),ensure_ascii=False,indent=0)
