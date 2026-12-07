# props_test.py：小道具だけの試し（docs/95 §8）。bpy の空の場面に素体（体＋服）と骨を置き、props.add_props で小道具を付けて glb に書き出す。
#   python3 tools/charbuild/props_test.py /tmp/claude-0/cb/out/props.glb [nocloth]
#   → node tools/charbuild/preview.js /tmp/claude-0/cb/out/props.glb shots/charbuild/props_v1 body,face
# 服の形は cloth.py の置き場（CB_CACHE）にあれば数秒、無ければ数分。nocloth なら体だけ（小道具は体の面に合わせて付く）。
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
import bpy
import build, body, tex, cloth, props
from rig import make_armature


def main(out, with_cloth=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    BV, BF = build.build_body_mesh(); BF = build.fix_winding(BV, BF, body.body_sdf)
    arm = make_armature('Armature', cloth.extra_bones())
    T = tex.Textures()
    bo = cloth.dress_body(BV, BF, T, arm)
    objs = [bo]
    params = {'T': T}
    if with_cloth: objs += cloth.make_clothes(BV, BF, T, arm)
    else: params['surfaces'] = [body.body_sdf]
    objs += props.add_props(arm, bo, params)
    for o in bpy.context.scene.objects: o.select_set(False)
    r = bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_skins=True, export_animations=False, export_morph=False)
    print('export', r, out, os.path.getsize(out))


if __name__ == '__main__':
    main(os.path.abspath(sys.argv[1]), 'nocloth' not in sys.argv[2:])
