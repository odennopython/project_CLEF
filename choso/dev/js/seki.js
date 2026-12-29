// 誰の体を、いつ作るか。拠点ごとではなく、一人ずつ、遊ぶ人に近い順に作る
//  ・生きている体は LIVE（48）を超えない。上限に達していて、もっと近い者が待っていれば、いちばん遠い（気づいていない）者を片づけて席を空ける
//  ・屋根の下に居る者は、近づく（34m）まで作らない。外からは見えないため
//  ・素材を読んでいる間は待つ（読み終わった時に、まとめて作られて上限を超えない）
//  ・一コマに一体まで
// 使い方（game.js）： const CR = new Crowd({ live, place, get foes() { return foes; }, get P() { return P; }, get W() { return W; }, kind: d => 体の種類, unmake: f => 一体を片づける });
//   拠点が起きる時 CR.add(s, L, すぐ作るか)／毎コマ CR.tick(T)／全部片づける時 CR.clear()
export const LIVE = 48, OUT = 150, IN = 34, KEEP = 60, GAP = 18;
export class Crowd {
  constructor(o) { this.o = o; this.wait = []; this.t = -9; this.i = 0; }
  clear() { this.wait.length = 0; this.t = -9; }
  dist(e) { const p = this.o.P.pos; return Math.hypot(e.x - p.x, e.z - p.z); }
  range(e) { if (e.d.k.startsWith('boss')) return 170; if (e.roof === undefined) { const W = this.o.W; if (W.loaded?.(e.x, e.z) === false) return OUT; const y = e.d.y !== undefined && e.z < -2590 ? W.raw(e.s.x, e.s.z) + e.d.y : e.d.y ?? W.raw?.(e.x, e.z) ?? 0; e.roof = W.ground(e.x, e.z, 1e4) - W.ground(e.x, e.z, y + 1.2) > 1.9 ? 1 : 0; } return e.roof && e.d.kaname !== 'hata' && e.d.kaname !== 'akari' ? IN : OUT; } // 高い印（旗・灯）を持つ者は、遠くから見えるのが役目なので、屋根の下に置かれていても早く作る
  add(s, L, now) { (s.foes ?? []).forEach((d, i) => { const e = { s, d, i, L, x: s.x + d.x, z: s.z + d.z }; if (now && this.dist(e) < 30 && this.alive() < LIVE && this.ready(e)) this.o.place(s, d, i, L); else this.wait.push(e); }); this.t = -9; }
  alive() { let n = 0; for (const f of this.o.foes) if (!f.dead) n++; return n; }
  ready(e) { const E = this.o.kind(e.d); if (!E?.ready || E.ready()) return true; if (!E.load || E.bad8) return true; /* 読めない物は、そのまま渡して記録させる */ if (!E.ld8) E.ld8 = Promise.resolve(E.load()).catch(() => { E.bad8 = 1; }).finally(() => { E.ld8 = null; }); return false; }
  tick(T) {
    const { live, foes } = this.o; if (T - this.t > .33 || T < this.t) { this.t = T; this.wait = this.wait.filter(e => live.get(e.s.id) === e.L); for (const e of this.wait) e.q = this.dist(e) - (e.d.k.startsWith('boss') ? 60 : 0); this.wait.sort((a, b) => a.q - b.q); }
    if (!this.wait.length) return; const full = this.alive() >= LIVE; let worst = null, wd = KEEP; if (full) { for (const f of foes) { if (!f.key || !f.site || f.dead || f.aggro || f.boss || f.chief || f.under || f.c?.hit) continue; const d = Math.hypot(f.pos.x - this.o.P.pos.x, f.pos.z - this.o.P.pos.z); if (d > wd) wd = d, worst = f; } if (!worst) return; }
    for (let n = 0; n < this.wait.length && n < 24; n++) { const e = this.wait[n], d = this.dist(e); if (d > this.range(e)) continue; if (full && d > wd - GAP) return; if (!this.ready(e)) continue; this.wait.splice(n, 1); if (full) { const s = worst.site, i = +worst.key.split('#').at(-1), L = live.get(s.id); this.o.unmake(worst); if (L) this.wait.push({ s, d: s.foes[i], i, L, x: s.x + s.foes[i].x, z: s.z + s.foes[i].z, q: wd }); } this.o.place(e.s, e.d, e.i, e.L); return; }
  }
}
