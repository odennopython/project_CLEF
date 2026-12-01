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
  }
  setW(n, q) { if (!this.has[n]) return; this.wq[n].copy(q); const p = this.par[n]; if (p) { this.lq[n].copy(this.wq[p]).invert().multiply(q); this.wp[n].copy(this.off[n]).applyQuaternion(this.wq[p]).add(this.wp[p]); } else { this.lq[n].copy(q); this.wp[n].copy(this.hipsPos); } }
  posOf(n) { const p = this.par[n]; return this.wp[n].copy(this.off[n]).applyQuaternion(this.wq[p]).add(this.wp[p]); }
  // 姿勢 P（下の mk の形）を解いて、全部の骨の回転を決める
  solve(P) {
    const s = this.s, DECK = 0.115 * s, eul = (r) => _q.setFromEuler(_e.set(r[1], r[0], r[2], 'YXZ')).clone();
    const stand = this.hipY + DECK;
    this.jy = P.jy * s; this.board.y = 0; this.board.pitch = P.bd[0]; this.board.roll = P.bd[1];
    this.hipsPos.set(P.hp[0] * s, stand + P.hp[1] * s, P.hp[2] * s);
    const qh = eul(P.hr), qc = eul(P.cr), qhd = eul(P.hd);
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
    const qb = _q.setFromEuler(_e.set(P.bd[1], 0, P.bd[0], 'ZXY')).clone();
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
const EASE = { lin: (t) => t, io: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t) * (1 - t), in: (t) => t * t * t, step: () => 1, back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
export function lerpPose(a, b, t, out) { for (const k of KEYS) { if (Array.isArray(a[k])) { for (let i = 0; i < a[k].length; i++) out[k][i] = a[k][i] + ((b[k][i] || 0) - a[k][i]) * t; } else out[k] = a[k] + (b[k] - a[k]) * t; } return out; }

// 構え（刀を体の前に立てる）
const GUARD = mk(BASE, { hp: [0.0, -0.13, 0.02], hr: [0.2, 0.12, 0], cr: [0.18, 0.18, 0], hd: [0.3, 0.02, 0], rh: [-0.1, 1.02, 0.36], re: [-0.7, -0.6, -0.2], sw: [0.3, 0.86, 0.34], lh: [0.2, 0.96, 0.3], le: [0.6, -0.7, -0.2] });
const A = {};
const def = (name, dur, loop, keys) => { A[name] = { dur, loop, keys: keys.map((k) => ({ at: k[0], p: k[1], e: EASE[k[2] || 'io'] })) }; };
// 待機：板の上で膝と腰がゆっくり沈み、上体が遅れてついていく
def('idle', 2.4, true, [[0, BASE], [0.25, mk(BASE, { hp: [0.01, -0.125, 0.02], hr: [0.32, 0.13, 0.02], cr: [0.46, 0.24, 0.02], hd: [0.9, 0.0, -0.03], rh: [-0.36, 0.79, 0.17], lh: [0.38, 0.95, 0.22], sw: [-0.8, -0.46, 0.3] })],
  [0.5, mk(BASE, { hp: [0.0, -0.085, -0.01], hr: [0.27, 0.08, -0.02], cr: [0.38, 0.16, -0.02], hd: [0.8, 0.04, 0.03], rh: [-0.33, 0.85, 0.15], lh: [0.35, 1.0, 0.18], sw: [-0.8, -0.38, 0.3] })],
  [0.75, mk(BASE, { hp: [-0.01, -0.11, 0.01], hr: [0.3, 0.11, 0.0], cr: [0.44, 0.21, 0.0], hd: [0.86, 0.02, 0.0], lh: [0.37, 0.97, 0.21] })], [1, BASE]]);
// 弾き：構えから刃を相手側へ突き出して受け、反動で上体が引ける
const PAR = mk(GUARD, { hp: [0.0, -0.17, 0.07], hr: [0.05, 0.16, 0], cr: [-0.1, 0.1, 0], hd: [0.05, 0.05, 0], rh: [0.02, 1.16, 0.5], sw: [0.42, 0.88, 0.2], re: [-0.8, -0.3, -0.3], lh: [0.2, 1.02, 0.44], kn: 0.1 });
def('parry', 0.42, false, [[0, mk(GUARD, { hp: [0, -0.2, -0.02], rh: [-0.12, 0.96, 0.26], sw: [0.1, 0.9, 0.4] }), 'step'], [0.16, PAR, 'out'],
  [0.4, mk(PAR, { hp: [-0.02, -0.14, -0.03], cr: [-0.06, -0.06, 0], hd: [0.05, -0.04, 0], rh: [-0.02, 1.2, 0.4], sw: [0.3, 0.94, 0.02], lh: [0.24, 1.0, 0.3] }), 'out'], [0.7, mk(PAR, { hp: [0, -0.15, 0.02], cr: [-0.04, 0.08, 0] }), 'io'], [1, GUARD, 'io']]);
// 斬り：右後ろへ引いて溜め、左前下へ袈裟に振り抜く（腰→胸→腕の順に回る）
const S0 = mk(GUARD, { hp: [-0.05, -0.16, -0.03], hr: [-0.2, 0.08, 0], cr: [-0.75, 0.05, 0.1], hd: [0.2, 0.05, 0], rh: [-0.42, 1.36, -0.02], re: [-0.8, -0.2, -0.6], sw: [-0.55, 0.62, -0.56], lh: [0.12, 1.12, 0.3], le: [0.7, -0.6, 0], kn: 0.1 });
const S1 = mk(GUARD, { hp: [0.08, -0.24, 0.1], hr: [0.5, 0.2, 0], cr: [0.95, 0.42, -0.12], hd: [0.45, 0.12, 0], rh: [0.3, 0.74, 0.52], re: [-0.4, -0.5, -0.8], sw: [0.66, -0.32, 0.68], lh: [0.46, 1.0, -0.12], le: [0.7, -0.3, -0.7], kn: 0.15 });
def('slash', 0.52, false, [[0, mk(S0, { rh: [-0.3, 1.2, 0.1], cr: [-0.4, 0.1, 0.05] }), 'step'], [0.24, S0, 'out'], [0.38, S1, 'in'], [0.7, mk(S1, { hp: [0.09, -0.25, 0.11], rh: [0.32, 0.7, 0.5], sw: [0.7, -0.38, 0.6] }), 'out'], [1, GUARD, 'io']]);
// 屈み：板の上で深く沈み、上体を畳む。刀は後ろへ寝かせる
const DK = mk(BASE, { hp: [0.0, -0.47, -0.08], hr: [0.25, 0.5, 0], cr: [0.4, 1.0, 0], hd: [0.6, 0.35, 0], rh: [-0.5, 0.46, 0.16], re: [-0.7, 0.3, -0.6], sw: [-0.94, 0.1, 0.2], lh: [0.34, 0.2, 0.3], le: [0.8, 0.2, -0.3], kn: 0.5 });
def('duck', 0.6, false, [[0, mk(DK, { hp: [0, -0.3, -0.04], cr: [0.4, 0.6, 0] }), 'step'], [0.2, DK, 'out'], [0.65, mk(DK, { hp: [0, -0.45, -0.08], hd: [0.62, 0.3, 0] }), 'lin'], [1, GUARD, 'io']]);
// 跳び（オーリー）：沈む→後ろ足で弾く→膝を抱えて頂点→着地で沈む
const J0 = mk(BASE, { hp: [-0.04, -0.3, 0], cr: [0.4, 0.5, 0], rh: [-0.4, 0.6, 0.2], lh: [0.4, 0.7, 0.25], kn: 0.3 });
const J1 = mk(BASE, { hp: [-0.1, -0.08, 0], hr: [0.3, 0.0, -0.12], cr: [0.4, 0.0, -0.1], rh: [-0.5, 1.2, 0.1], re: [-0.8, -0.4, -0.2], sw: [-0.7, 0.5, 0.2], lh: [0.5, 1.3, 0.1], le: [0.8, -0.5, -0.2], bd: [0.42, 0], jy: 0.22, kn: 0.2 });
const J2 = mk(BASE, { hp: [0.02, -0.4, 0.0], hr: [0.3, 0.25, 0], cr: [0.45, 0.5, 0], hd: [0.85, 0.1, 0], rh: [-0.52, 1.02, 0.12], re: [-0.8, -0.3, -0.3], sw: [-0.8, 0.52, 0.2], lh: [0.52, 1.1, 0.14], le: [0.8, -0.4, -0.3], bd: [0.04, 0], jy: 0.74, kn: 0.55 });
const J3 = mk(BASE, { hp: [0.03, -0.22, 0], cr: [0.42, 0.3, 0], rh: [-0.46, 0.9, 0.15], sw: [-0.8, 0.1, 0.3], lh: [0.46, 1.0, 0.2], bd: [-0.12, 0], jy: 0.3, kn: 0.3 });
def('jump', 0.62, false, [[0, mk(J0, { hp: [-0.02, -0.2, 0] }), 'step'], [0.14, J0, 'out'], [0.26, J1, 'in'], [0.5, J2, 'out'], [0.74, J3, 'in'], [0.84, mk(J0, { hp: [0.02, -0.34, 0], jy: 0 }), 'lin'], [1, GUARD, 'io']]);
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
