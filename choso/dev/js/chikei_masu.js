// 地形の升を選ぶ助け：升ごとの一番低い所と高い所、手前の地形の陰に丸ごと隠れるか（docs/81 §63）
//  地平：主人公の目のまわりを N に割り、手前から置いた升が必ず塞ぐ高さ（傾き＝高さ÷遠さ）を覚える。奥の升の一番高い所が、触れる全部の割れ目でそれより低ければ、一画素も写らない
//  物の陰（docs/88 §71）：塞ぐ升を遠さの段ごとにも覚え、物より手前に丸ごと在る升だけで比べる。判定はそのコマの目と地形で行うので、遅れて欠ける事は無い
//  塞ぐ側は「升が必ずそこまでは在る」低い方、隠れる側は「そこより上には無い」高い方だけを使うので、写る物を外すことは無い。順番は四分木の手前から（terrain.js の select）
const DN = [12, 20, 32, 48, 72, 108, 160, 240, 360, 540, 810, 1215, 1820, 2730]; /* 遠さの段（m） */ export const KAGE = { m: null }; /* 今のコマの地平。描く入口（habuku.js）が見る */
const HALF = 2560, N = 1024, K = 640 / 65535, YB = -64, { min, max, abs, floor, ceil, hypot } = Math;
export class Masu {
  constructor(t) { this.t = t; this.H = new Float32Array(N); this.T = new Float32Array(N * DN.length); this.S = []; this.lo = this.hi = this.p0 = this.p1 = this.d = this.f = 0; this.furui(); }
  /** 2m の高さが入れ替わった */
  furui() { (this.C ??= new Float32Array(102400 * 2)).fill(NaN); this.M = null; }
  /** 刻んだ升の置き場 s の中身が替わった */
  kae(s) { this.S[s] = null; }
  // 16m 四方の、2m の目の最低と最高
  _c16(i, j) { const C = this.C, o = (j * 320 + i) * 2; if (C[o] === C[o]) return o; const H = this.t.H; let a = 65535, b = 0; for (let v = 0; v < 9; v++) for (let u = 0, k = (j * 8 + v) * 2561 + i * 8; u < 9; u++, k++) { const h = H[k]; if (h < a) a = h; if (h > b) b = h; } C[o] = a * K + YB; C[o + 1] = b * K + YB; return o; }
  // 64m から上は、四分木の最低と最高に、作り込んだ升の分を足した物
  _mm() { const { Q, F, fm } = this.t; return this.M = Q.map((q, l) => { const r = { n: q.n, mn: Float32Array.from(q.mn), mx: Float32Array.from(q.mx) }; for (let j = 0; j < 160; j++) for (let i = 0; i < 160; i++) { const k = F.I[j * 160 + i]; if (!k || k > F.n) continue; const o = (k - 1) * 10, c = (j >> l + 1) * q.n + (i >> l + 1); r.mn[c] = min(r.mn[c], fm[o]); r.mx[c] = max(r.mx[c], fm[o + 1]); } return r; }); }
  // 刻んだ升（32m、0.5m の目）の、4m 四方ごとの最低と最高
  _s(s) { const F = this.t.F, H = F.H, o = ((s - 1) / 31 | 0) * 65 * F.w + (s - 1) % 31 * 65, r = new Float32Array(128); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { let a = 65535, b = 0; for (let v = 0; v < 9; v++) for (let u = 0, k = o + (j * 8 + v) * F.w + i * 8; u < 9; u++, k++) { const h = H[k]; if (h < a) a = h; if (h > b) b = h; } r[(j * 8 + i) * 2] = a * K + YB; r[(j * 8 + i) * 2 + 1] = b * K + YB; } return this.S[s] = r; }
  /** 升（左上 x,z・幅 w・段 l）の lo・hi・目からの近さ d と遠さ f */
  hakaru(x, z, w, l, c) {
    const t = this.t, F = t.F, X = x + HALF, Z = z + HALF; { const a = x - c.x, b = a + w, e = z - c.z, g = e + w, dx = a > 0 ? a : b < 0 ? -b : 0, dz = e > 0 ? e : g < 0 ? -g : 0, fx = max(abs(a), abs(b)), fz = max(abs(e), abs(g)); this.d = Math.sqrt(dx * dx + dz * dz); this.f = Math.sqrt(fx * fx + fz * fz); }
    let a = 1e9, b = -1e9; if (l > 1) { const m = (this.M ?? this._mm())[l - 2], k = (Z / w | 0) * m.n + (X / w | 0); a = m.mn[k]; b = m.mx[k]; }
    else {
      const k = F.I[(Z >> 5) * 160 + (X >> 5)], o = (k - 1) * 10; let ara = l >= 0 || !k || k > F.n && this.f > 77; /* 刻んだ升は 78m から先で、2m の面へ溶ける */
      if (l < 0 && k) { const s = this.S[k] ?? this._s(k), n = w >> 2, u = (X & 31) >> 2, v = (Z & 31) >> 2; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = ((v + j) * 8 + u + i) * 2; if (s[q] < a) a = s[q]; if (s[q + 1] > b) b = s[q + 1]; } }
      else if (k) { const q = l ? 0 : 2 + ((Z >> 4 & 1) * 2 + (X >> 4 & 1)) * 2; a = t.fm[o + q]; b = t.fm[o + q + 1]; }
      if (ara) { const n = l > 0 ? 2 : 1, C = this.C, dn = t.dan && this.d < 152; /* 段と溝（dan.js）の足し引き */ let a1 = 1e9, b1 = -1e9; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = this._c16((X >> 4) + i, (Z >> 4) + j); if (C[q] < a1) a1 = C[q]; if (C[q + 1] > b1) b1 = C[q + 1]; } if (dn) { a1 -= 1.9; b1 += .75; } a = min(a, a1); b = max(b, b1); }
    }
    this.lo = a - .03; this.hi = b + .03;
  }
  /** 新しい一コマ。tate：陰で外してよいか（目が地面の中・すれすれの時は外さない。裏の面は塞がないため） */
  hajime(cam, tate) { const e = cam.matrixWorld.elements, l = hypot(e[0], e[2]) || 1; this.rx = e[0] / l; this.rz = e[2] / l; this.c = cam.position; this.on = tate && hypot(e[0], e[2]) > .5; KAGE.m = null; if (this.on) { this.H.fill(-1e9); this.T.fill(-1e9); } }
  /** 升を全部置いた後：手前の段の分を、奥の段へ重ねる */
  shime(cam) { if (!this.on) return; const T = this.T; for (let i = N, n = T.length; i < n; i++) if (T[i] < T[i - N]) T[i] = T[i - N]; this.cam = cam; this.ex = this.c.x; this.ey = this.c.y; this.ez = this.c.z; KAGE.m = this; }
  /** 横の丸（x,z・半径 r）で一番上が y の物が、手前の地形の陰に丸ごと隠れるか */
  mono(x, y, z, r) {
    const X = x - this.ex, Z = z - this.ez, D = Math.sqrt(X * X + Z * Z), d = D - r; if (d < DN[0]) return false; let k = DN.length - 1; while (DN[k] > d) k--;
    const a = (X * this.rx + Z * this.rz) / D, b = (X * this.rz - Z * this.rx) / D, t = min(1, r / D + .004), q = Math.sqrt(1 - t * t); /* 丸の左右の縁の向き */ const a0 = a * q - b * t, b0 = b * q + a * t, a1 = a * q + b * t, b1 = b * q - a * t; if (b0 <= 0 && b1 <= 0 && b <= 0) return false; const P = (a, b) => { let p = a / (abs(a) + abs(b) + 1e-9); if (b < 0) p = a >= 0 ? 2 - p : -2 - p; return p; }; let p0 = P(a0, b0), p1 = P(a1, b1); if (p0 > p1) { const w = p0; p0 = p1; p1 = w; } if (p1 - p0 > 1.99) return false;
    const h = y - this.ey, s = h / (h > 0 ? d : D + r) + 1e-4, T = this.T, o = k * N; for (let i = max(0, floor((p0 + 2) * N / 4 - .001)), e = min(N - 1, floor((p1 + 2) * N / 4 + .001)); i <= e; i++) if (T[o + i] < s) return false; return true;
  }
  // 升が占める向き。真後ろをまたぐ・目を含む升は false
  _muki(x, z, w) { if (this.d < 1e-3) return false; const c = this.c, rx = this.rx, rz = this.rz; let p0 = 9, p1 = -9; for (let q = 0; q < 4; q++) { const X = x + (q & 1) * w - c.x, Z = z + (q >> 1) * w - c.z, a = X * rx + Z * rz, b = X * rz - Z * rx; let p = a / (abs(a) + abs(b) + 1e-9); if (b < 0) p = a >= 0 ? 2 - p : -2 - p; if (p < p0) p0 = p; if (p > p1) p1 = p; } if (p1 - p0 > 1.99) return false; this.p0 = (p0 + 2) * N / 4; this.p1 = (p1 + 2) * N / 4; return true; }
  /** 陰に丸ごと隠れるか（hakaru の後に）。hi を足した分だけ余らせる */
  kakure(x, z, w, yo = 0) { if (!this.on) return false; this.mk = this._muki(x, z, w); if (!this.mk) return false; const H = this.H, h = this.hi + yo - this.c.y, s = h / (h > 0 ? this.d : this.f) + 1e-5; for (let b = max(0, floor(this.p0 - .001)), e = min(N - 1, floor(this.p1 + .001)); b <= e; b++) if (H[b] < s) return false; return true; }
  /** 置いた升で塞ぐ（kakure の後に） */
  fusagu() { if (!this.on || !this.mk || this.d < 1.5) return; const H = this.H, h = this.lo - this.c.y, s = h / (h > 0 ? this.f : this.d); let k = 0; while (k < DN.length && DN[k] < this.f) k++; const T = this.T, o = k < DN.length ? k * N : -1; for (let b = ceil(this.p0 + .001), e = floor(this.p1 - .001); b < e; b++) { if (H[b] < s) H[b] = s; if (o >= 0 && T[o + b] < s) T[o + b] = s; } }
}
