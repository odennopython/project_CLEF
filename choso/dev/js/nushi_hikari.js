// 主の戦いの間だけ、主の輪郭を背景から浮かせる（docs/94 §16・§20）。game.js が毎コマ呼ぶ。式は engine.js の uTcB・uTcN
import { G, HIKARI } from './engine.js';
/** [体への返り, 縁の光, 主より奥の霞（負＝主までの霞を消す割合）, 背の日のにじみを消す割合, 灯の中の青い縁] */
const NUSHI9 = { boss_tk_mon: [.85, 1.0, .0010], boss_tk_shoku: [1.1, 1.4, 0], boss_tk_kami: [.60, .35, -1, 1], boss_tk_no: [.80, 2.2, .0045],
  boss_ashi_orusu: [1.35, 3.0, .014], boss_sake_uro: [1.15, 2.2, .004], boss_oto_mizukagami: [1.05, 1.8, .004], boss_kuro_kagura: [1, 1.2, .002], boss_shimo_shigure: [1.05, 1.4, .002], boss_salt: [1, 1, 0, 0, 1], boss_saigo: [1, 1.6, .003], boss_oldrek: [1.05, 1.6, .003] };
let k = 0, n = null;
export function nushiHikari(b, dt) {
  const q = HIKARI && b && !b.dead && b.body?.root && NUSHI9[b.bid ?? b.kind]; k = Math.max(0, Math.min(1, k + (q ? dt : -dt) * .7)); const B = G.uTcB.value;
  if (q) { n = q; const h = (b.h ?? 3) * .5; B.set(b.pos.x, b.pos.y + h, b.pos.z, Math.max(3.4, h * 1.7)); } if (k <= 0 || !n) { B.w = 0; G.tgF.value.set(0, 0); return; } const m = k * (globalThis.NK9 ?? 1); G.uTcN.value.set(1 + (n[0] - 1) * m, n[1] * m, n[2] * m); G.tgF.value.set((n[3] ?? 0) * m * (1 + (q === NUSHI9.boss_tk_kami ? Math.min(1, b.me9 ?? 0) : 0) /* 手が開いて、目が燃える間 */), (n[4] ?? 0) * m);
}
