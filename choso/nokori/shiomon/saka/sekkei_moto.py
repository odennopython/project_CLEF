# mura_sekkei.json を作る（out/henko.json・jimen.json から）
import json,numpy as np
R='/home/user/project_CLEF/choso';S0=json.load(open(R+'/design/regions/shima.json'))['sites'];mono=[]
for c in json.load(open('out/henko.json')):
    d,s,b=min(((abs(s['x']+b['x']-c['x'])+abs(s['z']+b['z']-c['z']),s,b) for s in S0 for b in s.get('build',[]) if b['m']==c['m'] and 'x' in b),key=lambda q:q[0]);assert d<.03 and not s.get('a'),(c,d)
    w=dict(site=s['id'],m=c['m'],x=b['x'],z=b['z'])
    if c.get('keshi'): w['keshi']=1
    else:
        a=dict(x=b['x'],z=b['z'])
        if c['da']: a=dict(x=round(b['x']+c['dx'],3),z=round(b['z']+c['dz'],3),a=round((b.get('a',0)+c['da'])%6.2832,3))
        if b.get('y') is not None: a['y']=round(b['y']+c['dy'],3)
        else: a['sink']=c['sink']
        w['sa']=a
    mono.append(w)
z=np.load(R+'/design/fine/shima_mura.npz');J=[];far=0;IS_={tuple(v) for v in json.load(open('ishi.json'))};gap=[]
for x,zz,y1,y0,_ in json.load(open('jimen.json')):
    h=float(z['h'][round((zz-float(z['z0']))*2),round((x-float(z['x0']))*2)]);k=float(z['w'][round((zz-float(z['z0']))*2),round((x-float(z['x0']))*2)]);gap.append(abs(h-y0));J.append([x,zz,round(h,4),round(h+(y1-y0),4),int((x,zz) in IS_)]);far+=k<.999
print('設計と焼きの差',np.percentile(gap,[50,90,100]).round(3),'混ぜの途中',far,'物',len(mono));json.dump(dict(mono=mono,jimen=J,col=json.load(open('col.json'))),open('mura_sekkei.json','w'),ensure_ascii=False)
