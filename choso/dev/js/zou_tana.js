// 巨像の当たりの直し（docs/121 §14）：登る約束の道で、立てない傾き（53 度）になる所へ、歩ける棚を削る。焼いた当たり（assets/zou.bin）を読む時に一度だけ当てる
//  一点＝[x, z, 高さ]（像の真ん中から、高さは像の底から。m）。点の間は真っすぐ。見える石も、同じ量だけ動かす（ugokasu）
const { hypot: H, min, max, abs } = Math, HABA = .85 /* 棚の半分の幅 */, NAJI = .85 /* 元の面へなじませる幅 */, NOKO = .2 /* 横の傾きを残す割合。真っ平らにすると、棚が彫り物に見える */;
export const TANA = { ashi: [[-7.3, -.7, 26.8], [-7.15, .3, 27.4], [-6.85, 1.5, 28.5], [-6.4, 3.0, 29.9], [-6.45, 4.6, 31.2], [-6.5, 6.2, 32.6], [-6.4, 7.7, 33.9], [-5.6, 8.1, 34.6], [-5.25, 7.5, 35.2], [-5.05, 6.4, 35.9], [-4.4, 5.5, 36.5], [-3.6, 5.2, 37.3], [-2.8, 5.8, 38.0], [-2.0, 6.7, 38.6], [-.8, 7.7, 39.4]],
  /* 塩：冠の縁（外から 3m、幅 70cm の輪）に張り付いたまま越えられなかった。牙と牙の間の、縁がいちばん薄い所を一か所欠く */ shio: [[-.5, -4.9, 37.3], [-.35, -5.7, 38.0], [-.2, -6.4, 38.5], [-.1, -7.1, 38.8], [.2, -7.7, 39.1]] };
/** 棚の上に残る石（縁・帯）を、見える形からも切り取る像 */
const KIRU = { shio: 6 };
/** 棚の効き k（0〜1）と、そこでの棚の高さ */
const tana = (L, x, z) => { let sw = 0, sy = 0, k = 0; for (let n = 0; n + 1 < L.length; n++) { const [ax, az, ay] = L[n], [bx, bz, by] = L[n + 1], dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = H(x - ax - dx * t, z - az - dz * t); if (d > HABA + NAJI) continue; const u = max(0, min(1, (HABA + NAJI - d) / NAJI)), g = u * u * (3 - 2 * u), p = (g / (.15 + d)) ** 4; sw += p; sy += p * (ay + (by - ay) * t); k = max(k, g); } return k ? [k, sy / sw] : null; };
/** 当たりの高さ h（1cm 刻み、一辺 w 点、目 c m）へ棚を削った写しを返す。直す物の無い像は、そのまま */
export function kezuru(id, h, w, c) {
  const L = TANA[id]; if (!L) return h; const o = Uint16Array.from(h), R = (w - 1) / 2 * c; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
    const x = i * c - R, z = j * c - R; const T = tana(L, x, z); if (!T) continue; const [k, y] = T;
    const q = j * w + i, y0 = h[q] / 100; if (abs(y0 - y) > 3.5) continue; /* 冠の縁や、像の外の奈落は動かさない */ o[q] = Math.round(100 * (y0 + (y + (y0 - y) * NOKO - y0) * k)); }
  return o;
}
/** 見える形の点 P を、当たりと同じだけ上下させる。当たりの面のすぐそばの点だけ */
export function ugokasu(id, P, h0, h1, w, c) {
  if (h0 === h1 || !TANA[id]) return P; const KI = KIRU[id]; const R = (w - 1) / 2 * c, yomu = (h, x, z) => { const u = (x + R) / c, v = (z + R) / c, i = u | 0, j = v | 0; if (!(u >= 0 && v >= 0 && i < w - 1 && j < w - 1)) return null; const a = u - i, b = v - j, q = j * w + i; return ((h[q] * (1 - a) + h[q + 1] * a) * (1 - b) + (h[q + w] * (1 - a) + h[q + w + 1] * a) * b) * .01; };
  for (let i = 0; i < P.length; i += 3) { const y0 = yomu(h0, P[i], P[i + 2]); if (y0 === null) continue; const y1 = yomu(h1, P[i], P[i + 2]); if (KI && P[i + 1] > y1 && P[i + 1] < y1 + KI) { const T = tana(TANA[id], P[i], P[i + 2]); if (T) { P[i + 1] = y1 + (P[i + 1] - y1) * (1 - T[0]); continue; } } const d = y1 - y0, s = abs(P[i + 1] - y0); if (abs(d) < .005 || s > 2) continue; P[i + 1] += d * min(1, 2 - s); } return P;
}
/** 切り取った所の底に、当たりの面に沿う石の床を足す（縁の中は空なので、切ると足もとに穴が空く）。E＝{ P, N, I } */
export function yuka(id, E, h, w, c) {
  const L = TANA[id]; if (!KIRU[id] || h.length !== w * w) return E; const n = E.P.length / 3, U = 4, R = (w - 1) / 2 * c, P = [], N = [], I = [], y = (x, z) => { const u = (x + R) / c, v = (z + R) / c, i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * w + i; return ((h[q] * (1 - a) + h[q + 1] * a) * (1 - b) + (h[q + w] * (1 - a) + h[q + w + 1] * a) * b) * .01; }, G = []; for (let k = 0; k + 1 < L.length; k++) for (let t = k ? 1 : 0; t < 3; t++) G.push([L[k][0] + (L[k + 1][0] - L[k][0]) * t / 2, L[k][1] + (L[k + 1][1] - L[k][1]) * t / 2]);
  G.forEach(([x, z], k) => { const a = G[max(0, k - 1)], b = G[min(G.length - 1, k + 1)], l = H(b[0] - a[0], b[1] - a[1]), sx = -(b[1] - a[1]) / l, sz = (b[0] - a[0]) / l; for (let u = 0; u <= U; u++) { const d = (u / U - .5) * 2.7, X = x + sx * d, Z = z + sz * d, e = .2, gx = (y(X + e, Z) - y(X - e, Z)) / e / 2, gz = (y(X, Z + e) - y(X, Z - e)) / e / 2, m = H(gx, 1, gz); P.push(X, min(y(X, Z), y(x, z) + .35 /* 脇の牙へは登らせない */) - .03, Z); N.push(abs(d) > 1 ? 0 : -gx / m * 127, abs(d) > 1 ? 127 : 127 / m, abs(d) > 1 ? 0 : -gz / m * 127, 80 /* 陰の濃さ（0 で真っ黒） */); if (k && u) { const q = n + k * (U + 1) + u; I.push(q, q - 1, q - U - 2, q, q - U - 2, q - U - 1); } } });
  const T = (A, B) => { const o = new A.constructor(A.length + B.length); o.set(A); o.set(B, A.length); return o; }; return { ...E, P: T(E.P, P), N: T(E.N, N), I: T(E.I, I) };
}
