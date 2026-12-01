# 密度の案 (B)：Blender（pip の bpy）で立体の建物と小物を作り、AO を頂点色へ焼いて glTF に出す。
#   python3 tools/make_b.py   →  assets/lab_b.glb
# Blender の座標：X＝間口、-Y＝正面（道の側）、Z＝上。glTF では正面が +Z になる。
import bpy, bmesh, math, random, os, sys, time
from mathutils import Vector
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'lab_b.glb')
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
parts = []   # (object, base color, lit)

def new_obj(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob); return ob

def box(a, b, col, lit=False, name='p'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = (b[0]-a[0]), (b[1]-a[1]), (b[2]-a[2])
    for v in bm.verts: v.co = Vector(((v.co.x+0.5)*sx+a[0], (v.co.y+0.5)*sy+a[1], (v.co.z+0.5)*sz+a[2]))
    ob = new_obj(name, bm); parts.append((ob, col, lit)); return ob

def cyl(c, r, h, col, axis='z', seg=10, name='c'):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
    for v in bm.verts:
        x, y, z = v.co
        if axis == 'x': v.co = Vector((z, y, x))
        elif axis == 'y': v.co = Vector((x, z, y))
    for v in bm.verts: v.co += Vector(c)
    ob = new_obj(name, bm); parts.append((ob, col, False)); return ob

def slab(pts, thick, col, name='s'):   # 傾いた板（屋根）。pts＝4隅（上面）
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in pts]; f = bm.faces.new(vs); bm.normal_update()
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); n = f.normal.copy()
    for v in [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]: v.co -= n * thick
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_obj(name, bm); parts.append((ob, col, False)); return ob

def cut(body, cutters):
    for c in cutters:
        m = body.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'
        with bpy.context.temp_override(object=body, active_object=body, selected_objects=[body]): bpy.ops.object.modifier_apply(modifier=m.name)
        bpy.data.objects.remove(c)

def grid_slice(ob, step=0.55):   # AO を頂点で持つための分割
    bm = bmesh.new(); bm.from_mesh(ob.data)
    for axis in range(3):
        lo = min(v.co[axis] for v in bm.verts); hi = max(v.co[axis] for v in bm.verts); k = lo + step
        while k < hi - 0.05:
            n = [0, 0, 0]; n[axis] = 1; p = [0, 0, 0]; p[axis] = k
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=n); k += step
    bm.to_mesh(ob.data); bm.free()

def window(body_cut, x, z, w, h, frame, lit, mull=2, sill=True, depth=0.16):
    c = box((x, -0.01, z), (x + w, depth, z + h), (0, 0, 0)); parts.pop(); body_cut.append(c)
    glass = (0.95, 0.78, 0.50) if lit else (0.32, 0.36, 0.56)
    box((x, depth - 0.05, z), (x + w, depth - 0.03, z + h), glass, lit)
    t = 0.045
    for (a, b) in [((x - t, -0.03, z - t), (x + w + t, 0.03, z)), ((x - t, -0.03, z + h), (x + w + t, 0.03, z + h + t)), ((x - t, -0.03, z), (x, 0.03, z + h)), ((x + w, -0.03, z), (x + w + t, 0.03, z + h))]: box(a, b, frame)
    for i in range(1, mull): box((x + w * i / mull - 0.02, depth - 0.09, z), (x + w * i / mull + 0.02, depth - 0.04, z + h), frame)
    box((x, depth - 0.09, z + h * 0.62), (x + w, depth - 0.04, z + h * 0.62 + 0.03), frame)
    if sill: box((x - 0.1, -0.09, z - t - 0.05), (x + w + 0.1, 0.02, z - t), (0.74, 0.73, 0.74))
    if lit and random.random() < 0.8:   # カーテン
        cw = w * random.uniform(0.15, 0.3); box((x, depth - 0.075, z), (x + cw, depth - 0.055, z + h), (0.85, 0.74, 0.62), True); box((x + w - cw, depth - 0.075, z), (x + w, depth - 0.055, z + h), (0.85, 0.74, 0.62), True)

def ac_unit(x, y, z):
    box((x, y - 0.3, z), (x + 0.78, y, z + 0.56), (0.80, 0.79, 0.76)); cyl((x + 0.28, y - 0.31, z + 0.28), 0.2, 0.03, (0.36, 0.36, 0.4), 'y', 14)
    for i in range(6): box((x + 0.56, y - 0.31, z + 0.08 + i * 0.07), (x + 0.74, y - 0.3, z + 0.11 + i * 0.07), (0.5, 0.5, 0.52))
    box((x + 0.05, y - 0.26, z - 0.1), (x + 0.15, y - 0.04, z), (0.4, 0.4, 0.42)); box((x + 0.63, y - 0.26, z - 0.1), (x + 0.73, y - 0.04, z), (0.4, 0.4, 0.42))

def pipe(x, y, z0, z1, col=(0.72, 0.71, 0.69), r=0.035):
    cyl((x, y, (z0 + z1) / 2), r, z1 - z0, col, 'z', 8)
    z = z0 + 0.5
    while z < z1: box((x - r - 0.012, y - r - 0.012, z), (x + r + 0.012, y + 0.02, z + 0.03), (0.3, 0.3, 0.33)); z += 1.2

def house(idx, W, H, D, wall, roofc, style):
    global parts; parts = []; cutters = []
    body = box((-W / 2, 0, 0), (W / 2, D, H), wall, name='body'); fr = (0.86, 0.87, 0.9) if idx % 2 else (0.30, 0.26, 0.24)
    fh = H / 2
    # 2階の窓と、ベランダ
    n2 = 3 if W > 7.6 else 2
    for i in range(n2):
        ww = 1.6; x = -W / 2 + W / n2 * (i + 0.5) - ww / 2; window(cutters, x, fh + 0.95, ww, 1.25, fr, random.random() < 0.5)
        if random.random() < 0.6: ac_unit(x + 0.3, -0.02 if style != 'balcony' else -0.75, fh + 0.12 if style == 'balcony' else fh + 0.2)
    if style == 'balcony':
        bw = W - 0.8; box((-bw / 2, -0.9, fh - 0.05), (bw / 2, 0, fh + 0.08), (0.7, 0.69, 0.7)); box((-bw / 2, -0.9, fh + 0.95), (bw / 2, -0.84, fh + 1.0), (0.82, 0.82, 0.84))
        x = -bw / 2
        while x < bw / 2: box((x, -0.89, fh + 0.08), (x + 0.03, -0.86, fh + 0.95), (0.82, 0.82, 0.84)); x += 0.13
        for sx in (-bw / 2, bw / 2 - 0.05): box((sx, -0.9, fh + 0.08), (sx + 0.05, 0, fh + 1.0), (0.82, 0.82, 0.84))
        cyl((0, -0.6, fh + 1.75), 0.015, bw - 0.4, (0.7, 0.72, 0.75), 'x', 6)   # 物干し竿
        for k in range(5):
            cx = -bw / 2 + 0.6 + k * (bw - 1.2) / 5; cc = (random.uniform(0.5, 0.95), random.uniform(0.5, 0.9), random.uniform(0.55, 0.95)); box((cx, -0.61, fh + 1.2 + random.uniform(0, 0.15)), (cx + random.uniform(0.3, 0.6), -0.59, fh + 1.74), cc)
    # 1階：戸・窓・庇・段
    dx = W * 0.14
    c = box((dx, -0.01, 0.12), (dx + 0.9, 0.22, 2.15), (0, 0, 0)); parts.pop(); cutters.append(c)
    box((dx, 0.14, 0.12), (dx + 0.9, 0.18, 2.15), (0.24, 0.20, 0.20) if idx % 2 == 0 else (0.22, 0.30, 0.36)); box((dx + 0.6, 0.12, 0.6), (dx + 0.74, 0.15, 1.9), (0.95, 0.80, 0.52), True)
    box((dx + 0.08, 0.1, 1.0), (dx + 0.12, 0.14, 1.25), (0.8, 0.78, 0.7))
    box((dx - 0.25, -0.75, 2.3), (dx + 1.15, 0.0, 2.38), (0.5, 0.5, 0.55)); box((dx - 0.2, -0.5, 0), (dx + 1.1, 0, 0.12), (0.6, 0.59, 0.6))   # 庇・段
    box((dx + 1.12, -0.06, 1.75), (dx + 1.22, 0.0, 1.9), (1.0, 0.92, 0.7), True)   # 玄関灯
    box((dx + 1.1, -0.05, 1.2), (dx + 1.4, 0, 1.42), (0.5, 0.2, 0.18))             # 郵便受け
    window(cutters, -W / 2 + 0.7, 0.95, 1.7, 1.2, fr, random.random() < 0.6)
    if W > 7.4: window(cutters, W / 2 - 2.1, 1.25, 1.2, 0.8, fr, random.random() < 0.5, 2)
    ac_unit(-W / 2 + 0.9, -0.02, 0.1)
    box((W / 2 - 0.75, -0.14, 0.75), (W / 2 - 0.42, 0, 1.2), (0.45, 0.47, 0.52)); pipe(W / 2 - 0.58, -0.05, 0, 0.75, (0.4, 0.4, 0.42), 0.02)   # ガスのメーター
    box((-W / 2, -0.03, 0), (W / 2, 0, 0.3), (0.52, 0.51, 0.53))   # 基礎
    box((-W / 2, -0.04, fh - 0.06), (W / 2, 0, fh + 0.04), tuple(c * 0.86 for c in wall))   # 胴差しの見切り
    pipe(-W / 2 + 0.12, -0.05, 0, H); pipe(W / 2 - 0.12, -0.05, 0, H, (0.6, 0.56, 0.52))
    # 屋根：瓦の段（棟は道と平行）
    ov = 0.5; rh = 1.7; rows = 9; half = D / 2 + ov
    for sgn in (-1, 1):
        for k in range(rows):
            t0 = k / rows; t1 = (k + 1) / rows + 0.02
            y0 = D / 2 + sgn * half * (1 - t0); y1 = D / 2 + sgn * half * (1 - t1); z0 = H - ov * rh / (D / 2) + (rh + ov * rh / (D / 2)) * t0 + 0.05; z1 = H - ov * rh / (D / 2) + (rh + ov * rh / (D / 2)) * t1 + 0.05
            pts = [(-W / 2 - 0.3, y0, z0), (W / 2 + 0.3, y0, z0), (W / 2 + 0.3, y1, z1 + 0.035), (-W / 2 - 0.3, y1, z1 + 0.035)]
            if sgn > 0: pts = pts[::-1]
            cc = tuple(c * random.uniform(0.9, 1.08) for c in roofc); slab(pts, 0.05, cc)
    cyl((0, D / 2, H + rh + 0.1), 0.09, W + 0.7, tuple(c * 0.8 for c in roofc), 'x', 8)   # 棟
    for sgn in (-1, 1):   # 妻壁
        bm = bmesh.new(); y0 = 0 if sgn < 0 else D; x = sgn * W / 2
        vs = [bm.verts.new((x, 0, H)), bm.verts.new((x, D, H)), bm.verts.new((x, D / 2, H + rh))]; bm.faces.new(vs if sgn > 0 else vs[::-1]); ob = new_obj('gable', bm); parts.append((ob, tuple(c * 0.95 for c in wall), False))
    cyl((0, -ov + 0.02, H - ov * rh / (D / 2) + 0.0), 0.055, W + 0.6, (0.62, 0.62, 0.66), 'x', 8)   # 軒樋
    # アンテナ
    ax = W * 0.25; cyl((ax, D / 2, H + rh + 1.2), 0.02, 2.2, (0.3, 0.3, 0.34), 'z', 6)
    for k in range(6): box((ax - 0.45 + k * 0.05, D / 2 - 0.012, H + rh + 1.5 + k * 0.13), (ax + 0.45 - k * 0.05, D / 2 + 0.012, H + rh + 1.52 + k * 0.13), (0.3, 0.3, 0.34))
    cut(body, cutters); grid_slice(body)
    return finish('house%d' % idx)

def finish(name):
    """部品をまとめ、AO を焼いて、色×AO を頂点色にする。灯る部分は別の物体にする。"""
    global parts
    outs = []
    for lit in (False, True):
        sel = [(o, c) for (o, c, l) in parts if l == lit]
        if not sel: continue
        for o, c in sel:
            me = o.data; ca = me.color_attributes.new('base', 'FLOAT_COLOR', 'CORNER')
            for d in ca.data: d.color = (c[0], c[1], c[2], 1.0)
        objs = [o for o, _ in sel]
        with bpy.context.temp_override(active_object=objs[0], object=objs[0], selected_objects=objs, selected_editable_objects=objs): bpy.ops.object.join()
        ob = objs[0]; ob.name = name + ('_lit' if lit else ''); outs.append((ob, lit))
    parts = []
    return outs

def bake(obs):
    scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = 24
    scene.render.bake.use_selected_to_active = False; scene.render.bake.target = 'VERTEX_COLORS'
    world = bpy.data.worlds.new('w'); scene.world = world
    gm = bpy.data.meshes.new('ground'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=60); bm.to_mesh(gm); bm.free(); g = bpy.data.objects.new('ground', gm); scene.collection.objects.link(g)
    mat = bpy.data.materials.new('m'); mat.use_nodes = True
    for ob, lit in obs:
        me = ob.data; me.materials.clear(); me.materials.append(mat)
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
        ao = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = ao; me.color_attributes.render_color_index = me.color_attributes.find('Col')
        if not lit:
            for o2, _ in obs: o2.hide_render = (o2.name.split('_')[0] != ob.name.split('_')[0])   # ほかの家は隠す（原点に重なっているため）
            with bpy.context.temp_override(active_object=ob, object=ob, selected_objects=[ob], selected_editable_objects=[ob]): bpy.ops.object.bake(type='AO')
        base = me.color_attributes['base']
        for i, d in enumerate(ao.data):
            a = 1.0 if lit else (0.25 + 0.75 * min(1.0, d.color[0] * 1.15)); b = base.data[i].color; d.color = (b[0] * a, b[1] * a, b[2] * a, 1.0)
        me.color_attributes.remove(me.color_attributes['base'])
    bpy.data.objects.remove(g)

t0 = time.time(); allobs = []
allobs += house(0, 8.0, 5.9, 7.5, (0.80, 0.76, 0.69), (0.24, 0.27, 0.38), 'balcony')
allobs += house(1, 7.0, 6.1, 8.0, (0.60, 0.67, 0.72), (0.36, 0.25, 0.22), 'plain')
allobs += house(2, 9.0, 6.0, 7.0, (0.74, 0.70, 0.72), (0.22, 0.26, 0.30), 'balcony')
allobs += house(3, 7.5, 5.6, 7.5, (0.46, 0.38, 0.33), (0.25, 0.26, 0.33), 'plain')
# 小物：プロパンのボンベ2本、原付、ゴミ集積の箱
parts = []
for k in range(2): cyl((-0.2 + k * 0.4, -0.2, 0.55), 0.16, 1.0, (0.62, 0.64, 0.66), 'z', 12); cyl((-0.2 + k * 0.4, -0.2, 1.1), 0.07, 0.14, (0.3, 0.3, 0.33), 'z', 8)
box((-0.45, -0.42, 0), (0.45, 0, 0.05), (0.5, 0.5, 0.52)); allobs += finish('prop0')
parts = []
box((-0.7, -0.6, 0.1), (0.7, 0, 0.8), (0.30, 0.42, 0.36)); box((-0.74, -0.64, 0.8), (0.74, 0.02, 0.86), (0.36, 0.5, 0.42))
for sx in (-0.65, 0.6): box((sx, -0.55, 0), (sx + 0.05, -0.5, 0.1), (0.2, 0.2, 0.22)); box((sx, -0.1, 0), (sx + 0.05, -0.05, 0.1), (0.2, 0.2, 0.22))
allobs += finish('prop1')
parts = []
for x in (-0.55, 0.55): cyl((x, -0.3, 0.22), 0.22, 0.09, (0.12, 0.12, 0.14), 'y', 14)
box((-0.45, -0.38, 0.3), (0.35, -0.22, 0.52), (0.72, 0.70, 0.66)); box((-0.5, -0.42, 0.52), (0.05, -0.18, 0.62), (0.16, 0.15, 0.17)); box((0.3, -0.36, 0.3), (0.42, -0.24, 0.95), (0.72, 0.70, 0.66)); box((0.28, -0.55, 0.92), (0.4, -0.05, 0.96), (0.2, 0.2, 0.22)); box((0.36, -0.42, 0.6), (0.52, -0.18, 0.85), (0.72, 0.70, 0.66)); box((-0.75, -0.44, 0.55), (-0.45, -0.16, 0.8), (0.55, 0.2, 0.18))
allobs += finish('prop2')
print('built', len(allobs), 'objects', round(time.time() - t0, 1), 's'); sys.stdout.flush()
bake(allobs); print('baked', round(time.time() - t0, 1), 's')
tris = sum(len(o.data.polygons) for o, _ in allobs); print('tris', tris, {o.name: len(o.data.polygons) for o, _ in allobs})
for o, _ in allobs: o.select_set(True); o.hide_render = False
os.makedirs(os.path.dirname(OUT), exist_ok=True)
kw = dict(filepath=OUT, export_format='GLB', use_selection=True, export_apply=True, export_materials='NONE', export_normals=True, export_texcoords=False)
try: bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
except TypeError as e:
    print('retry export:', e); bpy.ops.export_scene.gltf(**kw)
print('wrote', OUT, os.path.getsize(OUT))
