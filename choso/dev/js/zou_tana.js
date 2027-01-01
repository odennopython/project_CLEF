// 巨像の当たりの直し（docs/121 §14）：登る約束の道で、立てない傾き（53 度）になる所へ、歩ける棚を削る。焼いた当たり（assets/zou.bin）を読む時に一度だけ当てる
//  一点＝[x, z, 高さ]（像の真ん中から、高さは像の底から。m）。点の間は真っすぐ。見える石も、同じ量だけ動かす（ugokasu）
const { hypot: H, min, max, abs } = Math, HABA = .85 /* 棚の半分の幅 */, NAJI = .85 /* 元の面へなじませる幅 */, NOKO = .2 /* 横の傾きを残す割合。真っ平らにすると、棚が彫り物に見える */;
export const TANA = { ashi: [[-7.3, -.7, 26.8], [-7.15, .3, 27.4], [-6.85, 1.5, 28.5], [-6.4, 3.0, 29.9], [-6.45, 4.6, 31.2], [-6.5, 6.2, 32.6], [-6.4, 7.7, 33.9], [-5.6, 8.1, 34.6], [-5.25, 7.5, 35.2], [-5.05, 6.4, 35.9], [-4.4, 5.5, 36.5], [-3.6, 5.2, 37.3], [-2.8, 5.8, 38.0], [-2.0, 6.7, 38.6], [-.8, 7.7, 39.4]] };
/** 当たりの高さ h（1cm 刻み、一辺 w 点、目 c m）へ棚を削った写しを返す。直す物の無い像は、そのまま */
export function kezuru(id, h, w, c) {
  const L = TANA[id]; if (!L) return h; const o = Uint16Array.from(h), R = (w - 1) / 2 * c; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
    const x = i * c - R, z = j * c - R; let sw = 0, sy = 0, k = 0; for (let n = 0; n + 1 < L.length; n++) { const [ax, az, ay] = L[n], [bx, bz, by] = L[n + 1], dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = H(x - ax - dx * t, z - az - dz * t); if (d > HABA + NAJI) continue; const u = max(0, min(1, (HABA + NAJI - d) / NAJI)), g = u * u * (3 - 2 * u), p = (g / (.15 + d)) ** 4; sw += p; sy += p * (ay + (by - ay) * t); k = max(k, g); }
    if (!k) continue; const q = j * w + i, y0 = h[q] / 100, y = sy / sw; if (abs(y0 - y) > 3.5) continue; /* 冠の縁や、像の外の奈落は動かさない */ o[q] = Math.round(100 * (y0 + (y + (y0 - y) * NOKO - y0) * k)); }
  return o;
}
/** 見える形の点 P を、当たりと同じだけ上下させる。当たりの面のすぐそばの点だけ */
export function ugokasu(id, P, h0, h1, w, c) {
  if (h0 === h1) return P; const R = (w - 1) / 2 * c, yomu = (h, x, z) => { const u = (x + R) / c, v = (z + R) / c, i = u | 0, j = v | 0; if (!(u >= 0 && v >= 0 && i < w - 1 && j < w - 1)) return null; const a = u - i, b = v - j, q = j * w + i; return ((h[q] * (1 - a) + h[q + 1] * a) * (1 - b) + (h[q + w] * (1 - a) + h[q + w + 1] * a) * b) * .01; };
  for (let i = 0; i < P.length; i += 3) { const y0 = yomu(h0, P[i], P[i + 2]); if (y0 === null) continue; const d = yomu(h1, P[i], P[i + 2]) - y0, s = abs(P[i + 1] - y0); if (abs(d) < .005 || s > 2) continue; P[i + 1] += d * min(1, 2 - s); } return P;
}
