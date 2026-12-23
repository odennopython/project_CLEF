import json,math,re,sys,os,copy
import numpy as np, terr, dun, lib, sim
from draft_extra import *
D2R=math.pi/180
KM=dict(yoshi='reedknight',suzu='ringer',uso='ashi_kawauso',tsubo='ashi_tsubo',sagi='stilt',hiru='leechrope',sao='ashi_sao',kaeru='fogtoad',doro='ashi_doro',tachi='heron',ami='netter',hotaru='lurelight',una='eelbell',mimi='hunter',boar='bogboar',hands='reedhands',runner='waterrunner',mare='marshmare',umama='bogmother',kinoko='sporecap',kabu='mosquito',ne='rootman',u='cormorant',gull='bonegull')
SRC=json.load(open('draft_orig.json')); PATHS=json.load(open('paths.json')); FX={a:(x,z) for a,x,z in json.load(open('fixed.json'))}; CE=np.load('cells.npy'); KIT=json.load(open(terr.R+'/design/kit.json'))['modules']
lib.W['h'][:]=np.load('h1.npy'); hget=lambda x,z: lib.T(x,z)
SITES=[]; AW={w['id']:w for w in json.load(open(terr.R+'/design/arsenal/weapons.json'))['items']}
def seg(t): t=t.split('|'); t+=['']*(4-len(t)); return dict(zip(('see','hear','feel','decide'),t))
def beats(a,b): return [dict(at='最初の30秒',sec=[0,30],**{k:v for k,v in seg(a).items() if v}),dict(at='山場',**{k:v for k,v in seg(b).items() if v})]
def light(b): 
    l=KIT.get(b['m'],{}).get('light'); 
    if not l: return None
    s=b.get('s',1); a=b.get('a',0); X,Z=l[0]*s*math.cos(a)+l[2]*s*math.sin(a),-l[0]*s*math.sin(a)+l[2]*s*math.cos(a); return dict(x=round(b['x']+X,2),y=round(l[1]*s+(b.get('y') or 0),2),z=round(b['z']+Z,2),c=[1,.6,.3],r=9 if b['m']!='campfire' else 10)
R2=lambda v:round(v,2)
# ---- 先の草稿
for s in SRC['sites']:
    s=copy.deepcopy(s); k=s['id'][5:]; s['ground_y']=s.pop('groundY',None); s.pop('entry',None); s.pop('links',None)
    if s.get('bell') is None: s.pop('bell',None)
    c=s.pop('clues',None)
    if c: s['clues']=[dict(type=t,text={'見える':s['hook'],'聞く':(s['mech'] and '近づくと、足もとの音が変わる') or '遠くから、鈴と水の音が届く','拾う':'道の途中で拾う、同じ印の付いた木札'}[t]) for t in c]
    s['beats']=beats(*B[k]); sw={a:list(b) for a,b in SWAP.get(k,{}).items()}
    for f in s['foes']:
        if (k,f['k']) in NAMED: f['named']=NAMED[k,f['k']]
        elif sw.get(f['k']): q=sw[f['k']]; f['k']=q.pop(0) if len(q)>1 else q[0]
        f.pop('concept',None); f.pop('name',None)
    for i in s['items']:
        if i['kind']=='key' and i['name']=='関所の割符': i['kind']='lore'
        if '巨人' in i.get('name',''): i['name']=i['name'].replace('巨人','大足')
    if s.get('bell'): s['bell']['warp']=BW.get(s['id'],False)
    SITES.append(s)
MI=next(s for s in SITES if s['id']=='ashi_miya')
def legacy(s):
    a=.19; X=lambda x,z:(R2(x*math.cos(a)+z*math.sin(a)),R2(-x*math.sin(a)+z*math.cos(a)))
    n0=len(s['ground'])
    def pad(x,z,hw,hd,y,e=3,an=0): u,v=X(x,z); s['ground'].append(dict(x=u,z=v,r=R2(math.hypot(hw,hd)),y=y,abs=True,e=e,rect=[hw,hd],a=R2(an+a)))
    def put(m,x,z,an=0,sc=1,**k): u,v=X(x,z); s['build'].append(dict(m=m,x=u,z=v,a=round((an*D2R+a)%(2*math.pi),3),**({'s':sc} if sc!=1 else {}),**k))
    pad(-84,-52,16.5,16,2.45,3); pad(-62.5,-46,7,3,1.9,3); pad(-77,-25,3,12,3.1,3); pad(-84,-79,9,8,5.2,2.5); pad(-104,-52,4.5,6,3.4,2.5)
    put('stairs',-84,-68.6,180,1,y=5.2-3.45-4)
    for x,z,an in((-98,-69,0),(-92,-69,0),(-76,-69,0),(-70,-69,0),(-67,-62,90),(-67,-56,90),(-67,-38,90),(-71,-35.5,0),(-87,-35.5,0),(-93,-35.5,0),(-99,-35.5,0),(-101.5,-63,90),(-101.5,-41,90)): put('wall' if (x+z)%2 else 'wallb',x,z,an,1.02,sink=.5)
    for t in range(12): q=t*math.pi/6+.2; put('pier' if t%3==0 else 'stub',-84+13.6*math.sin(q),-52+13.2*math.cos(q),t*40,.62 if t%3 else .8,sink=.4)
    for x,z,an,m,sc in((-84,-83,0,'statue',1.1),(-90,-81,60,'coffin',.9),(-78,-81,300,'coffin',.9),(-91,-76,90,'pew',.9),(-77,-76,270,'pew',.9),(-106,-50,90,'crucible',.8),(-105,-55,80,'crucible',.7),(-104,-47,40,'crates',.8),(-63,-44,10,'lantern_post',1),(-61,-48.5,190,'lantern_post',1),(-79,-20,90,'lantern_post',1),(-88,-64,20,'column_fallen',.8),(-74,-42,100,'column_fallen',.7)): put(m,x,z,an,sc)
    y0=hget(s['x'],s['z']); u,v=X(115.5,1); s['build'].append(dict(m='bridge',x=u,z=v,a=round(math.pi/2+a,3),y=R2(3.42-y0))); pad(128,1,3.5,5,3.42,4); pad(103.5,1,2.5,5,3.42,2)
    u,v=X(-76,2); s['bell']=dict(id='ashi_miya',x=u,z=v,a=1.76,name='櫂置き場の鐘',warp=False)
    for i,(x,z) in enumerate(((-84,-86.5),(-88,-86.5),(-80,-86.5))): put('wallb',x,z,0,.8,sink=.4)
    gx,gz=X(-77,-31.5); s['gates'].append(dict(id='ashi_miya_g5',x=gx,z=gz,a=round(a,3),w=3.2,open='inside'))
    for i,nm,x,z,at,lo,hi in(('q','底の聞き座',-84,-52,'LH','オルスが座る。床の材が四つ','薄い水で全部が鳴る'),('r','名呼びの渡り',-62.5,-46,'LH','灯籠の池から座へ。両側に名札','膝まで水。名札が浮く'),('s','返事の無い祭壇',-84,-79,'LH','四百の名と、空いた一枚','同じ'),('t','耳瓶の脇間',-104,-52,'LH','声を溜めた瓶。割ると偽の音になる','同じ')): u,v=X(x,z); s['spaces'].append(dict(id=i,name=nm,x=u,z=v,at=at,low=lo,high=hi))
    u,v=X(-84,-52); s['foes'].append(dict(k='boss_ashi_orusu',x=u,z=v,a=1.4,role='避けられる主。名を告げて終える道がある'))
    for x,z,k,r,td in((-63,-46,'reedhands','渡りの両側から出る手','low'),(-62,-45,'eelbell','名札の下を泳ぐ','high'),(-105,-53,'ashi_tsubo','瓶の間に混じる',None),(-82,-77,'hunter','祭壇で息を数える',None)): u,v=X(x,z); f=dict(k=k,x=u,z=v,a=1.,role=r); td and f.update(tide=td); s['foes'].append(f)
    for x,z,i in((-84,-82,dict(id='ashi_miya_aita',kind='weapon',name='空いた名札の刃',text='名の無い札を束ねた短刀。名を知った相手にだけ、二度目の傷が開く。')),(-105,-50,dict(id='ashi_miya_kame',kind='lore',name='瓶の札',text='「この声は返した。この声も返した。この声は、わたしの」')),(-62,-46,dict(id='ashi_miya_fuda',kind='echo',value=360,name='流れ名札'))): u,v=X(x,z); s['items'].append(dict(i,x=u,z=v))
    for f in s['foes']:
        if f['k']=='boss_yaso': f['k']='boss_ashi_yaso'
        elif f['k']=='elite': f['k']='boss_ashi_kuchi'; f['role']='鍵の扉を背にする中の主。口の糸を切れば、倒さずに通れる'
        if f['role']=='侍者': f['named']='帳付けのヨセ'; f['k']='elite'
        if f['role']=='写経の番': f['k']='ashi_tsubo'
        if f['role']=='納骨の番': f['k']='reedhands'
    s['hook']=s['hook']; s['required']=True; s['est_min']=8
    s['clues']=[dict(type='見える',text='沼の上に耳の形の窓が並ぶ、壁ばかりの高い影'),dict(type='聞く',text='葦分けの鐘の余韻が、西の水の上でもう一度返る'),dict(type='拾う',text='輿の御簾に縫われた、耳の形の印')]
legacy(MI)
# ---- 拠点の地面を順に当てる（build_world と同じ）
def ground(s):
    for q in s.get('ground',[]): lib.W['pad'](s['x']+q.get('x',0),s['z']+q.get('z',0),q.get('r',12),None if q.get('y') is None else (q['y'] if q.get('abs') else hget(s['x'],s['z'])+q['y']),q.get('e'),q.get('rect'),q.get('a',0.))
MI2=dict(MI,ground=MI['ground'][51:]); ground(MI2)
# ---- 迷宮10
DTX=json.load(open('dtext.json')); ERR=[]
for f in dun.ALL:
    s=f(); e,i=sim.check(s); [ERR.append((s.id,q)) for q in e]; t=DTX[f.__name__]; Y=hget(s.x,s.z); o=dict(id=s.id,name=s.name,kind='dungeon',x=s.x,z=s.z,r=t.get('r',s.r-14),level=2,hook=t['hook'],idea=t['idea'],patterns=t['p'],avoids=t['a'],tide=dict(low=t['low'],high=t['high']),landmark=dict(zip(('h','from'),t['m'])) if t.get('m') else None,est_min=6,ground=s.ground,after=t['after'])
    bs=[]
    for b in s.build:
        b=dict(b); 
        if '_y' in b: b['y']=R2(b.pop('_y')-Y)
        bs.append(b)
    o['build']=bs; o['foes']=[{k:(R2(v) if isinstance(v,float) else v) for k,v in q.items() if k not in('g','_yy','as')} for q in s.foes if '_yy' in q]
    for q,r in zip(o['foes'],[q for q in s.foes if '_yy' in q]):
        g=hget(s.x+r['x'],s.z+r['z'])
        if abs(r['_yy']-g)>.5: q['y']=R2(r['_yy']-Y)
    o['items']=[{k:(R2(v) if isinstance(v,float) else v) for k,v in q.items() if k!='_yy'} for q in s.items if '_yy' in q]
    for q,r in zip(o['items'],[q for q in s.items if '_yy' in q]):
        if abs(r['_yy']-hget(s.x+r['x'],s.z+r['z']))>.5: q['y']=R2(r['_yy']-Y)
    o['foes'].append(dict(k='boss_ashi_'+t['boss'],x=s.arena['x'],z=s.arena['z'],a=t.get('ba',3.14),role='主')); o['arena']=s.arena
    o['gates']=s.gates; o['lights']=s.lights+[l for b in bs for l in [light(b)] if l and b['m']!='campfire']; o['mech']=[dict({k:v for k,v in m.items()},id=f'{s.id}_m{n+1}') for n,m in enumerate(s.mech)]
    o['spaces']=[{k:v for k,v in q.items() if k!='_y'} for q in s.spaces]; o['story']=t['story']; o['beats']=beats(t['b1'],t['b2']); o['ground_y']=R2(Y); SITES.append(o)
# ---- 文章の拠点
def recs(fn):
    c=None
    for l in open(fn):
        l=l.rstrip('\n')
        if not l.strip(): continue
        if l[0]=='#':
            if c: yield c
            h=l[1:].split(' ',4); c=dict(cell=h[0],id=h[1],kind=h[2],r=float(h[3]),name=h[4]); continue
        k=l[0]; c.setdefault(k,[]).append(l[2:] if len(l)>1 and l[1]==' ' else l[1:])
    yield c
def nums(v): return [float(q) for q in v]
def parts(txt,x,z):
    o=[]
    for q in txt.split(';'):
        if not q.strip(): continue
        q=q.split(); m=q[0]; kv={w.split('=')[0]:float(w.split('=')[1]) for w in q if '=' in w}; v=nums([w for w in q[1:] if '=' not in w]); b=dict(m=m,x=v[0],z=v[1],a=round((v[2] if len(v)>2 else 0)*D2R%(2*math.pi),3))
        if len(v)>3 and v[3]!=1: b['s']=v[3]
        for k in('rx','rz'):
            if k in kv: b[k]=round(kv[k]*D2R,3)
        if 'y' in kv: b['y']=R2(kv['y']+hget(x+v[0],z+v[1])-hget(x,z))
        elif 'sink' in kv: b['sink']=kv['sink']
        elif m in('rock1','rock2','rock3','stub','pier','wall','wallb','grave','mangrove','willow','pine_dead','cairn','lantern_post','statue','gate','archb','coral_a','coral_b'): b['sink']=.2
        o.append(b)
    return o
ICHIME=dict(surge='潮が満ちる五秒間だけ、溝の水が跳ねて体を持ち上げる',listen='頭上の道を通った者の数を、老人が覚えて教える',tidepool='潮が動く時、魚が近い深みの向きへ跳ねる',chime='叩くと鳴る物。鳴った場所へ敵の耳が向く',sound='踏むと鳴る、または音を吸う床',float='潮で高さか岸が変わる物',sink='踏んでいる間だけ沈む床',fog='霧や湯気の壁',oneway='一度だけ落とせる物',turn='潮で回る床',tilt='重さで傾く床',ride='運ばれる乗り物')
def add(c):
    cell=c['cell']; x,z=FX[cell] if cell in FX else CE[int(cell)]; x,z=float(x),float(z); sid='ashi_'+c['id']; big=c['kind']=='boss'
    s=dict(id=sid,name=c['name'],kind=c['kind'],x=x,z=z,r=c['r'],level=2,hook=c['H'][0],idea=c['I'][0],patterns=['LP-'+p for p in c.get('P',['21'])[0].split()],avoids={'boss':['AP-02','AP-24','AP-38'],'bell':['AP-42','AP-43'],'field':['AP-05','AP-17'],'camp':['AP-39','AP-22'],'secret':['AP-15','AP-19'],'vista':['AP-10','AP-14'],'npc':['AP-33','AP-04']}[c['kind']])
    s['tide']=dict(low=c['L'][0],high=c['T'][0]) if 'L' in c else None; s['landmark']=dict(zip(('h','from'),[float(q) for q in c['M'][0].split()])) if 'M' in c else None; s['est_min']=c.get('V',[{'boss':3,'bell':.5,'field':1.5,'camp':1.5}.get(c['kind'],.8)])[0]
    s['ground']=[]
    for g in (c.get('G') or [''])[0].split(';'):
        if not g.strip(): continue
        g=g.split(); rect=None
        if 'rect' in g: i=g.index('rect'); rect=nums(g[i+1:i+3]); g=g[:i]
        if len(g)>=5: gx,gz,r,y,e=float(g[0]),float(g[1]),float(g[2]),float(g[3][3:]),float(g[4])
        else: gx,gz,r,y,e=0,0,float(g[0]),float(g[1][3:]),float(g[2])
        q=dict(x=gx,z=gz,r=r,y=y,abs=True,e=e); rect and q.update(rect=rect,a=0); s['ground'].append(q)
    if c['kind']=='bell': y=max(3.6,hget(x,z)); s['ground'].append(dict(x=0,z=0,r=7.5,y=R2(y),abs=True,e=7))
    ground(s)
    s['build']=parts(c['B'][0],x,z)
    s['foes']=[]
    for q in (c.get('F') or [''])[0].split(';'):
        if not q.strip(): continue
        nm=None
        if '!' in q: q,nm=q.split('!')
        q=q.split(); f=dict(k=KM.get(q[0],q[0]),x=float(q[1]),z=float(q[2]),a=round(float(q[3])*D2R%(2*math.pi),2)); w=q[4:]
        nm2=None
        if nm and ' - ' in nm: nm,nm2=nm.split(' - ')
        if nm2: f['pose']=nm2.strip()
        if '-' in w: i=w.index('-'); f['pose']=w[i+1]; w=w[:i]
        if w and w[-1] in('low','high'): f['tide']=w.pop()
        f['role']=' '.join(w); 
        if nm: f['named']=nm.strip()
        s['foes'].append(f)
    s['items']=[]
    for q in (c.get('X') or [''])[0].split(';'):
        if not q.strip(): continue
        h,_,text=q.strip().partition('|'); h=h.split(' ',4); i=dict(x=float(h[0]),z=float(h[1]),kind=h[2])
        if h[2]=='echo': i.update(id=f'{sid}_echo',value=int(h[3]),name='残響のかけら')
        else:
            nm,_,ref=(h[4] if len(h)>4 else h[3]).partition('@'); i.update(id=f"ashi_{cell}_{h[3]}" if h[2]=='key' else f'{sid}_{h[3]}',name=nm,text=text)
            if ref: assert ref in AW and AW[ref]['name']==nm,(ref,nm); i['ref']=ref
            if h[2]=='key' and h[3] in('hyousatsu','kawanushi_uroko','saisen_kagi'): i['kind']='lore'
        s['items'].append(i)
    s['gates']=[]; s['lights']=[l for b in s['build'] for l in [light(b)] if l]
    if 'C' in c: q=c['C'][0].split(); s['mech']=[dict(id=sid+'_m1',type=q[0],x=0,z=0,r=R2(c['r']*.7),note=ICHIME[q[0]],**({'mat':q[1]} if len(q)>1 else {}))]
    s['story']=c['S'][0]; s['beats']=beats(c['1'][0],c['2'][0])
    if big: v=nums(c['R'][0].split()); s['arena']=dict(x=v[0],z=v[1],w=v[2],l=v[3]); s['after']=c['E'][0]
    if 'E3 warn' in str(c) or 'warn' in str(c.get('E')): s['warn']=True
    if 'U' in c: v=nums(c['U'][0].split()); s['bell']=dict(id=sid,x=v[0],z=v[1] and 0,a=v[2],name=c['name'],warp=bool(v[3])); 
    s['ground_y']=R2(hget(x,z)); SITES.append(s)
for fn in('c4.txt','c5.txt','c1.txt','c2.txt','c3.txt','c6.txt'):
    for c in recs(fn): add(c)
for l in open('extra.txt'):
    k,_,v=l.strip().partition('|'); s=next(s for s in SITES if s['id']=='ashi_'+k)
    for b in parts(v,s['x'],s['z']): s['build'].append(b); q=light(b); q and s['lights'].append(q)
import block
ENV_=json.load(open(terr.R+'/game/assets/env.json')); BLK=[]
for q_ in ('b1',): BLK+=block.apply(q_,SITES,hget,lib.W['pad'],KIT,{k for k,e in ENV_.items() if e.get('v')},beats,light)
if os.path.exists('offshore.json') and '--bare' not in sys.argv:
    CS_=[s for s in SITES if s['kind'] in('vista','field','secret','camp','npc')]
    for o in json.load(open('offshore.json')):
        s=min(CS_,key=lambda s:math.hypot(s['x']-o['x'],s['z']-o['z'])); g=hget(o['x'],o['z']); b=dict(m=o['m'],x=R2(o['x']-s['x']),z=R2(o['z']-s['z']),a=o['a'],s=o['s'],rz=o['rz'])
        if g<-3: b['y']=R2(-3-hget(s['x'],s['z']))
        else: b['sink']=.3
        s['build'].append(b)
import mods; mods.apply(SITES)
import post; post.fix([s for s in SITES if s not in BLK]+[],lib,hget)
json.dump({k:v for k,v in sorted(block.WANT.items())},open('want.json','w'),ensure_ascii=False,indent=0)
out=dict(id='ashi',name='葦の沈み森',thesis=SRC['thesis'],rules=['音で気づかれる床と、気づかれない床','潮で行き先を変える浮き島と筏','霧の中では、鳴った場所だけが確か'],paths=PATHS,sites=SITES)
json.dump(out,open('ashi.json','w'),ensure_ascii=False,indent=1); np.save('h2.npy',lib.W['h'])
json.dump({f['k']:s['id'] for s in SITES for f in s['foes'] if f['k'].startswith('boss')},open('sites_boss.json','w'))
for e in ERR: print('  迷宮',e)
from collections import Counter
F=[f for s in SITES for f in s['foes'] if not f['k'].startswith('boss')]; print('拠点',len(SITES),Counter(s['kind'] for s in SITES),'敵',len(F),len(set(f['k'] for f in F)),'種 名',len([f for f in F if f.get('named')]),'主',len([1 for s in SITES for f in s['foes'] if f['k'].startswith('boss')]),'部品',sum(len(s['build']) for s in SITES))
