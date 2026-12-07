# vrm_slim.py：VRM（VRoid の見本 AvatarSample A・B・C、VRM 0.x の GLB）を軽くする（docs/78 §51）。
#   使い方：python3 -I tools/vrm_slim.py <元の .vrm> <出力の .vrm> [--keep=blink,angry,fun,joy,sorrow] [--max=512]
#     元は tools/vendor.js が置く写し（VRM_SRC で元の写しから置き直したら、これを通す）。同じ道を入れても良い（読み終えてから書く）。
#   やること（VRM の拡張の番号を壊さないよう、glTF の JSON と BIN を自分で組み直す。gltf-transform は VRM 0.x の拡張を知らずに捨てるので使わない）：
#   1. 色の絵（MToon の _MainTex／_ShadeTexture）：長い辺を max（既定 512）まで縮める。
#      理由：遊びは VRM の絵を直接は描かない。nagi.js が全部の絵をアトラス（高・中 2048²、低 1024²）へ「部品 1 枚の長い辺 ≦ アトラスの辺/4」で描き直す＝高でも 512 より細かい画素は捨てられている。
#      縮め方は nagi.js と同じ丸め（round(w×k)、k＝min(1, 512/長い辺)）なのでアトラスの並びは変わらない。透明（alpha<255）のある絵は PNG、無い絵は JPEG（品質 92、色の間引きなし 4:4:4）。
#   2. 色以外の絵（法線・スペキュラ・matcap・輪郭の幅・Shader_None・見本の顔写真 Thumbnail）：遊びでは使わない（元のメッシュは描かれない＝nagi.js が visible=false）→ 長い辺 16（Thumbnail は 64 の JPEG）。番号は残す（three-vrm が同じに読める）。
#   3. 表情：keep にある表情（遊びが使うのは blink・happy(joy)・angry・sad(sorrow)・relaxed(fun)＝chars.js）だけ残し、それ以外の表情と、どれからも使われない形キー（morph target）を捨てる。番号は詰め直す。
#   骨・メッシュ・材質は捨てない（全部使われている。骨は揺れ物・人型の番号が多くて危ないわりに数 KB）。
import sys, os, json, struct, io
from PIL import Image

args = [a for a in sys.argv[1:] if not a.startswith('--')]
opt = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a)
SRC, DST = args[0], args[1]
KEEP = set((opt.get('keep') or 'blink,angry,fun,joy,sorrow').split(','))
MAXC = int(opt.get('max', 512))

raw = open(SRC, 'rb').read()
assert raw[:4] == b'glTF' and struct.unpack('<I', raw[4:8])[0] == 2
jl = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20 + jl]); o = 20 + jl
bl = struct.unpack('<I', raw[o:o + 4])[0]; BIN = raw[o + 8:o + 8 + bl]
V = J['extensions']['VRM']
assert not any('sparse' in a for a in J['accessors']), 'sparse は扱わない'
assert len(J.get('buffers', [])) == 1

def view_bytes(i):
    v = J['bufferViews'][i]; s = v.get('byteOffset', 0); return BIN[s:s + v['byteLength']]

# ── 1・2：絵 ──
color = set()
for mp in V['materialProperties']:
    for k in ('_MainTex', '_ShadeTexture'):
        t = mp['textureProperties'].get(k)
        if t is not None: color.add(J['textures'][t]['source'])
for m in J['materials']:
    t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
    if t: color.add(J['textures'][t['index']]['source'])
thumb = J['textures'][V['meta']['texture']]['source'] if V['meta'].get('texture', -1) >= 0 else -1
new_img = {}   # image 番号 → (bytes, mime)
rep = []
for i, im in enumerate(J['images']):
    data = view_bytes(im['bufferView']); img = Image.open(io.BytesIO(data)); img.load(); w0, h0 = img.size
    role = 'color' if i in color else 'thumb' if i == thumb else 'aux'
    cap = MAXC if role == 'color' else 64 if role == 'thumb' else 16
    k = min(1.0, cap / max(w0, h0)); w, h = max(1, round(w0 * k)), max(1, round(h0 * k))
    rgba = img.convert('RGBA'); alpha = rgba.getchannel('A').getextrema()[0] < 255
    if (w, h) != (w0, h0):
        rgba = rgba.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')   # 透明の縁に色がにじまないよう、乗算済みで縮める
    b = io.BytesIO()
    if alpha and role != 'thumb': rgba.save(b, 'PNG', optimize=True); mime = 'image/png'
    else: rgba.convert('RGB').save(b, 'JPEG', quality=92 if role == 'color' else 85, subsampling=0, optimize=True); mime = 'image/jpeg'
    nb = b.getvalue()
    if len(nb) >= len(data) and (w, h) == (w0, h0): nb, mime = data, im.get('mimeType', 'image/png')   # 大きくなるなら元のまま
    new_img[i] = (nb, mime); rep.append((i, im.get('name'), role, '%dx%d→%dx%d' % (w0, h0, w, h), mime.split('/')[1], len(data), len(nb)))

# ── 3：表情と形キー ──
groups = V['blendShapeMaster']['blendShapeGroups']
keepG = [g for g in groups if (g.get('presetName') or '').lower() in KEEP]
used = {}   # mesh 番号 → 使う形キーの元の番号（昇順）
for g in keepG:
    for bd in g['binds']: used.setdefault(bd['mesh'], set()).add(bd['index'])
remap = {}
for mi, m in enumerate(J['meshes']):
    n = max((len(p.get('targets', [])) for p in m['primitives']), default=0)
    if not n: continue
    ks = sorted(used.get(mi, set())); remap[mi] = {old: new for new, old in enumerate(ks)}
    for p in m['primitives']:
        t = p.get('targets', [])
        if t: p['targets'] = [t[k] for k in ks]
        if not p['targets']: p.pop('targets')
        ex = p.get('extras', {})
        if 'targetNames' in ex: ex['targetNames'] = [ex['targetNames'][k] for k in ks]
    if 'weights' in m: m['weights'] = [m['weights'][k] for k in ks]
    ex = m.get('extras', {})
    if ex.get('targetNames'): ex['targetNames'] = [ex['targetNames'][k] for k in ks]
for g in keepG:
    for bd in g['binds']: bd['index'] = remap[bd['mesh']][bd['index']]
V['blendShapeMaster']['blendShapeGroups'] = keepG

# ── 使われている accessor・bufferView だけで BIN を組み直す ──
accUsed = []
def ua(i):
    if i is not None and i not in accUsed: accUsed.append(i)
for m in J['meshes']:
    for p in m['primitives']:
        for a in p['attributes'].values(): ua(a)
        ua(p.get('indices'))
        for t in p.get('targets', []):
            for a in t.values(): ua(a)
for s in J.get('skins', []): ua(s.get('inverseBindMatrices'))
for an in J.get('animations', []):
    for sm in an['samplers']: ua(sm['input']); ua(sm['output'])
accUsed.sort()
amap = {old: new for new, old in enumerate(accUsed)}
out = bytearray(); views = []; vmap = {}
def add_view(data, src_view=None):
    while len(out) % 4: out.append(0)
    v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data)}
    if src_view is not None:
        for k in ('byteStride', 'target'):
            if k in src_view: v[k] = src_view[k]
    out.extend(data); views.append(v); return len(views) - 1
accs = []
for old in accUsed:
    a = dict(J['accessors'][old])
    if 'bufferView' in a:
        bv = a['bufferView']
        if bv not in vmap: vmap[bv] = add_view(view_bytes(bv), J['bufferViews'][bv])
        a['bufferView'] = vmap[bv]
    accs.append(a)
for i, im in enumerate(J['images']):
    nb, mime = new_img[i]; im['bufferView'] = add_view(nb); im['mimeType'] = mime
J['accessors'] = accs; J['bufferViews'] = views
for m in J['meshes']:
    for p in m['primitives']:
        p['attributes'] = {k: amap[v] for k, v in p['attributes'].items()}
        if 'indices' in p: p['indices'] = amap[p['indices']]
        if 'targets' in p: p['targets'] = [{k: amap[v] for k, v in t.items()} for t in p['targets']]
for s in J.get('skins', []):
    if 'inverseBindMatrices' in s: s['inverseBindMatrices'] = amap[s['inverseBindMatrices']]
for an in J.get('animations', []):
    for sm in an['samplers']: sm['input'] = amap[sm['input']]; sm['output'] = amap[sm['output']]
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]
J.setdefault('asset', {})['extras'] = dict(J['asset'].get('extras', {}), slim='tools/vrm_slim.py（docs/78 §51）：色の絵 ≦%dpx・他の絵は最小・表情は %s だけ' % (MAXC, ','.join(sorted(KEEP))))
js = json.dumps(J, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
while len(js) % 4: js += b' '
glb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(out)) + b'BIN\x00' + bytes(out)
open(DST, 'wb').write(glb)
img0 = sum(r[5] for r in rep); img1 = sum(r[6] for r in rep)
print('%s：%.2f MB → %.2f MB（絵 %.2f → %.2f MB、形キー %d → %d、表情 %d → %d、accessor %d、bufferView %d）' % (
    os.path.basename(SRC), len(raw) / 1048576, len(glb) / 1048576, img0 / 1048576, img1 / 1048576,
    sum(len(p.get('targets', [])) for m in json.loads(raw[20:20 + jl])['meshes'] for p in m['primitives'][:1]), sum(len(p.get('targets', [])) for m in J['meshes'] for p in m['primitives'][:1]),
    len(groups), len(keepG), len(accs), len(views)))
if os.environ.get('VERBOSE'):
    for r in rep: print('  img %2d %-28s %-5s %-17s %-4s %8d → %8d' % r)
