// 場面：夕方の住宅街〜商店街の一本道（-Z へ）。電柱と電線、踏切、遠景。静的な形は材質ごとに1つへまとめる（描画回数を抑える）
import * as THREE from 'three';
import { paintMat, wireMat, depthMat, U, sunDir, DEC0 } from './mat.js';
import { mulberry } from './paint.js';
import { makeAtlases, makeRoad, makeDetail, makeFoliage, makeBoards, makeStageSigns, BOARD_ROWS, CELL, FCELL, KAS } from './paint2.js';
import { boardMat } from './sky.js';
import { makeNeon, NEON } from './night.js';
import { NOON, SWAYON, STAGE2, STAGE3, STAGE4, STAGE } from './mat.js';
import { XSTAGE } from './stage_x.js';   // 新しいステージ（6・7…）の世界の口（docs/137 §2.7.1）。表に無いステージでは何もしない
import { buildStage1 } from './stage1.js';
import { buildStage2 } from './stage2.js';
import { buildStage3 } from './stage3.js';
import { buildStage4 } from './stage4.js';
import { STAGE5 } from './mat.js';
import { buildStage5 } from './stage5.js';   // ステージ5（防波堤と灯台。docs/78 §37）
import { DOJOBG, buildDojoBg } from './dojo_bg.js';   // 修練の場：高架の下の空き地（docs/118 §7。?dojobg=0 で前の街）
import { TR_ON } from './terrain.js';
import { TSUJI, ST as TSST } from './tsuji.js';   // ?tworld=1（エンドの 0 段の試し、docs/160）：部品の重ね（P2・P3）と家の据え
import { tsujiStairs } from './stage6.js';
import { EYE, EYE_TEX, buildEyeWorld } from './eye.js';   // ?tworld=1&eye=1（docs/173）：飆の専用の世界・案 A（宙の欠片）。共通の街を作らない（下の EYE の行）   // 高低差（docs/137 §2）：高さのあるステージだけ、路面と地面を細かい行に割る（頂点で上下させるため）
import './wind_state.js';   // 風の強さ R.windLevel（docs/87 §7.1、docs/78 §26）

export const WIDE = { band: 2.8, add: 2.4 };
export const wideX = (x) => (Math.abs(x) <= WIDE.band ? x * (WIDE.band + WIDE.add) / WIDE.band : x + Math.sign(x) * WIDE.add);
// 路面の継ぎ目の JS の写し（mat.js の roadSeam と同じ式。float32 で丸めて GPU に合わせる）。音（車輪が継ぎ目を拾う「コトン」）と測り（tools/flow.js）が使う。
//   z0〜z1（世界の z）の間の継ぎ目を { z, x0, x1 } で返す
const f32 = Math.fround, fr = (v) => f32(v - Math.floor(v));
const hash12 = (x, y) => { let a = fr(f32(x * 0.1031)), b = fr(f32(y * 0.1031)), c = a; const d = f32(f32(a * f32(b + 33.33)) + f32(b * f32(c + 33.33)) + f32(c * f32(a + 33.33))); a = f32(a + d); b = f32(b + d); c = f32(c + d); return fr(f32(f32(a + b) * c)); };
export function roadSeams(z0, z1) { const out = [], lo = Math.floor(Math.min(z0, z1) / 2) - 1, hi = Math.floor(Math.max(z0, z1) / 2) + 1;
  for (let c = lo; c <= hi; c++) { const h1 = hash12(c, 1), h2 = hash12(c, 2), h3 = hash12(c, 3), h4 = hash12(c, 4); if (h2 < 0.15) continue;
    let x0 = -5.6, x1 = 5.6; if (h2 > 0.85) { x0 = -5.6 + h4 * 6; x1 = x0 + 2.2 + 3.5 * h3; }
    const z = (c + 0.12 + 0.76 * h1) * 2; if (z >= Math.min(z0, z1) && z <= Math.max(z0, z1)) out.push({ z, x0, x1 }); }
  return out; }
// 風の揺れ（ステージ1）：頂点ごとの aSw＝(しなりの重み, 種類×10＋位相, 横の位置, 吊り元からの距離)。揺れない頂点は 0（mat.js の GLSL_SWAY）
const SW0 = [0, 0, 0, 0];
class Batch {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.e = []; this.i = []; this.s = []; this.useSw = false; }
  pad() { while (this.s.length < this.p.length / 3 * 4) this.s.push(0, 0, 0, 0); }   // 揺れを持たない頂点の aSw を 0 で埋める
  quad(a, b, c, d, uv, col = [1, 1, 1], em = 0, nrm, sw) {
    this.pad(); const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d);
    let n = nrm; if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      if (Math.hypot(...n) < 1e-9) { const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; }   // 三角を「a,b,c,a」の四角で描く所（傘の骨など）は (b−a)×(d−a)＝0 になり、法線 0 → シェーダの normalize で NaN → ブルームで黒い円に広がっていた（docs/89 R-1）
      const l = Math.hypot(...n); n = l > 1e-9 ? n.map((v) => v / l) : [0, 1, 0]; }
    const pn = Array.isArray(n[0]), pc = Array.isArray(col[0]);   // 頂点ごとの法線・色（樹冠の丸み、草の根の暗がり。docs/78 §46）
    for (let j = 0; j < 4; j++) { this.n.push(...(pn ? n[j] : n)); this.c.push(...(pc ? col[j] : col)); this.e.push(em); this.s.push(...(sw ? sw[j] : SW0)); }
    if (sw) this.useSw = true;
    this.u.push(uv[0], uv[3], uv[2], uv[3], uv[2], uv[1], uv[0], uv[1]); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  box(x0, y0, z0, x1, y1, z1, uv, col, em = 0) {
    const f = (name) => (uv[name] || uv.all), c = (name) => (col[name] || col.all || col), E = (name) => (typeof em === 'object' ? (em[name] || 0) : em);
    if (f('px')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], f('px'), c('px'), E('px'));
    if (f('nx')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], f('nx'), c('nx'), E('nx'));
    if (f('pz')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], f('pz'), c('pz'), E('pz'));
    if (f('nz')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], f('nz'), c('nz'), E('nz'));
    if (f('py')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], f('py'), c('py'), E('py'));
    if (f('ny') && y0 > 0.001) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], f('ny'), c('ny'), E('ny'));
  }
  cyl(x, y0, z, r0, r1, h, seg, uv, col, em = 0) {
    for (let i = 0; i < seg; i++) { const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1); const k = this.p.length / 3;
      this.p.push(x + c0 * r0, y0, z + s0 * r0, x + c1 * r0, y0, z + s1 * r0, x + c1 * r1, y0 + h, z + s1 * r1, x + c0 * r1, y0 + h, z + s0 * r1);
      this.n.push(c0, 0, s0, c1, 0, s1, c1, 0, s1, c0, 0, s0); for (let j = 0; j < 4; j++) { this.c.push(...col); this.e.push(em); }
      const u0 = uv[0] + (uv[2] - uv[0]) * i / seg, u1 = uv[0] + (uv[2] - uv[0]) * (i + 1) / seg; this.u.push(u0, uv[3], u1, uv[3], u1, uv[1], u0, uv[1]); this.i.push(k, k + 2, k + 1, k, k + 3, k + 2); }
  }
  addGeometry(geo, m, uv, tint = [1, 1, 1], em = 0, proj = null) {   // glTF の形を取り込む（頂点色＝焼いた AO×色）。proj があれば平面投影で絵を被せる
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, k0 = this.p.length / 3, v = new THREE.Vector3(), nv = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); nv.fromBufferAttribute(N, i);
      if (proj) { const an = [Math.abs(nv.x), Math.abs(nv.y), Math.abs(nv.z)]; let a, b; if (an[2] >= an[0] && an[2] >= an[1]) { a = v.x; b = v.y; } else if (an[0] >= an[1]) { a = v.z; b = v.y; } else { a = v.x; b = v.z; }
        const fu = ((a / proj.sx) % 1 + 1) % 1, fv = 1 - (((b / proj.sy) % 1 + 1) % 1); this.u.push(uv[0] + (uv[2] - uv[0]) * (0.02 + 0.96 * fu), uv[1] + (uv[3] - uv[1]) * (0.02 + 0.96 * fv)); }
      else this.u.push((uv[0] + uv[2]) / 2, (uv[1] + uv[3]) / 2);
      v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); nv.applyMatrix3(nm).normalize(); this.n.push(nv.x, nv.y, nv.z);
      const cr = C ? C.getX(i) : 1, cg = C ? C.getY(i) : 1, cb = C ? C.getZ(i) : 1; this.c.push(cr * tint[0], cg * tint[1], cb * tint[2]); this.e.push(em); this.i.push(k0 + i); }
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(this.e, 1));
    if (this.useSw) { this.pad(); g.setAttribute('aSw', new THREE.Float32BufferAttribute(this.s.slice(0, this.p.length / 3 * 4), 4)); }
    if ((this.anc && this.anc.length) || this.ancV) { const n = this.p.length / 3, a = new Float32Array(n); if (this.ancV) for (let i = 0; i < Math.min(n, this.ancV.length); i++) { const v = this.ancV[i]; if (v === v) a[i] = v - this.p[i * 3 + 2]; } for (const [k0, k1, z] of (this.anc || [])) for (let i = k0; i < k1 && i < n; i++) a[i] = z - this.p[i * 3 + 2]; g.setAttribute('aAnc', new THREE.BufferAttribute(a, 1)); }   // ancV：頂点ごとの据える z（NaN＝据えない。keepSide）   // 据える z（高低差、docs/137 §2.3）
    g.setIndex(this.i); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
  }
  // 高低差のステージ：fn の中で足した頂点を、据える z（anchorZ）の高さでまるごと上下させる（家が坂で斜めに歪まない）。aAnc は頂点からのずれで持つ（区間の繰り返しでも同じ）
  anchored(anchorZ, fn) { const k0 = this.p.length / 3; fn(this); (this.anc = this.anc || []).push([k0, this.p.length / 3, anchorZ]); return this; }
}
// 縦切り（docs/75 §10）：街の区間の形を z で塊に分ける（視錐台で後ろの塊を落とし、遠い塊は簡略版・さらに遠い塊は描かない）。
// 頂点の列は元の形と共有し、塊ごとに索引だけを持つ（GPU へ送る頂点は増えない）。far＝最長の辺が minEdge 未満の三角形（室外機の細部・面取り・小さな箱など）を除いた索引。
export function chunkGeometry(geo, zTop, len, n, minEdge = 0.5) {
  const P = geo.attributes.position, I = geo.index.array, near = [...Array(n)].map(() => []), far = [...Array(n)].map(() => []);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2], cz = (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3;
    const k = Math.max(0, Math.min(n - 1, Math.floor((zTop - cz) / len)));
    near[k].push(a, b, c);
    const e = Math.max(Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)), Math.hypot(P.getX(b) - P.getX(c), P.getY(b) - P.getY(c), P.getZ(b) - P.getZ(c)), Math.hypot(P.getX(c) - P.getX(a), P.getY(c) - P.getY(a), P.getZ(c) - P.getZ(a)));
    if (e >= minEdge) far[k].push(a, b, c);
  }
  const mk = (idx) => { if (!idx.length) return null; const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(P.count > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
    const box = new THREE.Box3(), v = new THREE.Vector3(); for (const i of idx) box.expandByPoint(v.fromBufferAttribute(P, i)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return g; };
  const out = [];
  for (let k = 0; k < n; k++) { const g = mk(near[k]); if (!g) continue; out.push({ near: g, far: mk(far[k]), zHi: g.boundingBox.max.z, zLo: g.boundingBox.min.z, tri: near[k].length / 3, triFar: far[k].length / 3 }); }
  return out;
}
const TREE_NG = (typeof location !== 'undefined' && /[?&]treeng=(\d)/.exec(location.search)) ? +/[?&]treeng=(\d)/.exec(location.search)[1] : 4;   // 樹冠の割り（比べる用 ?treeng=1）
const uvc = (c, S = 2048, sub) => { const pad = 0.5; let x0 = (c.x + pad) / S, y0 = (c.y + pad) / S, x1 = (c.x + c.w - pad) / S, y1 = (c.y + c.h - pad) / S; if (sub) { const w = x1 - x0, h = y1 - y0; return [x0 + w * sub[0], y0 + h * sub[1], x0 + w * sub[2], y0 + h * sub[3]]; } return [x0, y0, x1, y1]; };
const flip = (uv) => [uv[2], uv[1], uv[0], uv[3]];

// 街を片側だけ残す（S6「影追いの石段」、docs/147）：共通の街（描いた正面・電柱・電線・木・生け垣）を使い回す。座標は広げる前（wideX の前）。
//   谷側（x<0）の家・敷地・引き込み線・踏切（z −77.4〜−63.5）・路面の貼り絵を落とす（谷側の電柱と電線は残す＝夕空に電線）。
//   山側（x>0）は lift m 持ち上げて擁壁の上に建てる（x −1.6〜1.6 でなめらかに＝道を渡る電線は斜めに張る）。家と敷地の小物は家の中心の z に据える（ancV：坂・石段で歪まない）
// ?tworld=1（docs/160）：街の家・敷地・電柱を、両側とも中心の z に据える（ancV。keepSide の据え方と同じ。落とす・持ち上げるはしない）。高さの無い所では何も変わらない
function anchorTsuji(B, lots, yards, poles) {
  const ancOf = (x, z) => { const sd = x > 1.5 ? 1 : x < -1.5 ? -1 : 0; if (!sd) return NaN; for (const l of lots) if (l.side === sd && Math.abs(z - l.zc) <= l.w / 2 + 0.8) return l.zc; for (const y of yards) if (y.side === sd && Math.abs(z - y.zc) <= y.gw / 2 + 0.5) return y.zc; for (const p of poles) if (p.x * sd > 0 && Math.abs(z - p.z) < 1.2) return p.z + 1e-3; return NaN; };
  for (const k of ['f0', 'f1', 'p', 'fol', 'sg', 'neon']) { const b = B[k]; if (!b || !b.p || !b.p.length) continue; const P = b.p, n = P.length / 3; b.ancV = new Float32Array(n); for (let i = 0; i < n; i++) b.ancV[i] = ancOf(P[i * 3], P[i * 3 + 2]); } }
function keepSide(B, K, lots, yards, poles, lights) {
  const L = K.lift || 0, CZ = K.cross || [-77.4, -63.5], ramp = (x) => { const t = Math.max(0, Math.min(1, (x + 1.6) / 3.2)); return t * t * (3 - 2 * t); };
  const RL = lots.filter((l) => l.side > 0), LL = lots.filter((l) => l.side < 0), RY = yards.filter((y) => y.side > 0), PR = poles.filter((p) => p.x > 0), PL = poles.filter((p) => p.x < 0);
  const ancOf = (x, z) => { if (x > 1.5) { for (const l of RL) if (Math.abs(z - l.zc) <= l.w / 2 + 0.8) return l.zc; for (const y of RY) if (Math.abs(z - y.zc) <= y.gw / 2 + 0.5) return y.zc; for (const p of PR) if (Math.abs(z - p.z) < 1.2) return p.z + 1e-3; return NaN; }
    if (x < -1.5) for (const p of PL) if (Math.abs(z - p.z) < 1.2) return p.z + 1e-3;   /* 谷側の電柱：据えた印（見晴らし台の畳みで潰さない。mat.js の TERRAIN_VIEW） */ return NaN; };
  for (const k of ['f0', 'f1', 'p', 'fol', 'dec', 'sg', 'neon']) { const b = B[k]; if (!b || !b.p) continue; const P = b.p, I = b.i, out = [];
    if (k !== 'dec') for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, e = I[t + 1] * 3, c = I[t + 2] * 3, cx = (P[a] + P[e] + P[c]) / 3, cy = (P[a + 1] + P[e + 1] + P[c + 1]) / 3, cz = (P[a + 2] + P[e + 2] + P[c + 2]) / 3;
      if (cz > CZ[0] && cz < CZ[1]) continue; if (cx < -3.2 && !(cx > -4.1 && cy > 5.5)) continue;
      if (cx < -1.5 && LL.some((l) => Math.abs(cz - l.zc) <= l.w / 2 + 0.3) && !PL.some((q) => Math.abs(cz - q.z) < 1.3 && Math.abs(cx + 2.95) < 1.4)) continue;   // 谷側の家の張り出し（袖看板・日よけ・鉢・自転車）は道寄りへはみ出す＝家の z の範囲で落とす（電柱は残す）
      out.push(I[t], I[t + 1], I[t + 2]); }
    b.i = out; const n = P.length / 3; b.ancV = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2]; P[i * 3 + 1] += L * ramp(x); b.ancV[i] = ancOf(x, z); } }
  { const W = B.wire, out = []; for (let t = 0; t < W.i.length; t += 6) { const k0 = W.i[t]; let drop = false; for (let j = k0; j < k0 + 4; j++) { const x = Math.min(W.p[j * 3], W.n[j * 3]), z = W.p[j * 3 + 2]; if (x < -3.3 || (z > -73 && z < -67)) drop = true; } if (!drop) out.push(...W.i.slice(t, t + 6)); }
    W.i = out; for (const A of [W.p, W.n]) for (let j = 0; j < A.length; j += 3) A[j + 1] += L * ramp(A[j]); }
  for (const li of lights) li.p[1] += L * ramp(li.p[0]);
  const keep = (arr, f) => { const k = arr.filter(f); arr.length = 0; arr.push(...k); };
  keep(lights, (li) => li.p[0] > -3.2); keep(lots, (l) => l.side > 0); keep(yards, (y) => y.side > 0);
}

export function buildWorld(opt, glb) {
  const root = new THREE.Group(), stat = { texBytes: 0, tex: {} }, lights = [];   // lights：夜の点光源の位置（記録だけ。乱数は使わない＝夕方の街の形は変わらない）
  // 縦切り（docs/75 §10）：焼いた絵（KTX2。tools/bake_tex.mjs）があればそれを使う（描く時間と RGBA8 の 4 倍のメモリを省く）。無ければ従来どおり起動時に描く
  const BK = opt.baked;
  let AT, road, fol;
  if (BK) {
    Object.assign(CELL, BK.meta.CELL); Object.assign(FCELL, BK.meta.FCELL);
    const T = BK.tex, set = (t, o) => { Object.assign(t, o); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.userData.bytes = (t.mipmaps || []).reduce((a, m) => a + m.data.byteLength, 0); t.userData.baked = true; return t; };
    const MIP = { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter };
    AT = { tex: [0, 1, 2].map((i) => set(T['front' + i], Object.assign({ anisotropy: 8 }, MIP))), fronts: BK.meta.fronts, sides: BK.meta.sides };
    road = { tex: set(T.road, Object.assign({ wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 16 }, MIP)), wm: BK.meta.road.wm, hm: BK.meta.road.hm };
    fol = set(T.foliage, Object.assign({ anisotropy: 4 }, MIP));
    if (!KAS) { road = makeRoad(); fol = makeFoliage(); AT = makeAtlases(); }   /* B-28b：正面の絵（踏切の砂利）も前の描き方で */   // docs/121 B-28：?kasure=0 は、路面と葉の絵（止まれ・横断の縞）を起動時に前の描き方（四角のかすれ）で描く。焼いた絵は直した描き方で焼き直した（区画の並び FCELL は同じ）
    stat.baked = true;
  } else { AT = makeAtlases(); road = makeRoad(); fol = makeFoliage(); }
  U.uDetail.value = makeDetail();
  const XS = (window.RIDE && window.RIDE.stages && window.RIDE.stages.defs && window.RIDE.stages.defs[+STAGE] && XSTAGE[+STAGE]) || null, KC = XS && XS.keepCity ? XS.keepCity : null;   // KC：街を片側だけ残すステージ（S6。山側の街を擁壁の上へ持ち上げて使い回す。docs/147）
  if (KC && KC.road) road = KC.road();   // 路面の絵をステージの物へ（S6：石畳。大きさ wm・hm は同じ）
  const B = { f0: new Batch(), f1: new Batch(), p: new Batch(), fol: new Batch(), dec: new Batch(), road: new Batch(), gnd: new Batch(), wire: { p: [], n: [], s: [], w: [], k: [], i: [] } };
  // ステージごとの通り（docs/89 S-1）：乱数の種・正面の選び方（PREF に寄せる）・壁の色味を替える。ステージ1 は元のまま（磨いた画を崩さない）
  //   2 西日の通り＝商店街（青果・金物・酒処・木造）、3 ねぐらの川＝住宅（右側だけ）、4 灯の消える街＝閉じたシャッターと酒場と木造（高架下）
  const ST = KC ? { off: KC.off || 0, pref: KC.pref || null, tint: KC.tint || [1, 1, 1] } : (typeof location !== 'undefined' && /[?&]street=0/.test(location.search)) ? { off: 0, pref: null, tint: [1, 1, 1] } : STAGE2 ? { off: 17, pref: [3, 4, 5, 6], tint: [1.05, 0.97, 0.87] } : STAGE3 ? { off: 29, pref: [0, 1, 2, 6], tint: [0.93, 0.97, 1.04] } : STAGE4 ? { off: 0, pref: null, tint: [0.9, 0.9, 0.95] }   /* 4：種も正面の選びも替えない（+43 の種では 130.2k、正面を重い型 4・5・6 へ寄せると一閃の画で +5.5k。三角形の上限を守るため、看板と色味だけ替える。docs/78 §50） */ : { off: 0, pref: null, tint: [1, 1, 1] };
  const WH = uvc(CELL.white), GL = uvc(CELL.glow), r = mulberry(20261201 + ST.off);
  const fb = (t) => (t === 0 ? B.f0 : t === 1 ? B.f1 : B.p);
  // ステージごとの看板（docs/89 S-1）：袖看板・電柱の広告・正面の看板を、ステージの下絵（paint2.js makeStageSigns）で上から貼る。無いステージは元の看板
  const SGT = makeStageSigns(); if (SGT) B.sg = new Batch();
  const sgUV = (c) => [(c.x + 0.5) / SGT.S[0], (c.y + 0.5) / SGT.S[1], (c.x + c.w - 0.5) / SGT.S[0], (c.y + c.h - 0.5) / SGT.S[1]];
  const fuv = (name, sub) => uvc(FCELL[name], 1024, sub);
  // 揺れる板（ステージ1）：木＝種類 4、草・生け垣＝5。上の 2 頂点だけがしなる（下は地に着く）
  const SWAYK = SWAYON ? { tree: [4, 1], weeds: [5, 1], hedge: [5, 0.35] } : {};
  const ROOT = { hedge: 0.78, weeds: 0.82 };   // 草・生け垣の塊：根もとを暗く、先を明るく（頂点の色。docs/78 §46）
  const card = (name, x, y, z, w, h, ax, col0 = [1, 1, 1], sub) => { const col = ROOT[name] ? [col0.map((v) => v * ROOT[name]), col0.map((v) => v * ROOT[name]), col0, col0] : col0; const uv = fuv(name, sub), K = SWAYK[name], ph = ((x * 12.9898 + z * 78.233) % 6.28 + 6.28) % 6.28, top = K ? [K[1], K[0] * 10 + ph, 0, 0] : null, bot = K ? [0, K[0] * 10 + ph, 0, 0] : null, sw = K ? [bot, bot, top, top] : undefined;   // 下の 2 頂点も種類の番号を持つ（補間で 10〜20＝幟の紋の範囲を通らないように）
    if (ax === 'z') B.fol.quad([x, y, z + w / 2], [x, y, z - w / 2], [x, y + h, z - w / 2], [x, y + h, z + w / 2], uv, col, 0, undefined, sw); else B.fol.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], uv, col, 0, undefined, sw); };
  const decal = (name, x, z, w, l, col = [1, 1, 1]) => (DEC0 ? B.fol : B.dec).quad([x - w / 2, 0.012, z + l / 2], [x + w / 2, 0.012, z + l / 2], [x + w / 2, 0.012, z - l / 2], [x - w / 2, 0.012, z - l / 2], fuv(name), col);
  // 木：十字の二枚。樹冠の丸みを頂点の法線で持たせる（二枚の面の向きの違いが明暗の直線の割れ目になっていた＝docs/78 §46）。4×4 に割り、各頂点は「樹冠の楕円体の中心から」の向き（面内の成分＋上向きの偏り）。二枚は交線で同じ法線になる。vE＝1 が樹冠の印（mat.js）
  const tree = (x, z, s = 1, col = [1, 1, 1]) => { const NG = TREE_NG, Wd = 5 * s, uv = fuv('tree'), K = SWAYK.tree, ph = ((x * 12.9898 + z * 78.233) % 6.28 + 6.28) % 6.28, cy = 3.1 * s, Rh = 1.9 * s, Rv = 1.5 * s;
    for (const ax of ['z', 'x']) {
      const node = (i, j) => { const off = ax === 'z' ? Wd / 2 - i / NG * Wd : -Wd / 2 + i / NG * Wd, yy = j / NG * Wd, hz = off / Rh * 0.9, vy = (yy - cy) / Rv * 0.9 + 0.45; return { p: ax === 'z' ? [x, yy, z + off] : [x + off, yy, z], n: ax === 'z' ? [0, vy, hz] : [hz, vy, 0] }; };
      const swj = (j) => (K ? [K[1] * j / NG, K[0] * 10 + ph, 0, 0] : null);
      for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) {
        const a = node(i, j), b = node(i + 1, j), c = node(i + 1, j + 1), d = node(i, j + 1), vb = uv[3] + (uv[1] - uv[3]) * j / NG, vt = uv[3] + (uv[1] - uv[3]) * (j + 1) / NG;
        B.fol.quad(a.p, b.p, c.p, d.p, [uv[0] + (uv[2] - uv[0]) * i / NG, vt, uv[0] + (uv[2] - uv[0]) * (i + 1) / NG, vb], col, 1, [a.n, b.n, c.n, d.n], K ? [swj(j), swj(j), swj(j + 1), swj(j + 1)] : undefined); } } };
  // 電線：W.k＝風の揺れの重み（ステージ1。両端の電柱で 0、中ほどで 1＝弛みの形 4t(1−t)×長さ）と線ごとの位相
  const wire = (a, b, w = 0.012, sag = 0.4, seg = 10) => { const W = B.wire, span = Math.min(1.3, Math.hypot(b[0] - a[0], b[2] - a[2]) / 16), ph = r() * 6.28; let prev = null, kp = 0; for (let i = 0; i <= seg; i++) { const t = i / seg, kk = 4 * t * (1 - t) * span * (sag > 0.05 ? 1 : 0.2), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
      if (prev) { const k = W.p.length / 3, nx = [p[0] * 2 - prev[0], p[1] * 2 - prev[1], p[2] * 2 - prev[2]]; W.p.push(...prev, ...prev, ...p, ...p); W.n.push(...p, ...p, ...nx, ...nx); W.s.push(-1, 1, -1, 1); W.w.push(w, w, w, w); W.k.push(kp, kk, ph, kp, kk, ph, kk, kk, ph, kk, kk, ph); W.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } prev = p; kp = kk; } };

  // ステージ5：街の部品（家・電柱・踏切など）は作っても捨てる（作る順や乱数を変えず、道だけを残す）。ここから下の街の部品は使い捨ての入れ物へ、stage5.js を呼ぶ前に空の入れ物へ戻す
  const KEEP5 = STAGE5 ? { p: B.p, f0: B.f0, f1: B.f1, fol: B.fol, dec: B.dec, gnd: B.gnd, wire: B.wire } : null;
  const KEEPX = XS && XS.replaceCity && !KC ? { p: B.p, f0: B.f0, f1: B.f1, fol: B.fol, dec: B.dec, wire: B.wire } : null;   // 新しいステージで街を置き換える時：街の部品は作って捨てる（S5 の KEEP5 と同じ流儀。地面と道は残す）
  if (KEEPX) { B.p = new Batch(); B.f0 = new Batch(); B.f1 = new Batch(); B.fol = new Batch(); B.dec = new Batch(); B.wire = { p: [], n: [], s: [], w: [], k: [], i: [] }; }
  if (STAGE5) { B.p = new Batch(); B.f0 = new Batch(); B.f1 = new Batch(); B.fol = new Batch(); B.dec = new Batch(); B.gnd = new Batch(); B.wire = { p: [], n: [], s: [], w: [], k: [], i: [] }; }
  // 修練の場（docs/118 §7）：ステージ5と同じく街の部品を作って捨てる（乱数・作る順は変えない）。地面と道は残す
  const KEEPD = DOJOBG ? { p: B.p, f0: B.f0, f1: B.f1, fol: B.fol, dec: B.dec, wire: B.wire, sg: B.sg } : null;
  if (DOJOBG) { B.p = new Batch(); B.f0 = new Batch(); B.f1 = new Batch(); B.fol = new Batch(); B.dec = new Batch(); B.wire = { p: [], n: [], s: [], w: [], k: [], i: [] }; if (B.sg) B.sg = new Batch(); }
  // ---- 地面と道 ----
  const GFULL = (() => { try { return new URLSearchParams(location.search).get('gndfull') === '1'; } catch (e) { return false; } })();
  const TRLEN = 300 - (300 % road.hm);   // 高低差：路面と地面は主人公について動く短い帯（main.js が road.hm の刻みで送る。頂点の高さは世界の z で決まるので帯が動いても地形は動かない）
  const DK = [0.34, 0.33, 0.36];
  { const gx0 = STAGE3 ? -5.6 : (KEEPX || KC) ? -5.95 : -400, gx1 = (KEEPX || KC) ? 5.95 : 400;   // KEEPX（街を置き換えるステージ）：地面は道の縁まで。外はステージが作る（S6 の谷の段々の町を覆わない）   // ステージ3：道の左（川の側）は stage3.js の土手と川。地面は道の右だけ
  // 道の下には地面を敷かない（docs/154 Q16、docs/132 §29）：道の 3cm 下の地面が、高低差の行の刻みの違い（地面 2m・道 road.hm/m）で線形の補間がずれ、数コマに 1 回、道の上に出て路面がまるごと灰色になった。道の縁の内 10cm だけ重ねる。?gndfull=1 で前
  const GQ = (xa, xb, za, zb) => { if (GFULL) { B.gnd.quad([xa, -0.03, za], [xb, -0.03, za], [xb, -0.03, zb], [xa, -0.03, zb], WH, [0.30, 0.29, 0.31]); return; } const E = wideX(3.1), L0 = Math.min(xb, -E), R0 = Math.max(xa, E);   /* 地面は広げた後の座標で敷く（道は後で wideX で ±5.6 へ広がる）＝道の縁の内 10cm */ if (xa < L0) B.gnd.quad([xa, -0.03, za], [L0, -0.03, za], [L0, -0.03, zb], [xa, -0.03, zb], WH, [0.30, 0.29, 0.31]); if (R0 < xb) B.gnd.quad([R0, -0.03, za], [xb, -0.03, za], [xb, -0.03, zb], [R0, -0.03, zb], WH, [0.30, 0.29, 0.31]); };
  if (TR_ON) { const zE = -TRLEN; for (let z = 60; z > zE; z -= 2) { const z1 = Math.max(zE, z - 2); if (TSUJI) { GQ(gx0, -5.95, z, z1); GQ(-5.95, gx1, z, z1); continue; }   /* ?tworld=1：道の縁で左右に分ける（P4・P5 の区間で左だけ畳む） */ GQ(gx0, gx1, z, z1); } }   // 高低差：2m ごとの行
  else GQ(gx0, 400, 60, -(opt.roadLen || 700)); }   // 縦切り：地面と道は繰り返さず長く敷く（街の区間だけを繰り返す）
  for (let z = 40; z > -(TR_ON ? TRLEN : (opt.roadLen || 260)); z -= road.hm) { if (z - road.hm < -66.9 && z > -73.1) { /* 踏切は別に敷く */ } if (TR_ON) { const m = Math.max(1, Math.ceil(road.hm / 1)); for (let j = 0; j < m; j++) { const za = z - road.hm * j / m, zb = z - road.hm * (j + 1) / m; B.road.quad([-3.2, 0, za], [3.2, 0, za], [3.2, 0, zb], [-3.2, 0, zb], [0, 1 - (j + 1) / m, 1, 1 - j / m]); } } else B.road.quad([-3.2, 0, z], [3.2, 0, z], [3.2, 0, z - road.hm], [-3.2, 0, z - road.hm], [0, 0, 1, 1]); }   // 高低差：1m ごとの行（絵の v を分ける）
  decal('tomare', -1.1, -58.5, 1.5, 3.4); decal('zebra', 0, -61.2, 5.0, 0.45); decal('manhole', 0.9, -9, 0.7, 0.7); decal('manhole', -0.6, -33, 0.7, 0.7); decal('manhole', 1.2, -51, 0.7, 0.7); decal('tomare', 1.1, 13, 1.5, 3.4);

  // ---- 建物 (A)：箱＋描いた正面。張り出し（庇・袖看板・日よけ・室外機）だけ立体 ----
  const lots = [];
  const bldA = (side, zc, fi, setback, tint) => {
    const f = AT.fronts[fi], w = f.wm, h = f.hm, D = 7.5 + r() * 2, xs = side * (3.25 + setback), xb = xs + side * D, x0 = Math.min(xs, xb), x1 = Math.max(xs, xb), z0 = zc - w / 2, z1 = zc + w / 2;
    const b = fb(f.tex), fu = uvc(f), sd = AT.sides[(r() * 2) | 0], su = uvc(sd, 2048, [0, 0, Math.min(1, D / sd.wm), 1]);
    const wallT = tint.map((v) => v * 0.92);
    // 正面
    if (side < 0) b.quad([x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], fu, tint, 1); else b.quad([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], fu, tint, 1);
    if (SGT && SGT.fr[fi]) { const R = SGT.fr[fi], uv = sgUV(SGT.cells['fr' + fi]), yb = h - R.y - R.h, yt = h - R.y, xf = side < 0 ? x1 + 0.04 : x0 - 0.04;   // 正面の看板の上へ 4cm 浮かせて貼る（絵の x は a→b の向き）
      if (side < 0) B.sg.quad([xf, yb, z1 - R.x], [xf, yb, z1 - R.x - R.w], [xf, yt, z1 - R.x - R.w], [xf, yt, z1 - R.x], uv, tint, 1); else B.sg.quad([xf, yb, z0 + R.x], [xf, yb, z0 + R.x + R.w], [xf, yt, z0 + R.x + R.w], [xf, yt, z0 + R.x], uv, tint, 1); }
    // 側面・背面
    B.p.quad([x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], side < 0 ? flip(su) : su, wallT, 1); B.p.quad([x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0], side < 0 ? su : flip(su), wallT, 1);
    if (side < 0) B.p.quad([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], WH, [0.5, 0.48, 0.5]); else B.p.quad([x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], WH, [0.5, 0.48, 0.5]);
    const gable = (f.kind === 'house') || (f.kind === 'shop') || (f.kind === 'shutter' && r() < 0.5);
    if (gable) {
      const xm = (x0 + x1) / 2, rh = 1.7 + r() * 0.5, ov = 0.45, ru = uvc(CELL.roof), sl = Math.hypot((x1 - x0) / 2 + ov, rh), dy = -ov * rh / ((x1 - x0) / 2);
      for (let z = z0 - 0.3; z < z1 + 0.3; z += 4) { const za = z, zb = Math.min(z + 4, z1 + 0.3), uu = [ru[0], ru[1], ru[0] + (ru[2] - ru[0]) * (zb - za) / 4, ru[3]];
        for (let k = 0; k < 2; k++) { const t0 = k / 2, t1 = (k + 1) / 2; const L = (t) => [x0 - ov + (xm - x0 + ov) * (1 - t), h + dy + (rh - dy) * (1 - t)], Rr = (t) => [x1 + ov - (x1 + ov - xm) * (1 - t), h + dy + (rh - dy) * (1 - t)];
          let a = L(t1), c = L(t0); B.p.quad([a[0], a[1], za], [a[0], a[1], zb], [c[0], c[1], zb], [c[0], c[1], za], uu, [0.9, 0.9, 0.95]);
          a = Rr(t1); c = Rr(t0); B.p.quad([a[0], a[1], zb], [a[0], a[1], za], [c[0], c[1], za], [c[0], c[1], zb], uu, [0.9, 0.9, 0.95]); } }
      for (const z of [z0, z1]) { const q = [[x0, h, z], [x1, h, z], [xm, h + rh, z], [xm, h + rh, z]]; if (z === z1) B.p.quad(q[0], q[1], q[2], q[3], WH, wallT.map((v) => v * 0.8)); else B.p.quad(q[1], q[0], q[2], q[3], WH, wallT.map((v) => v * 0.8)); }
      B.p.box(xm - 0.12, h + rh - 0.05, z0 - 0.35, xm + 0.12, h + rh + 0.12, z1 + 0.35, { all: WH }, [0.2, 0.22, 0.3]);   // 棟
      // 軒先の樋
      for (const sx of [x0 - ov, x1 + ov - 0.1]) B.p.box(sx, h + dy - 0.1, z0 - 0.3, sx + 0.1, h + dy, z1 + 0.3, { all: WH }, [0.55, 0.55, 0.6]);
    } else {
      B.p.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], WH, [0.34, 0.33, 0.37]);
      const pc = [0.62, 0.6, 0.62]; B.p.box(x0 - 0.08, h, z0 - 0.08, x1 + 0.08, h + 0.35, z0 + 0.12, { all: WH }, pc); B.p.box(x0 - 0.08, h, z1 - 0.12, x1 + 0.08, h + 0.35, z1 + 0.08, { all: WH }, pc); B.p.box(x0 - 0.08, h, z0, x0 + 0.12, h + 0.35, z1, { all: WH }, pc); B.p.box(x1 - 0.12, h, z0, x1 + 0.08, h + 0.35, z1, { all: WH }, pc);
      const tx = (x0 + x1) / 2 + (r() - 0.5) * 2, tz = zc + (r() - 0.5) * 2; B.p.box(tx - 1.1, h, tz - 0.9, tx + 1.1, h + 2.0, tz + 0.9, { all: WH }, [0.5, 0.49, 0.53]);   // 塔屋
      B.p.cyl(tx + 2, h + 0.5, tz, 0.55, 0.55, 1.2, 10, WH, [0.72, 0.7, 0.66]); for (const ox of [-0.4, 0.4]) B.p.box(tx + 2 + ox - 0.04, h, tz - 0.04, tx + 2 + ox + 0.04, h + 0.5, tz + 0.04, { all: WH }, [0.3, 0.3, 0.34]);   // 高架水槽
      if (r() < 0.7) { const ax = xs + side * 0.6; B.p.box(ax - 0.03, h, zc - 0.03, ax + 0.03, h + 3.2, zc + 0.03, { all: WH }, [0.3, 0.3, 0.34]); for (let k = 0; k < 5; k++) B.p.box(ax - 0.5 + k * 0.05, h + 2.2 + k * 0.2, zc - 0.015, ax + 0.5 - k * 0.05, h + 2.23 + k * 0.2, zc + 0.015, { all: WH }, [0.3, 0.3, 0.34]); }   // アンテナ
    }
    // 張り出し
    const out = (d) => xs - side * d;
    if (f.kind === 'shop') { const y0 = 3.05, y1 = 2.5, d = 1.3, au = uvc(CELL.awning); for (let z = z0 + 0.4; z < z1 - 0.5; z += 2) { const zb = Math.min(z + 2, z1 - 0.4); const A = [[xs, y0, z], [xs, y0, zb], [out(d), y1, zb], [out(d), y1, z]]; if (side < 0) { B.p.quad(A[3], A[2], A[1], A[0], au, [1, 1, 1]); B.p.quad(A[0], A[1], A[2], A[3], au, [0.7, 0.7, 0.75]); } else { B.p.quad(A[0], A[1], A[2], A[3], au, [1, 1, 1]); B.p.quad(A[3], A[2], A[1], A[0], au, [0.7, 0.7, 0.75]); } } }
    if (f.kind !== 'house' && f.kind !== 'apart') { const si = (r() * 6) | 0, su2 = uvc(CELL['sleeve' + si]), zz = zc + (r() - 0.5) * (w - 2), y0 = 3.3 + r() * 0.8, xa = Math.min(xs, out(0.75)) + (side < 0 ? 0.15 : 0), xbb = xa + 0.6;
      if (SGT) { const s3 = sgUV(SGT.cells['sleeve' + si]); B.p.box(xa, y0, zz - 0.07, xbb, y0 + 1.6, zz + 0.07, { all: WH }, [0.25, 0.25, 0.3]); B.sg.quad([xa, y0, zz + 0.075], [xbb, y0, zz + 0.075], [xbb, y0 + 1.6, zz + 0.075], [xa, y0 + 1.6, zz + 0.075], s3, [1, 1, 1], 1); B.sg.quad([xbb, y0, zz - 0.075], [xa, y0, zz - 0.075], [xa, y0 + 1.6, zz - 0.075], [xbb, y0 + 1.6, zz - 0.075], s3, [1, 1, 1], 1); }
      else B.p.box(xa, y0, zz - 0.07, xbb, y0 + 1.6, zz + 0.07, { pz: su2, nz: su2, all: WH }, { all: [0.25, 0.25, 0.3], pz: [1, 1, 1], nz: [1, 1, 1] }, { pz: 1, nz: 1 }); }
    if ((f.kind === 'shop' || f.kind === 'shutter' || f.kind === 'izakaya') && r() < 0.45) { const vz = z0 + 0.7 + r() * 0.5, vn = r() < 0.5 ? 'vendA' : 'vendB', vu = uvc(CELL[vn]); const xa = Math.min(xs, out(0.72)), xbb = Math.max(xs, out(0.72)), vc = vn === 'vendA' ? [0.5, 0.56, 0.62] : [0.62, 0.58, 0.54];
      B.p.box(xa, 0, vz - 0.5, xbb, 1.83, vz + 0.5, side < 0 ? { px: vu, all: WH } : { nx: vu, all: WH }, { all: vc, px: [1, 1, 1], nx: [1, 1, 1] }, side < 0 ? { px: 1 } : { nx: 1 }); lights.push({ kind: 'vend', p: [out(1.15), 1.15, vz] }); }
    if (r() < 0.7) { const az = z1 - 0.9 - r() * 1.5, xa = Math.min(xs, out(0.35)), xbb = Math.max(xs, out(0.35)), au = uvc(CELL.acFront); B.p.box(xa, 0.1, az - 0.4, xbb, 0.7, az + 0.4, side < 0 ? { px: au, all: WH } : { nx: au, all: WH }, { all: [0.78, 0.77, 0.74], px: [1, 1, 1], nx: [1, 1, 1] }); }
    B.p.box(Math.min(xs, out(0.3)), h - 0.02, z0 - 0.1, Math.max(xs, out(0.3)), h + 0.12, z1 + 0.1, { all: WH }, [0.45, 0.44, 0.5]);   // 軒
    lots.push({ side, zc, w, h, xs, kind: f.kind, D });
    if (f.kind === 'shop' || f.kind === 'izakaya' || f.kind === 'clinic') lights.push({ kind: f.kind, p: [out(1.0), 1.5, zc] });
    return { xs, out, z0, z1, f };
  };
  // (B) glTF の建物（bpy で作った立体。面取り・窓の彫り込み・瓦・焼いた AO）
  const bldB = (side, zc, bi, setback, tint) => {
    const src = glb.houses[bi % glb.houses.length], w = src.w, xs = side * (3.25 + setback);
    const m = new THREE.Matrix4().makeRotationY(side < 0 ? Math.PI / 2 : -Math.PI / 2).setPosition(xs, 0, zc); const ox = r() * 7, oy = r() * 3; B.p.addGeometry(src.geo, m, uvc(CELL.wallPlain), tint.map((v) => v * 1.25), 0, { sx: 8.6, sy: 6.9 }); if (src.lit) B.p.addGeometry(src.lit, m, uvc(CELL.room), [1.1, 1.1, 1.1], 1, { sx: 3.6, sy: 3.0 });
    lots.push({ side, zc, w, h: 6, xs, kind: 'glb', D: src.d }); return { xs, out: (d) => xs - side * d, z0: zc - w / 2, z1: zc + w / 2, f: { kind: 'house', wm: w } };
  };

  const used = { '-1': [], '1': [] };
  const plan = (side, seed) => {
    const rr = mulberry(seed); let z = 26; const recent = [], other = used[-side] || [];
    while (z > -158) {
      if (z < -62 && z > -77) { z = -77.5; continue; }   // 踏切
      const gap = rr() < (side > 0 ? 0.20 : 0.14) && z < 14 && !(z < -50 && z > -62);
      if (gap) { const gw = 5 + rr() * 5; yard(side, z - gw / 2, gw, rr); z -= gw + 0.4; continue; }
      let fi, tries = 0; do { fi = (rr() * 8) | 0; if (z < -44 && z > -62 && rr() < 0.7) fi = [3, 4, 5, 7][(rr() * 4) | 0]; else if (ST.pref && !ST.pref.includes(fi) && rr() < 0.6) fi = ST.pref[(rr() * ST.pref.length) | 0]; } while ((recent.includes(fi) || other.slice(-2).includes(fi)) && ++tries < 30); recent.push(fi); if (recent.length > 3) recent.shift(); used[side].push(fi);
      const fw = AT.fronts[fi].wm; if (z - fw < -62 && z > -62) { z = -62; continue; }
      const kind = AT.fronts[fi].kind, setback = (kind === 'house' || kind === 'apart') ? (rr() < 0.5 ? 1.5 + rr() * 0.8 : 0.25) : 0.1 + rr() * 0.25;
      const tint = [(0.92 + rr() * 0.14) * ST.tint[0], (0.92 + rr() * 0.12) * ST.tint[1], (0.92 + rr() * 0.14) * ST.tint[2]];
      const useB = opt.b && glb && (opt.a ? (z < 6 && z > -30 && (kind === 'house')) : true);
      const L = useB ? bldB(side, z - (useB ? glb.houses[fi % glb.houses.length].w : fw) / 2, fi, Math.min(setback, 0.4) + 0.2, tint) : bldA(side, z - fw / 2, fi, setback, tint);
      const zc = (L.z0 + L.z1) / 2, wv = L.z1 - L.z0;
      // 敷地の小物
      if (setback > 1.2 && !useB) { const xw = side * 3.3, bu = uvc(CELL.block, 2048, [0, 0, Math.min(1, (wv - 1.4) / 8), 1]); const xa = Math.min(xw, xw + side * 0.13), xbb = Math.max(xw, xw + side * 0.13);
        B.p.box(xa, 0, L.z0 + 1.4, xbb, 1.45, L.z1, { px: bu, nx: bu, all: WH }, { all: [0.66, 0.65, 0.66], px: [1, 1, 1], nx: [1, 1, 1] });
        card('hedge', xw + side * 0.5, 0.9, zc + 0.7, wv - 1.6, 1.3, 'z', [0.9, 1, 0.9]); if (rr() < 0.7) tree(xw + side * (1.0 + rr() * 0.5), L.z0 + 2 + rr() * (wv - 4), 0.9 + rr() * 0.5, [0.85 + rr() * 0.3, 0.95, 0.85]); }
      else { if (rr() < 0.75) card('pots', L.out(0.28), 0, zc + (rr() - 0.5) * (wv - 3.4), 3, 1.5, 'z'); if (rr() < 0.45) card('bike', L.out(0.4), 0, L.z0 + 1.2 + rr() * 2, 1.8, 1.15, 'z', [0.9, 0.9, 1]); }
      card('weeds', side * 3.22, 0, zc, 4, 0.5 + rr() * 0.4, 'z', [0.8, 0.9, 0.8]);
      z -= wv + (rr() < 0.3 ? 0.9 + rr() * 0.8 : 0.12);
    }
    zEnd[side] = z;
  };
  const zEnd = {};
  const yards = [];
  const yard = (side, zc, gw, rr) => {   // 空き地・駐車場：網の柵、木、雑草
    yards.push({ side, zc, gw });
    const x = side * 3.3; for (let z = zc - gw / 2; z < zc + gw / 2 - 0.1; z += 4) card('fence', x, 0, z + Math.min(4, zc + gw / 2 - z) / 2, Math.min(4, zc + gw / 2 - z), 1.6, 'z', [1, 1, 1], [0, 0, Math.min(1, (zc + gw / 2 - z) / 4), 1]);
    tree(x + side * (3 + rr() * 3), zc + (rr() - 0.5) * gw * 0.5, 1.2 + rr() * 0.6); if (rr() < 0.6) tree(x + side * (6 + rr() * 3), zc + (rr() - 0.5) * gw, 1.5);
    for (let k = 0; k < 3; k++) card('weeds', x + side * (0.3 + k * 1.5), 0, zc + (rr() - 0.5) * gw * 0.6, 4, 0.7 + rr() * 0.5, k % 2 ? 'x' : 'z', [0.85, 0.95, 0.8]);
    B.p.quad([Math.min(x, x + side * 14), 0.005, zc + gw / 2], [Math.max(x, x + side * 14), 0.005, zc + gw / 2], [Math.max(x, x + side * 14), 0.005, zc - gw / 2], [Math.min(x, x + side * 14), 0.005, zc - gw / 2], WH, [0.42, 0.41, 0.43]);
  };
  if (STAGE3) { plan(1, 202 + ST.off); zEnd[-1] = zEnd[1]; } else { plan(-1, 101 + ST.off); plan(1, 202 + ST.off); }   // ステージ3：道の左は川（家を建てない）

  // ---- 電柱と電線 ----
  const poles = [];
  const pole = (x, z, o = {}) => {
    const pu = uvc(CELL.pole), H = o.h ?? 9.6, side = Math.sign(x); B.p.cyl(x, 0, z, 0.17, 0.12, H, 8, pu, [0.86, 0.85, 0.86]);
    if (o.stripe !== false) B.p.cyl(x, 0, z, 0.19, 0.185, 1.2, 8, uvc(CELL.stripe), [1, 1, 1]);
    const arm = (y, hw) => B.p.box(x - hw, y, z - 0.05, x + hw, y + 0.09, z + 0.05, { all: WH }, [0.45, 0.45, 0.5]);
    if (!o.small) { arm(8.75, 1.0); arm(7.85, 0.75); for (const ox of [-0.8, -0.25, 0.5]) B.p.cyl(x + ox, 8.84, z, 0.04, 0.03, 0.16, 5, WH, [0.8, 0.8, 0.84]); }
    if (o.trans) { B.p.cyl(x - side * 0.42, 6.6, z, 0.3, 0.3, 0.85, 10, WH, [0.55, 0.57, 0.62]); B.p.box(x - side * 0.6, 6.5, z - 0.3, x, 6.58, z + 0.3, { all: WH }, [0.4, 0.4, 0.45]); B.p.cyl(x - side * 0.42, 7.45, z, 0.05, 0.03, 0.2, 5, WH, [0.85, 0.85, 0.9]); }
    if (o.ad === true) { const au = uvc(CELL.poleAd); if (SGT) { B.p.box(x - 0.24, 1.7, z + 0.17, x + 0.24, 2.6, z + 0.19, { all: WH }, [0.9, 0.9, 0.88]); B.sg.quad([x - 0.24, 1.7, z + 0.195], [x + 0.24, 1.7, z + 0.195], [x + 0.24, 2.6, z + 0.195], [x - 0.24, 2.6, z + 0.195], sgUV(SGT.cells.poleAd)); } else B.p.box(x - 0.24, 1.7, z + 0.17, x + 0.24, 2.6, z + 0.19, { pz: au, all: WH }, [1, 1, 1]); }
    if (o.lamp) { const lx = x - side * 1.3; B.p.box(Math.min(x, lx), 6.25, z - 0.03, Math.max(x, lx), 6.31, z + 0.03, { all: WH }, [0.5, 0.5, 0.55]); B.p.box(lx - 0.22, 6.12, z - 0.1, lx + 0.22, 6.25, z + 0.1, { ny: GL, all: WH }, { all: [0.6, 0.6, 0.65], ny: [1, 0.93, 0.78] }, { ny: 1.6 }); lights.push({ kind: 'lamp', p: [lx, 6.05, z] }); }
    if (o.sign) { const sx = x - side * 0.05, su = uvc(CELL[o.sign]); B.p.box(sx - 0.3, 2.75, z + 0.2, sx + 0.3, 3.35, z + 0.22, { pz: su, all: WH }, [1, 1, 1]); }
    poles.push({ x, z, H, small: o.small });
  };
  const LP = [10, -6, -22, -38, -52, -63.2, -78.5, -94, -110, -126, -142];
  LP.forEach((z, i) => pole(-2.95, z, { trans: i % 3 === 1, lamp: i % 2 === 0, ad: i === 0 || i === 3, sign: i === 2 ? 'sgStop' : i === 4 ? 'sg30' : i === 0 ? 'sg30' : null }));
  const RP = [18, -14, -46, -86, -118]; RP.forEach((z, i) => pole(2.95, z, { small: true, h: 7.6, lamp: true, ad: i % 2 === 0, stripe: false, sign: i === 1 ? 'sgStop' : null }));
  for (let i = 0; i < LP.length - 1; i++) { const a = LP[i], b = LP[i + 1], x = -2.95;
    for (const ox of [-0.8, -0.25, 0.5]) wire([x + ox, 8.98, a], [x + ox, 8.98, b], 0.014, 0.35 + r() * 0.15);
    for (const ox of [-0.55, 0.45]) wire([x + ox, 7.94, a], [x + ox, 7.94, b], 0.012, 0.4 + r() * 0.2);
    wire([x + 0.2, 6.5, a], [x + 0.2, 6.5, b], 0.034, 0.55); wire([x + 0.22, 6.1, a], [x + 0.22, 6.1, b], 0.016, 0.6); wire([x - 0.2, 5.75, a], [x - 0.2, 5.75, b], 0.012, 0.5);
    // 引き込み線：近くの建物の軒へ
    for (const L of lots) if (Math.abs(L.zc - a) < 9 && r() < 0.8) wire([x, 7.6, a], [L.xs, Math.min(L.h - 0.3, 6.2), L.zc + (r() - 0.5) * 2], 0.008, 0.25 + r() * 0.2, 6);
  }
  // 縦切り：区間を繰り返すとき、最後の電柱から次の区間の最初の電柱へ電線を渡す（継ぎ目で電線が切れない）
  const PERIOD = 26 - Math.min(zEnd[-1], zEnd[1]) + 0.3;
  if (opt.wrap) { const a = LP[LP.length - 1], b = LP[0] - PERIOD, x = -2.95; for (const ox of [-0.8, -0.25, 0.5]) wire([x + ox, 8.98, a], [x + ox, 8.98, b], 0.014, 0.45); for (const ox of [-0.55, 0.45]) wire([x + ox, 7.94, a], [x + ox, 7.94, b], 0.012, 0.5); wire([x + 0.2, 6.5, a], [x + 0.2, 6.5, b], 0.034, 0.7);
    const c = RP[RP.length - 1], d = RP[0] - PERIOD; wire([2.95, 7.4, c], [2.95, 7.4, d], 0.012, 0.9); wire([2.95, 6.9, c], [2.95, 6.9, d], 0.02, 1.0); }
  for (let i = 0; i < RP.length - 1; i++) { wire([2.95, 7.4, RP[i]], [2.95, 7.4, RP[i + 1]], 0.012, 0.7); wire([2.95, 6.9, RP[i]], [2.95, 6.9, RP[i + 1]], 0.02, 0.8); }
  RP.forEach((z) => { let best = LP[0]; for (const l of LP) if (Math.abs(l - z) < Math.abs(best - z)) best = l; wire([2.95, 7.3, z], [-2.95, 7.9, best], 0.012, 0.25, 8); wire([2.95, 6.8, z], [-2.95, 6.4, best], 0.016, 0.3, 8); });

  // ---- 踏切 ----
  if (!STAGE3) { const tu = uvc(CELL.track), bal = uvc(CELL.track, 2048, [0, 0.36, 1, 0.74]);   // ステージ3：踏切は無い（鉄橋が道の上を渡る。stage3.js）
    for (let x = -120; x < 120; x += 3) { for (const z of [-68.0, -70.5]) B.p.quad([x, 0.04, z], [x + 3, 0.04, z], [x + 3, 0.04, z - 1.5], [x, 0.04, z - 1.5], tu, [1, 1, 1], 1);
      for (const [za, zb] of [[-66.6, -68.0], [-69.5, -70.5], [-72.0, -73.4]]) B.p.quad([x, 0.03, za], [x + 3, 0.03, za], [x + 3, 0.03, zb], [x, 0.03, zb], bal, [0.95, 0.95, 0.95]); }
    const pk = uvc(CELL.plank); for (let x = -3; x < 3; x += 2) for (const [za, zb] of [[-66.6, -68.25], [-68.25 - 1.0, -70.75], [-71.75, -73.4]]) B.p.quad([x, 0.065, za], [x + 2, 0.065, za], [x + 2, 0.065, zb], [x, 0.065, zb], pk, [1, 1, 1]);
    for (const z of [-68.2, -69.27, -70.7, -71.77]) B.p.box(-3, 0.04, z - 0.035, 3, 0.085, z + 0.035, { all: WH }, [0.75, 0.68, 0.66]);
    const sig = (x, z, face) => { const su = uvc(CELL.stripe); B.p.cyl(x, 0, z, 0.07, 0.07, 4.3, 8, [su[0], su[1], su[2], su[3]], [1, 1, 1]);
      card('xbuck', x, 3.2, z + face * 0.09, 1.3, 1.3, 'x'); const lu = uvc(CELL.lampR), lo = uvc(CELL.lampOff);
      B.p.box(x - 0.62, 2.35, z - 0.05, x + 0.62, 2.75, z + 0.05, { all: WH }, [0.1, 0.1, 0.12]);
      lights.push({ kind: 'cross', p: [x - 0.36, 2.55, z + face * 0.3] });
      for (const [ox, u, em] of [[-0.36, lu, 2.2], [0.36, lo, 0]]) { if (face > 0) B.p.quad([x + ox - 0.17, 2.38, z + 0.06], [x + ox + 0.17, 2.38, z + 0.06], [x + ox + 0.17, 2.72, z + 0.06], [x + ox - 0.17, 2.72, z + 0.06], u, [1, 1, 1], em); else B.p.quad([x + ox + 0.17, 2.38, z - 0.06], [x + ox - 0.17, 2.38, z - 0.06], [x + ox - 0.17, 2.72, z - 0.06], [x + ox + 0.17, 2.72, z - 0.06], u, [1, 1, 1], em); }
      B.p.box(x - 0.16, 0.7, z - 0.16, x + 0.16, 1.35, z + 0.16, { all: WH }, [0.2, 0.2, 0.24]);
      // 上がった遮断かん
      const dir = -Math.sign(x), L = 4.6, an = 1.36, ex = Math.cos(an) * L * dir, ey = Math.sin(an) * L; const m = new THREE.Matrix4().makeRotationZ(dir > 0 ? an : Math.PI - an).setPosition(x, 1.05, z + face * 0.2);
      const bg = new THREE.BoxGeometry(L, 0.07, 0.07); bg.translate(L / 2, 0, 0); const cols = new Float32Array(bg.attributes.position.count * 3); for (let i = 0; i < bg.attributes.position.count; i++) { const s = Math.floor(bg.attributes.position.getX(i) / 0.45 + 0.01) % 2; cols.set(s ? [0.88, 0.72, 0.22] : [0.13, 0.13, 0.15], i * 3); } bg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const seg = new THREE.BoxGeometry(L, 0.07, 0.07, 10, 1, 1); seg.translate(L / 2, 0, 0); const c2 = new Float32Array(seg.attributes.position.count * 3); const ni = seg.toNonIndexed(); const cc = new Float32Array(ni.attributes.position.count * 3); for (let i = 0; i < ni.attributes.position.count; i += 3) { const cx = (ni.attributes.position.getX(i) + ni.attributes.position.getX(i + 1) + ni.attributes.position.getX(i + 2)) / 3; const s = Math.floor(cx / 0.46) % 2; for (let k = 0; k < 3; k++) cc.set(s ? [0.88, 0.72, 0.22] : [0.13, 0.13, 0.15], (i + k) * 3); } ni.setAttribute('color', new THREE.BufferAttribute(cc, 3)); B.p.addGeometry(ni, m, WH);
    };
    sig(-3.05, -65.9, 1); sig(3.05, -74.1, -1);
    for (const z of [-66.45, -73.55]) for (const s of [-1, 1]) for (let x = 3.9; x < 60; x += 4) card('fence', s * (x + 2), 0, z, 4, 1.3, 'x', [0.9, 0.9, 0.95]);
    // 架線柱と架線
    for (const x of [-16, 13, 44, -48]) { for (const z of [-66.9, -73.1]) B.p.box(x - 0.12, 0, z - 0.12, x + 0.12, 7.2, z + 0.12, { all: WH }, [0.36, 0.38, 0.42]); B.p.box(x - 0.1, 6.6, -73.1, x + 0.1, 6.85, -66.9, { all: WH }, [0.36, 0.38, 0.42]); B.p.box(x - 0.06, 7.1, -73.1, x + 0.06, 7.2, -66.9, { all: WH }, [0.36, 0.38, 0.42]); }
    const cx = [-110, -48, -16, 13, 44, 110]; for (let i = 0; i < cx.length - 1; i++) for (const z of [-68.75, -71.25]) { wire([cx[i], 6.5, z], [cx[i + 1], 6.5, z], 0.02, 0.5, 12); wire([cx[i], 5.6, z], [cx[i + 1], 5.6, z], 0.014, 0.08, 6); for (let k = 1; k < 6; k++) { const t = k / 6, xx = cx[i] + (cx[i + 1] - cx[i]) * t; wire([xx, 6.5 - 0.5 * 4 * t * (1 - t), z], [xx, 5.6 - 0.08 * 4 * t * (1 - t), z], 0.008, 0, 1); } }
  }

  // ---- 代役の人物（単純な立ち姿。逆光の縁と黄色のマフラーだけ） ----
  if (opt.fig) { const fx = 0.5, fz = -7.5, navy = [0.12, 0.14, 0.26]; B.p.cyl(fx - 0.1, 0, fz, 0.07, 0.09, 0.82, 8, WH, [0.1, 0.1, 0.16]); B.p.cyl(fx + 0.1, 0, fz, 0.07, 0.09, 0.82, 8, WH, [0.1, 0.1, 0.16]);
    B.p.cyl(fx, 0.8, fz, 0.19, 0.2, 0.56, 10, WH, navy); B.p.cyl(fx, 1.36, fz, 0.2, 0.09, 0.1, 10, WH, navy); B.p.cyl(fx - 0.25, 0.82, fz, 0.05, 0.06, 0.55, 6, WH, [0.85, 0.85, 0.88]); B.p.cyl(fx + 0.25, 0.82, fz, 0.05, 0.06, 0.55, 6, WH, navy);
    const hg = new THREE.SphereGeometry(0.115, 12, 10), m = new THREE.Matrix4().makeScale(1, 1.1, 1).setPosition(fx, 1.56, fz); B.p.addGeometry(hg, m, WH, [0.16, 0.12, 0.14]);
    B.p.box(fx - 0.14, 1.38, fz - 0.14, fx + 0.14, 1.47, fz + 0.14, { all: WH }, [0.92, 0.68, 0.12]); B.p.box(fx - 0.03, 0.95, fz + 0.13, fx + 0.07, 1.42, fz + 0.16, { all: WH }, [0.92, 0.68, 0.12]);
    B.p.box(fx - 0.05, 1.55, fz + 0.1, fx + 0.03, 1.8, fz + 0.16, { all: WH }, [0.14, 0.1, 0.12]); }

  // ---- (B) の小物：glTF（室外機・自販機の箱・プロパンのボンベなど） ----
  if (opt.b && glb && glb.props.length) { const rr = mulberry(77); for (const L of lots) { if (rr() < 0.5) continue; const pr = glb.props[(rr() * glb.props.length) | 0]; const x = L.xs - L.side * 0.4, z = L.zc + (rr() - 0.5) * (L.w - 2); const m = new THREE.Matrix4().makeRotationY(L.side < 0 ? Math.PI / 2 : -Math.PI / 2).setPosition(x, 0, z); B.p.addGeometry(pr.geo, m, WH); } }

  // ---- 夜の物（縦切りでは常に作る。ネオンの板は夜だけ見せる＝main.js）：信号機・ネオンの袖看板。乱数は別の種＝街の形は夕方と同じ ----
  let neonTex = null;
  if (opt.night) {
    const rn = mulberry(31337); neonTex = makeNeon(); B.neon = new Batch();
    // 信号機（踏切の手前の交差点。車の灯は赤、歩行者の灯も赤）。横型：左から青・黄・赤
    { const x = 3.05, z = -60.4, dk = [0.16, 0.16, 0.19];
      B.p.cyl(x, 0, z, 0.1, 0.09, 5.4, 8, WH, [0.55, 0.55, 0.58]); B.p.box(0.9, 5.02, z - 0.04, x, 5.1, z + 0.04, { all: WH }, [0.5, 0.5, 0.54]);
      B.p.box(0.85, 4.72, z - 0.13, 2.25, 5.12, z + 0.13, { all: WH }, dk);
      [[1.12, [0.10, 0.22, 0.2], 0], [1.55, [0.25, 0.2, 0.08], 0], [1.98, [1.0, 0.10, 0.06], 2.2]].forEach(([cx, c, em]) => {
        B.p.quad([cx - 0.15, 4.77, z + 0.135], [cx + 0.15, 4.77, z + 0.135], [cx + 0.15, 5.07, z + 0.135], [cx - 0.15, 5.07, z + 0.135], GL, c, em);
        B.p.box(cx - 0.17, 5.07, z + 0.13, cx + 0.17, 5.10, z + 0.36, { all: WH }, dk); });   // 庇
      B.p.box(x - 0.42, 2.3, z - 0.18, x - 0.12, 2.95, z + 0.18, { all: WH }, dk);
      B.p.quad([x - 0.425, 2.36, z - 0.15], [x - 0.425, 2.36, z + 0.15], [x - 0.425, 2.62, z + 0.15], [x - 0.425, 2.62, z - 0.15], GL, [1.0, 0.12, 0.08], 2.4);
      lights.push({ kind: 'signal', p: [1.98, 4.9, z + 0.5] }, { kind: 'walk', p: [x - 0.7, 2.5, z] }); }
    // ネオンと電飾の袖看板：店と雑居の軒に。通りに直交して両面
    let k = 0;
    for (const L of lots) { if (L.kind === 'house' || L.kind === 'glb' || L.zc < -160 || L.zc > 12) continue; if (rn() < (L.kind === 'apart' ? 0.65 : 0.25)) continue;
      const nuv = (c) => [(c.x + 0.5) / NEON.W, (c.y + 0.5) / NEON.H, (c.x + c.w - 0.5) / NEON.W, (c.y + c.h - 0.5) / NEON.H], cell = NEON.cells[(k++ * 5 + 2) % NEON.cells.length], uv = nuv(cell), zz = L.zc + (rn() < 0.5 ? -1 : 1) * (L.w / 2 - 0.55), y0 = 3.4 + rn() * 1.4, out = (d) => L.xs - L.side * d;
      const xa = Math.min(out(0.15), out(0.75)), xb = Math.max(out(0.15), out(0.75));
      B.neon.box(xa, y0, zz - 0.06, xb, y0 + 2.2, zz + 0.06, { pz: uv, nz: uv, all: nuv(NEON.dark) }, { all: [1, 1, 1] }, { pz: 1, nz: 1 });
      B.p.box(Math.min(L.xs, out(0.2)), y0 + 1.9, zz - 0.02, Math.max(L.xs, out(0.2)), y0 + 1.95, zz + 0.02, { all: WH }, [0.3, 0.3, 0.34]);
      lights.push({ kind: 'neon', p: [out(0.45), y0 + 1.1, zz], col: cell.col }); }
  }

  // ---- 材質とメッシュ ----
  if (KC) keepSide(B, KC, lots, yards, poles, lights);   // S6：谷側の家と踏切を落とし、山側を擁壁の上へ（docs/147）
  // ---- ステージ1（docs/87 §5.1・§9、docs/78 §26）：祭りの幟・洗濯物・風鈴（揺れる物）。?stage=1 の時だけ。乱数は別の種＝街の形は変えない ----
  let s5 = null;
  if (STAGE5) { B.p = KEEP5.p; B.f0 = KEEP5.f0; B.f1 = KEEP5.f1; B.fol = KEEP5.fol; B.dec = KEEP5.dec; B.gnd = KEEP5.gnd; B.wire = KEEP5.wire; B.neon = new Batch();   // 街の部品を捨てる（上の入れ物は空のまま）。防波堤と灯台を作る
    poles.length = 0; lights.length = 0; lots.length = 0; yards.length = 0; s5 = buildStage5({ B, WH, GL, mulberry, WIDE, Batch, period: PERIOD }); }
  let sD = null;
  if (DOJOBG) { Object.assign(B, KEEPD); if (!KEEPD.sg) delete B.sg; if (B.neon) B.neon = new Batch(); poles.length = 0; lights.length = 0; lots.length = 0; yards.length = 0;
    sD = buildDojoBg({ B, WH, GL, WIDE, card: (...a) => card(...a), lights, period: PERIOD }); }
  let sX = null; if (XS) { if (KEEPX) { Object.assign(B, KEEPX); if (B.neon) B.neon = new Batch(); poles.length = 0; lights.length = 0; lots.length = 0; yards.length = 0; }
    sX = XS.build({ B, lots, yards, poles, WH, GL, CELL, uvc, AT, fb, mulberry, WIDE, Batch, period: PERIOD, card: (...a) => card(...a), tree: (...a) => tree(...a), lights, terrain: window.RIDE && window.RIDE.terrain }); }   // 新しいステージ（docs/137 §2.7.1）。build は { stat, attach(root, mats) } を返す
  let s1 = null; if (NOON && !DOJOBG) s1 = buildStage1({ B, lots, yards, poles, WH, mulberry, WIDE });
  let tsX = null; if (EYE) {   // 共通の街の部品を捨てる（STAGE5 と同じ形。家・電柱・電線・看板・路面の貼り絵）。区間は宙の欠片、部品は欠片の上の面（eye.js）
    for (const k of ['f0', 'f1', 'p', 'fol', 'dec', 'neon', 'gnd']) B[k] = new Batch(); B.wire = { p: [], n: [], s: [], w: [], k: [], i: [] }; delete B.sg; delete B.s6; poles.length = 0; lights.length = 0; lots.length = 0; yards.length = 0;
    for (const k of ['t2', 't3', 't4', 't5']) B[k] = new Batch(); stat.eye = buildEyeWorld({ B, period: PERIOD }); tsX = { m3: paintMat(EYE_TEX) }; }
  else if (TSUJI) { B.t2 = new Batch(); buildStage2({ B: { p: B.t2 }, lots, yards, poles, WH, GL, mulberry, WIDE, card: () => {}, tree: () => {} });   // P2 の重ね：S2 のアーケード（街の入れ物には足さない。参道の木は街の葉の入れ物へ書くので描かない）
    const st = tsujiStairs(Batch, TSST); B.t3 = st.batch; tsX = { m3: st.mat };
    // P4：S3 の川沿い。buildStage3 は B.p に、木と札（card・tree）は街の B.fol・B.p に書くので、入れ物を一時に差し替えて取り出し、道の左（x＜0）だけを残す
    const keep = (b, f) => { const P = b.p, I = b.i, out = []; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, e = I[t + 1] * 3, c = I[t + 2] * 3; if (f((P[a] + P[e] + P[c]) / 3, (P[a + 2] + P[e + 2] + P[c + 2]) / 3)) out.push(I[t], I[t + 1], I[t + 2]); } b.i = out; return b; };
    const sv = { p: B.p, fol: B.fol, f0: B.f0, f1: B.f1 }; B.p = new Batch(); B.fol = new Batch(); B.f0 = new Batch(); B.f1 = new Batch();
    buildStage3({ B, lots, yards, poles, WH, GL, CELL, uvc, mulberry, WIDE, card: (...a) => card(...a), tree: (...a) => tree(...a), lights: [], Batch, period: PERIOD });
    B.t4 = keep(B.p, (x) => x < 0); B.t4f = keep(B.fol, (x) => x < 0 && !(x < -18 && x > -40));   /* ねぐらの木（S3 の x −24〜−30）は P4 では川の上に浮くので抜く */ Object.assign(B, sv);
    { // P4 の右：土手の道にする（道の右の町は main.js が 2.8m 下げる）。路肩から草の法面を 2.8m 下へ、路肩にガードレール（12m ごとの柱）
      const iv = (x) => x - WIDE.add;   /* 広げる前の x（t4 は後で wideX で道の外へ広げる） */
      const Z0t = 27, Z1t = 25 - PERIOD, DY = -2.8, GR = [0.15, 0.24, 0.09], GR2 = [0.12, 0.20, 0.08];
      for (let z = Z0t; z > Z1t; z -= 6) { const za = z, zb = Math.max(Z1t, z - 6), c = ((Z0t - z) / 6) % 2 ? GR : GR2;
        B.t4.quad([iv(5.7), 0.0, za], [iv(5.7), 0.0, zb], [iv(8.6), DY, zb], [iv(8.6), DY, za], WH, c); B.t4.quad([iv(5.7), 0.0, zb], [iv(5.7), 0.0, za], [iv(8.6), DY, za], [iv(8.6), DY, zb], WH, c);
        B.t4.quad([iv(5.55), 0.0, za], [iv(5.55), 0.0, zb], [iv(5.7), 0.0, zb], [iv(5.7), 0.0, za], WH, [0.42, 0.42, 0.40]); B.t4.quad([iv(5.55), 0.0, zb], [iv(5.55), 0.0, za], [iv(5.7), 0.0, za], [iv(5.7), 0.0, zb], WH, [0.42, 0.42, 0.40]); }
      for (let z = Z0t - 1; z > Z1t; z -= 4) B.t4.box(iv(5.78), 0, z - 0.06, iv(5.9), 0.75, z + 0.06, { all: WH }, [0.62, 0.62, 0.6]);
      for (let z = Z0t; z > Z1t; z -= 12) B.t4.box(iv(5.74), 0.55, Math.max(Z1t, z - 12), iv(5.8), 0.72, z, { all: WH }, [0.86, 0.86, 0.84]); }
    // P5：S5 の浜。防波堤・テトラ・街灯・鳥居（B.p）の道の左だけ。海は main.js が足す
    B.p = new Batch(); buildStage5({ B, WH, GL, mulberry, WIDE, Batch, period: PERIOD }); B.t5 = B.p; B.p = sv.p;   // P5 は道の両側とも S5 の防波堤（土台の街を使わない＝土台の違う部品 1 つ）
    anchorTsuji(B, lots, yards, poles); }   // P3 の重ね：S6 の石段。家・敷地・電柱を中心の z に据える（石段で歪まない）
  let s3 = null; if (STAGE3) s3 = buildStage3({ B, lots, yards, poles, WH, GL, CELL, uvc, mulberry, WIDE, card: (...a) => card(...a), tree: (...a) => tree(...a), lights, Batch, period: PERIOD });   // ステージ3（docs/78 §35）
  let s2 = null; if (STAGE2) s2 = buildStage2({ B, lots, yards, poles, WH, GL, mulberry, WIDE, card: (...a) => card(...a), tree: (...a) => tree(...a), lights });   // ステージ2（docs/78 §33）
  let s4 = null; if (STAGE4) s4 = buildStage4({ B, lots, yards, poles, WH, GL, mulberry, WIDE, card: (...a) => card(...a), tree: (...a) => tree(...a), lights });   // ステージ4（docs/78 §36）
  const mats = { f0: paintMat(AT.tex[0]), f1: paintMat(AT.tex[1]), p: paintMat(AT.tex[2], { sway: B.p.useSw }), road: paintMat(road.tex, { road: true }), fol: paintMat(fol, { alphaTest: true, foliage: true, double: true, detail: false, sway: B.fol.useSw }), dec: paintMat(fol, { decal: true, detail: false }) };
  if (!DEC0 && fol) fol.anisotropy = 16;   // docs/121 A-13：浅い角度の貼り絵の文字が潰れないように（葉の絵と同じ物。4→16）
  if (neonTex) mats.neon = paintMat(neonTex, { detail: false });
  if (sX && sX.mats) Object.assign(mats, sX.mats);   // ステージの絵の地図の材質（S6：B.s6。docs/147）
  if (SGT) mats.sg = paintMat(SGT.tex);
  const meshes = {};
  mats.gnd = mats.p; if (tsX) { mats.gnd = paintMat(AT.tex[2]); mats.gnd.defines.TWBASE = 1; }
  if (EYE) { mats.p = paintMat(EYE_TEX); mats.gnd = mats.p; }   // ?eye=1：土台（欠片）は飆の絵の地図   // ?tworld=1：地面だけ自前の材質で、P4・P5 の区間の道の左の行を畳む（mat.js の TWBASE。街の土台は main.js が右の土台に入れ替える）
  if (tsX && !EYE) { mats.t2 = paintMat(AT.tex[2], { sway: B.t2.useSw }); mats.t3 = tsX.m3; mats.t4 = paintMat(AT.tex[2], { sway: B.t4.useSw }); mats.t4f = paintMat(fol, { alphaTest: true, foliage: true, double: true, detail: false, sway: B.t4f.useSw }); mats.t5 = paintMat(AT.tex[2], { sway: B.t5.useSw });
  }
  if (EYE) { for (const k of ['t2', 't4', 't5']) mats[k] = paintMat(EYE_TEX); mats.t3 = tsX.m3; delete mats.t4f; }   // （v3 で直した：前は上の if (tsX && !EYE) の括弧の内に入っていて、eye の重ねが絵の無い材質になっていた）
  for (const k of ['road', 'gnd', 'f0', 'f1', 'p', 'fol', 'dec', 'neon', 'sg', 's6', ...(tsX ? ['t2', 't3', 't4', 't4f', 't5'] : [])]) { if (!B[k] || !B[k].p.length || (k === 's6' && !mats[k])) continue; const m = B[k].mesh(mats[k]); m.userData.depth = depthMat(k === 'fol' ? fol : null); m.userData.cast = k !== 'road' && k !== 'gnd' && k !== 'sg' && k !== 'dec'; root.add(m); meshes[k] = m; }
  { const W = B.wire, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W.p, 3)); g.setAttribute('aNext', new THREE.Float32BufferAttribute(W.n, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(W.s, 1)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W.w, 1)); if (NOON) g.setAttribute('aK', new THREE.Float32BufferAttribute(W.k, 3)); g.setIndex(W.i);
    const wm = wireMat(); const m = new THREE.Mesh(g, wm); m.frustumCulled = false; m.renderOrder = 5; m.userData.cast = false; root.add(m); meshes.wire = m; }

  // ---- (C) 遠景・中景：描いた板の輪（4層の視差）。太陽の方角だけ低くして、道の先に日が落ちるようにする ----
  let boardTex = null;
  if (opt.c) { boardTex = BK ? (() => { const t = BK.tex.boards; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.userData.bytes = (t.mipmaps || []).reduce((a, m) => a + m.data.byteLength, 0); return t; })() : makeBoards(); const bm = boardMat(boardTex);
    BOARD_ROWS.forEach((o, row) => { const g = new THREE.CylinderGeometry(o.R, o.R, o.H, 96, 1, true, 0, Math.PI * 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setY(i, (row + (1 - uv.getY(i))) / 4 * 0.996 + 0.0005); uv.setX(i, uv.getX(i) * o.rep + o.rot); }
      const m = new THREE.Mesh(g, bm); m.position.set(0, o.H / 2 + o.yb, -60); m.frustumCulled = false; m.renderOrder = -5 - row; m.userData.cast = false; m.userData.board = true; root.add(m); });
  }
  // 縦画面の版（slice2、docs/78）：路地（道幅 6.4m）を「幅のある通り」へ広げる。中央の帯（|x|<=2.8m）を横に伸ばし、その外（電柱・塀・家）はそのまま外へ 2.4m ずらす＝道幅 11.2m。
  //  道を横切る物（踏切・電線・路面の絵）は伸び、道の脇の物は形を保つ。既存の街の部品をそのまま使う（作り直さない）。
  { const WB = WIDE.band, WA = WIDE.add, f = wideX;
    for (const k of EYE ? ['road'] : ['road', 'f0', 'f1', 'p', 'fol', 'dec', 'neon', 'wire', 'sg', 's6', ...(tsX ? ['t2', 't4', 't4f', 't5'] : [])]) {   /* ?eye=1：欠片は広げた後の x で作る */ const m = meshes[k]; if (!m) continue; for (const an of ['position', 'aNext']) { const a = m.geometry.attributes[an]; if (!a) continue; for (let i = 0; i < a.count; i++) a.setX(i, f(a.getX(i))); a.needsUpdate = true; } m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); }
    for (const L of lots) L.xs = f(L.xs); for (const pl of poles) pl.x = f(pl.x); for (const li of lights) li.p[0] = f(li.p[0]); }
  for (const t of [...AT.tex, road.tex, fol, U.uDetail.value, boardTex, neonTex, SGT && SGT.tex, mats.s6 && mats.s6.uniforms && mats.s6.uniforms.map && mats.s6.uniforms.map.value]) if (t) stat.texBytes += t.userData.bytes || 0;
  stat.tris = Object.values(B).reduce((s, b) => s + (b.i ? b.i.length / 3 : 0), 0);
  if (s1) stat.stage1 = s1.stat;
  if (sD) stat.dojo = sD.stat;
  if (s2) stat.stage2 = s2.stat;
  if (s5) { stat.stage5 = s5.stat; s5.attach(root, mats); }   // 海・灯台・飛沫・雨（stage5.js）
  if (s4) stat.stage4 = s4.stat;
  if (s3) { stat.stage3 = s3.stat; s3.attach(root, mats.p); }
  if (sX) { stat['stage' + STAGE] = sX.stat; if (sX.attach) sX.attach(root, mats); }
  // loop（docs/154 Q9）：高低差の無いステージの道と地面の長い帯（z 40 〜 −roadLen）を、主人公について送る一歩の長さ。路面の絵の刻み road.hm の倍数（絵の v が同じ所に来る）。
  //   帯は主人公の後ろ 250m より先・前 1,390m より先まで覆う（main.js）。最初の一歩までの約 1,800m は動かない＝ふだんの画は変わらない。路面の水たまり・目地・影は世界の座標（vW）から出すので、送っても続く
  const LOOP = TR_ON ? 0 : road.hm * Math.max(1, Math.round(1600 / road.hm));
  return { root, meshes, mats, stat, lots, poles, lights, period: PERIOD, zStart: 26, follow: TR_ON ? road.hm : 0, loop: (opt.roadLen || 260) >= LOOP + 850 ? LOOP : 0 };
}
