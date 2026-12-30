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
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.at(s * pw / 2, i * ph + ph / 2, .17, 0, () => { const a = pw / 2 - .42, b = ph / 2 - .42; k.box(0, -b, .05, a * 2, b * 2, .12, M.dou, { f: 'xXyzY', bev: .05 }); const R = Math.min(a, b) * .62, q = 26, c = Array.from({ length: q + 1 }, (_, j) => [S(j / q * 2 * PI), C(j / q * 2 * PI)]); /* 日輪の鋲：浅い円錐の盤 */ for (let j = 0; j < q; j++) for (const [r0, z0, r1, z1] of [[R, .11, R * .82, .24], [R * .82, .24, R * .62, .17], [R * .3, .17, 0, .36]]) k.quad([c[j + 1][0] * r0, c[j + 1][1] * r0, z0], [c[j][0] * r0, c[j][1] * r0, z0], [c[j][0] * r1, c[j][1] * r1, z1], [c[j + 1][0] * r1, c[j + 1][1] * r1, z1], M.kin); }); }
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
export function hashito(k, s, sd, o9 = {}) {
  const D = 9, W = 8, L = k.L; k.kabe(0, 0, D, W, -1, 28);
  men4(k, D, W, (i, l) => { const o = i % 2; k.kabeA(-l / 2, l / 2, 0, 9.6, [{ x: 0, w: 3.6, y: 1.1, h: 7.2, k: 'r', d: o ? 1.7 : 1.0, fill: M.ishi, n: 18, fr: .5, foot: 0 }], M.tsumi, { c: 0, kiri: .8 }); if (o && !o9.yari) k.ok('zou_tsurugi', 0, 1.1, -.5, 0, .82); if (o && o9.yari) k.ok('hata', 0, 8.6, .1, 0, .85, {});
    fukamado(k, -l / 2, l / 2, 9.6, 20, [{ x: 0, w: 1.7, y: 12.4, h: 5.6, d: 1.6, n: 3, s: .34, fr: .3 }]); for (const x of [-l / 2 + .75, l / 2 - .75]) { k.box(x, 10.6, .45, 1.25, .7, .95, M.ishi, { f: 'xXzY', bev: .04 }); k.ok('hashira', x, 11.3, .48, 0, .70); if (!L) k.box(x, 18.2, .42, 1.2, .5, .9, M.ishi, { f: 'xXyzY', bev: .03 }); }
    k.at(0, 0, -.55, 0, () => fukamado(k, -l / 2 + .55, l / 2 - .55, 20, 28.4, [-1.45, 1.45].map(x => ({ x, w: 1.1, y: 22.2, h: 4.4, d: 1.2, n: 2, s: .3, fr: .24 })))); });
  k.kuri(WA(D, W), 0, scale(KURI.dodai, 1.4), M.ishi, 0); noki(k, WA(D, W), 9.6, .8); { const P = WA(D + 1, W + 1); k.box(0, 18.7, 0, D + 1, 1.4, W + 1, M.tsumi, { f: 'xXzZy' }); noki(k, P, 20, 1.0); k.poly(k.rect(0, 0, D + 2.6, W + 2.6), 20.95, M.yuka2); k.yuka(0, 0, D + 2, W + 2, 20.95); }
  noki(k, WA(D - 1.1, W - 1.1), 28.4, .9); k.poly(k.rect(0, 0, D + .4, W + .4), 29.3, M.yuka2); k.yuka(0, 0, D, W, 29.3); if (o9.yari) { tesuri(k, k.rect(0, 0, D - .6, W - .6), 29.3, 'hei'); k.box(0, 29.3, 0, 5, 2.6, 4.6, M.tsumi, { f: 'xXzZ' }); k.toge(0, 31.9, 0, 3.7, 12, 8, M.aoi); k.ok('hana', 0, 43.9, 0, 0, 1.3); } else doumu(k, 0, 29.3, 0, 3.1, 4, sd); for (const a of [-1, 1]) for (const b of [-1, 1]) k.ok('shou', a * 3.7, 29.3, b * 3.2, 0, .62);
}
/** 橋の塔をつなぐ迫持（幅 18 の間）と、その上の渡り */
export function hashiguchi(k) { const L = k.L; for (const s of [-1, 1]) k.at(s * 2.6, 0, 0, s > 0 ? PI / 2 : -PI / 2, () => { k.kabeA(-9.2, 9.2, 19, 25.4, [{ x: 0, w: 16, y: 11, h: 12, k: 'r', n: 26, d: s > 0 ? 5.2 : .02, fr: 0 }], M.tsumi); k.kabeA(-9.2, -8, 11, 19, [], M.tsumi); k.kabeA(8, 9.2, 11, 19, [], M.tsumi); k.fuchi(0, 11, Kf(16, 12), .9, M.ishi, .001); noki(k, [[-9, 0], [9, 0]], 25.4, .9); k.ok('menlight', 0, 24.1, .35, 0, .95); if (L < 2) k.at(0, 26.3, .7, 0, () => tesuri(k, [[-9, 0], [9, 0]], 0, 'kou', { cl: 0 })); });
  k.box(0, 25.3, 0, 5.2, 1, 18.4, M.ishi, { f: 'xXyY' }); k.yuka(0, 0, 5.2, 18.4, 26.3); for (const z of [-4.5, 0, 4.5]) k.ok(z ? 'zou_inori' : 'zou_tsurugi', 1.6, 26.3, z, PI / 2, z ? .9 : .7, { ato: 0 }); }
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

/** 深い柱の玄関：枠の z=0 が壁、正面 +z。w 幅・hc 柱の高さ・n 柱の数・d 奥行き。破風の下は、壁まで抜けた陰 */
export function genkan(k, w, hc, n, d, o = {}) {
  const L = k.L, F = o.y ?? .45, s = hc / 10, r = s * .75, X = i => -w / 2 + r + i * (w - 2 * r) / (n - 1), ko = hc < 12, H = ko ? 1.3 : 2.7, Y = F + hc, u = o.ura ?? 0, zf = d + r * .95;
  for (const [e, y] of [[1.5, 0], [.8, F / 2]]) k.box(0, y, (zf + e) / 2, w + e * 2, F / 2, zf + e, M.ishi, { f: 'xXzY', top: M.yuka2, bev: L ? 0 : .04 }); k.yuka(0, zf / 2 + .4, w + 1.6, zf + .8, F); k.yuka(0, zf / 2 + .7, w + 3, zf + 1.5, F / 2);
  for (let i = 0; i < n; i++) k.ok('hashira', X(i), F, d, 0, s, { c: [s * .55, hc] }); for (const e of [-1, 1]) { if (d > 7) k.ok('hashira', e * (w / 2 - r), F, d * .5, 0, s, { c: [s * .55, hc] }); if (!o.kabe) { k.box(e * (w / 2 - r), F, .5 - u / 2, 1.5 * s, hc, 1 + u, M.tsumi, { f: 'xXz' }); k.kabe(e * (w / 2 - r), .5 - u / 2, 1.5 * s, 1 + u, F, Y); } } if (n > 5 && d > 9) for (const i of [1, n - 2]) k.ok('hashira', X(i), F, d * .5, 0, s, { c: [s * .55, hc] });
  // 梁と深い軒
  k.box(0, Y, (zf - u) / 2, w, H, zf + u, M.tsumi, { f: 'xXz' }); k.box(0, Y, d, w, .02, 2 * r * .95, M.ishi, { f: 'y' }); const P = [[-w / 2, -u], [-w / 2, zf], [w / 2, zf], [w / 2, -u]]; if (ko) { k.kuri(P, Y + .15, scale(KURI.obi, .9), M.ishi, 0); k.kuri(P, Y + H - .4, Object.assign(scale(KURI.oo, .5), { big: 1 }), M.ishi, 0); } else noki(k, P, Y + H, 1.5);
  if (L < 2) k.quad([-w / 2, Y, 0], [w / 2, Y, 0], [w / 2, Y, d - r * .95], [-w / 2, Y, d - r * .95], M.moza); k.kabe(0, (zf - u) / 2, w, zf + u, Y, Y + H + w * .1);
  // 破風：面に日輪、頂と両の肩に像
  const yt = Y + H + (ko ? .5 : 1.55), W9 = w + (ko ? 1.2 : 2.6), h = W9 * .22; kirizuma(k, 0, yt, zf - .5, W9, h, .7, { f: ko ? .28 : .5, kb: 0, hana: ko ? 1 : 1.8 }); k.ok('menlight', 0, yt + h * .40, zf + .28, 0, h * .24); for (const e of [-1, 1]) for (const [zz] of [[0]]) { const q = [[e * W9 / 2, yt, zf - .5], [e * W9 / 2, yt, -u - .2], [0, yt + h, -u - .2], [0, yt + h, zf - .5]]; k.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), o.yane ?? M.kawara); } k.quad([W9 / 2, yt, -u - .2], [-W9 / 2, yt, -u - .2], [0, yt + h, -u - .2], [0, yt + h, -u - .2], M.tsumi);
  if (!ko) for (const e of [-1, 1]) k.ok('zou_tsurugi', e * (w / 2 + .3), yt, zf - .2, 0, .8, { ato: 0 });
}
/** 鐘守の塔：四段。下の三段は切り石と深い窓、一番上は抜けた鐘の階（屋根の下に大鐘 'ookane'） */
export function kanetou(k) {
  const st = [30, 28, 26, 20], L = k.L; let y = 0; for (const [j, h] of st.entries()) { const w = 26 - j * 2.6, P = WA(w, w), y1 = y + h;
    if (j < 3) { men4(k, w, w, (i, l) => { if (!j) { k.kabeA(-l / 2, l / 2, 0, 11, [{ x: 0, w: 6.4, y: 0, h: 9.6, k: 'r', d: 2.4, fill: M.tsumi, n: 20, fr: .8, foot: 0 }], M.tsumi, { c: 0, kiri: .95 }); if (i === 1) k.at(0, 0, -2.2, 0, () => tobira(k, 5.4, 6.4, 3)); fukamado(k, -l / 2, l / 2, 11, y1, [{ x: 0, w: 3.4, y: 14, h: 12, d: 2.6, n: 4 }]); } else fukamado(k, -l / 2, l / 2, y, y1, [-1, 1].map(e => ({ x: e * w * .17, w: 2.3, y: y + 4, h: h * .62, d: 2.4, n: 3, fill: j === 2 ? M.uchi : M.garasu, yoro: j === 2 }))); if (j && !L) hoso(k, 0, y + 1.8, .1, h - 6, .9); }); k.kabe(0, 0, w, w, y - 1, y1); if (!j) { k.kuri(P, 0, scale(KURI.dodai, 2.4), M.ishi, 0); noki(k, P, 11, .9); } }
    else { men4(k, w, w, (i, l) => k.kabeA(-l / 2, l / 2, y, y1, [-1, 1].map(e => ({ x: e * l * .20, w: 5.2, y: y + 1.2, h: h - 5, k: 'r', d: 1.6, n: 20, fr: .5 })), M.tsumi, { th: 1.6, c: 0 })); for (const a of [-1, 1]) for (const b of [-1, 1]) k.kabe(a * (w / 2 - 1.6), b * (w / 2 - 1.6), 3.2, 3.2, y, y1); }
    noki(k, P, y1 - .7, 1.5); k.poly(k.rect(0, 0, w + 2.6, w + 2.6), y1 + .72, M.yuka2); k.yuka(0, 0, w + 3, w + 3, y1 + .72);
    if (j < 3) for (const a of [-1, 1]) for (const b of [-1, 1]) { hikae(k, a * (w / 2 - 1.9), y, b * w / 2, b > 0 ? 0 : PI, 3.4, 4.6 - j * .5, h - 3, { pin: 2.2 }); hikae(k, a * w / 2, y, b * (w / 2 - 1.9), a * PI / 2, 3.4, 4.6 - j * .5, h - 3, { pin: 2.2 }); } y += h + .72; }
  const w = 18.2; for (const a of [-1, 1]) for (const b of [-1, 1]) k.at(a * (w / 2 - .6), y, b * (w / 2 - .6), 0, () => yagura(k, 3, 6, 70 + a + b * 2)); if (L < 2) for (let i = 0; i < 4; i++) k.at(S(i * PI / 2) * w / 2, y, C(i * PI / 2) * w / 2, i * PI / 2, () => kirizuma(k, 0, 0, -.6, 9, 9.5, 1, { f: .34, kb: 1.6, hana: 1.5 })); k.toge(0, y, 0, 10.4, 32, 8, M.aoi); k.ok('hana', 0, y + 32, 0, 0, 3); k.shi('ookane', 0, y - 10, 0, 0);
}
/** 水の堂：池の真ん中の、十二本柱の円い堂。床の高さ .7、半径 7 の内は空ける（敵が居る） */
export function mizudou(k) {
  const L = k.L, R = 8.6, h = 11.5; k.lathe(0, 0, [[R + 2.6, 0], [R + 2.6, .35], [R + 1.8, .35], [R + 1.8, .7], [0, .7]], 48, M.ishi, { hard: 1 }); k.enban(R + 2.6, .35); k.enban(R + 1.8, .7); k.lathe(0, 0, [[5.4, .72], [5.0, .72]], 48, M.kin, { hard: 1 }); k.lathe(0, 0, [[3.4, .73], [0, .73]], 40, M.moza, { hard: 1 });
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI; k.ok('hashira', S(a) * R, .7, C(a) * R, a, h / 10, { c: [.65, h] }); if (i % 2) k.ok('zou_inori', S(a) * R, h + 4.6, C(a) * R, a, 1.05, { ato: 0 }); }
  const y = h + .7; k.lathe(0, 0, [[R + .75, y], [R + .75, y + 1.9]], 48, M.hori); k.lathe(0, 0, [[R - .75, y + 1.9], [R - .75, y], [R + .75, y]], 48, M.ishi, { hard: 1 }); const O = k.ngon(0, 0, R + .75, 48); k.kuri(O, y + 1.7, Object.assign(scale(KURI.oo, .85), { big: 1 }), M.ishi); if (!L) for (let i = 0; i < 48; i++) { const a = (i + .5) / 48 * 2 * PI; k.ok('mochi', S(a) * (R + .75), y + 2.0, C(a) * (R + .75), a, 1.2); } k.lathe(0, 0, [[R + 2, y + 3.3], [6.4, y + 3.3]], 48, M.yuka2, { hard: 1 });
  k.lathe(0, 0, Array.from({ length: 9 }, (_, i) => [(R - .75) * C(i / 8 * PI / 2), y + 1.9 + 6 * S(i / 8 * PI / 2)]).reverse(), 40, M.moza); doumu(k, 0, y + 3.3, 0, 6.6, 4.6, 12, { rib: 12 }); }
/** 花壇：石の縁と芝、角に壺、糸杉の列。x0〜x1・z0〜z1 は縁の外 */
export function kadan(k, x0, x1, z0, z1, y, o = {}) { const w = x1 - x0, l = z1 - z0, X = (x0 + x1) / 2, Z = (z0 + z1) / 2; for (const [a, b, c, d] of [[X, z0 + .3, w, .6], [X, z1 - .3, w, .6], [x0 + .3, Z, .6, l], [x1 - .3, Z, .6, l]]) k.box(a, y, b, c, .42, d, M.ishi, { f: 'xXzZY', bev: k.L ? 0 : .08 }); k.quad([x0 + .6, y + .20, z1 - .6], [x1 - .6, y + .20, z1 - .6], [x1 - .6, y + .20, z0 + .6], [x0 + .6, y + .20, z0 + .6], M.shiba); k.yuka(X, Z, w, l, y + .22);
  for (const a of [x0 + .3, x1 - .3]) for (const b of [z0 + .3, z1 - .3]) { k.box(a, y, b, 1.3, .9, 1.3, M.ishi, { bev: k.L ? 0 : .06, c: 1 }); k.ok('tsubo', a, y + .9, b, a + b, .9, {}); }
  const q = o.q ?? 9, m = Math.floor((l - 6) / q); for (let i = 0; i <= m; i++) { const z = Z + (i - m / 2) * q; if (o.izumi && Math.abs(z - Z) < q * .8) continue; if (i % 3 === 1 && w > 8) k.ok('zou_mizu', X, y + .2, z, X > 0 ? -PI / 2 : PI / 2, .9, { c: [1, 5] }); else for (const e of w > 8 ? [-1, 1] : [0]) k.ok('itosugi', X + e * (w / 2 - 2.2), y + .1, z, i * 1.7 + e, .95 + (i * 7 % 5) * .06, { c: [.6, 6] }); } }

/** 金の日輪：枠の原点が輪の真ん中、面は ±z。R 外の半径・b 帯の幅・t 厚み。長短の光芒が外へ出る */
export function nichirin(k, R, b, t, n = 24) {
  const L = k.L, m = L > 1 ? 24 : L ? 48 : 96, wa = (r0, r1, h) => { for (let i = 0; i < m; i++) { const a = i / m * 2 * PI, c = (i + 1) / m * 2 * PI, P = (r, q, z) => [S(q) * r, C(q) * r, z]; k.quad(P(r0, c, h), P(r0, a, h), P(r1, a, h), P(r1, c, h), M.kin); k.quad(P(r0, a, -h), P(r0, c, -h), P(r1, c, -h), P(r1, a, -h), M.kin); k.quad(P(r1, a, h), P(r1, a, -h), P(r1, c, -h), P(r1, c, h), M.kin); k.quad(P(r0, c, h), P(r0, c, -h), P(r0, a, -h), P(r0, a, h), M.kin); } };
  wa(R - b, R, t / 2); if (L < 2) { wa(R - b * .62, R - b * .38, t * .78); wa(R - b * 1.9, R - b * 1.72, t * .3); }
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, l = R * (i % 2 ? .16 : .30), w = R * .045, u = [S(a), C(a)], v = [C(a), -S(a)], P = (r, q, z) => [u[0] * r + v[0] * q, u[1] * r + v[1] * q, z], A = P(R + b * .1, -w, 0), B = P(R + b * .1, w, 0), T = P(R + l, 0, 0), F = P(R + l * .12, 0, t * .42), G = P(R + l * .12, 0, -t * .42); k.quad(B, A, F, F, M.kin); k.quad(A, T, F, F, M.kin); k.quad(T, B, F, F, M.kin); k.quad(A, B, G, G, M.kin); k.quad(T, A, G, G, M.kin); k.quad(B, T, G, G, M.kin); if (L < 2) { /* 帯をつなぐ桟 */ const p0 = P(R - b * 1.75, 0, 0), p1 = P(R - b * .9, 0, 0); if (i % 2 === 0) for (const e of [-1, 1]) { const q = w * .30, X = (r, d, z) => P(r, d, z); k.quad(...(e > 0 ? [X(R - b * 1.75, q, t * .2), X(R - b * 1.75, -q, t * .2), X(R - b * .9, -q, t * .2), X(R - b * .9, q, t * .2)] : [X(R - b * 1.75, -q, -t * .2), X(R - b * 1.75, q, -t * .2), X(R - b * .9, q, -t * .2), X(R - b * .9, -q, -t * .2)]), M.kin); } } }
}
/** 宮殿の塔：五段。段ごとに細り、三重に抉った細い窓が縦に続く。角の控え壁は、頂の近くまで上がる */
export function outou(k, q, H) {
  const st = [.30, .24, .19, .15, .12], L = k.L; let y = 0, w = q; for (const [j, e] of st.entries()) { const h = H * e, y1 = y + h, P = WA(w, w); k.kabe(0, 0, w, w, y - 1, y1);
    men4(k, w, w, (i, l) => { if (!j) { k.kabeA(-l / 2, l / 2, 0, 8, [], M.tsumi, { c: 0, kiri: .9 }); fukamado(k, -l / 2, l / 2, 8, y1, [{ x: 0, w: w * .15, y: 11, h: h - 15, k: 'p', d: 2.4, n: 4 }]); } else fukamado(k, -l / 2, l / 2, y, y1, (j < 3 ? [-1, 1] : [0]).map(e => ({ x: e * w * .17, w: w * (j < 3 ? .11 : .22), y: y + 2.4, h: h - 6.2, k: 'p', d: 1.9 - j * .15, n: 3, s: .38, fill: j > 2 ? M.uchi : M.garasu, yoro: j > 2 }))); });
    if (!j) { k.kuri(P, 0, scale(KURI.dodai, 2.2), M.ishi, 0); noki(k, P, 8, .8); } noki(k, P, y1, 1.2); k.poly(k.rect(0, 0, w + 1.6, w + 1.6), y1 + 1.1, M.yuka2); k.yuka(0, 0, w + 1.6, w + 1.6, y1 + 1.1);
    if (j < 4) for (const a of [-1, 1]) for (const b of [-1, 1]) { k.at(a * w / 2, y, b * w / 2, 0, () => { const c = w * .17; k.box(0, 0, 0, c, h + 1.4, c, M.tsumi, { f: 'xXzZ' }); if (!L) for (const e of [-1, 1]) { hoso(k, e * c / 2, .5, b * c / 2, h - 1.5, .34); hoso(k, a * c / 2, .5, e * c / 2, h - 1.5, .34); } k.toge(0, h + 1.4, 0, c * .74, c * 2.4, 4, M.ishi, { a: PI / 4, rib: 0 }); }); }
    y = y1 + 1.1; w *= .85; }
  for (let i = 0; i < 4; i++) k.at(S(i * PI / 2) * w / 2, y, C(i * PI / 2) * w / 2, i * PI / 2, () => kirizuma(k, 0, 0, -.5, w * .7, w * .85, .8, { f: .26, kb: 1.4, hana: 1.2 })); k.toge(0, y, 0, w * .66, w * 3, 8, M.kin); k.ok('hana', 0, y + w * 3, 0, 0, 2.4); return y; }
