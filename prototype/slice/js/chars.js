// chars.js：縦切りの人物（ナギ＝AvatarSample_B の作り替え、定速会＝AvatarSample_A の作り替え）。lab_char/lab.js の loadVRM・dress・tick と、lab/js/nagi_stage.js の「場面の光へ合わせる」を写して直した。
// VRM はリポジトリに置かず、外の URL（第三者の写し）から読む。利用条件は VRoid 公式の見本 AvatarSample の条件（docs/72。製品に使う前にオーナーが VRoid Hub 公式から取り直す）。
// 置き方：root（combat.js が位置を決める。ride の座標＝主人公が原点）→ mir（相手は x を鏡に＝主人公の方を向く）→ mv（跳びの高さ）→ rr（模型の +x＝進行方向を世界の -z へ）→ VRM
// 揺れ物（マフラー・ポニーテール・VRM のばね）は「乗り物の座標」（rideGroup）で計算する＝街の流れ（14m/s）で吹き飛ばない。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { ENV, celMat, outlineOf, ownUniforms } from './shade.js';
import { Rig, ANIMS, sample, mk, lerpPose, easeOut } from './motion.js';
import { buildNagi } from './nagi.js';
import { Cloth } from './cloth.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const VRM_URLS = {
  B: 'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/stable/AvatarSample_B.vrm',
  A: 'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/stable/AvatarSample_A.vrm',
};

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
function buildBoard(s, cm, deckCol) {
  const g = new THREE.Group(), L = 0.84 * s, W = 0.215 * s, rings = [], geos = [];
  const col = (geo, hex) => { geo = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } const o = new THREE.BufferGeometry(); o.setAttribute('position', geo.attributes.position); o.setAttribute('normal', geo.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(a, 3)); o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); geos.push(o); };
  for (let i = 0; i <= 20; i++) { const u = i / 20 * 2 - 1, x = u * L / 2, ed = Math.max(0, Math.abs(u) - 0.72) / 0.28, w = W / 2 * Math.sqrt(Math.max(0.04, 1 - Math.pow(ed, 2.4))), y = ed * ed * 0.055 * s, r = [];
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, cz = Math.cos(a), sy = Math.sin(a); r.push(V(x, 0.105 * s + y + sy * 0.008 * s, Math.sign(cz) * Math.pow(Math.abs(cz), 0.5) * w)); } rings.push(r); }
  col(loft(rings, true), deckCol);
  { const stripe = new THREE.BoxGeometry(L * 0.5, 0.002 * s, 0.03 * s); stripe.translate(0, 0.0955 * s, 0); col(stripe, deckCol === 0x23203a ? 0xf4c21e : 0xf0604f); }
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
const ENEMY_MAP = { ride: 'e_ride', ready: 'e_ready', block: 'e_block' };
const FIT = /^(tell_|strike_|stagger$|e_ready$|down$)/;   // 予兆・打ち・よろけは、combat.js が渡す長さに合わせて伸縮する（予兆の長さ＝読みの時間を画と一致させる）

export async function makeChar(o) {
  const { url, role, parent, atlas = 2048 } = o, hero = role === 'hero';
  const loader = new GLTFLoader(); loader.register((p) => new VRMLoaderPlugin(p));
  const gltf = await loader.loadAsync(url), vrm = gltf.userData.vrm; VRMUtils.rotateVRM0(vrm); VRMUtils.combineSkeletons(vrm.scene);
  const v0 = vrm.meta && vrm.meta.metaVersion === '0';
  const root = new THREE.Group(), mir = new THREE.Group(), mv = new THREE.Group(), rr = new THREE.Group(); rr.rotation.y = Math.PI / 2;
  root.add(mir); mir.add(mv); mv.add(rr); parent.add(root); rr.add(vrm.scene); root.updateMatrixWorld(true);
  const H = vrm.humanoid, rest = {}; for (const n of Object.keys(H.humanBones)) { const nd = H.getNormalizedBoneNode(n); if (nd) rest[n] = rr.worldToLocal(nd.getWorldPosition(V())); }
  const rig = new Rig(rest), s = rig.s;
  const own = ownUniforms(), cm = (op) => celMat(Object.assign({}, op, { own }));
  own.uRimCol = { value: ENV.rimCol.clone() };   // 縁の光を人物ごとに（よろけ・とどめで相手の縁だけを強める。docs/75 §10.3）
  const built = buildNagi(vrm, rr, rig, hero ? { repaint: true, wrinkles: false, gear: true, shape: true, hairLine: true } : { repaint: false, wrinkles: false, gear: false, shape: false, hairLine: true, weapon: 'staff', palette: 'teisoku' });
  if (atlas && built.atlas.image && built.atlas.image.width > atlas) { const c = document.createElement('canvas'); c.width = c.height = atlas; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(built.atlas.image, 0, 0, atlas, atlas); built.atlas.image = c; built.atlas.needsUpdate = true; }
  const meshes = built.make(cm); own.uThMap.value = built.thMap; own.uUseTh.value = 1;
  // 得物の先と握り：静止姿勢で、手の骨からの相対位置を覚える（小物は手の骨に 100% で付いている）
  root.updateMatrixWorld(true);
  const handRaw = H.getRawBoneNode('rightHand'), handInv = handRaw.matrixWorld.clone().invert(), rel = (p) => rr.localToWorld(p.clone()).applyMatrix4(handInv);
  const tipL = rel(built.info.tip), gripL = rel(built.info.grip), backL = rel(built.info.tipBack);
  const fl = v0 ? -1 : 1, setQ = (nd, q) => nd.quaternion.set(fl * q.x, q.y, fl * q.z, q.w), _e = new THREE.Euler(), _qq = new THREE.Quaternion();
  const curl = (side, amt) => { const sg = side === 'right' ? 1 : -1; for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (const [seg, k] of [['Proximal', 1], ['Intermediate', 1.15], ['Distal', 0.8]]) { const nd = H.getNormalizedBoneNode(side + f + seg); if (nd) setQ(nd, _qq.setFromEuler(_e.set(0, 0, sg * amt * k))); }
    for (const [nm, ey, ez] of [['ThumbMetacarpal', -0.45, 0.25], ['ThumbProximal', -0.5, 0], ['ThumbIntermediate', -0.3, 0]]) { const nd = H.getNormalizedBoneNode(side + nm); if (nd) setQ(nd, _qq.setFromEuler(_e.set(0, sg * amt * ey, sg * amt * ez))); } };
  curl('right', 1.35); curl('left', hero ? 0.35 : 1.2);
  const joints = [...(vrm.springBoneManager ? vrm.springBoneManager.joints : [])];
  for (const j of joints) { try { j.center = parent; } catch (e) { /* 古い版 */ } }   // ばねは乗り物の座標で（街の流れで髪が吹き飛ばない）
  const g0 = joints.map((j) => j.settings.gravityPower);
  const wind = (t) => { joints.forEach((j, i) => { j.settings.gravityDir.set(0.12 * Math.sin(t * 7 + i), -0.45, 1).normalize(); j.settings.gravityPower = g0[i] + 0.28 + 0.1 * Math.sin(t * 5.3 + i * 0.7); }); };
  const apply = (dt) => { for (const n in rig.lq) { const nd = H.getNormalizedBoneNode(n); if (nd) setQ(nd, rig.lq[n]); } H.getNormalizedBoneNode('hips').position.set(fl * rig.hipsPos.x, rig.hipsPos.y, fl * rig.hipsPos.z); vrm.update(dt); };

  // 板・マフラー・ポニーテール
  rig.solve(sample('idle', 0, 0)); apply(0); root.updateMatrixWorld(true);
  const board = buildBoard(s, cm, hero ? 0x23203a : 0x3a2226); rr.add(board);
  let cloth = null; const streamers = [], anchors = [];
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
  const st = { anim: hero ? 'ride' : 'e_ride', t: 0, animT: 0, rate: 1, bt: 9, bd: 0, auto: true };
  const _cur = mk(sample('idle', 0, 0)), _prev = mk(_cur);
  const C = { root, mir, mv, rr, vrm, rig, own, meshes, built, board, cloth, streamers, role, s, holdMul: 1, edge: 0, edgeT: 0, desatT: 0, rim: 0, rimT: 0, flashT: null, glintT: 0, glintUntil: 0, anim: st.anim, animT: 0, animDur: 1 };
  C.play = (name, op = {}) => {
    let n = hero ? name : (ENEMY_MAP[name] || name); if (!ANIMS[n]) n = hero ? 'ride' : 'e_ride';
    lerpPose(_cur, _cur, 0, _prev); st.anim = n; st.animT = 0; st.bt = 0; st.bd = /ride$/.test(n) ? 0.12 : 0.05;
    const d = ANIMS[n]; st.rate = FIT.test(n) && op.dur > 0 ? d.dur / op.dur : 1; st.loop = d.loop || !!op.loop;
    C.anim = name; C.animT = 0; C.animDur = d.dur / st.rate;
  };
  const M = new THREE.Matrix4(), pInv = new THREE.Matrix4();
  C.update = (dtIn) => {
    const dtA = dtIn; let dt = Math.min(dtIn, 1 / 30);   // 揺れ物は大きな一歩で弾けるので 1/30 秒で切る（とどめの「止め絵の姿勢へ送る」一歩で、マフラーが画面の外まで伸びた）
    st.t += dt; const d = ANIMS[st.anim];
    st.animT += dtA * st.rate; C.animT = st.animT / st.rate;
    if (!d.loop && st.animT > d.dur + 0.12 && !/^(break|down|fall|win|stagger|e_ready)$/.test(st.anim)) C.play('ride');   // 一つの動作が終わったら板の上の待機へ
    let P = sample(st.anim, st.animT, 0); st.bt += dt;
    if (st.bd && st.bt < st.bd) P = lerpPose(_prev, P, easeOut(st.bt / st.bd), _cur); else P = lerpPose(P, P, 0, _cur);
    rig.solve(P); mv.position.y = rig.jy; board.rotation.set(rig.board.roll, 0, rig.board.pitch, 'ZXY');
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
      _q2.setFromRotationMatrix(M); cloth.step(dt, anc, balls, st.t, _fr.set(0, 0, 1).applyQuaternion(rig.wq.hips).applyQuaternion(_q2).normalize()); }
    for (const a of anchors) { _p.copy(a.off).applyQuaternion(rig.wq[a.bone]).add(rig.wp[a.bone]).applyMatrix4(M); a.st.step(dt, _p.clone(), st.t + (a.st.phase || 0)); }
    if (vrm.expressionManager) { const bt = st.t % 3.7; vrm.expressionManager.setValue('blink', bt < 0.12 ? 1 : 0); }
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
  C.flash = (on) => { if (on) own.uFlash.value.setRGB(hero ? 0.03 : 0.10, hero ? 0.035 : 0.06, hero ? 0.12 : 0.03); else own.uFlash.value.setRGB(0, 0, 0); };
  C.setExpression = (e) => { const em = vrm.expressionManager; if (!em) return; for (const n of ['happy', 'angry', 'sad', 'relaxed']) { try { em.setValue(n, 0); } catch (x) { /* */ } } try { if (e === 'hurt') em.setValue('sad', 0.6); else if (e === 'triumphant') em.setValue('happy', 0.5); else if (e === 'calm') em.setValue('relaxed', 0.5); } catch (x) { /* */ } };
  C.setFacing = () => {}; C.syncTo = () => {};
  C.glint = (dur) => { C.glintUntil = performance.now() / 1000 + (dur || 0.1); };
  C.dispose = () => {};
  C.stats = () => { let tris = 0; for (const m of meshes) tris += m.geometry.index ? m.geometry.index.count / 3 : 0; return { meshes: meshes.length, tris, atlasPx: built.atlas.image.width, atlasMB: +(built.atlas.image.width ** 2 * 4 * 1.333 / 1048576).toFixed(1), springJoints: joints.length }; };
  C.reset = () => { if (vrm.springBoneManager) vrm.springBoneManager.reset(); if (cloth) cloth.reset(); streamers.forEach((x) => { x.init = false; }); };
  C.play(hero ? 'ride' : 'e_ride', { loop: true });
  for (let i = 0; i < 40; i++) C.update(1 / 60);
  return C;
}
