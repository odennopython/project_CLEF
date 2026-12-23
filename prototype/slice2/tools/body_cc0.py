# body_cc0.py：CC0 の VRoid の体（VRM 0.x）から、風切の 3 体（凪 B・相手 A・相手 C）を組む（docs/188）。
#   使い方：python3 -I tools/body_cc0.py <CC0 の .vrm の置き場> <出力の場所> [B,A,C]   → <出力の場所>/{B,A,C}.vrm（元の絵の大きさのまま。後で vrm_tex.py・vrm_slim.py）
#   元の体はファイルの中の meta に licenseName: CC0 と書かれた物だけを使う（読む時に確かめ、違えば止まる）。
#   やること：頭の高さを今の体に合わせて縮める（動き・カメラ・得物の寸法を変えない）、飾りを外す、髪を組み替える・移植する、瞳・髪・肌の絵を設計（docs/94）の色へ。
import sys, os, io, json, struct
import numpy as np
from PIL import Image

CT = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
CODE = {'u1': 5121, 'u2': 5123, 'u4': 5125, 'f4': 5126}

class Vrm:
    def __init__(s, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = s.J = json.loads(b[20:20 + n]); s.B = b[28 + n:]; s.V = J['extensions']['VRM']
        lic = s.V['meta'].get('licenseName'); assert lic == 'CC0', '%s は CC0 ではない（%s）' % (path, lic)
        s.src = s.V['meta']['title']; s.N = J['nodes']; s.img = []
        for im in J['images']:
            v = J['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); s.img.append([im.get('name', ''), im.get('mimeType'), s.B[o:o + v['byteLength']]])
        s.mesh = []
        for m in J['meshes']:
            P = m['primitives']; a0 = P[0]['attributes']; assert all(p['attributes'] == a0 for p in P)
            t0 = P[0].get('targets', []); s.mesh.append({'name': m['name'], 'at': {k: s.acc(i) for k, i in a0.items()}, 'tg': [{k: s.acc(i) for k, i in t.items()} for t in t0],
                'names': (P[0].get('extras') or {}).get('targetNames') or (m.get('extras') or {}).get('targetNames'), 'pr': [[p['material'], s.acc(p['indices']).reshape(-1).astype(np.int64)] for p in P]})
        s.skin = [{'joints': list(k['joints']), 'ibm': s.acc(k['inverseBindMatrices']).copy(), 'skeleton': k.get('skeleton')} for k in J['skins']]
    def acc(s, i):
        a = s.J['accessors'][i]; v = s.J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); t = np.dtype('<' + CT[a['componentType']]); c = NC[a['type']]; st = v.get('byteStride') or t.itemsize * c
        r = np.zeros((a['count'], c), t); raw = np.frombuffer(s.B, 'u1', offset=o, count=st * (a['count'] - 1) + t.itemsize * c)
        ix = (np.arange(a['count'])[:, None] * st + np.arange(t.itemsize * c)[None]).reshape(-1); return np.frombuffer(raw[ix].tobytes(), t).reshape(a['count'], c).copy()
    # 節
    def node(s, name): return next(i for i, n in enumerate(s.N) if n['name'] == name)
    def world(s):
        W = {}
        def go(i, o):
            assert not s.N[i].get('rotation') or np.allclose(s.N[i]['rotation'], [0, 0, 0, 1], atol=1e-4), 'rest に回りがある'
            W[i] = o + np.array(s.N[i].get('translation', [0, 0, 0]), float); [go(c, W[i]) for c in s.N[i].get('children', [])]
        for r in s.J['scenes'][0]['nodes']: go(r, np.zeros(3))
        return W
    def under(s, i): return [i] + [k for c in s.N[i].get('children', []) for k in s.under(c)]
    def meshnode(s, key): mi = next(i for i, m in enumerate(s.mesh) if key in m['name']); return mi, next(n for n in s.N if n.get('mesh') == mi)
    def matname(s, i): return s.J['materials'][i]['name']
    def tex(s, mat, prop='_MainTex'): return s.J['textures'][s.V['materialProperties'][mat]['textureProperties'][prop]]['source']
    def getimg(s, i): return Image.open(io.BytesIO(s.img[i][2])).convert('RGBA')
    def setimg(s, i, im): b = io.BytesIO(); im.save(b, 'PNG'); s.img[i][1:] = ['image/png', b.getvalue()]
    # 大きさ
    def scale(s, k):
        for n in s.N:
            if 'translation' in n: n['translation'] = [x * k for x in n['translation']]
        for m in s.mesh:
            m['at']['POSITION'] = m['at']['POSITION'] * np.float32(k)
            for t in m['tg']: t['POSITION'] = t['POSITION'] * np.float32(k)
        for k2 in s.skin: k2['ibm'][:, 12:15] *= k
        f = s.V['firstPerson'].get('firstPersonBoneOffset')
        if f: s.V['firstPerson']['firstPersonBoneOffset'] = {a: v * k for a, v in f.items()}
        A = s.V['secondaryAnimation']
        for g in A['boneGroups']: g['hitRadius'] *= k
        for g in A['colliderGroups']:
            for c in g['colliders']: c['radius'] *= k; c['offset'] = {a: v * k for a, v in c['offset'].items()}
    # 部品を捨てる（keep(材質の名, その部品の番号) が偽の物）
    def drop(s, mesh, keep):
        mi, _ = s.meshnode(mesh); m = s.mesh[mi]; m['pr'] = [p for i, p in enumerate(m['pr']) if keep(s.matname(p[0]), i)]; s.compact(m)
    def compact(s, m):   # 使わない頂点を捨てる
        u = np.unique(np.concatenate([p[1] for p in m['pr']])); r = np.full(len(m['at']['POSITION']), -1); r[u] = np.arange(len(u))
        m['at'] = {k: v[u] for k, v in m['at'].items()}; m['tg'] = [{k: v[u] for k, v in t.items()} for t in m['tg']]
        for p in m['pr']: p[1] = r[p[1]]
    def dropnodes(s, dead):   # 節を捨て、番号を詰める
        dead = set(dead); mp = {}; k = 0
        for i in range(len(s.N)):
            if i not in dead: mp[i] = k; k += 1
        for i, n in enumerate(s.N):
            if 'children' in n: n['children'] = [mp[c] for c in n['children'] if c in mp]
            if n.get('children') == []: n.pop('children')
        s.J['nodes'] = s.N = [n for i, n in enumerate(s.N) if i not in dead]
        for c in s.J['scenes']: c['nodes'] = [mp[i] for i in c['nodes'] if i in mp]
        for sk in s.skin:
            for j in [j for j in sk['joints'] if j not in mp]: assert j in dead
            keep = [a for a, j in enumerate(sk['joints']) if j in mp]; sk['remap'] = {a: b for b, a in enumerate(keep)}; sk['joints'] = [mp[sk['joints'][a]] for a in keep]; sk['ibm'] = sk['ibm'][keep]
            if sk['skeleton'] is not None: sk['skeleton'] = mp.get(sk['skeleton'], sk['joints'][0])
        for n in s.N:
            if 'mesh' in n:
                m, sk = s.mesh[n['mesh']], s.skin[n['skin']]
                if m.get('done') is None:
                    J, W = m['at']['JOINTS_0'], m['at']['WEIGHTS_0']; lut = np.array([sk['remap'].get(a, -1) for a in range(max(int(J.max()) + 1, max(sk['remap']) + 1))]); K = lut[J]; assert not ((K < 0) & (W > 1e-4)).any(), '捨てた骨に重みが残っている'
                    m['at']['JOINTS_0'] = np.maximum(K, 0).astype(np.uint16); m['done'] = 1
        for m in s.mesh: m.pop('done', None)
        for h in s.V['humanoid']['humanBones']: h['node'] = mp[h['node']]
        s.V['firstPerson']['firstPersonBone'] = mp.get(s.V['firstPerson']['firstPersonBone'], -1)
        A = s.V['secondaryAnimation']; cg = {}; L = []
        for i, g in enumerate(A['colliderGroups']):
            if g['node'] in mp: cg[i] = len(L); g['node'] = mp[g['node']]; L.append(g)
        A['colliderGroups'] = L
        for g in A['boneGroups']: g['bones'] = [mp[b] for b in g['bones'] if b in mp]; g['colliderGroups'] = [cg[c] for c in g['colliderGroups'] if c in cg]; g['center'] = mp.get(g.get('center', -1), -1)
        A['boneGroups'] = [g for g in A['boneGroups'] if g['bones']]
    def addjoint(s, parent, name, wpos, pw, skin):   # 骨を足す（世界の位置で）
        i = len(s.N); s.N.append({'name': name, 'translation': [float(x) for x in np.array(wpos) - pw], 'rotation': [0, 0, 0, 1], 'scale': [1, 1, 1]}); s.N[parent].setdefault('children', []).append(i)
        M = np.eye(4, dtype='f4').reshape(1, 16); M[0, 12:15] = -np.array(wpos); M0 = s.ibmflip(skin)
        sk = s.skin[skin]; sk['joints'].append(i); sk['ibm'] = np.vstack([sk['ibm'], M]); return i, len(sk['joints']) - 1
    def ibmflip(s, skin):   # 見本は rest の回りが単位なので、逆の行列は平行移動だけのはず
        assert np.allclose(s.skin[skin]['ibm'][:, :3], np.array([1, 0, 0]), atol=1e-3); return True
    def prune_mats(s):   # 使わない材質・絵を捨てる
        used = sorted({p[0] for m in s.mesh for p in m['pr']}); mm = {a: b for b, a in enumerate(used)}
        for m in s.mesh:
            for p in m['pr']: p[0] = mm[p[0]]
        s.J['materials'] = [s.J['materials'][i] for i in used]; s.V['materialProperties'] = [s.V['materialProperties'][i] for i in used]
        for g in s.V['blendShapeMaster']['blendShapeGroups']: g['materialValues'] = [v for v in g.get('materialValues', []) if any(x['name'] == v['materialName'] for x in s.J['materials'])]
        T = set()
        def walk(o, f):
            if isinstance(o, dict):
                for k, v in o.items():
                    if k.endswith('Texture') and isinstance(v, dict) and 'index' in v: f(v)
                    else: walk(v, f)
            elif isinstance(o, list): [walk(x, f) for x in o]
        walk(s.J['materials'], lambda v: T.add(v['index'])); [T.update(p['textureProperties'].values()) for p in s.V['materialProperties']]
        T = sorted(T); tm = {a: b for b, a in enumerate(T)}; walk(s.J['materials'], lambda v: v.__setitem__('index', tm[v['index']]))
        for p in s.V['materialProperties']: p['textureProperties'] = {k: tm[v] for k, v in p['textureProperties'].items()}
        tx = [dict(s.J['textures'][i]) for i in T]; I = sorted({t['source'] for t in tx}); im = {a: b for b, a in enumerate(I)}
        for t in tx: t['source'] = im[t['source']]
        s.J['textures'] = tx; s.img = [s.img[i] for i in I]
    def write(s, path, title, note):
        s.V['meta'].update(title=title, author='project_clef', licenseName='CC0', reference=note, texture=-1); s.prune_mats()
        J = s.J; out = bytearray(); vw = []; ac = []
        def view(b):
            while len(out) % 4: out.append(0)
            vw.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(b)}); out.extend(b); return len(vw) - 1
        def acc(a, ty, mm=False):
            d = {'f4': 'f4', 'u2': 'u2', 'u4': 'u4', 'u1': 'u1'}[a.dtype.str[1:]]; e = {'bufferView': view(a.tobytes()), 'componentType': CODE[d], 'count': len(a), 'type': ty}
            if mm: e['min'] = [float(x) for x in a.min(0)]; e['max'] = [float(x) for x in a.max(0)]
            ac.append(e); return len(ac) - 1
        TY = {'POSITION': 'VEC3', 'NORMAL': 'VEC3', 'TANGENT': 'VEC4', 'TEXCOORD_0': 'VEC2', 'JOINTS_0': 'VEC4', 'WEIGHTS_0': 'VEC4', 'COLOR_0': 'VEC4', 'TEXCOORD_1': 'VEC2'}
        for m, g in zip(s.mesh, J['meshes']):
            s.compact(m); at = {k: acc(v.astype('u2') if k == 'JOINTS_0' else v.astype('f4'), TY[k], k == 'POSITION') for k, v in m['at'].items()}; tg = [{k: acc(v.astype('f4'), 'VEC3', k == 'POSITION') for k, v in t.items()} for t in m['tg']]; g['primitives'] = []
            for mat, ix in m['pr']:
                p = {'attributes': dict(at), 'indices': acc(ix.astype('u2' if len(m['at']['POSITION']) < 65535 else 'u4').reshape(-1, 1), 'SCALAR'), 'material': mat, 'mode': 4}
                if tg: p['targets'] = [dict(t) for t in tg]; p['extras'] = {'targetNames': m['names']}
                g['primitives'].append(p)
        J['skins'] = [dict({'joints': k['joints'], 'inverseBindMatrices': acc(k['ibm'].astype('f4'), 'MAT4')}, **({'skeleton': k['skeleton']} if k['skeleton'] is not None else {})) for k in s.skin]
        J['images'] = [{'name': n, 'mimeType': t, 'bufferView': view(b)} for n, t, b in s.img]
        while len(out) % 4: out.append(0)
        J['accessors'] = ac; J['bufferViews'] = vw; J['buffers'] = [{'byteLength': len(out)}]; js = json.dumps(J, ensure_ascii=False, separators=(',', ':')).encode()
        while len(js) % 4: js += b' '
        open(path, 'wb').write(b'glTF' + struct.pack('<II', 2, 28 + len(js) + len(out)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(out)) + b'BIN\x00' + bytes(out))
        print(title, os.path.basename(path), '%.1fMB' % ((len(js) + len(out)) / 1e6), [(m['name'][:4], sum(len(p[1]) for p in m['pr']) // 3) for m in s.mesh], 'nodes', len(s.N))

# ───────── 絵 ─────────
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
lum = lambda a: a[..., 0] * .299 + a[..., 1] * .587 + a[..., 2] * .114
def ramp(t, stops):   # 明るさ 0〜1 → 色
    xs = [x for x, _ in stops]; return np.stack([np.interp(t, xs, [hexc(c)[k] for _, c in stops]) for k in range(3)], -1)
def recolor(im, stops, lo=None, hi=None, mix=1.0):   # 明るさの階調（筋・艶）を残して色だけ替える
    a = np.asarray(im, float) / 255; l = lum(a); m = a[..., 3] > .1; lo = np.percentile(l[m], 1) if lo is None else lo; hi = np.percentile(l[m], 99.5) if hi is None else hi
    c = ramp(np.clip((l - lo) / max(hi - lo, 1e-3), 0, 1), stops); a[..., :3] = a[..., :3] * (1 - mix) + c * mix; return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1'), 'RGBA')
def iris(im, top, mid, low, pupil, line=None):   # 瞳：元の絵の明暗と縁を残し、上→下の階調を塗る。line＝下 1/3 の水平線（凪の印）
    a = np.asarray(im, float) / 255; H, W = a.shape[:2]; al = a[..., 3]; l = lum(a)
    for x0, x1 in ((0, W // 2), (W // 2, W)):
        ys, xs = np.nonzero(al[:, x0:x1] > .5); xs = xs + x0; cy, ry, cx, rx = (ys.min() + ys.max()) / 2, (ys.max() - ys.min()) / 2, (xs.min() + xs.max()) / 2, (xs.max() - xs.min()) / 2
        yy, xx = np.mgrid[0:H, x0:x1]; v = (yy - cy) / ry; u = (xx - cx) / rx; r = np.hypot(u, v); sl = (slice(None), slice(x0, x1))
        base = np.stack([np.interp(v, [-1, -.1, .75], [hexc(c)[k] for c in (top, mid, low)]) for k in range(3)], -1)
        rad = 1 + .10 * np.cos(np.arctan2(v, u) * 26) * np.clip((r - .35) / .4, 0, 1) * (r < .88)   # 放射の筋（弱く）
        c = base * rad[..., None]; pu = np.clip((1 - np.hypot(u / .34, (v + .05) / .42)) * 5, 0, 1)[..., None]; c = c * (1 - pu) + hexc(pupil) * pu
        sh = np.clip((-.15 - v) / .7, 0, 1)[..., None] * .45; c = c * (1 - sh) + hexc(pupil) * sh   # 上まぶたの落とす陰
        if line: g = np.exp(-((v - .42) / .055) ** 2) * np.clip((.78 - np.abs(u)) * 8, 0, 1); c = c * (1 - .8 * g[..., None]) + hexc(line) * .8 * g[..., None]
        rim = np.clip((r - .86) / .08, 0, 1)[..., None]; c = c * (1 - rim) + hexc(pupil) * rim; a[sl + (slice(0, 3),)] = c
    return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1'), 'RGBA')
def skin(im, mul):   # 肌：掛け算（濃淡の絵は残す）
    a = np.asarray(im, float) / 255; a[..., :3] = np.clip(a[..., :3] * np.array(mul), 0, 1); return Image.fromarray((a * 255 + .5).astype('u1'), 'RGBA')
def setcol(v, name, **k):
    for p in v.V['materialProperties']:
        if name in p['name']:
            for a, b in k.items(): (p['vectorProperties'] if isinstance(b, list) else p['floatProperties'])['_' + a] = b
def collar(v, col, edge, top=.034, h=.016):
    """首の立ち襟を体の肌の絵に描く。下の服（wear.js の wearPrep）は首の三角形の境で切れるので、縁がぎざぎざに見える。その上までを布の色で真っすぐ塗り、縁に細い線を一本"""
    mi, n = v.meshnode('Body'); M = v.mesh[mi]; P, U = M['at']['POSITION'], M['at']['TEXCOORD_0']; ny = v.world()[v.node('J_Bip_C_Neck')][1]; T = np.concatenate([p[1].reshape(-1, 3) for p in M['pr'] if 'SKIN' in v.matname(p[0])])
    mat = next(p[0] for p in M['pr'] if 'SKIN' in v.matname(p[0])); i = v.tex(mat); a = np.asarray(v.getimg(i), float) / 255; H, W = a.shape[:2]; done = np.zeros((H, W), bool)
    c = P[T].mean(1); T = T[(np.abs(c[:, 0]) < .11) & (c[:, 1] > ny - .03) & (c[:, 1] < ny + top + .05)]
    for t in T:
        q = U[t] * [W, H]; x0, y0 = np.floor(q.min(0)).astype(int) - 3; x1, y1 = np.ceil(q.max(0)).astype(int) + 3; x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W), min(y1, H)
        yy, xx = np.mgrid[y0:y1, x0:x1]; d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(d) < 1e-9: continue
        X, Y = xx + .5 - q[2, 0], yy + .5 - q[2, 1]; b0 = ((q[1, 1] - q[2, 1]) * X + (q[2, 0] - q[1, 0]) * Y) / d; b1 = ((q[2, 1] - q[0, 1]) * X + (q[0, 0] - q[2, 0]) * Y) / d; b2 = 1 - b0 - b1; pad = 2.5 / max(1, np.sqrt(abs(d)))
        ins = (b0 > -pad) & (b1 > -pad) & (b2 > -pad); core = (b0 >= 0) & (b1 >= 0) & (b2 >= 0); y = b0 * P[t[0], 1] + b1 * P[t[1], 1] + b2 * P[t[2], 1]; z = b0 * P[t[0], 2] + b1 * P[t[1], 2] + b2 * P[t[2], 2]
        lim = ny + top + .10 * z   # 襟の上の縁：後ろ（+z）が少し高い
        k = np.clip((lim - y) / .0008, 0, 1) * ins; e = np.clip(1 - np.abs(y - (lim - .004)) / .0011, 0, 1) * ins; sub = a[y0:y1, x0:x1]; dn = done[y0:y1, x0:x1]; use = core | ~dn
        cc = hexc(col) * (1 - e[..., None]) + hexc(edge) * e[..., None]; w = (k * use)[..., None]; sub[..., :3] = sub[..., :3] * (1 - w) + cc * w; dn |= core
    v.setimg(i, Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1'), 'RGBA'))
def headfit(v, y): v.scale(y / v.world()[v.node('J_Bip_C_Head')][1])   # 頭の骨の高さを今の体へ

def matcap(v, mat, mul):   # 縁の映り込みの絵（髪の内側の面に灰色の筋で出る）を髪の色へ
    t = v.V['materialProperties'][mat]['textureProperties'].get('_SphereAdd')
    if t is not None: i = v.J['textures'][t]['source']; v.setimg(i, skin(v.getimg(i), mul))
def thin(ix, step=2):   # 髪の束の間引き：VRoid の束は「2 点ずつ並ぶ帯」の集まりなので、帯の段を step ごとに残す（隣の帯も同じ段が残るので隙間は出ない）
    T = ix.reshape(-1, 3); out = []; k = 0
    while k < len(T):
        a = T[k].min(); m = k
        while m < len(T) and T[m].min() == a + (m - k) and T[m].max() == a + (m - k) + 2: m += 1
        n = m - k   # 三角形の数。段の数 = n/2+1
        if n < 6 or n % 2: m = max(m, k + 1); out.append(T[k:m]); k = m; continue
        rows = list(range(0, n // 2 + 1, step)); rows += [n // 2] if rows[-1] != n // 2 else []
        flip = T[k][0] != a   # 元の向き [2,1,0]
        for r, q in zip(rows[:-1], rows[1:]):
            i0, i1, j0, j1 = a + 2 * r, a + 2 * r + 1, a + 2 * q, a + 2 * q + 1; out.append(np.array([[j0, i1, i0], [j0, j1, i1]] if flip else [[i0, i1, j0], [i1, j1, j0]]))
        k = m
    return np.concatenate(out).reshape(-1)

# ───────── 髪の移植 ─────────
def hair_from(v, d):
    """v の髪（形・骨・揺れ・材質）を捨て、d の髪を頭の骨に合わせて移す"""
    hv, hd = v.world()[v.node('J_Bip_C_Head')], d.world(); hd0 = hd[d.node('J_Bip_C_Head')]
    mi, n = v.meshnode('Hair'); dead = [i for i, x in enumerate(v.N) if x['name'].startswith('HairJoint')]
    dm, dn = d.meshnode('Hair'); D, ds = d.mesh[dm], d.skin[dn['skin']]; M = v.mesh[mi]; M['pr'] = []
    # 材質と絵
    mats = sorted({p[0] for p in D['pr']}); mmap = {}; tm = {}
    def addtex(t):
        if t not in tm: s = d.J['textures'][t]; v.img.append(list(d.img[s['source']])); v.J['textures'].append(dict(s, source=len(v.img) - 1)); tm[t] = len(v.J['textures']) - 1
        return tm[t]
    for m in mats:
        g = json.loads(json.dumps(d.J['materials'][m])); p = json.loads(json.dumps(d.V['materialProperties'][m])); p['textureProperties'] = {k: addtex(t) for k, t in p['textureProperties'].items()}
        def fix(o):
            for k, x in o.items():
                if isinstance(x, dict):
                    if k.endswith('Texture') and 'index' in x: x['index'] = addtex(x['index'])
                    else: fix(x)
        fix(g); v.J['materials'].append(g); v.V['materialProperties'].append(p); mmap[m] = len(v.J['materials']) - 1
    # 一度、頭だけに重みを付けた空の形にしてから古い骨を捨てる
    M['at'] = {k: a[:1] for k, a in M['at'].items()}; M['at']['JOINTS_0'][:] = 0; M['at']['WEIGHTS_0'][:] = 0
    v.dropnodes(dead); n = v.meshnode('Hair')[1]; sk = n['skin']; H = v.node('J_Bip_C_Head'); jl = {v.N[j]['name']: a for a, j in enumerate(v.skin[sk]['joints'])}; new = {}
    def go(i, par, pw):
        w = hd[i] - hd0 + hv; k, a = v.addjoint(par, d.N[i]['name'], w, pw, sk); jl[d.N[i]['name']] = a; new[i] = k; [go(c, k, w) for c in d.N[i].get('children', [])]
    for c in d.N[d.node('J_Bip_C_Head')]['children']:
        if d.N[c]['name'].startswith('HairJoint'): go(c, H, hv)
    J, W = D['at']['JOINTS_0'], D['at']['WEIGHTS_0'].astype('f4'); lut = np.array([jl.get(d.N[j]['name'], jl['J_Bip_C_Head']) for j in ds['joints']]); at = {k: a.copy() for k, a in D['at'].items()}
    at['POSITION'] = (at['POSITION'] - hd0 + hv).astype('f4'); at['JOINTS_0'] = lut[J].astype('u2'); M['at'] = at; M['pr'] = [[mmap[p[0]], p[1].copy()] for p in D['pr']]; M['tg'] = []
    A = v.V['secondaryAnimation']; cn = {A['colliderGroups'][i]['node']: i for i in range(len(A['colliderGroups']))}
    for g in d.V['secondaryAnimation']['boneGroups']:
        b = [new[x] for x in g['bones'] if x in new]
        if b: A['boneGroups'].append(dict(g, bones=b, center=-1, colliderGroups=list(range(len(A['colliderGroups'])))))

# ───────── 凪のポニーテール：HairSample_Female の両側の尾（部品 50〜65）を後ろの 1 本へ ─────────
def ponytail(v, k):
    """k：縮める前の形の倍率（部品の番号と寸法は元の体で測った）。結びは頭の後ろの高い所、尾は 5 節の新しい骨"""
    mi, n = v.meshnode('Hair'); M = v.mesh[mi]; X, NR, JT, W = (M['at'][a] for a in ('POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0')); sk = n['skin']
    root = np.array([0, 1.628, .098]) * k; L0 = .29 * k; L = .47 * k   # 結びの位置、元の長さ、新しい長さ
    LF = [1, .80, .93, .72, .98, .86, .66, .90]; FX = [.004, .030, .012, .044, .018, .036, .022, .008]; FZ = [.010, -.045, .050, .020, -.020, .062, -.060, .034]
    side = {}
    for i in range(50, 66): side.setdefault(-1 if X[M['pr'][i][1]][:, 0].mean() < 0 else 1, []).append(np.unique(M['pr'][i][1]))
    # 尾の芯：上へ少し跳ねてから落ちる（docs/94 §4.3）。u＝0〜1
    P = np.array([[0, 0, 0], [0, .020, .040], [0, -.010, .086], [0, -.140, .124], [0, -.335, .124], [0, -.600, .084]]) * k / 1.0
    cu = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; cu /= cu[-1]
    def core(u): return np.stack([np.interp(u, cu, P[:, a]) for a in range(3)], -1)
    us = np.linspace(0, 1, 200); cs = core(us); ker = np.ones(25) / 25; pad = np.vstack([np.repeat(cs[:1], 12, 0), cs, np.repeat(cs[-1:], 12, 0)]); cs = np.stack([np.convolve(pad[:, a], ker, 'valid') for a in range(3)], -1); cs[0] = 0
    head = v.node('J_Bip_C_Head'); hw = v.world()[head]; JU = [0, .13, .32, .52, .72, .92]; js = []; par, pw = head, hw
    for a, u in enumerate(JU):
        w = root + np.array([np.interp(u, us, cs[:, c]) for c in range(3)]); par, j = v.addjoint(par, 'HairJoint-nagi-tail-%d' % a, w, pw, sk); js.append((par, j)); pw = w
    for sd, parts in side.items():
        r0 = np.array([sd * .066, 1.600, .030]) * k   # 元の結び（左右）
        for ki, I in enumerate(parts):
            lf, fx, fz = LF[ki % 8], FX[ki % 8], FZ[ki % 8] * (1 if sd > 0 else .7)   # 房ごとの長さと、毛先の開き（横・前後）。ひとかたまりに見えないように
            p = X[I] - r0; nr = NR[I]; out = p[:, 0] * sd   # 外向き・下・前後
            u = np.clip(-p[:, 1] / L0, 0, 1)
            # 元の尾の芯（外へ .1 ほど膨らんで落ちる）からのずれを、断面として新しい芯の周りへ置く
            c0 = np.interp(u, [0, .12, .35, .7, 1], [0, .035, .068, .088, .098]) * k; z0 = np.interp(u, [0, .2, .6, 1], [.0, .012, .012, .012]) * k
            off, dz = out - c0, p[:, 2] - z0
            fat = np.interp(u, [0, .08, .3, .75, 1], [.85, 1.15, 1.35, 1.15, .75])
            u = u * (1 - (1 - lf) * u)   # 芯の上の位置（根元はそのまま、先だけ縮める）
            cen = np.stack([np.interp(u, us, cs[:, c]) for c in range(3)], -1); e = 1e-2; t = np.stack([np.interp(np.clip(u + e, 0, 1), us, cs[:, c]) - np.interp(np.clip(u - e, 0, 1), us, cs[:, c]) for c in range(3)], -1); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
            ex = np.tile([1., 0, 0], (len(I), 1)); ez = np.cross(ex, t); ez /= np.linalg.norm(ez, axis=1, keepdims=True) + 1e-9   # 断面の軸：横（x）と、芯に直交する前後
            sp = np.interp(u, [0, .3, 1], [.004, .013, .020]) * k   # 左右の束の間
            q = root + cen + ex * ((-dz * sd * fat) + sd * sp)[:, None] + ez * (off * fat * -1)[:, None]
            q += (ex * (fx * sd) + ez * fz) * (u ** 2.2 * k)[:, None]
            X[I] = q.astype('f4')
            nn = ex * (-nr[:, 2] * sd)[:, None] + ez * (-nr[:, 0] * sd)[:, None] - t * nr[:, 1:2]; NR[I] = (nn / (np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9)).astype('f4')
            JT[I] = 0; W[I] = 0; f = np.interp(u, JU, range(len(JU))); a = np.clip(np.floor(f).astype(int), 0, len(JU) - 2); g = f - a; ja = np.array([j for _, j in js]); JT[I, 0] = ja[a]; JT[I, 1] = ja[a + 1]; W[I, 0] = 1 - g; W[I, 1] = g
    A = v.V['secondaryAnimation']; A['boneGroups'].append({'comment': 'tail', 'stiffiness': 1.15, 'gravityPower': .10, 'gravityDir': {'x': 0, 'y': -1, 'z': 0}, 'dragForce': .5, 'center': -1, 'hitRadius': .035 * k, 'bones': [js[0][0]], 'colliderGroups': list(range(len(A['colliderGroups'])))})
    return root, js[0][1]
def tie(v, root, j, mat, k):   # 元結：生成りの紐を三巻き（結びの所の低い筒）。材質は猫耳だった HAIR_02（色を替える）
    mi, _ = v.meshnode('Hair'); M = v.mesh[mi]; at = M['at']; b = len(at['POSITION']); d = np.array([0, .45, .9]); d /= np.linalg.norm(d); ex = np.array([1., 0, 0]); ey = np.cross(d, ex); PS, NS, UV, IX = [], [], [], []; nS, prof = 14, [(-.012, .015), (-.010, .0205), (-.0045, .0215), (-.003, .0195), (-.0015, .0215), (.003, .0215), (.0045, .0195), (.006, .0215), (.0115, .0205), (.013, .015)]
    for a, (h, r) in enumerate(prof):
        for s in range(nS + 1): t = s / nS * 2 * np.pi; c = ex * np.cos(t) + ey * np.sin(t); PS.append(root + (d * (h + .008) + c * r) * k); NS.append(c); UV.append([.3 + .3 * s / nS, .4 + .1 * a / len(prof)])
    for a in range(len(prof) - 1):
        for s in range(nS): q = b + a * (nS + 1) + s; IX += [q, q + 1, q + nS + 1, q + 1, q + nS + 2, q + nS + 1]
    n = len(PS); add = {'POSITION': np.array(PS), 'NORMAL': np.array(NS), 'TEXCOORD_0': np.array(UV)}
    for key, a in at.items():
        e = np.zeros((n, a.shape[1]), a.dtype)
        if key in add: e[:] = add[key]
        elif key == 'JOINTS_0': e[:, 0] = j
        elif key == 'WEIGHTS_0': e[:, 0] = 1
        elif key == 'TANGENT': e[:] = [1, 0, 0, 1]
        at[key] = np.vstack([a, e])
    M['pr'].append([mat, np.array(IX)])

SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True); L = lambda n: Vrm(os.path.join(SRC, n + '.vrm'))

def build_B():   # 凪（docs/94 §4）：藍の髪・高いポニーテール・藍から海の青の瞳と水平線
    v = L('HairSample_Female'); y0 = v.world()[v.node('J_Bip_C_Head')][1]; root, j = ponytail(v, 1.0)
    h2 = next(p[0] for p in v.mesh[v.meshnode('Hair')[0]]['pr'] if 'HAIR_02' in v.matname(p[0])); tie(v, root, j, h2, 1.0); nT = len(v.mesh[v.meshnode('Hair')[0]]['pr']) - 1
    v.drop('Hair', lambda n, i: i > 5)   # 猫耳
    v.dropnodes([i for i, x in enumerate(v.N) if x['name'].split('-')[0] == 'HairJoint' and any(x['name'].startswith('HairJoint-' + a) for a in ('497a97b7', '3b3816bb', '657f1584', '48a7d468', 'e7d28e69', 'bd3d74cd', '072bb29a', 'bdda9c05', '57e03dad', 'b38a18db'))])
    hair = next(i for i, m in enumerate(v.J['materials']) if 'HAIR_01' in m['name']); v.setimg(v.tex(hair), recolor(v.getimg(v.tex(hair)), [(0, '#10111b'), (.3, '#1d1f31'), (.6, '#333750'), (.85, '#545b7c'), (1, '#8d95b4')], hi=.27)); setcol(v, 'HAIR_01', ShadeColor=[.74, .74, .90, 1.0], OutlineColor=[.07, .07, .15, 1.0])
    matcap(v, hair, (.30, .34, .52)); v.setimg(v.tex(h2), recolor(v.getimg(v.tex(h2)), [(0, '#cfc4b0'), (1, '#fff8ee')]))
    ir = next(i for i, m in enumerate(v.J['materials']) if 'EyeIris' in m['name']); v.setimg(v.tex(ir), iris(v.getimg(v.tex(ir)), '#263052', '#3e5683', '#7da2c4', '#151a30', '#e8f1f7'))
    for i, m in enumerate(v.J['materials']):   # 肌：外で滑る子の、少し日に焼けた色。瞳の光：黄の縁を白へ
        if 'Face_00_SKIN' in m['name'] or 'Body_00_SKIN' in m['name']: v.setimg(v.tex(i), skin(v.getimg(v.tex(i)), (.965, .915, .875)))
        if 'EyeHighlight' in m['name']: a = np.asarray(v.getimg(v.tex(i))).copy(); a[..., :3] = [250, 252, 255]; v.setimg(v.tex(i), Image.fromarray(a, 'RGBA'))
    for n in ('FaceBrow', 'FaceEyeline', 'FaceEyelash'): setcol(v, n, Color=[.13, .13, .24, 1.0], ShadeColor=[.13, .13, .24, 1.0])
    collar(v, '#1b1a22', '#cfc4b0'); headfit(v, 1.32); return v, '凪（風切）', 'CC0 HairSample_Female (VRoid Project) を改変'
def build_A():   # 相手（定速会・猫足ほか）：千駄ヶ谷渋の顔と体、短い髪は HairSample_Male から
    v, d = L('Sendagaya_Shibu'), L('HairSample_Male'); hair_from(v, d); v.drop('Hair', lambda n, i: i != 23); v.drop('Body', lambda n, i: 'AccessoryNeck' not in n and 'HairBack' not in n)
    hair = next(i for i, m in enumerate(v.J['materials']) if m['name'].endswith('_HAIR') and any(p[0] == i for p in v.mesh[v.meshnode('Hair')[0]]['pr'])); v.setimg(v.tex(hair), recolor(v.getimg(v.tex(hair)), [(0, '#2a1c1c'), (.4, '#4a3230'), (.75, '#6e4c44'), (1, '#b08a78')])); matcap(v, hair, (.55, .42, .36))
    collar(v, '#1b1a22', '#4a4650'); headfit(v, 1.352); return v, '相手 A（風切）', 'CC0 Sendagaya Shibu・HairSample_Male (VRoid Project) を改変'
def build_C():   # 相手（無風ほか）：HairSample_Male の顔と体、髪は桜田史利矢から（束の段を間引く）。無風の灰白は native.js の染めで出すので、絵は暗い髪にしておく
    v, d = L('HairSample_Male'), L('Sakurada_Fumiriya'); hair_from(v, d); M = v.mesh[v.meshnode('Hair')[0]]
    for p in M['pr']: p[1] = thin(p[1], 3)
    v.compact(M)
    for m in sorted({p[0] for p in M['pr']}): v.setimg(v.tex(m), recolor(v.getimg(v.tex(m)), [(0, '#0e0d12'), (.4, '#1d1b22'), (.75, '#322f3a'), (1, '#6c6878')])); matcap(v, m, (.4, .4, .46)); q = v.V['materialProperties'][m]; q['vectorProperties'].update(_ShadeColor=[.74, .73, .82, 1.0], _EmissionColor=[0, 0, 0, 1.0], _Color=[1.0, 1.0, 1.0, 1.0])
    collar(v, '#1b1a22', '#4a4650'); headfit(v, 1.552); return v, '相手 C（風切）', 'CC0 HairSample_Male・Sakurada Fumiriya (VRoid Project) を改変'
for k in (sys.argv[3] if len(sys.argv) > 3 else 'B,A,C').split(','): v, t, r = {'B': build_B, 'A': build_A, 'C': build_C}[k](); v.write(os.path.join(OUT, k + '.vrm'), t, r)
