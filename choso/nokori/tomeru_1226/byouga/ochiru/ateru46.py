# 足した鐘に、鐘を吊る枠（部品 shrine）を立てる：置き物の一覧へ、読んだ時に差し込む
import sys
D=sys.argv[1]
def R(f,L):
    p=D+'/'+f; s=open(p,encoding='utf8').read()
    for q in L:
        a,b=q[0],q[1]; n=q[2] if len(q)>2 else 1
        assert s.count(a)==n,(f,a[:90],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
R('stream.js',[
("    const { idx, inst } = data; this.idx = idx;","    const { idx } = data, inst = data.inst = waku(data.inst, idx); this.idx = idx;"),
("export class Tiles {","""// 後から足した鐘（id が kane_）の枠。一つ 20B の並びを、その区画の終わりへ足す
function waku(inst, idx) {
  const K = idx.kinds.indexOf('shrine'), L = K < 0 ? [] : idx.bells.filter(b => b.id.startsWith('kane_')), n = NT * NT; if (!L.length) return inst; const o = new Uint32Array(inst, 0, n + 1), h = o.byteLength, B = new Uint8Array(inst), O = new Uint8Array(inst.byteLength + L.length * 20), P = new Uint32Array(O.buffer, 0, n + 1), dv = new DataView(O.buffer), M = new Map(); for (const b of L) { const t = Math.floor((b.z + HALF) / TILE) * NT + Math.floor((b.x + HALF) / TILE); (M.get(t) ?? M.set(t, []).get(t)).push(b); }
  let p = h; for (let t = 0; t < n; t++) { P[t] = (p - h) / 20; const q = B.subarray(h + o[t] * 20, h + o[t + 1] * 20); O.set(q, p); p += q.length; for (const b of M.get(t) ?? []) { const x = b.x + HALF - (t % NT) * TILE, z = b.z + HALF - (t / NT | 0) * TILE; dv.setUint16(p, x / TILE * 65535, true); dv.setUint16(p + 2, z / TILE * 65535, true); dv.setUint16(p + 4, (b.y - idx.yb) / idx.yr * 65535, true); dv.setUint16(p + 6, 8192, true); dv.setInt16(p + 10, Math.sin(b.a / 2) * 32767, true); dv.setInt16(p + 14, Math.cos(b.a / 2) * 32767, true); dv.setUint16(p + 16, K, true); p += 20; } } P[n] = (p - h) / 20; return O.buffer;
}
export class Tiles {"""),
])
