// 巨大な石像（docs/57）：最後の王の姿が、六つの土地に一体ずつ、違う壊れ方で立つ。遠くから見え、登れて、頂で周りの行き先が地図に載る
//  形と当たりは tools の zou.mjs で焼いた物（assets/zou.bin）。当たりは「真上から見た高さ」を地形の高さに重ねる：足・登り・カメラ・草は、地形と同じ式のまま効く
import { THREE, triMat } from './engine.js'; import { matomeru } from './matomeru.js'; import { MIZU } from './shio_kie.js'; import { ZOU_MICHI } from './tenkuu/zou_michi.js'; import { eri, kake, nunoMat } from './kyozou_nuno.js';
const V3 = THREE.Vector3, TINT = { shio: [1.12, 1.08, 1.0], oto: [.90, .86, .78], kuro: [.46, .43, .43], sake: [.74, .77, .80], shimo: [.86, .90, .95], ashi: [.62, .68, .52] };
export const OKU = { shio: [-1060, 1220], oto: [-460, 900], kuro: [1220, 540], sake: [-740, -740], shimo: [-1020, -1340], ashi: [-1100, 180] };
/** 拠点として先に並べる（形が届く前でも、置き場は決まっている） */
export function narabe(W, tops) {
  for (const k in OKU) { const [x, z] = OKU[k], [tx, tz] = tops[k]; for (const s of W.sites) if (s.kind === 'fill' && Math.hypot(s.x - x, s.z - z) < 24 && s.foes) s.foes.length = 0; W.sites.push({ id: 'kyozou_' + k, kind: 'vista', x: x + tx, z: z + tz, r: 1, level: { shio: 1, ashi: 2, oto: 3, kuro: 3, sake: 4, shimo: 4 }[k], region: k, zou: 1, foes: [], doors: [], life: [], items: [{ id: 'kyozou_' + k + '_kusuri', kind: 'weapon', gear: ['f', 1], name: '瓶', x: 0, z: 0 }] }); }
}
export class Kyozou {
  constructor(W, R) { this.W = W; this.R = R; this.M = []; this.p = null; }
  near(p, r = 420) { return Object.values(OKU).some(([x, z]) => Math.hypot(p.x - x, p.z - z) < r); }
  load() { return this.p ??= Promise.all([fetch('assets/zou.json').then(r => r.json()), fetch('assets/zou.bin').then(r => r.arrayBuffer())]).then(([J, b]) => this._mk(J, b)); }
  async _mk(J, b) {
    const { W, R } = this, t = W.t, m = new Uint8Array(1600), L = []; /* 先に当たりだけを揃える。形は、そのあと一体ずつ */ for (const [i, q] of J.entries()) { const [x, z] = OKU[q.id]; let y = 1e9; for (let a = 0; a < 8; a++) for (const r of [0, 6, 12]) y = Math.min(y, t.raw(x + Math.sin(a * .785) * r, z + Math.cos(a * .785) * r)); const o = { x, z, y, w: q.w, c: q.c, h: new Uint16Array(b, q.oh, q.w * q.w), R: (q.w - 1) / 2 * q.c }; L.push(o); for (let v = Math.floor((z - o.R + 2560) / 128); v <= Math.floor((z + o.R + 2560) / 128); v++) for (let u = Math.floor((x - o.R + 2560) / 128); u <= Math.floor((x + o.R + 2560) / 128); u++) m[v * 40 + u] = i + 1; }
    t.zou = { m, L }; this.ok = 1; const tiji = (X, Z) => { const o = t.zou; t.zou = null; const h = t.raw(X, Z); t.zou = o; return h; }, slow = async I => { /* 5ms ずつ組む */ let t0 = performance.now(); for (;;) { const k = I.next(); if (k.done) return k.value; if (performance.now() - t0 > 5) { await new Promise(f => setTimeout(f)); t0 = performance.now(); } } };
    for (const [i, q] of J.entries()) { const { x, y, z } = L[i], n = new Int16Array(b, q.op, q.n * 3), P = new Float32Array(q.n * 3), k = q.q / 32767; for (let j = 0; j < P.length; j++) P[j] = n[j] * k; const K9 = MIZU ? await slow(kake(q.id, (X, Z) => t.raw(x + X, z + Z) - y, (X, Z) => tiji(x + X, z + Z) - y, ZOU_MICHI[q.id])) : null, E9 = MIZU ? eri(q.id, P, new Int8Array(b, q.oa, q.n * 4), new Uint16Array(b, q.oi, q.i), K9, ZOU_MICHI[q.id]) /* 掛けた布・襟と留め具（docs/121 §8） */ : { P, N: new Int8Array(b, q.oa, q.n * 4), I: new Uint16Array(b, q.oi, q.i) }, g = new THREE.BufferGeometry(), na = new THREE.BufferAttribute(E9.N, 4, true); g.setAttribute('position', new THREE.BufferAttribute(E9.P, 3)); g.setAttribute('nao', na); g.setIndex(new THREE.BufferAttribute(E9.I, 1)); g.boundingSphere = new THREE.Sphere(new V3(0, q.top / 2, 0), Math.hypot(q.R, q.top / 2) + 1); if (MIZU) await new Promise(f => setTimeout(f)); g.tooi9 = matomeru(g, q.top / 26); /* 420m より先の形 */
      const mt = MIZU ? nunoMat(q.id, TINT[q.id]) : triMat('rock', .15, { tint: TINT[q.id], bump: 1.15 }); mt.side = THREE.DoubleSide; const e = new THREE.Mesh(g, mt); e.position.set(x, y, z); e.receiveShadow = true; e.updateMatrixWorld(); e.matrixAutoUpdate = false; e.name = 'kyozou'; e.soto = K9?.soto; e.visible = false; R.scene.add(e); this.M.push(e); }
  }
  tick(p) { if (!this.ok) { if (this.near(p, 1700)) this.load().catch(e => { if (!this.ng) { this.ng = 1; console.error('石像が読めない', e); } }); return; } for (const e of this.M) { const d = Math.hypot(e.position.x - p.x, e.position.z - p.z); e.visible = d < 1700; e.castShadow = d < 170; const G = e.g9 ??= [e.geometry, e.geometry.tooi9], n = d > (e.geometry === G[1] ? 400 : 420) ? 1 : 0; if (e.geometry !== G[n]) e.geometry = G[n]; } }
}
/** 地形の高さ y に、石像の面を重ねる */
export function kasane(Z, x, z, y) {
  const k = Z.m[(z + 2560 >> 7) * 40 + (x + 2560 >> 7)]; if (!k) return y; const o = Z.L[k - 1], u = (x - o.x + o.R) / o.c, v = (z - o.z + o.R) / o.c, w = o.w; if (!(u >= 0 && v >= 0 && u < w - 1 && v < w - 1)) return y; const i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * w + i, h = o.h, s = (h[q] * (1 - a) + h[q + 1] * a) * (1 - b) + (h[q + w] * (1 - a) + h[q + w + 1] * a) * b; if (s < 5) return y; const t = o.y + s * .01; return t > y ? t : y;
}
