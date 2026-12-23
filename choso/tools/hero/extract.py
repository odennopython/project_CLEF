"""Blender Studio「Human Base Meshes」(CC0, Dan Ulrich / Paul Kotelevets / Tonatiuh de San Julián) から人体・頭骨・骨格を取り出す。
python extract.py <human_base_meshes_bundle.blend>   → $CHOSO_HERO/c/*.npz（ゲーム座標：x左 y上 z前）"""
import bpy,sys,os,numpy as np,collections
C=os.environ['CHOSO_HERO']+'/c/'; os.makedirs(C,exist_ok=True); f=sys.argv[1]
bpy.ops.wm.open_mainfile(filepath=f)
def grab(n,lv,out):
    o=bpy.data.objects[n]
    for m in o.modifiers:
        if m.type=='MULTIRES': m.levels=min(lv,m.total_levels); m.sculpt_levels=m.levels; m.render_levels=m.levels
        if m.type=='SUBSURF': m.levels=lv
        m.show_viewport=True
    bpy.context.view_layer.update()
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); me.transform(o.matrix_world)
    nv=len(me.vertices); co=np.empty(nv*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    ls=np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('loop_total',ls); li=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',li)
    st=np.cumsum(ls)-ls; q=np.stack([li[st],li[st+1],li[st+2],li[st+np.minimum(3,ls-1)]],1)
    uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); quv=np.stack([uv[st],uv[st+1],uv[st+2],uv[st+np.minimum(3,ls-1)]],1)
    a=me.attributes.get('.sculpt_face_set'); fs=np.zeros(len(ls),np.int32)
    if a: a.data.foreach_get('value',fs)
    mk=me.attributes.get('.sculpt_mask')
    P=np.stack([co[:,0],co[:,2],-co[:,1]],1); np.savez(C+out,v=P,q=q,uv=quv,fs=fs); print(out,nv,len(q),P.min(0),P.max(0),dict(collections.Counter(fs.tolist())))
J_=[('GEO-body_male_realistic',0,'body0'),('GEO-body_male_realistic',1,'body1'),('GEO-body_male_realistic',2,'body2'),('Skull - Realistic',0,'skull0'),('Skull - Realistic',2,'skull2'),('GEO-head_sculpting_realistic',1,'head1'),('GEO-body_male_realistic.eye.L',0,'eyeL'),('GEO-body_male_realistic.eye.R',0,'eyeR'),('GEO-skeletion.skull',0,'skskull'),('Jaw - Realistic',0,'jaw')]
if 'female' in sys.argv: # 女の体だけを取り出す
    print([o.name for o in bpy.data.objects if 'female' in o.name.lower() and 'real' in o.name.lower()]); J_=[(f'GEO-body_female_realistic{s}',l,o) for s,l,o in(('',0,'fbody0'),('',1,'fbody1'),('',2,'fbody2'),('.eye.L',0,'feyeL'),('.eye.R',0,'feyeR'))]
for n,lv,out in J_: grab(n,lv,out)
if 'female' in sys.argv: sys.exit()
# skeleton merged
V=[];Q=[];ID=[];names=[];o0=0
for o in bpy.data.objects:
    if o.name.startswith('GEO-skeletion'):
        for m in o.modifiers: m.show_viewport=True
        e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); me.transform(o.matrix_world); co=np.array([v.co[:] for v in me.vertices],np.float32); me.calc_loop_triangles(); t=np.array([x.vertices[:] for x in me.loop_triangles],np.int32)
        V.append(np.stack([co[:,0],co[:,2],-co[:,1]],1)); Q.append(t+o0); ID.append(np.full(len(co),len(names))); names.append(o.name); o0+=len(co)
np.savez(C+'skel',v=np.concatenate(V),t=np.concatenate(Q),id=np.concatenate(ID),names=np.array(names)); print('skel',o0)
