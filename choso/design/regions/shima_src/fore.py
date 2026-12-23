"""進む向きの画の下3分の1に、一つの場面がまとまって入っているか。道10mごと（raw の paths）、進む向きと戻る向き。
条件：同じ場面の部品3つ以上が、前 1〜9m・左右 6.5m 以内。そのうち一つは高さ 0.35〜1.9m。引き潮で測る"""
import json,math,os,sys,collections
from terr import *
sys.argv=sys.argv; HERE=os.path.dirname(os.path.abspath(__file__)); R=json.load(open(HERE+'/../shima.json')); K=json.load(open(ROOT+'/design/kit.json'))['modules']; E=json.load(open(ROOT+'/game/assets/env.json')); eb=open(ROOT+'/game/assets/env.bin','rb').read()
def hh(m): 
    if m in K: return (K[m].get('bbox') or K[m]['size'])[1]
    q=np.frombuffer(eb,'<f4',E[m]['v']*3,E[m]['o']).reshape(-1,3); return float(q[:,1].max())
HH={}; B=[]
for s in R['sites']:
    for q in s['build']:
        HH.setdefault(q['m'],hh(q['m'])); B.append((s['x']+q['x']+1150,s['z']+q['z']-1960,HH[q['m']]*q.get('s',1)-(q.get('sink') or 0),q['v'],q['m']))
def seen(x,z,dx,dz):
    g=collections.defaultdict(list)
    for a,b,t,v,m in B:
        u,w=a-x,b-z; f=u*dx+w*dz; l=abs(u*dz-w*dx)
        if 1<=f<=9 and l<=6.5 and t>.08: g[v].append(t)
    return [v for v,t in g.items() if len(t)>=3 and any(.35<=h_<=1.9 for h_ in t)]
tot=bad=0
for p in R['paths']:
    q=[(a+1150,b-1960) for a,b in p['p']]; S=[]
    for (a,b),(c,d) in zip(q,q[1:]):
        l=math.hypot(c-a,d-b); k=max(1,round(l/5)); S+=[(a+(c-a)*i/k,b+(d-b)*i/k,(c-a)/l,(d-b)/l) for i in range(k)]
    S=S[::2]; m=[(round(x),round(z),round(dx,1),round(dz,1)) for x,z,dx,dz in S if not seen(x,z,dx,dz)]; r=[(round(x),round(z)) for x,z,dx,dz in S if not seen(x,z,-dx,-dz)]
    tot+=2*len(S); bad+=len(m)+len(r); print(p['id'][8:],len(S),'行き',m,'戻り',r)
print('空',bad,'/',tot)
