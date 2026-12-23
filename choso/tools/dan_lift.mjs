// 段と溝（docs/34 ⑦、game/js/dan.js）の高さを、画面なしの道具から読む口。式は dan.js の物をそのまま使い、ここには書かない（二重の式にしない）
//   JS から：const L = await danLift(ゲームの写し, { base }); L.at(x,z) が足す高さ。dan.js が無い写しなら null。base(x,z) は足す前の高さ
//   Python から：node tools/dan_lift.mjs <ゲームの写し> <出す.f32>   2m の目 2561×2561 の足す高さ（float32、行＝z、-2560 から）。dan.js が無ければ全部 0
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { pathToFileURL } from 'node:url';
const M = 2561, HALF = 2560;
export async function danLift(game, { base, H, idx } = {}) {
  const f = path.resolve(game, 'js/dan.js'); if (!fs.existsSync(f)) return null; const { danMap, dsp, Lift } = await import(pathToFileURL(f).href), wd = path.resolve(game, 'assets/world') + '/', inf = n => new Uint8Array(zlib.inflateRawSync(fs.readFileSync(wd + n)));
  idx ??= JSON.parse(fs.readFileSync(wd + 'index.json', 'utf8')); if (!H) H = heights(inf('height.bin')); const n2 = M * M, K = idx.yr / 65535, ib = inf('inst.bin'), F = { n: 0, I: new Uint16Array(25600) };
  if (fs.existsSync(wd + 'fine.bin')) { const fb = inf('fine.bin'); F.n = new Uint32Array(fb.slice(0, 4).buffer)[0]; for (let k = 0; k < F.n; k++) F.I[fb[5 + k * 2] * 160 + fb[4 + k * 2]] = k + 1; }
  base ??= (x, z) => { x = Math.min(2559.999, Math.max(0, (x + HALF) * .5)); z = Math.min(2559.999, Math.max(0, (z + HALF) * .5)); const i = x | 0, j = z | 0, a = x - i, b = z - j, k = j * M + i; return idx.yb + K * (a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + M] - H[k]) * b : H[k + M + 1] + (H[k + M] - H[k + M + 1]) * (1 - a) + (H[k + 1] - H[k + M + 1]) * (1 - b)); };
  const D = danMap({ H, path: inf('ground.bin').subarray(0, n2), F, inst: ib.buffer.slice(ib.byteOffset, ib.byteOffset + ib.byteLength), idx }), L = new Lift(D.d, base), at = L.at.bind(L);
  L.at = (x, z) => { if (Math.abs(x - L.cx) > 40 || Math.abs(z - L.cz) > 40) { L.cx = x; L.cz = z; } return at(x, z); };   // 本編で足もとが読むのと同じ、0.5m の目で結んだ値にそろえる
  return Object.assign(L, { base, sharp: (x, z) => dsp(D.d, x, z, base(x, z)) });
}
export function heights(hb) { const n2 = M * M, H = new Uint16Array(n2); for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++, k++) { const z = hb[k] | hb[k + n2] << 8, d = (z >>> 1) ^ -(z & 1); H[k] = d + (i ? H[k - 1] : 0) + (j ? H[k - M] : 0) - (i && j ? H[k - M - 1] : 0); } return H; }
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [game, out] = process.argv.slice(2); if (!out) { console.log('node tools/dan_lift.mjs <ゲームの写し> <出す.f32>'); process.exit(1); }
  const L = await danLift(game), o = new Float32Array(M * M); let n = 0, mx = 0; if (L) for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++, k++) { const d = o[k] = L.sharp(i * 2 - HALF, j * 2 - HALF); if (d) { n++; mx = Math.max(mx, Math.abs(d)); } }
  fs.writeFileSync(out, o); console.log(L ? `足した目 ${(n / o.length * 100).toFixed(1)}%　最大 ${mx.toFixed(2)}m` : 'dan.js が無い写し：全部 0', out);
}
