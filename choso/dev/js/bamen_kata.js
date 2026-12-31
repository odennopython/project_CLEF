// 場面の部品の、一か所だけの作り替え（docs/81 §52）。geo-worker.js がほどいた直後に呼ぶ。頂点の数も三角の数も変えない。返り値：添字の並びから、折った所に渡る三角を畳む関数
const HYP = Math.hypot;
// 棺：丘の道の右の土の壁に、肩の張った六角の棺が一本、足の方を土に埋めて立っている。前は 12 枚の三角の箱で、下から見ると宙に浮いた箱だった
const O = [-1154.1, 11.0, 2167.6], C = [-1149.92, 10.02, 2164.76], ND = [-.80, .10, .56], ROLL = -.22;
function hitsugi(P, N, U) {
  const l = HYP(...ND), n = ND.map(v => v / l), up = [0, 1, 0].map((v, i) => v - n[1] * n[i]), ul = HYP(...up), u0 = up.map(v => v / ul), r0 = [u0[1] * n[2] - u0[2] * n[1], u0[2] * n[0] - u0[0] * n[2], u0[0] * n[1] - u0[1] * n[0]], cs = Math.cos(ROLL), sn = Math.sin(ROLL), u = u0.map((v, i) => v * cs + r0[i] * sn), r = r0.map((v, i) => v * cs - u0[i] * sn);
  const at = (a, b, c) => [0, 1, 2].map(i => C[i] - O[i] + r[i] * a + u[i] * b + n[i] * c), H = k => [[-.20, .95], [.20, .95], [.36, .42], [.17, -.95], [-.17, -.95], [-.36, .42]].map(([a, b]) => [a * k, b * (1 + (k - 1) * .4)]);
  let i = 0; const tri = (p, m, w) => { const e = p[1].map((v, j) => v - p[0][j]), f = p[2].map((v, j) => v - p[0][j]), q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], d = q[0] * m[0] + q[1] * m[1] + q[2] * m[2]; for (const j of d > 0 ? [0, 1, 2] : [0, 2, 1]) { const v = p[j]; for (let k = 0; k < 3; k++) { P[i * 3 + k] = v[k]; N[i * 4 + k] = m[k] * 126; } N[i * 4 + 3] = w; const b = v.reduce((s, x, k) => s + (x - C[k] + O[k]) * u[k], 0), a = v.reduce((s, x, k) => s + (x - C[k] + O[k]) * (r[k] + .6 * n[k]), 0); if (U) { U[i * 2] = 20000 + a * 6550; U[i * 2 + 1] = 30000 + b * 6550; } i++; } };
  const side = (h, j, c0, c1, w) => { const [a0, b0] = h[j], [a1, b1] = h[(j + 1) % 6], ma = b0 - b1, mb = a1 - a0, s = ma * (a0 + a1) + mb * (b0 + b1) > 0 ? 1 : -1, q = HYP(ma, mb), m = r.map((v, k) => (v * ma + u[k] * mb) * s / q), A = at(a0, b0, c0), B = at(a1, b1, c0), D = at(a1, b1, c1), E = at(a0, b0, c1); tri([A, B, D], m, w); tri([A, D, E], m, w); };
  i = 792; const h0 = H(1); for (let j = 0; j < 6; j++) side(h0, j, -.40, 0, 92); /* 棺胴の壁 */ i = 828; const h1 = H(1.09); for (const j of [0, 1, 4, 5]) side(h1, j, .004, .06, 110); { const t = h1.map(([a, b]) => at(a, b, .06)); for (const [a, b, c] of [[0, 1, 2], [0, 2, 5], [5, 2, 3], [5, 3, 4]]) tri([t[a], t[b], t[c]], n, 122); } /* 蓋 */
  for (let k = 576; k < 720; k++) { const q = at(0, -.7, -.3); for (let e = 0; e < 3; e++) P[k * 3 + e] = q[e]; } /* 前の箱の釘は、中へしまう */
}
// 隣の棺：地面から 0.8m 浮いていた。下ろして、角だけを土から出す
function orosu(P) { for (const [s, n] of [[801, 72], [2169, 144]]) for (let i = s; i < s + n; i++) P[i * 3 + 1] -= .86; }
export function naosu(name, P, N, U) { return name === 'hama_suna_5' ? (orosu(P), null) : name === 'hama_suna_6' ? (hitsugi(P, N, U), null) : null; }
