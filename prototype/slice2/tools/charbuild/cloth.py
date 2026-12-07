# cloth.py：服（docs/94 §4.4）。服は体と別のメッシュ。作り方は「型紙」の代わりに、体の距離の場を部位ごとに膨らませた立体（ゆとり＝膨らませる量）を
# 縫い目と裁ち目の面で切り、QuadriFlow で四角に組み、裁ち目の蓋の面を捨てて開いた布にしてから、内へ厚み（Solidify、縁も閉じる）を付ける＝袖口・裾・襟・前の開きに布の厚みが出る。
# 重みは体（bone heat の結果）の近い頂点から写す（袴・靴は左右の脚を取り違えないよう同じ側から）。服に隠れた肌の面は消す。
#   上着＝短丈のブルゾン：腰丈（裾 100.2cm）、肩を落とす（肩の縫い目 ±17.9cm）、前は開き、リブの衿帯と裾・袖口のリブ、右袖だけ師の生成りの袖（肩の縫い目に藍の刺し子）。
#   T シャツ＝上着の裾から 4cm 出る（96.4cm）、前の開きから見える。袴パンツ＝腰 99・股 71・裾 21.6cm、腿に量、裾へ落ちる、前に深い襞 2 本ずつ、裾に布の折れ。
#   靴下（体に塗る）8.6〜21cm、スエードの靴と生ゴムの底。
# 寸法は docs/94 §8.4（cm、足元が原点）÷ 1.054（形は見本 B の大きさで書き、書き出しで SCALE 倍、mesh.py）。
import os, hashlib, pickle
import numpy as np, bpy, bmesh
from PIL import Image
from tex import mesh_obj, solid, normalize_limit, set_weights
from mesh import activate, new_obj, quad_remesh, get_v, faces_of, SCALE
from sdf import mc, smin, smax, grad, project
import body, face

def cm(v): return v / 100.0 / SCALE   # 設計の cm → 形の座標
# 絵の色＝設計の色 × 0.68：ゲームの光（日の色は HDR で 1 を超える）が絵の色を明るく見せる。見本の塗り直し（nagi.js の NAVY・HAIR_D）も設計の色のおよそ 0.68 倍で、
# 設計の髪 #2a2d4a ×0.68 ≒ HAIR_D (26,27,52)。そのまま塗ると上着は明るい青、袴は白っぽい藤色に光った（n4）
TEX_K = 0.68
HEX = lambda h: tuple(int(int(h[i:i + 2], 16) * TEX_K) for i in (1, 3, 5))
COL = dict(jacket=HEX('#36478a'), sleeve=HEX('#eee8dc'), rib=HEX('#3a4778'), tee=HEX('#f5f1e8'), hakama=HEX('#5f6883'), sock=HEX('#f3f0ea'), shoe=HEX('#d9d4c8'), sole=HEX('#c88b4e'))
Y_HEM, Y_TEE, Y_WAIST, Y_CROTCH, Y_HHEM, Y_SOCK, Y_SHOE = cm(100.2), cm(96.4), cm(99.0), cm(71.0), cm(21.6), cm(21.0), cm(8.6)
X_SEAM, X_CUFF = cm(17.9), 0.493
TH = 0.0032   # 布の厚み（形の座標）
CACHE = os.environ.get('CB_CACHE', '/tmp/claude-0/cb/cache')
B = body.body_sdf
sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))


# ── 上着 ──
def neck_hole(p): return smax(np.hypot(p[:, 0], p[:, 2] + 0.012) - 0.060, 1.185 - p[:, 1], 0.01)
def front_open(p):   # 前の開き：上は首の所で狭く、下へ開く（半幅 0.6〜2.2cm）
    w = 0.006 + np.clip((1.20 - p[:, 1]) / 0.25, 0, 1) * 0.016
    return smax(np.abs(p[:, 0]) - w, 0.02 - p[:, 2], 0.002)
def jacket_off(p):
    y = p[:, 1]; ax = np.abs(p[:, 0])
    torso = 0.020 + 0.018 * sm(1.13, 0.99, y) - 0.012 * sm(0.985, 0.958, y)   # 胸から下へ箱のゆとり、裾のリブで締まる
    arm = 0.011 + 0.006 * sm(0.40, 0.48, ax) - 0.004 * sm(0.478, 0.492, ax)      # 袖口で布がたまり、リブで締まる
    k = sm(0.15, 0.24, ax)
    return torso * (1 - k) + arm * k
def jacket_solid(p):
    d = B(p) - jacket_off(p)
    d = smax(d, Y_HEM - p[:, 1], 0.002); d = smax(d, np.abs(p[:, 0]) - X_CUFF, 0.002); d = smax(d, p[:, 1] - 1.27, 0.002)
    d = smax(d, -neck_hole(p), 0.004); d = smax(d, -front_open(p), 0.002)
    return d
JACKET_CUTS = [lambda p: p[:, 1] - Y_HEM, lambda p: np.abs(p[:, 0]) - X_CUFF, neck_hole, front_open]


# ── T シャツ（胴だけ。袖は上着の中）──
def tee_solid(p):
    d = B(p) - 0.010
    d = smax(d, Y_TEE - p[:, 1], 0.002); d = smax(d, np.abs(p[:, 0]) - 0.16, 0.004); d = smax(d, p[:, 1] - 1.25, 0.002)
    d = smax(d, -smax(np.hypot(p[:, 0], p[:, 2] + 0.010) - 0.050, 1.20 - p[:, 1], 0.008), 0.004)
    return d


# ── 袴パンツ ──
def hakama_solid(p):
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    t = np.clip((Y_CROTCH + 0.03 - y) / (Y_CROTCH + 0.03 - Y_HHEM), 0, 1)
    ax = np.abs(x)
    cx = 0.083 + 0.009 * t; rx = 0.066 + 0.007 * np.sin(np.pi * np.clip(t * 1.4, 0, 1)) + 0.002 * t; rz = 0.084 + 0.018 * t ** 0.8; cz = 0.004 + 0.010 * t   # 腿に量、裾へ前後に広がる。内の縁は 1.7〜2.6cm 離す
    dx = (ax - cx) / rx; dz = (z - cz) / rz; th = np.arctan2(dz, dx)   # th：外 0、前 +90°
    r = np.hypot(dx, dz)
    # 前の深い襞 2 本（腰から裾へ）、裾の布の折れ（低い周波数の波）
    pleat = sum(np.exp(-((th - a) / 0.13) ** 2) for a in (np.pi * 0.40, np.pi * 0.62)) * (0.06 + 0.06 * t)
    wave = (0.035 * np.cos(5 * th + 1.3) + 0.02 * np.cos(9 * th + 0.4)) * t ** 2
    leg = (r - 1 + pleat - wave) * np.minimum(rx, rz)
    # 腰と尻：腰の帯は体に沿い（T シャツの下に入る）、下へ腿の量へつながる
    waist = smax(B(p) - (0.006 + 0.012 * sm(0.90, 0.80, y)), 0.78 - y, 0.02)
    hip = (np.hypot(x / 0.150, (z - 0.004) / 0.112) - 1) * 0.11
    hip = smax(smax(hip, y - 0.90, 0.03), Y_CROTCH + 0.02 - y, 0.03)   # 尻の量は股より上だけ
    d = smin(smin(leg, hip, 0.035), waist, 0.02)
    d = smax(d, p[:, 1] - Y_WAIST, 0.002); d = smax(d, Y_HHEM - p[:, 1], 0.002)
    return np.minimum(d, smax(smax(B(p) - 0.006, p[:, 1] - Y_WAIST, 0.002), Y_HHEM + 0.01 - p[:, 1], 0.002))   # 体を必ず包む
HAKAMA_CUTS = [lambda p: p[:, 1] - Y_WAIST, lambda p: p[:, 1] - Y_HHEM]


# ── 靴 ──
def shoe_solid(p):
    d = B(p) - 0.007
    d = smin(d, smax(B(p) - 0.010, 0.022 - p[:, 1], 0.004), 0.004)
    d = smax(d, p[:, 1] - Y_SHOE, 0.003)
    d = smax(d, -p[:, 1] - 0.004, 0.002)
    return d


def _cached(key, fn, deps):
    """置き場の鍵＝形を決める関数（deps）の中身＋寸法の定数＋体の場と面の組み方の中身。cloth.py の他（色・重み・塗り分け）を直しても作り直さない。"""
    import inspect, mesh as meshm
    here = os.path.dirname(os.path.abspath(__file__))
    src = ''.join(inspect.getsource(f) for f in deps) + repr((Y_HEM, Y_TEE, Y_WAIST, Y_CROTCH, Y_HHEM, Y_SOCK, Y_SHOE, X_SEAM, X_CUFF, SCALE))
    src += ''.join(open(os.path.join(here, f)).read() for f in ('sdf.py', 'body.py')) + inspect.getsource(meshm.quad_remesh) + inspect.getsource(solid_mesh)
    f = os.path.join(CACHE, 'cloth_' + key + '_' + hashlib.sha1((src + key).encode()).hexdigest()[:12] + '.pkl')
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    r = fn(); pickle.dump(r, open(f, 'wb')); return r


def solid_mesh(key, f, lo, hi, faces, cell=0.003, voxel=0.003, sym=True, deps=()):
    def run():
        v, t = mc(f, lo, hi, cell, band=True)
        ob = new_obj(key, v, t); quad_remesh(ob, faces, voxel=voxel, sym=sym)
        V = get_v(ob); F = faces_of(ob); bpy.data.objects.remove(ob)
        return project(f, V, 5), F
    return _cached(key + repr((lo, hi, faces, cell, voxel, sym)), run, (f,) + tuple(deps))


def fix_winding(V, F, f):
    C = np.array([V[q].mean(0) for q in F]); G = grad(f, C); out = []
    for q, g in zip(F, G):
        a, b, c = V[q[0]], V[q[1]], V[q[2]]
        out.append(q if np.cross(b - a, c - a) @ g >= 0 else q[::-1])
    return out


def open_cuts(V, F, cuts, eps=0.0045):
    """裁ち目の蓋（切った面）を捨てる：面の中心が裁ち目の面に近く、面の向きが裁ち目の面の向きに近いもの。"""
    C = np.array([V[q].mean(0) for q in F])
    Nf = np.array([np.cross(V[q[1]] - V[q[0]], V[q[2]] - V[q[0]]) for q in F]); Nf /= np.linalg.norm(Nf, axis=1, keepdims=True) + 1e-12
    kill = np.zeros(len(F), bool)
    for g in cuts:
        d = g(C); G = grad(g, C); G /= np.linalg.norm(G, axis=1, keepdims=True) + 1e-12
        kill |= (np.abs(d) < eps) & (np.abs(np.einsum('ij,ij->i', G, Nf)) > 0.6)
    keep = [q for q, k in zip(F, kill) if not k]
    used = np.unique(np.concatenate([np.array(q) for q in keep])); remap = -np.ones(len(V), int); remap[used] = np.arange(len(used))
    return V[used], [[int(remap[i]) for i in q] for q in keep]


def thicken(ob, th=TH):
    """裁ち目の縁だけに厚み（use_rim_only：内側の面は作らない。材質は両面なので内は表の面の裏で見える）。
    内側の面まで作ると、膝・股で曲げた時に内の面が表を突き抜けて黒い斑になり（n7）、三角形も倍になった。"""
    activate(ob); m = ob.modifiers.new('solid', 'SOLIDIFY'); m.thickness = th * SCALE; m.offset = -1; m.use_rim = True; m.use_rim_only = True; m.use_even_offset = True
    bpy.context.view_layer.objects.active = ob
    with bpy.context.temp_override(object=ob, active_object=ob): bpy.ops.object.modifier_apply(modifier='solid')


# ── 重みを体から写す ──
BODY = {}
def body_weights(ob):
    names = [g.name for g in ob.vertex_groups]; n = len(ob.data.vertices); W = np.zeros((n, len(names)))
    for v in ob.data.vertices:
        for g in v.groups: W[v.index, g.group] = g.weight
    return names, W


def transfer(V, side_lock=True, k=4):
    BV, names, W = BODY['V'], BODY['names'], BODY['W']; out = np.zeros((len(V), W.shape[1]))
    for i0 in range(0, len(V), 512):
        P = V[i0:i0 + 512]; D = np.linalg.norm(P[:, None] - BV[None], axis=2)
        if side_lock:
            bad = (np.abs(P[:, 0:1]) > 0.012) & (np.sign(P[:, 0:1]) != np.sign(BV[None, :, 0])) & (np.abs(BV[None, :, 0]) > 0.004)
            D = np.where(bad, 9, D)
        idx = np.argsort(D, axis=1)[:, :k]; d = np.take_along_axis(D, idx, 1); w = 1 / (d + 0.004) ** 2; w /= w.sum(1, keepdims=True)
        out[i0:i0 + 512] = np.einsum('ik,ikj->ij', w, W[idx])
    return {nm: out[:, j] for j, nm in enumerate(names) if out[:, j].max() > 1e-3}


def smooth_weights(o, W, it=4, k=0.5):
    E = np.zeros(len(o.data.edges) * 2, int); o.data.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); n = len(o.data.vertices)
    deg = np.bincount(E.ravel(), minlength=n).astype(float) + 1e-9
    for _ in range(it):
        for key in W:
            w = W[key]; acc = np.bincount(E[:, 0], w[E[:, 1]], n) + np.bincount(E[:, 1], w[E[:, 0]], n)
            W[key] = w * (1 - k) + acc / deg * k
    return W


def sleeve_tex(base, stitch, W=256, H=256, seam=True):
    """袖の絵：u＝腕の周り、v＝肩の縫い目(1)→袖口(0)。肩の縫い目に刺し子（短い破線を 2 列）。"""
    img = np.zeros((H, W, 4)); img[..., :3] = np.array(base) / 255; img[..., 3] = 1
    if seam:
        u = (np.arange(W) + 0.5) / W; v = (np.arange(H) + 0.5) / H; U, Vv = np.meshgrid(u, v)
        for v0 in (0.975, 0.94):
            on = (np.abs(Vv - v0) < 0.006) & ((U * 36) % 1 < 0.55)
            img[on, :3] = np.array(stitch) / 255
    return Image.fromarray((img[::-1] * 255).astype(np.uint8), 'RGBA')


def sleeve_uv(V):
    ax = np.abs(V[:, 0]); u = (np.arctan2(V[:, 2] + 0.01, V[:, 1] - 1.205) / (2 * np.pi)) % 1.0
    v = np.clip((ax - X_SEAM) / (X_CUFF - X_SEAM), 0, 1)
    return np.stack([u, 1 - v], 1)


def assign(ob, region):
    from mesh import b2g
    me = ob.data; co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); V = b2g(co.reshape(-1, 3))
    for p in me.polygons: p.material_index = region(V[list(p.vertices)].mean(0))
    return V


def extra_bones(): return []


def dress_body(BV, BF, T, arm):
    """体（肌）：bone heat で重みを付け、重みを服へ写すために残す。隠れる肌は make_clothes で消す。靴下は体に塗る。"""
    ms = [T.material('Body_00_SKIN', solid(tuple(int(c * 255) for c in face.SKIN))), T.material('CLOTH_05', solid(COL['sock']))]
    ob = mesh_obj('Body', BV, BF, ms[0], arm); ob.data.materials.append(ms[1])
    for p, f in zip(ob.data.polygons, BF):
        y = BV[f].mean(0)[1]; p.material_index = 1 if Y_SHOE - 0.01 < y < Y_SOCK + 0.004 else 0
    bone_heat(ob, arm); normalize_limit(ob)
    BODY['ob'] = ob; BODY['V'] = BV; BODY['F'] = BF; BODY['names'], BODY['W'] = body_weights(ob)
    return ob


def bone_heat(ob, arm):
    nd = [b for b in arm.data.bones if b.name.endswith('Eye') or not (b.name in __import__('rig').PARENT)]
    for b in nd: b.use_deform = False
    for o in bpy.context.scene.objects: o.select_set(False)
    ob.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    ob.modifiers.clear(); r = bpy.ops.object.parent_set(type='ARMATURE_AUTO'); print('bone heat', r)
    for b in nd: b.use_deform = True


def make_clothes(BV, BF, T, arm):
    M = {k: T.material(n, solid(COL[k])) for k, n in (('jacket', 'CLOTH_00'), ('rib', 'CLOTH_02'), ('tee', 'CLOTH_03'), ('hakama', 'CLOTH_04'), ('shoe', 'CLOTH_06'), ('sole', 'CLOTH_07'))}
    M['sleeve'] = T.material('CLOTH_01', sleeve_tex(COL['sleeve'], (46, 58, 107)))
    M['jsleeve'] = T.material('CLOTH_08', sleeve_tex(COL['jacket'], (40, 50, 95)))
    out = []
    # 上着
    V, F = solid_mesh('jacket', jacket_solid, (-0.52, 0.93, -0.16), (0.52, 1.29, 0.17), 960, deps=(jacket_off, neck_hole, front_open))
    F = fix_winding(V, F, jacket_solid); V, F = open_cuts(V, F, JACKET_CUTS)
    ob = mesh_obj('Jacket', V, F, M['jacket'], arm, sleeve_uv(V))
    for k in ('sleeve', 'jsleeve', 'rib'): ob.data.materials.append(M[k])
    thicken(ob)
    def jreg(c):
        x, y, z = c
        if y < Y_HEM + 0.022 and abs(x) < 0.2: return 3                       # 裾のリブ
        if abs(x) > X_CUFF - 0.016: return 3                                  # 袖口のリブ
        if (front_open(c[None])[0] < 0.013 and z > 0) or neck_hole(c[None])[0] < 0.012: return 3   # 衿帯（前の開きの縁と首）
        if x < -X_SEAM: return 1                                              # 右袖（師の生成り）
        if x > X_SEAM: return 2
        return 0
    assign(ob, jreg); out.append(ob)
    # T シャツ
    V, F = solid_mesh('tee', tee_solid, (-0.2, Y_TEE - 0.01, -0.15), (0.2, 1.27, 0.16), 260)
    F = fix_winding(V, F, tee_solid); out.append(mesh_obj('Tee', V, F, M['tee'], arm))
    # 袴パンツ
    V, F = solid_mesh('hakama', hakama_solid, (-0.2, Y_HHEM - 0.01, -0.16), (0.2, Y_WAIST + 0.01, 0.17), 820)
    F = fix_winding(V, F, hakama_solid); V, F = open_cuts(V, F, HAKAMA_CUTS)
    ob = mesh_obj('Hakama', V, F, M['hakama'], arm); thicken(ob, TH * 0.9); out.append(ob)
    # 靴
    V, F = solid_mesh('shoe', shoe_solid, (-0.13, -0.01, -0.09), (0.13, Y_SHOE + 0.01, 0.16), 360, cell=0.002, voxel=0.002)
    F = fix_winding(V, F, shoe_solid)
    ob = mesh_obj('Shoes', V, F, M['shoe'], arm); ob.data.materials.append(M['sole'])
    assign(ob, lambda c: 1 if c[1] < 0.016 else 0); out.append(ob)
    # 重み（体から写す）
    from mesh import b2g
    for o in out:
        me = o.data; co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); V = b2g(co.reshape(-1, 3))
        W = transfer(V, side_lock=o.name in ('Hakama', 'Shoes'))
        if o.name in ('Hakama', 'Jacket'): W = smooth_weights(o, W, it=4, k=0.5)   # 布は体より重みを滑らかに（膝・股・肩で布が折れずに流れる）
        set_weights(o, W); normalize_limit(o)
    # 隠れる肌を消す（服の立体の中に入った面）
    fs = [jacket_solid, tee_solid, hakama_solid, shoe_solid]
    C = np.array([BV[q].mean(0) for q in BF]); inside = np.min([f(C) for f in fs], axis=0) < -0.003
    bo = BODY['ob']; bm = bmesh.new(); bm.from_mesh(bo.data); bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.faces[i] for i in np.nonzero(inside)[0]], context='FACES')
    bm.to_mesh(bo.data); bm.free(); bo.data.update()
    print('body faces hidden', int(inside.sum()), 'of', len(BF))
    return out


def springs(ext, arm): pass
