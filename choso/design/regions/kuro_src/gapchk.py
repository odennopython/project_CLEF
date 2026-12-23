import json,math,numpy as np,sys
C='/home/user/project_CLEF/choso'; ro=json.load(open(C+'/build/roads.json'))['roads']; S=json.load(open(C+'/design/regions/kuro.json'))['sites']
for n in ('r2','r5','kuro_p_wa'):
    q=np.array(ro[n]); d=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))]; print('==',n,q.shape,round(d[-1]))
    ev=[]
    for s in S:
        e=np.hypot(q[:,0]-s['x'],q[:,1]-s['z']); i=int(e.argmin()); 
        if e[i]<s['r']+20: ev.append((round(d[i]),s['id'],s['name'],round(e[i]),s['r'],s.get('est_min')))
        if s.get('bell'):
            e=np.hypot(q[:,0]-s['x']-s['bell'].get('x',0),q[:,1]-s['z']-s['bell'].get('z',0)); i=int(e.argmin())
            if e[i]<100: ev.append((round(d[i]),'** BELL',s['id'],round(e[i])))
    for v in sorted(ev): print('  ',v)
