"""docs/regions/shio.md を作る。文は手書き、表と数は JSON と検査の記録から"""
import json,os,re,collections,sys
R='/home/user/project_CLEF/choso/';D=json.load(open(R+'design/regions/shio.json'));B={b['id']:b for b in json.load(open(R+'design/bosses/shio.json'))['bosses']};KN={f['id']:f['name'] for f in json.load(open(R+'design/bestiary.json'))['foes']}
S=D['sites'];rd=lambda f:open(f).read() if os.path.exists(f) else ''
def foes(s):
    c=collections.Counter(KN.get(f['k'],f['k']) for f in s['foes'] if not f['k'].startswith('boss'));b=[B[f['k']]['name'] for f in s['foes'] if f['k'] in B]+['灯守（boss_salt）' for f in s['foes'] if f['k']=='boss_salt'];return '・'.join([f'**{x}**' for x in b]+[k+(f'×{v}' if v>1 else '') for k,v in c.items()]) or '—'
def tab(L):
    o=['| 拠点 | ここだけの考え | 引き潮 → 満ち潮 | 相手 |','|---|---|---|---|']
    for s in L:t=s['tide'];o.append(f"| **{s['name']}** `{s['id'][5:]}` ({s['x']},{s['z']}) | {s['idea']} | {(t['low']+' → '+t['high']) if t else '変わらない'} | {foes(s)} |")
    return '\n'.join(o)
g=lambda f:[s for s in S if f(s)]
isb=lambda s:any(f['k'].startswith('boss') for f in s['foes'])
big=g(lambda s:s['kind'] in('legacy','dungeon'));bells=g(lambda s:s['kind']=='bell');bs=g(lambda s:s['kind']=='boss');rest=g(lambda s:s not in big and s not in bells and s not in bs)
road=[s for s in rest if '_m_' not in s['id']];small=[s for s in rest if '_m_' in s['id']]
bt=['| 主 | 場所 | この主だけの問い | 斬らない答え |','|---|---|---|---|']+[f"| {b['name']} `{b['id']}` | {b['site'][5:]} | {b['asks']} | {b.get('noncombat') or '—'} |" for b in B.values()]
T=open('doc_head.md').read();E_=open('doc_tail.md').read()
nt=sum(1 for s in S if s['tide']);F=[f for s in S for f in s['foes'] if not f['k'].startswith('boss')]
num=f"拠点 {len(S)}（うち潮で役が変わる {nt}＝{100*nt//len(S)}%）、敵 {len(F)} 体・{len({f['k'] for f in F})} 種、名のある強敵 {sum(1 for f in F if f.get('named'))}、主 {len({f['k'] for s in S for f in s['foes'] if f['k'].startswith('boss')})}、鐘 {sum(1 for s in S if 'bell' in s)} 拠点、部品 {sum(len(s['build']) for s in S)}、運び {sum(len(s['beats']) for s in S)} 拍"
open(sys.argv[1] if len(sys.argv)>1 else R+'docs/regions/shio.md','w').write(T.replace('@NUM@',num)+'\n## 5. 大きな場所\n'+tab(big)+'\n\n## 6. 主の場\n'+tab(bs)+'\n\n### 主の設計（詳しくは `design/bosses/shio.json`）\n'+'\n'.join(bt)+'\n\n## 7. 鐘\n'+tab(bells)+'\n\n## 8. 道のそば\n'+tab(road)+'\n\n## 9. 小さな発見\n'+tab(small)+'\n\n'+E_)
print(num)
