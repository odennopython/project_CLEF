"""便に入れる前の調べ：渡された拠点の形と、始まりの島の地面が動いていない事。 shiraberu.py <本物の根> <焼く場所>"""
import sys,json,glob,os,math,collections
import numpy as np
C,T=[os.path.realpath(q) for q in sys.argv[1:3]]
HONMONO=os.path.realpath(os.path.dirname(os.path.abspath(__file__))+'/../../../..')
if T in(C,HONMONO,'/home/user/project_CLEF/choso') or os.path.exists(T+'/.git'): print('止めた：二つ目の道が本物を指している。ここは焼く場所の写しだけに使う（何も消していない）'); sys.exit(4)
bad=[]; note=[]
a=np.load(C+'/build/world.npz'); b=np.load(T+'/build/world.npz'); j,i=np.s_[(1700+2560)//2:(2260+2560)//2],np.s_[(-1340+2560)//2:(-1000+2560)//2]
if a['h'].shape!=b['h'].shape: print('便を止める：world.npz の大きさが違う',b['h'].shape); sys.exit(4)
if not np.isfinite(b['h']).all(): bad.append('高さに数でない物がある')
d=np.abs(a['h'].astype(float)-np.nan_to_num(b['h']))
if d[j,i].max()>.005: q=np.argwhere(d[j,i]>.005)[0]; bad.append(f'始まりの島の地面が動いた：最大{d[j,i].max():.2f}m、例 世界({(q[1]+i.start)*2-2560},{(q[0]+j.start)*2-2560})')
if d.max()>0: note.append(f'地形が動いた所 {int((d>.05).sum()*4)}m2、最大{d.max():.1f}m')
K=json.load(open(T+'/design/kit.json'))['modules']; E=json.load(open(T+'/game/assets/env.json')); ids=collections.Counter(); st=[]
SEI=['shima','shio','ashi','oto','kuro','sake','shimo']
for f in glob.glob(T+'/design/regions/*.json'):   # 試しに書かれた物は載せない（焼く場所の写しから外す）
    b=os.path.basename(f)[:-5]
    if b not in SEI and not(b.split('_')[0] in SEI and b.endswith('_ume')): os.remove(f); note.append('便に載せない '+b)
for f in sorted(glob.glob(T+'/design/regions/*.json')):
    n=os.path.basename(f)
    try: g=json.load(open(f))
    except Exception as e: bad.append(f'{n} が読めない {e}'); continue
    if not isinstance(g,dict) or 'sites' not in g: continue
    if '_ume' in n:   # 始まりの島の枠に入った場面は、焼く場所の写しからだけ外す
        isl=lambda s:-1340<s.get('x',0)<-1000 and 1700<s.get('z',0)<2260
        out=[s.get('id') for s in g['sites'] if isl(s)]
        if out: g['sites']=[s for s in g['sites'] if not isl(s)]; json.dump(g,open(f,'w'),ensure_ascii=False,separators=(',',':')); note.append(f'{n} 始まりの島の枠に入った場面を外した {out}')
    if 'id' not in g: bad.append(f'{n} に地方の id が無い')
    for s in g['sites']:
        ids[s.get('id')]+=1
        if any(k not in s for k in('id','x','z')): bad.append(f'{n} 拠点に id・x・z が無い {str(s)[:80]}'); continue
        if '_ume' in n:
            st.append(s)
            if -1340<s['x']<-1000 and 1700<s['z']<2260: bad.append(f'{n} {s["id"]} が始まりの島の中にある（島の埋めは bin/ から）')
            for k in('build','foes','items','gates','lights'):
                for q in s.get(k) or []:
                    if not all(isinstance(q.get(c),(int,float)) and math.isfinite(q[c]) for c in('x','z')): bad.append(f'{n} {s["id"]} の {k} に x,z が無い {str(q)[:70]}'); break
                    if math.hypot(q['x'],q['z'])>400: bad.append(f'{n} {s["id"]} の {k} が拠点から400mより遠い（差でなく世界座標で書いていないか）'); break
            for q in s.get('build') or []:
                if q['m'] not in K and q['m'] not in E: note.append(f'{n} 無い部品 {q["m"]}')
dup=[k for k,v in ids.items() if v>1]
if dup: bad.append(f'同じ id の拠点 {dup[:8]}')
print('埋めの拠点',len(st),'置き物',sum(len(s.get('build') or []) for s in st),'敵',sum(len(s.get('foes') or []) for s in st),'｜'.join(sorted(set(note))[:12]))
if bad: print('便を止める：'); [print('  ×',v) for v in bad[:20]]; sys.exit(4)
