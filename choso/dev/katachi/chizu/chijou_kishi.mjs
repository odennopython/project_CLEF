// 地上の北の岸の高さだけを取り出す：node chijou_kishi.mjs <出す所>　（PS＝project_soul の写し）
import fs from 'node:fs'; import zlib from 'node:zlib'; const D = (process.env.PS ?? '/home/user/odennopython/project_soul') + '/assets/world/', hb = zlib.inflateRawSync(fs.readFileSync(D + 'height.bin')), N = 2561, R = 400, H = new Uint16Array(N * R), I = JSON.parse(fs.readFileSync(D + 'index.json'));
for (let j = 0, k = 0; j < R; j++) for (let i = 0; i < N; i++, k++) { const z = hb[k] | hb[k + N * N] << 8, d = (z >>> 1) ^ -(z & 1); H[k] = d + (i ? H[k - 1] : 0) + (j ? H[k - N] : 0) - (i && j ? H[k - N - 1] : 0); }
fs.writeFileSync(process.argv[2] + '/chijou.f32', Buffer.from(Float32Array.from(H, v => I.yb + v * I.yr / 65535).buffer));
