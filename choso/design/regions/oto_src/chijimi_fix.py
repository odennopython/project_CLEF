"""縮めて別の物に見せていた部品（噴水を鉢や桶、大煙突を小煙突、控え塔を槌の塔）を、実寸の部品へ替える。何度回しても同じ"""
import json,os,math,collections
C=os.path.abspath(os.path.dirname(__file__)+'/../../..'); K=json.load(open(C+'/design/kit.json'))['modules']; c=collections.Counter()
W=lambda m:max(K[m]['size'][0],K[m]['size'][2])
for r in('oto','kuro'):
    P=f'{C}/design/regions/{r}.json'; J=json.load(open(P))
    for s in J['sites']:
        for n,b in enumerate(s['build']):
            q=b.get('s',1); old=b['m']
            if old=='fountain' and q<.45:
                D=6.4*q; h=(n*7+int(abs(b['x'])*10))%3
                if D>=1.4: m,z=('ishi_oke',D/W('ishi_oke'))
                elif D>=.75: m=('tarai','ishi_oke','tarai')[h]; z=D/W(m)
                elif D>=.5: m=('oke_2','tsubo','oke_te')[h]; z=1.
                else: m=('wan_2','wan','wan_shiro')[h]; z=1.
                b['m']=m; b['s']=round(min(max(z,.75),1.3),2)
            elif old=='chimney' and q<.6: b['m']='ro_entotsu'; b['s']=round(q/.42,2) if .9<q/.42<1.2 else 1.; b['sink']=.25; b.pop('y',None) if s['id']!='kuro_tatara' else 0
            elif old=='butt_tower' and s['id']=='oto_tsuchi' and q==.5: b['m']='shio_tsuchi'; b['s']=1.
            elif old=='stairs' and q<.35: b['m']='v_step_18'; b['s']=1.; b['a']=round(b['a']+math.pi,3)
            else: continue
            c[(r,old,b['m'])]+=1
    json.dump(J,open(P+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(P+'.t',P)
print(dict(c))
