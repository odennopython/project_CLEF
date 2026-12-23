import json,re,itertools,collections
S=json.load(open('/home/user/project_CLEF/choso/design/regions/kuro.json'))['sites']
O=[]; import glob
for f in glob.glob('/home/user/project_CLEF/choso/design/regions/*.json'):
    if 'kuro' not in f: O+=json.load(open(f))['sites']
def gram(s): s=re.sub(r'[\s、。・「」『』（）()]','',s or ''); return {s[i:i+2] for i in range(len(s)-1)}
jac=lambda a,b:len(a&b)/max(1,len(a|b))
for k,l in(('idea',.3),('hook',.35),('story',.33)):
    G=[(s['id'],gram(s[k])) for s in S]; P=[(o['id'],gram(o.get(k) if isinstance(o.get(k),str) else '')) for o in O]
    r=sorted(((round(jac(a[1],b[1]),2),a[0],b[0]) for a,b in itertools.chain(itertools.combinations(G,2),itertools.product(G,P))),reverse=True)[:4]; print(k,r)
print('beats',sorted(((round(jac(gram(a),gram(b)),2),x,y) for (x,a),(y,b) in itertools.combinations([(s['id'],''.join(b['see'] for b in s['beats'])) for s in S],2)),reverse=True)[:3])
print('潮の文が似る',[(s['id'],round(jac(gram(s['tide']['low']),gram(s['tide']['high'])),2)) for s in S if jac(gram(s['tide']['low']),gram(s['tide']['high']))>.6])
c=collections.Counter((tuple(sorted(s['patterns'])),tuple(sorted(f['k']+(f.get('tide') or '') for f in s['foes'])),s['kind']) for s in S if s['foes']); print('四つ組の重複',[k for k,v in c.items() if v>1])
c=collections.Counter(p for s in S for p in s['patterns']); print(c); print('文中の制服',[ (s['id'],m) for s in S for m in re.findall('騎士|司教|兵|巨人|鳶|蛇',json.dumps(s,ensure_ascii=False))][:20])
c=collections.Counter(i['name'] for s in S for i in s['items']); print([k for k,v in c.items() if v>1]); ids=collections.Counter(i['id'] for s in S for i in s['items']); print([k for k,v in ids.items() if v>1])
print('beatsの敵名',[(s['id'],m) for s in S for m in re.findall('硝子蜂|蜂',''.join(b['see']+b['hear'] for b in s['beats'])) if not any(f['k'] in('kuro_hachi','boss_kuro_hachinosu') for f in s['foes'])])
b=[len(s['build']) for s in S if s['kind'] in('field','camp')]; print('field/camp 部品',min(b),sum(b)/len(b),max(b)); print('10未満',[(s['id'],len(s['build'])) for s in S if s['kind'] in('field',) and len(s['build'])<10])
