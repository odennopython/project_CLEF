// 首吊りに見える置き方をなくす（docs/83 の洗い）：物干しの竿の下と柳の枝の下に立つ葦人形だけを、人の形でない葦の束に替える。置き場・高さ・大きさはそのまま。二度目の組み立てでは何もしない
import fs from 'fs'; import zlib from 'zlib';
export function kaeru(O) {
  const W = O + '/assets/world/', B = zlib.inflateRawSync(fs.readFileSync(W + 'inst.bin')), I = JSON.parse(fs.readFileSync(W + 'index.json')), na = I.kinds.map(k => k.kind ?? k.name ?? k), id = n => na.indexOf(n), NIN = id('reed_doll'), TABA = id('reed_sheaves'), HONE = id('bones'), KAI = id('shell_heap'), UE = new Map([[id('monohoshi'), 2.6], [id('willow'), 7], [id('willow_b'), 7]]); if (NIN < 0 || TABA < 0 || HONE < 0 || KAI < 0) throw Error('葦人形か葦の束が一覧に無い');
  const ue = [], hito = []; for (let T = 0, i = 0; T < 400; T++) for (const e = B.readUInt32LE((T + 1) * 4); i < e; i++) { const a = 1604 + i * 20, k = B.readUInt16LE(a + 16), r = UE.get(k); if (r || k === NIN || k === HONE) { const x = (T % 20) * 256 + B.readUInt16LE(a) / 65535 * 256, z = (T / 20 | 0) * 256 + B.readUInt16LE(a + 2) / 65535 * 256; r ? ue.push([x, z, r, k]) : hito.push([x, z, a, k]); } }
  let n = 0; /* 骨は柳の下だけ、貝の山に */ for (const [x, z, a, k] of hito) if (ue.some(u => (k === NIN || u[2] === 7) && Math.hypot(u[0] - x, u[1] - z) < u[2])) { B.writeUInt16LE(k === NIN ? TABA : KAI, a + 16); n++; }
  // 遊びが読むのは inst2.bin（同じ表を列ごとに、前との差で詰めた物）。種類の列は 1604 + N×16 から
  const N = B.readUInt32LE(1600), Q = zlib.inflateRawSync(fs.readFileSync(W + 'inst2.bin')), o = 1604 + N * 16; let p = 0, m = 0, ima = 0; const put = (f, b) => { fs.rmSync(W + f); fs.writeFileSync(W + f, zlib.deflateRawSync(b, { level: 9 })); };
  for (let i = 0; i < N; i++) { const y = Q[o + i] | Q[o + N + i] << 8; ima = ima + (y >>> 1 ^ -(y & 1)) & 65535; const k = B.readUInt16LE(1604 + i * 20 + 16); if (ima !== k) { if (!(ima === NIN && k === TABA || ima === HONE && k === KAI)) throw Error('inst2.bin の種類の列が違う ' + i); m++; } const d = k - p << 16 >> 16, z = (d << 1 ^ d >> 15) & 65535; Q[o + i] = z & 255; Q[o + N + i] = z >> 8; p = k; }
  if (n) put('inst.bin', B); if (m) put('inst2.bin', Q); console.log('竿や枝の下の葦人形と骨を替えた', n);
}
