"""実物スキャン(Poly Haven, CC0)を、粗い形＋焼いた質感にして CACHE へ置く。bake_kit.py の Mesh.scan() が使う。
python bake_scan.py 名前…     （無指定なら、まだ無いもの全部）
取り込み → 溶接 → 減面(近・遠) → 新しい展開 → 元の形から色・接空間の法線・粗さを焼く → 世界の色へ寄せる → scan_<名>_c/_n.webp
_c は色、_n は (法線x, 法線y, 粗さ)。ほかの質感と同じ並び。"""
import warnings; warnings.filterwarnings('ignore')
import sys, os, json, urllib.request
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); TEX=os.path.join(HERE,'../game/assets/tex'); SRC=os.environ.get('CHOSO_SCAN','/tmp/choso_scan'); CACHE=os.environ.get('CHOSO_KIT','/tmp/choso_kit'); os.makedirs(SRC,exist_ok=True); os.makedirs(CACHE,exist_ok=True)
# 名前=(出どころ, 使う節点名の一部 or None, 焼く大きさ, [近い面数, 遠い面数], 平均の明るさ, 彩度, 追加)
S={
 'boulder_a':('namaqualand_boulder_04',None,1024,[3600,260],.125,.30,{}),
 'boulder_b':('namaqualand_boulder_03',None,1024,[3600,260],.13,.30,{}),
 'boulder_c':('boulder_01',None,1024,[4200,300],.12,.35,{}),
 'boulder_d':('namaqualand_boulder_02',None,1024,[4200,320],.12,.30,{}),
 'boulder_e':('namaqualand_boulder_06',None,1024,[3000,220],.125,.30,{}),
 'slab_a':('namaqualand_boulder_05',None,1024,[2600,200],.14,.35,{}),
 'mossrock':('rock_moss_set_01',None,1024,[5400,600],.105,.55,{}),
 'greyrock':('rock_moss_set_02',None,1024,[5400,600],.12,.45,{}),
 'cliff_a':('namaqualand_cliff_01',None,1024,[6000,500],.115,.45,{}),
 'cliff_b':('namaqualand_cliff_02',None,1024,[8000,700],.12,.35,{}),
 'face_a':('rock_face_01',None,1024,[5000,420],.125,.5,{}),
 'face_b':('rock_face_02',None,1024,[5000,420],.125,.5,{}),
 'trunk_a':('dead_tree_trunk',None,1024,[3200,260],.085,.6,{}),
 'trunk_b':('dead_tree_trunk_02',None,1024,[5200,420],.09,.6,{}),
 'fork_a':('dead_quiver_branch_01',None,512,[1100,110],.11,.4,{}),
 'fork_b':('dead_quiver_branch_02',None,512,[900,90],.11,.4,{}),
 'stump_a':('tree_stump_01',None,1024,[4200,340],.075,.6,{}),
 'stump_b':('tree_stump_02',None,1024,[4200,340],.075,.6,{}),
 'roots_a':('root_cluster_01',None,1024,[6000,460],.075,.5,{}),
 'drybranch':('dry_branches_medium_01',None,1024,[3000,420],.095,.45,{}),
 'firepit':('stone_fire_pit',None,1024,[3400,300],.085,.45,{}),
 'queen':('gothic_statue',None,1024,[9000,800],.16,.25,{'rough':(.62,.35)}),
 'barrel':('wine_barrel_01',None,1024,[2400,220],.075,.6,{}),
 'crate_a':('wooden_crate_01',None,1024,[2400,220],.08,.6,{}),
 'crate_b':('wooden_crate_02',None,1024,[2200,220],.08,.6,{}),
 'bucket':('wooden_bucket_01',None,512,[1600,140],.08,.6,{}),
 'doorleaf':('large_castle_door',['door_left'],1024,[4200,400],.075,.6,{}),
 'lambis':('lambis_shell',None,512,[1600,140],.2,.45,{}),
 'coast_a':('coastal_cliff_01',None,1024,[9000,900],.12,.4,{'res':'1k'}),
 'coast_b':('coastal_cliff_02',None,1024,[9000,900],.12,.4,{'res':'1k'}),
 'tree_a':('island_tree_01',None,1024,[10500,1300],.075,.5,{'res':'1k','tree':('leaves','branches',620,9)}),
 'tree_b':('island_tree_02',None,1024,[10500,1300],.075,.5,{'res':'1k','tree':('leaves','branches',620,9)}),
 'tree_c':('tree_small_02',None,1024,[13500,1900],.085,.5,{'res':'1k','tree':('leaves','branches',250,38)}),
 'shorerock_a':('coast_rocks_05',None,1024,[6000,500],.115,.4,{'res':'1k'}),
}
SMALL={'barrel','crate_a','crate_b','bucket','lambis','firepit','drybranch','fork_a','fork_b'}   # 小物は bake_kit.atlas() が1枚にまとめる。fork は形だけ使う
def fetch(n,res):
    def g(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch'}),timeout=280).read()
    d=f'{SRC}/{n}'; p0=f'{d}/{n}.gltf'
    if os.path.exists(p0): return p0
    os.makedirs(d,exist_ok=True); f=json.loads(g('https://api.polyhaven.com/files/'+n))['gltf'][res]['gltf']
    for k,u in [(k,v['url']) for k,v in f['include'].items()]+[(n+'.gltf',f['url'])]:
        p=os.path.join(d,os.path.normpath(k)); assert os.path.abspath(p).startswith(os.path.abspath(d)); os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(g(u))
    return p0
def bake(name):
    import bpy, bmesh
    from PIL import Image
    src,sel,res,LODS,mean,sat,opt=S[name]; C=bpy.context; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=fetch(src,opt.get('res','2k'))); O=[o for o in bpy.data.objects if o.type=='MESH' and (sel is None or any(k in o.name for k in sel))]
    for o in list(bpy.data.objects):
        if o.type=='MESH' and o not in O: bpy.data.objects.remove(o)
    def only(*o):
        bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in o]; C.view_layer.objects.active=o[-1]
    only(*O); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    if len(O)>1: bpy.ops.object.join()
    hi=C.view_layer.objects.active; bm=bmesh.new(); bm.from_mesh(hi.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=max(hi.dimensions)*2e-6); bm.to_mesh(hi.data); bm.free(); hi.data.update()
    twig=None
    if 'tree' in opt:   # 葉を落とし、幹と小枝を別々に減らす
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        lf,br,keep,each=opt['tree']; names=[x.name for x in hi.data.materials]; bm=bmesh.new(); bm.from_mesh(hi.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if lf in names[f.material_index]],context='FACES'); bm.to_mesh(hi.data); bm.free()
        only(hi); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT'); Q=[o for o in bpy.data.objects if o.type=='MESH']; twig=next(o for o in Q if br in o.data.materials[o.data.polygons[0].material_index].name); hi=next(o for o in Q if o is not twig)
        me=twig.data; n=len(me.vertices); E=np.empty(len(me.edges)*2,int); me.edges.foreach_get('vertices',E); E=E.reshape(-1,2); V=np.empty(n*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); _,L=connected_components(coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(n,n)),False); k=L.max()+1; lo_=np.full((k,3),1e9); hi_=np.full((k,3),-1e9); np.minimum.at(lo_,L,V); np.maximum.at(hi_,L,V); ln=np.linalg.norm(hi_-lo_,axis=1)*np.random.default_rng(1).uniform(.75,1.25,k); ok=np.zeros(k,bool); ok[np.argsort(-ln)[:keep]]=1
        bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not ok[L[v.index]]],context='VERTS'); bm.to_mesh(me); bm.free()
    only(hi); bpy.ops.object.duplicate(); lo=C.view_layer.objects.active
    def dec(o,t):
        n=sum(len(p.vertices)-2 for p in o.data.polygons)
        if n<=t: return
        m=o.modifiers.new('d','DECIMATE'); m.ratio=t/n; only(o); bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.modifier_add(type='TRIANGULATE'); bpy.ops.object.modifier_apply(modifier=lo.modifiers[0].name); dec(lo,LODS[0] if twig is None else LODS[0]-opt['tree'][2]*opt['tree'][3])
    if twig is not None:
        only(twig); bpy.ops.object.duplicate(); t2=C.view_layer.objects.active; dec(t2,opt['tree'][2]*opt['tree'][3]); only(t2,lo); bpy.ops.object.join(); only(twig,hi); bpy.ops.object.join()
    if lo.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    while lo.data.uv_layers: lo.data.uv_layers.remove(lo.data.uv_layers[0])
    lo.data.uv_layers.new(name='u'); lo.data.materials.clear(); lo.data.polygons.foreach_set('use_smooth',np.ones(len(lo.data.polygons),bool)); only(lo); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.004,area_weight=.3,correct_aspect=True,scale_to_bounds=False); bpy.ops.uv.pack_islands(margin=.004,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    m=bpy.data.materials.new('b'); m.use_nodes=True; lo.data.materials.append(m); T=m.node_tree.nodes; sc=C.scene; sc.render.engine='CYCLES'; sc.cycles.samples=1; sc.render.threads_mode='FIXED'; sc.render.threads=2; ex=max(lo.dimensions)*.02; R={}
    for h in hi.data.materials:   # 金属だと拡散の色が黒く焼ける
        if h and h.use_nodes:
            for q in h.node_tree.nodes:
                if q.type=='BSDF_PRINCIPLED':
                    for l in list(q.inputs['Metallic'].links): h.node_tree.links.remove(l)
                    q.inputs['Metallic'].default_value=0
    for k,ty,sm in(('d','DIFFUSE',1),('n','NORMAL',4),('r','ROUGHNESS',1)):
        im=bpy.data.images.new(k,res,res,float_buffer=True,alpha=False); im.colorspace_settings.name='Non-Color' if k!='d' else 'Linear Rec.709'; t=T.new('ShaderNodeTexImage'); t.image=im; T.active=t; sc.cycles.samples=sm; only(hi,lo); kw=dict(pass_filter={'COLOR'}) if k=='d' else {}
        bpy.ops.object.bake(type=ty,use_selected_to_active=True,cage_extrusion=ex,max_ray_distance=ex*2.2,margin=10,normal_space='TANGENT',**kw); a=np.empty(res*res*4,np.float32); im.pixels.foreach_get(a); R[k]=a.reshape(res,res,4)[::-1,:,:3].copy(); T.remove(t)
    c=np.clip(R['d'],0,1); l=c@np.array([.3,.6,.1],np.float32); c=l[...,None]+(c-l[...,None])*sat; k=l>1e-4; c=np.maximum(c,1e-4); c*=mean/max(c[k].mean(),1e-4); av=c[k].mean(); c=av*(c/av)**.92; c=c/(1+np.maximum(c-.55,0)*.9)   # 白飛びを抑える
    ro=R['r'][...,0]; 
    if 'rough' in opt: a,b=opt['rough']; ro=a+(ro-ro.mean())*b/max(ro.std()*3,1e-3)
    q=lambda a: (np.clip(a,0,1)*255+.5).astype(np.uint8); os.makedirs(TEX,exist_ok=True); os.makedirs(CACHE+'/tex',exist_ok=True); D=TEX if name not in SMALL else CACHE+'/tex'; Image.fromarray(q(c**(1/2.2))).save(f'{D}/scan_{name}_c.webp',quality=86,method=6); Image.fromarray(q(np.dstack([R['n'][...,0],R['n'][...,1],ro]))).save(f'{D}/scan_{name}_n.webp',quality=86,method=6)
    out={}
    for i,t in enumerate(LODS):
        if i: dec(lo,t)
        me=lo.data; me.calc_tangents(); n=len(me.loops); v=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); vi=np.empty(n,np.int32); me.loops.foreach_get('vertex_index',vi); N=np.empty(n*3,np.float32); me.loops.foreach_get('normal',N); G=np.empty(n*3,np.float32); me.loops.foreach_get('tangent',G); bs=np.empty(n,np.float32); me.loops.foreach_get('bitangent_sign',bs); uv=np.empty(n*2,np.float32); me.uv_layers.active.data.foreach_get('uv',uv); Y=lambda a: np.stack([a[:,0],a[:,2],-a[:,1]],1)
        assert n==len(me.polygons)*3; out[f'P{i}']=Y(v)[vi]; out[f'N{i}']=Y(N.reshape(-1,3)); out[f'T{i}']=np.c_[Y(G.reshape(-1,3)),bs]; out[f'U{i}']=np.clip(uv.reshape(-1,2),0,1)
    np.savez(f'{CACHE}/scan_{name}.npz',**out); lo_,hi_=out['P0'].min(0),out['P0'].max(0); return f"{name}: {len(out['P0'])//3}/{len(out['P1'])//3} tris lo {np.round(lo_,2)} hi {np.round(hi_,2)}"
if __name__=='__main__':
    import time
    for n in sys.argv[1:] or [k for k in S if not os.path.exists(f'{CACHE}/scan_{k}.npz')]:
        t=time.time()
        try: print(bake(n),f'{time.time()-t:.0f}s',flush=True)
        except Exception: import traceback; print(n,'失敗',traceback.format_exc()[-900:],flush=True)
