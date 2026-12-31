import { tokeru } from '../tokeru.js';
// 詰めた形（katachi/kami/tsume.py）をほどく。戻る並びは、武器（28B/点）・防具（36B/点）の元の形と同じ
export async function hodoku(r) {
  const b0 = await r.arrayBuffer(), h = new Uint8Array(b0, 0, 2); if (h[0] !== 0x1f || h[1] !== 0x8b) return b0;
  const b = (await tokeru(b0, 'gzip')).buffer, q = new Uint8Array(b), [sp, su] = new Float32Array(b, 0, 2), [v, n, yo] = new Uint32Array(b, 8, 3), k = yo ? 16 : 8;
  const out = new ArrayBuffer(v * (20 + k) + n * 2), P = new Float32Array(out, 0, v * 3), U = new Float32Array(out, v * 12, v * 2), C = new Uint8Array(out, v * 20, v * k), I = new Uint16Array(out, v * (20 + k), n); let o = 20; const m = v * 5;
  for (let c = 0; c < 5; c++) { let s = 0; for (let i = 0; i < v; i++) { const j = o + c * v + i, z = q[j] | q[j + m] << 8; s = (s + ((z >> 1) ^ -(z & 1))) << 16 >> 16; if (c < 3) P[i * 3 + c] = s * sp; else U[i * 2 + c - 3] = s * su; } }
  o += m * 2; for (let c = 0; c < k; c++) { const g = (c >> 2) * v * 4 + (c & 3); let s = 0; for (let i = 0; i < v; i++) { s = (s + q[o + c * v + i]) & 255; C[g + i * 4] = s; } }
  o += v * k; let s = 0; for (let i = 0; i < n; i++) { const z = q[o + i] | q[o + n + i] << 8; s = (s + ((z >> 1) ^ -(z & 1))) & 65535; I[i] = s; } b.transfer?.(0); b0.transfer?.(0); /* ほどいた物も、縮めた物も、もう要らない */ return out;
}
