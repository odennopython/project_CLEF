// 足を地面に留める層。技の途中で体が前へ出ても、着いた足は動かさず、離れすぎたら一歩踏み替える。
//  plant(actor) を一度呼ぶだけ。姿勢を体に適用する直前で足の位置だけを直すので、動きの定義は変えない
import { THREE } from './engine.js';
import { K } from './char.js';
const I = Object.fromEntries(K.map((k, i) => [k, i])), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function plant(f, o = {}) {
  const b = f.body, ap = b.apply.bind(b), S = b.scale, J = b.J, q = new Float32Array(K.length), sm = new Float32Array(K.length), an = f.anim.bind(f); let dt = 1 / 60, ready = false, last = null;
  const mk = s => { const t = J['toe' + s].clone().sub(J['foot' + s]); return { s, g: s === 'L' ? 1 : -1, k: s === 'L' ? I.lx : I.rx, o: t, len: b.rest[s].tl + b.rest[s].sl, th: J['thigh' + s].clone().sub(J.hips), x: 0, z: 0, on: false, sw: null, ex: 0, ez: 0 }; }, F = [mk('L'), mk('R')];
  f.anim = (d, idle) => { dt = Math.max(1e-4, Math.min(d, .05)); an(d, idle); };
  // char.js の limb は一つ前のコマの肩と腰の位置を使っており、速い動きで手足が数cm遅れる。解く前に今の位置へ直す
  const lb = b.limb; b.limb = function (sd, n, f9, h, A, B, T9, po, qa, qf, fl) { const p = this.par[n], w = this.w[n], P = this.w[p]; w.p.copy(J[n]).sub(J[p]).applyQuaternion(P.q).add(P.p); return lb.call(this, sd, n, f9, h, A, B, T9, po, qa, qf, fl); };
  f.feet = F; f.unplant = () => { ready = false; };
  // 姿勢の値から、つま先の付け根の世界座標を出す
  const toe = (p, m, pos, c, s, out) => { const lp = p[m.k + 3], fy = p[I.yaw] * .45 + m.g * .16, cl = Math.cos(lp), sl = Math.sin(lp), ty = m.o.y * cl - m.o.z * sl, tz = m.o.y * sl + m.o.z * cl, cx = Math.cos(fy), sx = Math.sin(fy); m.rx = m.o.x * cx + tz * sx; m.ry = ty; m.rz = -m.o.x * sx + tz * cx; const x = p[m.k] + m.rx, z = p[m.k + 2] + m.rz; out.x = pos.x + (x * c + z * s) * S; out.z = pos.z + (-x * s + z * c) * S; return out; };
  const D = { x: 0, z: 0 };
  b.apply = (p, pos, face, ground) => {
    q.set(p); const cl = f.c, c = Math.cos(face), s = Math.sin(face);
    // 角のある速度の変わり目を20ミリ秒でならす（足と前転の角度は除く）
    if (!ready || (last && Math.hypot(last.x - pos.x, last.z - pos.z) > 2.5)) { sm.set(q); ready = true; for (const m of F) { m.on = false; m.sw = null; m.ex = m.ez = 0; } } last ??= { x: 0, z: 0 }; last.x = pos.x; last.z = pos.z;
    if (!cl?.noblend) { const k = 1 - Math.exp(-dt / .020); for (let i = 0; i < I.lx; i++) q[i] = sm[i] += (q[i] - sm[i]) * k; } else sm.set(q);
    if (f.air || Math.abs(q[I.roll]) > .02 || o.off?.()) { for (const m of F) { m.on = false; m.sw = null; m.ex = m.ez = 0; } return ap(q, pos, face, ground); }
    if (!cl && f.w > .02) { const r = Math.sqrt(S), run = Math.min(1, Math.max(0, (Math.hypot(f.vx, f.vz) / S - 2.2) / 2.2)); if (Math.abs(r - 1) > .02) for (const m of F) { const lx = m.g * (.115 - run * .03) * f.w + f.st[m.k] * (1 - f.w), lz = run * .02 * f.w + f.st[m.k + 2] * (1 - f.w); q[m.k] = lx + (q[m.k] - lx) * r; q[m.k + 2] = lz + (q[m.k + 2] - lz) * r; } }
    const vx = (f._px === undefined ? 0 : (pos.x - f._px) / dt), vz = (f._pz === undefined ? 0 : (pos.z - f._pz) / dt); f._px = pos.x; f._pz = pos.z;
    for (const m of F) {
      const e = F[m === F[0] ? 1 : 0], lp = q[m.k + 3], up = q[m.k + 1] - Math.max(0, lp) * .11 > .03; toe(q, m, pos, c, s, D); let X, Z, y = null;
      if (up) { if (m.on || m.sw) { m.ex = (m.sw ? m.x : m.x) - D.x; m.ez = m.z - D.z; m.on = false; m.sw = null; } const k = Math.exp(-dt / .07); m.ex *= k; m.ez *= k; X = D.x + m.ex; Z = D.z + m.ez; m.x = X; m.z = Z; }
      else {
        if (!m.on && !m.sw) { m.on = true; m.x = D.x + m.ex; m.z = D.z + m.ez; m.ex = m.ez = 0; }
        if (m.on) { // 腰からの届く長さと、本来の位置からの離れで踏み替えを決める
          const ax = (m.x - pos.x) / S, az = (m.z - pos.z) / S, lx = ax * c - az * s - m.rx, lz = ax * s + az * c - m.rz, yw = q[I.yaw], tl = q[I.ln] * .3, rise = J['toe' + m.s].y - m.ry - J.footL.y, hy = 1 + q[I.hy] + m.th.y * Math.cos(tl) - J.footL.y - Math.max(0, rise), h = Math.hypot(lx - q[I.hx] - m.th.x * Math.cos(yw), lz - q[I.hz] + m.th.x * Math.sin(yw) - m.th.y * Math.sin(tl)), L = m.len * .985, need = h < L ? hy - Math.sqrt(L * L - h * h) : 9, er = Math.hypot(m.x - D.x, m.z - D.z) / S, wx = q[I.hx] - (e.lx ?? 0), wz = q[I.hz] - (e.lz ?? 0), ux = lx - (e.lx ?? 0), uz = lz - (e.lz ?? 0), pu = clamp((wx * ux + wz * uz) / (ux * ux + uz * uz + 1e-6), 0, 1), bal = Math.hypot(wx - ux * pu, wz - uz * pu); m.lx = lx; m.lz = lz;
          if (((er > .13 || er > .05 && bal > .17) && !e.sw && (e.on || er > .5)) || need > .13) { m.on = false; m.sw = { t: 0, T: (o.step ?? .17) * S ** .35 * (er > .5 ? .85 : 1), x: m.x, z: m.z }; } else if (need > 0) { q[I.hy] -= need + .002; } X = m.x; Z = m.z; y = 0; }
        if (m.sw) { m.lx = q[m.k]; m.lz = q[m.k + 2]; const w = m.sw; w.t += dt; const u = Math.min(1, w.t / w.T), r = Math.max(0, w.T - w.t), a = clamp((u - .12) / .66, 0, 1), k = a * a * (3 - 2 * a); if (u < .72 || w.tx === undefined) { w.tx = D.x + vx * r; w.tz = D.z + vz * r; } const tx = w.tx, tz = w.tz; X = w.x + (tx - w.x) * k; Z = w.z + (tz - w.z) * k; y = Math.sin(u * Math.PI) * (.055 + .05 * Math.min(1, Math.hypot(tx - w.x, tz - w.z) / S)); q[m.k + 3] = lp + (u < .5 ? .45 : -.10) * Math.sin(u * Math.PI); m.x = X; m.z = Z; if (u >= 1) { m.on = true; m.sw = null; } toe(q, m, pos, c, s, D); }
      }
      const ax = (X - pos.x) / S, az = (Z - pos.z) / S; q[m.k] = ax * c - az * s - m.rx; q[m.k + 2] = ax * s + az * c - m.rz; if (y !== null && (q[m.k + 3] >= 0 || m.sw)) q[m.k + 1] = J['toe' + m.s].y + y - m.ry - .09 - Math.max(0, Math.sin(q[m.k + 3])) * .10;
    }
    ap(q, pos, face, ground); fix(q, pos, face, ground);
  };
  // 肘を伸ばし切らない。刃は床で止まる。直す所があるときだけ、もう一度だけ姿勢を解く
  const { Vector3: V, Quaternion: Q } = THREE, t = new V(), u = new V(), qi = new Q();
  function fix(p, pos, face, ground, n = 0) {
    let re = false; const W = b.w; qi.copy(W.chest.q).invert(); for (const s of 'RL') { if (s === 'L' && p[I.two] > .3) continue; const i = I[s + 'x'], R = (b.rest[s].al + b.rest[s].bl) * .965; u.copy(W['arm' + s].p).sub(W.chest.p).applyQuaternion(qi); t.set(p[i], p[i + 1], p[i + 2]).sub(u); const d = t.length(); if (d > R * 1.004) { t.multiplyScalar(R / d).add(u); p[i] = t.x; p[i + 1] = t.y; p[i + 2] = t.z; re = true; } }
    if (b.weapon) { const g = (ground ? ground(b.tip.x, b.tip.z, pos.y + .8) : pos.y) + .025 * S; if (b.tip.y < g && !o.off?.()) { t.subVectors(b.tip, b.grip); const L = t.length(), y = clamp((g - b.grip.y) / L, -.98, .98), h = Math.hypot(t.x, t.z), k = Math.sqrt(1 - y * y); if (h < .05) t.set(Math.sin(face) * k, y, Math.cos(face) * k); else t.set(t.x / h * k, y, t.z / h * k); t.applyQuaternion(qr.copy(b.root.quaternion).invert()).applyQuaternion(qi); p[I.Bx] = t.x; p[I.By] = t.y; p[I.Bz] = t.z; re = true; } }
    if (re) { ap(p, pos, face, ground); if (!n) fix(p, pos, face, ground, 1); }
  } const qr = new Q(); return f;
}
