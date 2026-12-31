// 遠景の合成形（hlod.bin、440m より遠く）へ、作り直した物の粗い姿を書き足す。awase.mjs が、古い姿を抜いた後（kesu_enkei.mjs）に呼ぶ。二度掛けても同じ
//  元：fune_tooi.json（fune_naosu.py が書く。v 世界の座標、c 光を焼いた色、i 三角）。差分は升ごとに 0 から始まるので、その升の終わりへ続きを差し込むだけで、ほかの升は変わらない
import fs from 'fs'; import zlib from 'zlib'; import path from 'path'; import { fileURLToPath } from 'url'; const HERE = path.dirname(fileURLToPath(import.meta.url));
export function kaku(O, na = 'fune_tooi.json') {
  const f = O + '/assets/world/hlod.bin', H = zlib.inflateRawSync(fs.readFileSync(f)), D = JSON.parse(fs.readFileSync(HERE + '/' + na)), N = [...Array(400).keys()].map(t => [0, 1, 2].map(c => H.readUInt32LE(t * 12 + c * 4))), sum = (n, c) => N.slice(0, n).reduce((a, b) => a + b[c], 0), nv = sum(400, 1), ni = sum(400, 2), P = 4800, J = P + nv * 9; if (H.length !== J + ni * 3) throw Error('hlod.bin の形が違う');
  const t = ((D.v[0][2] + 2560) / 256 | 0) * 20 + ((D.v[0][0] + 2560) / 256 | 0), x0 = t % 20 * 256 - 2688, z0 = (t / 20 | 0) * 256 - 2688, un = z => z >>> 1 ^ -(z & 1), zz = d => d << 1 ^ d >> 31, r = q => { if (q < 0 || q > 65535) throw Error('升の外'); return Math.min(65528, Math.floor((q + 4) / 8) * 8); }, v0 = sum(t, 1), i0 = sum(t, 2), [, v, m] = N[t], n = D.v.length, k = D.i.length, V9 = v0 + v, I9 = i0 + m;
  const X = D.v.map(p => [r((p[0] - x0) / 512 * 65535), r((p[1] + 64) / 640 * 65535), r((p[2] - z0) / 512 * 65535)]), C = D.c.map(c => c.map(q => Math.min(252, (q + 2 >> 2) * 4))), out = [];
  const ire = (o, len, s, a) => out.push(H.subarray(o, o + s), Buffer.from(a), H.subarray(o + s, o + len)), yomu = c => { const o = []; let a = 0; for (let i = v0; i < V9; i++) o.push(a = a + un(H[P + c * 2 * nv + i] | H[P + (c * 2 + 1) * nv + i] << 8) & 65535); return o; }, ps = [0, 1, 2].map(yomu);
  if (v >= n && X.every((q, i) => q.every((w, c) => ps[c][v - n + i] === w))) return console.log('遠い姿は、もう書いてある');
  const b = Buffer.alloc(4800); { let pos = 0; for (let q = 0; q < 400; q++) { const e = [N[q][1] + (q === t ? n : 0), N[q][2] + (q === t ? k : 0)]; b.writeUInt32LE(e[0] ? pos : N[q][0], q * 12); b.writeUInt32LE(e[0], q * 12 + 4); b.writeUInt32LE(e[1], q * 12 + 8); pos += e[0] * 12 + e[1] * 4; } } out.push(b);
  for (const c of [0, 1, 2]) { let a = ps[c][v - 1] ?? 0; const z = X.map(q => { const d = (q[c] - a + 32768 & 65535) - 32768; a = q[c]; return zz(d) & 65535; }); ire(P + c * 2 * nv, nv, V9, z.map(q => q & 255)); ire(P + (c * 2 + 1) * nv, nv, V9, z.map(q => q >> 8)); }
  for (const c of [0, 1, 2]) { let a = 0; for (let i = v0; i < V9; i++) a = a + H[P + (6 + c) * nv + i] & 255; ire(P + (6 + c) * nv, nv, V9, C.map(q => { const d = q[c] - a & 255; a = q[c]; return d; })); }
  { let a = 0; for (let i = i0; i < I9; i++) a += un(H[J + i] | H[J + ni + i] << 8 | H[J + 2 * ni + i] << 16); const z = D.i.map(q => { const d = q + v - a; a = q + v; return zz(d) & 0xffffff; }); for (const c of [0, 1, 2]) ire(J + c * ni, ni, I9, z.map(q => q >> 8 * c & 255)); }
  const z = zlib.deflateRawSync(Buffer.concat(out), { level: 9 }); fs.rmSync(f); fs.writeFileSync(f, z); console.log('遠い姿を足した', k / 3, '三角　升', t);
}
if (process.argv[1]?.endsWith('kaku_enkei.mjs')) kaku(process.argv[2]);
