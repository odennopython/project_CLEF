# vrm_tex.py：見本の VRM（元の写し、13〜15MB）から、素の見た目（docs/99）で使う絵を取り出し、大きさを決めて生の RGBA に書く。KTX2 への焼きは tools/vrm_tex.mjs。
#   使い方：python3 -I tools/vrm_tex.py <元の .vrm> <キー A|B|C> <作業の場所>   → <作業の場所>/<キー>/<番号>.rgba と list.json
#   大きさの規則（docs/99 §3）：顔の肌・瞳・目の線・眉・まつ毛は元のまま（1024 級）、体・上衣は 1024、下衣 1024×512、靴 512、髪は主人公（B）512×1024・相手 256×512、
#   髪の艶（_EmissionMap）は 256×512、matcap は 128。白目・目の光・目の飾り・口は 512 まで。法線の絵は使わない（素の見た目では法線の絵を外す。見本の法線はほぼ平ら）。
import sys, os, json, struct, io
from PIL import Image
SRC, KEY, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
raw = open(SRC, 'rb').read(); jl = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20 + jl]); o = 20 + jl
BIN = raw[o + 8:o + 8 + struct.unpack('<I', raw[o:o + 4])[0]]
V = J['extensions']['VRM']
def img(i):
    v = J['bufferViews'][J['images'][i]['bufferView']]; s = v.get('byteOffset', 0); im = Image.open(io.BytesIO(BIN[s:s + v['byteLength']])); im.load(); return im
src = lambda t: J['textures'][t]['source']
hero = KEY == 'B'; BODY = len(sys.argv) > 4 and sys.argv[4] == 'body'   # body：assets/body の 3 体（docs/188）
def cap(name, role):
    n = name.lower()
    if role == 'matcap': return 128
    if role == 'emis': return 512
    if 'face_00' in n or 'eyeiris' in n or 'eyeline' in n or 'facebrow' in n or 'eyelash' in n: return 1024
    if 'eyewhite' in n or 'eyehighlight' in n or 'eyeextra' in n or 'mouth' in n: return 512
    if 'hair' in n: return 1024 if hero else 512
    if 'shoes' in n: return 512
    if BODY and ('tops' in n or 'bottoms' in n): return 128   # 装い（wear.js）を着るので描かれない（?wear=0 の時だけ）
    if BODY and 'body_00' in n: return 512   # 見えるのは手と首だけ
    return 1024
want = {}   # image 番号 → (role, 長い辺)
mats = {}
for mp in V['materialProperties']:
    tp = mp.get('textureProperties', {}); ent = {}
    for k, role in (('_MainTex', 'color'), ('_ShadeTexture', 'color'), ('_EmissionMap', 'emis'), ('_SphereAdd', 'matcap')):
        if k not in tp: continue
        i = src(tp[k]); im = J['images'][i]; nm = im.get('name', '')
        if nm.startswith('Shader_None'): continue
        if role == 'emis':   # 黒い絵（光らない）は捨てる
            if max(img(i).convert('RGB').getextrema()[c][1] for c in range(3)) < 8: continue
        ent[k] = i; c = cap(nm if role == 'color' else mp['name'], role)
        want[i] = (role, max(want.get(i, (role, 0))[1], c))
    mats[mp['name']] = ent
os.makedirs(os.path.join(OUT, KEY), exist_ok=True)
lst = {}
for i, (role, c) in sorted(want.items()):
    im = img(i); w0, h0 = im.size; k = min(1.0, c / max(w0, h0)); w, h = max(4, round(w0 * k / 4) * 4), max(4, round(h0 * k / 4) * 4)
    rgba = im.convert('RGBA')
    if (w, h) != (w0, h0): rgba = rgba.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
    alpha = rgba.getchannel('A').getextrema()[0] < 255
    open(os.path.join(OUT, KEY, '%d.rgba' % i), 'wb').write(rgba.tobytes())
    lst[i] = {'name': J['images'][i].get('name', ''), 'w': w, 'h': h, 'src': [w0, h0], 'role': role, 'srgb': role != 'none', 'alpha': alpha}
json.dump({'images': lst, 'materials': mats}, open(os.path.join(OUT, KEY, 'list.json'), 'w'), ensure_ascii=False, indent=1)
print(KEY, len(lst), 'images', sum(v['w'] * v['h'] for v in lst.values()) / 1e6, 'Mpx')
