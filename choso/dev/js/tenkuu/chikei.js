// 天空の大陸の野の高さ（docs/84・85）。上の面 ue・下の面 sita・縁からの距離 kishi・道・影・区の濃さを、すべてここから引く
//  大きな形は、手元で侵食を回して焼いた 4m の目の図（chikei_zu.js。作り方は katachi/tenkuu/chikei_yaki.mjs）。細かい岩肌・棚・ひび・小さな起伏は、呼ぶ度に式から足す（地上の kime.js と同じ考え）
//  歩く高さ・描く形・地上から見た影・地図・物の置き場が、同じ ue を見る。座標は都の中。描く道具に頼らない（node からも読める）
import { ZU } from './chikei_zu.js';
import { OBOE } from './chikei_oboe.js';
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, H = Math.hypot, F = Math.floor;
export const hs = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const vn = (x, y) => { const i = F(x), j = F(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(hs(i, j), hs(i + 1, j), u), mix(hs(i, j + 1), hs(i + 1, j + 1), u), v); }, fb = (x, y, n = 4) => { let s = 0, a = .5; for (let k = 0; k < n; k++) { s += vn(x, y) * a; a *= .5; const t = x * 1.6 + y * 1.2 + 7.1; y = y * 1.6 - x * 1.2 + 3.7; x = t; } return s / (1 - a * 2); };
/** 上の都の台地 [x0,x1,z0,z1,床の高さ]（katachi/tenkuu/machi.mjs の ue_miyako と同じ） */
export const TODAI = [[-700, 760, -700, -372, 40], [-700, 235, -1150, -700, 54], [-200, 200, -1150, -930, 68], [-128, 330, -372, -300, 37], [-332, -128, -372, -330, 40]];
/** 地面の段は、都の擁壁より 8m 奥で上げる。壁の線で上げると、粗い升が手前へ斜めに張り、迫持を岩で塞ぐ */
const TODAIJ = [[-700, 760, -700, -372, 40], [-700, 235, -708, -700, 40], [-700, 235, -1150, -708, 54], [-192, 192, -1150, -938, 68], ...TODAI.slice(3)];
export const miyako = (x, z, m = 0) => TODAI.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);
export const HANI = [-1960, 1960, -2060, 480], IKE = [430, -860, 170, 37.4];
const TOU = [[560, 210], [330, 260], [150, 390], [-90, 440], [-420, 400], [-640, 250], [-740, 60], [-240, 480], [470, -190], [640, -330], [300, -470], [400, -330]];
const hako = (x, z, a, b, c, d) => { const X = Math.max(a - x, x - b), Z = Math.max(c - z, z - d); return X > 0 && Z > 0 ? -H(X, Z) : -Math.max(X, Z); };
/** 北の陸の縁からの距離 */
export function kita(x, z) { const a = Math.atan2(x / 1800, (z + 760) / 1120), r = H(x / 1800, (z + 760) / 1120), e = (1.0 + .16 * (fb(Math.sin(a) * 2.6 + 5, Math.cos(a) * 2.6 + 9) - .5) * 2 - r) * 1120, b = Math.max(-690 - x, x - 740, -272 - z), n = (fb(x / 90 + 31, z / 90 + 17, 3) - .5) * 70; return Math.min(e + n, b + n * ss(330, 520, Math.abs(x + 30)) * .8); }
/** 都の下の岩盤 */
export function ban(x, z) { let m = Math.max(hako(x, z, -640, 372, -340, 346), hako(x, z, 340, 662, -26, 26)); for (const [a, b] of TOU) m = Math.max(m, 24 - H(x - a, z - b)); return m + (fb(x / 46 + 3, z / 46 + 8, 3) - .5) * 26 + 6; }
export const kishi = (x, z) => Math.max(kita(x, z), ban(x, z));
/** 影の庭：野の主の間。真ん中と半径 */
export const NIWA = [900, -1320, 45];
// ==== 4m の目の図をほどく（近い三点から先を読み、外れだけを短い符号で書いた物）
const { D, X0, Z0, W, H: Hh } = ZU, N = W * Hh, Q = new Uint16Array(N), OKU2 = new Uint8Array(N); // OKU2：縁から 60m より内（縁の式を引かずに済む）
/** 詰めた図をほどく（手元で 50ms ほど。都へ渡る幕の間か、地上で題名の後に一度だけ） */
let ATTA = 0; function* tokuG(s) { /* 全部で 100ms ほど。遊んでいる間に一度に解くと止まるので、少しずつ進める */ const { max, min } = Math; let p = 0, b = 0, n = 0, av = 40, t = 0; const bit = () => { if (!n) { b = s[p++]; n = 8; } n--; return b >> n & 1; }, bits = k => { let v = 0; while (k--) v = v << 1 | bit(); return v; };
  for (let j = 0; j < Hh; j++) { if (!(j & 7)) yield; for (let c = ZU.r[t++]; c--;) { const i0 = ZU.r[t++], i1 = i0 + ZU.r[t++]; for (let i = i0; i < i1; i++) { const o = j * W + i, a = i ? Q[o - 1] : 0, b = j ? Q[o - W] : 0, c = i && j ? Q[o - W - 1] : 0, p = !a ? b : !b ? a : !c ? a + b >> 1 : c >= max(a, b) ? min(a, b) : c <= min(a, b) ? max(a, b) : a + b - c; let k = 0; while ((1 << k) * 1.4 < av && k < 14) k++; let r = 0; while (r < 20 && bit()) r++; const u = r < 20 ? (r << k) + bits(k) : bits(17); av += (min(u, 4000) - av) * .06; Q[o] = p + (u & 1 ? -(u + 1 >> 1) : u >> 1); } } }
  // 10cm 刻みの段を、段の幅の中だけでならす（低い日で、ゆるい斜面に升目が見えないように）。ここから先は 1cm 刻み
  { const f = new Float32Array(N), g = new Float32Array(N); for (let o = 0; o < N; o++) f[o] = Q[o]; for (let k = 0; k < 3; k++) { yield; for (let o = W + 1; o < N - W - 1; o++) { if (!(o & 65535)) yield; const c = Q[o]; if (!c) continue; let s = f[o] * 4, n = 4; for (const p of [o - 1, o + 1, o - W, o + W]) if (Q[p]) { s += f[p] * 2; n += 2; } const v = s / n; g[o] = v < c - .5 ? c - .5 : v > c + .5 ? c + .5 : v; } f.set(g); } for (let o = 0; o < N; o++) if (Q[o]) Q[o] = f[o] * 10 || Q[o] * 10; }
  yield; const R = 19, T = new Uint16Array(N); for (let j = 0; j < Hh; j++) { let c = 0; for (let i = 0; i < W; i++) { c = Q[j * W + i] ? c + 1 : 0; T[j * W + i] = c; } } for (let i = R; i < W - R; i++) { if (!(i & 63)) yield; let c = 0; for (let j = 0; j < Hh; j++) { c = T[j * W + i + R] > 2 * R ? c + 1 : 0; if (c > 2 * R) OKU2[(j - R) * W + i] |= 1; } } ATTA = 1; }
function toku(s) { for (const _ of tokuG(s)); }
let YP = null; /** 高さの図を読む。これが済むまで、ue は起動の時に要る所（chikei_oboe.js の表）だけに答える */
export const yomu = () => YP ??= (async () => { if (ATTA) return; const r = await fetch('assets/tenkuu/no_taka.bin'); if (!r.ok) throw Error('野の高さ ' + r.status); const b = new Uint8Array(await r.arrayBuffer()); if (ATTA) return; const G = tokuG(b); for (let t = performance.now(); !G.next().done;) if (performance.now() - t > 2.5) { await new Promise(r => setTimeout(r, 1)); t = performance.now(); } })().catch(e => { YP = null; throw e; });
export const yonda = () => ATTA;
/* 道具（node）からは、その場で読む */ { const f = globalThis.process?.versions?.node && globalThis.process.getBuiltinModule?.('fs'); if (f && !globalThis.document) toku(f.readFileSync(new URL('../../shisan/assets/tenkuu/no_taka.bin', import.meta.url))); }
let NAI9 = 0; const kagi = (x, z) => Math.round(x * 100) + ',' + Math.round(z * 100), KIROKU = globalThis.__OBOE; /* 道具が立てた時だけ、起動の時に尋ねられた所を書き留める */
export const oboe = (na, k, f) => { if (ATTA) { if (!KIROKU) return f(); const n = KIROKU.naka ?? 0; KIROKU.naka = n + 1; const v = f(); KIROKU.naka = n; if (!n) KIROKU[na][k] = v; return v; } const v = OBOE[na][k]; if (v === undefined) { if (NAI9++ < 5) console.warn('起動の時の高さが表に無い', na, k, '：chikei_oboe.mjs を回す'); return na === 't' ? null : 40; } return v; };
export const ZUMEN = { D, X0, Z0, W, H: Hh, Q }; // Q：高さ＝Q/100-80（0 は陸の外）
const V = { h: 0, gx: 0, gz: 0 }; /** 四つの値を通る、行き過ぎない三次の線（升の境で段が出ないよう、傾きの側を抑える） */
const cr = (a, b, c, d, t) => { const e = c - b; let m = (c - a) * .5, n = (d - b) * .5; const p = b - a, q = d - c; if (p * e <= 0) m = 0; else { const k = 3 * (e > 0 ? Math.min(p, e) : Math.max(p, e)); if (e > 0 ? m > k : m < k) m = k; } if (q * e <= 0) n = 0; else { const k = 3 * (e > 0 ? Math.min(q, e) : Math.max(q, e)); if (e > 0 ? n > k : n < k) n = k; } const u = t * t, v = u * t; return b + (3 * u - 2 * v) * e + (v - 2 * u + t) * m + (v - u) * n; };
/** 図の高さと傾き（V に入れる）。なめらかな曲面でつなぐ。傾きも升の境で跳ばない */
function hiku(x, z) { const u = clamp((x - X0) / D, 1, W - 3), v = clamp((z - Z0) / D, 1, Hh - 3), i = F(u), j = F(v), a = u - i, b = v - j, o = j * W + i; const m = Math.max(Q[o], Q[o + 1], Q[o + W], Q[o + W + 1]); if (!m) { V.gx = V.gz = 0; return V.h = -999; } const A = Q[o] || m, B = Q[o + 1] || m, C = Q[o + W] || m, E = Q[o + W + 1] || m, q = (k, d) => Q[k] || d;
  const a0 = q(o - W - 1, A), a1 = q(o - W, A), a2 = q(o - W + 1, B), a3 = q(o - W + 2, B), b0 = q(o - 1, A), b3 = q(o + 2, B), c0 = q(o + W - 1, C), c3 = q(o + W + 2, E), d0 = q(o + 2 * W - 1, C), d1 = q(o + 2 * W, C), d2 = q(o + 2 * W + 1, E), d3 = q(o + 2 * W + 2, E);
  V.gx = (((B - b0) * (1 - a) + (b3 - A) * a) * (1 - b) + ((E - c0) * (1 - a) + (c3 - C) * a) * b) / 200 / D; V.gz = (((C - a1) * (1 - b) + (d1 - A) * b) * (1 - a) + ((E - a2) * (1 - b) + (d2 - B) * b) * a) / 200 / D; return V.h = cr(cr(a0, a1, a2, a3, a), cr(b0, A, B, b3, a), cr(c0, C, E, c3, a), cr(d0, d1, d2, d3, a), b) / 100 - 80; }
/** 細かい物を足さない高さ（遠い地面・粗い見積もりに。陸の外は -999） */
export const ueA = (x, z) => hiku(x, z);
// ==== 道
/** 参道：上の都の北の門から、峰の聖所まで */
export const MICHI = [[-420, -1156], [-560, -1215], [-603, -1284], [-640, -1345], [-430, -1410], [-150, -1450], [-130, -1600]];
/** 野の道（参道の先・影の庭へ・西の里へ・東の焼け野へ・境に沿う道） */
export const MICHI2 = ZU.michi, TANI = ZU.tani, KARE = ZU.kare, IWA1 = ZU.iwa1, TSUI = ZU.tsui, MIZU = ZU.mizu, HORA = ZU.hora;
const GM = new Map(); for (const k in MICHI2) { const L = MICHI2[k], w = k === 'mine' ? 0 : 1.5; for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1], n = Math.ceil(H(c - a, d - b) / 24), S = new Set(); for (let q = 0; q <= n; q++) { const X = F(mix(a, c, q / n) / 48), Z = F(mix(b, d, q / n) / 48); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) S.add((X + u) * 4096 + Z + v); } for (const e of S) (GM.get(e) ?? GM.set(e, []).get(e)).push([a, b, c - a, d - b, w]); } }
/** いちばん近い道までの幅（40m より遠い所は 99） */
export const michi = (x, z) => { const L = GM.get(F(x / 48) * 4096 + F(z / 48)); let b = 99; if (L) for (let i = 0; i < L.length; i++) { const q = L[i], a = q[0], c = q[1], X = q[2], Z = q[3], w = q[4], t = clamp(((x - a) * X + (z - c) * Z) / (X * X + Z * Z), 0, 1); b = Math.min(b, H(x - a - X * t, z - c - Z * t) + w); } return b; };
const orei = L => (x, z) => { let b = 1e9, r = null; for (let i = 0; i < L.length - 1; i++) { const a = L[i], c = L[i + 1], X = c[0] - a[0], Z = c[1] - a[1], t = clamp(((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z), 0, 1), d = H(x - a[0] - X * t, z - a[1] - Z * t); if (d < b) { b = d; r = [d, mix(a[2], c[2], t), mix(a[3], c[3], t)]; } } return r; };
/** 影の谷の真ん中の線から：[離れ, 底の高さ, 底の半幅] */
export const tani = orei(TANI);
/** 水の上・岸か（4m の目の粗い印） */
/* 印は OKU2 の二つ目のビットに相乗り */ const mk = o => OKU2[o] >> 1 & 1; { const su = (x, z, r) => { for (let j = Math.floor((z - r - Z0) / D); j <= (z + r - Z0) / D; j++) for (let i = Math.floor((x - r - X0) / D); i <= (x + r - X0) / D; i++) if (H(X0 + i * D - x, Z0 + j * D - z) < r + 2) OKU2[j * W + i] |= 2; }; for (const [x, z, , r] of MIZU.tama) su(x, z, r + 2); for (const P of MIZU.nagare) for (const [x, z, , w] of P) su(x, z, w + 3); }
/** 水の中か（岸の草を水へ生やさない） */
export const mizuS = (x, z) => MIZU.tama.some(([a, b, , r]) => H(a - x, b - z) < r + .4) || MIZU.nagare.some(P => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], c = P[i + 1]; if (Math.abs(a[0] - x) > 14 || Math.abs(a[1] - z) > 14) continue; const X = c[0] - a[0], Z = c[1] - a[1], t = clamp(((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z || 1), 0, 1); if (H(x - a[0] - X * t, z - a[1] - Z * t) < a[3] + .4) return true; } return false; });
const mizuN = (x, z) => { const u = (x - X0) / D, v = (z - Z0) / D, i = F(u), j = F(v), a = u - i, b = v - j, o = j * W + i, s = mk(o) + mk(o + 1) + mk(o + W) + mk(o + W + 1); return s ? (mk(o) * (1 - a) + mk(o + 1) * a) * (1 - b) + (mk(o + W) * (1 - a) + mk(o + W + 1) * a) * b : 0; };
export const mizuK = (x, z) => mk(Math.round((z - Z0) / D) * W + Math.round((x - X0) / D));
/** 影の縁（境）の z */
export const sakaiZ = x => mix(mix(-905, -1175, ss(-820, -700, x) * (1 - ss(230, 330, x))), -895, ss(300, 420, x)) + 14 * Math.sin(x * .0093) + 9 * Math.sin(x * .021 + 1.3);
/** 置き場の丸い平地 [x, z, 半径]。高さは図から取る。増やしてよい */
export const HIRA = [[900, -1320, 80], [-560, -1330, 40], [-130, -1650, 38], [980, -820, 44], [1310, -330, 30], [-960, -960, 40], [-880, -800, 26]]; let NARA = null; const nara = () => NARA ??= HIRA.map(([x, z, r]) => [x, z, r, hiku(x, z)]);
/** 区の濃さ（0〜1）：yake 焼け野・sato 日除けの里・sakai 境・tani 影の谷・mine 峰・fuchi 縁 */
export function ku(x, z, o = {}) { const e = z - sakaiZ(x), y = hiku(x, z), out = Math.max(ss(-600, -740, x), ss(520, 640, x)); o.sakai = ss(-62, -26, e) * (1 - ss(44, 92, e)) * Math.max(out, ss(240, 330, x)); const n = ss(-20, -70, e), v = n * (1 - ss(60, 118, y + (fb(x / 80, z / 80, 2) - .5) * 40)); o.tani = v; o.mine = n - v; const s = (1 - n) * (1 - o.sakai); o.yake = s * ss(-40, 40, x); o.sato = s - o.yake; o.fuchi = OKU2[clamp(Math.round((z - Z0) / D), 0, Hh - 1) * W + clamp(Math.round((x - X0) / D), 0, W - 1)] & 1 ? 0 : 1 - ss(14, 66, kita(x, z)); return o; }
// ==== 細かい所：急な面は層の棚と縦の割れ、緩い所は起伏と雨の筋、焼け野は割れた板。4m の目の間を、足もとの寸法まで埋める
const TV = new Float32Array(65536); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) TV[j * 256 + i] = hs(i * 7 + 3, j * 13 + 5); const v2 = (x, y) => { const i = F(x), j = F(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i & 255, b = i + 1 & 255, c = (j & 255) * 256, d = (j + 1 & 255) * 256; return (TV[c + a] * (1 - u) + TV[c + b] * u) * (1 - v) + (TV[d + a] * (1 - u) + TV[d + b] * u) * v; };
const fxx = v => v - F(v);
/** 拠点・鐘・残骸のまわり 12m は、今の丸みのまま（chikei_oboe.mjs が riku.js から書き出す） */
const MM = new Map(); for (const [x, z] of OBOE.m ?? []) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = (F(x / 32) + a) * 4096 + F(z / 32) + b; (MM.get(k) ?? MM.set(k, []).get(k)).push([x, z]); } const mamo = (x, z) => { const L = MM.get(F(x / 32) * 4096 + F(z / 32)); let k = 1; if (L) for (const [a, b] of L) k = Math.min(k, ss(12, 19, H(x - a, z - b))); return k; };
/** 層理と縦の割れ目：硬い層は棚と小さな垂壁、軟らかい層は斜面。割れ目で区切った塊ごとに段がずれて、輪郭に角が立つ。段の切れ目で値が跳ばないよう、ずれは塊の縁で 0 に戻す */
function sou(x, z, h, s) { let k = ss(.46, .72, s) * (1 - .30 * ss(170, 280, h)) * (1 - .75 * ss(1.7, 3, s)) /* 切り立った崖では弱く。段が重なると、一目で何 m も落ちて三角が折れて見える */; if (s < 1.1) k *= mix(ss(.46, .60, v2(x * .034 + 70, z * .034)), 1, ss(.86, 1.1, s)); /* 歩ける傾きの斜面には、段の途切れた坂を所々に残す */ if (k < .01) return 0; const S = 4.8, X = x / S + .5 * v2(x * .11, z * .11 + 40), Z = z / S + .5 * v2(x * .11 + 60, z * .11), i = F(X), j = F(Z); let b1 = 9, b2 = 9, id = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const p = (j + b & 255) * 256 + (i + a & 255), u = i + a + TV[p ^ 911] - X, w = j + b + TV[p ^ 30011] - Z, d = u * u + w * w; if (d < b1) { b2 = b1; b1 = d; id = TV[p ^ 7331]; } else if (d < b2) b2 = d; }
  const e = Math.sqrt(b2) - Math.sqrt(b1), q = h + 3.4 * v2(x * .017 + 9, z * .017) + .045 * x + .06 * z + ((id - .5) * 2.6 + (X - i - .5) * (TV[(id * 65535 | 0) ^ 77] - .5) * .9 /* 塊ごとの傾き */) * ss(0, .19, e) /* 溝と段の幅は、地面の一目（.5m）の倍より広く。狭いと格子の一点だけが落ちて、三角一枚の黒い穴に見える */, dan = (P, no) => { const t = q / P, n = F(t), f = t - n, kata = .40 + .60 * TV[(n * 37 + no & 255) * 256 + (n * 91 & 255)], g = f < .77 ? f * .2208 : .17 + (f - .77) * 3.6087; return P * (g - f) * kata; };
  return k * clamp(dan(4.4, 7) * .85 * ss(.62, 1.05, s) + dan(1.9, 131) * (1 - .55 * ss(1.1, 1.9, s)) - .55 * (1 - ss(0, .23, e)) * ss(.40, .62, v2(x * .09 + 21, z * .09)), -2, 2); }
function komaka(x, z, h, s) { const kk = ss(.62, 1.25, s); let o = 0;
  if (kk > .003) { const big = v2(x * .17 + 3, z * .17 + h * .03) - .5, cr1 = Math.abs(v2(x * .37 + h * .04, z * .37 + 7) - .5) * 2, fi = v2(x * .62, z * .62 + h * .2) - .5, q = h + 1.7 * v2(x * .021 + 9, z * .021) + .5 * v2(x * .11, z * .11 + 3), bed = v2(q * .40, 3.5) * .66 + v2(q * 1.12, 8.5) * .34; o += kk * Math.min(2.2, s) * (1 - .45 * ss(120, 220, h)) * (.80 * big + .5 * (bed - .5) - .45 * (1 - ss(0, .40, cr1)) + .30 * fi); }
  /* 足もとの露頭：2〜8m の岩の頭 */ { const f = v2(x * .085 + 61, z * .085) * .94 + v2(x * .29 + 7, z * .29) * .06, k = ss(.630, .690, f) * ss(.47, .60, v2(x * .021 + 17, z * .021)) * ss(.9, .4, s) /* 広い塊だけ残す。細い頂は棘になる */; if (k > .25) { const S = 2.7, i = F(x / S), j = F(z / S * .8 + x / S * .25); let b1 = 9, b2 = 9, id = 0, dx = 0, dz = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const p = (j + b & 255) * 256 + (i + a & 255), X = i + a + TV[p] - x / S, Z = j + b + TV[p ^ 21845] - (z / S * .8 + x / S * .25), d = X * X + Z * Z; if (d < b1) { b2 = b1; b1 = d; id = TV[p ^ 4660]; dx = X; dz = Z; } else if (d < b2) b2 = d; } const e = Math.sqrt(b2) - Math.sqrt(b1); o += ss(.25, .85, k) * (.12 + 1.1 * k * v2(x * .045 + 3, z * .045) + (.22 + .95 * id * v2(x * .045 + 3, z * .045) + .35 * id + (dx * (id - .4) + dz * (fxx(id * 7.3) - .5)) * .60) * ss(0, .34, e) /* 頭は平たい板。丸い山にすると、草地で瘤が並んで見える */ + .22 * v2(x * 1.3, z * 1.3)); } }
  const g = (1 - kk); if (g > .01) { const f = g * ss(1.05, .5, s); o += f * ((v2(x * .13 + 31, z * .13) - .5) * .62 + (v2(x * .47 + 13, z * .47) - .5) * .20 + (v2(x * 1.13, z * 1.13 + 4) - .5) * .10); const g2 = ss(.18, .36, s) * ss(.95, .65, s); if (g2 > .01) { const r = 1 - Math.abs(2 * v2(x * .29 + 1.2 * v2(x * .13, z * .13), z * .29 + 21) - 1); o -= g2 * .42 * r * r * r * r; }
    const y = f * ss(690, 800, x) * ss(-930, -850, z) * ss(.36, .54, v2(x * .021 + 5, z * .021)); if (y > .02) { const S = 3.1, i = F(x / S), j = F(z / S); let b1 = 9, b2 = 9, id = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const p = (j + b & 255) * 256 + (i + a & 255), X = i + a + TV[p] - x / S, Z = j + b + TV[p ^ 21845] - z / S, d = X * X + Z * Z; if (d < b1) { b2 = b1; b1 = d; id = TV[p ^ 4660]; } else if (d < b2) b2 = d; } const e = Math.sqrt(b2) - Math.sqrt(b1); o += y * ((id - .2) * .24 * ss(0, .24, e) - .06); } }
  return o; }
/** 上の都の門。外 60m は、細かい物も足さない */
const MON = [[-420, -1156], [-706, -536], [766, -536]];
function oka(x, z) { const N9 = nara(); let h = hiku(x, z), kp = 1; const s = H(V.gx, V.gz); let b = 1e9, y = 0; if (x > -726 && x < 786 && z > -1176) for (const [a, c, e, f, g] of TODAIJ) { const d = Math.max(a - x, x - c, e - z, z - f); if (d < b || d <= 0 && g > y) { b = d; y = g; } } if (b < -7) return y - 2.2; if (b < 9) return y - .3; if (b < 24) kp = ss(9, 24, b);
  for (const [a, c, r, y9] of N9) { const d = H(x - a, z - c); if (d < r * 2.2) { const k = ss(r * .6, r * 2.2, d); h = mix(y9, h, k); kp *= k; } } for (const [a, c] of MON) { const d = H(x - a, z - c); if (d < 76) kp *= ss(58, 76, d); } const m = michi(x, z); if (m < 9) kp *= .12 + .88 * ss(3, 9, m); const e = H(x - IKE[0], (z - IKE[1]) * 1.35) - IKE[2]; if (e < 60) kp *= ss(6, 60, e); if (kp > .01) kp *= 1 - .88 * mizuN(x, z); if (kp > .01) { const kz = Math.min(kp, m < 18 ? ss(11, 18, m) : 1, mamo(x, z)); /* 層は、道から 11m までと、拠点・鐘のまわりには入れない */ h += kp * komaka(x, z, h, s) + (kz > .01 ? kz * sou(x, z, h, s) : 0); } if (b < 24) h = mix(y - .3, h, ss(9, 24, b)); return h; }
/** 下の都の、陸へ張り出した床 [x0,x1,z0,z1,床の高さ]。野の地面は、この下では床より 2.2m 低く、まわり 24m でなじませる（床から土が突き出ない） */
const YUKA = [[-62, 62, -300, -172, 34], [-332, -128, -330, -132, 40], [-128, 330, -372, -300, 37]];
const osae = (x, z, h) => { if (h === null || z < -400 || z > -100 || x < -360 || x > 360) return h; for (const [a, b, c, d, y] of YUKA) { const X = Math.max(a - x, x - b), Z = Math.max(c - z, z - d), e = X > 0 && Z > 0 ? H(X, Z) : Math.max(X, Z); if (e >= 24) continue; const t = y - 2.2 + 1.9 * clamp(e / 9, 0, 1); if (h > t) h = e < 9 ? t : mix(t, h, ss(9, 24, e)); } return h; };
/** 上の面。陸でなければ null */
const ue0 = (x, z) => osae(x, z, ue1(x, z)), ue1 = (x, z) => { if (x < HANI[0] || x > HANI[1] || z < HANI[2] || z > HANI[3]) return null; if (OKU2[Math.round((z - Z0) / D) * W + Math.round((x - X0) / D)] & 1) return oka(x, z); const a = kita(x, z); if (a > 0) { const h = oka(x, z), m2 = a < 60 ? ban(x, z) : 0, k = ss(0, 24, a); return m2 > 0 ? mix(-72, h, k) : h - 9 * Math.exp(-a / 3.2); } return ban(x, z) > 0 ? -72 + (fb(x / 30, z / 30, 2) - .5) * 5 : null; };
const ueO = (x, z) => oboe('u', kagi(x, z), () => ue0(x, z)); // 閉包は引数を掴むので、呼ぶだけで入れ物が生まれる。毎コマの道から分けておく
export const ue = (x, z) => ATTA && !KIROKU ? ue0(x, z) : ueO(x, z);
/** 下の面：縁で上とつながり、内へ行くほど深く、逆さの峰がぎざぎざに下がる（いちばん深い所で 700m ほど） */
export function sita(x, z, m, t0) { const g = fb(x / 48 + 6, z / 48 + 2, 3), r1 = 1 - Math.abs(fb(x / 300 + 60, z / 300 + 21) * 2 - 1), r2 = 1 - Math.abs(fb(x / 120 + 11, z / 120 + 71, 3) * 2 - 1), k = clamp(m / 760, 0, 1), c = clamp(1 - H(x / 1500, (z + 800) / 950), 0, 1); return Math.min(t0, 40) - (1 - Math.exp(-m / 55)) * (70 + 60 * r2 * r2) - k ** .7 * (60 + 330 * r1 ** 3 + 150 * r2 ** 3) - c ** 1.3 * 250 - (g - .5) * Math.min(60, m); }
// ==== 永久の影：日は北東（x+・z−）の斜めちょうど、高さ 22度で止まっている。日へ向かう斜めの線を一度なぞるだけで、影の上の端の高さが全部決まる
const TAN = .375 / .928, KDAN = D * Math.SQRT2 * TAN; let SK = null;
/** 影の上の端の高さ（1/32m 刻みの 16 ビット。-1000m ＝影なし。4m の目）。野に居る間だけ持つ */
export function kageZu() { if (SK) return SK; SK = new Int16Array(N).fill(-32000); let U = new Float32Array(W).fill(-1000), V9 = new Float32Array(W); for (let j = 1; j < Hh; j++) { V9[W - 1] = -1000; for (let i = 0; i < W - 1; i++) { const q = Q[(j - 1) * W + i + 1], h = q ? q / 100 - 80 : -1000, v = V9[i] = Math.max(-1000, Math.max(U[i + 1], h) - KDAN); SK[j * W + i] = Math.round(v * 32); } [U, V9] = [V9, U]; } return SK; }
export const kageSute = () => { SK = null; };
/** 日なたか（都の中の座標。y は高さ、無ければ地面）。1＝日なた、0＝永久の影。山と崖の影だけを見る */
export function hinataNo(x, z, y = hiku(x, z)) { if (!ATTA) return 1; const S = kageZu(), u = clamp((x - X0) / D, 0, W - 1.01), v = clamp((z - Z0) / D, 0, Hh - 1.01), i = F(u), j = F(v), o = j * W + i; return ss(-1.9, 1.1, y - mix(mix(S[o], S[o + 1], u - i), mix(S[o + W], S[o + W + 1], u - i), v - j) / 32); }
