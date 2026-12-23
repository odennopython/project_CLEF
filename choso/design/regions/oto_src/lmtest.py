exec(open('sight.py').read().split('Q=[')[0])
J=json.load(open(R+'design/regions/oto.json')); BY={s['id']:s for s in J['sites']}
topm={}
for p in P:
    s=min(J['sites'],key=lambda s:math.hypot(s['x']-p['x'],s['z']-p['z'])-s['r']*.0)
    for X,Z,dm,a,top,bot in cols(p):
        g=float(t.at(np.array([s['x']]),np.array([s['z']]))[0]); h=top-g
        if math.hypot(X-s['x'],Z-s['z'])<s['r']+4 and h>topm.get(s['id'],(0,))[0]: topm[s['id']]=(round(h,1),p['m'],round(math.hypot(X-s['x'],Z-s['z'])))
for k in('oto_n_cistern','oto_n_court','oto_n_quarry','oto_r_e6'):
    s=BY[k]; b=s['bell']; x,z=s['x']+b['x'],s['z']+b['z']; y=float(t.at(np.array([x]),np.array([z]))[0])+1.6; print(k,round(y,1)); 
    for q in J['sites']:
        if q is s or q['id'] not in topm: continue
        d=math.hypot(q['x']-x,q['z']-z); h=max(topm[q['id']][0],0); lm=q['landmark'] or {}
        if d>700 or h<5: continue
        g=float(t.at(np.array([q['x']]),np.array([q['z']]))[0]); 
        n=int(d/2)+2; kk=np.linspace(0,1,n)[1:-1]; xx=x+(q['x']-x)*kk; zz=z+(q['z']-z)*kk; yy=y+(g+max(h,lm.get('h',0))-y)*kk
        v=not((t.at(xx,zz)>yy)&(kk*d<d-10)).any()
        if v and d<h*45: print('   ',q['id'],topm[q['id']],lm,round(d),'方角',round(math.degrees(math.atan2(q['x']-x,q['z']-z))))
