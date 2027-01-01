// 借り物の体の小さな主（stand.js の boss。二百人ほど）は、初めから終わりまで同じ手だけだった。命が半分を切ると一度吠え、そこからは、振り終えた時に六割で別の手を一つ続ける（docs/119 §17）
//  続ける手は、その種が元から持つ一太刀の技だけ。振りかぶりは元のまま見えるので、避け方は増えない。離れた人へは続けない。体勢を崩されたら途切れる
/** 次の手。無ければ null。brain の、次の技を選ぶ前に呼ぶ */
export function tsugi(f, ctx, L) {
  if (!f.chief || f.hp > f.max * .5 || f.dead || ctx.P.dead) return null; const n = f.tg9; f.tg9 = null;
  if (!f.tk9) { f.tk9 = 1; ctx.A.roar?.(); ctx.shake?.(.35); ctx.dust?.(f.pos.clone(), 22, 1.6); return null; }
  if (!n || ctx.near(f, ctx.P) - f.r - ctx.P.r > 2.6 * (f.sc ?? 1)) return null; f.comb = []; return n;
}
/** 技を出した時に、次の手を決めておく。c：出した技の並び */
export function tsugiKime(f, c, L, hit) {
  if (!f.chief || !f.tk9 || f.hp > f.max * .5 || f.tz9 || Math.random() > .6) { f.tz9 = 0; f.tg9 = null; return; } const M = (L ?? []).filter(q => !q.p && q.near <= .6 && q.far >= 1.3 && q.c.length === 1 && q.c[0] !== c.at(-1) && hit(q.c[0])); f.tg9 = M.length ? M[Math.random() * M.length | 0].c[0] : null; f.tz9 = f.tg9 ? 1 : 0;
}
