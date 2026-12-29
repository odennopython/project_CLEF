// 打たれ方と倒れ方（docs/33 §11）。刃の進む向きと相手の向きから、その一撃だけのひるみ・死を作る
//  game.js の hurtFoe が mark() で一撃の向きを書き、いつもの f.play('s_hurt' など) の後に kae() で姿だけを差し替える。
//  動きの名（f.cn）と長さは元のままなので、ひるみの長さ・割り込み・組の決まりは変わらない。差し替えるのは、moves の hurt()・die() が印（uke・shi）を付けた動きだけ
import * as THREE from 'three'; import { clip, pose, K } from './char.js';
const I = Object.fromEntries(K.map((k, i) => [k, i])), { sin, cos, abs, atan2, hypot, PI, max, min } = Math, wrap = a => atan2(sin(a), cos(a)), L3 = (a, b, k) => a + (b - a) * k;
/** 一撃の向きを書く。sv 刃の進む向き、d 遊び手から相手への向き（どちらも世界の座標）、lv 三段、T 今の時刻。f.oshi があれば（矢・波）その向き、f.osu は武器が押す m */
export function mark(f, sv, d, lv, T) {
  let x = sv.x * .85 + d.x * .5, z = sv.z * .85 + d.z * .5; if (f.oshi !== undefined) { x = sin(f.oshi); z = cos(f.oshi); f.oshi = undefined; } const l = hypot(x, z) || 1; x /= l; z /= l;
  const c = cos(f.face), s = sin(f.face), a = atan2(.7 * d.x + .3 * sv.x, .7 * d.z + .3 * sv.z);
  f.uk = { T, lx: x * c - z * s, lz: x * s + z * c, dy: sv.y, w: hypot(sv.x, sv.z), fr: -(d.x * s + d.z * c) >= -.2 ? 1 : -1, a, i: atan2(x, z), lv, m: f.osu ?? 0, kn: f.c?.open && f.t > .2 ? 1 : 0 }; f.osu = undefined; return f.uk;
}
// ---------- ひるみ ----------
function hurtV(c0, u) {
  const r = c0.ks[c0.ks.length - 1].p, g = k => r[I[k]], a = [.85, 1, 1.25][u.lv], { lx, lz } = u, ch = max(0, -u.dy - .35) * 1.3, sf = u.fr, L = c0.len * (u.low ? 1.3 : 1), up = max(0, u.dy - .3);
  // 押された側の足が一歩出る。左右へ押されたらその側、前後なら前後の足
  const sl = lx > 0 ? 1 : 0, side = abs(lx) > abs(lz), st = side ? sl : lz > 0 ? (g('lz') > g('rz') ? 0 : 1) : (g('lz') > g('rz') ? 0 : 1), fk = st ? 'fL' : 'fR', p0 = st ? 'l' : 'r', q = [g(p0 + 'x') + lx * .20 * a, 0, g(p0 + 'z') + lz * .30 * a, g(p0 + 'p') * .5]; if (st) q[0] = max(q[0], .04); else q[0] = min(q[0], -.04);
  const body = k => ({ ln: g('ln') * (1 - .35 * k) + (lz * .56 * a + ch * .28 - up * .35) * k, sd: g('sd') * (1 - k) - lx * .66 * a * k, tw: L3(g('tw'), lx * sf * .80 * a, k), yaw: g('yaw') + lx * sf * .26 * a * k, hx: g('hx') + lx * .05 * a * k, hz: g('hz') + lz * .07 * a * k, hy: g('hy') - (.04 + .10 * ch) * k, hh: g('hh') * (1 - k) - lx * sf * .55 * a * k, hp: g('hp') * (1 - k) + (-lz * .30 * a + ch * .40 - up * .4) * k, two: 0,
    R: [L3(g('Rx'), -.44 - lx * .16, k), L3(g('Ry'), -.16 + .10 * a - ch * .1, k), L3(g('Rz'), .06 - lz * .24, k)], L: [L3(g('Lx'), .44 - lx * .16, k), L3(g('Ly'), -.12 + .10 * a - ch * .1, k), L3(g('Lz'), .08 - lz * .24, k)] });
  const c = clip(r, [{ t: .07, ...body(1), [fk]: [L3(g(p0 + 'x'), q[0], .5), .07, L3(g(p0 + 'z'), q[2], .5), .2], e: 'out' }, { t: .19, ...body(.82), [fk]: q, e: 'out' }, { t: max(.30, L * .56), ...body(.34), [fk]: q, e: 'io' }, { t: L }], { mv: c0.mv, uke: 1, ty: side ? (lx > 0 ? '左へ' : '右へ') : lz > 0 ? '前へ' : '後ろへ' }); c.ks[3].p = r; if (c0.uke === 2) { const q = { ...c0, ks: [{ ...c.ks[0], t: .08 }, ...c0.ks], uke: 0, ty: '膝へ' }; return q; } return c;
}
// ---------- 死 ----------
// 倒れた姿。roll は体ごとの倒れで、軸は body.ra（倒れる向きへ回す）。o は倒れる向き（体の座標）、腰と足をその側へ .36m 寄せると地面に着く
const lieB = (ox, oz) => ({ roll: -PI / 2, hx: ox * .33, hz: oz * .33, hy: -.03, ln: .05, tw: .06, yaw: 0, sd: 0, hp: -.10, two: 0, fL: [.17 + ox * .36, .03, oz * .37, .5], fR: [-.14 + ox * .30, .17, oz * .25, .2], R: [-.50, .10, -.12], L: [.46, -.20, -.12], B: [-.9, .3, -.1] });
const lieF = (ox, oz) => ({ roll: PI / 2, hx: ox * .31, hz: oz * .31, hy: -.04, ln: .04, tw: .16, yaw: .06, sd: .08, hp: -.05, two: 0, fL: [.17 + ox * .36, .02, oz * .40, 1.15], fR: [-.13 + ox * .36, .16, oz * .33, 1.0], R: [-.40, .26, .14], L: [.38, -.08, .18], B: [.9, .3, .1] });
const lieS = g => ({ roll: PI / 2, hx: g * .31, hz: -.03, hy: -.05, ln: .30, tw: g * .12, yaw: g * .10, sd: 0, hp: .20, two: 0, ...(g > 0 ? { fL: [.40, .03, -.04, .5], fR: [.34, .12, .20, .4], L: [.17, .20, .30], R: [.06, -.16, .40] } : { fR: [-.40, .03, -.04, .5], fL: [-.34, .12, .20, .4], R: [-.17, .20, .30], L: [-.06, -.16, .40] }), B: [-g * .3, .2, .9] });
const KNEEL = { hy: -.44, ln: .24, yaw: 0, tw: .06, sd: 0, roll: 0, hx: 0, hz: 0, two: 0, fL: [.14, .03, -.25, 1.0], fR: [-.14, .03, -.31, 1.0], R: [-.32, -.44, .16], B: [-.2, -.5, .85], L: [.30, -.44, .20] };
let lastTy = '', lastN = 0;
function dieV(c0, f, u) {
  const r = f.st, g = k => r[I[k]], { lx, lz, fr } = u, fi = atan2(lx, lz), side = abs(lx) > .74, back = !side && lz < 0, G = lx > 0 ? 1 : -1, fly = (u.lv === 2 || u.m >= 1.3) && !u.kn, ch = u.dy < -.72; let ty = u.kn ? '膝のまま' : fly ? '飛ぶ' : ch ? '膝から' : side ? '横転' : back ? '後ろ' : '前';
  if (!fly && !u.kn && ty === lastTy && lastN >= 1) ty = ty === '膝から' ? (side ? '横転' : back ? '後ろ' : '前') : '膝から'; lastN = ty === lastTy ? lastN + 1 : 0; lastTy = ty; // 同じ倒れ方を三人続けない
  const hit = { ln: g('ln') + lz * .60 + (ch ? .25 : 0), sd: -lx * .46, tw: lx * fr * .85, yaw: g('yaw') + lx * fr * .3, hp: -lz * .35 + (ch ? .4 : 0), hh: -lx * fr * .5, hy: -.10, hx: lx * .08, hz: lz * .08, two: 0, R: [-.46 - lx * .16, -.02, .08 - lz * .26], L: [.46 - lx * .16, .02, .10 - lz * .26], B: [-.4, .7, .5], e: 'out' };
  const ks = []; let ra = 0, mv = [0, .5, .35], mv2; const ox = sin(fi), oz = cos(fi), lie = () => { if (side) { ra = fi; return lieS(G); } if (back) { ra = wrap(fi - PI); return lieB(ox, oz); } ra = fi; return lieF(ox, oz); };
  if (ty === '膝から' || ty === '膝のまま') { // 崩れて、間があって、倒れる。後ろへは倒れず、膝の開く側へ
    const b0 = ty === '膝のまま' ? -.62 : 0, wx = side ? G : back ? (G) : ox, sd = side || back; ra = sd ? G * PI / 2 : fi; const E = sd ? lieS(G) : lieF(ox, oz); mv = [0, .3, b0 ? .06 : .18];
    if (!b0) ks.push({ t: .09, ...hit }, { t: .26, ...hit, ln: hit.ln * .6 + .1, hy: -.20, R: [-.36, -.36, .16], L: [.34, -.34, .20], e: 'io' }); else ks.push({ t: .10, ...KNEEL, ln: .24 + lz * .35, sd: -lx * .3, hp: -lz * .4, e: 'out' });
    ks.push({ t: .66 + b0 * .6, ...KNEEL, hp: .10, e: 'q' }, { t: 1.22 + b0, ...KNEEL, ln: .34, hp: .50, hh: wx * .2, sd: -wx * .06, e: 'io' }, { t: 1.62 + b0, ...KNEEL, ...E, roll: 1.0, hy: -.30, hx: E.hx * .6, hz: E.hz * .6, hp: .4, hh: 0, e: 'in' }, { t: 1.78 + b0, ...E, hp: -.1, hh: G * .2, e: 'lin' }, { t: 2.0 + b0, ...E, hh: G * .5, e: 'out' });
  } else {
    const E = lie(), s = back ? -1 : 1, k = side ? (lx > 0 ? 'L' : 'R') : back ? 'R' : 'L', q = k === 'L' ? [.14 + lx * .28, 0, g('lz') + lz * .42, 0] : [-.14 + lx * .28, 0, g('rz') + lz * .42, 0], arm = side ? {} : back ? { R: [-.48, .10, .30], L: [.46, .16, .34] } : { R: [-.26, .16, .44], L: [.28, .20, .44] };
    if (fly) { const go = min(1.35, max(.35, 1.75 - abs(u.m))); mv = [0, .46, go]; mv2 = [.46, .80, .25]; ks.push({ t: .06, ...hit, ln: hit.ln + lz * .15, e: 'out' }, { t: .24, ...hit, roll: s * .75, hy: .10, hx: ox * .12, hz: oz * .12, fL: [.16, .16, g('lz') - lz * .10, .5], fR: [-.16, .20, g('rz') - lz * .10, .6], ...arm, e: 'out' }, { t: .46, ...E, hp: s < 0 ? .25 : -.35, R: [-.52, .06, back ? .20 : -.04], L: [.50, .10, back ? .24 : -.02], e: 'in' }, { t: .55, ...E, hx: E.hx * .72, hz: E.hz * .72, ln: E.ln + (back ? .16 : -.10), e: 'out' }, { t: .68, ...E, e: 'in' }, { t: 1.0, ...E, hh: G * .55, R: [E.R[0], E.R[1] - .10, E.R[2]], e: 'io' }); }
    else ks.push({ t: .09, ...hit, e: 'out' }, { t: .34, ...hit, ln: hit.ln * .8, roll: s * .26, hy: -.13, ['f' + k]: q, ...arm, e: 'io' }, { t: .62, ...hit, ...E, roll: s * 1.0, hy: -.22, hx: E.hx * .55, hz: E.hz * .55, ['f' + k]: [q[0], .04, q[2], .3], ln: back ? -.05 : .20, ...arm, e: 'in' }, { t: .76, ...E, hp: back ? .30 : -.30, ...arm, e: 'lin' }, { t: .86, ...E, hx: E.hx * .86, hz: E.hz * .86, e: 'out' }, { t: .96, ...E, e: 'in' }, { t: 1.30, ...E, hh: G * .55, e: 'io' });
  }
  const c = clip(pose(r, {}), ks, { hold: 1, len: 99, shi: 1, ty, mv, mv2 }); f.body.ra = ra; return c;
}
/** いま始まった動きが、印つきのひるみ・死なら、この一撃の姿へ差し替える。崩れ（uke:2）は、打たれた向きの一コマを頭に足してから膝へ */
export function kae(f, T) { const u = f.uk, c = f.c; if (!u || !c || f.t > 0 || T - u.T > .05 || !f.body?.w) return; if (c.uke) { u.low = c.uke === 1 && f.pz > 0 && f.poise < f.pz * .35; f.c = hurtV(c, u); u.c = f.c; } else if (c.shi && !f.calm && !f.laid) { f.c = dieV(c, f, u); u.c = f.c; } }
/** 死んだ体を動かす：一撃の向きへ流れ、縁の先なら落ちる */
export function nagare(f, dt, W) { if (!(dt > 0) || f.under) return; const u = f.uk, c = f.c, on = u && u.c === c; let x = 0, z = 0; if (on && f.t < .85) { const v = f.mvs(dt); x = sin(u.i) * v; z = cos(u.i) * v; } const p = f.pushed; if (p) { const k = 1 - Math.exp(-dt / .09); x += p.x * k / dt; z += p.z * k / dt; p.x *= 1 - k; p.z *= 1 - k; if (hypot(p.x, p.z) < .01) f.pushed = null; } if (x || z || f.tome && (f.tome.x || f.tome.z) || f.dt < 6 && f.pos.y - W.ground(f.pos.x, f.pos.z, f.pos.y) > .03) f.go(dt, x, z); }
// ---------- 急な坂を滑り落ちる・高い所から落ちる ----------
// この世界の崖は、切り立った段でなく 55〜75度の坂が多い。打たれて（押されて）そこへ出た者は、立ち直れずに下まで滑る
const oka = (W, f) => { const e = .35, { x, z } = f.pos, y = f.pos.y + .6, a = (W.ground(x - e, z, y) - W.ground(x + e, z, y)) / (2 * e), b = (W.ground(x, z - e, y) - W.ground(x, z + e, y)) / (2 * e); return [a, b, hypot(a, b)]; };
/** 毎コマ呼ぶ（生きている敵も、死んだ体も）。打たれてから 1.5秒の間だけ坂を見る。滑り終えたら f.onFall に、落ちた高さの6割を渡す */
export function suberi(f, dt, W, T) {
  let s = f.sb; if (!s && !(f.uk && T - f.uk.T < 1.5) || f.air || f.under || f.boss || !(dt > 0)) return; if (!s && f.hi?.role === 'round') return; if (f.pos.y - W.ground(f.pos.x, f.pos.z, f.pos.y) > .6) { f.sb = null; return; } /* 宙に居る間は go に任せる */ const [a, b, k] = oka(W, f);
  if (!s) { if (k < 1.35 || k > 12 || f.pos.y - W.ground(f.pos.x + a / k, f.pos.z + b / k, f.pos.y + .3) < .8) return; /* 1m 先が本当に下っている時だけ。壁や崖の足もとに立つ者（傾きは急でも、下は平ら）を滑らせると、一太刀で必ず崩れて致命になる */ s = f.sb = { v: 1.2, y: f.pos.y, x: a / k, z: b / k, t: 0 }; if (!f.dead && !f.c?.open) { f.poise = f.pz; f.comb = []; f.play('b_stag'); } }
  s.t += dt; if (k > .9) { s.v = min(8, s.v + 9.8 * min(1, k * .55) * dt); s.x = L3(s.x, a / k, .2); s.z = L3(s.z, b / k, .2); } else s.v *= Math.exp(-5 * dt); if (!f.dead && f.c?.open) { f.open = 1; f.t = min(f.t, .9); }
  const x0 = f.pos.x, z0 = f.pos.z; W.move(f.pos, s.x * s.v * dt, s.z * s.v * dt, f.r); const g = W.ground(f.pos.x, f.pos.z, f.pos.y); if (f.pos.y - g < .6) f.pos.y += (g - f.pos.y) * min(1, dt * 30); if (hypot(f.pos.x - x0, f.pos.z - z0) < s.v * dt * .2) s.v *= .6;
  if (s.v < .9 || s.t > 6) { f.sb = null; if (f.uk) f.uk.T = -9; const h = (s.y - f.pos.y) * .6; if (h > 1) f.onFall?.(h, 1); }
}
/** 着いた時に呼ぶ。h 落ちた高さ m。返り値：{dm 痛み, k 'hiza' 膝をつく・'shi' 死ぬ} か null。自分から飛び降りた者（hi.role 'down'）は 6m まで傷つかない */
export function ochi(f, h) { if (f.air || f.under || h < 3) return null; if (h > 40) h = 40; const nushi = f.boss || f.chief || f.who, self = f.hi?.role === 'down'; if (self && h < 6.5) return null; let dm = max(0, h - 3) * .12 * f.max, k = h > 12 ? 'shi' : h > 6 ? 'hiza' : ''; if (nushi) { dm = min(dm, max(0, f.hp - 1), f.max * .15); k = h > 6 ? 'hiza' : ''; } return { dm, k }; }
// ---------- のけぞりの上乗せ（docs/40 §9）：崩れない相手・受けた相手も、打たれたその1コマ目から、刃の進む側へ体が折れる ----------
// 見た目だけ。技の進みと刃の当たりを決め終えた後で骨を傾け、次のコマの頭で足もとの傾きを戻す（nkModosu）。止めの間は折れたまま固まり、解けたら揺れ戻る
const NA = new THREE.Vector3(), NQ = new THREE.Quaternion(), NP = new THREE.Quaternion(), UP_ = [.05, .075, .10], OR_ = [.17, .26, .36], KUBI = [.15, .24, .34];
/** 打たれた時に一度。d 遊び手から相手への向き、sv 刃の進む向き、lv 三段、g 強さ（受けた時は .8） */
export function nkOsu(f, d, sv, lv, g = 1) {
  if (!f.body?.b) return; const l = hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l, dn = min(1, max(0, -sv.y - .35) * 1.6), up = max(0, sv.y - .4); const x = sv.x * .9 + dx * .5, z = sv.z * .9 + dz * .5, q = hypot(x, z) || 1; /* 打ち下ろしは、崩れない相手なら頭が下へ折れる（bx,bz）。ひるむ相手は、ひるみの姿と同じ向きへ */
  f.nk = { x: x / q, z: z / q, bx: x / q * (1 - dn) - dx * dn, bz: z / q * (1 - dn) - dz * dn, lv, g: g * (f.boss ? .75 : 1) * (1 + up * .3), k: f.nk ? f.nk.k * .4 : 0, v: 0, w: 2 * PI * 2.5 / Math.sqrt(max(.8, min(1.6, f.sc ?? 1))) };
}
const NAMAE = [['spine', .4], ['chest', .6], ['thorax', .6], ['neck', 0], ['head', 0]];
export function nkNokoru(f, dt) {
  const n = f.nk; if (!n) return; const o = f.body?.root; if (!o || !(dt > 0)) return; if (!o.quaternion) { f.nk = null; return; } /* 馬に乗る者の体は、一つの向きを持たない */
  if (f.hs > 0) { n.k += (1 - n.k) * (1 - Math.exp(-dt / .016)); n.v = 0; } else { const s = max(1, Math.ceil(dt / .009)), h = dt / s; for (let i = 0; i < s; i++) { n.v += (-n.w * n.w * n.k - .62 * n.w * n.v) * h; n.k += n.v * h; } if (abs(n.k) < .012 && abs(n.v) < .2) { f.nk = null; return; } }
  const c = f.c, g = n.g * n.k * (f.dead ? .35 : c?.uke || c?.shi || f.open ? .45 : c?.hit || c?.shoot || c?.cast ? .5 /* 技の間は半分：揺れるが、止まらない */ : 1), B = f.body.b, own = c?.uke || c?.shi; if (own) NA.set(n.z, 0, -n.x); else NA.set(n.bz, 0, -n.bx).normalize();
  for (const [b, r] of NAMAE) { const j = B[b]; if (!j?.parent) continue; const a = g * (r ? OR_[n.lv] * r : KUBI[n.lv] * .5); j.parent.getWorldQuaternion(NP); j.quaternion.premultiply(NP).premultiply(NQ.setFromAxisAngle(NA, a)).premultiply(NP.invert()); }
  if (!f.dead) { o.quaternion.premultiply(NQ.setFromAxisAngle(NA, g * UP_[n.lv])); n.r = 1; } o.updateMatrixWorld(true);
}
export function nkModosu(f) { if (f.nk?.r || f.nr) { const r = f.body?.root?.rotation; if (r) r.x = r.z = 0; f.nr = f.nk ? 1 : 0; } }
