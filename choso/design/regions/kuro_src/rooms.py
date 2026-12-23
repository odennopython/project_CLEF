import re,sys,json,math
B=list(map(float,sys.argv[1].split(',')))
R=json.load(open('ar2/design/regions/kuro.json')); K=json.load(open('ar2/design/kit.json'))['modules']; Q=[]
for s in R['sites']:
    for b in s['build']:
        if b.get('v'): Q.append((s['x']+b['x'],s['z']+b['z'],b['m'],b['v'],b.get('s',1),b.get('a',0),b.get('sink',0)))
rm=re.compile(r'house|hut|hall|shack|cabin|tent|crypt|cave|chapel|shed|roof'); sz={'house':(6.9,5.0,5.5)}
for q in Q:
    if not(B[0]<=q[0]<=B[2] and B[1]<=q[1]<=B[3]): continue
    w=sz.get(q[2]) or (K.get(q[2],{}).get('bbox') or K.get(q[2],{}).get('size') or [0,0,0]); 
    if rm.search(q[2]) and min(w[0],w[2])*q[4]>3 and w[1]*q[4]>2.4:
        n=[p[2] for p in Q if p is not q and math.hypot(p[0]-q[0],p[1]-q[1])<=4]
        if len(n)<4: print('屋',q[3],q[2],q[4],[round(v,1) for v in q[:2]],'向き',round(q[5],2),n)
    for pl in K.get(q[2],{}).get('plat') or []:
        t=max(pl['y0'],pl['y1'])*q[4]-q[6]
        if t>=1.5 and pl['w']*pl['l']*4*q[4]**2>=12: print('階',q[3],q[2],q[4],[round(v,1) for v in q[:2]],'高さ',round(t,2),pl)
