# build.py：オリジナルの人物を 1 体、コードだけで作って VRM 1.0 に書き出す（Blender as a module＝pip の bpy 5.3、VRM-Addon-for-Blender）。
#   python3 tools/charbuild/build.py [出力.vrm]   環境変数：VRM_ADDON＝アドオンの io_scene_vrm を置いた所（既定 /tmp/claude-0/addons）、CB_CACHE＝途中の形の置き場
# 手順：距離の場（body.py・head.py）→ marching cubes → 四角の面（QuadriFlow）→ 場へ寄せ直す → 骨（rig.py）→ 重み（bone heat ＋手直し）→ 顔の描き込み・表情（face.py）
#       → 髪（hair.py）→ 服（cloth.py）→ 絵（tex.py）→ VRM（humanoid・表情・揺れ物）。
import sys, os, time, json, hashlib, pickle
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
sys.path.insert(0, os.environ.get('VRM_ADDON', '/tmp/claude-0/addons'))
import numpy as np
import bpy, bmesh
import body, head as headm
from sdf import mc, project, smax
from mesh import *
from rig import make_armature, assign_humanoid, PARENT
CACHE = os.environ.get('CB_CACHE', '/tmp/claude-0/cb/cache'); os.makedirs(CACHE, exist_ok=True)
T0 = time.time()
def log(*a): print('[cb %.1fs]' % (time.time() - T0), *a, flush=True)


def cached(key, fn, files):
    """重い段（marching cubes・QuadriFlow）の結果を、形の定義の中身の hash で置いておく（files＝その形に効く源だけ）。"""
    src = ''.join(open(os.path.join(HERE, f)).read() for f in files)
    h = hashlib.sha1((src + key).encode()).hexdigest()[:12]; f = os.path.join(CACHE, key + '_' + h + '.pkl')
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    r = fn(); pickle.dump(r, open(f, 'wb')); return r


WRIST = 0.505
def build_body_mesh():
    def run():
        v, t = mc(body.body_sdf, (-0.76, 0.0, -0.16), (0.76, 1.40, 0.17), 0.003, band=True); log('body mc', len(v))
        hv, ht = mc(lambda p: smax(body.body_sdf(p), 0.47 - p[:, 0], 0.003), (0.46, 1.15, -0.06), (0.74, 1.25, 0.12), 0.001, band=True); log('hand mc', len(hv))
        hob = new_obj('hand', hv, ht); quad_remesh(hob, 600, voxel=0.0012, sym=False); bisect(hob, (WRIST, 0, 0), (1, 0, 0), True)
        bob = new_obj('body', v, t); quad_remesh(bob, 4200, voxel=0.0025, sym=True)
        bisect(bob, (WRIST, 0, 0), (-1, 0, 0), True); bisect(bob, (-WRIST, 0, 0), (1, 0, 0), True)
        HV = get_v(hob); HF = faces_of(hob)
        rh = new_obj('rhand', HV * np.array([-1, 1, 1]), [f[::-1] for f in HF])
        ob = join([bob, hob, rh])
        bridge_open_loops(ob, lambda p: abs(p[0] - WRIST) < 0.004); bridge_open_loops(ob, lambda p: abs(p[0] + WRIST) < 0.004)
        V = get_v(ob); F = faces_of(ob); V = project(body.body_sdf, V, 5); V = relax(V, F, body.body_sdf, project, it=2, k=0.4)
        bpy.data.objects.remove(ob)
        return V, F
    return cached('body', run, ('sdf.py', 'body.py', 'mesh.py'))


def build_head_mesh():
    def run():
        f = lambda p: smax(headm.head_sdf(p), 1.262 - p[:, 1], 0.002)
        v, t = mc(f, (-0.11, 1.25, -0.13), (0.11, 1.52, 0.11), 0.0012, band=True)
        ob = new_obj('head', v, t); quad_remesh(ob, 1450, voxel=0.0015, sym=True)
        bisect(ob, (0, 1.268, 0), (0, 1, 0), True)
        V = get_v(ob); F = faces_of(ob); V = project(headm.head_sdf, V, 5); V = relax(V, F, headm.head_sdf, project, it=2, k=0.4)
        bpy.data.objects.remove(ob); return V, F
    return cached('head', run, ('sdf.py', 'head.py', 'mesh.py'))


def fix_winding(V, F, sdf_f):
    """面の向きを外向きに揃える（場の勾配と面の法線が逆なら裏返す）。"""
    from sdf import grad
    out = []
    C = np.array([V[f].mean(0) for f in F]); G = grad(sdf_f, C)
    for f, g in zip(F, G):
        a, b, c = V[f[0]], V[f[1]], V[f[2]]; n = np.cross(b - a, c - a)
        out.append(f if n @ g >= 0 else f[::-1])
    return out


def main(out_path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    import addon_utils; addon_utils.enable('io_scene_vrm', default_set=True)
    import tex, face, hair, cloth
    BV, BF = build_body_mesh(); BF = fix_winding(BV, BF, body.body_sdf); log('body', len(BV), len(BF))
    HV, HF = build_head_mesh(); HF = fix_winding(HV, HF, headm.head_sdf); log('head', len(HV), len(HF))
    arm = make_armature('Armature', hair.extra_bones() + cloth.extra_bones())
    ext = assign_humanoid(arm)
    T = tex.Textures()
    objs = []
    bo = cloth.dress_body(BV, BF, T, arm); objs.append(bo)
    fo = face.make_face(HV, HF, T, arm); objs += fo
    objs += hair.make_hair(T, arm)
    objs += cloth.make_clothes(BV, BF, T, arm)
    import props; objs += props.add_props(arm, bo, {'T': T})   # 小道具（背の刀 28°・斜め掛けの帯・紋・木の札・風鈴。props.py、docs/95「小道具の口」）
    T.finish()
    face.expressions(ext, fo)
    hair.springs(ext, arm); cloth.springs(ext, arm)
    meta = ext.vrm1.meta; meta.vrm_name = 'Nagi (KAZEKIRI, docs/94)'; meta.version = '0.2'
    a = meta.authors.add(); a.value = 'project_clef (Claude)'
    meta.avatar_permission = 'everyone'; meta.commercial_usage = 'corporation'; meta.allow_redistribution = True if hasattr(meta, 'allow_redistribution') else None
    # 書き出し
    for o in bpy.context.scene.objects: o.select_set(False)
    tris = 0
    for o in objs:
        me = o.data; me.calc_loop_triangles(); tris += len(me.loop_triangles)
    log('tris total', tris)
    r = bpy.ops.export_scene.vrm(filepath=out_path, armature_object_name=arm.name, ignore_warning=True)
    log('export', r, out_path, os.path.getsize(out_path) if os.path.exists(out_path) else -1)
    json.dump({'tris': tris, 'objects': {o.name: len(o.data.polygons) for o in objs}}, open(out_path + '.json', 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main(os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'assets', 'vrm_orig', 'orig.vrm')))
