#!/usr/bin/env python3
"""置き終えた後の手入れ。手で直していた二つを、毎回同じように通す。
  python tools/fill/teire.py kasanari     同じ仕事は200m以内に二つまで（地方の境をまたいで数える）。超えた所は、いちばん混んだ物から外す。miseru.py の最後で必ず通る
  python tools/fill/teire.py uki          *_ume.json の部品で、整地した地面から0.3m以上離れた物を地面へ下ろす。fill.py --tsugi の最後で必ず通る（二度回しても動かない）
  python tools/fill/teire.py shina [regions の道] [--te]   品の番号の重なりを直す　／　kaburi [regions の道]   重なりがあれば止まる（焼く前の検査）
下ろさない物：吊り橋・綱・灯の列・蓮の葉・舟台の上の舟・物の上に載った物。"""
import sys,os,json,glob,math,collections; import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.dirname(HERE),HERE]; ROOT=os.path.abspath(HERE+'/../..'); REG=ROOT+'/design/regions/'
def save(p,J): json.dump(J,open(p+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(p+'.t',p)
def kasanari(R=200,mx=2):
    F={f:json.load(open(f)) for f in sorted(glob.glob(REG+'*_yuku_ume.json'))}; g=collections.defaultdict(list); out=collections.Counter()
    for f,J in F.items():
        for q in J['sites']: g[q['sc']].append((f,q))
    for k,L in g.items():
        while L:
            c=[sum(math.hypot(a['x']-b['x'],a['z']-b['z'])<R for _,b in L) for _,a in L]; i=max(range(len(L)),key=lambda i:c[i])
            if c[i]<=mx: break
            f,q=L.pop(i); F[f]['sites'].remove(q); out[k]+=1
    if out: [save(f,J) for f,J in F.items()]
    print('同じ仕事の重なり　外した',sum(out.values()),dict(out))
TSURU=('bridge','lily_pads','lantern_string','rope','chain_line','boat','beacon_mark','cliff_','hang','net_','line')
def uki(h=None,lim=.3,write=1):
    import fill; from scipy.spatial import cKDTree
    if h is None: h=np.load(ROOT+'/build/world_tsugi.npz')['h']
    K=json.load(open(ROOT+'/design/kit.json'))['modules']
    def H(x,z): u,v=np.clip((np.asarray(x)+2560)/2,0,2559.99),np.clip((np.asarray(z)+2560)/2,0,2559.99); i,j=u.astype(int),v.astype(int); f,g=u-i,v-j; return (h[j,i]*(1-f)+h[j,i+1]*f)*(1-g)+(h[j+1,i]*(1-f)+h[j+1,i+1]*f)*g
    J={f:json.load(open(f)) for f in sorted(glob.glob(REG+'*_ume.json'))}; P=[]; gu,gv=np.meshgrid([-1,-.5,0,.5,1],[-1,-.5,0,.5,1])
    for f,j in J.items():
        for s in j['sites']:
            y0=float(H(s['x'],s['z']))
            for b in s.get('build') or []:
                z=(K.get(b['m']) or {}).get('size')
                if not z: continue
                k,a=b.get('s',1),b.get('a',0); x,q=s['x']+b['x'],s['z']+b['z']; w,d=z[0]*k*.42,z[2]*k*.42; u,v=gu*w,gv*d; X,Z=x+u*math.cos(a)+v*math.sin(a),q-u*math.sin(a)+v*math.cos(a); Y=(y0+b['y'] if b.get('y') is not None else float(H(x,q))-b.get('sink',0))+u*math.tan(b.get('rz',0))-v*math.tan(b.get('rx',0)); P.append((x,q,float((Y-H(X,Z)).min()),float(Y.mean()),max(w,d),z[1]*k,b,s,f))
    if not P: print('浮いた物　調べる部品が無い'); return 0
    T=cKDTree(np.array([p[:2] for p in P])); L=[]
    for i,p in enumerate(P):
        if p[2]<lim or p[6].get('y') is None or any(t in p[6]['m'] for t in TSURU): continue
        if any(j!=i and P[j][4]+.6>math.hypot(P[j][0]-p[0],P[j][1]-p[1]) and P[j][3]-.3<p[3]<=P[j][3]+P[j][5]+.5 and P[j][5]>p[2]*.5 for j in T.query_ball_point(p[:2],18)): continue
        L.append(p)
    for p in L: p[6]['y']=round(p[6]['y']-p[2]-.02,2)
    if L and write: [save(f,J[f]) for f in {p[8] for p in L}]
    print('浮いた物　下ろした',len(L),[(p[6]['m'],p[7]['id'],round(p[2],2)) for p in sorted(L,key=lambda p:-p[2])[:8]]); return len(L)
def shina(root=ROOT,D=None,tegumi=0):
    """品の番号の重なりを直す：同じ番号が二つあると、片方を拾った時にもう片方も消える。後の方を、場面の番号に合わせて付け直す。手で組んだ場所は書き出すだけ（--te を付けると、それも直す）"""
    D=D or root+'/design/regions'; seen={}; n=0; te=[]
    for p in sorted(glob.glob(D+'/*.json'),key=lambda p:p.endswith('_ume.json')):
        J=json.load(open(p)); c=0
        for s in J.get('sites',[]) if isinstance(J,dict) else []:
            for i in s.get('items') or []:
                if i['id'] in seen:
                    if not p.endswith('_ume.json') and not tegumi: te.append((i['id'],seen[i['id']],s['id'])); continue
                    k=0
                    while f"{s['id']}_h{k}" in seen: k+=1
                    i['id']=f"{s['id']}_h{k}"; c+=1
                seen[i['id']]=s['id']
        if c: save(p,J); n+=c
    print('品の番号　付け直した',n,'手組みの重なり（直していない）',te); return te
def kaburi(D):
    """焼く前の検査：品の番号に重なりがあれば止まる"""
    c=collections.defaultdict(list)
    for p in sorted(glob.glob(D+'/*.json')):
        J=json.load(open(p))
        for s in J.get('sites',[]) if isinstance(J,dict) else []:
            for i in s.get('items') or []: c[i['id']].append(s['id'])
    d={k:v for k,v in c.items() if len(v)>1}
    if d: sys.exit(f'品の番号が重なっている {len(d)}：{list(d.items())[:8]}　tools/fill/teire.py shina <道> --te で直す')
    print('品の番号　重なり 0 /',len(c))
if __name__=='__main__': (lambda a:shina(D=a[0] if a else None,tegumi='--te' in sys.argv) if sys.argv[1]=='shina' else kaburi(a[0] if a else REG))([a for a in sys.argv[2:] if a[0]!='-']) if sys.argv[1] in('shina','kaburi') else {'kasanari':kasanari,'uki':uki}[sys.argv[1]]()
