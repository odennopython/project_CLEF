// 都の奥：所ごとに緊張の種類を替える（docs/99）
//  Mimi      大書庫。読み手は目で気づかない。走る・跳ぶ・斬る音だけを聞く。歩けば、目の前を通れる
//  Seiretsu  鐘守の砦。整列した兵。一人が打たれるか、列へ踏み込むと、三人ずつ間を置いて出て来る
//  kurasa    王墓。雲の影が居座り、灯を持つ者だけが遠くから見える（橋の出来事と同じ口で日を落とす）
import { O } from './kazu.js';
const { hypot: H, min, max, abs } = Math, KURA = new Map(); let YAMI = 0;
/** 日を落とす強さ 0〜1。頼んだ者ごとに覚え、いちばん強い物を使う。R.fx には入れない（engine.js が fx の中を全部、最後の式の変数へ写す） */
export function kurasa(R, dare, k) { if (k > .004) KURA.set(dare, k); else if (!KURA.delete(dare) && !KURA.size && !R.kumoK9) return; const m = KURA.size ? min(1, max(...KURA.values())) : 0; R.kumoK9 = m; const q = R.tkP; if (q) { KURA.x0 ??= q.x; q.x = KURA.x0 * (1 - .66 * m) * (1 - YAMI); } const h = R.chP; /* 地上の屋外の昼の写し方。日だけ落とすと、霞と空が明るいまま残って白く濁る */ if (h) { KURA.h0 ??= h.x; h.x = KURA.h0 * (1 - .62 * m) * (1 - YAMI); } }
/** 日が雲に入る 0〜1：日・縁の光・空がまとめて鈍る。0 を渡すと戻る。毎コマ、同じ名で呼ぶ（docs/105 の 14「息を止める葦原」の口） */
export function kageru(R, dare, k) { kurasa(R, dare, .72 * k); R.namari[dare] = k > .004 ? .45 * k : 0; }
/** 灯がすべて落ちる 0〜1（宮殿の一度だけ）。画の全部が黒くなる。必ず 0 へ戻す事 */
export function yami(R, v) { YAMI = min(.985, max(0, v)); kurasa(R, 'yami', v > 0 ? .01 : 0); if (!v) kurasa(R, 'yami', 0); const q = R.tkP; if (q && KURA.x0) q.x = KURA.x0 * (1 - .66 * (R.kumoK9 ?? 0)) * (1 - YAMI); }
/** 王墓の暗がり：参道の口から奥へ、だんだん濃く */
export class Kurayami {
  constructor(d) { this.c = d.c; this.k = 0; }
  tick(dt, p) { const x = p.x - O.x, z = p.z - O.z, iri = z > -345 && z < -128 && x < -132 && x > -345 && p.y > 930, m = iri ? min(1, (-132 - x) / 34) : 0; this.k += (m - this.k) * min(1, dt * 1.1); if (this.k > .002 || this.on) { this.on = this.k > .004; kurasa(this.c.R, 'haka', this.on ? this.k : 0); } }
  sute() { this.k = 0; this.on = 0; kurasa(this.c.R, 'haka', 0); }
}
export class Mimi {
  constructor(d) { this.c = d.c; }
  /** 主人公の立てている音 0〜1：歩き 0、走り 1、技の当たりの間 1.6 */
  oto(dt) { const P = this.c.P, p = P.pos, q = this.q ??= p.clone(), v = H(p.x - q.x, p.z - q.z) / max(dt, 1e-3); q.copy(p); if (v > 30) return 0; const h = P.c?.hit, w = h && P.t > h[0] - .05 && P.t < h[1] + .1; this.v = (this.v ?? 0) + (v - (this.v ?? 0)) * min(1, dt * 7); return w ? 1.6 : P.inAir ? .7 : this.v > 3.3 ? min(1, (this.v - 3.3) / 1.6 + .35) : 0; }
  tick(dt) {
    const c = this.c, p = c.P.pos, n = this.oto(dt); for (const f of c.foes) { const D = f.def; if (D?.miru && f.view < D.miru) f.view = D.miru; /* 庭の弓：遠くまで見通す */ if (D?.tsuyo && !f.tuy9) { f.tuy9 = 1; const u = f.hp / f.max; f.max = Math.round(f.max * D.tsuyo); f.hp = f.max * u; f.echo = Math.round((f.echo ?? 0) * D.tsuyo); f.pz = f.poise = f.pz * 1.3; } /* 上の都：一人ずつ、強い者 */ if (f.def?.koto !== 'mimi' || f.dead || f.in9 === 2 || f.sdk9) continue; if (f.hp < f.max) { this.okiru(f); continue; } const d = H(f.pos.x - p.x, f.pos.z - p.z), y = abs(f.pos.y - p.y); f.yT9 = c.T + .4; f.aggro = 0;
      f.kik9 = max(0, (f.kik9 ?? 0) + (y < 4 && d < 13 && !c.P.dead ? n * (1.25 - d / 13) * 1.5 : 0) * dt - (n ? 0 : .45 * dt)); if (y < 4 && d < 1.3) f.kik9 += dt * 1.2; /* ぶつかる */
      if (f.kik9 > 1) { this.okiru(f); continue; } const ao = f.kik9 > .38; if (ao && !f.kao9) { f.kao9 = 1; if (/^hiza9/.test(f.cn ?? '')) { f.c = null; f.cn = ''; } c.A.bell?.(.10, { id: 'tk_mimi' }); } /* 顔を上げる：ここで止まれば、また読み始める */ else if (f.kao9 && f.kik9 < .05) f.kao9 = 0; if (ao) { const a = Math.atan2(p.x - f.pos.x, p.z - f.pos.z) - f.face; f.face += Math.atan2(Math.sin(a), Math.cos(a)) * min(1, dt * 2.4); } else if (!f.kao9 && !f.c) f.play('hiza9_' + f.kind, .4); }
  }
  okiru(f) { f.in9 = 2; f.yT9 = 0; if (/^hiza9/.test(f.cn ?? '')) { f.c = null; f.cn = ''; } f.aggro = 1; f.cd = max(f.cd ?? 0, .6); }
}
export class Seiretsu {
  constructor(d, koto = 'seiretsu', yoru = 7.5) { this.c = d.c; this.on = 0; this.koto = koto; this.yoru = yoru; }
  tick(dt) {
    const c = this.c, p = c.P.pos, L = c.foes.filter(f => f.def?.koto === this.koto && !f.dead); if (!L.length) { this.on = 0; return; } const T = c.T;
    if (!this.on) { const w = L.some(f => f.hp < f.max || !f.sdk9 && !c.P.dead && abs(f.pos.y - p.y) < 3 && H(f.pos.x - p.x, f.pos.z - p.z) < this.yoru); if (!w) { for (const f of L) { f.yT9 = T + .4; if (f.aggro) f.aggro = 0; } return; } for (const f of L) if (/^hiza9/.test(f.cn ?? '')) { f.c = null; f.cn = ''; } this.on = 1; this.t = 0; c.A.clang?.(1); c.ctx.vib?.(16); }
    if (c.P.dead) { this.on = 0; return; } this.t -= dt; const de = L.filter(f => f.de9), mada = L.filter(f => !f.de9); for (const f of mada) if (f.hp < f.max) { f.de9 = 1; f.yT9 = 0; f.aggro = 1; } else { f.yT9 = T + .4; f.aggro = 0; const a = Math.atan2(p.x - f.pos.x, p.z - f.pos.z) - f.face; f.face += Math.atan2(Math.sin(a), Math.cos(a)) * min(1, dt * 3); }
    /* 前の三人が一人以下になるか、12 秒たって三人以下なら、近い順に次の三人（同時は六人まで） */ if (mada.length && (this.t < 0 && de.length < 4 || de.length < 2 && this.t < 9)) { this.t = 12; mada.sort((a, b) => H(a.pos.x - p.x, a.pos.z - p.z) - H(b.pos.x - p.x, b.pos.z - p.z)).slice(0, 3).forEach((f, i) => { f.de9 = 1; f.yT9 = 0; f.aggro = 1; f.cd = .5 + i * .7; }); }
    if (this.on && !de.some(f => f.aggro) && de.length && H(L[0].pos.x - p.x, L[0].pos.z - p.z) > 45) { this.on = 0; for (const f of L) f.de9 = 0; } /* 逃げ切った */
  }
}
