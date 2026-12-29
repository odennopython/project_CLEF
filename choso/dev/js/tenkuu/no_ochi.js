// 鎖を切った岩は、地上の北の果てに本当に落ちている（座礁の嶺。空の岬の真下に近い所）。落ちた後は、いつ行っても在る
import { THREE, triMat } from '../engine.js';
import { Shape } from '../mech/base.js';
export const OCHI = [[210, -2050], [-610, -2080], [980, -1990]]; // 地上の狙い。平らな所へ寄せる
const V3 = THREE.Vector3, { hypot: H, sin: S, cos: C, abs } = Math;
export class Ochi {
  constructor(no) { this.no = no; this.c = no.c; this.W = no.W; this.t = 0; this.L = OCHI.map(([x, z], i) => ({ i, x, z })); }
  aru(i) { return !!this.c.S.tk?.no?.['kusari' + i]; }
  /** 切った時：下で音がして、行き先を告げる */
  kitta(i) { const c = this.c; c.after(8.5, () => { c.A.slam?.(.7); c.tip?.('岩は座礁の嶺の北へ落ちた', 4.5); }); }
  /** 落ちた所：近くの、水に浸からない平らな所 */
  basho(q) { if (q.y !== undefined) return q; const W = this.W; let b = null, bd = 1e9; for (let i = 0; i < 260; i++) { const a = i * 2.4, r = 7 * Math.sqrt(i), x = q.x + S(a) * r, z = q.z + C(a) * r, y = W.raw(x, z); if (abs(x) > 2480 || z < -2480 || y < W.waterLevel(x, z) + 1) continue; let d = 0; for (let k = 0; k < 8; k++) d = Math.max(d, abs(W.raw(x + S(k * .785) * 6, z + C(k * .785) * 6) - y)); const v = d + r * .01; if (v < bd) { bd = v; b = [x, y, z]; } } if (b) [q.x, q.y, q.z] = b; else q.y = W.raw(q.x, q.z); return q; }
  tick(dt) { if ((this.t -= dt) > 0) return; this.t = .7; const p = this.c.P.pos; for (const q of this.L) { const d = H(q.x - p.x, q.z - p.z), on = this.aru(q.i) && p.z > -2590 && d < 520; if (on && !q.g && this.W.loaded?.(q.x, q.z) !== false) this.oku(q); if (q.g && (p.z < -2590 || d > 580)) this.suteru(q); } }
  oku(q) { this.basho(q); const W = this.W, g = q.g = new THREE.Group(), put = (m, f, cast = 1) => { const s = new Shape(); f(s); const o = new THREE.Mesh(s.done(), m); o.castShadow = o.receiveShadow = !!cast; g.add(o); }; q.m ??= [triMat('rock', .20, { tint: [1.05, .92, .74], bump: 1.2 }), triMat('iron', .8, { tint: [.8, .5, .34], bump: .8 }), triMat('mud', .5, { tint: [.9, .85, .8] })];
    put(q.m[0], s => { s.rock(3.6, 0, 1.5, 0, q.i + 1, .72, 1.1); s.rock(1.7, 3.6, .5, 1.4, q.i + 4, .8); s.rock(1.2, -3.2, .3, -2.0, q.i + 7, .8); s.rock(.8, -2.2, .2, 3.4, q.i + 9, .8); s.rock(.6, 4.4, .2, -1.8, q.i + 2, .8); }); put(q.m[2], s => { for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283, r = 6.6 + S(i * 2.3) * .8; s.rock(1.1 + .4 * S(i * 1.7), S(a) * r, -.1, C(a) * r, i, .55); } }); put(q.m[1], s => { for (let i = 0; i < 7; i++) { const x = 1.5 + i * .95, z = 2.6 + S(i * .9) * 1.1, a = i * .5, L = []; for (let k = 0; k <= 12; k++) { const b = k / 12 * 6.283; L.push([x + S(b) * .62 * C(a), .22 + (i % 2 ? C(b) * .34 : .02 * k), z + (i % 2 ? S(b) * .4 : C(b) * .38)]); } s.tube(L, .085, 6); } });
    g.position.set(q.x, q.y, q.z); W.scene.add(g); q.kb = [[0, 0, 3.3, 3.2], [3.6, 1.4, 1.4, 1.2], [-3.2, -2, 1, .9]].map(([x, z, r, h]) => { const c = { x: q.x + x, z: q.z + z, r, bot: q.y - 1, top: q.y + h, off: false, n: 'ochi' }; W.dyn.push(c); return c; });
    if (!this.W.sites.some(s => s.id === 'tk_ochi' + q.i)) { this.W.sites.push({ id: 'tk_ochi' + q.i, kind: 'camp', name: '', x: q.x, z: q.z, r: 12, level: 4, region: 'shimo', hk9: 0, no9n: 1, doors: [], life: [], foes: [{ k: 'tk_soramori_hau', x: -7, z: 5, a: 1 }, { k: 'bonegull', x: 5, z: 7 }, { k: 'bonegull', x: 7, z: -5 }], items: [{ id: 'tk_ochi_i' + q.i, kind: 'weapon', name: '', gear: this.no.constructor.OCHIH?.[q.i] ?? ['stone', 3], x: 0, z: 5.2, hako: 1, a: 0 }, { id: 'tk_ochi_z' + q.i, kind: 'echo', value: 3000, name: '名残', x: -4.6, z: 1.6 }] }); this.c.yobi(); } }
  suteru(q) { q.g.traverse(o => o.isMesh && o.geometry.dispose()); q.g.removeFromParent(); q.g = null; const D = this.W.dyn; for (const c of q.kb) { const i = D.indexOf(c); if (i >= 0) D.splice(i, 1); } }
}
