// 受けと弾き・崩れる手前の姿（docs/33 §12）
//  スティックを倒さずに回避を短く押すと「受け」。動き始めて 0.18秒以内の当たりは弾き（parry:1 の技だけ）、そこから 0.5秒は受け。
//  受けられない技（掴み・体当たり・削り 60 以上の大技・輪と落ちる物）は、敵が振りかぶる間の姿と声で分かる
import { clip, K, ZERO, pose } from './char.js';
import { PLAYER_EXTRA } from './moves_foes.js';
const I = Object.fromEntries(K.map((k, i) => [k, i])), { sin, cos, abs, min, max, atan2, exp } = Math, wrap = a => atan2(sin(a), cos(a));
export const HAJIKU = .27, UKE = .68, MAE = 1.15; // 弾ける秒、受けの終わり、正面とみなす半角
const g0 = PLAYER_EXTRA.guard, rest = PLAYER_EXTRA.parry.ks.at(-1).p; // 構えは描いてある物を使い、出を速くして（0.12→0.05秒）、終わりで戻す
export const UGOKI = { uke: { ...g0, ks: [{ ...g0.ks[0], t: .05 }, { ...g0.ks[0], t: UKE }, { t: .92, e: g0.ks[0].e, p: rest }], hold: 0, len: .92, walk: .45, on: undefined, free: UKE, esc: HAJIKU, track: .30, cost: 3, uke: 1 },
  haji: { ...PLAYER_EXTRA.parry, ks: PLAYER_EXTRA.parry.ks.map((k, i) => ({ ...k, t: [.03, .10, .22, .56][i] })), len: .56, free: .20, parry: undefined, cost: 0 },
  ukehit: { ...PLAYER_EXTRA.guardhit, free: .24, esc: .14, to: undefined, len: .46, mv: [0, .14, -.20], ks: [...PLAYER_EXTRA.guardhit.ks, { t: .46, e: g0.ks[0].e, p: rest }] }, ukebreak: { ...PLAYER_EXTRA.guardbreak } };
// ---------- 構えの三つの姿（docs/94 §2）：盾・両手・片手 ----------
//  盾：左の前腕を胸の前へ立て、剣は腰に引く。両手：左手を柄に添え、刃を寝かせて受ける。片手：前からの構え
const HOZON = {}; for (const n of ['uke', 'haji', 'ukehit', 'ukebreak']) HOZON[n] = UGOKI[n].ks; const kae9 = (P0, o) => { const p = Float32Array.from(P0); for (const k in o) p[I[k]] = o[k]; return p; };
const TATE = { uke: { Lx: .06, Ly: .03, Lz: .42, Rx: -.40, Ry: -.36, Rz: -.10, Bx: -.42, By: -.34, Bz: -.84 /* 剣は右の腰の後ろへ引く。前へ向けると、受けている相手に刺さって見える */, yaw: .26, tw: .12, ln: .20, hy: -.15, two: 0 }, oshi: { Lx: .02, Ly: .12, Lz: .54, Rx: -.36, Ry: -.30, Rz: -.02, Bx: -.10, By: .40, Bz: .90, yaw: -.05, tw: -.30, ln: .24, two: 0 }, osu: { Lx: .06, Ly: -.02, Lz: .30, Rx: -.44, Ry: -.34, Rz: -.16, Bx: -.46, By: -.26, Bz: -.85, yaw: .14, tw: .04, ln: .20, hy: -.34, hz: -.10, hp: .22, two: 0 }, tae: { Lx: .08, Ly: .00, Lz: .37, yaw: .20, tw: .08, ln: .28, hy: -.27, hz: -.05 } }; // osu 盾が胸へ押し込まれ、腰が落ちる。tae 前へ重みを戻して耐える
const sugata9 = { kata: (n, k, i) => k.p, ryo: (n, k, i) => kae9(k.p, { two: n === 'ukebreak' ? 0 : 1 }), tate: (n, k, i, L) => n === 'ukebreak' ? k.p : i === L - 1 && n !== 'uke' ? kae9(k.p, { two: 0 }) : n === 'uke' ? i === L - 1 ? kae9(k.p, { two: 0 }) : kae9(k.p, TATE.uke) : n === 'haji' ? kae9(k.p, i < 1 ? TATE.uke : TATE.oshi) : kae9(k.p, i < 1 ? TATE.osu : { ...TATE.uke, ...TATE.tae }) };
// 持ち替え（盾を背へ回して両手に・背から盾を取る）。見た目だけで、いつでもほかの動きで切れる
const mochi9 = L => ({ ks: L.map(([t, o]) => ({ t, e: g0.ks[0].e, p: o ? kae9(rest, o) : rest })), len: L.at(-1)[0], free: 0, esc: 0, walk: .8, cost: 0, two: 0 }), RYO9 = { Rx: -.07, Ry: -.30, Rz: .34, Bx: .10, By: .62, Bz: .78, two: 1, yaw: -.18, tw: .05, ln: .10, hy: -.10 };
UGOKI.moryo = mochi9([[.14, { Lx: .34, Ly: -.34, Lz: .02, yaw: .12, tw: .12, hy: -.07 }], [.32, { Lx: .24, Ly: -.12, Lz: -.28, yaw: .30, tw: .34, ln: .14, sd: -.06, hy: -.05 }], [.50, { Lx: .20, Ly: -.26, Lz: .20, Rx: -.14, Ry: -.34, Rz: .30, Bx: .02, By: .30, Bz: .95, two: .3 }], [.68, { ...RYO9, hy: -.13 }], [1.10, RYO9], [1.50, { Rx: -.09, Ry: -.31, Rz: .31, Bx: .10, By: .55, Bz: .83, two: 1 }]]);
UGOKI.motate = mochi9([[.18, { Lx: .20, Ly: -.12, Lz: -.26, yaw: .30, tw: .34, ln: .14 }], [.36, { Lx: .36, Ly: -.16, Lz: .10, yaw: .10, tw: .0, hy: -.05 }], [.54, { ...TATE.uke, hy: -.17 }], [.88, TATE.uke], [1.22, null]]);
const MV9 = UGOKI.ukehit.mv; let ima9 = 'kata'; export function kamaeSugata(s) { if (s === ima9) return; ima9 = s; const f = sugata9[s]; for (const n in HOZON) UGOKI[n].ks = HOZON[n].map((k, i, A) => ({ ...k, p: f(n, k, i, A.length), ...(s === 'tate' && n === 'ukehit' && i < 2 ? { t: [.06, .26][i] } : {}) })); UGOKI.ukehit.mv = s === 'tate' ? [0, .22, -.34] : MV9; } // 盾：押し込まれたまま、足で床をこすって下がる
/** 盾で打つ：防いだ直後の攻撃だけ。体ごと前へ、面で押す */
export const tateuchi = (dm, ps, cost) => { const P0 = TATE.uke, q = (t, o, e) => ({ t, e: g0.ks[0].e, p: kae9(rest, { ...P0, ...o }) }); return { ks: [q(.09, { Lx: .10, Ly: -.02, Lz: .24, yaw: .42, tw: .34, ln: .06, hy: -.16 }), q(.19, { Lx: .0, Ly: .10, Lz: .60, yaw: -.18, tw: -.42, ln: .32, hy: -.12, lz: .46, rz: -.34 }), q(.32, { Lx: .0, Ly: .08, Lz: .56, yaw: -.18, tw: -.40, ln: .30, hy: -.12, lz: .46, rz: -.34 }), { t: .62, e: g0.ks[0].e, p: rest }], len: .62, hit: [.13, .25, dm, ps], hit0: [.13, .25, dm, ps], dm: 1, mv: [.05, .22, 1.9], free: .40, track: .14, cost, tate9: 1, name: 'tb', next: 'l1', two: 0, rad: .24, bank: undefined, dir: 't' }; };
/** その技を 2 弾ける・1 受けるだけ・0 受けられない（避けるしかない） */
export function ukeru(c, h = c?.hit) { if (!c || !h) return 0; if (c.parry) return 2; const b = (h === c.hit2 ? c.dir2 : c.dir) === 'b' || c.grab; return b || h[3] >= 60 ? 0 : 1; }
/** 構える前に呼ぶ。続けて連打すると、弾ける幅が半分になる（押しっぱなしの代わりにさせない） */
export function kamae(P, T, ma = 0) { const t9 = T - (P.ukT ?? -9); P.uw = P.ukOk || t9 > .95 ? HAJIKU + ma + (P.tate ? .05 : 0) /* 盾は、弾ける間が広い */ : t9 < .40 ? .03 : HAJIKU / 2; /* 連打では弾けない */ P.ukT = T; P.ukOk = 0; }
// 弾ける間の端は、コマの半分まで許す。コマごとにしか確かめないので、60ms の端末では .27 秒が .24 秒に縮んでいた（docs/117 §コマ）
const hanp = P => P.uw > .05 ? min(.06, P.adt9 ?? 0) / 2 + 1e-4 : 0;
/** 当たる瞬間に呼ぶ。返り値：null 受けていない／{k:'haji'|'uke'|'break', dm, stm}。src は打った敵（矢なら無し） */
export function uke(P, src, from, dm, ps, big) {
  const c = P.c; if (!c?.uke && c !== UGOKI.ukehit && c !== UGOKI.haji) return null; if (c.uke && P.t > UKE) return null; if (abs(wrap(atan2(from.x - P.pos.x, from.z - P.pos.z) - P.face)) > (P.tate ? 1.55 : MAE)) return null;
  const sc = src?.c, h = sc && (sc.hit2 && src.t >= sc.hit2[0] ? sc.hit2 : sc.hit), k = src && h ? ukeru(sc, h) : big || ps >= 45 ? 0 : 1; /* ジャストガード：掴みと、輪・落ちる物のほかは、どんな刃も矢も弾ける。受け切れない大技でも、間が合えば弾く */ if (c.uke && P.t <= P.uw + hanp(P) && !(sc && (sc.grab || (h === sc.hit2 ? sc.dir2 : sc.dir) === 'b')) && (src || !big)) { P.ukOk = 1; return { k: 'haji', dm: 0, stm: -10 }; } if (!k) return null;
  if (k === 2 && c.uke && P.t <= P.uw + hanp(P)) { P.ukOk = 1; return { k: 'haji', dm: 0, stm: -10 }; } const s = dm * .9 * (P.tate ? (P.tate > 1 ? .22 : .45) : 1); if (P.stm - s <= 0) return { k: 'break', dm: dm * .6, stm: s }; return { k: 'uke', dm: dm * (P.tate ? .06 : .3), stm: s };
}
// ---------- 敵の姿 ----------
/** 敵の姿勢（28 の欄）に、毎コマ二つの層を足す。崩れる手前：手が下がり、前へ折れ、肩で息をする。受けられない技の溜め：体を起こして両腕を開き、震える */
export function sugata(f, q) {
  const dt = f.hdt ?? .016, c = f.c, low = !f.dead && !f.open && f.pz > 0 && f.poise < f.pz * .35 && f.aggro ? 1 : 0; f.sgT = (f.sgT ?? 0) + dt; f.sgL = (f.sgL ?? 0) + (low - (f.sgL ?? 0)) * (1 - exp(-dt * (low ? 9 : 4)));
  const wh = c?.hit && !f.dead && f.t < c.hit[0] - .10 && !ukeru(c) ? min(1, f.t / .22) : 0; f.sgW = (f.sgW ?? 0) + (wh - (f.sgW ?? 0)) * (1 - exp(-dt * 16)); const a = f.sgL * (c?.hit ? .4 : 1), b = f.sgW, t = f.sgT; if (a < .01 && b < .01) return;
  if (a >= .01) { const br = sin(t * 6.4), sw = sin(t * 2.3); q[I.ln] += a * (.30 + .065 * br); q[I.hy] -= a * (.09 - .014 * br); q[I.sd] += a * (.07 + .10 * sw); q[I.hp] += a * (.40 - .12 * br); q[I.two] *= 1 - a; q[I.Ry] -= a * .15; q[I.Ly] -= a * .20; q[I.Rz] -= a * .05; q[I.Lz] -= a * .08; q[I.By] -= a * .55; q[I.hx] += a * .03 * sw; }
  if (b >= .01) { const tr = sin(t * 71) * .012 + sin(t * 47) * .010; q[I.hy] += b * .035; q[I.ln] -= b * .20; q[I.hp] += b * .16; q[I.sd] += b * tr * 2; q[I.tw] += b * tr * 2.4; q[I.Lx] += b * .14; q[I.Ly] += b * (.22 + tr); q[I.Lz] -= b * .10; q[I.Ry] += b * (.05 + tr); }
}
/** 崩れる手前に入った一度だけ true（息の音に使う）。戻るまで二度は鳴らさない */
export function ato1(f) { const low = f.pz > 0 && f.poise < f.pz * .35 && f.poise > 0 && !f.dead; if (!low) { if (f.poise > f.pz * .6) f.sgN = 0; return false; } if (f.sgN) return false; f.sgN = 1; return true; }
