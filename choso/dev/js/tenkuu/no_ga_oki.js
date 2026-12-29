// 天空の野の、木と石の置き場（形は no_ga_ki.js）。高さは ue に尋ねる。node からも読める
//  焼け野＝日に背を向けて傾いだ枯れ木の列／日除けの里＝衝立の陰と段の下にだけ立つ傘の木・石の柱／境＝実のなる木／影の谷＝黒い樅と大きな茸／どこでも＝崖の足もとの崩れた石
import { H, clamp, ss, vn, fb, hs, kita, ue, ueA, michi, miyako, ku, hinataNo, sakaiZ, tani, IKE, NIWA, TSUI, HIRA, HORA, mizuK } from './chikei.js';
import { horaYuka } from './no_ga_hora.js';
/** 種 → [[x, y, z, 向き, 大きさ, 傾き, 番号]…] */
export const SHIZEN = {};
/** 縁に鎖で繋いだ岩：[x,y,z,大きさ, 岸の x,y,z] */
export const KUSARI = [];
const sl = (x, z, d = 4) => H(ueA(x + d, z) - ueA(x - d, z), ueA(x, z + d) - ueA(x, z - d)) / (2 * d);
/** aku(x,z,r)＝拠点・道・湖・都に掛かるか。c＝当たりの一覧へ足す */
export function* shizenG(c, aku, p) { horaYuka(p);
  for (const k in SHIZEN) delete SHIZEN[k]; KUSARI.length = 0; const K = {}, put = (k, x, z, a, s, t = 0, r = 0, h = 6, dy = 0) => { const y = ue(x, z); if (y === null) return; (SHIZEN[k] ??= []).push([x, y + dy, z, a, s, t, hs(x * 8 | 0, z * 8 | 0)]); if (r) c.push([+x.toFixed(2), +z.toFixed(2), r, y - 2, y + h, 0]); };
  const G = 17; for (let j = -120; j < 29; j++) for (let i = -109; i < 109; i++) { if (!(i & 7)) yield; const u = hs(i + 500, j + 900), v = hs(i + 77, j + 31), w = hs(i + 9, j + 5), q = hs(i + 211, j + 63), x = i * G + (u - .5) * 15, z = j * G + (v - .5) * 15; if (mizuK(x, z) || HORA.some(h => H(h[0] - x, h[1] - z) < 26)) continue; if (z < -2050 || kita(x, z) < 9 || miyako(x, z, 14) || H(x - NIWA[0], z - NIWA[1]) < 62) continue; if (z > -372 && Math.abs(x + 30) < 730) continue; ku(x, z, K); const s = sl(x, z), y = ueA(x, z), hi = hinataNo(x, z, y + 1), f = fb(x / 160 + 70, z / 160 + 33, 3), a = u * 6.283;
    // 焼け野：日へ直角の列（北西から南東へ）。列ごとに長さと間を変える
    if (K.yake > .6 && s < .5) { const l = (x + z) * .7071 / 58, n = Math.round(l), e = Math.abs(l - n) * 58, r9 = hs(n, 71); if (r9 > .30 && e < 9 && vn((x - z) / 90 + n * 3, n) > .40 && w < .80 && !aku(x, z)) put('kareki', x, z, 2.356 + (v - .5) * .9, .75 + q * .75, .10 + .22 * u, .34, 5, -.1); else if (w < .05 && !aku(x, z)) put('kareki', x, z, 2.356 + (v - .5), .7 + q * .5, .25 + .3 * u, .3, 4, -.1); }
    // 日除けの里：衝立の陰、段の下
    if (K.sato > .5 && s < .45) { const kg = 1 - hi; if (w < .10 + .55 * kg + .25 * ss(.52, .66, f) && f > .40 && !aku(x, z, 1)) put('kasa', x, z, a, .8 + q * .7, 0, .38, 5, -.1); }
    // 境：実のなる木は、線の両側に間を空けて
    if (K.sakai > .55 && s < .5 && w < .30 + .35 * ss(.5, .62, f) && !aku(x, z, 1)) { const e = z - sakaiZ(x); if (e < 4 || e > 58 || w < .10) put('minoki', x, z, a, .8 + q * .55, 0, .42, 5, -.12); }
    // 影の谷と、山の日陰の裾：黒い樅
    if ((K.tani > .5 || K.mine > .4 && y < 190) && s < .95 && hi < .5 && f > .47 && w < (f - .44) * 5 && !aku(x, z)) put('momi', x, z, a, .75 + q * q * 1.1, 0, .40, 7, -.2);
    if (K.tani > .7 && hi < .3 && s < .4 && w > .88 && !aku(x, z)) for (let e = 0, n = 2 + (q * 4 | 0); e < n; e++) { const t = e * 2.3 + a, r = e ? 1.4 + e * .8 : 0, z9 = (e ? .35 + hs(e, i) * .5 : 1) * (1 + u * 1.6); put('kinoko', x + Math.sin(t) * r, z + Math.cos(t) * r, t, z9, .06 + .16 * hs(i + e, j), z9 > .8 ? .16 * z9 : 0, 2 * z9, -.05); }
    // 崩れた石：崖の下に多く、平らな所はまばらに
    { const up = Math.max(ueA(x + 14, z), ueA(x - 14, z), ueA(x, z + 14), ueA(x, z - 14)) - y, ga = ss(9, 20, up) * (s < .9 ? 1 : .3), p = .05 + .75 * ga + .10 * K.mine + .06 * K.yake; if (q < p && s < 1.2 && !aku(x, z, 2)) { const n = 1 + (ga * 4.5 * w | 0); for (let e = 0; e < n; e++) { const t = a + e * 2.4, r = e * (1.8 + 1.2 * v), z9 = e ? .35 + hs(i * 5 + e, j) * .8 : (.7 + 2.6 * hs(i, j + 400) ** 2.4 * (.5 + ga)), X = x + Math.sin(t) * r, Z = z + Math.cos(t) * r; if (aku(X, Z, z9 * .8)) continue; put('iwa' + (hs(i + e * 3, j + 9) * 3 | 0), X, Z, t * 3, z9, (hs(e, j) - .5) * .5, z9 > .7 ? z9 * .82 : 0, z9 * .95, -.22 * z9); } } }
    // 茂み
    if (s < .8 && hs(i + 31, j + 87) < .16 * K.yake + .42 * K.sato + .5 * K.sakai + .42 * K.tani + .18 * K.mine * (y < 170 ? 1 : 0) && !aku(x, z, -1)) for (let e = 0, n = 1 + (w * 3 | 0); e < n; e++) put(K.tani + K.mine > .5 ? 'shida' : 'yabu', x + (hs(i, e + 5) - .5) * 9, z + (hs(e, j + 5) - .5) * 9, a + e, .55 + hs(i + e, j + 2) * .8, 0, 0, 0, -.05); }
  // 石の柱：風で細った、層の見える柱（日除けの里の西）
  for (let i = 0; i < 28; i++) for (let j = 0; j < 24; j++) { if (!(j & 3)) yield; const u = hs(i + 41, j + 700), v = hs(i + 811, j + 12), x = -1720 + i * 27 + (u - .5) * 20, z = -940 + j * 27 + (v - .5) * 20, d = H((x + 1350) / 360, (z + 630) / 300); if (d > 1 || hs(i, j + 60) > .52 * (1.25 - d) || aku(x, z, 5) || kita(x, z) < 14 || ku(x, z, K).sato < .5 || sl(x, z) > .5) continue; const s = .45 + u * u * 1.25; put('hashira' + (v * 3 | 0), x, z, v * 6.28, s, 0, 2.7 * s, 22 * s, -.8); }
  // 縁：垂れる根と、鎖で繋ぎ止められた岩
  for (let i = 0; i < 260; i++) { yield; const a = i / 260 * 6.283; let r = 2300; const X = Math.sin(a), Z = Math.cos(a); while (r > 300 && kita(X * r, -760 + Z * r) < 1.6) { r -= 3; if (!(r % 60)) yield; } const x = X * r, z = -760 + Z * r, gx = kita(x + 4, z) - kita(x - 4, z), gz = kita(x, z + 4) - kita(x, z - 4), l = H(gx, gz) || 1; if (z > -345 && Math.abs(x) < 760) continue; const y = ue(x, z) ?? 40; if (hs(i, 60) < .85) (SHIZEN.ne ??= []).push([x, y - .5, z, Math.atan2(-gx, -gz), .8 + hs(i, 61) * 1.1, 0, hs(i, 9)]);
    if (hs(i, 62) < .20) { const s = 3.5 + hs(i, 64) ** 2 * 13, d = 16 + s * 1.6 + hs(i, 63) * 26, X9 = x - gx / l * d, Z9 = z - gz / l * d, Y9 = y - 7 + hs(i, 65) * 26; if (kita(X9, Z9) > -s) continue; KUSARI.push([X9, Y9, Z9, s, x, y, z]); (SHIZEN.kakera ??= []).push([X9, Y9, Z9, i, s, 0, hs(i, 8)]); } else if (hs(i, 62) < .42) { const d = 30 + hs(i, 63) * 110; (SHIZEN.kakera ??= []).push([x - gx / l * d, y - 60 + hs(i, 65) * 80, z - gz / l * d, i, 1 + hs(i, 64) ** 2 * 7, 0, hs(i, 8)]); } }
}
