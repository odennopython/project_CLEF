import json
import random,json,sys
from sim import *; from extra import *; import natives; from content import C; from kit import MOD
rnd=random.Random(20261222)
PC=[]; OCC=[]; LOG=[]
def corners(x,z,a,w,l): return np.array(quad(x,z,a,w,l))
def sat(p,q):
    for P in(p,q):
        for i in range(2):
            d=P[i+1]-P[i]; n=np.array([d[1],-d[0]]); n=n/np.hypot(*n); u=p@n; v=q@n
            if u.max()<=v.min() or v.max()<=u.min(): return False
    return True
GR={}
def _cells(c): 
    a=c.min(0)//16; b=c.max(0)//16; return [(int(i),int(j)) for i in range(int(a[0]),int(b[0])+1) for j in range(int(a[1]),int(b[1])+1)]
def hit(c,skip=()):
    seen=set(); lo=c.min(0); hi=c.max(0)
    for k in _cells(c):
        for n in GR.get(k,()):
            if n in seen: continue
            seen.add(n); t,q,l2,h2=OCC[n]
            if t in skip or l2[0]>=hi[0] or h2[0]<=lo[0] or l2[1]>=hi[1] or h2[1]<=lo[1]: continue
            if sat(c,q): return t
    return None
def occ(t,c):
    OCC.append((t,c,c.min(0),c.max(0)))
    for k in _cells(c): GR.setdefault(k,[]).append(len(OCC)-1)
EK={(e['a'],e['b']):e for e in E}
# 予約：街路・部屋・昇降・溝
for e in E:
    s=0
    for i in range(len(e['P'])-1):
        a,b=e['P'][i],e['P'][i+1]; m=(a+b)/2; d=b-a; an=math.atan2(d[0],d[1]); occ('st:%s-%s'%(e['a'],e['b']),corners(m[0],m[1],an,e['w']/2+(.1 if not e.get('road') else 0),np.hypot(*d)/2+1))
    for r in ravine(e): occ('ravine',corners(r['x'],r['z'],r['a'],r['rect'][0],r['rect'][1]+1))
for r in ROOM.values(): occ('rm:'+r['id'],corners(r['x'],r['z'],r['a'],r['hw'],r['hl']))
for L in LIFTS: occ('lift',corners(L[4],L[5],L[6],L[7]+.6,L[8]+.6))
for i,w,P in PATHS:
    P=np.array(P,float)
    for a,b in zip(P[:-1],P[1:]): d=b-a; m=(a+b)/2; occ('path',corners(m[0],m[1],math.atan2(*d),w/2+2.2,np.hypot(*d)/2))
HP=[]
from roads import network
ko=np.zeros((len(zs[::4]),len(xs[::4])),bool)
for r in ROOM.values(): ko|=rect(r,x[::4,::4],z[::4,::4],4)
NT0=T()
for q in sorted(scarps(T()),key=lambda q:q.get('up',0)): app(NT0,q)
W_=json.load(open(R+'build/roads.json'))['roads']
RL=[[(a,b) for a,b,_ in W_[k]] for k in('r1','r4','r5')]
AUTO,FAIL=network(NT0,OUT,[p for _,_,p in PATHS+STREETS]+RL,ko)
print('自動の道',len(AUTO),'つながらない',FAIL,'長さ',round(sum(np.hypot(*np.diff(p,axis=0).T).sum() for _,p in AUTO)))
PATHS+=[('oto_a%02d'%i,2.4,p.tolist()) for i,(k,p) in enumerate(AUTO)]
# 実際に彫られる線（横揺れ込み）。端は先にある道の実際の線へ吸わせる
QF={}; ACT={}
R4=np.array(json.load(open(R+'build/roads.json'))['roads']['r4'],float)[:,:2]
_au=[q for q in PATHS if q[0].startswith('oto_a')]; _ba=[q for q in PATHS if not q[0].startswith('oto_a')]
PO=_ba+STREETS+_au
def finalize2():
    pts=[np.array(p) for p in RL]
    for i,w,P in PO:
        P=[list(map(float,q)) for q in P]
        for (ex,ez),T_ in (((-224,996),(-193,1048)),((-1000,324),(-1044,254))):  # 隣の地方の拠点まで届かせる
            if math.hypot(P[0][0]-ex,P[0][1]-ez)<9: P.insert(0,list(map(float,T_)))
            elif math.hypot(P[-1][0]-ex,P[-1][1]-ez)<9: P.append(list(map(float,T_)))
        if i.startswith('oto_a'):
            if math.hypot(P[-1][0]+1044,P[-1][1]-254)<3: q_=R4[np.hypot(R4[:,0]+1044,R4[:,1]-254).argmin()]; P.append([float(q_[0]),float(q_[1])])
            for e_ in(0,-1):  # 拠点のそばで終わる端は、拠点の真ん中まで
                o_=min(OUT,key=lambda o_:math.hypot(P[e_][0]-o_['x'],P[e_][1]-o_['z']))
                if 2<math.hypot(P[e_][0]-o_['x'],P[e_][1]-o_['z'])<22: P[e_]=[float(o_['x']),float(o_['z'])]
        if i.startswith('oto_a') or i in('oto_p3','oto_p4'):
            A=np.vstack(pts)
            for e_ in(0,-1):
                d=np.hypot(A[:,0]-P[e_][0],A[:,1]-P[e_][1]); k=int(d.argmin())
                if .8<d[k]<(14 if i.startswith('oto_a') else 9) and not any(math.hypot(P[e_][0]-o_['x'],P[e_][1]-o_['z'])<2 for o_ in OUT): P[e_]=[float(A[k,0]),float(A[k,1])]
        if i.startswith('oto_a'):  # 端の折り返しと鋭い角を消す
            while len(P)>2 and math.dist(P[0],P[1])<15: P.pop(1)
            while len(P)>2 and math.dist(P[-1],P[-2])<15: P.pop(-2)
            j=1
            while j<len(P)-1:
                u=np.subtract(P[j],P[j-1]); v=np.subtract(P[j+1],P[j])
                if np.dot(u,v)<-.2*np.hypot(*u)*np.hypot(*v): P.pop(j); j=max(1,j-1)
                else: j+=1
        Q,_=unwob(P); Q=np.round(Q,1); QF[i]=Q; ACT[i]=wob(Q); pts.append(ACT[i])
finalize2()
for i,w,P in PATHS[-len(AUTO):]:
    P=ACT[i]
    for a,b in zip(P[:-1],P[1:]): d=b-a; m=(a+b)/2; occ('path',corners(m[0],m[1],math.atan2(*d),w/2+1.6,np.hypot(*d)/2))
def add(m,x,z,a=0,s=1,room=None,D=None,**k):
    p=dict(m=m,x=float(x),z=float(z),a=(a+PI)%(2*PI)-PI,s=s,D=D,room=room,**k); PC.append(p); return p
# 城門
def gatewall(x,z,a,y,D,off,m='citygate'):
    add(m,x,z,a,D=D,Y=y,room='gate'); sz=MOD[m][0]; occ('gate',corners(x,z,a,sz[0]/2,sz[2]/2))
    for o_,da,dy in off: 
        X=x+o_*math.cos(a); Z=z-o_*math.sin(a); add('citywall',X,Z,a+da,D=D,room='gate',Y=None if dy is None else y+dy); occ('gate',corners(X,Z,a+da,6,2))
gatewall(-60,668,0,30,'shio',[(-14.3,0,0),(-26.3,.02,0),(-38.2,.12,1.5),(14.3,0,0),(26.2,-.05,0)])
gatewall(-622,110,-PI/2,33.2,'some',[(-14.3,0,0),(-26.3,0,0),(14.3,0,0),(26.3,0,0),(38.2,-.1,2)])
gatewall(663,150,PI/2,6.5,'tsuchi',[(14.3,0,-1),(26.2,.06,-1.5),(-14.3,0,-1)])
for x,z,D,s,y in((-104,672,'shio',.9,30.5),(-14,674,'shio',.8,30.3),(-622,154,'some',.85,33.5),(663,112,'tsuchi',.8,None)):
    if not hit(corners(x,z,0,4*s,4*s),('gate',)): add('butt_tower',x,z,.2,s,D=D,Y=y); occ('p',corners(x,z,.2,5*s,5*s))
# 階段・橋
for e in E:
    D=ROOM[e['a']]['D']
    for f in e['fl']: X,Z,a=pos(e,f+4.5); add('stairs',X,Z,a,D=D,Y=yy(e,f),room='st')
    b=bridge(e)
    if b: X,Z,a=pos(e,b); add('bridge',X,Z,a,D=D,Y=yy(e,b),room='st')
# 近道の扉と水門
GO=[]; MECH=[]
def free_s(e,s,m=3.6):
    s=max(e['s0']+3,min(e['s1']-3,s))
    for d in np.arange(0,40,.5):
        for q in(s+d,s-d):
            if e['s0']+2.5<q<e['s1']-2.5 and all(not(f-m<q<f+9+m) for f in e['fl']) and all(abs(q-c)>2.5 for c in e['cum'][1:-1]): return q
    return s
NT=T()
for q in sorted(scarps(T()),key=lambda q:q.get('up',0)): app(NT,q)
def deep(e): # 両脇がいちばん深く切れている所
    best=(-9,0)
    for s in np.arange(e['s0']+3,e['s1']-3,1.):
        if any(f-3<s<f+12 for f in e['fl']) or any(abs(s-c)<4 for c in e['cum'][1:-1]): continue
        X,Z,a=pos(e,s); y=yy(e,s); d=min(max(float(NT.at(X+k*q*math.cos(a),Z-k*q*math.sin(a))[0])-y for q in(6,8)) if (lambda v:v)(1) else 0 for k in(-1,1))
        d2=min(abs(float(NT.at(X+k*7*math.cos(a),Z-k*7*math.sin(a))[0])-y) for k in(-1,1)); best=max(best,(min(d2,9)+.02*max(0,d),s))
    print('扉の深さ',e['a'],e['b'],round(best[0],1)); return best[1]
def door(e,s):
    s=deep(e); X,Z,a=pos(e,s); y=yy(e,s); add('gate',X,Z,a,D=ROOM[e['a']]['D'],Y=y-.1,room='door'); occ('door',corners(X,Z,a,7,2.4)); return X,Z,a,y
for i,k,s,op,n in GATES: X,Z,a,y=door(EK[k],s); GO.append(dict(id=i,name=n,x=X,z=Z,a=(a if i=='oto_g_koku' else a+PI),w=3.3,y=y,open=op,D=ROOM[k[0]]['D'],link=list(k)))
for i,k,s,ti,n in SLUICE: X,Z,a,y=door(EK[k],s); MECH.append(dict(id=i,type='sluice',name=n,x=X,z=Z,a=a,w=1.7,l=.25,y_low=y+(4.4 if ti=='low' else 0),y_high=y+(4.4 if ti=='high' else 0),h=4.4,D=ROOM[k[0]]['D'],link=list(k),open_tide=ti))
for L in LIFTS: MECH.append(dict(id=L[0],type='lift',name=L[1],x=L[4],z=L[5],a=L[6],w=L[7],l=L[8],y_low=L[9],y_high=L[10],toll=L[0]!='oto_m_raft',D=ROOM[L[2]]['D'],link=[L[2],L[3]]))
for i,r,op,n in LGATES: # 籠の口：着き口側の縁に置く
    L=[l for l in LIFTS if r in(l[2],l[3])][0]; R_=ROOM[r]; ax=np.array([math.sin(L[6]),math.cos(L[6])]); d=np.array([L[4]-R_['x'],L[5]-R_['z']]); sg=1 if d@ax>0 else -1; q=np.array([L[4],L[5]])-ax*sg*(L[8]+.6+1.4); a=math.atan2(*(ax*sg)); y=R_['y']
    D=R_['D']; add('gate',q[0],q[1],a,D=D,Y=y-.1,room='door'); occ('door',corners(q[0],q[1],a,7,2.0)); GO.append(dict(id=i,name=n,x=q[0],z=q[1],a=a,w=3.3,y=y,open=op,D=D,link=[L[2],L[3]]))
for z_ in(82-4.3,82+4.3):
    for x_ in(117.6,122.9): add('wall',x_,z_,0,D='toki',Y=100.9,room='door'); occ('door',corners(x_,z_,0,3.05,.65))
# 手置きの部品
def parse(t):
    out=[]
    for q in filter(None,(x.strip() for x in t.split(';'))):
        w=q.split(); k={}; v=[]
        for c in w[1:]:
            if '=' in c: a,b=c.split('='); k[a]=float(b)
            else: v.append(float(c))
        out.append((w[0],v+[0]*(3-len(v)),k))
    return out
def loc(r,x,z): c,s=math.cos(r['a']),math.sin(r['a']); return r['x']+x*c+z*s,r['z']-x*s+z*c
BIG={'sunken_hall','gantry','tower','butt_tower','chimney','arch','archb'}
def foot(m,s):
    if m=='sunken_hall': return 8.5,12.6
    if m in('gantry','arch','archb'): return .1,.1
    if MOD[m][1]:
        w=max(abs(c['x'])+c.get('r',c.get('w',0)) for c in MOD[m][1]); l=max(abs(c['z'])+c.get('r',c.get('l',0)) for c in MOD[m][1]); return w*s,l*s
    return .5*s,.5*s
for i,r in ROOM.items():
    if i not in C or 'pr' not in C[i]: continue
    for m,(x,z,a),k in parse(C[i]['pr']):
        s=k.get('s',1); A=a+r['a']; w,l=foot(m,s); ok=None; best=None
        for dr in(0,1,2,3,4.5,6):
            for th in range(12 if dr else 1):
                xx,zz=x+dr*math.cos(th*PI/6),z+dr*math.sin(th*PI/6)
                if dr and (abs(xx)>r['hw']-.4 or abs(zz)>r['hl']-.4): continue
                X,Z=loc(r,xx,zz); c=corners(X,Z,A,w,l); h=hit(c,('rm:'+i,'rm:q8') if m not in BIG else tuple(t for t,*_ in OCC if t.startswith(('st:','rm:','h')))); h2=[p for p in PC if p.get('room')==i and p.get('c') is not None and (p['m']!='sunken_hall') and sat(p['c'],c)]
                if h or h2:
                    if h and h.startswith('st:') and not h2 and best is None and abs(xx)<r['hw'] and abs(zz)<r['hl'] and not hit(c,tuple(t for t,*_ in OCC if t.startswith(('st:','rm:')))): best=(X,Z,c)
                    continue
                ok=(X,Z,c); break
            if ok: break
        if not ok and best and m in('fountain','roof_ruin','campfire','well','coffin','pew','bones','net_rack','crates','statue','lantern_post','crucible'): ok=best
        if not ok: LOG.append((i,m,'場所なし')); continue
        X,Z,c=ok
        p=add(m,X,Z,A,s,room=i,D=r['D'],c=c); p['Y']=r['y']+k.get('y',0)
        if 'rz' in k: p['rz']=k['rz']
# ボスの庭の囲い
def ring(i,L):
    r=ROOM[i]
    for m,x,z,a in L:
        X,Z=loc(r,x,z); c=corners(X,Z,a+r['a'],3.05,.65)
        if hit(c,('rm:'+i,)): LOG.append((i,m,'囲い')); continue
        add(m,X,Z,a+r['a'],room=i,D=r['D'],Y=r['y'],c=c)
H=PI/2
ring('k4',[('wall',-15,-16.6,0),('wall',-9,-16.6,0),('wall',-1.5,-17,0),('wallb',-17.6,-12,H),('wall',-17.8,9,H),('wall',-17.8,15,H),('wallb',17.8,-12,-H),('wall',17.8,10,-H),('wall',17.8,15.5,-H),('wall',-15,17,PI),('wallb',-9,17,PI),('wallb',9,17,PI),('wall',15,17,PI)])
ring('q9',[('wall',x,22.5,PI) for x in(-20,-14,14,20)]+[('wallb',s*28,z,-s*H) for s in(-1,1) for z in(-14,-1.5,11)]+[('wall',s*28,z,-s*H) for s in(-1,1) for z in(-7.6,17)]); r=ROOM['q9']; add('gate',-60,87.6,0,room='q9',D='naien',Y=158.6)
add('belfry',-60,20,0,D='naien',room='q9',Y=158.4); occ('p',corners(-60,20,0,17,17))
# 町家：街路の両側・広場の辺
PAL=dict(shio=['cityhouse_a','cityhouse_c','cityhouse_a','house','cityhouse_b'],some=['cityhouse_a','cityhouse_c','cityhouse_b'],tsuchi=['cityhouse_b','cityhouse_c','house','cityhouse_a'],kuyo=['cityhouse_c','house','cityhouse_a','wall'],ichi=['cityhouse_a','cityhouse_b','cityhouse_c','house'],toki=['cityhouse_b','cityhouse_a','cityhouse_c','house'],naien=['wall','house','cityhouse_c'])
DIM={'cityhouse_a':(10.2,9.4),'cityhouse_b':(13.6,10.2),'cityhouse_c':(10.2,9.4),'house':(8.2,6.8),'wall':(6.6,1.6)}
def near_y(c,y,skip):
    """高さの違う街路・部屋に近すぎないか"""
    m=c.mean(0)
    for e in E:
        if e.get('road'): continue
        ss=np.arange(e['s0'],e['s1'],3)
        for s in ss:
            X,Z,_=pos(e,s)
            if abs(yy(e,s)-y)>1.2 and np.hypot(X-m[0],Z-m[1])<e['w']/2+9.2: return True
    for r in ROOM.values():
        if abs(r['y']-y)>1.2 and rect(r,m[0],m[1],8): return True
    return False
def house(X,Z,a,y,D,last,cand=None):
    L=PAL[D][:]; rnd.shuffle(L); L=[m for m in L if m!=last[-1:] and (not last or m!=last[-1])]
    for m in (cand or L):
        w,d=DIM[m]; s=round(rnd.uniform(.93,1.09),2)*(1.12 if m=='house' else 1); aa=a+rnd.uniform(-.05,.05); sb=rnd.uniform(.3,1.4); x=X-math.sin(aa)*(d*s/2+sb); z=Z-math.cos(aa)*(d*s/2+sb); c=corners(x,z,aa,w*s/2+.25,d*s/2)
        if hit(c) or abs(float(BASE.at(x,z)[0])-y)>15 or near_y(c,y,None): continue
        p=add(m,x,z,aa,s,D=D,room='house',c=c); p['Y']=y-.05; occ('h',c); HP.append(dict(x=x,z=z,a=aa,rect=[w*s/2+.6,d*s/2+.4],y=y,e=1.6)); return m
    return None
HMAX=150
for i,r in ROOM.items():
    if i not in C or 'fr' not in C[i]: continue
    last=[]
    for sd in C[i]['fr']:
        n,half,al={'n':((0,-1),r['hl'],r['hw']),'s':((0,1),r['hl'],r['hw']),'e':((1,0),r['hw'],r['hl']),'w':((-1,0),r['hw'],r['hl'])}[sd]; u=-al+3.5+rnd.uniform(0,3)
        while u<al+1:
            lx,lz=(u,n[1]*half) if n[0]==0 else (n[0]*half,u); X,Z=loc(r,lx,lz); a=r['a']+math.atan2(-n[0],-n[1]); m=house(X,Z,a,r['y'],r['D'],last)
            if m: last.append(m); u+=DIM[m][0]/2+rnd.choice([6,7,9,13])
            else: u+=3
for e in E:
    D=ROOM[e['a']]['D']
    for sd in e['side']:
        flip=e['lo']!=e['a']; sg=(1 if sd=='R' else -1)*(-1 if flip else 1); s=e['s0']+rnd.uniform(4,8); last=[]
        while s<e['s1']-3:
            if any(f-2<s<f+11 for f in e['fl']) or (bridge(e) and abs(s-bridge(e))<16): s+=3; continue
            X,Z,a=pos(e,s); nx,nz=-math.cos(a)*sg,math.sin(a)*sg # 進行方向の右
            o_=e['w']/2+.5; m=house(X+nx*o_,Z+nz*o_,math.atan2(-nx,-nz),yy(e,s),D,last)
            if m: last.append(m); s+=DIM[m][0]/2+rnd.choice([5.4,5.8,6.4,7,9,12])
            else: s+=3.5
# ---- 地面
t=T(); PJ=[]
for i,w,P in PO: Q=QF[i]; PJ.append(dict(id=i,w=w,slope=.22,p=Q.tolist())); t.carve(Q,w,.22)
G=[]
def g(q,D): 
    q=dict(q); G.append((D,q)); app(t,q)
sc=scarps(T())
def cut(q): # 崖の刃は道の上では切らない
    for i,w,P in PATHS[:10]:
        P=np.array(P,float)
        for a,b in zip(P[:-1],P[1:]):
            d=b-a
            if sat(corners(q['x'],q['z'],q['a'],*q['rect']),corners(*(a+b)/2,math.atan2(*d),w,np.hypot(*d)/2)): return True
    return False
nc=0
for q in sorted(sc,key=lambda q:q.get('up',0)):
    if cut(q): nc+=1; continue
    g(q,'scarp')
for q in CUTS: g(dict(x=q[0],z=q[1],a=q[2],rect=[q[3],q[4]],y=q[5],e=2),'scarp')
print('崖',len(sc),'道に譲った',nc)
for q in HP: g(q,'house')
DO=['naien','toki','ichi','kuyo','some','tsuchi','shio']
for D_ in DO:
    for e in E:
        if ROOM[e['a']]['D']==D_:
            for q in pads_edge(e): g(q,D_)
    for r in sorted(ROOM.values(),key=lambda r:-r['y']):
        if r['D']==D_: g(room_pad(r),D_)
for rid,x,z,w,l,dy,hy in sorted(POOL,key=lambda q:DO.index(ROOM[q[0]]['D'])):
    r=ROOM[rid]; X,Z=loc(r,x,z); top=r['y']+(.6 if rid=='c3' else 0); yh=r['y']+hy
    if dy<0: g(dict(x=X,z=Z,a=r['a'],rect=[w,l],y=r['y']+dy,e=3.8 if dy<-1.35 else 2),r['D'])
    MECH.append(dict(id='oto_m_w_'+rid,type='floodroom',name=r['name']+'の水',x=X,z=Z,a=r['a'],w=w+(1.2 if dy<0 else 0),l=l+(1.2 if dy<0 else 0),y_low=r['y']+min(dy,0)-1.2,y_high=yh,D=r['D'],room=rid))
# ---- 縁の低い壁
n=0; last=None
for r in ROOM.values():
    if r['id'] in('e1','e3','s4','q9','k4','e1h','kr','q8') or r['id'] not in C: continue
    for (nx,nz),half,al in(((0,-1),r['hl'],r['hw']),((0,1),r['hl'],r['hw']),((1,0),r['hw'],r['hl']),((-1,0),r['hw'],r['hl'])):
        u=-al+3.4
        while u<al-1.5:
            lx,lz=(u,nz*(half-1)) if nx==0 else (nx*(half-1),u); X,Z=loc(r,lx,lz); X2,Z2=loc(r,lx+nx*5,lz+nz*5); a=r['a']+math.atan2(nx,nz)
            if t.at(X2,Z2)[0]<r['y']-4 and rnd.random()<.7:
                m=rnd.choice([x for x in(('wallb','stub','wall') if r['D'] in('toki','naien','kuyo') else ('wallb','stub','wallb')) if x!=last or x=='wallb']); w,l=(3.05,.65) if 'wall' in m else foot(m,1); c=corners(X,Z,a,w,l); h=hit(c,('rm:'+r['id'],))
                if not h and not [p for p in PC if p.get('room')==r['id'] and p.get('c') is not None and sat(p['c'],c)]: add(m,X,Z,a,room=r['id'],D=r['D'],Y=r['y']-(.1 if m!='stub' else 0),c=c); n+=1; last=m
            u+=6.6
print('縁',n,'落とした部品',LOG)
# ---- 街路の置き物：地区ごとの文法。人が暮らし、待ち、片づけずに去った順に並ぶ
SD=dict(naien=(8.4,1,['pier','pier','statue','pier','pier','torch']),toki=(7.6,0,['lantern_post','stub','pew','lantern_post','banner','crates','torch','stub']),ichi=(6.2,0,['crates','banner','cart','crates','lantern_post','barricade','crates','bones','well']),kuyo=(7.2,0,['lantern_post','grave','grave','banner','coffin','pew','torch','grave','statue']),
 some=(7.,0,['net_rack','banner','crates','torch','net_rack','cart','crucible','banner']),tsuchi=(6.4,0,['chain_post','crates','torch','barricade','cart','chain_post','crates','lantern_post','pew']),shio=(6.6,0,['crates','lantern_post','crates','well','cart','crates','pew','barricade','torch']))
nd=0
for e in E:
    if e.get('road'): continue
    D=ROOM[e['a']]['D']; st_,pair,L_=SD[D]; s=e['s0']+2.5; k=rnd.randrange(len(L_)); side=rnd.choice([1,-1]); bs=bridge(e)
    while s<e['s1']-1.5:
        if any(f-1<s<f+10 for f in e['fl']) or (bs and abs(s-bs)<11.5): s+=1.5; continue
        for sg in ((1,-1) if pair else (side,)):
            m=L_[k%len(L_)]; X,Z,a=pos(e,s); sc=.62 if m=='pier' else .8 if m in('statue','net_rack','crucible') else 1; w,l=foot(m,sc); off=e['w']/2+.35+(l if m in('pew','banner','statue') else min(w,l) if m in('cart','coffin') else max(w,l)); x_,z_=X+math.cos(a)*sg*off,Z-math.sin(a)*sg*off
            A=a-sg*PI/2 if m in('pew','statue','banner','grave','well') else a+(0 if m in('cart','coffin','net_rack') else rnd.uniform(-.4,.4)) if m!='net_rack' else a+PI/2; c=corners(x_,z_,A,w,l); y=yy(e,s)
            if hit(c) or t.at(x_,z_)[0]<y-.9 or t.at(x_,z_)[0]>y+.9: continue
            p=add(m,x_,z_,A,sc,room='dress',D=D,c=c); p['Y']=float(t.at(x_,z_)[0])-.04; occ('d',c); nd+=1
        k+=1; side=-side if rnd.random()<.75 else side; s+=st_*rnd.uniform(.8,1.25)
print('街路の置き物',nd)
# ---- 外の拠点
for o_ in OUT:
    o_['g']=[]
    for x,z,r_,y in o_['pad']:
        if y is None:
            q=np.hypot(xs[None]-(o_['x']+x),zs[:,None]-(o_['z']+z))<=r_; y=float(np.median(t.h[q]))
        y=round(y,2); o_['g'].append(dict(x=x,z=z,r=r_,y=y,e=max(8,r_*.6))); t.pad(o_['x']+x,o_['z']+z,r_,y,max(8,r_*.6))
if __name__=='__main__':
    from collections import Counter
    print(len(PC),Counter(p['m'] for p in PC).most_common()); print('外',sum(len(parse(o_['pr'])) for o_ in OUT)); print('整地',len(G)); np.save('t2.npy',t.h); np.save('t2p.npy',t.path)
    def ovr(D,P,sc):
        for i,w,Q in PATHS+STREETS: D.line([P(*q) for q in Q],fill=(230,190,120),width=2)
        for e in E: D.line([P(*q) for q in e['P']],fill=(120,120,130),width=1)
        for L in LIFTS: D.polygon([P(*q) for q in quad(L[4],L[5],L[6],L[7],L[8])],fill=(80,255,255))
        CC=dict(stairs=(255,255,120),bridge=(255,200,0),citygate=(255,120,60),citywall=(255,150,90),gate=(255,60,200),belfry=(255,230,150))
        for p in PC:
            s=p['s']; w,l=foot(p['m'],s) if p['m'] not in DIM else [v/2*s for v in DIM[p['m']]]; w,l=max(w,.7),max(l,.7); D.polygon([P(*q) for q in quad(p['x'],p['z'],p['a'],w,l)],fill=CC.get(p['m'],(235,225,205) if p['room']=='house' else (150,220,160)),outline=(20,20,20))
        for q in GO: X,Z=P(q['x'],q['z']); D.ellipse([X-5,Z-5,X+5,Z+5],outline=(255,0,200),width=2)
        for r in ROOM.values(): D.polygon([P(*q) for q in quad(r['x'],r['z'],r['a'],r['hw'],r['hl'])],outline=COL[r['D']],width=2); D.text(P(r['x']-6,r['z']-5),r['id'],fill=(255,255,0))
        for o_ in OUT: X,Z=P(o_['x'],o_['z']); D.ellipse([X-o_['r']*sc/2,Z-o_['r']*sc/2,X+o_['r']*sc/2,Z+o_['r']*sc/2],outline=(255,255,255),width=2); D.text((X-30,Z-6),o_['name'][:0]+o_['id'][6:],fill=(255,255,255))
    dem(t,'plan_all.png',(-780,800,-600,820),1.25,ovr); dem(t,'plan_s.png',(-400,260,380,740),2.6,ovr); dem(t,'plan_w.png',(-680,-240,-20,460),2.8,ovr); dem(t,'plan_c.png',(-340,260,-130,400),2.8,ovr); dem(t,'plan_e.png',(180,780,-20,280),2.6,ovr)
