// 置き場から作り直す時だけ使う。並び（kurashi_def.mjs）だけを直した時は bamen/oku.cjs（docs/81）
// kurashi.json（置き場の計算の結果）を、読み込む形へ。node kurashi_yaku.mjs
import fs from 'fs'; import { KR } from './kurashi_def.mjs'; const D = '/tmp/claude-0/s/678062605581/scratchpad/omoi/'; const L = JSON.parse(fs.readFileSync(D + 'kurashi.json'));
const J = JSON.parse(fs.readFileSync(D + 'ot2/assets/world/index.json')).kit; /* 平たい物だけを、地面に沿って寝かせる */ const HIRA = [...new Set(KR.flatMap(k => k[2].map(q => q[0])))].filter(n => { const e = J[n]?.size; return e && e[1] < .62 && Math.max(e[0], e[2]) > .42; }); const V = KR.map(k => k[2]), O = L.map(([v, x, z, a, y, dy, kt]) => [v, Math.round(x * 10), Math.round(z * 10), Math.round(a * 50), Math.round(y * 50), dy.map(q => String.fromCharCode(97 + Math.max(-37, Math.min(25, Math.round(q / 2.5))))).join(''), kt.map(([u, w]) => String.fromCharCode(97 + Math.max(-13, Math.min(13, u)), 97 + Math.max(-13, Math.min(13, w)))).join('')].join()).join(';');
fs.writeFileSync(D + 'nana/kurashi.js', `// 暮らしの跡（docs/73）：場面30種と、その置き場。kurashi_def.mjs と kr_s.cjs から作る。手で直さない
const V = ${JSON.stringify(V)};
const H = new Set(${JSON.stringify(HIRA)});
const O = '${O.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}';
/** [部品, x, y, z, 向き, 大きさ, 傾き x, 傾き z] の列 */
export const kurashi = () => O.split(';').flatMap(q => { const [v, x, z, a, y, dy, kt] = q.split(','), c = Math.cos(a / 50), s = Math.sin(a / 50); return V[v].map((p, i) => [p[0], x / 10 + p[1] * c + p[2] * s, y / 50 + (dy.charCodeAt(i) - 97) / 20 - .025, z / 10 - p[1] * s + p[2] * c, a / 50 + p[3], p[4] ?? 1, H.has(p[0]) ? (kt.charCodeAt(i * 2) - 97) / 20 : 0, H.has(p[0]) ? (kt.charCodeAt(i * 2 + 1) - 97) / 20 : 0]); });
/** 場面の真ん中：[種, x, z, y] */
export const bamen = () => O.split(';').map(q => { const [v, x, z, , y] = q.split(','); return [+v, x / 10, z / 10, y / 50]; });
/** 撮影と検査のため：[種, x, z, 向き, y] */
export const oki = () => O.split(';').map(q => { const [v, x, z, a, y] = q.split(','); return [+v, x / 10, z / 10, a / 50, y / 50]; });
/** 草木を退ける所（場面の中は人が踏む。真ん中 1.9m は必ず、2.9m までは疎らに）。flora.js・litter.js が読む（docs/81） */
let G9; const masu = () => { if (!G9) { G9 = new Map(); for (const [, x, z] of bamen()) { const k = Math.floor(x / 16) * 4096 + Math.floor(z / 16); (G9.get(k) ?? G9.set(k, []).get(k)).push(x, z); } } return G9; };
export const fumu = (x, z) => { const g = masu(), i = Math.floor(x / 16), j = Math.floor(z / 16); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const L = g.get((i + a) * 4096 + j + b); if (L) for (let k = 0; k < L.length; k += 2) { const d = Math.hypot(L[k] - x, L[k + 1] - z); if (d < 1.9 || d < 2.9 && Math.abs(Math.sin(x * 91.7 + z * 47.3)) > (d - 1.9)) return true; } } return false; };
/** 近い順に n か所を [x, z] で a へ（要らない分は遠く）。1秒に数度呼ぶ */
export const chikai = (x, z, a) => { const g = masu(), i = Math.floor(x / 16), j = Math.floor(z / 16), Q = []; for (let u = -2; u < 3; u++) for (let v = -2; v < 3; v++) { const L = g.get((i + u) * 4096 + j + v); if (L) for (let k = 0; k < L.length; k += 2) Q.push([Math.hypot(L[k] - x, L[k + 1] - z), L[k], L[k + 1]]); } Q.sort((p, q) => p[0] - q[0]); a.forEach((o, n) => o.set(Q[n]?.[1] ?? 1e6, Q[n]?.[2] ?? 1e6)); return a; };
/** 火の要る物：[x, y, z, 炎の半分の幅, 煙の濃さ, 種]（HB の四つ目は、手前の口へ寄せる幅）。焚き火・鍋の下・火籠・松明（kibutsu.js が炎を立てる） */
const HB = { campfire: [.14, .50, 1.2], hearth_pot: [.06, .19, .6], firepan: [1.62, .42, .8], torch: [2.12, .12, .25], nabe_ro: [.18, .19, .5, .40] };
export const hiba = () => kurashi().filter(q => HB[q[0]]).map(([n, x, y, z, a, s], i) => { const f = (HB[n][3] ?? 0) * s; return [x + Math.sin(a) * f, y + HB[n][0] * s, z + Math.cos(a) * f, HB[n][1] * s, HB[n][2], i]; });
`); console.log(fs.statSync(D + 'nana/kurashi.js').size);
