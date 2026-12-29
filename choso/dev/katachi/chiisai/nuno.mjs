// 旗の布の絵（assets/ui/nuno.webp、768×192）を焼く。前は遊びの中で数秒かけて計算し、始めの引っかかりになっていた（docs/87 §4）
// 使い方：node nuno.mjs 出す所.raw → RGBA を上下返して webp（質 88、exact）にする
import fs from 'fs';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, sm = k => (k = clamp(k), k * k * (3 - 2 * k)), PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const h2 = (x, z) => { const s = Math.sin(x * 12.99 + z * 78.23) * 43758.5; return s - Math.floor(s); }, vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = sm(x - i), g = sm(z - j); return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g); };
const w = 768, h = 192, a = new Uint8Array(w * h * 4), N = (x, y) => vn(x, y), fb = (x, y) => N(x, y) * .55 + N(x * 2.1 + 7, y * 2.1) * .3 + N(x * 4.3, y * 4.3 + 3) * .15, ss = (a, b, x) => sm((x - a) / (b - a)), enc = c => Math.round(255 * clamp(c, 0, 1) ** (1 / 2.2));
  const rip = [[.16, .13, .05], [.33, .40, .075], [.47, .10, .03], [.61, .23, .10], [.86, .31, .05]]; /* 高さ・長さ・開き */
  for (let i = 0; i < a.length; i += 4) { a[i] = 196; a[i + 1] = 189; a[i + 2] = 172; a[i + 3] = 255; } const gyo = j => { for (let i = 0; i < w; i++) { const u = i / w, v = j / h, k = (j * w + i) * 4, X = u * 3.3, Y = v * .78;
    const warp = .5 + .5 * Math.sin(i * 1.75 + N(i * .05, j * .02) * 5), weft = .5 + .5 * Math.sin(j * 1.9 + N(i * .02, j * .06) * 5), slub = N(X * 3, Y * 70) * .5 + N(X * 60, Y * 4) * .5; let L = .80 + .10 * warp + .12 * weft + .34 * (slub - .5);
    const dirt0 = ss(.42, .78, fb(X * 1.3 + 4, Y * 3.2)) * .80 + ss(.55, 1, u) * .42 + ss(.66, 1, v) * .45, ed = fb(X * 1.1 + 20, Y * 2.4 + 5) + (N(X * 31, Y * 44) - .5) * .05 - .52, salt = (ed > 0 ? Math.exp(-ed / .035) : Math.exp(-((ed / .010) ** 2))) * (.12 + .75 * ss(.35, .8, N(X * 7 + 3, Y * 11))) * .8 + ss(.60, .85, fb(X * 2.2 + 40, Y * 5) + (N(X * 50, Y * 60) - .5) * .12) * .30, seam = v < .07 || u < .012 ? .80 : 1, sew = Math.abs(v - .075) < .008 && Math.sin(i * .55) > 0 ? .6 : 1;
    const dirt = dirt0 + (ed > 0 ? .20 + .42 * ss(0, .12, ed) : 0); /* 潮をかぶった側は濃い */
    const c = [.60, .555, .465], d = [.235, .20, .15], e = [.80, .78, .735]; for (let q = 0; q < 3; q++) { let r = c[q] + (d[q] - c[q]) * clamp(dirt, 0, 1); r += (e[q] - r) * clamp(salt, 0, 1); a[k + q] = enc(r * L * seam * sew); }
    // 裂け：先の端は長さの違う房、下の縁は浅く欠ける。穴が二つ
    let al = 1; const nx = N(Y * 26, 3) * .045 + N(Y * 90, 8) * .022; for (const [y, l, o] of rip) { const t = (u - 1 + l) / l; if (t > 0 && Math.abs(v - y - (N(X * 4.3, y * 40) - .5) * .13 * t - (N(X * 23, y * 9) - .5) * .018) < o * t ** .8 * (.55 + .7 * N(X * 9, y * 21 + 4))) al = 0; } for (const [a0, l, o] of [[.36, .34, .020], [.71, .20, .034]]) { const t = (v - 1 + l) / l; if (t > 0 && Math.abs(u - a0 - (N(Y * 9, a0 * 30) - .5) * .05 * t) < o * t * (.6 + .6 * N(Y * 40, a0 * 50))) al = 0; } if (u > .955 - nx - .10 * N(Y * 9, 1)) al = 0; if (v > .985 - .075 * ss(.45, .8, N(X * 3.1, 11)) - .02 * N(X * 34, 2)) al = 0;
    for (const [hx, hy, r] of [[1.62, .33, .045]]) if (Math.hypot(X - hx, (Y - hy) * 1.5) < r * (.7 + .7 * N(Math.atan2(Y - hy, X - hx) * 1.6 + 5, r * 90))) al = 0; a[k + 3] = al * 255; } };

for (let j = 0; j < h; j++) gyo(j); fs.writeFileSync(process.argv[2], a);
