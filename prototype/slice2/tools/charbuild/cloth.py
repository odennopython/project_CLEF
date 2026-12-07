# cloth.py（仮）：服はまだ別のメッシュではなく、体の面を部位で塗り分けた「描いた服」（上着・短パン・靴）。
# 本当の服（体から離した殻、縁の厚み、隠れる肌の削除）は残りの課題（docs/95）。
import numpy as np, bpy
from tex import mesh_obj, solid, normalize_limit
import face
JACKET = (34, 40, 74); SHORTS = (28, 30, 52); SHOE = (236, 236, 240)
def extra_bones(): return []
def region(c):
    x, y, z = c
    if y < 0.105: return 'shoe'
    if 0.70 < y < 0.97 and abs(x) < 0.2: return 'shorts'
    if 0.97 <= y < 1.27 and abs(x) < 0.50 and not (y > 1.215 and abs(x) < 0.045 + (y - 1.215) * 0.6): return 'jacket'
    return 'skin'
def dress_body(BV, BF, T, arm):
    ms = {'skin': T.material('N_Body_00_SKIN', solid(tuple(int(c * 255) for c in face.SKIN))),
          'jacket': T.material('N_Jacket_00_CLOTH', solid(JACKET)), 'shorts': T.material('N_Shorts_00_CLOTH', solid(SHORTS)), 'shoe': T.material('N_Shoe_00_CLOTH', solid(SHOE))}
    ob = mesh_obj('Body', BV, BF, ms['skin'], arm)
    order = ['skin', 'jacket', 'shorts', 'shoe']
    for k in order[1:]: ob.data.materials.append(ms[k])
    for p, f in zip(ob.data.polygons, BF):
        p.material_index = order.index(region(BV[f].mean(0)))
    bone_heat(ob, arm); normalize_limit(ob); return ob
def bone_heat(ob, arm):
    nd = [b for b in arm.data.bones if b.name.endswith('Eye') or not (b.name in __import__('rig').PARENT)]
    for b in nd: b.use_deform = False
    for o in bpy.context.scene.objects: o.select_set(False)
    ob.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    ob.modifiers.clear(); r = bpy.ops.object.parent_set(type='ARMATURE_AUTO'); print('bone heat', r)
    for b in nd: b.use_deform = True
def make_clothes(BV, BF, T, arm): return []
def springs(ext, arm): pass
