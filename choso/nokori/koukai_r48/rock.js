// 岩の当たり：見た目だけの大きな岩（崖に貼った走査の岩）を、上から 0.5m の目で見て、地面から 25cm 以上出た所を箱にまとめる。
// 箱の上は歩ける面、横は当たり。登る手（climb.js）も歩く足も、見えている棚に掛かる。計算は geo-worker.js の中、近くの 32m 四方ごと
export const STEP = .5, OUT = .25;
// parts：[{P 頂点, I 添字, m 行列16（この四方の角から見た位置）}]、n×n の目、h(i,j)＝目の中心の地面の高さ。戻り値：[x, z, 半幅, 半奥, 下, 上]…
export function boxes(parts, n, h) {
  const col = Array.from({ length: n * n }, () => null), S = STEP;
  for (const { P, I, m } of parts) {
    const c = P.length / 3, X = new Float32Array(c), Y = new Float32Array(c), Z = new Float32Array(c); for (let i = 0; i < c; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; X[i] = m[0] * x + m[4] * y + m[8] * z + m[12]; Y[i] = m[1] * x + m[5] * y + m[9] * z + m[13]; Z[i] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
    const hit = new Map(); // 目ごとの、面と交わる高さ（上向きの面＝＋、下向き＝−）
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], d = I[t + 2], D = (Z[b] - Z[a]) * (X[d] - X[a]) - (X[b] - X[a]) * (Z[d] - Z[a]); if (Math.abs(D) < 1e-7) continue; // D>0：上向き
      const x0 = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[d]) / S - .5)), x1 = Math.min(n - 1, Math.floor(Math.max(X[a], X[b], X[d]) / S - .5)), z0 = Math.max(0, Math.ceil(Math.min(Z[a], Z[b], Z[d]) / S - .5)), z1 = Math.min(n - 1, Math.floor(Math.max(Z[a], Z[b], Z[d]) / S - .5));
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const x = (i + .5) * S, z = (j + .5) * S, u = ((z - Z[a]) * (X[d] - X[a]) - (x - X[a]) * (Z[d] - Z[a])) / D, v = ((Z[b] - Z[a]) * (x - X[a]) - (X[b] - X[a]) * (z - Z[a])) / D; if (u < 0 || v < 0 || u + v > 1) continue; const y = Y[a] + (Y[b] - Y[a]) * u + (Y[d] - Y[a]) * v, k = j * n + i; let L = hit.get(k); if (!L) hit.set(k, L = []); L.push([y, D > 0 ? 1 : -1]); }
    }
    for (const [k, L] of hit) { const g = h(k % n, k / n | 0); L.sort((a, b) => b[0] - a[0]); for (let i = 0; i < L.length; i++) { if (L[i][1] < 0) continue; const top = L[i][0]; let bot = g - 1; for (let j = i + 1; j < L.length; j++) if (L[j][1] < 0) { bot = Math.max(bot, L[j][0]); i = j; break; } else i = j; if (top - g < OUT || top - bot < .12) continue; (col[k] ??= []).push([bot, top]); } }
  }
  // 重なる岩を一つに。薄い隙間（40cm 未満）は埋める
  for (let k = 0; k < col.length; k++) { const L = col[k]; if (!L || L.length < 2) continue; L.sort((a, b) => a[0] - b[0]); const O = [L[0]]; for (const q of L.slice(1)) { const p = O[O.length - 1]; if (q[0] < p[1] + .4) p[1] = Math.max(p[1], q[1]); else O.push(q); } col[k] = O; }
  // 隣り合う、上の高さが近い目をまとめる
  const out = [], near = (a, b) => Math.abs(a[1] - b[1]) < .20 && Math.abs(a[0] - b[0]) < .9;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const L = col[j * n + i]; if (!L) continue; while (L.length) { const q = L.pop(), take = (x, z) => { const M = col[z * n + x]; if (!M) return -1; return M.findIndex(e => near(e, q)); }; let w = 1, d = 1; while (i + w < n && w < 8) { const e = take(i + w, j); if (e < 0) break; w++; }
      grow: while (j + d < n && d < 8) { for (let x = 0; x < w; x++) if (take(i + x, j + d) < 0) break grow; d++; } let lo = q[0], hi = q[1], c = 1; for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) { if (!x && !z) continue; const M = col[(j + z) * n + i + x], e = M.splice(take(i + x, j + z), 1)[0]; lo = Math.min(lo, e[0]); hi += e[1]; c++; } out.push((i + w / 2) * S, (j + d / 2) * S, w * S / 2, d * S / 2, lo, hi / c); } }
  return new Float32Array(out);
}
