"""ほかの班の便（../bin/*.json）を拠点へ載せる。書き方は ../bin/README.md。毎回、前に載せた物（bn の印）を外してから入れ直す。外した物は R['bin_out'] に控えて、次の便で戻す"""
import json,glob,os,math
import numpy as np
from scipy.ndimage import map_coordinates
D=os.path.dirname(os.path.abspath(__file__))+'/../bin/'; KEYS=('build','foes','life','lights','items','gates','inside','sprouts','doors')
def main(R,CX,CZ,at,H):
    from land import ROOT,X0,Z0,SX,SZ; import hama as Hm
    Wd=np.load(ROOT+'/build/world.npz')['h']; S={s['id']:s for s in R['sites']}
    def gr(x,z):
        l,m=x-CX,z-CZ
        if X0+5<l<X0+SX-5 and Z0+5<m<Z0+SZ-5: return float(at(H,l,m))
        if Hm.X0+5<l<Hm.X0+Hm.SX-5 and Hm.Z0+5<m<Hm.Z0+Hm.SZ-5: return float(Hm.at(Hm.H,l,m))
        return float(map_coordinates(Wd,[[(z+2560)/2],[(x+2560)/2]],order=1)[0])
    for s in R['sites']:
        for k in KEYS:
            if k in s: s[k]=[q for q in s[k] if not(isinstance(q,dict) and q.get('bn'))]
    for i,k,q in R.pop('bin_out',[]): S[i][k].append(q)
    out=[]
    for f in sorted(q for q in glob.glob(D+'*.json') if not q.endswith('_kit.json')):
        n=os.path.basename(f)[:-5]; J=json.load(open(f)); a=o=0
        for r in J.get('out',[]):
            s=S[r['site']]; hit=[q for q in s['build'] if math.hypot(s['x']+q['x']-r['x'],s['z']+q['z']-r['z'])<=r.get('r',1) and ('m' not in r or q['m']==r['m']) and not q.get('bn')]
            for q in hit: s['build'].remove(q); out.append([r['site'],'build',q]); o+=1
            if not hit: print('  ×',n,'外す物が見つからない',r)
        for i,g in J.get('add',{}).items():
            s=S[i]; y0=gr(s['x'],s['z'])
            for k,L in g.items():
                assert k in KEYS,(n,'知らない欄',k)
                for q in L:
                    q=dict(q,bn=n); q['x']=round(q['x']-s['x'],3); q['z']=round(q['z']-s['z'],3)
                    if 'x2' in q: q['x2']=round(q['x2']-s['x'],3); q['z2']=round(q['z2']-s['z'],3)
                    if k=='foes' and isinstance(q.get('job'),dict):      # 仕事の場所も世界座標で来る。直さないと、拠点の座標が二重に足されて海へ飛ぶ
                        j=q['job']=dict(q['job']); rel=lambda v:[round(v[0]-s['x'],3),round(v[1]-s['z'],3),*v[2:]]
                        for u in('at','pile','fire','well'):
                            if u in j: j[u]=rel(j[u])
                        if 'path' in j: j['path']=[rel(v) for v in j['path']]
                    if q.get('y') is not None: q['y']=round(q['y']-(gr(q['x']+s['x'],q['z']+s['z']) if k in('lights','life') else y0),3)
                    s.setdefault(k,[]).append(q); a+=1
        for i,g in J.get('set',{}).items():
            for k,v in g.items():
                if isinstance(v,dict) and 'x' in v: v=dict(v,x=round(v['x']-S[i]['x'],3),z=round(v['z']-S[i]['z'],3))
                S[i][k]=v
        print('便',n,'足した',a,'外した',o)
    if out: R['bin_out']=out
