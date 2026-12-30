// 塩の土地の営み（docs/101 の 3・4・5・6）。立って待つ者を置かず、何かをしている一組に出会わせる。説明の文は出さない
//  Ido        真水の井。桶を提げた者が並ぶ。列の後ろに付けば、誰も構わない。番が来れば飲める。横から井戸へ寄ると、手も列も止まり、退くまでみながこちらを見ている
//  Niguruma   車輪の外れた荷車。そばで得物を振らずに居ると、荷車が起き、二人は下敷きの荷を抜いて先へ行き、道の先で礼を置く
//  Enden      塩田を横一列で掻く者。掻くたびに一歩ずつ下がり、端まで来ると向きを変える。列に触れるか打つまで、手を止めない
//  Shiomachi  潮を待つ者。沖を向いて座る。潮が満ちると（鐘）、一斉に立って沖へ歩き、胸まで浸かって戻る。満ちない間は、時々一人が波打ち際まで見に行く
import { THREE } from '../engine.js';
import { Ba, site, muku } from '../michikusa4.js';
const { hypot: H, atan2, min, max, abs, sin: S, cos: C, PI } = Math;
/** 仕事の者（jobs.js）に気づかせない */
const shiranu = (c, f) => { f.yT9 = c.T + .4; f.aggro = 0; if (f.sus > .1) f.sus = .1; };
/** 持ち場を移す：仕事の足（毎秒 1.3m）で歩いて行き、着いたら a を向く */
const utsuru = (f, x, z, a) => { const J = f.J; if (!J) return; if (J.at && H(J.at[0] - x, J.at[1] - z) < .05 && abs(J.at[2] - a) < .01) return; J.at = [x, z, a]; J.home = [x, z, a]; f.home_ = 1; f.home.x = x; f.home.z = z; f.c = null; f.cn = ''; };
const okoru = (c, L, p, cd = .4) => { for (const f of L) if (!f.dead) { f.yT9 = 0; f.sus = 1; f.seen = { x: p.x, y: p.y, z: p.z }; f.seenT = c.T; f.aggro = 1; f.cd = cd + Math.random() * 1.2; } };
const hito = (x, z, a, koto, job, o = {}) => ({ k: 'resident', x, z, a, koto, job, ...o });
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
const iku = (f, x, z, a) => { const J = f.J; if (!J) return; if (J.K && !f.ik9) { f.ik9 = 1; f.c = null; f.cn = ''; } if (H(f.pos.x - x, f.pos.z - z) > .35) { J.at = J.home = [x + S(a) * .8, z + C(a) * .8, a]; f.home_ = 1; } f.home.x = x; f.home.z = z; };
// ---- 塩田を掻く列
const EN = [-592.6, 1357.9], EK = 9; /* 南の半分には沈んだ艀が在る */
export class Enden extends Ba {
  constructor(m) { super(m, 'enden', EN[0], 1374, 70); }
  static site() { return site('enden', EN[0], 1374, 30, 1, 'shio', [-3.4, -1.7, 0, 1.7, 3.4].map(x => hito(x, EN[1] - 1374, PI, 'mk_kaku', { k: 'shio', at: [x, EN[1] - 1374, PI], kazu: EK }))); }
  go(dt, p, L) { const c = this.c, M = L.filter(f => !f.dead); if (!M.length) { if (this.d9 && !this.m.s.enden) { this.hako(p, 'shio', 1); this.sumi(); } return; } if (this.d9 === 2) return; this.d9 = 1; if (M.some(f => f.hp < f.max || H(f.pos.x - p.x, f.pos.z - p.z) < 1.1 && abs(f.pos.y - p.y) < 1.5)) { this.d9 = 2; okoru(c, M, p); return; } for (const f of M) shiranu(c, f); }
  modoru() { this.d9 = 0; }
}
/** 近くに一人ずつ立っていた者を、上の三組へ数え替える（増やした分を、ここで引く） */
const HIKU = { ume_shio_y16: [0], ume_shio_y25: [0], ume_shio_r378: [0, 1], ume_shio_260: [2, 3], kata_shio_1: [1, 2], iwa_shio_73: [0, 1] };
export const herasu = W => { for (const id in HIKU) { const s = W.sites.find(s => s.id === id); for (const i of HIKU[id]) if (s?.foes?.[i]) s.foes[i].gone9 = 1; } };
export const IT = { ido: Ido, niguruma: Niguruma, enden: Enden };
