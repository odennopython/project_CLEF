import fs from 'fs'; import { SG, YAKU } from './nana/fuyashi_def.mjs'; const r = JSON.parse(fs.readFileSync('fuyashi.json')); const K = [...new Set(r.add.map(q => q[1]))], B = new Map(); for (const [s, k, x, z, a, ro] of r.add) (B.get(s) ?? B.set(s, []).get(s)).push([K.indexOf(k), Math.round(x * 10), Math.round(z * 10), Math.round(a * 10), ro].join());
fs.writeFileSync('nana/fuyashi.js', `// 敵を増やす（docs/74）。fuyashi_def.mjs と fu_s.cjs から作る。手で直さない
const SG = ${JSON.stringify(SG)}, YK = ${JSON.stringify(YAKU)}, K = ${JSON.stringify(K)};
const O = '${[...B].map(([s, L]) => s + ':' + L.join('/')).join(';')}';
const N = '${r.nao.map(q => q.join()).join(';')}';
/** 拠点の一覧へ足す。並べ替えの前に一度、奇物の拠点ができた後にもう一度呼ぶ（同じ所へ二度は足さない） */
export function fuyasu(W) { const Z = W.fu9 ??= new Set(), D = W.fu8 ??= new Set(), M = new Map(W.sites.filter(s => !s.zou).map(s => [s.id, s])); let n = 0; for (const q of N.split(';')) { if (D.has(q)) continue; const [id, k, x, z, u, w] = q.split(','), d = M.get(id)?.foes?.find(d => !D.has(d) && d.k !== 'resident' && Math.abs(d.x - x) < .02 && Math.abs(d.z - z) < .02); if (d) { D.add(d); D.add(q); d.x = +u; d.z = +w; } } for (const q of O.split(';')) { const i = q.lastIndexOf(':'), id = q.slice(0, i), s = M.get(id); if (!s || Z.has(id)) continue; Z.add(id); s.foes ??= []; for (const e of q.slice(i + 1).split('/')) { const [k, x, z, a, r] = e.split(',').map(Number); s.foes.push({ k: K[k], x: x / 10, z: z / 10, a: a / 10, role: r < 100 ? SG[r] : YK[r - 100], fu: 1 }); n++; } } return n; }
`); console.log(r.add.length, fs.statSync('nana/fuyashi.js').size);
