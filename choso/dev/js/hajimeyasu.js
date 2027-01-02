// 始まりの島の雑魚だけ、弱くする（オーナー 2027-01-02「序盤の敵、少し強すぎるかもな、最初はゲームに慣らすために雑魚敵は弱くしてくれ」。docs/125-hirosa.md §5、docs/94 §56）
//  変えるのは、体力・痛さ・構えの長さ・一度に来る数だけ。大きさ・動きの重み・音・貝の数は変えない。主・頭分・名のある人・強敵は変えない
//  所で決める（鳴らした鐘の数でない）：二度目に戻って来ても弱い。船から村までが 1、石段を登るにつれて滑らかに戻り、頂で 0.1、島の外は 0
const c1 = (x, a, b) => Math.min(b, Math.max(a, x));
/** 比べる時は globalThis.YAWA9 = 0 */
export const YAWA9 = globalThis.YAWA9 ?? 1;
// 体力：雑魚は基本の振り二〜三度（一度で倒れると、続け打ちと葬りを覚える前に終わる）。村の名のある人（759・604）は長すぎたので深く
export const YW = { hp: .18, na: .35, dm: .25, ma: .40, kiri: .28, matsu: 14, ...globalThis.YWX };
const TSUYOI = /^(elite|giant|knight)$/;
/** その所の弱さ 0〜1 */
export const yawa = p => YAWA9 * c1(1.35 - Math.hypot(p.x + 1148, p.z - 2050) / 560, 0, 1) * (p.z < 1840 ? 0 : 1) * c1(1 - (p.y - 24) / 88, .1, 1);
/** 置いた時に一度だけ */
export function yowameru(f, chief) { f.yw9 = 0; if (!YAWA9 || f.boss || chief || f.chief || f.def?.tsuyo || TSUYOI.test(f.kind)) return; const y = yawa(f.home ?? f.pos); if (!(y > .02)) return; f.yw9 = y; f.max = f.hp = Math.max(1, Math.round(f.max * (1 - (!f.who ? YW.hp : f.max > 300 ? YW.na : 0 /* 浜の名のある人は、三太刀と葬りの場面が体力で組んである */) * y))); f.dmg = (f.dmg ?? 1) * (1 - YW.dm * y); }
/** 構えから当たるまでだけ、ゆっくり進める。当たった後と、ひるみは変えない */
export const kamae9 = (f, dt) => { const c = f.c, h = f.yw9 && (c?.hit?.[0] ?? c?.shoot?.[0] ?? c?.cast?.[0]); return h > 0 && h < 9 && f.t < h - .06 ? dt / (1 + YW.ma * f.yw9) : dt; };
/** 一度の傷の上限（命の割合） */
export const kagi9 = (f, m) => f?.yw9 ? m - (m - YW.kiri) * f.yw9 : m;
/** 一人ずつ：先に来ている者が居る間、後の者は向き直って待つ。打たれたか、3.2m まで寄られたら始める。14 秒たてば次も来る */
export function junban(f, L, P, T) { if (!(f.yw9 > .3)) return 0; if (f.jb9) return 0; const H = o => Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z); if (T - (f.utT ?? -99) < 1.5 || H(f) < 3.2 || (f.jt9 ??= T) < T - YW.matsu || !L.some(o => o !== f && o.jb9 && o.aggro && !o.dead && !o.hid && H(o) < 24)) { f.jb9 = 1; return 0; } return 1; }
