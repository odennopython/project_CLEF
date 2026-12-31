// 奇物の並び（kib_oku.js）と、番号で引く表の食い違いを見る（docs/88 §45）。node dougu/kib_ok.mjs　0.1 秒。kib_oku.js か kib_taka.js を触ったら必ず
import fs from 'fs'; import { OKU2, MID, NAI } from '../js/kib_oku.js'; import { TAKA } from '../js/kib_taka.js';
const J = JSON.parse(fs.readFileSync(new URL('../shisan/assets/kib.json', import.meta.url))), L = [...OKU2, ...MID], E = []; if (TAKA.length !== L.length) E.push(`高さの表 ${TAKA.length} 行、奇物 ${L.length} 個`);
L.forEach((q, i) => { const n = 2 + (q[0] === 'fune' ? 1 : q[0] === 'ukishima' ? 3 : J[q[0]]?.sw?.length ?? 0); if (TAKA[i]?.length !== n) E.push(`${i} ${q[0]}：高さが ${TAKA[i]?.length} 個、要るのは ${n}`); }); OKU2.forEach((q, i) => { if (q[0] === 'tobira' && (OKU2[q[7]]?.[0] !== 'tobira' || OKU2[q[7]][7] !== i)) E.push(`${i} 扉の相手 ${q[7]} が扉でない`); });
for (const i of NAI) if (!OKU2[i]) E.push('出さない番号 ' + i + ' が無い'); for (const e of E) console.log('誤り', e); console.log(E.length ? '不合格' : `合格 ${L.length} 個`); process.exit(E.length ? 1 : 0);
