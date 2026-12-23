import numpy as np,json,shutil,re,os
C='/home/user/project_CLEF/choso'; w=dict(np.load(C+'/build/world.npz')); d=np.load('k.npz'); ox,oz=d['o']; i,j=int(oz+2560)//2,int(ox+2560)//2; H=d['h'].shape
w['h'][i:i+H[0],j:j+H[1]]=d['h']; w['path'][i:i+H[0],j:j+H[1]]=d['path']; np.savez('ar/build/world.npz',**w)
g=json.load(open(C+'/design/regions/kuro.json')); json.dump(g,open('ar/design/regions/kuro.json','w'),ensure_ascii=False)
from sim import *; s=Sim('crop.npz'); r=json.load(open(C+'/build/roads.json')); [s.carve(p['id'],p['p'],p['w'],p['slope']) for p in g['paths']]
for k,v in s.prof.items(): r['roads'][k]=v.round(1)[::4].tolist()
json.dump(r,open('ar/build/roads.json','w'))
a=open(C+'/tools/audit_world.py').read(); ids={f['id'] for f in json.load(open(C+'/design/bestiary.json'))['foes']}|{f['id'] for f in json.load(open(C+'/design/bosses/kuro.json'))['foes']}
a=re.sub(r"^FOES=\{.*?\}",'FOES='+repr(ids),a,flags=re.M); k="    if L_: O.append(np.array(L_))"; assert k in a; a=a.replace(k,"    [L_.append((q[1],q[2],H(q[1],q[2])-q[5],sz[q[0]]*q[4],hh_[q[0]]*q[4])) for g_ in REG for q in (g_.get('scatter') or []) if q[0] in sz]\n"+k).replace("ip,ii_=ROOT+'/game/assets/world/inst.bin'","ip,ii_=ROOT+'/none.bin'"); open('ar/tools/audit_world.py','w').write(a); [os.utime('ar/build/'+f) for f in('world.npz','roads.json')]
