// 仕事をしながら漏れる音（監査 C09・核 docs/27）：葬れる人が、手を動かしながら口笛を吹き、歯の間で息をし、道具で拍を打つ。言葉も声も無い。
//  その拍の中に「手が仕事へ戻る瞬間」（shizume.js の when・people.js）と同じ癖を入れる。画面では言わない
//   機を織る女：手が止まっている間の終わりに、足で三つ踏む。三つ目の後に、手が機へ戻る ＝ 戦いでは、刃が三度当たると戻る
//   舟大工　　：最後の二打だけ響かない。口笛もそこで切れ、指で継ぎ目を確かめる ＝ 戦いでは、二度続けて空を打つと確かめる
//   鍵の男　　：歩く間は鍵束が鳴り、戸の手前で、鍵も口笛も止む ＝ 戦いでは、戸の傍で錠を試す
//  遠さの三段：20m＝誰か居る（口笛と、道具の芯） ／ 8m＝何をしているか（歯の息・響かない打ち・足） ／ 3m＝拍の癖（指・吸って吐く）
//  節は島の歌（shima_field）と同じ切れ端。誰も、最後の一つ（主音のレ）まで吹かない
const DAN = { to: { ref: 4.5, max: 30 }, naka: { ref: 2.4, max: 12.5 }, chika: { ref: 1.3, max: 5.2 } };
const FUSHI = [[0, 1, -5], [0, 1, 8, 7], [5, 3, 1, 3, 0]]; // ラ シ♭ ミ ／ ラ シ♭ ファ ミ ／ レ ド シ♭ ド ラ（半音。0＝ラ）
const HITO = { mura_hata: 'loom', mura_funadaiku: 'caulk', mura_kagi: 'keys' }, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Uta {
  constructor(A) { this.A = A; this.m = new WeakMap(); this.naru = []; this.yasumi = 0; }
  /** 静かな時か（仕事の音の順番を、予兆の次に上げてよいか） */
  get shizuka() { return this.A.c.currentTime > this.yasumi; }
  put(f, n, dan, o = {}) { const p = f.pos, h = o.h ?? 1.5, v = this.A.play(n, { p: { x: p.x + Math.sin(f.face ?? 0) * .3, y: p.y + h, z: p.z + Math.cos(f.face ?? 0) * .3 }, pri: 7.5, late: .1, occ: 1, j: .008, ...DAN[dan], ...o }); if (v) this.naru.push([this.A.c.currentTime + 1, v, f]); return v; }
  tomeru(f) { this.naru = this.naru.filter(([t, v, g]) => { if (f && g !== f) return true; if (t > this.A.c.currentTime) v.kill(); return false; }); }
  // 節の次の一つ。一続きが終わるごとに、次の切れ端へ。続きの途中で切れてよい
  oto(q, r, len = 99) { const L = FUSHI[q.k % 3]; if (q.i >= Math.min(L.length, len)) return null; return r * 2 ** (L[q.i++] / 12); }
  tsugi(q) { if (q.i) { q.k++; q.i = 0; } }
  frame(x) {
    const A = this.A, now = A.c.currentTime, P = x.P; this.naru = this.naru.filter(q => q[0] > now);
    if (x.boss && !x.boss.dead || x.foes.some(f => f.aggro && !f.dead && near(f.pos, P.pos) < 26)) { if (this.naru.length) this.tomeru(); this.yasumi = now + 6; return; } if (now < this.yasumi) return;
    for (const f of x.foes) {
      const w = HITO[f.who?.id], J = f.J; if (!w || !J || f.hid) continue; const d = near(f.pos, P.pos); if (d > 46) continue; A._pack('uta'); if (f.dead || f.aggro || d > 30) continue;
      let q = this.m.get(f); if (!q) this.m.set(f, q = { k: Math.random() * 3 | 0, i: 0, s: null, u: 0, cn: '', ft: 0 }); const s = J.step; if (s !== q.s) { q.s = s; q.u = 0; } const once = (k, c) => c && !(q.u & k) && (q.u |= k, 1); if (s) this[w](f, J, s, q, once);
    }
  }
  loom(f, J, s, q, once) {
    if (s.w) { if (s.w < 1.45) return; if (once(1, 1)) this.tsugi(q); for (let i = 0; i < 3; i++) if (once(2 << i, s.t >= s.w - 1.35 + .45 * i)) this.put(f, 'uta/ashi', 'naka', { h: .1, dB: 1 + i, r: 1 + .05 * i }); if (once(32, s.t >= s.w - .42)) this.put(f, 'breath/in_soft', 'chika', { dB: -4, r: 1.12 }); return; }
    if (f.cn !== 'jl_weave') return; if (once(1, f.t >= 1.46)) { if (q.i >= FUSHI[q.k % 3].length + 1) this.tsugi(q); const r = this.oto(q, .98); if (r) { this.put(f, 'uta/ha', 'naka', { r, dB: 3 }); this.put(f, 'uta/fue', 'to', { r, dB: -9 }); } else q.i++; } /* 一織りに一つ。言い終えたら、一織り休む */
    if (once(2, f.t >= 1.96)) this.put(f, 'breath/out_soft', 'chika', { dB: -5, r: 1.12 });
  }
  caulk(f, J, s, q, once) {
    if (f.cn === 'ja_caulk') { if (once(1, f.t >= .37)) { if (s.kara) { if (!q.kr) { q.kr = 1; this.tomeru(f); this.tsugi(q); } } else { q.kr = 0; const r = this.oto(q, .75); if (r) this.put(f, 'uta/fue', 'to', { r, dB: 0 }); this.put(f, 'breath/out_hard', 'chika', { dB: -12, r: .86, delay: .03 }); } } return; }
    if (f.cn === 'ja_feel') { if (once(1, f.t >= .5)) this.put(f, 'uta/su', 'naka', { r: .84, dB: 1 }); if (once(2, f.t >= .75)) this.put(f, 'foley/grip', 'chika', { h: .8, dB: -3, r: .8 }); if (once(4, f.t >= 1.45)) this.put(f, 'foley/grip', 'chika', { h: .8, dB: -5, r: .9 }); if (once(8, f.t >= 2.35)) this.put(f, 'breath/out_soft', 'naka', { dB: -2, r: .84 }); }
  }
  keys(f, J, s, q, once) {
    if (s.go) { const L = s.go[2] === 'door' ? near(f.pos, { x: s.go[0], z: s.go[1] }) : 9; if (L < 2.6) { if (once(1, 1)) { this.tomeru(f); this.tsugi(q); this.put(f, 'foley/grip', 'chika', { h: .9, dB: 0, r: 1.1 }); } return; } /* 握る */ if (J.ft !== q.ft) { q.ft = J.ft; if (J.ft % 8 === 4) this.put(f, 'breath/out_soft', 'chika', { dB: -4, r: .92 }); if (J.ft % 4 === 2) { const r = this.oto(q, .89); if (r) this.put(f, 'uta/fue', 'to', { r, dB: -1 }); else if (Math.random() < .4) this.tsugi(q); } } return; }
    if (f.cn === 'jn_lift') for (let i = 0; i < 4; i++) if (once(16 << i, f.t >= .6 + 1.1 * i)) { let r = this.oto(q, .89); if (!r) { this.tsugi(q); r = this.oto(q, .89); } this.put(f, 'uta/fue', 'to', { r, dB: -1 }); } /* 灯をかざして見る間は、口笛が続く。両方止むのは、戸の前だけ */
    if (f.cn === 'jn_try') { if (once(1, f.t >= .5)) this.put(f, 'uta/su', 'naka', { r: .92 }); if (once(2, f.t >= 2.5)) this.put(f, 'breath/out_soft', 'naka', { dB: 0, r: .9 }); }
  }
}
