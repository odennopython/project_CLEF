// 葦への道（docs/105 の 9・10）：音を立てると聴かれる土地へ、だんだん静かになる。説明の文は出さない
//  Sourei  海辺の葬列。棺を担ぐ六人が、同じ道を先へ歩く。足に布を巻いている。付いて行くと、岸で棺を下ろす。中は骸でなく、外した鈴
//  Kutsu   道の脇に、脱いだ靴が並ぶ。足音を改める番人たち：歩いて通る人は通す。走ると手が止まり、みなの顔が上がり、続ければ襲う
import { THREE } from '../engine.js';
import { Ba, site } from '../michikusa4.js';
import { shiranu, utsuru, okoru, iku, hito } from '../shio/itonami.js';
import { fuseru } from '../shio/akari.js';
const { hypot: H, atan2, min, max, abs, sin: S, cos: C, PI } = Math;
/** 形を一つ読む。読めるまでは null、無ければ 0 */
export const kata = (c, G, k) => { if (G[k] !== undefined) return G[k]; G[k] = null; const W = c.W, lz = W.env.lazy; if (!W.env[k] && !lz?.has(k)) return G[k] = 0; Promise.resolve(W.env[k] ?? lz.need(k)).then(() => { const E = W.env[k], m = new THREE.Mesh(E.g, W.matOf(E, k)); m.castShadow = m.receiveShadow = true; m.visible = false; c.R.scene.add(m); G[k] = m; }).catch(e => { G[k] = 0; console.warn('形', k, e.message); }); return null; };
// ---- 葬列
const SL = [[-1175, 1643], [-1175, 1627], [-1171, 1611], [-1171, 1595], [-1175, 1580], [-1181, 1567], [-1182, 1551], [-1184, 1541], [-1184, 1533]], KATA = 1.40, NARABI = [[-.52, 1.0], [.52, 1.0], [-.52, 0], [.52, 0], [-.52, -1.0], [.52, -1.0]];
export class Sourei extends Ba {
  constructor(m) { super(m, 'sourei', -1178, 1590, 130); this.t = 0; this.g = {}; }
  static site() { const a = atan2(SL[1][0] - SL[0][0], SL[1][1] - SL[0][1]); return site('sourei', ...SL[0], 30, 1, 'shio', NARABI.map(([u, w]) => { const x = u * C(a) + w * S(a), z = -u * S(a) + w * C(a); return hito(x, z, a, 'mk_katsugi', { k: 'keep', at: [x, z, a] }); })); }
  oku(k, x, y, z, a, rz = 0) { const m = this.g[k]; if (!m) return; m.visible = true; m.position.set(x, y, z); m.rotation.set(0, a, rz, 'YXZ'); }
  suzu(x, y, z) { const m = this.g.bell_hand; if (!m) return; const W = this.c.W; if (!this.sz) { this.sz = [0, 1, 2, 3, 4, 5, 6].map(i => { const q = i ? m.clone() : m; if (i) this.c.R.scene.add(q); return q; }); } this.sz.forEach((q, i) => { const r = .16 + .13 * i, b = i * 2.4; q.visible = true; q.position.set(x + S(b) * r, i < 4 ? y + .16 : W.ground(x + S(b) * (r + .55), z + C(b) * (r + .55), y + 1), z + C(b) * (i < 4 ? r : r + .55)); if (i > 3) q.position.x = x + S(b) * (r + .55); q.rotation.set(1.3 + S(i) * .4, b, 0, 'YXZ'); q.scale.setScalar(1.15); }); }
  go(dt, p, L) {
    const c = this.c, W = c.W, G = this.g, m = kata(c, G, 'coffin'), o = kata(c, G, 'coffin_open'); kata(c, G, 'bell_hand'); const M = L.filter(f => !f.dead); if (!m || !o) { for (const f of M) if (f.hp >= f.max) shiranu(c, f); return; } const w = this.w ??= [...SL[0], atan2(SL[1][0] - SL[0][0], SL[1][1] - SL[0][1])];
    if (this.d9 === 0) { this.d9 = this.m.s.sourei ? 4 : 1; if (this.d9 === 4) { const e = SL.at(-1), g = SL.at(-2); w[0] = e[0]; w[1] = e[1]; w[2] = atan2(e[0] - g[0], e[1] - g[1]); } this.i = 1; }
    const y = W.ground(w[0], w[1], 60), hiraku = () => { m.visible = false; this.oku('coffin_open', w[0], y, w[1], w[2]); this.suzu(w[0], y, w[1]); };
    if (this.d9 < 5 && M.some(f => f.hp < f.max)) { const ue = this.d9 < 3; this.d9 = 5; for (const f of M) { if (/^(fuse9|kao9)_/.test(f.cn ?? '')) { f.c = null; f.cn = ''; } } okoru(c, M, p); if (ue) { c.A.slam?.(.6, { p: m.position.clone() }); c.shake?.(.25); c.dust?.({ x: w[0], y, z: w[1] }, 20, 1.6); } }
    if (this.d9 === 5) { hiraku(); return; } for (const f of M) shiranu(c, f); const l = H(p.x - w[0], p.z - w[1]);
    if (this.d9 === 1) { /* 主人公が見える所まで来たら、歩き出す */ this.oku('coffin', w[0], y + KATA, w[1], w[2], 0); if (l < 66) this.d9 = 2; else return; }
    if (this.d9 === 2) { const [x, z] = SL[this.i], a = atan2(x - w[0], z - w[1]); w[2] += atan2(S(a - w[2]), C(a - w[2])) * min(1, dt * 1.1); let ok = 1; L.forEach((f, i) => { if (f.dead) return; const [u, v] = NARABI[i] ?? [0, 0], X = w[0] + u * C(w[2]) + v * S(w[2]), Z = w[1] - u * S(w[2]) + v * C(w[2]); iku(f, X, Z, w[2]); if (H(f.pos.x - X, f.pos.z - Z) > 1.3) ok = 0; }); this.v = (this.v ?? 0) + ((ok ? 1.2 : .1) - (this.v ?? 0)) * min(1, dt * 1.6); w[0] += S(w[2]) * this.v * dt; w[1] += C(w[2]) * this.v * dt;
      const h = q => W.ground(w[0] + S(w[2]) * q, w[1] + C(w[2]) * q, 60), Y = (h(1) + h(-1)) / 2; this.oku('coffin', w[0], Y + KATA + .02 * S(c.T * 5.2), w[1], w[2], .015 * S(c.T * 2.6)); m.rotation.x = -atan2(h(1) - h(-1), 2) * .8; if (H(x - w[0], z - w[1]) < 1.1 && ++this.i >= SL.length) { this.d9 = 3; this.t = 0; } return; }
    if (this.d9 === 3) { /* 下ろして、膝をつく。来た人が居る時だけ、蓋を開ける */ this.t += dt; const u = min(1, max(0, (this.t - .6) / 1.6)), s = u * u * (3 - 2 * u); if (!this.hi) { this.oku('coffin', w[0], y + KATA * (1 - s), w[1], w[2]); if (u >= 1 && !this.oto) { this.oto = 1; c.A.play?.('impact/wood_hammer', { p: m.position.clone(), dB: -2, r: .6 }); c.dust?.(m.position, 8, .8); } } else hiraku();
      M.forEach((f, i) => { const [n, v] = NARABI[L.indexOf(f)] ?? [0, 0], X = w[0] + n * 2.5 * C(w[2]) + v * 1.1 * S(w[2]), Z = w[1] - n * 2.5 * S(w[2]) + v * 1.1 * C(w[2]); if (this.t < 2.4) return iku(f, X, Z, w[2]); if (this.t < 2.5) utsuru(f, X, Z, atan2(w[0] - X, w[1] - Z)); if (this.t > 4 + i * .25) { const k = fuseru(f.kind); if (k && f.cn !== k) f.play(k, .2); f.sus = .4; if (f.c && f.cn === k) f.t += dt; } });
      if (this.t > 5.5 && l < 16 && !this.hi) { this.hi = 1; c.A.play?.('world/door_wood', { p: m.position.clone(), dB: -4, r: .8 }); c.A.bell?.(.12, { id: 'mk_sourei' }); hiraku(); this.t = 5.6; } if (this.hi && this.t > 8 && !this.m.s.sourei) { const x = w[0] - 1.9 * S(w[2]), z = w[1] - 1.9 * C(w[2]); this.hako({ x, y: W.ground(x, z, y + 2), z }, 'shio', 1); this.sumi(); } return; }
    if (this.d9 === 4) { hiraku(); L.forEach((f, i) => { if (f.dead) return; const [n, v] = NARABI[i] ?? [0, 0], X = w[0] + n * 2.5 * C(w[2]) + v * 1.1 * S(w[2]), Z = w[1] - n * 2.5 * S(w[2]) + v * 1.1 * C(w[2]); utsuru(f, X, Z, atan2(w[0] - X, w[1] - Z)); }); }
  }
  modoru() { if (this.d9 === 2 || this.d9 === 3) return; this.d9 = 0; this.w = null; this.t = 0; }
  kesu() { for (const k in this.g) this.g[k]?.removeFromParent?.(); for (const q of this.sz ?? []) q.removeFromParent(); this.sz = null; this.g = {}; }
}
// ---- 靴と、足音を改める番人
const KU = [-1428, 1131], KM = [[-1400, 1148.5], [-1416, 1144.5], [-1429, 1139], [-1434, 1128], [-1443, 1117.5], [-1449, 1108], [-1454, 1100]], ATO = [-1455, 1103]; // 番人の真ん中・靴の並ぶ道・歩いて通した人への品
export class Kutsu extends Ba {
  constructor(m) { super(m, 'kutsu', ...KU, 90); this.k = 0; }
  static site() { return null; } // 番人は、いま在る拠点（ashi_otoaratame）の五人
  static kumikae(W) { const s = W.sites.find(s => s.id === 'ashi_otoaratame'); if (!s || s.kk9) return; s.kk9 = 1; for (const d of s.foes ?? []) d.koto = 'mk_aratame'; }
  get L() { return this.c.foes.filter(f => f.def?.koto === 'mk_aratame'); }
  narabe() { const c = this.c, W = c.W; if (this.M !== undefined) return; this.M = null; const lz = W.env.lazy; Promise.resolve(W.env.kutsu_2 ?? lz?.need?.('kutsu_2')).then(() => { const P = []; let d = 0, n = 0; for (let i = 0; i < KM.length - 1; i++) { const [a, b] = [KM[i], KM[i + 1]], l = H(b[0] - a[0], b[1] - a[1]), h = atan2(b[0] - a[0], b[1] - a[1]); for (; d < l; d += .62) for (const g of [1, -1]) { const r = 2.5 + (n % 2) * .5, k = n++, x = a[0] + S(h) * d + C(h) * r * g + S(k * 12.9) * .12, z = a[1] + C(h) * d - S(h) * r * g + S(k * 7.7) * .12; if (S(k * 3.3) > .93) continue; /* 所々、抜けている */ P.push({ x, z, a: h + PI + S(k * 5.1) * .22, s: 1.16 + .16 * S(k * 2.2), sink: .01 }); } d -= l; } const E = W.env.kutsu_2, g = new THREE.BufferGeometry(); g.setIndex(E.g.index); g.setAttribute('position', E.g.attributes.position); if (E.g.attributes.nao) g.setAttribute('normal', E.g.attributes.nao); /* 部品の材（kitM）は、まとめ描きでは透けて消える。革の色だけの材を持たせる */ const M = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .86 }), P.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), k = new THREE.Color(); P.forEach((o, i) => { m.compose(new THREE.Vector3(o.x, W.raw(o.x, o.z) - .01, o.z), q.setFromEuler(e.set(0, o.a, 0)), new THREE.Vector3().setScalar(o.s)); M.setMatrixAt(i, m); const u = .5 + .5 * S(i * 4.7), v = .5 + .5 * S(i * 9.1); M.setColorAt(i, k.setRGB(.17 + .24 * u, .13 + .20 * u, .095 + .16 * u * (.6 + .4 * v)) /* 埃をかぶった革。地面の茶に溶けない明るさ */); }); M.receiveShadow = true; M.castShadow = false; M.computeBoundingSphere(); c.R.scene.add(M); this.M = M; }).catch(e => { this.M = 0; console.warn('靴', e.message); }); }
  tick(dt, p) { const l = H(p.x - this.x, p.z - this.z); if (l < 170) this.narabe(); else if (l > 230 && this.M) { this.M.removeFromParent(); this.M.material.dispose(); this.M.dispose(); this.M = undefined; } if (l > this.r) { this.k = 0; this.d9 = this.d9 === 9 ? 9 : 0; return; } const L = this.L; if (L.length) this.go(dt, p, L); }
  go(dt, p, L) {
    const c = this.c, P = c.P, M = L.filter(f => !f.dead); if (this.d9 === 9 || !M.length) return; const v = H(p.x - (this.px ?? p.x), p.z - (this.pz ?? p.z)) / max(dt, 1e-3); this.px = p.x; this.pz = p.z; this.vv = (this.vv ?? 0) + (min(v, 9) - (this.vv ?? 0)) * min(1, dt * 7);
    const l = min(...M.map(f => H(f.pos.x - p.x, f.pos.z - p.z))), w = P.c?.hit && P.t > P.c.hit[0] - .05 && P.t < P.c.hit[1] + .1, oto = P.dead ? 0 : w ? 1.8 : P.inAir ? .6 : this.vv > 3.1 ? min(1, .6 + (this.vv - 3.1) / 3) : 0; if (M.some(f => f.hp < f.max)) { this.d9 = 9; okoru(c, M, p, .2); return; }
    const chika = l < 17; this.k = max(0, this.k + (chika ? oto * (1.3 - l / 17) * dt * .5 : 0) - (oto && chika ? 0 : .22 * dt)); const ao = this.k > .22; /* 顔が上がる：音を切っていても、五人の動きが止まるので分かる */
    if (ao && !this.ao) { this.ao = 1; c.A.play?.('foley/leather', { p: M[0].pos.clone(), dB: 2, r: .6 }); c.vib?.(12); } if (this.ao && this.k < .05) this.ao = 0; if (chika && !oto) this.aruki = (this.aruki ?? 0) + dt; if (this.ao) this.hashiri = 1;
    for (const f of M) { f.yT9 = c.T + .4; f.aggro = 0; if (this.ao) { if (f.J || f.kind === 'resident') f.sus = .4; if (!f.J) f.path = [[f.pos.x, f.pos.z]]; const a = atan2(p.x - f.pos.x, p.z - f.pos.z) - f.face; f.face += atan2(S(a), C(a)) * min(1, dt * 5); f.gaze = p; } else { if (f.gaze === p) f.gaze = null; if (f.sus > .1) f.sus = .1; } }
    if (this.k > 1) { this.d9 = 9; okoru(c, M, p, .3); return; }
    /* 歩いて通り抜けた人へ：先の道端に、品 */ if (!this.m.s.kutsu && this.aruki > 5 && H(p.x - ATO[0], p.z - ATO[1]) < 9) { this.hako({ x: ATO[0] - 2.2, y: c.W.ground(ATO[0] - 2.2, ATO[1] - 1.5, p.y + 2), z: ATO[1] - 1.5 }, 'ashi', 1); this.sumi(); }
  }
}
Sourei.nokoru = Kutsu.nokoru = 1;
export const AS = { sourei: Sourei, kutsu: Kutsu };
