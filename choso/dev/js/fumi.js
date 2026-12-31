// 縁で踏ん張る（docs/33 §14）。立てない急な坂（53度から）や 3m を超える縁へ、歩いて出た時だけ：
//  .5秒は落ちずに踏ん張る。小石がこぼれ、重心が落ちる側へ揺れる。スティックを離すか戻せば、足場へ戻る。落ちる側へ倒し続ければ、.5秒で滑り始める
//  走って飛び出した時・転がった時・打たれた時・宙から着いた時は、今まで通り滑る。坂の上へ倒していれば、登り（climb.js の try）が先に掛かる
import { clip } from './char.js';
import { ST } from './moves.js';
const p = ST.player, { sin, cos, hypot, atan2, min, max } = Math; export const MATSU = .8;
export const UGOKI = { fumi: clip(p, [{ t: .07, yaw: -.10, tw: .10, ln: .26, hy: -.10, sd: .10, R: [-.50, -.06, .22], B: [-.6, .5, .6], L: [.52, .04, .20], fL: [.17, 0, .26, .25], fR: [-.18, 0, -.24, 0], hp: .22, e: 'out' }, { t: .20, ln: -.26, hy: -.20, sd: -.10, R: [-.54, .18, .04], L: [.50, .22, .10], fL: [.17, 0, .28, -.25], hp: .05, e: 'io' }, { t: .34, ln: .08, sd: .10, hy: -.17, R: [-.52, .02, .16], L: [.54, .16, .02], fL: [.17, 0, .28, .1], e: 'io' }, { t: .50, ln: -.14, sd: -.05, R: [-.50, .12, .08], L: [.50, .10, .12], e: 'io' }], { hold: 1, len: 99, esc: .10, two: 0 }) };
/** 立てない坂か。[下りの向き x, z, 勾配] か null（game.js の滑りと同じ決まり） */
export function kyuu(W, x, z) { const e = .5, h = W.raw0(x, z), sx = W.raw0(x + e, z) - W.raw0(x - e, z), sz = W.raw0(x, z + e) - W.raw0(x, z - e), m = hypot(sx, sz) / (2 * e); if (!(m > 1.35)) return null; const a = sx / m / 2, b = sz / m / 2; return (W.raw0(x + a, z + b) - h) > .4 && (h - W.raw0(x - a, z - b)) > .4 ? [-sx / m, -sz / m, m] : null; }
/** 落ちる向きへ、次に立てる所までの深さ m */
const fukasa = (W, s, ux, uz) => { let y = s.y, y0 = s.y, n = 0; for (let q = .5; q < 16; q += .5) { const g = W.ground(s.x + ux * q, s.z + uz * q, y + .3); if (y - g < .6 && s.y - g > 1) { if (++n > 2) break; } else n = 0; y = g; y0 = min(y0, g); } return s.y - y0; };
/** 踏ん張り切れなかった時、縁へ向き直って手を掛ける。s 足場、(ux,uz) 落ちる向き。返り値 P.cl に入れる物、掛けられなければ null。
 *  hook：climb.js の step が毎コマ先に呼ぶ。体を縁の下へ移し（.42秒）、そのまま止まってぶら下がる。スティックを一度離して倒し直すか、倒したままなら 1.25秒（カメラが壁へ向き終える頃）で、普通の登りになる */
export function kake(P, CL, W, s, ux, uz) {
  if (!CL || P.stm < 8 || fukasa(W, s, ux, uz) < 5.5) return null; /* 傷つかずに降りられる高さなら、掛けずに降ろす */ const a = atan2(-ux, -uz); /* 初めは、足の下が空いている所だけを探す。縁のすぐ下が急な土の肩だと、足が土に着いて、手を掛けた次のコマで「着いた」に戻り、いつまでも下りられなかった（大聖堂の下の滝の棚） */ for (const ku of [1, 0]) for (const dy of ku ? [1.35, 1.55, 1.15, 1.9, 2.3] : [1.35, 1.55, 1.15, .95]) for (let q = 0; q < 2.2; q += .06) { const x = s.x + ux * q, z = s.z + uz * q; let y = s.y - dy; const g = W.ground(x, z, s.y + .3); if (ku && g > y - .5) continue; if (g > y) { if (g > s.y - .7) continue; y = g; } const d1 = CL.dist(x, y + 1.15, z, a, 1.25), d0 = CL.dist(x, y + .45, z, a, 1.25); if (min(d1, d0 + .25) < .34) continue; if (min(d1, d0) > .95) break; if (CL.solid(x, y + .9, z) || CL.solid(x, y + 1.6, z)) continue; if (CL.solid(x - ux * (d1 + .06), y + 1.15, z - uz * (d1 + .06)) === 3) return null;
    const x0 = P.pos.x, y0 = P.pos.y, z0 = P.pos.z, f0 = P.face, df = atan2(sin(a - f0), cos(a - f0)), k = { a, ph: 0, t: 0, dx: 0, dy: 0, m: null, leap: 0, y0: y, kt: 0 }; let rel = 0; P.stm -= 5;
    k.hook = (dt, IN, ev) => { k.kt += dt; const t = k.kt, u = min(1, t / .42), h = u * u * (3 - 2 * u), o = 1 - (1 - min(1, u * 1.35)) ** 2; P.pos.set(x0 + (x - x0) * o, y0 + (y - y0) * h * h, z0 + (z - z0) * o); P.face = f0 + df * o; P.stm -= .55 * dt; if (P.stm <= 0) { P.cl = null; P.stm = -12; return 'fall'; } const m = hypot(IN.mx, IN.my); if (m < .15) rel = 1; if (u < 1 || !(ev.leap || m >= .15 && (rel || t > 1.25))) return ''; k.hook = null; P.face = a; return undefined; }; return k; }
  return null;
}
/** 毎コマ、体を動かした後・滑りの前に呼ぶ。1 を返したら、このコマは踏ん張っている（滑らせない）。o：tobi 自分から飛び出した・打たれた、wet 水の深さ、koishi(点, 下りの向き, 初めか) 小石 */
export function fumi(P, dt, d, W, o) {
  const f = P.fu ??= { t: 0, s: null }, end = () => { if (P.cn === 'fumi') { P.c = null; P.cn = ''; P.bl = .18; } }; if (P.dead || P.cl || P.gl || P.swim || !(dt > 0)) { f.t = 0; f.s = null; end(); return 0; }
  const { x, y, z } = P.pos, g = W.ground(x, z, y), made = W._p, dr = y - g, k = !made && dr < .7 && o.wet < .9 ? kyuu(W, x, z) : null, saki = () => { const X = x - f.s.x, Z = z - f.s.z, l = hypot(X, Z) || 1; return y - Math.min(W.ground(x + X / l * .6, z + Z / l * .6, y), W.ground(x + X / l * 1.6, z + Z / l * 1.6, y)); }, fuchi = !k && dr > .7 && !P.inAir && f.s && (dr > 3 || saki() > 3); /* 一歩先まで見て、3m 超の落ち込み */
  if (!k && !fuchi) { if (!P.inAir && dr < .3) { (f.s ??= P.pos.clone()).copy(P.pos); f.t = max(0, f.t - dt * 1.2); f.yk = max(0, (f.yk ?? 0) - dt); } end(); return 0; }
  if (P.slv > 0 || P.inAir || o.tobi || !f.s || hypot(f.s.x - x, f.s.z - z) > 1.3 || f.s.y - y > (k ? .9 : 9) || y - f.s.y > .9 || f.t >= MATSU) { end(); return 0; }
  let ux, uz; if (k) { ux = k[0]; uz = k[1]; } else { ux = x - f.s.x; uz = z - f.s.z; const l = hypot(ux, uz) || 1; ux /= l; uz /= l; }
  const dn = d ? d.m * (sin(d.a) * ux + cos(d.a) * uz) : 0, hajime = P.cn !== 'fumi'; if (k && hajime && d && dn <= .45 && (f.yk ?? 0) < .7) { f.yk = (f.yk ?? 0) + dt; P.pos.x -= ux * 1.8 * dt; P.pos.z -= uz * 1.8 * dt; P.pos.y = W.ground(P.pos.x, P.pos.z, P.pos.y); P.slv = 0; return 1; } /* 縁に沿って歩く人は止めない。足もとを山側へ寄せるだけ（0.7秒まで） */ if (hajime) { P.play('fumi'); f.n = 0; } if (d && dn <= .3) f.t = max(0, f.t - dt); else if (dn > .3) f.t += dt;
  if (f.t >= MATSU && fukasa(W, f.s, ux, uz) >= (o.asai ?? 5.5)) f.t = MATSU - .01; /* 落ちて傷つく高さでは、押し続けても落とさない。跳べば落ちられる。島の登りの道の上（asai 2.2）では、浅い段も落とさない：続けて落ちて、10m 下まで行っていた（docs/112 六人目） */
  if (dn > .3) f.oriru = () => { const c = o.kake?.(f.s, ux, uz); if (!c) return 0; end(); f.t = 0; P.cl = c; P.sp = 0; P.vx = P.vz = 0; P.yv = 0; P.inAir = 0; P.fy = undefined; P.slv = 0; return 1; }; /* 勝手に縁へ掴まらない。札「伝って下りる」を押した時だけ（game.js の near1） */ f.oT = .3;
  const q = dn > .3 ? fuchi ? .08 : .16 : -.18, tx = f.s.x + ux * q, tz = f.s.z + uz * q, ex = tx - P.pos.x, ez = tz - P.pos.z, l = hypot(ex, ez), v = min(1, (dn > .3 ? 1.6 : 2.4) * dt / max(l, 1e-4)); P.pos.x += ex * v; P.pos.z += ez * v; { const gy = W.ground(P.pos.x, P.pos.z, max(f.s.y, y)); P.pos.y = gy < f.s.y - .9 ? f.s.y : gy; } P.sp = 0; P.vx = P.vz = 0; P.yv = 0; P.ma = undefined; P.fy = undefined; P.slv = 0;
  if ((f.n -= dt) <= 0) { f.n = .085; o.koishi?.({ x: P.pos.x + ux * .25, y: P.pos.y + .05, z: P.pos.z + uz * .25 }, ux, uz, hajime); } return 1;
}
