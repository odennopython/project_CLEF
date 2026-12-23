from gen import *; from texts import B1,B2; from sites import *; from extra import *
OUTF='/tmp/claude-0/s/678062605581/scratchpad/oto/oto_base.json'
r2=lambda v:round(float(v),2)
def hh(X,Z): return float(t.at(X,Z)[0])
INS={'oto_g_dry':'w6','oto_g_stairs':'k3','oto_g_koku':'k4','oto_g_queen':'q8','oto_g_lift_s':'c4','oto_g_lift_k':'k6','oto_g_lift_d':'kn','oto_g_lift_t':'qn','oto_g_lift_b':'m5','oto_g_lift_q':'kl'}
LF={'lantern_post':(.42,2.42,0,9),'torch':(0,2.1,0,8),'campfire':(0,.7,0,7)}
def bobj(p,cx,cz,base):
    q=dict(m=p['m'],x=r2(p['x']-cx),z=r2(p['z']-cz),a=round(p['a'],3))
    if p['s']!=1: q['s']=r2(p['s'])
    Y=p.get('Y')
    if p['m'] in('wall','wallb','stub') and Y is not None and p.get('room') not in('door','k4','q9') and Y-hh(p['x'],p['z'])>.5: Y=None
    if p['m']=='citywall' or Y is None:
        w,l=foot(p['m'],p['s']); Y=min(hh(*c) for c in quad(p['x'],p['z'],p['a'],w,l))-.1; Y=max(Y,-2)
    q['y']=r2(Y-base); p['Y']=Y
    if 'rz' in p: q['rz']=p['rz']
    return q
def lights(ps,cx,cz,base):
    out=[]
    for p in ps:
        if p['m'] in LF: x,y,z_,rr=LF[p['m']]; c,s=math.cos(p['a']),math.sin(p['a']); out.append(dict(x=r2(p['x']+x*c-cx),y=r2(p['Y']+y-hh(p['x'],p['z'])),z=r2(p['z']-x*s-cz),c=[1,.6,.3],r=rr))
    return out
KC={}; SITE=None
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
                for p in ps:
                    if p['m']=='sunken_hall' and abs(p['x']-X)<16 and abs(p['z']-Z)<16:
                        c2,s2=math.cos(p['a']),math.sin(p['a']); dx,dz=X-p['x'],Z-p['z']
                        if abs(dx*c2-dz*s2)<7.6 and abs(dx*s2+dz*c2)<12.2: y0=p['Y']+.6
                if rid and abs(y0-ROOM[rid]['y'])>.8 and rid not in('w6','q6','c3'): continue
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
        k=mapk(k,rid or SITE,KC)
        f=dict(k=k,x=r2(bestp[0]-cx),z=r2(bestp[1]-cz),a=r2((a+ra+PI)%(2*PI)-PI),role=role)
        if rid: f['room']=rid
        if tide: f['tide']=tide
        for e_ in ex:
            if e_ in('sleep','kneel'): f['pose']=e_
            if e_=='path': f['path']=[[r2(f['x']-7*c),r2(f['z']+7*s)],[r2(f['x']+7*c),r2(f['z']-7*s)]]
        for n_,e_ in enumerate(w):
            if e_.startswith('@'): f['named']=words(' '.join(w[n_:])[1:]); f['name']=f['named']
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
from kinds import mapk,words; from bossx import make; from bosses import BL_; from rooms import RS; from natives import RB; import bosses
from dress import V,TAG,OT
rd=random.Random(77); USED={}
LEG=dict(naien='q2',toki='k5',ichi='m1',kuyo='c2',some='w2',tsuchi='e4',shio='s2')
def scene(tags,n,place,sid,limit=26):
    """場所に合う出来事を、同じ物を続けて使わずに置く"""
    got=0; tg=tags.split(); i=0
    pool=[v for v in V if v[0] in tg and not USED.get(v[1])]; pool.sort(key=lambda v:(USED.get(v[1],0)+rd.random()*.8+tg.index(v[0])*.15)); log=[]
    while got<n and i<min(limit,len(pool)):
        v=pool[i%len(pool)]; i+=1; k=place(parse(v[2]))
        if k: got+=k; USED[v[1]]=USED.get(v[1],0)+1; log.append(v[1])
    return got,log
CLU={c['c']:c for c in CS}; DN={'naien':4,'toki':4,'ichi':3,'kuyo':3,'some':3,'tsuchi':3,'shio':3}
def bts(t,where,sec): return [dict(B('近づく30秒',t[0]),sec=[0,30]),B('山場',t[1]),dict(B('静けさ',t[2]),where=where,sec=sec)]
CTR={r:(round(q['x']),round(q['z'])) for r,q in ROOM.items()}
OWN={}
for p in PC:
    if p['room'] in ROOM: OWN[id(p)]=p['room']
    else: OWN[id(p)]=LEG[p['D']]
def gown(q): return min([INS[q['id']]]+q['link'],key=lambda r:math.hypot(q['x']-CTR[r][0],q['z']-CTR[r][1]))
def mown(m): return m['room'] if 'room' in m else min(m['link'],key=lambda r:math.hypot(m['x']-CTR[r][0],m['z']-CTR[r][1]))
AR={k:v for k,v in RB.items()}; AR['k4']=[('boss_oto_kokumori',None,(0,0,17,15))]; AR['q9']=[('boss_oto_shitahime',None,(0,0,25,19))]
MINP=dict(legacy=120,dungeon=40,boss=25,field=15,camp=12,bell=8,npc=6,secret=6,vista=5)
def kindof(i): return CLU[i]['kind'] if i in CLU else 'boss' if i in BO else RS[i]['kind']
for r in ROOM.values():
    i=r['id']; k=kindof(i); own=[p for p in PC if OWN[id(p)]==i]; need=(MINP[k]+3 if k!='legacy' else 0)-len(own)
    if k=='legacy': need=max(124-len(own),0)
    if need<=0: continue
    ar=AR.get(i); fl=[q for q in POOL if q[0]==i and q[5]<0]; bl=BELLS.get(i)
    def place(PP,r=r,i=i,ar=ar,fl=fl,bl=bl,kd=k):
        o_i=i
        if kd=='legacy' and len([p for p in PC if p['room']==i])>9:
            q_=rd.choice([q for q in ROOM.values() if q['D']==r['D'] and q['id'] not in('k4','q9')]); r=q_; i=q_['id']; ar=AR.get(i); fl=[q for q in POOL if q[0]==i and q[5]<0]; bl=BELLS.get(i)
            RP[:]=[p for p in PC if p.get('room')==i and p.get('c') is not None]+[p for p in PC if p.get('room')=='dress' and p.get('own')==i]
        for tr in range(70):
            if tr<45: sd=rd.randrange(4); u=rd.uniform(-1,1); v=rd.uniform(.55,.95); cx,cz=[(u*r['hw'],-v*r['hl']),(u*r['hw'],v*r['hl']),(-v*r['hw'],u*r['hl']),(v*r['hw'],u*r['hl'])][sd]
            else: cx,cz=rd.uniform(-1.9,1.9)*r['hw'],rd.uniform(-1.9,1.9)*r['hl']
            aa=rd.choice([0,PI/2,PI,-PI/2])+rd.uniform(-.25,.25); new=[]
            for m,(x_,z_,a),k in PP:
                s_=k.get('s',1); lx,lz=cx+x_*math.cos(aa)+z_*math.sin(aa),cz-x_*math.sin(aa)+z_*math.cos(aa); X,Z=loc(r,lx,lz); A=a+aa+r['a']; w,l=foot(m,s_); c=corners(X,Z,A,max(w,.3),max(l,.3)); y=hh(X,Z)
                inside=abs(lx)<r['hw'] and abs(lz)<r['hl']
                if hit(c,('rm:'+i,)) or abs(y-r['y'])>1.1: continue
                if ar and abs(lx-ar[0][2][0])<ar[0][2][2]-1.3 and abs(lz-ar[0][2][1])<ar[0][2][3]-1.3: continue
                if any(abs(lx-q[1])<q[3]+1 and abs(lz-q[2])<q[4]+1 for q in fl) or (bl and math.hypot(lx-bl[0],lz-bl[1])<3): continue
                if any(sat(c,p['c']) for p in RP): continue
                new.append((m,X,Z,A,s_,c,y))
            if len(new)>=max(2,len(PP)-1):
                for m,X,Z,A,s_,c,y in new: p=add(m,X,Z,A,s_,room=i if o_i==i else 'dress',D=r['D'],c=c); p['own']=i; p['Y']=y-.04; OWN[id(p)]=o_i; RP.append(p); occ('v',c)
                return len(new)
        return 0
    RP=[p for p in PC if p.get('room')==i and p.get('c') is not None]
    g_,lg=scene(TAG[r['D']],need,place,i,80)
    if g_<need: print('  部屋の置き物が足りない',i,k,g_,'/',need)
first=set()
order=sorted(ROOM.values(),key=lambda r:(DO.index(r['D']),r['id']!=dict(naien='q2',toki='k5',ichi='m1',kuyo='c2',some='w2',tsuchi='e4',shio='s2')[r['D']]))
for r in order:
    i=r['id']; D_=r['D']; cx,cz=CTR[i]; base=hh(cx,cz); ps=[p for p in PC if OWN[id(p)]==i]; b=[bobj(p,cx,cz,base) for p in ps]
    if i in CLU: c=CLU[i]; T_=dict(id=c['id'],name=c['name'],kind=c['kind'],hook=c['hook'],idea=c['idea'],patterns=c['patterns'],avoids=c['avoids'],story=c['story'],beats=c['beats'],level=c['level'],lm=c['lm'],r=c['r'],low=c['low'] if c['kind']=='legacy' else C[i]['low'],high=c['high'] if c['kind']=='legacy' else C[i]['high'],**{k:c[k] for k in('required','clues','after') if k in c})
    elif i in BO:
        X=B1 if i=='k4' else B2; T_=dict(id='oto_boss_'+('koku' if i=='k4' else 'shita'),name=X['name'],kind='boss',hook=X['hook'],idea=X['concept'],patterns=['LP-22','LP-23','LP-24'],avoids=['AP-02','AP-38','AP-37'],story='庭の石畳に同じ円が何重にも擦れている。中心だけが新しい' if i=='k4' else '柱の根もとに白い手燭が千本。火の点いた跡があるのは一本',level=4,lm=None if i=='k4' else (150,2500),r=32,**{k:v for k,v in BO[i].items() if k in('required','clues','after','beats')},low='床は乾き、'+('壺は空で身が軽い型' if i=='k4' else '振り子の影が石に落ちる。弧の内側が読みやすい'),high='床に0.3mの水。'+('壺が満ちた重い型' if i=='k4' else '水面に鎖の線が残り、三拍後の打ち上げが読める'))
    else: x_=RS[i]; T_=dict(id='oto_r_'+i,name=r['name'],kind=x_['kind'],hook=x_['hook'],idea=x_['idea'],patterns=x_['patterns'],avoids=x_['avoids'],story=x_['story'],beats=bts(x_['bt'],i,x_['sec']),level=DN[D_],lm=None,r=round(max(r['hw'],r['hl'])+9),low=C[i]['low'],high=C[i]['high'])
    if i in AR and T_['kind']=='boss' and 'after' not in T_: T_['after']='量り手が居なくなり、皿は潮と関係なく水平で止まる。靴は庇の下に二つずつ揃えて置かれている'
    S_=dict(id=T_['id'],name=T_['name'],kind=T_['kind'],x=cx,z=cz,r=T_['r'],level=T_['level'],hook=T_['hook'],idea=T_['idea'],patterns=T_['patterns'],avoids=T_['avoids'],tide=dict(low=T_['low'],high=T_['high']),landmark=dict(h=T_['lm'][0],**{'from':T_['lm'][1]}) if T_['lm'] else None)
    for k in('required','clues','after'):
        if k in T_: S_[k]=T_[k]
    S_['ground']=[]
    if D_ not in first: S_['ground']=[gq(q,cx,cz) for DD,q in G if (not first and DD in('scarp','house'))]+[gq(q,cx,cz) for DD,q in G if DD==D_]; first.add(D_)
    S_['build']=b; S_['foes']=foes(C[i].get('foes',''),r['x'],r['z'],r['a'],cx,cz,PC,i)
    if i in AR:
        k,ti,a=AR[i][0]; X,Z=loc(r,a[0],a[1]); f=dict(k=k,x=r2(X-cx),z=r2(Z-cz-(14 if i=='q9' else 0)),a=0,role='主',room=i)
        if ti: f['tide']=ti
        S_['foes'].append(f); S_['arena']=dict(x=r2(X-cx),z=r2(Z-cz),w=a[2],l=a[3])
    S_['items']=[dict(item(q,cx,cz,r['x'],r['z'],r['a']),room=i) for q in C[i].get('items',())]
    if i in BELLS: x_,z_,a,nm=BELLS[i]; X,Z=loc(r,x_,z_); S_['bell']=dict(id='oto_b_'+i,x=r2(X-cx),z=r2(Z-cz),a=r2(a+r['a']),name=nm,warp=i in('s2','w5','e8'))
    S_['gates']=[dict(id=q['id'],name=q['name'],x=r2(q['x']-cx),z=r2(q['z']-cz),a=round((q['a']+PI)%(2*PI)-PI,3),w=q['w'],y=r2(q['y']-base),open=q['open'],inside=INS[q['id']],link=q['link']) for q in GO if gown(q)==i]
    S_['mech']=[{**{k:v for k,v in m.items() if k!='D'},'x':r2(m['x']-cx),'z':r2(m['z']-cz),'a':round((m['a']+PI)%(2*PI)-PI,3),'y_low':r2(m['y_low']-base),'y_high':r2(m['y_high']-base)} for m in MECH if mown(m)==i]
    S_['r']=round(max([S_['r']]+[math.hypot(q['x'],q['z'])-22 for q in S_['gates']])); S_['lights']=lights(ps,cx,cz,base); S_['spaces']=[dict(id=i,name=r['name'],x=r2(r['x']-cx),z=r2(r['z']-cz),y=r2(r['y']-base),hw=r['hw'],hl=r['hl'],a=r['a'],low=C[i].get('low',T_['low']),high=C[i].get('high',T_['high']))]; S_['story']=T_['story']; S_['beats']=T_['beats']; sites.append(S_)
SEG=[(a,b,w) for i_,w,_ in PO for a,b in zip(ACT[i_][:-1],ACT[i_][1:])]
def segd(X,Z):
    best=99
    for a,b,w in NS:
        d=b-a; u=np.clip(((X-a[0])*d[0]+(Z-a[1])*d[1])/max(1e-6,d@d),0,1); best=min(best,math.hypot(X-a[0]-u*d[0],Z-a[1]-u*d[1])-w/2)
    return best
drop=0
for o_ in OUT:
    SITE=o_['id'][4:]; cx,cz=o_['x'],o_['z']; base=hh(cx,cz); ps=[]; NS=[q for q in SEG if min(math.hypot(*(q[0]-[cx,cz])),math.hypot(*(q[1]-[cx,cz])),math.hypot(*((q[0]+q[1])/2-[cx,cz])))<90]; BLP=o_.get('bell'); AR_=o_.get('arena')
    for m,(x_,z_,a),k in parse(o_['pr']):
        s_=k.get('s',1); w,l=foot(m,s_); hr=min(w,l)*.9; ok=None
        if m in('arch','archb','citygate','boardwalk','jetty','whale_rib','gantry','ship_broken'): hr=0
        for dr in(0,1.5,3,4.5,6,8):
            for th in range(10 if dr else 1):
                X,Z=cx+x_+dr*math.cos(th*.628),cz+z_+dr*math.sin(th*.628)
                if hr and segd(X,Z)<max(w,l)*.95+.5: continue
                if dr and any(math.hypot(X-p['x'],Z-p['z'])<max(p['fw'],max(w,l))+.6 for p in ps): continue
                if AR_ and hr and abs(X-cx-AR_[0])<AR_[2]+w-1.2 and abs(Z-cz-AR_[1])<AR_[3]+l-1.2 and m not in('coffin','stub','pier','pew','column_fallen','barricade','grave','slag'): continue
                if BLP and math.hypot(X-cx-BLP[0],Z-cz-BLP[1])<w+1.6: continue
                ok=(X,Z); break
            if ok: break
        if not ok: drop+=1; continue
        X,Z=ok; p=dict(m=m,x=X,z=Z,a=a,s=s_,Y=hh(X,Z)-.05+k.get('y',0),fw=max(w,l)); ps.append(p)
        if 'y' not in k and m in('arch','archb','wall','wallb','tower','cityhouse_a','cityhouse_c','house','foundry','sunken_hall','citywall','lighthouse','gate','butt_tower','gantry'): ww=max(w,5 if 'arch' in m else 3); p['Y']=min(hh(*c) for c in quad(X,Z,a,ww*.9,max(l,.6)))-.05
        if 'rz' in k: p['rz']=k['rz']
    ky=o_['id'][6:] if o_['id'].startswith('oto_n_') else o_['id'][4:]; kd=o_['kind']
    def put(m,x_,z_,a,s_=1,lvl=1.6,strict=True):
        w,l=foot(m,s_); w,l=max(w,.4),max(l,.4); X,Z=cx+x_,cz+z_; c=corners(X,Z,a,w,l)
        if m not in('arch','archb','gate') and segd(X,Z)<(max(w,l) if min(w,l)>1.4 else math.hypot(w,l))*.92+.4: return False
        if AR_ and abs(x_-AR_[0])<AR_[2]+w*.7-.4 and abs(z_-AR_[1])<AR_[3]+l*.7-.4: return False
        if BLP and math.hypot(x_-BLP[0],z_-BLP[1])<max(w,l)+1.8: return False
        if any(sat(c,q['c']) for q in ps): return False
        ys=[hh(*q) for q in c]; 
        if max(ys)-min(ys)>lvl*2.2: return False
        if hit(c): return False
        p=dict(m=m,x=X,z=Z,a=a,s=s_,Y=min(ys)-.05 if m in DIM or m in('wallb','tower','sunken_hall','foundry') else hh(X,Z)-.05,fw=max(w,l),c=c); ps.append(p); return True
    for p in ps: w,l=foot(p['m'],p['s']); p['c']=corners(p['x'],p['z'],p['a'],max(w,.3),max(l,.3))
    if kd=='dungeon':
        big='arena' in o_; Rr=(31.5 if big else 23)*rd.uniform(.97,1.05); h_=sum(map(ord,ky)); kn=5+h_%4; ph=h_%7*.45; mods=[['wall','cityhouse_a','wallb','house','wall'],['wall','wall','cityhouse_c','wallb'],['cityhouse_a','wallb','stub','wall','cityhouse_c'],['wallb','house','wall','tower']][h_%4]; u=0; q=0
        while u<2*PI: # 多角形の囲い。道の通る所は開く
            sec=2*PI/kn; mid=ph+(math.floor((u)/sec)+.5)*sec; rr_=Rr*math.cos(sec/2)/max(.5,math.cos(u+ph-mid)); m=mods[q%len(mods)]; q+=1; s_=.7 if m=='tower' else 1; wd=(DIM[m][0] if m in DIM else 6.2 if 'wall' in m else 9 if m=='tower' else 3); x_,z_=math.sin(u+ph)*rr_,math.cos(u+ph)*rr_; put(m,x_,z_,mid+PI,s_,3.2); u+=(wd+rd.uniform(.4,2.6))/rr_
    need=MINP[kd]+3-len(ps); Rm=(34 if 'arena' in o_ else 27) if kd=='dungeon' else 19
    def place(PP):
        for tr in range(80):
            th=rd.uniform(0,6.283); dd=rd.uniform(4 if 'arena' not in o_ else 13,Rm if tr<50 else Rm+9); aa=rd.uniform(0,6.283); k0=len(ps); ok=0
            for m,(x_,z_,a),k in PP: ok+=put(m,math.sin(th)*dd+x_*math.cos(aa)+z_*math.sin(aa),math.cos(th)*dd-x_*math.sin(aa)+z_*math.cos(aa),a+aa,k.get('s',1),1.1)
            if ok>=max(2,len(PP)-1): return ok
            del ps[k0:]
        return 0
    if need>0:
        g_,lg=scene(OT[ky],need,place,ky,60 if kd=='dungeon' else 26)
        if g_<need: print('  外の置き物が足りない',o_['id'],kd,len(ps),'/',MINP[kd])
    HG=[]
    for p in ps: # 入れる建物は、足もとを水平にならす
        if p['m'] in('cityhouse_a','cityhouse_b','cityhouse_c','house','foundry','sunken_hall','lighthouse','reedhut'):
            w,l=(DIM[p['m']][0]/2,DIM[p['m']][1]/2) if p['m'] in DIM else foot(p['m'],1); w,l=w*p['s']+.7,l*p['s']+1.0; y=float(np.median([hh(*q) for q in quad(p['x'],p['z'],p['a'],w,l)]+[hh(p['x'],p['z'])])); q=dict(x=p['x'],z=p['z'],a=p['a'],rect=[w,l],y=round(y,2),e=2.4); app(t,q); HG.append(gq(q,cx,cz)); p['Y']=round(y,2)-.03
    base=hh(cx,cz)
    for p in ps:
        if p['m'] not in('cityhouse_a','cityhouse_b','cityhouse_c','house','foundry','sunken_hall','lighthouse','reedhut') and abs(p['Y']-hh(p['x'],p['z']))>.4 and 'rz' not in p: p['Y']=hh(p['x'],p['z'])-.05
    b=[bobj(p,cx,cz,base) for p in ps]; W2=o_['mech']
    S_=dict(id=o_['id'],name=o_['name'],kind=o_['kind'],x=cx,z=cz,r=o_['r'],level=3,hook=o_['hook'],idea=o_['idea'],patterns=o_['patterns'],avoids=o_['avoids'],tide=dict(low=o_['low'],high=o_['high']),landmark=dict(h=o_['lm'][0],**{'from':o_['lm'][1]}) if o_['lm'] else None,ground=[dict(x=q['x'],z=q['z'],r=q['r'],y=q['y'],abs=True,e=q['e']) for q in o_['g']]+HG,build=b,foes=foes(o_['foes'],cx,cz,0,cx,cz,ps),items=[item(i,cx,cz,cx,cz,0) for i in o_['items']],lights=lights(ps,cx,cz,base),story=o_['story'],beats=bts(o_['bt'],'脇',30) if 'bt' in o_ else OBEAT[o_['id']])
    if BLP: S_['bell']=dict(id='oto_b_'+o_['id'][4:],x=BLP[0],z=BLP[1],a=BLP[2],name=BLP[3],warp=False)
    if 'boss' in o_:
        for k,x_,z_,ti in o_['boss']: S_['foes'].append(dict(k=k,x=x_,z=z_,a=0,role='主',**({'tide':ti} if ti else {})))
        S_['arena']=dict(x=AR_[0],z=AR_[1],w=AR_[2],l=AR_[3])
    if o_.get('warn') or o_['id']=='oto_x_queue': S_['warn']=True
    if W2: S_['mech']=[dict(id=o_['id']+'_w%d'%n,type=m[0],name=m[8],x=m[1],z=m[2],a=m[3],w=m[4],l=m[5],y_low=m[6]-(1 if m[0]=='floodroom' else 0),y_high=m[7]) for n,m in enumerate(W2)]
    sites.append(S_)
print('置けなかった外の部品',drop)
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
# 道の真ん中に残った物を、いちばん近い空きへずらす
nm=0; NG=('stairs','bridge','gate','citygate','arch','archb','boardwalk','jetty','gantry','whale_rib','wall')
def cwl(s_,b,x,z): w_,l_=foot(b['m'],b.get('s',1)); return corners(s_['x']+x,s_['z']+z,b.get('a',0),max(w_,.3),max(l_,.3))
LL=[]
for l_ in LK:
    if l_.get('p'):
        for (x0,z0),(x1,z1) in zip(l_['p'][:-1],l_['p'][1:]): m_=max(2,int(math.hypot(x1-x0,z1-z0))); LL+=[(x0+(x1-x0)*u/m_,z0+(z1-z0)*u/m_) for u in range(m_+1)]
LL=np.array(LL)
def dlink(s_,b,x,z):
    w_,l_=foot(b['m'],b.get('s',1)); a=b.get('a',0); D=LL-[s_['x']+x,s_['z']+z]
    return np.hypot(np.maximum(abs(D[:,0]*math.cos(a)-D[:,1]*math.sin(a))-w_,0),np.maximum(abs(D[:,0]*math.sin(a)+D[:,1]*math.cos(a))-l_,0)).min()
ARD=dict(ACT); ARD.update({'r%d'%n_:np.array(q_,float) for n_,q_ in enumerate(RL)})
def offroad(s_,b,x,z,g):
    w_,l_=foot(b['m'],b.get('s',1)); a=b.get('a',0)
    for i_,q in ARD.items():
        D=q-[s_['x']+x,s_['z']+z]
        if abs(D).max(1).min()>w_+l_+2: continue
        lx=abs(D[:,0]*math.cos(a)-D[:,1]*math.sin(a))-w_; lz=abs(D[:,0]*math.sin(a)+D[:,1]*math.cos(a))-l_
        if np.hypot(np.maximum(lx,0),np.maximum(lz,0)).min()<g: return False
    return True
for s_ in sites:
    for b in s_['build']:
        if b['m'] in NG or offroad(s_,b,b['x'],b['z'],1.3): continue
        nb=[cwl(s_,o,o['x'],o['z']) for o in s_['build'] if o is not b and o['m'] not in('arch','archb','gantry') and math.hypot(o['x']-b['x'],o['z']-b['z'])<40]
        d0_=1.9; own_=[c for c in nb if sat(cwl(s_,b,b['x'],b['z']),c)]; h0_=hh(s_['x']+b['x'],s_['z']+b['z']); done_=False
        for k_ in range(1,52):
            for j_ in range(16):
                x=b['x']+k_*.5*math.cos(j_*PI/8); z=b['z']+k_*.5*math.sin(j_*PI/8); h1=hh(s_['x']+x,s_['z']+z)
                if abs(h1-h0_)>1.2 or not offroad(s_,b,x,z,1.6) or dlink(s_,b,x,z)<d0_: continue
                c=cwl(s_,b,x,z)
                if any(sat(c,o) for o in nb if not any(o is q for q in own_)): continue
                b['x'],b['z']=r2(x),r2(z); b['y']=r2(b.get('y',0)+h1-h0_); done_=True; nm+=1; break
            if done_: break
        if not done_: print('  道から退けられない',s_['id'],b['m'],round(s_['x']+b['x']),round(s_['z']+b['z']))
print('道から退けた物',nm)
tx=words(dump(J)); json.loads(tx); open(OUTF,'w').write(tx); os.makedirs(R+'design/bosses',exist_ok=True); sof=lambda k:next(s_['id'] for s_ in sites if any(f['k']==k for f in s_['foes'])); BO_=dict(region='oto',note='段々の王都の主。名は仕事と場所から付けた。すべて紙の上の設計で、動く物はまだ無い。書式は _system.json',bosses=make(sof),native_foes=[]); open(R+'design/bosses/oto.json','w').write(words(json.dumps(BO_,ensure_ascii=False,indent=1)))
print(OUTF,len(tx)//1024,'KB  部品',sum(len(s['build']) for s in sites),'敵',sum(len(s['foes']) for s in sites),'品',sum(len(s['items']) for s in sites)); np.save('t_final.npy',t.h); np.save('t_path.npy',t.path)
