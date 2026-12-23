# 仮の世界で歩く密度を測る：python wd.py 区画.json x0,z0,x1,z1
import sys,json,os,shutil,subprocess,numpy as np
from sim import *
C='/home/user/project_CLEF/choso'; g=json.load(open(sys.argv[1])); s=Sim('crop.npz'); s.region(g); s.save('k2.npz')
w=dict(np.load(C+'/build/world.npz')); ox,oz=s.o; i,j=int(oz+2560)//2,int(ox+2560)//2; H=s.h.shape; m=(s.reg==3)
w['h'][i:i+H[0],j:j+H[1]]=s.h; A='ar2'; os.makedirs(A+'/build',exist_ok=True); os.makedirs(A+'/design/regions',exist_ok=True); os.makedirs(A+'/design/bosses',exist_ok=True)
np.savez(A+'/build/world.npz',**w)
for f in('kit.json','world.json','bestiary.json','blocks.json'): shutil.copy(C+'/design/'+f,A+'/design/')
for r in('kuro','shio','oto','sake'):
    if r!='kuro': shutil.copy(f'{C}/design/regions/{r}.json',A+'/design/regions/')
    if os.path.exists(f'{C}/design/bosses/{r}.json'): shutil.copy(f'{C}/design/bosses/{r}.json',A+'/design/bosses/')
if not os.path.exists(A+'/game'): os.symlink(C+'/game',A+'/game')
R=json.load(open(C+'/build/roads.json'))
for k,v in s.prof.items(): R['roads'][k]=v.round(1)[::4].tolist()
if len(sys.argv)>3: # 欲しい部品が出来た後の数字
    K=json.load(open(A+'/design/kit.json')); q=json.load(open(sys.argv[3]))
    for n,v in q['modules'].items(): K['modules'].setdefault(n,{'size':v['size'],'built':True})
    json.dump(K,open(A+'/design/kit.json','w'))
json.dump(R,open(A+'/build/roads.json','w')); json.dump(g,open(A+'/design/regions/kuro.json','w'),ensure_ascii=False); os.utime(A+'/build/world.npz')
subprocess.run([sys.executable,C+'/tools/walk_density.py','--root',os.path.abspath(A),'--only','kuro']+(['--box',sys.argv[2]] if sys.argv[2]!='-' else []))
