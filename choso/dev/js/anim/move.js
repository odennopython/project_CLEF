// 主人公の体が地面の上をどう進むか（見た目ではなく、本当の位置）。走り出し・止まり・切り返しを時間の約束として持つ
//  step(P, d, run, sl, lockAngle, dt) → [vx, vz]。d は { a: 向き, m: 0〜1 } か null
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), damp = (k, dt) => 1 - Math.exp(-k * dt), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const BRAKE = 26.5, PIV = { brake: .14, face: .30, len: .46, min: 3.1, ang: 2.2 };
export const stopDist = v => v * v / (2 * BRAKE);
export function step(P, d, run, sl, la, dt) {
  const v0 = P.sp ?? 0; P.mst ??= { k: 'idle', t: 0 }; const m = P.mst; m.t += dt; const go = k => { m.k = k; m.t = 0; }; const f0 = P.face; let mv = P.ma;
  if (m.k === 'pivot') { // 踏ん張って止まり、体を返し、反対へ蹴り出す
    if (d) m.to = m.from + clamp(wrap(d.a - m.from), m.s > 0 ? 1.2 : -4.4, m.s > 0 ? 4.4 : -1.2) ; m.turn = wrap(m.to - m.f0); if (Math.sign(m.turn) !== m.s && Math.abs(m.turn) > 1) m.turn += m.s * Math.PI * 2;
    P.face = wrap(m.f0 + m.turn * lead(m.t / PIV.face)); if (m.t < m.br) { P.sp = m.v0 * (1 - m.t / m.br); mv = m.from; } else { if (!d) { go('stop'); P.ma = undefined; P.sp = 0; return [0, 0]; } mv = d.a; const tv = (run ? P.rv ?? 5.2 : speed(d.m)) * sl; P.sp += (tv - P.sp) * damp(8, dt); if (m.t > m.br + PIV.len - PIV.brake) go('go'); }
    P.ma = mv; P.yawR = 0; return [Math.sin(mv) * P.sp, Math.cos(mv) * P.sp];
  }
  if (d) {
    if (m.k === 'idle' || m.k === 'stop' && v0 < .3) go('go'); else if (m.k === 'stop') go('go');
    if (v0 > PIV.min && la === null && P.ma !== undefined && Math.abs(wrap(d.a - P.ma)) > PIV.ang) { go('pivot'); m.from = P.ma; m.f0 = P.face; m.v0 = v0; m.br = PIV.brake * clamp(v0 / 5.2, .6, 1); m.s = Math.sign(wrap(d.a - P.ma)) || 1; m.to = d.a; return step(P, d, run, sl, la, 0); }
    if (la !== null && !run) P.face = turn(P.face, la, 9 * dt); else P.face = turn(P.face, d.a, (13 - Math.min(6, v0) * .9) * dt);
    P.yawR = (P.yawR ?? 0) + (wrap(P.face - f0) / Math.max(dt, 1e-3) - (P.yawR ?? 0)) * damp(9, dt); const k = la !== null && !run ? .82 : clamp(1 - Math.abs(wrap(d.a - P.face)) * .35, .3, 1), tv = (run ? P.rv ?? 5.2 : speed(d.m)) * sl;
    P.sp = v0 + (tv * k - v0) * damp(run ? 10 : 13.5, dt); P.ma = P.ma === undefined || P.sp < .6 ? d.a : P.ma + wrap(d.a - P.ma) * damp(P.sp > 4.4 ? 9 : 16, dt); return [Math.sin(P.ma) * P.sp, Math.cos(P.ma) * P.sp];
  }
  if (m.k !== 'stop' && m.k !== 'idle') { go('stop'); m.v0 = v0; } P.sp = Math.max(0, v0 - BRAKE * dt); if (P.sp <= .02) { P.sp = 0; P.ma = undefined; if (m.k === 'stop') go('idle'); } if (la !== null) P.face = turn(P.face, la, 7 * dt); P.yawR = (P.yawR ?? 0) * Math.exp(-9 * dt); const a = P.ma ?? P.face; return [Math.sin(a) * P.sp, Math.cos(a) * P.sp];
}
const lead = u => { u = clamp(u, 0, 1); return .45 * u + .55 * u * u * (3 - 2 * u); }; // 押した瞬間から回り始める
const speed = m => .9 + 3.1 * clamp((m - .12) / .88, 0, 1) ** 1.35, turn = (f, a, s) => wrap(f + clamp(wrap(a - f), -s, s));
