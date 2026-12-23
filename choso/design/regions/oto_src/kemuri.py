"""手置きの拠点に、火と煙の元（炉の煙突・竈・焚き火・坩堝）があるのに煙が無かった。拠点ごとに一本、一番煙らしい元から上げる（二度回しても同じ）"""
import json,os,collections
C=os.path.abspath(os.path.dirname(__file__)+'/../../..'); K=json.load(open(C+'/design/kit.json'))['modules']; c=collections.Counter()
J_=[('chimney',34,1.),('ro_entotsu',28,1.),('foundry',26,.95),('v_kamado',20,.9),('mura_kamado',20,.9),('smokehut',16,.95),('campfire',16,.1),('hearth_pot',14,.2),('crucible',16,.8),('firepan',12,.8)]
for r in('oto','kuro'):
    P=f'{C}/design/regions/{r}.json'; J=json.load(open(P)); n=0
    for s in J['sites']:
        L=s.get('life') or []
        if any(l.get('k')=='smoke' for l in L) or s.get('kind')=='boss': continue
        for m,h,top in J_:
            b=next((b for b in s.get('build') or [] if b['m']==m and b.get('s',1)>=.6 and not b.get('tide')),None)
            if b is None: continue
            y=round(K[m]['size'][1]*b.get('s',1)*top+(b.get('y') or 0 if b.get('y') is None else 0),2); q=dict(k='smoke',x=b['x'],z=b['z'],y=max(.6,y),h=h,s=round(h/9,2))
            if b.get('y') is not None: q['gy']=b['y']      # 段の上に在る元は、拠点の芯からの高さで
            s['life']=L+[q]; n+=1; c[(r,m)]+=1; break
    json.dump(J,open(P+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(P+'.t',P); print(r,'煙を上げた拠点',n,'/',len(J['sites']))
print(dict(c))
