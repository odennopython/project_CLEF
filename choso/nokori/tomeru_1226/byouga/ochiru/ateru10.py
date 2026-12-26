import sys
d=sys.argv[1]
def r(f,L):
    p=d+'/'+f; s=open(p,encoding='utf8').read()
    for a,b in L:
        assert s.count(a)==1,(f,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
r('stream.js',[("y1: r.y + (q.y1 ?? q.y0) * S, tide, own, n: name };","y1: r.y + (q.y1 ?? q.y0) * S, tide, own, n: name, t: q.t };")])
r('world.js',[
 ("      if (c.off || p.y > c.top - (c.rock ? .45 : 0)","""      if (c.off || p.y > c.top - (c.rock ? .45 : 0)"""),
 ("    for (let k = 0; k < 2; k++) { const L = k ? { c: this.dyn } : this.grid.at(p.x, p.z); if (L) for (const c of L.c) {",
  """    // 上に乗れる面（部品の当たりの箱を、面に合わせて低く削った物。t）は、足より 0.5〜1.7m 高い所では壁として押し返す。箱を削った時に横の役目まで消えて、崩れた壁や石の中へ体が入っていた（2026-12-26）
    { const L = this.grid.at(p.x, p.z), rr = Math.min(r, .24); if (L) for (const q of L.p) { if (!q.t || q.off || q.y0 < p.y + .5 && q.y1 < p.y + .5 || q.y0 > p.y + 1.7 && q.y1 > p.y + 1.7) continue; const X = p.x - q.x, Z = p.z - q.z; if (Math.abs(X) + Math.abs(Z) > (q.w + q.l) * 1.5 + 1 || this.hid(q.tide)) continue; let lx = X * q.c - Z * q.s, lz = X * q.s + Z * q.c; const qx = clamp(lx, -q.w, q.w), qz = clamp(lz, -q.l, q.l), h = q.y0 + (q.y1 - q.y0) * (qz / q.l * .5 + .5); if (h < p.y + .5 || h > p.y + 1.7) continue; const ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez); if (d >= rr) continue; if (d < 1e-4) { if (q.w - Math.abs(lx) < q.l - Math.abs(lz)) lx = Math.sign(lx) * (q.w + rr); else lz = Math.sign(lz) * (q.l + rr); } else { lx = qx + ex / d * rr; lz = qz + ez / d * rr; } p.x = q.x + lx * q.c + lz * q.s; p.z = q.z - lx * q.s + lz * q.c; } }
    for (let k = 0; k < 2; k++) { const L = k ? { c: this.dyn } : this.grid.at(p.x, p.z); if (L) for (const c of L.c) {"""),
])
r('stream.js',[
 ("import { THREE, compOK, FIRST } from './engine.js';","import { THREE, compOK, FIRST } from './engine.js';\nimport { ATARI } from './atari.js';\n// 見た目の形から作った当たりの直しを、部品の表に一度だけ重ねる\nconst naosu9 = (d, q) => { d.at9 = 1; if (!q) return; d.col = (d.col ?? []).map(c => ({ ...c })); for (const [i, x, z, w, l] of q.t ?? []) if (d.col[i]) Object.assign(d.col[i], { x, z, w, l }); for (const [x, z, w, l, h] of q.a ?? []) d.col.push({ x, z, w, l, h, b: -3, m9: 1 }); };"),
 ("    const d = this.kit[name]; if (!d) return;","    const d = this.kit[name]; if (!d) return; if (!d.at9) naosu9(d, ATARI[name]);"),
 ("if (q.min && S < q.min) continue;","if (q.min && S < q.min) continue; if (q.m9 && this.michi?.(r.x, r.z)) continue; /* 道の上の物には、足さない（道をふさがない） */"),
])
