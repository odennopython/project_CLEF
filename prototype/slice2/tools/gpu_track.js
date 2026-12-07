// WebGL2 の資源の確保を横取りして、生きている GPU メモリ（テクスチャ・レンダーバッファ）を数える（docs/78 §44）。
// open(b, w, h, dpr, q, { init: GPU_INIT }) で差し込み、page.evaluate(() => window.__gpu.sum()) で { liveMB, peakMB, top:[…] } を得る。
// 数え方：texStorage2D／texImage2D／compressedTexImage2D／renderbufferStorage(Multisample) の確保量を、形式ごとの 1 画素あたりのバイト数で足し、delete で引く。
//   ドライバの内部の余分（整列・MSAA の解決用の複製）は含まない＝実機の値より小さめに出る。比べる用（前後の差・内訳）であって、実機の絶対値ではない。
function GPU_INIT() {
  const G = window.__gpu = { live: 0, peak: 0, tex: new Map(), rb: new Map(), log: [] };
  const BPP = {}; const gl2 = WebGL2RenderingContext;
  const set = (names, b) => names.forEach((n) => { if (gl2[n] !== undefined) BPP[gl2[n]] = b; });
  set(['R8', 'R8_SNORM', 'STENCIL_INDEX8'], 1); set(['RG8', 'R16F', 'DEPTH_COMPONENT16', 'RGB565', 'RGBA4', 'RGB5_A1'], 2); set(['RGB8'], 3);
  set(['RGBA8', 'SRGB8_ALPHA8', 'SRGB8', 'DEPTH_COMPONENT24', 'DEPTH_COMPONENT32F', 'DEPTH24_STENCIL8', 'R32F', 'RG16F', 'R11F_G11F_B10F', 'RGB10_A2', 'RGB9_E5'], 4);
  set(['RGBA16F', 'RG32F', 'DEPTH32F_STENCIL8'], 8); set(['RGBA32F'], 16); set(['RGB16F'], 6);
  const bppOf = (f) => (f === 33776 || f === 33777 || f === 37492 || f === 37493 ? 0.5 : (f >= 33776 && f <= 33779) || (f >= 36492 && f <= 36495) || (f >= 37488 && f <= 37497) || (f >= 37808 && f <= 37853) ? 1 : BPP[f] || 4);   // 圧縮（BC・ETC2・ASTC 4x4 など）は 1 画素 1 バイト（BC1・ETC2 RGB は 0.5）
  const NAME = {}; for (const k in gl2) if (typeof gl2[k] === 'number' && !(gl2[k] in NAME) && /^(R8|RG8|RGB8|RGBA8|SRGB8_ALPHA8|RGBA16F|RGBA32F|R16F|RG16F|R11F_G11F_B10F|DEPTH_COMPONENT\d+F?|DEPTH24_STENCIL8|RGB10_A2|RGB16F)$/.test(k)) NAME[gl2[k]] = k;
  const add = (map, key, bytes, info) => { const old = map.get(key); if (old) G.live -= old.bytes; map.set(key, Object.assign({}, info, { bytes })); G.live += bytes; if (G.live > G.peak) G.peak = G.live; };
  const mipBytes = (w, h, levels, f) => { let t = 0; for (let i = 0; i < levels; i++) { t += Math.max(1, w >> i) * Math.max(1, h >> i) * bppOf(f); } return t; };
  const P = WebGL2RenderingContext.prototype;
  const bound = new WeakMap();   // gl → { t: {target: tex}, rb: rb }
  const st = (gl) => { let s = bound.get(gl); if (!s) bound.set(gl, s = { t: {}, rb: null, u: 0x84C0, get tt() { return this; } }); return s; };
  const TB = (gl, target) => st(gl).t[st(gl).u + ':' + target];   // テクスチャユニットごとの束縛
  const wrap = (name, fn) => { const o = P[name]; P[name] = function () { try { fn.call(this, ...arguments); } catch (e) { /* 数え損なっても遊びを止めない */ } return o.apply(this, arguments); }; };
  wrap('activeTexture', function (u) { st(this).u = u; });
  wrap('bindTexture', function (target, tex) { st(this).t[st(this).u + ':' + target] = tex; });
  wrap('bindRenderbuffer', function (target, rb) { st(this).rb = rb; });
  wrap('texStorage2D', function (target, levels, f, w, h) { const t = TB(this, target); if (t) add(G.tex, t, mipBytes(w, h, levels, f), { w, h, levels, f: NAME[f] || f, kind: 'tex' }); });
  wrap('texImage2D', function (target, level, f, w, h) { const t = TB(this, target); if (!t || typeof w !== 'number' || typeof h !== 'number') { if (t && w && w.width) { const o = G.tex.get(t) || { bytes: 0, w: w.width, h: w.height, levels: 0, f: NAME[f] || f, kind: 'tex' }; add(G.tex, t, o.bytes + w.width * w.height * bppOf(f) * (level ? 1 : 1), o); } return; } const o = G.tex.get(t) || { bytes: 0, w, h, levels: 0, f: NAME[f] || f, kind: 'tex' }; o.levels++; add(G.tex, t, o.bytes + w * h * bppOf(f), o); });
  wrap('compressedTexImage2D', function (target, level, f, w, h, border, data) { const t = TB(this, target); if (!t) return; const n = (data && data.byteLength) || (typeof border === 'number' ? border : 0); const o = G.tex.get(t) || { bytes: 0, w, h, levels: 0, f: 'compressed:' + f, kind: 'ktx' }; o.levels++; add(G.tex, t, o.bytes + n, o); });
  wrap('renderbufferStorage', function (target, f, w, h) { const r = st(this).rb; if (r) add(G.rb, r, w * h * bppOf(f), { w, h, samples: 0, f: NAME[f] || f, kind: 'rb' }); });
  wrap('renderbufferStorageMultisample', function (target, s, f, w, h) { const r = st(this).rb; if (r) add(G.rb, r, w * h * bppOf(f) * Math.max(1, s), { w, h, samples: s, f: NAME[f] || f, kind: 'rb' }); });
  wrap('deleteTexture', function (t) { const o = G.tex.get(t); if (o) { G.live -= o.bytes; G.tex.delete(t); } });
  wrap('deleteRenderbuffer', function (r) { const o = G.rb.get(r); if (o) { G.live -= o.bytes; G.rb.delete(r); } });
  G.sum = (n = 14) => { const all = [...G.tex.values(), ...G.rb.values()].sort((a, b) => b.bytes - a.bytes); return { liveMB: +(G.live / 1048576).toFixed(1), peakMB: +(G.peak / 1048576).toFixed(1), count: all.length, top: all.slice(0, n).map((o) => `${o.kind} ${o.w}x${o.h}${o.samples ? 'x' + o.samples + 'msaa' : ''}${o.levels > 1 ? ' mip' + o.levels : ''} ${o.f} ${(o.bytes / 1048576).toFixed(2)}MB`) }; };
}
module.exports = { GPU_INIT };
