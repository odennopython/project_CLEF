// 大天秤（塩税の砦）：門楼の上の柱に載った梁の両端に、人の乗る皿が二枚。遠くの街道からも、ゆっくり傾くのが見える
//  d: { type:'ootenbin', x, z, a, y:支点の高さ（拠点の地面から）, tooi:描く距離, ude:14.5 腕, fukasa:17.6 吊り元から床まで,
//       hari, sara:[−x 側の皿, ＋x 側の皿]（部品の名。遠い形は名の後ろに _toku）, ita:[[皿の床の帯 {x,z,w,l,y?}…],[…]], kabe:[[荷の箱 {x,z,w,l,y 頭の高さ, h}…],[…]]（どれも皿の床の中心から）, hira:釣り合いの傾き（度。＋で ＋x 側が下がる）, fure:振れ幅（度）, byou:一往復の秒 }
import { THREE, C, W, X, clamp, lerp, sm, PI, snd, note, mass, piece, st } from './base.js';
import { nori } from './nori.js';
import { kagami } from './kagami.js';
export function ootenbin(M, d) {
  const U = d.ude ?? 14.5, H = d.fukasa ?? 17.6, Y = W.raw(M.site.x, M.site.z) + d.y, R = PI / 180, hira = (d.hira ?? 5) * R, fure = (d.fure ?? 6) * R, om = 2 * PI / (d.byou ?? 16); M.y = Y; M.g.position.y = Y; M.r = U + 5;
  const maru = r => Array.from({ length: 5 }, (_, i) => { const u = (i + .5) / 5 * 2 - 1; return { x: u * r, z: 0, w: r / 5 + .01, l: Math.sqrt(1 - (Math.max(0, Math.abs(u) - .1)) ** 2) * r - .05, y: 0 }; });
  const chikai = new THREE.Group(), toi = new THREE.Group(), HA = [chikai, toi].map(g => { const b = new THREE.Group(); g.add(b); return b; }); M.g.add(chikai, toi); piece(M, d.hari, 0, 0, 0, 0, 1, { to: HA[0] }); piece(M, d.hari + '_toku', 0, 0, 0, 0, 1, { to: HA[1] });
  const S = [-1, 1].map((s, i) => { const g = [chikai, toi].map((q, k) => { const b = new THREE.Group(); q.add(b); piece(M, d.sara[i] + (k ? '_toku' : ''), 0, 0, 0, 0, 1, { to: b }); return b; }), D = { g: new THREE.Group(), x: M.x, z: M.z, a: M.a, c: M.c, s: M.s, ps: (M.ps ??= []), ks: (M.ks ??= []) }; return { s, g, D, N: nori(D, { ita: d.ita?.[i] ?? maru(4.05), kabe: d.kabe?.[i] ?? [] }), ph: 0, v: 0, x0: 0 }; });
  const KA = d.kagami ? kagami(M.g.add(HA[2] = new THREE.Group()) && HA[2], [-1, 1].map(s => [s * d.kagami[0], d.kagami[1], .1])) : null; const T0 = M.ph; let sk = 0, vk = 0, th = 0, v0 = 0, muki = 0; M.T9 = () => ({ th, sk, S });
  M.update = dt => {
    const D = Math.hypot(C.P.pos.x - M.x, C.P.pos.z - M.z), far = D > (d.chikaku ?? 120), T = X.T; chikai.visible = !far; toi.visible = far; let load = 0;
    if (!far) for (const q of S) for (const b of X.B) if (q.N.noru(b)) load += q.s * Math.min(1.4, mass(b)); const to = clamp(load, -1.2, 1.2) * Math.asin(Math.min(.9, (d.shizumu ?? 3) / U)); vk += ((to - sk) * 1.1 - vk * 1.5) * dt; sk += vk * dt; // 乗った重さで、ゆっくり沈む
    const l = th; th = clamp(hira + fure * Math.sin(om * T + T0) * (1 - .45 * Math.min(1, Math.abs(sk) / .2)) + sk, -.40, .40); const vv = dt > 0 ? (th - l) / dt : 0; HA[0].rotation.z = HA[1].rotation.z = -th; if (KA) { HA[2].rotation.z = -th; KA(D, T); }
    if (D < (d.kiku ?? 170) && Math.sign(vv) !== muki) { if (muki && Math.abs(v0) > .001) { const p = { x: M.x, y: Y, z: M.z }; snd('world/creak', p, { dB: 12, r: .38, ref: 30, max: 320, pri: 6 }); snd('foley/taut', p, { dB: 6, r: .4, ref: 24, max: 200, delay: .5 }); note({ x: M.x, z: M.z }, 58, 2.6, .05, 300); } muki = Math.sign(vv); } v0 = vv;
    for (const q of S) { const ex = q.s * U * Math.cos(th), ey = -q.s * U * Math.sin(th), ax = dt > 0 ? clamp((ex - q.x0) / dt, -3, 3) : 0; q.x0 = ex; q.v += (-q.ph * (9.8 / H) - q.v * .22 - ax * .010) * dt; q.ph += q.v * dt; const ph = q.ph + .012 * Math.sin(T * .75 + q.s); for (const g of q.g) { g.position.set(ex, ey, 0); g.rotation.z = ph; } if (far) { q.N.on = 0; if (q.off9 !== 1) { q.off9 = 1; q.N.oku(M.x, -900, M.z, M.a); } continue; } q.off9 = 0; q.N.on = 1; const lx = ex + Math.sin(ph) * H; q.N.oku(M.x + lx * M.c, Y + ey - Math.cos(ph) * H, M.z - lx * M.s, M.a, 0, ph); }
  };
}
