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
  const r = c0.ks[c0.ks.length - 1].p, g = k => r[I[k]], kt = u.kt ?? 1, a = [.85, 1, 1.25][u.lv] * kt, { lx, lz } = u, bu = u.bu, AT = bu === 'atama', AS = bu === 'ashi', kD = AT ? .32 : AS ? .12 : 1, kA = AS ? .35 : 1, kH = AT ? -1.9 /* 頭を打たれたら頭が先に飛び、胴を打たれたら頭は残る */ : AS ? .5 : 1, nj = (u.nj ?? 0) * [.22, .32, .46][u.lv] * kt * (AT ? .4 : 1), oc = AS ? [.17, .22, .27][u.lv] * kt : 0, ch = max(0, -u.dy - .35) * 1.3 * kt, sf = u.fr, L = c0.len * (u.low ? 1.3 : 1), up = max(0, u.dy - .3);
  // 押された側の足が一歩出る。左右へ押されたらその側、前後なら前後の足
  const sl = lx > 0 ? 1 : 0, side = abs(lx) > abs(lz), st = AS && u.sg ? (u.sg > 0 ? 0 : 1) /* 脚を打たれたら、残った足で受ける */ : side ? sl : lz > 0 ? (g('lz') > g('rz') ? 0 : 1) : (g('lz') > g('rz') ? 0 : 1), fk = st ? 'fL' : 'fR', p0 = st ? 'l' : 'r', q = [g(p0 + 'x') + lx * .20 * a, 0, g(p0 + 'z') + lz * .30 * a, g(p0 + 'p') * .5]; if (st) q[0] = max(q[0], .04); else q[0] = min(q[0], -.04);
  const body = k => ({ ln: g('ln') * (1 - .35 * k) + (lz * .56 * a * kD + ch * .28 - up * .35 * kt + oc * 1.1) * k, sd: g('sd') * (1 - k) - lx * .66 * a * kD * k - (u.sg ?? 0) * oc * .9 * k, tw: L3(g('tw'), lx * sf * .80 * a * kD, k) + nj * k, yaw: g('yaw') + lx * sf * .26 * a * k, hx: g('hx') + lx * .05 * a * k, hz: g('hz') + lz * .07 * a * k, hy: g('hy') - (.04 * kt + .10 * ch + oc) * k, hh: g('hh') * (1 - k) - lx * sf * .55 * a * kH * k - nj * .6 * k, hp: g('hp') * (1 - k) + (-lz * .30 * a * kH + ch * (AT ? .65 : AS ? .2 : .40) - up * .4 * kt) * k, two: 0,
    R: [L3(g('Rx'), -.44 - lx * .16, k * kA), L3(g('Ry'), -.16 + .10 * a - ch * .1, k * kA), L3(g('Rz'), .06 - lz * .24, k * kA)], L: [L3(g('Lx'), .44 - lx * .16, k * kA), L3(g('Ly'), -.12 + .10 * a - ch * .1, k * kA), L3(g('Lz'), .08 - lz * .24, k * kA)] });
  const c = clip(r, [{ t: .07, ...body(1), [fk]: [L3(g(p0 + 'x'), q[0], .5), .07, L3(g(p0 + 'z'), q[2], .5), .2], e: 'out' }, { t: .19, ...body(.82), [fk]: q, e: 'out' }, { t: max(.30, L * .52), ...body(.34), [fk]: q, e: 'io' }, { t: max(.38, L * .80), ...body(.10), hy: g('hy') - (.06 * a + .4 * oc), hp: g('hp') + .07 * a, e: 'io' } /* 戻る前に、重みが一度沈む */, { t: L }], { mv: c0.mv, uke: 1, ty: side ? (lx > 0 ? '左へ' : '右へ') : lz > 0 ? '前へ' : '後ろへ' }); c.ks.at(-1).p = r; if (c0.uke === 2) { const q = { ...c0, ks: [{ ...c.ks[0], t: .08 }, ...c0.ks], uke: 0, ty: '膝へ' }; return q; } return c;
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
    // 膝が落ちて重みが沈み、小さく返り、そのまま崩れ続けて倒れる。途中で止まらない（前は膝をついた姿で半秒止まり、急に地面に居た）
    const t9 = t => b0 ? t - .34 : t, A9 = { R: [-.30, -.54, .24], L: [.27, -.54, .27] }; ks.push({ t: t9(.52), ...KNEEL, hy: -.40, ln: .28, hp: .06, e: 'in' }, { t: t9(.61), ...KNEEL, hy: -.485, ln: .42, hp: .34, e: 'out' }, { t: t9(.70), ...KNEEL, hy: -.45, ln: .40, hp: .32, sd: -wx * .05, e: 'io' }, { t: t9(1.02), ...KNEEL, ...A9, hy: -.48, ln: .72, hp: .55, hh: wx * .22, sd: -wx * .20, roll: .16 * Math.sign(E.roll), e: 'lin' } /* 止まらずに、うなだれ続ける */, { t: t9(1.32), ...KNEEL, ...E, roll: 1.02, hy: -.30, hx: E.hx * .6, hz: E.hz * .6, ln: .52, hp: .48, hh: 0, e: 'in' } /* 上体は、寝るまで起き直さない */, { t: t9(1.43), ...E, hp: -.12, hh: G * .2, e: 'lin' }, { t: t9(1.52), ...E, roll: E.roll * .955, hh: G * .3, e: 'out' }, { t: t9(1.64), ...E, hh: G * .38, e: 'in' }, { t: t9(2.0), ...E, hh: G * .55, e: 'io' });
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
  f.nk = { x: x / q, z: z / q, bx: x / q * (1 - dn) - dx * dn, bz: z / q * (1 - dn) - dz * dn, lv, g: g * (f.boss ? .75 : 1) * (1 + up * .3), k: f.nk ? max(0, f.nk.k) * .4 : 0, v: 0, w: 2 * PI * 2.5 / Math.sqrt(max(.8, min(1.6, f.sc ?? 1))), ag: 0, hd: 0, hv: 0, ud: 0, uv: 0, hn: max(-1, min(1, (dx * sv.z - dz * sv.x) * 1.1)) /* 刃の横の向き：右から斬れば右肩から、左からなら左肩から回る */ };
}
// 当たった所と、相手の硬さ（docs/94 §6）。nkOsu のすぐ後に呼ぶ。骨の配分・ねじれ・腰の落ちを、この一撃だけの物に替える
//  所：atama 頭が弾けて胴は遅れる ／ dou 打たれた側の肩が奥へ回り、頭は残る ／ ashi 打たれた側の腰が落ち、膝が折れる
//  硬さ：niku 折れる ／ kata 折れずに、体ごと小さく速く震える ／ oo（大物）打たれた所だけが少し沈む ／ tate 盾の腕だけが押し込まれ、足を残して下がる
const BU = { atama: [['spine', .05], ['chest', .12], ['thorax', .12], ['neck', .40, 1], ['head', .55, 1]], dou: [['spine', .4], ['chest', .6], ['thorax', .6], ['neck', .10, 1], ['head', .12, 1]], ashi: [['spine', .35], ['chest', .30], ['thorax', .30], ['neck', .2, 1], ['head', .1, 1]] };
const KATA9 = { niku: [1, 1.35, 1, .8, 1, 1], kata: [.18, .25, 1.5, 1.15, 1.5, .85], oo: [.32, .45, .5, .1, .85, 1.3], tate: [.12, .20, .5, 1, 1.35, 1.1] }; // [胴の折れ, ねじれ, 体ごとの傾き, 足を残して下がる, 揺れの速さ, 揺れの収まり]
const OTI = [.085, .120, .160], NEJI = [.16, .25, .36], SAGARU = [.035, .060, .095], A1 = new THREE.Vector3(), A2 = new THREE.Vector3(), A3 = new THREE.Vector3(), A4 = new THREE.Vector3(), A5 = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
/** at 当たった点、d 遊び手から相手への向き、ka 硬さ、om 得物の重さと握り（1 が両手でない直剣） */
export function nkTokoro(f, at, d, ka, om = 1) {
  const n = f.nk, u = f.uk, b = f.body?.b; if (!n || !b?.neck || !b.hips || !at) return null; const sc = f.sc ?? 1, hp = A1.setFromMatrixPosition(b.hips.matrixWorld), nk = A2.setFromMatrixPosition(b.neck.matrixWorld), c = cos(f.face), s = sin(f.face), rx = at.x - (hp.x + nk.x) / 2, rz = at.z - (hp.z + nk.z) / 2;
  const bu = at.y > nk.y - .03 * sc ? 'atama' : b.thighL && at.y < hp.y - .06 * sc ? 'ashi' : 'dou', sd = max(-1, min(1, (rx * c - rz * s) / (.16 * sc))), sg = abs(sd) < .25 ? (u?.lx ?? 0) > 0 ? -1 : 1 : sd > 0 ? 1 : -1 /* 1：相手の左。真ん中なら、刃の来た側 */, q = hypot(rx, rz) || 1, nj = max(-1, min(1, (rz * n.x - rx * n.z) / max(.16 * sc, q) * 1.25)), K = KATA9[ka] ?? KATA9.niku;
  n.bu = bu; n.sg = sg; n.nj = max(-1.25, min(1.25, nj + (n.hn ?? 0) * .75)); n.K = K; n.ka = ka; n.dx = d.x; n.dz = d.z; n.w *= K[4]; n.ze = .62 * K[5]; n.g *= max(.8, min(1.35, om)); if (u) { u.bu = bu; u.sg = sg; u.nj = nj; u.kt = ka === 'niku' ? 1 : ka === 'oo' ? .4 : .22; } return bu;
}
const mawasu = (j, ax, a) => { j.parent.getWorldQuaternion(NP); j.quaternion.premultiply(NP).premultiply(NQ.setFromAxisAngle(ax, a)).premultiply(NP.invert()); }, muku = (j, a, b) => { j.parent.getWorldQuaternion(NP); j.quaternion.premultiply(NP).premultiply(NQ.setFromUnitVectors(a.normalize(), b.normalize())).premultiply(NP.invert()); j.updateMatrixWorld(true); };
// 足を元の所に残したまま、動いた腰から脚を解き直す。膝は前と、打たれた向きへ
const ASI = { L: { f: new THREE.Vector3(), k: new THREE.Vector3(), q: new THREE.Quaternion() }, R: { f: new THREE.Vector3(), k: new THREE.Vector3(), q: new THREE.Quaternion() } };
const asiOku = b => { for (const s in ASI) { const o = ASI[s]; o.f.setFromMatrixPosition(b['foot' + s].matrixWorld); o.k.setFromMatrixPosition(b['shin' + s].matrixWorld); b['foot' + s].getWorldQuaternion(o.q); } };
const asiToku = (b, f, n, g) => { for (const s in ASI) { const o = ASI[s], T9 = b['thigh' + s], S9 = b['shin' + s], F9 = b['foot' + s], h = A1.setFromMatrixPosition(T9.matrixWorld), k = A2.setFromMatrixPosition(S9.matrixWorld), e = A3.setFromMatrixPosition(F9.matrixWorld), la = h.distanceTo(k), lb = k.distanceTo(e), D = A4.copy(o.f).sub(h), l = min(D.length(), (la + lb) * .998); if (!(l > .05)) continue; D.normalize(); const al = (la * la - lb * lb + l * l) / (2 * l), hg = Math.sqrt(max(0, la * la - al * al)), me = n.bu === 'ashi' && (n.sg > 0) === (s === 'L') ? g * .5 : 0, p = A5.copy(o.k).sub(h); p.x += sin(f.face) * .12 + n.x * me; p.z += cos(f.face) * .12 + n.z * me; p.addScaledVector(D, -p.dot(D)).normalize(); p.multiplyScalar(hg).addScaledVector(D, al).add(h); /* 膝の行き先 */
    muku(T9, k.sub(h), NA.copy(p).sub(h)); e.setFromMatrixPosition(F9.matrixWorld); k.setFromMatrixPosition(S9.matrixWorld); muku(S9, e.sub(k), NA.copy(o.f).sub(k)); S9.getWorldQuaternion(NP); F9.quaternion.copy(NP.invert()).multiply(o.q); F9.updateMatrixWorld(true); } };
const B9 = f => !!(f.body?.b?.footL && f.body.b.shinL && f.body.b.armR && f.body.b.head);
export function nkNokoru(f, dt) {
  const n = f.nk; if (!n) return; const o = f.body?.root; if (!o || !(dt > 0)) return; if (!o.quaternion) { f.nk = null; return; } /* 馬に乗る者の体は、一つの向きを持たない */
  if (f.hs > 0) { n.k += (1 - n.k) * (1 - Math.exp(-dt / .016)); n.v = 0; } else { const s = max(1, Math.ceil(dt / .009)), h = dt / s; for (let i = 0; i < s; i++) { n.v += (-n.w * n.w * n.k - (n.ze ?? .62) * n.w * n.v) * h; n.k += n.v * h; } if (abs(n.k) < .012 && abs(n.v) < .2) { f.nk = null; return; } }
  // 当たった最初の 0.1 秒は全開。ひるみの姿が追い付くにつれて譲る（前は、始めのコマから半分に抑えていて、斬っても同じ形のまま見えた）
  n.ag += dt; const hito9 = !f.dead && !f.boss && B9(f) && (n.ka ?? 'niku') === 'niku', im = hito9 ? 1 - max(0, min(1, (n.ag - .11) / .17)) : 0; { const s = max(1, Math.ceil(dt / .008)), h = dt / s; for (let i = 0; i < s; i++) { n.hv += ((n.k - n.hd) * 520 - n.hv * 22) * h; n.hd += n.hv * h; n.uv += ((n.k - n.ud) * 300 - n.uv * 17) * h; n.ud += n.uv * h; } } /* 頭と、得物の腕は、胴に遅れて付いてきて、行き過ぎる */
  const c = f.c, g = n.g * n.k * (im > 0 ? 2.0 * im : 0) + n.g * n.k * (1 - im) * (f.dead ? .35 : c?.uke || c?.shi || f.open ? .45 : c?.hit || c?.shoot || c?.cast ? .5 /* 技の間は半分：揺れるが、止まらない */ : 1), B = f.body.b, own = c?.uke || c?.shi, K = n.K ?? KATA9.niku, lv = n.lv, sc = f.sc ?? 1, bu = n.bu ?? 'dou', asi = n.bu && !f.dead && !f.laid && !f.air && B.footL && B.shinL; let ax, az; if (own) { ax = n.z; az = -n.x; } else { const l = hypot(n.bz, n.bx) || 1; ax = n.bz / l; az = -n.bx / l; } if (asi) { o.updateMatrixWorld(true); asiOku(B); }
  if (!f.dead) { NA.set(ax, 0, az); o.quaternion.premultiply(NQ.setFromAxisAngle(NA, g * UP_[lv] * K[2])); n.r = 1; const oti = g * OTI[lv] * sc * (bu === 'ashi' ? K[0] : .22 * K[0]) * (asi ? 1 : 0), sa = asi ? g * SAGARU[lv] * sc * K[3] : 0; o.position.y -= max(0, oti); if (sa) { o.position.x += n.dx * sa; o.position.z += n.dz * sa; } }
  if (n.bu === 'ashi' && B.hips?.parent) { NA.set(sin(f.face), 0, cos(f.face)); mawasu(B.hips, NA, -n.sg * g * [.10, .16, .24][lv] * K[0]); } /* 打たれた側の腰が落ちる */
  for (const [b, r, ku] of BU[bu]) { const j = B[b]; if (!j?.parent) continue; NA.set(ax, 0, az); if (bu === 'ashi' && !ku) { NA.set(ax * .3 - n.dz * .8, 0, az * .3 + n.dx * .8).normalize(); } /* 脚を払われた胴は、刃の来た方へかぶさる */ mawasu(j, NA, g * (ku ? KUBI[lv] * 2.4 : OR_[lv] * 1.1) * r * K[0]); if (n.nj && !ku) mawasu(j, UPV, g * n.nj * NEJI[lv] * r * K[1] * (bu === 'dou' ? 1.25 : .4)); else if (n.nj && b === 'head') mawasu(j, UPV, g * n.nj * NEJI[lv] * K[1] * (bu === 'atama' ? 1 : -.55)); }
  if (n.ka === 'tate' && B.armL?.parent) { A1.setFromMatrixPosition(B.armL.matrixWorld); A2.setFromMatrixPosition(B.handL.matrixWorld).sub(A1); NA.set(n.dx, 0, n.dz); NA.crossVectors(A2, NA); if (NA.lengthSq() > 1e-5) mawasu(B.armL, NA.normalize(), max(-.1, g) * [.16, .24, .34][lv]); } /* 盾の腕が、体の方へ押し込まれる */
  if (n.ka === 'kata' && B.armR?.parent) { NA.set(ax, 0, az); for (const q of ['armR', 'armL']) if (B[q]) mawasu(B[q], NA, g * [.10, .16, .22][lv]); } /* 体は折れないが、得物まで揺れる */
  if (hito9 && n.ag < .8) { const a = n.g * (1 - max(0, min(1, (n.ag - .45) / .35))), dh = max(-.55, min(.38, (n.hd - n.k) * a * [.36, .52, .66][lv])) /* 首は折れて見えない所まで */, du = (n.ud - n.k) * a * [.40, .60, .80][lv]; NA.set(ax, 0, az); if (B.head?.parent && n.bu !== 'atama') { mawasu(B.neck, NA, dh * .45); mawasu(B.head, NA, dh * .55); } for (const [q, w] of [['armR', .7], ['foreR', .5], ['armL', .5]]) if (B[q]?.parent) mawasu(B[q], NA, du * w); if (B.armR?.parent) mawasu(B.armR, UPV, -(n.nj ?? 0) * (n.k - n.ud) * a * .45); /* 得物は、体が回っても元の所に残ろうとする */
    if (asi) { const e = max(0, min(1.15, n.ud)) * a, m = [.09, .15, .22][lv] * sc * e, q = n.dx * cos(f.face) - n.dz * sin(f.face) > 0 ? 'L' : 'R'; ASI[q].f.x += n.dx * m; ASI[q].f.z += n.dz * m; ASI[q].f.y += .05 * sc * max(0, Math.sin(PI * min(1, n.ag / .22))) * a; } } /* 押された側の足が、半歩ずれる */
  o.updateMatrixWorld(true); if (asi) asiToku(B, f, n, max(0, min(1, g)));
}
// ---------- 自分の刃が弾かれる ----------
// 受けられた時・硬い相手・大物。刃が来た道へ跳ね返る。見た目だけ：技の進み・刃の当たり・次の技の受け付けは変えない
const HAJI = { tate: [.12, .16, .20], kata: [.12, .16, .20], oo: [.14, .20, .28] };
/** sv 刃の進む向き（世界）、ry 両手持ち。腕だけを回すと左手が柄から離れるので、両手の時は胴から回す */
export function hajikare(P, sv, ka, lv, ry) { const m = HAJI[ka]; if (!m || !P.body?.tip) return; const c = A1.setFromMatrixPosition(P.body.b.chest.matrixWorld), a = new THREE.Vector3().crossVectors(A2.copy(P.body.tip).sub(c), sv); if (a.lengthSq() < 1e-4) return; P.hj9 = { a: a.normalize(), m: m[lv], k: 0, v: 0, ry }; }
/** 刃が止まって跳ね返る動き。w 壁に当たった時の動き（M.wall）、t 当たった時の技の時刻、k 1 で壁と同じ、.5 で半分だけ返る。次に動ける時刻・避けられる時刻は、振り抜いた時と同じ（隙の長さは変えない） */
export function kaeshi(w, c, t, buf, k) { const n = w.ks.length - 1, free = max(.12, (c.free ?? c.len) - t), len = max(w.len, free + .08); return { ...w, ks: w.ks.map((q, i) => { const p = Float32Array.from(q.p); if (i < n) for (let j = 0; j < p.length; j++) p[j] = buf[j] + (p[j] - buf[j]) * k; return { ...q, p, t: i < n ? q.t : max(q.t, min(free + .05, .55)) }; }), len, free, esc: max(.10, (c.esc ?? c.free ?? c.len) - t) }; }
export function hajikiNokoru(P, dt) {
  const n = P.hj9; if (!n || !(dt > 0)) return; if (P.dead || P.cl || P.q?.k === 'roll' && P.cn === 'roll') { P.hj9 = null; return; } if (P.hs > 0) n.k += (1 - n.k) * (1 - Math.exp(-dt / .014)); else { const w = 2 * PI * 2.6, s = max(1, Math.ceil(dt / .009)), h = dt / s; for (let i = 0; i < s; i++) { n.v += (-w * w * n.k - 1.5 * w * n.v) * h; n.k += n.v * h; } if (abs(n.k) < .012 && abs(n.v) < .2) { P.hj9 = null; return; } }
  const B = P.body.b, a = -n.m * n.k; for (const [b, r] of n.ry ? [['spine', .35], ['chest', .55]] : [['spine', .10], ['chest', .22], ['armR', .75]]) if (B[b]?.parent) mawasu(B[b], n.a, a * r); P.body.root.updateMatrixWorld(true);
}
// ---------- 敵の溜め（docs/94 §10） ----------
// 振りかぶった所で、絵が止まって見えていた。いまの構えを、そのまま少しずつ深める：背と腕のねじれ・反りが増し、腰が沈み、細かく震え、当たる手前で抜ける。
// 刃の当たりを決め終えた後で骨を傾けるだけなので、当たる時刻・刃の通り道・受けの間は変わらない
const FUKA = [['spine', .42], ['chest', .46], ['thorax', .46], ['clavR', .3], ['clavL', .3], ['armR', .15], ['armL', .15], ['foreR', .10], ['neck', -.22]], TN = { bu: '', sg: 0, x: 0, z: 0 };
// 放つ瞬間：当たりの印があればそれ、無い技（扉を立てる・灯をともす）は、姿の並びでいちばん速く動く所
const HANA = new WeakMap(), hanatsu = c => { if (c.hit && c.hit[0] < 8) return c.hit[0]; const q = [c.shoot?.[0], c.kyuu?.[0], c.boom?.[0], c.tate, c.cast?.[0] < 8 ? c.cast[0] : 0].find(q => q > .5); if (q) return q; let h = HANA.get(c); if (h === undefined) { h = 0; const K9 = c.ks ?? []; let m = 0; if (!c.uke && !c.shi && !c.open && !c.hold && !c.walk && c.len > 1.3) for (let i = 1; i < K9.length; i++) { const a = K9[i - 1], b = K9[i], d = b.t - a.t; if (!(d > .01) || a.t < .35 || !a.p || !b.p) continue; let e = 0; for (let j = 0; j < 17; j++) e += (b.p[j] - a.p[j]) ** 2; e = Math.sqrt(e) / d; if (e > m) { m = e; h = a.t; } } HANA.set(c, h); } return h; };
// 打った後の引きずり：得物の重さに引かれて、腰と胸が前へ沈んだまま残り、半秒かけて起きる。当たる間（c.hit[1] まで）は掛けない
function nokosu(f, c, B, o, h0) { if (!c.hit || !(c.hit[1] < 8) || c.bow || f.air || !B.footL || !B.shinL || !B.thighL) return; const t = f.t - c.hit[1], S3 = (a, b, x) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, L = max(.35, min(.9, (c.len - c.hit[1]) * .7)), g = S3(-.02, .09, t) * (1 - S3(L * .35, L, t)); if (g < .01 || t < 0) return; const sc = f.sc ?? 1, x = cos(f.face), z = -sin(f.face);
  o.updateMatrixWorld(true); asiOku(B); o.position.y -= .10 * sc * g; NA.set(x, 0, z); for (const [b, k] of [['spine', .15], ['chest', .16], ['neck', .06]]) if (B[b]?.parent) mawasu(B[b], NA, k * g); o.updateMatrixWorld(true); asiToku(B, f, TN, 0); }
export function tameru(f, dt) {
  const c = f.c, B = f.body?.b, o = f.body?.root; if (!c || !B?.chest || !o?.quaternion || f.dead || f.nk || f.open || !(dt > 0)) return; const h0 = hanatsu(c); if (!(h0 > .5)) return; if (f.t >= h0) { nokosu(f, c, B, o, h0); return; }
  const S3 = (a, b, x) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, u = f.t / h0, g = (.35 * S3(.2, .5, u) + .65 * max(0, min(1, (u - .35) / .5))) * (1 - S3(h0 - .14, h0 - .03, f.t)); if (g < .01) return; const sc = f.sc ?? 1, om = Math.sqrt(max(.8, min(2, sc))), fu = sin(f.t * 47 / om) * .010 * S3(.45, .9, u) * g, asi = !f.air && B.footL && B.shinL && B.thighL;
  if (asi) { o.updateMatrixWorld(true); asiOku(B); o.position.y -= .15 * sc * g; }
  for (const [b, k] of FUKA) { const q = B[b]?.quaternion; if (!q || c.bow && /^(clav|arm|fore)/.test(b)) continue; /* 弓は、矢と手と弓の線を崩さない */ const w = min(1, abs(q.w)), an = 2 * Math.acos(w), s = Math.sqrt(max(0, 1 - w * w)); if (s < .02) continue; const e = q.w < 0 ? -1 : 1; NA.set(q.x * e / s, q.y * e / s, q.z * e / s); q.multiply(NQ.setFromAxisAngle(NA, min(.44, an * abs(k) * 1.2) * (k < 0 ? -1 : 1) * g + fu)); }
  o.updateMatrixWorld(true); if (asi) asiToku(B, f, TN, 0);
}
// 気づき：頭と目線が先に遊び手を捉え、胸がわずかに起きる。体はそれから回る（game.js の kizuku9 が、足の出るのを一体ごとに遅らせる）
export function kiduki(f, dt, P, T) {
  if (!f.aggro) { f.kdk9 = 0; return; } f.kdk9 = (f.kdk9 ?? 9) + dt; const t = f.kdk9, B = f.body?.b, o = f.body?.root; if (t > .75 || f.dead || f.boss || f.nk || !B?.head?.parent || !B.neck?.parent || !o?.quaternion || f.c?.hit && f.t > .15) return;
  const S3 = (a, b, x) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, g = S3(.02, .13, t) * (1 - S3(.42, .75, t)), d = max(-1.25, min(1.25, wrap(atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z) - f.face))); o.updateMatrixWorld(true); mawasu(B.neck, UPV, d * .38 * g); mawasu(B.head, UPV, d * .50 * g); if (B.chest?.parent) { mawasu(B.chest, UPV, d * .10 * g); NA.set(cos(f.face), 0, -sin(f.face)); mawasu(B.chest, NA, -.09 * S3(.02, .12, t) * (1 - S3(.20, .50, t))); } o.updateMatrixWorld(true);
}
export function nkModosu(f) { if (f.nk?.r || f.nr) { const r = f.body?.root?.rotation; if (r) r.x = r.z = 0; f.nr = f.nk ? 1 : 0; } }
