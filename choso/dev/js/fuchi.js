// 戦いの場の縁（docs/87 通32）：主か強敵と戦っている間、転がり・後ろ跳び・斬りの踏み込み・押される動きでは、3m より深く落ちる縁の 30cm 手前で、縁に沿う滑りに変える
//  指で操る画では転がる向きを細かく選べず、避けて落ちて死ぬのは腕でなく運になる。歩き・走り・自分で跳ぶ時は、見えていて選べるので落ちる。場の外では何もしない
const MA = .3, FUKASA = 3, H = Math.hypot, N = 8, DX = [], DZ = []; for (let i = 0; i < N; i++) { DX.push(Math.sin(i / N * 2 * Math.PI)); DZ.push(Math.cos(i / N * 2 * Math.PI)); }
const L = { x: 0, z: 0, y: 0, b: -1e9, ok: 0, yoko: 1, t: 0, h: 0, n: 0, jb: 0, su: 0 }, n9 = { x: 0, z: 0, k: 0 };
export const fuchiL = L;
/** (x,z) から (ux,uz) の向きが、深く落ちる所か。急な坂は、2.4m 先までに落ちるか、急なまま 5m 先までに落ちるなら縁と数える（滑り落ちるので）。狭い溝も落とさない */
function fukai(W, x, z, ux, uz, g, b) { let q = 0; for (const r of [.9, 1.6, 2.4]) { q = b - W.ground(x + ux * r, z + uz * r, g + .6); if (q > FUKASA) return true; } return q > 2.3 && b - W.ground(x + ux * 5, z + uz * 5, g + .6) > FUKASA; }
/** (x,z) のまわり 30cm の八方で、深く落ちる向きの和を n9 に */
function saguru(W, x, z, y) {
  n9.x = n9.z = n9.k = 0; const g = W.ground(x, z, y + .6), ita = W._p, b = Math.max(L.b, g); /* b：最後に足が着いていた高さ。2m の段を続けて落ちるのも、合わせて深いと見る */ if (b - g > FUKASA) { n9.k = 99; return n9; }
  for (let i = 0; i < N; i++) { const d = g - W.ground(x + DX[i] * MA, z + DZ[i] * MA, g + .6); if (d > .3 && (d + b - g > FUKASA || fukai(W, x, z, DX[i], DZ[i], g, b))) { n9.x += DX[i]; n9.z += DZ[i]; n9.k++; } }
  if (!ita) { const e = .5, sx = W.raw0(x + e, z) - W.raw0(x - e, z), sz = W.raw0(x, z + e) - W.raw0(x, z - e), m = H(sx, sz); /* 足もとそのものが、滑り落ちる床か（game.js の fallTick と同じ見方。少し手前の 1.25 から） */
    if (m > 1.25 && fukai(W, x, z, -sx / m, -sz / m, g, b)) { n9.x -= sx / m * 3; n9.z -= sz / m * 3; n9.k += 20; } }
  return n9;
}
const PI = Math.PI, wrap = a => a - 2 * PI * Math.round(a / 2 / PI), FURE = [0]; for (let i = 1; i <= 8; i++) FURE.push(i * PI / 8, -i * PI / 8);
/** (x0,z0) から h の向きへ l 進めてみる。行けたら p はそこに居る。k0 今の所の深さの印。saki その先まで見る長さ */
function tameshi(P, W, x0, z0, y, h, l, k0, saki = 0) {
  const p = P.pos, s = Math.sin(h), c = Math.cos(h); p.x = x0; p.z = z0; W.move(p, s * l, c * l, P.r); if (H(p.x - x0, p.z - z0) < l * .5) return false; const k = saguru(W, p.x, p.z, y).k; if (k && (k === 99 || k > k0)) return false; return !saki || !saguru(W, p.x + s * saki, p.z + c * saki, y).k;
}
/** 一歩を、縁に沿わせて進める。P.pos は (x0,z0) に居る物として、(dx,dz) だけ動かす。一度触れたら、進む向き L.h を覚えて少しずつしか変えない（毎コマ選び直すと、体が震える） */
function ayumu(P, W, dx, dz, osare) {
  const p = P.pos, l = H(dx, dz), x0 = p.x, z0 = p.z, y = L.y; if (l < 1e-5) return; const a = Math.atan2(dx, dz), k0 = saguru(W, x0, z0, y).k, uchi = Math.atan2(-n9.x, -n9.z), iku = () => { L.y = W.ground(p.x, p.z, y + .6); };
  { const q = P.fu?.s, d = q ? H(q.x - x0, q.z - z0) : 9; if (k0 >= 20 && d > .03 && d < 1.8 && Math.abs(q.y - y) < 1.6) { /* 縁で踏ん張っている所（fumi.js）や、滑り始めた坂から転がる：最後に立てた所へ戻りながら始める */ const v = Math.min(d, Math.max(l, .12)); p.x = x0 + (q.x - x0) / d * v; p.z = z0 + (q.z - z0) / d * v; /* 立っていた所なので、当たりは見ない（石の縁は、外からは戻れない向きがある） */ L.h = Math.atan2(q.x - x0, q.z - z0); L.t = .25; L.n++; L.y = q.y; P.slv = 0; return; } }
  if (!(L.t > 0) || osare) { if (tameshi(P, W, x0, z0, y, a, l, 0) || H(p.x - x0, p.z - z0) < l * .5 && !saguru(W, p.x, p.z, y).k /* 壁で止まった */) return iku(); if (osare) { p.x = x0; p.z = z0; L.n++; return; } L.h = a; }
  if (k0 >= 20) { // 滑る床の上に居る：まず高い側へ。一歩が短いので、抜けるまでは印でなく床の高さで選ぶ
    const mo = L.t > 0 && L.su ? L.h : uchi; L.su = 1; P.slv = 0; L.t = .25; L.n++; const g0 = W.ground(x0, z0, y + .6), v = Math.max(l, .07); for (const q of FURE) { const h = mo + q; p.x = x0; p.z = z0; W.move(p, Math.sin(h) * v, Math.cos(h) * v, P.r); if (H(p.x - x0, p.z - z0) > v * .5 && W.ground(p.x, p.z, y + .6) > g0 - .03 && Math.abs(wrap(h - uchi)) < 1.8) { L.h = h; return iku(); } } p.x = x0; p.z = z0; L.su = 0; return; } L.su = 0; L.t = .25; L.n++; let h = L.h; const m = wrap(a - h), l9 = l * Math.max(.65, Math.cos(m)); // 元の向きへは、その先 15cm も空いている時だけ、少しずつ戻す
  if (Math.abs(m) > .02) { const h2 = h + Math.max(-.07, Math.min(.07, m)); if (tameshi(P, W, x0, z0, y, h2, l9, 0, .15)) { L.h = h2; return iku(); } }
  for (const kk of k0 ? [0, k0] : [0]) for (let i = 0; i < FURE.length; i++) { const h2 = h + FURE[i] * L.yoko; if (tameshi(P, W, x0, z0, y, h2, l * Math.max(.65, Math.cos(wrap(a - h2))), kk)) { if (i) { L.h = wrap(h2); if (i % 2 === 0) L.yoko = -L.yoko; } return iku(); } }
  p.x = x0; p.z = z0;
}
/** P.go の、足もとを決める前に呼ぶ。(x1,z1)：自分の動きの前に居た所。ku 今が戦いの場の中か、jibun 自分で歩いているか */
export function fuchi(P, W, x1, z1, dt, ku, jibun) {
  const p = P.pos; L.jb = jibun; L.t = Math.max(0, L.t - dt); 
  if (!ku) { L.ok = 0; return; }
  if (L.ok) { const x2 = p.x, z2 = p.z, ex = x1 - L.x, ez = z1 - L.z, e = H(ex, ez), ox = x2 - x1, oz = z2 - z1; // 押された分（前の一歩の後に、外から動かされた分）と、自分の分
    if (e + H(ox, oz) < 3 && (e > .002 || !jibun)) { const susumu = (dx, dz) => { const n = Math.ceil(H(dx, dz) / .2); for (let i = 0; i < n; i++) ayumu(P, W, dx / n, dz / n); }; p.x = L.x; p.z = L.z; const n0 = L.n; if (e > .03) susumu(ex, ez); else if (e > .002) ayumu(P, W, ex, ez, 1); if (!jibun) susumu(ox, oz); else W.move(p, ox, oz, P.r); if (L.n === n0) { p.x = x2; p.z = z2; } else if (!jibun) { P.slv = 0; if (P.inAir && p.y - W.ground(p.x, p.z, p.y) < .75) { P.inAir = 0; P.fy = undefined; } } /* 縁で止めている間は、滑る速さを溜めず、足が着いている事にする（浮いた扱いのままだと、押した回避が出ず、動けなくなる） */ } }
  L.x = p.x; L.z = p.z; L.y = W.ground(p.x, p.z, p.y); if (P.cn === 'fumi' && P.fu?.s) { L.y = L.b = P.fu.s.y; L.ok = 1; return; } /* 踏ん張っている間は、足の下が空いていても、足場の高さで見る */ const uku = p.y - L.y; if (uku < .75) { L.b = L.y; L.ok = 1; } else if (!L.ok || L.b - L.y > FUKASA) { L.ok = 0; L.b = L.y; } /* 浅い段を落ちている間も、続けて見張る。自分で深く落ちた時は、足が着くまで見ない */
}
