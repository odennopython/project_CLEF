# rig.py：VRM の humanoid の骨（名前・親子・位置）を Blender の骨組みに作る。名前は VRM 1.0 の humanoid の名前そのまま（nagi.js の線の太さの係数が骨の名前で効く：
# index/middle/ring/little/thumb/toe は細く、hips/spine/chest/upperleg は太く、hair は細く）。
import numpy as np
import bpy
from mathutils import Vector
from mesh import g2b
from body import J

PARENT = {
    'hips': None, 'spine': 'hips', 'chest': 'spine', 'upperChest': 'chest', 'neck': 'upperChest', 'head': 'neck', 'leftEye': 'head', 'rightEye': 'head',
}
for s in ('left', 'right'):
    PARENT.update({s + 'Shoulder': 'upperChest', s + 'UpperArm': s + 'Shoulder', s + 'LowerArm': s + 'UpperArm', s + 'Hand': s + 'LowerArm',
                   s + 'UpperLeg': 'hips', s + 'LowerLeg': s + 'UpperLeg', s + 'Foot': s + 'LowerLeg', s + 'Toes': s + 'Foot',
                   s + 'ThumbMetacarpal': s + 'Hand', s + 'ThumbProximal': s + 'ThumbMetacarpal', s + 'ThumbDistal': s + 'ThumbProximal'})
    for f in ('Index', 'Middle', 'Ring', 'Little'):
        PARENT.update({s + f + 'Proximal': s + 'Hand', s + f + 'Intermediate': s + f + 'Proximal', s + f + 'Distal': s + f + 'Intermediate'})
TAIL_CHILD = {'hips': 'spine', 'spine': 'chest', 'chest': 'upperChest', 'upperChest': 'neck', 'neck': 'head'}
for s in ('left', 'right'):
    TAIL_CHILD.update({s + 'Shoulder': s + 'UpperArm', s + 'UpperArm': s + 'LowerArm', s + 'LowerArm': s + 'Hand', s + 'Hand': s + 'MiddleProximal',
                       s + 'UpperLeg': s + 'LowerLeg', s + 'LowerLeg': s + 'Foot', s + 'Foot': s + 'Toes', s + 'ThumbMetacarpal': s + 'ThumbProximal', s + 'ThumbProximal': s + 'ThumbDistal'})
    for f in ('Index', 'Middle', 'Ring', 'Little'):
        TAIL_CHILD.update({s + f + 'Proximal': s + f + 'Intermediate', s + f + 'Intermediate': s + f + 'Distal'})


def snake(n):
    out = ''
    for ch in n:
        out += '_' + ch.lower() if ch.isupper() else ch
    return out


def make_armature(name='Armature', extra=None):
    """extra：[(名前, 親, 頭 glTF, 尾 glTF)]（髪・マフラーの揺れ物の骨）"""
    arm = bpy.data.armatures.new(name); ob = bpy.data.objects.new(name, arm); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    order = [n for n in PARENT if n in J]
    for n in order:
        b = arm.edit_bones.new(n); h = np.array(J[n], float)
        if n in TAIL_CHILD and TAIL_CHILD[n] in J:
            t = np.array(J[TAIL_CHILD[n]], float)
        elif n == 'head':
            t = h + np.array([0, 0.12, 0])
        elif n.endswith('Eye'):
            t = h + np.array([0, 0, 0.02])
        elif n.endswith('Toes'):
            t = h + np.array([0, 0, 0.04])
        elif n.endswith('Distal'):
            p = np.array(J[PARENT[n]], float); t = h + (h - p) * 0.8
        else:
            t = h + np.array([0, 0.05, 0])
        if np.linalg.norm(t - h) < 1e-3: t = h + np.array([0, 0.02, 0])
        b.head = Vector(g2b([h])[0]); b.tail = Vector(g2b([t])[0]); eb[n] = b
    for n in order:
        if PARENT[n]: eb[n].parent = eb[PARENT[n]]; eb[n].use_connect = False
    for (n, par, h, t) in (extra or []):
        b = arm.edit_bones.new(n); b.head = Vector(g2b([h])[0]); b.tail = Vector(g2b([t])[0]); b.parent = arm.edit_bones[par]; b.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def assign_humanoid(arm_ob):
    from io_scene_vrm.editor.extension import get_armature_extension
    ext = get_armature_extension(arm_ob.data); ext.spec_version = ext.SPEC_VERSION_VRM1
    hb = ext.vrm1.humanoid.human_bones
    for n in PARENT:
        if n not in J: continue
        g = getattr(hb, snake(n), None)
        if g is None: print('no human bone', n); continue
        g.node.bone_name = n
    return ext
