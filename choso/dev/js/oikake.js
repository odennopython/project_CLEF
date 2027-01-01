// 追い方（docs/92 の 4）：兵・仕事を持つ兵・獣・猟犬が、同じ決まりで追い、見失い、探し、諦める
//  追う　　持ち場から 90m（弓は 50m）まで。遠くへ離れただけでは、やめない
//  見失う　目に入らず、音もしない間が 1秒続いたら、最後に見た所へ走り、見回す。8秒で諦めて戻る。戻る途中で見つければ、また追う
//  止まる　鐘のまわり（先に斬り込んだ人は別）・主と戦っている場・六体より後ろの者・道が無くて進めない所
//  息　　　人の走り（5.2m/s）より速い者は、走り続けると息が切れる。走れば逃げ切れるように
const { hypot: H, sin: S, cos: C, atan2, min, max, abs, PI } = Math;
export const OI = { nawa: 90, yumi: 50, bai: 2.5, sagasu: 8, mie: 48, roku: 6, moto: 20, kane: 11, iki: 6.5, yasumi: 5, osoi: 4.1 };
/** 持ち場から離れてよい長さ。l は、その種や拠点が決めた前の長さ */
export const nawa = (f, l) => f.kind === 'archer' ? OI.yumi : l ? l < 20 ? l : max(l, min(OI.nawa, l * OI.bai)) : OI.nawa; /* 20m より短く決めた拠点は、その長さのまま（狭い尾根の柱守） */
let nT = -9, nF = null, NG = new Set();
// 近い六体より後ろの者。持ち場から離れて追っている者だけを数える。半秒ごとに一度
function ushiro(f, ctx) { if (ctx.T - nT > .5 || ctx.T < nT || nF !== ctx.foes) { nT = ctx.T; nF = ctx.foes; NG.clear(); let n = 0; const L = []; for (const o of ctx.foes) if (o.aggro && !o.dead && !o.boss && !o.chief && o.home && H(o.pos.x - o.home.x, o.pos.z - o.home.z) > OI.moto) { o.oD9 = ctx.near(o, ctx.P); L.push(o); n++; } if (n > OI.roku) { L.sort((a, b) => a.oD9 - b.oD9); for (let i = OI.roku; i < n; i++) NG.add(L[i]); } } return NG.has(f); }
const kane = ctx => { const { P, W, T } = ctx; if (P.kT9 !== undefined && T - P.kT9 < .3 && T >= P.kT9) return P.kN9; P.kT9 = T; let r = 0; for (const b of W.bells ?? []) { const x = b.x - P.pos.x, z = b.z - P.pos.z; if (x * x + z * z < OI.kane * OI.kane && !(abs((b.y ?? P.pos.y) - P.pos.y) > 6)) { r = 1; break; } } return P.kN9 = r; };
/** いま、気づいてよいか：鐘のまわりに居る人と、止めたばかりの者は、見つけない */
export const yurusu = (f, ctx) => !(f.yT9 > ctx.T) && !(kane(ctx) && !(ctx.T - (f.pzT ?? -99) < 6)) && !(ctx.arena && !f.boss && !f.chief);
const yame = (f, ctx, t = 4) => { f.aggro = 0; f.back = 1; f.oK9 = null; f.yT9 = ctx.T + t; return 1; };
/** 追っている間、毎コマ。0 追い続ける　1 諦めた　2 見失って探している（足は sagasu）。lash は nawa の長さ */
export function ou(f, dt, ctx, lash) {
  const { P, T, W } = ctx, d = ctx.near(f, P), h = H(f.pos.x - f.home.x, f.pos.z - f.home.z), k = f.oK9 ??= { t: T, q: 0, x: P.pos.x, y: P.pos.y, z: P.pos.z, g: 0, gx: f.pos.x, gz: f.pos.z, gT: T, hi: 0, ki: 0 };
  if (P.dead) return yame(f, ctx, 0); if (h > lash && (d > 10 || h > lash * 1.25)) return yame(f, ctx, 1.5); if (!f.chief) { if (!yurusu(f, ctx)) return yame(f, ctx, 2); if (h > OI.moto && d > 7 && ushiro(f, ctx)) return yame(f, ctx, 5); }
  if ((k.q -= dt) < 0) { k.q = .22 + .1 * ((f.ph0 ?? 0) % 1); const dy = P.pos.y - f.pos.y; if (d < 6 && abs(dy) < 3 || (ctx.hearHigh?.(f) ?? 0) > .15 || T - (f.pzT ?? -99) < 1.5 || d < OI.mie && (!W.ray || W.ray(f.pos.clone().setY(f.pos.y + max(.8, min(2.6, (f.h ?? 1.7) * .85))), P.pos.clone().setY(P.pos.y + 1.3), .1) > .96)) { k.t = T; k.x = P.pos.x; k.y = P.pos.y; k.z = P.pos.z; } }
  // 進めない：4秒で 1m も動けず、手も届かない（崖や水で道が無い）。見失ったのと同じに扱う
  if (T - k.gT > 4) { if (!f.c && d > 7 && abs(d - (k.gd ?? 1e9)) < 6 && H(f.pos.x - k.gx, f.pos.z - k.gz) < 1 && f.kind !== 'archer' && !f.hi?.role) { if (++k.g > 1) return yame(f, ctx, 6); } else k.g = 0; k.gT = T; k.gx = f.pos.x; k.gz = f.pos.z; k.gd = d; }
  const s = T - k.t; if (s > 1 + OI.sagasu) return yame(f, ctx, 0); return s > 1 && !f.c ? 2 : 0;
}
/** 探す足：最後に見た所まで走り、着いたら見回す。[速さの x, z] */
export function sagasu(f, dt, ctx, run) { const k = f.oK9, x = k.x - f.pos.x, z = k.z - f.pos.z, l = H(x, z); f.fleeing = 0; if (l > 1.6) { const a = atan2(x, z); f.turn(a, 4, dt); const v = min(run, 4) * max(.25, C(a - f.face)); return [S(f.face) * v, C(f.face) * v]; } k.m ??= f.face; f.turn(k.m + S((ctx.T - k.t) * 1.15) * 1.5, 2.6, dt); return [0, 0]; }
/** 息：速い者の足を、走り続けた後だけ落とす。v は出したい速さ、返すのは出せる速さ */
export function iki(f, dt, ctx, v) { const k = f.oK9; if (!k || f.boss || f.chief) return v; if (k.ki > ctx.T) return min(v, OI.osoi); if (v > 4.6 && ctx.near(f, ctx.P) > 1.6) { if ((k.hi += dt) > OI.iki) { k.hi = OI.iki * .45; k.ki = ctx.T + OI.yasumi; } } else k.hi = max(0, k.hi - dt * .5); return v; }
/** [x, z] の足に、息を掛ける */
export const ikiV = (f, dt, ctx, r) => { const v = H(r[0], r[1]), w = v > .1 ? iki(f, dt, ctx, v) : v; return w < v ? [r[0] * w / v, r[1] * w / v] : r; };
