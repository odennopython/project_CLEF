// 遠い形を、番号だけで作る（docs/88 §51）：近い点を、一辺 c の升ごとに一つへ寄せ、潰れた三角と重なった三角を除く。点の置き場は元の形と同じ物を使うので、増えるのは番号だけ
import { THREE } from './engine.js';
export function matomeru(g, c) { /* 点は 65536 個まで */
  const A = g.attributes.position, n = A.count, I = g.index.array, M = new Map(), rep = n < 65536 ? new Uint16Array(n) : new Uint32Array(n), O = [], T = new Set();
  for (let i = 0; i < n; i++) { const k = ((Math.round(A.getX(i) / c) + 4096) * 8192 + Math.round(A.getY(i) / c) + 4096) * 8192 + Math.round(A.getZ(i) / c) + 4096; let v = M.get(k); if (v === undefined) M.set(k, v = i); rep[i] = v; }
  for (let i = 0; i < I.length; i += 3) { const a = rep[I[i]], b = rep[I[i + 1]], d = rep[I[i + 2]]; if (a === b || b === d || a === d) continue; const x = Math.min(a, b, d), z = Math.max(a, b, d), k = (x * 65536 + (a + b + d - x - z)) * 65536 + z; if (T.has(k)) continue; T.add(k); O.push(a, b, d); }
  const f = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(new THREE.BufferAttribute(new rep.constructor(O), 1)); f.boundingSphere = g.boundingSphere; return f;
}
