#!/usr/bin/env python3
"""骨のある体の粗い形（te/araku_yaku.js の出力）を assets/araku/ にする。普通は dougu/araku.sh が呼ぶ。形式は js/crowd.js の yomuA。
使い方：python3 dougu/araku_yaku.py 組み立てた形 出力先/araku.jsonl …　（shisan/assets/araku/ を作り直し、焼いた元の指紋を dougu/araku_moto.json に残す）"""
import base64, json, os, struct, sys, zlib
import numpy as np
from araku_mita import moto, MOTO
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shisan', 'assets', 'araku'); os.makedirs(D, exist_ok=True)
for f in os.listdir(D): os.remove(os.path.join(D, f))
K = {}; IDS = {f[:-4] for f in os.listdir(os.path.join(sys.argv[1], 'assets/yoroi')) if f.endswith('.bin')}  # 装いの名
for p in sys.argv[2:]:
    for l in open(p):
        k, v = json.loads(l)
        if k in K and K[k]['dan'] != v['dan']: sys.exit(f"同じ鍵で形が違う {k}（{K[k]['na']}・{v['na']}）")  # 番号が同じで点の違う体。鍵に点も入れる事
        K.setdefault(k, v)
        if v['na'] in IDS: K[k]['na'] = v['na']  # 装いの名で焼けた方を採る
def wake(a):  # 16bit を、下の桁・上の桁に分けて並べる（縮みがよい）
    a = np.asarray(a, np.int64).astype(np.uint16); return (a & 255).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes()
def sa(a):  # 前の数との差を、0 1 -1 2 -2 … の番号に
    a = np.asarray(a, np.int64); d = np.diff(a, prepend=0).astype(np.int16).astype(np.int64); return (d << 1) ^ (d >> 63)
def narabe(pu, nn, ix):  # 袋の点を、三角が初めて使う順に並べ直し、番号は「一番新しい点から何個前か」で書く（0＝新しい点）
    m = {}; c = []
    for i in ix.tolist():
        if i not in m: m[i] = len(m); c.append(0)
        else: c.append(len(m) - m[i])
    o = np.array(list(m), np.int64); return pu.reshape(-1, 2)[o], nn.reshape(-1, 3)[o], np.array(c)
al = 0
for k, v in K.items():
    h, b = b'', b''
    for d in v['dan']:
        o, pu, nn, ix = (np.frombuffer(base64.b64decode(d[c]), t) for c, t in (('out', '<u2'), ('pu', '<u2'), ('nn', 'i1'), ('ix', '<u2')))
        if len(ix): pu, nn, ix = narabe(pu, nn, ix)
        h += struct.pack('<3I', len(o), len(pu.reshape(-1, 2)) if len(ix) else 0, len(ix)); b += wake(sa(o))
        if len(ix): q = pu.astype(np.int64); b += wake(sa(q[:, 0])) + wake(sa(q[:, 1] - q[:, 0])) + b''.join((np.diff(nn[:, c].astype(np.int64), prepend=0) & 255).astype(np.uint8).tobytes() for c in range(3)) + wake(ix)
    c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(struct.pack('<I', len(v['dan'])) + h + b) + c.flush(); al += len(z); open(os.path.join(D, k + '.bin'), 'wb').write(z)
na = {v['na']: k for k, v in K.items() if v['na'] in IDS}  # 装いの名から引く：装いと同時に取り寄せるため
json.dump({'k': sorted(K), 'na': na}, open(os.path.join(D, 'mokuji.json'), 'w'), separators=(',', ':')); print(f'{len(K)} 個　{al / 1024:.0f}KB')
json.dump(moto(sys.argv[1]), open(MOTO, 'w'), indent=0, sort_keys=True)
