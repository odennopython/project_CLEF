"""世界の品と主を、選んだ武具に結ぶ。強い物ほど、主・強い敵・頂・高い所・隠れた所へ。
元は game/assets/world/index.json（いま世界に出ている品そのもの）。だから、世界を焼き直したら必ず pack.py を回し直す。
地方の設計は書き換えない。表に無い品は game/js/gear.js の what() が鍛え石か貝にする。"""
import json,glob,os,math,hashlib,zlib,numpy as np
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../game/assets/world/')
GOAL={'boss_salt':'shio','boss_ashi_orusu':'ashi','boss_oto_mizukagami':'oto','boss_kuro_kagura':'kuro','boss_sake_uro':'sake','boss_shimo_shigure':'shimo'}   # 六つの地の大きな主（guide.js）
KD={'boss':.18,'secret':.16,'legacy':.12,'dungeon':.12,'vista':.10}; STRONG={'elite','giant','knight','chamberknight','reedknight','hammerer','headsman','millback','cliffeater'}
TOP=('頂','塔','鐘楼','断崖','崖の','梯子','物見','尖','巣'); HARD=('強い者','大きな者','山城','隠れ家')
PER=9; CHARMS=3   # 一つの地方に置く武器の数、護符一つを置く数（行ける所を広げる物は＋1）
h=lambda s:int(hashlib.md5(s.encode()).hexdigest()[:8],16)/2**32
def ground():
    N=2561; b=np.frombuffer(zlib.decompress(open(G+'height.bin','rb').read(),-15),np.uint8); n2=N*N; z=b[:n2].astype(np.int64)|(b[n2:2*n2].astype(np.int64)<<8); d=(z>>1)^-(z&1); H=(np.cumsum(np.cumsum(d.reshape(N,N),0),1)&65535)*640/65535-64
    S=np.pad(np.cumsum(np.cumsum(H,0),1),((1,0),(1,0))); R=30; i=np.arange(N); a=np.clip(i-R,0,N); c=np.clip(i+R+1,0,N); M=(S[np.ix_(c,c)]-S[np.ix_(a,c)]-S[np.ix_(c,a)]+S[np.ix_(a,a)])/np.outer(c-a,c-a)
    return lambda x,z:(float(H[min(N-1,max(0,round((z+2560)/2))),min(N-1,max(0,round((x+2560)/2)))]),float(M[min(N-1,max(0,round((z+2560)/2))),min(N-1,max(0,round((x+2560)/2)))]))
def place(W,CH):
    from pick import WEAPON,GOALDROP,START,WIDE,ADD
    hm=ground(); items=[]; boss=[]; seen=set()
    for s in json.load(open(G+'index.json'))['sites']:
        id=s['id']; rg=(id[4:] if id.startswith('ume_') else id).split('_')[0]; fo=s.get('foes') or []; nm=str(s.get('sc',''))+str(s.get('name',''))
        if rg not in ('shio','ashi','oto','kuro','sake','shimo','shima'): continue
        b=[x for x in fo if x['k'].startswith('boss')]; st=.25*bool(b)+.12*any(x.get('named') for x in fo)+.10*any(x['k'] in STRONG for x in fo)+min(.10,len(fo)*.015)+.08*any(t in nm for t in TOP)+.10*any(t in nm for t in HARD)+KD.get(s['kind'],0)
        for x in b: boss.append({'k':x['k'],'r':rg,'x':s['x'],'z':s['z']})
        for i in s.get('items') or []:
            if i['id'] in seen or i['kind'] not in('weapon','charm') and not (i['kind']=='echo' and s['kind']=='fill'): continue
            seen.add(i['id']); x,z=s['x']+i['x'],s['z']+i['z']; y,m=hm(x,z); items.append({'id':i['id'],'kind':i['kind'],'name':i.get('name',''),'r':rg,'site':s.get('name') or s.get('sc') or id,'x':x,'z':z,'s':st+min(.30,max(0,y-m)/50)+min(.2,max(0,i.get('y') or 0)/40)+.0001*h(i['id'])})
    L=sorted(items,key=lambda i:i['s'])
    for n,i in enumerate(L): i['q']=n/max(1,len(L)-1)
    T={}; log=[]; pos={}; far=lambda key,i,d:all(math.hypot(i['x']-x,i['z']-z)>=d for x,z in pos.get(key,[]))
    def put(i,v,key): T[i['id']]=v; pos.setdefault(key,[]).append((i['x'],i['z'])); pos.setdefault(v[0],[]).append((i['x'],i['z']))
    for iid,v in START.items():
        i=next((q for q in items if q['id']==iid),None)
        if i: put(i,v,v[1])
        else: log.append('始めの島の品が無い '+iid)
    free=[w for w in WEAPON if w not in GOALDROP.values() and w!='hyouchaku']; want=lambda id:min(.99,.62+W[id]['tier']*.07)   # 段1で上から三割、段5で一番上
    # 名の同じ品（手で作った場所に、その武器の話がある）を先に
    for id in free:
        c=[i for i in items if i['kind']=='weapon' and i['id'] not in T and i['name']==W[id]['name'] and i['r']!='shima']
        if c: put(max(c,key=lambda i:i['s']),['w',id],id)
    # どの地方にも PER 本。まだ少ない武器から、互いに 220m 以上離し、同じ武器は 1200m 以上離す
    for k in range(PER):
        for rg in ('shio','ashi','kuro','oto','sake','shimo'):
            if sum(1 for i in items if i['r']==rg and T.get(i['id'],[''])[0]=='w')>=PER: continue
            pool=[i for i in items if i['r']==rg and i['id'] not in T and i['q']>.55 and far('w',i,220) and (i['kind']=='weapon' or i['q']>.96)]
            if not pool: log.append('武器の置き場が無い '+rg); continue
            for w in sorted(free,key=lambda w:(len(pos.get(w,[])),h(w+rg+str(k)))):
                c=[i for i in pool if far(w,i,1200)]
                if c: put(min(c,key=lambda i:abs(i['q']-want(w))),['w',w],w); break
    # 護符：行ける所を広げる物（WIDE）は四つの地に、他は三つの地に
    ids=list(WIDE)+[c for c in CH if c not in WIDE]
    for turn in range(CHARMS+1):
        for id in ids:
            if turn==CHARMS and id not in WIDE or len(pos.get(id,[]))>turn: continue
            c=[i for i in items if i['kind']=='charm' and i['id'] not in T and i['r']!='shima' and far(id,i,1100)]; c=[i for i in c if far('c',i,170)] or c
            if turn==0: c=[i for i in c if i['r']==CH[id].get('region')] or c
            if c: put(min(c,key=lambda i:abs(i['q']-(.55+.42*h(id+str(turn))))),['c',id],id)
    # 余り：武器は鍛え石（良い所ほど多い）、護符は半分が鍛え石、残りが息の貝・命の貝
    for i in items:
        if i['id'] in T or i['kind']=='echo': continue
        T[i['id']]=['stone',1+(i['q']>.85)+(i['q']>.97)] if i['kind']=='weapon' or h(i['id']+'k')>.5 else ['st' if h(i['id'])<.5 else 'hp',1]
    # 主：六つの地の大きな主は、その地で一番の武器。ほかの主のうち二十人が武器を持つ。残りは鍛え石三つ
    B={}; two=sorted((w for w in free),key=lambda w:h(w+'b'))
    for b in sorted(boss,key=lambda b:h(b['k'])):
        if b['k'] in B: continue
        if b['k'] in GOAL: B[b['k']]=['w',GOALDROP[GOAL[b['k']]]]; continue
        c=[w for w in two if far(w,b,700)] if b['r']!='shima' else []
        if c: w=max(c,key=lambda w:(W[w]['region']==b['r'])); two.remove(w); B[b['k']]=['w',w]; pos.setdefault(w,[]).append((b['x'],b['z']))
        else: B[b['k']]=['stone',3]
    B['boss_oldrek']=['w',GOALDROP['shima']]; T['$add']=ADD; N={}
    for k,v in T.items():
        if k!='$add': N[v[0]]=N.get(v[0],0)+1
    R={r:sum(1 for i in items if i['r']==r and T.get(i['id'],[''])[0]=='w') for r in ('shima','shio','ashi','oto','kuro','sake','shimo')}
    for id in WEAPON: log.append(f"{W[id]['name']}："+'、'.join(f"{i['r']} {i['site']}({i['q']:.2f})" for i in items if T.get(i['id'])==['w',id])+'　主 '+'、'.join(k for k,v in B.items() if v==['w',id]))
    return T,B,f'品 {N}　主 {len(B)}　地方ごとの武器 {R}\n'+'\n'.join(log)
