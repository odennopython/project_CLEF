import json,glob,os,re,sys
S=os.path.dirname(os.path.abspath(__file__)); R=S+'/../../../'
T={'打':'strike','薙':'sweep','突':'thrust','掴':'grab','射':'shot','域':'area','輪':'ring','噛':'bite','叫':'call'}
REG=['shio','ashi','oto','kuro','sake','shimo']
K=['id','name','regions','body','size','silhouette','role','asks','attacks','idle','relations','tide','sound','weak','drops']
foes=[]
for f in sorted(glob.glob(S+'/[0-9]_*.txt')):
    for l in open(f).read().split('\n'):
        if not l.strip(): continue
        p=l.split('|'); assert len(p)==15,l[:60]; d=dict(zip(K,p)); d['common']=f[len(S)+1]=='0'
        d['regions']=(['shima']+REG if d['regions']=='*' else d['regions'].split(',')); d['native']=None if d['common'] else d['regions'][0]; d['size']=float(d['size'])
        A=[]
        for a in d['attacks'].split(';'):
            m=re.match(r'(\S+) (\S) ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) (\d+) (.+?)→(.+)$',a.strip()); assert m,(d['id'],a)
            n,t,w,ai,ac,r,dm,te,an=m.groups(); A.append(dict(name=n,type=T[t],wind=float(w),aim=float(ai),act=float(ac),rec=float(r),dmg=int(dm),tell=te,answer=an))
        d['attacks']=A; d['relations']=[dict(zip(('to','how'),x.split(':',1))) for x in d['relations'].split(';')]; d['drops']=d['drops'].split('・'); foes.append(d)
# 地方班が design/bosses/<地方>.json に書いた固有の敵を取り込む（書式が揃っている物だけ。欠けは報告する）
NEED=['id','name','body','size','silhouette','role','asks','attacks','idle','relations','tide','sound','weak','drops']; have={d['id'] for d in foes}; skip=[]
for r in REG:
    p=R+f'design/bosses/{r}.json'
    if not os.path.exists(p): continue
    j=json.load(open(p))
    for f in (j.get('native_foes') or j.get('foes') or []):
        f=dict(f); f['id']=f.get('id') or f.get('k'); miss=[k for k in NEED if not f.get(k)]
        if f['id'] in have: continue
        if miss: skip.append((f['id'],'欠け：'+'・'.join(miss))); continue
        d={k:f[k] for k in NEED}; d['relations']=[q if isinstance(q,dict) else dict(zip(('to','how'),str(q).split(':',1))) for q in d['relations']]; d.update(common=False,native=r,regions=[r],by=f'{r}班'); foes.append(d); have.add(d['id'])
for q in skip: print('取り込めない',*q)
IMPL=json.load(open(S+'/impl.json')) if os.path.exists(S+'/impl.json') else {}
cj=sorted(glob.glob(R+'game/js/creatures*.js'))
if cj: # 素材まで揃っている獣だけを「動く」とする
    for m in re.finditer(r"^\s*def\('(\w+)', \{(?:\s*asset: '?(\w+)'?)?", ''.join(open(p).read() for p in cj), re.M):
        if m.group(2)=='null' or all(os.path.exists(R+f'game/assets/chars/{m.group(2) or "c_"+m.group(1)}{e}') for e in ('.bin','.json','_color.webp','_normal.webp','_orm.webp')): IMPL[m.group(1)]='js/creatures.js'
for d in foes: d['impl']=IMPL.get(d['id']); d['state']='candidate' if d['impl'] else 'paper'
out=dict(version=1,note='敵の図鑑（正）。敵は、海に葬る人々の仕事と、その傍で生きる物から作る（docs/22 §6 の18〜20）。idle が仕事の理由。元は tools/beasts/zukan/*.txt、書き出しは gen.py。数字は秒。wind=始まりから判定まで、aim=追尾の終わりから判定まで、act=判定の長さ、rec=判定の後の隙。common は複数の地方に出る。state は paper（紙だけ）/ candidate（動く。審査前）/ ready（審査役だけが付ける）',units='m, s',regions=REG,foes=foes)
json.dump(out,open(R+'design/bestiary.json','w'),ensure_ascii=False,indent=1); print(len(foes),'kinds')
