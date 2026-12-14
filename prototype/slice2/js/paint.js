// 密度の案 (A)：canvas の手続きで「描いた」質感を作る。塗りむら・雨染み・汚れ・窓の中・看板の文字。
// 色（albedo）と発光（emission）を同じ座標で2枚に描き、RGBA（A＝発光）の1枚にまとめる。
import * as THREE from 'three';

export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hsl = (h, s, l, a = 1) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`;
export const JP = "'Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic','Noto Sans JP','IPAGothic','IPAPGothic',sans-serif";
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// Pair.texture と同じ設定の絵（焼いた画素から作る時も同じ物にする。docs/156 §19.11）
export function pairTex(u8, W, H) { const t = new THREE.DataTexture(u8, W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  t.userData.bytes = W * H * 4 * 1.333; return t; }
// 2枚組の描画先（色と発光）。座標はメートル、y は上から下
export class Pair {
  constructor(W, H) { this.W = W; this.H = H; this.c = canvas(W, H); this.ec = canvas(W, H); this.a = this.c.getContext('2d'); this.e = this.ec.getContext('2d'); this.e.fillStyle = '#000'; this.e.fillRect(0, 0, W, H); }
  cell(x, y, w, h, wm, hm) { for (const g of [this.a, this.e]) { g.restore(); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.setTransform(w / wm, 0, 0, h / hm, x, y); } }
  end() { for (const g of [this.a, this.e]) { g.restore(); g.save(); } }
  texture() {
    const A = this.a.getImageData(0, 0, this.W, this.H).data, E = this.e.getImageData(0, 0, this.W, this.H).data;
    for (let i = 0; i < A.length; i += 4) A[i + 3] = E[i];
    return pairTex(new Uint8Array(A.buffer), this.W, this.H);
  }
}

// ---- 描きの部品 ----
// 塗りむら・雨染み・裾の汚れ・筆の跡（どの壁にも掛ける）
export function grunge(g, r, x, y, w, h, o = {}) {
  const k = o.k ?? 1;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < 46 * k; i++) {   // 大きなむら
    const cx = x + r() * w, cy = y + r() * h, rad = (0.3 + r() * 1.6);
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); const dark = r() < 0.55;
    const col = dark ? `${20 + r() * 30 | 0},${22 + r() * 30 | 0},${50 + r() * 40 | 0}` : `${255},${235 + r() * 20 | 0},${200 + r() * 40 | 0}`;
    gr.addColorStop(0, `rgba(${col},${0.05 + r() * 0.08})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  const n = (o.strokes ?? 900) * k * (w * h / 50);   // 筆の跡
  for (let i = 0; i < n; i++) {
    const sx = x + r() * w, sy = y + r() * h, len = 0.08 + r() * 0.5, v = r() < 0.5;
    g.strokeStyle = r() < 0.5 ? `rgba(255,245,225,${0.02 + r() * 0.05})` : `rgba(18,20,50,${0.02 + r() * 0.05})`; g.lineWidth = 0.01 + r() * 0.045;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (v ? (r() - 0.5) * 0.04 : len), sy + (v ? len : (r() - 0.5) * 0.04)); g.stroke();
  }
  for (let i = 0; i < (o.streaks ?? 26) * k; i++) {   // 上端からの雨だれ
    const sx = x + r() * w, len = h * (0.08 + r() * r() * 0.6), ww = 0.015 + r() * 0.09;
    const gr = g.createLinearGradient(0, y, 0, y + len); const al = 0.10 + r() * 0.16;
    gr.addColorStop(0, `rgba(30,28,48,${al})`); gr.addColorStop(1, 'rgba(30,28,48,0)'); g.fillStyle = gr; g.fillRect(sx, y, ww, len);
  }
  if (o.base !== false) {   // 裾のはね汚れ
    const gr = g.createLinearGradient(0, y + h, 0, y + h - 0.9); gr.addColorStop(0, 'rgba(28,26,40,0.42)'); gr.addColorStop(0.4, 'rgba(40,36,48,0.14)'); gr.addColorStop(1, 'rgba(40,36,48,0)');
    g.fillStyle = gr; g.fillRect(x, y + h - 0.9, w, 0.9);
    for (let i = 0; i < 60 * k; i++) { g.fillStyle = `rgba(25,24,36,${0.05 + r() * 0.12})`; const bw = 0.05 + r() * 0.3; g.fillRect(x + r() * w, y + h - r() * r() * 0.5, bw, 0.03 + r() * 0.12); }
  }
  const tg = g.createLinearGradient(0, y, 0, y + h); tg.addColorStop(0, 'rgba(255,240,235,0.07)'); tg.addColorStop(1, 'rgba(10,10,40,0.10)'); g.fillStyle = tg; g.fillRect(x, y, w, h);
  g.restore();
}
// 雨染み（窓台・看板の下の角から垂れる）
export function drip(g, r, x, y, len, w = 0.05, al = 0.3) {
  const gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, `rgba(26,24,40,${al})`); gr.addColorStop(1, 'rgba(26,24,40,0)');
  g.fillStyle = gr; g.fillRect(x - w / 2, y, w, len);
}
export function wallPattern(g, r, type, x, y, w, h, base) {
  g.fillStyle = base; g.fillRect(x, y, w, h);
  if (type === 'siding') { for (let yy = y; yy < y + h; yy += 0.16) { g.fillStyle = 'rgba(15,15,40,0.22)'; g.fillRect(x, yy, w, 0.018); g.fillStyle = 'rgba(255,250,240,0.10)'; g.fillRect(x, yy + 0.018, w, 0.02); } }
  else if (type === 'tile') { const tw = 0.24, th = 0.075;
    for (let yy = y, j = 0; yy < y + h; yy += th, j++) for (let xx = x - (j % 2) * tw / 2; xx < x + w; xx += tw) {
      const v = r(); g.fillStyle = v < 0.5 ? `rgba(255,240,220,${v * 0.16})` : `rgba(20,16,40,${(v - 0.5) * 0.22})`; g.fillRect(xx + 0.006, yy + 0.006, tw - 0.012, th - 0.012); }
    g.fillStyle = 'rgba(20,18,30,0.0)'; }
  else if (type === 'wood') { for (let xx = x; xx < x + w; xx += 0.13 + r() * 0.03) { g.fillStyle = `rgba(10,8,14,${0.25 + r() * 0.2})`; g.fillRect(xx, y, 0.014, h); const v = r(); g.fillStyle = v < 0.5 ? `rgba(255,220,180,${v * 0.10})` : `rgba(10,8,20,${(v - 0.5) * 0.3})`; g.fillRect(xx + 0.014, y, 0.12, h); }
    for (let yy = y + 1.2; yy < y + h; yy += 1.8) { g.fillStyle = 'rgba(10,8,14,0.35)'; g.fillRect(x, yy, w, 0.02); } }
  else if (type === 'concrete') { for (let yy = y; yy < y + h; yy += 0.9) { g.fillStyle = 'rgba(20,20,36,0.20)'; g.fillRect(x, yy, w, 0.012); }
    for (let xx = x; xx < x + w; xx += 1.8) { g.fillStyle = 'rgba(20,20,36,0.20)'; g.fillRect(xx, y, 0.012, h); for (let yy = y + 0.25; yy < y + h; yy += 0.45) for (const ox of [0.3, 0.9, 1.5]) { g.fillStyle = 'rgba(20,20,36,0.35)'; g.beginPath(); g.arc(xx + ox, yy, 0.016, 0, 7); g.fill(); } } }
  else if (type === 'tin') { for (let xx = x; xx < x + w; xx += 0.076) { g.fillStyle = 'rgba(255,250,240,0.13)'; g.fillRect(xx, y, 0.03, h); g.fillStyle = 'rgba(10,10,30,0.20)'; g.fillRect(xx + 0.045, y, 0.025, h); }
    for (let i = 0; i < 30; i++) { const rx = x + r() * w, ry = y + r() * h, rr = 0.1 + r() * 0.5; const gr = g.createRadialGradient(rx, ry, 0, rx, ry, rr); gr.addColorStop(0, `rgba(150,70,30,${0.25 + r() * 0.3})`); gr.addColorStop(1, 'rgba(150,70,30,0)'); g.fillStyle = gr; g.fillRect(rx - rr, ry - rr, rr * 2, rr * 2); } }
  else if (type === 'block') { const bw = 0.4, bh = 0.2; for (let yy = y, j = 0; yy < y + h; yy += bh, j++) for (let xx = x - (j % 2) * bw / 2; xx < x + w; xx += bw) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(255,245,235,${v * 0.14})` : `rgba(20,18,40,${(v - 0.5) * 0.25})`; g.fillRect(xx + 0.008, yy + 0.008, bw - 0.016, bh - 0.016); g.fillStyle = 'rgba(16,16,30,0.28)'; g.fillRect(xx, yy, bw, 0.008); g.fillRect(xx, yy, 0.008, bh); } }
}

// 窓：枠・ガラス（灯った部屋の中／空の映り）・カーテン・桟・窓台・雨染み
export function windowAt(P, r, x, y, w, h, o = {}) {
  const g = P.a, e = P.e, lit = o.lit ?? (r() < 0.4), fr = o.frame ?? (r() < 0.5 ? '#d9dbe0' : '#4a4038');
  g.fillStyle = 'rgba(12,12,30,0.45)'; g.fillRect(x - 0.05, y - 0.03, w + 0.10, h + 0.12);     // 落ち影
  g.fillStyle = fr; g.fillRect(x - 0.045, y - 0.045, w + 0.09, h + 0.09);
  const gg = g.createLinearGradient(0, y, 0, y + h);
  if (lit) { const hue = 30 + r() * 16; gg.addColorStop(0, hsl(hue + 6, 95, 80)); gg.addColorStop(0.5, hsl(hue, 92, 68)); gg.addColorStop(1, hsl(hue - 8, 80, 52)); }
  else { gg.addColorStop(0, '#31466f'); gg.addColorStop(0.55, '#7a6f96'); gg.addColorStop(1, '#c48f93'); }
  g.fillStyle = gg; g.fillRect(x, y, w, h);
  e.fillStyle = lit ? '#fff' : '#2a2a2a'; e.fillRect(x, y, w, h);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); e.save(); e.beginPath(); e.rect(x, y, w, h); e.clip();
  if (lit) {
    // 部屋の中：天井の灯り、棚、家具の影、人影（まれに）
    const lx = x + w * (0.3 + r() * 0.4), ly = y + h * 0.12; const lg = g.createRadialGradient(lx, ly, 0, lx, ly, w * 0.6); lg.addColorStop(0, 'rgba(255,255,235,0.9)'); lg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = lg; g.fillRect(x, y, w, h);
    const nf = 2 + (r() * 3 | 0);
    for (let i = 0; i < nf; i++) { const fw = w * (0.12 + r() * 0.25), fh = h * (0.2 + r() * 0.45), fx = x + r() * (w - fw); g.fillStyle = hsl(18 + r() * 20, 45, 24 + r() * 14, 0.75); g.fillRect(fx, y + h - fh, fw, fh); e.fillStyle = 'rgba(0,0,0,0.6)'; e.fillRect(fx, y + h - fh, fw, fh);
      if (r() < 0.6) for (let s = 1; s < 4; s++) { g.fillStyle = hsl(r() * 360, 50, 55, 0.7); g.fillRect(fx + 0.02, y + h - fh + s * fh / 4, fw - 0.04, 0.05); } }
    if (r() < 0.25) { const px = x + w * (0.25 + r() * 0.5), ph = h * 0.5; g.fillStyle = 'rgba(40,24,30,0.8)'; g.beginPath(); g.arc(px, y + h - ph, 0.11, 0, 7); g.fill(); g.fillRect(px - 0.17, y + h - ph + 0.1, 0.34, ph); e.fillStyle = 'rgba(0,0,0,0.7)'; e.fillRect(px - 0.17, y + h - ph - 0.1, 0.34, ph + 0.1); }
  } else {
    // 空の映り：斜めの明るい筋と、薄く見える室内のカーテン
    for (let i = 0; i < 3; i++) { const sx = x + r() * w; g.fillStyle = `rgba(255,225,215,${0.06 + r() * 0.10})`; g.beginPath(); g.moveTo(sx, y); g.lineTo(sx + w * 0.25, y); g.lineTo(sx - h * 0.3 + w * 0.25, y + h); g.lineTo(sx - h * 0.3, y + h); g.fill(); }
    if (r() < 0.3) { const cg = g.createLinearGradient(0, y, 0, y + h * 0.5); cg.addColorStop(0, 'rgba(255,170,120,0.55)'); cg.addColorStop(1, 'rgba(255,170,120,0)'); g.fillStyle = cg; g.fillRect(x, y, w, h * 0.5); e.fillStyle = 'rgba(255,255,255,0.35)'; e.fillRect(x, y, w, h * 0.25); }  // 夕日の照り返し
  }
  // カーテン
  const ct = o.curtain ?? r();
  if (ct < 0.75) { const cw = w * (ct < 0.25 ? 0.5 : 0.16 + r() * 0.2), ch = hsl(20 + r() * 200, 22, lit ? 80 : 46, lit ? 0.72 : 0.6);
    for (const side of [0, 1]) { const cx = side ? x + w - cw : x; g.fillStyle = ch; g.fillRect(cx, y, cw, h); e.fillStyle = 'rgba(0,0,0,0.38)'; e.fillRect(cx, y, cw, h);
      for (let fx = cx; fx < cx + cw; fx += 0.055) { g.fillStyle = `rgba(20,20,50,${0.08 + r() * 0.14})`; g.fillRect(fx, y, 0.018, h); } } }
  g.restore(); e.restore();
  // 桟
  const mul = o.mull ?? 2; g.fillStyle = fr; e.fillStyle = '#000';
  for (let i = 1; i < mul; i++) { g.fillRect(x + w * i / mul - 0.02, y, 0.04, h); e.fillRect(x + w * i / mul - 0.02, y, 0.04, h); }
  if (o.transom) { g.fillRect(x, y + h * 0.28, w, 0.035); e.fillRect(x, y + h * 0.28, w, 0.035); }
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - 0.045, y - 0.045, w + 0.09, 0.012);
  // 窓台と雨染み
  g.fillStyle = '#c9c6c8'; g.fillRect(x - 0.09, y + h + 0.045, w + 0.18, 0.05); g.fillStyle = 'rgba(10,10,30,0.35)'; g.fillRect(x - 0.09, y + h + 0.095, w + 0.18, 0.03);
  drip(g, r, x - 0.07, y + h + 0.1, 0.5 + r() * 1.0, 0.05, 0.34); drip(g, r, x + w + 0.07, y + h + 0.1, 0.4 + r() * 1.1, 0.05, 0.34);
  for (let i = 0; i < 3; i++) drip(g, r, x + r() * w, y + h + 0.1, 0.15 + r() * 0.5, 0.02 + r() * 0.03, 0.14);
}
export function acUnit(g, r, x, y, s = 1) {  // 室外機
  const w = 0.78 * s, h = 0.55 * s; g.fillStyle = 'rgba(10,10,30,0.4)'; g.fillRect(x + 0.03, y + 0.03, w, h + 0.04);
  g.fillStyle = '#cfcdc6'; g.fillRect(x, y, w, h); g.fillStyle = '#8f8d8a'; g.beginPath(); g.arc(x + w * 0.36, y + h * 0.5, h * 0.40, 0, 7); g.fill();
  g.strokeStyle = '#55555c'; g.lineWidth = 0.012; for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(x + w * 0.36, y + h * 0.5, h * 0.40 * i / 6, 0, 7); g.stroke(); }
  g.fillStyle = '#9c9a96'; for (let i = 0; i < 7; i++) g.fillRect(x + w * 0.74, y + h * (0.14 + i * 0.105), w * 0.2, 0.012);
  g.fillStyle = 'rgba(90,60,40,0.35)'; g.fillRect(x, y + h - 0.05, w, 0.05); drip(g, r, x + w * 0.2, y + h, 0.5, 0.08, 0.25);
}
export function pipe(g, x, y0, y1, col = '#b9b6b0', w = 0.07) { g.fillStyle = 'rgba(10,10,30,0.3)'; g.fillRect(x + w * 0.5, y0, w * 0.8, y1 - y0); g.fillStyle = col; g.fillRect(x, y0, w, y1 - y0); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + w * 0.15, y0, w * 0.2, y1 - y0); for (let y = y0 + 0.4; y < y1; y += 1.1) { g.fillStyle = 'rgba(40,40,50,0.6)'; g.fillRect(x - 0.012, y, w + 0.024, 0.035); } }
export function signText(P, text, x, y, w, h, o = {}) {   // 看板（横）。o.lit で内照式
  const g = P.a, e = P.e; g.fillStyle = 'rgba(10,10,30,0.4)'; g.fillRect(x, y + 0.03, w, h + 0.03);
  g.fillStyle = o.bg ?? '#f1ece0'; g.fillRect(x, y, w, h);
  if (o.lit) { e.fillStyle = `rgba(255,255,255,${o.lit})`; e.fillRect(x, y, w, h); }
  g.strokeStyle = o.rim ?? 'rgba(30,30,40,0.6)'; g.lineWidth = 0.025; g.strokeRect(x, y, w, h);
  g.fillStyle = o.fg ?? '#1d2a55'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = [...text].length; let fs = Math.min(h * 0.72, (w * 0.9) / n);
  g.font = `${o.weight ?? 800} ${fs}px ${JP}`;
  if (o.vertical) { fs = Math.min(w * 0.72, (h * 0.92) / n); g.font = `${o.weight ?? 800} ${fs}px ${JP}`; [...text].forEach((ch, i) => g.fillText(ch, x + w / 2, y + h * (i + 0.5) / n)); }
  else { const sp = (w * 0.9) / n; [...text].forEach((ch, i) => g.fillText(ch, x + w * 0.05 + sp * (i + 0.5), y + h / 2 + fs * 0.04)); }
  if (o.sub) { g.font = `600 ${h * 0.16}px ${JP}`; g.fillStyle = o.subc ?? '#b0463a'; g.fillText(o.sub, x + w / 2, y + h * 0.9); }
}
export function door(P, r, x, y, w, h, col) {
  const g = P.a; g.fillStyle = 'rgba(10,10,30,0.5)'; g.fillRect(x - 0.06, y - 0.06, w + 0.12, h + 0.06);
  g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 0.06, y + 0.08, w - 0.12, h * 0.42); g.fillStyle = 'rgba(0,0,20,0.18)'; g.fillRect(x + 0.06, y + h * 0.55, w - 0.12, h * 0.38);
  const gw = w * 0.22; g.fillStyle = '#f4d59a'; g.fillRect(x + w * 0.62, y + 0.15, gw, h * 0.6); P.e.fillStyle = 'rgba(255,255,255,0.7)'; P.e.fillRect(x + w * 0.62, y + 0.15, gw, h * 0.6);   // 明かり取り
  g.fillStyle = '#d8d2c4'; g.fillRect(x + 0.08, y + h * 0.5, 0.035, 0.22);
}
