// 主題曲「沈んだ国」（docs/69。オーナー、2026-12-29「音楽はBで」）
//  題名＝ピアノ一台、始まりの船を出た所＝本編、道中＝節のかけらを間を空けて一つずつ、強敵＝刻みの上の節
export const KYOKU = 'B';
const rnd = (a, b) => a + Math.random() * (b - a), LOOP = { B: [2.4064, 21.6578] }; // 強敵の曲の、輪の始まりと終わり（秒）
export class Kyoku {
  constructor(A) { this.A = A; this.b = new Map(); this.cur = null; this.last = -1; this.next = 0; this.hon = 0; }
  get c() { return this.A.c; }
  // 一曲ずつ読んで、使い終わったら手放す
  _get(n) { let q = this.b.get(n); if (!q) this.b.set(n, q = fetch(`assets/kyoku/${KYOKU}_${n}.mp3`).then(r => r.arrayBuffer()).then(b => { const O = window.OfflineAudioContext ?? window.webkitOfflineAudioContext; return new Promise((ok, no) => new O(2, 1, n === 'hon' ? 24000 : 32000) /* 本編は85秒と長い。解いた音の置き場を四分の三に */.decodeAudioData(b, ok, no)); }).catch(e => { console.warn('曲', n, e?.message ?? e); return null; })); return q; }
  async play(n, v = 1, o = {}) {
    if (!this.c || this.busy) return; this.busy = 1; const b = await this._get(n); this.busy = 0; if (!b || this.c.state !== 'running' || o.if && !o.if()) return; this.stop(o.x ?? 1.2); const c = this.c, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + .05; s.buffer = b; s.connect(g).connect(this.A.out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.in ?? .02)); if (o.loop) { s.loop = true; [s.loopStart, s.loopEnd] = o.loop; } const off = o.off?.() ?? 0; s.start(t, off); const q = this.cur = { n, s, g, t0: t - off, end: o.loop ? 1e9 : t + b.duration - off }; s.onended = () => { if (this.cur === q) this.cur = null; if (n !== 'ikusa') this.b.delete(n); }; return q;
  }
  stop(t = 1.5) { const q = this.cur; if (!q) return; this.cur = null; const n = this.c.currentTime; q.g.gain.cancelScheduledValues(n); q.g.gain.setTargetAtTime(0, n, t / 3.5); try { q.s.stop(n + t * 1.4); } catch { } }
  /** 節目：海図を取った時、初めての土地へ入った時。戦いと本編の間は鳴らさない */
  fushi(i) { if (!this.c || this.busy || this.cur?.n === 'ikusa' || this.cur?.n === 'hon') return; this.last = i % 8; this.play('f' + i % 8, .8, { in: .3, x: 1.5 }); this.next = this.c.currentTime + rnd(60, 100); }
  /** 始まりの「広い」映像：本編を off 秒の所から。読むのに掛かった分は、進んだ所から鳴らす */
  hirosa(off, ima) { this.hon = 1; if (!this.c) return; this.next = this.c.currentTime + 150; this.rt = this.c.currentTime + 90; /* 土地の節も、映像の後しばらくは鳴らさない */ this.busy = 0; this.play('hon', .9, { in: .5, x: .6, off: () => off + ima() }); }
  title() { this.dt = 0; this.play('dai', .9); }
  /** 毎コマ。x：{ mode, P, foes, boss, near(f,P), T } */
  tick(x, dt) {
    if (!this.c || this.c.state !== 'running') return; const { P, mode } = x, now = this.c.currentTime;
    if (mode === 'title') { if (this.dt === undefined) return; if (!this.cur && !this.busy && (this.dt += dt) > 14) this.title(); return; }
    if (mode === 'play' && !this.st) { this.st = { x: P.pos.x, z: P.pos.z, t: now }; this.next = now + 26; if (this.cur?.n === 'dai') this.stop(4); }
    const teki = x.foes.some(f => !f.dead && !f.hid && f.aggro && x.near(f, P) < 18), nu = x.foes.find(f => !f.dead && f.aggro && (f.boss || f.chief) && x.near(f, P) < 60) ?? (x.boss && !x.boss.dead ? x.boss : null);
    if (P.dead) { this.cur && this.stop(1); this.next = now + 20; return; }
    if (nu) { if (this.cur?.n !== 'ikusa' && !this.busy) this.play('ikusa', .85, { loop: LOOP[KYOKU], in: .05, x: .8 }); this.nu = now; return; }
    if (this.cur?.n === 'ikusa') { if (now - this.nu > 1.2) { this.stop(3); this.next = now + rnd(30, 50); } return; }
    if (x.reg !== undefined && mode === 'play') { const S = x.S.uta ??= {}; if (this.reg !== x.reg) { this.reg = x.reg; this.rt = now; } else if (!S[x.reg] && now - this.rt > 3 && !teki && !this.cur && this.hon) { S[x.reg] = 1; this.fushi(x.reg); return; } }
    if (teki) { if (this.cur) this.stop(2.2); this.next = Math.max(this.next, now + rnd(12, 20)); return; }
    if (mode !== 'play' || this.cur || this.busy) return;
    const machi9 = x.S && !x.S.bells?.length && !x.S.slain?.length && !x.S.eiga?.hirosa && P.pos.z > 2100; /* 「広い」映像がこれから流れる人には、曲をそこまで取っておく */ if (machi9) { this.next = Math.max(this.next, now + 8); if (!this.b.has('hon') && Math.hypot(P.pos.x + 1141, P.pos.z - 2158) < 46) this._get('hon'); return; }
    if (!this.hon && this.st && x.hajime && Math.hypot(P.pos.x - this.st.x, P.pos.z - this.st.z) > 16) { this.hon = 1; this.play('hon', .75, { in: 1 }); this.next = now + 150; return; }
    if (now > this.next) { let i; do i = Math.random() * 8 | 0; while (i === this.last); this.last = i; this.next = now + rnd(34, 85); this.play('f' + i, .62); }
  }
}
