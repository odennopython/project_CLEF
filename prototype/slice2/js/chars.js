// chars.js：縦切りの人物（ナギ＝AvatarSample_B の作り替え、定速会・猫足＝AvatarSample_A の作り替え、無風＝AvatarSample_C の作り替え。相手の塗りと得物は rivals.js、docs/72 §11・§12、docs/75 §14）。lab_char/lab.js の loadVRM・dress・tick と、lab/js/nagi_stage.js の「場面の光へ合わせる」を写して直した。
// VRM はリポジトリに置かず、外の URL（第三者の写し）から読む。利用条件は VRoid 公式の見本 AvatarSample の条件（docs/72。製品に使う前にオーナーが VRoid Hub 公式から取り直す）。
// 置き方：root（combat.js が位置を決める。ride の座標＝主人公が原点）→ mir（相手は x を鏡に＝主人公の方を向く）→ mv（跳びの高さ）→ rr（模型の +x＝進行方向を世界の -z へ）→ VRM
// 揺れ物（マフラー・ポニーテール・VRM のばね）は「乗り物の座標」（rideGroup）で計算する＝街の流れ（14m/s）で吹き飛ばない。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { ENV, celMat, outlineOf, ownUniforms } from './shade.js';
import { Rig, ANIMS, sample, mk, lerpPose, easeOut, PoseFilter, pickTrick } from './motion.js';
import { rivalName } from './rival_motion.js';   // 相手 3 人の動き（docs/78 §16）。名前の対応だけをここで受ける
import { buildNagiCached } from './cache.js';
import { RIVALS } from './rivals.js';
import { Cloth } from './cloth.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const VRM_URLS = {
  B: 'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/stable/AvatarSample_B.vrm',
  A: 'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/stable/AvatarSample_A.vrm',
  C: 'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/stable/AvatarSample_C.vrm',
};
// 役 → 見本（rivals.js の vrm）。combat.js の敵の種類（grunt／ranger／boss）→ 役
export const ROLE_OF = { grunt: 'teisoku', ranger: 'neko', boss: 'mufu' };
export const VRM_OF = (role) => (role === 'hero' ? 'B' : (RIVALS[role] && RIVALS[role].vrm) || 'A');

// 場面の光へ合わせる（nagi_stage.js と同じ式。MU＝mat.js の U）
export function fitEnv(MU) {
  const sh = (c, k) => new THREE.Color(c.r * k[0], c.g * k[1], c.b * k[2]);
  ENV.sunDir.copy(MU.uSunDir.value);
  const amb = new THREE.Color().copy(MU.uSkyCol.value).lerp(MU.uGndCol.value, 0.5).add(sh(MU.uWarmCol.value, [0.12, 0.12, 0.12]));
  ENV.shadeCol.copy(amb).multiplyScalar(1.25); ENV.deepCol.copy(amb).multiplyScalar(0.85);
  ENV.sunCol.copy(sh(MU.uSunCol.value, [0.55, 0.55, 0.6])); ENV.rimCol.copy(sh(MU.uSunCol.value, [1.0, 1.0, 1.1]));
  ENV.bounceCol.copy(sh(MU.uWarmCol.value, [0.9, 1.0, 1.0])); ENV.lineCol.copy(amb).multiplyScalar(0.55);
}

// ───────── 小物（lab_char/lab.js の写し）─────────
function loft(rings, closed) {
  const n = rings[0].length, pos = [], idx = []; rings.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  if (closed) { const c0 = pos.length / 3; let m = V(0, 0, 0); rings[0].forEach((p) => m.add(p)); m.multiplyScalar(1 / n); pos.push(m.x, m.y, m.z); for (let j = 0; j < n; j++) idx.push(c0, j, (j + 1) % n);
    const c1 = c0 + 1, L = rings.length - 1; m = V(0, 0, 0); rings[L].forEach((p) => m.add(p)); m.multiplyScalar(1 / n); pos.push(m.x, m.y, m.z); for (let j = 0; j < n; j++) idx.push(c1, L * n + (j + 1) % n, L * n + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function buildBoard(s, cm, deckCol, stripeCol) {
  const g = new THREE.Group(), L = 0.84 * s, W = 0.215 * s, rings = [], geos = [];
  const col = (geo, hex) => { geo = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } const o = new THREE.BufferGeometry(); o.setAttribute('position', geo.attributes.position); o.setAttribute('normal', geo.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(a, 3)); o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); geos.push(o); };
  for (let i = 0; i <= 20; i++) { const u = i / 20 * 2 - 1, x = u * L / 2, ed = Math.max(0, Math.abs(u) - 0.72) / 0.28, w = W / 2 * Math.sqrt(Math.max(0.04, 1 - Math.pow(ed, 2.4))), y = ed * ed * 0.055 * s, r = [];
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, cz = Math.cos(a), sy = Math.sin(a); r.push(V(x, 0.105 * s + y + sy * 0.008 * s, Math.sign(cz) * Math.pow(Math.abs(cz), 0.5) * w)); } rings.push(r); }
  col(loft(rings, true), deckCol);
  { const stripe = new THREE.BoxGeometry(L * 0.5, 0.002 * s, 0.03 * s); stripe.translate(0, 0.0955 * s, 0); col(stripe, stripeCol != null ? stripeCol : deckCol === 0x23203a ? 0xf4c21e : 0xf0604f); }
  for (const x of [-0.27, 0.27]) { const tr = new THREE.BoxGeometry(0.05 * s, 0.045 * s, 0.17 * s); tr.translate(x * s, 0.072 * s, 0); col(tr, 0x9a94a8);
    for (const z of [-0.1, 0.1]) { const wg = new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 0.035 * s, 12); wg.rotateX(Math.PI / 2); wg.translate(x * s, 0.03 * s, z * s); col(wg, 0xf2e8d8); } }
  const m = new THREE.Mesh(mergeGeometries(geos, false), cm({ vertexColors: true, name: 'board' })); g.add(m, outlineOf(m, m.material, 0.002)); return g;
}
const RIM_HOT = new THREE.Color(4.2, 3.6, 3.0);   // 強めた縁の光の行き先（白に近い暖色。HDR）
const _t = V(), _s = V(), _u = V(), _w = V(), _p = V(), _dw = V(), _fr = V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
class Streamer {   // lab.js の写し（ポニーテールの房）
  constructor(o) { Object.assign(this, { n: 14, len: 1.2, w0: 0.1, w1: 0.14, th: 0.012, sides: 8, wind: 50, grav: 9, flutter: 0.8, phase: 0, taper: 0, lift: 0.0 }, o);
    this.p = []; this.v = []; for (let i = 0; i <= this.n; i++) { this.p.push(V(0, 0, i * this.len / this.n)); this.v.push(V(0, 0, 0)); } this.init = false;
    const nv = (this.n + 1) * this.sides, idx = []; for (let i = 0; i < this.n; i++) for (let j = 0; j < this.sides; j++) { const a = i * this.sides + j, b = i * this.sides + (j + 1) % this.sides, c = a + this.sides, d = b + this.sides; idx.push(a, b, c, b, d, c); }
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.line = outlineOf(this.mesh, this.mat, this.lw || 0.002); this.group = new THREE.Group(); this.group.add(this.mesh, this.line); }
  step(dt, anchor, t) {
    const seg = this.len / this.n, p = this.p, v = this.v;
    if (!this.init) { this.init = true; this.last = null; for (let i = 0; i <= this.n; i++) { p[i].set(anchor.x, anchor.y - i * seg * 0.2, anchor.z + i * seg * 0.95); v[i].copy(p[i]); } }
    if (this.follow && this.last) { _u.subVectors(anchor, this.last); for (let i = 1; i <= this.n; i++) { const k = this.follow * (1 - 0.6 * i / this.n); p[i].addScaledVector(_u, k); v[i].addScaledVector(_u, k); } }
    this.last = (this.last || V()).copy(anchor); p[0].copy(anchor);
    const sub = 3, h = dt / sub;
    for (let s = 0; s < sub && dt > 0; s++) {
      for (let i = 1; i <= this.n; i++) { const u = i / this.n, ph = t * 8 - u * 4.6 + this.phase, fl = this.flutter * u;
        const ax = Math.sin(ph) * 30 * fl + Math.sin(ph * 0.43 + 1.3) * 12 * fl, ay = -this.grav + this.lift + Math.cos(ph * 0.8 + this.phase) * 20 * fl, k = Math.pow(0.12, h);
        const x = p[i].x, y = p[i].y, z = p[i].z; p[i].x += (x - v[i].x) * k + ax * h * h; p[i].y += (y - v[i].y) * k + ay * h * h; p[i].z += (z - v[i].z) * k + this.wind * h * h; v[i].set(x, y, z); }
      for (let it = 0; it < 3; it++) for (let i = 1; i <= this.n; i++) { const d = _t.subVectors(p[i], p[i - 1]), l = d.length() || 1e-6; p[i].addScaledVector(d, -(l - seg) / l); if (i < this.n && i > 1) { p[i].x += ((p[i - 1].x + p[i + 1].x) / 2 - p[i].x) * 0.3; p[i].y += ((p[i - 1].y + p[i + 1].y) / 2 - p[i].y) * 0.3; p[i].z += ((p[i - 1].z + p[i + 1].z) / 2 - p[i].z) * 0.3; } if (p[i].y < 0.02) p[i].y = 0.02; }
    }
    this.build();
  }
  build() {
    const P = this.geo.attributes.position, N = this.geo.attributes.normal, p = this.p, S = this.sides; let side = _s.set(1, 0, 0);
    for (let i = 0; i <= this.n; i++) { const u = i / this.n, tg = _t.subVectors(p[Math.min(this.n, i + 1)], p[Math.max(0, i - 1)]).normalize();
      const up = _u.set(Math.sin(u * 2.2 + this.phase) * 0.5, 1, 0).normalize(); side = _s.crossVectors(tg, up).normalize(); const wd = _w.crossVectors(side, tg).normalize();
      let w = (this.w0 + (this.w1 - this.w0) * u) * 0.5; if (this.taper) w *= Math.pow(Math.max(0, 1 - u), this.taper) * (u < 0.12 ? 0.55 + u / 0.12 * 0.45 : 1); const th = this.round ? w : this.th * 0.5 * (i === this.n ? 0.5 : 1) * (this.taper ? w / ((this.w0 + (this.w1 - this.w0) * u) * 0.5) : 1);
      for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), k = i * S + j;
        P.setXYZ(k, p[i].x + wd.x * c * w + side.x * sn * th, p[i].y + wd.y * c * w + side.y * sn * th, p[i].z + wd.z * c * w + side.z * sn * th);
        const nx = wd.x * c * th + side.x * sn * w, ny = wd.y * c * th + side.y * sn * w, nz = wd.z * c * th + side.z * sn * w, l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(k, nx / l, ny / l, nz / l); } }
    P.needsUpdate = true; N.needsUpdate = true;
  }
}

// 相手の名前の対応：combat.js は両者に同じ名前を送る（ride／ready／block）。相手は棒の型（e_*）を使う
// 役ごと：定速会＝棒の型（e_*・tell_*・strike_*）、猫足＝neko_*（半拍ずれの溜め）、無風＝mufu_*（ナギ自身の型を鏡に）。よろけ・立ち直り・崩れ・倒れは共通
const MAPS = { teisoku: { ride: 'e_ride', ready: 'e_ready', block: 'e_block' }, neko: { ride: 'neko_ride', ready: 'e_ready', block: 'e_block' }, mufu: { ride: 'mufu_ride', ready: 'e_ready', block: 'block' } };
const mapName = (role, name) => { const rv = rivalName(role, name); if (rv) return rv; const M = MAPS[role] || MAPS.teisoku; if (M[name]) return M[name]; if (role !== 'teisoku' && /^(tell_|strike_)/.test(name)) return role + '_' + name; return name; };
const HOLD = /^(break|down|fall|win|stagger\w*|cut_[ab]|e_ready|k_struck|k_arch|k_issen\w*|k_cut_\w+|k_lie)$/;   // 終わっても待機へ戻さない動作（最後の形で止まる）
const FIT = /^(neko_|mufu_)?(tell_|strike_)|^(stagger\w*|e_ready|down)$|^k_/;   // 予兆・打ち・よろけは、combat.js が渡す長さに合わせて伸縮する（予兆の長さ＝読みの時間を画と一致させる）

// 読み込み（docs/76 §6-2 の返済）：写しを順に試し（各 2 回まで、1 回 70 秒で見切る）、全部だめなら単純な代役（makeStandIn）で遊べるようにする。

// ── 倒れの口（docs/79 §5.4-3、docs/78 §11）：体を板から離して転がす（C.ext.tq＝体の中心まわりの回転、C.ext.toff＝ずらし）、板を割る（C.breakBoard）、光へ溶かす（C.ext.glow・C.ext.shrink）──
// 板の半分：一枚に束ねた板の三角形を、重心の x の正負で二つに分ける（割れ目は板の真ん中の輪。真ん中をまたぐ帯の模様は捨てる）。割れた後は乗り物の座標（parent）の中で、跳ねて転がる
function splitBoard(board, parent, s) {
  const src = board.children[0], g = src.geometry, P = g.attributes.position, halves = [];
  for (const sg of [1, -1]) { const keep = [];
    for (let i = 0; i < P.count; i += 3) { const x0 = P.getX(i), x1 = P.getX(i + 1), x2 = P.getX(i + 2); if (Math.min(x0, x1, x2) < -1e-4 && Math.max(x0, x1, x2) > 1e-4) continue; if ((x0 + x1 + x2) * sg > 0) keep.push(i, i + 1, i + 2); }
    const hg = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], arr = new Float32Array(keep.length * a.itemSize); keep.forEach((vi, k) => { for (let c = 0; c < a.itemSize; c++) arr[k * a.itemSize + c] = a.array[vi * a.itemSize + c]; }); hg.setAttribute(n, new THREE.BufferAttribute(arr, a.itemSize)); }
    hg.translate(-sg * 0.21 * s, -0.1 * s, 0);   // 半分の重心を原点へ（重心まわりに回す）
    const m = new THREE.Mesh(hg, src.material); m.frustumCulled = false; m.visible = false; parent.add(m); halves.push({ m, sg, v: new THREE.Vector3(), w: new THREE.Vector3(), on: false }); }
  return halves;
}
function fallKit(C, parent, board, rr, s, own) {
  const X = C.ext; X.tq = null; X.toff = new THREE.Vector3(); X.glow = 0; X.shrink = 0;
  let halves = null; const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _qi = new THREE.Quaternion(), pInv = new THREE.Matrix4(), _s = new THREE.Vector3(), _pv = new THREE.Vector3();
  C.breakBoard = (vel) => { if (C.broken) return; C.broken = true; if (!halves) halves = C.halves = splitBoard(board, parent, s); board.updateMatrixWorld(true); pInv.copy(parent.matrixWorld).invert();
    for (const h of halves) { h.on = true; h.m.visible = true; _v.set(h.sg * 0.21 * s, 0.1 * s, 0).applyMatrix4(board.matrixWorld).applyMatrix4(pInv); h.m.position.copy(_v);
      board.getWorldQuaternion(_q); parent.getWorldQuaternion(_qi); h.m.quaternion.copy(_qi.invert().multiply(_q)); h.m.scale.set(C.mir.scale.x < 0 ? -1 : 1, 1, 1);
      const out = _v.set(h.sg, 0, 0).applyQuaternion(h.m.quaternion); h.v.set(out.x * 1.6 + (vel ? vel.x : 0) + (Math.random() - 0.5) * 0.8, 2.6 + Math.random() * 1.2, out.z * 1.6 + (vel ? vel.z : 0)); h.w.set(h.sg * (5 + Math.random() * 4), 3 * h.sg, (Math.random() - 0.5) * 9); }
    board.visible = false; return halves.map((h) => h.m.position); };
  C.fallTick = (dt, drift) => { looseTick(dt, drift);   // drift：路面に落ちた物が流れの後ろへ置いていかれる速さ（乗り物の座標の +z、m/秒）
    if (halves) for (const h of halves) { if (!h.on) continue; h.v.y -= 12 * dt; h.m.position.addScaledVector(h.v, dt); const fl = 0.035 * s;
      if (h.m.position.y < fl) { h.m.position.y = fl; if (h.v.y < -0.6) { h.v.y = -h.v.y * 0.38; h.w.multiplyScalar(0.6); h.hit = true; } else h.v.y = 0; h.v.x *= 0.9; h.v.z += ((drift || 0) - h.v.z) * Math.min(1, dt * 3.5); }
      h.m.rotation.x += h.w.x * dt; h.m.rotation.y += h.w.y * dt; h.m.rotation.z += h.w.z * dt; if (h.m.position.z > 60) { h.on = false; h.m.visible = false; } }
    if (own && own.uFlash && X.glow > 0) own.uFlash.value.setRGB(1.3 * X.glow, 0.95 * X.glow, 0.55 * X.glow); };
  C.applyFall = (mv, pc) => { if (X.tq) { mv.quaternion.copy(X.tq); _pv.set(0, pc, 0); mv.position.copy(X.toff).add(_pv).sub(_v.copy(_pv).applyQuaternion(X.tq)); } const k = 1 - X.shrink; if (X.shrink > 0 || mv.scale.x !== 1) { mv.scale.setScalar(Math.max(0.001, k)); if (X.shrink > 0) mv.position.y += pc * X.shrink * 0.6; } };
  // 板を体から外す（主人公が斬られて投げ出される時。割らない）：板の写しを乗り物の座標へ置き、車輪で転がって離れていく。vel＝乗り物の座標の速さ
  let loose = null;
  C.looseBoard = (vel) => { if (C.broken || (loose && loose.on)) return; if (!loose) { const g = board.clone(true); g.traverse((x) => { x.frustumCulled = false; }); parent.add(g); loose = { g, v: new THREE.Vector3(), on: false, w: 0 }; }
    board.updateMatrixWorld(true); pInv.copy(parent.matrixWorld).invert(); loose.g.matrix.multiplyMatrices(pInv, board.matrixWorld); loose.g.matrix.decompose(loose.g.position, loose.g.quaternion, loose.g.scale);
    loose.v.copy(vel); loose.w = (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 2); loose.on = true; loose.g.visible = true; board.visible = false; return loose.g; };
  const looseTick = (dt, drift) => { if (!loose || !loose.on) return; const g = loose.g; loose.v.y -= 12 * dt; g.position.addScaledVector(loose.v, dt); const onG = g.position.y <= 0; if (onG) { g.position.y = 0; loose.v.y = loose.v.y < -0.8 ? -loose.v.y * 0.3 : 0; g.quaternion.slerp(_q.setFromAxisAngle(_s.set(0, 1, 0), 2 * Math.atan2(g.quaternion.y, g.quaternion.w)), Math.min(1, dt * 14)); }   // 着いたら車輪で立つ（傾きを戻す）
    g.rotateOnWorldAxis(_s.set(0, 1, 0), loose.w * dt); loose.w *= Math.exp(-dt * 1.2); loose.v.x *= Math.exp(-dt * 0.5);
    if (drift > 0) { if (onG) loose.v.z += (drift - loose.v.z) * Math.min(1, dt * 0.7); if (g.position.z > 80) { loose.on = false; g.visible = false; } }   // 倒された相手の板（docs/78 §25）：転がる抵抗で路面に対して減速し、流れの後ろへ置いていかれる
    else loose.v.z *= Math.exp(-dt * 0.5); };
  C.revive = () => { C.broken = false; board.visible = true; if (loose) { loose.on = false; loose.g.visible = false; } if (halves) for (const h of halves) { h.on = false; h.m.visible = false; } X.tq = null; X.toff.set(0, 0, 0); X.glow = 0; X.shrink = 0; C.mv.scale.setScalar(1); C.root.visible = true; if (own && own.uFlash) own.uFlash.value.setRGB(0, 0, 0); };
  C.disposeFall = () => { if (loose) { parent.remove(loose.g); loose = null; } if (halves) for (const h of halves) { parent.remove(h.m); h.m.geometry.dispose(); } halves = null; };
}
// 進み具合は R.bus.emit('load', { who, p（0〜1）, state: 'fetch'|'retry'|'mirror'|'standin'|'done', url }) で出す（表示は UI 担当。無ければ main.js の仮表示）
export const VRM_MIRRORS = {
  B: [VRM_URLS.B, 'https://cdn.jsdelivr.net/gh/madjin/vrm-samples@master/vroid/stable/AvatarSample_B.vrm'],
  A: [VRM_URLS.A, 'https://cdn.jsdelivr.net/gh/madjin/vrm-samples@master/vroid/stable/AvatarSample_A.vrm'],
  C: [VRM_URLS.C, 'https://cdn.jsdelivr.net/gh/madjin/vrm-samples@master/vroid/stable/AvatarSample_C.vrm'],
};
const say = (d) => { try { const R = window.RIDE; if (R && R.bus) R.bus.emit('load', d); } catch (e) { /* 表示が無くても読み込みは続ける */ } };
const _be = new THREE.Euler(), _bq = new THREE.Quaternion(), _by = new THREE.Vector3(0, 1, 0), _bx = new THREE.Vector3(1, 0, 0);
// 板の置き方（docs/81 §3、docs/78 §23）：板 ＝ 横回し（姿勢の by＋技の spin。鉛直の軸、板の中心）× 持ち上げ（吸い付き・技の lift）× 吸い付きの傾き（板の面の中心のまわり）
//   × 姿勢の傾き（車輪の接地点のまわり＝路面に埋めない）× フリップ（板の長い軸＝板の厚みの中ほど 0.085 のまわり。旧は路面の高さの軸で回り、板が 0.1 の円を描いて飛んだ）。
//   技の板（trk）がある間は、present.js の ext.bspin・bf・bjy を使わない（技の板は motion.js の型が持つ。同じ弾きでも状況で技が変わる）
const _bm = new THREE.Matrix4(), _bm2 = new THREE.Matrix4(), _bv = new THREE.Vector3(), _bs = new THREE.Vector3(), _bqq = new THREE.Quaternion();
function placeBoard(board, rig, X, trk, s, vib) {
  const B = rig.board, spin = trk ? trk.spin : X.bspin, flip = trk ? trk.flip : X.bf, bjy = trk ? 0 : X.bjy, fc = 0.085 * s;
  const T = (x, y, z) => _bm2.makeTranslation(x, y, z);
  _bm.makeRotationAxis(_by, (X.by || 0) + spin).multiply(T(0, B.lift * s + bjy + (vib || 0), 0));
  _bm.multiply(T(0, B.deck, 0)).multiply(_bm2.makeRotationZ(B.gp)).multiply(T(0, -B.deck, 0));
  _bm.multiply(T(B.pvx, 0, 0)).multiply(_bm2.makeRotationFromEuler(_be.set(B.roll, 0, B.pitch, 'ZXY'))).multiply(T(-B.pvx, 0, 0));
  if (flip) _bm.multiply(T(0, fc, 0)).multiply(_bm2.makeRotationX(flip)).multiply(T(0, -fc, 0));
  _bm.decompose(board.position, board.quaternion, _bs);
}
// 板の細かい揺れ（滑走の路面）：路面の継ぎ目を前輪・後輪が順に拾う小さな突き上げ（0.6〜0.9 秒ごと、前後の差 0.077 秒＝軸間 0.54m÷7m/秒）と、ざらつきの細かい揺れ（±1.5mm）。
//   体は膝で吸う（足は板に付いたまま＝足の目標は動かさない。画で板だけがわずかに震える）。宙・技の間は出さない
function boardVibe(v, dt, on, s) { v.t += dt; if (v.t > v.next || !v.next) { v.t = 0; v.next = 0.6 + Math.random() * 0.3; }
  if (!on) return 0; const bump = (t) => t > 0 && t < 0.07 ? Math.sin(Math.PI * t / 0.07) : 0; v.ph += dt * 47;
  return s * (0.004 * (bump(v.t) + 0.7 * bump(v.t - 0.077)) + 0.0015 * Math.sin(v.ph) * Math.sin(v.ph * 0.37)); }
// 技の板の時計（docs/81 §4）：型（ANIMS の board）が持つ板の動き。動作を途中で切り替えても、技の板は自分の終わり（boardEnd）まで回り切る（present.js の板の回転へ跳ばない）
function trkStart(C, n, rate) { const d = ANIMS[n]; if (d && d.board) C._trk = { fn: d.board, k: 0, dur: d.dur, rate, end: d.boardEnd || 1 }; else if (C._trk && C._trk.k >= C._trk.end) C._trk = null; }
function trkStep(C, dt) { const T = C._trk; if (!T) return null; T.k += dt * T.rate / T.dur; if (T.k >= T.end) { C._trk = null; return null; } return T.fn(T.k); }
function boardStep(C, rig, dt, s) { const X = C.ext, tr = trkStep(C, dt); rig.ext.trk = tr; rig.ext.jyAll = X.jy || 0; C._tr = tr;
  C._vib = C._vib || { t: 0, ph: 0 }; return tr; }
function boardPlace(C, rig, dt, s) { const X = C.ext, tr = C._tr, onGround = !tr && (C.mv.position.y < 0.02 * s) && !X.flip && Math.abs(X.bspin || 0) < 1e-3 && !X.bf;
  if (C.seamHit) { C.seamHit = false; C._vib.t = 0; C._vib.next = 9; }   // 路面の継ぎ目を越えた（main.js が路面と同じ式で知らせる）＝その時刻に突き上げる。知らせが 9 秒無ければ前の通り 0.6〜0.9 秒ごと
  placeBoard(C.board, rig, X, tr, s, boardVibe(C._vib, dt, onGround && C.isHero, s)); }
export async function makeChar(o) {
  const who = o.role === 'hero' ? 'hero' : 'enemy', urls = (o.urls || [o.url]).filter(Boolean), Q = window.RIDE && window.RIDE.query;
  if (!(Q && Q.has('standin'))) {
    for (let ui = 0; ui < urls.length; ui++) for (let tr = 0; tr < (/^blob:/.test(urls[ui]) ? 1 : 2); tr++) {
      say({ who, p: 0, state: ui ? 'mirror' : tr ? 'retry' : 'fetch', url: urls[ui] });
      try {
        const loader = new GLTFLoader(); loader.register((p) => new VRMLoaderPlugin(p));
        const gltf = await Promise.race([loader.loadAsync(urls[ui], (e) => { if (e && e.total) say({ who, p: e.loaded / e.total, state: 'fetch', url: urls[ui] }); }), new Promise((_, rej) => setTimeout(() => rej(new Error('70 秒で読み込めなかった')), 70000))]);
        if (!gltf.userData.vrm) throw new Error('VRM ではない');
        const C = await makeVRMChar(o, gltf); say({ who, p: 1, state: 'done', url: urls[ui] }); return C;
      } catch (e) { console.warn('[slice] 人物の読み込みに失敗（' + who + '、' + (ui + 1) + '番目の写し、' + (tr + 1) + '回目）：' + (e && e.message)); }
    }
  }
  say({ who, p: 1, state: 'standin' }); return makeStandIn(o);
}

async function makeVRMChar(o, gltf) {
  const { parent, atlas = 2048 } = o, hero = o.role === 'hero', role = hero ? 'hero' : (RIVALS[o.role] ? o.role : 'teisoku'), RV = hero ? null : RIVALS[role];
  const vrm = gltf.userData.vrm; VRMUtils.rotateVRM0(vrm); VRMUtils.combineSkeletons(vrm.scene);
  const v0 = vrm.meta && vrm.meta.metaVersion === '0';
  const root = new THREE.Group(), mir = new THREE.Group(), mv = new THREE.Group(), rr = new THREE.Group(); rr.rotation.y = Math.PI / 2;
  root.add(mir); mir.add(mv); mv.add(rr); parent.add(root); rr.add(vrm.scene); if (o.hidden) root.visible = false; root.updateMatrixWorld(true);   // hidden：次の相手を先に作る時は描かない（絵を GPU へ送らない）
  const H = vrm.humanoid, rest = {}; for (const n of Object.keys(H.humanBones)) { const nd = H.getNormalizedBoneNode(n); if (nd) rest[n] = rr.worldToLocal(nd.getWorldPosition(V())); }
  const rig = new Rig(rest), s = rig.s;
  const own = ownUniforms(), cm = (op) => celMat(Object.assign({}, op, { own }));
  own.uRimCol = { value: ENV.rimCol.clone() };   // 縁の光を人物ごとに（よろけ・とどめで相手の縁だけを強める。docs/75 §10.3）
  // 作り替え（nagi.js＋rivals.js）。アトラスは最初から atlas²（縮めない）。線の殻は簡略化（lod.js）。相手は服の下の肌を捨てる（cull）＝1人 3 万三角形以下（docs/72 §12）。結果は IndexedDB（cache.js）に置き、2回目は作り替えを飛ばす
  const Q = window.RIDE && window.RIDE.query, bo = hero ? { repaint: true, wrinkles: false, gear: true, shape: true, hairLine: true } : Object.assign({ repaint: false, wrinkles: false, gear: false, shape: false, cull: true, noKatana: true, hairLine: false }, RV.opt);
  const built = await buildNagiCached(vrm, rr, rig, Object.assign(bo, { atlas, lineLod: !(Q && Q.get('lineLod') === '0') }), { url: VRM_OF(role), name: role, use: !(Q && Q.has('nocache')) });
  const meshes = built.make(cm); own.uThMap.value = built.thMap;
  // 映り込み（雨の夜の濡れた路面、docs/75 §14）用の代役：線の殻（簡略化した形。色は頂点に焼いてある）を本体の材質で表から描く。映り込みの描画の間だけ本体と入れ替える＝三角形を約 1/4 に
  const proxies = meshes.filter((m) => m.userData.isLine).map((l) => { const p = new THREE.SkinnedMesh(l.geometry, meshes[0].material); p.bind(l.skeleton, l.bindMatrix); p.frustumCulled = false; if (l.morphTargetInfluences) { p.morphTargetInfluences = l.morphTargetInfluences; p.morphTargetDictionary = l.morphTargetDictionary; } p.visible = false; p.userData.mirrorProxy = true; l.parent.add(p); return p; }); own.uThRect.value.fromArray(built.thRect); own.uUseTh.value = 1; own.uDrain.value = RV ? RV.drain || 0 : 0;
  // 得物の先と握り：静止姿勢で、手の骨からの相対位置を覚える（小物は手の骨に 100% で付いている）
  root.updateMatrixWorld(true);
  const handRaw = H.getRawBoneNode('rightHand'), handInv = handRaw.matrixWorld.clone().invert(), rel = (p) => rr.localToWorld(p.clone()).applyMatrix4(handInv);
  const tipL = rel(built.info.tip), gripL = rel(built.info.grip), backL = rel(built.info.tipBack);
  const fl = v0 ? -1 : 1, setQ = (nd, q) => nd.quaternion.set(fl * q.x, q.y, fl * q.z, q.w), _e = new THREE.Euler(), _qq = new THREE.Quaternion();
  const curl = (side, amt) => { const sg = side === 'right' ? 1 : -1; for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (const [seg, k] of [['Proximal', 1], ['Intermediate', 1.15], ['Distal', 0.8]]) { const nd = H.getNormalizedBoneNode(side + f + seg); if (nd) setQ(nd, _qq.setFromEuler(_e.set(0, 0, sg * amt * k))); }
    for (const [nm, ey, ez] of [['ThumbMetacarpal', -0.45, 0.25], ['ThumbProximal', -0.5, 0], ['ThumbIntermediate', -0.3, 0]]) { const nd = H.getNormalizedBoneNode(side + nm); if (nd) setQ(nd, _qq.setFromEuler(_e.set(0, sg * amt * ey, sg * amt * ez))); } };
  curl('right', 1.35); curl('left', hero || role === 'mufu' ? 0.35 : 1.2);
  const joints = [...(vrm.springBoneManager ? vrm.springBoneManager.joints : [])];
  for (const j of joints) { try { j.center = parent; } catch (e) { /* 古い版 */ } }   // ばねは乗り物の座標で（街の流れで髪が吹き飛ばない）
  const g0 = joints.map((j) => j.settings.gravityPower);
  const wind = RV && RV.still ? () => {} : (t) => { joints.forEach((j, i) => { j.settings.gravityDir.set(0.12 * Math.sin(t * 7 + i), -0.45, 1).normalize(); j.settings.gravityPower = g0[i] + 0.28 + 0.1 * Math.sin(t * 5.3 + i * 0.7); }); };
  const apply = (dt) => { for (const n in rig.lq) { const nd = H.getNormalizedBoneNode(n); if (nd) setQ(nd, rig.lq[n]); } H.getNormalizedBoneNode('hips').position.set(fl * rig.hipsPos.x, rig.hipsPos.y, fl * rig.hipsPos.z); vrm.update(dt); };

  // 板・マフラー・ポニーテール
  rig.solve(sample('idle', 0, 0)); apply(0); root.updateMatrixWorld(true);
  const board = buildBoard(s, cm, hero ? 0x23203a : RV.board.deck, hero ? null : RV.board.stripe); rr.add(board);
  let cloth = null; const streamers = [], anchors = [];
  if (RV) for (const d of RV.streamers || []) { const m = cm({ color: d.o.color, name: 'rival_band' }), op = Object.assign({}, d.o, { mat: m }); for (const k of ['len', 'w0', 'w1', 'th']) op[k] *= s;   // 相手の揺れ物（猫足の尾の帯、無風の垂れた髪）
    const stt = new Streamer(op); parent.add(stt.group); streamers.push(stt); anchors.push({ bone: d.bone, off: V(d.off[0] * s, d.off[1] * s, d.off[2] * s), st: stt }); }
  if (hero) {
    const mYel = cm({ color: 0xf4c21e, name: 'scarf', side: THREE.DoubleSide });
    cloth = new Cloth([{ len: 1.12 * s, w0: 0.05 * s, w1: 0.15 * s, rows: 24, cols: 7, phase: 0, grav: 6, wind: 34 }, { len: 0.78 * s, w0: 0.05 * s, w1: 0.13 * s, rows: 18, cols: 6, phase: 2.3, grav: 10, wind: 30 }], mYel, (m) => outlineOf(m, mYel, 0.0018));
    parent.add(cloth.group);
    const pony = built.info.pony; if (pony) { const mHair = cm({ color: 0x2d2f56, kind: 0, th: 0.5, name: 'pony' });
      [[0.48, 0.09, 0.07, 0, 0, 0], [0.38, 0.05, 0.036, 0.5, 0, -0.012]].forEach(([len, w0, w1, ph, dx, dy]) => {
        const stt = new Streamer({ mat: mHair, len: len * s, w0: w0 * s, w1: w1 * s, th: w0 * 0.6 * s, n: 12, sides: 8, taper: 0.55, phase: ph, grav: 30, wind: 26, flutter: 0.12, lw: 0.0016, follow: 0.85 });
        parent.add(stt.group); streamers.push(stt); anchors.push({ bone: pony.bone, off: pony.off.clone().add(V(dx * s, dy * s, 0)), st: stt }); }); }
  }
  if (!hero) mir.scale.x = -1;   // 相手は鏡に置いて主人公の方を向かせる（板の前＝進行方向は同じ）

  // ───────── 再生 ─────────
  const st = { anim: hero ? 'ride' : mapName(role, 'ride'), t: 0, animT: 0, rate: 1, stiff: 1, auto: true };
  const filt = new PoseFilter();   // 滑らかさの層（motion.js。docs/78 §15）：キーの姿勢を部位ごとのばねで追う。動作の切り替えの混ぜ（旧 0.05 秒）は要らない
  const C = { filt, ext: { flip: 0, jy: 0, ry: 0, leanX: 0, leanZ: 0, by: 0, bspin: 0, bf: 0, bjy: 0, headYaw: 0, headK: 0 }, root, mir, mv, rr, vrm, rig, own, meshes, built, board, cloth, streamers, role, s, holdMul: 1, edge: 0, edgeT: 0, desatT: 0, rim: 0, rimT: 0, flashT: null, glintT: 0, glintUntil: 0, anim: st.anim, animT: 0, animDur: 1 };
  fallKit(C, parent, board, rr, s, own);
  C.play = (name, op = {}) => {
    let n = hero ? name : mapName(role, name); if (!ANIMS[n] && ANIMS[name]) n = name; if (!ANIMS[n]) n = hero ? 'ride' : mapName(role, 'ride');
    if (ANIMS[n].vars) { n = pickTrick(n, op.trick, C._tm || (C._tm = {}), st.t); C.trickName = n; }   // 同じ弾きでも状況で別の技（docs/81 §4）。op.trick で呼ぶ側が選べる
    st.anim = n; st.animT = 0;
    const d = ANIMS[n]; st.rate = (d.rival ? d.fit : FIT.test(n)) && op.dur > 0 ? d.dur / op.dur : 1; C.animRaw = n; st.loop = d.loop || !!op.loop; st.stiff = op.stiff || d.stiff || (/ride$|^idle$/.test(n) ? 0.4 : 1); if (op.snap) { filt.reset(); rig.resetIK(); }   // stiff：ばねの硬さの倍率（待機へは柔らかく戻る）。snap：跳ばして置く
    C.anim = name; C.animT = 0; C.animDur = d.dur / st.rate; trkStart(C, n, st.rate);
  };
  const M = new THREE.Matrix4(), pInv = new THREE.Matrix4(); C.isHero = hero;
  C.update = (dtIn) => {
    const dtA = dtIn; let dt = Math.min(dtIn, 1 / 30);   // 揺れ物は大きな一歩で弾けるので 1/30 秒で切る（とどめの「止め絵の姿勢へ送る」一歩で、マフラーが画面の外まで伸びた）
    st.t += dt; const d = ANIMS[st.anim];
    st.animT += dtA * st.rate; C.animT = st.animT / st.rate;
    if (!d.loop && st.animT > d.dur + 0.12 && !(d.rival ? d.hold : HOLD.test(st.anim))) C.play('ride');   // 一つの動作が終わったら板の上の待機へ
    const P = filt.step(dtA, (lead) => sample(st.anim, st.animT + lead * st.rate, 0), st.stiff);
    { const X = C.ext; rig.ext.by = X.by; rig.ext.headYaw = X.headYaw; rig.ext.headK = X.headK; boardStep(C, rig, dtA, s); rig.solve(P, dtA); { const fa = X.flip || 0, pc = 0.95 * rig.s; mv.position.set(0, rig.jy + X.jy + pc * (1 - Math.cos(fa)), -pc * Math.sin(fa)); mv.rotation.set(X.leanX + fa, X.ry, X.leanZ, 'YXZ'); C.applyFall(mv, pc); }   // flip：宙返り（体の中心を軸に、板ごと回る）。applyFall：倒れ（板から離れて転がる・光へ溶ける）
      boardPlace(C, rig, dtA, s); }
    wind(st.t); apply(dt); root.updateMatrixWorld(true);
    // 頭の座標（顔の陰・髪の輪）
    _m.makeRotationFromQuaternion(rig.wq.head).premultiply(rr.matrixWorld); _m.extractBasis(own.uHeadR.value, own.uHeadU.value, own.uHeadF.value);   // 鏡に置いた相手でも頭の軸が正しい（四元数にしない）
    own.uHeadR.value.normalize(); own.uHeadU.value.normalize(); own.uHeadF.value.normalize();
    own.uHeadSize.value = 0.108 * s; own.uHeadPos.value.copy(rig.wp.head).add(_p.set(0, 0.075 * s, 0.012 * s).applyQuaternion(rig.wq.head)).applyMatrix4(rr.matrixWorld);
    // 揺れ物：乗り物の座標（parent の局所）で
    pInv.copy(parent.matrixWorld).invert(); M.multiplyMatrices(pInv, rr.matrixWorld);
    const W = (n, o2) => _p.copy(o2).applyQuaternion(rig.wq[n]).add(rig.wp[n]).applyMatrix4(M).clone();
    if (cloth) { const top = rig.has.upperChest ? 'upperChest' : 'chest';
      const anc = [[W('neck', V(-0.03 * s, 0.045 * s, -0.062 * s)), W('neck', V(-0.03 * s, -0.004 * s, -0.066 * s))], [W('neck', V(-0.012 * s, 0.03 * s, -0.07 * s)), W('neck', V(-0.012 * s, -0.018 * s, -0.072 * s))]];
      const B = (n, o2, r) => ({ c: W(n, o2), r: r * s }), balls = [B('head', V(0, 0.08 * s, 0), 0.115), B(top, V(0, 0.0, -0.02 * s), 0.15), B(top, V(0, -0.06 * s, -0.14 * s), 0.17), B('spine', V(0, 0, 0), 0.14), B('hips', V(0, 0, 0), 0.15),
        B('leftUpperArm', V(0.06 * s, 0, 0), 0.06), B('rightUpperArm', V(-0.06 * s, 0, 0), 0.06), B('leftLowerArm', V(0.03 * s, 0, 0), 0.05), B('rightLowerArm', V(-0.03 * s, 0, 0), 0.05)];
      _q2.setFromRotationMatrix(M); cloth.step(dt, anc, balls, st.t, _fr.set(0, 0, 1).applyQuaternion(rig.wq.hips).applyQuaternion(_q2).normalize(), { v: W('head', V(0, 0.1 * s, 0)).sub(W('neck', V(0, 0, 0))).normalize(), lim: 0.03 * s }); }
    if (cloth) cloth.group.visible = root.visible; for (const x of streamers) x.group.visible = root.visible;   // 揺れ物は本体と一緒に出し入れする
    for (const a of anchors) { _p.copy(a.off).applyQuaternion(rig.wq[a.bone]).add(rig.wp[a.bone]).applyMatrix4(M); a.st.step(dt, _p.clone(), st.t + (a.st.phase || 0)); }
    if (vrm.expressionManager) { const bt = st.t % 3.7; vrm.expressionManager.setValue('blink', Math.max(bt < 0.12 ? 1 : 0, RV && RV.eyelid || 0)); }   // 無風は半眼
    // 手応えの色（実時間でなじませる。dt はスローで縮むので、ここでは 1/60 を基準に）
    const k = 1 - Math.exp(-Math.max(dt, 1 / 240) * 14); C.edge += ((C.edgeT ? 1 : 0) - C.edge) * k; own.uEdge.value = C.edge;
    own.uDesat.value += (C.desatT - own.uDesat.value) * k;
    C.rim += (C.rimT - C.rim) * k; own.uRimCol.value.copy(ENV.rimCol).multiplyScalar(1 + 1.5 * C.rim).lerp(RIM_HOT, Math.min(0.5, 0.3 * C.rim));   // よろけ：縁が白く強く光る（色を抜く代わりに「効いた」を示す）
  };
  const hw = (L, out) => out.copy(L).applyMatrix4(handRaw.matrixWorld);
  C.tip = (out) => hw(tipL, out); C.grip = (out) => hw(gripL, out); C.tail = (out) => hw(backL, out);
  C.chest = (out) => { const n = H.getRawBoneNode('upperChest') || H.getRawBoneNode('chest'); return n.getWorldPosition(out); };
  C.head = (out) => out.copy(own.uHeadPos.value);
  C.neck = (out) => H.getRawBoneNode('neck').getWorldPosition(out);
  C.trailAnchor = (out) => board.localToWorld(out.set(-0.42 * s, 0.03 * s, 0));
  C.setEdge = (on) => { C.edgeT = on ? 1 : 0; };
  C.flash = (on) => { if (on) own.uFlash.value.setRGB(hero ? 0.03 : 0.04, hero ? 0.035 : 0.018, hero ? 0.12 : 0.008); else own.uFlash.value.setRGB(0, 0, 0); };   // 当たりの瞬きの足し色。相手は旧 (0.10, 0.06, 0.03) だと珊瑚赤が肌色〜カーキに見えた（docs/75 §10.3）ので弱く赤寄りに
  C.setExpression = (e) => { const em = vrm.expressionManager; if (!em) return; for (const n of ['happy', 'angry', 'sad', 'relaxed']) { try { em.setValue(n, 0); } catch (x) { /* */ } } try { if (e === 'hurt') em.setValue('sad', 0.6); else if (e === 'triumphant') em.setValue('happy', 0.5); else if (e === 'calm') em.setValue('relaxed', 0.5); } catch (x) { /* */ } };
  C.mirror = (on) => { for (const m of meshes) m.visible = !on; for (const p of proxies) p.visible = on; };
  C.setFacing = (f) => { mir.scale.x = f < 0 ? -1 : 1; };   // 向き：主人公は相手の側（E.side）、相手は主人公の側（−E.side）。猫足は左から、無風は第二形で左右を入れ替える（combat.js の switchSide）
  C.syncTo = () => {};
  C.glint = (dur) => { C.glintUntil = performance.now() / 1000 + (dur || 0.1); };
  C.dispose = () => {   // 次の相手へ替える時に、GPU の絵と形を手放す（テクスチャ 100MB 以下＝相手は1人ずつしか持たない。docs/75 §14）
    parent.remove(root); if (cloth) parent.remove(cloth.group); streamers.forEach((x) => parent.remove(x.group)); C.disposeFall();
    const seen = new Set(), dm = (m) => { if (!m || seen.has(m)) return; seen.add(m); m.dispose(); };
    const drop = (o) => o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) (Array.isArray(x.material) ? x.material : [x.material]).forEach(dm); });
    drop(root); streamers.forEach((x) => drop(x.group)); if (cloth) drop(cloth.group);
    if (built.atlas) built.atlas.dispose(); if (built.thMap) built.thMap.dispose();
    try { VRMUtils.deepDispose(vrm.scene); } catch (e) { /* */ }
    C.disposed = true; };
  C.stats = () => { let tris = 0; for (const m of meshes) tris += m.geometry.index ? m.geometry.index.count / 3 : 0; return { meshes: meshes.length, tris, atlasPx: built.atlas.image.width, atlasMB: +(built.atlas.image.width ** 2 * 4 * 1.333 / 1048576).toFixed(1), springJoints: joints.length }; };
  C.reset = () => { if (vrm.springBoneManager) vrm.springBoneManager.reset(); if (cloth) cloth.reset(); streamers.forEach((x) => { x.init = false; }); filt.reset(); rig.resetIK(); };
  C.cache = built.info.cache; C.buildMs = built.info.buildMs; C.rv = RV ? RV.label : 'ナギ';
  C.play('ride', { loop: true });
  for (let i = 0; i < 40; i++) C.update(1 / 60);
  return C;
}

// ───────── 単純な代役（VRM が取れないとき。遊べることを優先：同じ Rig・同じ動き・同じ口。見た目は箱と円柱）─────────
// 模型の座標（motion.js）：+x＝体の左、+y＝上、+z＝体の正面。身長 1.5m の静止（T 字）を合成して Rig に渡す
function makeStandIn(o) {
  const { parent } = o, role = o.role, hero = role === 'hero';
  const R0 = { hips: [0, 0.9, 0], spine: [0, 1.0, 0], chest: [0, 1.12, 0], upperChest: [0, 1.24, 0], neck: [0, 1.36, 0], head: [0, 1.44, 0],
    leftShoulder: [0.04, 1.32, 0], leftUpperArm: [0.16, 1.32, 0], leftLowerArm: [0.42, 1.32, 0], leftHand: [0.66, 1.32, 0],
    rightShoulder: [-0.04, 1.32, 0], rightUpperArm: [-0.16, 1.32, 0], rightLowerArm: [-0.42, 1.32, 0], rightHand: [-0.66, 1.32, 0],
    leftUpperLeg: [0.09, 0.86, 0], leftLowerLeg: [0.09, 0.48, 0], leftFoot: [0.09, 0.08, 0], leftToes: [0.09, 0.02, 0.12],
    rightUpperLeg: [-0.09, 0.86, 0], rightLowerLeg: [-0.09, 0.48, 0], rightFoot: [-0.09, 0.08, 0], rightToes: [-0.09, 0.02, 0.12] };
  const rest = {}; for (const k in R0) rest[k] = V(...R0[k]);
  const rig = new Rig(rest), s = rig.s;
  const root = new THREE.Group(), mir = new THREE.Group(), mv = new THREE.Group(), rr = new THREE.Group(); rr.rotation.y = Math.PI / 2;
  root.add(mir); mir.add(mv); mv.add(rr); parent.add(root);
  const own = ownUniforms(); own.uRimCol = { value: ENV.rimCol.clone() };
  const cm = (op) => celMat(Object.assign({}, op, { own }));
  const cloth = hero ? 0x2a2f5e : role === 'neko' ? 0x17bba9 : role === 'mufu' ? 0x8a8da2 : 0xd9604c, pants = hero ? 0x1d1f3a : 0x23263f, skin = 0xf0c8a8, hair = hero ? 0x2d2f56 : 0x3a2418;
  const mC = cm({ color: cloth, name: 'si_cloth' }), mP = cm({ color: pants, name: 'si_pants' }), mS = cm({ color: skin, kind: 1, name: 'si_skin' }), mH = cm({ color: hair, kind: 3, th: 0.5, name: 'si_hair' }), mW = cm({ color: hero ? 0xd8dde8 : 0x8a5a3a, kind: hero ? 5 : 0, name: 'si_weapon' });
  const SEG = [['hips', 'spine', 0.13, mP], ['spine', 'upperChest', 0.14, mC], ['upperChest', 'neck', 0.13, mC], ['leftUpperArm', 'leftLowerArm', 0.045, mC], ['leftLowerArm', 'leftHand', 0.04, mS], ['rightUpperArm', 'rightLowerArm', 0.045, mC], ['rightLowerArm', 'rightHand', 0.04, mS],
    ['leftUpperLeg', 'leftLowerLeg', 0.065, mP], ['leftLowerLeg', 'leftFoot', 0.05, mS], ['rightUpperLeg', 'rightLowerLeg', 0.065, mP], ['rightLowerLeg', 'rightFoot', 0.05, mS], ['leftFoot', 'leftToes', 0.04, mP], ['rightFoot', 'rightToes', 0.04, mP]];
  const unit = new THREE.CylinderGeometry(0.85, 1, 1, 10), meshes = [];   // 単位の円柱（半径 1・長さ 1）。関節の隙間が出ないよう少し長めに置く
  const segs = SEG.map(([a, b, r, m]) => { const me = new THREE.Mesh(unit, m); rr.add(me, outlineOf(me, m, 0.002)); meshes.push(me); return { a, b, r: r * s, me, line: rr.children[rr.children.length - 1] }; });
  const headM = new THREE.Mesh(new THREE.SphereGeometry(0.105 * s, 14, 10), mS), hairM = new THREE.Mesh(new THREE.SphereGeometry(0.115 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), mH);
  rr.add(headM, hairM, outlineOf(headM, mS, 0.002)); meshes.push(headM, hairM);
  const L = hero ? 0.78 * s : 1.7, wpn = new THREE.Mesh(new THREE.CylinderGeometry(hero ? 0.008 : 0.016, hero ? 0.012 : 0.016, L, 6), mW); rr.add(wpn); meshes.push(wpn);
  const back = hero ? 0 : 0.45;   // 棒は後ろから 0.45m を握る
  const board = buildBoard(s, cm, hero ? 0x23203a : 0x3a2226); rr.add(board);
  if (!hero) mir.scale.x = -1;
  const st = { anim: hero ? 'ride' : 'e_ride', t: 0, animT: 0, rate: 1, stiff: 1 };
  const filt = new PoseFilter(), up = V(0, 1, 0), dd = V(), hz = V(), qq = new THREE.Quaternion();
  const C = { filt, ext: { flip: 0, jy: 0, ry: 0, leanX: 0, leanZ: 0, by: 0, bspin: 0, bf: 0, bjy: 0, headYaw: 0, headK: 0 }, root, mir, mv, rr, vrm: null, rig, own, meshes, board, cloth: null, streamers: [], role, s, standIn: true, holdMul: 1, edge: 0, edgeT: 0, desatT: 0, rim: 0, rimT: 0, anim: st.anim, animT: 0, animDur: 1 };
  fallKit(C, parent, board, rr, s, own);
  C.play = (name, op = {}) => { let n = hero ? name : mapName(RIVALS[role] ? role : 'teisoku', name); if (!ANIMS[n] && ANIMS[name]) n = name; if (!ANIMS[n]) n = hero ? 'ride' : mapName(RIVALS[role] ? role : 'teisoku', 'ride');
    if (ANIMS[n].vars) { n = pickTrick(n, op.trick, C._tm || (C._tm = {}), st.t); C.trickName = n; }
    st.anim = n; st.animT = 0; const d = ANIMS[n]; st.stiff = op.stiff || d.stiff || (/ride$|^idle$/.test(n) ? 0.4 : 1); if (op.snap) { filt.reset(); rig.resetIK(); } st.rate = (d.rival ? d.fit : FIT.test(n)) && op.dur > 0 ? d.dur / op.dur : 1; C.animRaw = n; C.anim = name; C.animT = 0; C.animDur = d.dur / st.rate; trkStart(C, n, st.rate); };
  const place = (me, a, b, r) => { dd.subVectors(b, a); const l = Math.max(1e-3, dd.length()); me.position.lerpVectors(a, b, 0.5); me.quaternion.setFromUnitVectors(up, dd.multiplyScalar(1 / l)); me.scale.set(r, l + r * 0.9, r); };
  const tipL = V(), gripL = V(), tailL = V();
  C.update = (dtIn) => { const dt = Math.min(dtIn, 1 / 30); st.t += dt; const d = ANIMS[st.anim]; st.animT += dtIn * st.rate; C.animT = st.animT / st.rate;
    if (!d.loop && st.animT > d.dur + 0.12 && !(d.rival ? d.hold : HOLD.test(st.anim))) C.play('ride');
    const P = filt.step(dtIn, (lead) => sample(st.anim, st.animT + lead * st.rate, 0), st.stiff);
    { const X = C.ext; rig.ext.by = X.by; rig.ext.headYaw = X.headYaw; rig.ext.headK = X.headK; boardStep(C, rig, dtIn, s); rig.solve(P, dtIn); { const fa = X.flip || 0, pc = 0.95 * rig.s; mv.position.set(0, rig.jy + X.jy + pc * (1 - Math.cos(fa)), -pc * Math.sin(fa)); mv.rotation.set(X.leanX + fa, X.ry, X.leanZ, 'YXZ'); C.applyFall(mv, pc); }   // flip：宙返り（体の中心を軸に、板ごと回る）。applyFall：倒れ（板から離れて転がる・光へ溶ける）
      boardPlace(C, rig, dtIn, s); }
    for (const g of segs) { place(g.me, rig.wp[g.a], rig.wp[g.b], g.r); g.line.position.copy(g.me.position); g.line.quaternion.copy(g.me.quaternion); g.line.scale.copy(g.me.scale); }
    headM.position.copy(rig.wp.head).add(hz.set(0, 0.07 * s, 0).applyQuaternion(rig.wq.head)); hairM.position.copy(headM.position).add(hz.set(0, 0.012 * s, -0.01 * s).applyQuaternion(rig.wq.head)); hairM.quaternion.copy(rig.wq.head);
    rr.children.forEach((c) => { if (c.userData.isLine && c.geometry === headM.geometry) c.position.copy(headM.position); });
    const ax = hz.set(0, 0, 1).applyQuaternion(rig.wq.rightHand); gripL.copy(rig.wp.rightHand); tipL.copy(gripL).addScaledVector(ax, L - back); tailL.copy(gripL).addScaledVector(ax, -back);
    wpn.position.copy(tipL).lerp(tailL, 0.5); wpn.quaternion.setFromUnitVectors(up, ax);
    root.updateMatrixWorld(true);
    own.uHeadSize.value = 0.108 * s; own.uHeadPos.value.copy(headM.position).applyMatrix4(rr.matrixWorld);
    const k = 1 - Math.exp(-Math.max(dt, 1 / 240) * 14); C.edge += ((C.edgeT ? 1 : 0) - C.edge) * k; own.uEdge.value = C.edge; own.uDesat.value += (C.desatT - own.uDesat.value) * k;
    C.rim += (C.rimT - C.rim) * k; own.uRimCol.value.copy(ENV.rimCol).multiplyScalar(1 + 1.5 * C.rim).lerp(RIM_HOT, Math.min(0.5, 0.3 * C.rim)); };
  const W = (p, out) => out.copy(p).applyMatrix4(rr.matrixWorld);
  C.tip = (out) => W(tipL, out); C.grip = (out) => W(gripL, out); C.tail = (out) => W(tailL, out);
  C.chest = (out) => W(rig.wp.upperChest, out); C.head = (out) => out.copy(own.uHeadPos.value); C.neck = (out) => W(rig.wp.neck, out);
  C.trailAnchor = (out) => board.localToWorld(out.set(-0.42 * s, 0.03 * s, 0));
  C.setEdge = (on) => { C.edgeT = on ? 1 : 0; };
  C.flash = (on) => { if (on) own.uFlash.value.setRGB(hero ? 0.03 : 0.04, hero ? 0.035 : 0.018, hero ? 0.12 : 0.008); else own.uFlash.value.setRGB(0, 0, 0); };   // 当たりの瞬きの足し色。相手は旧 (0.10, 0.06, 0.03) だと珊瑚赤が肌色〜カーキに見えた（docs/75 §10.3）ので弱く赤寄りに
  C.setExpression = () => {}; C.setFacing = (f) => { mir.scale.x = f < 0 ? -1 : 1; }; C.syncTo = () => {}; C.glint = () => {}; C.dispose = () => { parent.remove(root); root.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); C.disposed = true; }; C.reset = () => { filt.reset(); rig.resetIK(); };
  C.stats = () => ({ meshes: meshes.length, tris: 0, atlasPx: 0, atlasMB: 0, springJoints: 0, standIn: true });
  C.play(hero ? 'ride' : 'e_ride', { loop: true }); for (let i = 0; i < 5; i++) C.update(1 / 60);
  return C;
}
