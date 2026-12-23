"""体の頂点に骨の重みを付ける（Blender の熱拡散＝測地的）。結果は $CHOSO_HERO/c/bw*.npy"""
import bpy,sys,os,numpy as np; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from base import *
from mathutils import Vector
A=src(); d=np.load(C+'body0.npz'); v=d['v'].astype(float); cx=(v[:,0].min()+v[:,0].max())/2; v[:,0]-=cx; B=lambda p:(p[0],-p[2],p[1])
bpy.ops.wm.read_factory_settings(use_empty=True)
me=bpy.data.meshes.new('b'); me.from_pydata([B(p) for p in v],[],[f.tolist() if f[2]!=f[3] else f[:3].tolist() for f in d['q']]); ob=bpy.data.objects.new('b',me); bpy.context.collection.objects.link(ob)
ar=bpy.data.armatures.new('a'); ao=bpy.data.objects.new('a',ar); bpy.context.collection.objects.link(ao); bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
seg=[('hips','hips','spine'),('spine','spine','chest'),('chest','chest','neck'),('neck','neck','head'),('head','head','htop')]
for n in 'LR':
    A['ftip'+n]=A['toe'+n]+V(.012 if n=='L' else -.012,-.004,.05); A['palm'+n]=A['middle0'+n]
    seg+=[('clav'+n,'clav'+n,'arm'+n),('arm'+n,'arm'+n,'fore'+n),('fore'+n,'fore'+n,'hand'+n),('hand'+n,'hand'+n,'palm'+n),('thigh'+n,'thigh'+n,'shin'+n),('shin'+n,'shin'+n,'foot'+n),('foot'+n,'foot'+n,'toe'+n),('toe'+n,'toe'+n,'ftip'+n)]
    for f in FN+('thumb',): seg+=[(f'{f}{i}{n}',f'{f}{i}{n}',f'{f}{i+1}{n}') for i in range(3)]
for n,a,b in seg: e=ar.edit_bones.new(n); e.head=B(A[a]); e.tail=B(A[b])
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active=ao
bpy.ops.object.parent_set(type='ARMATURE_AUTO'); names=[s[0] for s in seg]; ix={g.index:names.index(g.name) for g in ob.vertex_groups}
W=np.zeros((len(v),len(names)),np.float32)
for i,x in enumerate(me.vertices):
    for g in x.groups: W[i,ix[g.group]]=g.weight
z=W.sum(1)<1e-4; print('無重み',z.sum())
from scipy.spatial import cKDTree
if z.any(): W[z]=W[~z][cKDTree(v[~z]).query(v[z])[1]]
W/=W.sum(1,keepdims=True)
# 隣り合う頂点で少しならす
import scipy.sparse as sp
q=d['q']; E=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); M=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(len(v),)*2).tocsr(); M=((M+M.T)>0).astype(float); M=sp.diags(1/np.asarray(M.sum(1)).ravel())@M
for _ in range(2): W=.5*W+.5*(M@W)
np.save(C+'bw0.npy',W.astype(np.float32)); np.save(C+'bwn.npy',np.array(names))
T=cKDTree(v)
for l in (1,2):
    p=np.load(C+f'body{l}.npz')['v'].astype(float); p[:,0]-=cx; D,I=T.query(p,k=4); w=1/(D+1e-5)**2; w/=w.sum(1,keepdims=True); w2=(W[I]*w[...,None]).sum(1); np.save(C+f'bw{l}.npy',(w2/w2.sum(1,keepdims=True)).astype(np.float32))
