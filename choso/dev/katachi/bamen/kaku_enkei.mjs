// 遠景の合成形（hlod.bin、440m より遠く）へ、作り直した物の粗い姿を書き足す。awase.mjs が、古い姿を抜いた後（kesu_enkei.mjs）に呼ぶ。二度掛けても同じ
//  差分は升ごとに 0 から始まるので、その升の終わりへ続きを差し込むだけで、ほかの升は変わらない。書き足す物は二通り：
//  ① 一つだけの物：fune_tooi.json（fune_naosu.py が書く。v 世界の座標、c 光を焼いた色、i 三角）　② 何か所も在る物：下の KATA に、箱で組んだ粗い形を書く。inst.bin の置き場ごとに置く
import fs from 'fs'; import zlib from 'zlib'; import path from 'path'; import { fileURLToPath } from 'url'; const HERE = path.dirname(fileURLToPath(import.meta.url));
const un = z => z >>> 1 ^ -(z & 1), zz = d => d << 1 ^ d >> 31;
// 色：tools/bake_gi.py の太陽と空の値。al 材の色
const SUN = [.656, .375, -.656].map(v => v / Math.hypot(.656, .375, .656)), ES = [4.7, 2.81, 1.5], LK = [.5, .58, .68], hikari = (n, al, z) => { const s = Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]), yuki = z < -1300 && n[1] > .6; return [0, 1, 2].map(c => Math.sqrt(Math.min(3, (yuki ? [.52, .56, .61] : al)[c] / Math.PI * (Math.PI * LK[c] * (.62 + .3 * n[1]) + ES[c] * s)) / 3) * 255); };
/** 関の門（ori_bashira。元は、人を入れた檻を吊る柱だった）：二本の柱、横木と貫、額、棚の荷。箱 [中心, 半分の大きさ, 色] */
const KI = [.27, .25, .22], KU = [.10, .085, .07], NI = [.30, .22, .15], KATA = { ori_bashira: [[[-3.3, 3.5, 0], [.23, 4.4, .23], KI], [[3.3, 3.5, 0], [.23, 4.4, .23], KI], [[0, 7.18, 0], [4.45, .19, .2], KI], [[0, 5.98, 0], [3.98, .18, .11], KU], [[0, 5.21, 0], [3.3, .11, .08], KU], [[0, 6.1, .19], [1, .82, .06], NI], [[-2.1, 2.88, 0], [1.2, .09, .52], KU], [[-1.45, 3.9, 0], [.47, .97, .5], NI]] };
export function kaku(O) {
  const W = O + '/assets/world/', f = W + 'hlod.bin'; let H = zlib.inflateRawSync(fs.readFileSync(f)), kazu = 0;
  const sashi = (D, t) => { const N = [...Array(400).keys()].map(q => [0, 1, 2].map(c => H.readUInt32LE(q * 12 + c * 4))), sum = (n, c) => N.slice(0, n).reduce((a, b) => a + b[c], 0), nv = sum(400, 1), ni = sum(400, 2), P = 4800, J = P + nv * 9; if (H.length !== J + ni * 3) throw Error('hlod.bin の形が違う');
    const x0 = t % 20 * 256 - 2688, z0 = (t / 20 | 0) * 256 - 2688, r = q => { if (q < 0 || q > 65535) throw Error('升の外'); return Math.min(65528, Math.floor((q + 4) / 8) * 8); }, v0 = sum(t, 1), i0 = sum(t, 2), [, v, m] = N[t], n = D.v.length, k = D.i.length, V9 = v0 + v, I9 = i0 + m;
    const X = D.v.map(p => [r((p[0] - x0) / 512 * 65535), r((p[1] + 64) / 640 * 65535), r((p[2] - z0) / 512 * 65535)]), C = D.c.map(c => c.map(q => Math.min(252, (Math.round(q) + 2 >> 2) * 4))), out = [];
    const ire = (o, len, s, a) => out.push(H.subarray(o, o + s), Buffer.from(a), H.subarray(o + s, o + len)), yomu = c => { const o = new Uint16Array(v); let a = 0; for (let i = 0; i < v; i++) { const g = v0 + i; o[i] = a = a + un(H[P + c * 2 * nv + g] | H[P + (c * 2 + 1) * nv + g] << 8) & 65535; } return o; }, ps = [0, 1, 2].map(yomu);
    for (let i = 0; i + n <= v; i++) if (ps[0][i] === X[0][0] && ps[1][i] === X[0][1] && ps[2][i] === X[0][2] && X.every((q, j) => q.every((w, c) => ps[c][i + j] === w))) return; /* もう書いてある */
    const b = Buffer.alloc(4800); { let pos = 0; for (let q = 0; q < 400; q++) { const e = [N[q][1] + (q === t ? n : 0), N[q][2] + (q === t ? k : 0)]; b.writeUInt32LE(e[0] ? pos : N[q][0], q * 12); b.writeUInt32LE(e[0], q * 12 + 4); b.writeUInt32LE(e[1], q * 12 + 8); pos += e[0] * 12 + e[1] * 4; } } out.push(b);
    for (const c of [0, 1, 2]) { let a = ps[c][v - 1] ?? 0; const z = X.map(q => { const d = (q[c] - a + 32768 & 65535) - 32768; a = q[c]; return zz(d) & 65535; }); ire(P + c * 2 * nv, nv, V9, z.map(q => q & 255)); ire(P + (c * 2 + 1) * nv, nv, V9, z.map(q => q >> 8)); }
    for (const c of [0, 1, 2]) { let a = 0; for (let i = v0; i < V9; i++) a = a + H[P + (6 + c) * nv + i] & 255; ire(P + (6 + c) * nv, nv, V9, C.map(q => { const d = q[c] - a & 255; a = q[c]; return d; })); }
    { let a = 0; for (let i = i0; i < I9; i++) a += un(H[J + i] | H[J + ni + i] << 8 | H[J + 2 * ni + i] << 16); const z = D.i.map(q => { const d = q + v - a; a = q + v; return zz(d) & 0xffffff; }); for (const c of [0, 1, 2]) ire(J + c * ni, ni, I9, z.map(q => q >> 8 * c & 255)); }
    H = Buffer.concat(out); kazu += k / 3; };
  { const D = JSON.parse(fs.readFileSync(HERE + '/fune_tooi.json')); sashi(D, ((D.v[0][2] + 2560) / 256 | 0) * 20 + ((D.v[0][0] + 2560) / 256 | 0)); }
  const I = JSON.parse(fs.readFileSync(W + 'index.json')), A = zlib.inflateRawSync(fs.readFileSync(W + 'inst.bin')); let ko = 0;
  for (let t = 0; t < 400; t++) for (let i = A.readUInt32LE(t * 4); i < A.readUInt32LE(t * 4 + 4); i++) { const o = 1604 + i * 20, B = KATA[I.kinds[A.readUInt16LE(o + 16)]]; if (!B) continue; const { p, q, s } = oku(A, o, t, I), D = { v: [], c: [], i: [] }, mawasu = w => mawari(q, w);
    for (const [c, h, al] of B) for (const e of [0, 1, 2]) for (const g of [1, -1]) { if (e === 1 && g < 0 && h[0] < 1) continue; /* 柱の底 */ const a = (e + 1) % 3, d = (e + 2) % 3, n = [0, 0, 0]; n[e] = g; const N = mawasu(n), L = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => { const w = [...c]; w[e] += g * h[e]; w[a] += x * h[a]; w[d] += y * h[d]; return mawasu(w.map(v => v * s)).map((v, j) => v + p[j]); }); if (g < 0) L.reverse(); const f = D.v.length, C = hikari(N, al, p[2]); for (const w of L) D.v.push(w), D.c.push(C); D.i.push(f, f + 1, f + 2, f, f + 2, f + 3); }
    sashi(D, t); ko++; }
  if (kazu) { const z = zlib.deflateRawSync(H, { level: 9 }); fs.rmSync(f); fs.writeFileSync(f, z); } console.log('遠い姿を足した', kazu, '三角　船 1・門', ko);
}
/** inst.bin の一つ：世界の座標・四元数・大きさ */
export function oku(A, o, t, I) { const u = j => A.readUInt16LE(o + j), q = [8, 10, 12, 14].map(j => A.readInt16LE(o + j)), l = Math.hypot(...q); return { p: [t % 20 * 256 - 2560 + u(0) / 65535 * 256, u(4) / 65535 * I.yr + I.yb, (t / 20 | 0) * 256 - 2560 + u(2) / 65535 * 256], q: q.map(v => v / l), s: u(6) / 8192 }; }
export function mawari([x, y, z, w], v) { const c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], t = c([x, y, z], v).map(k => k * 2), e = c([x, y, z], t); return v.map((k, i) => k + w * t[i] + e[i]); }
if (process.argv[1]?.endsWith('kaku_enkei.mjs')) kaku(process.argv[2]);
