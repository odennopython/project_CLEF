// ほとんど同じ値が続く表（道・土地の区分・細かい地面の種類）を、16 個ずつの塊にして持つ。同じ塊は一つだけ置き、升ごとに「どの塊か」の番号だけを持つ。
//  中身は元と一つも違わない。地上に居る間も小さいまま（docs/88 §27）。読む時は a[i] でなく a.at(i)
export class Mabara {
  constructor(a) { this.set(a); }
  set(a) { for (const _ of this.kizamu(a)); return this; }
  /** 途中で止められる set。終わるまでは、前の中身のまま */
  *kizamu(a) {
    const n = a.length, m = (n + 15) >> 4; let u = a; if (a.byteOffset & 3 || n & 15) { u = new Uint8Array(m * 16); u.set(a); } const W = new Uint32Array(u.buffer, u.byteOffset, m * 4), T = new Uint32Array(m), H = new Int32Array(1 << 18).fill(-1); let D = new Uint32Array(4096), k = 0, M = H.length - 1, h9 = H;
    for (let i = 0; i < m; i++) { if ((i & 4095) === 4095) yield; const o = i * 4, p = W[o], q = W[o + 1], r = W[o + 2], s = W[o + 3]; let h = Math.imul(p ^ Math.imul(q, 0x9e3779b1) ^ Math.imul(r, 0x85ebca6b) ^ Math.imul(s, 0xc2b2ae35), 0x27d4eb2f); h = (h ^ h >>> 15) & M;
      for (;;) { const e = h9[h]; if (e < 0) { if (k * 4 === D.length) { const N = new Uint32Array(D.length * 2); N.set(D); D = N; } D[k * 4] = p; D[k * 4 + 1] = q; D[k * 4 + 2] = r; D[k * 4 + 3] = s; T[i] = h9[h] = k++; break; } const d = e * 4; if (D[d] === p && D[d + 1] === q && D[d + 2] === r && D[d + 3] === s) { T[i] = e; break; } h = (h + 1) & M; }
      if (k * 2 > h9.length) { const N = new Int32Array(h9.length * 2).fill(-1), M2 = N.length - 1; for (let e = 0; e < k; e++) { const d = e * 4; let g = Math.imul(D[d] ^ Math.imul(D[d + 1], 0x9e3779b1) ^ Math.imul(D[d + 2], 0x85ebca6b) ^ Math.imul(D[d + 3], 0xc2b2ae35), 0x27d4eb2f); g = (g ^ g >>> 15) & M2; while (N[g] >= 0) g = (g + 1) & M2; N[g] = e; } h9 = N; M = M2; } }
    yield; let T2 = T; if (k <= 65536) { T2 = new Uint16Array(m); for (let i = 0; i < m; i += 65536) { T2.set(T.subarray(i, Math.min(m, i + 65536)), i); yield; } } this.D = new Uint8Array(D.slice(0, k * 4).buffer); this.T = T2; this.length = n;
  }
  /** 外なら undefined（元の配列と同じ） */
  at(i) { return i >= 0 && i < this.length ? this.D[(this.T[i >> 4] << 4) | (i & 15)] : undefined; }
  get byteLength() { return this.D.byteLength + this.T.byteLength; }
}
