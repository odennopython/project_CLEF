"""場面の一覧を docs/regions/oto_kuro_scenes.md へ書く（tools/fill/oto.py・kuro.py と、書き出した *_ume.json から）。 python scenes_doc.py"""
import sys,os,json,collections,importlib,importlib.util
C=os.path.abspath(os.path.dirname(__file__)+'/../../..'); sys.path[:0]=[C+'/tools',C+'/tools/fill']; sys.argv=['x']
sp=importlib.util.spec_from_file_location('fill',C+'/tools/fill.py'); F=importlib.util.module_from_spec(sp); sys.modules['fill']=F; sp.loader.exec_module(F)
o=['# 王都と黒砂の野を埋める場面','','`tools/fill.py oto kuro` が置く場面の一覧。場面の中身は `tools/fill/oto.py`・`kuro.py`・`okbase.py`、山の共通の場面は `yama_kyo.py`（山の班）。この表は `design/regions/oto_src/scenes_doc.py` が書く。','','書いてある事は設計で、ゲームの絵で確かめた印ではない。','']
for r,n in(('oto','段々の王都'),('kuro','黒砂の炉浜')):
    F.KIND.clear(); sys.modules.pop(r,None); importlib.import_module(r); D=json.load(open(C+f'/design/regions/{r}_ume.json'))['sites']; B=collections.defaultdict(collections.Counter); Q=collections.defaultdict(collections.Counter); N=collections.Counter()
    for s in D:
        N[s['sc']]+=1; [B[s['sc']].update([b['m']]) for b in s['build']]; [Q[s['sc']].update([f['k']]) for f in s['foes']]
    o+=[f'## {n}（場面 {len(F.KIND)}種・置いた数 {sum(v for k,v in N.items() if k in F.KIND)}、ほかに歩く出会い {sum(v for k,v in N.items() if k not in F.KIND)}）','','| 場面 | 数 | 遠くから見える物 | 起きた事 | する事 | 見返り | 敵 | 主な部品 |','|---|---|---|---|---|---|---|---|']
    for k,v in sorted(F.KIND.items(),key=lambda q:(not q[1]['mid'],q[1]['f'].__module__!='okbase',q[0])):
        o.append('| '+' | '.join(str(q).replace('|','／').replace('\n','') for q in(k+('（中）' if v['mid'] else ''),N[k],v.get('lure',''),v.get('story',''),v.get('do',''),v.get('gain',''),'・'.join(q for q,_ in Q[k].most_common(5)),'・'.join(q for q,_ in B[k].most_common(6))))+' |')
    o.append('')
open(C+'/docs/regions/oto_kuro_scenes.md','w').write('\n'.join(o)); print(len(o))
