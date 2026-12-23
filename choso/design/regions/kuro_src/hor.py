# 監査の seen_arcs だけを取り出して回す（炉浜の切り抜きのみ）
import numpy as np,json,math,os,re
from scipy import ndimage; from scipy.spatial import cKDTree
C='/home/user/project_CLEF/choso'; src=open(C+'/tools/audit_world.py').read(); d=np.load('k.npz'); h=d['h']; ox,oz=[int(v) for v in d['o']]; reg=d['reg']; path_m=d['path']
KIT=json.load(open(C+'/design/kit.json'))['modules']; ENV=json.load(open(C+'/game/assets/env.json')); ROOT=C; EYE=1.6; RID=['shio','ashi','oto','kuro','sake','shimo']; R=json.load(open(C+'/design/regions/kuro.json')); S=R['sites']; REG=[R]
num=lambda v:isinstance(v,(int,float)); load=lambda *a:None
def at(f,x,z,o=1): return ndimage.map_coordinates(f,[(np.asarray(z,float)-oz)/2,(np.asarray(x,float)-ox)/2],order=o,mode='nearest')
def H(x,z): return float(at(h,[x],[z])[0])
def rgn(x,z): return reg[np.clip(np.round((np.asarray(z)-oz)/2).astype(int),0,h.shape[0]-1),np.clip(np.round((np.asarray(x)-ox)/2).astype(int),0,h.shape[1]-1)]
def world(s,o): return s['x']+o['x'],s['z']+o['z']
i=src.index('def vis('); exec(src[i:src.index('\n',src.index('return ~',i))]); i=src.index('def seen_arcs'); f=src[i:src.index('\nif Z is not None and regm',i)]; k="    if L_: O.append(np.array(L_))"
f=f.replace(k,"    [L_.append((q[1],q[2],H(q[1],q[2])-q[5],sz[q[0]]*q[4],hh_[q[0]]*q[4])) for g_ in REG for q in (g_.get('scatter') or []) if q[0] in sz]\n"+k).replace("ip,ii_=ROOT+'/game/assets/world/inst.bin'","ip,ii_=ROOT+'/none.bin'").replace("        v=''.join('1' if t else '0' for t in hit[q])","        HIT[q]=hit[q]; v=''.join('1' if t else '0' for t in hit[q])"); HIT={}; exec(f)
g=np.hypot(*np.gradient(h,2)); jj,ii=np.mgrid[0:h.shape[0],0:h.shape[1]]; q=(slice(30,None,32),slice(0,None,32)); J,I=jj[q].ravel(),ii[q].ravel(); k=(reg[J,I]==3)&(h[J,I]>-.9)&(g[J,I]<=1.25); J,I=J[k],I[k]; X,Y=I*2.+ox,J*2.+oz
arc=seen_arcs(X,Y,h[J,I]); print('点',len(X),'30度以上 %.0f%%'%(100*(arc>=30).mean()),'最大',arc.max(),np.percentile(arc,[50,75,90,95]))
np.savez('arc.npz',X=X,Y=Y,arc=arc,hit=np.array([HIT[q] for q in range(len(X))]))
