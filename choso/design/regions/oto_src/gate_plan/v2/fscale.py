import json,math,numpy as np
J=json.load(open('/home/user/project_CLEF/choso/design/regions/oto.json')); from terr import *
t=T(); t.h=np.load('t_b.npy'); g=lambda x,z:float(t.at(np.array([float(x)]),np.array([float(z)]))[0])
K=[(-20,-20),(6,6),(14,17),(24,24),(30,42),(31.8,44),(38,62),(40,64.2),(45.5,74),(53,82),(60,86),(66,90),(84,116),(101,142),(116,172),(133,204),(159,262),(170,274)]  # plan.py の KN と同じ
F=lambda y:np.interp(y,[k[0] for k in K],[k[1] for k in K])
if __name__=='__main__':
    R={}
    for s in J['sites']:
        for r in s.get('spaces',[]): R[r['id']]=(g(s['x'],s['z'])+r['y'])
    fs={'今':lambda y:y,'1.25倍':lambda y:np.where(y>6,6+(y-6)*1.25,y),'1.5倍':lambda y:np.where(y>6,6+(y-6)*1.5,y),'1.75倍':lambda y:np.where(y>6,6+(y-6)*1.75,y),'段ごとの写し':F}
    print('部屋の高さ',sorted((round(v),k) for k,v in R.items()))
    for n,f in fs.items():
        sl=[];bad=[]
        for l in J['links']:
            if l['kind']!='street' : continue
            L=sum(math.dist(a,b) for a,b in zip(l['p'],l['p'][1:])); d=abs(float(f(R[l['a']]))-float(f(R[l['b']]))); L=max(L-8,1); sl.append(d/L)
            if d/L>.55: bad.append((l['a'],l['b'],round(d),round(L)))
        sl=np.array(sl); q=[p for p in J['paths']]; ps=[]
        for p in q:
            a=np.array(p['p']); y=t.at(a[:,0],a[:,1]); yy=np.array([float(f(v)) for v in y]); d=np.hypot(*np.diff(a,axis=0).T); L=d.sum(); ps.append(abs(yy[-1]-yy[0])/L)
        ps=np.array(ps); print(n,'頂',round(float(f(159.))),'鐘楼の先',round(float(f(159.)))+150,'街路の勾配 中央%.2f'%np.median(sl),'階段が要る(>.22)%d/%d'%((sl>.22).sum(),len(sl)),'階段でも無理(>.55)',len(bad),bad[:12],'外の道 >.22:',int((ps>.22).sum()),'/',len(ps))
