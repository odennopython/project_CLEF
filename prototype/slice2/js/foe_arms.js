// foe_arms.js（slice2、docs/140、担当 EB）：型の得物（槍・薙刀・二刀・小太刀）の仮の形。体は定速会と同じ見本 A・同じ塗り（見た目と勢力の色は担当 EA が後で差し替える。統括の可 2026-12-10）。
//   rivals.js が addFoeArms(RIVALS, { asTeisoku, katanaAt, bladeRings }) を 1 回呼ぶ。形の作り（add・place・qTo・loft）は rivals.js の gearFn と同じ口。
//   輪郭で得物が分かること（docs/140 §2）：槍＝身の丈を大きく越える細い線と小さな穂先、薙刀＝長い柄と反った広い刃、二刀＝両手に一本ずつ、小太刀＝短い一本。
//   得物は崩れの割れ（kind 5 刃・7 棒）を持つ＝崩れの深さが得物の裂けで見える（rivals.js と同じ）。一つの得物は一つの形にまとめる（描画の回数を増やさない）。
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// 色付きの部品を一つの形にまとめる（頂点の色。rivals.js の棒と同じ作り）
function merge(parts) {
  const P = [], N = [], Cl = []; for (const [g0, hex] of parts) { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); const c = new THREE.Color(hex), pa = g.attributes.position, na = g.attributes.normal;
    for (let i = 0; i < pa.count; i++) { P.push(pa.getX(i), pa.getY(i), pa.getZ(i)); N.push(na.getX(i), na.getY(i), na.getZ(i)); Cl.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); return g;
}
const SHAFT = 0x4a3222, STEEL = 0xeef0f6, IRON = 0x2a2a30, WRAP = 0xb8a070;
export function addFoeArms(RIVALS, { asTeisoku, katanaAt, bladeRings }) {
  const grip = (G, dx = 0) => G.R.rightHand.clone().add(V((-0.072 + dx) * G.s, -0.03 * G.s, 0.012 * G.s));
  // 槍（2.5m）：右手は石突きから 1.0m。柄は細く長く、穂先は葉の形（0.3m）＋口金。左手は柄の前（動きの gd）
  const YARI = asTeisoku('槍', (G) => { const { add, place, qTo, loft, s, info } = G, hp = grip(G), q = qTo(V(0, 1, 0), V(0, 0, 1)), back = 1.0 * s, fwd = 1.5 * s;
    const sh = merge([[new THREE.CylinderGeometry(0.015 * s, 0.018 * s, back + fwd, 8, 30).translate(0, (fwd - back) / 2, 0), SHAFT], [new THREE.CylinderGeometry(0.024 * s, 0.02 * s, 0.07 * s, 8).translate(0, fwd - 0.03 * s, 0), IRON], [new THREE.CylinderGeometry(0.02 * s, 0.02 * s, 0.05 * s, 8).translate(0, -back + 0.02 * s, 0), IRON]]);
    add(place(sh, hp, q), SHAFT, 'rightHand', 1, 7);
    add(place(loft(bladeRings(s, 0.3 * s, 0.026 * s, 0.0, fwd / s * s, 10, 0, 0.006)), hp, q), STEEL, 'rightHand', 1, 5);
    info.tip = hp.clone().add(V(0, 0, fwd + 0.3 * s)); info.tipBack = hp.clone().add(V(0, 0, -back)); info.grip = hp.clone(); });
  // 薙刀（柄 1.9m＋刃 0.62m）：右手は石突きから 0.8m。反りの強い広い刃と鍔
  const NAGINATA = asTeisoku('薙刀', (G) => { const { add, place, qTo, loft, s, info } = G, hp = grip(G), q = qTo(V(0, 1, 0), V(0, 0, 1)), back = 0.8 * s, fwd = 1.1 * s;
    const sh = merge([[new THREE.CylinderGeometry(0.017 * s, 0.02 * s, back + fwd, 8, 30).translate(0, (fwd - back) / 2, 0), SHAFT], [new THREE.CylinderGeometry(0.022 * s, 0.022 * s, 0.16 * s, 8).translate(0, fwd - 0.08 * s, 0), WRAP], [new THREE.CylinderGeometry(0.05 * s, 0.05 * s, 0.012 * s, 12).translate(0, fwd, 0), IRON]]);
    add(place(sh, hp, q), SHAFT, 'rightHand', 1, 7);
    add(place(loft(bladeRings(s, 0.62 * s, 0.036 * s, 0.13 * s, fwd / s * s, 24, 0, 0.005)), hp, q), STEEL, 'rightHand', 1, 5);
    info.tip = hp.clone().add(V(0, 0, fwd + 0.62 * s)); info.tipBack = hp.clone().add(V(0, 0, -back)); info.grip = hp.clone(); });
  // 二刀（右 0.72m・左 0.6m）：両手とも順手。左の刃は左手の骨に付く（左手の向きで動く）
  const NITO = asTeisoku('二刀', (G) => { const { add, place, qTo, s, THREE: T } = G, q = qTo(V(0, 1, 0), V(0, 0, 1)), hp = grip(G);
    katanaAt(G, hp, q, 0.72 * s, 0.017 * s, 0.03 * s, STEEL);
    add(place(new T.CylinderGeometry(0.015 * s, 0.016 * s, 0.24 * s, 8).translate(0, -0.03 * s, 0), hp, q), IRON, 'rightHand');
    const lp = G.R.leftHand.clone().add(V(0.072 * s, -0.03 * s, 0.012 * s)), tip0 = G.info.tip, grip0 = G.info.grip, back0 = G.info.tipBack;
    G.add(G.place(G.loft(bladeRings(s, 0.6 * s, 0.016 * s, 0.025 * s, 0.13 * s, 24, 0, 0.0032)), lp, q), STEEL, 'leftHand', 1, 5);
    add(place(new T.CylinderGeometry(0.015 * s, 0.016 * s, 0.2 * s, 8).translate(0, -0.02 * s, 0), lp, q), IRON, 'leftHand');
    G.info.tip = tip0; G.info.grip = grip0; G.info.tipBack = back0; G.info.tipL = lp.clone().add(V(0, 0, 0.73 * s)); });
  // 小太刀（刃 0.46m）：短い一本。片手
  const KODACHI = asTeisoku('小太刀', (G) => { const { add, place, qTo, s, THREE: T } = G, q = qTo(V(0, 1, 0), V(0, 0, 1)), hp = grip(G);
    katanaAt(G, hp, q, 0.46 * s, 0.018 * s, 0.02 * s, STEEL);
    add(place(new T.CylinderGeometry(0.015 * s, 0.016 * s, 0.17 * s, 8).translate(0, -0.02 * s, 0), hp, q), IRON, 'rightHand');
    add(place(new T.CylinderGeometry(0.03 * s, 0.03 * s, 0.008 * s, 12).translate(0, 0.125 * s, 0), hp, q), WRAP, 'rightHand'); });
  Object.assign(RIVALS, { yari: YARI, naginata: NAGINATA, nito: NITO, kodachi: KODACHI });
}
