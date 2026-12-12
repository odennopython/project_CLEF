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
// 関節の位置：付け根 A、目標 T、長さ a,b、曲げる向き pole。
//  soft：伸び切る手前（全長の 1−soft）から、届く距離を滑らかに頭打ちにする＝肘・膝が「かくん」と伸び切らない（伸び切りの近くでは、距離の少しの変化で関節の角度が大きく変わる）。
//  prev：前のコマの曲げる向き。曲げる向き（肘・膝の向き）は、骨の向きのまわりを回る角度として前のコマから滑らかに追う（1/28 秒でなじむ、上限 14 rad/秒）。
//    pole が骨の向きと平行に近い時（向きが決まらない）や、手が pole の線をまたぐ時に、肘・膝が 1 コマで 180° 回るのを止める。dt が無ければ追わずに置く
//  戻り値：曲げる面の法線 n＝dir×po。骨のねじれはこの法線から決める（旧は「骨×pole」で決めていて、深く畳んだ時＝付け根の骨が dir と直角を越える時に符号が変わり、骨が 180° ねじれた）
const softLen = (d, L, soft) => { const da = L * (1 - soft); if (d <= da || soft <= 0) return Math.min(d, L * 0.999); const ds = L * soft; return da + ds * (1 - Math.exp(-(d - da) / ds)); };
const _n = V(), _pv = V();
function twoBone(A, T, a, b, pole, mid, end, soft = 0, prev = null, dt) {
  const dir = _a.subVectors(T, A); let d = dir.length(); if (d < 1e-6) dir.set(0, -1, 0); else dir.multiplyScalar(1 / d); d = Math.max(softLen(d, a + b, soft), Math.abs(a - b) + 0.02 * (a + b));
  const c = (a * a + d * d - b * b) / (2 * a * d), h = a * Math.sqrt(Math.max(0, 1 - c * c));
  const po = _b.copy(pole).normalize(); po.addScaledVector(dir, -po.dot(dir)); const pl = po.length(); if (pl > 1e-6) po.multiplyScalar(1 / pl);
  if (prev && prev.lengthSq() > 0.5) { _pv.copy(prev).addScaledVector(dir, -prev.dot(dir));
    if (_pv.lengthSq() > 1e-6) { _pv.normalize(); if (pl <= 1e-6) po.copy(_pv); else if (dt !== undefined) { const ang = Math.atan2(_c.crossVectors(_pv, po).dot(dir), _pv.dot(po)), rel = Math.min(1, pl / 0.3), st = Math.max(-14 * dt, Math.min(14 * dt, ang * (1 - Math.exp(-dt * 28 * rel)))); po.copy(_pv).applyAxisAngle(dir, st); } } }
  if (po.lengthSq() < 1e-8) { po.set(0, 0, 1).addScaledVector(dir, -dir.z); if (po.lengthSq() < 1e-8) po.set(1, 0, 0); } po.normalize();
  mid.copy(A).addScaledVector(dir, a * c).addScaledVector(po, h); end.copy(A).addScaledVector(dir, d); if (prev) prev.copy(po); return _n.crossVectors(dir, po).normalize().clone();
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
    this.ext = { by: 0, headYaw: 0, headK: 0, trk: null, jyAll: 0 };   // trk：技の板（chars.js が技の時刻から置く。{ g：吸い付き 0〜1, lift, pitch, spin, flip }）、jyAll：体ごとの跳びの高さ（板を路面に埋めない）
    this.board.lift = 0; this.board.gp = 0; this.board.pvx = 0; this.board.deck = 0; this.board.g = 1;
    this._po = { leftA: V(), rightA: V(), leftL: V(), rightL: V() }; this._hs = V(); this.footGap = { left: 0, right: 0 }; this.hipDrop = 0;   // 前のコマの肘・膝の向き、刀を握る手の副軸（連続にする）。footGap＝足が板へ届かなかった量、hipDrop＝足を板へ届かせるために腰を下げた量   // slice2：板の向き（体に対する横回し。足は板についていく）、頭の向きの上書き（相手を見る。headK＝効かせる量）
  }
  setW(n, q) { if (!this.has[n]) return; this.wq[n].copy(q); const p = this.par[n]; if (p) { this.lq[n].copy(this.wq[p]).invert().multiply(q); this.wp[n].copy(this.off[n]).applyQuaternion(this.wq[p]).add(this.wp[p]); } else { this.lq[n].copy(q); this.wp[n].copy(this.hipsPos); } }
  posOf(n) { const p = this.par[n]; return this.wp[n].copy(this.off[n]).applyQuaternion(this.wq[p]).add(this.wp[p]); }
  // 姿勢 P（下の mk の形）を解いて、全部の骨の回転を決める
  solve(P, dt) {   // dt：前のコマからの秒（肘・膝の向きを滑らかに追う。省くと追わずに置く）
    const s = this.s, DECK = 0.115 * s, eul = (r) => _q.setFromEuler(_e.set(r[1], r[0], r[2], 'YXZ')).clone();
    const stand = this.hipY + DECK;
    this.jy = P.jy * s; this.board.y = 0; this.board.pitch = P.bd[0]; this.board.roll = P.bd[1];
    this.hipsPos.set(P.hp[0] * s, stand + P.hp[1] * s, P.hp[2] * s);
    const X = this.ext, hk = X.headK || 0; const qh = eul(P.hr), qc = eul(hk ? [P.cr[0] + (X.headYaw - P.hd[0]) * hk * 0.3, P.cr[1], P.cr[2]] : P.cr), qhd = eul(hk ? [P.hd[0] + (X.headYaw - P.hd[0]) * hk, P.hd[1], P.hd[2]] : P.hd);
    // 足の目標（板の上）。docs/81 §3：板の傾き（bd[0]＝鼻上げ）は車輪の接地点のまわり（鼻上げ＝後ろの車輪、鼻下げ＝前の車輪）。旧は路面の高さの板の中心のまわりで、尾が路面に 0.2 埋まった（一拍の板の尾）。
    //   足の目標は「姿勢の板」（横回し by と傾き bd）の面の上。足は板についていく
    const qy = Q().setFromAxisAngle(V(0, 1, 0), X.by || 0), qp = Q().setFromEuler(_e.set(P.bd[1], 0, P.bd[0], 'ZXY')), qb = Q().copy(qy).multiply(qp), pvx = (P.bd[0] >= 0 ? -0.27 : 0.27) * s;
    const poseB = (v) => v.sub(_pv.set(pvx, 0, 0)).applyQuaternion(qp).add(_pv).applyQuaternion(qy);   // 板の局所 → 模型の座標（姿勢の板。持ち上げ・吸い付きは含まない）
    const LEG = this.legA + this.legB, SOFT_L = 0.05, FT = {};
    for (const sd of ['left', 'right']) { const sg = sd === 'left' ? 1 : -1, f = sd === 'left' ? P.lf : P.rf; const T = poseB(V((sg * 0.27 + f[0]) * s, DECK + f[1] * s, f[2] * s)); T.y += this.ankle; FT[sd] = T; }
    // 板の吸い付き（docs/81 §3.1。オーリーで板が足に付いて見える仕組み）：両足が板の面から上がっている時は、板が両足の下へ付いてくる（持ち上げ＝足の高さ、傾き＝前後の足の高さの差）。
    //   旧は板が体の高さに残り、足だけが最大 0.46 上がった＝「板が足から離れて見える」（docs/78 §23.1）。技の板（X.trk。ショービット・フリップの宙の間）は g で吸い付きを外し、捕まえで戻す
    { const tr = X.trk, g = tr ? tr.g : 1, hL = P.lf[1], hR = P.rf[1], xL = 0.27 + P.lf[0], xR = -0.27 + P.rf[0], lo = Math.min(hL, hR), w = lo <= 0 ? 0 : (lo >= 0.05 ? 1 : (lo / 0.05) * (lo / 0.05) * (3 - 2 * lo / 0.05));
      const th = Math.atan2(hL - hR, Math.max(0.2, xL - xR)), hc = hR + (hL - hR) * (0 - xR) / Math.max(0.2, xL - xR);
      let lift = g * w * hc + (1 - g) * (tr ? Math.min(tr.lift || 0, Math.max(0, lo)) : 0),   // 放した板も足の下より上へは来ない（受けの時に足が板へめり込まない）
        gp = g * w * th + (1 - g) * (tr ? tr.pitch || 0 : 0);
      const ground = (X.jyAll || 0) / s + P.jy + lift - Math.abs(Math.sin(gp + P.bd[0])) * 0.15; if (ground < 0 && lift > 0) lift = Math.min(lift - ground, lift + 0.1);   // 板を路面に埋めない（傾いた端）
      const B = this.board; B.lift = lift; B.gp = gp; B.pvx = pvx; B.deck = DECK; B.g = g; }
    // 足を板から浮かせない（足の IK と板の接地の継ぎ目）：腰が高くて脚が届かない時は、届かないぶんだけ腰を足の方へ寄せる（上限 0.14。膝は伸び切らない）。旧は足が板から浮いたまま止まった
    { let best = 0, bx = 0, by = 0, bz = 0; for (const sd of ['left', 'right']) { const Ah = _a.copy(this.off[sd + 'UpperLeg']).applyQuaternion(qh).add(this.hipsPos), dx = FT[sd].x - Ah.x, dy = FT[sd].y - Ah.y, dz = FT[sd].z - Ah.z, d0 = Math.hypot(dx, dy, dz), ex = d0 - softLen(d0, LEG, SOFT_L); if (ex > best) { best = ex; bx = dx / d0; by = dy / d0; bz = dz / d0; } }
      const lim = 0.14 * s, k = best > 0 ? lim * (1 - Math.exp(-best / lim)) : 0; this.hipDrop = k; if (k > 0) { this.hipsPos.x += bx * k; this.hipsPos.y += by * k; this.hipsPos.z += bz * k; } }
    this.setW('hips', qh);
    this.setW('spine', Q().copy(qh).slerp(qc, 0.3)); this.setW('chest', Q().copy(qh).slerp(qc, 0.65)); this.setW('upperChest', qc);
    this.setW('neck', Q().copy(qc).slerp(qhd, 0.45)); this.setW('head', qhd);
    // 腕：手の位置へ IK。肩は手の高さに少しついていく
    // 腕の長さの比（docs/140 §5.3、担当 EB）：fitK（相手だけ。rival_motion.js が入れる）が 1 でない時、手の目標を肩からの距離で腕の比に伸び縮みさせる。両手で一本を持つ時（gp）は、左手は右手と同じだけずらす（握りの間を保つ）
    let dR = null; if (this.fitK && Math.abs(this.fitK - 1) > 0.01) { const sp = this.posOf('rightShoulder'), Tr = V(P.rh[0] * s, P.rh[1] * s + DECK, P.rh[2] * s); dR = Tr.clone().sub(sp).multiplyScalar(this.fitK - 1); }
    for (const sd of ['left', 'right']) {
      const sg = sd === 'left' ? 1 : -1, hand = sd === 'left' ? P.lh : P.rh, pole = sd === 'left' ? P.le : P.re;
      const T = V(hand[0] * s, hand[1] * s + DECK, hand[2] * s);
      if (dR) { if (sd === 'right' || P.gp) T.add(dR); else { const sp = this.posOf('leftShoulder'); T.sub(sp).multiplyScalar(this.fitK).add(sp); } }
      const shP = this.posOf(sd + 'Shoulder'); const lu = (T.y - shP.y) / (0.5 * s), lift = 0.3 * (lu > 0 ? Math.tanh(lu) : 0.3 * Math.tanh(lu / 0.3));   // 旧は clamp（-0.3〜1）で折れた
      const qs = Q().copy(qc).multiply(_q.setFromEuler(_e.set(0, 0, sg * lift)).clone()); this.setW(sd + 'Shoulder', qs);
      const A = this.posOf(sd + 'UpperArm').clone(), mid = V(), end = V();
      const nA = twoBone(A, T, this.armA, this.armB, V(pole[0], pole[1], pole[2]), mid, end, 0.07, this._po[sd + 'A'], dt);
      const rp = V(sg, 0, 0), rs = V(0, 0, -1);
      const d1 = mid.clone().sub(A), d2 = end.clone().sub(mid);
      this.setW(sd + 'UpperArm', quatAxes(rp, rs, d1, V().crossVectors(nA, d1), Q())); this.posOf(sd + 'LowerArm');
      // 前腕の「肘の外」は、上腕と前腕の面の中で前腕に直交する向き（面の法線から）
      const qf = quatAxes(rp, rs, d2, V().crossVectors(nA, d2), Q()); this.setW(sd + 'LowerArm', qf);
      if (sd === 'right') {   // 刀を握る手：握りの軸（静止では +z）を刀の向きへ、指の向きは前腕の続き。刀が前腕と平行に近い時（副軸が決まらない＝刃の面が 1 コマで裏返る）は前のコマの副軸へ寄せる
        const sw = V(P.sw[0], P.sw[1], P.sw[2]).normalize(), fa = d2.clone().normalize(), hs = fa.clone().addScaledVector(sw, -fa.dot(sw)), hl = hs.length();
        if (this._hs.lengthSq() > 0.5) { const w = Math.min(1, Math.max(0, (hl - 0.15) / 0.35)), k = w * w * (3 - 2 * w), pv = this._hs.clone().addScaledVector(sw, -this._hs.dot(sw)); if (pv.lengthSq() > 1e-6) { pv.normalize(); if (hl > 1e-6) hs.multiplyScalar(1 / hl); else hs.copy(pv); hs.multiplyScalar(k).addScaledVector(pv, 1 - k); } }
        if (hs.lengthSq() < 1e-8) hs.set(-1, 0, 0); hs.normalize(); this._hs.copy(hs);
        this.setW('rightHand', quatAxes(V(0, 0, 1), V(-1, 0, 0), sw, hs, Q()));
      } else { const tw = Q().setFromAxisAngle(V(1, 0, 0), P.lw || 0); this.setW('leftHand', Q().copy(qf).multiply(tw)); }
    }
    // 脚：板の上の足へ IK
    for (const sd of ['left', 'right']) {
      const sg = sd === 'left' ? 1 : -1, f = sd === 'left' ? P.lf : P.rf;
      const A = this.posOf(sd + 'UpperLeg').clone(), T = FT[sd];
      const yaw = (sd === 'left' ? 1 : -1) * 0.22 + (f[3] || 0);
      const qf = Q().copy(qb).multiply(_q.setFromAxisAngle(V(0, 1, 0), yaw).clone());
      // 膝の向き（docs/79 §5.1・§6.1、docs/78 §11）：旧は V(sg*(0.35+kn), 0, 1)＝深く沈むほど膝が外へ開く式で、深い姿勢が全部がに股（四股）になった。
      //   今は「膝は足先の向きへ曲げる」：外への開きは小さく（kn 0 で 3°、0.8 で 9°）、足先（板の横回し by）へ半分ついていく。kx＝両膝を板の鼻側（+x）へ寄せる量（半身：後ろ膝が内へ入り、前膝が鼻へ向く）
      const pole = V(sg * (0.06 + 0.12 * P.kn - (P.kw || 0)) + (P.kx || 0), 0.0, 1).applyQuaternion(Q().setFromAxisAngle(V(0, 1, 0), P.hr[0] * 0.6 + (X.by || 0) * 0.5));
      const mid = V(), end = V(); const nL = twoBone(A, T, this.legA, this.legB, pole, mid, end, SOFT_L, this._po[sd + 'L'], dt); this.footGap[sd] = end.distanceTo(T) / s;
      const rp = V(0, -1, 0), rs = V(0, 0, 1), d1 = mid.clone().sub(A), d2 = end.clone().sub(mid);
      this.setW(sd + 'UpperLeg', quatAxes(rp, rs, d1, V().crossVectors(nL, d1), Q())); this.posOf(sd + 'LowerLeg');
      this.setW(sd + 'LowerLeg', quatAxes(rp, rs, d2, V().crossVectors(nL, d2), Q())); this.setW(sd + 'Foot', qf); this.setW(sd + 'Toes', qf);
    }
  }
  resetIK() { for (const k in this._po) this._po[k].set(0, 0, 0); this._hs.set(0, 0, 0); }
}

// ───────── キー ─────────
const BASE = { hp: [0, -0.1, 0.0], hr: [0.3, 0.1, 0], cr: [0.42, 0.2, 0.0], hd: [0.85, 0.02, 0], rh: [-0.34, 0.82, 0.16], re: [-0.6, -0.5, -0.6], lh: [0.36, 0.98, 0.2], le: [0.5, -0.7, -0.5], lw: 0,
  sw: [-0.8, -0.42, 0.3], lf: [0, 0, 0, 0], rf: [0, 0, 0, 0], kn: 0, kx: 0, kw: 0, bd: [0, 0], jy: 0, gp: 0 };   // kw：両膝を内へ絞る量（docs/78 §18。0＝旧のまま）   // gp：左手を得物に添える位置（握りから得物の向きへ m。0＝添えない）。添えている間、左手は右手と得物の向きから毎コマ置き直す（PoseFilter）＝速い動きでも手が柄から離れない
const KEYS = Object.keys(BASE);
export const mk = (b, o) => { const r = {}; for (const k of KEYS) r[k] = Array.isArray(BASE[k]) ? (b[k] || BASE[k]).slice() : (b[k] === undefined ? BASE[k] : b[k]); if (o) { for (const k in o) r[k] = Array.isArray(o[k]) ? o[k].slice() : o[k]; if (o.lh && o.gp === undefined) r.gp = 0; } return r; };   // 左手を置き直したら、添えは外す
// 補間の曲線（docs/01「人物の動きの補間」）：snap＝キーポーズへ速く入って止まる（最初の1/4で8割）、settle＝戻りの減速、in＝加速（振りの途中の中割りへ）、lin＝止めのコマの小さな漂い（ムービングホールド）
const EASE = { lin: (t) => t, io: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) * (1 - t) * (1 - t), in: (t) => t * t * t, step: () => 1, snap: (t) => 1 - Math.pow(1 - t, 4), settle: (t) => 1 - Math.pow(1 - t, 3),
  back: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
export const easeOut = EASE.settle;
export function lerpPose(a, b, t, out) { for (const k of KEYS) { if (Array.isArray(a[k])) { for (let i = 0; i < a[k].length; i++) out[k][i] = a[k][i] + ((b[k][i] || 0) - a[k][i]) * t; } else { const x = a[k] || 0; out[k] = x + ((b[k] || 0) - x) * t; } } return out; }

// 構え（刀を体の前に立てる）
const GUARD = mk(BASE, { hp: [0.0, -0.13, 0.02], hr: [0.2, 0.12, 0], cr: [0.18, 0.18, 0], hd: [0.3, 0.02, 0], rh: [-0.1, 1.02, 0.36], re: [-0.7, -0.6, -0.2], sw: [0.3, 0.86, 0.34], lh: [0.2, 0.96, 0.3], le: [0.6, -0.7, -0.2] });
const A = {};
// def(名前, 長さ秒, 繰り返し, [[時刻 0〜1, 姿勢, 曲線の名前], ...], 任意 { stiff：ばねの硬さの倍率（待機は 0.4＝ゆっくりなじむ）})。他のファイル（rival_motion.js）からも呼べる
export const def = (name, dur, loop, keys, op) => { A[name] = Object.assign({ dur, loop, keys: keys.map((k) => ({ at: k[0], p: k[1], e: typeof k[2] === 'function' ? k[2] : EASE[k[2] || 'io'] })) }, op || {}); return A[name]; };
export { BASE, GUARD, EASE, KEYS };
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
  const a = ks[i], b = ks[i + 1], u = b.at > a.at ? Math.min(1, Math.max(0, (k - a.at) / (b.at - a.at))) : 1, e = b.e(u);
  lerpPose(a.p, b.p, e, _P);
  if (d.arc !== false && !d.rival) {   // 手先・刃先を弧で運ぶ（docs/78 §18）。前後のキーも見て、キーを通る滑らかな曲線（Catmull-Rom）にし、手は肩のまわりの弧に乗せる
    const n = ks.length, pv = i > 0 ? ks[i - 1] : (d.loop && n > 2 ? ks[n - 2] : a), nx = i + 2 < n ? ks[i + 2] : (d.loop && n > 2 ? ks[1] : b);
    for (const key of ARC_KEYS) arcSeg(pv.p, a.p, b.p, nx.p, key, e, _P);
  }
  return _P;
}
// 弧の補間：キー a→b の途中 e（0〜1、曲線を通した後）。pv・nx は前後のキー。
//  ・Catmull-Rom（張り 0.5）：キーでは速さの向きが続く＝「溜め → 逆向きに振る」の折り返しが角にならず、溜めの奥で小さな輪を描いて振りへ入る（刀を振りかぶった切っ先が背の後ろへ落ちてから返る形）
//  ・止め（a と b がほぼ同じ）は動かさない（当たり・決めの止め絵はキーのまま）。接線は区間の長さの 1.2 倍までに抑える（行き過ぎの大きな膨らみを作らない）
//  ・手（rh・lh）は肩のまわりの半径を a→b でまっすぐ変え、向きだけを曲線から取る＝手先は肩を中心にした弧を通り、胸の中を突っ切らない。刃の向き（sw）は球の上（長さ 1）
const ARC_KEYS = ['rh', 'lh', 'sw'], _ma = [0, 0, 0], _mb = [0, 0, 0];
function arcSeg(P0, A, B, N, key, e, out) {
  const a = A[key], b = B[key], p = P0[key], q = N[key], o = out[key], unit = key === 'sw';
  const ua = unit ? nrm(a) : a, ub = unit ? nrm(b) : b, up = unit ? nrm(p) : p, uq = unit ? nrm(q) : q;
  const L = Math.hypot(ub[0] - ua[0], ub[1] - ua[1], ub[2] - ua[2]); if (L < 0.012) return;
  for (let j = 0; j < 3; j++) { _ma[j] = 0.5 * (ub[j] - up[j]); _mb[j] = 0.5 * (uq[j] - ua[j]); }
  for (const m of [_ma, _mb]) { const l = Math.hypot(m[0], m[1], m[2]), lim = 1.2 * L; if (l > lim) for (let j = 0; j < 3; j++) m[j] *= lim / l; }
  const t = e, t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
  for (let j = 0; j < 3; j++) o[j] = h00 * ua[j] + h10 * _ma[j] + h01 * ub[j] + h11 * _mb[j];
  if (unit) { const l = Math.hypot(o[0], o[1], o[2]) || 1; for (let j = 0; j < 3; j++) o[j] /= l; return; }
  // 肩のまわりの弧（右手は右肩、左手は左肩。肩の位置は腰の位置から概算：rival_motion.js の pivot と同じ）
  const sg = key === 'rh' ? -1 : 1, pvA = [A.hp[0] + sg * 0.14, 1.36 + A.hp[1], A.hp[2]], pvB = [B.hp[0] + sg * 0.14, 1.36 + B.hp[1], B.hp[2]];
  const c = [0, 1, 2].map((j) => pvA[j] + (pvB[j] - pvA[j]) * e), ra = Math.hypot(a[0] - pvA[0], a[1] - pvA[1], a[2] - pvA[2]), rb = Math.hypot(b[0] - pvB[0], b[1] - pvB[1], b[2] - pvB[2]);
  const dx = o[0] - c[0], dy = o[1] - c[1], dz = o[2] - c[2], dl = Math.hypot(dx, dy, dz); if (dl < 0.05 || ra < 0.08 || rb < 0.08) return;
  const r = Math.max(dl, ra + (rb - ra) * e) ; o[0] = c[0] + dx / dl * r; o[1] = c[1] + dy / dl * r; o[2] = c[2] + dz / dl * r;   // 弧より内側（胸の中）へは入れない。外への膨らみ（曲線の輪）はそのまま
}

// ───────── 滑らかさの層（docs/78 §14）：キーの姿勢（目標）を、部位ごとのばねで追う ─────────
// 旧は「0 コマ目に step で極端な形 → 0.05 秒の線形の混ぜ → snap → 止め」で、1 コマに刃先が 1m 以上・骨が 100° 以上跳び、動作の切り替えで速度が不連続だった（角ついて見える原因。実測は docs/78 §14.1）。
// 今は sample() の出す姿勢を「目標」とし、PoseFilter が部位ごとの二次のばね（臨界減衰。刀だけ少し弱めて行き過ぎる＝刃の揺れ）で追う：
//  ・位置も速度も連続（動作を切り替えても跳ばない。混ぜの時間は要らない）。キーの角は丸まり、手先と刃先は折れ線でなく弧を描く。
//  ・部位ごとの時間差（重なりとフォロースルー）：腰と足が先（目標を 28ms 先読み）、胸が 10ms、手は時刻どおり、頭は 12ms 遅れ、刀はわずかに遅れて行き過ぎてから止まる。
//  ・ばねの遅れ（2ζ/ω 秒）は目標の先読みで打ち消す＝キーの時刻（当たりの時刻）に手と刃がそこに居る。判定の時刻は変わらない。
//  ・「速く入って止まる」は保つ：硬さ ω 56〜60/秒＝新しい姿勢へ 1 コマ目で約 23%、3 コマで 76%、5 コマで 94%（旧は 1 コマで 70%）。
export const GROUPS = [
  { name: 'lower', keys: ['hp', 'hr', 'lf', 'rf', 'kn', 'kx', 'kw', 'bd', 'jy'], w: 60, z: 1, off: 0.028 },
  { name: 'chest', keys: ['cr'], w: 50, z: 1, off: 0.010 },
  { name: 'head', keys: ['hd'], w: 38, z: 1, off: -0.012 },
  { name: 'hands', keys: ['rh', 're', 'lh', 'le', 'lw', 'gp'], w: 56, z: 1, off: 0 },
  { name: 'blade', keys: ['sw'], w: 58, z: 0.74, off: -0.004, unit: true },
];
const _T = mk(BASE);
export class PoseFilter {
  constructor() { this.x = mk(BASE); this.v = mk(BASE); for (const k of KEYS) { if (Array.isArray(this.v[k])) this.v[k].fill(0); else this.v[k] = 0; } this.out = mk(BASE); this.init = false; }
  reset() { this.init = false; }
  // dt 秒進める。at(先読み秒) → その時刻の目標の姿勢（sample の戻り。すぐ読み切る）。k＝硬さの倍率
  step(dt, at, k = 1) {
    const x = this.x, v = this.v;
    for (const g of GROUPS) { const w = g.w * k, z = g.z, T = at(2 * z / w + g.off);
      if (g.unit) for (const key of g.keys) { const a = T[key], l = Math.hypot(a[0], a[1], a[2]) || 1; _T[key][0] = a[0] / l; _T[key][1] = a[1] / l; _T[key][2] = a[2] / l; }
      if (!this.init) { for (const key of g.keys) { const a = g.unit ? _T[key] : T[key]; if (Array.isArray(x[key])) for (let i = 0; i < x[key].length; i++) { x[key][i] = a[i] || 0; v[key][i] = 0; } else { x[key] = a || 0; v[key] = 0; } } continue; }
      if (dt <= 0) continue;
      let e, c = 0, sn = 0, wd = 0; if (z >= 1) e = Math.exp(-w * dt); else { wd = w * Math.sqrt(1 - z * z); e = Math.exp(-z * w * dt); c = Math.cos(wd * dt); sn = Math.sin(wd * dt); }
      const one = (xv, vv, tg) => { const d = xv - tg; if (z >= 1) { const t = (vv + w * d) * dt; _r[0] = tg + (d + t) * e; _r[1] = (vv - w * t) * e; } else { const c2 = (vv + z * w * d) / wd; _r[0] = tg + e * (d * c + c2 * sn); _r[1] = e * ((c2 * wd - z * w * d) * c - (d * wd + z * w * c2) * sn); } };
      for (const key of g.keys) { const a = g.unit ? _T[key] : T[key];
        if (Array.isArray(x[key])) { for (let i = 0; i < x[key].length; i++) { one(x[key][i], v[key][i], a[i] || 0); x[key][i] = _r[0]; v[key][i] = _r[1]; }
          if (g.unit) { const l = Math.hypot(x[key][0], x[key][1], x[key][2]) || 1; for (let i = 0; i < 3; i++) x[key][i] /= l; const rv = v[key][0] * x[key][0] + v[key][1] * x[key][1] + v[key][2] * x[key][2]; for (let i = 0; i < 3; i++) v[key][i] -= rv * x[key][i]; } }   // 向きは長さ 1 に保つ（球の上を進む）
        else { one(x[key], v[key], a || 0); x[key] = _r[0]; v[key] = _r[1]; } } }
    this.init = true;
    const o = lerpPose(x, x, 0, this.out);
    // 左手を得物に添える（両手で一本＝一つの塊）：右手と得物の向きから置き直す
    const gw = Math.min(1, Math.abs(o.gp) / 0.08); if (gw > 0) { const l = Math.hypot(o.sw[0], o.sw[1], o.sw[2]) || 1; for (let i = 0; i < 3; i++) o.lh[i] += (o.rh[i] + o.sw[i] / l * o.gp - o.lh[i]) * gw; }
    return o;
  }
}
const _r = [0, 0];

// ───────── 縦切り（slice）で足したキー ─────────
// 主人公の残りの動作（combat.js が呼ぶ名前）と、相手（定速会・棒）の予兆・打ち・よろけ。手付けの考え方は上と同じ（詰めとタメ、輪郭の外へ、腰と胸は逆にひねる）。
// 相手の棒は右手で握り、sw がその向き（握りから先が 1.25m、後ろが 0.45m）。左手は棒の上（onStaff）に置いて両手で持つ。
export const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const onStaff = (rh, sw, d) => { const n = nrm(sw); return [rh[0] + n[0] * d, rh[1] + n[1] * d, rh[2] + n[2] * d]; };
export const E = (o, d = 0.32) => { const p = mk(GUARD, o); if (!o.lh) { p.lh = onStaff(p.rh, p.sw, d); p.gp = d; } return p; };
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
for (const n of ['parry', 'slash', 'duck', 'jump']) A['mufu_' + n] = Object.assign({}, A[n], { arc: false });   // 守りと攻めはナギと同じ型（鏡）

// ───────── 縦画面の版（slice2、docs/77 §2.6・docs/78）で足したキー：スケートの技 ─────────
// 名前は k_ で始める（chars.js が combat の技の長さへ伸縮する）。跳びの高さ・体ごとの横回転・板の回転（キックフリップ）は present.js が模擬の時刻から毎コマ置く（mv の高さと回転、板の回転）。
// ここは体の形：構えで逆へひねり切る → 1〜2コマで通過 → 決めを長く止める（原理12・13。回転は大袈裟に、輪郭の外へ）。
export const flipX = (p) => { const q = mk(p); for (const k of ['hp', 'rh', 'lh', 're', 'le', 'sw']) q[k][0] = -q[k][0]; q.hr = [-p.hr[0], p.hr[1], -p.hr[2]]; q.cr = [-p.cr[0], p.cr[1], -p.cr[2]]; q.hd = [-p.hd[0], p.hd[1], -p.hd[2]]; q.bd = [-p.bd[0], p.bd[1]]; return q; };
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
const SP1 = mk(GUARD, { hp: [0.0, -0.22, 0.1], hr: [0.0, 0.0, 0], cr: [0.5, 0.1, -0.12], hd: [0.9, 0, 0], rh: [0.02, 1.18, 0.97], re: [-0.5, -0.3, -0.8], sw: [0.06, 0.02, 1], lh: [0.3, 1.15, -0.62], le: [0.7, -0.2, 0.6], kn: 0.2, lf: [0, 0.1, 0, 0], rf: [0, 0.14, 0, 0], bd: [0.1, 0] });
const SP2 = mk(S1X, { hp: [0.2, -0.5, 0.16], hr: [1.0, 0.35, -0.08], cr: [1.7, 0.6, -0.3], rh: [0.62, 0.6, 0.6], sw: [0.7, -0.5, 0.5], lh: [-0.45, 1.3, -0.5], kn: 0.6, bd: [0.05, 0.05] });
def('k_spin', 0.63, false, [[0, SP0, 'step'], [0.16, mk(SP0, { hp: [-0.16, -0.46, -0.07], cr: [-1.62, 0.22, 0.28] }), 'lin'], [0.3, SP1, 'snap'], [0.52, mk(SP1, { rh: [0.03, 1.17, 0.98] }), 'lin'], [0.62, SP2, 'snap'], [0.9, mk(SP2, { hp: [0.19, -0.48, 0.16] }), 'lin'], [1, GUARD, 'settle']], { stiff: 1.3 });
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

// ───────── docs/79（モーション指針）に沿って作り直したキー（docs/78 §11）─────────
// 体の決まり（docs/79 §6.1）：足首の間隔 0.40〜0.48、膝は足先の向きへ（膝の間隔 ≦ 足首の間隔）、半身（骨盤を 30〜50° 開く）、体重は前後 6:4 か 4:6、沈む時は尻を後ろへ引く、
//   両手が同時に肩より上で開かない、決めの後に刀を持ち上げない。座標：+x＝板の鼻（体の左・前足の側）、+z＝相手の側。構えの間、板は鼻を相手へ 24° 向ける（present.js）。
export const hilt2 = (p, d = -0.13) => { p.lh = onStaff(p.rh, p.sw, d); p.gp = d; return p; };   // 左手を柄頭へ（両手で一本の刀＝一つの塊）
// 構え（下へはじく）：2026-12-03 オーナーの指示で「剣を上から斜めに、剣先を下へ」＝吊り受け（受け流しの形）。docs/78 §12.4
//   柄を頭の上・少し左前に掲げ（柄頭が上、左手が柄頭）、刃を体の前で右下へ斜めに垂らす。刃の向きは水平から −45°（sw＝[-0.60, -0.70, 0.36]：仰角 −45.0°）。
//   切っ先は右の腰の外・前（背の肩越しのカメラから、頭の上の柄 → 右肩の外 → 右腰の外へ落ちる一本の斜めの線として輪郭の外に出る）。相手の刃はこの斜面の上で受け、滑らせて流す。
//   足腰は前のまま（docs/79 §6.1）：尻を引いて後ろ足に 6、骨盤は 38° 開いた低い半身、膝は足先の向き。腕は左右で高さと肘の張りが違う（非対称）
const SWG = [-0.60, -0.70, 0.36];
const KG0 = hilt2(mk(BASE, { hp: [-0.08, -0.3, -0.1], hr: [-0.66, 0.24, 0.03], cr: [-0.3, 0.3, -0.07], hd: [0, 0.1, 0], rh: [0.04, 1.27, 0.3], re: [-0.9, -0.2, 0.25], le: [0.75, -0.55, 0.3], sw: SWG,
  lf: [-0.035, 0, 0, 0.22], rf: [0.035, 0, 0, -0.08], kn: 0.1, kx: 0.1, bd: [0, 0.03] }));
const KG1 = hilt2(mk(KG0, { hp: [-0.09, -0.35, -0.11], cr: [-0.32, 0.34, -0.08], rh: [0.05, 1.24, 0.33] }));
const KG1H = hilt2(mk(KG1, { hp: [-0.09, -0.342, -0.11], rh: [0.05, 1.245, 0.33] }));
def('k_guard', 0.42, false, [[0, KG0, 'step'], [0.16, KG1, 'snap'], [0.74, KG1H, 'lin'], [1, GUARD, 'settle']]);
// 受け（遅い受け＝押し込まれる）：同じ斜めの刃のまま、柄が額の前まで押し戻され、後ろ足へ沈む
def('block', 0.34, false, [[0, hilt2(mk(KG1, { hp: [-0.12, -0.33, -0.16], rh: [0.0, 1.2, 0.2], sw: [-0.5, -0.8, 0.28] })), 'step'], [0.5, KG1H, 'lin'], [1, GUARD, 'settle']]);
// 弾き：斜めに垂らした刃で迎えに行く。P1（当たり＝止めの絵）前足へ踏み込み、腕が伸び、刃は斜め下のまま（−44°）体の前・外で相手の刃を受ける＝接点は斜めの刃の上
//   P2 受けた刃を斜面に沿って右下へ流しながら、柄が上がり切っ先が体の右を後ろへ回る（受け流し。胸が開き、腰は遅れる）／P3 そのまま頭上を回して肩に担いだ残心＝反撃の溜め
const KP1 = hilt2(mk(KG0, { hp: [0.07, -0.24, 0.06], hr: [-0.5, 0.16, -0.03], cr: [-0.1, 0.26, 0.0], hd: [0, 0.04, 0], rh: [0.1, 1.36, 0.52], re: [-0.9, -0.25, 0.1], le: [0.7, -0.6, 0.2], sw: [-0.62, -0.68, 0.3], kn: 0.05, kx: 0.2 }), -0.14);
const KP2 = hilt2(mk(KP1, { hp: [0.08, -0.16, 0.05], hr: [-0.42, 0.1, -0.03], cr: [-0.4, 0.06, 0.1], rh: [0.0, 1.5, 0.3], re: [-0.9, -0.1, -0.2], sw: [-0.75, -0.2, -0.55], kx: 0.16 }), -0.14);
const KP3 = hilt2(mk(KP2, { hp: [0.05, -0.16, 0.02], hr: [-0.3, 0.12, 0], cr: [-0.62, 0.12, 0.1], rh: [-0.24, 1.36, 0.02], re: [-0.8, -0.3, -0.4], le: [0.4, -0.8, 0.1], sw: [-0.22, 0.9, -0.38] }), -0.14);
const KP3H = hilt2(mk(KP3, { hp: [0.05, -0.17, 0.02], rh: [-0.25, 1.35, 0.01] }), -0.14);
def('k_parry', 0.5, false, [[0, KP1, 'step'], [0.1, KP2, 'snap'], [0.24, KP3, 'settle'], [0.7, KP3H, 'lin'], [1, GUARD, 'settle']]);
def('parry', 0.68, false, [[0, KG0, 'step'], [0.07, KG1, 'snap'], [0.22, KG1H, 'lin'], [0.26, KP1, 'snap'], [0.33, KP2, 'snap'], [0.45, KP3, 'settle'], [0.7, KP3H, 'lin'], [1, GUARD, 'settle']]);   // 無風（鏡）の守りにも使う
// 一拍：板のテールを踏んで鼻が上がる。体は反らしすぎない。刃は同じ斜め下
const KT1 = hilt2(mk(KP1, { hp: [-0.04, -0.14, 0.04], rh: [0.1, 1.42, 0.52], bd: [0.5, 0], lf: [-0.035, 0.1, 0, 0.22] }), -0.14);
def('k_tail', 0.62, false, [[0, KT1, 'step'], [0.12, mk(KP2, { bd: [0.3, 0], lf: [-0.035, 0.06, 0, 0.22] }), 'snap'], [0.3, KP3, 'settle'], [0.75, KP3H, 'lin'], [1, GUARD, 'settle']]);

// 斬り 1・2：後ろ足で板を蹴り出し、腰が先に回り、刃が最後に来る。当たり（0.165 秒）で腕が伸び、刃が相手の体を通る（刃先は足元から 1.5m 先）
const KS0 = mk(S0, { hp: [-0.14, -0.26, -0.08], hr: [-0.35, 0.16, 0], lf: [-0.03, 0, 0, 0.2], rf: [0.03, 0, 0, 0], kn: 0.1, kx: 0.18 });
const KS1 = mk(KS0, { hp: [-0.02, -0.24, 0.06], hr: [0.25, 0.18, 0], cr: [-0.95, 0.16, 0.2], rh: [-0.5, 1.46, -0.1], kx: 0.22 });   // 腰が先に回る（胸と腕は遅れる）
const KS2 = mk(SM, { hp: [0.12, -0.3, 0.28], hr: [0.45, 0.3, 0], cr: [0.3, 0.42, 0], rh: [-0.02, 1.16, 0.94], re: [-0.6, -0.4, -0.7], sw: [0.0, 0.02, 1], lh: [0.24, 0.98, 0.0], lf: [-0.03, 0, 0, 0.2], rf: [0.03, 0, 0, 0], kn: 0.15, kx: 0.24 });   // 当たり：前足へ 7
const KS3 = mk(S1X, { hp: [0.15, -0.34, 0.2], lf: [-0.03, 0, 0, 0.2], rf: [0.03, 0, 0, 0], kn: 0.2, kx: 0.22 });
const KS3H = mk(KS3, { hp: [0.14, -0.33, 0.2], rh: [0.49, 0.75, 0.61], sw: [0.6, -0.52, 0.6], lh: [-0.36, 1.2, -0.5] });   // 左手は遅れて流れる
// 滑らかさの層（PoseFilter）は短い止めを丸めて腕の伸びを削るので、当たりの形（KS2）へ早めに入り、当たりの前後 2 コマは保つ。振りは硬め（stiff 1.25）＝当たりの時刻に刃が相手の体を通る（docs/78 §15）
def('k_slash', 0.44, false, [[0, KS0, 'step'], [0.15, KS1, 'snap'], [0.34, KS2, 'in'], [0.45, KS2, 'lin'], [0.56, KS3, 'snap'], [0.82, KS3H, 'lin'], [1, GUARD, 'settle']], { stiff: 1.3 });
const KS2A = mk(S2A, { lf: [-0.03, 0, 0, 0.2], rf: [0.03, 0, 0, 0], kn: 0.2, kx: 0.2 });
const KS2M = mk(KS2, { hp: [0.12, -0.3, 0.3], cr: [-0.1, 0.4, 0.1], rh: [0.04, 1.0, 1.0], sw: [0.04, 0.16, 1] });
const KS2B = mk(S2B, { hp: [-0.06, -0.2, 0.18], lf: [-0.03, 0, 0, 0.2], rf: [0.03, 0, 0, 0], kn: 0.1, kx: 0.16 });
def('k_slash2', 0.44, false, [[0, KS2A, 'step'], [0.15, mk(KS2A, { hp: [0.1, -0.38, 0.14], hr: [0.5, 0.3, 0] }), 'snap'], [0.34, KS2M, 'in'], [0.45, KS2M, 'lin'], [0.56, KS2B, 'snap'], [0.82, mk(KS2B, { rh: [-0.5, 1.58, 0.3] }), 'lin'], [1, GUARD, 'settle']], { stiff: 1.3 });

// 跳び斬り・反撃の後半（docs/79 §5.3-4）：旧は当たりの後に振り下ろし始め、当たりの時刻は刀が頭の後ろだった。今は当たりの 4 コマ前（0.07 秒前）に始め、当たりの時刻に刃が相手の体を通る。
//   0 頂点の形（刀は頭の後ろ）→ 0.07 秒 当たり（腕が伸び、刃は相手の胸の高さ）→ 振り抜き → 板が先に着き、体は 3 コマ遅れて沈む → 低い残心
const KA_HIT = mk(SM, { hp: [0.1, -0.3, 0.26], hr: [0.5, 0.4, 0], cr: [0.4, 0.6, 0], hd: [0.3, 0.2, 0], rh: [-0.02, 1.0, 0.9], re: [-0.6, -0.4, -0.7], sw: [0.0, -0.18, 1], lh: [0.3, 1.0, -0.1], kn: 0.5, lf: [0, 0.16, 0, 0], rf: [0, 0.24, 0, 0], bd: [-0.18, 0] });
const KA_THRU = mk(AIR2, { hp: [0.14, -0.28, 0.22], rh: [0.5, 0.5, 0.72], lf: [0, 0.06, 0, 0], rf: [0, 0.12, 0, 0], bd: [-0.1, 0], kn: 0.4 });
const KA_LAND = mk(LAND, { hp: [0.1, -0.56, 0.0], hr: [0.7, 0.55, -0.06], lf: [-0.02, 0, 0, 0.15], rf: [0.02, 0, 0, 0], kn: 0.2, kx: 0.2, rh: [0.55, 0.42, 0.6] });   // 沈みは尻を後ろへ（膝を開かない）
def('k_air_b', 0.48, false, [[0, AIR1, 'step'], [0.172, KA_HIT, 'in'], [0.2, KA_HIT, 'lin'], [0.27, KA_THRU, 'snap'], [0.31, mk(KA_THRU, { hp: [0.13, -0.36, 0.14], lf: [0, 0, 0, 0], rf: [0, 0, 0, 0], bd: [0, 0] }), 'lin'], [0.4, KA_LAND, 'snap'], [0.82, mk(KA_LAND, { hp: [0.1, -0.53, 0.0] }), 'lin'], [1, GUARD, 'settle']], { stiff: 1.3 });
// 跳び斬りの頂点：膝を胸へ、刀は頭の後ろ、空いた手は板の鼻の方へ伸ばす（掴みにいく形）
const KO1 = mk(AIR1, { lh: [0.5, 0.42, 0.16], le: [0.9, -0.2, 0.3], hd: [0.6, 0.2, 0] });
def('k_ollie_a', 0.3, false, [[0, AIR0, 'step'], [0.3, KO1, 'snap'], [1, mk(KO1, { rh: [-0.52, 1.72, -0.34], lh: [0.52, 0.4, 0.16] }), 'lin']]);
// 反撃（キックフリップ）：足を離して板を回し、当たりの前に前足で板を捕まえる（k_air_b の始め＝足が板へ戻る）
// 見切りの宙返り：頂点で板を掴む（メロン＝前の手でかかと側の縁）。膝は胸、刀は後ろへ流す。6〜10 コマ止め
const KM0 = mk(J0X, { hp: [-0.04, -0.46, -0.04], cr: [0.3, 0.7, 0], rh: [-0.5, 0.6, -0.1], sw: [-0.8, -0.2, -0.4] });
const KM1 = mk(J2, { hp: [0.0, -0.5, 0.0], hr: [0.2, 0.5, 0], cr: [0.2, 0.95, 0], hd: [0.3, 0.3, 0], rh: [-0.62, 0.9, -0.28], re: [-0.8, 0.1, -0.5], sw: [-0.75, 0.25, -0.6], lh: [0.14, 0.12, -0.13], le: [0.8, 0.1, -0.5], kn: 0.5, lf: [0, 0.3, 0.02, 0], rf: [0, 0.34, -0.02, 0] });
def('k_backflip', 0.42, false, [[0, KM0, 'step'], [0.22, KM1, 'snap'], [0.72, mk(KM1, { hp: [0, -0.48, 0], rh: [-0.64, 0.92, -0.3] }), 'lin'], [0.86, mk(KA_LAND, { rh: [-0.4, 0.7, 0.2], sw: [-0.6, 0.3, 0.5], lh: [0.4, 0.8, 0.2] }), 'snap'], [1, GUARD, 'settle']]);

// とどめ（一閃）：居合の形。I0 溜め（低い半身、刀は腰の左＝納めた形、上体は前へ）→ I1 抜き（腰を開く）→ I2 当たり（腕は伸び切り、刃は体の外・水平）→ I3 残心（振り抜いたまま動かない。上げない）→ I4 小さな血振りで構えを解く
const KI0 = mk(BASE, { hp: [-0.1, -0.5, -0.06], hr: [-0.7, 0.42, 0], cr: [-0.2, 0.75, 0], hd: [0, 0.3, 0], rh: [0.3, 0.62, 0.18], re: [-0.2, -0.8, -0.5], sw: [0.55, -0.1, -0.83], lh: [0.24, 0.6, -0.02], le: [0.7, -0.6, -0.4], lf: [-0.03, 0, 0, 0.2], rf: [0.03, 0, 0, 0], kn: 0.2, kx: 0.22 });
const KI1 = mk(KI0, { hp: [0.0, -0.5, 0.04], hr: [-0.1, 0.4, 0], cr: [0.2, 0.6, 0], rh: [0.36, 0.86, 0.5], sw: [0.9, 0.0, 0.3], lh: [0.0, 0.6, -0.3] });
const KI2 = mk(KI0, { hp: [0.1, -0.52, 0.14], hr: [0.6, 0.36, -0.04], cr: [1.0, 0.5, -0.12], hd: [0.5, 0.15, 0], rh: [-0.3, 0.98, 0.85], re: [-0.7, -0.2, -0.5], sw: [-0.86, 0.0, 0.5], lh: [0.2, 0.62, -0.5], le: [0.7, -0.3, -0.7], kx: 0.24 });
const KI3 = mk(KI2, { hp: [0.12, -0.55, 0.14], hr: [0.8, 0.36, -0.04], cr: [1.25, 0.46, -0.14], hd: [0.75, 0.1, 0], rh: [-0.74, 0.92, 0.46], sw: [-0.95, -0.06, -0.28] });   // 刃は体の外・水平、背は相手へ向けたまま
const KI3H = mk(KI3, { hp: [0.12, -0.54, 0.14], hd: [0.6, 0.08, 0] });   // 頭だけがわずかに返る
const KI4 = mk(GUARD, { hp: [0.04, -0.2, 0.06], hr: [0.3, 0.12, 0], cr: [0.5, 0.12, 0], hd: [0.4, 0.02, 0], rh: [-0.42, 0.8, 0.3], sw: [-0.6, -0.72, 0.3], lh: [0.3, 0.9, 0.1] });   // 刀を下ろす（納刀の代わり）
const issenKeys = (dur) => { const f = (t) => t / dur; return [[0, KI0, 'step'], [f(0.26), mk(KI0, { hp: [-0.11, -0.53, -0.07] }), 'lin'], [f(0.31), KI1, 'in'], [f(0.36), KI2, 'snap'], [f(0.46), KI3, 'settle'], [f(dur - 0.45), KI3H, 'lin'], [f(dur - 0.2), mk(KI4, { rh: [-0.5, 0.7, 0.36], sw: [-0.7, -0.6, 0.4] }), 'snap'], [1, KI4, 'settle']]; };
def('k_issen', 1.7, false, issenKeys(1.7));
def('k_issen_fin', 2.9, false, issenKeys(2.9));
def('win', 1.6, false, [[0, KI4, 'step'], [0.4, WIN, 'settle'], [1, WIN, 'lin']]);

// 弾かれ（docs/79 §6.2）：得物ごと持っていかれ、背が一本の弧に反り、後ろ足で踏みとどまる。驚き（万歳）ではなく耐え。握った手は離さない、頭は遅れる（相手を見たまま）、空いた手は体の前で釣り合う。
//   R0 当たり（得物が上・外へ跳ねる）→ R1 得物に引かれて肩が上がり胸が開く、体重は後ろ足へ 8、板の鼻が浮く → R2 後ろ膝が沈み、腕が外へ流れ切る（隙の絵）→ R3 得物を体の前へ引き戻す。
//   右へ弾かれた形（stagger）と左へ弾かれた形（stagger_l。逆袈裟・返しを弾いた時）の 2 種
const R0 = mk(GUARD, { hp: [0.02, -0.16, 0.02], hr: [0.1, 0.05, 0], cr: [-0.2, 0.0, 0.05], hd: [0, 0, 0], rh: [-0.34, 1.32, 0.3], re: [-0.8, -0.3, -0.4], sw: [-0.45, 0.85, 0.25], le: [0.6, -0.7, -0.2], kn: 0.05 }); R0.lh = onStaff(R0.rh, R0.sw, 0.3);
const R1 = mk(R0, { hp: [-0.1, -0.2, -0.13], hr: [-0.3, -0.1, 0.04], cr: [-0.78, -0.3, 0.16], hd: [-0.1, -0.06, 0.04], rh: [-0.64, 1.24, -0.16], sw: [-0.75, 0.5, -0.42], lh: [0.12, 1.0, 0.02], le: [0.6, -0.8, 0.2], lf: [0, 0.06, 0.02, 0], bd: [0.12, 0], kx: -0.1 });
const R2 = mk(R1, { hp: [-0.16, -0.38, -0.24], hr: [-0.42, -0.04, 0.06], cr: [-0.98, -0.34, 0.24], hd: [-0.2, 0.06, 0.08], rh: [-0.64, 0.88, -0.4], re: [-0.8, -0.3, -0.5], sw: [-0.7, -0.42, -0.58], lh: [0.08, 0.92, -0.1], lf: [0, 0.015, 0.03, 0], bd: [0.05, 0], kn: 0.1, kx: -0.14 });
const R2H = mk(R2, { hp: [-0.16, -0.365, -0.24], rh: [-0.65, 0.85, -0.41], sw: [-0.7, -0.48, -0.56] });
const R3 = mk(R2, { hp: [-0.08, -0.26, -0.1], hr: [-0.2, 0.08, 0], cr: [-0.4, 0.1, 0.08], hd: [0, 0.04, 0], rh: [-0.4, 0.95, 0.12], sw: [-0.2, 0.5, 0.75], lh: [0.2, 0.9, 0.3], lf: [0, 0, 0, 0], bd: [0, 0], kx: 0 });
def('stagger', 1, false, [[0, R0, 'step'], [0.07, R1, 'snap'], [0.2, R2, 'settle'], [0.72, R2H, 'lin'], [1, R3, 'settle']]);
const L0 = mk(R0, { cr: [0.25, 0.0, -0.05], rh: [0.3, 1.34, 0.34], sw: [0.5, 0.85, 0.15], lh: [-0.1, 1.0, 0.36] });
const L1 = mk(L0, { hp: [0.06, -0.2, -0.14], hr: [0.3, -0.1, -0.04], cr: [0.8, -0.3, -0.16], hd: [0.1, -0.06, -0.04], rh: [0.52, 1.26, -0.1], re: [-0.3, -0.5, -0.8], sw: [0.72, 0.55, -0.42], lh: [-0.02, 0.98, 0.02], le: [0.4, -0.8, 0.2], rf: [0, 0.06, 0.02, 0], bd: [-0.1, 0], kx: 0.1 });
const L2 = mk(L1, { hp: [0.1, -0.36, -0.2], hr: [0.42, 0.02, -0.06], cr: [1.0, -0.16, -0.24], hd: [0.2, 0.06, -0.08], rh: [0.56, 0.9, -0.36], sw: [0.74, -0.4, -0.56], lh: [-0.04, 0.9, -0.1], cr: [1.0, -0.34, -0.24], hp: [0.1, -0.38, -0.24], rf: [0, 0.015, 0.03, 0], bd: [-0.04, 0], kn: 0.1, kx: 0.14 });
def('stagger_l', 1, false, [[0, L0, 'step'], [0.07, L1, 'snap'], [0.2, L2, 'settle'], [0.72, mk(L2, { hp: [0.1, -0.365, -0.24], rh: [0.57, 0.87, -0.37] }), 'lin'], [1, R3, 'settle']]);
// 斬られた（軽い被弾）：当たった側の肩が引かれて上体がひねられ、頭は遅れる。片足に乗って踏みとどまる。両腕を上げない。a＝右肩を引かれる、b＝左肩を引かれる
const CA0 = mk(R2, { hp: [-0.06, -0.24, -0.1], hr: [-0.1, 0.0, 0.02], cr: [-0.7, -0.12, 0.2], hd: [0, 0.02, 0], rh: [-0.56, 0.9, -0.1], sw: [-0.6, 0.2, -0.3], lh: [0.14, 0.95, 0.06], lf: [0, 0, 0, 0], bd: [0, 0], kx: -0.06 });
const CA1 = mk(CA0, { hp: [-0.14, -0.36, -0.2], hr: [-0.35, 0.02, 0.05], cr: [-1.05, -0.2, 0.28], hd: [-0.3, 0.1, 0.1], rh: [-0.78, 0.84, -0.3], sw: [-0.8, -0.2, -0.5], lf: [0, 0.03, 0.02, 0], bd: [0.06, 0] });
def('stagger_cut', 1, false, [[0, CA0, 'step'], [0.08, CA1, 'snap'], [0.3, R2, 'settle'], [0.74, R2H, 'lin'], [1, R3, 'settle']]);
def('cut_a', 0.4, false, [[0, CA0, 'step'], [0.16, CA1, 'snap'], [0.6, R2, 'settle'], [1, R2H, 'lin']]);
const CB1 = mk(L2, { hp: [0.1, -0.34, -0.22], cr: [0.9, -0.22, -0.26], hd: [0.3, 0.1, -0.1], rh: [0.3, 0.8, 0.1], sw: [0.5, 0.1, -0.3], lh: [-0.1, 0.9, 0.0] });
def('cut_b', 0.4, false, [[0, mk(CB1, { hp: [0.04, -0.24, -0.12], cr: [0.6, -0.1, -0.2], hd: [0, 0.02, 0] }), 'step'], [0.16, CB1, 'snap'], [0.6, R2, 'settle'], [1, R2H, 'lin']]);
// 崩れ（体幹が尽きた）：倒れてはいない。得物を杖にして片膝が落ち、上体が前へ折れ、頭が落ちる。とどめを待つ静かな形（肩で息）
const KB = mk(GUARD, { hp: [-0.1, -0.56, 0.0], hr: [-0.35, 0.3, 0.08], cr: [-0.1, 0.72, 0.1], hd: [0, 0.55, 0.06], rh: [0.1, 0.58, 0.34], re: [-0.6, -0.5, -0.3], sw: [0.04, 1, 0.06], le: [0.6, -0.6, -0.2], lf: [-0.03, 0, 0, 0.2], rf: [0.05, 0, -0.04, 0], kn: 0.1, kx: 0.3 }); KB.lh = onStaff(KB.rh, KB.sw, 0.26);
const KBb = mk(KB, { hp: [-0.1, -0.585, 0.0], cr: [-0.1, 0.78, 0.1], hd: [0, 0.6, 0.06] }); KBb.lh = onStaff(KBb.rh, KBb.sw, 0.26);
def('break', 1.3, true, [[0, KB], [0.5, KBb, 'io'], [1, KB, 'io']]);
def('down', 1.4, false, [[0, KB, 'step'], [0.2, KBb, 'snap'], [1, mk(KBb, { hp: [-0.1, -0.6, 0.0] }), 'lin']]);   // 一段目のとどめ（次の形がある相手）：膝を落としたまま耐える
// 斬られ（とどめ）→ 倒れ（docs/79 §6.2 の 4 段。板と体を離す・転がす・消すのは chars.js の C.ext.tq／toff と present.js）
//   k_struck：斬られた事にまだ気づいていない（崩れの形のまま、顔だけが上がる）。k_arch：刃の抜けた向きへ背が一本の弧（斬られた側の肩が後ろへ引かれ、腕は開かない）。
//   k_tumble：転がる体（丸まる⇔ほどけるを繰り返す。手足は遅れて畳まれる）
const KST = mk(KB, { hp: [-0.08, -0.5, 0.0], cr: [-0.1, 0.5, 0.06], hd: [0, 0.1, 0] }); KST.lh = onStaff(KST.rh, KST.sw, 0.26);
def('k_struck', 0.4, false, [[0, KB, 'step'], [0.3, KST, 'snap'], [1, mk(KST, { hp: [-0.08, -0.49, 0.0] }), 'lin']]);
const KAR = mk(GUARD, { hp: [0.0, -0.1, 0.1], hr: [0.2, -0.3, 0.05], cr: [0.75, -0.72, 0.2], hd: [0.5, -0.9, 0.1], rh: [-0.3, 0.86, -0.34], re: [-0.8, 0.3, -0.6], sw: [-0.3, -0.6, -0.7], lh: [0.34, 0.9, -0.22], le: [0.8, 0.2, -0.6], lf: [0, 0.03, 0, 0], rf: [0, 0, 0, 0], kn: 0, kx: 0.1, bd: [0.1, 0] });
def('k_arch', 0.3, false, [[0, mk(KAR, { hp: [0, -0.2, 0.06], cr: [0.5, -0.45, 0.14], hd: [0.3, -0.5, 0.06] }), 'step'], [0.3, KAR, 'snap'], [1, mk(KAR, { hp: [0, -0.08, 0.1], cr: [0.8, -0.78, 0.22] }), 'lin']]);
const KTU0 = mk(BASE, { hp: [0, -0.1, 0], hr: [0.2, 0.9, 0.1], cr: [0.3, 1.5, 0.1], hd: [0.3, 1.9, 0], rh: [-0.3, 0.7, 0.3], re: [-0.8, -0.3, 0.2], sw: [-0.7, -0.4, 0.5], lh: [0.3, 0.6, 0.34], le: [0.8, -0.2, 0.3], lf: [-0.1, 0.5, 0.25, 0], rf: [0.1, 0.42, 0.1, 0], kn: 0.3 });   // 丸まる
const KTU1 = mk(BASE, { hp: [0, -0.1, 0], hr: [-0.2, 0.2, -0.1], cr: [-0.5, 0.1, -0.2], hd: [-0.3, 0.3, 0], rh: [-0.7, 0.9, -0.1], re: [-0.8, 0.2, -0.3], sw: [-0.8, 0.2, -0.5], lh: [0.6, 1.1, 0.1], le: [0.8, 0.3, 0.2], lf: [0.05, 0.12, -0.2, 0], rf: [-0.1, 0.3, 0.2, 0], kn: 0.2, kx: 0.1 });   // ほどける（手足が遅れる）
def('k_tumble', 0.62, true, [[0, KTU0], [0.5, KTU1, 'io'], [1, KTU0, 'io']]);

// ───────── 主人公が斬られる（docs/78 §15.4。オーナー 2026-12-03「斬られたかどうかが分からない。ちゃんと斬られて、転がり落ちてほしい」）─────────
// 斬られの向きで形を変える（present.js が相手の技から選ぶ）：袈裟＝斬られた肩が斜め下・後ろへ落とされ、背が刃の抜けた側へ反る／薙ぎ＝胴を横へ持っていかれ、体が弓になる／突き＝胸を突かれて「く」の字に折れ、尻から後ろへ／足払い＝足をすくわれる。
//   どれも「刀は握ったまま・両腕を上げない・頭は遅れる・片足に乗る」（docs/79 §3.3）。k_hit_*＝耐えて構えへ戻る（0.6 秒。当たりの 0.3 秒は動けない）。k_cut_*＝倒れる時の決め（そのあと present.js が板から投げ出して転がす）。
const HKA = mk(GUARD, { hp: [-0.05, -0.2, -0.2], hr: [-0.25, -0.2, 0.12], cr: [-0.8, -0.62, 0.38], hd: [-0.15, -0.8, 0.15], rh: [-0.64, 0.74, -0.3], re: [-0.8, 0.2, -0.6], sw: [-0.5, -0.7, -0.5], lh: [0.3, 1.02, -0.08], le: [0.8, -0.3, -0.5], lf: [0, 0.07, 0.03, 0], bd: [0.12, 0], kn: 0.1, kx: -0.12 });   // 袈裟：右肩を落とされ、背が反る。前足が浮く
const HKB = mk(GUARD, { hp: [-0.15, -0.34, -0.24], hr: [-0.4, 0.1, 0.06], cr: [-0.55, 0.3, 0.22], hd: [0.05, 0.22, 0.05], rh: [-0.5, 0.66, 0.02], re: [-0.8, -0.2, -0.5], sw: [-0.6, -0.55, 0.4], lh: [-0.02, 0.98, 0.12], le: [0.6, -0.7, 0.1], lf: [0, 0.01, 0.02, 0], bd: [0.03, 0], kn: 0.1, kx: -0.14 });   // 後ろ足へ沈んで踏みとどまる。左手は斬られた胸へ
const HKBH = mk(HKB, { hp: [-0.15, -0.32, -0.24], cr: [-0.52, 0.27, 0.21] });
const HNA = mk(GUARD, { hp: [0.14, -0.22, -0.1], hr: [0.35, -0.05, -0.22], cr: [0.95, -0.3, -0.5], hd: [0.45, -0.45, -0.32], rh: [0.16, 0.98, -0.22], re: [-0.4, -0.5, -0.7], sw: [0.7, 0.25, -0.55], lh: [0.6, 0.86, -0.3], le: [0.7, 0.1, -0.7], rf: [0, 0.07, 0.02, 0], bd: [-0.1, -0.06], kn: 0.1, kx: 0.14 });   // 薙ぎ：胴を鼻側（+x）へ持っていかれ、体が弓に。後ろ足が浮く
const HNB = mk(GUARD, { hp: [0.16, -0.33, -0.2], hr: [0.45, 0.08, -0.08], cr: [0.75, 0.3, -0.25], hd: [0.2, 0.2, -0.1], rh: [0.2, 0.7, 0.1], re: [-0.5, -0.6, -0.5], sw: [0.6, -0.6, 0.3], lh: [0.32, 0.92, 0.14], le: [0.8, -0.5, 0], rf: [0, 0.01, 0.02, 0], bd: [-0.03, 0], kn: 0.1, kx: 0.16 });
const HTA = mk(GUARD, { hp: [0, -0.3, -0.34], hr: [0.05, 0.4, 0], cr: [0.1, 0.9, 0.05], hd: [0, -0.35, 0], rh: [-0.3, 0.98, 0.34], re: [-0.8, -0.4, -0.2], sw: [-0.35, 0.35, 0.87], lh: [0.3, 1.0, 0.4], le: [0.8, -0.4, -0.1], lf: [0, 0.05, 0.06, 0], rf: [0, 0.02, 0.04, 0], bd: [0, -0.12], kn: 0.05, kx: 0 });   // 突き：胸を突かれ「く」の字。尻が後ろへ、腕と頭は前に残る
const HTB = mk(GUARD, { hp: [-0.06, -0.36, -0.28], hr: [-0.2, 0.3, 0.03], cr: [-0.25, 0.6, 0.08], hd: [0, 0.3, 0], rh: [-0.36, 0.72, 0.16], sw: [-0.5, -0.5, 0.6], lh: [0.02, 0.96, 0.14], le: [0.6, -0.7, 0.1], bd: [0, -0.03], kn: 0.1, kx: -0.08 });
const HWA = mk(GUARD, { hp: [0.06, -0.12, -0.14], hr: [0.2, -0.25, -0.2], cr: [0.4, -0.4, -0.3], hd: [0.3, -0.3, -0.1], rh: [-0.5, 1.0, -0.2], sw: [-0.7, 0.3, -0.5], lh: [0.6, 0.9, 0.0], le: [0.8, 0.1, -0.4], lf: [0.02, 0.16, 0.08, 0], rf: [0, 0.3, 0.1, 0], bd: [0.1, -0.35], kn: 0.2, kx: 0.1 });   // 足払い：板ごと足をすくわれ、後ろ足が跳ね上がる
const hitKeys = (A0, B, BH) => [[0, A0, 'step'], [0.2, mk(A0, { hp: [A0.hp[0] * 1.15, A0.hp[1] - 0.03, A0.hp[2] * 1.15] }), 'lin'], [0.42, B, 'io'], [0.72, BH || B, 'lin'], [1, GUARD, 'io']];
def('k_hit_kesa', 0.6, false, hitKeys(HKA, HKB, HKBH));
def('k_hit_kesa_l', 0.6, false, hitKeys(flipX(HKA), HNB, null));
def('k_hit_nagi', 0.6, false, hitKeys(HNA, HNB, null));
def('k_hit_nagi_l', 0.6, false, hitKeys(mk(HKA, { cr: [-1.0, -0.3, 0.5], hd: [-0.4, -0.45, 0.3], hp: [-0.14, -0.22, -0.1] }), HKB, HKBH));
def('k_hit_tsuki', 0.6, false, hitKeys(HTA, HTB, null));
def('k_hit_sweep', 0.6, false, hitKeys(HWA, HTB, null));
// 倒れる時の決め（0.3 秒ほど。背が一本の弧＝エビぞり。さらに大きく）
const cutKeys = (A0, o) => { const X = mk(A0, o); return [[0, A0, 'step'], [0.35, X, 'io'], [1, X, 'lin']]; };
def('k_cut_kesa', 0.4, false, cutKeys(HKA, { hp: [-0.06, -0.12, -0.3], cr: [-0.9, -0.85, 0.45], hd: [-0.2, -1.0, 0.2], rh: [-0.7, 0.66, -0.42], lf: [0, 0.14, 0.06, 0], bd: [0.22, 0] }));
def('k_cut_kesa_l', 0.4, false, cutKeys(flipX(HKA), { hp: [0.06, -0.12, -0.3], cr: [0.9, -0.85, -0.45], hd: [0.2, -1.0, -0.2], rf: [0, 0.14, 0.06, 0], bd: [-0.22, 0] }));
def('k_cut_nagi', 0.4, false, cutKeys(HNA, { hp: [0.2, -0.16, -0.16], cr: [1.1, -0.5, -0.65], hd: [0.5, -0.7, -0.4], rf: [0, 0.16, 0.05, 0], bd: [-0.2, -0.1] }));
def('k_cut_nagi_l', 0.4, false, cutKeys(mk(HKA, { cr: [-1.0, -0.3, 0.5], hd: [-0.4, -0.45, 0.3], hp: [-0.14, -0.22, -0.1] }), { hp: [-0.2, -0.16, -0.16], cr: [-1.15, -0.5, 0.65], hd: [-0.5, -0.7, 0.4], lf: [0, 0.16, 0.05, 0], bd: [0.2, 0.1] }));
def('k_cut_tsuki', 0.4, false, cutKeys(HTA, { hp: [0, -0.26, -0.44], cr: [0.1, 1.05, 0.05], hd: [0, -0.5, 0], lf: [0, 0.12, 0.1, 0], rf: [0, 0.08, 0.08, 0], bd: [0, -0.25] }));
def('k_cut_sweep', 0.4, false, cutKeys(HWA, { hp: [0.08, -0.02, -0.2], cr: [0.5, -0.6, -0.35], lf: [0.02, 0.3, 0.12, 0], rf: [0, 0.46, 0.14, 0], bd: [0.15, -0.6] }));
// 転がり終わり：路面に仰向け（体ごとの回転は present.js。ここは力の抜けた形：片膝が立ち、刀は握ったまま外へ、頭は横へ落ちる）
const KLIE = mk(BASE, { hp: [0, -0.1, 0], hr: [0.12, -0.08, 0.05], cr: [0.3, -0.2, 0.12], hd: [0.75, -0.2, 0.2], rh: [-0.6, 0.98, -0.02], re: [-0.8, -0.4, -0.3], sw: [-0.9, 0.05, -0.35], lh: [0.5, 0.72, 0.0], le: [0.8, -0.3, -0.4], lf: [0.02, 0.03, 0.14, 0.3], rf: [0.06, 0.02, 0.02, -0.2], kn: 0.25, kx: 0.05 });
// 命 ＋1 の待ち（RV、docs/153）：斬られて膝が落ち、片膝を折って沈みかけた所で時間が止まる。刀は握ったまま切先を路面の前へ下げる（刃文が画に入る）
const KRV = mk(DK, { hp: [-0.06, -0.62, -0.16], cr: [0.4, 1.25, 0.1], hd: [0.6, 0.65, 0.05], kn: 0.75 });   // しゃがみ（duck の底）より前へ折れ、頭を垂れる
def('k_rv_down', 0.4, true, [[0, KRV, 'io'], [1, KRV, 'lin']], { stiff: 1.4 });
def('k_lie', 1.6, false, [[0, KLIE], [0.5, mk(KLIE, { cr: [0.3, -0.16, 0.12], hd: [0.8, -0.16, 0.22] }), 'io'], [1, KLIE, 'io']], { stiff: 0.45 });

// ───────── 無風の第一形の型を、主人公から切り離す（docs/78 §18）─────────
// 無風の第一形は主人公の型（斬り・返し・跳び斬り・一閃・構え・弾き）をそのまま取って鏡にしていた（rival_motion.js の hs）。主人公の型を作り直すと、
//   無風の予兆の長さ・当たりの時刻に合わせて割った時刻（hs の割合）がずれ、読みの形が変わる。そこで §16 で撮って確かめた形をここで写して固定し、無風はこの写しを読む（mu_src_*）。
//   弧の補間（arc）は掛けない（§16 の時点の形のまま）。主人公の新しい型は下の §18 で上書きする
for (const n of ['k_slash', 'k_slash2', 'k_issen', 'k_ollie_a', 'k_air_b', 'k_guard', 'k_parry']) A['mu_src_' + n] = Object.assign({}, A[n], { arc: false });

// ═════════ 主人公の型の作り直し（docs/78 §18、docs/79 §6）═════════
// オーナー（2026-12-03）：「本物の居合、オリンピック選手のようなスケボー捌きが、ゲームとして伝わる大振りで」。体の決まり（docs/79 §6.1）は前と同じ：
//   足首の間隔 0.40〜0.48、膝は足先の向き（膝が足首より板の軸の外へ出ない）、前後の膝の高さに差（0.06 以上）、体重は前後 6:4、沈む時は尻を後ろへ、両手が開いて肩より上へ行かない、残心で刀を持ち上げない。
// 足したこと：(1) 骨盤の傾き（hr の 3 つ目）で前後の膝の高さに差を付ける（旧は両膝が同じ高さ＝左右対称に見えた）、(2) kw で膝を内へ絞る、(3) 動作の終わりは旧の GUARD（刀を立てる）ではなく
//   待機の形（ZAN＝刀を右の腰の外へ低く流した残心）へ戻す（旧は GUARD へ戻ってから待機へ＝決めの後に刀を持ち上げる「余計な動き」が 2 度あった）、(4) 弧の補間（sample の arcSeg）に合わせ、溜めと振りのキーを同じ円の上に置く。
// 待機・滑走：後ろ膝が深く前膝が浅い、骨盤は板の軸から 20° 開き、腰は前足へ 6、上体は進行へ少し倒し、腕は腰の高さで静か。刀は右の腰の外へ低く、切っ先は後ろ下（輪郭の外へ一本の線）。呼吸は腰の上下 2cm と胸の遅れ
const ZAN = mk(BASE, { hp: [0.04, -0.14, 0.0], hr: [0.32, 0.12, -0.16], cr: [0.4, 0.22, 0.02], hd: [0.85, 0.02, 0], rh: [-0.36, 0.8, 0.12], re: [-0.6, -0.5, -0.6], lh: [0.3, 0.92, 0.22], le: [0.5, -0.7, -0.5],
  sw: [-0.74, -0.52, -0.42], lf: [-0.02, 0, 0, 0.18], rf: [0.03, 0, 0, -0.06], kn: 0.05, kx: 0.06, kw: 0.04 });
const ZAN1 = mk(ZAN, { hp: [0.05, -0.16, 0.01], hr: [0.34, 0.14, -0.17], cr: [0.44, 0.27, 0.02], hd: [0.88, 0.0, -0.02], rh: [-0.37, 0.78, 0.13], lh: [0.31, 0.9, 0.23], sw: [-0.74, -0.55, -0.4] });
const ZAN2 = mk(ZAN, { hp: [0.03, -0.125, -0.005], hr: [0.3, 0.1, -0.15], cr: [0.37, 0.18, 0.0], hd: [0.82, 0.03, 0.02], rh: [-0.35, 0.82, 0.11], lh: [0.29, 0.94, 0.2], sw: [-0.74, -0.5, -0.44] });
def('idle', 2.6, true, [[0, ZAN], [0.3, ZAN1, 'io'], [0.62, ZAN2, 'io'], [1, ZAN, 'io']]);
def('ride', 2.6, true, [[0, ZAN], [0.3, ZAN1, 'io'], [0.62, ZAN2, 'io'], [1, ZAN, 'io']]);
export { ZAN };

// 構え（吊り受け。docs/78 §12.4 の形）：刃は水平から −45°。足したこと＝骨盤を後ろ足の側へ傾け（後ろ膝が深い）、腰をもう少し後ろ足へ（体重 7:3）、膝を内へ絞る
const H_SWG2 = [-0.60, -0.70, 0.36];
const H_NG0 = hilt2(mk(BASE, { hp: [-0.12, -0.3, -0.1], hr: [-0.66, 0.24, 0.22], cr: [-0.3, 0.3, -0.1], hd: [0, 0.1, 0], rh: [0.04, 1.27, 0.3], re: [-0.9, -0.2, 0.25], le: [0.75, -0.55, 0.3], sw: H_SWG2,
  lf: [-0.02, 0, 0, 0.22], rf: [0.035, 0, 0, -0.08], kn: 0.05, kx: 0.1, kw: 0.05, bd: [0, 0.03] }));
const H_NG1 = hilt2(mk(H_NG0, { hp: [-0.13, -0.36, -0.12], cr: [-0.33, 0.34, -0.11], rh: [0.05, 1.24, 0.33] }));
const H_NG1H = hilt2(mk(H_NG1, { hp: [-0.13, -0.352, -0.12], rh: [0.05, 1.245, 0.33] }));
def('k_guard', 0.42, false, [[0, H_NG0, 'step'], [0.13, H_NG1, 'snap'], [0.74, H_NG1H, 'lin'], [1, ZAN, 'settle']]);
def('block', 0.34, false, [[0, hilt2(mk(H_NG1, { hp: [-0.16, -0.34, -0.17], rh: [0.0, 1.2, 0.2], sw: [-0.5, -0.8, 0.28] })), 'step'], [0.5, H_NG1H, 'lin'], [1, ZAN, 'settle']]);
// 弾き：P1 当たり（前足へ踏み込み、骨盤は前足の側へ傾く＝前膝が深くなる。刃は斜め下のまま体の外で受ける）→ P2 受けた刃を右下へ流しながら柄が上がり、切っ先が体の右を後ろへ大きく回る（胸が開き、腰は遅れる）
//   → P3 頭の上を回して右肩に担いだ残心（反撃の溜め。体重は後ろ足へ戻り、目は相手）。P2→P3 は弧の補間で一つの円になる。残心は 0.3 秒止める
const H_NP1 = hilt2(mk(H_NG0, { hp: [0.15, -0.26, 0.07], hr: [-0.5, 0.16, -0.32], cr: [-0.1, 0.26, 0.02], hd: [0, 0.04, 0], rh: [0.1, 1.36, 0.52], re: [-0.9, -0.25, 0.1], le: [0.7, -0.6, 0.2], sw: [-0.62, -0.68, 0.3], kn: 0.05, kx: 0.2, kw: 0.05 }), -0.14);
const H_NP2 = hilt2(mk(H_NP1, { hp: [0.12, -0.2, 0.04], hr: [-0.36, 0.1, -0.22], cr: [-0.55, 0.06, 0.12], rh: [-0.08, 1.48, 0.26], re: [-0.9, -0.1, -0.2], sw: [-0.82, -0.12, -0.56], kx: 0.16, lf: [-0.02, 0.1, 0, 0.22], rf: [0.035, 0.1, 0, -0.08] }), -0.14);   // 足が板から離れる＝板が足の下で回る（present.js の PR.trick：ショービット）
const H_NP3 = hilt2(mk(H_NP2, { lf: [-0.02, 0, 0, 0.22], rf: [0.035, 0, 0, -0.08], hp: [-0.04, -0.2, 0.0], hr: [-0.32, 0.14, 0.16], cr: [-0.66, 0.14, 0.12], rh: [-0.26, 1.36, 0.02], re: [-0.8, -0.3, -0.4], le: [0.4, -0.8, 0.1], sw: [-0.2, 0.9, -0.4], kx: 0.12 }), -0.14);
const H_NP3H = hilt2(mk(H_NP3, { hp: [-0.04, -0.21, 0.0], rh: [-0.27, 1.35, 0.01] }), -0.14);
def('k_parry', 0.56, false, [[0, H_NP1, 'step'], [0.1, H_NP2, 'snap'], [0.24, H_NP3, 'settle'], [0.78, H_NP3H, 'lin'], [1, ZAN, 'settle']]);
const H_NT1 = hilt2(mk(H_NP1, { hp: [-0.04, -0.14, 0.04], rh: [0.1, 1.42, 0.52], bd: [0.5, 0], lf: [-0.02, 0.1, 0, 0.22] }), -0.14);
def('k_tail', 0.62, false, [[0, H_NT1, 'step'], [0.12, mk(H_NP2, { bd: [0.3, 0], lf: [-0.02, 0.06, 0, 0.22] }), 'snap'], [0.3, H_NP3, 'settle'], [0.78, H_NP3H, 'lin'], [1, ZAN, 'settle']]);

// 斬り 1（袈裟）：溜め（刀を右肩の後ろへ。左手は胸の前＝両手が開いて上がらない）→ 腰が先に回る → 当たり（腕が伸び、刃が相手の体を通る。前足へ 7）→ 左下へ振り抜く → 残心（振り抜いた形で止める）
//   溜め（KS0）・当たり（KS2）・振り抜き（KS3）の刃の向きと手の位置は、右肩を中心にした一つの円の上（弧の補間で、溜めの奥で小さな輪を描いて振りへ入る）
const H_NS0 = mk(KS0, { hr: [-0.35, 0.16, 0.06], lh: [0.14, 1.06, 0.34], le: [0.7, -0.6, 0.1], kw: 0.04 });
const H_NS1 = mk(KS1, { hr: [0.25, 0.18, 0.02], lh: [0.12, 1.04, 0.36], le: [0.7, -0.6, 0.1], kw: 0.04 });
const H_NS2 = mk(KS2, { hr: [0.45, 0.3, -0.07], kw: 0.05 });
const H_NS3 = mk(KS3, { hr: [0.85, 0.3, -0.1], kw: 0.05 });
const H_NS3H = mk(H_NS3, { hp: [0.14, -0.33, 0.2], rh: [0.49, 0.75, 0.61], sw: [0.6, -0.52, 0.6], lh: [-0.3, 1.1, -0.45] });
def('k_slash', 0.44, false, [[0, H_NS0, 'step'], [0.15, H_NS1, 'snap'], [0.34, H_NS2, 'in'], [0.45, H_NS2, 'lin'], [0.56, H_NS3, 'snap'], [0.84, H_NS3H, 'lin'], [1, ZAN, 'settle']], { stiff: 1.3 });
// 斬り 2（返し）は 1 の振り抜きが溜め。残心だけ待機へ
def('k_slash2', 0.44, false, [[0, KS2A, 'step'], [0.15, mk(KS2A, { hp: [0.1, -0.38, 0.14], hr: [0.5, 0.3, -0.06] }), 'snap'], [0.34, KS2M, 'in'], [0.45, KS2M, 'lin'], [0.56, mk(KS2B, { hr: [-0.5, 0.05, 0.08] }), 'snap'], [0.84, mk(KS2B, { rh: [-0.5, 1.58, 0.3], hr: [-0.5, 0.05, 0.08] }), 'lin'], [1, ZAN, 'settle']], { stiff: 1.3 });
// 横回転の三太刀目：溜めで逆へひねり切り（左手は胸の前）、回る間は刀を水平に遠くへ伸ばしたまま（体の中では動かさない＝刃の弧は体の回転だけで描く。旧は回転と腕の振りが重なり刃先が 1 コマに 1.6m 飛んだ）、低い決め
const H_NSP0 = mk(SP0, { lh: [0.26, 0.98, 0.32], le: [0.7, -0.6, 0.1], hr: [0.6, 0.15, 0.05], kw: 0.05 });
const H_NSP1 = mk(SP1, { kw: 0.04, hr: [0.0, 0.0, -0.04], lh: [0.3, 0.9, -0.5] });
const H_NSP2 = mk(SP2, { kn: 0.3, kx: 0.2, kw: 0.08, hr: [1.0, 0.35, -0.12] });
def('k_spin', 0.63, false, [[0, H_NSP0, 'step'], [0.06, mk(H_NSP0, { hp: [-0.16, -0.46, -0.07], cr: [-1.62, 0.22, 0.28] }), 'lin'], [0.16, H_NSP1, 'snap'], [0.46, mk(H_NSP1, { rh: [0.03, 1.17, 0.98] }), 'lin'], [0.56, H_NSP2, 'snap'], [0.86, mk(H_NSP2, { hp: [0.19, -0.48, 0.16] }), 'lin'], [1, ZAN, 'settle']], { stiff: 1.3 });

// 跳び込み（跳び斬り・反撃）の空中：回る間は刀を右肩の上へ立てて体に寄せる（回転の半径を小さく＝刃先が速く飛ばない。フィギュアの回転で腕を畳むのと同じ）。
//   跳び斬り（オーリー）は頂点で左手が板の鼻を掴む（ノーズグラブ）＋腰をひねる（tweak）。反撃（キックフリップ）は足を板から離して畳み、左手は膝。どちらも両手が開いて上がらない
const H_TUCK = { rh: [-0.3, 1.5, -0.12], re: [-0.8, 0.3, -0.5], sw: [-0.22, 0.9, -0.38] };
const H_NO1 = mk(KO1, Object.assign({}, H_TUCK, { hr: [0.75, 0.2, 0.1], cr: [-0.9, -0.05, 0.2], lh: [0.5, 0.4, 0.14], le: [0.9, -0.2, 0.3], kw: 0.06 }));
def('k_ollie_a', 0.3, false, [[0, AIR0, 'step'], [0.3, H_NO1, 'snap'], [1, mk(H_NO1, { rh: [-0.31, 1.52, -0.14], lh: [0.52, 0.38, 0.14] }), 'lin']]);
const H_NF1 = mk(AIRF, Object.assign({}, H_TUCK, { lh: [0.3, 0.72, 0.3], le: [0.8, -0.4, 0.2], cr: [-0.9, -0.1, 0.2], kw: 0.06 }));
def('k_flip_a', 0.3, false, [[0, AIR0, 'step'], [0.25, H_NF1, 'snap'], [1, mk(H_NF1, { rh: [-0.31, 1.53, -0.14] }), 'lin']]);
// 振り下ろし：右肩の上の刀を、頭の上から相手の胸へ一つの弧で（当たりの 4 コマ前に始める。present.js の PRE）→ 振り抜き → 板が先に着き、体は 3 コマ遅れて沈む → 低い残心（膝は内）
const H_NA_HIT = mk(KA_HIT, { kw: 0.06 }), H_NA_THRU = mk(KA_THRU, { kw: 0.06, kn: 0.2 }), H_NA_LAND = mk(KA_LAND, { kw: 0.09, kn: 0.1, kx: 0.22, hr: [0.7, 0.55, -0.1] });
def('k_air_b', 0.48, false, [[0, mk(AIR1, H_TUCK), 'step'], [0.146, H_NA_HIT, 'in'], [0.2, H_NA_HIT, 'lin'], [0.27, H_NA_THRU, 'snap'], [0.31, mk(H_NA_THRU, { hp: [0.13, -0.36, 0.14], lf: [0, 0, 0, 0], rf: [0, 0, 0, 0], bd: [0, 0] }), 'lin'], [0.4, H_NA_LAND, 'snap'], [0.84, mk(H_NA_LAND, { hp: [0.1, -0.53, 0.0] }), 'lin'], [1, ZAN, 'settle']], { stiff: 1.3 });

// 見切りの宙返り（縦回転）：踏み切り（沈んで刀を後ろへ）→ 頂点で前の手（左）が板のかかと側の縁を掴む（メロン）、膝は胸、刀は後ろへ伸ばして輪郭の外へ（頂点の止め絵）
//   → 板が先に着き、体は遅れて沈む（膝は内）→ 待機。旧より足首の間隔を詰めた（0.52 → 0.44）
const H_NM0 = mk(KM0, { lf: [-0.04, 0, 0, 0.1], rf: [0.04, 0, 0, 0], kw: 0.05 });
const H_NM1 = mk(KM1, { lf: [-0.05, 0.3, 0.02, 0], rf: [0.05, 0.34, -0.02, 0], rh: [-0.66, 0.95, -0.36], sw: [-0.7, 0.15, -0.7], kw: 0.06 });
const H_NML = mk(KA_LAND, { rh: [-0.4, 0.7, 0.2], sw: [-0.6, 0.3, 0.5], lh: [0.4, 0.8, 0.2], kw: 0.09, kn: 0.1, hr: [0.7, 0.55, -0.1] });
def('k_backflip', 0.42, false, [[0, H_NM0, 'step'], [0.22, H_NM1, 'snap'], [0.72, mk(H_NM1, { hp: [0, -0.48, 0], rh: [-0.68, 0.97, -0.38] }), 'lin'], [0.86, H_NML, 'snap'], [1, ZAN, 'settle']]);

// パワースライド：肩が先・腰・板の順、体は進む向きと逆へ倒す、片手が路面をかすめる。沈みは尻を落とす形で、膝は開かない（旧は kn 0.7 で膝が足首より外）
const H_NPS = mk(PSR, { kn: 0.15, kx: 0.1, kw: 0.08, hr: [0.5, 0.1, -0.3] });
def('k_pslide_r', 0.38, false, [[0, H_NPS, 'step'], [0.2, mk(H_NPS, { hp: [0.26, -0.62, -0.05] }), 'snap'], [0.7, H_NPS, 'lin'], [1, ZAN, 'settle']]);
{ const L0 = flipX(H_NPS); L0.rh = [-0.62, 0.14, -0.1]; L0.re = [-0.9, 0.2, -0.2]; L0.sw = [-0.8, 0.3, 0.3]; L0.lh = [0.3, 0.95, 0.34]; L0.le = [0.6, -0.6, -0.2];
  def('k_pslide_l', 0.38, false, [[0, L0, 'step'], [0.2, mk(L0, { hp: [-0.26, -0.62, -0.05] }), 'snap'], [0.7, L0, 'lin'], [1, ZAN, 'settle']]); }
// 刃乗り（グラインド）：板の真上に低く、両腕は低く（旧は両手が肩の高さで開いた＝万歳の検査に掛かった）
const H_NGR = mk(GR, { rh: [-0.62, 0.78, -0.16], lh: [0.58, 0.8, 0.14], le: [0.8, -0.4, -0.2], kn: 0.2, kw: 0.07, kx: 0.12 });
def('k_grind', 0.54, false, [[0, J0X, 'step'], [0.15, H_NGR, 'snap'], [0.75, mk(H_NGR, { hp: [0, -0.46, 0] }), 'lin'], [1, ZAN, 'settle']]);

// 一閃（居合）：溜め（低い半身、刀は左腰に納めた形）→ 抜き（腰を開いて左手を後ろへ＝鞘引きの形）→ 当たり（水平、体の外）→ 残心（振り抜いたまま動かない。頭だけが返る）→ 血振り → 刀を下ろす
//   足したこと：片膝を落とす形の膝を内へ（旧は前膝が足首より外＝がに股の向き）、骨盤を前足の側へ傾ける。最後は待機の形（ZAN）へ
const H_NI0 = mk(KI0, { kw: 0.05, hr: [-0.7, 0.42, 0.06] }), H_NI1 = mk(KI1, { kw: 0.05 }), H_NI2 = mk(KI2, { kw: 0.08, kn: 0.0, hr: [0.6, 0.36, -0.1] }), H_NI3 = mk(KI3, { kw: 0.08, kn: 0.0, hr: [0.8, 0.36, -0.1] });
const H_NI3H = mk(H_NI3, { hp: [0.12, -0.54, 0.14], hd: [0.6, 0.08, 0] });
const H_NI4 = mk(ZAN, { rh: [-0.42, 0.78, 0.26], sw: [-0.66, -0.66, 0.3] });
const issenKeys2 = (dur) => { const f = (t) => t / dur; return [[0, H_NI0, 'step'], [f(0.26), mk(H_NI0, { hp: [-0.11, -0.53, -0.07] }), 'lin'], [f(0.31), H_NI1, 'in'], [f(0.36), H_NI2, 'snap'], [f(0.46), H_NI3, 'settle'], [f(dur - 0.5), H_NI3H, 'lin'], [f(dur - 0.25), mk(H_NI4, { rh: [-0.5, 0.7, 0.36], sw: [-0.7, -0.6, 0.4] }), 'snap'], [1, ZAN, 'settle']]; };
def('k_issen', 1.7, false, issenKeys2(1.7));
def('k_issen_fin', 2.9, false, issenKeys2(2.9));
export { H_NI0, H_NI1, H_NI2, H_NI3, H_NS1, H_NS2 };   // 居合の新しい形（iai.js、docs/118）が溜め・抜き・斬りの形を借りる（既存の動きは変えない）
def('win', 1.6, false, [[0, H_NI4, 'step'], [0.4, ZAN1, 'settle'], [1, ZAN, 'lin']]);
// 構え直し（戦いの始まり）・弾かれた（主人公）：最後は待機の形へ
def('ready', 0.7, false, [[0, mk(BASE), 'step'], [0.25, mk(GUARD, { rh: [-0.3, 1.25, -0.1], sw: [-0.3, 0.9, -0.2] }), 'snap'], [0.55, mk(ZAN, { hp: [0.02, -0.18, 0.0] }), 'snap'], [1, ZAN, 'settle']]);
// 弾かれた（こちらの斬りを相手が受けた。docs/78 §18.6）：弾きと対照の形。こちらの刃は当たった所から跳ね返され、右手は肩の高さで体の外へ持っていかれる。
//   刃は相手と逆の横へ水平に持っていかれ（切っ先は体の外、右後ろ。弾きの残心＝刀を肩に担いで立てる形と輪郭が逆）、上体は後ろへ反り、頭は弾かれて上を向き、腰は後ろ足へ逃げ、前足は浮きかける（体重 8:2 で後ろ）。
//   左手は逆の側へ出して釣り合いを取る（両腕が左右へ泳ぐ T の字。両手は肩より上へ上がらない＝万歳ではない）。
//   → 泳ぐ（前へつんのめり、刃は後ろ下へ垂れる）→ 待機。弾き（前足へ踏み込み、刃は斜め下で受けて頭の上を回す）とは、体重・刃の向き・頭の向きがすべて逆
const H_RC0 = mk(ZAN, { hp: [-0.16, -0.18, -0.16], hr: [0.45, -0.12, 0.22], cr: [0.55, -0.4, -0.12], hd: [0.3, -0.3, 0.12], rh: [-0.34, 1.4, -0.42], re: [-0.9, 0.1, -0.5], sw: [-0.62, 0.12, -0.78],
  lh: [0.34, 1.0, 0.26], le: [0.8, -0.7, 0.4], lf: [-0.02, 0.07, 0, 0.3], rf: [0.04, 0, 0, -0.1], kn: 0.1, kx: 0.06, kw: 0.05 });
const H_RC0B = mk(H_RC0, { hp: [-0.18, -0.2, -0.18], cr: [0.58, -0.45, -0.14], rh: [-0.36, 1.42, -0.46], sw: [-0.6, 0.08, -0.8] });
const H_RC1 = mk(ZAN, { hp: [-0.04, -0.27, -0.06], hr: [0.4, 0.2, -0.06], cr: [0.3, 0.3, 0.22], hd: [0.5, 0.15, -0.05], rh: [-0.42, 1.05, -0.22], re: [-0.8, -0.1, -0.5], sw: [-0.6, -0.1, -0.7],
  lh: [0.5, 0.98, 0.36], le: [0.8, -0.4, 0.3], kn: 0.14, kx: 0.1, kw: 0.06 });
def('recoil', 0.72, false, [[0, H_RC0, 'step'], [0.26, H_RC0B, 'lin'], [0.56, H_RC1, 'io'], [1, ZAN, 'settle']]);

// ═════════ スケートの技の物理と出し分け（docs/81 §2〜§4、docs/78 §23）═════════
// オーナー（2026-12-04）：「モーションの多彩さ、スケートボードの技のリアリティ」。主人公はレギュラー（左足＝板の鼻＝+x、つま先側＝+z）。
// 板の回転の向き（docs/81 §2 の出典から）：
//   spin（鉛直の軸）：負＝バックサイド（上から見て時計回り＝尾がかかと側＝背の側へ回る。ポップショービットの既定）、正＝フロントサイド。
//   flip（板の長い軸）：負＝キックフリップ（前足のつま先がかかと側の縁を弾き、つま先側の縁が先に上がる）、正＝ヒールフリップ（かかとがつま先側の縁を前・外へ蹴り、かかと側の縁が先に上がる。
//     Wikipedia「Flip trick」：レギュラーのヒールフリップは後ろから見て時計回り）。ヴァリアル＝BS180＋キック、360 フリップ＝BS360＋キック、ヴァリアルヒール＝FS180＋ヒール。
// 板と足の関係：オーリー・グラブ・着地は板が足に吸い付く（Rig の吸い付き）。ショービット・フリップは「足が板から離れる → 板だけが回る → 回り切った板を足が捕まえる」。
//   捕まえの時に板を足へ跳ね上げない：板の宙の高さ（l0→l1）は捕まえる足の高さへ向けて動かし、足は捕まえの前に板の高さまで降りる。
const _cl = (u) => (u < 0 ? 0 : u > 1 ? 1 : u), _sm = (u) => { u = _cl(u); return u * u * (3 - 2 * u); }, _rp = (k, a, b) => _sm((k - a) / (b - a));
//  o：t0〜t1＝回る区間（型の時刻 0〜1）、r0〜r1＝足が板を離す、c0〜c1＝捕まえ、spin・flip（rad）、l0・l1・lp＝宙の板の持ち上げ（離した時・捕まえる時・途中の膨らみ。身長比）。
//  回り方：初め速く（弾き・すくいの瞬間が最も速い）、捕まえに向けて落ちる＝sin の 1/4（捕まえで速さ 0。足で止めた形）
export const boardTrack = (o) => (o.spin || o.flip) ? (k) => { const u = _cl((k - o.t0) / (o.t1 - o.t0)), e = Math.sin(Math.PI / 2 * u), free = o.spin || o.flip;
  const g = free ? Math.min(1, 1 - _rp(k, o.r0, o.r1) + _rp(k, o.c0, o.c1)) : 1, v = _cl((k - o.r0) / Math.max(1e-3, o.c1 - o.r0));
  return { spin: (o.spin || 0) * e, flip: (o.flip || 0) * e, lift: (o.l0 || 0) + ((o.l1 || 0) - (o.l0 || 0)) * _sm(v) + (o.lp || 0) * Math.sin(Math.PI * v), pitch: 0, g }; } : () => GLUED;
const GLUED = { spin: 0, flip: 0, lift: 0, pitch: 0, g: 1 };   // 吸い付いたまま（板は体と一緒。present.js の板の回転は使わない）
const feetK = (p, lf, rf, o) => mk(p, Object.assign({ lf, rf }, o || {}));
// 呼ぶ側が技を選ばない時の出し分け（状況＝続けて何回目か。4 秒あけば最初から）。呼ぶ側（present.js）が状況（来た技の向き・一拍か）を op.trick で渡せば、それを使う（docs/78 §23.6 の要望）
export function pickTrick(name, want, mem, now) { const vs = A[name].vars; if (want && vs.includes(want)) return want;
  const m = mem[name] || (mem[name] = { n: 0, t: -9 }); if (now - m.t > 4) m.n = 0; const v = vs[m.n % vs.length]; m.n++; m.t = now; return v; }

// ── 弾き（k_parry。present.js の PR.trick：跳び 0.16・ゲーム時間 0.32 秒＝型の 0〜0.57）：板は足の下で回り、0.5 で捕まえる ──
//   刀の流れ（受け → 頭上を回して肩に担ぐ）は §18 のまま。足だけを技ごとに：a＝すくい／弾きの瞬間、b＝膝を抱えた宙、c＝捕まえの直前（板の高さまで降りる）
function parryVar(name, F, o) {
  const jy = o.jy || 0, tr = boardTrack(Object.assign({ t0: 0.05, t1: 0.39, r0: 0.02, r1: 0.09, c0: 0.42, c1: 0.5 }, o));
  def(name, 0.56, false, [[0, H_NP1, 'step'], [0.1, feetK(H_NP2, F.a[0], F.a[1], { jy: jy * 0.6, hr: [H_NP2.hr[0] + (o.tw || 0), H_NP2.hr[1], H_NP2.hr[2]] }), 'snap'],
    [0.26, feetK(H_NP3, F.b[0], F.b[1], { jy }), 'settle'], [0.42, feetK(H_NP3, F.c[0], F.c[1], { jy: jy * 0.5 }), 'io'],
    [0.52, H_NP3, 'snap'], [0.78, H_NP3H, 'lin'], [1, ZAN, 'settle']], { board: tr, boardEnd: 0.62 });
}
const LF0 = [-0.02, 0, 0, 0.22], RF0 = [0.035, 0, 0, -0.08];
const up = (f, y, dx = 0, dz = 0) => [f[0] + dx, y, f[2] + dz, f[3]];
// ポップショービット（BS 180）：後ろ足で尾を叩きながら背の側（−z）へすくう。前足は板の上に浮かせて待つだけ（Red Bull「how to pop shove-it」）
parryVar('k_parry_shuv', { a: [up(LF0, 0.09), up(RF0, 0.1, -0.02, -0.08)], b: [up(LF0, 0.12), up(RF0, 0.13, 0, -0.02)], c: [up(LF0, 0.05), up(RF0, 0.05)] }, { spin: -Math.PI, l0: 0.03, l1: 0.04, lp: 0.02, tw: -0.08 });
// フロントサイド・ポップショービット（FS 180）：尾を真下に叩き、後ろ足を前（つま先側＝+z）へ押し出す
parryVar('k_parry_fsshuv', { a: [up(LF0, 0.09), up(RF0, 0.1, 0.02, 0.08)], b: [up(LF0, 0.12), up(RF0, 0.13, 0, 0.02)], c: [up(LF0, 0.05), up(RF0, 0.05)] }, { spin: Math.PI, l0: 0.03, l1: 0.04, lp: 0.02, tw: 0.08 });
// ヒールフリップ：前足のかかとでつま先側の縁を前・外へ蹴り出す（足は +x・+z へ伸びて戻る）。板は長い軸で一回り（正）。足は板の回る幅（半径 0.14）より上へ
parryVar('k_parry_heel', { a: [up(LF0, 0.2, 0.1, 0.1), up(RF0, 0.18)], b: [up(LF0, 0.3, 0.02, 0.02), up(RF0, 0.3)], c: [up(LF0, 0.16), up(RF0, 0.16)] }, { flip: 2 * Math.PI, l0: 0.04, l1: 0.13, lp: 0.03, jy: 0.04 });
// 360 ショービット（BS 360、すくいを大きく）：跳びを少し高く
parryVar('k_parry_360', { a: [up(LF0, 0.1), up(RF0, 0.12, -0.03, -0.1)], b: [up(LF0, 0.15), up(RF0, 0.16, 0, -0.03)], c: [up(LF0, 0.06), up(RF0, 0.06)] }, { spin: -2 * Math.PI, l0: 0.03, l1: 0.05, lp: 0.03, jy: 0.06, tw: -0.12 });
A.k_parry.vars = ['k_parry_shuv', 'k_parry_fsshuv', 'k_parry_heel', 'k_parry_360'];   // 続けて弾くほど大きな技へ

// ── 一拍（k_tail。PR.trick：跳び 0.26・0.42 秒＝型の 0〜0.68）：尾を叩いて鼻が上がる（後ろの車輪のまわり）→ フリップ系の技 → 0.6 で捕まえ ──
function tailVar(name, F, o) {
  const jy = o.jy || 0, tr = boardTrack(Object.assign({ t0: 0.07, t1: 0.46, r0: 0.04, r1: 0.11, c0: 0.5, c1: 0.6 }, o));
  def(name, 0.62, false, [[0, H_NT1, 'step'], [0.12, feetK(H_NP2, F.a[0], F.a[1], { bd: [0, 0], jy: jy * 0.6 }), 'snap'],
    [0.3, feetK(H_NP3, F.b[0], F.b[1], { jy }), 'settle'], [0.5, feetK(H_NP3, F.c[0], F.c[1], { jy: jy * 0.5 }), 'io'],
    [0.6, H_NP3, 'snap'], [0.8, H_NP3H, 'lin'], [1, ZAN, 'settle']], { board: tr, boardEnd: 0.68 });
}
const KICK = { a: [up(LF0, 0.22, 0.1, -0.1), up(RF0, 0.2, 0, -0.06)], b: [up(LF0, 0.32, 0.02, -0.02), up(RF0, 0.32)], c: [up(LF0, 0.17), up(RF0, 0.17)] };   // 前足はかかと側（−z）・前へ弾いて抜ける
const HEEL = { a: [up(LF0, 0.22, 0.1, 0.1), up(RF0, 0.2, 0, 0.06)], b: [up(LF0, 0.32, 0.02, 0.02), up(RF0, 0.32)], c: [up(LF0, 0.17), up(RF0, 0.17)] };
tailVar('k_tail_varial', KICK, { spin: -Math.PI, flip: -2 * Math.PI, l0: 0.05, l1: 0.14, lp: 0.03 });          // ヴァリアルフリップ
tailVar('k_tail_tre', KICK, { spin: -2 * Math.PI, flip: -2 * Math.PI, l0: 0.05, l1: 0.14, lp: 0.04, jy: 0.04 }); // 360 フリップ
tailVar('k_tail_vheel', HEEL, { spin: Math.PI, flip: 2 * Math.PI, l0: 0.05, l1: 0.14, lp: 0.03 });             // ヴァリアルヒール
A.k_tail.vars = ['k_tail_varial', 'k_tail_tre', 'k_tail_vheel'];

// ── 反撃（k_flip_a。長さは当たり−0.07 秒へ伸縮。present.js は体ごと一回転させる）：沈む → 尾を叩き前足を擦り上げる（鼻が上がる＝足の高さの差から）
//    → 足が離れて板が長い軸で回る（膝は胸へ、足は板の回る幅より上）→ 0.8〜0.95 で捕まえ（板は足の高さまで上がっている）→ k_air_b（振り下ろし・着地。板は足に吸い付いたまま）
//    旧は板が 2 回転、足は板から最大 0.46 上がり、板は体の高さに残った（離れて見えた）
const FA_POP = mk(AIR0, { lf: [0.06, 0.14, 0, 0], rf: [0, 0.03, 0, 0] });   // 前足が板の上を鼻へ擦り上がる（Wikipedia「Ollie」：前足の外側を鼻へ滑らせ、グリップの摩擦で板を引き上げる）
function flipVar(name, lfB, rfB, o) {
  const tuck = mk(H_NF1, { lf: lfB, rf: rfB }), catchP = mk(H_NF1, { lf: [0, 0.3, 0, 0], rf: [0, 0.36, 0, 0], rh: [-0.31, 1.53, -0.14] });
  def(name, 0.3, false, [[0, AIR0, 'step'], [0.14, FA_POP, 'snap'], [0.32, tuck, 'snap'], [0.7, mk(tuck, { rh: [-0.31, 1.52, -0.14] }), 'lin'], [0.9, catchP, 'io'], [1, catchP, 'lin']],
    { board: boardTrack(Object.assign({ t0: 0.2, t1: 0.82, r0: 0.16, r1: 0.26, c0: 0.82, c1: 0.96, l0: 0.06, l1: 0.3, lp: 0.04 }, o)), boardEnd: 1.8 });
}
flipVar('k_flip_kick', [0.02, 0.44, -0.07, 0], [0.02, 0.46, 0, 0], { flip: -2 * Math.PI });   // キックフリップ
flipVar('k_flip_heel', [0.02, 0.44, 0.07, 0], [0.02, 0.46, 0, 0], { flip: 2 * Math.PI });     // ヒールフリップ
flipVar('k_flip_double', [0.02, 0.48, -0.05, 0], [0.02, 0.5, 0, 0], { flip: -4 * Math.PI, lp: 0.02 });   // ダブルキックフリップ（足をさらに高く）
A.k_flip_a.vars = ['k_flip_kick', 'k_flip_heel', 'k_flip_double'];

// ── 跳び斬り（k_ollie_a）：板は足に吸い付いたまま、体と一緒に一回転（FS／BS 360 オーリー）。旧は板が体と逆へ横に一回転（体の回転と板の回転が打ち消し合う形）
//    頂点の掴み（前の手。後ろの手は刀を持つので、インディ・ステイルフィッシュは使えない）：ノーズグラブ／ミュート（つま先側の縁、両足の間）
//    板の高さは足の高さ（AIR1 の足 0.30／0.38 → 板の面は身長比 0.45 前後）。手はそこへ
const glued = boardTrack({});
const KO_MUTE = mk(H_NO1, { lh: [0.04, 0.46, 0.15], le: [0.9, -0.3, 0.4], hr: [0.6, 0.2, 0.1], cr: [-0.8, 0.1, 0.2] });
def('k_ollie_nose', 0.3, false, [[0, AIR0, 'step'], [0.14, FA_POP, 'snap'], [0.3, mk(H_NO1, { lh: [0.42, 0.5, 0.12] }), 'snap'], [1, mk(H_NO1, { rh: [-0.31, 1.52, -0.14], lh: [0.44, 0.5, 0.12] }), 'lin']], { board: glued, boardEnd: 1.8 });
def('k_ollie_mute', 0.3, false, [[0, AIR0, 'step'], [0.14, FA_POP, 'snap'], [0.3, KO_MUTE, 'snap'], [1, mk(KO_MUTE, { rh: [-0.31, 1.52, -0.14] }), 'lin']], { board: glued, boardEnd: 1.8 });
A.k_ollie_a.vars = ['k_ollie_nose', 'k_ollie_mute'];

// ── 見切りの宙返り（k_backflip）：板は足に吸い付く（足 0.30／0.34 → 板の面は 0.45 前後）。掴む手は板の高さへ（旧は手が路面の高さ 0.12 で、板は足から 0.31 下に残った）
function bfVar(name, lh) { const G = mk(H_NM1, { lh, le: [0.8, 0.1, -0.5] });
  def(name, 0.42, false, [[0, H_NM0, 'step'], [0.22, G, 'snap'], [0.72, mk(G, { hp: [0, -0.48, 0], rh: [-0.68, 0.97, -0.38] }), 'lin'], [0.86, H_NML, 'snap'], [1, ZAN, 'settle']], { board: glued, boardEnd: 1.2 }); }
bfVar('k_backflip_melon', [0.06, 0.46, -0.15]);   // メロン：前の手でかかと側の縁（両足の間）
bfVar('k_backflip_nose', [0.42, 0.48, 0.0]);      // ノーズグラブ
A.k_backflip.vars = ['k_backflip_melon', 'k_backflip_nose'];

// ── 滑走（ride）：7.8 秒で一巡。呼吸 2.6 秒 → カービング（つま先側・かかと側へ体重を移し、板が少し傾く）2.6 秒 → プッシュ 1 回 2.6 秒 ──
//   プッシュ（レギュラー）：前足に乗って足先を鼻へ向け、後ろ足を板のつま先側の路面へ下ろして後ろへ蹴り、尾へ戻す。目は相手のまま（頭の向きは present.js が相手へ）。
//   動作の後は ride の始め（呼吸）から入るので、プッシュは待機が 5 秒以上続いた時だけ出る
const CV_T = mk(ZAN, { hp: [0.05, -0.17, 0.035], bd: [0, 0.035], cr: [0.44, 0.22, 0.05], kn: 0.08 }), CV_H = mk(ZAN, { hp: [0.03, -0.15, -0.03], bd: [0, -0.035], cr: [0.38, 0.24, -0.04], kn: 0.04 });
const PU0 = mk(ZAN, { hp: [0.16, -0.17, 0.02], hr: [0.62, 0.1, -0.08], cr: [0.62, 0.2, 0.02], lf: [-0.02, 0, 0, 0.9], rf: [0.06, 0.05, 0.02, 0.4], kn: 0.06 });   // 前足に乗り、足先を鼻へ
const PU1 = mk(PU0, { hp: [0.18, -0.26, 0.04], rf: [0.28, -0.11, 0.2, 0.9], kn: 0.1 });    // 後ろ足を路面へ（前足の横・つま先側）
const PU2 = mk(PU1, { hp: [0.2, -0.24, 0.05], rf: [-0.3, -0.11, 0.2, 0.9], cr: [0.66, 0.24, 0.0] });   // 後ろへ蹴る（足は路面に付いたまま、板が前へ出る）
const PU3 = mk(PU0, { rf: [-0.18, 0.07, 0.12, 0.5] });                                      // 足を上げて
def('ride', 7.8, true, [[0, ZAN], [0.1, ZAN1, 'io'], [0.21, ZAN2, 'io'], [0.333, ZAN, 'io'], [0.42, CV_T, 'io'], [0.56, CV_H, 'io'], [0.666, ZAN, 'io'],
  [0.73, PU0, 'io'], [0.79, PU1, 'io'], [0.86, PU2, 'io'], [0.9, PU3, 'io'], [0.95, ZAN1, 'io'], [1, ZAN, 'io']]);
