// 小物の束：半径2.6m 未満の部品は1つずつ描かず、32m の区画ごとに1つの形へまとめる。区画1つ＝命令1回。種類がいくつ増えても命令は増えない
import { THREE, kitMat, geoJob, dropCopy, matId, feetOf, SHELL, setSmall } from './engine.js';
import { STEP } from './rock.js';
const CELL = 32, SPAN = 128, PAD = 16, HY = 5; // 段の替わる距離（区画の縁まで）、見える限り、行き来で点滅しない幅
export class Cells {
  // one：世界に数個しか無い大きな部品（家、塀、段）の束。一つずつ描くと種類の数だけ命令が要るので、同じ仕組みで区画ごとに1つの形へ。影は粗い形で落とす
  constructor(W, one = 0) {
    this.W = W; this.one = one; this.D = one ? [14, 52] : [18, 62]; this.FAR = one ? 470 : 210; this.key = one ? 'cells2' : 'cells'; if (one) { this._one(); return; } this.feet = feetOf(); geoJob({ feet: this.feet }); this.soil = [0, 1, 2, 3, 4, 5, 6].map(r => ({ s: matId('_soil' + r), t: matId('_tuft' + r), m: matId('_chip' + r), g: [.12, .7, .55, 0, .08, .15, .7][r], gh: [.7, 1.3, 1, 1, .8, .8, 1.1][r], c: [.35, .15, .4, .55, .4, .2, .3][r], k: [.8, 1.1, 1, 1.1, 1, 1.7, 1][r] })); const T = W.tiles, K = W.idx.kit, sm = this.small = T.kinds.map(k => (K[k]?.r ?? 9) < 2.6); this.list = []; this.ver = 0; this.busy = 0; this.done = [];
    for (const t of T.tiles) { const m = new Map(); for (const b of t.B) { const nm = T.kinds[b.k], ft = this.feet[nm] && !/^(cliff|face|coast|stack|branch|greyrock)/.test(nm); if (sm[b.k]) b.small = 1; else if (!ft) continue; let c = m.get(b.cell); if (!c) { m.set(b.cell, c = { t, x: t.x + (b.cell & 7) * CELL, z: t.z + (b.cell >> 3) * CELL, B: [], y0: 1e9, y1: -1e9, r: 0, S: [], lod: -1, mesh: null, fk: 1, tide: 0 }); this.list.push(c); } if (ft) c.S.push(b); if (b.small) c.B.push(b); else { c.y0 = Math.min(c.y0, b.y0 - 6); c.y1 = Math.max(c.y1, b.y1 + 2); c.r = Math.max(c.r, .6); continue; } c.tide |= b.tide; c.y0 = Math.min(c.y0, b.y0 - b.r); c.y1 = Math.max(c.y1, b.y1 + b.r); c.r = Math.max(c.r, b.sz); } t.cells = [...m.values()]; }
    this._mat();
  }
  _mat() {
    this.mat = kitMat({ cell: 1 }); this.fade = kitMat({ cell: 1, fade: 1 }); this.old = []; this.mid = new THREE.Group(); this.mm = null; this.sp = new THREE.Sphere(); this.near = new Set();
  }
  _one() {
    const T = this.W.tiles, K = this.W.idx.kit, big = T.kinds.map((k, i) => { const r = K[k]?.r ?? 99; return r >= 2.6 && T.count[i] <= 4 && r < 15 && !SHELL.test(k) && this.W.env.lazy?.has(k) && !this.W.env[k]; }), nm = new Set(T.kinds.filter((k, i) => big[i])); setSmall(k => (K[k]?.r ?? 9) < 2.6 || nm.has(k)); this.big = big; this.list = []; this.ver = 0; this.busy = 0; this.done = [];
    for (const t of T.tiles) { const m = new Map(); for (const b of t.B) { if (!big[b.k] || b.sz > 15.4) continue; b.small = b.one = 1; let c = m.get(b.cell); if (!c) { m.set(b.cell, c = { t, x: t.x + (b.cell & 7) * CELL, z: t.z + (b.cell >> 3) * CELL, B: [], y0: 1e9, y1: -1e9, r: 0, S: [], lod: -1, mesh: null, fk: 1, tide: 0 }); this.list.push(c); } c.B.push(b); c.tide |= b.tide; c.y0 = Math.min(c.y0, b.y0 - b.r); c.y1 = Math.max(c.y1, b.y1 + b.r); c.r = Math.max(c.r, b.sz); } t.cells2 = [...m.values()]; }
    this._mat();
  }
  ready(k) { for (const c of this.list) if (c.mesh && c.B.some(b => b.k === k)) c.dirty = 1; this.miss = 1; }
  // どの区画をどの細かさで持つか。0.15秒に一度だけ見直す
  tick(p, t, now) {
    for (let n = 0; this.done.length && (n < 1 || now); n++) this.put(...this.done.shift()); if (!now && this.lt !== undefined && Math.abs(t - this.lt) < .15) return; this.lt = t; const Q = [], T = this.W.tiles.tiles, half = this.W.kOf(this.W.tideTo) > .5 ? 1 : 0;
    const D = this.D, FAR = this.FAR; for (const T0 of T) { if (T0.x > p.x + FAR + 20 || T0.x + 276 < p.x - FAR || T0.z > p.z + FAR + 20 || T0.z + 276 < p.z - FAR) continue; for (const c of T0[this.key]) { const d = Math.hypot(Math.max(c.x - p.x, 0, p.x - c.x - CELL), Math.max(c.z - p.z, 0, p.z - c.z - CELL)); c.d = d; const l = d < D[0] + (c.lod === 0 ? HY : 0) ? 0 : d < D[1] + (c.lod === 1 ? HY : 0) ? 1 : d < Math.min(FAR, c.r * 95 + 20) ? 2 : -1; if (l < 0) { if (c.lod >= 0) this.drop(c); continue; } if (now && this.one && d > 130) continue; this.near.add(c); if (c.job || (l === c.lod && !c.dirty && (!c.tide || c.half === half))) continue; if (c.B.length && !c.B.some(b => this.W.pools[b.k].ok === 2)) continue; Q.push([d + (c.lod < 0 ? 0 : 40), c, l, half]); } }
    for (const c of this.near) if (Math.hypot(c.x + 16 - p.x, c.z + 16 - p.z) > this.FAR + 60) { this.drop(c); this.near.delete(c); }
    Q.sort((a, b) => a[0] - b[0]); for (const [, c, l, h] of Q) { if (this.busy >= (now ? 24 : 3)) break; this.build(c, l, h); } return this.pend = Q.length + this.busy;
  }
  build(c, l, half) {
    const W = this.W, T = W.tiles, kinds = []; let n = 0; c.dirty = 0; const B = c.B.filter(b => W.pools[b.k].ok === 2 && !W.hid(b.tide)); for (const b of B) n += b.end - b.a; const M = new Float32Array(n * 16); let o = 0; const ox = c.x - c.t.x - PAD - 16, oz = c.z - c.t.z - PAD - 16, y0 = c.y0 - 2;
    for (const b of B) for (let i = b.a; i < b.end; i++) { M.set(T.mat.subarray(i * 16, i * 16 + 16), o); M[o + 12] -= ox; M[o + 14] -= oz; o += 16; kinds.push(W.pools[b.k].key); }
    // 接地：区画の地面の高さと、物ごとの土の種類を添える
    let foot, gr; if (l < 2) { foot = []; for (const b of c.S) if (!W.hid(b.tide)) for (let i = b.a; i < b.end; i++) { const m = T.mat.slice(i * 16, i * 16 + 16), x = m[12] + c.t.x, z = m[14] + c.t.z, cd = W.t.code(x, z); if (W.inside(x, z)) continue; const so0 = this.soil[W.region(x, z)], so = W.flora ? { ...so0, g: 0 } : so0; /* 草木の班の草が入ったら、根もとの草の束は出さない */ m[12] -= ox; m[14] -= oz; foot.push({ k: T.kinds[b.k], m, mt: cd === 3 || cd === 10 ? { ...so, k: so.k * .4, g: so.g * .35 } : cd === 4 || cd === 5 || cd === 9 ? { ...so, g: 0 } : so }); } if (foot.length) { const n = 129, h = new Float32Array(n * n), X = c.x - PAD - 16, Z = c.z - PAD - 16; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = W.raw(X + i * .5, Z + j * .5); gr = { n, h }; } }
    c.job = 1; this.busy++; const span = Math.max(SPAN, c.y1 - y0 + 4); geoJob({ kinds, mats: M, lod: l, span, y0, min: l < 1 ? 0 : (l === 1 ? this.D[0] : this.D[1]) / 170, foot, gr, sh: this.one && l < 2 ? 1 : 0 }, [M.buffer]).then(r => { this.busy--; this.done.push([c, l, half, r, span, y0]); });
  }
  put(c, l, half, r, span, y0) {
    c.job = 0; if (r.err) { console.warn('小物の束', r.err); return; } const was = c.mesh; c.lod = l; c.half = half; c.mesh = null;
    if (r.J.length) { const g = new THREE.BufferGeometry(), at = (n, a, s) => { const q = new THREE.BufferAttribute(a, s, true); q.onUpload(dropCopy); g.setAttribute(n, q); }; at('position', r.P, 4); at('nao', r.N, 4); at('cq', r.Q, 4); at('lp', r.L, 4); at('uvs', r.U, 2); const ix = new THREE.BufferAttribute(r.J, 1); ix.onUpload(dropCopy); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(.25, 0, .25), 9); const m = c.mesh = new THREE.Mesh(g, this.mat); m.tris = r.J.length / 3; m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrix.makeScale(span, span, span).setPosition(c.x - PAD - 16, y0, c.z - PAD - 16); m.matrixWorld.copy(m.matrix); m.matrixWorldAutoUpdate = false; m.castShadow = m.receiveShadow = true; m.visible = false; if (r.sh) { g.setDrawRange(0, r.sh); m.tris = r.sh / 3; m.onBeforeShadow = () => g.setDrawRange(r.sh, r.J.length - r.sh); m.onAfterShadow = () => g.setDrawRange(0, r.sh); } else if (r.big < r.J.length) { m.onBeforeShadow = () => g.setDrawRange(0, r.big); m.onAfterShadow = () => g.setDrawRange(0, Infinity); } m.fk = was || this.snap ? (this.snap ? 1 : 0) : 0; m.onBeforeRender = () => { if (m.material === this.fade) { this.fade.fd.value = m.fk; this.fade.uniformsNeedUpdate = true; } }; this.W.scene.add(m); if (l < 2 || this.one) { const q = m.twin = new THREE.Mesh(g, this.W.mid.mat); q.frustumCulled = false; q.matrixAutoUpdate = false; q.matrix.copy(m.matrix); q.matrixWorld.copy(m.matrix); q.matrixWorldAutoUpdate = false; this.mid.add(q); } }
    if (was) { if (this.snap) this.kill(was); else { was.fk = -1e-3; was.c = c; this.old.push(was); } } if (!this.verT || performance.now() - this.verT > 900) { this.verT = performance.now(); this.ver++; } else this.late = 1;
  }
  kill(m) { m.removeFromParent(); m.twin?.removeFromParent(); m.geometry.dispose(); }
  drop(c) { if (c.mesh) { this.kill(c.mesh); c.mesh = null; } c.lod = -1; }
  // 映す区画を選ぶ（描く直前）。新しい形は網点で現れ、古い形は同じ網点の裏で消える
  see(fr, p, dt) {
    if (this.late && performance.now() - this.verT > 900) { this.late = 0; this.verT = performance.now(); this.ver++; } let n = 0, tr = 0; const s = this.sp, one = (m, c) => { s.center.set(c.x + 16, (c.y0 + c.y1) / 2, c.z + 16); s.radius = 23 + (c.y1 - c.y0) / 2 + Math.min(c.r, 16); const v = m.visible = !(this.one && c.t.far?.k >= 1) && (c.d < 27 || fr.intersectsSphere(s)); m.castShadow = c.d < 27; if (v) { n++; tr += m.tris; } };
    for (const c of this.near) { const m = c.mesh; if (!m) continue; if (!this.warm) { this.warm = 1; m.fk = .99 - dt * 3; } if (m.fk < 1) m.fk = Math.min(1, m.fk + dt * 3); m.material = m.fk < 1 ? this.fade : this.mat; one(m, c); }
    this.old = this.old.filter(m => { m.fk -= dt * 3; if (m.fk <= -1) { this.kill(m); return false; } m.material = this.fade; one(m, m.c); return true; }); this.n = n; this.tris = tr;
  }
  // 移動や起動の前に、近くを全部作り終える
  async settle(p) { this.snap = 1; const t0 = performance.now(); while (performance.now() - t0 < 12000) { this.lt = undefined; const q = this.tick(p, 0, 1); if (!q && !this.done.length) break; await new Promise(r => setTimeout(r, 4)); } this.snap = 0; }
}
// 崖に貼った岩の当たり。人の周り 40m の 32m 四方ごとに、見えている形から箱と歩ける面を作る（rock.js）。形が届くまでは待ち、届いたら作る
const RN = CELL / STEP, NEAR = 40, OFF = 78;
export class Rocks {
  constructor(W) { this.W = W; this.m = new Map(); this.busy = 0; this.by = new Map(); this.n = 0; const G = W.tiles; for (const T of G.tiles) for (const b of T.B) if (SHELL.test(G.kinds[b.k])) for (let i = b.a; i < b.end; i++) { if (!(G.fl[i] & 2)) continue; const m = G.mat, o = i * 16, x = T.x + m[o + 12], z = T.z + m[o + 14], r = Math.hypot(m[o], m[o + 1], m[o + 2]) * ((W.idx.kit[G.kinds[b.k]]?.r ?? 8) + 4); for (let v = Math.floor((z - r) / CELL); v <= Math.floor((z + r) / CELL); v++) for (let u = Math.floor((x - r) / CELL); u <= Math.floor((x + r) / CELL); u++) { const k = v * 4096 + u; let L = this.by.get(k); if (!L) this.by.set(k, L = []); L.push(i, T.x, T.z); } } }
  tick(p, all) {
    if (!all && this.lt && Math.hypot(p.x - this.lt.x, p.z - this.lt.z) < 3 && !this.late) return 0; this.lt = { x: p.x, z: p.z }; this.late = 0; let left = 0; const d = (u, v) => Math.hypot(Math.max(u * CELL - p.x, 0, p.x - u * CELL - CELL), Math.max(v * CELL - p.z, 0, p.z - v * CELL - CELL));
    for (const [k, e] of this.m) if (d(e.u, e.v) > OFF) { this.W.grid.drop(e.keys, e); this.n -= e.n; this.m.delete(k); }
    const Q = []; for (let v = Math.floor((p.z - NEAR) / CELL); v <= Math.floor((p.z + NEAR) / CELL); v++) for (let u = Math.floor((p.x - NEAR) / CELL); u <= Math.floor((p.x + NEAR) / CELL); u++) { const k = v * 4096 + u; if (this.by.has(k) && !this.m.has(k) && d(u, v) < NEAR) Q.push([d(u, v), k, u, v]); } Q.sort((a, b) => a[0] - b[0]);
    for (const [, k, u, v] of Q) { left++; if (this.busy >= (all ? 8 : 2)) { this.late = 1; continue; } this.build(k, u, v); } return left + this.busy;
  }
  build(k, u, v) {
    const W = this.W, G = W.tiles, L = this.by.get(k), n = L.length / 3, mats = new Float32Array(n * 16), parts = [], X = u * CELL, Z = v * CELL; for (let q = 0; q < n; q++) { const i = L[q * 3]; parts.push(G.kinds[G.kd[i]]); if (!W.env[parts[q]]) { this.late = 1; return; } mats.set(G.mat.subarray(i * 16, i * 16 + 16), q * 16); mats[q * 16 + 12] += L[q * 3 + 1] - X; mats[q * 16 + 14] += L[q * 3 + 2] - Z; }
    const h = new Float32Array(RN * RN); for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) h[j * RN + i] = W.raw(X + (i + .5) * STEP, Z + (j + .5) * STEP); const e = { u, v, keys: [], n: 0 }; this.m.set(k, e); this.busy++;
    geoJob({ parts, mats, n: RN, h }, [mats.buffer, h.buffer]).then(r => { this.busy--; if (this.m.get(k) !== e) return; if (r.err) { this.m.delete(k); this.late = 1; return; } const b = r.b; for (let i = 0; i < b.length; i += 6) { const x = X + b[i], z = Z + b[i + 1], w = b[i + 2], l = b[i + 3], R = Math.hypot(w, l), g = { x, z, w, l, c: 1, s: 0, own: e }; W.grid.add('c', { ...g, top: b[i + 5] - .05, bot: b[i + 4], R2: (R + 2) ** 2, rock: 1 }, R, e.keys); W.grid.add('p', { ...g, y0: b[i + 5], y1: b[i + 5] }, R, e.keys); } e.n = b.length / 6; this.n += e.n; });
  }
}
