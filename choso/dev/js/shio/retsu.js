// 塩：東の堤 (685,1425) から来た人の目に入る、西へ歩く人の列（docs/101・105）。霧の中を、桶や椅子を持った者が潮待ちの尾根へ向かい、帰って来る。
//  印も文も出さない。「あれは何だ」と思って付いて行けば、潮待ち・塩田・井戸へ着く。遠くは「姿だけ」（sugata9.js）、34m から本物になる。斬らない限り、誰も構わない
import { THREE } from '../engine.js';
import { Ba, site } from '../michikusa4.js';
import { shiranu, okoru, hito, iku } from './itonami.js';
const { hypot: H, atan2 } = Math, X0 = 545, Z0 = 1455;
const MICHI = [[667, 1431], [654, 1431], [638, 1433], [622, 1435], [607, 1440], [596, 1449], [582, 1459], [560, 1463], [536, 1463], [512, 1464], [488, 1467], [466, 1474], [446, 1484], [428, 1492], [424, 1497], [430, 1500], [448, 1489], [468, 1478], [490, 1471], [512, 1468], [536, 1467], [560, 1467], [580, 1463], [599, 1452.5], [610, 1444], [624, 1439], [639, 1437], [654, 1435], [666, 1434]]; // 行きと帰り（4m 離れて擦れ違う）
const NAGA = MICHI.map((p, i) => { const q = MICHI[(i + 1) % MICHI.length]; return H(q[0] - p[0], q[1] - p[1]); }), ZEN = NAGA.reduce((a, b) => a + b, 0), tokoro = s => { let r = ((s % ZEN) + ZEN) % ZEN, i = 0; while (r > NAGA[i]) { r -= NAGA[i]; i = (i + 1) % NAGA.length; } const a = MICHI[i], b = MICHI[(i + 1) % MICHI.length], u = r / (NAGA[i] || 1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, atan2(b[0] - a[0], b[1] - a[1])]; };
const AIDA = [0, 9, 17, 24, 41, 50, 58, 88, 101, 130, 139, 171, 185, 196, 230, 262, 271, 300, 338, 352, 390, 402, 431, 440, 463, 487]; // 先頭からの遅れ（m）。揃えない
export class Retsu extends Ba {
  constructor(m) { super(m, 'retsu', X0, Z0, 200); }
  static site() { const P = MICHI.map(([x, z]) => [x - X0, z - Z0]); return site('retsu', X0, Z0, 120, 1, 'shio', AIDA.map((k, i) => { const a = atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]); return { ...hito(P[0][0], P[0][1], a, 'mk_retsu', { k: 'keep', at: [P[0][0], P[0][1], a] }), sugata: 1, path: P, okure: k }; })); }
  go(dt, p, L) { this.d9 = 1; const c = this.c, M = L.filter(f => !f.dead); for (const f of M) if (f.hp < f.max && !f.ika9) { const E = M.filter(q => !q.ika9 && H(q.pos.x - f.pos.x, q.pos.z - f.pos.z) < 13); for (const q of E) q.ika9 = 1; okoru(c, E, p); } for (const f of M) { if (f.ika9 || f.sdk9?.m === 'neru') { f.rs9 = undefined; continue; } shiranu(c, f); /* 本物の間も、姿と同じ道と速さで歩く */
      if (f.rs9 === undefined) { const i = this.st9(f), t = c.T * 1.1 - AIDA[i]; let b = t, m = 1e9; for (let s = 0; s < ZEN; s += 1.5) { const [x, z] = tokoro(s), d = H(x - f.pos.x, z - f.pos.z); if (d < m) { m = d; b = s; } } if (H(f.pos.x - MICHI[0][0], f.pos.z - MICHI[0][1]) < 2.5) { b = t; const [x, z, a] = tokoro(b); f.pos.set(x, c.W.ground(x, z, c.W.raw(x, z) + 2), z); f.face = a; } f.rs9 = b; }
      const [x, z, a] = tokoro(f.rs9 += dt * 1.1); iku(f, x, z, a); if (H(f.pos.x - x, f.pos.z - z) > 3) f.rs9 -= dt * 1.1; } }
  modoru() { }
  /** 二人に一人が掲げる、丈の高い竿と白い布。遠くの「姿だけ」にも近くの本物にも、同じ物が付いて動く（描く命令は一つ） */
  tick(dt, p) {
    super.tick(dt, p); const c = this.c, G = c.SG ?? c.ctx?.SG; if (H(p.x - X0, p.z - Z0) > 260) { if (this.M) this.M.count = 0; return; } const M = this.M ??= (() => { const [g, m] = hata(), q = new THREE.InstancedMesh(g, m, 16); q.frustumCulled = false; q.castShadow = false; q.receiveShadow = true; q.count = 0; c.R.scene.add(q); return q; })();
    const N = new Map(); if (G?.L) for (const g of G.L) { const s = g.e?.s ?? g.f?.site; if (s?.id === 'mk_retsu' && g.e) N.set(g.e.i, [g.x, g.y, g.z, g.face]); } for (const f of this.L) { const i = f.def ? this.st9(f) : -1; if (i >= 0 && !f.dead && !f.ika9) N.set(i, [f.pos.x, f.pos.y, f.pos.z, f.face]); }
    let n = 0; for (const [i, [x, y, z, a]] of N) { if (i % 2 !== 1 || n >= 16) continue; const T = c.T * 1.7 + i * 2.1; E.set(.05 * S(T) + .06, a + .10 * S(T * .37), .05 * S(T * .8), 'YXZ'); Q.setFromEuler(E); M.setMatrixAt(n++, X.compose(V.set(x + S(a) * .16 + C(a) * .30, y, z + C(a) * .16 - S(a) * .30), Q, W1)); } M.count = n; M.instanceMatrix.needsUpdate = true;
  }
  st9(f) { return +(f.key ?? '').split('#').at(-1); }
  kesu() { this.M?.geometry.dispose(); this.M?.material.dispose(); this.M?.removeFromParent(); this.M = null; }
}
const { sin: S, cos: C } = Math, E = new THREE.Euler(), Q = new THREE.Quaternion(), X = new THREE.Matrix4(), V = new THREE.Vector3(), W1 = new THREE.Vector3(1.35, 1.32, 1.35);
/** 竿 6m と、横木から垂れる布。塩で白く固まり、裾が裂けている */
function hata() { const P = [], I = [], K = [], add = (x, y, z, c) => { P.push(x, y, z); K.push(...c); return P.length / 3 - 1; }, KI = [.11, .085, .06]; const bou = (a, b, r) => { const d = new THREE.Vector3().subVectors(b, a).normalize(), u = Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), w = new THREE.Vector3().crossVectors(d, u).normalize(), v = new THREE.Vector3().crossVectors(d, w), s = P.length / 3; for (const q of [a, b]) for (let i = 0; i < 6; i++) { const e = i / 6 * Math.PI * 2; add(q.x + (w.x * C(e) + v.x * S(e)) * r, q.y + (w.y * C(e) + v.y * S(e)) * r, q.z + (w.z * C(e) + v.z * S(e)) * r, KI); } for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; I.push(s + i, s + j, s + 6 + j, s + i, s + 6 + j, s + 6 + i); } }; bou(new THREE.Vector3(0, .25, 0), new THREE.Vector3(.04, 4.6, -.05), .024); bou(new THREE.Vector3(-.46, 4.38, -.05), new THREE.Vector3(.52, 4.44, -.05), .018);
  const nx = 8, ny = 14, s = P.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, l = 2.3 + .35 * S(i * 2.7) - .5 * (u > .5 && u < .7 ? 1 : 0), c = .80 - .22 * v + .06 * S(i * 3 + j); add(-.42 + .88 * u * (1 - .08 * v) + .03 * S(v * 7), 4.38 - l * v, -.05 - .10 * v + .09 * S(u * 9 + v * 5) * v - .25 * v * v, [c, c * .97, c * .90]); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = s + j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return [g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide })]; }
export const RT = { retsu: Retsu };
