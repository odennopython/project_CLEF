# tex.py：材質と絵。nagi.js は材質の色を捨て、絵（map）だけをアトラスへ詰める（部品の絵は辺がアトラスの 1/4＝512 画素まで）。
# なので色は全部絵に描く。材質の名前で種類が決まる（nagi.js の kindOf：…_EYE／…FACE＝目・描き込み 4、Face_00…SKIN＝顔 2、HAIR＝髪 3、SKIN＝肌 1、ほか＝布 0）。
import os
import numpy as np
from PIL import Image
import bpy, bmesh

OUT = os.environ.get('CB_TEX', '/tmp/claude-0/cb/tex'); os.makedirs(OUT, exist_ok=True)


class Textures:
    def __init__(self):
        self.mats = {}

    def material(self, name, img):
        """img：PIL の画（RGBA）。同じ名前は使い回す。"""
        if name in self.mats: return self.mats[name]
        path = os.path.join(OUT, name + '.png'); img.save(path)
        im = bpy.data.images.load(path); im.pack(); im.name = name
        m = bpy.data.materials.new(name); m.use_nodes = True
        nt = m.node_tree; bsdf = nt.nodes.get('Principled BSDF')
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = im; tn.interpolation = 'Linear'
        nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color'])
        if img.mode == 'RGBA' and np.asarray(img)[..., 3].min() < 255:
            nt.links.new(tn.outputs['Alpha'], bsdf.inputs['Alpha']); m.blend_method = 'CLIP' if hasattr(m, 'blend_method') else None
        bsdf.inputs['Roughness'].default_value = 1.0
        self.mats[name] = m; return m

    def finish(self):
        pass


def solid(rgb, size=16):
    return Image.new('RGBA', (size, size), tuple(rgb) + (255,))


def mesh_obj(name, V, F, mat, arm=None, uv=None, coll=None):
    """V (N,3) glTF 座標、F：面の頂点番号、uv：頂点ごと (N,2)（v は上が 1）または None（全部 0.5）。"""
    from mesh import g2b
    me = bpy.data.meshes.new(name); me.from_pydata(g2b(V).tolist(), [], [list(map(int, f)) for f in F]); me.update()
    me.materials.append(mat)
    ul = me.uv_layers.new(name='UVMap')
    if uv is None: uv = np.full((len(V), 2), 0.5)
    li = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    ul.data.foreach_set('uv', np.asarray(uv, float)[li].reshape(-1))
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); (coll or bpy.context.scene.collection).objects.link(ob)
    if arm is not None:
        ob.parent = arm; md = ob.modifiers.new('Armature', 'ARMATURE'); md.object = arm
    return ob


def set_weights(ob, W):
    """W：{骨の名前: (N,) の重み}。"""
    for n, w in W.items():
        vg = ob.vertex_groups.get(n) or ob.vertex_groups.new(name=n)
        for i in np.nonzero(w > 1e-4)[0]: vg.add([int(i)], float(w[i]), 'REPLACE')


def normalize_limit(ob, k=4):
    from mesh import activate
    activate(ob)
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=k)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
