// 都の下の陸の平面図（1m の升）を起こす：歩ける地面・ふさがり・頭の上に在る床の高さ。使い方：node shita_zu.mjs 出力.bin → [W,D,X0,Z0] と、升ごとに int16 二つ（地面 cm。無し・ふさがりは -32768 / -32767、頭上の一番低い床か壁の底 dm。空なら 32767）
import { tsukuru } from './machi.mjs'; import { ue } from '../../js/tenkuu/riku.js'; import { writeFileSync } from 'node:fs';
const [X0, X1, Z0, Z1] = [-760, 700, -420, 420], k = tsukuru(0), W = X1 - X0, D = Z1 - Z0, n = W * D, { floor, abs, hypot: H, cos: C, sin: S, max, min } = Math, G = new Int16Array(n).fill(-32768), T = new Int16Array(n).fill(32767);
for (let o = 0; o < n; o++) { const y = ue(X0 + o % W + .5, Z0 + floor(o / W) + .5); if (y !== null && y > -110 && y < -40) G[o] = Math.round(y * 100); }
const each = (p, w, l, f) => { const c = C(p.a ?? 0), s = S(p.a ?? 0), R = H(w, l); for (let j = max(0, floor(p.z - R - Z0)); j < min(D, p.z + R - Z0); j++) for (let i = max(0, floor(p.x - R - X0)); i < min(W, p.x + R - X0); i++) { const X = X0 + i + .5 - p.x, Z = Z0 + j + .5 - p.z; if (abs(X * c - Z * s) <= w && abs(X * s + Z * c) <= l) f(j * W + i); } };
const fu = new Uint8Array(n); for (const c of k.col) each(c, c.w ?? c.r, c.l ?? c.r, o => { if (G[o] < -32000) return; const y = G[o] / 100; if (c.b < y + 1.6 && c.t > y + .7) fu[o] = 1; else if (c.b > y) T[o] = min(T[o], c.b * 10); });
for (const p of k.plat) each(p, p.w, p.l, o => { if (G[o] > -32000 && min(p.y0, p.y1) > G[o] / 100 + 2) T[o] = min(T[o], min(p.y0, p.y1) * 10); });
let a = 0, b = 0, c = 0; for (let o = 0; o < n; o++) if (G[o] > -32000) { if (fu[o]) { G[o] = -32767; a++; } else if (T[o] < 32767) b++; else c++; } console.log('ふさがり', a, '頭上に床', b, '空の下', c);
writeFileSync(process.argv[2], Buffer.concat([Buffer.from(new Int32Array([W, D, X0, Z0]).buffer), Buffer.from(G.buffer), Buffer.from(T.buffer)]));
