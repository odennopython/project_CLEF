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
  // ── 第 2 段（docs/140 §13.5、構えは EA の docs/139 §5.2）──
  // 鎖鎌：右手に鎌を立てる（柄 0.42m の先に、内へ曲がる刃 0.2m）。鎖と分銅は arms.js が描く（回る輪の大きさ・速さ・飛ぶ分銅は模擬の時刻で動く＝骨に付けると変えられない）
  const KUSARI = asTeisoku('鎖鎌', (G) => { const { add, place, qTo, loft, s, info } = G, hp = grip(G), q = qTo(V(0, 1, 0), V(0, 0, 1)), back = 0.1 * s, fwd = 0.32 * s;
    const sh = merge([[new THREE.CylinderGeometry(0.016 * s, 0.018 * s, back + fwd, 8, 8).translate(0, (fwd - back) / 2, 0), SHAFT], [new THREE.CylinderGeometry(0.02 * s, 0.02 * s, 0.03 * s, 8).translate(0, fwd - 0.01 * s, 0), IRON], [new THREE.TorusGeometry(0.022 * s, 0.006 * s, 6, 10).rotateY(Math.PI / 2).translate(0, -back - 0.02 * s, 0), IRON]]);
    add(place(sh, hp, q), SHAFT, 'rightHand', 1, 7);
    const bl = loft(bladeRings(s, 0.22 * s, 0.024 * s, 0.07 * s, 0, 14, 0, 0.004)); bl.rotateZ(Math.PI / 2); bl.translate(0.01 * s, fwd - 0.01 * s, 0);   // 刃は柄の先から横（手の −x＝内）へ、反りは手前へ
    add(place(bl, hp, q), STEEL, 'rightHand', 1, 5);
    info.tip = hp.clone().add(V(-0.22 * s, 0, fwd)); info.tipBack = hp.clone().add(V(0, 0, -back)); info.grip = hp.clone(); });
  // 十手：全長 40cm（握り 11cm＋棒身 29cm）。手元の鉤（棒と平行の 1 本、真鍮色）は棒身の根元＝刃を受け止める所に見える。統括の差し戻し（c713de2）：1 回目は棒が長く、崩れの裂けで継ぎ目が開いて 1m を越える棒・鉤付きの槍に見えた
  //   ＝短いのに刀を止めるのが読みの芯。崩れの裂け（kind 7）は付けない（短い一本は裂けて開くと長く見える）
  const JITTE = asTeisoku('十手', (G) => { const { add, place, qTo, s, info } = G, hp = grip(G), q = qTo(V(0, 1, 0), V(0, 0, 1)), back = 0.11 * s, fwd = 0.29 * s, BR = 0xc9a24a;
    const rod = merge([[new THREE.CylinderGeometry(0.012 * s, 0.015 * s, fwd, 8, 2).translate(0, fwd / 2 + 0.02 * s, 0), STEEL], [new THREE.CylinderGeometry(0.018 * s, 0.018 * s, back + 0.02 * s, 8).translate(0, (0.02 * s - back) / 2, 0), WRAP],
      [new THREE.BoxGeometry(0.06 * s, 0.02 * s, 0.02 * s).translate(-0.026 * s, 0.03 * s, 0), BR], [new THREE.CylinderGeometry(0.009 * s, 0.011 * s, 0.1 * s, 6).translate(-0.05 * s, 0.085 * s, 0), BR], [new THREE.TorusGeometry(0.02 * s, 0.006 * s, 6, 10).rotateY(Math.PI / 2).translate(0, -back - 0.015 * s, 0), BR]]);
    add(place(rod, hp, q), STEEL, 'rightHand', 1, 0);
    info.tip = hp.clone().add(V(0, 0, fwd + 0.02 * s)); info.tipBack = hp.clone().add(V(0, 0, -back)); info.grip = hp.clone(); });
  // 鉄扇：両手に開いた扇（半径 0.3m、150° の扇形）。開いた面は手の x–z（刀の刃の面と同じ）＝腕を体の外へ開くと両脇の半円になる（docs/139 §5.2）。親骨は鉄、扇面は真鍮色
  const fan = (s) => merge([[new THREE.CylinderGeometry(0.3 * s, 0.3 * s, 0.008 * s, 14, 1, false, -1.31, 2.62).rotateX(-Math.PI / 2).translate(0, 0.02 * s, 0), 0xb89a50], [new THREE.CylinderGeometry(0.31 * s, 0.31 * s, 0.012 * s, 14, 1, true, -1.31, 2.62).rotateX(-Math.PI / 2).translate(0, 0.02 * s, 0), IRON], [new THREE.CylinderGeometry(0.012 * s, 0.012 * s, 0.1 * s, 6).translate(0, -0.03 * s, 0), IRON]]);
  const TESSEN = asTeisoku('鉄扇', (G) => { const { add, place, qTo, s, info } = G, hp = grip(G), q = qTo(V(0, 1, 0), V(0, 0, 1));
    add(place(fan(s), hp, q), 0xb89a50, 'rightHand', 1, 7);
    const lp = G.R.leftHand.clone().add(V(0.072 * s, -0.03 * s, 0.012 * s)); add(place(fan(s), lp, q), 0xb89a50, 'leftHand', 1, 7);
    info.tip = hp.clone().add(V(0, 0, 0.32 * s)); info.tipBack = hp.clone().add(V(0, 0, -0.05 * s)); info.grip = hp.clone(); info.tipL = lp.clone().add(V(0, 0, 0.32 * s)); });
  // 投げ物：右手にクナイ（菱の刃 0.16m＋輪の柄）。左手に逆手の短刀（刃は手の −z＝肘の側へ）
  const KUNAI = asTeisoku('投げ物', (G) => { const { add, place, qTo, loft, s, info } = G, hp = grip(G), q = qTo(V(0, 1, 0), V(0, 0, 1));
    const kn = merge([[new THREE.CylinderGeometry(0.01 * s, 0.011 * s, 0.1 * s, 6).translate(0, -0.01 * s, 0), WRAP], [new THREE.TorusGeometry(0.02 * s, 0.005 * s, 6, 10).rotateY(Math.PI / 2).translate(0, -0.08 * s, 0), IRON], [new THREE.OctahedronGeometry(0.03 * s, 0).scale(1, 2.8, 0.35).translate(0, 0.12 * s, 0), STEEL]]);
    add(place(kn, hp, q), STEEL, 'rightHand', 1, 5);
    const lp = G.R.leftHand.clone().add(V(0.072 * s, -0.03 * s, 0.012 * s)), ql = qTo(V(0, 1, 0), V(0, 0, -1));
    add(place(loft(bladeRings(s, 0.3 * s, 0.015 * s, 0.01 * s, 0.06 * s, 12, 0, 0.003)), lp, ql), STEEL, 'leftHand', 1, 5);
    add(place(new THREE.CylinderGeometry(0.013 * s, 0.014 * s, 0.12 * s, 8), lp, ql), IRON, 'leftHand');
    info.tip = hp.clone().add(V(0, 0, 0.2 * s)); info.tipBack = hp.clone().add(V(0, 0, -0.1 * s)); info.grip = hp.clone(); });
  // ── 第 3 段：勢力の得物（統括 2026-12-11：S3 渡り衆・S4 鳶。EA docs/139 §5 の役）──
  // 竹棹（棹差し）：約 3m の青竹。右手は竿尻から 1.0m。節（白っぽい輪）を 0.4m ごと＝遠目にも竹と読める。長さが今の得物で一番＝間合いが遠い
  const BAMBOO = 0xc8c880, NODE = 0xf0e8c0, WOOD = 0x7a5a38, HEAD = 0x5a3e26;
  const SAO = asTeisoku('竹棹', (G) => { const { add, place, qTo, s, info } = G, hp = grip(G), q = qTo(V(0, 1, 0), V(0, 0, 1)), back = 1.0 * s, fwd = 2.0 * s;
    const parts = [[new THREE.CylinderGeometry(0.026 * s, 0.034 * s, back + fwd, 8, 30).translate(0, (fwd - back) / 2, 0), BAMBOO]];
    for (let y = -back + 0.15 * s; y < fwd; y += 0.4 * s) parts.push([new THREE.CylinderGeometry(0.038 * s, 0.038 * s, 0.03 * s, 8).translate(0, y, 0), NODE]);
    parts.push([new THREE.BoxGeometry(0.16 * s, 0.4 * s, 0.014 * s).translate(0.09 * s, fwd - 0.24 * s, 0), 0xf04a3a], [new THREE.BoxGeometry(0.16 * s, 0.014 * s, 0.4 * s).translate(0, fwd - 0.24 * s, 0.09 * s), 0xf04a3a], [new THREE.BoxGeometry(0.12 * s, 0.22 * s, 0.014 * s).translate(0.07 * s, fwd - 0.55 * s, 0), 0xf4f0e8]);   // 十字に 2 枚＝どの向きから見ても布の面が見える   // 竿先の布（朱と白）：突きの予兆で竿先の向き＝点の来る所が一目で分かる（統括の差し戻し：宵の路面で竿先が読めなかった）
    add(place(merge(parts), hp, q), BAMBOO, 'rightHand', 1, 7);
    info.tip = hp.clone().add(V(0, 0, fwd)); info.tipBack = hp.clone().add(V(0, 0, -back)); info.grip = hp.clone(); });
  // 櫂：柄 1.4m の先に幅広の水搔き（0.55m×0.17m、板）。右手は柄頭から 0.45m。面が広い＝「面で叩く・掻き上げる」が輪郭で読める
  const KAI = asTeisoku('櫂', (G) => { const { add, place, qTo, s, info } = G, hp = grip(G), q = qTo(V(0, 1, 0), V(0, 0, 1)), back = 0.45 * s, fwd = 0.95 * s;
    const g = merge([[new THREE.CylinderGeometry(0.02 * s, 0.022 * s, back + fwd, 8, 20).translate(0, (fwd - back) / 2, 0), WOOD], [new THREE.BoxGeometry(0.21 * s, 0.6 * s, 0.026 * s, 1, 8, 1).translate(0, fwd + 0.28 * s, 0), 0xf0dcac], [new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 0.08 * s, 8).translate(0, -back, 0), HEAD]]);
    add(place(g, hp, q), WOOD, 'rightHand', 1, 7);
    info.tip = hp.clone().add(V(0, 0, fwd + 0.52 * s)); info.tipBack = hp.clone().add(V(0, 0, -back)); info.grip = hp.clone(); });
  // 鳶口：柄 1.7m の先に鉄の鉤（鳶の嘴の形、柄に直角に下へ曲がる 0.2m）。右手は柄尻から 0.6m
  const TOBIGUCHI = asTeisoku('鳶口', (G) => { const { add, place, qTo, s, info } = G, hp = grip(G), q = qTo(V(0, 1, 0), V(0, 0, 1)), back = 0.6 * s, fwd = 1.1 * s;
    const g = merge([[new THREE.CylinderGeometry(0.018 * s, 0.021 * s, back + fwd, 8, 24).translate(0, (fwd - back) / 2, 0), WOOD], [new THREE.CylinderGeometry(0.026 * s, 0.026 * s, 0.1 * s, 8).translate(0, fwd - 0.03 * s, 0), IRON],
      [new THREE.CylinderGeometry(0.02 * s, 0.034 * s, 0.34 * s, 6).rotateZ(Math.PI / 2 - 0.35).translate(-0.16 * s, fwd + 0.04 * s, 0), STEEL], [new THREE.ConeGeometry(0.024 * s, 0.12 * s, 6).rotateZ(Math.PI - 0.5).translate(-0.33 * s, fwd - 0.04 * s, 0), STEEL]]);   // 鉤は大きく明るい鋼（1 回目の撮りでは小さく暗く、ただの棒に見えた）
    add(place(g, hp, q), WOOD, 'rightHand', 1, 7);
    info.tip = hp.clone().add(V(-0.33 * s, 0, fwd)); info.tipBack = hp.clone().add(V(0, 0, -back)); info.grip = hp.clone(); });
  // 掛矢：柄 0.95m の先に樫の槌の頭（長さ 0.34m・径 0.19m、柄に直角）。右手は柄尻から 0.25m。頭が大きい＝重い溜めの得物
  const KAKEYA = asTeisoku('掛矢', (G) => { const { add, place, qTo, s, info } = G, hp = grip(G), q = qTo(V(0, 1, 0), V(0, 0, 1)), back = 0.25 * s, fwd = 0.7 * s;
    const g = merge([[new THREE.CylinderGeometry(0.02 * s, 0.024 * s, back + fwd, 8, 12).translate(0, (fwd - back) / 2, 0), WOOD], [new THREE.CylinderGeometry(0.095 * s, 0.095 * s, 0.34 * s, 12, 4).rotateZ(Math.PI / 2).translate(0, fwd + 0.04 * s, 0), 0x8a6a42],
      [new THREE.CylinderGeometry(0.1 * s, 0.1 * s, 0.025 * s, 12).rotateZ(Math.PI / 2).translate(0.15 * s, fwd + 0.04 * s, 0), IRON], [new THREE.CylinderGeometry(0.1 * s, 0.1 * s, 0.025 * s, 12).rotateZ(Math.PI / 2).translate(-0.15 * s, fwd + 0.04 * s, 0), IRON]]);
    add(place(g, hp, q), WOOD, 'rightHand', 1, 7);
    info.tip = hp.clone().add(V(0, 0, fwd + 0.13 * s)); info.tipBack = hp.clone().add(V(0, 0, -back)); info.grip = hp.clone(); });
  Object.assign(RIVALS, { yari: YARI, naginata: NAGINATA, nito: NITO, kodachi: KODACHI, kusari: KUSARI, jitte: JITTE, tessen: TESSEN, kunai: KUNAI, sao: SAO, kai: KAI, tobiguchi: TOBIGUCHI, kakeya: KAKEYA });
}
