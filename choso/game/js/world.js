// 世界：地形・草・水・置き物・当たり・潮。遊びの側（game.js）から見える窓口
import { THREE, ROCK, dropCopy, geoJob, G, ATMOS, FOG, TEX, triMat, uvMat, kitMat, matTable, loadLayers, layerNeed, baseReady, texFast, LAYERS, layerTouch, layerFar, layerMiss, layerStat, texPump, SUN, ringK } from './engine.js';
import { Terrain, HAT, GAT } from './terrain.js';
import { Grid, Tiles, Field } from './stream.js';
import { Cells } from './props.js';
import { Litter } from './litter.js';
import { Flora } from './flora.js';
import { Life } from './life.js';
export const LOW = -.55, HIGH = 2.75, ARENA_Y = 22;
const V3 = THREE.Vector3, REG = ['shio', 'ashi', 'oto', 'kuro', 'sake', 'shimo'], clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const FALL = { mangrove: 'tree', willow: 'tree', pine_dead: 'tree', basalt: 'rock2', slag: 'rock1', coral_a: 'rock3', coral_b: 'rock3', ice_spire: 'rock2', salt_pillar: 'rock1', cityhouse_a: 'house', cityhouse_b: 'house', cityhouse_c: 'house', citywall: 'wall', citygate: 'gate', butt_tower: 'tower', column_fallen: 'stub', ice_wall: 'cliff' };
const HNAT = /^(mangrove|willow|pine_dead|salt_pillar|basalt|slag|coral_[ab]|ice_spire|grave|bones|(rock|boulder|slab|mossrock|greyrock|tree|log|stump|roots|branch)(_?[0-9a-z])?)$/; // 自然物。遠景の合成形に入らない（tools/bake_hlod.py の NAT と同じ）
//        低い霧の濃さ（地方ごと）
const LOWFOG = [.0032, .0085, .0012, .0022, .0095, .0016, .0030];

// 同じ形をまとめて描く。近く（影つき）・中くらい・遠く（粗い形）・影の地図用の四組
class Pool {
  constructor(W, kind) { this.W = W; this.kind = kind; this.L = [[], [], [], [], [], []]; this.sig = [-1, -1, -1, -1, -1, -1]; this.M = [null, null, null, null, null, null]; this.ok = 0; }
  // 形と質感がそろうまでは描かない（その間、遠くは合成形が受け持つ）。同時に何度呼んでもよい
  start() {
    if (this.ok) return this.p; const W = this.W, env = W.env, lz = env.lazy, k = env[this.kind] || lz?.has(this.kind) ? this.kind : FALL[this.kind]; if (!k) { this.ok = -1; return this.p = Promise.resolve(); } this.ok = 1; this.scans = []; this.key = k;
    return this.p = (async () => { if (!env[k]) await lz.need(k); const base = []; const e = this.e = env[k]; for (const m of e.mats ?? (e.kit ? [e.mat] : [])) { const d = W.idx.materials[m], c = d?.uvtex; if (c && !this.scans.includes(c)) this.scans.push(c); base.push(c ? d.detail : d?.tex ?? m); } await Promise.all([...this.scans, ...base.filter(b => b in LAYERS)].map(layerNeed)); if (this.small) { this.ok = 2; W.cells.ready(this.k); return; } this.mat = W.matOf(e, k); const G = e.lod ?? [e.g, e.g, e.g, e.g]; this.G = [G[0], G[1], G[1], G[2], G[3], G[2]]; await new Promise(ok => W.born.push([this, ok])); })().catch(e => { console.warn('部品を後で読み直す', this.kind, e.message); setTimeout(() => this.ok = 0, 3000); });
  }
  init() { for (let i = 0; i < 6; i++) { const m = this.mesh(i, Math.min(this.W.tiles.count[this.k] ?? 16, i < 2 ? 14 : 120)); m.visible = false; } this.ok = 2; }
  mesh(i, n) {
    let m = this.M[i]; if (m && m.instanceMatrix.count >= n) return m; const cap = Math.max(16, 2 ** Math.ceil(Math.log2(n * 1.3))), g = this.G[i]; if (m) { m.removeFromParent(); m.dispose(); }
    m = this.M[i] = new THREE.InstancedMesh(g, this.mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const dm = a => Array.isArray(a) ? a.find(x => x.userData.depth)?.userData.depth : a.userData.depth; if (i < 2 && dm(this.mat)) m.customDepthMaterial = dm(this.mat); if (i === 5) m.material = Array.isArray(this.mat) ? this.mat.map(x => x.userData.mid ?? this.W.mid.mat) : this.mat.userData.mid ?? this.W.mid.mat; m.frustumCulled = false; m.castShadow = m.receiveShadow = i < 2; if (i < 2 && this.G[3].index !== g.index) { const lo = this.G[3].index, hi = g.index; m.onBeforeShadow = () => { g.index = lo; }; m.onAfterShadow = () => { g.index = hi; }; } m.matrixAutoUpdate = false; this.sig[i] = -1; (i === 5 ? this.W.mid.scene : this.W.scene).add(m); return m;
  }
  flush(i, A) {
    const L = this.L[i], old = this.M[i]; if (!L.length) { if (old) old.visible = false; this.sig[i] = -1; return 0; } let n = 0, h = A.x * 7 + A.z; for (const b of L) { n += b.end - b.a; h = (h * 33 + b.a) % 1e9; } const m = this.mesh(i, n); m.visible = true; m.count = n; if (h === this.sig[i]) return n; this.sig[i] = h;
    const d = m.instanceMatrix.array, src = this.W.tiles.mat; let o = 0; for (const b of L) { d.set(src.subarray(b.a * 16, b.end * 16), o); const dx = b.T.x - A.x, dz = b.T.z - A.z; for (let k = b.a; k < b.end; k++, o += 16) { d[o + 12] += dx; d[o + 14] += dz; } }
    m.matrix.makeTranslation(A.x, 0, A.z); m.matrixWorldNeedsUpdate = true; const at = m.instanceMatrix; at.clearUpdateRanges(); at.addUpdateRange(0, n * 16); at.needsUpdate = true; return n;
  }
}

export class World {
  constructor(R, env) {
    const D = env.world, I = this.idx = D.idx; this.R = R; R.view = (c, dt) => { const p = c.position, q = this.vp ??= new V3(1e9, 0, 0); this._farTick(p, dt, q.distanceTo(p) > 60); this._near16(p); q.copy(p); this.t.select(c, -58); this.occl(p); this.cull(c); this.cells.see(this.t.fr, p, dt); this.flora.see(this.t.fr, c); this.litter.see(this.t.fr); }; this.scene = R.scene; this.env = env; this.origin = { x: I.origin[0], z: I.origin[1] }; this.A = D.A; this.B = D.B; this.path = D.path; this.basins = I.basins; this.rk = null; loadLayers(R.r); this.born = [];
    this.tide = LOW; this.tideTo = LOW; this.rift = null; this.wet = { value: LOW }; this.grid = new Grid(); this.plat = []; this.kmats = {}; this.dyn = []; this.mechV = 1;
    this.mats = { masonry: triMat('masonry', .34, { bump: 1.15 }), rock: triMat('rock', .26, { tint: [.92, .9, .86], bump: 1.2 }), wood: triMat('wood', .55, { grain: 'z', bump: .9 }), treewood: triMat('bark', .8, { bump: 1.2, tint: [1, .96, .92] }), metal: triMat('iron', 1.1, { metal: .75, bump: .5 }) };
    this._ponds(D); this.t = new Terrain(R, D, I.origin); this.H = D.H; this.part = k => env[k] ?? env[FALL[k]];
    this.tiles = new Tiles(D, this.grid); for (const T of this.tiles.tiles) { T.K = [...new Set(T.B.map(b => b.k))]; for (const b of T.B) { b.T = T; b.hl = !HNAT.test(I.kinds[b.k]) && !b.tide; } }
    this.cells = new Cells(this); this._mid(); this.mid.scene.add(this.t.shadowMesh, this.cells.mid); this.pools = I.kinds.map((k, i) => Object.assign(new Pool(this, k), { k: i, small: this.cells.small[i] }));
    this._eco(D); this.far = []; this.sup = []; this.farGo = () => D.far().then(b => b && this._hlod(b)); this._water(); this.flora = new Flora(this); this.litter = new Litter(this); this._mist(); this._places(); this.life = new Life(this);
  }
  kmat(k) { const d = this.idx.materials[k]; return this.kmats[k] ??= d?.uvtex ? uvMat(d) : d ? triMat(d.tex ?? k, d.scale ?? .4, { bump: d.bump, metal: d.metal, tint: d.tint }) : triMat(k, .4); }
  matOf(e, n) { if (!e.kit) return n === 'tree' ? this.mats.treewood : this.mats[e.mat] ?? this.mats.rock; return this.kitM ??= kitMat(); }

  // 近づく前に部品と質感を取り寄せる。1コマに作る形は1つまで
  // ---- 土地の量と塩。W.eco は [水, 塩, 土, 人, 日, 風]（各 1281²、0〜255）が届く約束
  _eco(D) {
    this.graves = new Map(); this.buN = 0; const mk = (a, w) => { const t = new THREE.DataArrayTexture(a, w, w, 2); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.onUpdate = () => { t.onUpdate = null; t.image = { width: w, height: w, depth: 2, data: null }; t.source.dataReady = false; if (w > 1) for (const b of this.graves.values()) this._ring(b); }; t.needsUpdate = true; return t; }; G.uEco.value = mk(new Uint8Array([102, 102, 128, 0, 0, 160, 128, 0]), 1);
    this.eco = Promise.resolve(D.eco).then(e => { if (!e) return null; const n = 1281 * 1281, a = new Uint8Array(e.eco); this.ecoA = [0, 1, 2, 3, 4, 5].map(i => a.subarray(i * n, (i + 1) * n)); G.uEco.value = mk(new Uint8Array(e.ecoT), 1281); this.ecoSee = 1; return this.ecoA; });
  }
  // 葬った所。同じ id で呼び直すと上書き。r 半径(m)、k 抜けた割合 0〜1
  bury(id, x, z, r, k = 1) { const o = this.graves.get(id); if (o && o[0] === x && o[1] === z && Math.abs(o[2] - r) < .02 && Math.abs(o[3] - k) < .004) return; const b = [x, z, r, clamp(k, 0, 1)]; this.graves.set(id, b); this.buN++; this.lbu = undefined; if (this.ecoA) this._ring(b, o?.[2]); }
  saltAt(x, z) { const A = this.ecoA?.[1]; let s = .4; if (A) { const u = clamp((x + 2560) * .25, 0, 1279.99), v = clamp((z + 2560) * .25, 0, 1279.99), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * 1281 + i; s = ((A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + 1281] * (1 - a) + A[k + 1282] * a) * b) / 255; } for (const b of this.graves.values()) { const R = b[2] * 1.13; if (Math.abs(x - b[0]) < R && Math.abs(z - b[1]) < R) s *= ringK(x, z, b); } return s; }
  // 遠くから見る輪は、4m 格子の画像へ描き込む（近い 16 個は、画素ごとに式で解く）
  _ring(b, r0 = 0) {
    const T = G.uEco.value, r = this.R.r, h = T && r.properties.get(T).__webglTexture; if (!h || T.image.width < 2) return; const R = Math.max(b[2], r0) * 1.13 + 4, c = v => clamp(v, 0, 1280), i0 = c(Math.floor((b[0] - R + 2560) / 4)), i1 = c(Math.ceil((b[0] + R + 2560) / 4)), j0 = c(Math.floor((b[1] - R + 2560) / 4)), j1 = c(Math.ceil((b[1] + R + 2560) / 4)), w = i1 - i0 + 1, n = j1 - j0 + 1, a = new Uint8Array(w * n * 4), L = [...this.graves.values()].filter(q => Math.hypot(q[0] - b[0], q[1] - b[1]) < R + q[2] * 1.13 + 6);
    for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < w; i++, o += 4) { const x = (i0 + i) * 4 - 2560, z = (j0 + j) * 4 - 2560, m = (j0 + j) * 1281 + i0 + i; let k = 1; for (const q of L) k *= ringK(x, z, q); a[o] = Math.round((1 - k) * 255); a[o + 1] = this.ecoA[4][m]; a[o + 2] = this.ecoA[5][m]; }
    const gl = r.getContext(), S = r.state; S.activeTexture(gl.TEXTURE0); S.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); S.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); S.pixelStorei(gl.UNPACK_ALIGNMENT, 1); S.bindTexture(gl.TEXTURE_2D_ARRAY, h); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, i0, j0, 1, w, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, a); S.unbindTexture();
  }
  // 近い 16 個を選んで渡す
  _near16(c) { if (this.lbu !== undefined && Math.hypot(c.x - this.lbu[0], c.z - this.lbu[1]) < 6) return; this.lbu = [c.x, c.z]; const L = [...this.graves.values()].map(b => [Math.hypot(b[0] - c.x, b[1] - c.z) - b[2], b]).filter(q => q[0] < 170).sort((a, b) => a[0] - b[0]).slice(0, 16); L.forEach(([, b], i) => G.uBu.value[i].set(...b)); G.uBn.value = L.length; }
  // 部品が使う走査の質感の名前（形が届く前に、部品の表から分かる）
  scanOf(n) { const lz = this.env.lazy, M = lz?.has(n) ? lz.mats(n) : null; return M ? [...new Set(M.map(m => this.idx.materials[m]?.uvtex).filter(Boolean))] : []; }
  _supply(p, R = 560) {
    const t = performance.now(); if (!this._sup || t - this._sup > 300) { this._sup = t; const seen = this._need = new Map(); for (const T of this.tiles.tiles) { const dx = Math.max(T.x - p.x, 0, p.x - T.x - 256), dz = Math.max(T.z - p.z, 0, p.z - T.z - 256), d = Math.hypot(dx, dz); if (d < R) for (const k of T.K) if (!(seen.get(k) < d)) seen.set(k, d); } const L = [...seen].sort((a, b) => a[1] - b[1]), F = new Map(); for (const [k, d] of L) for (const c of this.pools[k].sc ??= this.scanOf(this.pools[k].kind)) if (!(F.get(c) <= d)) F.set(c, d); layerFar(F); for (const [k] of L) { const P = this.pools[k]; if (P.ok) { if (P.ok === 2) P.scans?.forEach(c => layerMiss(c) ? layerNeed(c) : layerTouch(c)); continue; } P.start(); } }
    if (this.born.length) { const [P, ok] = this.born.shift(); P.init(); ok(); }
  }
  // ---- 高さと当たり
  raw(x, z) { return this.t.raw(x, z); }
  // 潮は連続した高さ。k は 0（いちばん引いた）〜1（いちばん満ちた）
  kOf(y) { return clamp((y - LOW) / (HIGH - LOW), 0, 1); }
  // 水域ごとの水位。index.json の basins に levels:[…]（等間隔の表）があればそれに沿い、無ければ low〜high をまっすぐ
  basinY(b, k) { const L = b.levels; if (!L) return b.low + (b.high - b.low) * k; const u = k * (L.length - 1), i = Math.min(L.length - 2, u | 0); return L[i] + (L[i + 1] - L[i]) * (u - i); }
  hid(t) { return t && (t & 4 ? this.kOf(this.tideTo) > .5 : this.kOf(this.tideTo) <= .5); }
  // 足もとの高さ。歩ける面のうち、いまの足より 0.9m 上までで最も高いもの
  ground(x, z, y = 1e9) {
    let g = this.raw(x, z); this._p = null; const at = (p) => { if (this.hid(p.tide) || p.off) return; const X = x - p.x, Z = z - p.z, lx = X * p.c - Z * p.s, lz = X * p.s + Z * p.c; if (lx > p.w || lx < -p.w || lz > p.l || lz < -p.l) return; const h = p.y0 + (p.y1 - p.y0) * (lz / p.l * .5 + .5); if (h < y + .9 && h > g) { g = h; this._p = p; } };
    const c = this.grid.at(x, z); if (c) for (const p of c.p) at(p); for (const p of this.plat) at(p); return g;
  }
  normal(x, z, o) { const e = 1; return o.set(this.raw(x - e, z) - this.raw(x + e, z), 2 * e, this.raw(x, z - e) - this.raw(x, z + e)).normalize(); }
  // 円柱の体を動かす。急な崖は登れない。床への段差は 0.5m まで上がれる
  move(p, dx, dz, r) {
    const y0 = p.y, step = (ax, az) => { const nx = p.x + ax, nz = p.z + az, d = Math.hypot(ax, az); if (Math.abs(nx) > 2545 || Math.abs(nz) > 2545) return false; const g0 = this.ground(p.x, p.z, y0), g = this.ground(nx, nz, y0), up = g - g0; if (up > d * 1.25 + .02 && g > y0 - .3 && !(this._p && g - y0 < .5)) return false; p.x = nx; p.z = nz; return true; };
    if (!step(dx, dz)) { step(dx, 0); step(0, dz); }
    for (let k = 0; k < 2; k++) { const L = k ? { c: this.dyn } : this.grid.at(p.x, p.z); if (L) for (const c of L.c) {
      if (c.off || p.y > c.top || p.y + 1.7 < c.bot || this.hid(c.tide)) continue; const X = p.x - c.x, Z = p.z - c.z;
      if (c.r) { const d = Math.hypot(X, Z), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + X / d * m; p.z = c.z + Z / d * m; } continue; }
      if (X * X + Z * Z > c.R2) continue; let lx = X * c.c - Z * c.s, lz = X * c.s + Z * c.c; const qx = clamp(lx, -c.w, c.w), qz = clamp(lz, -c.l, c.l), ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez); if (d >= r) continue;
      if (d < 1e-4) { if (c.w - Math.abs(lx) < c.l - Math.abs(lz)) lx = Math.sign(lx) * (c.w + r); else lz = Math.sign(lz) * (c.l + r); } else { lx = qx + ex / d * r; lz = qz + ez / d * r; } p.x = c.x + lx * c.c + lz * c.s; p.z = c.z - lx * c.s + lz * c.c; } }
  }
  // カメラと視線の遮り。0..1 で届く割合
  ray(a, b, rad = .25) {
    if (this.blind?.(a, b)) return 0;
    const n = Math.ceil(a.distanceTo(b) / .25), dx = (b.x - a.x) / n, dy = (b.y - a.y) / n, dz = (b.z - a.z) / n; let py = a.y; const hit = (c, x, y, z) => { if (c.off || c.thin || y > c.top || y < c.bot || this.hid(c.tide)) return false; const X = x - c.x, Z = z - c.z; return c.r ? X * X + Z * Z < (c.r + rad) ** 2 : Math.abs(X * c.c - Z * c.s) < c.w + rad && Math.abs(X * c.s + Z * c.c) < c.l + rad; };
    for (let i = 1; i <= n; i++) { const x = a.x + dx * i, y = a.y + dy * i, z = a.z + dz * i; if (y < this.raw(x, z) + rad) return (i - 1) / n; const L = this.grid.at(x, z); if (L) { for (const c of L.c) if (hit(c, x, y, z)) return (i - 1) / n; for (const p of L.p) { const X = x - p.x, Z = z - p.z, lx = X * p.c - Z * p.s, lz = X * p.s + Z * p.c; if (Math.abs(lx) > p.w || Math.abs(lz) > p.l) continue; const h = p.y0 + (p.y1 - p.y0) * (lz / p.l * .5 + .5); if ((y - h - rad) * (py - h - rad) < 0 || Math.abs(y - h) < rad) return (i - 1) / n; } } for (const c of this.dyn) if (hit(c, x, y, z)) return (i - 1) / n; py = y; } return 1;
  }
  // ---- 地方と水
  ri(x, z) { return (clamp(Math.round((z + 2560) / 8), 0, 640) * 641 + clamp(Math.round((x + 2560) / 8), 0, 640)) * 4; }
  region(x, z) { if (Math.hypot(x - this.origin.x, z - this.origin.z - 20) < 262) return 6; const i = this.ri(x, z), a = this.A, b = this.B, w = [a[i], a[i + 1], a[i + 2], a[i + 3], b[i], b[i + 1]]; let k = 0; for (let n = 1; n < 6; n++) if (w[n] > w[k]) k = n; return k; }
  inRift(x, z) { return this.B[this.ri(x, z) + 2] > 127; }
  // 堤の内側・棚田・堀・用水桶など、海とつながらない水面。y の無い池は乾いた土地
  poolAt(x, z) { for (const p of this.ponds) { if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue; let c = false; const P = p.poly; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; if (c) return p; } return null; }
  pondY(p) { return p.y === undefined ? -99 : Array.isArray(p.y) ? p.y[0] + (p.y[1] - p.y[0]) * this.kOf(this.tide) : p.y; }
  _ponds(D) {
    this.ponds = (this.idx.pools ?? []).map(p => ({ ...p, x0: Math.min(...p.poly.map(q => q[0])), x1: Math.max(...p.poly.map(q => q[0])), z0: Math.min(...p.poly.map(q => q[1])), z1: Math.max(...p.poly.map(q => q[1])) })); const M = 1281, S = D.S, half = THREE.DataUtils.toHalfFloat, F = this.pondF = new Uint8Array(M * M).fill(255); // F：池の縁までの距離（内が 128 未満、1目 1/8m）
    for (const p of this.ponds) { const P = p.poly, g = v => clamp(Math.round((v + 2560) / 4), 0, 1280), a = half(p.y === undefined ? .5 : Math.max(.8, (Array.isArray(p.y) ? p.y[1] : p.y) + 20)); for (let j = g(p.z0 - 16); j <= g(p.z1 + 16); j++) for (let i = g(p.x0 - 16); i <= g(p.x1 + 16); i++) { const x = i * 4 - 2560, z = j * 4 - 2560; let d = 1e9, c = false; for (let u = 0, v = P.length - 1; u < P.length; v = u++) { const [ax, az] = P[u], [bx, bz] = P[v], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); if (az > z !== bz > z && x < dx * (z - az) / dz + ax) c = !c; } const k = j * M + i; if (c) S[k * 4 + 3] = a; F[k] = Math.min(F[k], clamp(128 + (c ? -d : d) * 8, 0, 255)); } }
  }
  waterLevel(x, z) { const pd = this.ponds.length ? this.poolAt(x, z) : null; let y = pd ? this.pondY(pd) : this.inRift(x, z) ? this.riftY : this.tide; let air; for (const M of this.rooms) { if (M.off) continue; const X = x - M.x, Z = z - M.z; if (!(M.r ? X * X + Z * Z < M.r * M.r : Math.abs(X * M.c - Z * M.s) < M.w && Math.abs(X * M.s + Z * M.c) < M.l)) continue; if (M.air) air = M.y; else if (M.y > y) y = M.y; } return air ?? y; }
  get riftY() { return this.basinY(this.basins[1], this.rift ?? this.kOf(this.tide)); }
  surface(x, z) { const r = this.region(x, z), i = clamp(Math.round((x + 2560) / 2), 0, 2560), j = clamp(Math.round((z + 2560) / 2), 0, 2560); return { path: this.path[j * 2561 + i] / 255, region: r === 6 ? 'shima' : REG[r] }; }
  areaName({ x, z }) { const A = this._an; if (A && Math.abs(A.x - x) + Math.abs(A.z - z) < 1) return A.n; const n = this._area(x, z); this._an = { x, z, n }; return n; }
  _area(x, z) { let b = null, bd = 1; for (const s of this.sites) { const d = Math.hypot(x - s.x, z - s.z) / (s.r ?? 40); if (s.name && d < bd) { bd = d; b = s; } } if (b) return b.name; const r = this.region(x, z); return r === 6 ? '漂着の島' : this.idx.regions.find(q => q.id === REG[r])?.name; }

  // ---- 静止物の影（±118m）。離れたときだけ描き直す
  _mid() {
    const n = 2048, rt = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false }), d = rt.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const s = new THREE.Scene(); s.matrixWorldAutoUpdate = true; const mm = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, fog: false }); const rt2 = rt.clone(); rt2.depthTexture = d.clone(); rt2.depthTexture.compareFunction = THREE.LessEqualCompare; this.mid = { mat: mm, rt, back: rt2, phase: -1, scene: s, cam: new THREE.OrthographicCamera(-150, 150, 95, -95, 1, 900), R: 118, x: 1e9, z: 1e9, age: 0 };
  }
  // 裏の一枚へ4コマに分けて描き、揃ったら入れ替える
  _midDraw(p) {
    const M = this.mid, c = M.cam, Rm = M.R, S = 4; if (M.phase < 0) {
      if (Math.hypot(p.x - M.x, p.z - M.z) < 20 && this.tideTo === M.tide && Math.abs(p.y - M.y) < 25 && M.sum === this.okN + this.cells.ver) return; M.x = p.x; M.z = p.z; M.y = p.y; M.tide = this.tideTo; for (const P of this.pools) P.L[5].length = 0;
      for (const T of this.tiles.tiles) { if (T.x > p.x + Rm + 120 || T.x + 256 < p.x - Rm - 120 || T.z > p.z + Rm + 120 || T.z + 256 < p.z - Rm - 120) continue; for (const b of T.B) { const P = this.pools[b.k]; if (b.small || P.ok !== 2 || b.sz < .9 || this.hid(b.tide)) continue; if (Math.max(Math.abs(b.x - p.x), Math.abs(b.z - p.z)) - b.R < Rm + 20 || (b.sz > 9 && Math.hypot(b.x - p.x, b.z - p.z) < Rm + 120)) P.L[5].push(b); } }
      M.A = this.anchor(p); c.position.set(p.x, p.y, p.z).addScaledVector(SUN, 420); c.lookAt(p.x, p.y, p.z); const q = Rm * 1.42; c.left = -q; c.right = q; c.top = Rm * .75 + 22; c.bottom = -Rm * .75 - 22; c.updateProjectionMatrix(); c.updateMatrixWorld(); M.phase = 0; M.list = this.pools.filter(P => P.L[5].length); M.sum = this.okN + this.cells.ver; for (const P of this.pools) if (P.M[5]) P.M[5].visible = false; }
    const r = this.R.r, old = r.getRenderTarget(), ac = r.autoClear; r.setRenderTarget(M.back); r.autoClear = false;
    do { const from = M.phase * M.list.length / S | 0, to = (M.phase + 1) * M.list.length / S | 0; for (let i = 0; i < M.list.length; i++) if (i >= from && i < to) M.list[i].flush(5, M.A); else if (M.list[i].M[5]) M.list[i].M[5].visible = false; if (!M.phase) r.clear(); this.cells.mid.visible = this.t.shadowMesh.visible = !M.phase; if (!M.phase) this.t.casters(M.x, M.z, Rm + 30); r.render(M.scene, c); M.phase++; } while (M.now && M.phase < S); r.autoClear = ac; r.setRenderTarget(old); if (M.phase < S) return;
    M.phase = -1; M.now = 0; [M.rt, M.back] = [M.back, M.rt]; G.uMid.value = M.rt.depthTexture; G.uMidM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .4994, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); G.uMidC.value.set(M.x, M.y, M.z, Rm);
  }
  // 遠くの建物はタイルごとに1つの合成形。光は焼いてあるので、霧だけを足す
  _hlod(b) {
    const o = new Uint32Array(b, 0, 1200), mk = f => new THREE.ShaderMaterial({ fog: false, side: THREE.DoubleSide, uniforms: { fogDensity: { value: this.scene.fog.density }, uLow: G.uLow, uAir: G.uAir, k: { value: 1 } }, vertexShader: `attribute vec3 p; attribute vec4 c; varying vec3 w,vc; void main(){ vec3 q=vec3(p.x*512.,p.y*640.-64.,p.z*512.); w=(modelMatrix*vec4(q,1.)).xyz; vc=c.rgb*c.rgb*3.; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }`, fragmentShader: `varying vec3 w,vc; uniform float fogDensity,k; uniform vec4 uLow,uAir; ${ATMOS} ${FOG} void main(){ ${f ? 'if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>k) discard;' : ''} gl_FragColor=vec4(applyFog(vc*(.42+.58*cloudSun(w)),w),1.); }` }), solid = mk(0);
    for (const T of this.tiles.tiles) { const [a, v, n] = o.subarray(T.t * 3, T.t * 3 + 3); if (!n) continue; const g = new THREE.BufferGeometry(), A = new Uint16Array(b, 4800 + a, v * 6), A8 = new Uint8Array(b, 4800 + a, v * 12), pa = new Uint16Array(v * 4), ca = new Uint8Array(v * 4); for (let i = 0; i < v; i++) { pa[i * 4] = A[i * 6]; pa[i * 4 + 1] = A[i * 6 + 1]; pa[i * 4 + 2] = A[i * 6 + 2]; ca[i * 4] = A8[i * 12 + 8]; ca[i * 4 + 1] = A8[i * 12 + 9]; ca[i * 4 + 2] = A8[i * 12 + 10]; ca[i * 4 + 3] = 255; } const ib = new THREE.BufferAttribute(pa, 4, true), cb = new THREE.BufferAttribute(ca, 4, true); g.setAttribute('p', ib); g.setAttribute('c', cb); { const q = new Uint32Array(b, 4800 + a + v * 12, n); g.setIndex(new THREE.BufferAttribute(v < 65536 ? new Uint16Array(q) : q.slice(), 1)); } let lo = 1e9, hi = -1e9; for (let i = 0; i < v; i++) { const y = pa[i * 4 + 1] / 65535 * 640 - 64; if (y < lo) lo = y; if (y > hi) hi = y; } T.hy = hi; g.boundingSphere = new THREE.Sphere(new V3(256, (lo + hi) / 2, 256), Math.hypot(190, (hi - lo) / 2) + 40);
      const m = new THREE.Mesh(g, solid); m.position.set(T.x - 128, 0, T.z - 128); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.visible = false; this.scene.add(m); for (const q of [ib, cb, g.index]) q.onUpload(dropCopy); const F = T.far = { m, solid, k: 0, on: false }; m.onBeforeRender = () => { if (m.material === this.fade) { this.fade.uniforms.k.value = F.k; this.fade.uniformsNeedUpdate = true; } }; this.far.push(T); const s = (T.t / 80 | 0) * 5 + (T.t % 20 >> 2); (this.sup[s] ??= { x: (T.t % 20 >> 2) * 1024 - 2560, z: (T.t / 80 | 0) * 1024 - 2560, T: [], q: [] }).T.push(T); this.sup[s].q.push({ p: pa.slice(), c: ca.slice(), i: g.index.array.slice(), x: T.x - 128, z: T.z - 128 }); } this.fade = mk(1);
    // 1.2km より遠くは、16区画をさらに1つへまとめる（誤差2m まで粗く）
    (async () => { for (const s of this.sup) { if (!s) continue; const r = await geoJob({ url: 'hl', hl: s.q, x: s.x - 128, z: s.z - 128 }, s.q.flatMap(q => [q.p.buffer, q.c.buffer, q.i.buffer])); s.q = null; if (r.err) console.warn('遠景のまとめ', r.err); if (r.err || !r.I.length) continue; const g = new THREE.BufferGeometry(), A = [new THREE.BufferAttribute(r.P, 4, true), new THREE.BufferAttribute(r.C, 4, true), new THREE.BufferAttribute(r.I, 1)]; for (const a of A) a.onUpload(dropCopy); g.setAttribute('p', A[0]); g.setAttribute('c', A[1]); g.setIndex(A[2]); g.boundingSphere = new THREE.Sphere(new V3(256, 60, 256), 420); const m = s.m = new THREE.Mesh(g, solid); m.position.set(s.x - 128, 0, s.z - 128); m.scale.set(2.5, 1, 2.5); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.visible = false; this.scene.add(m); } })();
  }
  // 目から区画の上の縁へ線を引き、全部が地形に遮られた区画（120m より先）は描かない。1コマに12区画ずつ見直す
  occl(c) {
    const T = this.tiles.tiles, n = this.vp2 && this.vp2.distanceTo(c) < 40 ? 12 : 400; (this.vp2 ??= new V3()).copy(c); for (let k = 0; k < n; k++) { const t = T[this.oi = ((this.oi ?? -1) + 1) % 400], dx = Math.max(t.x - c.x, 0, c.x - t.x - 256), dz = Math.max(t.z - c.z, 0, c.z - t.z - 256); if (Math.hypot(dx, dz) < 120 || !t.B.length) { t.occ = false; continue; } let see = false; const top = Math.max(t.y1, t.hy ?? -99) + 2;
      for (let j = 0; j < 3 && !see; j++) for (let i = 0; i < 3 && !see; i++) { const x = t.x + i * 128, z = t.z + j * 128, d = Math.hypot(x - c.x, z - c.z), m = Math.min(90, Math.ceil(d / 16)); let hit = false; for (let s = 1; s < m; s++) { const u = s / m; if (this.raw(c.x + (x - c.x) * u, c.z + (z - c.z) * u) > c.y + (top - c.y) * u + 1.5) { hit = true; break; } } see = !hit; } t.occ = !see; }
    for (const s of this.sup) if (s) s.occ = s.T.every(t => t.occ);
  }
  _farTick(c, dt, first) {
    if (this.okF !== this.okN) { this.okF = this.okN; for (const T of this.far) T.rdy = T.B.every(b => !b.hl || b.small || this.pools[b.k].ok === 2 || this.pools[b.k].ok < 0); }
    for (const s of this.sup) if (s?.m) { const D = Math.hypot(Math.max(s.x - c.x, 0, c.x - s.x - 1024), Math.max(s.z - c.z, 0, c.z - s.z - 1024)), v = D > (s.on ? 720 : 800); s.on = v; s.m.visible = v && !s.occ; for (const T of s.T) T.hid = v; }
    for (const T of this.far) { const F = T.far, dx = Math.max(T.x - c.x, 0, c.x - T.x - 256), dz = Math.max(T.z - c.z, 0, c.z - T.z - 256), D = Math.hypot(dx, dz), want = D > (F.on ? 400 : 440) || !T.rdy && D > 100; if (first) { F.on = want; F.k = want ? 1 : 0; } else if (want !== F.on) F.on = want; F.k = clamp(F.k + (F.on ? dt : -dt) * 2.2, 0, 1); F.m.visible = F.k > 0 && !T.hid && !T.occ; F.m.material = F.k > 0 && F.k < 1 ? this.fade : F.solid; }
  }
  anchor(p) { return { x: Math.floor((p.x + 2560) / 256) * 256 - 2560, z: Math.floor((p.z + 2560) / 256) * 256 - 2560 }; }

  // ---- 海と、大裂け目の別の海面
  _water() {
    const U = this.wu = { ...this.t.hU, pF: { value: (() => { const x = new THREE.DataTexture(this.pondF, 1281, 1281, THREE.RedFormat); x.minFilter = x.magFilter = THREE.LinearFilter; x.unpackAlignment = 1; x.needsUpdate = true; return x; })() }, rR: this.t.rR, t: this.R.time, arena: { value: 0 }, basin: { value: 0 }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uLow: G.uLow, uAir: G.uAir }; U.fogDensity.value = this.scene.fog.density;
    const mk = (u) => { const m = new THREE.ShaderMaterial({ transparent: true, fog: true, side: 2, depthWrite: false, uniforms: { ...U, ...u }, vertexShader: `varying vec3 w; varying vec3 vFogW; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; vFogW=w; gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.)); }`,
      fragmentShader: `varying vec3 w; varying vec3 vFogW; ${HAT} uniform sampler2D pF; uniform highp sampler2DArray rR; uniform float t,arena,basin; uniform vec3 fogColor; uniform float fogDensity; uniform vec4 uLow,uAir; ${ATMOS} ${FOG}
      float wv(vec2 p){ return vn(p+vec2(t*.5,t*.2))*.5+vn(p*2.3-vec2(t*.6,-t*.3))*.27+vn(p*5.1+vec2(-t*.7,t*.9))*.14+vn(p*11.+t)*.06; }
      void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; bool inn=max(abs(w.x),abs(w.z))<2558.; float gh=inn?hAt(w.xz):-24.; float dep=w.y-gh; if(arena<.5){ float ba=inn?texture(rR,vec3(((w.xz+2560.)*.125+.5)/641.,1.)).b:0.; if((ba>.5)!=(basin>.5)) discard; if(inn&&texture2D(pF,((w.xz+2560.)*.25+.5)/1281.).r<.502) discard; if(dep<0.) discard; }
        vec3 n=vec3(0.,1.,0.); if(D<900.){ float e=.06+D*.004; vec2 p=w.xz*.55; float a=wv(p),b=wv(p+vec2(e,0.)),c=wv(p+vec2(0.,e)); float am=mix(.55,.20,max(arena,basin*.6))*smoothstep(.0,.5,dep+.05)/(1.+D*.012); n=normalize(vec3((a-b)/e*am,1.,(a-c)/e*am)); }
        float fr=.02+.98*pow(1.-max(dot(n,V),0.),5.); vec3 r=reflect(-V,n); r.y=abs(r.y); vec3 sk=atmos(r); vec2 q=r.xz/(r.y+.13); sk*=.72+.5*vn(q*1.6+t*.006);
        vec3 deep=mix(vec3(.034,.052,.050),vec3(.012,.030,.040),smoothstep(0.,3.,dep)); deep=mix(deep,vec3(.012,.060,.058),basin); vec3 col=mix(deep,sk,fr); float gl=max(dot(r,SUN),0.); col+=vec3(9.,5.8,3.3)*pow(gl,420.)*1.2+vec3(1.4,.9,.5)*pow(gl,40.)*.35;
        float al=clamp(smoothstep(0.,1.1,dep)*.9+fr,0.,1.); float fo=0.; if(D<260.&&dep<1.4){ // 泡は水深でなく、岸までの横の距離で決める（平らな段が浅く沈んでも、面いっぱいの粒にならない）
          float g1=inn?hAt(w.xz+vec2(.7,0.))-hAt(w.xz-vec2(.7,0.)):0., g2=inn?hAt(w.xz+vec2(0.,.7))-hAt(w.xz-vec2(0.,.7)):0., sd=dep/max(length(vec2(g1,g2))/1.4,.012), pw=length(fwidth(w.xz)), kd=1.-smoothstep(.06,.22,pw), n0=vn(w.xz*.55+t*.05);
          float lace=mix(.62,smoothstep(.30,.62,vn(w.xz*3.1+t*.25)*.6+vn(w.xz*8.-t*.3)*.4),kd), ph=sd*.62+t*.16+n0*1.3, ln=smoothstep(.34,.5,abs(fract(ph)-.5))*(1.-smoothstep(.6,2.8,sd));
          fo=max((1.-smoothstep(.12+pw*.4,.42+.5*n0+pw*.8,sd)),ln*.7)*lace*smoothstep(1.4,.5,dep)*(1.-arena*.7)*smoothstep(260.,160.,D); } col=mix(col,vec3(.5,.5,.47),fo*.75); al=max(al*smoothstep(0.,.10,dep),fo*.8);
        gl_FragColor=vec4(applyFog(col,w),al); }` }); return m; };
    const g = new THREE.PlaneGeometry(18000, 18000, 6, 6).rotateX(-Math.PI / 2), o = (m, y) => { const q = new THREE.Mesh(g, m); q.renderOrder = 6; q.frustumCulled = false; q.position.y = y; this.scene.add(q); return q; };
    this.water = o(mk({ basin: { value: 0 } }), LOW); this.riftWater = o(mk({ basin: { value: 1 } }), -60);
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mk({ arena: { value: 1 } })); this.pool.renderOrder = 6; this.pool.visible = false; this.scene.add(this.pool); this.poolTo = -99; this.pool.position.y = -99;
    // 別の水面：動かない物は1つにまとめ、潮で上下する物だけ1枚ずつ
    { const m = mk({ arena: { value: 1 } }), P = [], I = [], tri = p => { const s = THREE.ShapeUtils.triangulateShape(p.poly.map(([x, z]) => new THREE.Vector2(x, z)), []); return s; }, up = (t, P, o, I) => t.forEach(([a, b, c]) => I.push(o + a, o + b, o + c)); this.pondM = []; for (const p of this.ponds) { if (p.y === undefined) continue; const T = tri(p); if (Array.isArray(p.y)) { const g = new THREE.BufferGeometry(), J = []; g.setAttribute('position', new THREE.Float32BufferAttribute(p.poly.flatMap(([x, z]) => [x, 0, z]), 3)); up(T, 0, 0, J); g.setIndex(J); const q = new THREE.Mesh(g, m); q.renderOrder = 6; this.scene.add(q); this.pondM.push([q, p]); } else { const o = P.length / 3; for (const [x, z] of p.poly) P.push(x, p.y, z); up(T, 0, o, I); } }
      if (I.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const q = new THREE.Mesh(g, m); q.renderOrder = 6; q.frustumCulled = false; this.scene.add(q); } }
    // 世界の外の島影
    const n = 260, P = [], Ix = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = 6400, s = k => Math.sin(a * k + k * 1.7), y = 150 * Math.max(0, s(3) * .6 + s(5) * .5 + s(11) * .22) + 26 * Math.abs(s(23)) + 12 * s(47) + 7 * s(91) - 10; P.push(Math.sin(a) * r, -20, Math.cos(a) * r, Math.sin(a) * r, y, Math.cos(a) * r); if (i < n) Ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.setIndex(Ix); const far = new THREE.Mesh(fg, new THREE.ShaderMaterial({ side: 2, fog: false, vertexShader: `varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, fragmentShader: `varying vec3 w; ${ATMOS} void main(){ vec3 d=normalize(w-cameraPosition); vec3 a=atmos(vec3(d.x,max(d.y,.015),d.z)); gl_FragColor=vec4(mix(a*.93,vec3(.05,.07,.09),.16*smoothstep(-10.,90.,w.y)),1.); }` })); far.frustumCulled = false; this.scene.add(far);
  }
  setPool(a) { this.pool.position.set(a.x, (a.y ?? this.raw(a.x, a.z)) - .5, a.z); this.pool.scale.set(a.w * 1.12 + 2, 1, a.l * 1.08 + 2); this.poolY = a.y ?? this.raw(a.x, a.z); }

  _mist() {
    const n = 46, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.setIndex(b.index); g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = (Math.sin(i * 91.7) * 43758.5) % 1 * .5 + .5; g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const u = this.mu = { t: this.R.time, pc: { value: new V3() }, ...this.t.hU, wy: { value: LOW }, am: { value: 1 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: u, vertexShader: `attribute vec4 seed; uniform vec3 pc; uniform float t,wy,am; ${HAT} varying vec2 v; varying float a,sd; varying vec3 w; void main(){ vec2 c=(seed.xy-.5)*130.+vec2(t*.9,t*.35); c=mod(c-pc.xz+65.,130.)-65.+pc.xz; float h=max(hAt(c),wy); vec3 o=vec3(c.x,h+.9+seed.w*1.5,c.y); vec3 vv=o-cameraPosition; float d=length(vv); vec3 r=normalize(cross(vv,vec3(0,1,0))); w=o+r*position.x*(16.+seed.z*16.)+vec3(0,1,0)*position.y*(3.5+seed.w*3.); v=uv; sd=seed.z*17.; a=am*smoothstep(5.,20.,d)*smoothstep(66.,40.,d)*(1.-smoothstep(9.,20.,h-wy)*.75); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `varying vec2 v; varying float a,sd; varying vec3 w; uniform float t; ${ATMOS} void main(){ vec2 q=(v-.5)*2.; float e=max(0.,1.-dot(q,q)); float f=vn(v*vec2(3.,2.)+sd+vec2(t*.05,0.))*.6+vn(v*vec2(7.,4.)-sd+vec2(t*.09,0.))*.4; vec3 d=normalize(w-cameraPosition); gl_FragColor=vec4(atmos(vec3(d.x,max(d.y,.03),d.z))*1.02,e*e*smoothstep(.2,.8,f)*.42*a); }` }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 8; this.scene.add(o);
  }

  // ---- 拠点・鐘・門・灯・潮で動く物
  _places() {
    const I = this.idx, env = this.env; this.sites = I.sites; this.bells = I.bells; this.gates = I.gates;
    for (const b of this.bells) { const g = b.g = new THREE.Group(), o = b.o = new THREE.Mesh(env.bell.g, this.mats.metal); g.position.set(b.x, b.y + 2.92, b.z); g.rotation.y = b.a; o.position.y = -2.72; o.castShadow = o.receiveShadow = true; g.add(o); this.scene.add(g); b.sw = 0; }
    // 戸。leaf:部品名（蝶番が原点、+x へ延びる実寸の戸）と hinge:-1/1 で片開き。bar:部品名 は、開くと消える打ちつけの板など。書かなければ、幅に合わせた両開き
    const leafOne = g => { const G0 = g.o = new THREE.Group(), w = g.w ?? 1, sd = g.hinge ?? -1; G0.position.set(g.x, g.y, g.z); G0.rotation.y = g.a; const H = new THREE.Group(); H.position.x = sd * w / 2; H.side = -sd * (g.swing ?? 1); H.base = sd > 0 ? Math.PI : 0; H.rotation.y = H.base; G0.add(H); g.L = [H];
      g.build = () => { g.built = 1; const lz = env.lazy, put = async (k, to) => { if (!env[k]) { if (!lz?.has(k)) throw Error('戸の部品が無い ' + k); await lz.need(k); } const e = env[k]; await Promise.all((e.mats ?? [e.mat]).map(q => I.materials[q]?.uvtex).filter(Boolean).map(layerNeed)); const m = new THREE.Mesh(e.g, this.matOf(e, k)); m.castShadow = m.receiveShadow = true; to.add(m); return m; }; put(g.leaf, H).catch(e => console.error(e.message)); if (g.bar) put(g.bar, G0).then(m => { g.barM = m; m.visible = !g.done; }, e => console.error(e.message)); };
      this.scene.add(G0); g.k = g.done ? 1 : 0; const t = g.t ?? .16; g.col = { x: g.x, z: g.z, w: w / 2, l: t, c: Math.cos(g.a), s: Math.sin(g.a), R2: (w / 2 + 2) ** 2, top: g.y + (g.h ?? 2.1), bot: g.y - 1, off: !!g.done }; this.dyn.push(g.col); };
    for (const g of this.gates) { if (g.leaf) { leafOne(g); continue; } const w = g.w ?? 3, G0 = g.o = new THREE.Group(); G0.position.set(g.x, g.y, g.z); G0.rotation.y = g.a; g.L = [-1, 1].map(sd => { const h = new THREE.Group(); h.position.x = sd * w / 2; h.side = sd; h.base = 0; G0.add(h); return h; }); g.build = () => { g.built = 1; const lz = env.lazy; (env.door_leaf ? Promise.resolve() : lz?.has('door_leaf') ? lz.need('door_leaf') : Promise.reject()).then(async () => { const e = env.door_leaf, sc = (e.mats ?? [e.mat]).map(k => I.materials[k]?.uvtex).filter(Boolean); await Promise.all(sc.map(layerNeed)); for (const h of g.L) { const m = new THREE.Mesh(e.g, this.matOf(e, 'door_leaf')); m.scale.set(w / 3, 1, 1); m.castShadow = m.receiveShadow = true; if (h.side > 0) h.base = Math.PI; h.add(m); } }).catch(() => { for (const h of g.L) { const m = new THREE.Mesh(boxGeo(w / 2, 4.2, .22), this.mats.wood); m.position.set(-h.side * w / 4, 2.1, 0); m.castShadow = m.receiveShadow = true; h.add(m); } }); }; this.scene.add(G0); g.k = 0; g.col = { x: g.x, z: g.z, w: w / 2, l: .25, c: Math.cos(g.a), s: Math.sin(g.a), R2: (w / 2 + 2) ** 2, top: g.y + 4.3, bot: g.y - 3 }; this.dyn.push(g.col); }
    // 主の間への霧
    for (const s of this.sites) { const f = s.arena?.fog; if (!f || this.fogGate) continue; const ay = s.arena.y ?? s.y, x = s.x + (f.x ?? 0), z = s.z + (f.z ?? 0); this.fogGate = new THREE.Mesh(new THREE.PlaneGeometry((f.w ?? 3.2) * 1.9, 7), new THREE.ShaderMaterial({ transparent: true, side: 2, depthWrite: false, fog: false, uniforms: { t: this.R.time, k: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float t,k; ${ATMOS} void main(){ vec2 p=v*vec2(3.,2.); float f=vn(p*2.+vec2(t*.2,-t*.5))*.5+vn(p*5.-vec2(t*.3,t*.8))*.3+vn(p*11.+t*.4)*.2; float e=smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x)*smoothstep(1.,.7,v.y); gl_FragColor=vec4(vec3(.52,.56,.57)*(.5+f),clamp(f*1.5+.1,0.,.93)*e*k); }` })); this.fogGate.position.set(x, ay + 3.3, z); this.fogGate.renderOrder = 7; this.scene.add(this.fogGate); this.gateCol = { x, z, w: f.w ?? 3.4, l: .4, c: 1, s: 0, R2: 40, top: ay + 18, bot: ay - 22, thin: 1 }; this.dyn.push(this.gateCol); }
    // 灯：遠くは光の点、近い4つだけが周りを照らす
    const L = this.lamps = I.lights.map(l => ({ p: new V3(l[0], l[1], l[2]), c: new V3(l[3], l[4], l[5]), r: l[6] })); if (L.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap(l => l.p.toArray()), 3)); g.setAttribute('c', new THREE.Float32BufferAttribute(L.flatMap(l => l.c.toArray()), 3)); g.setAttribute('r', new THREE.Float32BufferAttribute(L.map(l => l.r), 1)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: this.R.time, H: this.lampH = { value: 800 } }, vertexShader: 'attribute vec3 c; attribute float r; uniform float t,H; varying vec3 vc; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; float d=max(.5,-q.z), s=.35+.03*r; gl_PointSize=clamp(s*H/d,2.5,H*.4); vc=c*(1.6+.35*sin(t*9.+position.x*7.)+.2*sin(t*23.+position.z))*min(1.,s*H/d/2.5)*exp(-d*.0009); }', fragmentShader: 'varying vec3 vc; void main(){ vec2 q=gl_PointCoord*2.-1.; float a=max(0.,1.-length(q)); gl_FragColor=vec4(vc*(a*a*a*2.2),1.); }' })); m.frustumCulled = false; m.renderOrder = 9; this.scene.add(m); }
    // 潮で浮く船（甲板は歩ける）
    this.mech = []; this.rooms = []; for (const s of this.sites) for (const d of s.mech ?? []) this._mech(s, d);
  }
  // 潮で動く物。floatship 浮く船／lift 上下する籠／sluice 水門／floodroom 水の満ちる部屋。y はすべて拠点中心の地面から
  _mech(s, d) {
    if (d.type !== 'floatship' && !(d.y_low !== undefined && d.w > 0 && d.l > 0 && /^(lift|sluice|floodroom)$/.test(d.type))) return; // 残りは mech.js
    if (d.type !== 'floatship') {
      const x = s.x + (d.x ?? 0), z = s.z + (d.z ?? 0), a = d.a ?? 0, c = Math.cos(a), sn = Math.sin(a), M = { d, x, z, a, c, s: sn, w: d.w, l: d.l, y0: s.y + d.y_low, y1: s.y + d.y_high, y: s.y + d.y_low }, o = M.o = new THREE.Group(), B = new Map(); o.rotation.y = a; o.position.set(x, M.y, z); this.scene.add(o); this.mech.push(M); const box = (w, h, l, X, Y, Z, mat) => { if (!B.has(mat)) B.set(mat, []); B.get(mat).push(boxGeo(w, h, l).translate(X, Y, Z)); };
      if (d.type === 'lift') { const p = M.p = { x, z, w: d.w, l: d.l, c, s: sn, y0: M.y, y1: M.y }; this.plat.push(p); box(d.w * 2, .22, d.l * 2, 0, -.11, 0, this.mats.wood); for (const q of [-1, 1]) { box(.16, .5, d.l * 2, q * d.w, -.12, 0, this.mats.metal); box(d.w * 2, .5, .16, 0, -.12, q * d.l, this.mats.metal); for (const r of [-1, 1]) box(.12, 9, .12, q * (d.w - .05), 4.4, r * (d.l - .05), this.mats.metal); } }
      else if (d.type === 'sluice') { const h = d.h ?? 4.4; M.k = { x, z, w: d.w, l: Math.max(.25, d.l), c, s: sn, R2: (d.w + 2) ** 2, top: M.y + h, bot: M.y }; this.dyn.push(M.k); for (let i = 0; i < 6; i++) box(.13, h, .13, (i / 5 * 2 - 1) * d.w * .96, h / 2, 0, this.mats.metal); for (let i = 0; i < 4; i++) box(d.w * 2, .16, .09, 0, h * (i + .3) / 3.6, 0, this.mats.metal); }
      else if (d.type === 'floodroom') { const m = new THREE.Mesh(this.pool.geometry, this.pool.material); m.scale.set(d.w, 1, d.l); m.renderOrder = 6; o.add(m); this.rooms.push(M); }
      for (const [mat, L] of B) { const m = new THREE.Mesh(merge(L), mat); m.castShadow = m.receiveShadow = true; o.add(m); }
      return; }
    { const k = d.m ?? 'hulk', e = this.part(k), x = s.x + (d.x ?? 0), z = s.z + (d.z ?? 0), S = d.s ?? 1, o = new THREE.Mesh(e ? e.g : new THREE.BufferGeometry(), e ? this.matOf(e, k) : this.mats.wood); o.scale.setScalar(S); o.rotation.order = 'YXZ'; const rest = d.y !== undefined ? s.y + d.y : null; o.castShadow = o.receiveShadow = true; this.scene.add(o); const a = d.a ?? 0, p = { x, z, w: d.w ?? 2.5, l: d.l ?? 7.9, c: Math.cos(a), s: Math.sin(a), y0: -99, y1: -99 }; this.plat.push(p); const M = { d, o, p, a, ph: x * .13, x, z, rest }; if (!e) M.need = () => { M.need = null; const lz = this.env.lazy, q = lz?.has(k) ? k : null; if (!q) return console.warn('浮く物の形が無い', k); lz.need(q).then(async () => { const E = this.env[q]; await Promise.all((E.mats ?? [E.mat]).map(m => this.idx.materials[m]).flatMap(m => [m?.uvtex, m?.detail, m?.tex]).filter(Boolean).map(layerNeed)); o.geometry = E.g; o.material = this.matOf(E, q); }).catch(() => { M.need = null; }); }; this.mech.push(M); if (!this.hp) this.hp = p; }
  }
  gatesBy(key) { return this.gates.filter(g => g.open === key); }
  // 潮葬：海そのものが、その人の居る高さまで迎えに来て、連れて引く。潮の満ち干の状態（tideTo）は変えない
  callSea(y, up = 4.6, hold = 2.6, down = 5.2) { this.call = { y, up, hold, down, t: 0 }; return up + hold + down; }
  setGate(g, open) { g.done = open ? 1 : 0; g.col.off = open; if (g.barM) g.barM.visible = !open; }
  loaded(x, z) { return this.tiles.loaded(x, z); }
  // 周囲の当たりを今すぐ全部そろえる（鐘の移動・復帰用）
  async ready(x, z) {
    texFast(1); try { await this._ready(x, z); } finally { texFast(0); }
  }
  async _ready(x, z) {
    const T0 = performance.now(), pf = this.prof = {}, mark = k => pf[k] = performance.now() - T0 | 0; // 待ち時間の内訳：W.prof
    if (this.region(x, z) !== 6) { let w = 1; baseReady().finally(() => w = 0); while (w) { texPump(1e9); await new Promise(r => setTimeout(r, 8)); } }
    mark('土台の質感'); while (this.tiles.tick(x, z, 0, 0, 12)) await new Promise(r => setTimeout(r)); this._sup = 0; this._supply({ x, z }, 140); // 近くがそろえば始める。残りは歩きながら届き、それまでは合成形が立つ
    mark('当たり'); const w = [...this._need.keys()].map(k => this.pools[k].p), t0 = performance.now(); let left = 1; Promise.allSettled(w).then(() => left = 0); while (left && performance.now() - t0 < 25000) { while (this.born.length) { const [P, ok] = this.born.shift(); P.init(); ok(); } texPump(1e9); await new Promise(r => setTimeout(r, 8)); }
    mark('部品と質感'); pf.種類 = w.length; await this.cells.settle({ x, z }); await this.flora.settle({ x, z }).catch(e => console.error('草木', e.message)); mark('小物の束'); this.okN = this.pools.reduce((n, P) => n + (P.ok === 2), 0); this.fogOn = 0; this.mid.x = 1e9; this.mid.phase = -1; this.mid.now = 1; this._warm(x, z); mark('初めての描画'); if (!this.rest) { this.rest = 1; setTimeout(() => { baseReady(); this.farGo(); }, 1200); } }
  // 走っている最中に初めての形やシェーダで止まらないよう、読み込みの間に一度ずつ描く
  _warm(x, z) {
    const y = this.raw(x, z), I = new THREE.Matrix4().makeTranslation(x, y - 40, z), keep = []; for (const P of this.pools) if (P.ok === 2 && !P.small && !P.warm) { P.warm = 1; for (const m of P.M) { m.setMatrixAt(0, I); m.count = 1; m.visible = true; m.instanceMatrix.needsUpdate = true; keep.push(m); } } if (!keep.length) return;
    const c = this.R.cam.clone(); c.position.set(x, y - 34, z + 6); c.lookAt(x, y - 40, z); c.updateMatrixWorld(); const r = this.R.r, rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: this.R.msaa ?? 4 }), rt2 = rt.clone(), L = this.R.sun; L.position.set(x, y + 60, z); L.target.position.set(x, y - 40, z); L.target.updateMatrixWorld(); this.t.geo.instanceCount = 1; r.setRenderTarget(rt); r.render(this.scene, c); r.setRenderTarget(this.mid.rt); this.mid.cam.position.set(x, y + 60, z); this.mid.cam.lookAt(x, y - 40, z); this.mid.cam.updateMatrixWorld(); r.render(this.mid.scene, this.mid.cam); r.setRenderTarget(null); rt.dispose(); for (const m of keep) m.visible = false; for (const P of this.pools) P.sig.fill(-1); if (this.far[0] && !this.fadeWarm) { this.fadeWarm = 1; const m = this.far[0].far.m, v = m.visible, o = m.material; m.visible = true; m.frustumCulled = false; for (const q of [this.fade, o]) { m.material = q; r.setRenderTarget(rt2); r.render(this.scene, c); } m.frustumCulled = true; m.material = o; m.visible = v; r.setRenderTarget(null); rt2.dispose(); }
  }

  // 決まった物を置く。動かす物は o.dyn。tag を付けると dispose でまとめて消せる
  put(name, list, o = {}) {
    const e = this.part(name), M = new THREE.InstancedMesh(e.g, o.mat ? this.mats[o.mat] ?? this.kmat(o.mat) : this.matOf(e, name), list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(), keys = [], own = 'put' + (this.pn = (this.pn ?? 0) + 1);
    list.forEach((p, i) => { const s = p.s ?? 1; if (p.y === undefined) p.y = this.raw(p.x, p.z) - (p.sink ?? 0); q.setFromEuler(E.set(p.rx ?? 0, p.a ?? 0, p.rz ?? 0, 'YXZ')); m.compose(new V3(p.x, p.y, p.z), q, new V3(s, s, s)); M.setMatrixAt(i, m); if (!o.dyn) { const C = Math.cos(p.a ?? 0), S = Math.sin(p.a ?? 0), r = { x: p.x, y: p.y, z: p.z, s, fl: 0, m: [C * s, 0, -S * s, 0, 0, s, 0, 0, S * s] }; if (o.col) { const k = this.tiles.kit, sv = k[name]; k[name] = { col: o.col, plat: o.plat ?? [] }; this.tiles.solid(name, r, own, keys); k[name] = sv; } else this.tiles.solid(name, r, own, keys); } });
    M.receiveShadow = true; M.castShadow = o.cast ?? true; M.computeBoundingSphere(); this.scene.add(M); M.dropWorld = () => { this.grid.drop(keys, own); M.removeFromParent(); M.dispose(); }; return M;
  }
  dispose(M) { M.dropWorld?.(); }

  // ---- 見える物だけを選ぶ
  cull(cam) {
    const f = this.t.fr, c = cam.position, sp = this.sp ??= new THREE.Sphere(), A = this.anchor(c); for (const P of this.pools) for (let i = 0; i < 5; i++) P.L[i].length = 0;
    for (const T of this.tiles.tiles) { if (!T.B.length) continue; const dx = Math.max(T.x - c.x, 0, c.x - T.x - 256), dz = Math.max(T.z - c.z, 0, c.z - T.z - 256), D = Math.hypot(dx, dz); if (D > T.see || T.occ) continue; const near = D < 60, far = T.far?.k >= 1; if (!near) { sp.center.set(T.x + 128, (T.y0 + T.y1) / 2, T.z + 128); sp.radius = 182 + (T.y1 - T.y0) / 2; if (!f.intersectsSphere(sp)) continue; }
      for (const b of T.B) { const d = Math.hypot(b.x - c.x, b.z - c.z) - b.R; if (d > b.see) continue; const P = this.pools[b.k]; if (b.small || P.ok !== 2 || b.tide && this.hid(b.tide) || far && b.hl) continue; const q = b.sc ??= clamp(b.sz / (this.idx.kit[P.kind]?.r ?? b.sz), .4, 4) * (ROCK.test(P.kind) ? .75 : 1); if (d < 27) { P.L[d < 15 * q ? 0 : 1].push(b); continue; } sp.center.set(b.x, b.y, b.z); sp.radius = b.R; if (f.intersectsSphere(sp)) P.L[d < 48 * q ? 2 : d < 135 * q ? 3 : 4].push(b); } }
    let n = 0; for (const P of this.pools) if (P.ok === 2) for (let i = 0; i < 5; i++) n += P.flush(i, A); this.shown = n;
  }
  update(p, cam, dt, t) {
    if (cam.position.x === 9.5 && cam.position.z === 199) { cam.position.x += this.origin.x; cam.position.z += this.origin.z; } // 表題の視点が古い座標のとき。game.js を直したら消す
    cam.updateMatrixWorld(); const c = cam.position, pt = this.kOf(this.tideTo), glide = (v, sec) => { if (v === null || v === undefined) return this.kOf(this.tide); const d = pt - v, m = dt / sec; return Math.abs(d) <= m * .25 ? pt : v + Math.sign(d) * m * Math.min(1, .25 + Math.abs(d) * 7); };
    const K = this.call; if (K) { K.t += dt; const e = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, up = e(K.t / K.up), dn = e((K.t - K.up - K.hold) / K.down); this.tide = this.tideTo + (K.y - this.tideTo) * up * (1 - dn); if (K.t >= K.up + K.hold + K.down) { this.tide = this.tideTo; this.call = null; } }
    else this.tide += Math.sign(this.tideTo - this.tide) * Math.min(Math.abs(this.tideTo - this.tide), dt * .62); this.rift = glide(this.rift, this.basins[1].time ?? 14); const ry = this.riftY; for (const [q, p] of this.pondM) q.position.y = this.pondY(p); this.wet.value = this.tide; G.uWet.value.set(this.tide, ry);
    const snap = v => Math.round(v / 64) * 64; this.water.position.set(snap(c.x), this.tide + .04 * Math.sin(t * .5), snap(c.z)); this.riftWater.position.set(snap(c.x), ry + .02 * Math.sin(t * .4), snap(c.z)); this.riftWater.visible = c.z < 400 && c.z > -2200;
    this.pool.position.y += (Math.max(this.poolTo, (this.poolY ?? 0) - 1) - this.pool.position.y) * Math.min(1, dt * .5); this.pool.visible = this.poolY !== undefined && this.poolTo > -90 && this.pool.position.y > this.poolY - .3;
    const v = this.lp ??= new V3().copy(p), k = 1 / Math.max(dt, .004); this.tiles.tick(p.x, p.z, clamp((p.x - v.x) * k, -20, 20), clamp((p.z - v.z) * k, -20, 20)); v.copy(p);
    this._supply(p); this.cells.tick(p, t); texPump(); matTable(this.idx.materials); this.okN = this.pools.reduce((n, P) => n + (P.ok === 2), 0);
    this._midDraw(p);
    { const w = G.uAir.value; w.x -= dt * .032; w.y -= dt * .020; } // 雲の影と靄は、草と同じ風で流れる（秒速およそ13m）
    this.life.tick(p, dt, t); this.litter.tick(p, this.tide, ry); this.flora.tick(p, dt, t); const rg = this.region(c.x, c.z), L = G.uLow.value, s = 1 - Math.exp(-dt * .7), first = !this.fogOn; this.fogOn = 1; const base = this.inRift(c.x, c.z) ? Math.max(ry, -46) : this.tide, fd = LOWFOG[rg]; L.x += (base - L.x) * (first ? 1 : s); L.y = .16; L.z += (fd - L.z) * (first ? 1 : s); this.mu.pc.value.copy(c); this.mu.wy.value = base; this.mu.am.value = Math.min(1.2, fd * 260);
    const mk = this.mk = glide(this.mk, 11);
    for (const M of this.mech) { const D2 = Math.hypot(M.x - c.x, M.z - c.z); M.o.visible = D2 < 420; if (M.need && D2 < 560) M.need(); if (M.d.type !== 'floatship') {
      const y = M.y = M.y0 + (M.y1 - M.y0) * mk; M.o.position.y = y; if (M.p) M.p.y0 = M.p.y1 = y; if (M.k) { M.k.bot = y; M.k.top = y + (M.d.h ?? 4.4); } continue; } const h = M.p, bob = Math.sin(t * .8 + M.ph) * .05, y = Math.max(M.rest ?? this.raw(h.x, h.z) + (M.d.base ?? .55), this.waterLevel(h.x, h.z) + (M.d.draft ?? -.1) + bob); h.y0 = h.y1 = y + (M.d.deck ?? .22); M.o.position.set(h.x, y, h.z); M.o.rotation.set(Math.sin(t * .6 + M.ph) * .012, M.a, Math.sin(t * .7 + M.ph) * .02); }
    for (const b of this.bells) { b.sw *= Math.exp(-dt * .45); b.g.rotation.z = Math.sin(t * 3.4) * b.sw; b.g.visible = Math.hypot(b.x - c.x, b.z - c.z) < 260; }
    for (const g of this.gates) { const vis = g.o.visible = Math.hypot(g.x - c.x, g.z - c.z) < 320; if (vis && !g.built) g.build(); g.k += ((g.done ? 1 : 0) - g.k) * Math.min(1, dt * 1.6); if (vis) for (const h of g.L) h.rotation.y = h.base + h.side * g.k * 1.75; }
    if (this.fogGate) { const u = this.fogGate.material.uniforms.k; u.value += ((this.gateOff ? 0 : 1) - u.value) * Math.min(1, dt * 2); this.fogGate.visible = u.value > .02 && this.fogGate.position.distanceTo(c) < 400; }
    if (this.lamps.length) { this.lampH.value = (this.R.rt?.height ?? 800) / 2 / Math.tan(cam.fov * Math.PI / 360) ; if (!this.lt || t - this.lt > .4 || t < this.lt) { this.lt = t; const B = []; for (const l of this.lamps) { if (Math.abs(l.p.x - p.x) > 90 || Math.abs(l.p.z - p.z) > 90) continue; const d = l.p.distanceTo(p) - l.r; if (d < 60) B.push([d, l]); } this.l4 = B.sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]); } for (let i = 0; i < 4; i++) { const l = this.l4[i], P = G.uLP.value[i], C = G.uLC.value[i]; if (!l) { C.multiplyScalar(Math.exp(-dt * 6)); continue; } const f = 7.5 * (1 + .12 * Math.sin(t * 9 + i * 2) + .07 * Math.sin(t * 23 + i)); P.set(l.p.x, l.p.y, l.p.z, l.r * 1.6); C.set(l.c.x * f, l.c.y * f, l.c.z * f); } }
  }
  // GPU に置いている物の見積もり（MB）。端末の実際の値は読めないので、自分で数える
  memory() {
    const M = 1048576, comp = TEX.tC.value.isCompressedArrayTexture, L = layerStat().枠, m = { 質感の配列: L * 1024 * 1024 * 4 / 3 * (comp ? 2.5 : 7) / M, 地形: (2561 * 2561 * (2 + 4 * 4 / 3) + 641 * 641 * 8 + 1281 * 1281 * (8 + 24)) / M, 影: (2048 * 2048 * 4 * 3 + 2048 * 2048 * 2) / M }, rt = this.R.rt, px = rt.width * rt.height, aa = this.R.msaa ?? 4; m.描画先 = px * ((aa || 0) * 12 + 12 + 8 + 4 * 3 + 5) / M; let g = 0; const seen = new Set(); const add = G => { if (!G || seen.has(G)) return; seen.add(G); for (const k in G.attributes) { const a = G.attributes[k], d = a.data ?? a; if (!seen.has(d)) { seen.add(d); g += d.bytes ?? d.array.byteLength; } } g += G.index?.bytes ?? G.index?.array.byteLength ?? 0; }; for (const S of [this.scene, this.mid.scene]) S.traverse(o => { add(o.geometry); if (o.isInstancedMesh) g += o.instanceMatrix.array.byteLength; }); m.形 = g / M; let c = 0; this.scene.traverse(o => { for (const q of [].concat(o.material ?? [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) { const t = q[k]; if (t && !seen.has(t.source)) { seen.add(t.source); const w = t.image?.width ?? 0, h = t.image?.height ?? 0; c += w * h * 4 / 3 * (t.isCompressedTexture ? 1 : 4); } } }); m.人物と武具 = c / M; m.合計 = Object.values(m).reduce((a, b) => a + b); for (const k in m) m[k] = Math.round(m[k]); return m;
  }
  stats() { const i = this.R.r.info; return { draws: i.render.calls, tris: i.render.triangles, shown: this.shown, patches: this.t.geo.instanceCount, live: this.tiles.live.size, cells: this.grid.m.size, layers: layerStat() }; }
}
function boxGeo(w, h, d) { const g = new THREE.BoxGeometry(w, h, d), n = g.attributes.normal, a = new Int8Array(n.count * 4); for (let i = 0; i < n.count; i++) a.set([n.getX(i) * 126, n.getY(i) * 126, n.getZ(i) * 126, 110], i * 4); g.setAttribute('nao', new THREE.BufferAttribute(a, 4, true)); return g; }
// 同じ材の箱を1つの形にまとめる
function merge(L) { let n = 0, m = 0; for (const g of L) { n += g.attributes.position.count; m += g.index.count; } const P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Int8Array(n * 4), I = new Uint16Array(m); let v = 0, i = 0; for (const g of L) { P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); A.set(g.attributes.nao.array, v * 4); for (const q of g.index.array) I[i++] = q + v; v += g.attributes.position.count; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('nao', new THREE.BufferAttribute(A, 4, true)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o; }
