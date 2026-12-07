# glbio.py：途中の形を見るための最小の GLB 書き出し（位置・法線・色・三角形。骨なし）。preview.js で見る。
import json, struct
import numpy as np


def vnormals(v, t):
    n = np.zeros_like(v)
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for k in range(3):
        np.add.at(n, t[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def write_glb(path, meshes):
    """meshes：[{name, v (N,3), t (M,3), n?(N,3), color (r,g,b)}]"""
    bin_ = bytearray(); views = []; accs = []; gmesh = []; nodes = []; mats = []
    def add(arr, target, comp, typ):
        nonlocal bin_
        b = arr.tobytes(); off = len(bin_); bin_ += b
        while len(bin_) % 4: bin_ += b'\0'
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(b), 'target': target})
        a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(arr), 'type': typ}
        if typ == 'VEC3' and comp == 5126:
            a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    for m in meshes:
        v = np.asarray(m['v'], np.float32); t = np.asarray(m['t'], np.uint32)
        n = np.asarray(m.get('n') if m.get('n') is not None else vnormals(v.astype(float), t.astype(int)), np.float32)
        ip = add(v, 34962, 5126, 'VEC3'); inn = add(n, 34962, 5126, 'VEC3'); ii = add(t.reshape(-1), 34963, 5125, 'SCALAR')
        attrs = {'POSITION': ip, 'NORMAL': inn}
        if m.get('uv') is not None:
            attrs['TEXCOORD_0'] = add(np.asarray(m['uv'], np.float32), 34962, 5126, 'VEC2')
        mats.append({'name': m.get('name', 'm'), 'pbrMetallicRoughness': {'baseColorFactor': list(m.get('color', (0.9, 0.8, 0.75))) + [1], 'metallicFactor': 0, 'roughnessFactor': 1}})
        gmesh.append({'name': m.get('name', 'm'), 'primitives': [{'attributes': attrs, 'indices': ii, 'material': len(mats) - 1}]})
        nodes.append({'name': m.get('name', 'm'), 'mesh': len(gmesh) - 1})
    j = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': gmesh, 'materials': mats,
         'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
    js = json.dumps(j).encode()
    while len(js) % 4: js += b' '
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
    open(path, 'wb').write(out)
