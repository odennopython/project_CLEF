// motion.js：骨の共通の扱い（Rig）、手足の IK、手付けのキー（待機・弾き・斬り・屈み・跳び）。モーションキャプチャ無し。
// 「模型の座標」＝ +x：進行方向（体の左。板の前）、+y：上、+z：体の正面（相手のいる側）。単位は身長 1.6m の人物でのメートル（Rig.s で実寸へ）。
// 姿勢は「腰の位置と向き・胸の向き・頭の向き・両手の位置・肘の向き・刀の向き・板」を絶対値で持つ（旧 char.js と同じ考え方）。脚は板の上の足へ IK。
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const _m = new THREE.Matrix4(), _a = V(), _b = V(), _c = V(), _q = Q(), _e = new THREE.Euler();
const CHAIN = { spine: 'hips', chest: 'spine', upperChest: 'chest', neck: 'upperChest', head: 'neck',
  leftShoulder: 'upperChest', leftUpperArm: 'leftShoulder', leftLowerArm: 'leftUpperArm', leftHand: 'leftLowerArm',
  rightShoulder: 'upperChest', rightUpperArm: 'rightShoulder', rightLowerArm: 'rightUpperArm', rightHand: 'rightLowerArm',
  leftUpperLeg: 'hips', leftLowerLeg: 'leftUpperLeg', leftFoot: 'leftLowerLeg', leftToes: 'leftFoot',
  rightUpperLeg: 'hips', rightLowerLeg: 'rightUpperLeg', rightFoot: 'rightLowerLeg', rightToes: 'rightFoot' };
const ORDER = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'leftShoulder', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'rightShoulder', 'rightUpperArm', 'rightLowerArm', 'rightHand', 'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'leftToes', 'rightUpperLeg', 'rightLowerLeg', 'rightFoot', 'rightToes'];

// 2本の軸の対応から回転を作る：rest の (p,s) を (P,S) へ
function quatAxes(p, s, P, S, out) {
  const bas = (a, b, m) => { const x = _a.copy(a).normalize(), z = _b.crossVectors(x, b).normalize(), y = _c.crossVectors(z, x); return m.makeBasis(x.clone(), y.clone(), z.clone()); };
  const mr = bas(p, s, new THREE.Matrix4()), mt = bas(P, S, new THREE.Matrix4());
  return out.setFromRotationMatrix(mt.multiply(mr.transpose()));
}
// 関節の位置：付け根 A、目標 T、長さ a,b、曲げる向き pole
function twoBone(A, T, a, b, pole, mid, end) {
  const dir = _a.subVectors(T, A); let d = dir.length(); dir.normalize(); d = Math.min(Math.max(d, Math.abs(a - b) + 1e-3), (a + b) * 0.999);
  const c = (a * a + d * d - b * b) / (2 * a * d), h = a * Math.sqrt(Math.max(0, 1 - c * c));
  const po = _b.copy(pole).addScaledVector(dir, -pole.dot(dir)); if (po.lengthSq() < 1e-8) po.set(0, 0, 1); po.normalize();
  mid.copy(A).addScaledVector(dir, a * c).addScaledVector(po, h); end.copy(A).addScaledVector(dir, d); return po.clone();
}

// Rig：humanoid の骨の「静止の相対位置」と、模型の座標での回転を持つ。apply() が実物の骨へ写す。
export class Rig {
  constructor(rest, hasFn) {   // rest：{name: Vector3（模型の座標での静止位置）}
    this.has = {}; this.off = {}; this.par = {}; this.wq = {}; this.wp = {}; this.lq = {};
    for (const n of ORDER) { if (!rest[n]) continue; this.has[n] = true; let p = CHAIN[n]; while (p && !rest[p]) p = CHAIN[p]; this.par[n] = p || null; this.off[n] = p ? rest[n].clone().sub(rest[p]) : rest[n].clone(); this.wq[n] = Q(); this.wp[n] = V(); this.lq[n] = Q(); }
    this.rest = rest; this.H = rest.head.y; this.s = (rest.head.y + 0.12 * rest.head.y / 1.38) / 1.6;   // 身長の比
    this.hipY = rest.hips.y; this.ankle = rest.leftFoot.y;
    this.legA = this.off.leftLowerLeg.length(); this.legB = this.off.leftFoot.length(); this.armA = this.off.leftLowerArm.length(); this.armB = this.off.leftHand.length();
    this.hipsPos = V(); this.board = { y: 0, pitch: 0, roll: 0 }; this.jy = 0;
    this.ext = { by: 0, headYaw: 0, headK: 0 };   // slice2：板の向き（体に対する横回し。足は板についていく）、頭の向きの上書き（相手を見る。headK＝効かせる量）
  }
  setW(n, q) { if (!this.has[n]) return; this.wq[n].copy(q); const p = this.par[n]; if (p) { this.lq[n].copy(this.wq[p]).invert().multiply(q); this.wp[n].copy(this.off[n]).applyQuaternion(this.wq[p]).add(this.wp[p]); } else { this.lq[n].copy(q); this.wp[n].copy(this.hipsPos); } }
  posOf(n) { const p = this.par[n]; return this.wp[n].copy(this.off[n]).applyQuaternion(this.wq[p]).add(this.wp[p]); }
  // 姿勢 P（下の mk の形）を解いて、全部の骨の回転を決める
  solve(P) {
    const s = this.s, DECK = 0.115 * s, eul = (r) => _q.setFromEuler(_e.set(r[1], r[0], r[2], 'YXZ')).clone();
    const stand = this.hipY + DECK;
    this.jy = P.jy * s; this.board.y = 0; this.board.pitch = P.bd[0]; this.board.roll = P.bd[1];
    this.hipsPos.set(P.hp[0] * s, stand + P.hp[1] * s, P.hp[2] * s);
    const X = this.ext, hk = X.headK || 0; const qh = eul(P.hr), qc = eul(hk ? [P.cr[0] + (X.headYaw - P.hd[0]) * hk * 0.3, P.cr[1], P.cr[2]] : P.cr), qhd = eul(hk ? [P.hd[0] + (X.headYaw - P.hd[0]) * hk, P.hd[1], P.hd[2]] : P.hd);
    this.setW('hips', qh);
    this.setW('spine', Q().copy(qh).slerp(qc, 0.3)); this.setW('chest', Q().copy(qh).slerp(qc, 0.65)); this.setW('upperChest', qc);
    this.setW('neck', Q().copy(qc).slerp(qhd, 0.45)); this.setW('head', qhd);
    const top = this.has.upperChest ? 'upperChest' : 'chest';
    // 腕：手の位置へ IK。肩は手の高さに少しついていく
    for (const sd of ['left', 'right']) {
      const sg = sd === 'left' ? 1 : -1, hand = sd === 'left' ? P.lh : P.rh, pole = sd === 'left' ? P.le : P.re;
      const T = V(hand[0] * s, hand[1] * s + DECK, hand[2] * s);
      const shP = this.posOf(sd + 'Shoulder'); const lift = THREE.MathUtils.clamp((T.y - shP.y) / (0.5 * s), -0.3, 1) * 0.3;
      const qs = Q().copy(qc).multiply(_q.setFromEuler(_e.set(0, 0, sg * lift)).clone()); this.setW(sd + 'Shoulder', qs);
      const A = this.posOf(sd + 'UpperArm').clone(), mid = V(), end = V();
      const po = twoBone(A, T, this.armA, this.armB, V(pole[0], pole[1], pole[2]), mid, end);
      const rp = V(sg, 0, 0), rs = V(0, 0, -1);
      const d1 = mid.clone().sub(A), d2 = end.clone().sub(mid);
      this.setW(sd + 'UpperArm', quatAxes(rp, rs, d1, po, Q())); this.posOf(sd + 'LowerArm');
      // 前腕の「肘の外」は、上腕と前腕の面の中で前腕に直交する向き
      const po2 = po.clone().addScaledVector(d2.clone().normalize(), -po.dot(d2.clone().normalize()));
      const qf = quatAxes(rp, rs, d2, po2, Q()); this.setW(sd + 'LowerArm', qf);
      if (sd === 'right') {   // 刀を握る手：握りの軸（静止では +z）を刀の向きへ、指の向きは前腕の続き
        const sw = V(P.sw[0], P.sw[1], P.sw[2]).normalize(); this.setW('rightHand', quatAxes(V(0, 0, 1), V(-1, 0, 0), sw, d2.clone().normalize().multiplyScalar(1).addScaledVector(sw, 0), Q()));
      } else { const tw = Q().setFromAxisAngle(V(1, 0, 0), P.lw || 0); this.setW('leftHand', Q().copy(qf).multiply(tw)); }
    }
    // 脚：板の上の足へ IK。板は跳びで傾く（足は板についていく）
    const qb = Q().setFromAxisAngle(V(0, 1, 0), X.by || 0).multiply(_q.setFromEuler(_e.set(P.bd[1], 0, P.bd[0], 'ZXY')));   // 板の横回し → 傾き
    for (const sd of ['left', 'right']) {
      const sg = sd === 'left' ? 1 : -1, f = sd === 'left' ? P.lf : P.rf;
      const A = this.posOf(sd + 'UpperLeg').clone();
      const T = V((sg * 0.27 + f[0]) * s, f[1] * s, f[2] * s).applyQuaternion(qb); T.y += DECK + this.ankle;
      const yaw = (sd === 'left' ? 1 : -1) * 0.22 + (f[3] || 0);
      const qf = Q().copy(qb).multiply(_q.setFromAxisAngle(V(0, 1, 0), yaw).clone());
      const pole = V(sg * (0.35 + P.kn), 0.0, 1).applyQuaternion(Q().setFromAxisAngle(V(0, 1, 0), P.hr[0] * 0.6));
      const mid = V(), end = V(); const po = twoBone(A, T, this.legA, this.legB, pole, mid, end);
      const rp = V(0, -1, 0), rs = V(0, 0, 1), d1 = mid.clone().sub(A), d2 = end.clone().sub(mid);
      this.setW(sd + 'UpperLeg', quatAxes(rp, rs, d1, po, Q())); this.posOf(sd + 'LowerLeg');
      const po2 = po.clone().addScaledVector(d2.clone().normalize(), -po.dot(d2.clone().normalize()));
      this.setW(sd + 'LowerLeg', quatAxes(rp, rs, d2, po2, Q())); this.setW(sd + 'Foot', qf); this.setW(sd + 'Toes', qf);
    }
  }
}

// ───────── キー ─────────
const BASE = { hp: [0, -0.1, 0.0], hr: [0.3, 0.1, 0], cr: [0.42, 0.2, 0.0], hd: [0.85, 0.02, 0], rh: [-0.34, 0.82, 0.16], re: [-0.6, -0.5, -0.6], lh: [0.36, 0.98, 0.2], le: [0.5, -0.7, -0.5], lw: 0,
  sw: [-0.8, -0.42, 0.3], lf: [0, 0, 0, 0], rf: [0, 0, 0, 0], kn: 0, bd: [0, 0], jy: 0 };
const KEYS = Object.keys(BASE);
export const mk = (b, o) => { const r = {}; for (const k of KEYS) r[k] = Array.isArray(b[k]) ? b[k].slice() : b[k]; if (o) for (const k in o) r[k] = Array.isArray(o[k]) ? o[k].slice() : o[k]; return r; };
// 補間の曲線（docs/01「人物の動きの補間」）：snap＝キーポーズへ速く入って止まる（最初の1/4で8割）、settle＝戻りの減速、in＝加速（振りの途中の中割りへ）、lin＝止めのコマの小さな漂い（ムービングホールド）
const EASE = { lin: (t) => t, io: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t) * (1 - t), in: (t) => t * t * t, step: () => 1, snap: (t) => 1 - Math.pow(1 - t, 4), settle: (t) => 1 - Math.pow(1 - t, 3),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
export const easeOut = EASE.settle;
export function lerpPose(a, b, t, out) { for (const k of KEYS) { if (Array.isArray(a[k])) { for (let i = 0; i < a[k].length; i++) out[k][i] = a[k][i] + ((b[k][i] || 0) - a[k][i]) * t; } else out[k] = a[k] + (b[k] - a[k]) * t; } return out; }

// 構え（刀を体の前に立てる）
const GUARD = mk(BASE, { hp: [0.0, -0.13, 0.02], hr: [0.2, 0.12, 0], cr: [0.18, 0.18, 0], hd: [0.3, 0.02, 0], rh: [-0.1, 1.02, 0.36], re: [-0.7, -0.6, -0.2], sw: [0.3, 0.86, 0.34], lh: [0.2, 0.96, 0.3], le: [0.6, -0.7, -0.2] });
const A = {};
const def = (name, dur, loop, keys) => { A[name] = { dur, loop, keys: keys.map((k) => ({ at: k[0], p: k[1], e: EASE[k[2] || 'io'] })) }; };
// 待機：板の上で膝と腰がゆっくり沈み、上体が遅れてついていく
def('idle', 2.4, true, [[0, BASE], [0.25, mk(BASE, { hp: [0.01, -0.125, 0.02], hr: [0.32, 0.13, 0.02], cr: [0.46, 0.24, 0.02], hd: [0.9, 0.0, -0.03], rh: [-0.36, 0.79, 0.17], lh: [0.38, 0.95, 0.22], sw: [-0.8, -0.46, 0.3] })],
  [0.5, mk(BASE, { hp: [0.0, -0.085, -0.01], hr: [0.27, 0.08, -0.02], cr: [0.38, 0.16, -0.02], hd: [0.8, 0.04, 0.03], rh: [-0.33, 0.85, 0.15], lh: [0.35, 1.0, 0.18], sw: [-0.8, -0.38, 0.3] })],
  [0.75, mk(BASE, { hp: [-0.01, -0.11, 0.01], hr: [0.3, 0.11, 0.0], cr: [0.44, 0.21, 0.0], hd: [0.86, 0.02, 0.0], lh: [0.37, 0.97, 0.21] })], [1, BASE]]);
// 以下の4動作は「詰めとタメ」で打ち、ポーズは大袈裟に（教科書 G02 やり過ぎてちょうど・G05 攻撃ポーズは誇張し左右非対称にひねる・G06 フォロースルー・G08 対称と直線を崩す・G18 二軸で回す）：
//  ・0 のキー＝入力の最初のコマで出る極端な構え（step。前の姿勢からは lab.js の短いブレンド 0.05 秒で入る）
//  ・決めのポーズへは snap（2〜4コマで入りきる）→ 決めを lin の小さな漂いで長く止めて見せる（均等な中割りにしない）
//  ・振りの途中は中割りを加速して通過（in）。戻りは settle で大きく長く
//  ・腰（hr）と胸（cr）は逆にひねる。手・刀は体の輪郭の外へ出す（後ろ姿でも横からでも、輪郭だけで何をしたか読める）
// 弾き：低く沈んで刀を真横に寝かせて受け止める形（左手は峰に添える）→ 跳ね上げて上体を反らす（止め）→ 構え
const PAR0 = mk(GUARD, { hp: [-0.02, -0.36, 0.02], hr: [0.45, 0.2, 0], cr: [-0.35, 0.45, -0.1], hd: [0.5, 0.15, 0], rh: [-0.34, 1.0, 0.36], re: [-0.8, -0.4, -0.2], sw: [1, 0.12, 0.12], lh: [0.2, 1.06, 0.4], le: [0.7, -0.6, -0.3], kn: 0.45 });
const PARX = mk(PAR0, { hp: [-0.03, -0.42, 0.04], cr: [-0.42, 0.55, -0.12], hd: [0.55, 0.2, 0], rh: [-0.36, 0.98, 0.42], sw: [1, 0.2, 0.18], lh: [0.24, 1.08, 0.46], kn: 0.55 });
const PARXH = mk(PARX, { hp: [-0.03, -0.41, 0.04], rh: [-0.35, 0.99, 0.43] });
const PUP = mk(GUARD, { hp: [0.02, -0.12, 0.02], hr: [-0.25, -0.12, 0.05], cr: [0.5, -0.38, 0.18], hd: [0.2, -0.25, 0], rh: [0.06, 1.62, 0.36], re: [-0.5, -0.2, -0.8], sw: [0.55, 0.95, -0.25], lh: [0.62, 0.95, -0.3], le: [0.6, -0.4, 0.5], kn: 0.1, bd: [-0.06, 0] });
const PUPH = mk(PUP, { hp: [0.02, -0.13, 0.02], rh: [0.05, 1.6, 0.35], sw: [0.5, 0.97, -0.25] });
def('parry', 0.68, false, [[0, PAR0, 'step'], [0.07, PARX, 'snap'], [0.22, PARXH, 'lin'], [0.3, PUP, 'snap'], [0.62, PUPH, 'lin'], [1, GUARD, 'settle']]);
// 斬り：刀を右肩の後ろへ大きく引き、腰は前・胸は後ろへ逆にひねる溜め（最初のコマ）→ さらに引き絞る →
//      刀が相手を向く水平の中割りを加速して通り → 体の外を回って左下へ振り抜く（刀の弧は約 200°）。決めは長く止め、左手は後ろへ流す
const S0 = mk(GUARD, { hp: [-0.1, -0.24, -0.05], hr: [0.35, 0.1, 0], cr: [-1.15, 0.12, 0.2], hd: [0.7, 0.08, 0], rh: [-0.5, 1.5, -0.12], re: [-0.8, 0.3, -0.6], sw: [-0.55, 0.45, -0.7], lh: [0.35, 1.2, 0.36], le: [0.8, -0.5, 0.2], kn: 0.3 });
const S0X = mk(S0, { hp: [-0.13, -0.27, -0.07], hr: [0.42, 0.1, 0], cr: [-1.3, 0.14, 0.24], rh: [-0.54, 1.54, -0.18], sw: [-0.45, 0.5, -0.74] });
const SM = mk(GUARD, { hp: [0.04, -0.3, 0.08], hr: [0.2, 0.2, 0], cr: [0.15, 0.3, 0], hd: [0.4, 0.1, 0], rh: [-0.08, 1.2, 0.66], re: [-0.6, -0.4, -0.7], sw: [-0.05, 0.12, 1], lh: [0.2, 1.0, -0.1], le: [0.7, -0.4, 0.2], kn: 0.35 });
const S1X = mk(GUARD, { hp: [0.16, -0.36, 0.14], hr: [0.85, 0.3, -0.05], cr: [1.45, 0.5, -0.25], hd: [0.75, 0.2, 0.05], rh: [0.5, 0.74, 0.62], re: [-0.3, -0.6, -0.7], sw: [0.6, -0.55, 0.58], lh: [-0.32, 1.25, -0.45], le: [0.4, -0.4, 0.8], kn: 0.45, bd: [0.04, 0.03] });
const S1H = mk(S1X, { hp: [0.15, -0.35, 0.14], rh: [0.49, 0.75, 0.61], sw: [0.6, -0.52, 0.6] });
// 振りの時刻を当たり（combat.js：振り始めから 35〜80ms）に合わせた（docs/75 §12.1）：旧は振りの中ほどが 104ms・振り終わりが 148ms で、当たりと止め（ヒットストップ）が構えのまま来て、刀は止めの後に 1〜2コマで飛んでいた＝光の弧が描けなかった。
//  今は 構え 0→32ms、振りの中ほど 54ms、振り終わり 86ms。止めの絵が「振りの中ほど」になる（原理09：止まっている間のポーズが最も記憶に残る）
def('slash', 0.72, false, [[0, S0, 'step'], [0.045, S0X, 'lin'], [0.075, SM, 'in'], [0.12, S1X, 'snap'], [0.62, S1H, 'lin'], [1, GUARD, 'settle']]);
// 屈み：最初のコマで沈み始め、2〜3コマで地面すれすれ（上体を板と平行に畳む。刀は背に沿って後ろへ寝かせ、左手は板の先に触れる）→ 止める → 構え
const DK = mk(BASE, { hp: [-0.02, -0.6, -0.12], hr: [0.25, 0.75, 0], cr: [0.35, 1.38, 0.05], hd: [0.55, 0.55, 0], rh: [-0.48, 0.36, -0.04], re: [-0.5, 0.6, -0.6], sw: [-1, 0.1, -0.05], lh: [0.42, 0.06, 0.28], le: [0.8, 0.2, -0.3], kn: 0.75 });
const DK0 = mk(DK, { hp: [-0.02, -0.42, -0.08], cr: [0.35, 0.95, 0.05], hd: [0.55, 0.4, 0] }), DKX = mk(DK, { hp: [-0.02, -0.64, -0.13], cr: [0.35, 1.45, 0.05] }), DKH = mk(DK, { hp: [-0.02, -0.59, -0.12], hd: [0.57, 0.5, 0] });
def('duck', 0.66, false, [[0, DK0, 'step'], [0.07, DKX, 'snap'], [0.17, DK, 'settle'], [0.66, DKH, 'lin'], [1, GUARD, 'settle']]);
// 跳び（オーリー）：最初のコマで沈む → さらに沈む → 後ろ足で弾いて伸び上がる → 膝を胸まで抱えて大きく畳んだ頂点で止める（滞空。刀は後ろへ流し、左腕は前へ） → 落ちながら脚を伸ばす → 着地で深く沈む
const J0 = mk(BASE, { hp: [-0.04, -0.36, 0], cr: [0.4, 0.6, 0], rh: [-0.42, 0.55, 0.2], lh: [0.42, 0.65, 0.25], kn: 0.4 });
const J0X = mk(J0, { hp: [-0.05, -0.44, 0], cr: [0.4, 0.75, 0] });
const J1 = mk(BASE, { hp: [-0.1, -0.04, 0], hr: [0.3, -0.05, -0.15], cr: [0.4, -0.12, -0.12], hd: [0.8, -0.1, 0], rh: [-0.6, 1.3, 0.0], re: [-0.8, -0.4, -0.2], sw: [-0.7, 0.6, 0.1], lh: [0.55, 1.45, 0.1], le: [0.8, -0.5, -0.2], bd: [0.45, 0], jy: 0.3, kn: 0.2 });
const J2 = mk(BASE, { hp: [0.02, -0.55, 0.02], hr: [0.3, 0.35, 0], cr: [0.45, 0.75, 0.05], hd: [0.85, 0.2, 0], rh: [-0.68, 0.95, -0.12], re: [-0.8, -0.2, -0.3], sw: [-0.85, 0.3, -0.3], lh: [0.6, 1.0, 0.3], le: [0.8, -0.4, -0.3], bd: [0.0, 0.06], jy: 0.95, kn: 0.85 });
const J2H = mk(J2, { hp: [0.02, -0.53, 0.02], jy: 0.92, rh: [-0.66, 0.97, -0.12] });
const J3 = mk(BASE, { hp: [0.03, -0.25, 0], cr: [0.42, 0.3, 0], rh: [-0.5, 0.95, 0.12], sw: [-0.8, 0.1, 0.3], lh: [0.5, 1.05, 0.2], bd: [-0.12, 0], jy: 0.32, kn: 0.3 });
def('jump', 0.72, false, [[0, J0, 'step'], [0.08, J0X, 'snap'], [0.19, J1, 'snap'], [0.37, J2, 'snap'], [0.58, J2H, 'lin'], [0.72, J3, 'in'], [0.8, mk(J0X, { hp: [0.02, -0.48, 0], jy: 0 }), 'snap'], [1, GUARD, 'settle']]);
export const ANIMS = A;

// t 秒の姿勢。fps>0 ならコマ打ち（その fps の境目に丸める）。非ループは終わったら最後のキーで止まる
const _P = mk(BASE);
export function sample(name, t, fps) {
  const d = A[name]; if (fps > 0) t = Math.floor(t * fps + 1e-6) / fps;
  let k = t / d.dur; k = d.loop ? k - Math.floor(k) : Math.min(1, Math.max(0, k));
  const ks = d.keys; let i = 0; while (i < ks.length - 2 && k >= ks[i + 1].at) i++;
  const a = ks[i], b = ks[i + 1], u = b.at > a.at ? Math.min(1, Math.max(0, (k - a.at) / (b.at - a.at))) : 1;
  return lerpPose(a.p, b.p, b.e(u), _P);
}

// ───────── 縦切り（slice）で足したキー ─────────
// 主人公の残りの動作（combat.js が呼ぶ名前）と、相手（定速会・棒）の予兆・打ち・よろけ。手付けの考え方は上と同じ（詰めとタメ、輪郭の外へ、腰と胸は逆にひねる）。
// 相手の棒は右手で握り、sw がその向き（握りから先が 1.25m、後ろが 0.45m）。左手は棒の上（onStaff）に置いて両手で持つ。
const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const onStaff = (rh, sw, d) => { const n = nrm(sw); return [rh[0] + n[0] * d, rh[1] + n[1] * d, rh[2] + n[2] * d]; };
const E = (o, d = 0.32) => { const p = mk(GUARD, o); if (!o.lh) p.lh = onStaff(p.rh, p.sw, d); return p; };
// 主人公
const RDY = mk(GUARD, { hp: [0.0, -0.16, 0.03], cr: [0.25, 0.25, 0] });
def('ready', 0.7, false, [[0, mk(BASE), 'step'], [0.25, mk(GUARD, { rh: [-0.3, 1.25, -0.1], sw: [-0.3, 0.9, -0.2] }), 'snap'], [0.55, RDY, 'snap'], [1, GUARD, 'settle']]);
def('block', 0.34, false, [[0, PARX, 'step'], [0.5, PARXH, 'lin'], [1, GUARD, 'settle']]);
const DG = mk(GUARD, { hp: [0, -0.2, -0.22], hr: [0.2, -0.3, 0], cr: [0.1, -0.45, 0], hd: [0.3, -0.2, 0], rh: [-0.3, 0.9, -0.05], lh: [0.4, 1.1, -0.1], kn: 0.3 });
def('dodge', 0.45, false, [[0, DG, 'step'], [0.6, DG, 'lin'], [1, GUARD, 'settle']]);
const RC = mk(GUARD, { hp: [0, -0.16, -0.1], cr: [0.1, -0.25, 0.05], hd: [0.2, -0.2, 0], rh: [-0.2, 1.15, 0.15], sw: [0.1, 0.95, -0.3] });
def('recoil', 0.36, false, [[0, RC, 'step'], [0.5, RC, 'lin'], [1, GUARD, 'settle']]);
const HU = mk(GUARD, { hp: [0, -0.22, -0.16], hr: [0.25, -0.25, 0.05], cr: [0.3, -0.6, 0.25], hd: [0.1, -0.45, 0.1], rh: [-0.5, 1.0, -0.2], sw: [-0.6, 0.5, -0.5], lh: [0.5, 1.15, -0.2], kn: 0.3 });
def('hurt', 0.32, false, [[0, HU, 'step'], [0.55, HU, 'lin'], [1, GUARD, 'settle']]);
const FL = mk(HU, { hp: [0, -0.5, -0.25], cr: [0.3, -0.9, 0.3], hd: [0.1, -0.7, 0.2], kn: 0.7 });
def('fall', 1.2, false, [[0, HU, 'step'], [0.3, FL, 'snap'], [1, FL, 'lin']]);
def('finisher', 0.9, false, [[0, S0X, 'step'], [0.12, S0X, 'lin'], [0.16, SM, 'in'], [0.22, S1X, 'snap'], [0.85, S1H, 'lin'], [1, S1H, 'lin']]);
const WIN = mk(BASE, { hp: [0, -0.06, 0], cr: [0.2, 0.05, 0], hd: [0.5, 0.0, 0], rh: [-0.3, 0.8, 0.05], sw: [-0.9, -0.3, 0.1], lh: [0.3, 0.9, 0.1] });
def('win', 1.2, false, [[0, mk(BASE), 'step'], [0.4, WIN, 'settle'], [1, WIN, 'lin']]);
def('ride', 2.4, true, A.idle.keys.map((k) => [k.at, k.p, 'io']));
// 相手（定速会、棒）
const EG = E({ hp: [0, -0.12, 0.02], hr: [0.2, 0.1, 0], cr: [0.25, 0.18, 0], hd: [0.35, 0.05, 0], rh: [-0.18, 0.95, 0.25], re: [-0.7, -0.6, -0.2], sw: [0.25, 0.45, 0.85], le: [0.6, -0.7, -0.2] }, 0.34);
def('e_ride', 2.4, true, [[0, EG], [0.5, mk(EG, { hp: [0, -0.09, 0.01] }), 'io'], [1, EG, 'io']]);
// 横薙ぎ：棒を右肩の後ろへ大きく担ぎ、胸を逆へひねる（予兆の終わりへ向けて少しずつ引き絞る）→ 胸の高さで主人公へ水平に薙ぐ
const TS0 = E({ hp: [-0.08, -0.2, -0.08], hr: [0.35, 0.05, 0], cr: [-1.05, 0.1, 0.15], hd: [0.55, 0.12, 0], rh: [-0.42, 1.5, -0.18], re: [-0.8, 0.3, -0.6], sw: [-0.55, 0.3, -0.78], le: [0.8, -0.5, 0.2], kn: 0.3 }, 0.3);
const TS1 = E({ hp: [-0.1, -0.25, -0.1], hr: [0.42, 0.05, 0], cr: [-1.3, 0.12, 0.2], hd: [0.6, 0.12, 0], rh: [-0.46, 1.55, -0.24], re: [-0.8, 0.3, -0.6], sw: [-0.5, 0.36, -0.79], le: [0.8, -0.5, 0.2], kn: 0.35 }, 0.3);
const SS = E({ hp: [0.12, -0.3, 0.16], hr: [0.8, 0.25, 0], cr: [1.3, 0.35, -0.2], hd: [0.7, 0.15, 0], rh: [0.35, 1.2, 0.6], re: [-0.3, -0.6, -0.7], sw: [0.8, 0.05, 0.6], le: [0.4, -0.4, 0.8], kn: 0.4 }, 0.3);
def('tell_slash', 1, false, [[0, EG, 'step'], [0.18, TS0, 'snap'], [1, TS1, 'lin']]);
def('strike_slash', 0.3, false, [[0, TS1, 'step'], [0.25, SS, 'snap'], [1, mk(SS, { hp: [0.12, -0.3, 0.15] }), 'lin']]);
// 突き：棒を首の高さで水平に引き、先を主人公へ向ける → 体ごと突き出す（下が空く）
const TT0 = E({ hp: [-0.06, -0.2, -0.12], hr: [0.15, 0.05, 0], cr: [0.05, 0.05, 0], hd: [0.2, 0.05, 0], rh: [-0.25, 1.32, -0.18], re: [-0.8, 0.3, -0.6], sw: [0.0, 0.03, 1], kn: 0.35 }, 0.55);
const TT1 = mk(TT0, { hp: [-0.08, -0.24, -0.18], rh: [-0.26, 1.33, -0.26], lh: [-0.26, 1.35, 0.3] });
const ST = E({ hp: [0.02, -0.26, 0.22], hr: [0.25, 0.25, 0], cr: [0.3, 0.45, 0], hd: [0.3, 0.2, 0], rh: [-0.15, 1.32, 0.62], re: [-0.6, -0.4, -0.7], sw: [0.0, 0.02, 1], kn: 0.45 }, 0.5);
def('tell_thrust', 1, false, [[0, EG, 'step'], [0.18, TT0, 'snap'], [1, TT1, 'lin']]);
def('strike_thrust', 0.3, false, [[0, TT1, 'step'], [0.2, ST, 'snap'], [1, ST, 'lin']]);
// 足払い：低く沈み、棒の先を後ろ下へ引く → 足首の高さを水平に払う（上が空く）
const TW0 = E({ hp: [-0.05, -0.48, -0.05], hr: [0.4, 0.1, 0], cr: [-0.7, 0.55, 0.1], hd: [0.5, 0.35, 0], rh: [-0.42, 0.55, -0.05], re: [-0.7, 0.3, -0.4], sw: [-0.55, -0.35, -0.75], kn: 0.7 }, 0.3);
const TW1 = mk(TW0, { hp: [-0.06, -0.54, -0.07], cr: [-0.85, 0.6, 0.12], rh: [-0.46, 0.5, -0.1] });
const SW = E({ hp: [0.06, -0.5, 0.12], hr: [0.7, 0.2, 0], cr: [1.1, 0.6, -0.1], hd: [0.6, 0.35, 0], rh: [0.25, 0.45, 0.45], re: [-0.4, -0.3, -0.7], sw: [0.75, -0.3, 0.6], kn: 0.7 }, 0.3);
def('tell_sweep', 1, false, [[0, EG, 'step'], [0.18, TW0, 'snap'], [1, TW1, 'lin']]);
def('strike_sweep', 0.3, false, [[0, TW1, 'step'], [0.25, SW, 'snap'], [1, SW, 'lin']]);
// よろけ（差のあいだ）：のけぞって棒を振り上げたまま、腕が開く（左手は棒から離れる）→ ゆっくり戻る
const STG = mk(GUARD, { hp: [-0.05, -0.18, -0.16], hr: [0.1, -0.25, 0.05], cr: [0.2, -0.5, 0.15], hd: [0.3, -0.45, 0.1], rh: [-0.55, 1.35, -0.3], re: [-0.8, 0.2, -0.4], sw: [-0.35, 0.85, -0.4], lh: [0.5, 1.2, -0.25], le: [0.7, -0.3, -0.5], kn: 0.25 });
def('stagger', 1, false, [[0, STG, 'step'], [0.12, mk(STG, { hp: [-0.05, -0.22, -0.2], cr: [0.2, -0.6, 0.18] }), 'snap'], [0.7, STG, 'lin'], [1, mk(STG, { cr: [0.22, -0.2, 0.05], hd: [0.32, -0.1, 0] }), 'settle']]);
const RD = E({ hp: [0, -0.2, 0.05], hr: [0.2, 0.1, 0], cr: [0.15, 0.25, 0], hd: [0.3, 0.1, 0], rh: [-0.22, 1.1, 0.15], sw: [0.05, 0.15, 1] }, 0.4);
def('e_ready', 1, false, [[0, STG, 'step'], [0.35, RD, 'snap'], [1, RD, 'lin']]);
const BL = E({ hp: [0, -0.18, -0.04], cr: [0.15, 0.05, 0], hd: [0.3, 0, 0], rh: [-0.08, 0.9, 0.3], sw: [0.05, 1, 0.15] }, 0.42);
def('e_block', 0.34, false, [[0, BL, 'step'], [0.6, BL, 'lin'], [1, EG, 'settle']]);
const BR = mk(GUARD, { hp: [0, -0.34, -0.06], hr: [0.15, -0.1, 0.1], cr: [0.15, -0.2, 0.4], hd: [0.2, -0.15, 0.35], rh: [-0.25, 0.6, 0.05], sw: [-0.6, -0.6, 0.25], lh: [0.35, 0.68, 0.1], kn: 0.45 });
def('break', 1, true, [[0, BR], [0.5, mk(BR, { hp: [0, -0.37, -0.06] }), 'io'], [1, BR, 'io']]);
const DN = mk(BR, { hp: [0, -0.55, -0.3], cr: [0.1, -0.9, 0.1], hd: [0.1, -0.7, 0.1], rh: [-0.6, 0.7, -0.4], sw: [-0.7, -0.5, -0.4], lh: [0.6, 0.9, -0.4], kn: 0.8 });
def('down', 1.4, false, [[0, BR, 'step'], [0.15, DN, 'snap'], [1, DN, 'lin']]);

// ───────── 縦切り：2戦目・3戦目の相手（lab_char/motion.js の写し。docs/72 §11.3） ─────────
// ───────── 相手：猫足と無風（rivals.js・docs/72 §11） ─────────
// 予兆3種と打ち（docs/70：横斬り→弾き、突き→屈み、足払い→跳び）。予兆は長さ 1 の型（呼ぶ側が秒へ伸ばす）、打ちは 0.3 秒。
// 猫足：逆手の短い二刀。右手の刃は「sw の逆＋肘の側」、左手の刃は「肘の向き（le）＋肘の側」へ寝る（rivals.js の刃の向き）。
//   拍子外し＝**半拍ずれの溜め**：溜めに入って止め（0.12〜0.42）→ 腰だけが沈んで後ろへ半身遅れる（0.47。腕は溜めのまま＝虚。docs/70 C11・ride の「予兆の途中で半身遅れる」）→ もう一段深く溜め直す（0.78）。
//   早く応じた人は 0.47 の沈みを「打ち」と読み違える。本当の打ちは最後の溜め直しの後。
const NG = mk(GUARD, { hp: [0.02, -0.24, 0.05], hr: [0.3, 0.15, 0], cr: [0.3, 0.5, 0], hd: [0.45, -0.25, 0], rh: [-0.2, 1.02, 0.42], re: [-0.8, -0.6, -0.2], sw: [-0.2, 0.75, 0.6], lh: [0.3, 1.1, 0.44], le: [0.7, -0.6, -0.4], lw: 0, kn: 0.4 });
def('neko_ride', 1.8, true, [[0, NG], [0.3, mk(NG, { hp: [0.03, -0.27, 0.06], cr: [0.33, 0.55, 0.03], rh: [-0.2, 0.99, 0.43], lh: [0.31, 1.06, 0.45] }), 'io'], [0.62, mk(NG, { hp: [0.01, -0.22, 0.04], cr: [0.27, 0.46, -0.03], hd: [0.5, -0.22, 0] }), 'io'], [1, NG, 'io']]);
const brake = (p, o) => mk(p, Object.assign({ hp: [p.hp[0] - 0.08, p.hp[1] - 0.14, p.hp[2] - 0.14], hr: [p.hr[0] + 0.1, p.hr[1] + 0.12, p.hr[2]], kn: p.kn + 0.25 }, o));   // 腰だけ沈んで後ろへ（腕は残す）
const nekoTell = (T0, T1, o) => { const T0H = mk(T0, { hp: [T0.hp[0], T0.hp[1] - 0.01, T0.hp[2]] }), TB = brake(T0, o), TBH = mk(TB, { hp: [TB.hp[0], TB.hp[1] - 0.01, TB.hp[2]] });
  return [[0, NG, 'step'], [0.12, T0, 'snap'], [0.42, T0H, 'lin'], [0.47, TB, 'snap'], [0.72, TBH, 'lin'], [0.8, T1, 'snap'], [1, mk(T1, { hp: [T1.hp[0], T1.hp[1] - 0.01, T1.hp[2]] }), 'lin']]; };
// 横斬り（二刀の交差）：両拳を右肩の後ろへ畳み、胸を逆へひねる → 胸の高さで左前へ交差して振り抜く
const NS0 = mk(NG, { hp: [-0.06, -0.26, -0.06], hr: [0.45, 0.1, 0], cr: [-1.0, 0.3, 0.12], hd: [0.7, -0.1, 0], rh: [-0.45, 1.3, -0.12], re: [-0.8, 0.3, -0.5], sw: [0.3, -0.2, 0.9], lh: [-0.18, 1.22, 0.12], le: [0.2, 0.8, -0.4], kn: 0.45 });
const NS1 = mk(NS0, { hp: [-0.09, -0.3, -0.1], cr: [-1.3, 0.34, 0.16], rh: [-0.52, 1.36, -0.2], lh: [-0.24, 1.26, 0.06] });
const NSS = mk(NG, { hp: [0.14, -0.3, 0.18], hr: [0.85, 0.25, 0], cr: [1.3, 0.4, -0.2], hd: [0.7, -0.1, 0], rh: [0.42, 1.12, 0.62], re: [-0.3, -0.6, -0.7], sw: [-0.7, 0.2, -0.3], lh: [0.68, 1.0, 0.18], le: [0.3, -0.3, -0.9], kn: 0.45 });
def('neko_tell_slash', 0.68, false, nekoTell(NS0, NS1, { rh: [-0.47, 1.2, -0.16], lh: [-0.2, 1.12, 0.06] }));
def('neko_strike_slash', 0.3, false, [[0, NS1, 'step'], [0.22, NSS, 'snap'], [1, mk(NSS, { hp: [0.14, -0.31, 0.17] }), 'lin']]);
// 突き（首の高さ）：右の拳を頭の上へ振りかぶり、逆手の刃先を相手の首へ向ける（刃が相手を指す＝読める合図）。左手は前へ伸ばして狙う → 拳ごと首の高さへ振り下ろして刺す
const NT0 = mk(NG, { hp: [-0.05, -0.3, -0.12], hr: [0.25, 0.1, 0], cr: [-0.45, 0.2, 0.05], hd: [0.35, -0.1, 0], rh: [-0.32, 1.62, -0.12], re: [-0.5, -0.9, -0.3], sw: [0.1, -0.15, -1], lh: [0.12, 1.15, 0.58], le: [0.6, -0.7, 0.3], kn: 0.45 });
const NT1 = mk(NT0, { hp: [-0.07, -0.34, -0.17], cr: [-0.6, 0.22, 0.06], rh: [-0.36, 1.66, -0.2], lh: [0.12, 1.17, 0.62] });
const NTS = mk(NG, { hp: [0.02, -0.28, 0.26], hr: [0.2, 0.25, 0], cr: [0.45, 0.5, 0], hd: [0.35, -0.2, 0], rh: [-0.1, 1.38, 0.62], re: [-0.6, -0.6, -0.5], sw: [0.05, 0.6, -0.8], lh: [0.36, 1.0, -0.12], le: [0.7, -0.3, -0.6], kn: 0.45 });
def('neko_tell_thrust', 0.68, false, nekoTell(NT0, NT1, { rh: [-0.36, 1.5, -0.18], lh: [0.12, 1.05, 0.52] }));
def('neko_strike_thrust', 0.3, false, [[0, NT1, 'step'], [0.2, NTS, 'snap'], [1, NTS, 'lin']]);
// 足払い：板に伏せる猫の形（上体を畳み、両の刃を板の先の低さへ）→ 足首の高さを水平に払う
const NW0 = mk(NG, { hp: [-0.04, -0.56, -0.06], hr: [0.35, 0.2, 0], cr: [-0.35, 1.15, 0.05], hd: [0.45, -0.6, 0], rh: [-0.42, 0.42, -0.02], re: [-0.6, 0.6, -0.4], sw: [-0.3, 0.8, 0.5], lh: [0.12, 0.38, 0.32], le: [0.8, 0.4, -0.3], kn: 0.8 });
const NW1 = mk(NW0, { hp: [-0.06, -0.6, -0.1], cr: [-0.5, 1.2, 0.08], rh: [-0.48, 0.38, -0.08] });
const NWS = mk(NG, { hp: [0.08, -0.54, 0.12], hr: [0.75, 0.35, 0], cr: [1.0, 1.0, -0.1], hd: [0.6, -0.55, 0], rh: [0.45, 0.32, 0.58], re: [-0.3, -0.3, -0.8], sw: [-0.6, 0.6, -0.3], lh: [0.72, 0.42, 0.12], le: [0.4, 0.3, -0.8], kn: 0.8 });
def('neko_tell_sweep', 0.68, false, nekoTell(NW0, NW1, { rh: [-0.44, 0.34, -0.06], lh: [0.1, 0.3, 0.28] }));
def('neko_strike_sweep', 0.3, false, [[0, NW1, 'step'], [0.25, NWS, 'snap'], [1, NWS, 'lin']]);

// 無風：**主人公の鏡**。型はナギの手（構え・斬り・弾き・屈み）をそのまま使い、lab.js が左右反転で描く（右手の刀が左手に、左足前が右足前に）。
//   待機は呼吸の振れ幅を 1/6 に抑えて「止まっている」。予兆はナギ自身の溜めの形を、拍子を外さずに一定で（0.58 秒）。
const still = (p) => lerpPose(BASE, p, 0.16, mk(BASE));
def('mufu_ride', 2.4, true, A.idle.keys.map((k) => [k.at, still(k.p), 'io']));
def('mufu_tell_slash', 0.58, false, [[0, BASE, 'step'], [0.2, S0, 'snap'], [1, S0X, 'lin']]);
def('mufu_strike_slash', 0.3, false, [[0, S0X, 'step'], [0.15, SM, 'in'], [0.4, S1X, 'snap'], [1, S1H, 'lin']]);
const MT0 = mk(GUARD, { hp: [-0.06, -0.2, -0.12], hr: [0.2, 0.08, 0], cr: [-0.1, 0.12, 0], hd: [0.25, 0.05, 0], rh: [-0.3, 1.42, -0.16], re: [-0.6, -0.8, -0.3], sw: [0.02, 0.04, 1], lh: [0.25, 1.05, 0.35], kn: 0.35 });   // 刀を顔の横で水平に寝かせ、切っ先を相手の首へ（ナギの構えの延長）
const MT1 = mk(MT0, { hp: [-0.08, -0.23, -0.17], rh: [-0.32, 1.43, -0.24] });
const MTS = mk(GUARD, { hp: [0.02, -0.26, 0.22], hr: [0.25, 0.25, 0], cr: [0.35, 0.4, 0], hd: [0.3, 0.15, 0], rh: [-0.12, 1.32, 0.68], re: [-0.6, -0.4, -0.7], sw: [0.0, 0.02, 1], lh: [0.4, 1.0, -0.15], kn: 0.45 });
def('mufu_tell_thrust', 0.58, false, [[0, BASE, 'step'], [0.2, MT0, 'snap'], [1, MT1, 'lin']]);
def('mufu_strike_thrust', 0.3, false, [[0, MT1, 'step'], [0.2, MTS, 'snap'], [1, MTS, 'lin']]);
const MW0 = mk(DK, { hp: [-0.03, -0.52, -0.1], cr: [-0.3, 1.2, 0.05], rh: [-0.5, 0.5, -0.12], sw: [-0.6, -0.3, -0.75] });
const MW1 = mk(MW0, { hp: [-0.04, -0.56, -0.13], cr: [-0.45, 1.25, 0.06] });
const MWS = mk(DK, { hp: [0.06, -0.52, 0.12], hr: [0.7, 0.6, 0], cr: [1.1, 1.15, -0.1], rh: [0.32, 0.38, 0.52], re: [-0.3, -0.4, -0.7], sw: [0.75, -0.25, 0.6], lh: [-0.2, 0.6, -0.3] });
def('mufu_tell_sweep', 0.58, false, [[0, BASE, 'step'], [0.2, MW0, 'snap'], [1, MW1, 'lin']]);
def('mufu_strike_sweep', 0.3, false, [[0, MW1, 'step'], [0.25, MWS, 'snap'], [1, MWS, 'lin']]);
for (const n of ['parry', 'slash', 'duck', 'jump']) A['mufu_' + n] = A[n];   // 守りと攻めはナギと同じ型（鏡）

// ───────── 縦画面の版（slice2、docs/77 §2.6・docs/78）で足したキー：スケートの技 ─────────
// 名前は k_ で始める（chars.js が combat の技の長さへ伸縮する）。跳びの高さ・体ごとの横回転・板の回転（キックフリップ）は present.js が模擬の時刻から毎コマ置く（mv の高さと回転、板の回転）。
// ここは体の形：構えで逆へひねり切る → 1〜2コマで通過 → 決めを長く止める（原理12・13。回転は大袈裟に、輪郭の外へ）。
const flipX = (p) => { const q = mk(p); for (const k of ['hp', 'rh', 'lh', 're', 'le', 'sw']) q[k][0] = -q[k][0]; q.hr = [-p.hr[0], p.hr[1], -p.hr[2]]; q.cr = [-p.cr[0], p.cr[1], -p.cr[2]]; q.hd = [-p.hd[0], p.hd[1], -p.hd[2]]; q.bd = [-p.bd[0], p.bd[1]]; return q; };
// 受け（パワースライド）：触れた最初のコマで深く沈み、刀を真横に寝かせて止める。弾けたら跳ね上げ（k_parry）、一拍は板の尾で跳ね上げる（k_tail：板が 1 コマ立つ）
def('k_guard', 0.42, false, [[0, PAR0, 'step'], [0.09, PARX, 'snap'], [0.72, PARXH, 'lin'], [1, GUARD, 'settle']]);
def('k_parry', 0.5, false, [[0, PARX, 'step'], [0.14, PUP, 'snap'], [0.7, PUPH, 'lin'], [1, GUARD, 'settle']]);
const PTAIL = mk(PUP, { hp: [0.06, -0.02, 0.04], hr: [-0.4, -0.2, 0.08], cr: [0.7, -0.5, 0.22], hd: [0.15, -0.32, 0], rh: [0.12, 1.74, 0.34], sw: [0.5, 1, -0.3], lh: [0.7, 0.9, -0.42], bd: [0.62, 0], lf: [0, 0.16, 0, 0], kn: 0.05 });
def('k_tail', 0.62, false, [[0, PARX, 'step'], [0.1, PTAIL, 'snap'], [0.5, mk(PTAIL, { bd: [0.2, 0], lf: [0, 0.05, 0, 0], hp: [0.05, -0.05, 0.04] }), 'lin'], [0.75, PUPH, 'settle'], [1, GUARD, 'settle']]);
// 斬り 1・2（カービングの二太刀）：1＝右上から左下、2＝左下から右上へ返す。当たり（0.165／0.44 秒）に振りの中ほどが来る
def('k_slash', 0.44, false, [[0, S0, 'step'], [0.2, S0X, 'lin'], [0.34, SM, 'in'], [0.46, S1X, 'snap'], [0.8, S1H, 'lin'], [1, GUARD, 'settle']]);
const S2A = mk(S1X, { hp: [0.14, -0.4, 0.1], cr: [1.6, 0.55, -0.3], rh: [0.56, 0.62, 0.5], sw: [0.5, -0.7, 0.45] });
const S2B = mk(GUARD, { hp: [-0.12, -0.2, 0.16], hr: [-0.5, 0.05, 0.05], cr: [-1.25, -0.2, 0.2], hd: [0.2, -0.1, 0], rh: [-0.52, 1.6, 0.3], re: [-0.8, 0.2, -0.5], sw: [-0.62, 0.72, 0.32], lh: [0.5, 0.9, -0.3], le: [0.7, -0.4, 0.4], kn: 0.25, bd: [-0.04, -0.03] });
def('k_slash2', 0.44, false, [[0, S2A, 'step'], [0.24, S2A, 'lin'], [0.36, SM, 'in'], [0.46, S2B, 'snap'], [0.8, mk(S2B, { rh: [-0.5, 1.58, 0.3] }), 'lin'], [1, GUARD, 'settle']]);
// 横回転の三太刀目（360）：体の回転は present.js。形は「逆へひねり切る溜め → 刀を水平に遠くへ伸ばしたまま回る → 低い決め」
const SP0 = mk(S0X, { hp: [-0.14, -0.4, -0.06], hr: [0.6, 0.15, 0], cr: [-1.5, 0.2, 0.25], hd: [0.9, 0.1, 0], rh: [-0.6, 1.2, -0.3], sw: [-0.7, 0.1, -0.7], lh: [0.5, 1.1, 0.4], kn: 0.5 });
const SP1 = mk(GUARD, { hp: [0.0, -0.22, 0.0], hr: [0.0, 0.0, 0], cr: [0.5, 0.1, -0.12], hd: [0.9, 0, 0], rh: [0.1, 1.22, 0.72], re: [-0.5, -0.3, -0.8], sw: [0.25, 0.02, 1], lh: [0.3, 1.15, -0.62], le: [0.7, -0.2, 0.6], kn: 0.2, lf: [0, 0.1, 0, 0], rf: [0, 0.14, 0, 0], bd: [0.1, 0] });
const SP2 = mk(S1X, { hp: [0.2, -0.5, 0.16], hr: [1.0, 0.35, -0.08], cr: [1.7, 0.6, -0.3], rh: [0.62, 0.6, 0.6], sw: [0.7, -0.5, 0.5], lh: [-0.45, 1.3, -0.5], kn: 0.6, bd: [0.05, 0.05] });
def('k_spin', 0.63, false, [[0, SP0, 'step'], [0.16, mk(SP0, { hp: [-0.16, -0.46, -0.07], cr: [-1.62, 0.22, 0.28] }), 'lin'], [0.3, SP1, 'snap'], [0.52, mk(SP1, { rh: [0.12, 1.2, 0.74] }), 'lin'], [0.62, SP2, 'snap'], [0.9, mk(SP2, { hp: [0.19, -0.48, 0.16] }), 'lin'], [1, GUARD, 'settle']]);
// 跳び込み（オーリーの跳び斬り・キックフリップの反撃）の前半：沈んで弾き、膝を抱えて刀を頭の後ろまで引き絞る（滞空の決め）。後半（k_air_b）は当たりから：空から振り下ろし、深く着地
const AIR0 = mk(J0X, { hp: [-0.06, -0.5, 0], cr: [-0.5, 0.8, 0.1], rh: [-0.5, 0.6, -0.1], sw: [-0.8, -0.2, -0.4] });
const AIR1 = mk(J2, { hp: [0.0, -0.42, 0.0], hr: [0.5, 0.2, 0], cr: [-1.35, -0.1, 0.25], hd: [0.75, 0.1, 0], rh: [-0.5, 1.7, -0.3], re: [-0.8, 0.4, -0.5], sw: [-0.5, 0.55, -0.75], lh: [0.55, 1.35, 0.42], le: [0.8, -0.3, 0.2], kn: 0.8, lf: [0, 0.3, 0.05, 0], rf: [0, 0.38, -0.05, 0], bd: [0.25, 0] });
const AIRF = mk(AIR1, { lf: [0.05, 0.5, 0.1, 0], rf: [-0.05, 0.56, -0.1, 0], hp: [0, -0.36, 0], bd: [0, 0] });   // キックフリップ：足を板から離して高く畳む（板は下で回る）
const AIR2 = mk(S1X, { hp: [0.14, -0.2, 0.2], hr: [0.9, 0.5, -0.1], cr: [1.6, 0.8, -0.3], hd: [0.7, 0.4, 0.05], rh: [0.5, 0.5, 0.7], sw: [0.5, -0.75, 0.5], lh: [-0.4, 1.4, -0.5], kn: 0.5, lf: [0, 0.12, 0, 0], rf: [0, 0.2, 0, 0], bd: [-0.2, 0] });
const LAND = mk(AIR2, { hp: [0.16, -0.62, 0.16], lf: [0, 0, 0, 0], rf: [0, 0, 0, 0], bd: [0, 0.04], kn: 0.8, rh: [0.55, 0.4, 0.62] });
def('k_ollie_a', 0.3, false, [[0, AIR0, 'step'], [0.3, AIR1, 'snap'], [1, mk(AIR1, { rh: [-0.52, 1.72, -0.34] }), 'lin']]);
def('k_flip_a', 0.3, false, [[0, AIR0, 'step'], [0.25, AIRF, 'snap'], [1, mk(AIRF, { rh: [-0.52, 1.74, -0.36], cr: [-1.5, -0.15, 0.28] }), 'lin']]);
def('k_air_b', 0.41, false, [[0, SM, 'step'], [0.12, AIR2, 'snap'], [0.36, AIR2, 'lin'], [0.46, LAND, 'snap'], [0.8, mk(LAND, { hp: [0.15, -0.58, 0.16] }), 'lin'], [1, GUARD, 'settle']]);
// 横へ抜ける（パワースライド）：板を進行に直角へ（板の向きは present.js）。深く沈み、進む向きと逆へ体を倒し、後ろの手が路面をかすめる。右へ＝R、左へ＝L（鏡）
const PSR = mk(GUARD, { hp: [0.22, -0.56, -0.04], hr: [0.5, 0.1, -0.35], cr: [0.7, 0.25, -0.5], hd: [0.2, 0.1, 0.2], rh: [-0.3, 0.9, 0.34], sw: [0.5, 0.75, 0.3], lh: [0.62, 0.1, -0.1], le: [0.9, 0.2, -0.2], kn: 0.7, bd: [0, -0.16] });
def('k_pslide_r', 0.38, false, [[0, PSR, 'step'], [0.2, mk(PSR, { hp: [0.26, -0.62, -0.05] }), 'snap'], [0.7, PSR, 'lin'], [1, GUARD, 'settle']]);
{ const L0 = flipX(PSR); L0.rh = [-0.62, 0.14, -0.1]; L0.re = [-0.9, 0.2, -0.2]; L0.sw = [-0.8, 0.3, 0.3]; L0.lh = [0.3, 0.95, 0.34]; L0.le = [0.6, -0.6, -0.2];
  def('k_pslide_l', 0.38, false, [[0, L0, 'step'], [0.2, mk(L0, { hp: [-0.26, -0.62, -0.05] }), 'snap'], [0.7, L0, 'lin'], [1, GUARD, 'settle']]); }
// 退く（ノーリー）：板の鼻を上げて後ろへ跳ねる。上体は反り、刀は相手へ向けたまま
const NOL = mk(GUARD, { hp: [0, -0.2, -0.2], hr: [0.2, -0.35, 0], cr: [0.15, -0.5, 0], hd: [0.3, 0.1, 0], rh: [-0.2, 1.1, 0.4], sw: [0.1, 0.3, 1], lh: [0.5, 1.2, -0.2], kn: 0.5, bd: [0, -0.45], lf: [0, 0.1, 0.1, 0], rf: [0, 0.02, -0.05, 0] });
def('k_nollie', 0.34, false, [[0, NOL, 'step'], [0.5, mk(NOL, { hp: [0, -0.3, -0.24], bd: [0, -0.5] }), 'snap'], [0.8, mk(NOL, { bd: [0, -0.1], hp: [0, -0.4, -0.1] }), 'lin'], [1, GUARD, 'settle']]);
// 刃の 50-50 グラインド：相手の刃の上を板で滑る。低く畳んで両腕を広げ、刀は後ろへ流す
const GR = mk(DK, { hp: [0, -0.5, 0], hr: [0.3, 0.3, 0], cr: [0.5, 0.6, 0], hd: [0.8, 0.2, 0], rh: [-0.7, 1.0, -0.2], sw: [-0.9, 0.2, -0.3], lh: [0.7, 1.05, 0.1], le: [0.8, -0.3, -0.3], kn: 0.6 });
def('k_grind', 0.54, false, [[0, J0X, 'step'], [0.15, GR, 'snap'], [0.75, mk(GR, { hp: [0, -0.46, 0] }), 'lin'], [1, GUARD, 'settle']]);
// とどめ（擦れ違いの一閃）：低いスライドで抜け、横一文字 → 残心を長く
const IS0 = mk(S0X, { hp: [-0.1, -0.6, -0.05], kn: 0.8 }), IS1 = mk(S1X, { hp: [0.2, -0.62, 0.16], kn: 0.8, rh: [0.62, 0.7, 0.55], sw: [0.9, -0.1, 0.4] });
def('k_issen', 1.7, false, [[0, IS0, 'step'], [0.15, IS0, 'lin'], [0.2, SM, 'in'], [0.24, IS1, 'snap'], [0.8, mk(IS1, { hp: [0.19, -0.6, 0.16] }), 'lin'], [1, GUARD, 'settle']]);
// 相手：振り下ろし（頭上へ高く掲げる＝線の技）、跳び斬り（沈んで跳ぶ。高さは present.js）、突進（低く前傾して肩から）
const TO0 = E({ hp: [0, -0.1, -0.06], hr: [0.1, -0.1, 0], cr: [0.1, -0.3, 0], hd: [0.2, 0.05, 0], rh: [-0.1, 1.75, -0.1], re: [-0.8, 0.2, -0.4], sw: [0.0, 0.9, -0.45], kn: 0.2 }, 0.3);
const TO1 = mk(TO0, { hp: [0, -0.06, -0.1], cr: [0.1, -0.42, 0], rh: [-0.1, 1.8, -0.16] }); TO1.lh = onStaff(TO1.rh, TO1.sw, 0.3);
const SO = E({ hp: [0.02, -0.4, 0.2], hr: [0.2, 0.4, 0], cr: [0.25, 0.9, 0], hd: [0.3, 0.3, 0], rh: [-0.1, 0.7, 0.6], re: [-0.6, -0.4, -0.6], sw: [0.0, -0.35, 1], kn: 0.6 }, 0.3);
def('tell_over', 1, false, [[0, EG, 'step'], [0.18, TO0, 'snap'], [1, TO1, 'lin']]);
def('strike_over', 0.3, false, [[0, TO1, 'step'], [0.25, SO, 'snap'], [1, mk(SO, { hp: [0.02, -0.42, 0.2] }), 'lin']]);
const TL0 = E({ hp: [0, -0.5, 0], hr: [0.2, 0.3, 0], cr: [0.2, 0.6, 0], hd: [0.3, 0.1, 0], rh: [-0.2, 0.8, 0.2], sw: [0.1, 0.6, 0.8], kn: 0.7 }, 0.3);
const TL1 = mk(TO1, { hp: [0, -0.3, 0], kn: 0.7, lf: [0, 0.25, 0, 0], rf: [0, 0.3, 0, 0], bd: [0.2, 0] });
def('tell_leap', 1, false, [[0, EG, 'step'], [0.2, TL0, 'snap'], [0.38, TL0, 'lin'], [0.55, TL1, 'snap'], [1, TL1, 'lin']]);
const TR0 = E({ hp: [0, -0.46, 0.1], hr: [0.6, 0.5, 0], cr: [0.9, 0.9, 0], hd: [0.5, 0.2, 0], rh: [-0.4, 0.6, -0.2], re: [-0.7, 0.3, -0.5], sw: [-0.6, -0.1, -0.8], kn: 0.7 }, 0.3);
def('tell_rush', 1, false, [[0, EG, 'step'], [0.2, TR0, 'snap'], [1, mk(TR0, { hp: [0, -0.52, 0.16] }), 'lin']]);
def('strike_rush', 0.3, false, [[0, mk(TR0, { hp: [0, -0.52, 0.16] }), 'step'], [1, mk(TR0, { hp: [0, -0.5, 0.3], cr: [1.0, 1.0, 0] }), 'lin']]);
