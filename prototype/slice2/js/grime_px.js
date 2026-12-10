// grime_px.js：合羽の使い込んだ跡（docs/121 A-18）の画素ごとの計算だけを抜き出した物（docs/127 P1）。
//   wear.js（その場で・段を分けて）と grime_worker.js（Worker の裏で）が同じこの関数を使う＝どちらで描いても画素は同じ。
//   DOM も three も使わない（Worker で動く）。
export const gRng = (seed) => { let t = (seed >>> 0) % 2147483646 + 1; return () => { t = (t * 16807) % 2147483647; return (t - 1) / 2147483646; }; };
export const gHash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
// 値ノイズ（横は u＝0〜1 で輪につながる。縦は v＝0〜1）。gx×gy の格子、滑らかにつなぐ
export function gNoise(gx, gy, seed) { const r = gRng(seed), g = new Float32Array(gx * (gy + 1)); for (let i = 0; i < g.length; i++) g[i] = r();
  return (u, v) => { const x = ((u % 1) + 1) % 1 * gx, y = Math.max(0, Math.min(gy - 1e-6, v * gy)), i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, i1 = (i + 1) % gx, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = g[j * gx + i], b = g[j * gx + i1], c = g[(j + 1) * gx + i], d = g[(j + 1) * gx + i1]; return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }; }
export function gFbm(gx, gy, seed, oct = 3) { const L = []; for (let k = 0; k < oct; k++) L.push(gNoise(gx << k, gy << k, seed + 7919 * k)); return (u, v) => { let s = 0, w = 0.5, t = 0; for (const n of L) { s += n(u, v) * w; t += w; w *= 0.5; } return s / t; }; }
// D：絵の画素（RGBA、書き換える）。y0〜y1 の段だけ。row・col：糸の明るさ（呼び手が乱数の順を保って作る）、hy：列ごとの裾の高さ（px）
export function grimePx(D, TWp, THp, H0, py, s, k, sd, row, col, hy, y0 = 0, y1 = THp) {
  const nMot = gFbm(6, 3, sd + 1), nFade = gFbm(5, 3, sd + 2), nStain = gFbm(9, 5, sd + 3, 2), nDirt = gFbm(14, 6, sd + 4), nYel = gFbm(7, 3, sd + 5), nW = gFbm(24, 10, sd + 6, 2);
  const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  for (let y = y0; y < y1; y++) { const lin = y > H0 + 8, v = Math.min(1, y / H0);
    for (let x = 0; x < TWp; x++) { const o = (y * TWp + x) * 4; let r = D[o], g = D[o + 1], b = D[o + 2]; const u = x / TWp, back = 0.5 - 0.5 * Math.cos(2 * Math.PI * u);
      // (1) 布の色むら（大きく、ゆるく）と織りの目（糸ごとに違う明るさ、ところどころ途切れる）
      const tex = (nMot(u, v) - 0.5) * 0.26 * k + (row[y] * 0.6 + col[x] * 0.4) * 0.1 * k * (0.5 + nW(u, v));   // 割合（明るい布）と、足す量（暗い布。墨は掛け算では動かない）の両方で
      r = r * (1 + tex) + tex * 60; g = g * (1 + tex) + tex * 58; b = b * (1 + tex) + tex * 56;
      const L0 = lum(r, g, b), ecru = L0 > 120 && Math.max(r, g, b) - Math.min(r, g, b) < 60;   // 生成り（明るく彩りの薄い所）。桃の差し色は入れない
      if (!lin) { const dh = (hy[x] - y) / py;   // 裾からの高さ（m）
        // (2) 日焼けの褪せ：肩と背（上の 55%、背ほど強い）。縁はノイズで崩す。墨は茶がかった灰へ、生成りは少し白っぽく粉をふく
        const f = Math.pow(Math.max(0, 1 - v / 0.55), 1.3) * (0.3 + 0.7 * back) * (0.55 + nFade(u, v)) * 0.5 * k;
        if (f > 0) { const l = lum(r, g, b), fr = Math.max(l * 1.25, 88), fg = Math.max(l * 1.22, 80), fb = Math.max(l * 1.12, 74); r += (fr - r) * f; g += (fg - g) * f; b += (fb - b) * f; }   // 墨は茶がかった灰へ（足し算で見える量）、生成りは白っぽく
        // (3) 雨の輪じみ（上の 60%。乾いた跡＝中が少し明るく、縁が濃い）。形はノイズの等高線＝一つ一つ違う
        if (v < 0.62) { const st = nStain(u, v * 1.4), t0 = 0.66, w = (1 - v / 0.62); if (st > t0) { const e = Math.abs(st - t0) < 0.014 ? 1 - 0.2 * k * w : 1 + 0.05 * k * w; r *= e; g *= e; b *= e; } }
        // (4) 裾の土ぼこりと泥（裾に近いほど、ノイズで斑に）。前より後ろ（しぶき）と横が少し強い
        const dd = Math.exp(-dh / ((ecru ? 0.035 : 0.1) * s)) * (0.3 + 0.7 * nDirt(u, v)) * (0.75 + 0.35 * back) * 1.0 * k;   // 生成りは縁の端だけ（夜の明るい面を削らない）、墨は広く土ぼこりで白っぽく
        if (dd > 0.01) { const a = Math.min(ecru ? 0.5 : 0.75, dd); r += (104 - r) * a; g += (92 - g) * a; b += (76 - b) * a; }
      }
      // (5) 生成りの黄ばみ・くすみ（斑に。裏も）
      if (ecru) { const yk = (0.4 + 0.8 * nYel(u, v)) * k * (lin ? 0.6 : 1), l = lum(r, g, b); r += (l * 0.98 - r) * 0.16 * yk; g += (l * 0.95 - g) * 0.16 * yk; b += (l * 0.84 - b) * 0.16 * yk; b *= 1 - 0.045 * yk;   // くすみ（暖かい灰へ寄る）と、わずかな黄ばみ
        const ev = 1 - (-0.02 + 0.12 * nMot(u * 1.7 + 0.3, v * 1.9)) * k; r *= ev; g *= ev; b *= ev; }   // A-18b：明るさに約 12% の幅のむら（0.90〜1.02。平均で約 4% 沈める。夜の明るい面を削らない深さ）
      else if (r > g + 40 && r > b + 20) { const pk = k * (lin ? 0.5 : 1), l = lum(r, g, b), wv = nStain(u * 3.1 + 0.2, v * 2.3);   // A-18b：桃の線（差し色）は彩度を落とし、擦れで所々欠ける（地の墨が透ける）
        r += (l - r) * 0.28 * pk; g += (l - g) * 0.28 * pk; b += (l - b) * 0.28 * pk; if (wv > 0.6) { const cut = Math.min(1, (wv - 0.6) / 0.08) * 0.75 * pk; r += (52 - r) * cut; g += (48 - g) * cut; b += (52 - b) * cut; } }
      D[o] = r < 0 ? 0 : r > 255 ? 255 : r; D[o + 1] = g < 0 ? 0 : g > 255 ? 255 : g; D[o + 2] = b < 0 ? 0 : b > 255 ? 255 : b; } }
}
