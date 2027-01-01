// 誰の体を、いつ作るか。拠点ごとではなく、一人ずつ、遊ぶ人に近い順に作る
//  ・生きている体は LIVE（48）を超えない。上限に達していて、もっと近い者が待っていれば、いちばん遠い（気づいていない）者を片づけて席を空ける
//  ・屋根の下に居る者は、近づく（34m）まで作らない。外からは見えないため
//  ・素材を読んでいる間は待つ（読み終わった時に、まとめて作られて上限を超えない）
//  ・一コマに一体まで
// 使い方（game.js）： const CR = new Crowd({ live, place, get foes() { return foes; }, get P() { return P; }, get W() { return W; }, kind: d => 体の種類, unmake: f => 一体を片づける });
//   拠点が起きる時 CR.add(s, L, すぐ作るか)／毎コマ CR.tick(T)／全部片づける時 CR.clear()
import { TATE, MIERU } from './sugata9.js';
export const LIVE = 48, OUT = 150, IN = 34, KEEP = 60, GAP = 18;
export class Crowd {
  constructor(o) { this.o = o; this.wait = []; this.t = -9; this.i = 0; }
  clear() { this.wait.length = 0; this.t = -9; }
  dist(e) { const p = this.o.P.pos; return Math.hypot(e.x - p.x, e.z - p.z); }
  range(e) { const r = this.range0(e); return r === OUT && this.o.SG?.matsu(e, this.dist(e)) ? TATE : r; } /* 姿だけで出せる者は、48m まで本物を作らない */
  range0(e) { if (e.d.k.startsWith('boss')) return 170; if (e.roof === undefined) { const W = this.o.W; if (W.loaded?.(e.x, e.z) === false) return OUT; const y = e.d.y !== undefined && e.z < -2590 ? W.raw(e.s.x, e.s.z) + e.d.y : e.d.y ?? W.raw?.(e.x, e.z) ?? 0; e.roof = W.ground(e.x, e.z, 1e4) - W.ground(e.x, e.z, y + 1.2) > 1.9 ? 1 : 0; } return e.roof && e.d.kaname !== 'hata' && e.d.kaname !== 'akari' ? IN : OUT; } // 高い印（旗・灯）を持つ者は、遠くから見えるのが役目なので、屋根の下に置かれていても早く作る
  add(s, L, now) { (s.foes ?? []).forEach((d, i) => { const e = { s, d, i, L, x: s.x + d.x, z: s.z + d.z }; if (now && this.dist(e) < 30 && this.alive() < this.waku() && this.ready(e)) this.o.place(s, d, i, L); else this.wait.push(e); }); this.t = -9; }
  /** 一度に動かす数。気づいている者・主・技の最中の者は、数を超えても残す */
  waku() { return LIVE; } // 前は、重い端末（karu 2 以上）で 30。敵の数は遊びそのものなので、端末では変えない（チーフの決め、2026-12-31）。重さは、画の外と遠くの者を間引いて動かす所（game.js の mabiku）と、姿だけの者（sugata9.js）で守る
  alive() { let n = 0; for (const f of this.o.foes) if (!f.dead) n++; return n; }
  ready(e) { const E = this.o.kind(e.d); if (!E?.ready || E.ready()) return true; if (!E.load || E.bad8 > 7) return true; /* 読めない物は、そのまま渡して記録させる */ if (!E.ld8 && !(performance.now() < E.ma8)) E.ld8 = Promise.resolve(E.load()).then(() => { E.bad8 = 0; }, () => { E.bad8 = (E.bad8 ?? 0) + 1; E.ma8 = performance.now() + 3000 * E.bad8; /* 一度の失敗で諦めない。前は、その種が拠点を離れるまで二度と出なかった */ }).finally(() => { E.ld8 = null; }); return false; }
  /** 置いた所が岩や奇物の当たりの中だった者を、外へ出す。当たりは後から届くので、そばへ来てから一人に一度。役目・仕事・名の在る者は、物に寄り添って立つので触らない */
  nuku() { const { foes, P, W } = this.o, v = this.nv9 ??= P.pos.clone(); for (let i = 0; i < foes.length; i++) { const f = foes[i], d = f.nuk9 ? null : this.d9(f); if (!d || Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) > 40 || W.loaded?.(f.pos.x, f.pos.z) === false) continue; f.nuk9 = 1; if (f.dead || f.aggro || f.boss || f.under || f.air || f.kind === 'resident' || d.role !== undefined || d.who || d.job || d.path || d.tide) continue; v.copy(f.pos); for (let k = 0; k < 8; k++) W.move(v, 0, 0, Math.min(.5, f.r ?? .3)); const x = v.x - f.pos.x, z = v.z - f.pos.z, l = Math.hypot(x, z); if (l < .2 || l > 3 || Math.abs(W.ground(v.x, v.z, f.pos.y + .5) - f.pos.y) > .6) continue; f.pos.x = v.x; f.pos.z = v.z; f.home.x += x; f.home.z += z; } }
  d9(f) { return f.key && f.site ? f.site.foes?.[+f.key.split('#').at(-1)] : null; }
  tick(T) {
    const { live, foes } = this.o; if (T - this.t > .33 || T < this.t) { this.t = T; this.wait = this.wait.filter(e => live.get(e.s.id) === e.L); for (const e of this.wait) e.q = this.dist(e) - (e.d.k.startsWith('boss') ? 60 : 0); this.wait.sort((a, b) => a.q - b.q); }
    if (T === this.t) this.nuku();
    { const n = this.alive() - this.waku(); if (n > 0 && (this.he = (this.he ?? 0) + 1) % 4 === 0) { /* 途中で枠が狭まった時：遠くて、画に写っていない者から一人ずつ片づける。近づけばまた立つ */ const c = this.o.R.cam, e = c.matrixWorld.elements, p = c.position; let w = null, wd = KEEP; for (const f of foes) { if (!f.key || !f.site || f.dead || f.aggro || f.boss || f.chief || f.under || f.c?.hit) continue; const d = Math.hypot(f.pos.x - this.o.P.pos.x, f.pos.z - this.o.P.pos.z), ura = (f.pos.x - p.x) * e[8] + (f.pos.z - p.z) * e[10] > 2; if (d > wd && (ura || d > 110)) wd = d, w = f; } if (w) { const s = w.site, i = +w.key.split('#').at(-1), L = live.get(s.id); this.o.unmake(w); if (L && s.foes[i]) this.wait.push({ s, d: s.foes[i], i, L, x: s.x + s.foes[i].x, z: s.z + s.foes[i].z, q: wd }); } } }
    { const S = this.o.SG; if (S) for (const e of this.wait) { const d = this.dist(e); if ((e.sg || d < MIERU) && this.range0(e) === OUT) S.matsu(e, d); } }
    if (!this.wait.length) return; const full = this.alive() >= this.waku(); let worst = null, wd = KEEP; if (full) { for (const f of foes) { if (!f.key || !f.site || f.dead || f.aggro || f.boss || f.chief || f.under || f.c?.hit) continue; const d = Math.hypot(f.pos.x - this.o.P.pos.x, f.pos.z - this.o.P.pos.z); if (d > wd) wd = d, worst = f; } if (!worst) return; }
    for (let n = 0; n < this.wait.length && n < 24; n++) { const e = this.wait[n], d = this.dist(e); if (d > this.range(e)) continue; if (full && d > wd - GAP) return; if (!this.ready(e)) continue; this.wait.splice(n, 1); if (full) { const s = worst.site, i = +worst.key.split('#').at(-1), L = live.get(s.id); this.o.unmake(worst); if (L && s.foes[i]) this.wait.push({ s, d: s.foes[i], i, L, x: s.x + s.foes[i].x, z: s.z + s.foes[i].z, q: wd }); } this.o.place(e.s, e.d, e.i, e.L); if (e.sg) { const k = e.s.id + '#' + e.i, f = e.L.find(f => f.key === k); this.o.SG.tatsu(e, f); } return; }
  }
}
