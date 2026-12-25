// 動く台：曲がり・進み・傾く物の上に、体を乗せて運ぶ（蟹の担ぐ棺・織り舟など）
//  const N = nori(M, { w, l, ita:[{x,z,w,l,y}…], kabe:[{x,z,w,l,y,h}…] })   ita 立てる面（w・l は半分の幅、y は台の原点から）、kabe 体を止める箱（刃は通る）
//  N.oku(x, y, z, 向き, 前後の傾き, 左右の傾き)  その場へ動かし、上の体を一緒に運ぶ。向きは +z が前（世界で sin a, cos a）
//  N.noru(b) → 乗っていれば台の座標 {x,z}、いなければ null ／ N.susumu(dx, dz) → 地形と置き物に当たりながら進める量 {x,z,a,k}（k 進めた割合）
import { C, W, X, plat, col } from './base.js';
const pt = { x: 0, y: 0, z: 0 }, out = { x: 0, z: 0 };
export function nori(M, o) {
  const P = o.ita.map(q => ({ q, p: plat(M, q.w, q.l) })), K = (o.kabe ?? []).map(q => ({ q, c: col(M, { w: q.w, l: q.l, thin: 1 }) })), N = { x: M.x, y: 0, z: M.z, a: M.a, px: 0, rz: 0, on: 1 };
  const yAt = (x, z) => N.y - N.px * z + N.rz * x; // 台の座標での高さの差（傾き）
  const loc = b => { const X0 = b.pos.x - N.x, Z0 = b.pos.z - N.z, c = Math.cos(N.a), s = Math.sin(N.a); out.x = X0 * c - Z0 * s; out.z = X0 * s + Z0 * c; return out; };
  N.noru = (b, pad = .12) => { if (b.air || !N.on) return null; const q = loc(b); for (const { q: r } of P) if (Math.abs(q.x - r.x) < r.w + pad && Math.abs(q.z - r.z) < r.l + pad && Math.abs(b.pos.y - (yAt(q.x, q.z) + r.y)) < .55) return { x: q.x, z: q.z, y: r.y }; return null; };
  N.oku = (x, y, z, a, px = 0, rz = 0) => {
    const L = []; if (N.on && N.ok) for (const b of X.B) { const q = N.noru(b); if (q && !(o.nuki?.(b))) L.push([b, q.x, q.z, q.y, b.pos.y - (yAt(q.x, q.z) + q.y)]); } const da = N.ok ? Math.atan2(Math.sin(a - N.a), Math.cos(a - N.a)) : 0; N.x = x; N.y = y; N.z = z; N.a = a; N.px = px; N.rz = rz; N.ok = 1; const c = Math.cos(a), s = Math.sin(a); M.x = x; M.z = z; M.y = y; M.a = a; M.c = c; M.s = s;
    for (const { q, p } of P) { p.x = x + q.x * c + q.z * s; p.z = z - q.x * s + q.z * c; p.c = c; p.s = s; const h = y + q.y + rz * q.x; p.y0 = h - px * (q.z - q.l); p.y1 = h - px * (q.z + q.l); p.off = !N.on; }
    for (const { q, c: k } of K) { k.x = x + q.x * c + q.z * s; k.z = z - q.x * s + q.z * c; k.c = c; k.s = s; k.top = yAt(q.x, q.z) + q.y; k.bot = k.top - q.h; k.off = !N.on; }
    for (const [b, bx, bz, by, e] of L) { b.pos.x = x + bx * c + bz * s; b.pos.z = z - bx * s + bz * c; b.pos.y = yAt(bx, bz) + by + (Math.abs(e) < .3 ? e * .8 : e); b.face = Math.atan2(Math.sin((b.face ?? 0) + da), Math.cos((b.face ?? 0) + da)); if (b.mx !== undefined) { b.mx = b.pos.x; b.mz = b.pos.z; } if (b === C.P && C.mount) { C.mount.pos.x = b.pos.x; C.mount.pos.z = b.pos.z; } }
    M.g.position.set(x, y, z); M.g.rotation.set(px, a, rz, 'YXZ'); return L;
  };
  // 前・中・後ろの三つの円で押し、ずれた分だけ向きも曲がる
  N.susumu = (dx, dz, r = .95, e = 1.5) => { for (const { p } of P) p.off = true; for (const { c } of K) c.off = true; const s = Math.sin(N.a), c = Math.cos(N.a), D = []; for (const u of [-e, 0, e]) { const x = N.x + s * u, z = N.z + c * u; pt.x = x; pt.z = z; pt.y = W.raw(x, z); W.move(pt, dx, dz, r); D.push(pt.x - x, pt.z - z); } for (const { p } of P) p.off = !N.on; for (const { c } of K) c.off = !N.on; const ax = (D[0] + D[2] + D[4]) / 3, az = (D[1] + D[3] + D[5]) / 3, l = Math.hypot(dx, dz), y = ((D[4] - D[0]) * c - (D[5] - D[1]) * s) / (2 * e); return { x: ax, z: az, a: Math.max(-.05, Math.min(.05, y)), k: l > 1e-6 ? (ax * dx + az * dz) / (l * l) : 1 }; };
  return N;
}
