// 足もとの地面（docs/61）：世界の高さは 2m の目。人の周りだけ、32m 四方の升ごとに 0.5m の目をその場で刻む
//  前は、作り込んだ 116升（世界の 0.5%）だけが細かく、残りの野山は 2m の三角形を真っすぐつないだ面だった
//  作り方：①2m の点を、なめらかな曲面でつなぐ ②急な所は、層の棚・縦の割れ・張り出しで岩肌にする ③緩い所は、低い起伏と雨の筋 ④段と溝（dan.js）も同じ升に焼き込む
//  足・当たり・カメラ・草・影は terrain.js の raw() と hAt() を通るので、升を差し替えるだけで全部が揃う。読み込みは要らない
/** 裏方にもそのまま渡すので、外の名を一つも使わない */
export function KIME() {
  const T = 65, sm = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
  const fr = Math.fround, fx = x => fr(x - Math.floor(x)), wh = (x, y) => { x = fx(fr(x * fr(123.34))); y = fx(fr(y * fr(456.21))); const d = fr(fr(x * fr(x + fr(45.32))) + fr(y * fr(y + fr(45.32)))); return fx(fr(fr(x + d) * fr(y + d))); }, WT = new Float32Array(65536); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) WT[j * 256 + i] = wh(i, j);
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i & 255, b = i + 1 & 255, c = (j & 255) * 256, d = (j + 1 & 255) * 256; return (WT[c + a] * (1 - u) + WT[c + b] * u) * (1 - v) + (WT[d + a] * (1 - u) + WT[d + b] * u) * v; };
  const TH = 1.7, fst = t => { const x = (t - .7) / .07; return .4 * t + .14 * (x < -1 ? 0 : x > 1 ? x : (x + 1) * (x + 1) / 4); };
  // dan.js の dsp と同じ式（w 段の量、m 塚の量）
  const dsp = (w, m, x, z, h) => { if (w + m < .004) return 0; let o = 0; const wp = vn(x * .05, z * .05); if (w > .002) { const Q = (h + 1.5 * vn(x * .041 + 3, z * .041) + .45 * vn(x * .19, z * .19 + 5)) / TH, l = Math.floor(Q), t = Q - l, br = .15 + .85 * sm(.34, .56, vn(x * .083 + l * 7.3, z * .083 + l * 3.1)); o += w * ((fst(t) - t) * TH * br - .52 * sm(.26, 0, Math.abs(2 * vn(x * .118 + .9 * wp, z * .118) - 1)) * sm(.45, .62, vn(x * .027 + 11, z * .027))); } if (m > .002) o += m * ((vn(x * .17 + wp, z * .17 + 7) - .5) * .90 + (vn(x * .41 + 5, z * .41) - .5) * .38); return o; };
  const cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  // 層：高さで決まる棚。厚さの違う層を重ね、場所ごとに少し傾ける
  const bed = (h, x, z) => { const q = h + 1.7 * vn(x * .021 + 9, z * .021) + .5 * vn(x * .11, z * .11 + 3), a = vn(q * .43, 3.5), b = vn(q * 1.15, 8.5); return a * .68 + b * .32; };
  const M = 5, W = 16 + 2 * M + 1, E = 3, B = T + 2 * E; // M：2m の目での余白、E：0.5m の目での余白（法線と陰）
  const S = new Float32Array(W * W), F = new Float32Array(B * B);
  /** P：高さ[m]（W×W、2m の目、升の左上から -M 目）、R：道（同じ目、0〜1）、D：段と塚の量（4m の目 13×13、升の左上から -2 目。無ければ null）、X・Z：升の左上（世界）、N：固い隣（3×3。作り込んだ升なら 1） */
  function kizamu(P, R, D, X, Z, N) {
    for (let j = 1; j < W - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i, a = (P[k + 1] - P[k - 1]) / 4, b = (P[k + W] - P[k - W]) / 4; S[k] = Math.sqrt(a * a + b * b); }
    for (let q = 0; q < B; q++) for (let p = 0; p < B; p++) {
      const gx = (p - E) / 4 + M, gz = (q - E) / 4 + M, i = Math.floor(gx), j = Math.floor(gz), a = gx - i, b = gz - j, k = j * W + i, x = X + (p - E) / 2, z = Z + (q - E) / 2;
      const bl = (A) => (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + W] * (1 - a) + A[k + W + 1] * a) * b, lin = a + b < 1 ? P[k] + (P[k + 1] - P[k]) * a + (P[k + W] - P[k]) * b : P[k + W + 1] + (P[k + W] - P[k + W + 1]) * (1 - a) + (P[k + 1] - P[k + W + 1]) * (1 - b);
      let h = cr(cr(P[k - W - 1], P[k - W], P[k - W + 1], P[k - W + 2], a), cr(P[k - 1], P[k], P[k + 1], P[k + 2], a), cr(P[k + W - 1], P[k + W], P[k + W + 1], P[k + W + 2], a), cr(P[k + 2 * W - 1], P[k + 2 * W], P[k + 2 * W + 1], P[k + 2 * W + 2], a), b);
      const lo = Math.min(P[k], P[k + 1], P[k + W], P[k + W + 1]) - .25, hi = Math.max(P[k], P[k + 1], P[k + W], P[k + W + 1]) + .25; h = h < lo ? lo : h > hi ? hi : h;
      const s = bl(S), pt = bl(R), kk = sm(.72, 1.45, s) * (1 - .85 * pt); let o = 0;
      if (D) { const u = (p - E) / 8 + 2, v = (q - E) / 8 + 2, I = Math.floor(u), J = Math.floor(v), c = u - I, d = v - J, K = (J * 13 + I) * 2, g = e => ((D[K + e] * (1 - c) + D[K + 2 + e] * c) * (1 - d) + (D[K + 26 + e] * (1 - c) + D[K + 28 + e] * c) * d) / 255; o += dsp(g(0), g(1), x, z, h); }
      if (kk > .002) { // 岩肌：面を横へ押し引きする量（m）。高さへは、傾きを掛けて足す
        const big = vn(x * .19 + 3, z * .19 + h * .03) - .5, cr1 = Math.abs(vn(x * .43 + h * .05, z * .43 + 7) - .5) * 2, fine = vn(x * .95, z * .95 + h * .2) - .5, off = 1.15 * big + .95 * (bed(h, x, z) - .5) - .55 * (1 - sm(0, .24, cr1)) + .34 * fine; o += kk * Math.min(2.4, s) * off; }
      const gk = 1 - kk; if (gk > .01) { const f = gk * sm(1.05, .55, s) * (1 - .72 * pt), g2 = sm(.2, .38, s) * sm(.95, .65, s) * (1 - pt); o += f * ((vn(x * .47 + 13, z * .47) - .5) * .20 + (vn(x * 1.13, z * 1.13 + 4) - .5) * .11 + (vn(x * 2.3 + 6, z * 2.3) - .5) * .05); if (g2 > .01) { const r = 1 - Math.abs(2 * vn(x * .31 + 1.2 * vn(x * .13, z * .13), z * .31 + 21) - 1); o -= g2 * .30 * r * r * r * r; } }
      h += o;
      // 作り込んだ升との境では、元の三角の面へ戻す
      let e = 1; if (N) { const u = (p - E) / 2, v = (q - E) / 2, dx0 = N[3] ? u : 99, dx1 = N[5] ? 32 - u : 99, dz0 = N[1] ? v : 99, dz1 = N[7] ? 32 - v : 99; let d = Math.min(dx0, dx1, dz0, dz1); if (N[0]) d = Math.min(d, Math.hypot(Math.max(0, u), Math.max(0, v))); if (N[2]) d = Math.min(d, Math.hypot(32 - u, Math.max(0, v))); if (N[6]) d = Math.min(d, Math.hypot(Math.max(0, u), 32 - v)); if (N[8]) d = Math.min(d, Math.hypot(32 - u, 32 - v)); if (d < 90) e = sm(0, 5, d); }
      F[q * B + p] = e < 1 ? lin + (h - lin) * e : h;
    }
    const H = new Uint16Array(T * T), G = new Uint8Array(T * T * 4), fm = new Float32Array(10), en = v => 127.5 + 127.5 * Math.sign(v) * Math.sqrt(Math.abs(v)); for (let q = 0; q < 5; q++) { fm[q * 2] = 1e9; fm[q * 2 + 1] = -1e9; }
    for (let q = 0; q < T; q++) for (let p = 0; p < T; p++) { const k = (q + E) * B + p + E, h = F[k], o = (q * T + p) * 4; H[q * T + p] = Math.max(0, Math.min(65535, Math.round((h + 64) / 640 * 65535))); const dx = F[k - 1] - F[k + 1], dz = F[k - B] - F[k + B], l = 1 / Math.sqrt(1 + dx * dx + dz * dz); G[o] = en(dx * l); G[o + 1] = en(dz * l);
      const c = Math.max(0, ((F[k - 2] + F[k + 2] + F[k - 2 * B] + F[k + 2 * B]) / 4 - h) * .55 + ((F[k - 3 - 3 * B] + F[k + 3 - 3 * B] + F[k - 3 + 3 * B] + F[k + 3 + 3 * B]) / 4 - h) * .22); G[o + 2] = 255 * (1 - .75 * c / (c + .35)); const gx = p / 4 + M, gz = q / 4 + M, i = Math.floor(gx), j = Math.floor(gz), a = gx - i, b = gz - j, g = j * W + i; G[o + 3] = 255 * ((R[g] * (1 - a) + R[g + 1] * a) * (1 - b) + (R[g + W] * (1 - a) + R[g + W + 1] * a) * b);
      const f = (w) => { if (h < fm[w * 2]) fm[w * 2] = h; if (h > fm[w * 2 + 1]) fm[w * 2 + 1] = h; }; f(0); if (p <= 32 && q <= 32) f(1); if (p >= 32 && q <= 32) f(2); if (p <= 32 && q >= 32) f(3); if (p >= 32 && q >= 32) f(4); }
    return { H, G, fm };
  }
  return { kizamu, W, M };
}
const GY = 4; /* 足す段（31升ずつ） */ export const GYO = GY * 65, MAI = GY * 31; const RR = 104, HALF = 2560;
/** 升の番をする：近い所から刻み、離れたら空ける */
export class Kime {
  constructor(t, path) {
    this.t = t; this.path = path; this.n0 = t.F.n; this.r0 = Math.ceil(this.n0 / 31); this.L = new Map(); this.free = Array.from({ length: MAI }, (_, i) => this.r0 * 31 + i + 1); this.mi = new Map(); this.K = KIME(); this.sei = 0; this.wait = [];
    try { const u = URL.createObjectURL(new Blob([`const K=(${KIME})();onmessage=({data:d})=>{const r=K.kizamu(...d.a);postMessage({id:d.id,sei:d.sei,...r},[r.H.buffer,r.G.buffer,r.fm.buffer])}`], { type: 'text/javascript' })); this.w = new Worker(u); this.w.onmessage = ({ data: d }) => { this.mi.delete(d.id); if (d.sei === this.sei) this.wait.push(d); }; this.w.onerror = e => { console.warn('地面の裏方', e.message); this.w = null; this.mi.clear(); }; } catch (e) { this.w = null; }
  }
  koi(i, j) { const k = this.t.F.I[j * 160 + i]; return k > 0 && k <= this.n0; }
  _a(i, j) { // 一升に要る材
    const { W, M } = this.K, H = this.t.H, P = new Float32Array(W * W), R = new Float32Array(W * W), k0 = 640 / 65535; for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) { const x = Math.min(2560, Math.max(0, i * 16 - M + u)), z = Math.min(2560, Math.max(0, j * 16 - M + v)), k = z * 2561 + x; P[v * W + u] = H[k] * k0 - 64; R[v * W + u] = (this.path?.at(k) ?? 0) / 255; }
    let D = null; const d = this.t.dan?.D; if (d) { D = new Uint8Array(13 * 13 * 2); let any = 0; for (let v = 0; v < 13; v++) for (let u = 0; u < 13; u++) { const x = Math.min(1280, Math.max(0, i * 8 - 2 + u)), z = Math.min(1280, Math.max(0, j * 8 - 2 + v)), k = (z * 1281 + x) * 2, o = (v * 13 + u) * 2; any |= D[o] = d[k]; any |= D[o + 1] = d[k + 1]; } if (!any) D = null; }
    const N = new Uint8Array(9); let a = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (i + u >= 0 && j + v >= 0 && i + u < 160 && j + v < 160 && this.koi(i + u, j + v)) { N[(v + 1) * 3 + u + 1] = 1; a = 1; } return [P, R, D, i * 32 - HALF, j * 32 - HALF, a ? N : null]; }
  _put(id, d) { const t = this.t; let s = this.L.get(id); if (!s) { s = this.free.pop(); if (!s) return; this.L.set(id, s); } t.sashikae(id, s, d); }
  want(x, z, r, nai) { /* nai：まだ無い升だけ */ const o = [], a = Math.max(0, Math.floor((x - r + HALF) / 32)), b = Math.min(159, Math.floor((x + r + HALF) / 32)), c = Math.max(0, Math.floor((z - r + HALF) / 32)), e = Math.min(159, Math.floor((z + r + HALF) / 32)); for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) { const X = i * 32 - HALF, Z = j * 32 - HALF, d = Math.hypot(Math.max(X - x, 0, x - X - 32), Math.max(Z - z, 0, z - Z - 32)); if (d < r && !(nai && !this._nai(j * 160 + i)) && !this.koi(i, j)) o.push([d, j * 160 + i]); } return o.sort((p, q) => p[0] - q[0]); }
  /** 着く時：足もとの分を、待たせずに刻む */
  sugu(x, z, r = 58) { this._sute(x, z); for (const [, id] of this.want(x, z, r)) if (!this.L.has(id)) { const j = id / 160 | 0, i = id % 160; this._put(id, this.K.kizamu(...this._a(i, j))); } }
  _sute(x, z) { for (const [id, s] of this.L) { const X = id % 160 * 32 - HALF + 16, Z = (id / 160 | 0) * 32 - HALF + 16; if (Math.hypot(X - x, Z - z) > RR + 52) { this.L.delete(id); this.free.push(s); this.t.hazusu(id); } } }
  /** 本物の高さが届いた時は、全部刻み直す（差し替わるまでは前の升のまま） */
  furui() { this.sei++; this.mi.clear(); this.wait.length = 0; this.old = new Set(this.L.keys()); }
  _nai(id) { if (this.L.has(id) && !this.old?.has(id) || this.mi.has(id)) return false; for (let i = 0, W = this.wait; i < W.length; i++) if (W[i].id === id) return false; return true; }
  tick(x, z) {
    const w = this.wait.shift(); if (w) { this.old?.delete(w.id); this._put(w.id, w); } if (this.mi.size > 2 || (this.f = (this.f ?? 0) + 1) % 2 && !this.old?.size) return; this._sute(x, z);
    for (const [, id] of this.want(x, z, RR + 4, 1)) { const a = this._a(id % 160, id / 160 | 0); if (this.w) { this.mi.set(id, 1); this.w.postMessage({ id, sei: this.sei, a }); if (this.mi.size > 2) return; } else { this.old?.delete(id); this._put(id, this.K.kizamu(...a)); return; } }
  }
}
