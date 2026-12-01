# make_nagi.py：Blender（bpy）を画面なしで動かし、骨とスキンのある人物（ナギの仮の体）を作って nagi.glb に書き出す。
# 使い方：pip install bpy（5.3 で確認）→ python3 tools/make_nagi.py [出力.glb]
# 体：頂点と辺の「骨組み」に Skin 修飾子＋細分で滑らかな一枚の肌を作り、服は領域ごとに法線方向へ膨らませて段（裾・袖口）を出す。色は頂点色。
# 重み：骨からの自動（bone heat）。頭と髪は head の骨に 100%。骨の名前は VRM の humanoid と同じ。
# 座標（Blender）：+Z 上、-Y 正面、+X 体の左。glTF へ出ると +Y 上、+Z 正面。
import bpy, bmesh, math, sys
from mathutils import Vector
OUT = sys.argv[-1] if sys.argv[-1].endswith('.glb') else 'nagi.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)
SKIN, NAVY, WHITE, SHORTS, SHOE, SOLE, HAIR, SOCK = lin('#f6d3bd'), lin('#2b3566'), lin('#f4f1ee'), lin('#23233a'), lin('#f3efe8'), lin('#f0bf22'), lin('#3a2a2c'), lin('#f4f1ee')

# ── 体：骨組み（位置, 半径x, 半径y）──
N = {}; E = []
def node(k, p, r): N[k] = (Vector(p), r)
def edge(a, b): E.append((a, b))
node('pelvis', (0, 0.005, 0.895), (0.112, 0.088)); node('waist', (0, 0.0, 1.03), (0.083, 0.066)); node('chest', (0, -0.004, 1.16), (0.104, 0.078)); node('upper', (0, 0.0, 1.262), (0.09, 0.064)); node('neck0', (0, 0.004, 1.325), (0.036, 0.036)); node('neck1', (0, 0.0, 1.40), (0.034, 0.034))
edge('pelvis', 'waist'); edge('waist', 'chest'); edge('chest', 'upper'); edge('upper', 'neck0'); edge('neck0', 'neck1')
for sd, sg in (('L', 1), ('R', -1)):
    node('sh' + sd, (sg * 0.135, 0.0, 1.268), (0.043, 0.043)); node('el' + sd, (sg * 0.345, 0.006, 1.265), (0.031, 0.031)); node('wr' + sd, (sg * 0.535, 0.0, 1.265), (0.024, 0.021)); node('fi' + sd, (sg * 0.598, -0.004, 1.262), (0.036, 0.03)); node('ft' + sd, (sg * 0.632, -0.006, 1.26), (0.026, 0.024))
    edge('upper', 'sh' + sd); edge('sh' + sd, 'el' + sd); edge('el' + sd, 'wr' + sd); edge('wr' + sd, 'fi' + sd); edge('fi' + sd, 'ft' + sd)
    node('hp' + sd, (sg * 0.08, 0.004, 0.83), (0.078, 0.08)); node('th' + sd, (sg * 0.08, 0.0, 0.66), (0.062, 0.064)); node('kn' + sd, (sg * 0.078, -0.004, 0.48), (0.046, 0.048)); node('ca' + sd, (sg * 0.078, 0.012, 0.34), (0.047, 0.05)); node('an' + sd, (sg * 0.078, 0.008, 0.095), (0.03, 0.033))
    node('he' + sd, (sg * 0.078, -0.03, 0.04), (0.036, 0.037)); node('to' + sd, (sg * 0.08, -0.15, 0.03), (0.04, 0.027))
    edge('pelvis', 'hp' + sd); edge('hp' + sd, 'th' + sd); edge('th' + sd, 'kn' + sd); edge('kn' + sd, 'ca' + sd); edge('ca' + sd, 'an' + sd); edge('an' + sd, 'he' + sd); edge('he' + sd, 'to' + sd)
keys = list(N.keys()); me = bpy.data.meshes.new('frame'); me.from_pydata([N[k][0] for k in keys], [(keys.index(a), keys.index(b)) for a, b in E], [])
ob = bpy.data.objects.new('frame', me); bpy.context.scene.collection.objects.link(ob)
sk = ob.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True
for i, k in enumerate(keys): sv = me.skin_vertices[0].data[i]; sv.radius = N[k][1]; sv.use_root = (k == 'pelvis')
ss = ob.modifiers.new('sub', 'SUBSURF'); ss.levels = 2; ss.render_levels = 2
dg = bpy.context.evaluated_depsgraph_get(); body_me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); body = bpy.data.objects.new('body', body_me); bpy.context.scene.collection.objects.link(body); bpy.data.objects.remove(ob)

# ── 服：領域ごとに法線方向へ膨らませ、頂点色を塗る ──
def sm(a, b, x): t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
bm = bmesh.new(); bm.from_mesh(body_me); bm.normal_update(); col = bm.verts.layers.float_color.new('Color')
for v in bm.verts:
    x, y, z = v.co; ax = abs(x); c = SKIN; push = 0.0
    arm = ax > 0.15 and z > 1.18
    if z < 0.118 and not arm: c = SHOE if z > 0.034 else SOLE; push = 0.012 + (0.006 if z <= 0.034 else 0)          # 靴（底が黄色）
    elif z < 0.2 and not arm: c = SOCK; push = 0.004
    if 0.585 < z < 0.95 and not arm: c = SHORTS; push = 0.012 + 0.008 * (1 - sm(0.585, 0.70, z))                       # 短パン（裾が広がる）
    if (0.80 < z < 1.335 and ax < 0.15 and not (z < 0.9 and False)) or (arm and ax < 0.5):                             # 上着（裾は短パンに被る。左袖だけ白）
        c = WHITE if (x > 0.142 and arm) else NAVY
        push = 0.016 + 0.02 * (1 - sm(0.80, 0.93, z)) if not arm else 0.013 + 0.012 * sm(0.40, 0.5, ax)
        if z > 1.30: push = 0.02
        if arm and ax > 0.475: c = lin('#f0bf22') if x < 0 else NAVY                                                    # 袖口
    v.co += v.normal * push; v[col] = c
bm.to_mesh(body_me); bm.free()

# ── 頭：球を彫る。顔は正面からの投影で UV（絵は JS の canvas で描く）──
HC = Vector((0, -0.006, 1.468)); HR = (0.098, 0.106, 0.112)
def head_pt(d, k=1.0):   # d：単位ベクトル。k：頭より外へ出す倍率（髪用）
    dx, dy, dz = d; rx, ry, rz = HR
    t = max(0.0, min(1.0, (-0.05 - dz) / 0.95)); front = max(0.0, -dy)
    sx = 1 - 0.50 * t ** 1.5 * (0.35 + 0.65 * front ** 0.5) - 0.16 * t * (1 - front)       # あごへ向けて細く
    sy = 1 - 0.20 * t * t - 0.18 * t * (1 - front)                                          # 後ろ下（うなじ）は絞る
    p = Vector((dx * rx * sx, dy * ry * sy, dz * rz * (1.0 + 0.10 * t * front)))
    p.y -= 0.016 * t * front * (1 - t) * 4 * 0.5                                            # 頬〜口元を少し前へ
    p.y -= 0.011 * math.exp(-((dx / 0.13) ** 2 + ((dz + 0.30) / 0.11) ** 2)) * front        # 鼻
    p.y += 0.006 * math.exp(-(((abs(dx) - 0.36) / 0.14) ** 2 + ((dz + 0.02) / 0.1) ** 2)) * front   # 目のくぼみ
    return HC + p * k
def sphere(nu, nv, fn, keep=None):
    bm = bmesh.new(); grid = []
    for j in range(nv + 1):
        th = math.pi * j / nv; row = []
        for i in range(nu):
            ph = 2 * math.pi * i / nu; d = Vector((math.sin(th) * math.sin(ph), -math.sin(th) * math.cos(ph), math.cos(th))); row.append(bm.verts.new(fn(d)) if (j not in (0, nv) or i == 0) else None)
        if j in (0, nv): row = [row[0]] * nu
        grid.append(row)
    for j in range(nv):
        for i in range(nu):
            a, b, c, d = grid[j][i], grid[j][(i + 1) % nu], grid[j + 1][(i + 1) % nu], grid[j + 1][i]; vs = []
            for q in (a, d, c, b):
                if q not in vs: vs.append(q)
            if len(vs) >= 3:
                try: bm.faces.new(vs)
                except ValueError: pass
    return bm
bm = sphere(40, 28, lambda d: head_pt(d)); bmesh.ops.subdivide_edges(bm, edges=[], cuts=1)
uv = bm.loops.layers.uv.new('UVMap'); col = bm.verts.layers.float_color.new('Color')
for f in bm.faces:
    f.smooth = True
    for l in f.loops: p = l.vert.co; l[uv].uv = ((p.x + 0.13) / 0.26, (p.z - 1.335) / 0.26)
for v in bm.verts: v[col] = (1, 1, 1, 1)
head_me = bpy.data.meshes.new('face'); bm.to_mesh(head_me); bm.free(); head = bpy.data.objects.new('face', head_me); bpy.context.scene.collection.objects.link(head)

# ── 髪：頭を包む殻（生え際は波形）＋前髪と横髪の房（先細りの帯）＋結び目 ──
bm = bmesh.new(); hair_col = bm.verts.layers.float_color.new('Color')
def strand(pts, w0, w1, th, sides=6, tw=0.0):   # pts：中心線。幅 w0→w1（先は尖る）
    rings = []; n = len(pts)
    for i, p in enumerate(pts):
        u = i / (n - 1); tg = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); out = (p - HC).normalized(); side = tg.cross(out).normalized(); nrm = side.cross(tg).normalized()
        w = (w0 + (w1 - w0) * u) * (1 - u ** 2.2) * 0.5 + 0.0012; t2 = th * (1 - 0.6 * u) * 0.5; ring = []
        for k in range(sides):
            a = 2 * math.pi * k / sides; ring.append(bm.verts.new(p + side * math.cos(a) * w + nrm * (math.sin(a) * t2 + t2 * 0.6)))
        rings.append(ring)
    for i in range(n - 1):
        for k in range(sides): bm.faces.new((rings[i][k], rings[i][(k + 1) % sides], rings[i + 1][(k + 1) % sides], rings[i + 1][k]))
    bm.faces.new(rings[-1]); bm.faces.new(list(reversed(rings[0])))
def on_head(az, el, k):   # az：正面 0、+で体の左。el：仰角
    d = Vector((math.cos(el) * math.sin(az), -math.cos(el) * math.cos(az), math.sin(el))); return head_pt(d, k)
def hairline(az):   # 生え際の仰角（正面は額の上、横はこめかみ、後ろはうなじ）
    a = abs(az); return 0.62 - 0.15 * (a / 1.0) ** 2 if a < 1.0 else (0.47 - 1.25 * sm(1.0, 1.9, a))
# 殻
nu, nv = 56, 22; grid = []
for j in range(nv + 1):
    row = []
    for i in range(nu):
        az = -math.pi + 2 * math.pi * i / nu; lo = hairline(az) - 0.05 + 0.04 * math.sin(az * 9) + 0.025 * math.sin(az * 23); el = math.pi / 2 - (math.pi / 2 - lo) * (j / nv)
        row.append(bm.verts.new(on_head(az, el, 1.045 + 0.02 * math.sin(az * 14) ** 2 * (j / nv)))) if j > 0 else row.append(None)
    grid.append(row)
topv = bm.verts.new(on_head(0, math.pi / 2, 1.05))
for i in range(nu): bm.faces.new((topv, grid[1][(i + 1) % nu], grid[1][i]))
for j in range(1, nv):
    for i in range(nu): bm.faces.new((grid[j][i], grid[j][(i + 1) % nu], grid[j + 1][(i + 1) % nu], grid[j + 1][i]))
# 前髪：額の上から目の上へ、交互に流す
import random; random.seed(4)
for i, az in enumerate([-0.86, -0.66, -0.47, -0.3, -0.13, 0.04, 0.22, 0.4, 0.58, 0.78]):
    e0 = hairline(az) + 0.16; e1 = 0.03 + 0.1 * abs(az) + random.uniform(-0.03, 0.03); sw = (0.1 if i % 2 else -0.06) + random.uniform(-0.04, 0.04) + 0.09
    pts = [on_head(az + sw * (t ** 1.6), e0 + (e1 - e0) * t, 1.07 + 0.035 * math.sin(t * math.pi) + 0.012 * t) for t in [k / 9 for k in range(10)]]
    strand(pts, 0.062, 0.03, 0.012)
# 横髪：こめかみからあごの横へ
for sg in (1, -1):
    for az0, e1, w in ((1.08, -0.62, 0.04), (1.3, -0.4, 0.045), (0.95, -0.2, 0.034)):
        pts = [on_head(sg * (az0 - 0.1 * t * t), 0.5 + (e1 - 0.5) * t, 1.07 + 0.05 * t * (1 + 0.5 * t)) for t in [k / 10 for k in range(11)]]
        strand(pts, w, 0.016, 0.012)
# 後ろ髪の襟足の房と、高い位置の結び目
for az in [x * 0.26 + 1.75 for x in range(11)]:
    pts = [on_head(az + 0.05 * math.sin(az * 5) * t, hairline(az if az < math.pi else az - 2 * math.pi) + 0.1 - 0.42 * t, 1.055 + 0.05 * t * t) for t in [k / 6 for k in range(7)]]; strand(pts, 0.05, 0.02, 0.012)
knot = on_head(math.pi, 0.72, 1.12)
for j in range(1, 8):
    pass
for v in bm.verts: v[hair_col] = HAIR
for f in bm.faces: f.smooth = True
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
hair_me = bpy.data.meshes.new('hair'); bm.to_mesh(hair_me); bm.free(); hair = bpy.data.objects.new('hair', hair_me); bpy.context.scene.collection.objects.link(hair)
bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.034, location=knot); kn = bpy.context.active_object; kn.scale = (1, 1.15, 1)
kc = kn.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
for d in kc.data: d.color = HAIR
for p in kn.data.polygons: p.use_smooth = True

# ── 骨（VRM の humanoid の名前）──
arm_d = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm_d); bpy.context.scene.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
def bone(name, h, t, parent=None, connect=False):
    b = arm_d.edit_bones.new(name); b.head = h; b.tail = t; b.roll = 0
    if parent: b.parent = arm_d.edit_bones[parent]
    return b
bone('hips', (0, 0, 0.90), (0, 0, 0.99)); bone('spine', (0, 0, 0.99), (0, 0, 1.09), 'hips'); bone('chest', (0, 0, 1.09), (0, 0, 1.19), 'spine'); bone('upperChest', (0, 0, 1.19), (0, 0, 1.31), 'chest'); bone('neck', (0, 0, 1.31), (0, 0, 1.385), 'upperChest'); bone('head', (0, 0, 1.385), (0, 0, 1.58), 'neck')
for sd, sg in (('left', 1), ('right', -1)):
    bone(sd + 'Shoulder', (sg * 0.02, 0, 1.268), (sg * 0.125, 0, 1.268), 'upperChest'); bone(sd + 'UpperArm', (sg * 0.125, 0, 1.268), (sg * 0.345, 0, 1.265), sd + 'Shoulder'); bone(sd + 'LowerArm', (sg * 0.345, 0, 1.265), (sg * 0.542, 0, 1.265), sd + 'UpperArm'); bone(sd + 'Hand', (sg * 0.542, 0, 1.265), (sg * 0.64, 0, 1.262), sd + 'LowerArm')
    bone(sd + 'UpperLeg', (sg * 0.08, 0, 0.855), (sg * 0.078, 0, 0.48), 'hips'); bone(sd + 'LowerLeg', (sg * 0.078, 0, 0.48), (sg * 0.078, 0, 0.09), sd + 'UpperLeg'); bone(sd + 'Foot', (sg * 0.078, 0, 0.09), (sg * 0.079, -0.1, 0.025), sd + 'LowerLeg'); bone(sd + 'Toes', (sg * 0.079, -0.1, 0.025), (sg * 0.08, -0.18, 0.025), sd + 'Foot')
bpy.ops.object.mode_set(mode='OBJECT')
# 体は自動の重み
for o in bpy.context.scene.objects: o.select_set(False)
body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
empty = sum(1 for v in body_me.vertices if not v.groups); print('body verts', len(body_me.vertices), 'unweighted', empty, 'groups', len(body.vertex_groups))
# 重みを少しならす（肘・膝・肩の折れを丸く）
bpy.context.view_layer.objects.active = body; bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
try: bpy.ops.object.vertex_group_smooth(group_select_mode='ALL', factor=0.5, repeat=3, expand=0.0)
except Exception as ex: print('smooth skipped', ex)
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False); bpy.ops.object.mode_set(mode='OBJECT')
# 頭・髪は head に固定
for o in (head, hair, kn):
    o.parent = rig; g = o.vertex_groups.new(name='head'); g.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE'); m = o.modifiers.new('arm', 'ARMATURE'); m.object = rig
for o, nm in ((body, 'body'), (head, 'face'), (hair, 'hair'), (kn, 'hair')):
    mat = bpy.data.materials.get(nm) or bpy.data.materials.new(nm); o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
    ca = o.data.color_attributes.get('Color')
    if ca: o.data.color_attributes.active_color = ca; o.data.color_attributes.render_color_index = list(o.data.color_attributes).index(ca)
# 髪は1つに
for o in bpy.context.scene.objects: o.select_set(False)
hair.select_set(True); kn.select_set(True); bpy.context.view_layer.objects.active = hair; bpy.ops.object.join()
for o in bpy.context.scene.objects: o.select_set(True)
kw = dict(filepath=OUT, export_format='GLB', use_selection=False, export_apply=True, export_skins=True, export_animations=False, export_yup=True, export_normals=True, export_texcoords=True, export_materials='EXPORT')
try: bpy.ops.export_scene.gltf(export_vertex_color='ACTIVE', export_all_vertex_colors=False, **kw)
except TypeError as ex: print('retry export', ex); bpy.ops.export_scene.gltf(**kw)
for o in bpy.context.scene.objects:
    if o.type == 'MESH': o.data.calc_loop_triangles(); print(o.name, 'verts', len(o.data.vertices), 'tris', len(o.data.loop_triangles))
print('bones', len(arm_d.bones))
