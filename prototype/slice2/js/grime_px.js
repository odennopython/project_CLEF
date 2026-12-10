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

// 下の服の絵の画素（wear.js の paintSuit0 から抜き出した。docs/127：Worker でも同じ関数で描く＝画素は同じ）。D：RGBA（N×N）、uvA：UV（2 個ずつ）、R：骨の静止の位置（x・y・z）
export function gNoise3(seed) { const P = new Float32Array(4096), r = gRng(seed); for (let i = 0; i < 4096; i++) P[i] = r(); const hv = (x, y, z) => P[(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & 4095];
  return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), sz = fz * fz * (3 - 2 * fz), l = (a, b, t) => a + (b - a) * t;
    return l(l(l(hv(i, j, k), hv(i + 1, j, k), sx), l(hv(i, j + 1, k), hv(i + 1, j + 1, k), sx), sy), l(l(hv(i, j, k + 1), hv(i + 1, j, k + 1), sx), l(hv(i, j + 1, k + 1), hv(i + 1, j + 1, k + 1), sx), sy), sz); }; }
export function suitPx(D, N, uvA, idx, P, R, s, legG, bodyK, gk, gkey, GRIME) {
  const done = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) { D[i * 4] = 200; D[i * 4 + 3] = 255; }
  const shX = Math.abs(R.leftUpperArm.x), elX = Math.abs(R.leftLowerArm.x), wrX = Math.abs(R.leftHand.x), armY = R.leftUpperArm.y, hipY = R.hips.y, kY = R.leftLowerLeg.y, ankY = R.leftFoot.y, neckY = R.neck.y, armZ = R.leftLowerArm.z, legX = Math.abs(R.leftLowerLeg.x), legZ = R.leftLowerLeg.z;
  const obi0 = hipY + 0.07 * s, obi1 = hipY + 0.165 * s, out = [0, 0, 0], gN = gNoise3(gHash('grime:' + gkey));
  const zone = (x, y, z) => { const ax = Math.abs(x); let L = 200, g = 0, b = 0, gt = 0;
    if (ax > shX + 0.03 * s && y > armY - 0.14 * s) {   // 腕：手甲（肘の先から手首）。紐は肘の下と手首
      const u = (ax - elX) / (wrX - elX); if (u > 0.1) { g = 255; L = 196; if ((u > 0.9 && u < 0.94) || (u > 0.13 && u < 0.165)) { b = 255; g = 0; L = 215; } else if (y > armY && Math.abs(z - armZ) < 0.005 * s && Math.floor(u * 22) % 2) L = 110; } else if (u > 0.07) L = 150; }   /* 紐は肘の下と手首（帯の色）。甲の側に縫い目の点線 */
    else if (y < hipY - 0.06 * s) {   // 脚：脚絆（膝の下から足首）。紐は上と下
      const t = (y - ankY) / (kY - ankY); if (t < 0.9) { g = legG; gt = 1; L = 196; if ((t > 0.81 && t < 0.84) || (t > 0.745 && t < 0.775) || (t > 0.07 && t < 0.1)) { b = 255; g = 0; L = 215; } else if (z > legZ && Math.abs(ax - legX) < 0.005 * s && Math.floor(t * 26) % 2) L = 110; } else if (t < 0.93) L = 150; }   /* 巻いた紐（上に二巻き、足首に一巻き。帯の色）。脛の前に縫い目の点線 */
    else {   // 胴：帯と衿（左の身頃が上＝右前）
      if (y > obi0 && y < obi1) { b = 255; L = Math.abs(y - (obi0 + obi1) / 2) < 0.006 * s ? 150 : 215; }
      else if (z > 0 && y >= obi1 && ax < shX) { const t = (neckY + 0.02 * s - y) / (neckY + 0.02 * s - obi1), xa = 0.05 * s - t * 0.17 * s, xb = -0.05 * s + t * 0.17 * s, w = 0.016 * s;
        if (Math.abs(x - xa) < w || (Math.abs(x - xb) < w && x < xa)) { b = 255; L = 215; } else if (x < xa + w * 1.6 && x > xa) L = 160; }
      if (y <= obi0 && y > obi0 - 0.008 * s) L = 150; }
    if (!g && !b && !gt) L *= bodyK;
    if (GRIME && gk > 0) {   // 使い込んだ跡（docs/121 A-18）：明るさ（R）だけで付ける。擦れ＝色が抜けて明るく、泥と手垢＝暗く、肩＝褪せて明るく。形は体の位置の 3 次元ノイズ
      const n1 = gN(x * 9 / s, y * 9 / s, z * 9 / s), n2 = gN(x * 23 / s + 31, y * 23 / s, z * 23 / s), ny = (y - ankY) / (kY - ankY);
      let f = 1 + (n1 - 0.5) * 0.12 * gk + (n2 - 0.5) * 0.06 * gk;   // 色むら
      const knee = Math.exp(-Math.pow((y - kY) / (0.07 * s), 2)) * (z > legZ ? 1 : 0.35), elb = ax > shX ? Math.exp(-Math.pow((ax - elX) / (0.055 * s), 2)) * (z < armZ ? 1 : 0.45) : 0;
      f *= 1 + (knee * 1.5 + elb) * (0.22 + 0.45 * n2) * gk;   // 膝・肘の擦れ（膝は前、肘は後ろ）
      if (y < hipY) { const nm = gN(x * 15 / s + 7, y * 15 / s, z * 15 / s), patch = Math.max(0, Math.min(1, (nm - 0.4) / 0.2)) * Math.exp(-Math.max(0, ny) / 0.75), dust = Math.exp(-Math.max(0, ny) / 0.45);
        f *= 1 - Math.min(0.72, patch * 0.7 + dust * 0.42 * (0.4 + n1)) * gk; }   // 脛の泥（斑の塊、足首から脛の中ほどまで）と、足首ほど濃い土ぼこり
      if (ax > shX) f *= 1 - Math.exp(-Math.pow((ax - wrX) / (0.03 * s), 2)) * (0.2 + 0.5 * n2) * 0.35 * gk;   // 手首の手垢
      if (y > armY - 0.06 * s) f *= 1 + Math.max(0, n1 - 0.35) * 0.18 * gk;   // 肩の褪せ
      L = Math.min(255, L * f);
      if (b > 0) { const wb = gN(x * 40 / s + 5, y * 40 / s, z * 40 / s); b = Math.round(b * (1 - 0.2 * gk) * (wb > 0.62 ? 1 - Math.min(1, (wb - 0.62) / 0.08) * 0.8 * gk : 1)); }   // A-18b：紐（差し色）は色の混ぜを弱め（彩度が落ちる）、擦れで所々欠ける
    }
    out[0] = L; out[1] = g; out[2] = b; return out; };
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    const ax = uvA[a * 2] * N, ay = uvA[a * 2 + 1] * N, bx = uvA[b * 2] * N, by = uvA[b * 2 + 1] * N, cx2 = uvA[c * 2] * N, cy2 = uvA[c * 2 + 1] * N, den = (by - cy2) * (ax - cx2) + (cx2 - bx) * (ay - cy2); if (Math.abs(den) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx2)) - 1), x1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx, cx2)) + 1), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy2)) - 1), y1 = Math.min(N - 1, Math.ceil(Math.max(ay, by, cy2)) + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5, py = y + 0.5; let wa = ((by - cy2) * (px - cx2) + (cx2 - bx) * (py - cy2)) / den, wb = ((cy2 - ay) * (px - cx2) + (ax - cx2) * (py - cy2)) / den, wc = 1 - wa - wb;
      const inside = wa >= 0 && wb >= 0 && wc >= 0; if (!inside && (done[y * N + x] || Math.min(wa, wb, wc) < -0.6)) continue;   // 縁の外へ少しはみ出して塗る（縮小の時に地の色がにじまない）
      const o = zone(P[a * 3] * wa + P[b * 3] * wb + P[c * 3] * wc, P[a * 3 + 1] * wa + P[b * 3 + 1] * wb + P[c * 3 + 1] * wc, P[a * 3 + 2] * wa + P[b * 3 + 2] * wb + P[c * 3 + 2] * wc), k = (y * N + x) * 4;
      D[k] = o[0]; D[k + 1] = o[1]; D[k + 2] = o[2]; if (inside) done[y * N + x] = 1; } }
}
