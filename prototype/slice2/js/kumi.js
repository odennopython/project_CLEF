// kumi.js：雑魚の型（docs/139）。勢力の下っ端の型を、部品の組み合わせで作る（作りの最初の版：6 型）。
//   部品（被り物・袖・下衣・面）は模型の座標（rr の局所、静止姿勢＝T 字）で箱・回転体・輪の積みから作り、骨に付けて 1 つの形に束ねる（本体 1 回＋線 1 回）。
//   合羽（wear.js の Poncho）は型ごとの組（KUMI の k_*）の裾の形で着る。体の比率は見た目の build（rr の拡大）。
//   旧の見た目へは ?looks=0。今の見た目の名（benigara・nekoS など）は、役が合う時だけ型へ写す（REMAP）。色の個性（LOOKS の染め）は残す。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { outlineOf } from './shade.js';

const QS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
export const LOOKS_ON = !(QS && QS.get('looks') === '0');
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ───────── 型の表（docs/139 §5。作りの最初の版は下っ端 6 型）─────────
// role：この型が乗る役（得物と動きは役のまま。EB の得物の作り替えが来たら差し替える）。kumi：wear.js の組。build：rr の拡大 [肩幅, 背, 厚み]。parts：部品の名と値
export const TYPES = {
  wakashu: { name: '若衆', fac: '定速会', role: 'teisoku', kumi: 'k_wakashu', build: [1.0, 1.07, 1.0],
    parts: [['dou', { col: 0x2b3352, obi: 0xe9e2d3, bust: 1 }], ['hachimaki', { col: 0xece6d6, tails: 1 }], ['sodeBox', { col: 0xa5352b, w0: 0.06, w1: 0.1, len: 1.12, cuff: 0xe9e2d3 }]] },
  koneko: { name: '子猫', fac: '猫足', role: 'neko', kumi: 'k_koneko', build: [0.94, 0.92, 0.94],
    parts: [['hoodPeak', { col: 0x1f8f86, h: 0.17, r: 0.075 }]] },
  saosashi: { name: '棹差し', fac: '渡り衆', role: 'teisoku', kumi: 'k_saosashi', build: [1.02, 1.06, 1.0],
    parts: [['dou', { col: 0xe6dfd0, obi: 0x3e3a3a, bust: 1 }], ['suge', { col: 0xb8a070, dark: 0x8e7a50, R: 0.33, h: 0.13 }], ['sodeBox', { col: 0x6e6258, w0: 0.058, w1: 0.09, len: 1.05, cuff: 0xd9772e }]] },
  temoto: { name: '手元', fac: '鳶', role: 'teisoku', kumi: 'k_temoto', build: [1.12, 1.0, 1.1],
    parts: [['dou', { col: 0x2f2c3f, obi: 0xe8e4ea, bust: 1 }], ['helmet', { col: 0xdfe2e8, band: 0x5b4a9a }], ['nikka', { col: 0x6c6a7c, wrap: 0x2f2c3f }], ['sodeTube', { col: 0x4a4060, r0: 0.05, r1: 0.06, len: 1.9 }]] },
  ishidan: { name: '石段番', fac: '宮守', role: 'teisoku', kumi: 'k_ishidan', build: [1.04, 1.04, 1.02],
    parts: [['dou', { col: 0xe6dfd0, eri: 0x4b5240, bust: 1 }], ['ajiro', { col: 0xb49a6a, dark: 0x7e6a44, R: 0.27 }], ['hakama', { col: 0x4b5240, himo: 0xece6d6 }], ['sodeBox', { col: 0xece6d6, w0: 0.064, w1: 0.13, len: 1.75, cuff: 0x6f7a3a, open: 1 }]] },
  nukegara: { name: '抜け殻', fac: '影', role: 'mufu', kumi: 'k_nukegara', build: [0.9, 1.05, 0.9],
    parts: [['faceCloth', { col: 0x8a8f99 }]] },
};
// 今の見た目の名 → 型（役が合う時だけ）。頭の格（enji・deshi など）、手練れ（tobi・tsubame など）、ボスは写さない
export const REMAP = {
  plain: { teisoku: 'wakashu', neko: 'koneko' }, benigara: 'wakashu', sabi: 'wakashu', asagi: 'wakashu', kuri: 'wakashu', shiro: 'wakashu', kaki: 'wakashu', kogane: 'wakashu', murasaki: 'wakashu',
  nekoS: 'koneko', nekoB: 'koneko', nekoG: 'koneko', nekoM: 'koneko',
  kawara: 'saosashi', tobiC: 'temoto', kage: 'nukegara', kageB: 'nukegara',
};
const FORCE = QS && QS.get('kumi');   // 確かめ用：?kumi=型 で、役が合う相手を全部その型にする（ボスは除く）
const BOSS = /^(banta|maneki|muku|matoi|mufu5)$/;
export function typeOf(look, role) {
  if (!LOOKS_ON || !look) return null;
  let k = /^k_/.test(look) ? look.slice(2) : REMAP[look]; if (k && typeof k === 'object') k = k[role];
  if (FORCE && TYPES[FORCE] && TYPES[FORCE].role === role && !BOSS.test(look)) k = FORCE;
  const T = k && TYPES[k]; return T && T.role === role ? Object.assign({ key: k }, T) : null;
}

// ───────── 形の道具 ─────────
function loft(rings, closed = true) {   // 輪の積み：rings[i] は同じ点の数の輪（閉じる）
  const n = rings[0].length, P = [], I = [];
  for (const r of rings) for (const p of r) P.push(p.x, p.y, p.z);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < (closed ? n : n - 1); j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
// 頭の座標（rivals.js と同じ取り方）と、髪の外の大きさ（被り物を髪の外へ置く）
export function headOf(R, s, pts) {   // pts：描いている髪の頂点（模型の座標、索引が指す物だけ。隠した長い髪は入らない）
  const HC = R.head.clone().add(V(0, 0.075 * s, 0.012 * s)), HS = 0.108 * s; let top = HC.y + 0.09 * s, rad = 0.1 * s;
  const P = pts && pts.length > 30 ? pts : null;
  if (P) { let ty = -1e9, rr = 0; for (let i = 0; i < P.length; i += 3) { const dx = P[i] - HC.x, dz = P[i + 2] - HC.z, h = Math.hypot(dx, dz); if (P[i + 1] < HC.y - 0.12 * s || h > HS * 2) continue; if (h < HS * 0.7 && P[i + 1] > ty) ty = P[i + 1]; if (P[i + 1] > HC.y - 0.02 * s && P[i + 1] < HC.y + 0.06 * s && Math.abs(dz) < 0.04 * s && Math.abs(dx) > rr) rr = Math.abs(dx); } if (ty > -1e8) top = ty; if (rr > 0) rad = rr; }
  const radAt = (y, band = 0.012 * s) => { let m = 0; if (P) for (let i = 0; i < P.length; i += 3) { if (Math.abs(P[i + 1] - y) > band) continue; const dx = Math.abs(P[i] - HC.x), dz = P[i + 2] - HC.z; if (Math.abs(dz) < 0.04 * s && dx > m && dx < HS * 1.6) m = dx; if (dz > 0 && Math.abs(dx) < 0.03 * s && dz > m && dz < HS * 1.6) m = dz; } return m > 0 ? m : rad; };   // 横と前だけで測る（後ろへ垂れる長い髪を数えない）
  return { HC, HS, top, rad, back: HC.z - rad, radAt };
}
// 描いている髪の頂点（体の形の索引が指す頂点だけ）を、模型の座標で集める
function hairPoints(C, toModel) {
  const out = [], v = V(); C.vrm.scene.traverse((o) => { if (!o.isSkinnedMesh || o.userData.kumi) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!/HAIR/i.test((m && m.name) || '')) return;
    const g = o.geometry, P = g.attributes.position, I = g.index, seen = new Uint8Array(P.count), M = new THREE.Matrix4().copy(toModel);
    const mw = o.matrixWorld; M.copy(C.rr.matrixWorld).invert().multiply(mw);
    for (let k = 0; k < (I ? I.count : P.count); k++) { const i = I ? I.getX(k) : k; if (seen[i]) continue; seen[i] = 1; v.fromBufferAttribute(P, i).applyMatrix4(M); out.push(v.x, v.y, v.z); } });
  return out;
}

// ───────── 部品（模型の座標。push(geo, 色, 骨 か 重みの関数, 線)）─────────
const PARTS = {
  // 鉢巻：額の高さで髪の外を一周、後ろで結んだ端を 2 本垂らす
  hachimaki({ R, s, hd, push }, o) {
    const { HC } = hd, y = HC.y + 0.04 * s, r = hd.radAt(y) + 0.008 * s, ring = new THREE.TorusGeometry(r, 0.014 * s, 6, 28); ring.rotateX(Math.PI / 2); ring.scale(1, 1.3, 1.0); ring.rotateX(-0.14); ring.translate(HC.x, y, HC.z - 0.006 * s); push(ring, o.col, 'head');
    const kn = new THREE.SphereGeometry(0.026 * s, 8, 6); kn.scale(1.2, 0.9, 0.8); kn.translate(HC.x, y - 0.01 * s, HC.z - r * 1.08); push(kn, o.col, 'head');
    if (o.tails) for (const sx of [-1, 1]) { const t = new THREE.BoxGeometry(0.03 * s, 0.13 * s, 0.006 * s); t.translate(0, -0.065 * s, 0); t.rotateZ(sx * 0.32); t.rotateX(0.35); t.translate(HC.x + sx * 0.015 * s, y - 0.01 * s, HC.z - r * 1.1); push(t, o.col, 'head'); }
  },
  // 四角い袖（法被・広袖）：肩から肘の先へ、角の立った筒が袖口へ開く。len は上腕に対する長さ（1＝肘、2 近く＝手首の手前）
  sodeBox({ R, s, push, weights }, o) {
    for (const side of ['left', 'right']) {
      const a = R[side + 'UpperArm'], b = R[side + 'LowerArm'], c = R[side + 'Hand'], d = b.clone().sub(a), L = d.length(); d.normalize();
      const fore = c.clone().sub(b).length(), rings = [], N = 9, up = V(0, 1, 0), fw = V().crossVectors(d, up).normalize(), u2 = V().crossVectors(fw, d).normalize();
      const end = o.len <= 1.2 ? L * o.len : L + fore * (o.len - 1);
      for (let i = 0; i <= N; i++) { const t = i / N, x = lerp(0.02 * L, end, t), w = lerp(o.w0, o.w1, Math.pow(t, 0.8)) * s, dpt = lerp(o.w0 * 0.85, o.w1 * (o.open ? 0.62 : 0.78), t) * s, sag = (o.open ? 0.35 : 0.12) * w * t * t;   // 広袖は下へ垂れる（袂の代わり）
        const ctr = a.clone().addScaledVector(d, x).addScaledVector(u2, -sag), ring = [];
        for (let k = 0; k < 16; k++) { const th = k / 16 * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th), e = 0.28, px = Math.sign(cs) * Math.pow(Math.abs(cs), e), py = Math.sign(sn) * Math.pow(Math.abs(sn), e);   // 角の丸い四角（超楕円）
          ring.push(ctr.clone().addScaledVector(u2, py * (w + (py < 0 ? sag * 0.6 : 0))).addScaledVector(fw, px * dpt)); }
        rings.push(ring); }
      const g = loft(rings); const bone = side + 'UpperArm', bone2 = side + 'LowerArm', A0 = a.clone(), split = L * 0.92;
      push(g, o.col, o.len <= 1.2 ? bone : weights((p) => { const x = p.clone().sub(A0).dot(d); const w = sm(split - 0.04 * s, split + 0.08 * s, x); return [[bone, 1 - w], [bone2, w]]; }));
      if (o.cuff) { const r0 = rings[N], r1 = r0.map((p, k) => p.clone().addScaledVector(d, -0.03 * s)), r2 = r0.map((p, k) => p.clone().addScaledVector(d, 0.002 * s).add(p.clone().sub(rings[N][0].clone().add(rings[N][8]).multiplyScalar(0.5)).multiplyScalar(0.04)));
        const cg = loft([r1, r2]); push(cg, o.cuff, o.len <= 1.2 ? bone : bone2, 0); }
    }
  },
  // 細い筒袖（腕の上に厚みを足す。半纏の袖）
  sodeTube({ R, s, push, weights }, o) {
    for (const side of ['left', 'right']) { const a = R[side + 'UpperArm'], b = R[side + 'LowerArm'], c = R[side + 'Hand'], d1 = b.clone().sub(a), d2 = c.clone().sub(b), L1 = d1.length(), L2 = d2.length(); d1.normalize(); d2.normalize();
      const rings = [], N = 12, up = V(0, 1, 0);
      for (let i = 0; i <= N; i++) { const t = i / N * Math.min(1.9, o.len), onU = t <= 1, base = onU ? a.clone().addScaledVector(d1, t * L1) : b.clone().addScaledVector(d2, (t - 1) * L2), dd = onU ? d1 : d2, fw = V().crossVectors(dd, up).normalize(), u2 = V().crossVectors(fw, dd).normalize(), r = lerp(o.r0, o.r1, t / 1.9) * s * (1 + 0.15 * Math.exp(-Math.pow((t - 1) / 0.12, 2))), ring = [];
        for (let k = 0; k < 12; k++) { const th = k / 12 * Math.PI * 2; ring.push(base.clone().addScaledVector(u2, Math.sin(th) * r).addScaledVector(fw, Math.cos(th) * r)); } rings.push(ring); }
      const A0 = a.clone(), up1 = side + 'UpperArm', lo1 = side + 'LowerArm';
      push(loft(rings), o.col, weights((p) => { const x = p.clone().sub(A0).dot(d1); const w = sm(L1 - 0.05 * s, L1 + 0.05 * s, x); return [[up1, 1 - w], [lo1, w]]; }));
    }
  },
  // 菅笠：平たく広い円錐。頂は髪の上、縁は肩の外へ。藁の筋（放射の濃淡）と顎紐
  suge({ R, s, hd, push }, o) {
    const { HC } = hd, Rr = o.R * s, h = o.h * s, hr = hd.top - HC.y, rc = Math.min(hr * 0.8, hd.rad * 0.85), ys = HC.y + Math.sqrt(Math.max(0, hr * hr - rc * rc)), base = ys - h * (1 - rc / Rr) + 0.012 * s;
    const pts = [V(0.001, h + 0.004 * s, 0), V(Rr * 0.08, h * 0.93, 0), V(Rr * 0.5, h * 0.5, 0), V(Rr * 0.95, h * 0.03, 0), V(Rr, -0.004 * s, 0), V(Rr * 0.96, -0.012 * s, 0), V(Rr * 0.5, h * 0.5 - 0.016 * s, 0), V(0.001, h - 0.018 * s, 0)];
    const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p.x, p.y)), 36).toNonIndexed(), P = g.attributes.position, col = new Float32Array(P.count * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.dark);
    for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, a = Math.atan2(z, x), k = (Math.floor((a + Math.PI) / (Math.PI * 2) * 36) % 2) ? 0.2 : 0, rr2 = Math.hypot(x, z), rim = rr2 > Rr * 0.9 ? 0.65 : 0, cc = c0.clone().lerp(c1, Math.max(k, rim)); for (let j = 0; j < 3; j++) cc.toArray(col, (i + j) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.rotateX(-0.07); g.translate(HC.x, base, HC.z - 0.01 * s); push(g, null, 'head');
    for (const sx of [-1, 1]) { const a = V(HC.x + sx * rc * 0.95, base + h * (1 - rc * 0.95 / Rr) - 0.01 * s, HC.z), b = V(HC.x + sx * 0.035 * s, HC.y - 0.15 * s, HC.z + 0.03 * s), d = b.clone().sub(a), cy = new THREE.CylinderGeometry(0.004 * s, 0.004 * s, d.length(), 4); cy.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); cy.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); push(cy, 0x3a3028, 'head', 0); }
  },
  // 網代笠：丸い鉢と広い縁。編み目（市松の濃淡）
  ajiro({ R, s, hd, push }, o) {
    const { HC } = hd, Rr = o.R * s, hr = hd.top - HC.y, dome = hd.rad * 1.04, base = HC.y + hr * 0.42;
    const prof = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; prof.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * dome), hr * 0.62 + Math.sin(a) * hr * 0.75)); }
    prof.reverse(); prof.push(new THREE.Vector2(dome * 1.05, hr * 0.5), new THREE.Vector2(Rr * 0.7, hr * 0.28), new THREE.Vector2(Rr, hr * 0.08), new THREE.Vector2(Rr * 1.01, hr * 0.03), new THREE.Vector2(Rr * 0.95, hr * 0.02), new THREE.Vector2(dome, hr * 0.42));
    const g = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p.x, p.y - hr * 0.5)), 32).toNonIndexed(), P = g.attributes.position, col = new Float32Array(P.count * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.dark);
    for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, a = Math.atan2(z, x), ia = Math.floor((a + Math.PI) / (Math.PI * 2) * 32), iy = Math.floor((y / hr + 1) * 7), k = (ia + iy) % 2 ? 0.28 : 0, rim = Math.hypot(x, z) > Rr * 0.93 ? 0.6 : 0, cc = c0.clone().lerp(c1, Math.max(k, rim)); for (let j = 0; j < 3; j++) cc.toArray(col, (i + j) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.rotateX(-0.05); g.translate(HC.x, base, HC.z - 0.008 * s); push(g, null, 'head');
  },
  // 安全帽：髪の外の丸い殻、前のつばと周りの細い縁、真ん中の筋（勢力の色の帯）
  helmet({ R, s, hd, push }, o) {
    const { HC } = hd, base = HC.y + 0.045 * s, r = hd.radAt(base) * 1.06 + 0.008 * s, hr = hd.top - base + 0.02 * s;
    const dome = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(r, hr * 0.98, r * 1.1); dome.translate(HC.x, base, HC.z - 0.01 * s); push(dome, o.col, 'head');
    const rim = new THREE.TorusGeometry(r * 1.0, 0.012 * s, 6, 28); rim.rotateX(Math.PI / 2); rim.scale(1, 1, 1.1); rim.translate(HC.x, base, HC.z - 0.01 * s); push(rim, o.col, 'head');
    const vis = new THREE.CylinderGeometry(r * 1.02, r * 1.18, 0.012 * s, 24, 1, true, -Math.PI * 0.42, Math.PI * 0.84); vis.scale(1, 1, 1.12); vis.rotateX(0.18); vis.translate(HC.x, base - 0.004 * s, HC.z - 0.005 * s); push(vis, o.col, 'head');
    const ridge = new THREE.TorusGeometry(1, 0.016 * s, 5, 20, Math.PI); ridge.scale(r * 1.0, hr * 1.0, 1); ridge.rotateY(Math.PI / 2); ridge.translate(HC.x, base, HC.z - 0.01 * s); push(ridge, o.band, 'head', 0);
  },
  // 胴の衣（腹掛け・晒し・着物の前）：腰から胸まで体を包む筒。見本の上衣を外した後の腹を隠す。骨は腰・背・胸に分ける
  dou({ R, s, push, weights }, o) {
    const H0 = R.hips, sp = R.spine || H0, ch = R.chest || sp, uc = R.upperChest || ch, shW = Math.abs(R.leftUpperArm.x - R.rightUpperArm.x) * 0.5, rings = [], N = 6;
    const y0 = H0.y - 0.035 * s, y1 = lerp(ch.y, uc.y, o.top == null ? 0.6 : o.top);
    for (let i = 0; i <= N; i++) { const t = i / N, y = lerp(y0, y1, t), w = lerp(0.145, Math.max(0.15, shW / s * 0.86), sm(0.35, 1, t)) * s, d = lerp(0.105, 0.112, Math.sin(t * Math.PI)) * s + (o.bust ? 0.02 * s * sm(0.55, 0.9, t) : 0), zc = lerp(H0.z, uc.z, t) + 0.006 * s, ring = [];
      for (let j = 0; j < 22; j++) { const th = j / 22 * Math.PI * 2; ring.push(V(H0.x + Math.cos(th) * w, y, zc + Math.sin(th) * d * (Math.sin(th) > 0 ? 1.06 : 0.94))); } rings.push(ring); }
    const g = loft(rings);
    if (o.eri) { const n = g.attributes.position.count, cA = new Float32Array(n * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.eri), P = g.attributes.position;   // 前の合わせ（衿の帯）
      for (let i = 0; i < n; i++) { const x = P.getX(i) - H0.x, z = P.getZ(i), y = P.getY(i), t = (y - y0) / (y1 - y0), xs = lerp(0.0, 0.06, t) * s, on = z > H0.z && Math.abs(x - xs * 0.5) < 0.022 * s; (on ? c1 : c0).toArray(cA, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cA, 3)); }
    push(g, o.col, weights((p) => { if (p.y < sp.y) { const w = sm(H0.y - 0.02 * s, sp.y, p.y); return [['hips', 1 - w], ['spine', w]]; } const w = sm(sp.y, ch.y + 0.02 * s, p.y); return [['spine', 1 - w], [R.chest ? 'chest' : 'spine', w]]; }));
    if (o.obi) { const t = new THREE.TorusGeometry(1, 0.026 * s, 5, 26); t.rotateX(Math.PI / 2); t.scale(0.155 * s, 1.1, 0.118 * s); t.translate(H0.x, H0.y + 0.02 * s, H0.z + 0.008 * s); push(t, o.obi, 'hips', 0); }
  },
  // 子猫の頭巾の角：頭巾の頂に立つ尖り（少し後ろへ反る）
  hoodPeak({ R, s, hd, push }, o) {
    const { HC } = hd, r = o.r * s, h = o.h * s, g = new THREE.ConeGeometry(r, h, 10, 3); g.translate(0, h / 2, 0); g.scale(1, 1, 0.8); g.rotateX(-0.42); g.translate(HC.x, hd.top + 0.012 * s, HC.z - 0.035 * s); push(g, o.col, 'head');
  },
  // 顔の布：鼻の下から顎の下まで、顔の前を覆う曲面（頭の骨）
  faceCloth({ R, s, hd, push }, o) {
    const { HC, HS } = hd, rings = [], y0 = HC.y - 0.17 * s, y1 = HC.y - 0.055 * s;
    for (let i = 0; i <= 4; i++) { const t = i / 4, y = lerp(y0, y1, t), rad = HS * lerp(0.78, 0.98, Math.sin(t * Math.PI * 0.6)) + 0.012 * s, ring = [];
      for (let k = 0; k <= 14; k++) { const a = lerp(-1.45, 1.45, k / 14); ring.push(V(HC.x + Math.sin(a) * rad, y, HC.z + Math.cos(a) * rad * 0.95)); } rings.push(ring); }
    push(loft(rings, false), o.col, 'head');
    const knot = new THREE.SphereGeometry(0.03 * s, 8, 6); knot.translate(HC.x, y1 - 0.02 * s, HC.z - HS * 0.95); push(knot, o.col, 'head');
  },
  // ニッカ：腿から膝で大きく膨らみ、脛で締まる。腰の帯でつなぐ。膝の前後で上腿と下腿の骨に重みを分ける
  nikka(ctx, o) { legWear(ctx, o, (t) => (t < 0.52 ? lerp(0.092, 0.148, sm(0.0, 0.5, t)) : t < 0.74 ? lerp(0.148, 0.064, sm(0.52, 0.74, t)) : lerp(0.064, 0.057, sm(0.74, 0.96, t))), 0.94, { bulge: 1, folds: 7 }); },
  // 袴：腰から足首へ広がる。前の襞の線は濃い色の帯
  hakama(ctx, o) { legWear(ctx, o, (t) => lerp(0.11, 0.2, Math.pow(t, 0.9)), 0.985, { pleat: 1, folds: 5 }); },
};

function legWear({ R, s, push, weights }, o, prof, end, f) {
  const hipY = R.hips.y;
  for (const side of ['left', 'right']) {
    const a = R[side + 'UpperLeg'], k = R[side + 'LowerLeg'], b = R[side + 'Foot'], sx = Math.sign(a.x - R.hips.x) || 1, rings = [], N = 18, L1 = k.clone().sub(a).length(), L2 = b.clone().sub(k).length(), T = L1 + L2;
    for (let i = 0; i <= N; i++) { const t = i / N * end, x = t * T, base = x <= L1 ? a.clone().lerp(k, x / L1) : k.clone().lerp(b, (x - L1) / L2), r = prof(t) * s, ring = [];
      const out = f.bulge ? sx * r * 0.18 * Math.sin(Math.min(1, t / 0.6) * Math.PI) : sx * r * 0.12 * t, bk = f.bulge ? -r * 0.12 * Math.sin(Math.min(1, t / 0.6) * Math.PI) : 0, yTop = i === 0 ? 0.04 * s : 0;
      for (let j = 0; j < 18; j++) { const th = j / 18 * Math.PI * 2; ring.push(V(base.x + out + Math.cos(th) * r, base.y + yTop, base.z + bk + Math.sin(th) * r * (f.pleat ? 0.9 : 1))); } rings.push(ring); }
    const g = loft(rings), up1 = side + 'UpperLeg', lo1 = side + 'LowerLeg', kY = k.y;
    if (f.folds) { const n = g.attributes.position.count, cA = new Float32Array(n * 3), c0 = new THREE.Color(o.col), c1 = c0.clone().multiplyScalar(0.62); for (let i = 0; i < n; i++) { const j = i % 18, d = Math.abs(((j * f.folds / 18) % 1) - 0.5), cc = d > 0.44 ? c1 : c0; cc.toArray(cA, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cA, 3)); }   // 襞の筋（暗い線）
    push(g, o.col, weights((p) => { if (p.y > a.y - 0.04 * s) { const w = sm(a.y - 0.04 * s, a.y + 0.05 * s, p.y); return [[up1, 1 - w * 0.6], ['hips', w * 0.6]]; } const w = sm(kY - 0.05 * s, kY + 0.07 * s, p.y); return [[lo1, 1 - w], [up1, w]]; }));
    if (o.wrap) { const r0 = rings[N]; const band = []; for (let m = 0; m < 3; m++) band.push(r0.map((p) => { const c = p.clone(); c.y += (m - 3) * 0.026 * s; const ctr = b.clone().lerp(k, 0.06 + (3 - m) * 0.06); ctr.y = c.y; return ctr.clone().add(c.sub(ctr).multiplyScalar(0.96)); }));
      push(loft(band), o.wrap, lo1, 0); }
  }
  // 腰の帯：左右の脚の筒の上をつなぐ（腰の骨）
  const H0 = R.hips, rings = [], hw = Math.abs(R.leftUpperLeg.x - R.rightUpperLeg.x) * 0.5 + prof(0) * s * 0.95;
  for (let i = 0; i <= 3; i++) { const y = lerp(H0.y + 0.07 * s, R.leftUpperLeg.y - 0.03 * s, i / 3), ring = [];
    for (let j = 0; j < 20; j++) { const th = j / 20 * Math.PI * 2; ring.push(V(H0.x + Math.cos(th) * hw, y, H0.z + Math.sin(th) * hw * 0.78)); } rings.push(ring); }
  push(loft(rings), o.col, 'hips');
  if (o.himo) { const t = new THREE.TorusGeometry(1, 0.012 * s, 5, 24); t.rotateX(Math.PI / 2); t.scale(hw * 1.03, 1, hw * 0.8); t.translate(H0.x, H0.y + 0.055 * s, H0.z); push(t, o.himo, 'hips', 0); }
}

// ───────── 束ねる：骨（1〜2 本）の重みで 1 つの形に。本体 1 回＋線 1 回 ─────────
export function buildKumi(C, ctx, type) {
  const { rr, H, rest: R, s, cm } = ctx, prims = []; C.vrm.scene.traverse((o) => { if (o.isSkinnedMesh && !o.userData.kumi) prims.push(o); });
  const p0 = prims[0]; if (!p0) return null;
  rr.updateMatrixWorld(true); const toModel = new THREE.Matrix4().copy(rr.matrixWorld).invert().multiply(p0.matrixWorld), fromModel = toModel.clone().invert();
  const skel = p0.skeleton, bi = (n) => skel.bones.indexOf(H.getRawBoneNode(n));
  const hd = headOf(R, s, hairPoints(C, toModel)), items = [];
  const push = (geo, color, bone, line = 1) => items.push({ geo, color: color == null ? null : new THREE.Color(color), bone, line });
  const weights = (fn) => ({ fn });
  for (const [nm, op] of type.parts) if (PARTS[nm]) PARTS[nm]({ R, s, hd, push, weights }, op);
  const geos = items.map((it) => { const g0 = it.geo.index ? it.geo.toNonIndexed() : it.geo; if (!g0.attributes.normal) g0.computeVertexNormals();
    const P = g0.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3), vc = g0.attributes.color, p = V();
    for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i); let W = typeof it.bone === 'string' ? [[it.bone, 1]] : it.bone.fn(p); W = W.filter((w) => w[1] > 1e-3 && bi(w[0]) >= 0); if (!W.length) W = [['hips', 1]]; const t = W.reduce((a, w) => a + w[1], 0);
      for (let k = 0; k < Math.min(4, W.length); k++) { si[i * 4 + k] = bi(W[k][0]); sw[i * 4 + k] = W[k][1] / t; }
      if (vc) { col[i * 3] = vc.getX(i); col[i * 3 + 1] = vc.getY(i); col[i * 3 + 2] = vc.getZ(i); } else it.color.toArray(col, i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', P.clone()); g.setAttribute('normal', g0.attributes.normal.clone()); g.applyMatrix4(fromModel);
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aLine', new THREE.BufferAttribute(new Float32Array(n).fill(it.line), 1)); g.setAttribute('aLd', new THREE.BufferAttribute(new Float32Array(n), 1)); return g; });
  const geo = mergeGeometries(geos, false); geos.forEach((g) => g.dispose()); items.forEach((it) => it.geo.dispose()); if (!geo) return null;
  const mat = cm({ vertexColors: true, attr: true, side: THREE.DoubleSide, name: 'kumi' }), me = new THREE.SkinnedMesh(geo, mat); me.bind(skel, p0.bindMatrix); me.frustumCulled = false; me.userData.kumi = true;
  const line = outlineOf(me, mat, 0.0015); line.userData.kumi = true; p0.parent.add(me, line);
  return { key: type.key, me, line, tris: geo.attributes.position.count / 3,
    show: (body, ln) => { me.visible = !!body; line.visible = !!body && !!ln; },
    dispose: () => { me.removeFromParent(); line.removeFromParent(); geo.dispose(); mat.dispose(); line.material.dispose(); } };
}
