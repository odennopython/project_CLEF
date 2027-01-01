// 空に浮く大陸の置き場：拠点・鐘・宝・道の先の物（高さの式は chikei.js。ここは高さを ue へ尋ねて置くだけ）
// 座標は都の中
import { shitaOku } from './shita.js';
import { O } from './kazu.js';
import { ZAN } from './kami_zan.js';
import { oboe, clamp, ss, vn, fb, hs, H, kita, ue, michi, miyako, IKE, NIWA, MICHI, HIRA } from './chikei.js';
import { shizenG } from './no_ga_oki.js';
export * from './chikei.js';
// ==== 野の六つの土地。真ん中と広さ、そこにしか無い物
const tai = (x, z) => { const a = ue(x + 3, z), b = ue(x - 3, z), c = ue(x, z + 3), d = ue(x, z - 3); return a === null || b === null || c === null || d === null ? 9 : H(a - b, c - d) / 6; };
/** 近くの、平らで縁から離れた所 */
export const taira = (x, z, m = 26) => oboe('t', x + ',' + z + ',' + m, () => taira0(x, z, m)) ?? [x, 40, z];
function taira0(x, z, m) { const ok = (X, Z) => kita(X, Z) > m && tai(X, Z) < .20 && tai(X + 9, Z) < .3 && tai(X - 9, Z) < .3 && tai(X, Z + 9) < .3 && tai(X, Z - 9) < .3 && H(X - IKE[0], (Z - IKE[1]) * 1.35) > IKE[2] + 40 && !(H(X - IKE[0], (Z - IKE[1]) * 1.25) < IKE[2] + 64 && ue(X, Z) < IKE[3] + .6) && !miyako(X, Z, 24); for (let r = 0; r < 260; r += 8) for (let i = 0; i < Math.max(1, r / 4); i++) { const a = i / Math.max(1, r / 4) * 6.283, X = Math.round(x + Math.sin(a) * r), Z = Math.round(z + Math.cos(a) * r); if (ok(X, Z)) return [X, +ue(X, Z).toFixed(2), Z]; } return [x, +(ue(x, z) ?? 40).toFixed(2), z]; }
// 空の岩：草原の上（風で渡る）と、逆さの滝の上。[x, z, 足もとの野からの高さ, 大きさ]
const UKI = [[1180, -560, 26, 1.0], [1260, -470, 44, .8], [1350, -540, 62, 1.1], [1420, -420, 80, .9], [1310, -330, 98, 1.5], [-560, -1330, 74, 1.5], [-470, -1250, 52, .8]].map(([x, z, h, s]) => [x, +((ue(x, z) ?? 40) + h).toFixed(2), z, s]);
export const TAKI = [-560, -1330];
/** 昇る風：[x,y,z,幅,高さ]（都の風の路に足す） */
export const KAZE2 = [[1165, -548, 10, 52], [1290, -505, 9, 78], [1385, -480, 10, 104], [1225, -400, 11, 70], [-520, -1296, 10, 96], [-1180, -640, 9, 46], [960, -120, 11, 60]].map(([x, z, r, h]) => [x, +(ue(x, z) ?? 40).toFixed(1), z, r, h]);
/** 大陸に置く物（部品の名 → [x,y,z,向き,大きさ,幅,空,返り]）と、当たり c・床 p */
let OKU = null, OKG = null;
/** 一度に（都へ渡る幕の間に使う） */
export function oku() { while (!OKU) (OKG ??= okuG()).next(); return OKU; }
/** 少しずつ：手の空いた一コマに ms だけ進める（遊びの最中に使う） */
export async function okuA(ms = 1) { if (!OKU) await nagasu(OKG ??= okuG(), ms); return OKU; }
export async function nagasu(g, ms = 1) { for (;;) { const t = performance.now(); do { const r = g.next(); if (r.done) return r.value; } while (performance.now() - t < ms); await new Promise(r => document.hidden ? setTimeout(r, 30) : requestAnimationFrame(r)); } }
function* okuG() {
  const o = {}, c = [], p = [], kabe = (x, z, w, l, a, b, t) => c.push([x, z, w, l, a, b, t, 0]); const put = (k, x, z, a, s, r = 0, h = 6, dy = 0, y = ue(x, z)) => { if (y === null) return null; x = +x.toFixed(1); z = +z.toFixed(1); (o[k] ??= []).push([x, +(y + dy).toFixed(2), z, a, s, 1, .92, .5]); if (r) c.push([x, z, r, y - 2, y + h, 0]); return y; };
  const nashi = [...NO.map(q => [q.x, q.z, q.hi]), ...HIRA], aku = (x, z, r = 0) => michi(x, z) < 7 + r || nashi.some(q => H(q[0] - x, q[1] - z) < q[2] + r) || H(x - IKE[0], (z - IKE[1]) * 1.35) < IKE[2] + 34 + r || miyako(x, z, 14 + r);
  // 崩れた参道：両脇の柱（立つ・折れた）、またぐ迫持、糸杉
  for (let i = 0; i < MICHI.length - 1; i++) { const [a, b] = MICHI[i], [d, e] = MICHI[i + 1], l = H(d - a, e - b), X = (d - a) / l, Z = (e - b) / l, an = Math.atan2(X, Z); for (let t = 14, q = 0; t < l - 8; t += 17, q++) for (const s of [-1, 1]) { const x = a + X * t - Z * s * 8.6, z = b + Z * t + X * s * 8.6, h = hs(i * 50 + q, s + 4); if (z > -345 || tai(x, z) > .5 || Math.abs(x + 569) < 7 && Math.abs(z + 1247) < 36 /* 鐘への石畳（no_ichimai.js） */) continue; if (h < .34) put('orebashira', x, z, h * 18, 1.3, 1, 3, -.1); else if (h < .56) put('hashira', x, z, 0, 1.05, .8, 10, -.2); else if (h < .80) put('sugi', x, z, h * 9, 1.5, .7, 8, -.15); } const x = a + X * l * .5, z = b + Z * l * .5; if (i > 2 /* 参道の鐘から見える門は no_ichimai.js の物へ替えた */ && tai(x, z) < .4) { const y = put('kuzuremon', x, z, an, 1.15, 0, 0, -.3); for (const s of [-1, 1]) kabe(x + Math.cos(an) * s * 6, z - Math.sin(an) * s * 6, 2, 1.2, an, y - 2, y + 12); } }
  // 風の草原：空の岩が東へ階段のように並ぶ（草は tairiku.js の Kusa）
  for (const [x, y, z, s] of UKI) { put('ukiiwa', x, z, hs(x | 0, 3) * 6, s, 0, 0, 0, y); const R = 9.2 * s; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI, w = 2 * R * Math.sin(Math.PI / 12) + .1; p.push([x, z, w, 2 * R * Math.cos(Math.PI / 12), a, y, y]); } c.push([x, z, R * .72, y - 9 * s, y - .5, 0]); }
  // 逆さの滝：池の水が、空の岩へ昇る
  { const [x, z] = TAKI; put('sakataki', x, z, 0, 1.06, 0, 0, -.4); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + .2; put('iwa', x + Math.sin(a) * (8 + i % 3), z + Math.cos(a) * (8 + i % 3), a * 3, 1 + i % 4 * .3, 1.6 + i % 4 * .4, 2.4); } }
  // 麓の村の跡
  for (let i = 0; i < 26; i++) { yield; const a = i * 2.4, r = 16 + 13 * Math.sqrt(i), x = 980 + Math.sin(a) * r * 1.3, z = -820 + Math.cos(a) * r; if (tai(x, z) > .3 || aku(x, z, 5)) continue; const an = Math.floor(hs(i, 88) * 4) * Math.PI / 2 + (hs(i, 7) - .5) * .5, y = put('haiya', x, z, an, .95 + hs(i, 2) * .3, 0, 0, -.35), C = Math.cos(an), S9 = Math.sin(an), k = (X, Z, w, l, h) => kabe(x + X * C + Z * S9, z - X * S9 + Z * C, w / 2, l / 2, an, y - 2, y + h); k(-3.4, 3.5, 2.3, .7, 3.2); k(2, 3.5, 5, .7, 3.2); k(-4.5, 0, .7, 7, 4.2); k(0, -3.5, 9, .7, 2.2); k(4.5, -1.5, .7, 3.5, 1.6); }
  // 目印：遠くから見えて、近づくと何か分かる物
  put('gyakuju', -880, -800, .4, 1, 5.6, 40, -.6);
  for (let i = 0; i < 6; i++) { const x = 940 + i * 92, z = -190 + Math.sin(i * 1.7) * 34, [X, , Z] = taira(x, z, 30); put('fuusha', X, Z, 2.3 + hs(i, 5) * .5, 1.1 + hs(i, 6) * .35, 4, 15, -.5); }
  { const [x, z] = [-960, -960], y = put('gekijou', x, z, 0, 1, 0, 0, .05); for (let j = 0; j < 9; j++) for (let i = 0; i < 16; i++) { const a = .52 + (i + .5) / 16 * (2 * Math.PI - 1.04), r = 12.6 + j * 2; p.push([+(x + Math.sin(a) * r).toFixed(2), +(z + Math.cos(a) * r).toFixed(2), 2 * (r + 1) * Math.tan((2 * Math.PI - 1.04) / 32) + .1, 2.04, a, y + .05 + .42 * (j + 1), y + .05 + .42 * (j + 1)]); } p.push([x, z, 14, 14, 0, y + .39, y + .39]); }
  { const x = 700, z = -1230, y = (ue(x, z) ?? 60) + 86; put('ukiiwa', x, z, 1, 1.7, 0, 0, 0, y); put('gyakutou', x, z, 0, 1.1, 0, 0, -6, y); }
  yield; for (const a of [.35, 1.15, 1.75, 2.6, -2.3, -1.5, -.6]) { let r = 2300; const X = Math.sin(a), Z = Math.cos(a); while (r > 300 && kita(X * r, -760 + Z * r) < 1.2) { r -= 2; if (!(r % 80)) yield; } const x = X * r, z = -760 + Z * r, gx = kita(x + 4, z) - kita(x - 4, z), gz = kita(x, z + 4) - kita(x, z - 4); if (z > -345 && Math.abs(x) < 720) continue; put('ochitaki', x, z, Math.atan2(-gx, -gz), .8 + hs(r | 0, 4) * .7, 0, 0, .4); }
  { const [x, z, r] = NIWA, y = put('niwayuka', x, z, 0, 1, 0, 0, .05); for (let i = 0; i < 12; i++) p.push([x, z, 2 * r * Math.tan(Math.PI / 24) + .1, 2 * r, i * Math.PI / 12, y + .05, y + .05]); for (let i = 0; i < 28; i++) { const a = (i + .5) / 28 * 6.2832, h = .9 + hs(i, 77) * 2.6; if (Math.abs(Math.sin(a / 2)) < .16 || hs(i, 78) < .22) continue; kabe(+(x + Math.sin(a) * 46.4).toFixed(2), +(z + Math.cos(a) * 46.4).toFixed(2), 4.9, .7, a, y - 1, y + h); } }
  // 木・石・草の茂み・縁の根（地形の係の no_ga_oki.js）
  yield* shizenG(c, aku, p);
  // 丘の上の石の輪
  for (const [i, [x, z, r, n, k]] of [[840, -640, 24, 10, 'hashira'], [-980, -240, 22, 8, 'zou_tsurugi'], [980, -60, 26, 9, 'sekichuu'], [-1180, -1080, 26, 11, 'hashira'], [1210, -1000, 30, 12, 'zou_tsurugi'], [-130, -1650, 26, 12, 'sekichuu']].entries()) for (let q = 0; q < n; q++) { if (hs(i * 40 + q, 3) < .22) continue; const a = q / n * 6.283, X9 = x + Math.sin(a) * r, Z9 = z + Math.cos(a) * r; if (Math.hypot((ue(X9 + 1.5, Z9) ?? 0) - (ue(X9 - 1.5, Z9) ?? 0), (ue(X9, Z9 + 1.5) ?? 0) - (ue(X9, Z9 - 1.5) ?? 0)) / 3 > .55) continue; /* 急な所には立てない（台座が岩壁から浮く） */ put(k, x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI, 1 + hs(q, i) * .5, k === 'hashira' ? .9 : 1.5, 9, -.25); }
  for (const [k, x, z, a, s] of ZANGAI) { const C = Math.cos(a), S9 = Math.sin(a), y = ue(x, z) ?? 40; for (const [X, Z, w, l, h] of ZAN[k].box) kabe(+(x + (X * C + Z * S9) * s).toFixed(2), +(z + (Z * C - X * S9) * s).toFixed(2), w * s, l * s, a, y - 1, y + h * s * .9); }
  for (const b of [...KANE2, ...KANE3]) put('kanemon', b.x - O.x, b.z - O.z, b.a, 1, 0, 0, 0, b.y - O.y);
  for (const q of [...KANE2, ...KANE3]) for (const s of [-1, 1]) c.push([+(q.x - O.x + Math.cos(q.a) * 1.15 * s).toFixed(2), +(q.z - O.z - Math.sin(q.a) * 1.15 * s).toFixed(2), .4, q.y - O.y - 1, q.y - O.y + 3, 0]);
  shitaOku(o, c, ue); // 都の下の陸の残骸（shita.js）
  return OKU = { o, c, p }; }
// ==== 拠点。[番号, 名, 種, x, z, 半径, 敵[[種,dx,dz]…], 品[[番号,種,中身,名,dx,dz,箱]…]]。真ん中は近くの平らな所へ寄せる
const m1 = 'tk_monban', i1 = 'tk_inori', y1 = 'tk_yumi', a1 = 'tk_mai', h1 = 'tk_hane', s1 = 'tk_ishi', k1 = 'tk_kyojin', b1 = 'tk_shishi', e = (i, v, x, z) => [i, 'echo', v, '名残', x, z, 0], st = (i, n, x, z, b = 0) => [i, 'weapon', ['stone', n], '', x, z, b], fk = (i, x, z) => [i, 'weapon', ['f', 1], '回復薬', x, z, 1], ch = (i, k, x, z) => [i, 'charm', [k, 1], '', x, z, 1];
export const NO = [
  ['no_sando1', '崩れた参道', 'legacy', -300, -1300, 30, [[b1, 0, 0], [y1, 14, -14]], [st('n1', 2, 12, 8)]], ['no_sando2', '', 'camp', -560, -1260, 28, [[m1, 0, 4], [i1, 0, -9], [a1, 7, 0]], [e('n2', 1200, 10, -8)]], ['no_sando3', '', 'camp', 330, -1130, 30, [[s1, 9, 0], [s1, -9, 2], [y1, 0, -16]], [fk('n3', 6, -12)]], ['no_mine1', '', 'camp', -90, -1330, 28, [[m1, 0, 0], [h1, 12, 5], [h1, -12, 5]], [st('n4', 3, 8, 10)]], ['no_mine2', '峰の聖所', 'legacy', -130, -1650, 34, [[k1, 0, 0], [i1, 6, -12], [i1, -6, -12], [y1, 18, 4]], [ch('n5', 'hp', 0, -16), e('n6', 2600, 14, 8)]],
  ['no_mura1', '麓の村の跡', 'legacy', 980, -820, 48, [[a1, 0, 6], [a1, 10, -4], [s1, -14, 4], [i1, -4, -14], [y1, 22, 12]], [st('n7', 2, -20, 12), fk('n8', 24, -14)]], ['no_mura2', '', 'camp', 1090, -740, 26, [[b1, 0, 0], [a1, 9, 5]], [e('n9', 1100, -10, 6)]], ['no_mizuumi', '', 'camp', 660, -900, 28, [[h1, 0, 0], [h1, 10, 8], [a1, -8, 4]], [ch('n10', 'st', 4, -10)]],
  ['no_kaze1', '焼け野の口', 'legacy', 1040, -520, 34, [[b1, 0, 0], [b1, 14, 10]], [st('n11', 2, -12, 8)]], ['no_kaze2', '', 'camp', 1240, -640, 30, [[h1, 0, 0], [h1, 12, -8], [y1, -12, -10]], [e('n12', 1400, 8, 12)]], ['no_kaze3', '', 'camp', 1440, -300, 30, [[k1, 0, 0], [a1, 10, 8]], [st('n13', 3, -10, -10)]], ['no_kaze4', '', 'camp', 980, -60, 30, [[m1, 0, 0], [i1, 0, -10], [y1, 12, -12]], [fk('n14', -6, -14)]], ['no_kaze5', '', 'camp', 1210, -1000, 32, [[s1, 8, 0], [s1, -8, 0], [i1, 0, -12]], [e('n15', 1700, 0, 12)]],
  ['no_ishi1', '石の森', 'legacy', -1130, -660, 32, [[y1, 0, 0], [y1, 14, 10], [b1, -10, 6]], [st('n16', 2, 8, -12)]], ['no_ishi2', '', 'camp', -1340, -560, 30, [[s1, 0, 0], [s1, 12, 6], [i1, -4, -12]], [ch('n17', 'hp', -10, 6)]], ['no_ishi3', '', 'camp', -1500, -760, 30, [[k1, 0, 0], [y1, 12, 12]], [st('n18', 3, -10, 10), e('n19', 1900, 12, -8)]], ['no_ishi4', '', 'camp', -1180, -1080, 30, [[m1, 0, 0], [a1, 9, 6], [a1, -9, 6]], [fk('n20', 0, -12)]],
  ['no_sora1', '日を待つ列', 'legacy', -950, -440, 44, [], [e('n28', 2600, 0, 22)]], ['no_sora2', '', 'camp', 1120, -330, 34, [['tk_soramori_tobu', 0, 0], ['tk_soramori_tobu', 14, 8]], [st('n29', 3, -10, -8)]], ['no_sora3', '', 'camp', 640, -1080, 34, [['tk_soramori', 0, 0]], [ch('n30', 'hp', -10, 8)]], ['no_sora4', '', 'camp', -960, -700, 34, [['tk_soramori_hau', 0, 0], ['tk_soramori_hau', -13, 9]], [st('n31', 3, 9, -8)]],
  ['no_taki', '逆さの滝', 'legacy', -540, -1285, 30, [[h1, 0, 0], [h1, 12, 6], [i1, -10, 4]], [st('n21', 2, 10, -8)]], ['no_mori1', '', 'camp', -820, -900, 32, [[a1, 0, 0], [a1, 8, 6], [y1, -12, -8]], [e('n22', 1200, 8, -10)]], ['no_mori2', '', 'camp', -800, -1100, 32, [[b1, 0, 0], [s1, 12, 0], [i1, -6, -12]], [st('n23', 2, -10, 8)]], ['no_nishi', '', 'camp', -980, -240, 30, [[m1, 0, 0], [y1, 12, -8], [i1, -4, -12]], [ch('n24', 'st', 0, 12)]], ['no_kita1', '', 'camp', 420, -1420, 32, [[b1, 0, 0], [b1, 12, 8], [i1, -6, -12]], [e('n25', 2100, 10, -8)]], ['no_kita2', '', 'camp', 1080, -1180, 32, [[k1, 0, 0], [h1, 12, 8]], [st('n26', 3, -12, 8)]], ['no_kita3', '', 'camp', -900, -1420, 32, [[m1, 0, 0], [m1, 12, 4], [i1, 4, -12]], [fk('n27', -8, -10)]],
].map(([id, na, kind, x, z, r, F9, I]) => { const [X, y, Z] = taira(x, z); return { id, na, kind, x: X, y, z: Z, r, hi: id === 'no_sora1' ? 40 : 16, F: F9, I }; });
/** 日を待つ列：巨人兵が、同じ向き（日の方）へ並んで立ち尽くす。真ん中に、座して動かない大きな一体 */
export const RETSU = NO.find(q => q.id === 'no_sora1'); { const dx = .656, dz = -.656; for (let i = 0; i < 7; i++) { const u = (i - 3) * 9.5; if (i === 3) continue; RETSU.F.push(['tk_soramori', +(u * .707 - dx * Math.abs(i - 3) * 3).toFixed(1), +(u * .707 - dz * Math.abs(i - 3) * 3).toFixed(1), 'shizuka']); } }
/** 動かない残骸：[形, x, z, 向き, 大きさ] */
export const ZANGAI = [['suwari', RETSU.x, RETSU.z, 2.356, 3.2], ['utsubuse', -840, -1010, .7, 2.4], ['te', 860, -660, 2.1, 3.4], ['wa', 420, -1130, 1.2, 2.6], ['ude_naga', 850, -420, .4, 2.6], ['hanshin', -1090, -560, 1.9, 1.8], ['ashi', 1180, -200, 2.8, 3.0], ['yama', -1420, -420, .5, 2.2]];
/** 空の岩の上の宝（風で昇った者だけ） */
export const UE9 = UKI.map(([x, y, z, s], i) => [x, y, z, i]);
/** 鐘に着いた時、最初に見せる物（無い鐘は北を向く）。着くと鐘へ向かって立つので、鐘の向きは、その逆 */
const MUKU = { tk_n_kaze: [660, -536], tk_n_ishi: [-1130, -660], tk_n_mine: [-130, -1650], tk_n_mori: [-840, -1010], tk_n_mizu: [IKE[0], IKE[1]], tk_n_kaze2: [0, -760], tk_n_nishi: [-200, 0], tk_n_tou: [900, -1320], tk_n_kita: [195, -1974], tk_n_taki: [-769, -1247] };
/** 都の中へ足した鐘（走って 40 秒以内ごとに一つ）。枠は野の鐘と同じ形。[番号, 名, x, z, 床の高さ, 向き] */
export const KANE3 = [['tk_m_hashi', '大橋の中ほど', 422.5, -13, 2, 0], ['tk_m_shita', '下の都の口', 264.5, -18, 6, 0], ['tk_m_tsuji', '市の辻', 178, 11, 12, 3.1416]].map(([id, name, x, z, y, a]) => ({ id, name, x: x + O.x, y: y + O.y, z: z + O.z, a }));
export const KANE2 = [['tk_n_sando', '参道', -590, -1250], ['tk_n_mura', '村の跡', 930, -760], ['tk_n_kaze', '焼け野', 960, -560], ['tk_n_ishi', '石の森', -1010, -700], ['tk_n_taki', '逆さの滝', -872, -1262], ['tk_n_mine', '峰の下', -152, -1450], ['tk_n_mori', '黄葉の森', -800, -960], ['tk_n_mizu', '空の湖', 620, -800], ['tk_n_kaza', '風車の丘', 1180, -150], ['tk_n_kaze2', '焼け野の果て', 1420, -520], ['tk_n_ishi2', '石の森の奥', -1440, -640], ['tk_n_nishi', '西の縁', -1060, -180], ['tk_n_gekijou', '沈んだ劇場', -960, -912], ['tk_n_tou', '逆さの塔', 760, -1160], ['tk_n_kita', '北の縁', 300, -1720], ['tk_n_niwa', '影の庭', 900, -1244], ['tk_n_seijo', '峰の聖所', -150, -1610]].map(([id, name, x, z]) => { const [X, y, Z] = taira(x, z), m = MUKU[id]; return { id, name, x: X + O.x, y: +(y + O.y).toFixed(2), z: Z + O.z, a: m ? +(Math.atan2(m[0] - X, m[1] - Z) + Math.PI).toFixed(3) : 0 }; });
