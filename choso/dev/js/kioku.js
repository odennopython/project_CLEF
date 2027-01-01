// 落ちた時の手がかり：画の側（形・絵・描く先）に置いている量の概算と、直前にした事（docs/88 §41）。通信はしない
//  Safari には記憶の量を尋ねる口が無い。置く時と捨てる時だけを数える（毎コマの命令には触らない）。JS の側の量は分からない
const Q = globalThis.WebGL2RenderingContext?.prototype, OK = new WeakMap(), S = { ima: 0, yama: 0 };
const BB = { 34962: 34964, 34963: 34965, 35345: 35368, 36662: 36662, 36663: 36663, 35051: 35053, 35052: 35055 }, TB = { 3553: 32873, 35866: 35869, 34067: 34068, 32879: 32874 };
const PX = { 33321: 1, 33323: 2, 33325: 2, 33327: 4, 33328: 8, 33326: 4, 33189: 2, 33190: 4, 36012: 4, 34842: 8, 34836: 16, 34843: 6, 32849: 3, 35905: 3, 33334: 4, 33332: 2 };
const by = (f, w, h) => { const b = (Math.ceil(w / 4) * Math.ceil(h / 4)); return f >= 37808 && f <= 37853 ? b * 16 /* ASTC 4×4 */ : [37492, 37493, 37488, 33776, 33777, 36492 - 1e9].includes(f) ? b * 8 : [37490, 37491, 37496, 37497, 36492, 36493, 33779, 35919].includes(f) ? b * 16 : w * h * (PX[f] ?? 4); };
const oku = (o, v) => { if (!o) return; S.ima += v - (OK.get(o) ?? 0); OK.set(o, v); if (S.ima > S.yama) S.yama = S.ima; }, suteru = o => { const v = o && OK.get(o); if (v) { S.ima -= v; OK.delete(o); } };
if (Q && !Q.kioku9) { Q.kioku9 = 1; const w = (k, f) => { const o = Q[k]; Q[k] = function (...a) { const r = o.apply(this, a); try { f(this, a); } catch { } return r; }; };
  w('bufferData', (g, a) => oku(g.getParameter(BB[a[0]]), typeof a[1] === 'number' ? a[1] : a[4] ? a[4] * a[1].BYTES_PER_ELEMENT : a[1]?.byteLength ?? 0)); w('deleteBuffer', (g, a) => suteru(a[0]));
  const st = (g, a, d) => { let s = 0; for (let i = 0; i < a[1]; i++) s += by(a[2], Math.max(1, a[3] >> i), Math.max(1, a[4] >> i)) * (a[0] === 32879 ? Math.max(1, d >> i) : d); oku(g.getParameter(TB[a[0]]), a[0] === 34067 ? s * 6 : s); }; w('texStorage2D', (g, a) => st(g, a, 1)); w('texStorage3D', (g, a) => st(g, a, a[5])); w('texImage2D', (g, a) => { if (a[1] || !TB[a[0]]) return; /* 六面の絵の一面ずつは数えない */ const n = a.length > 6; oku(g.getParameter(TB[a[0]]), by(a[2], n ? a[3] : a[5]?.width ?? 0, n ? a[4] : a[5]?.height ?? 0) * 1.33); }); w('deleteTexture', (g, a) => suteru(a[0]));
  w('renderbufferStorage', (g, a) => oku(g.getParameter(36007), by(a[1], a[2], a[3]))); w('renderbufferStorageMultisample', (g, a) => oku(g.getParameter(36007), by(a[2], a[3], a[4]) * Math.max(1, a[1]))); w('deleteRenderbuffer', (g, a) => suteru(a[0])); }
const mb = v => Math.round(v / 1048576);
// 直前 5 秒に送った量・使用中の置き場を書き直した分（iPhone は一回ごとに置き場を丸ごと作り直す）・組んだ式・一番長いコマ。秒ごとの六つの箱に入れて回す
const tasu = (h, v) => { h.o += v; okuri9.v += v; }, okuri9 = { v: 0 } /* 前のコマからの送りの量 */, HB = Array.from({ length: 32 }, () => ({ s: -1, o: 0, t: 0, n: 0, p: 0, m: 0, y: 0, k: 0, f: 0, w: 0 })), hako = () => { const s = performance.now() / 1000 | 0, h = HB[s % 32]; if (h.s !== s) Object.assign(h, { s, o: 0, t: 0, n: 0, p: 0, m: 0, y: 0, k: 0, f: 0, w: 0 }); return h; };
if (Q && !Q.kioku8) { Q.kioku8 = 1; const w = (k, f) => { const o = Q[k]; if (o) Q[k] = function (...a) { try { f(this, a); } catch { } return o.apply(this, a); }; }, sz = d => d?.byteLength ?? 0;
  w('bufferSubData', (g, a) => { const h = hako(); tasu(h, a[4] ? a[4] * a[2].BYTES_PER_ELEMENT : sz(a[2])); h.t += OK.get(g.getParameter(BB[a[0]])) ?? 0; h.n++; }); w('bufferData', (g, a) => { const h = hako(); tasu(h, typeof a[1] === 'number' ? 0 : a[4] ? a[4] * a[1].BYTES_PER_ELEMENT : sz(a[1])); h.n++; }); for (const k of ['texSubImage2D', 'texSubImage3D', 'compressedTexSubImage2D', 'compressedTexSubImage3D']) w(k, (g, a) => { const h = hako(); tasu(h, sz(a.at(-1)) || sz(a.at(-2))); h.n++; }); w('linkProgram', () => { hako().p++; }); }
/** いまの一枚を描き始めてから送った量。多いコマでは、急がない写し（束ねの入れ物）を次へ回す */
let OB = 0; export const okuHaji = () => { OB = okuri9.v; }, okuTa = () => Math.max(0, okuri9.v - OB);
/** 毎コマの間隔を渡す */

/** 描く側の返事を待った時間（目印の便） */
export const matiE = ms => { const h = hako(); if (ms > h.w) h.w = ms; };
export const komaE = ms => { const h = hako(), q = okuri9.v; okuri9.v = 0; if (q > h.f) h.f = q; if (ms > h.m && ms < 60000) h.m = ms; };
/** 描く側の遅れ：いま済んでいないコマの数と、休んだ回数 */
export const okureE = (y, k) => { const h = hako(); if (y > h.y) h.y = y; h.k += k; };
export const saigo = () => { const s = performance.now() / 1000 | 0, L = HB.filter(h => h.s > s - 6), a = k => L.reduce((q, h) => q + h[k], 0); return `直前5秒：送り${(a('o') / 1048576).toFixed(1)}MB/${a('n')}回 作り直し${mb(a('t'))}MB 式${a('p')}本 最長${Math.round(Math.max(0, ...L.map(h => h.m)))}ms 遅れ${Math.max(0, ...L.map(h => h.y))}コマ 休み${a('k')}回${globalThis.HIKAE9?.() ?? ''}　直前30秒の山：${(() => { const Z = HB.filter(h => h.s > s - 31), y = k => Math.max(0, ...Z.map(h => h[k])); return `一コマに送り${(y('f') / 1048576).toFixed(1)}MB 一秒に${(y('o') / 1048576).toFixed(1)}MB・${y('n')}回 式${Z.reduce((q, h) => q + h.p, 0)}本 コマ${Math.round(y('m'))}ms 待ち${Math.round(y('w'))}ms`; })()}`; };
/** いまの量と、始めてからの山（MB） */
export const ryou = () => [mb(S.ima), mb(S.yama)];
const KT = []; let kiroku = null;
/** した事を覚える（渡る・画の作り直し・装備を開く…）。同じ物は時だけ替える。書く口があれば、その場で端末へ */
export const shita = s => { const t = performance.now(); if (KT.at(-1)?.[1] === s) KT.at(-1)[0] = t; else { KT.push([t, s]); if (KT.length > 4) KT.shift(); } try { kiroku?.(); } catch { } };
export const kakuKuchi = f => { kiroku = f; };
export const chokuzen = () => { const t = performance.now(); return KT.map(([a, s]) => `${s}${Math.round((t - a) / 1000)}秒前`).join('→'); };
/** 落ちた記録を五つまで残す（新しい順） */
const K = 'choso.ochi'; export const ochita = s => { try { const L = JSON.parse(localStorage.getItem(K) ?? '[]'), d = new Date(); L.unshift(`${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}に開き直した　${s}`); localStorage.setItem(K, JSON.stringify(L.slice(0, 5))); } catch { } }, ochiL = () => { try { return JSON.parse(localStorage.getItem(K) ?? '[]'); } catch { return []; } };
/** 止まった・長く待った。一回開く間に、種類（k）ごとに一行だけ（新しい方で置き替える）。落ちた記録を押し流さない */
const TM = {}; export const tomatta = (k, s) => { try { const d = new Date(), L = ochiL().filter(x => x !== TM[k]); L.unshift(TM[k] = `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}　${s}`); localStorage.setItem(K, JSON.stringify(L.slice(0, 5))); } catch { } };
/** 遊びの最中に頁を離れた（戻る操作・閉じた・ほかの頁へ）。落ちたのとは別に残す */
export const hanareta = () => { try { const L = ochiL(), d = new Date(); L.unshift(`${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}に頁を離れた　直前 ${chokuzen()}`); localStorage.setItem(K, JSON.stringify(L.slice(0, 5))); } catch { } };
