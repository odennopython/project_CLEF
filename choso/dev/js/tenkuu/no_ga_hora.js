// 洞の屋根の床（当たり）。描く道具を使わないので、node からも読める
import { HORA, ue } from './chikei.js';
const { sin, cos, max } = Math;
/** 洞の屋根の上を歩けるように：[x,z,幅,長さ,向き,y0,y1] */
export function horaYuka(p) { for (const [x, z, a, y0, L] of HORA) { const ux = sin(a), uz = cos(a), hh = t => { const f = v => ue(x + ux * t - uz * v, z + uz * t + ux * v) ?? y0; return max(y0 + 8.2, (f(-9) + f(9)) / 2 - .9); }; for (let t = 1; t < L + 3; t += 3) p.push([x + ux * (t + 1.5), z + uz * (t + 1.5), 17, 3.05, a, +hh(t).toFixed(2), +hh(t + 3).toFixed(2)]); } }
