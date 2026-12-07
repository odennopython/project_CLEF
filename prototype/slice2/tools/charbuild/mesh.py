# mesh.py：距離の場 → 四角の面（Blender の voxel remesh ＋ QuadriFlow）→ 場の 0 へ寄せ直す、と、面どうしの継ぎ（橋渡し）。bpy の中で使う。
# numpy の座標は glTF の向き（+Y 上・+Z 正面）。Blender へ入れる時に (x, −z, y) に直す（Blender は +Z 上・−Y 正面）。
import numpy as np
import bpy, bmesh

# 形は見本 B の大きさ（頭頂 1.4985m）で書いてあり、Blender へ入れる所で SCALE 倍にする（凪 158cm、docs/94 §8.4）。b2g は戻す
SCALE = 1.58 / 1.4985

def g2b(v):
    v = np.asarray(v, float) * SCALE; return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)

def b2g(v):
    v = np.asarray(v, float) / SCALE; return np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)

def new_obj(name, v, faces, coll=None):
    me = bpy.data.meshes.new(name); me.from_pydata(g2b(v).tolist(), [], [list(map(int, f)) for f in faces]); me.update()
    ob = bpy.data.objects.new(name, me); (coll or bpy.context.scene.collection).objects.link(ob); return ob

def get_v(ob):
    me = ob.data; n = len(me.vertices); co = np.zeros(n * 3); me.vertices.foreach_get('co', co); return b2g(co.reshape(-1, 3))

def set_v(ob, v):
    ob.data.vertices.foreach_set('co', g2b(v).reshape(-1)); ob.data.update()

def faces_of(ob):
    return [list(p.vertices) for p in ob.data.polygons]

def activate(ob):
    bpy.context.view_layer.update()
    for o in bpy.context.scene.objects:
        if o is not None: o.select_set(False)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)

def quad_remesh(ob, faces, voxel=0.0025, sym=True, seed=0):
    """面を四角に組み直す。faces：目標の面の数。"""
    activate(ob)
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
    ob.data.remesh_voxel_size = voxel * SCALE; bpy.ops.object.voxel_remesh()
    if len(ob.data.polygons) > faces * 12:
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = faces * 12 / len(ob.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
    r = bpy.ops.object.quadriflow_remesh(use_mesh_symmetry=sym, use_preserve_sharp=False, use_preserve_boundary=False, preserve_attributes=False, smooth_normals=False, mode='FACES', target_faces=faces, seed=seed)
    if 'FINISHED' not in r: raise RuntimeError('quadriflow failed')
    return ob

def bisect(ob, co, no, keep_pos=True):
    """平面で切って片側を捨てる（co・no は glTF の向き）。"""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    c = g2b([co])[0]; n = g2b([no])[0]
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=c, plane_no=n, clear_inner=keep_pos, clear_outer=not keep_pos)
    bm.to_mesh(ob.data); bm.free(); ob.data.update(); return ob

def join(obs):
    activate(obs[0])
    for o in obs[1:]: o.select_set(True)
    bpy.ops.object.join(); return obs[0]

def bridge_open_loops(ob, near_fn):
    """開いた縁（境界）のうち near_fn(頂点の glTF 座標) が真の辺どうしを橋渡しする（数の違う輪でもよい）。"""
    activate(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='EDGE'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
    V = get_v(ob); me = ob.data
    for e in me.edges:
        a, b = e.vertices
        e.select = False
    bm = bmesh.new(); bm.from_mesh(me)
    for e in bm.edges:
        if e.is_boundary and near_fn(b2g([e.verts[0].co])[0]) and near_fn(b2g([e.verts[1].co])[0]): e.select = True
    bm.to_mesh(me); bm.free()
    bpy.ops.object.mode_set(mode='EDIT'); r = bpy.ops.mesh.bridge_edge_loops(number_cuts=1, interpolation='SURFACE', smoothness=0.5)
    bpy.ops.object.mode_set(mode='OBJECT'); return r

def relax(V, F, sdf_f, project, it=3, k=0.5, fixed=None):
    """面の上で頂点の間を均す（隣の平均へ寄せる → 場の 0 へ戻す）。"""
    n = len(V); nb = [set() for _ in range(n)]
    for f in F:
        for i in range(len(f)):
            a, b = f[i], f[(i + 1) % len(f)]; nb[a].add(b); nb[b].add(a)
    idx = [np.array(sorted(s), int) for s in nb]
    for _ in range(it):
        avg = np.array([V[i].mean(0) if len(i) else V[j] for j, i in enumerate(idx)])
        W = V + (avg - V) * k
        if fixed is not None: W[fixed] = V[fixed]
        V = project(sdf_f, W, 4)
        if fixed is not None: V[fixed] = W[fixed]
    return V
