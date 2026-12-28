// 動きの束を読み、好きな時刻の姿勢を取り出す。姿勢は { q: 21骨の局所の向き(84), h: 腰の位置(3), c: [左,右] の接地 }
export const N = 21, HIPS = 0; let B = null; const MI = [];
export const newPose = () => ({ q: new Float64Array(N * 4), h: new Float64Array(3), c: [0, 0] });
export async function loadBank(n = 'player') {
  if (B) return B; const [j, b] = await Promise.all([fetch(`assets/anim/${n}.json`).then(r => r.json()), fetch(`assets/anim/${n}.bin`).then(r => r.arrayBuffer())]);
  for (let i = 0; i < N; i++) { const s = j.bones[i], e = s.slice(-1), base = s.slice(0, -1); MI[i] = (e === 'L' || e === 'R') && j.bones.includes(base + (e === 'L' ? 'R' : 'L')) ? j.bones.indexOf(base + (e === 'L' ? 'R' : 'L')) : i; }
  for (const k in j.clips) { const c = j.clips[k]; c.name = k; c.d = new Int16Array(b, c.o, c.n * 87); c.len = c.loop ? c.T : (c.n - 1) / c.fps; if (c.root) { c.dist = [0]; for (let i = 1; i < c.n; i++) c.dist[i] = c.dist[i - 1] + Math.hypot(c.root[i][0] - c.root[i - 1][0], c.root[i][1] - c.root[i - 1][1]); } } B = j; return B;
}
export const clipOf = n => B?.clips[n];
// x：周期の動作は 0〜1 の相、一度きりの動作は秒。mir：左右を入れ替える
export function sample(c, x, out, mir = false) {
  let f = c.loop ? ((x % 1) + 1) % 1 * c.n : Math.min(c.n - 1, Math.max(0, x * c.fps)), i = Math.floor(f); const u = f - i, k = c.loop ? (i + 1) % c.n : Math.min(c.n - 1, i + 1); if (i >= c.n) i = 0; const d = c.d, a = i * 87, b = k * 87, q = out.q;
  for (let n = 0; n < N; n++) { const o = (mir ? MI[n] : n) * 4, p = a + n * 4, r = b + n * 4; const s = d[p] * d[r] + d[p + 1] * d[r + 1] + d[p + 2] * d[r + 2] + d[p + 3] * d[r + 3] < 0 ? -u : u, w = 1 - u; let X = d[p] * w + d[r] * s, Y = d[p + 1] * w + d[r + 1] * s, Z = d[p + 2] * w + d[r + 2] * s, W = d[p + 3] * w + d[r + 3] * s; const l = 1 / Math.hypot(X, Y, Z, W); if (mir) { Y = -Y; Z = -Z; } q[o] = X * l; q[o + 1] = Y * l; q[o + 2] = Z * l; q[o + 3] = W * l; }
  for (let n = 0; n < 3; n++) out.h[n] = (d[a + 84 + n] * (1 - u) + d[b + 84 + n] * u) * 1e-4; if (mir) out.h[0] = -out.h[0]; const on = s => +c.c[s].some(e => i >= e[0] && i < e[1]); out.c[0] = on(mir ? 1 : 0); out.c[1] = on(mir ? 0 : 1); return out;
}
// 重みつきで足し合わせる（向きは同じ半球へそろえて足し、最後に長さを1へ）
export function mixBegin(o) { o.q.fill(0); o.h.fill(0); o.c[0] = o.c[1] = 0; o.w = 0; }
export function mixAdd(o, p, w) { if (w <= 0) return; for (let i = 0; i < N * 4; i += 4) { const s = o.q[i] * p.q[i] + o.q[i + 1] * p.q[i + 1] + o.q[i + 2] * p.q[i + 2] + o.q[i + 3] * p.q[i + 3] < 0 ? -w : w; for (let k = 0; k < 4; k++) o.q[i + k] += p.q[i + k] * s; } for (let k = 0; k < 3; k++) o.h[k] += p.h[k] * w; o.c[0] += p.c[0] * w; o.c[1] += p.c[1] * w; o.w += w; }
export function mixEnd(o) { const w = 1 / o.w; for (let i = 0; i < N * 4; i += 4) { const l = 1 / Math.hypot(o.q[i], o.q[i + 1], o.q[i + 2], o.q[i + 3]); for (let k = 0; k < 4; k++) o.q[i + k] *= l; } for (let k = 0; k < 3; k++) o.h[k] *= w; o.c[0] *= w; o.c[1] *= w; return o; }
// 一度きりの動作の道のり（m）と時刻の行き来
export function distAt(c, t) { const f = Math.min(c.n - 1, Math.max(0, t * c.fps)), i = Math.min(c.n - 2, Math.floor(f)); return c.dist[i] + (c.dist[i + 1] - c.dist[i]) * (f - i); }
export function timeAt(c, d) { let a = 0, b = c.n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (c.dist[m] <= d) a = m; else b = m; } const s = c.dist[b] - c.dist[a]; return (a + (s > 1e-6 ? Math.min(1, Math.max(0, (d - c.dist[a]) / s)) : 0)) / c.fps; }
export function yawAt(c, t) { const f = Math.min(c.n - 1, Math.max(0, t * c.fps)), i = Math.min(c.n - 2, Math.floor(f)); return c.root[i][2] + (c.root[i + 1][2] - c.root[i][2]) * (f - i); }
