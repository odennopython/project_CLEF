// 都の人通りの、遠目の目印と出来事（docs/99）。どちらも敵の資料（teki.js の足す物 o）で書く
//  hata:1        高く掲げた灯の竿。列の先頭が持つ。姿だけの時も本物の時も同じ所に描く（全部で命令二つ）。気づくか倒れると、竿を落とす
//  koto:'iu'     言い争い：組（kumi）の二人が、気づかれていない間、代わる代わる詰め寄って突く。突かれた方はよろける
//  MONO          その場に置く物（こぼれた荷・包まれた者）。形は野の部品（no_egaku.js の mono）
import { THREE } from '../engine.js';
import { O, inTk } from './kazu.js';
import { Inori } from './inori.js';
import { Hashihi } from './hashihi.js';
import { Soramau } from './soramau.js';
import { Nusutto, Tsuge } from './hashiru.js';
import { Shita } from './shita.js';
import { Kurayami, Mimi, Seiretsu } from './kincho.js';
import { Kyuuden } from './kyuuden.js';
const { sin: S, cos: C, hypot: H, min, max, PI } = Math, V3 = THREE.Vector3, MOST = 14;
/** [形, x, z, 床, 向き, 大きさ] */
export const MONO = [
  /* 下の都の大路の端：荷を落とした者 */ ['waregame', 236.6, 10.8, 6, .8, 1.2], ['kago', 235.5, 9.7, 6, 2.1, 1.1], ['utsuwa', 237.8, 9.9, 6, 0, 1.2],
  /* 広場：包まれた者を囲む */ ['tsutsumi', -36, 38, 26, .9, 1.1], ['kurotou', -38.6, 40.4, 26, 0, 1],
];
const sao = () => { const P = [], N = [], K = [], I = [], put = (p, n, c) => { P.push(...p); N.push(...n); K.push(...c); return P.length / 3 - 1; }, ki = [.20, .13, .075], kin = [.95, .60, .20], nu = [.185, .036, .030], nu2 = [.30, .23, .125];
  const kan = (y0, y1, r0, r1, c, n = 7) => { const a = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI, q = [S(t), 0, C(t)]; a.push([put([q[0] * r0, y0, q[2] * r0], q, c), put([q[0] * r1, y1, q[2] * r1], q, c)]); } for (let i = 0; i < n; i++) I.push(a[i][0], a[i + 1][0], a[i + 1][1], a[i][0], a[i + 1][1], a[i][1]); };
  kan(.1, 4.7, .035, .028, ki); kan(4.62, 4.74, .03, .10, kin); kan(4.74, 4.80, .10, .02, kin); /* 横木 */ { const n = 6, a = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI; a.push([put([-.62, 4.2 + S(t) * .025, C(t) * .025], [0, S(t), C(t)], ki), put([.62, 4.2 + S(t) * .025, C(t) * .025], [0, S(t), C(t)], ki)]); } for (let i = 0; i < n; i++) I.push(a[i][0], a[i + 1][0], a[i + 1][1], a[i][0], a[i + 1][1], a[i][1]); }
  /* 二枚の細い布：下へ細り、裾はほつれて揃わない。襞は形と点の色の両方で付ける（一色の板に見えないように）。色は煤けた蘇芳。揺れは板で付ける（docs/81 §77） */ for (const s of [-1, 1]) { const nv = 12, nu9 = 8, hida = (u, v) => S(u * 15 + s * 2 + .9 * S(v * 5 + s)) * (.35 + .65 * v), z = (u, v) => .045 * S(v * 6 + u * 2.4 + s) * v + .030 * hida(u, v), suso = [.02, .17, .05, .22, .30, .12, .26, .04, .13]; for (const f of [1, -1]) { const g = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu9; i++) { const u = i / nu9 - .5, v = j / nv, w = .46 - .11 * v, y = 4.18 - v * 2.05 + (j === nv ? suso[s > 0 ? i : nu9 - i] : 0), dz = (z(u + .03, v) - z(u - .03, v)) / (.06 * w), h = .5 + .5 * hida(u, v) * f, mu = .86 + .14 * S(u * 31 + v * 17 + s * 5), fu = Math.abs(u) > .44 ? .7 : 1, c = v > .10 && v < .19 || v > .78 && v < .87 ? nu2 : nu, k = (.34 + .76 * h) * mu * fu * (1 - .45 * v * v) /* 谷は暗く、裾は煤ける */; g.push(put([s * .36 + u * w, y, z(u, v) + f * .004], [-dz * f, 0, f], c.map(q => q * k))); } const q = nu9 + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu9; i++) { const a = g[j * q + i], b = a + 1, c = a + q + 1, d = a + q; f > 0 ? I.push(a, d, c, a, c, b) : I.push(a, c, d, a, b, c); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; };
export class Dekigoto {
  constructor(t) { this.t = t; this.c = t.c; this.R = t.R; this.n = 0; this.ochi = new Map(); this.kt = 0; this.IN = new Inori(this); this.HS = new Hashihi(this); this.SM = new Soramau(this); this.NU = new Nusutto(this); this.TS = new Tsuge(this); this.SI = new Shita(this); this.KU = new Kurayami(this); this.MI = new Mimi(this); this.SR = new Seiretsu(this); this.KD = new Kyuuden(this); }
  _tsukuru() { this.g = sao(); this.m = new THREE.InstancedMesh(this.g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 }), MOST); const l = new THREE.SphereGeometry(.24, 10, 8).scale(1, 1.3, 1).translate(0, 5.08, 0); this.h = new THREE.InstancedMesh(l, new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 3.0, .95), fog: true }), MOST); for (const o of [this.m, this.h]) { o.frustumCulled = false; o.count = 0; o.userData.sugu = 1; this.R.scene.add(o); } this.m.castShadow = true; }
  /** 竿を持つ者を集める：[番号, x, y, z, 向き, 本物] */
  _dare() { const L = [], mi = new Set(); for (const f of this.c.foes) if (f.def?.hata && !f.dead && f.key && f.sdk9?.m !== 'neru') { mi.add(f.key); if (f.aggro) this._otosu(f.key, f.pos, f.face); else L.push([f.key, f.pos.x, f.pos.y, f.pos.z, f.face]); } else if (f.def?.hata && f.dead && f.key && !this.ochi.has(f.key)) this._otosu(f.key, f.pos, f.face); for (const g of this.c.SG?.L ?? []) { const d = g.e?.d ?? g.f?.def; if (!d?.hata) continue; const k = g.f?.key ?? g.e.s.id + '#' + g.e.i; if (!mi.has(k)) { mi.add(k); L.push([k, g.x, g.y, g.z, g.face]); } } return L; }
  _otosu(k, p, a) { if (this.ochi.has(k)) return; this.ochi.set(k, { x: p.x, y: p.y, z: p.z, a, t: 0 }); }
  tick(dt, T, cam) {
    const p = this.c.P?.pos; if (!p || !inTk(p)) { if (this.m) this.m.count = this.h.count = 0; if (this.IN.t !== null) this.IN.sute(); if (this.HS.L || this.HS.kn || this.HS.nk || this.HS.kage) this.HS.sute(); if (this.SM.t !== null || this.SM.nk) this.SM.sute(); if (this.NU.t !== null || this.NU.nk) this.NU.owari(); if (this.TS.f) this.TS.owari(); if (this.SI.on) this.SI.sute(); if (this.KU.on) this.KU.sute(); if (this.KD.t !== null) this.KD.sute(); return; } if (!this.m) this._tsukuru(); this.mono(p);
    const M = this.M ??= new THREE.Matrix4(), Q = this.Q ??= new THREE.Quaternion(), E = this.E ??= new THREE.Euler(0, 0, 0, 'YXZ'), v = this.v ??= new V3(), s = this.s ??= new V3(1.55, 1.55, 1.55); let n = 0; const oku = (x, y, z, rx, a, rz, hi) => { if (n >= MOST) return; E.set(rx, a, rz); Q.setFromEuler(E); M.compose(v.set(x, y, z), Q, s); this.m.setMatrixAt(n, M); if (!hi) M.makeScale(0, 0, 0); this.h.setMatrixAt(n, M); n++; };
    for (const [k, x, y, z, a] of this._dare()) { this.ochi.delete(k); if (H(x - p.x, z - p.z) > 170) continue; const w = T * 1.9 + x * .3; oku(x + C(a) * .42 + S(a) * .22, y + .2, z - S(a) * .42 + C(a) * .22, .05 + S(w) * .025, a, S(w * .7) * .04, 1); }
    for (const [k, o] of this.ochi) { o.t += dt; if (o.t > 40) { continue; } const u = min(1, o.t / .75), r = u * u * 1.50; oku(o.x + C(o.a) * .42, o.y + .06, o.z - S(o.a) * .42, r, o.a + .5, 0, o.t < .9); }
    this.m.count = this.h.count = n; if (n) { this.m.instanceMatrix.needsUpdate = this.h.instanceMatrix.needsUpdate = true; }
    this.IN.tick(dt, T); this.HS.tick(dt); this.HS.nakama(T); this.SM.tick(dt); this.NU.tick(dt); this.TS.tick(dt); this.SI.tick(dt, p); this.KU.tick(dt, p); this.MI.tick(dt); this.SR.tick(dt); this.KD.tick(dt, p); if ((this.kt -= dt) < 0) { this.kt = .25; if (!this.IN.naka) this.iu(T); }
  }
  /** 言い争い */
  iu(T) { const K = new Map(); for (const f of this.c.foes) if (f.def?.koto === 'iu' && !f.dead && f.body?.root?.visible && !f.sdk9) { const k = f.site?.id + f.def.kumi; (K.get(k) ?? K.set(k, []).get(k)).push(f); } for (const [k, [a, b]] of K) { if (!b || a.aggro || b.aggro || a.c || b.c) continue; const q = (this.iT ??= new Map()).get(k) ?? T + .8; if (T < q) { this.iT.set(k, q); continue; } const [x, y] = (this.iN = (this.iN ?? 0) + 1) % 3 ? [a, b] : [b, a]; x.face = Math.atan2(y.pos.x - x.pos.x, y.pos.z - x.pos.z); y.face = x.face + PI; y.play?.(y.clips?.hurt ?? 's_hurt'); this.c.A?.play?.('impact/flesh_straight', { p: y.pos.clone(), dB: -9, ref: 6, max: 40, r: .8 }); this.iT.set(k, T + 2.4 + Math.random() * 2.6); } }
  /** 置く物 */
  mono(p) { const E = this.t.NN?.E; if (!E?.ok) { this.mo = null; return; } if (this.mo?.E === E) return; this.mo = { E, L: MONO.map(([k, x, z, y, a, s]) => E.mono(k, x, y, z, a, s)) }; }
  sute() { for (const o of [this.m, this.h]) if (o) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); o.dispose(); } this.m = this.h = null; this.ochi.clear(); this.mo = null; }
}
