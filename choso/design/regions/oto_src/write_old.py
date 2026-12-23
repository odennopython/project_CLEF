from gen import *; from texts import B1,B2; from sites import *; from extra import *
OUTF=R+'design/regions/oto.json'
r2=lambda v:round(float(v),2)
def hh(X,Z): return float(t.at(X,Z)[0])
INS={'oto_g_dry':'w6','oto_g_stairs':'k3','oto_g_koku':'k4','oto_g_queen':'q8','oto_g_lift_s':'c4','oto_g_lift_k':'k6','oto_g_lift_d':'kn','oto_g_lift_t':'qn','oto_g_lift_b':'m5','oto_g_lift_q':'kl'}
LF={'lantern_post':(.42,2.42,0,9),'torch':(0,2.1,0,8),'campfire':(0,.7,0,7)}
def bobj(p,cx,cz,base):
    q=dict(m=p['m'],x=r2(p['x']-cx),z=r2(p['z']-cz),a=round(p['a'],3))
    if p['s']!=1: q['s']=r2(p['s'])
    Y=p.get('Y')
    if p['m'] in('wall','wallb','stub') and Y is not None and p.get('room') not in('door','k4','q9') and Y-hh(p['x'],p['z'])>1.0: Y=None
    if p['m']=='citywall' or Y is None:
        w,l=foot(p['m'],p['s']); Y=min(hh(*c) for c in quad(p['x'],p['z'],p['a'],w,l))-.1; Y=max(Y,-2)
    q['y']=r2(Y-base); p['Y']=Y
    if 'rz' in p: q['rz']=p['rz']
    return q
def lights(ps,cx,cz,base):
    out=[]
    for p in ps:
        if p['m'] in LF: x,y,z_,rr=LF[p['m']]; c,s=math.cos(p['a']),math.sin(p['a']); out.append(dict(x=r2(p['x']+x*c-cx),y=r2(p['Y']-base+y),z=r2(p['z']-x*s-cz),c=[1,.6,.3],r=rr))
    return out
def foes(txt,rx,rz,ra,cx,cz,ps,rid=None):
    out=[]
    for q in filter(None,(x.strip() for x in txt.split(';'))):
        w=q.split(); k,x,z_,a=w[0],float(w[1]),float(w[2]),float(w[3]); tide=w[4] if w[4] in('low','high') else None; role=w[5] if len(w)>5 else ''; ex=w[6:] 
        c,s=math.cos(ra),math.sin(ra); bestp=None
        R0={'giant':1.6,'elite':.9}.get(k,.7)
        for dr in np.arange(0,7,.8):
            for th in range(10 if dr else 1):
                lx,lz=x+dr*math.cos(th*.628),z_+dr*math.sin(th*.628)
                if rid and (abs(lx)>ROOM[rid]['hw']-.8 or abs(lz)>ROOM[rid]['hl']-.8): continue
                X,Z=rx+lx*c+lz*s,rz-lx*s+lz*c
                y0=hh(X,Z)
                if rid=='c3' and abs(lx)<8.5: y0+=.6
                if rid and abs(y0-ROOM[rid]['y'])>.8 and rid not in('w6','q6'): continue
                bad=False
                for p in ps:
                    if abs(p['x']-X)>16 or abs(p['z']-Z)>16: continue
                    for Cx,Cz,dm,aa,top,bot in cols(p):
                        if top<y0+.3 or bot>y0+1.7: continue
                        dx,dz=X-Cx,Z-Cz
                        d=math.hypot(dx,dz)-dm[0] if len(dm)==1 else math.hypot(max(0,abs(dx*math.cos(aa)-dz*math.sin(aa))-dm[0]),max(0,abs(dx*math.sin(aa)+dz*math.cos(aa))-dm[1]))
                        if d<R0: bad=True;break
                    if bad: break
                if not bad and any(math.hypot(X-cx-f['x'],Z-cz-f['z'])<1.8 and (f.get('tide')==tide) for f in out): bad=True
                if not bad: bestp=(X,Z); break
            if bestp: break
        if not bestp: print('!! 敵の置き場なし',rid,q); continue
        f=dict(k=k,x=r2(bestp[0]-cx),z=r2(bestp[1]-cz),a=r2((a+ra+PI)%(2*PI)-PI),role=role)
        if rid: f['room']=rid
        if tide: f['tide']=tide
        for e_ in ex:
            if e_ in('sleep','kneel'): f['pose']=e_
            if e_=='path': f['path']=[[r2(f['x']-7*c),r2(f['z']+7*s)],[r2(f['x']+7*c),r2(f['z']-7*s)]]
        out.append(f)
    return out
from nav import cols
def item(i,cx,cz,rx,rz,ra,y0=None):
    id_,kind,val,x,z_,tide,name,text=i; c,s=math.cos(ra),math.sin(ra); d=dict(id=id_,kind=kind,x=r2(rx+x*c+z_*s-cx),z=r2(rz-x*s+z_*c-cz),name=name)
    if text: d['text']=text
    if kind=='charm': d['stat']={'oto_i_comb':'st','oto_i_gear':'at','oto_i_cloth':'st','oto_i_heart':'at','oto_i_urn':'hp','oto_i_cist':'hp','oto_i_bellless':'at','oto_i_face':'hp','oto_i_lens':'at','oto_i_ash':'hp','oto_i_chain':'at','oto_i_rope':'st','oto_x':'st'}.get(id_,'st')
    if kind=='echo': d['value']=val; d.setdefault('text','残響 %d'%val)
    if tide: d['tide']=tide
    return d
def gq(q,cx,cz):
    o=dict(x=r2(q['x']-cx),z=r2(q['z']-cz),r=round(q.get('r',max(q['rect'])*.95+3 if 'rect' in q else 12),1),y=r2(q['y']),abs=True,e=q.get('e',4))
    if 'rect' in q: o['rect']=[r2(v) for v in q['rect']]; o['a']=round((q['a']+PI)%(2*PI)-PI,3)
    return o
sites=[]
for p in PC:
    if p['room'] in ROOM and p['room'] not in('q9',) and p['m'] not in('sunken_hall','stairs','bridge','gate') and hh(p['x'],p['z'])<ROOM[p['room']]['y']-.35 and p.get('Y') is not None and 'wall' not in p['m']: p['Y']+=hh(p['x'],p['z'])-ROOM[p['room']]['y']
CTR={c['id']:(round(ROOM[c['c']]['x']),round(ROOM[c['c']]['z'])) for c in CS}
def owner(D,X,Z,room=None):
    L=[c for c in CS if c['D']==D]
    if room in ROOM:
        for c in L:
            if room in c['rooms']: return c['id']
    def dist(c): return min(math.hypot(X-ROOM[r]['x'],Z-ROOM[r]['z']) for r in c['rooms'])
    return min(L,key=dist)['id']
OWN={id(p):owner(p['D'],p['x'],p['z'],p['room']) for p in PC if p['room'] not in('k4','q9')}
def ownG(q):
    X,Z=q['x'],q['z']; L=[c for c in CS]; r=INS[q['id']]; near=[c for c in L if r in c['rooms'] or any(x in c['rooms'] for x in q['link'])]; return min(near,key=lambda c:math.hypot(X-CTR[c['id']][0],Z-CTR[c['id']][1])+(0 if c['kind']!='boss' else 0))['id']
first=set()
for c in CS:
    D_=c['D']; cx,cz=CTR[c['id']]; base=hh(cx,cz); rooms=[ROOM[r] for r in c['rooms']]
    ps=[p for p in PC if OWN.get(id(p))==c['id']]
    b=[bobj(p,cx,cz,base) for p in ps]; S_=dict(id=c['id'],name=c['name'],kind=c['kind'],x=cx,z=cz,r=c['r'],level=c['level'],hook=c['hook'],idea=c['idea'],patterns=c['patterns'],avoids=c['avoids'],tide=dict(low=c['low'],high=c['high']),landmark=dict(h=c['lm'][0],**{'from':c['lm'][1]}) if c['lm'] else None)
    for k in('required','clues','after'):
        if k in c: S_[k]=c[k]
    S_['ground']=[]
    if D_ not in first:
        S_['ground']=[gq(q,cx,cz) for DD,q in G if (not first and DD in('scarp','house'))]+[gq(q,cx,cz) for DD,q in G if DD==D_]; first.add(D_)
    S_['build']=b; F=[];I=[]
    for r in rooms:
        F+=foes(C[r['id']]['foes'],r['x'],r['z'],r['a'],cx,cz,PC,r['id'])
        for i in C[r['id']]['items']: I.append(dict(item(i,cx,cz,r['x'],r['z'],r['a']),room=r['id']))
    S_['foes']=F; S_['items']=I
    for k,(x,z_,a,nm) in BELLS.items():
        if k in c['rooms']: X,Z=loc(ROOM[k],x,z_); S_['bell']=dict(id='oto_b_'+k,x=r2(X-cx),z=r2(Z-cz),a=r2(a+ROOM[k]['a']),name=nm,warp=k in('s2','w5','e8'))
    S_['gates']=[dict(id=q['id'],name=q['name'],x=r2(q['x']-cx),z=r2(q['z']-cz),a=round((q['a']+PI)%(2*PI)-PI,3),w=q['w'],y=r2(q['y']-base),open=q['open'],inside=INS[q['id']],link=q['link']) for q in GO if ownG(q)==c['id']]
    S_['mech']=[{**{k:v for k,v in m.items() if k!='D'},'x':r2(m['x']-cx),'z':r2(m['z']-cz),'a':round((m['a']+PI)%(2*PI)-PI,3),'y_low':r2(m['y_low']-base),'y_high':r2(m['y_high']-base)} for m in MECH if m.get('room') not in('k4','q9') and ((m['room'] in c['rooms']) if 'room' in m else owner(m['D'],m['x'],m['z'])==c['id'])]
    S_['lights']=lights(ps,cx,cz,base); S_['spaces']=[dict(id=r['id'],name=r['name'],x=r2(r['x']-cx),z=r2(r['z']-cz),y=r2(r['y']-base),hw=r['hw'],hl=r['hl'],a=r['a'],low=C[r['id']]['low'],high=C[r['id']]['high']) for r in rooms]; S_['story']=c['story']; S_['beats']=c['beats']; sites.append(S_)
for B in(B1,B2):
    r=ROOM[B['room']]; cx,cz=r['x'],r['z']; base=hh(cx,cz); ps=[p for p in PC if p['room']==B['room']]; S_=dict(id=B['id'],name=B['name'],kind='boss',x=cx,z=cz,r=max(r['hw'],r['hl'])+8,level=BO[B['room']]['level'],hook=B['hook'],idea=B['concept'],patterns=['LP-22','LP-23','LP-24'],avoids=['AP-02','AP-38','AP-37'],
     tide=dict(low='床は乾き、'+('壺は空で身が軽い型' if B is B1 else '振り子の影が石に落ちる。弧の内側が読みやすい'),high='床に0.3mの水。'+('壺が満ちた重い型' if B is B1 else '水面に鎖の線が残り、三拍後の打ち上げが読める')),landmark=None if B is B1 else dict(h=150,**{'from':2500}),build=[bobj(p,cx,cz,base) for p in ps],
     foes=[dict(k=B['k'],x=0,z=-3 if B is B1 else -14,a=0,role='主',room=B['room'])],items=[item(i,cx,cz,cx,cz,r['a']) for i in C[B['room']]['items']],mech=[{**{k:v for k,v in m.items() if k!='D'},'x':r2(m['x']-cx),'z':r2(m['z']-cz),'y_low':r2(m['y_low']-base),'y_high':r2(m['y_high']-base)} for m in MECH if m.get('room')==B['room']],lights=lights(ps,cx,cz,base),
     arena=dict(x=0,z=0,w=BO[B['room']]['arena'][0],l=BO[B['room']]['arena'][1]),notes=dict(name=B['bname'],phases=B['phases'],preview=B['preview'],reward=B['reward']),after=BO[B['room']]['after'],spaces=[dict(id=r['id'],name=r['name'],x=0,z=0,y=r2(r['y']-base),hw=r['hw'],hl=r['hl'],a=r['a'],low='乾いた床で戦う',high='0.3mの水が張り、影と線が水面に出る')],story='庭の石畳に同じ円が何重にも擦れている。中心だけが新しい' if B is B1 else '柱の根もとに白い手燭が千本。火の点いた跡があるのは一本')
    S_['beats']=BO[B['room']]['beats']; S_.update({k:BO[B['room']][k] for k in('required','clues') if k in BO[B['room']]})
    if B is B2: S_['build'].sort(key=lambda b:b['m']!='belfry')
    sites.append(S_)
for o_ in OUT:
    cx,cz=o_['x'],o_['z']; base=hh(cx,cz); ps=[]
    for m,(x,z_,a),k in parse(o_['pr']):
        p=dict(m=m,x=cx+x,z=cz+z_,a=a,s=k.get('s',1),Y=hh(cx+x,cz+z_)-.05); ps.append(p); 
        if m in('arch','archb','wall','wallb','tower','cityhouse_a','cityhouse_c','house'): w,l=foot(m,p['s']); w=max(w,3 if 'arch' not in m else 5); p['Y']=min(hh(*c) for c in quad(p['x'],p['z'],a,w*.9,l))-.05
        if 'rz' in k: p['rz']=k['rz']
    o_['ps']=ps; b=[bobj(p,cx,cz,base) for p in ps]
    S_=dict(id=o_['id'],name=o_['name'],kind=o_['kind'],x=cx,z=cz,r=o_['r'],level=3,hook=o_['hook'],idea=o_['idea'],patterns=o_['patterns'],avoids=o_['avoids'],tide=dict(low=o_['low'],high=o_['high']),landmark=dict(h=o_['lm'][0],**{'from':o_['lm'][1]}) if o_['lm'] else None,ground=[dict(x=q['x'],z=q['z'],r=q['r'],y=q['y'],abs=True,e=q['e']) for q in o_['g']],build=b,foes=foes(o_['foes'],cx,cz,0,cx,cz,ps),items=[item(i,cx,cz,cx,cz,0) for i in o_['items']],lights=lights(ps,cx,cz,base),story=o_['story'])
    S_['beats']=OBEAT[o_['id']]
    if o_['id']=='oto_x_queue': S_['warn']=True
    if o_['id']=='oto_x_rail': S_['bell']=dict(id='oto_b_rail',x=-9,z=-6,a=.5,name='裂け目の小鐘',warp=False)
    if o_['mech']: S_['mech']=[dict(id=o_['id']+'_w%d'%n,type=m[0],name=m[8],x=m[1],z=m[2],a=m[3],w=m[4],l=m[5],y_low=m[6]-1,y_high=m[7]) for n,m in enumerate(o_['mech'])]
    sites.append(S_)
LK=[]
for e in E:
    a,b=e['lo'],e['hi']; k=(e['a'],e['b']); d=dict(a=e['a'],b=e['b'],kind='plain' if e.get('road') else 'street',w=e['w'],p=[[r2(x),r2(z_)] for x,z_ in (e['P'] if e['lo']==e['a'] else e['P'][::-1])])
    if e['n']: d['stairs']=e['n']
    if bridge(e): d['bridge']=1
    if k in LINKTIDE: d['tide']=LINKTIDE[k]
    for q in GO:
        if q['link']==list(k): d['gate']=q['id']
    for m in MECH:
        if m['type']=='sluice' and m['link']==list(k): d['mech']=m['id']
    LK.append(d)
for m in MECH:
    if m['type']=='lift':
        d=dict(a=m['link'][0],b=m['link'][1],kind='raft' if m['id']=='oto_m_raft' else 'lift',mech=m['id'])
        if d['kind']=='raft': d['tide']='high'
        for q in GO:
            if q['link']==m['link']: d['gate']=q['id']
        LK.append(d)
J=dict(id='oto',name='段々の王都',thesis='海が心臓を打つたび、水が五段を駆け登り、町の階と階が入れ替わる。鐘を打つ者が、城のかたちを選ぶ',note='mech・spaces（部屋）・links（つながり）・beats（体験の拍）を足している。書式は docs/regions/oto.md の「仕掛けの約束」。生成: scratchpad の gen.py/write.py。ground は並び順に意味がある（崖→家→街路→広場）',rules=['鐘を打つと籠が動く。昇るなら満たし、降りるなら退かせる。乗ったまま手綱の鐘を鳴らせる','溝・槽・水溜めは段ごとに満ちる。乾けば隠れ道、満ちれば敵を分ける壁になる'],paths=PJ,sites=sites,links=LK)
import os
def dump(J): # 1行1要素
    def val(v,ind):
        if isinstance(v,list) and v and isinstance(v[0],dict): return '[\n'+',\n'.join(' '*ind+json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in v)+']'
        return json.dumps(v,ensure_ascii=False,separators=(',',':'))
    s='{'+',\n'.join('"%s":%s'%(k,val(v,1)) for k,v in J.items() if k!='sites')+',\n"sites":[\n'
    s+=',\n'.join('{'+',\n '.join('"%s":%s'%(k,val(v,2)) for k,v in q.items())+'}' for q in J['sites'])+']}\n'; return s
tx=dump(J); json.loads(tx); open(OUTF,'w').write(tx); print(OUTF,len(tx)//1024,'KB  部品',sum(len(s['build']) for s in sites),'敵',sum(len(s['foes']) for s in sites),'品',sum(len(s['items']) for s in sites)); np.save('t_final.npy',t.h)
