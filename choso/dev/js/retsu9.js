// すぐ要らない仕事の、一つの列（docs/109。遅い 1% を作っていたのは、別々の仕事が同じコマに重なる事と、一つの仕事が長い事だった）
// 一コマに使ってよい時間を決め、近い物から順に進める。仕事は途中で止めて、次のコマで続ける。待たせ過ぎた仕事だけは、時間を越えても先に進める
export class Retsu9 {
  constructor() { this.J = []; this.koma = 0; }
  /** iru：いま仕事があるか（軽い事）。f(until)：until の時刻まで進める（一度は必ず進む）。jun：小さいほど先（主人公からの距離 m）。osoku：待たせてよいコマ数（数か、数を返す式。0 は待たせない） */
  ireru(na, { iru, f, jun, osoku }) { this.J.push({ na, iru, f, jun, osoku, w: 0, j: 0 }); }
  /** ms：このコマに使ってよい時間。守り（tame）は、一つの誤りでほかを止めない為 */
  mawasu(ms, tame) {
    const t0 = performance.now(), L = this.L ??= []; L.length = 0; this.koma++;
    for (const q of this.J) { if (!q.iru()) { q.w = 0; continue; } q.o = typeof q.osoku === 'function' ? q.osoku() : q.osoku; q.j = q.jun() - (q.w >= q.o ? 1e6 : 0); L.push(q); }
    L.sort((a, b) => a.j - b.j); let n = 0;
    for (const q of L) { const t = performance.now(); if (n && t - t0 >= ms && q.w < q.o) { q.w++; continue; } n++; q.w = 0; this.q9 = q; this.u9 = Math.max(t0 + ms, t + (q.o ? .3 : 1.2)); /* 近くの、待たせない仕事には、時間を越えても一息ぶん渡す */ tame(q.na, this.g9 ??= () => this.q9.f(this.u9)); }
  }
}
/** 途中で止まる仕事（function*）を、until まで進める。終われば true */
export const susumu = (it, until) => { do if (it.next().done) return true; while (performance.now() < until); return false; };
/** 世界の一度きりの仕事（world.js の job。一コマに一つ）を、途中で止められる形に包む。続きがある間は MADA を返す */
export const MADA = Symbol('続きがある'), wakeru = (mk, ms = 1.5) => { let it; return () => { it ??= mk(); return susumu(it, performance.now() + ms) ? undefined : MADA; }; };
