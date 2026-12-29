// 受けられない技の溜めを、音なしでも見て分からせる（docs/33 §15）
//  人でない体：1割ふくらんで震え、当たる .25秒前にぴたりと止まる。人の体は uke.js の sugata が姿で見せているので、ここではふくらませない
//  どの体でも：足もとへ砂や水が引き寄せられ、止まる時に一緒に止む。粒は FX.add（土台が替わっても、呼び方は同じ）
import { ukeru } from './uke.js';
const { sin, cos, min, max, PI } = Math, ss = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
export const TOMARU = .25, NAGASA = .90, FUKURE = .10; // 止まる秒、溜めを見せる長さ、ふくらむ割合
/** 今の技の、まだ当たっていない「受けられない判定」の始まり。無ければ -1 */
export const tsugi = f => { const c = f.c; if (!c || f.dead) return -1; for (const h of [c.hit, c.hit2]) if (h && f.t < h[0] && !ukeru(c, h)) return h[0]; return -1; };
/** 生きている敵ごとに、体を動かした後で毎コマ呼ぶ。far 主人公までの距離、yaw カメラの向き、wet(点) 水の深さ */
export function tame(f, dt, W, FX, yaw, far, wet, rnd) {
  const b = f.body, O = b?.h?.root ? [b.h.root, b.r.root] /* 馬に乗る者 */ : b?.root?.scale ? [b.root] : null; if (!O) return; const h = f.hid ? -1 : tsugi(f), u = h < 0 ? 0 : ss((f.t - max(.05, h - NAGASA)) / .45), tomaru = h > 0 && f.t > h - TOMARU, hito = f.sgT !== undefined, q0 = f.tmQ ?? 0, q = f.tmQ = h > 0 ? u : max(0, q0 - dt / .10); /* 打つ瞬間に、しぼむ */
  if (!hito && (q > 0 || q0 > 0)) { f.tm0 ??= O.map(o => o.scale.clone()); f.tmT = (f.tmT ?? 0) + dt; const k = q * FUKURE, a = tomaru || h < 0 ? 0 : .016 * (f.h ?? 1.8) * q * (sin(f.tmT * 83) + .6 * sin(f.tmT * 131)) * .6; O.forEach((o, i) => { const s = f.tm0[i]; o.scale.set(s.x * (1 + k), s.y * (1 + k * .7), s.z * (1 + k)); if (i) o.position.y += (o.position.y - f.pos.y) * k * .7; /* 鞍が上がった分、乗り手も上がる */ o.position.x += cos(yaw) * a; o.position.z -= sin(yaw) * a; o.updateMatrixWorld(true); }); }
  if (h < 0 || tomaru || u < .1 || far > 18 || !(dt > 0)) return; f.tmP = (f.tmP ?? 0) + dt * 60 * u; for (; f.tmP >= 1; f.tmP--) { const a = rnd(0, 2 * PI), r = (f.r ?? .4) + rnd(1.0, 1.9), x = f.pos.x + sin(a) * r, z = f.pos.z + cos(a) * r, L = rnd(.26, .38), g = W.ground(x, z, f.pos.y + 1); if (Math.abs(g - f.pos.y) > 1.2) continue; const d = wet({ x, y: g, z }), p = { x, y: g + max(0, d) + .04, z }, v = { x: -sin(a) * r * .8 / L, y: rnd(.25, .8), z: -cos(a) * r * .8 / L }; FX.add(p, v, d > .05 ? [.70, .78, .80, .6] : FX.iro ? [...FX.iro(p), .7] : [.30, .26, .20, .6], rnd(.035, .075), L, 0, .6, .05); }
}
