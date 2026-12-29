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
/** 火の要る物：[x, y, z, 炎の半分の幅, 煙の濃さ, 種]。焚き火・鍋の下・火籠・松明（kibutsu.js が炎を立てる） */
const HB = { campfire: [.14, .50, 1.2], hearth_pot: [.06, .19, .6], firepan: [1.50, .32, .7], torch: [2.12, .12, .25] };
export const hiba = () => kurashi().filter(q => HB[q[0]]).map(([n, x, y, z, , s], i) => [x, y + HB[n][0] * s, z, HB[n][1] * s, HB[n][2], i]);
`); console.log(fs.statSync(D + 'nana/kurashi.js').size);
