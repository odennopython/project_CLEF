// 大きな目印（docs/95 §14）：主の土地に立つ、遠くから見える一つの大きな物。目印が見えている間は、その主の青い柱を消す。
//  見えない所（谷・崖の下）と、入口を探す近く（60m 以内）だけ柱が立つ。目印の無い土地は、いつも柱
//  足し方：下の表へ一行。o は建物の部屋の物（ob に {k, e} を持つ）、k はその中の名、x,z は立つ所、soko・ue は足もとと頂の高さ（世界の高さ）、tooi は霞に溶けて形が読めなくなる遠さ（画で見て決めた）
const H = Math.hypot;
export const MEJIRUSHI = {
  boss_ashi_orusu: { o: W => W.ashiMimi, k: 'mimi', x: -2060, z: 811, soko: 8, ue: 160, tooi: 780 },
  boss_salt: { o: W => W.shioTou, k: 'tou', x: 847, z: 2091, soko: 7, ue: 177, tooi: 1000 } };
const CHIKAI = [60, 75]; // 近い（入る・出る）
/** 目印が、地面に遮られずに見えるか。見るのは目印の高さの六割の点（出ている時は五割五分、消える時に行き来しないように） */
export function mitooshi(W, p, m, ima) {
  const d = H(m.x - p.x, m.z - p.z), g = m.goal ? H(m.goal.x - p.x, m.goal.z - p.z) : d, i = ima ? 1 : 0; if (Math.min(d, g) < CHIKAI[1 - i]) return 0; if (d > m.tooi + i * 60) return 0;
  const y0 = p.y + 2, y1 = Math.min(m.soko + (m.ue - m.soko) * (ima ? .55 : .65), y0 + d * .36); /* 近くでは、画の上の縁（水平から約 20 度）まで。頂が見えていても、見上げないと画に入らない */ if (y1 < m.soko + 8) return 0; const L = d - Math.min(d * .3, 45), n = Math.min(28, 6 + L / 30 | 0); for (let q = 1; q <= n; q++) { const s = (q / n) ** 1.5 * L, u = s / d; if (W.raw(p.x + (m.x - p.x) * u, p.z + (m.z - p.z) * u) > y0 + (y1 - y0) * u) return 0; } return 1; }
/** 0.5 秒に一回、行き先 g の柱を消すか。見えてから 2 秒で消し、隠れてから 4 秒で立てる（起伏の一つごとに点いたり消えたりしない） */
export function kesuka(G, g, p) {
  const m = MEJIRUSHI[g.bid]; if (!m) return 0; const s = (G.mj ??= {})[g.bid] ??= { on: 0, n: 0 }, b = m.o(G.W)?.ob?.find(q => q.k === m.k)?.e; m.goal = g; const v = b?.visible && b.layers.mask ? mitooshi(G.W, p, m, s.on) : 0;
  if (v === s.on) s.n = 0; else if (++s.n >= (v ? 4 : 8) || !s.mae) { s.on = v; s.n = 0; } s.mae = 1; return s.on; }
