// 大門・橋の塔・大聖堂の正面の塔：段ごとに引っ込む大きな塊、深く抉った窓、控え壁。塊と奥行きの陰を先に作り、細かい物は部品で置く
import { M, KURI, scale } from './kou.mjs'; import { yagura, hoso, kirizuma, tesuri, hikae, doumu } from './tate.mjs'; import { noki } from './miya.mjs';
const { PI, max, round, sin: S, cos: C } = Math;
/** 閉じた四角の道（継ぎ目は奥の角）。noki と kuri(…,0) に渡す */
const WA = (w, l) => [[-w / 2, -l / 2], [-w / 2, l / 2], [w / 2, l / 2], [w / 2, -l / 2], [-w / 2, -l / 2]];
const men4 = (k, w, l, f) => { for (let i = 0; i < 4; i++) k.at(S(i * PI / 2) * w / 2, 0, C(i * PI / 2) * l / 2, i * PI / 2, () => f(i, i % 2 ? l : w)); };
/** 深く抉った窓の壁：ws の一つずつが n 重に引っ込む。w・h は一番奥の口。d は全部の深さ */
export function fukamado(k, x0, x1, y0, y1, ws, o = {}) {
  const L = k.L; const op = ws.map(q => { const n = L > 1 ? 1 : q.n ?? 3, s = q.s ?? .46; return { ...q, n9: n, s9: s, W: q.w + 2 * s * (n - 1), Hh: q.h + s * (n - 1), D: q.d ?? 2.2 }; });
  k.kabeA(x0, x1, y0, y1, op.map(q => ({ x: q.x, w: q.W, y: q.y, h: q.Hh, k: q.k ?? 'r', d: q.n9 > 1 ? q.D / q.n9 : q.D, n: 16, fr: q.fr ?? .42, foot: 0, big: 1, ...(q.n9 > 1 ? {} : { fill: q.fill ?? M.garasu }) })), M.tsumi, { c: 0, kiri: o.kiri });
  for (const q of op) { const dn = q.D / q.n9; for (let i = 1; i < q.n9; i++) { const w = q.W - 2 * q.s9 * i, h = q.Hh - q.s9 * i, W9 = w + 2 * q.s9 + .02; k.at(q.x, 0, -dn * i, 0, () => k.kabeA(-W9 / 2, W9 / 2, q.y - .02, q.y + h + q.s9 + .4, [{ x: 0, w, y: q.y, h, k: q.k ?? 'r', d: dn, n: 16, fr: .2, foot: .001, big: 1, sill: 1, ...(i === q.n9 - 1 ? { fill: q.fill ?? M.garasu } : {}) }], M.tsumi));
      if (!L) for (const s of [-1, 1]) hoso(k, q.x + s * (w / 2 + q.s9 * .5), q.y, -dn * i + .16, h - w * (q.k === 'p' ? .82 : .5), q.s9 * .62); }
    if (!L && q.yoro) { const n = round((q.h - q.w * .5) / .8); for (let j = 1; j < n; j++) k.box(q.x, q.y + j * .8, -q.D + .45, q.w, .16, .62, M.ishi, { f: 'yYz' }); } // 鐘の階の、石のよろい板
    k.box(q.x, q.y - .34, .1, q.W + .9, .34, .8, M.ishi, { f: 'xXyzY' }); }
}
/** 板張りの青銅の扉：枠と、二列の凹んだ鏡板。原点は床の真ん中、正面 +z */
export function tobira(k, w, h, n) { k.box(0, 0, 0, w, h, .34, M.dou, { f: 'xXzZY' }); if (k.L > 1) return; const pw = w / 2, ph = h / n; for (let i = 0; i <= n; i++) k.box(0, Math.min(h - .36, i * ph - (i ? .18 : 0)), .25, w, .36, .2, M.dou, { f: 'yYz', bev: k.L ? 0 : .05 }); for (const x of [-w / 2 + .18, 0, w / 2 - .18]) k.box(x, 0, .27, .36, h, .24, M.dou, { f: 'xXz', bev: k.L ? 0 : .05 }); if (k.L) return;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.at(s * pw / 2, i * ph + ph / 2, .17, 0, () => { const a = pw / 2 - .42, b = ph / 2 - .42; k.box(0, -b, .05, a * 2, b * 2, .12, M.dou, { f: 'xXyzY', bev: .05 }); const R = Math.min(a, b) * .62, q = 14, c = Array.from({ length: q + 1 }, (_, j) => [S(j / q * 2 * PI), C(j / q * 2 * PI)]); /* 日輪の鋲：浅い円錐の盤 */ for (let j = 0; j < q; j++) for (const [r0, z0, r1, z1] of [[R, .11, R * .82, .24], [R * .82, .24, R * .62, .17], [R * .3, .17, 0, .36]]) k.quad([c[j + 1][0] * r0, c[j + 1][1] * r0, z0], [c[j][0] * r0, c[j][1] * r0, z0], [c[j][0] * r1, c[j][1] * r1, z1], [c[j + 1][0] * r1, c[j + 1][1] * r1, z1], M.kin); });
  for (let i = 0; i <= n; i++) for (const x of [-w / 2 + .18, 0, w / 2 - .18]) k.ok('kobu', x, Math.min(h - .18, i * ph + (i ? 0 : .18)), .38, 0, .3); }
/** 大門の塔。原点は床の真ん中。x の両面が表（橋の側と都の側）、s＝外の向き（z）。中の面は通り抜け */
export function monto(k, s) {
  const D = 24, W = 26, h1 = 15, h2 = 37, h3 = 53, L = k.L, ura = i => i === (s > 0 ? 2 : 0), omote = i => i % 2 === 1;
  k.kabe(0, 0, D, W, -1, h2); k.kabe(0, 0, D - 3, W - 3, h2, h3);
  // 一の段：切り石の台。表に、巨像の立つ深い龕
  men4(k, D, W, (i, l) => { if (ura(i)) { k.kabeA(-l / 2, l / 2, 0, h2, [], M.tsumi, { c: 0 }); return; } k.kabeA(-l / 2, l / 2, 0, h1, omote(i) ? [{ x: 0, w: 7, y: 1.2, h: 12.2, k: 'r', d: 3.2, fill: M.ishi, n: 22, fr: .9, foot: 0, big: 1 }] : [-3.4, 3.4].map(x => ({ x, w: 4.2, y: 2, h: 9.4, k: 'r', d: 1.2, fill: M.tsumi, n: 16, fr: .5 })), M.tsumi, { c: 0, kiri: .92 }); if (omote(i)) k.ok('zou_tate', 0, 1.2, -1.0, 0, .70, { c: [1.9, 9] }); });
  k.kuri(WA(D, W), 0, scale(KURI.dodai, 2.6), M.ishi, 0); noki(k, WA(D, W), h1, 1.3);
  // 二の段：対の大柱が貫く。間に、三重に抉った高い窓
  men4(k, D, W, (i, l) => { if (ura(i)) return; fukamado(k, -l / 2, l / 2, h1, h2, omote(i) ? [{ x: 0, w: 3.6, y: h1 + 4.2, h: 12.6, d: 2.8, n: 4 }] : [-4.3, 4.3].map(x => ({ x, w: 2.0, y: h1 + 4.6, h: 11, d: 1.8, n: 3 })));
    const X = omote(i) ? [-11.3, -7.9, 7.9, 11.3] : [-11, 0, 11]; for (const x of X) { k.box(x, h1 + 1.0, .95, 2.9, 2.0, 2.2, M.ishi, { f: 'xXzY', bev: .08 }); k.ok('hashira', x, h1 + 3.0, 1.0, 0, 1.62); if (!L) k.box(x, h2 - 3.2, .9, 2.7, 1.2, 2.0, M.ishi, { f: 'xXyzY', bev: .06 }); } });
  { const P = WA(D + 2.2, W + 2.2); k.kuri(P, h2 - 2.3, scale(KURI.obi, 1.6), M.ishi, 0); noki(k, P, h2, 1.9); k.poly(k.rect(0, 0, D + 5, W + 5), h2 + 1.75, M.yuka2); k.box(0, h2 - 2.4, 0, D + 2.2, 2.6, W + 2.2, M.tsumi, { f: 'xXzZy' }); k.yuka(0, 0, D + 4, W + 4, h2 + 1.75); if (L < 2) tesuri(k, k.rect(0, 0, D + 3, W + 3), h2 + 1.75, 'hei'); }
  // 三の段：3m 引いた屋階
  const d = D - 3.4, w = W - 3.4; men4(k, d, w, (i, l) => { fukamado(k, -l / 2, l / 2, h2, h3, [-1, 0, 1].map(j => ({ x: j * l * .29, w: 2.0, y: h2 + 3.6, h: 8.6, d: 1.7, n: 3, s: .40 }))); if (!L) for (const x of [-.45, -.145, .145, .45]) { k.ok('tsuke_d', x * l, h2 + 2.4, 0, 0, 1.6); k.ok('tsuke', x * l, h2 + 3.36, 0, 0, 9.4, { sx: 1.6 / 9.4 }); k.ok('tsuke_c', x * l, h2 + 13.6, 0, 0, 1.6); } });
  noki(k, WA(d, w), h3, 1.7); k.poly(k.rect(0, 0, d + 3, w + 3), h3 + 1.55, M.yuka2); k.yuka(0, 0, d + 2.6, w + 2.6, h3 + 1.55); if (L < 2) tesuri(k, k.rect(0, 0, d + 2, w + 2), h3 + 1.55, 'kou');
  // 頂：列柱の胴に載る金の丸屋根と、四隅の小塔・巨きな祈り手
  const y = h3 + 1.55; doumu(k, 0, y, 0, 7.6, 8.4, 3 + s); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI; k.ok('hashira', S(a) * 8.9, y, C(a) * 8.9, a, .82, {}); } if (L < 2) k.lathe(0, 0, [[9.7, y + 8.2], [9.7, y + 8.9], [10, y + 9.2], [10, y + 9.5], [7.6, y + 9.6], [7.6, y + 8.2]].reverse(), 36, M.ishi, { hard: 1 }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.at(a * (d / 2 - 1.6), y, b * (w / 2 - 1.6), 0, () => yagura(k, 3.6, 7, 9 + a + b * 3));
  for (const a of [-1, 1]) hikae(k, a * 8.4, 0, s * W / 2, s > 0 ? 0 : PI, 3.2, 5.6, 34, { pin: 2.2 });
}
/** 二つの塔のあいだの大きな迫持。幅 16 の間に三重に引っ込み、上に王の像の列と、日輪の切妻 */
export function monguchi(k, D) {
  const L = k.L, H = 34, h1 = 37, T = 1.5, n = L > 1 ? 1 : 3, st = .75, top = 49;
  for (const s of [-1, 1]) k.at(s * D / 2, 0, 0, s > 0 ? PI / 2 : -PI / 2, () => {
    for (let i = 0; i < n; i++) { const w = 14.6 - i * 2 * st; k.at(0, 0, -T * i, 0, () => { k.kabeA(-8, 8, 0, i ? H + 1.5 : h1, [{ x: 0, w, y: 0, h: H - i * st, k: 'r', d: i < n - 1 ? T : s > 0 ? D - 2 * T * (n - 1) : .02, n: 28, fr: i ? .5 : 1.5, foot: 0, big: 1 }], M.tsumi); if (!L && i) for (const e of [-1, 1]) hoso(k, e * (w / 2 + st * .5), 0, .24, H - i * st - w / 2, .66); }); }
    if (!L) for (const e of [-1, 1]) k.ok('menlight', e * 6.9, 32.6, .18, 0, .62); // 迫持の肩の、小さな日輪
    noki(k, [[-8, 0], [8, 0]], h1 - .2, 1.3);
    k.at(0, 0, -1.2, 0, () => { k.kabeA(-8, 8, h1, top, [-2, -1, 0, 1, 2].map(j => ({ x: j * 3.0, w: 2.3, y: h1 + 2.2, h: 7.4, k: 'r', d: 1.3, fill: M.ishi, n: 14, fr: .28 })), M.tsumi); for (const j of [-2, -1, 0, 1, 2]) k.ok('zou_tsurugi', j * 3.0, h1 + 2.2, -.35, 0, .84); if (!L) for (const j of [-2.5, -1.5, -.5, .5, 1.5, 2.5]) hoso(k, j * 3.0, h1 + 1.9, .1, 8.4, .5); noki(k, [[-8, 0], [8, 0]], top, 1.3); kirizuma(k, 0, top + 1.2, -.6, 16, 9.5, 1.2, { f: .5, kb: 1.5, hana: 2.2 }); k.ok('menlight', 0, top + 4.4, .72, 0, 2.1); });
    k.quad([-8, top + 1.2, -1.8], [8, top + 1.2, -1.8], [0, top + 10.7, -D / 2], [0, top + 10.7, -D / 2], M.kawara); });
  k.poly(k.rect(0, 0, D - 1, 16), top + 1.1, M.yuka2); k.yuka(0, 0, D, 16, top + 1.2); k.kabe(0, 0, D, 16, 35, top + 1); k.yuka(0, 0, D + 2, 16, h1 + 1.1);
  for (const s of [-1, 1]) { const w = 14.6 - (n - 1) * 2 * st; k.kabe(0, s * (w / 2 + 1), D - 2 * T * (n - 1), 2, -1, 36); if (n > 1) k.kabe(0, s * 8.2, D, 1.4, -1, 36);
    // 通り抜けの壁：腰・帯・浮彫りの板・控え柱の対、開いた扉
    k.at(0, 0, s * w / 2, s > 0 ? PI : 0, () => { const l = D - 2 * T * (n - 1); k.kuri([[-l / 2, 0], [l / 2, 0]], 0, scale(KURI.dodai, 1.5), M.ishi, 0); k.kuri([[-l / 2, 0], [l / 2, 0]], 25.4, scale(KURI.jyou, 1.5), M.ishi, 0); if (L < 2) for (const x of [-1.5, -5.9]) k.box(s > 0 ? -x : x, 3.0, .06, 3.0, 5.2, .12, M.hori, { f: 'xXzyY' }); if (!L) for (const X of [8.3, .6, -3.7, -8.1]) { const x = s > 0 ? -X : X; k.ok('tsuke_d', x, 1.5, 0, 0, 2); k.ok('tsuke', x, 2.7, 0, 0, 21, { sx: 2 / 21 }); k.ok('tsuke_c', x, 25.3, 0, 0, 2); } }); }
}
/** 通り抜けの扉：表の側の壁へ開いて寄せた二枚 */
export function montobira(k, D) { for (const s of [-1, 1]) k.at(D / 2 - 7.4, 0, s * 5.55, s > 0 ? PI : 0, () => tobira(k, 5.6, 22, 6)); }
/** 橋の塔ひとつ（幅 9 × 奥 8）。x の両面が表 */
export function hashito(k, s, sd) {
  const D = 9, W = 8, L = k.L; k.kabe(0, 0, D, W, -1, 28);
  men4(k, D, W, (i, l) => { const o = i % 2; k.kabeA(-l / 2, l / 2, 0, 9.6, [{ x: 0, w: 3.6, y: 1.1, h: 7.2, k: 'r', d: o ? 1.7 : 1.0, fill: M.ishi, n: 18, fr: .5, foot: 0 }], M.tsumi, { c: 0, kiri: .8 }); if (o) k.ok('zou_tsurugi', 0, 1.1, -.5, 0, .82);
    fukamado(k, -l / 2, l / 2, 9.6, 20, [{ x: 0, w: 1.7, y: 12.4, h: 5.6, d: 1.6, n: 3, s: .34, fr: .3 }]); for (const x of [-l / 2 + .75, l / 2 - .75]) { k.box(x, 10.6, .45, 1.25, .7, .95, M.ishi, { f: 'xXzY', bev: .04 }); k.ok('hashira', x, 11.3, .48, 0, .70); if (!L) k.box(x, 18.2, .42, 1.2, .5, .9, M.ishi, { f: 'xXyzY', bev: .03 }); }
    k.at(0, 0, -.55, 0, () => fukamado(k, -l / 2 + .55, l / 2 - .55, 20, 28.4, [-1.45, 1.45].map(x => ({ x, w: 1.1, y: 22.2, h: 4.4, d: 1.2, n: 2, s: .3, fr: .24 })))); });
  k.kuri(WA(D, W), 0, scale(KURI.dodai, 1.4), M.ishi, 0); noki(k, WA(D, W), 9.6, .8); { const P = WA(D + 1, W + 1); k.box(0, 18.7, 0, D + 1, 1.4, W + 1, M.tsumi, { f: 'xXzZy' }); noki(k, P, 20, 1.0); k.poly(k.rect(0, 0, D + 2.6, W + 2.6), 20.95, M.yuka2); k.yuka(0, 0, D + 2, W + 2, 20.95); }
  noki(k, WA(D - 1.1, W - 1.1), 28.4, .9); k.poly(k.rect(0, 0, D + .4, W + .4), 29.3, M.yuka2); k.yuka(0, 0, D, W, 29.3); doumu(k, 0, 29.3, 0, 3.1, 4, sd); for (const a of [-1, 1]) for (const b of [-1, 1]) k.ok('shou', a * 3.7, 29.3, b * 3.2, 0, .62);
}
/** 橋の塔をつなぐ迫持（幅 18 の間）と、その上の渡り */
export function hashiguchi(k) { const L = k.L; for (const s of [-1, 1]) k.at(s * 2.6, 0, 0, s > 0 ? PI / 2 : -PI / 2, () => { k.kabeA(-9.2, 9.2, 19, 25.4, [{ x: 0, w: 16, y: 11, h: 12, k: 'r', n: 26, d: s > 0 ? 5.2 : .02, fr: 0 }], M.tsumi); k.kabeA(-9.2, -8, 11, 19, [], M.tsumi); k.kabeA(8, 9.2, 11, 19, [], M.tsumi); k.fuchi(0, 11, Kf(16, 12), .9, M.ishi, .001); noki(k, [[-9, 0], [9, 0]], 25.4, .9); k.ok('menlight', 0, 24.1, .35, 0, .95); if (L < 2) k.at(0, 26.3, .7, 0, () => tesuri(k, [[-9, 0], [9, 0]], 0, 'kou', { cl: 0 })); });
  k.box(0, 25.3, 0, 5.2, 1, 18.4, M.ishi, { f: 'xXyY' }); k.yuka(0, 0, 5.2, 18.4, 26.3); for (const z of [-4.5, 0, 4.5]) k.ok(z ? 'zou_inori' : 'zou_tsurugi', 1.6, 26.3, z, PI / 2, z ? .9 : .7); }
import { Kou } from './kou.mjs'; const Kf = (w, h) => Kou.arc(w, h, 'r', 26);
/** 大聖堂の正面の塔。原点は塔の前の面の真ん中（z=0 が前）、s＝外の向き（x） */
export function doutou(k, s, fukai) {
  const Hs = [0, 22, 50, 76, 102], T = [17.6, 17, 15.4, 13.8], L = k.L, zc = -6.5;
  k.at(0, 0, zc, 0, () => {
    k.kabe(0, 0, 17, 17, -1, 50); k.kabe(0, 0, 15.4, 15.4, 50, 102);
    for (let j = 0; j < 4; j++) { const t = T[j], y0 = Hs[j], y1 = Hs[j + 1], P = WA(t, t);
      men4(k, t, t, i => { if (j === 0) k.kabeA(-t / 2, t / 2, y0, y1, i ? [{ x: 0, w: 7, y: 2, h: 16, k: 'p', d: 1.2, fill: M.tsumi, n: 16, fr: .5, big: 1 }] : [{ x: 0, w: 13.5, y: 0, h: 19.9, k: 'f', d: .02, big: 1 }], M.tsumi, { c: 0 });
        else fukamado(k, -t / 2, t / 2, y0, y1, j === 1 ? [{ x: 0, w: 2.8, y: 26.5, h: 18.5, k: 'p', d: 3.2, n: 4, s: .55 }] : j === 2 ? [-1, 1].map(e => ({ x: e * 3.3, w: 2.2, y: 54, h: 16.5, k: 'p', d: 2.5, n: 3, s: .5 })) : [-1, 1].map(e => ({ x: e * 3.0, w: 2.7, y: 80, h: 17, k: 'p', d: 2.7, n: 3, s: .46, fill: M.uchi, yoro: 1 })));
        if (j === 1 && L < 2) for (const e of [-1, 1]) k.at(e * 5.1, 0, .02, 0, () => k.kabeA(-.95, .95, 27, 45, [{ x: 0, w: 1.3, y: 27.6, h: 15.6, k: 'p', d: .7, fill: M.ishi, n: 10, fr: .2 }], M.tsumi));
        if (j > 1 && !L) for (const e of [-1, 0, 1]) hoso(k, e * (e ? t / 2 - .6 : 0), y0 + 1.6, .1, y1 - y0 - 5, .8); });
      if (!j) k.kuri(P, 0, scale(KURI.dodai, 2), M.ishi, 0); noki(k, P, y1, 1.35); k.poly(k.rect(0, 0, t + 2, t + 2), y1 + 1.2, M.yuka2); k.yuka(0, 0, t + 2, t + 2, y1 + 1.2); }
    k.at(0, 0, 17.6 / 2, 0, () => { fukai(k, 0, 0, 0, 6.4, 14, 3, 3, 0); k.at(0, 0, -2.75, 0, () => tobira(k, 6.2, 9.8, 4)); kirizuma(k, 0, 10, .1, 13, 15, .6, { f: .34, kb: 1.6, hana: 1.6, kara: 9 }); });
    // 控え壁：前に二本、外に二本。三度引っ込んで細る
    for (const e of [-1, 1]) hikae(k, e * 7.3, 0, 8.5, 0, 3.0, 6.0, 78, { pin: 2.4 }); for (const e of [-1, 1]) hikae(k, s * 8.5, 0, e * 7.0, s * PI / 2, 3.0, 6.0, 78, { pin: 2.4 });
    const y = 103.2, t = T[3]; for (const a of [-1, 1]) for (const b of [-1, 1]) k.at(a * (t / 2 - .4), y, b * (t / 2 - .4), 0, () => yagura(k, 3.2, 8, 60 + a + b * 2)); k.toge(0, y, 0, 7.6, 46, 8, M.kin); k.ok('hana', 0, y + 46, 0, 0, 3); if (L < 2) for (let i = 0; i < 4; i++) k.at(S(i * PI / 2) * t / 2, y, C(i * PI / 2) * t / 2, i * PI / 2, () => kirizuma(k, 0, 0, -.4, 7, 8.5, .9, { f: .3, kb: 1.5, hana: 1.4 })); });
}
