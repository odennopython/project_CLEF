// 壊れた形を描かない守り（docs/88 §44）。素材と目録が食い違うと、点が数万 m へ飛び、画を塞ぐ巨大な三角になる。描く側にも重い
//  形に点（position）か番号（index）を付ける時に一度だけ検める。形を読む所は幾つも在るが、必ずここを通る。毎コマの仕事は無い
//  見つけたら、点を潰して（全部が悪ければ三角は出ない）、不具合の記録へ残す
import * as THREE from 'three';
/** これより遠い点は、世界に無い（世界は一辺 5120m、都は北へ 4600m、空は 1 万 m 台） */
export const TOOI = 6e4;
const mita = new WeakSet(), itta = new Set();
/** 数の並びに、数でない物か、限りを越えた物が在るか。在れば、その番号（無ければ -1） */
export function kowareta(A, max = TOOI) { for (let i = 0; i < A.length; i++) if (!(A[i] <= max && A[i] >= -max)) return i; return -1; }
/** 不具合の記録へ。同じ事は一度だけ */
export const shiraseru = (na, wake) => shirusu('形が壊れている：' + na + ' ' + wake);
/** 短い文を、そのまま不具合の記録へ（同じ文は一度だけ） */
export function shirusu(s) { if (itta.has(s)) return; itta.add(s); console.error(s); try { localStorage.setItem('choso.aya', [localStorage.getItem('choso.aya'), s].filter(Boolean).join('　').slice(-600)); } catch { } }
const P = THREE.BufferGeometry.prototype, sa = P.setAttribute, si = P.setIndex, C = globalThis.MAMORI9 = { n: 0, ms: 0, ng: 0 };
const naze = () => (new Error().stack ?? '').split('\n').slice(3, 6).map(l => l.trim().replace(/^at /, '').replace(/https?:[^ ]*\//, '')).join('<').slice(0, 150);
/** 潰す：悪い点が少し（5% まで）なら、その点だけを隣の良い点へ寄せる（ほかは見える）。多ければ全部 0 に */
function tsubusu(g, w, zenbu) { C.ng++; const p = g.attributes.position, A = p.isInterleavedBufferAttribute ? p.data.array : p.array, s = p.isInterleavedBufferAttribute ? p.data.stride : p.itemSize, o = p.offset ?? 0, n = A.length / s | 0, warui = i => { for (let k = 0; k < 3; k++) { const v = A[i * s + o + k]; if (!(v <= TOOI && v >= -TOOI)) return 1; } return 0; }; let m = 0, y = -1; if (!zenbu) for (let i = 0; i < n; i++) if (warui(i)) m++; else if (y < 0) y = i; if (zenbu || m > n * .05) A.fill(0); else for (let i = 0; i < n; i++) if (warui(i)) for (let k = 0; k < 3; k++) A[i * s + o + k] = A[y * s + o + k]; else y = i; p.needsUpdate = true; shiraseru(g.name || naze(), w + (zenbu ? '' : `（${m}／${n}）`)); }
/** 番号が、点の数を越えていないか。どちらが先に付いても、そろった時に一度 */
function bangou(g) { const p = g.attributes.position, I = g.index; if (!p?.count || !I?.array?.length || mita.has(I) || g.isInstancedBufferGeometry && p.isInstancedBufferAttribute) return; mita.add(I); const A = I.array, n = p.count; let m = 0; for (let i = 0; i < A.length; i++) if (A[i] > m) m = A[i]; if (m >= n && m !== 65535 && m !== 4294967295) tsubusu(g, `番号 ${m} ／ 点 ${n}`, 1); }
P.setAttribute = function (k, a) { sa.call(this, k, a); if (k === 'position' && a && !mita.has(a)) { mita.add(a); const A = a.isInterleavedBufferAttribute ? a.data.array : a.array, t = performance.now(); if (A?.length) { if (A instanceof Float32Array) { const i = kowareta(A); if (i >= 0) tsubusu(this, `点 ${i / 3 | 0} が ${A[i]}`); } bangou(this); } C.n++; C.ms += performance.now() - t; } return this; };
P.setIndex = function (i) { si.call(this, i); if (i) { const t = performance.now(); bangou(this); C.ms += performance.now() - t; } return this; };
