// 主人公の全身の動き。元の姿勢（動作の束 / 古い技の定義）→ 慣性のつなぎ → 重みと傾き → 足を地面へ → 手を剣へ、の順に重ねる
//  await loadMotion(); motion(P, { ground, water, lock, exh }) を一度呼ぶと P.anim を差し替える。P.body の骨・剣・刃先の口は今までと同じ
import { THREE } from '../engine.js';
import { K, evalClip, pose, ZERO } from '../char.js';
import { loadBank, clipOf, sample, newPose, mixBegin, mixAdd, mixEnd, distAt, timeAt, yawAt, N } from './bank.js';
import { stopDist, PIV } from './move.js';
import { climber } from './climb.js';
export const loadMotion = () => loadBank('player');
const V3 = THREE.Vector3, Q = THREE.Quaternion, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), q = () => new Q(), I = Object.fromEntries(K.map((k, i) => [k, i])), PI = Math.PI, Y = v(0, 1, 0), X = v(1, 0, 0), Z = v(0, 0, 1);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), dmp = (hl, dt) => 1 - 2 ** (-dt / hl);
const NM = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'thighL', 'shinL', 'footL', 'toeL', 'clavR', 'armR', 'foreR', 'handR', 'thighR', 'shinR', 'footR', 'toeR'], B = Object.fromEntries(NM.map((n, i) => [n, i])), PAR = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 0, 9, 10, 11, 2, 13, 14, 15, 0, 17, 18, 19];
const TWIST = [0, .22, .40, .22, .16]; // 腰をひねった分を、背・胸・首・頭で戻す割合
// 剣の持ち方。胸から見た手の位置 h、刃の向き（正面から右回りの角 az、上向き el）。歩きは低く構え、走りは後ろへ引きずる
const CARRY = { walk: { h: [-.27, -.46, .10], az: .10, el: -.62 }, jog: { h: [-.33, -.44, .02], az: .95, el: -.40 }, run: { h: [-.38, -.48, .06], az: 2.66, el: -.40 }, rest: { h: [-.26, -.475, .10], az: .16, el: -.78 } };
const LIE = new Set(['roll', 'rollR', 'down', 'dieF', 'dieB', 'dieS', 'wake']), FLY = { roll: .43, rollR: .43, down: .80 }; // 体が床に着く動き／この秒までは足を床に留めない動き
const CYCF = ['walk', 'brisk', 'jog', 'run'];
export function motion(f, o = {}) {
  const b = f.body, J = b.J, off = NM.map((n, i) => i ? J[n].clone().sub(J[NM[PAR[i]]]) : v()), ground = o.ground ?? ((x, z) => 0), dep = o.water ?? (() => -9), L1 = b.rest.L.tl, L2 = b.rest.L.sl, LEG = L1 + L2, TY = J.toeL.y, AY = J.footL.y;
  const S = f.mo = { mode: 'idle', ph: 0, u: 0, mir: false, shot: null, src: newPose(), out: newPose(), pre: newPose(), ow: new Float64Array(63), ov: new Float64Array(63), oh: v(), ohv: v(), hl: .07, ey: 0, face: f.face, pos: f.pos.clone(), vw: v(), va: v(), acc: v(), first: true, gd: 1, gT: 9, lean: v(), leanV: v(), imp: 0, impV: 0, bz: 0, bzv: 0, be: 0, bev: 0, drop: 0, load: 0 };
  const T = [newPose(), newPose(), newPose()], WQ = NM.map(q), WP = NM.map(() => v()), LQ = NM.map(q), tq = q(), tq2 = q(), tv = v(), tv2 = v(), ZP = v(), buf = new Float32Array(K.length);
  const F = ['L', 'R'].map((s, k) => ({ s, k, g: k ? -1 : 1, th: B['thigh' + s], sh: B['shin' + s], ft: B['foot' + s], to: B['toe' + s], on: false, px: 0, pz: 0, pw: 0, ex: 0, ez: 0, ew: 0, gy: 0, st: null, T: v(), A: v(), q: q(), lx: 0, lz: 0 }));
  // 足音は、時計でなく足が実際に着いた時に鳴らす
  const stepSnd = f.onStep; f.onStep = null; const land = (m, sp, act) => { if (S.now - (m.sT ?? -1) < .13 || !stepSnd) return; m.sT = S.now; stepSnd.call(f, act ? 2.2 : sp); };
  // ---- 元の姿勢 ----
  const readBody = out => { NM.forEach((n, i) => b.b[n].quaternion.toArray(out.q, i * 4)); b.b.hips.position.toArray(out.h); out.c[0] = out.c[1] = 1; return out; };
  const fromK = (p, out, lift) => { apply0(p, ZP, 0, null); apply0(p, ZP, 0, null); /* char.js は一つ前の肩と腰を使うので、二度解いて今の値にする */ readBody(out); if (lift) for (const m of F) out.c[m.k] = +(p[m.k ? I.ry : I.ly] < .015); return out; }, apply0 = b.apply.bind(b);
  const stand = new Map(), standP = (key, p) => { let s = stand.get(key); if (!s || s.ref !== p) { s = { ref: p, p: fromK(p, newPose()) }; stand.set(key, s); } return s.p; };
  const REST = pose(ZERO, { yaw: -.20, tw: .10, ln: .035, hy: -.022, R: [-.26, -.47, .12], B: [.10, -.70, .70], L: [.27, -.475, .05], fL: [.12, 0, .11, 0], fR: [-.15, 0, -.13, 0] });
  // 速さに応じた四つの歩きの重み
  const wts = v => { const w = [0, 0, 0, 0], a = [1.3, 2.2, 4.0, 5.9]; /* 小走り（4.2m/s）は小走りの動作だけ、走り（6.1m/s）は走りの動作だけで見せる */ if (v <= a[0]) w[0] = 1; else if (v >= a[3]) w[3] = 1; else for (let i = 0; i < 3; i++) if (v >= a[i] && v <= a[i + 1]) { let u = (v - a[i]) / (a[i + 1] - a[i]); if (i === 1) u = ss(.15, .85, u); w[i] = 1 - u; w[i + 1] = u; } return w; };
  const cyc = { f: 1, v: 1, dir: 0, tw: 0, lat: 0 }; // 今の混ぜた周期：回数/秒、元の速さ、向き、腰のひねり
  function cycle(sp, th, ph, out) { // th：体の正面から見た進む向き（左が正）
    const a = Math.abs(th), slow = 1 - ss(1.0, 1.9, sp); let wF, wS, wB; // 正面・横・後ろ
    const lim = lerp(1.25, .55, slow); wF = 1 - ss(lim, lim + .55, a); wB = ss(1.95, 2.45, a); wS = 1 - wF - wB; if (slow < 1) { const k = wS * (1 - slow); wS -= k; if (a < 1.95) wF += k; else wB += k; }
    const w4 = wts(sp); let fr = 0, vn = 0; mixBegin(out); const put = (n, w) => { if (w < .002) return; const c = clipOf(n); sample(c, ph, T[0]); mixAdd(out, T[0], w); fr += w / c.T; vn += w * c.v; }; CYCF.forEach((n, i) => put(n, w4[i] * wF)); put(th > 0 ? 'sideL' : 'sideR', wS); { const j = ss(1.1, 1.9, sp); put('backW', wB * (1 - j)); put('backJ', wB * j); } mixEnd(out);
    cyc.f = fr; cyc.v = vn; cyc.dir = wF * 0 + wS * Math.sign(th) * PI / 2 + wB * PI * Math.sign(th || 1); if (wB > 0 && wS > 0) cyc.dir = Math.sign(th) * (wS * PI / 2 + wB * PI) / (wS + wB); const d = wrap(th - cyc.dir); cyc.tw = clamp(d, -1.05, 1.05) * (wB > .5 ? .8 : .9); return out;
  }
  // ---- つなぎ（慣性）：前の姿勢との差を、速さごと引き継いで消す ----
  const log = (a, out, k) => { const s = a.w < 0 ? -1 : 1, l = Math.hypot(a.x, a.y, a.z), t = l < 1e-7 ? 2 : 2 * Math.atan2(l, a.w * s) / l; out[k] = a.x * s * t; out[k + 1] = a.y * s * t; out[k + 2] = a.z * s * t; }, exp = (x, y, z, o) => { const l = Math.hypot(x, y, z); if (l < 1e-7) return o.set(0, 0, 0, 1); const s = Math.sin(l / 2) / l; return o.set(x * s, y * s, z * s, Math.cos(l / 2)); };
  const BOUNCE = { 2: -.15, 13: -.4, 14: -.6, 15: -.8, 16: -1 }; // 壁で跳ね返る時は、手首ほど強く逆へ返す
  const last = newPose(), last2 = newPose(); let have = 0, ldt = 1 / 60; const oldv = new Float64Array(63);
  function join(hl) { S.hl = hl; S.req = true; }
  const ARMB = [5, 6, 7, 8, 13, 14, 15, 16], disp = new Float64Array(N * 4), disp2 = new Float64Array(N * 4), dispH = v(), dispH2 = v(); // 技へ入る時は、持ち方まで重ね終えた「見えている腕」からつなぐ
  function inert(src, dt) {
    if (S.req && have > 1 && S.fromDisp) { for (const i of ARMB) for (let k = i * 4; k < i * 4 + 4; k++) { last.q[k] = disp[k]; last2.q[k] = disp2[k]; } } S.fromDisp = false;
    if (S.req && have) { S.req = false; const ps = S.prevSrc; for (let i = 0; i < N; i++) { tq.fromArray(last.q, i * 4); tq2.fromArray(src.q, i * 4).invert(); log(tq.multiply(tq2), S.ow, i * 3); if (have > 1) { tq.fromArray(last.q, i * 4); tq2.fromArray(last2.q, i * 4).invert(); log(tq.multiply(tq2), oldv, i * 3); for (let k = i * 3; k < i * 3 + 3; k++) S.ov[k] = clamp(oldv[k] / ldt, -9, 9) * (S.bounce ? BOUNCE[i] ?? .1 : .6); } } S.bounce = 0; S.oh.fromArray(last.h).sub(tv.fromArray(src.h)); if (have > 1) S.ohv.fromArray(last.h).sub(tv.fromArray(last2.h)).multiplyScalar(.6 / ldt).clampLength(0, 1.6); }
    const y = 2 * Math.LN2 / S.hl, e = Math.exp(-y * dt), g = (x, vv) => { const j = vv + y * x; return [e * (x + j * dt), e * (vv - j * y * dt)]; }; for (let k = 0; k < 63; k++) { const r = g(S.ow[k], S.ov[k]); S.ow[k] = r[0]; S.ov[k] = r[1]; } for (const k of 'xyz') { const r = g(S.oh[k], S.ohv[k]); S.oh[k] = r[0]; S.ohv[k] = r[1]; }
    const out = S.out; for (let i = 0; i < N; i++) { tq2.fromArray(src.q, i * 4); exp(S.ow[i * 3], S.ow[i * 3 + 1], S.ow[i * 3 + 2], tq).multiply(tq2).normalize().toArray(out.q, i * 4); } out.h[0] = src.h[0] + S.oh.x; out.h[1] = src.h[1] + S.oh.y; out.h[2] = src.h[2] + S.oh.z; out.c[0] = src.c[0]; out.c[1] = src.c[1]; last2.q.set(last.q); last2.h.set(last.h); last.q.set(out.q); last.h.set(out.h); ldt = dt; have++; return out;
  }
  // いま見えている全身から、次の動きへつなぐ（登り・落ち・着地の境目）
  const fromShown = hl => { if (have < 2) { have = 0; return; } last.q.set(disp); last2.q.set(disp2); last.h.set(dispH.toArray()); last2.h.set(dispH2.toArray()); join(hl); };
  const fk = (from = 1) => { for (let i = from; i < N; i++) { const p = PAR[i]; WQ[i].multiplyQuaternions(WQ[p], LQ[i]); WP[i].copy(off[i]).applyQuaternion(WQ[p]).add(WP[p]); } };
  const mats = (d, h, out) => { tv.copy(d).normalize(); tv2.copy(h).addScaledVector(tv, -h.dot(tv)).normalize(); const c = v().crossVectors(tv2, tv); return out.setFromRotationMatrix(M4.makeBasis(tv, c, tv2)); }, M4 = new THREE.Matrix4();
  const swing = (a, bb, o) => o.setFromUnitVectors(tv.copy(a).normalize(), tv2.copy(bb).normalize());
  // 二関節を目標へ。曲がる向きは元の動きの面のまま
  function limb(a, m, e, L1, L2, target, pole, mx = .9985) {
    const A = WP[a], d = v().subVectors(target, A), L = clamp(d.length(), .22, (L1 + L2) * mx); d.normalize(); const e0 = v().subVectors(WP[e], A).normalize(), p0 = v().subVectors(WP[m], A); p0.addScaledVector(e0, -p0.dot(e0)); const w = clamp(p0.length() / .05, 0, 1), pl = pole.clone().addScaledVector(e0, -pole.dot(e0)).normalize(); p0.normalize().multiplyScalar(w).addScaledVector(pl, (1 - w) + .15); tq.setFromUnitVectors(e0, d); p0.applyQuaternion(tq).addScaledVector(d, -p0.dot(d)).normalize();
    const ca = clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1), kn = v().copy(A).addScaledVector(d, ca * L1).addScaledVector(p0, Math.sqrt(1 - ca * ca) * L1), en = v().copy(A).addScaledVector(d, L);
    swing(tv.subVectors(WP[m], A).clone(), tv2.subVectors(kn, A).clone(), tq); WQ[a].premultiply(tq); const o1 = v().subVectors(WP[e], WP[m]); swing(o1, tv2.subVectors(en, kn).clone(), tq); WQ[m].premultiply(tq); WP[m].copy(kn); WP[e].copy(en);
  }
  // ---- 足：接地の間は世界の1点に止める ----
  const RY = { c: 1, s: 0 }, toW = (x, z, o) => { o.x = f.pos.x + x * RY.c + z * RY.s; o.z = f.pos.z - x * RY.s + z * RY.c; return o; }, toM = (x, z, o) => { x -= f.pos.x; z -= f.pos.z; o.x = x * RY.c - z * RY.s; o.z = x * RY.s + z * RY.c; return o; }, w2 = v();
  const gy = (x, z) => clamp(ground(x, z, f.pos.y + .5) - f.pos.y, -.85, .85), yawOf = qq => { tv.set(0, 0, 1).applyQuaternion(qq); return Math.atan2(tv.x, tv.z); };
  const yawF = qq => { tv.set(1, 0, 0).applyQuaternion(qq); return Math.atan2(-tv.z, tv.x); }; // 足の向きは横の軸で測る（踵を尻まで蹴り上げても、向きが裏返らない）
  function feet(dt, warp, plantK, moving) {
    const fy = RY.a; for (const m of F) { // 目標：くるぶしの向きと、つま先の付け根の位置
      m.q.copy(WQ[m.ft]); m.T.copy(WP[m.to]); if (S.mk !== 1) { const s0 = (m.k ? -.08 : .30); m.T.z = s0 + (m.T.z - s0) * S.mk; } if (warp) { const dx = Math.sin(cyc.dir), dz = Math.cos(cyc.dir), s = (m.T.x - WP[0].x * 0) * dx + m.T.z * dz, k = s * warp.k; m.T.x += -dx * s + warp.x * k; m.T.z += -dz * s + warp.z * k; m.T.y += Math.max(0, m.T.y - TY) * warp.up; } }
    for (const m of F) {
      const e = F[1 - m.k], w = toW(m.T.x, m.T.z, w2), wx = w.x, wz = w.z, yw = yawF(m.q) + fy, on = plantK(m) > .5 && (S.out.c[m.k] > .5 || m.T.y - TY < .012); let hx, hz, hw, up = m.T.y - TY; if (!on && f.c && f.t < .12 && FLY[pick?.[0]]) up = Math.max(up, .05 * ss(-.012, .03, f.t));
      if (m.on) { const er = Math.hypot(m.px - wx, m.pz - wz), ew = Math.abs(wrap(m.pw - yw)), lim = moving ? .34 : .085, far = er > (moving ? .55 : .42);
        if (!on) { m.on = false; m.ex = m.px - wx; m.ez = m.pz - wz; m.ew = wrap(m.pw - yw); } else if ((er > lim || ew > (moving ? 1.0 : .42)) && (!e.st && (e.on || far)) && !(moving && !far)) { m.on = false; m.st = { t: 0, T: clamp(.17 + er * .16, .17, .27), x: m.px, z: m.pz, w: m.pw, h: .05 + Math.min(.07, er * .16) }; }
        hx = m.px; hz = m.pz; hw = m.pw; }
      if (m.st) { const s = m.st; s.t += dt; const u = clamp(s.t / s.T, 0, 1), k = ss(.08, .86, u); hx = lerp(s.x, wx, k); hz = lerp(s.z, wz, k); hw = s.w + wrap(yw - s.w) * k; up = Math.sin(u * PI) * s.h; m.pit = Math.sin(u * PI * 2) * .28; if (u >= 1) { m.st = null; m.pit = 0; m.on = on; m.px = hx; m.pz = hz; m.pw = hw; m.ex = m.ez = m.ew = 0; } else if (!on && s.t > .05 && moving) { m.st = null; m.pit = 0; m.ex = hx - wx; m.ez = hz - wz; m.ew = wrap(hw - yw); } }
      else if (!m.on) { m.pit = 0; { const k = 2 ** (-dt / .045); m.ex *= k; m.ez *= k; m.ew *= k; } hx = wx + m.ex; hz = wz + m.ez; hw = yw + m.ew; if (on) { m.on = true; m.px = hx; m.pz = hz; m.pw = hw; m.land = 1; } }
      const g = gy(hx, hz); let gg = g; if (!m.on && moving) { const l = Math.hypot(S.vw.x, S.vw.z) || 1, fw = ((hx - f.pos.x) * S.vw.x + (hz - f.pos.z) * S.vw.z) / l, a = ss(-.55, -.05, fw) * (1 - ss(0, .42, fw) * .85); /* 足が体の下へ来る頃から、着く先の高さへ上げる */ for (const e of [[S.vw.x * .20 * a, S.vw.z * .20 * a], [S.vw.x / l * .12, S.vw.z / l * .12], [S.vw.x * .10 * a, S.vw.z * .10 * a]]) gg = Math.max(gg, gy(hx + e[0], hz + e[1])); }
      { const wg = gg + f.pos.y; m.wy ??= wg; if (Math.abs(m.wy - wg) > .9) m.wy = wg; m.wy += (wg - m.wy) * dmp(gg + f.pos.y > m.wy ? .024 : m.on ? .012 : .04, dt); m.gy = m.wy - f.pos.y; } // 床の高さは世界の側でならす（坂で遅れて足が浮かない）
      m.wx = hx; m.wz = hz; toM(hx, hz, w2); m.T.x = w2.x; m.T.z = w2.z; m.T.y = TY + Math.max(up, 0) + m.gy + (up < 0 ? 0 : 0); const dw = wrap(hw - fy - yawF(m.q)); if (Math.abs(dw) > 1e-4) m.q.premultiply(tq.setFromAxisAngle(Y, dw)); if (m.pit) m.q.multiply(tq.setFromAxisAngle(X, m.pit));
      // 坂：踵とつま先の下の高さの差に足裏を合わせる
      const cx = Math.sin(hw), cz = Math.cos(hw), gh = gy(hx - cx * .19, hz - cz * .19), gt = gy(hx + cx * .06, hz + cz * .06), gm = gy(hx - cx * .065, hz - cz * .065), sl = Math.abs(gm - (gh + gt) / 2) > .035 ? 0 : clamp(Math.atan2(gt - gh, .25), -.55, .55); /* 段の角は坂とみなさない */  m.sl = lerp(m.sl ?? 0, sl, dmp(.03, dt)); if (Math.abs(m.sl) > .002) { tv.set(cz, 0, -cx); const ax = v(tv.x * RY.c - tv.z * RY.s, 0, tv.x * RY.s + tv.z * RY.c); m.q.premultiply(tq.setFromAxisAngle(ax, -m.sl * (m.on || m.st ? 1 : .6))); }
      m.A.copy(off[m.to]).applyQuaternion(m.q).multiplyScalar(-1).add(m.T); if (m.A.y < AY + m.gy - .012 && !m.pit) m.A.y = Math.max(m.A.y, AY + m.gy - .05);
    }
  }
  const hipJ = (m, o) => o.copy(off[m.th]).applyQuaternion(WQ[0]).add(WP[0]);
  function reach(dt) { // 届かない脚は、まず踵を上げ（なめらかに）、それでも足りなければ腰を落とす
    const R = LEG * .997; let need = 0; for (const m of F) {
      const hh = hipJ(m, v()), ax = v(1, 0, 0).applyQuaternion(m.q); ax.y = 0; ax.normalize(); const q0 = m.q.clone(), max = m.T.z > hh.z + .05 ? 0 : m.on && !m.st ? .85 : .25, put = a => { m.q.copy(q0).premultiply(tq.setFromAxisAngle(ax, a)); m.A.copy(off[m.to]).applyQuaternion(m.q).multiplyScalar(-1).add(m.T); return hh.distanceTo(m.A); };
      let a = 0, d = hh.distanceTo(m.A); for (let i = 0; i < 6 && d > R && a < max; i++) { a = Math.min(max, a + clamp((d - R) / .09, .02, .3)); d = put(a); } m.hr ??= 0; m.hr += (a - m.hr) * dmp(a > m.hr ? .018 : .035, dt); if (m.hr > .002) d = put(m.hr); else { m.q.copy(q0); d = put(0); }
      if (d > R && (m.on || m.st)) { const h = Math.hypot(hh.x - m.A.x, hh.z - m.A.z), y = h < R ? Math.sqrt(R * R - h * h) : .1; need = Math.max(need, Math.min(.3, hh.y - m.A.y - y)); } }
    S.drop = need > S.drop ? lerp(S.drop, need, dmp(.012, dt)) : Math.max(need, S.drop * 2 ** (-dt / .06)); if (S.drop > .0005) WP[0].y -= S.drop;
  }
  // ---- 剣と手 ----
  const RA = b.rest.R.d.clone().normalize(), RD = b.rest.R.d, basisH = (d, h, out) => { tv.copy(d).normalize(); const t3 = v().copy(h).addScaledVector(tv, -h.dot(tv)); if (t3.lengthSq() < 1e-5) t3.set(0, 0, 1).addScaledVector(tv, -tv.z); t3.normalize(); return out.setFromRotationMatrix(M4.makeBasis(tv.clone(), v().crossVectors(t3, tv), t3)); }, gripOff = v().copy(RD).multiplyScalar(.068).addScaledVector(b.rest.R.n, -.024);
  function handTo(sd, target, w) { const m = sd === 'R' ? 13 : 5, r = b.rest[sd]; const tt = v().copy(WP[m + 3]).lerp(target, w), pole = v(sd === 'R' ? -.75 : .75, -1, -.55).applyQuaternion(WQ[2]); limb(m + 1, m + 2, m + 3, r.al, r.bl, tt, pole, .985); }
  function blade(dir, w) { const lo = v().subVectors(WP[15], WP[14]).normalize(), a = lo.angleTo(dir), d = dir.clone(); const mx = 2.62, mn = .50; if (a > mx || a < mn) { const ax = v().crossVectors(lo, dir).normalize(); d.copy(lo).applyAxisAngle(ax, clamp(a, mn, mx)); } const hq = basisH(d, lo, q()).multiply(b.rest.R.h); if (w >= 1) WQ[16].copy(hq); else WQ[16].slerp(hq, w); }
  const carry = (st, sp) => { const k = [st.rest, 0, 0, 0]; };
  // ---- 一コマ ----
  function setMode(m) { S.mode = m; }
  function enterShot(n, t, mir, hl) { S.mode = 'shot'; S.shot = clipOf(n); S.u = t; S.mir = mir; join(hl); }
  // 今の足の形に近い始まりを探す（左右の反転も含む）
  function match(n, t0, t1) { const c = clipOf(n); let best = 1e9, r = [t0, false]; for (const mir of [false, true]) for (let t = t0; t <= t1; t += 1 / 60) { sample(c, t, T[1], mir); let s = 0; for (const i of [B.thighL, B.shinL, B.thighR, B.shinR]) { const o = i * 4; s += 1 - Math.abs(T[1].q[o] * S.out.q[o] + T[1].q[o + 1] * S.out.q[o + 1] + T[1].q[o + 2] * S.out.q[o + 2] + T[1].q[o + 3] * S.out.q[o + 3]); } if (T[1].c[0] > .5 !== S.out.c[0] > .5) s += .012; if (T[1].c[1] > .5 !== S.out.c[1] > .5) s += .012; if (s < best) { best = s; r = [t, mir]; } } return r; }
  function loco(dt, sp, th) {
    const ms = f.mst, k = ms?.k ?? (sp > .15 ? 'go' : 'idle'), want = f.sp ?? sp, lk = !!o.lock?.(); let out = S.src, warp = null, plant = 1, moving = true;
    if (S.mode === 'act') { const rl = /roll$/.test(S.curCn) && want > 1.5 && Math.abs(th) < 1.2; if (rl) { const mir = pick[0] === 'rollR'; enterShot('start', .44, mir, .085); S.d0 = distAt(S.shot, .44); S.dd0 = null; S.bz = 1.7; S.be = -.30; S.bzv = S.bev = 0; } /* 転がりの膝立ちから、そのまま低く蹴り出す */ else S.mode = want > .5 || sp > .6 ? 'move' : 'idle'; if (S.mode === 'move') S.ph = F[0].T.z > F[1].T.z ? .02 : .52; if (!rl) join(.09); }
    if (k === 'pivot' && S.shot?.name !== 'pivot') { enterShot('pivot', 1.0, ms.s < 0, .06); }
    if (S.mode === 'idle' && k === 'go' && want > .12) { if (want > .4 && Math.abs(th) < 1.2 && !(lk && Math.abs(th) > .6)) { enterShot('start', .16, F[1].T.z < F[0].T.z, .055); S.d0 = distAt(S.shot, .16); } else { S.mode = 'move'; S.ph = F[0].T.z < F[1].T.z ? .60 : .10; join(.10); } }
    if ((S.mode === 'move' || S.shot?.name === 'start') && (k === 'stop' || k === 'idle')) { const rem = stopDist(want), big = want > 4.6; if (want > 1.9 && Math.abs(th) < .9) { const n = big ? 'stopR' : 'stopJ', c = clipOf(n), end = distAt(c, big ? 1.0 : .95), t = timeAt(c, Math.max(0, end - rem)), r = match(n, Math.max(0, t - .12), t + .10); enterShot(n, r[0], r[1], .05); S.end = end; } else { S.mode = 'idle'; join(.11); } }
    if (S.mode === 'shot') { const c = S.shot, n = c.name;
      if (n === 'start') { const need = timeAt(c, S.d0 + (S.dd = (S.dd0 !== c ? 0 : S.dd) + sp * dt)); S.dd0 = c; S.u = clamp(Math.max(S.u + dt * .9, need), S.u, S.u + dt * 2.6); if (S.u >= 1.0) { S.mode = 'move'; S.dd0 = null; S.ph = S.mir ? 0 : .5; join(.07); } if (Math.abs(th) > 1.5) { S.mode = 'move'; S.dd0 = null; S.ph = S.u < .6 ? (S.mir ? .3 : .8) : S.mir ? .55 : .05; join(.08); } }
      else if (n === 'pivot') { const t = ms?.t ?? 1; if (k !== 'pivot') { S.mode = want > .4 ? 'move' : 'idle'; S.ph = S.mir ? .02 : .52; join(.08); } else { const br = ms.br ?? PIV.brake; S.u = t < br ? lerp(1.0, 1.60, t / br) : lerp(1.60, 2.44, clamp((t - br) / (PIV.len - PIV.brake), 0, 1)); } }
      else { if (k === 'go') { S.mode = 'move'; S.ph = F[0].T.z > F[1].T.z ? .05 : .55; join(.07); } else { const rem = stopDist(want); S.u = rem > .06 ? clamp(timeAt(c, S.end - rem), S.u + dt * .8, S.u + dt * 2.4) : S.u + dt; const fin = n === 'stopR' ? 1.62 : 1.12; if (S.u > fin) { S.mode = 'idle'; join(.13); } } }
    }
    if (S.mode === 'shot') { sample(S.shot, S.u, out, S.mir); cyc.dir = 0; cyc.tw = 0; if (S.shot.name === 'start') cyc.tw = clamp(th, -.9, .9) * .8; S.shotW = 1; }
    else if (S.mode === 'move') {
      const v = Math.max(sp, .25); cycle(v, th, S.ph, out); const r = v / cyc.v, fq = cyc.f * r ** (r > 1 ? .58 : .62); S.ph = (S.ph + fq * dt * (S.slow ?? 1)) % 1; warp = { k: v / fq / (cyc.v / cyc.f), up: S.wade * .9 }; const a = th - cyc.tw; warp.x = Math.sin(a); warp.z = Math.cos(a); warp.k *= 1; S.r = r; if (sp < .12 && k !== 'go') { S.mode = 'idle'; join(.12); }
    }
    if (S.mode === 'idle') { const g = standP('g', f.st), r = standP('r', REST); mixBegin(out); mixAdd(out, g, S.gd); mixAdd(out, r, 1 - S.gd); mixEnd(out); out.c[0] = out.c[1] = 1; cyc.tw = 0; moving = false; }
    return { warp, moving };
  }
  // 技の名から束の動きを選ぶ。受けは押された向き、死は最後の一撃、前転は体の返る側で変える
  let pick = null, dieN = 0; const choose = (c, cn) => {
    const rel = f.kb === undefined ? PI : wrap(f.kb - f.face), a = Math.abs(rel);
    if (cn === 'hurt') return a > 2.36 ? ['hurtF', false] : a < .785 ? ['hurtB', false] : [rel > 0 ? 'hurtR' : 'hurtL', false];
    if (cn === 'die') return a < .9 ? ['dieF', false] : (f.hurtPs ?? 0) >= 60 ? ['dieB', false] : [['dieS', 'dieF', 'dieB'][dieN++ % 3], false];
    if (cn === 'wall') return [S.prevCn === 'l2' ? 'wallL' : 'wall', false];
    if (/roll$/.test(cn)) return [S.ey < -.35 ? 'roll' : S.ey > .35 ? 'rollR' : (S.rollN = !S.rollN) ? 'roll' : 'rollR', false]; return [c.bank ?? cn, !!c.mir]; };
  const spring = (x, vv, to, w, z, dt) => { const a = w * w * (to - x) - 2 * z * w * vv; vv += a * dt; return [x + vv * dt, vv]; };
  const CB = S.cl = climber(f, S, { b, B, WP, WQ, LQ, off, fk, N, inert, fromShown, ground });
  function frame(dt, idle) {
    dt = clamp(dt, 1e-4, .05); S.now = (S.now ?? 0) + dt; // 位置と向き
    if (S.first || S.pos.distanceTo(f.pos) > 1.5) { S.pos.copy(f.pos); S.face = f.face; S.vw.set(0, 0, 0); S.ey = 0; for (const m of F) { m.on = false; m.st = null; m.ex = m.ez = m.ew = 0; m.gy = 0; m.wy = undefined; } have = 0; S.first = false; }
    const vx = (f.pos.x - S.pos.x) / dt, vz = (f.pos.z - S.pos.z) / dt, k0 = dmp(.018, dt); tv.copy(S.vw); S.vw.x += (vx - S.vw.x) * k0; S.vw.z += (vz - S.vw.z) * k0; S.acc.lerp(v().subVectors(S.vw, tv).divideScalar(dt), dmp(.05, dt)); S.pos.copy(f.pos); const df = wrap(f.face - S.face); S.face = f.face; if (Math.abs(df) > 16 * dt + .02) S.ey = wrap(S.ey - df); S.ey *= 2 ** (-dt / .04); const face = f.face + S.ey + CB.X.sy; S.fc = face; RY.a = face; RY.c = Math.cos(face); RY.s = Math.sin(face);
    const sp = Math.hypot(S.vw.x, S.vw.z), mv = sp > .08 ? Math.atan2(S.vw.x, S.vw.z) : face, th = wrap(mv - face), wd = dep(f.pos); S.wade = lerp(S.wade ?? 0, ss(.12, .9, wd), dmp(.1, dt)); let c = f.c, L = null, act = 0;
    if (c) { f.t += dt; if (!c.hold && f.t >= c.len) { f.c = null; f.cn = ''; f.bl = .16; c = null; } }
    { const k = CB.kind(c); CB.pre(dt, k); if (k) { S.mode = 'idle'; S.act = null; S.lw = null; S.shot = null; S.shotW = 0; S.tw = S.lkY = S.drop = S.rise = S.imp = S.impV = S.lie = 0; S.lean.set(0, 0, 0); S.leanV.set(0, 0, 0); S.hq = null; S.wt = undefined; S.cw = 1; for (const m of F) { m.on = false; m.st = null; m.ex = m.ez = m.ew = m.pit = 0; m.wy = undefined; } CB.frame(dt, k); CB.calm(dt, 1); CB.weapon(); write(face); return; } if (CB.X.was) CB.leave(c); }
    S.gT = (c && (c.hit || c.track) || o.lock?.()) ? 0 : S.gT + dt; S.gd = lerp(S.gd, S.gT < 5 ? 1 : 0, dmp(S.gT < 5 ? .05 : .45, dt));
    if (c) { act = 1; if (S.act !== c || f.t < (S.at ?? 0)) { S.prevCn = S.curCn; S.curCn = f.cn; pick = choose(c, f.cn); if (f.cn === 'wall') S.bounce = 1; if (f.cn === 'hurt' || f.cn === 'down') { const k = clamp((f.hurtPs ?? 25) / 60, .2, 1), r = wrap((f.kb ?? face + PI) - face); S.leanV.x += Math.sin(r) * 3.2 * k; S.leanV.z += Math.cos(r) * 2.4 * k; S.impV -= .5 * k; } S.fromDisp = !S.act; S.cw = 0; S.hq = null; join(c.noblend ? .05 : f.cn === 'rl' || f.cn === 'ra' ? .07 : .055); S.act = c; S.mode = 'act'; S.shot = null; f.from.set(S.kb ?? f.st); } const bc = clipOf(pick[0]); S.at = f.t; if (f.mst && !c.walk) f.mst.k = 'go'; else if (f.mst) f.mst.k = sp > .25 ? 'go' : 'idle';
      if (bc) { if (c.walk && sp > .25) { S.mode = S.mode === 'act' ? 'move' : S.mode; const keep = S.act; const r = loco(dt, sp, th); S.lw = r; S.act = keep; sample(bc, f.t, T[2], pick[1]); S.src.q.set(T[2].q.subarray(4, 68), 4); } else { S.lw = null; if (S.mode !== 'act') { S.mode = 'act'; join(.09); } sample(bc, f.t, S.src, pick[1]); if (f.cn === 'hc' && f.t > .3) { const a = Math.min(1, (f.t - .3) / .8) * .010; for (const [n, w, p] of [[B.armR, 71, 0], [B.foreR, 83, 1], [B.chest, 47, 2]]) { tq.fromArray(S.src.q, n * 4).multiply(tq2.setFromAxisAngle(X, Math.sin(f.t * w + p) * a)); tq.toArray(S.src.q, n * 4); } } } } else { evalClip(c, f.t, f.from, f.buf); fromK(f.buf, S.src, 1); (S.kb ??= new Float32Array(K.length)).set(f.buf); }
      L = bc && S.lw ? S.lw : { warp: null, moving: bc ? !(f.t > (FLY[pick[0]] ?? 99)) : sp > .5 }; if (!S.lw) cyc.tw = 0; } else { if (S.act && S.lw) join(.10); S.lw = null; S.act = null; S.at = 0; (S.kb ??= new Float32Array(K.length)).set(f.st); f.buf.set(f.st); L = loco(dt, sp, th); }
    // 踏み込みは的までの距離で伸び縮みする（game.js の P.mk）。足と腰の前後を同じ割合で合わせ、足が体から置いていかれないようにする
    S.mk = act && c?.mv && c.hit && !S.lw && clipOf(pick[0]) ? clamp(f.mk ?? 1, 0, 1.35) : 1; if (S.mk !== 1) S.src.h[2] *= lerp(1, S.mk, .8);
    // game.js から来る視線・溺れの上乗せ（古い姿勢の並び）を、差として受け取る
    buf.set(f.st); idle?.(buf); const gz = [buf[I.hh] - f.st[I.hh], buf[I.hp] - f.st[I.hp]]; if (!c && (f.sk ?? 0) > .02) { fromK(buf, T[2]); mixBegin(T[0]); mixAdd(T[0], S.src, 1 - f.sk); mixAdd(T[0], T[2], f.sk); mixEnd(T[0]); S.src.q.set(T[0].q); S.src.h.set(T[0].h); S.src.c[0] = S.src.c[1] = f.sk > .4 ? 0 : S.src.c[0]; }
    const out = inert(S.src, dt); WP[0].fromArray(out.h); for (let i = 0; i < N; i++) LQ[i].fromArray(out.q, i * 4); WQ[0].copy(LQ[0]);
    // 腰から下を進む向きへひねり、背と胸と首で戻す
    S.tw = lerp(S.tw ?? 0, act && !S.lw ? 0 : cyc.tw, dmp(.045, dt)); if (Math.abs(S.tw) > .003) { tq.setFromAxisAngle(Y, S.tw); WQ[0].premultiply(tq); WP[0].applyQuaternion(tq); fk(); for (const n of [1, 2, 3, 4]) { const p = PAR[n], ax = v(0, 1, 0).applyQuaternion(tq.copy(WQ[p]).invert()); LQ[n].premultiply(tq2.setFromAxisAngle(ax, -S.tw * TWIST[n])); WQ[n].multiplyQuaternions(WQ[p], LQ[n]); } }
    fk(); if (L.warp && S.tw) { const a = th - S.tw; L.warp.x = Math.sin(a + S.tw); L.warp.z = Math.cos(a + S.tw); } const cd = cyc.dir; cyc.dir = cd + S.tw; S.lie = act && LIE.has(pick[0]) ? 1 - ss(.38, .62, S.src.h[1]) : lerp(S.lie ?? 0, 0, dmp(.05, dt)); feet(dt, L.warp, m => act && f.t < (FLY[pick[0]] ?? -1) && (f.t > .07 || m.k !== (pick[0] === 'rollR' ? 0 : 1)) ? 0 : 1 /* 転がりは蹴る足だけが床に残る */, L.moving); cyc.dir = cd;
    // 重み：加速で前へ、止まると後ろへ、曲がると内へ。足元を支点に腰から上が傾く
    const al = S.acc.x * RY.c - S.acc.z * RY.s, az = S.acc.x * RY.s + S.acc.z * RY.c, lk = act ? .25 : 1; { const tx = clamp(al * .0165, -.21, .21) * lk, tz = clamp(az * .011, -.16, .17) * lk * (S.mode === 'shot' ? .35 : 1); let r = spring(S.lean.x, S.leanV.x, tx, 13, .8, dt); S.lean.x = r[0]; S.leanV.x = r[1]; r = spring(S.lean.z, S.leanV.z, tz, 13, .8, dt); S.lean.z = r[0]; S.leanV.z = r[1]; }
    const lx = S.lean.x, lz = S.lean.z, H = WP[0].y; WP[0].x += Math.sin(lx) * H * .9; WP[0].z += Math.sin(lz) * H * .45; tq.setFromAxisAngle(Z, -lx).multiply(tq2.setFromAxisAngle(X, lz * .5)); WQ[0].premultiply(tq); { const e = WQ[1]; LQ[1].premultiply(tq2.setFromAxisAngle(X, lz * .5)); LQ[3].multiply(tq2.setFromAxisAngle(X, -lz * .5)); LQ[3].multiply(tq2.setFromAxisAngle(Z, lx * .35)); LQ[4].multiply(tq2.setFromAxisAngle(Z, lx * .35)); }
    { const av = (F[0].gy + F[1].gy) / 2; S.rise = lerp(S.rise ?? 0, clamp(Math.max(av * .85, L.moving ? gy(f.pos.x, f.pos.z) * .9 : -9), -.14, .36), dmp(.045, dt)); if (S.lie < .5) WP[0].y += S.rise; } // 坂や段では、両足の高さの平均へ腰を寄せる
    // 踏む足ごとの、肩と腰の逆のひねりを強める（元の動きのひねりを増やす。頭は前を向いたまま）
    if (S.mode !== 'idle' && !act) { tq.copy(LQ[1]).multiply(LQ[2]); tv.set(0, 0, 1).applyQuaternion(tq); const y = clamp(Math.atan2(tv.x, tv.z), -.6, .6) * lerp(.35, .80, ss(1.5, 5, sp)) * (1 - S.wade * .5); S.sh = lerp(S.sh ?? 0, y, dmp(.02, dt)); } else S.sh = lerp(S.sh ?? 0, 0, dmp(.05, dt)); if (Math.abs(S.sh) > .001) { LQ[2].multiply(tq2.setFromAxisAngle(Y, S.sh)); LQ[3].premultiply(tq2.setFromAxisAngle(Y, -S.sh * .9)); }
    // 返し：押した瞬間に、頭が先に行く先を見る
    { const ms = f.mst, on = ms?.k === 'pivot' && !act, rem = on ? clamp(wrap(ms.to - f.face), -.7, .7) * ss(-.02, .07, ms.t) : 0; S.lkY = lerp(S.lkY ?? 0, rem, dmp(on ? .030 : .06, dt)); if (Math.abs(S.lkY) > .002) { LQ[2].multiply(tq2.setFromAxisAngle(Y, S.lkY * .20)); LQ[3].multiply(tq2.setFromAxisAngle(Y, S.lkY * .35)); LQ[4].multiply(tq2.setFromAxisAngle(Y, S.lkY * .45)); } }
    // 着地の沈み（鎧の重さ）
    let hit = 0; for (const m of F) if (m.land) { m.land = 0; if (act ? !!c?.hit || pick[0] === 'back' : sp > .35) land(m, sp, act); if (L.moving) hit += clamp((sp - 1) * .17, .05, .86); else hit += .06; } S.impV -= hit * (act ? .5 : 1); { const r = spring(S.imp, S.impV, 0, 19, .55, dt); S.imp = r[0]; S.impV = r[1]; } WP[0].y += S.imp; LQ[2].multiply(tq2.setFromAxisAngle(X, clamp(-S.imp * 1.6, -.06, .1))); LQ[4].multiply(tq2.setFromAxisAngle(X, clamp(S.imp * 1.1, -.06, .06)));
    if (S.lie > .01) { const e = .55, gz0 = gy(f.pos.x + RY.s * e, f.pos.z + RY.c * e) - gy(f.pos.x - RY.s * e, f.pos.z - RY.c * e), gx0 = gy(f.pos.x + RY.c * e, f.pos.z - RY.s * e) - gy(f.pos.x - RY.c * e, f.pos.z + RY.s * e), px = -Math.atan2(gz0, 2 * e) * S.lie, pz = Math.atan2(gx0, 2 * e) * S.lie; tq.setFromAxisAngle(X, px).multiply(tq2.setFromAxisAngle(Z, pz)); WQ[0].premultiply(tq); const hw = toW(WP[0].x, WP[0].z, w2); WP[0].y += gy(hw.x, hw.z) * S.lie; }
    // 息
    S.br = (S.br ?? 0) + dt * (f.br ?? 1.7); const br = Math.sin(S.br) + .18 * Math.sin(S.br * 2 + .6), ba = (f.ba ?? 1) * (act ? .4 : 1), ex = clamp(f.exh ?? 0, 0, 1) * (act ? 0 : L.moving ? .35 : 1); LQ[1].multiply(tq2.setFromAxisAngle(X, br * .006 * ba + ex * .16)); LQ[2].multiply(tq2.setFromAxisAngle(X, -br * .011 * ba + ex * .13)); LQ[3].multiply(tq2.setFromAxisAngle(X, br * .004 * ba - ex * .10)); WP[0].y += br * .0022 * ba - ex * .035; const cl = br * .012 * ba; LQ[5].multiply(tq2.setFromAxisAngle(Z, cl)); LQ[13].multiply(tq2.setFromAxisAngle(Z, -cl));
    if (!L.moving && !act) { S.swayT = (S.swayT ?? 0) + dt; const s = Math.sin(S.swayT * .55) + .4 * Math.sin(S.swayT * 1.27 + 1); WP[0].x += s * .012; WP[0].z += Math.sin(S.swayT * .8 + 2) * .006; tq.setFromAxisAngle(Z, s * .012); WQ[0].premultiply(tq); LQ[1].multiply(tq2.setFromAxisAngle(Z, -s * .016)); }
    if (S.wade > .01 && !act) { const a = S.mode === 'move' ? Math.sin(S.ph * 2 * PI + .4) * .16 * S.wade : 0; LQ[1].multiply(tq2.setFromAxisAngle(X, S.wade * .10)).multiply(tq.setFromAxisAngle(Y, a)); LQ[2].multiply(tq2.setFromAxisAngle(Y, a)); }
    S.woe = lerp(S.woe ?? 0, !act && (o.hp?.() ?? 1) < .3 ? 1 : 0, dmp(.25, dt)); if (S.woe > .01) { const w = S.woe, st = S.mode === 'move' ? .5 - .5 * Math.cos((S.ph - .5) * 2 * PI) : .5; WP[0].y -= w * (.018 + st * .040); WP[0].x -= w * st * .02; LQ[1].multiply(tq2.setFromAxisAngle(X, w * (.12 + st * .07))).multiply(tq.setFromAxisAngle(Z, -w * (.05 + st * .06))); LQ[2].multiply(tq2.setFromAxisAngle(X, w * .10)); LQ[4].multiply(tq2.setFromAxisAngle(X, w * (-.08 + st * .10))); } // 瀕死：右足をかばい、胴を折る
    // 視線：頭が先、首が追う
    if (Math.abs(gz[0]) + Math.abs(gz[1]) > .002) { const g0 = c && c.bank ? .5 : 1; for (const [n, k] of [[3, .42], [4, .58]]) { LQ[n].multiply(tq2.setFromAxisAngle(Y, gz[0] * k * g0)); LQ[n].multiply(tq2.setFromAxisAngle(X, gz[1] * k * g0)); } }
    const Ld = CB.land(dt, sp > 1); if (Ld) { const d = Ld.d, k = Ld.k; WP[0].y -= d * (.09 + .37 * k); WP[0].z -= d * .06 * k; LQ[1].multiply(tq2.setFromAxisAngle(X, d * (.12 + .34 * k))); LQ[2].multiply(tq2.setFromAxisAngle(X, d * (.08 + .30 * k))); LQ[4].multiply(tq2.setFromAxisAngle(X, -d * .30 * k)); }
    fk(); reach(dt); fk();
    for (const m of F) { hipJ(m, WP[m.th]); const pole = v(m.g * .08, 0, 1).applyQuaternion(WQ[m.th]); limb(m.th, m.sh, m.ft, L1, L2, m.A, pole, .9985); WQ[m.ft].copy(m.q); WP[m.to].copy(off[m.to]).applyQuaternion(WQ[m.ft]).add(WP[m.ft]); // つま先は踵が上がった分だけ曲げ戻す
      tv.set(0, 0, 1).applyQuaternion(m.q); const pt = Math.asin(clamp(-tv.y, -1, 1)) - (m.sl ?? 0) * -1 * 0; WQ[m.to].copy(m.q); m.tb = lerp(m.tb ?? 0, pt > 0 ? Math.min(pt, .9) * lerp(.95, .15, ss(.005, .10, m.T.y - TY - m.gy)) : 0, dmp(.022, dt)); WQ[m.to].multiply(tq.setFromAxisAngle(X, -m.tb)); }
    arms(dt, sp, th, act, L, c);
    if (Ld?.hand > .01) { const hx = .24, hz = .36, w = toW(hx, hz, w2); handTo('L', v(hx, gy(w.x, w.z) + .09, hz), Ld.hand); }
    { const h = CB.draw(dt, act); if (h > .001) handTo('R', CB.slotGrip(), h); CB.calm(dt, h > .001 || !act && CB.X.after > 0); CB.weapon(); }
    write(face);
  }
  function arms(dt, sp, th, act, L, c) {
    const two = act ? (c.bank || clipOf(f.cn) ? +(c.two ?? 0) : f.buf[I.two]) : 0; S.cw = act ? 0 : lerp(S.cw ?? 0, 1, dmp(.05, dt)); const w = S.cw;
    if (w > .01) { const g = S.mode === 'idle' ? 1 : 0; S.ig = lerp(S.ig ?? 1, g, dmp(g ? .07 : .045, dt)); const lk = o.lock?.() ? 1 : 0; S.lk = lerp(S.lk ?? 0, lk, dmp(.08, dt)); // 歩き・小走り・走りの持ち方を速さで混ぜる
      const A = CARRY, m1 = ss(1.9, 3.3, sp), m2 = ss(4.3, 5.4, sp), h = v().fromArray(A.walk.h).lerp(tv.fromArray(A.jog.h), m1).lerp(tv2.fromArray(A.run.h), m2); let a = lerp(lerp(A.walk.az, A.jog.az, m1), A.run.az, m2), e = lerp(lerp(A.walk.el, A.jog.el, m1), A.run.el, m2);
      if (S.lk > .01) { h.lerp(tv.set(-.25, -.33, .27), S.lk); a = lerp(a, -.12, S.lk); e = lerp(e, .40, S.lk); }
      const ch = WQ[2], cp = WP[2], hand = WP[16].clone(), mc = v().copy(h).applyQuaternion(ch).add(cp), sw = lerp(.30, .13, m2) * (1 - S.lk * .6), tg = mc.lerp(hand, sw), idw = 1 - S.ig; // 腕の振りは三割だけ残す（重い腕は振れない）
      const iq = WQ[16].clone(), wR = idw * w; const yw = lerp(1, .6, S.lk); handTo('R', tg, wR);
      // 刃は手首の先で遅れて付いてくる
      const hvx = S.acc.x * RY.c - S.acc.z * RY.s, sy = yawOf(WQ[2]) * .55; const mvg = S.mode === 'move', ph = mvg ? Math.sin(S.ph * 2 * PI + .6) : 0, Lb = b.wlen * (b.weapon?.scale.y ?? 1); let taz = a - sy * .6 + ph * lerp(.05, lerp(.13, .19, m2), m1), tel = e + (mvg ? Math.cos(S.ph * 4 * PI + .4) * lerp(.02, .075, m1) : 0);
      // 切っ先は、坂でも段でも地面から15cm以上に保つ
      for (const u of [.55, .8, 1.05]) { const wt = toW(WP[16].x - Math.sin(S.bz) * Lb * u, WP[16].z + Math.cos(S.bz) * Lb * u, w2), g = Math.max(gy(wt.x, wt.z), gy(wt.x + S.vw.x * .08, wt.z + S.vw.z * .08)); tel = Math.max(tel, Math.asin(clamp((g + .20 - WP[16].y) / (Lb * Math.min(u, 1)), -.95, .6))); }
      let r = spring(S.bz, S.bzv, taz, lerp(15, 11, m2), .55, dt); S.bz = r[0]; S.bzv = r[1]; r = spring(S.be, S.bev, tel, lerp(15, 13, m2), .6, dt); S.be = r[0]; S.bev = r[1];
      if (wR > .01) { const ce = Math.cos(S.be), d = v(-Math.sin(S.bz) * ce, Math.sin(S.be), Math.cos(S.bz) * ce); blade(d, 1); if (wR < .995) WQ[16].slerp(tq.copy(iq), 1 - wR); { const lc = tq.copy(WQ[15]).invert().multiply(WQ[16]).clone(); if (S.hq) { const a = S.hq.angleTo(lc), m = 15 * dt; if (a > m) lc.copy(tq2.copy(S.hq).slerp(lc, m / a)); } (S.hq ??= q()).copy(lc); WQ[16].multiplyQuaternions(WQ[15], lc); } } else S.hq = null;
      if (S.lk > .01 && idw > .01) { const tl = v(.27, -.36, .20).applyQuaternion(ch).add(cp).lerp(WP[8], .35); handTo('L', tl, S.lk * idw * w); }
      if (S.woe > .02) handTo('L', v(.03, -.33, .185).applyQuaternion(ch).add(cp), S.woe * w * (1 - .6 * S.lk)); // 左手で脇腹を押さえる
      if (S.wade > .3) { const up = (S.wade - .3) * .44; handTo('L', v().copy(WP[8]).add(tv.set(.08 * S.wade, up * .8, .16 * S.wade)), w); handTo('R', v().copy(WP[16]).add(tv.set(-.06 * S.wade, up * .8, .12 * S.wade)), w); }
    } else { S.bz = S.bz * .9; S.be *= .9; }
    WP[16].copy(off[16]).applyQuaternion(WQ[15]).add(WP[15]); if (two > .02) { const g = v().copy(gripOff).applyQuaternion(WQ[16]).add(WP[16]), bd = v(0, 0, 1).applyQuaternion(WQ[16]); g.addScaledVector(bd, -.24); const s = WP[6]; g.addScaledVector(v().subVectors(g, s).normalize(), -.075); handTo('L', g, clamp(two, 0, 1)); const lo = v().subVectors(WP[8], WP[7]).normalize(); WQ[8].slerp(basisH(bd, lo, q()).multiply(b.rest.L.h), clamp(two, 0, 1)); }
    // 手首のねじれの半分は前腕が受け持つ（回内・回外）
    if (w > .01) { tq.copy(WQ[15]).invert().multiply(WQ[16]); const t2 = 2 * Math.atan2(tq.x * RA.x + tq.y * RA.y + tq.z * RA.z, tq.w); let tw = wrap(t2); if (S.wt !== undefined) tw = S.wt + wrap(tw - S.wt); S.wt = tw; WQ[15].multiply(tq2.setFromAxisAngle(RA, tw * .5 * w * (1 - S.ig))); } else S.wt = undefined;
    // 倒れた後の剣は、手の中で床へ寝る
    if (act && S.lie > .01 && /^(die|wake)/.test(pick[0])) { const k = S.lie * (pick[0] === 'wake' ? 1 - ss(1.9, 2.8, f.t) : ss(.35, .9, f.t)), d0 = v(0, 0, 1).applyQuaternion(WQ[16]), gp = v().copy(gripOff).applyQuaternion(WQ[16]).add(WP[16]), y = clamp((.03 - gp.y) / 1.2, -.9, .2), h = Math.hypot(d0.x, d0.z), az = h > .12 ? v(d0.x / h, 0, d0.z / h) : v(-1, 0, 0), kk = Math.sqrt(1 - y * y); if (k > 0) { tq.setFromUnitVectors(d0, v(az.x * kk, y, az.z * kk)); WQ[16].premultiply(tq2.identity().slerp(tq, k)); } }
    // 刃は床で止まる
    const bd = v(0, 0, 1).applyQuaternion(WQ[16]), gp = v().copy(gripOff).applyQuaternion(WQ[16]).add(WP[16]), tip = v().copy(gp).addScaledVector(bd, b.wlen * (b.weapon?.scale.y ?? 1)), wt = toW(tip.x, tip.z, w2), g = gy(wt.x, wt.z) + (act ? .03 : .15); if (tip.y < g && b.weapon?.parent === b.b.handR) { const Lb = b.wlen * (b.weapon.scale.y ?? 1), y = clamp((g - gp.y) / Lb, -.98, .98), hh = Math.hypot(bd.x, bd.z), kk = Math.sqrt(1 - y * y), n = hh < .05 ? v(-.6 * kk, y, .8 * kk) : v(bd.x / hh * kk, y, bd.z / hh * kk); S.fq ??= q(); tq2.setFromUnitVectors(bd, n); const a = S.fq.angleTo(tq2), m = 14 * dt; S.fq.slerp(tq2, a > m ? m / a : 1); S.fon = 1; WQ[16].premultiply(S.fq); } else if (S.fon) { tq2.identity(); const a = S.fq.angleTo(tq2), m = 14 * dt; if (a <= m) { S.fq.identity(); S.fon = 0; } else { S.fq.slerp(tq2, m / a); WQ[16].premultiply(S.fq); } }
  }
  function write(face) {
    b.root.position.copy(f.pos); b.root.rotation.y = face; b.b.hips.position.copy(WP[0]); b.b.hips.quaternion.copy(WQ[0]); for (let i = 1; i < N; i++) { const n = NM[i], w = b.w[n]; b.b[n].quaternion.copy(tq.copy(WQ[PAR[i]]).invert()).multiply(WQ[i]); w.p.copy(WP[i]); w.q.copy(WQ[i]); } b.w.hips.p.copy(WP[0]); b.w.hips.q.copy(WQ[0]); b.p.set(f.buf); disp2.set(disp); dispH2.copy(dispH); for (let i = 0; i < N; i++) b.b[NM[i]].quaternion.toArray(disp, i * 4); dispH.copy(b.b.hips.position);
    b.root.updateMatrixWorld(true); if (b.weapon) { b.weapon.getWorldPosition(b.grip); b.tip.set(0, b.wlen, 0).applyMatrix4(b.weapon.matrixWorld); b.mid.set(0, b.wlen * .45, 0).applyMatrix4(b.weapon.matrixWorld); }
  }
  f.anim = frame; S.F = F; S.WP = WP; S.WQ = WQ; S.cyc = cyc; S.join = join; return S;
}
