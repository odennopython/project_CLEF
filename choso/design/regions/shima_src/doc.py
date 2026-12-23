"""docs/regions/shima.md を書き出す。文は手書き、数と場面の一覧は shima.json と build/walk_density.json から"""
import json,os
H=os.path.dirname(os.path.abspath(__file__)); R=json.load(open(H+'/../shima.json')); W=json.load(open(H+'/../../../build/walk_density.json'))['res']['shima']; K=json.load(open(H+'/../../kit_requests/shima.json'))['modules']
n=sum(len(s['build']) for s in R['sites']); nv=sum(len(s['vignettes']) for s in R['sites']); nf=sum(len(s['foes']) for s in R['sites']); p=lambda v:f'{v:.0%}'
T=open(H+'/doc_head.md').read().format(ns=len(R['sites']),nv=nv,n=n,nf=nf,r8=p(W['road8_empty']),r20=f"{W['road20_med']:.0f}",r20e=p(W['road20_empty']),k40=f"{W['road40_kinds']:.0f}",gm=f"{W['gap_med']:.0f}",gx=f"{W['gap_max']:.0f}",f20=p(W['field20_empty']),room=p(W['room_empty']),p10=f"{W['site_parts_p10']:.0f}",pm=f"{W['site_parts_med']:.0f}",kinds=W['kinds'],own=W['own_kinds'],mono=p(W['mono']),dup=p(W['dup']),tone=p(W['tone']),nk=len(K),nc=sum(q['count'] for q in K),n1=sum(q['priority']==1 for q in K))
T+='\n## 拠点と場面の一覧\n場面は「誰が — 跡」。この文は遊び手に見せない。部品の数は今ある物だけ。\n'
for s in R['sites']:
    T+=f"\n### {s['name']}（部品 {len(s['build'])}・敵 {len(s['foes'])}）\n狙い：{s['idea']}\n\n"+''.join(f"- **{v['who']}** — {v['line']}{'　〔'+'・'.join(v['tags'])+'〕' if v.get('tags') else ''}\n" for v in s['vignettes'])
open(H+'/../../../docs/regions/shima.md','w').write(T); print(len(T))
