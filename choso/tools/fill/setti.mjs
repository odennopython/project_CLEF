// setti.py の相棒：点（float32 の x,z …）を受けて、遊びの地面の高さ（細かい地面・段と溝まで入れた raw と、段の分だけの lift）を返す。 node setti.mjs <点.f32> <出す.f32>
import fs from 'fs'; import { L0 } from '../chikei.mjs';
const b = fs.readFileSync(process.argv[2]), P = new Float32Array(b.buffer, b.byteOffset, b.length / 4), n = P.length / 2, o = new Float32Array(n * 2), ix = new Uint32Array(n).map((_, i) => i), key = i => Math.floor((P[i * 2 + 1] + 2560) / 32) * 1000 + Math.floor((P[i * 2] + 2560) / 32), K = new Uint32Array(n).map((_, i) => key(i)); ix.sort((a, b) => K[a] - K[b]);
for (const i of ix) { const x = P[i * 2], z = P[i * 2 + 1]; if (L0.dan) { L0.dan.cx = x; L0.dan.cz = z; } o[i * 2] = L0.raw(x, z); o[i * 2 + 1] = L0.lift(x, z); } fs.writeFileSync(process.argv[3], Buffer.from(o.buffer));
