"""oto.json だけを読む独立の検査。地面は build_world と同じ式で作り直す（--built なら build/world.npz を使う）"""
import json,sys,time,math
import numpy as np
from collections import Counter,defaultdict
from terr import *; from nav import *; from kit import MOD
t0=time.time(); J=json.load(open(R+'design/regions/oto.json')); t=T(); ER=[]; W=[]
if '--built' in sys.argv: t.h=np.load(R+"build/world.npz")["h"][__import__("terr").W].copy()
else:
    for p in J['paths']: t.carve(p['p'],p['w'],p['slope'])
    for s in J['sites']:
        for q in s.get('ground',[]): t.pad(s['x']+q['x'],s['z']+q['z'],q['r'],q['y'],q['e'],q.get('rect'),q.get('a',0.))
hh=lambda X,Z:float(t.at(X,Z)[0])
P=[];ROOM={};G={};M={};F=[];BL={};IT=[]
for s in J['sites']:
    b=hh(s['x'],s['z']); s['base']=b
    for q in s['build']: assert q['m'] in MOD,q['m']; P.append(dict(m=q['m'],x=s['x']+q['x'],z=s['z']+q['z'],a=q.get('a',0),s=q.get('s',1),Y=b+q['y'] if 'y' in q else hh(s['x']+q['x'],s['z']+q['z'])-q.get('sink',0),site=s['id']))
    for r in s.get('spaces',[]): ROOM[r['id']]=dict(r,x=s['x']+r['x'],z=s['z']+r['z'],y=b+r['y'],site=s['id'])
    for g in s.get('gates',[]): G[g['id']]=dict(g,x=s['x']+g['x'],z=s['z']+g['z'],y=b+g['y'])
    for m in s.get('mech',[]): M[m['id']]=dict(m,x=s['x']+m['x'],z=s['z']+m['z'],y_low=b+m['y_low'],y_high=b+m['y_high'],site=s['id'])
    for f in s['foes']: F.append(dict(f,x=s['x']+f['x'],z=s['z']+f['z'],site=s['id']))
    for i in s['items']: IT.append(dict(i,site=s['id'],X=s['x']+i['x'],Z=s['z']+i['z']))
    if 'bell' in s: BL[s['bell']['id'][6:]]=(s['x']+s['bell']['x'],s['z']+s['bell']['z'])
L=J['links']; print('拠点',len(J['sites']),'部屋',len(ROOM),'つながり',len(L),'輪',len(L)-len(ROOM)+1,'部品',len(P),'城内',sum(1 for p in P if '_x_' not in p['site']),'外',sum(1 for p in P if '_x_' in p['site']),'敵',len(F),'鐘',len(BL),'扉',len(G),'仕掛け',dict(Counter(m['type'] for m in M.values())))
print('部品',Counter(p['m'] for p in P).most_common())
# --- 物理の歩行
gx,gz=np.meshgrid(np.arange(BX[0],BX[1]+1),np.arange(BX[2],BX[3]+1))
def water(ti):
    w=np.full(gx.shape,-.55 if ti=='low' else 2.75)
    for m in M.values():
        if m['type']!='floodroom': continue
        dx=gx-m['x'];dz=gz-m['z'];c,s=math.cos(m['a']),math.sin(m['a']); k=(abs(dx*c-dz*s)<=m['w'])&(abs(dx*s+dz*c)<=m['l']); w[k]=np.maximum(w[k],m['y_'+ti])
    return w
WT={ti:water(ti) for ti in('low','high')}
def build(ti,closed,shut=True):
    bl=[(g['x'],g['z'],g['a'],g['w']/2+.2,.6,g['y']) for k,g in G.items() if k in closed]
    if shut: bl+=[(m['x'],m['z'],m['a'],m['w']+.2,.6,min(m['y_low'],m['y_high'])) for m in M.values() if m['type']=='sluice' and 'open_tide' in m and m['open_tide']!=ti]
    ex=[(m['x'],m['z'],m['a'],m['w'],m['l'],m['y_'+ti],m['y_'+ti]) for m in M.values() if m['type']=='lift']
    n=Nav(t,[p for p in P if -770<p['x']<810 and -610<p['z']<810],ex,bl); return n,n.graph(WT[ti])
KEEP={}
for ti in('low','high'):
    n,g=build(ti,set(G)); KEEP[ti]=(n,g)
# --- 部屋×潮：扉は内側から、錠は鍵、昇降は潮
adj=defaultdict(list); ERoom=[]
def usable(l,ti,op): return l.get('tide',ti)==ti and (l.get('gate') is None or l['gate'] in op)
def solve(start,cut=None,log=None):
    S={start}; op=set(); keys=set(); order=[]
    while True:
        n0=(len(S),len(op),len(keys))
        for r,ti in list(S):
            if r in BL: S.add((r,'high' if ti=='low' else 'low'))
            for i in IT:
                if i.get('room')==r and i.get('tide',ti)==ti and i['kind']=='key': keys.add(i['id'])
        for gid,g in G.items():
            if gid in op: continue
            o=g['open']; ins=any((g['inside'],ti) in S for ti in('low','high'))
            if (o=='inside' and ins) or (o.startswith('key:') and o[4:] in keys and ins) or (o.startswith('boss:') and ins): op.add(gid); order.append(gid)
        for l in L:
            if l is cut: continue
            for ti in('low','high'):
                if l['kind']=='lift': 
                    if l.get('gate') and l['gate'] not in op: continue
                    if (l['a'],'low') in S: S.add((l['b'],'high'))
                    if (l['b'],'high') in S: S.add((l['a'],'low'))
                elif usable(l,ti,op):
                    if (l['a'],ti) in S or (l['b'],ti) in S: S|={(l['a'],ti),(l['b'],ti)}
        if (len(S),len(op),len(keys))==n0: break
    return S,op,order
for st in(('s0','low'),('s0','high'),('w0','low'),('w0','high'),('e0','low'),('e0','high')):
    S,op,od=solve(st); miss=[r for r in ROOM if (r,'low') not in S and (r,'high') not in S]; print('入口',st,'届く部屋',len({r for r,_ in S}),'/',len(ROOM),'開く扉',len(op),'届かない',miss); 
    if miss or len(op)<len(G): ER.append(('到達',st,miss,sorted(set(G)-op)))
S,op,od=solve(('s0','low')); print('開く順',od)
# 戻れるか：全状態から鐘へ（扉は開いた分だけ=最悪として全部閉、昇降は使える側のみ）
def back(op):
    ok={(b,ti) for b in BL for ti in('low','high')}
    while True:
        n=len(ok)
        for l in L:
            if l['kind']=='lift':
                if l.get('gate') and l['gate'] not in op: continue
                if (l['b'],'high') in ok: ok.add((l['a'],'low'))
                if (l['a'],'low') in ok: ok.add((l['b'],'high'))
            else:
                for ti in('low','high'):
                    if usable(l,ti,op):
                        if (l['a'],ti) in ok or (l['b'],ti) in ok: ok|={(l['a'],ti),(l['b'],ti)}
        if len(ok)==n: return ok
S0,_,_=solve(('s0','low')); stuck=[q for q in S0 if q not in back(set())]; print('扉が全部閉じたまま鐘へ戻れない状態（籠の降り口など）',sorted(stuck))
stuck2=[q for q in S0 if q not in back(op)]; print('扉が開いた後',sorted(stuck2)); ER+= [('詰み',stuck2)] if stuck2 else []
# 1本抜いても2割以上に別の道
rd=0; main=[l for l in L if not l.get('gate')]
bad=[]
for l in L:
    S1,_,_=solve(('s0','low'),l); k=len({r for r,_ in S1})
    if k<.2*len(ROOM): bad.append((l['a'],l['b'],k))
print('1本抜いて2割未満になる辺',bad)
# --- 物理と論理の一致
nodes={}
for ti in('low','high'):
    n,g=KEEP[ti]; nd={i:n.node(r['x'],r['z'],r['y'] if i!='c3' else r['y']+.6) for i,r in ROOM.items()}; nodes[ti]=nd
    none=[i for i,v in nd.items() if v is None]; print(ti,'足場なし（沈む）',none)
    # 論理：昇降なし、扉閉
    def logic(st):
        S={st}
        while True:
            k=len(S)
            for l in L:
                if l['kind']=='lift' or not usable(l,ti,set()): continue
                if l['a'] in S or l['b'] in S: S|={l['a'],l['b']}
            if len(S)==k: return S
    for st in('s0','w0','e0','q8'):
        if nd[st] is None: continue
        v=reach(g,nd[st]); ph={i for i in nd if nd[i] is not None and v[nd[i]]}; lo=logic(st)
        print(ti,st,'物理で行けるが図に無い',sorted(ph-lo),'図にあるが物理で行けない',sorted(lo-ph-set(none)))
        if (lo-ph-set(none)): ER.append(('不通',ti,st,sorted(lo-ph)))
    # 段の漏れ
# 全扉を開けた時の街路
for ti in('low','high'):
    n,g=build(ti,set()); nd=nodes[ti]; bad=[]
    for l in L:
        if l['kind'] in('lift','raft') or l.get('tide',ti)!=ti or nd[l['a']] is None or nd[l['b']] is None: continue
        pass
    v=reach(g,nd['s0']); print(ti,'全扉開：届かない',[i for i in nd if nd[i] is not None and not v[nd[i]]])
    if ti=='low': N0=n
# --- 扉ごと：閉じれば通れず、開けば通れる（周り16mだけで見る）
def local(g,n,x,z,a,y,rad=16):
    c,s_=math.cos(a),math.sin(a); k=np.hypot(gx-x,gz-z).ravel()<rad; k=np.concatenate([k,k]); A=n.node(x-s_*4,z-c*4); B=n.node(x+s_*4,z+c*4)
    if A is None or B is None: return None
    idx=np.where(k)[0]; sub=g[idx][:,idx]; pm={v:i for i,v in enumerate(idx)}; v=reach(sub,pm[A]) if A in pm else None; w=reach(sub,pm[B]); return bool(v[pm[B]]),bool(w[pm[A]])
lp={}
for ti in('low','high'):
    n1,g1=build(ti,set(),False); lp[ti]=(n1,g1)
for gid,q in G.items():
    r=[]
    for ti in('low','high'):
        r.append((local(KEEP[ti][1],KEEP[ti][0],q['x'],q['z'],q['a'],q['y']),local(lp[ti][1],lp[ti][0],q['x'],q['z'],q['a'],q['y'])))
    print('  扉',gid,'閉/開 引',r[0],'満',r[1])
for m in M.values():
    if m['type']=='sluice': print('  水門',m['id'],{ti:local(KEEP[ti][1],KEEP[ti][0],m['x'],m['z'],m['a'],0) for ti in('low','high')})
# --- 近道の効き目：閉じた時の道のり→開けた時
import heapq
def length(l):
    if l['kind'] in('lift','raft'): return 11*4.25
    p=np.array(l['p']); return float(np.hypot(*np.diff(p,axis=0).T).sum())
def sp(src,skip,op):
    D={src:0}; q=[(0,src)]
    while q:
        d,r=heapq.heappop(q)
        if d>D[r]: continue
        for l in L:
            if l is skip or (l.get('gate') and l['gate'] not in op): continue
            for u,v in((l['a'],l['b']),(l['b'],l['a'])):
                if u==r and d+length(l)<D.get(v,1e9): D[v]=d+length(l); heapq.heappush(q,(D[v],v))
    return D
for l in L:
    if l.get('gate'):
        w=sp(l['a'],l,set()).get(l['b'],1e9); print('  近道',G[l['gate']]['name'],l['a'],l['b'],'%.0fm → %.0fm（%.0f%%短縮）'%(w,length(l),100*(1-length(l)/w)))
BR={b:sp(b,None,set()) for b in BL if b in ROOM}
far=sorted(((min(BR[b].get(r,1e9) for b in BR)/4.25,r) for r in ROOM),reverse=True)[:5]; print('鐘から遠い部屋（秒）',[(round(a),r) for a,r in far])
print('鐘どうし（秒・扉閉）',{a:{b:round(BR[a][b]/4.25) for b in BR if b!=a} for a in BR})
# --- 見下ろし
fo=[]
for a,p in ROOM.items():
    for b,q in ROOM.items():
        d=math.hypot(p['x']-q['x'],p['z']-q['z'])
        if 8<p['y']-q['y'] and d<120:
            for th in np.arange(0,6.28,.7):
                X=p['x']+math.sin(th)*p['hw']*.95; Z=p['z']+math.cos(th)*p['hl']*.95; k=np.linspace(.02,.98,40); 
                if not (t.at(X+(q['x']-X)*k,Z+(q['z']-Z)*k)>p['y']+1.6+(q['y']+1-p['y']-1.6)*k).any(): fo.append((a,b)); break
print('8m以上低い部屋を見下ろせる組',len(fo),'見下ろしのある部屋',len({a for a,_ in fo}),sorted({a for a,_ in fo}))
# --- 街路：傾きと幅
bad=[];wid=[]
def surf(X,Z,cur):
    y=hh(X,Z)
    for p in NEAR:
        for x_,z_,a_,w_,l_,y0,y1 in plats(p):
            u=(X-x_)*math.cos(a_)-(Z-z_)*math.sin(a_); v=(X-x_)*math.sin(a_)+(Z-z_)*math.cos(a_)
            if abs(u)<w_ and abs(v)<l_:
                q=y0+(y1-y0)*(v+l_)/(2*l_)
                if q<cur+.9: y=max(y,q)
    return y
def isfree(X,Z,y,r=0.):
    for p in NEAR:
        for Cx,Cz,dm,aa,top,bot in cols(p):
            if y>top-.05 or y+1.7<bot: continue
            dx,dz=X-Cx,Z-Cz
            d=math.hypot(dx,dz)-dm[0] if len(dm)==1 else math.hypot(max(0,abs(dx*math.cos(aa)-dz*math.sin(aa))-dm[0]),max(0,abs(dx*math.sin(aa)+dz*math.cos(aa))-dm[1]))
            if d<=r: return False
    return True
for l in L:
    if l['kind'] not in('street',): continue
    p=np.array(l['p']); seg=np.hypot(*np.diff(p,axis=0).T); cu=np.r_[0,np.cumsum(seg)]; cur=ROOM[l['a']]['y']; mw=99; ms=0
    NEAR=[q for q in P if any(abs(q['x']-a)<30 and abs(q['z']-b)<30 for a,b in p)]+[q for q in P if q['m'] in('stairs','bridge') and np.min(np.hypot(p[:,0]-q['x'],p[:,1]-q['z']))<60]
    ra,rb=ROOM[l['a']],ROOM[l['b']]; inr=lambda r,X,Z:abs((X-r['x'])*math.cos(r['a'])-(Z-r['z'])*math.sin(r['a']))<r['hw'] and abs((X-r['x'])*math.sin(r['a'])+(Z-r['z'])*math.cos(r['a']))<r['hl']
    for s in np.arange(0,cu[-1],.25):
        X,Z=np.interp(s,cu,p[:,0]),np.interp(s,cu,p[:,1]); y=surf(X,Z,cur); st_=abs(y-cur)/.25
        if inr(ra,X,Z) or inr(rb,X,Z): cur=y; continue
        if st_>1.33: bad.append((l['a'],l['b'],round(s,1),round(st_,2)))
        ms=max(ms,st_); cur=y
        if int(s*4)%8==0:
            i=min(len(p)-2,int(np.searchsorted(cu,s,side='right')-1)); d=(p[i+1]-p[i])/seg[i]; nrm=np.array([d[1],-d[0]]); W0=0
            for sg in(1,-1):
                k=0
                while k<4 and isfree(X+nrm[0]*sg*k,Z+nrm[1]*sg*k,y) and abs(hh(X+nrm[0]*sg*k,Z+nrm[1]*sg*k)-y)<1.6+(12 if l.get('bridge') else 4 if l.get('stairs') else 0): k+=.2
                W0+=k
            mw=min(mw,W0)
    wid.append((round(mw,1),l['a'],l['b'],'扉' if l.get('gate') or l.get('mech') else ''))
print('急すぎる所',len(bad),bad[:24]); ER+= [('傾き',bad)] if bad else []
nar=[w for w in sorted(wid) if w[0]<3.6]; print('幅3.6m未満',nar)
if [w for w in nar if not w[3]]: ER.append(('幅',nar))
# --- 敵
from kinds import PT; by=defaultdict(list)
for f in F:
    if f['k'].startswith('boss'): continue
    key=f.get('room') or f['site']
    for ti in([f['tide']] if 'tide' in f else ['low','high']): by[key,ti].append(f)
lim=lambda k:6 if k[0]=='q' else 5
ov=[(k,ti,sum(PT[f['k']] for f in v)) for (k,ti),v in by.items() if sum(PT[f['k']] for f in v)>lim(k)]; print('点の超過',ov); ER+= [('点',ov)] if ov else []
ar=[(k,ti) for (k,ti),v in by.items() if sum(f['k'] in('archer','monk','cagebird','gutterbeast') for f in v)>1]; print('遠間手2体以上',ar)
cl=[]
for i,f in enumerate(F):
    for g_ in F[:i]:
        if f.get('tide',g_.get('tide'))!=g_.get('tide',f.get('tide')): continue
        d=math.hypot(f['x']-g_['x'],f['z']-g_['z']); same=(f.get('room') or f['site'])==(g_.get('room') or g_['site'])
        if (same and d<1.5) or (not same and d<16 and abs(hh(f['x'],f['z'])-hh(g_['x'],g_['z']))<6): cl.append((f.get('room',f['site']),g_.get('room',g_['site']),round(d,1)))
print('群れの間隔16m未満',cl); ER+= [('間隔',cl)] if cl else []
nb=[(f.get('room'),b) for f in F for b,(X,Z) in BL.items() if math.hypot(f['x']-X,f['z']-Z)<15]; print('鐘15m以内の敵',nb); ER+= [('鐘',nb)] if nb else []
wet=[]
for f in F:
    for ti in([f['tide']] if 'tide' in f else ['low','high']):
        w=(WT[ti][int(round(f['z']-BX[2])),int(round(f['x']-BX[0]))] if BX[0]<=f['x']<=BX[1] and BX[2]<=f['z']<=BX[3] else {'low':-.55,'high':2.75}[ti])-hh(f['x'],f['z'])-(.6 if f.get('room')=='c3' and abs(f['x']+62)<8.5 else 0)
        if w>.7: wet.append((f.get('room',f['site']),f['k'],ti,round(float(w),2)))
print('深みに立つ敵',wet); ER+= [('水',wet)] if wet else []
# --- 潮で変わる部屋
lk=defaultdict(set)
for l in L:
    for r in(l['a'],l['b']):
        if 'tide' in l or l['kind'] in('lift','raft'): lk[r].add('道')
for m in M.values():
    if 'room' in m: lk[m['room']].add('水')
for i in IT:
    if 'tide' in i and 'room' in i: lk[i['room']].add('品')
for r in ROOM:
    a=Counter(f['k'] for f in by[r,'low']); b=Counter(f['k'] for f in by[r,'high'])
    if a!=b: lk[r].add('敵')
    lk[r]|=set()
two=[r for r in ROOM if len(lk[r])>=2]; one=[r for r in ROOM if len(lk[r])==1]; print('潮で2つ以上変わる部屋 %d/%d=%.0f%%'%(len(two),len(ROOM),100*len(two)/len(ROOM)),'1つ',one,'0',[r for r in ROOM if not lk[r]])
# --- 鐘楼の見通し
tall=[(X,Z,dm,a,top,bot) for p in P if p['m'] not in('belfry','stairs','bridge') for X,Z,dm,a,top,bot in cols(p) if top-p['Y']>3]
TA=np.array([[X,Z,max(dm),top] for X,Z,dm,a,top,bot in tall])
def sees(X,Z,y):
    for oy in(140,110,80):
        for ox in(-6,0,6):
            tx,tz,ty=-60+ox,20,158.7+oy; n=int(math.hypot(tx-X,tz-Z)/2.5)+2; k=np.linspace(0,1,n)[1:-1]; xx=X+(tx-X)*k; zz=Z+(tz-Z)*k; yy_=y+(ty-y)*k
            if (t.at(xx,zz)>yy_).any(): continue
            near=TA[np.hypot(TA[:,0]-X,TA[:,1]-Z)<70]; d=np.hypot(near[:,0,None]-xx,near[:,1,None]-zz)<near[:,2,None]*.9
            if (d&(yy_<near[:,3,None])).any(): continue
            return True
    return False
vis={r:sees(q['x'],q['z'],q['y']+1.6) for r,q in ROOM.items()}; print('部屋の中心から鐘楼が見える %d/%d'%(sum(vis.values()),len(ROOM)),'見えない',[r for r in vis if not vis[r]])
run=[]
for l in L:
    if l['kind']!='street': continue
    p=np.array(l['p']); seg=np.hypot(*np.diff(p,axis=0).T); cu=np.r_[0,np.cumsum(seg)]; h_=0; mx=0
    for s in np.arange(0,cu[-1],3): X,Z=np.interp(s,cu,p[:,0]),np.interp(s,cu,p[:,1]); h_=0 if sees(X,Z,hh(X,Z)+1.6) else h_+3; mx=max(mx,h_)
    run.append((round(mx/4.25,1),l['a'],l['b']))
print('隠れ続ける秒（街路ごとの最大）',sorted(run,reverse=True)[:6])
# --- 部品の浮き・埋まり
fl=[]
for p in P:
    if p['m'] in('stairs','bridge','roof_ruin','gate','citywall','citygate') : continue
    y=hh(p['x'],p['z'])
    if p['Y']-y>1.2 or y-p['Y']>1.4: fl.append((p['m'],p['site'][4:],round(p['x']),round(p['z']),round(p['Y']-y,1)))
print('浮き・埋まり',len(fl),fl[:20])
print('近道の扉',len([g for g in G.values()]),'  %.1fs'%(time.time()-t0)); print('誤り',len(ER)); [print('  ×',str(e)[:400]) for e in ER]
