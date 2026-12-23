"""確認用の下書き描画（Cycles）。"""
import bpy, numpy as np, os
from mathutils import Vector
B=lambda p:(p[0],-p[2],p[1])
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=10; s.cycles.use_denoising=True; s.render.threads_mode='FIXED'; s.render.threads=4; s.view_settings.view_transform='AgX'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(.40,.45,.52,1); b.inputs[1].default_value=.55
    for loc,e,c,sz in (((2.2,-3,3.4),230,(1,.88,.72),.9),((-3.2,2.2,2.4),170,(.62,.76,1),1.2),((-2.5,-3,1),40,(.8,.85,1),2)):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.color=c; l.size=sz; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector((0,0,1.1))-o.location).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o)
def tomesh(name,v,q,smooth=True):
    v=np.asarray(v); q=np.asarray(q); me=bpy.data.meshes.new(name); co=np.stack([v[:,0],-v[:,2],v[:,1]],1).astype(np.float32)
    if q.shape[1]==4:
        t=q[:,2]==q[:,3]; ls=np.where(t,3,4); m=np.ones(q.shape,bool); m[t,3]=False; li=q[m]
    else: ls=np.full(len(q),3); li=q.ravel()
    me.vertices.add(len(v)); me.vertices.foreach_set('co',co.ravel()); me.loops.add(len(li)); me.loops.foreach_set('vertex_index',li.astype(np.int32)); me.polygons.add(len(ls)); me.polygons.foreach_set('loop_start',(np.cumsum(ls)-ls).astype(np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.full(len(ls),smooth)); me.validate(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
MAT={'skin':((.45,.30,.24),.55,0),'metal':((.42,.41,.40),.32,1),'cloth':((.24,.05,.045),.9,0),'cloth2':((.22,.20,.16),.95,0),'leather':((.10,.055,.03),.5,0),'brass':((.52,.36,.16),.35,1),'bone':((.55,.50,.40),.6,0),'grey':((.35,.35,.35),.6,0),'dark':((.03,.03,.03),.6,0),'red':((.8,.05,.03),.4,0),'mail':((.22,.215,.21),.4,1),'coral':((.55,.45,.38),.8,0),'rope':((.30,.24,.15),.9,0),'weed':((.05,.07,.03),.4,0),'crust':((.5,.5,.46),.85,0)}
def mat(n):
    m=bpy.data.materials.get(n)
    if m: return m
    c,r,k=MAT.get(n,MAT['grey']); m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=k; return m
def add(name,v,q,m='grey',smooth=True): o=tomesh(name,v,q,smooth); o.data.materials.append(mat(m)); return o
def balls(P,r=.008,m='red'):
    for p in P: bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,radius=r,location=B(p)); bpy.context.object.data.materials.append(mat(m))
def shots(out,views,W=520,HH=620,lens=70):
    """views: [(目標xyz, 方位(度,0=正面 +で左から), 仰角, 距離)]"""
    from PIL import Image
    s=bpy.context.scene; c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera=c; c.data.lens=lens; c.data.clip_start=.01; s.render.resolution_x=W; s.render.resolution_y=HH; im=[]
    for i,(t,a,e,D) in enumerate(views):
        a,e=np.radians([a,e]); p=np.array(t)+D*np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]); c.location=B(p); c.rotation_euler=(Vector(B(t))-c.location).to_track_quat('-Z','Y').to_euler(); s.render.filepath=out+f'.{i}.png'; bpy.ops.render.render(write_still=True); im.append(Image.open(out+f'.{i}.png').convert('RGB'))
    n=min(len(im),4); S=Image.new('RGB',(W*n,HH*((len(im)+n-1)//n)))
    for i,a in enumerate(im): S.paste(a,(i%n*W,i//n*HH))
    S.save(out); [os.remove(out+f'.{i}.png') for i in range(len(im))]
