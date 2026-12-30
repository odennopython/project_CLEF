// 仕事をしながら漏れる音（監査 C09・核 docs/27）：葬れる人が、手を動かしながら口笛を吹き、歯の間で息をし、道具で拍を打つ。言葉も声も無い。
//  その拍の中に「手が仕事へ戻る瞬間」（shizume.js の when・people.js）と同じ癖を入れる。画面では言わない
//   機を織る女：手が止まっている間の終わりに、足で三つ踏む。三つ目の後に、手が機へ戻る ＝ 戦いでは、刃が三度当たると戻る
//   舟大工　　：最後の二打だけ響かない。口笛もそこで切れ、指で継ぎ目を確かめる ＝ 戦いでは、二度続けて空を打つと確かめる
//   鍵の男　　：歩く間は鍵束が鳴り、戸の手前で、鍵も口笛も止む ＝ 戦いでは、戸の傍で錠を試す
//   残りの人は、戦いの中で何を待つか（shizume.js の when）ごとに、同じ事を待つ
//   荷を預かる女（離れる者を待つ）：こちらが遠ざかると、上がる二音で呼び止める
//   老女・墓を掘る者（誰も来ない間を待つ）：動く者が近いと黙り、じっとしていると、吸って歌い出す ／ 綱の番（同じ物を待つ）：合図を二つ吹き、2.4秒、返事を待つ。無いと、手が綱へ戻る
//   長（五度に一度）：籤を四つそろえ、五つ目を引く ／ 鍛冶（刃の音）：刃が鳴ると、口笛が止み、掌が継いだ鐘を押さえる
//   魚の女・宿の主（自分の仕事場）：竿や寝床に手が触れている間だけ歌う ／ 棺屋：重く一つ置いた後に、板を指で測る
//   漁師の妻：結んだ糸をほどき、手が空になると、吸って止まる
//   浜：板の人夫＝空を二度引いて、木に当てる ／ 水夫＝船板を指で三つ叩き、返りを聞いてから鋸を当てる ／ 子の父＝弱く打ち、小舟へ二度「しー」と息を吐いて、撫でる ／ 蓋の人夫＝四つ打って、五つ目が重い ／ 網の手＝近づくと手が止まり、離れると錘が鳴る
//  遠さの三段：20m＝誰か居る（口笛と、道具の芯） ／ 8m＝何をしているか（歯の息・響かない打ち・足） ／ 3m＝拍の癖（指・吸って吐く）
//  節は島の歌（shima_field）と同じ切れ端。誰も、最後の一つ（主音のレ）まで吹かない
const DAN = { to: { ref: 4.5, max: 30 }, naka: { ref: 2.4, max: 12.5 }, chika: { ref: 1.3, max: 5.2 } };
const FUSHI = [[0, 1, -5], [0, 1, 8, 7], [5, 3, 1, 3, 0]]; // ラ シ♭ ミ ／ ラ シ♭ ファ ミ ／ レ ド シ♭ ド ラ（半音。0＝ラ）
// who: [手順, 口笛の高さ, 口笛の量dB]。浜の五人は村の節を知らない（口笛 -99＝吹かない）
const HITO = { mura_hata: ['loom', .98, -9], mura_funadaiku: ['caulk', .75, 0], mura_kagi: ['keys', .89, -1], mura_azukari: ['ticket', 1.06, -3], mura_nuu: ['clothes', 1.12, -5], mura_tsuna: ['tsuna', .80, 0], mura_osa: ['lots', .71, -4], mura_kaji: ['bellows', .77, 0], mura_hosu: ['fish', 1.02, -2], mura_yado: ['haul', .84, -2], mura_hitsugi: ['saw', .67, -4], mura_gyofu: ['ami', .94, -3],
  hama_hori: ['dig', .75, -99], hama_ami: ['ami2', .84, -99], hama_ita: ['kara2', .8, -99], hama_suifu: ['mitsu', .9, -99], hama_chichi: ['ko', .71, -99], hama_futa: ['itsutsu', .8, -99] };
export const UTAU = Object.keys(HITO);
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Uta {
  constructor(A) { this.A = A; this.m = new WeakMap(); this.naru = []; this.yasumi = 0; this.jitto = 9; }
  /** 静かな時か（仕事の音の順番を、予兆の次に上げてよいか） */
  get shizuka() { return this.A.c.currentTime > this.yasumi; }
  put(f, n, dan, o = {}) { if (/^(breath|uta)\//.test(n)) return; /* 口笛・息・歌は鳴らさない。道具の音だけ（オーナー 12/30） */ const p = f.pos, h = o.h ?? 1.5, v = this.A.play(n, { p: { x: p.x + Math.sin(f.face ?? 0) * .3, y: p.y + h, z: p.z + Math.cos(f.face ?? 0) * .3 }, pri: 7.5, late: .1, occ: 1, j: .008, ...DAN[dan], ...o }); if (v) this.naru.push([this.A.c.currentTime + 1, v, f]); return v; }
  tomeru(f) { this.naru = this.naru.filter(([t, v, g]) => { if (f && g !== f) return true; if (t > this.A.c.currentTime) v.kill(); return false; }); }
  // 節の次の一つ。一続きが終わるごとに、次の切れ端へ。続きの途中で切れてよい
  oto(q, r, len = 99) { const L = FUSHI[q.k % 3]; if (q.i >= Math.min(L.length, len)) return null; return r * 2 ** (L[q.i++] / 12); }
  tsugi(q) { if (q.i) { q.k++; q.i = 0; } }
  frame(x) {
    const A = this.A, now = A.c.currentTime, P = x.P, dt = Math.min(.1, now - (this.t ?? now)); this.t = now; this.jitto = Math.hypot(P.vx ?? 0, P.vz ?? 0) > .5 || P.c?.hit ? 0 : this.jitto + dt; /* じっとしている秒 */ this.naru = this.naru.filter(q => q[0] > now);
    if (x.boss && !x.boss.dead || x.foes.some(f => f.aggro && !f.dead && near(f.pos, P.pos) < 26)) { if (this.naru.length) this.tomeru(); this.yasumi = now + 6; return; } if (now < this.yasumi) return;
    for (const f of x.foes) {
      const w = HITO[f.who?.id], J = f.J; if (!w || !J || f.hid) continue; const d = near(f.pos, P.pos); if (d > 46) continue; A._pack('uta'); if (f.dead || f.aggro || d > 30) continue;
      let q = this.m.get(f); if (!q) this.m.set(f, q = { k: Math.random() * 3 | 0, i: 0, s: null, u: 0, ft: 0, w, d }); q.dt = dt; q.v = dt > 0 ? (d - q.d) / dt : 0; q.d = d; q.P = P; const s = J.step; if (s !== q.s) { q.s = s; q.u = 0; } const once = (k, c) => c && !(q.u & k) && (q.u |= k, 1); if (s) this[w[0]](f, J, s, q, once);
    }
  }
  // 口笛の一音。節が尽きたら null（loop なら次の切れ端の頭へ）
  fue(f, q, o = {}, loop) { const [, r, dB] = q.w; if (dB < -90) { if (o.iki !== 0) this.put(f, 'breath/out_soft', 'naka', { dB: -6, r: r * 1.05 }); return 1; } let k = this.oto(q, r); if (!k) { if (!loop) return null; this.tsugi(q); k = this.oto(q, r); } return this.put(f, 'uta/fue', 'to', { r: k, dB, ...o }); }
  // 誰も来ない間を待つ人：近く（9m）で動く者が居れば黙る。じっとして2.4秒で、吸って、歌い出す
  machi(f, q) { const on = q.d > 9 || this.jitto > 2.4; if (on !== q.on) { if (!on) { this.tomeru(f); this.tsugi(q); } else if (q.on !== undefined && q.d <= 9) { this.put(f, 'uta/su', 'naka', { r: .95, dB: 2 }); q.ma = .75; } q.on = on; } if (q.ma > 0) { q.ma -= q.dt; return false; } return on; }
  // t0 から per 秒おきに n 音（動きの中の時刻）
  narabe(f, q, once, t, t0, per, n, k0 = 1024) { for (let i = 0; i < n; i++) if (once(k0 << i, t >= t0 + per * i)) this.fue(f, q, {}, 1); }
  ticket(f, J, s, q, once) { // 差し出した札を受け取らずに離れると、呼び止める
    q.yb = Math.max(0, (q.yb ?? 0) - q.dt); if (q.v > .7 && q.d > 2.7 && q.d < 12) q.hn = (q.hn ?? 0) + q.dt; else if (q.v < .2) q.hn = 0; if (q.hn > .3 && !q.yb) { q.yb = 5; q.hn = 0; const r = q.w[1]; this.put(f, 'uta/fue', 'to', { r: r * 1, dB: 2 }); this.put(f, 'uta/fue', 'to', { r: r * 1.335, dB: 3, delay: .30 }); this.put(f, 'work/tag', 'naka', { dB: 2, delay: .62 }); }
    if (f.cn === 'jt_offer') { if (once(1, f.t >= .5)) this.put(f, 'uta/su', 'naka', { r: 1.05 }); if (!q.yb) this.narabe(f, q, once, f.t, 1.3, .8, 3); if (once(2, f.t >= 4.4)) this.put(f, 'breath/out_soft', 'naka', { dB: -1, r: 1.08 }); if (once(4, f.t >= 5.2)) this.put(f, 'foley/cloth', 'chika', { h: 1, dB: -2 }); } }
  clothes(f, J, s, q, once) { const on = this.machi(f, q); if (f.cn !== 'jo_hang') return; if (once(4, f.t >= 6.1)) this.put(f, 'breath/spent', 'naka', { dB: -7, r: 1.12 }); for (const [i, t] of [[0, 2.8], [1, 3.6]]) if (once(1 << i, f.t >= t)) this.put(f, 'foley/cloth', 'chika', { h: 1, dB: 0, r: 1.1 }); /* 指で丈を測る */ if (on) this.narabe(f, q, once, f.t, 1.0, 1.05, 8); }
  tsuna(f, J, s, q, once) { // 下りて来ない相方へ、合図を二つ。黙って2.4秒待ち、綱を締める
    if (f.cn !== 'jm_tie') return; const r = q.w[1]; if (once(1, f.t >= .5)) this.put(f, 'uta/fue', 'to', { r: r * 1.335, dB: 2 }); if (once(2, f.t >= .92)) this.put(f, 'uta/fue', 'to', { r, dB: 1 }); if (once(4, f.t >= 1.3)) this.put(f, 'breath/in_soft', 'chika', { dB: -4, r: .9 }); for (const [i, t] of [[3, 3.5], [4, 3.8]]) if (once(1 << i, f.t >= t)) this.put(f, 'foley/grip', 'naka', { h: 1.1, dB: 2, r: .9 }); if (once(32, f.t >= 5.0)) this.put(f, 'breath/out_soft', 'naka', { dB: -1, r: .88 }); }
  ami2(f, J, s, q, once) { // 近づく者が居ると手が止まる。離れて行くと、すぐ錘が鳴り出す（じっとしている者には、五秒で諦めて戻る）
    if (q.d < 12 && q.v < -.5) q.tm = 5; else if (q.d > 12 || q.v > .5) { if (q.tm > 0) { q.tm = 0; this.put(f, 'uta/su', 'naka', { r: .9, dB: 1 }); } } else if (q.tm > 0) q.tm -= q.dt; if (q.tm > 0 || f.cn !== 'jm_tie') return; for (let i = 0; i < 5; i++) if (once(1 << i, f.t >= .4 + 1.05 * i)) { this.put(f, 'foley/mail', 'to', { h: .5, dB: -1 - 2 * (i % 2), r: 1.25 }); if (i % 2) this.put(f, 'breath/out_soft', 'naka', { dB: -5, r: .9 }); } if (once(32, f.t >= 1.0)) this.put(f, 'foley/leather', 'chika', { h: 1.1, dB: -4, r: 1.5 }); }
  mitsu(f, J, s, q, once) { if (f.cn !== 'jb_saw') return; for (let i = 0; i < 3; i++) if (once(1 << i, f.t >= .15 + .32 * i)) this.put(f, 'work/tag', 'to', { h: .9, dB: 1, r: .62 }); if (once(8, f.t >= 1.75)) this.put(f, 'breath/in_soft', 'chika', { dB: -4, r: .95 }); if (once(16, f.t >= 3.4)) this.put(f, 'breath/spent', 'naka', { dB: -7, r: 1 }); }
  ko(f, J, s, q, once) { if (f.cn === 'ja_caulk') { if (once(1, f.t >= .1)) this.put(f, 'breath/in_soft', 'chika', { dB: -8, r: .95 }); return; } if (f.cn === 'ja_feel') { if (once(1, f.t >= .35)) this.put(f, 'uta/ha', 'naka', { h: .7, r: .55, dB: 4 }); if (once(2, f.t >= 1.35)) this.put(f, 'uta/ha', 'naka', { h: .7, r: .52, dB: 2 }); if (once(4, f.t >= 1.0)) this.put(f, 'foley/grip', 'chika', { h: .7, dB: -5, r: .8 }); } }
  itsutsu(f, J, s, q, once) { if (f.cn === 'ja_caulk') { if (once(2, f.t >= .08)) this.put(f, 'breath/in_soft', 'chika', { dB: -8, r: .92 }); if (once(1, f.t >= .37)) this.put(f, 'breath/out_hard', s.tsuyo > 1 ? 'naka' : 'chika', { dB: s.tsuyo > 1 ? -4 : -12, r: .92 }); return; } if (f.cn === 'ja_feel') { if (once(1, f.t >= .7)) this.put(f, 'foley/grip', 'naka', { h: .7, dB: 0, r: 1.2 }); if (once(2, f.t >= 1.6)) this.put(f, 'foley/grip', 'chika', { h: .7, dB: -3, r: 1.1 }); } }
  dig(f, J, s, q, once) { const on = this.machi(f, q); if (f.cn === 'jg_dig') { if (once(1, f.t >= .56)) this.put(f, 'breath/out_hard', 'naka', { dB: -9, r: .9 }); if (on && once(2, f.t >= 1.9)) this.put(f, 'uta/ha', 'naka', { r: this.oto(q, .74) ?? (this.tsugi(q), this.oto(q, .74)), dB: 0 }); } else if (f.cn === 'jg_wipe' && once(1, f.t >= 2)) this.put(f, 'breath/spent', 'naka', { dB: -6, r: .95 }); }
  lots(f, J, s, q, once) { if (f.cn !== 'jc_lot') return; if (once(64, f.t >= .15)) this.put(f, 'foley/cloth', 'chika', { h: 1.1, dB: -3, r: 1.2 }); if (once(128, f.t >= 1.75)) this.put(f, 'foley/grip', 'chika', { h: 1.2, dB: -3, r: 1.4 }); for (let i = 0; i < 4; i++) if (once(1 << i, f.t >= .4 + .4 * i)) this.put(f, 'work/tag', 'naka', { h: 1.1, dB: -5 - i % 2, r: 1.25 }); if (once(16, f.t >= 1.98)) { this.put(f, 'work/tag', 'naka', { h: 1.2, dB: 2, r: .8 }); this.put(f, 'uta/su', 'naka', { r: .8, dB: 1, delay: .12 }); } /* 五つ目を引く。目を閉じて、息を止める */ if (once(32, f.t >= 4.3)) this.put(f, 'breath/out_soft', 'naka', { dB: 0, r: .84 }); this.narabe(f, q, once, f.t, 5.2, .8, 3); }
  bellows(f, J, s, q, once) { // 刃が鳴ると、継いだ鐘を隠す
    q.ks = Math.max(0, (q.ks ?? 0) - q.dt); if (q.P.c?.hit && q.d < 14 && !q.ks) { q.ks = 5; this.tomeru(f); this.tsugi(q); this.put(f, 'uta/kara', 'to', { dB: 3, r: 1.5 }); this.put(f, 'uta/su', 'naka', { r: .85, dB: 2, delay: .1 }); } if (q.ks > 0) return;
    if (f.cn === 'jk_tread') { if (once(1, f.t >= .44)) this.fue(f, q, {}, 0); if (once(2, f.t >= .1)) this.put(f, 'breath/in_soft', 'chika', { dB: -8, r: .9 }); } else if (f.cn === 'jk_look') { if (once(1, 1)) this.tsugi(q); if (once(2, f.t >= 1.2)) this.put(f, 'breath/out_soft', 'naka', { dB: -2, r: .86 }); } }
  fish(f, J, s, q, once) { if (s.go) { if (once(1, 1)) this.tomeru(f); return; } if (f.cn === 'jf_flip') { this.narabe(f, q, once, f.t, .45, .6, 3); if (once(2, f.t >= 1.5)) this.put(f, 'breath/out_soft', 'chika', { dB: -6, r: 1.1 }); } else if (f.cn === 'jf_give') { if (once(1, f.t >= 2.4)) this.put(f, 'uta/ha', 'naka', { r: 1.5, dB: 1 }); if (once(2, f.t >= 2.75)) this.put(f, 'uta/ha', 'naka', { r: 1.5, dB: 0 }); } } /* 猫を呼ぶ歯の音 */
  haul(f, J, s, q, once) { if (s.go) { if (once(1, 1)) { this.tomeru(f); this.tsugi(q); } q.hk = (q.hk ?? 0) + q.dt; if (q.hk > 1.5) { q.hk = 0; this.put(f, 'breath/out_hard', 'naka', { dB: -8, r: .86 }); } return; } if (f.cn === 'jh_down') { for (const [i, t] of [[0, 1.6], [1, 2.2]]) if (once(1 << i, f.t >= t)) this.put(f, 'foley/cloth_big', 'chika', { h: .4, dB: -2 }); this.narabe(f, q, once, f.t, .9, .7, 4); } } /* 寝床を敷く間だけ歌う */
  saw(f, J, s, q, once) { if (f.cn !== 'jb_saw') return; this.narabe(f, q, once, f.t, .1, .6, 2); if (once(1, f.t >= 1.7)) this.put(f, 'uta/su', 'naka', { r: .8, dB: 0 }); if (once(32, f.t >= .75)) this.put(f, 'foley/leather', 'chika', { h: 1, dB: -3, r: .9 }); if (once(2, f.t >= 3.3)) this.put(f, 'uta/kara', 'to', { h: .8, dB: 4, r: .62 }); for (const [i, t] of [[2, 4.0], [3, 4.25], [4, 4.5]]) if (once(1 << i, f.t >= t)) this.put(f, 'uta/ashi', 'naka', { h: .8, dB: -4, r: 1.7 }); } /* 重く一つ置いて、指で測る */
  ami(f, J, s, q, once) { if (f.cn !== 'jm_tie') return; this.narabe(f, q, once, f.t, .3, .9, 4); if (once(1, f.t >= 4.45)) { this.tomeru(f); this.tsugi(q); this.put(f, 'uta/su', 'naka', { r: 1.05, dB: 2 }); } if (once(2, f.t >= .8)) this.put(f, 'foley/leather', 'chika', { h: 1.1, dB: -4, r: 1.5 }); } /* ほどけて、手が空になる */
  kara2(f, J, s, q, once) { if (f.cn !== 'jb_saw') { if (once(1, s.w)) this.put(f, 'breath/out_soft', 'naka', { dB: -3, r: q.w[1] * 1.1 }); return; } for (const [i, t] of [[0, .35], [1, .80]]) if (once(1 << i, f.t >= t)) this.put(f, 'uta/su', 'to', { h: .9, r: .62, dB: -1 }); /* 空を二度引く */ if (once(4, f.t >= 1.9)) this.put(f, 'breath/in_soft', 'chika', { dB: -4, r: .9 }); if (once(8, f.t >= 3.4)) this.put(f, 'breath/out_soft', 'naka', { dB: -3, r: q.w[1] * 1.1 }); }
  loom(f, J, s, q, once) {
    if (s.w) { if (s.w < 1.45) return; if (once(1, 1)) this.tsugi(q); for (let i = 0; i < 3; i++) if (once(2 << i, s.t >= s.w - 1.35 + .45 * i)) this.put(f, 'uta/ashi', 'naka', { h: .1, dB: 1 + i, r: 1 + .05 * i }); if (once(32, s.t >= s.w - .42)) this.put(f, 'breath/in_soft', 'chika', { dB: -4, r: 1.12 }); return; }
    if (f.cn !== 'jl_weave') return; if (once(1, f.t >= 1.46)) { if (q.i >= FUSHI[q.k % 3].length + 1) this.tsugi(q); const r = this.oto(q, q.w[1]); if (r) { this.put(f, 'uta/ha', 'naka', { r, dB: 3 }); this.put(f, 'uta/fue', 'to', { r, dB: q.w[2] }); } else q.i++; } /* 一織りに一つ。言い終えたら、一織り休む */
    if (once(2, f.t >= 1.96)) this.put(f, 'breath/out_soft', 'chika', { dB: -5, r: 1.12 });
  }
  caulk(f, J, s, q, once) {
    if (/^ja_(caulk|kara)$/.test(f.cn)) { if (once(1, f.t >= .37)) { if (s.kara) { if (!q.kr) { q.kr = 1; this.tomeru(f); this.tsugi(q); } } else { q.kr = 0; this.fue(f, q, { iki: 0 }); this.put(f, 'breath/out_hard', 'chika', { dB: -12, r: .86, delay: .03 }); } } return; }
    if (f.cn === 'ja_feel') { if (once(1, f.t >= .5)) this.put(f, 'uta/su', 'naka', { r: .84, dB: 1 }); if (once(2, f.t >= .75)) this.put(f, 'foley/grip', 'chika', { h: .8, dB: -3, r: .8 }); if (once(4, f.t >= 1.45)) this.put(f, 'foley/grip', 'chika', { h: .8, dB: -5, r: .9 }); if (once(8, f.t >= 2.35)) this.put(f, 'breath/out_soft', 'naka', { dB: -2, r: .84 }); }
  }
  keys(f, J, s, q, once) {
    if (s.go) { const L = s.go[2] === 'door' ? near(f.pos, { x: s.go[0], z: s.go[1] }) : 9; if (L < 2.6) { if (once(1, 1)) { this.tomeru(f); this.tsugi(q); this.put(f, 'foley/grip', 'chika', { h: .9, dB: 0, r: 1.1 }); } return; } /* 握る */ if (J.ft !== q.ft) { q.ft = J.ft; if (J.ft % 8 === 4) this.put(f, 'breath/out_soft', 'chika', { dB: -4, r: .92 }); if (J.ft % 4 === 2) { const r = this.oto(q, .89); if (r) this.put(f, 'uta/fue', 'to', { r, dB: -1 }); else if (Math.random() < .4) this.tsugi(q); } } return; }
    if (f.cn === 'jn_lift') for (let i = 0; i < 4; i++) if (once(16 << i, f.t >= .6 + 1.1 * i)) { let r = this.oto(q, .89); if (!r) { this.tsugi(q); r = this.oto(q, .89); } this.put(f, 'uta/fue', 'to', { r, dB: -1 }); } /* 灯をかざして見る間は、口笛が続く。両方止むのは、戸の前だけ */
    if (f.cn === 'jn_try') { if (once(1, f.t >= .5)) this.put(f, 'uta/su', 'naka', { r: .92 }); if (once(2, f.t >= 2.5)) this.put(f, 'breath/out_soft', 'naka', { dB: 0, r: .9 }); }
  }
}
