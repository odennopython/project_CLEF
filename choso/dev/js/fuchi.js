// 戦いの場の縁（docs/87 通32）：主か強敵と戦っている間、転がり・後ろ跳び・斬りの踏み込み・押される動きでは、3m より深く落ちる縁の 30cm 手前で、縁に沿う滑りに変える
//  指で操る画では転がる向きを細かく選べず、避けて落ちて死ぬのは腕でなく運になる。歩き・走り・自分で跳ぶ時は、見えていて選べるので落ちる。場の外では何もしない
const MA = .3, FUKASA = 3, H = Math.hypot, N = 8, DX = [], DZ = []; for (let i = 0; i < N; i++) { DX.push(Math.sin(i / N * 2 * Math.PI)); DZ.push(Math.cos(i / N * 2 * Math.PI)); }
const L = { x: 0, z: 0, y: 0, ok: 0, yoko: 0, t: 0, nx: 0, nz: 0 }, n9 = { x: 0, z: 0, k: 0 };
export const fuchiL = L;
/** (x,z) のまわり 30cm の八方で、深く落ちる向きの和を n9 に。45度より急な斜面は、2.4m 先まで急なままで、5m 先までに深く落ちるなら縁と数える（滑り落ちるので） */
function saguru(W, x, z, y) {
  n9.x = n9.z = n9.k = 0; const g = W.ground(x, z, y + .6); if (y - g > 1.2) { n9.k = 99; return n9; }
  for (let i = 0; i < N; i++) { const d = g - W.ground(x + DX[i] * MA, z + DZ[i] * MA, g + .6); if (d > FUKASA || d > .3 && g - W.ground(x + DX[i] * 2.4, z + DZ[i] * 2.4, g + .6) > 2.3 && g - W.ground(x + DX[i] * 5, z + DZ[i] * 5, g + .6) > FUKASA) { n9.x += DX[i]; n9.z += DZ[i]; n9.k++; } }
  { const e = .5, c = W.raw0(x, z); if (Math.abs(c - g) < .7) { const sx = W.raw0(x + e, z) - W.raw0(x - e, z), sz = W.raw0(x, z + e) - W.raw0(x, z - e), m = H(sx, sz); /* 足もとそのものが、滑り落ちる床か（game.js の fallTick と同じ見方。少し手前の 1.25 から） */
    if (m > 1.25) { const ux = -sx / m, uz = -sz / m; if (g - W.ground(x + ux * 5, z + uz * 5, g + .6) > FUKASA || g - W.ground(x + ux * 2.4, z + uz * 2.4, g + .6) > FUKASA) { n9.x += ux * 3; n9.z += uz * 3; n9.k += 20; } } } }
  return n9;
}
/** 一歩を、縁に沿わせて進める。P.pos は (x0,z0) に居る物として、(dx,dz) だけ動かす */
function ayumu(P, W, dx, dz) {
  const p = P.pos, l = H(dx, dz), x0 = p.x, z0 = p.z, y = L.y; if (l < 1e-5) return; W.move(p, dx, dz, P.r); let q = saguru(W, p.x, p.z, y); if (!q.k) { L.y = W.ground(p.x, p.z, y + .6); return; }
  let nx = q.x, nz = q.z, m = H(nx, nz); if (q.k === 99 || m < .2) { nx = dx; nz = dz; m = l; } nx /= m; nz /= m; if (L.t > 0) { nx += L.nx; nz += L.nz; m = H(nx, nz) || 1; nx /= m; nz /= m; } L.nx = nx; L.nz = nz;
  const s = dx * -nz + dz * nx; if (Math.abs(s) > l * .25 && !(L.t > 0) || !L.yoko) L.yoko = s < 0 ? -1 : 1; L.t = .4; L.n = (L.n ?? 0) + 1; p.x = x0; p.z = z0; const k0 = saguru(W, x0, z0, y).k, yo = Math.max(Math.abs(s), l * .7);
  for (const [a, b, f] of [[1, .15, 0], [1, .6, 0], [-1, .15, 1], [-1, .6, 1], [0, .5, 0]]) { // 沿う・内へ寄りながら沿う・逆へ・内へ
    const w = L.yoko * a * yo; W.move(p, -nz * w - nx * l * b, nx * w - nz * l * b, P.r); const k = saguru(W, p.x, p.z, y).k; if (k < 99 && (!k || k < k0) && H(p.x - x0, p.z - z0) > l * .2) { if (f) L.yoko = -L.yoko; L.y = W.ground(p.x, p.z, y + .6); return; } p.x = x0; p.z = z0; }
}
/** P.go の、足もとを決める前に呼ぶ。(x1,z1)：自分の動きの前に居た所。ku 今が戦いの場の中か、jibun 自分で歩いているか */
export function fuchi(P, W, x1, z1, dt, ku, jibun) {
  const p = P.pos; L.t = Math.max(0, L.t - dt); if (!L.t) L.yoko = 0;
  if (!ku) { L.ok = 0; return; }
  if (L.ok) { const x2 = p.x, z2 = p.z, ex = x1 - L.x, ez = z1 - L.z, e = H(ex, ez), ox = x2 - x1, oz = z2 - z1; // 押された分（前の一歩の後に、外から動かされた分）と、自分の分
    if (e + H(ox, oz) < 3 && (e > .002 || !jibun)) { const susumu = (dx, dz) => { const n = Math.ceil(H(dx, dz) / .2); for (let i = 0; i < n; i++) ayumu(P, W, dx / n, dz / n); }; p.x = L.x; p.z = L.z; const n0 = L.n ?? 0; if (e > .002) susumu(ex, ez); if (!jibun) susumu(ox, oz); else W.move(p, ox, oz, P.r); if ((L.n ?? 0) === n0) { p.x = x2; p.z = z2; } } }
  L.x = p.x; L.z = p.z; L.y = W.ground(p.x, p.z, p.y); L.ok = p.y - L.y < 1.3 ? 1 : 0; /* 下り坂を転がると、体は床から少し浮く */
}
