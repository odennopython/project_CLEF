// 天空の都：入口。都の空に居る間だけ、世界の受け口（高さ・当たり・描く物の選び・毎コマ）を都の物へ替える。地上へ戻れば元の物が動く
import { THREE, G, texPump, texLater, matTable, texFast, layerFar } from '../engine.js';
import { O, KITA, inTk, UMI } from './kazu.js';
import { Machi } from './machi.js';
import { Sora } from './sora.js';
import { SOU } from './ishi.js';
import { KANE, NUSHI } from './oki.js';
import { ezu } from './ezu.js';
const V3 = THREE.Vector3, H = Math.hypot, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), NAI = -400;
export class Tenkuu {
  constructor(c) { this.c = c; const { W, R } = c; this.W = W; this.R = R; this.M = new Machi(R); this.on = 0; this.moto = new Set(R.scene.children); this.moto.delete(R.sky); this.moto.delete(R.sun); this.moto.delete(R.sun.target); for (const o of [...this.moto]) if (o.isLight) this.moto.delete(o); this._kaeru(); this._oku(); globalThis.TK = this; }
  // ---- 世界の受け口を包む
  _kaeru() {
    const W = this.W, me = this, o = this.o = {}; for (const k of ['raw', 'raw0', 'rawK', 'over', 'ground', 'move', 'region', 'update', 'ready', 'loaded', 'waterLevel', 'surface', '_area', 'inRift', 'poolAt', 'warm', 'saltAt', 'bloomAt', 'inside', 'normal', 'nami9']) o[k] = W[k]?.bind(W); o.view = this.R.view;
    W.raw = (x, z) => z < KITA ? me.yuka(x, z) : o.raw(x, z); W.raw0 = (x, z) => z < KITA ? me.yuka(x, z) : o.raw0(x, z); W.rawK = (x, z) => z < KITA ? me.yuka(x, z) : o.rawK(x, z); W.over = (x, z, y) => z < KITA ? me.yuka(x, z) > y : o.over(x, z, y);
    W.ground = (x, z, y = 1e9) => { if (z >= KITA) return o.ground(x, z, y); let g = O.y + NAI; W._p = null; const at = p => { if (p.off) return; const X = x - p.x, Z = z - p.z, lx = X * p.c - Z * p.s, lz = X * p.s + Z * p.c; if (lx > p.w || lx < -p.w || lz > p.l || lz < -p.l) return; const h = p.y0 + (p.y1 - p.y0) * (lz / p.l * .5 + .5); if (h < y + .9 && h > g) { g = h; W._p = p; } }, c = W.grid.at(x, z); if (c) for (const p of c.p) at(p); for (const p of W.plat) at(p); return g; };
    W.move = (p, dx, dz, r) => p.z < KITA ? me.ugoku(p, dx, dz, r) : o.move(p, dx, dz, r); W.region = (x, z) => z < KITA ? 2 : o.region(x, z); W.inRift = (x, z) => z < KITA ? false : o.inRift(x, z); W.poolAt = (x, z) => z < KITA ? null : o.poolAt(x, z); W.waterLevel = (x, z) => z < KITA ? me.mizu(x, z) : o.waterLevel(x, z); W.surface = (x, z) => z < KITA ? { path: 1, region: 'tenkuu' } : o.surface(x, z); W._area = (x, z) => z < KITA ? me.na(x, z) : o._area(x, z); W.loaded = (x, z) => z < KITA ? !!me.M.keys : o.loaded(x, z); W.saltAt = (x, z) => z < KITA ? 0 : o.saltAt(x, z); W.bloomAt = (x, z) => z < KITA ? 0 : o.bloomAt(x, z); W.inside = (x, z) => z < KITA ? 0 : o.inside(x, z); W.nami9 = (x, z, y) => z < KITA ? 0 : o.nami9(x, z, y); W.normal = (x, z, v) => z < KITA ? v.set(0, 1, 0) : o.normal(x, z, v); W.warm = (x, z) => { if (z >= KITA) o.warm(x, z); else me.M.load().catch(() => { }); };
    W.ready = async (x, z, more) => { if (z < KITA) { await me.hairu(); await me.M.soroe({ x, z }); } else { if (me.on) me.deru(); await o.ready(x, z, more); } }; W.update = (p, cam, dt, t) => p.z < KITA ? me.koma(p, cam, dt, t) : (me.on && me.deru(), o.update(p, cam, dt, t)); this.R.view = (c, dt) => me.on ? me.miru(c, dt) : o.view(c, dt);
  }
  /** いちばん上の「地面」（橋や屋根は数えない）。何も無い所は奈落 */
  yuka(x, z) { const c = this.W.grid.at(x, z); let g = O.y + NAI; if (c) for (const p of c.p) { if (!p.b9) continue; const X = x - p.x, Z = z - p.z, lx = X * p.c - Z * p.s, lz = X * p.s + Z * p.c; if (Math.abs(lx) > p.w || Math.abs(lz) > p.l) continue; const h = p.y0 + (p.y1 - p.y0) * (lz / p.l * .5 + .5); if (h > g) g = h; } return g; }
  mizu(x, z) { return -999; }
  // 歩き：段は 0.5m まで。壁は押し返す（world.js の move と同じ決まり）
  ugoku(p, dx, dz, r) {
    const W = this.W, y0 = p.y, step = (ax, az) => { const nx = p.x + ax, nz = p.z + az, d = H(ax, az), g0 = W.ground(p.x, p.z, y0), g = W.ground(nx, nz, y0), up = g - g0; if (up > d * 1.25 + .02 && g > y0 + (W.sora ? .02 : -.3) && g - y0 >= .5) return false; p.x = nx; p.z = nz; return true; }; if (!step(dx, dz)) { step(dx, 0); step(0, dz); }
    for (let k = 0; k < 2; k++) { const L = k ? W.dyn : W.grid.at(p.x, p.z)?.c; if (L) for (const c of L) { if (c.off || p.y > c.top - (k ? 0 : .20) || p.y + 1.7 < c.bot) continue; const X = p.x - c.x, Z = p.z - c.z; if (c.r) { const d = H(X, Z), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + X / d * m; p.z = c.z + Z / d * m; } continue; } if (X * X + Z * Z > c.R2) continue; let lx = X * c.c - Z * c.s, lz = X * c.s + Z * c.c; const qx = clamp(lx, -c.w, c.w), qz = clamp(lz, -c.l, c.l), ex = lx - qx, ez = lz - qz, d = H(ex, ez); if (d >= r) continue; if (d < 1e-4) { if (c.w - Math.abs(lx) < c.l - Math.abs(lz)) lx = Math.sign(lx) * (c.w + r); else lz = Math.sign(lz) * (c.l + r); } else { lx = qx + ex / d * r; lz = qz + ez / d * r; } p.x = c.x + lx * c.c + lz * c.s; p.z = c.z - lx * c.s + lz * c.c; } }
  }
  na(x, z) { return '天空の都'; }
  // ---- 入る・出る
  hairu() { return this.hp ??= (async () => { texFast(1); const okuru = setInterval(() => texPump(1e9), 8); try { layerFar(new Map(SOU.map(k => [k, 0])), new Set(SOU)); await this.M.load(); } finally { clearInterval(okuru); texFast(0); } if (!this.sora) this.sora = new Sora(this.R); this.M.midMat = this.W.mid.mat; this.M.atari(this.W); if (!this.M.root.parent) this.R.scene.add(this.M.root); this.on = 1; this.kakusu(1); this.sora.kae(1, this.M.kage); this.midN = null; })().catch(e => { this.hp = null; throw e; }); }
  deru() { if (!this.on) return; this.on = 0; this.hp = null; this.M.root.visible = false; this.sora?.kae(0); this.kakusu(0); this.W.mid.x = 1e9; this.W.mid.phase = -1; this.W.mid.cam.top = this.W.mid.cam.bottom = 0; }
  /** 地上の物を消す（形は持ったまま。見えない物は描かれない） */
  kakusu(v) { const W = this.W; if (v) { this.M.root.visible = true; this.kie = []; const hide = o => { if (o?.isObject3D && o.visible) { this.kie.push(o); o.visible = false; } }; for (const o of this.moto) hide(o); for (const P of W.pools) for (const m of P.M) hide(m); for (const C of [W.cells, W.ones, W.mids]) { for (const q of C.near) C.drop(q); C.near.clear(); } for (const T of W.far) hide(T.far.m); for (const s of W.sup) hide(s?.m); hide(W.farLife?.smoke); hide(W.farLife?.flock); } else { for (const o of this.kie ?? []) o.visible = true; this.kie = null; } }
  // ---- 毎コマ
  koma(p, cam, dt, t) {
    const W = this.W; texPump(); texLater(); matTable(W.idx.materials); if (!this.on) { this.hairu().catch(e => console.error('都', e.message)); return; } cam.updateMatrixWorld(); W.tide += (W.tideTo - W.tide) * Math.min(1, dt); W.job.shift()?.(); this.M.hero = p; this.M.tick(p); this.sora.tick(cam); G.gt9.value = t % 1000; const w = G.uAir.value; w.x -= dt * .012; w.y -= dt * .007; this.R._try('都の影', () => this.kage(p));
    for (const b of W.bells) { b.sw *= Math.exp(-dt * .45); b.g.rotation.z = Math.sin(t * 3.4) * b.sw; b.g.visible = H(b.x - cam.position.x, b.z - cam.position.z) < 260; } this.tomoshi(p, dt, t);
  }
  tomoshi(p, dt, t) { const L = this.hi ??= (this.M.J?.den ?? []).filter(d => d.t === 'hi').map(d => new V3(d.x + O.x, d.y + O.y, d.z + O.z)); if (!this.l4 || t - this.lt > .4 || t < this.lt) { this.lt = t; this.l4 = L.map(l => [l.distanceTo(p), l]).filter(q => q[0] < 60).sort((a, b) => a[0] - b[0]).slice(0, 4).map(q => q[1]); } for (let i = 0; i < 4; i++) { const l = this.l4[i], C = G.uLC.value[i]; if (!l) { C.multiplyScalar(Math.exp(-dt * 6)); continue; } const f = 6 * (1 + .12 * Math.sin(t * 9 + i * 2) + .07 * Math.sin(t * 23 + i)); G.uLP.value[i].set(l.x, l.y, l.z, 13); G.uLA.value[i].set(0, 0, 0, 1); C.set(f, f * .52, f * .18); } }
  /** 都の静止物の影：±118m を一枚に（world.js の _midDraw の、都の版） */
  kage(p) { const M = this.W.mid, r = this.R.r, k = this.M.ver ?? 0; if (this.midN === k && H(p.x - M.x, p.z - M.z) < 22 && Math.abs(p.y - M.y) < 25) return; if (this.midN !== null && this.midT && performance.now() - this.midT < 500) return; this.midT = performance.now(); this.midN = k; M.x = p.x; M.y = p.y; M.z = p.z; const c = M.cam, q = M.R * 1.42, S = this.R.sun.position.clone().sub(this.R.sun.target.position).normalize(); if (S.lengthSq() < .5) S.set(.656, .375, -.656).normalize(); c.position.copy(p).addScaledVector(S, 420); c.lookAt(p.x, p.y, p.z); c.left = -q; c.right = q; c.top = 170; c.bottom = -90; c.updateProjectionMatrix(); c.updateMatrixWorld(); const old = r.getRenderTarget(), ac = r.autoClear; r.setRenderTarget(M.back); r.autoClear = false; r.clear(); r.render(this.M.ms, c); r.autoClear = ac; r.setRenderTarget(old); [M.rt, M.back] = [M.back, M.rt]; G.uMid.value = M.rt.depthTexture; G.uMidM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .4994, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); G.uMidC.value.set(M.x, M.y, M.z, M.R); }
  miru(c, dt) { this.M.see(c); }
  tick(dt, T) { }
  // ---- 拠点と鐘（配置の表から）
  _oku() { const { W, R } = this, bg = W.env.bell?.g; for (const k of KANE) { const b = { ...k, region: '天空の都', site: k.id, sw: 0, get warp() { return globalThis.TK?.aite ?? false; } }, g = b.g = new THREE.Group(), o = b.o = new THREE.Mesh(bg, W.mats.metal); g.position.set(b.x, b.y + 2.92, b.z); g.rotation.y = b.a; o.position.y = -2.72; o.castShadow = o.receiveShadow = true; g.add(o); g.visible = false; R.scene.add(g); W.bells.push(b); } }
  /** 行けるか：六つの光がそろった後。確かめの版は初めから */
  get aite() { return !!this.c.kai || (this.c.S.tk?.hi?.length ?? 0) >= 6; }
  ezu(...a) { ezu(this, ...a); }
}
