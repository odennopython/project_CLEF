// 塩の土地の営み（docs/101 の 3・4・5・6）。立って待つ者を置かず、何かをしている一組に出会わせる。説明の文は出さない
//  Ido        真水の井。桶を提げた者が並ぶ。列の後ろに付けば、誰も構わない。番が来れば飲める。横から井戸へ寄ると、手も列も止まり、退くまでみながこちらを見ている
//  Niguruma   車輪の外れた荷車。そばで得物を振らずに居ると、荷車が起き、二人は下敷きの荷を抜いて先へ行き、道の先で礼を置く
//  Enden      塩田を横一列で掻く者。掻くたびに一歩ずつ下がり、端まで来ると向きを変える。列に触れるか打つまで、手を止めない
//  Shiomachi  潮を待つ者。水へ向いて座る。満ちない間は、順に一人が波打ち際まで見に行く。初めて来た人が尾根で 7 秒共に待つと潮が来て、一斉に立って沖へ歩き、胸まで浸かる。戻る時、一人だけ戻らない。引いた後の岸に、その者の荷が残る
import { THREE } from '../engine.js';
import { Ba, site } from '../michikusa4.js';
import { HOLD } from '../moves_life.js';
const { hypot: H, atan2, min, max, abs, sin: S, cos: C, PI } = Math;
/** 仕事の者（jobs.js）に気づかせない */
export const shiranu = (c, f) => { f.hei9 = f.yT9 = c.T + .4; /* hei9：襲わない人の印。jobs.js の aisatsu が、近づいた人へ一度だけ顔を上げて頷かせる */ f.aggro = 0; if (f.sus > .1) f.sus = .1; };
/** 持ち場を移す：仕事の足（毎秒 1.3m）で歩いて行き、着いたら a を向く */
export const utsuru = (f, x, z, a) => { const J = f.J; if (!J) return; if (J.at && H(J.at[0] - x, J.at[1] - z) < .05 && abs(J.at[2] - a) < .01) return; J.at = [x, z, a]; J.home = [x, z, a]; f.home_ = 1; f.home.x = x; f.home.z = z; f.c = null; f.cn = ''; };
export const okoru = (c, L, p, cd = .4) => { for (const f of L) if (!f.dead) { f.yT9 = 0; f.sus = 1; f.seen = { x: p.x, y: p.y, z: p.z }; f.seenT = c.T; f.aggro = 1; f.cd = cd + Math.random() * 1.2; } };
export const hito = (x, z, a, koto, job, o = {}) => ({ k: 'resident', x, z, a, koto, job, ...o });
// ---- 真水の井
const IDO = [-440, 1446], NARABI = 1.45, RETSU = 5, BAN = 5.2; // 井戸・並ぶ間・人数・一人が汲む秒
const waku = k => [IDO[0] + .62 + .10 * S(k * 2.1), IDO[1] - 1.72 - NARABI * k, k ? 0 : -.33]; // k 番目の立ち位置（0＝汲む所）
export class Ido extends Ba {
  constructor(m) { super(m, 'ido', ...IDO, 60); this.t = 0; }
  static site() { return site('ido', ...IDO, 26, 1, 'shio', Array.from({ length: RETSU }, (_, i) => { const [x, z, a] = waku(i); return hito(x - IDO[0], z - IDO[1], a, 'mk_narabi', { k: 'keep', at: [x - IDO[0], z - IDO[1], a] }, { prop: 'bucket' }); })); }
  go(dt, p, L) {
    const c = this.c, M = L.filter(f => !f.dead); if (!M.length) { if (this.d9 && !this.m.s.ido) { this.hako({ x: IDO[0] + 2, y: c.W.ground(IDO[0] + 2, IDO[1] - .6, 9), z: IDO[1] - .6 }, 'shio', 1); this.sumi(); } return; } this.d9 ||= 1; if (this.d9 === 3) return;
    if (M.some(f => f.hp < f.max)) { this.d9 = 3; okoru(c, M, p); return; } this.R9 ??= [...L]; const R = this.R9 = this.R9.filter(f => f === c.P || M.includes(f)); for (const f of M) if (!R.includes(f)) R.push(f);
    const v = H(p.x - (this.px ?? p.x), p.z - (this.pz ?? p.z)) / max(dt, 1e-3); this.px = p.x; this.pz = p.z; const furu = c.P.c?.hit, i9 = R.indexOf(c.P), l = H(p.x - IDO[0], p.z - IDO[1]);
    if (i9 < 0) { const [x, z] = waku(R.length); if (H(p.x - x, p.z - z) < 1.7 && v < 2 && !furu && !this.m.s.ido) { if ((this.ma = (this.ma ?? 0) + dt) > .7) { R.push(c.P); this.ma = 0; const f = R.at(-2); if (f !== c.P) f.gaze = null; c.A.play?.('foley/leather', { p: p.clone(), dB: -8 }); } } else this.ma = 0; }
    else { const [x, z] = waku(i9); if (H(p.x - x, p.z - z) > 3.4 || furu) R.splice(i9, 1); }
    /* 横から寄る：汲む手も列も止まり、退くまでみなが顔を向けている（鐘の輪の中なので、打たれない限り襲わない）。列に入っている人と、一度飲んだ後は構わない */ const yoko = l < 3 && !R.includes(c.P) && !(c.T < (this.nonda ?? 0)); this.ya = yoko ? 1 : max(0, (this.ya ?? 0) - dt * .8); if (yoko && !this.kao) { this.kao = 1; c.A.play?.('foley/leather', { p: M[0].pos.clone(), dB: -2, r: .7 }); } if (!yoko && this.ya <= 0) this.kao = 0;
    R.forEach((f, k) => { if (f === c.P) return; shiranu(c, f); const [x, z, a] = waku(k); if (this.kao) { f.turn?.(atan2(p.x - f.pos.x, p.z - f.pos.z), 3, dt); return; } utsuru(f, x, z, a); });
    if (this.kao) return; const f = R[0]; this.t += dt; if (f === c.P) { if (H(p.x - waku(0)[0], p.z - waku(0)[1]) < 1.5 && v < 1.5) { if ((this.nm = (this.nm ?? 0) + dt) > 1.4) { this.nm = 0; c.A.play?.('world/drink', { self: 1 }); c.P.hp = c.maxHp?.() ?? c.P.hp; c.hud?.(); this.nonda = c.T + 20; R.shift(); this.t = 0; if (!this.m.s.ido) { this.hako({ x: IDO[0] + 2, y: c.W.ground(IDO[0] + 2, IDO[1] - .6, 9), z: IDO[1] - .6 }, 'shio', 1); this.sumi(); } } } return; }
    if (H(f.pos.x - waku(0)[0], f.pos.z - waku(0)[1]) > .5) { this.t = 0; return; } if (f.cn !== 'jw_draw' && this.t < BAN && this.t > .3 && !this.ku) { this.ku = 1; f.play('jw_draw', .2); } if (this.t > BAN) { this.t = 0; this.ku = 0; R.push(R.shift()); }
  }
  /** 済んだ後も、列はそのまま続く */
  tick(dt, p) { const l = H(p.x - this.x, p.z - this.z); if (l > this.r) { if (this.d9) { this.d9 = 0; this.R9 = null; this.t = this.ya = this.kao = 0; } return; } const L = this.L; if (L.length || this.d9) this.go(dt, p, L); }
}
// ---- 車輪の外れた荷車
const NI = [[-648, 1434], [-634, 1433.6], [-622, 1435], [-611, 1438.5]], NA = atan2(NI[1][0] - NI[0][0], NI[1][1] - NI[0][1]);
export class Niguruma extends Ba {
  constructor(m) { super(m, 'niguruma', NI[1][0], NI[1][1], 95); this.t = 0; }
  static site() { return site('niguruma', ...NI[0], 30, 1, 'shio', [hito(-.6, 1.35, PI, 'mk_mae', { k: 'loot', at: [-.6, 1.35, PI] }), hito(1.5, 1.2, PI + .5, 'mk_ato', { k: 'keep', at: [1.5, 1.2, PI + .5] })]); }
  oku(x, z, a, kata) { const m = this.g?.cart; if (!m) return; const W = this.c.W, h = q => W.ground(x + S(a) * q, z + C(a) * q, 60); m.visible = true; m.position.set(x, (h(-.8) + h(.8)) / 2 - min(0, m.userData.y0), z); m.rotation.set(-atan2(h(.8) - h(-.8), 1.6), a, kata, 'YXZ'); if (m.userData.yoko) m.rotateY(m.userData.yoko); }
  go(dt, p, L) {
    const c = this.c, m = this.yomu('cart'), M = L.filter(f => !f.dead); if (!m) { for (const f of M) if (f.hp >= f.max) shiranu(c, f); return; } const s = this.m.s.niguruma, w = this.w ??= [...NI[0], NA]; if (this.d9 === 0) { this.oku(...w, .24); this.d9 = s ? 4 : 1; } if (this.d9 === 5) return; if (this.d9 === 4) { if (M.some(f => f.hp < f.max)) { this.d9 = 5; okoru(c, M, p); } else for (const f of M) shiranu(c, f); return; }
    if (M.length < 2 || M.some(f => f.hp < f.max)) { this.d9 = 5; okoru(c, M, p); return; } const [A, B] = M; for (const f of M) shiranu(c, f); const l = H(p.x - w[0], p.z - w[1]), v = H(p.x - (this.px ?? p.x), p.z - (this.pz ?? p.z)) / max(dt, 1e-3); this.px = p.x; this.pz = p.z;
    if (this.d9 === 1) { /* 手を貸す：荷車のそばに、得物を振らずに立つ */ if (l < 5) for (const f of M) if (l < 3.2) f.gaze = p; else f.gaze = null; if (l < 2.6 && v < 1.2 && !c.P.c?.hit) this.t += dt; else this.t = max(0, this.t - dt); const u = min(1, this.t / 1.8); this.oku(...w, .24 * (1 - u) + .03 * S(this.t * 21) * (u > 0 && u < 1 ? 1 : 0)); if (this.t > .2 && !this.ki) { this.ki = 1; c.A.play?.('world/creak', { p: m.position.clone(), dB: 2, r: .9 }); } if (u >= 1) { this.d9 = 2; this.t = 0; this.ot = 0; this.i = 1; for (const f of M) f.gaze = null; c.A.play?.('impact/wood_hammer', { p: m.position.clone(), dB: 0, r: .8 }); c.vib?.(14); } return; }
    if (this.d9 === 2) { /* 荷を抜いて先へ行く。荷車は、手が離れると元の傾きへ落ちる */ this.t += dt; if (!this.ot) { const u = min(1, max(0, this.t - 1.4) / .28); this.oku(...w, .24 * u * u); if (u >= 1) { this.ot = 1; c.A.slam?.(.35, { p: m.position.clone() }); c.dust?.(m.position, 14, 1.1); } } if (this.t < .8) return; const [x, z] = NI[this.i], a = atan2(x - NI[this.i - 1][0], z - NI[this.i - 1][1]); iku(A, x, z, a); if (this.t > 1.9) iku(B, x - S(a) * 1.9 + C(a) * .5, z - C(a) * 1.9 - S(a) * .5, a);
      if (H(A.pos.x - x, A.pos.z - z) < 1.3 && ++this.i >= NI.length) { this.d9 = 3; this.t = 0; const b = atan2(NI[2][0] - x, NI[2][1] - z); utsuru(A, x, z, b); utsuru(B, x + 1.5, z + .5, b); } return; }
    if (this.d9 === 3) { /* 道の先で待ち、来た人へ礼を置く */ this.t += dt; const [x, z] = NI.at(-1), n = H(p.x - x, p.z - z); for (const f of M) f.gaze = n < 14 ? p : null; if (n < 9 && this.t > 1.5) { this.hako({ x: x - 1.3, y: c.W.ground(x - 1.3, z - .9, 60), z: z - .9 }, 'shio', 1); this.sumi(); this.d9 = 4; } }
  }
  modoru() { if (this.d9 === 2) return; this.d9 = 0; this.t = 0; this.ki = 0; }
  kesu() { for (const k in this.g ?? {}) this.g[k]?.removeFromParent?.(); this.g = {}; }
}
/** 毎コマ行き先が動く者（荷車の前と後ろ）。仕事の足で歩かせ、止めない */
export const iku = (f, x, z, a) => { const J = f.J; if (!J) return; if (J.K && !f.ik9) { f.ik9 = 1; f.c = null; f.cn = ''; } if (H(f.pos.x - x, f.pos.z - z) > .35) { J.at = J.home = [x + S(a) * .8, z + C(a) * .8, a]; f.home_ = 1; } f.home.x = x; f.home.z = z; };
// ---- 塩田を掻く列
const EN = [-592.6, 1357.9], EK = 9; /* 南の半分には沈んだ艀が在る */
export class Enden extends Ba {
  constructor(m) { super(m, 'enden', EN[0], 1374, 70); }
  static site() { return site('enden', EN[0], 1374, 30, 1, 'shio', [-3.4, -1.7, 0, 1.7, 3.4].map(x => hito(x, EN[1] - 1374, PI, 'mk_kaku', { k: 'shio', at: [x, EN[1] - 1374, PI], kazu: EK }))); }
  go(dt, p, L) { const c = this.c, M = L.filter(f => !f.dead); if (!M.length) { if (this.d9 && !this.m.s.enden) { this.hako(p, 'shio', 1); this.sumi(); } return; } if (this.d9 === 2) return; this.d9 = 1; if (M.some(f => f.hp < f.max || H(f.pos.x - p.x, f.pos.z - p.z) < 1.1 && abs(f.pos.y - p.y) < 1.5)) { this.d9 = 2; okoru(c, M, p); return; } for (const f of M) shiranu(c, f); }
  modoru() { this.d9 = 0; }
}
// ---- 潮を待つ者
const MICHI9 = 2.75 /* 満ちた時の水の高さ（world.js の HIGH） */, SM = [412.6, 1500], SZ = [1488, 1491.6, 1495, 1498.4, 1508, 1511.6, 1515], IKU = 13; // 肩の上・座る z・一人が見に行く間（秒）
const MIZU = { slow: .35, k: .6, flee: 9, drown: 9, secs: 99, fumu: 9 }; // 深い水から逃げる決まり（foes.js の WATER）を、待つ間だけ外す
const TATU = { stand: HOLD.none, free: 0, *plan() { for (;;) yield { w: 4 }; } };
export class Shiomachi extends Ba {
  constructor(m) { super(m, 'shiomachi', ...SM, 80); this.t = 0; this.n = 0; }
  static site() { return site('shiomachi', ...SM, 30, 1, 'shio', SZ.map((z, i) => hito(S(i * 1.9) * .7, z - SM[1], -PI / 2, 'mk_machi', { k: 'sit', at: [S(i * 1.9) * .7, z - SM[1], -PI / 2] }))); }
  /** 岸：a＝立つか（座る仕事と、ただ立つ仕事を差し替える） */
  yuku(f, x, z, tatu) { const J = f.J; if (!J) return; f.kz9 ??= J.K; f.mt9 ??= [J.at[0], J.at[1]]; const K = tatu ? TATU : f.kz9; if (J.K !== K) { J.K = K; J.stand = K.stand; J.at = null; } if (!J.at || H(J.at[0] - x, J.at[1] - z) > .05) { J.at = J.home = [x, z, -PI / 2]; f.home_ = 1; f.home.x = x; f.home.z = z; f.c = null; f.cn = ''; } }
  /** いまの水ぎわ（くるぶしまで） */
  kishi(z) { const W = this.c.W; for (let x = 411; x > 397; x -= .5) if (W.waterLevel(x, z) - W.raw(x, z) > .12) return x; return 397; }
  /** 満ちた時に胸まで浸かる所。先に行って立ち、水が上がって来るのを待つ */
  mune(z) { const W = this.c.W; for (let x = 410; x > 390; x -= .5) if (MICHI9 - W.raw(x, z) > 1.22) return x; return 398; }
  go(dt, p, L) {
    const c = this.c, k0 = this.kieta && this.kaeranu; if (c.P.dead) this.yameru(); if (k0 && !k0.dead) { /* 戻らなかった者：沖に隠したまま */ shiranu(c, k0); k0.hid = 1; k0.body.root.visible = false; if (k0.cape) k0.cape.m.visible = false; } const M = L.filter(f => !f.dead && f !== k0); if (!M.length || this.d9 === 9) return; if (M.some(f => f.hp < f.max)) { this.d9 = 9; this.yameru(); for (const f of M) f.water = null; okoru(c, M, p); return; } for (const f of M) { shiranu(c, f); f.water = MIZU; } const W = c.W, hi = W.tideTo > 1; if (!this.d9) { this.d9 = 1; this.hi = hi; } this.t += dt;
    /* 潮は遊び手が動かす物ではない（game.js の ushio）。初めて尾根に来て、しばらく共に待った時、潮の方から来る。終われば引く */ if (!this.m.s.shiomachi && this.d9 === 1 && !hi && !c.P.dead && !c.P.inAir && p.y > 3.6 && H(p.x - SM[0], p.z - SM[1]) < 26) { if ((this.ma9 = (this.ma9 ?? 0) + dt) > 7) { this.ma9 = 0; this.yonda = 1; c.shio9?.(1); } } else this.ma9 = max(0, (this.ma9 ?? 0) - dt);
    if (hi !== this.hi) { this.hi = hi; if (hi) { this.d9 = 2; this.t = 0; c.A.play?.('amb/tide_rise', { p: M[0].pos.clone(), dB: 0, ref: 20, max: 90 }); } }
    if (this.d9 === 1) { /* 満ちない間：順に一人ずつ、波打ち際まで見に行って戻る */ const f = M[this.n % M.length]; if (this.t > IKU) { this.t = 0; this.n++; } M.forEach(q => { const m = q.mt9 ?? [q.J?.at?.[0] ?? q.pos.x, q.J?.at?.[1] ?? q.pos.z], mi = q === f && this.t > 2 && this.t < 9; if (mi) { if (this.t - dt <= 2 || q.kw9 === undefined) q.kw9 = this.kishi(m[1]); } this.yuku(q, mi ? q.kw9 : m[0], m[1], mi); }); return; }
    if (this.d9 === 2) { /* 満ちて来る：一斉に立ち、沖へ歩く。胸まで浸かって立ち、一人を残して戻る */ M.forEach((q, i) => { if (this.t < .4 + (i * 7 % 5) * .22) return; const x = this.t < 30 || this.kaeranu === q ? (this.kaeranu === q ? 384 : this.mune(q.mt9?.[1] ?? q.pos.z)) : q.mt9[0]; this.yuku(q, x, q.mt9?.[1] ?? q.pos.z, this.t < 44 || this.kaeranu === q); });
      if (this.t > 24 && !this.kaeranu && M.length > 2 && !this.m.s.shiomachi) this.kaeranu = M[M.length >> 1]; const k = this.kaeranu; if (k && !this.kieta) { const d = W.waterLevel(k.pos.x, k.pos.z) - k.pos.y; if (d > 1.9 || this.t > 46) { this.kieta = 1; const [x, z] = [402.5, k.mt9[1]]; this.hako({ x, y: W.ground(x, z, 9), z }, 'shio', 1); this.sumi(); } } if (k && this.kieta && c.lock === k) c.hodoku9?.();
      if (this.t > 50 && this.yonda) { this.yonda = 0; c.shio9?.(0); this.hi = false; } if (this.t > 62) { this.d9 = 1; this.t = 0; } } }
  /** 場面の途中で居なくなった（渡った・空へ昇った・倒れた）：潮を引かせる */
  yameru() { if (this.yonda) { this.yonda = 0; this.c.shio9?.(0); this.hi = false; } }
  modoru() { this.yameru(); if (!this.kieta) { this.d9 = 0; this.kaeranu = null; this.t = 0; } }
}
/** 近くに一人ずつ立っていた者を、上の三組へ数え替える（増やした分を、ここで引く） */
const HIKU = { shio_pans: [2] /* 掻く列の真ん中に居た蟹 */, ume_shio_y16: [0], ume_shio_y25: [0], ume_shio_r378: [0, 1], ume_shio_260: [2, 3], kata_shio_1: [1, 2], iwa_shio_73: [0, 1] };
export const herasu = W => { for (const id in HIKU) { const s = W.sites.find(s => s.id === id); for (const i of HIKU[id]) if (s?.foes?.[i]) s.foes[i].gone9 = 1; } };
// ---- 道の空き（走って 12 秒を超える所）に置く、仕事をしている二〜三人。気づけば、その道具で襲う普通の者。場所は katachi/shio/oki_ba.js で選んだ
//  [名, x, z, 潮の引いた時だけか, [種, 真ん中からの x, z, 仕事, ほか]…]。向きを書かない者は、真ん中を向く
const KAKO = [
  ['mon', -890.6, 1523.9, 0, ['resident', 0, 1.1, 'dig', { prop: 'spade' }], ['axe', .9, -1.0, 'loot']],
  ['ninau', -813.4, 1511.5, 0, ['spear', 0, 0, 'march', { michi: [[-11, 0], [15, .6]], id: 'shio_ninau' }], ['resident', 0, 0, 'march', { michi: [[-11, 0], [15, .6]], with: 'shio_ninau', back: 2.1, prop: 'futon' }], ['resident', 0, 0, 'march', { michi: [[-11, 0], [15, .6]], with: 'shio_ninau', back: 4.2, prop: 'futon' }]],
  ['tsumu', -517.7, 1422.5, 0, ['resident', -1.1, 0, 'cairn'], ['resident', 1.0, .7, 'cairn']],
  ['waru', -273.4, 1514.5, 1, ['axe', -1.0, .4, 'chop', { mat: 'wood' }], ['resident', 1.2, -.5, 'loot']],
  ['tsutsumi', -139.6, 1528.6, 0, ['spear', .9, .5, 'watch', { a: 1.6 }], ['axe', -.9, -.4, 'sit']],
  ['neru', -91.6, 1542.1, 0, ['axe', -1.3, .6, 'sleep'], ['axe', 1.2, .9, 'sleep'], ['spear', .1, -1.4, 'sit']],
  ['hirou', 201.8, 1566.2, 1, ['resident', -.8, .5, 'loot'], ['axe', .9, -.6, 'loot']],
  ['horu', 240.5, 1559.4, 1, ['resident', 0, 1.2, 'dig', { prop: 'spade' }], ['resident', .4, -1.2, 'dig', { prop: 'spade' }]],
  ['wa', 328, 1524.2, 0, ['axe', -1.2, .7, 'sit'], ['resident', 1.2, .7, 'sit'], ['spear', 0, -1.4, 'sit']],
  ['kuwa', 458, 1472, 1, ['resident', -1, .3, 'dig', { prop: 'spade' }], ['axe', 1.2, -.4, 'chop']],
  ['michi', 499.8, 1434.9, 0, ['spear', .9, -.3, 'watch', { a: -1.9 }], ['resident', -1.0, .5, 'cairn']],
  ['numa', 595.1, 1419.1, 1, ['resident', -1.0, .2, 'loot'], ['resident', 1.0, -.4, 'dig', { prop: 'spade' }]],
  ['kishi', 648.4, 1465.9, 0, ['axe', -.9, .6, 'chop', { mat: 'wood' }], ['resident', 1.0, -.3, 'loot']],
  ['fune', 599.8, 1628.9, 0, ['axe', -1.3, .4, 'chop', { mat: 'wood' }], ['axe', 1.2, .9, 'chop', { mat: 'wood' }], ['resident', .2, -1.5, 'loot']],
  ['hiban', 649.2, 1762.5, 0, ['resident', 0, 0, 'march', { michi: [[-5, -11], [5, 11]], id: 'shio_hiban', prop: 'lantern' }], ['spear', 0, 0, 'march', { michi: [[-5, -11], [5, 11]], with: 'shio_hiban', back: 2.4 }]],
  ['kagari', 668.8, 1799, 0, ['axe', -1.0, .4, 'sit'], ['spear', 1.1, -.3, 'watch', { a: .6 }]],
  ['oka', 93.6, 1532.9, 0, ['spear', .9, .2, 'watch', { a: 1.6 }], ['resident', -1.0, -.4, 'cairn']],
  ['semuke', 740.4, 1929.3, 1, ['resident', -.9, .2, 'sit', { a: -2.5 }], ['axe', .9, -.3, 'sit', { a: -2.5 }]] /* 籠の灯に背を向けて座る */ ];
/** 組の表を拠点へ（ほかの土地も使う）：na＝印の頭、region・level＝土地と段 */
export const kumiOku = (W, L, na, region, level) => { for (const [id, x, z, hiku, ...M] of L) if (!W.sites.some(s => s.id === 'mk_' + na + id)) W.sites.push(site(na + id, x, z, 16, level, region, M.map(([k, dx, dz, job, o = {}]) => { const { michi, id: nm, with: tsu, back, mat, prop, a = atan2(-dx, -dz) } = o; return { k, x: michi ? michi[0][0] : dx, z: michi ? michi[0][1] : dz, a, ...(hiku ? { tide: 'low' } : {}), ...(prop ? { prop } : {}), ...(job ? { job: michi ? { k: job, path: michi, ...(nm ? { id: nm } : {}), ...(tsu ? { with: tsu, back } : {}) } : { k: job, at: [dx, dz, a], ...(mat ? { mat } : {}) } } : {}) }; }))); };
export const kako = W => kumiOku(W, KAKO, 'k_', 'shio', 1);
for (const K of [Ido, Niguruma, Enden, Shiomachi]) K.nokoru = 1; // 営みは、品を渡した後も続く（一度きりの出来事ではない）
export const IT = { ido: Ido, niguruma: Niguruma, enden: Enden, shiomachi: Shiomachi };
