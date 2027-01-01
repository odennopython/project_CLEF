// 葦への道（docs/105 の 9・10）：音を立てると聴かれる土地へ、だんだん静かになる。説明の文は出さない
//  Sourei  葬列。棺を担ぐ六人が、同じ道を先へ歩く。足に布を巻いている。付いて行くと、丘の上で棺を下ろす。中は骸でなく、外した鈴
//  Kutsu   道の脇に、脱いだ靴が並ぶ。足音を改める番人たち：歩いて通る人は通す。走ると手が止まり、みなの顔が上がり、続ければ襲う
import { THREE } from '../engine.js';
import { Ba, site } from '../michikusa4.js';
import { shiranu, utsuru, okoru, iku, hito } from '../shio/itonami.js';
import { fuseru } from '../shio/akari.js';
import { kutsuAmi, kutsuZai } from './kutsu_kata.js';
const { hypot: H, atan2, min, max, abs, sin: S, cos: C, PI } = Math;
/** 形を一つ読む。読めるまでは null、無ければ 0 */
export const kata = (c, G, k) => { if (G[k] !== undefined) return G[k]; G[k] = null; const W = c.W, lz = W.env.lazy; if (!W.env[k] && !lz?.has(k)) return G[k] = 0; Promise.resolve(W.env[k] ?? lz.need(k)).then(() => { const E = W.env[k], m = new THREE.Mesh(E.g, W.matOf(E, k)); m.castShadow = m.receiveShadow = true; m.visible = false; c.R.scene.add(m); G[k] = m; }).catch(e => { G[k] = 0; console.warn('形', k, e.message); }); return null; };
// ---- 葬列
/* 滑空で降りた鐘「笑い骨」から、光の道の上を先へ歩く（docs/123。前は降りる所の手前の海辺で、みな 48m 上を飛び越していた） */
const SL = [[-1139, 1452], [-1143, 1440], [-1146, 1425], [-1149, 1410], [-1149, 1398], [-1148, 1386], [-1147, 1374]], KATA = 1.40, NARABI = [[-.52, 1.0], [.52, 1.0], [-.52, 0], [.52, 0], [-.52, -1.0], [.52, -1.0]];
export class Sourei extends Ba {
  constructor(m) { super(m, 'sourei', -1146, 1413, 130); this.t = 0; this.g = {}; }
  static site() { const a = atan2(SL[1][0] - SL[0][0], SL[1][1] - SL[0][1]); return site('sourei', ...SL[0], 30, 1, 'shio', NARABI.map(([u, w], i9) => { const x = u * C(a) + w * S(a), z = -u * S(a) + w * C(a); return hito(x, z, a, 'mk_katsugi', { k: 'keep', at: [x, z, a] }, [{ yosooi: 'junrei' }, { yosooi: 'junrei_naga', sc: 1.10 }, { yosooi: 'junrei_oi', sc: .90 }][(i9 * 2) % 3]); })); } /* 後で会う巡礼と同じ装い。前は赤い荷を負った里の者で、鏡餅に見えた */
  oku(k, x, y, z, a, rz = 0) { const m = this.g[k]; if (!m) return; m.visible = true; m.position.set(x, y, z); m.rotation.set(0, a, rz, 'YXZ'); }
  /** 外した鈴：塩の上に山と盛り、縁の外へ八つこぼれている。最後の一つは、開いた拍子に縁を越え、弧を描いて来た人の足元へ転がる（u＝開いてからの秒） */
  suzu(x, y, z, h, u) {
    const E = this.c.W.env.bell_hand; if (!E || !this.g.bell_hand) return; const W = this.c.W, N = 24; if (this.su9 && this.su9 > 2.6 && u > 2.6) return; this.su9 = u + .001;
    if (!this.sz) { const g = new THREE.BufferGeometry(); g.setIndex(E.g.index); g.setAttribute('position', E.g.attributes.position); if (E.g.attributes.nao) g.setAttribute('normal', E.g.attributes.nao); const M = this.sz = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .5, metalness: .5 }), N), k = new THREE.Color(); for (let i = 0; i < N; i++) { const v = .5 + .5 * S(i * 4.7); M.setColorAt(i, i % 5 < 2 ? k.setRGB(.080, .115, .092) : k.setRGB(.150 + .07 * v, .105 + .045 * v, .058 + .025 * v) /* 錆びた青銅。前は明るい真鍮で、金の詰まった宝箱に見えた（新しい目二人、docs/123） */); } M.castShadow = M.receiveShadow = true; M.frustumCulled = false; this.c.R.scene.add(M); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), s = new THREE.Vector3(), oku = (i, a, b, c, rx, ry, rz = 0, yuka = 0) => { const X = x + a * C(h) + b * S(h), Z = z - a * S(h) + b * C(h); P.set(X, yuka ? W.ground(X, Z, y + 1.2) + c : y + c, Z); m.compose(P, q.setFromEuler(e.set(rx, ry + h, rz, 'YXZ')), s.setScalar(1.5)); this.sz.setMatrixAt(i, m); };
    for (let i = 0; i < 15; i++) { const ue = i > 9, r = ue ? (i - 12) * .22 : -.80 + (i >> 1) * .36, g = ue ? .06 * S(i * 3) : (i & 1 ? .15 : -.15) + .04 * S(i * 5); oku(i, g, r, ue ? .62 : .47 + .03 * S(i * 2.3), 1.2 + .7 * S(i * 2.1), i * 2.4, .5 * S(i * 1.7)); }
    [[-.62, -1.25, 1.9], [.50, -1.55, .4], [-.95, -1.75, 4.2], [-1.5, -1.3, 3.1], [-1.15, -.55, 5.2], [1.25, -1.7, 2.2], [-1.9, -2.1, .9], [.95, -2.5, 3.8]].forEach(([a, b, r], i) => oku(15 + i, a, b, .13, 1.45, r, 0, 1));
    const T = min(max(u - .25, 0), 2.2), o = T < .3 ? T / .3 : 1, w = min(1, max(0, T - .3) / 1.9), d = 1 - (1 - w) ** 2.2, k = d * 1.5; oku(N - 1, .10 + 1.9 * (1 - C(k)), -1.12 - .22 * o - 1.7 * S(k), (T < .3 ? .66 * (1 - o * o) : .13 * 0) + .13 + (w > 0 && w < .2 ? .12 * S(w / .2 * PI) : 0), 1.45, k * 1.1 + .3, d * 13, 1); this.sz.instanceMatrix.needsUpdate = true;
    if (T > .3 && T < 2 && !this.ko9) { this.ko9 = 1; this.c.A.bell?.(.2, { id: 'mk_sourei2' }); }
  }
  /** 棺が通る間は、野営地の者も手を止めて膝をつく。蟹も寄らない。傷を負った者が居れば、弔いは終わり */
  tomurau(dt, w) { const c = this.c; for (const f of c.foes) { if (f.dead || f.def?.koto === 'mk_katsugi' || f.boss || H(f.pos.x - w[0], f.pos.z - w[1]) > 38) continue; /* 初めから傷を負って手当てしている者も居る。見始めてから減ったかで見る */ if (f.hp < (f.tomu9 ??= f.hp) - .5) return 1; f.tomu9 = f.hp; f.yT9 = c.T + .4; f.aggro = 0; const k = fuseru(f.kind); const l = H(f.pos.x - w[0], f.pos.z - w[1]); if (!k) { if (l < 9) { f.path = [[f.pos.x + (f.pos.x - w[0]) / (l || 1) * 6, f.pos.z + (f.pos.z - w[1]) / (l || 1) * 6]]; f.pi = 0; } continue; } if (f.J || f.kind === 'resident') f.sus = .4; else { f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; } const a = atan2(w[0] - f.pos.x, w[1] - f.pos.z) - f.face; f.face += atan2(S(a), C(a)) * min(1, dt * 2.5); if (l < 24) { if (f.cn !== k) f.play(k, .3); if (f.sus > .3 && f.cn === k) f.t += dt; } } return 0; }
  go(dt, p, L) {
    const c = this.c, W = c.W, G = this.g, m = kata(c, G, 'coffin'), o = kata(c, G, 'coffin_open'); kata(c, G, 'bell_hand'); const M = L.filter(f => !f.dead); if (!m || !o) { for (const f of M) if (f.hp >= f.max) shiranu(c, f); return; } const w = this.w ??= [...SL[0], atan2(SL[1][0] - SL[0][0], SL[1][1] - SL[0][1])];
    if (this.d9 === 0) { this.d9 = this.m.s.sourei ? 4 : 1; if (this.d9 === 4) { const e = SL.at(-1), g = SL.at(-2); w[0] = e[0]; w[1] = e[1]; w[2] = atan2(e[0] - g[0], e[1] - g[1]); } this.i = 1; }
    const y = W.ground(w[0], w[1], 60), hiraku = () => { m.visible = false; this.oku('coffin_open', w[0], y, w[1], w[2]); this.suzu(w[0], y, w[1], w[2], this.d9 === 3 ? this.t - 5.6 : 99); };
    const uta = M.length && (this.d9 === 2 || this.d9 === 3) ? this.tomurau(dt, w) : 0; if (this.d9 < 5 && (uta || M.some(f => f.hp < f.max))) { const ue = this.d9 < 3; this.d9 = 5; for (const f of c.foes) { if (/^(fuse9|kao9)_/.test(f.cn ?? '')) { f.c = null; f.cn = ''; } } okoru(c, M, p); if (ue) { c.A.slam?.(.6, { p: m.position.clone() }); c.shake?.(.25); c.dust?.({ x: w[0], y, z: w[1] }, 20, 1.6); } }
    if (this.d9 === 5) { hiraku(); return; } for (const f of M) shiranu(c, f); const l = H(p.x - w[0], p.z - w[1]);
    if (this.d9 === 1) { /* 主人公が見える所まで来たら、歩き出す */ this.oku('coffin', w[0], y + KATA, w[1], w[2], 0); if (l < 17 && !c.P.gl && !c.P.inAir) this.d9 = 2; /* 担いだまま待つ。遠くから見ると、脚のある門に見えた（新しい目二人、docs/123） */ else return; }
    if (this.d9 === 2) { const [x, z] = SL[this.i], a = atan2(x - w[0], z - w[1]); w[2] += atan2(S(a - w[2]), C(a - w[2])) * min(1, dt * 1.1); let ok = 1; L.forEach((f, i) => { if (f.dead) return; const [u, v] = NARABI[i] ?? [0, 0], X = w[0] + u * C(w[2]) + v * S(w[2]), Z = w[1] - u * S(w[2]) + v * C(w[2]); iku(f, X, Z, w[2]); if (H(f.pos.x - X, f.pos.z - Z) > 1.3) ok = 0; }); this.v = (this.v ?? 0) + ((ok ? l > 15 ? .30 : 1.2 : .1) /* 離れた人を置いて行かない */ - (this.v ?? 0)) * min(1, dt * 1.6); w[0] += S(w[2]) * this.v * dt; w[1] += C(w[2]) * this.v * dt;
      const h = q => W.ground(w[0] + S(w[2]) * q, w[1] + C(w[2]) * q, 60), Y = (h(1) + h(-1)) / 2; this.oku('coffin', w[0], Y + KATA + .02 * S(c.T * 5.2), w[1], w[2], .015 * S(c.T * 2.6)); m.rotation.x = -atan2(h(1) - h(-1), 2) * .8; if (H(x - w[0], z - w[1]) < 1.1 && ++this.i >= SL.length) { this.d9 = 3; this.t = 0; } return; }
    if (this.d9 === 3) { /* 下ろして、膝をつく。来た人が居る時だけ、蓋を開ける */ this.t += dt; const u = min(1, max(0, (this.t - .6) / 1.6)), s = u * u * (3 - 2 * u); if (!this.hi) { this.oku('coffin', w[0], y + KATA * (1 - s), w[1], w[2]); if (u >= 1 && !this.oto) { this.oto = 1; c.A.play?.('impact/wood_hammer', { p: m.position.clone(), dB: -2, r: .6 }); c.dust?.(m.position, 8, .8); } } else hiraku();
      M.forEach((f, i) => { const [n, v] = NARABI[L.indexOf(f)] ?? [0, 0], u9 = n * (v < 0 ? 5 : 3.7), X = w[0] + u9 * C(w[2]) + v * 1.35 * S(w[2]), Z = w[1] - u9 * S(w[2]) + v * 1.35 * C(w[2]); if (this.t < 2.4) return iku(f, X, Z, w[2]); if (this.t < 2.5) utsuru(f, X, Z, atan2(w[0] - X, w[1] - Z)); if (this.t > 2.5) { f.sus = .4; if (H(f.pos.x - X, f.pos.z - Z) < .5 || this.t > 7) { if (f.cn !== 'jr_aru') f.play('jr_aru', .5); f.t = .3; } /* 背を丸め、口を塞ぐ（巡礼の歩きの一こま） */ } /* 立ったまま、棺を囲む。伏せた姿は、荷か死体の塊に見えた（新しい目二人、docs/123） */ });
      if (this.t > 5.5 && l < 9 && !this.hi) { this.hi = 1; c.A.play?.('world/door_wood', { p: m.position.clone(), dB: -4, r: .8 }); c.A.bell?.(.12, { id: 'mk_sourei' }); hiraku(); this.t = 5.6; } if (this.hi && this.t > 8 && !this.m.s.sourei) { const x = w[0] + 2.5 * S(w[2]) - 1.5 * C(w[2]), z = w[1] + 2.5 * C(w[2]) + 1.5 * S(w[2]); /* 開いた口と鈴を隠さない、頭の側へ */ this.hako({ x, y: W.ground(x, z, y + 2), z }, 'shio', 1); this.sumi(); } return; }
    if (this.d9 === 4) { hiraku(); L.forEach((f, i) => { if (f.dead) return; const [n, v] = NARABI[i] ?? [0, 0], u9 = n * (v < 0 ? 5 : 3.7), X = w[0] + u9 * C(w[2]) + v * 1.35 * S(w[2]), Z = w[1] - u9 * S(w[2]) + v * 1.35 * C(w[2]); utsuru(f, X, Z, atan2(w[0] - X, w[1] - Z)); }); }
  }
  modoru() { if (this.d9 === 2 || this.d9 === 3) return; this.d9 = 0; this.w = null; this.t = 0; }
  kesu() { for (const k in this.g) this.g[k]?.removeFromParent?.(); if (this.sz) { this.sz.removeFromParent(); this.sz.material.dispose(); this.sz.dispose(); } this.sz = null; this.su9 = 0; this.g = {}; }
}
// ---- 靴と、足音を改める番人
const KU = [-1428, 1131], KM = [[-1400, 1148.5], [-1416, 1147.5], [-1425, 1144], [-1431, 1138], [-1432.5, 1128], [-1436, 1120.5], [-1442, 1112], [-1447, 1104.5], [-1452, 1097]], ATO = [-1453, 1096]; // 番人の真ん中・靴の並ぶ道（石畳の真ん中）・歩いて通した人への品
export class Kutsu extends Ba {
  constructor(m) { super(m, 'kutsu', ...KU, 90); this.k = 0; }
  static site() { return null; } // 番人は、いま在る拠点（ashi_otoaratame）の五人
  static kumikae(W) { const s = W.sites.find(s => s.id === 'ashi_otoaratame'); if (!s || s.kk9) return; s.kk9 = 1; for (const d of s.foes ?? []) d.koto = 'mk_aratame'; }
  get L() { return this.c.foes.filter(f => f.def?.koto === 'mk_aratame'); }
  /** 二つずつ揃え、つま先は道の先。入口は手前の数足だけ大きく見せ、奥へ行くほど列が増えて道が狭まり、最後は踏まずに通れない */
  narabu() { const W = this.c.W, L = []; let j = 0; const oku = (x, z, a, o = {}) => { const s = (o.ko ? .66 : 1.12 + .10 * S(j * 2.2)), b = .072 * s, k = o.k ?? (S(j * 5.3) > .35 ? 1 : 0), i = o.i ?? (j * 7 + (S(j * 1.9) > 0 ? 1 : 0)) % 5, h = W.raw(x, z), nx = (W.raw(x + .3, z) - W.raw(x - .3, z)) / .6, nz = (W.raw(x, z + .3) - W.raw(x, z - .3)) / .6; j++; for (const g of o.kata ? [o.kata] : [1, -1]) { const X = x + C(a) * b * g, Z = z - S(a) * b * g; L.push({ x: X, z: Z, y: h + (X - x) * nx + (Z - z) * nz + .012, a: a + g * .05 + .035 * S(j * 3.1 + g), s, k, i, ko: o.ko, doro: o.doro ?? .35 + .3 * S(j * 1.3), himo: o.himo, N: o.N, taore: o.taore === g, nx, nz, hidari: g }); } };
    const [A, B] = KM, h0 = atan2(B[0] - A[0], B[1] - A[1]), te = (u, r, da, o) => oku(A[0] + S(h0) * u + C(h0) * r, A[1] + C(h0) * u - S(h0) * r, h0 + da, o);
    te(.0, .85, .03, { k: 1, i: 3, himo: 1, doro: .2 }); te(.05, 1.35, -.04, { ko: 1, k: 0, himo: 0, doro: .1 }); te(.1, 2.12, .05, { k: 0, i: 3, himo: 1, doro: .3 }); te(.25, -.95, .02, { k: 1, i: 1, himo: 0, doro: 1 }); te(.2, -1.75, 0, { k: 0, i: 1, kata: 1, himo: 1, doro: .2 }); te(1.15, 1.3, -.05, { k: 0, i: 0, himo: 0, doro: .9 }); te(1.2, 1.85, .06, { k: 1, i: 3, himo: 1, taore: 1 }); te(1.3, -1.3, .04, { k: 0, i: 3, himo: 0 });
    const nagasa = KM.slice(1).reduce((s, b, i) => s + H(b[0] - KM[i][0], b[1] - KM[i][1]), 0); let d = 2.3, saki = 0; for (let i = 0; i < KM.length - 1; i++) { const [a, b] = [KM[i], KM[i + 1]], l = H(b[0] - a[0], b[1] - a[1]), h = atan2(b[0] - a[0], b[1] - a[1]); for (; d < l; d += .95) { const u = (saki + d) / nagasa, uchi = u < .22 ? 1.9 : max(.27, 1.9 - 1.63 * (u - .22) / .56), soto = u < .1 ? 2.3 : min(3.6, 2.3 + (u - .1) * 3); for (const g of [1, -1]) for (let q = 0, r = soto; r >= uchi - .05; q++, r -= .56) { if (S(j * 3.3 + q) > .94 - .2 * (r > 2.6)) { j++; continue; } const e = d + .22 * S(j * 12.9), R = r + .07 * S(j * 7.7); oku(a[0] + S(h) * e + C(h) * R * g, a[1] + C(h) * e - S(h) * R * g, h + .13 * S(j * 5.1), { N: r - .56 < uchi - .05 || q === 0 ? 10 : 7, ko: S(j * 8.7) > .86 ? 1 : 0, kata: S(j * 6.1) > .97 ? g : 0, taore: S(j * 9.4) > .86 ? (S(j * 4.1) > 0 ? 1 : -1) : 0 }); } } saki += l; d -= l; }
    return L; }
  narabe() { if (this.M !== undefined) return; const M = this.M = new THREE.Mesh(kutsuAmi(this.narabu()), kutsuZai()); M.receiveShadow = true; M.castShadow = false; this.c.R.scene.add(M); }
  tick(dt, p) { const l = H(p.x - this.x, p.z - this.z); if (l < 170) this.narabe(); else if (l > 230 && this.M) { this.M.removeFromParent(); this.M.material.dispose(); this.M.geometry.dispose(); this.M = undefined; } if (l > this.r) { this.k = 0; this.d9 = this.d9 === 9 ? 9 : 0; return; } const L = this.L; if (L.length) this.go(dt, p, L); }
  go(dt, p, L) {
    const c = this.c, P = c.P, M = L.filter(f => !f.dead); if (this.d9 === 9 || !M.length) return; const v = H(p.x - (this.px ?? p.x), p.z - (this.pz ?? p.z)) / max(dt, 1e-3); this.px = p.x; this.pz = p.z; this.vv = (this.vv ?? 0) + (min(v, 9) - (this.vv ?? 0)) * min(1, dt * 7);
    const l = min(...M.map(f => H(f.pos.x - p.x, f.pos.z - p.z))), w = P.c?.hit && P.t > P.c.hit[0] - .05 && P.t < P.c.hit[1] + .1, oto = P.dead ? 0 : w ? 1.8 : P.inAir ? .6 : this.vv > 3.1 ? min(1, .6 + (this.vv - 3.1) / 3) : 0; if (M.some(f => f.hp < f.max)) { this.d9 = 9; okoru(c, M, p, .2); return; }
    const chika = l < 17; this.k = max(0, this.k + (chika ? oto * (1.3 - l / 17) * dt * .5 : 0) - (oto && chika ? 0 : .22 * dt)); const ao = this.k > .22; /* 顔が上がる：音を切っていても、五人の動きが止まるので分かる */
    if (ao && !this.ao) { this.ao = 1; c.A.play?.('foley/leather', { p: M[0].pos.clone(), dB: 2, r: .6 }); c.vib?.(12); } if (this.ao && this.k < .05) this.ao = 0; if (chika && !oto) this.aruki = (this.aruki ?? 0) + dt; if (this.ao) this.hashiri = 1;
    for (const f of M) { f.yT9 = c.T + .4; f.aggro = 0; if (this.ao) { if (f.J || f.kind === 'resident') f.sus = .4; if (!f.J) f.path = [[f.pos.x, f.pos.z]]; const a = atan2(p.x - f.pos.x, p.z - f.pos.z) - f.face; f.face += atan2(S(a), C(a)) * min(1, dt * 5); f.gaze = p; } else { if (f.gaze === p) f.gaze = null; if (f.sus > .1) f.sus = .1; } }
    if (this.k > 1) { this.d9 = 9; okoru(c, M, p, .3); return; }
    /* 歩いて通り抜けた人へ：先の道端に、品 */ if (!this.m.s.kutsu && this.aruki > 5 && H(p.x - ATO[0], p.z - ATO[1]) < 9) { this.hako({ x: ATO[0] - 4, y: c.W.ground(ATO[0] - 4, ATO[1] + 3, p.y + 2), z: ATO[1] + 3 }, 'ashi', 1); this.sumi(); }
  }
}
Sourei.nokoru = Kutsu.nokoru = Sourei.nokotta = 1;
export const AS = { sourei: Sourei, kutsu: Kutsu };
