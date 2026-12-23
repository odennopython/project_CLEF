#!/usr/bin/env python3
"""合格した場面を、場所ごと固定する。--all は回す度に置き場を選び直すので、画で合格した場面も、次の便では別の所へ動いてしまう（便1→便2で起きた）。
  python tools/fill/kotei.py --toru <便の根> 名前,x,z …    合格した場面（部品・敵・整地）を tools/fill/kotei.json に写し取る
  python tools/fill/kotei.py                             kotei.json の場面を元の場所へ戻す。重なる場面・仕事・形は外す。kumi.py の後、--tsugi の前に回す"""
import sys,os,json,math,glob; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../..'); K=HERE+'/kotei.json'; REG=ROOT+'/design/regions/'
def own(G,S):      # 整地の行を、いちばん近い場面へ分ける
    o={}
    for g in G:
        if 'x' not in g: continue
        d,i=min((math.hypot(g['x']-s['x'],g['z']-s['z']),i) for i,s in enumerate(S)); d<max(45,S[i]['r']+12) and o.setdefault(i,[]).append(g)
    return o
def toru(root,L):
    P=json.load(open(K)) if os.path.exists(K) else []
    for q in L:
        n,x,z=q.split(','); x,z=float(x),float(z)
        for f in glob.glob(root+'/design/regions/*_ume.json'):
            J=json.load(open(f)); S=J['sites']; i=next((i for i,s in enumerate(S) if s.get('sc')==n and math.hypot(s['x']-x,s['z']-z)<3),None)
            if i is None: continue
            P=[p for p in P if math.hypot(p['site']['x']-x,p['site']['z']-z)>3]; P.append(dict(reg=os.path.basename(f)[:-9],site=S[i],ground=own(J.get('ground',[]),S).get(i,[]))); print('取った',n,S[i]['id'],'部品',len(S[i]['build']),'敵',len(S[i]['foes']),'整地',len(P[-1]['ground'])); break
        else: print('見つからない',n)
    json.dump(P,open(K,'w'),ensure_ascii=False,indent=0)
def modosu():
    P=json.load(open(K)); J={f:json.load(open(f)) for f in glob.glob(REG+'*_ume.json')}
    for n,p in enumerate(P):
        s=p['site']; s['id']=f"ume_{p['reg']}_k{n}"; cut=[]
        for f,j in J.items():
            if '_hashi_' in f: 
                for t in j['sites']:
                    if math.hypot(t['x']-s['x'],t['z']-s['z'])<s['r']+10: print('注意：橋が近い',t['id'])
                continue
            bad=[i for i,t in enumerate(j['sites']) if t['id']==s['id'] or (math.hypot(t['x']-s['x'],t['z']-s['z'])<(.8*(t['r']+s['r']) if t.get('build') else 8))]
            if bad: g=own(j.get('ground',[]),j['sites']); rm=[id(q) for i in bad for q in g.get(i,[])]; j['ground']=[q for q in j.get('ground',[]) if id(q) not in rm]; cut+=[j['sites'][i].get('sc','?') for i in bad if j['sites'][i]['id']!=s['id']]; j['sites']=[t for i,t in enumerate(j['sites']) if i not in bad]
        j=J[REG+p['reg']+'_ume.json']; have=[json.dumps(q) for q in j['ground']]; j['sites'].append(s); j['ground']+=[q for q in p['ground'] if json.dumps(q) not in have]; print('戻した',s['sc'],(s['x'],s['z']),'外した',cut)
    for f,j in J.items(): json.dump(j,open(f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(f+'.t',f)
if __name__=='__main__':
    if '--toru' in sys.argv: i=sys.argv.index('--toru'); toru(sys.argv[i+1],sys.argv[i+2:])
    elif os.path.exists(K): modosu()
