// eyepaint.js：飆の世界・案 A「眼の中の浮き街」の絵の地図（docs/150 §19、docs/173）。2048×1024、512² の升 8 つ。
//   遊びの中では描かない（その場で描くと S6 の地図で 170〜220ms＝docs/173 §1）。tools/eye_bake.js が前もって assets/eye/atlas.webp に焼く。
//   升：0 舗装（割れ・剥げた白線・継ぎ）、1 枕木と砂利、2 板張り、3 瓦の面、4 庭の土と苔、5 石畳、6 欠片の裏の土の層と根（横に続く）、7 漆喰の壁と柱（剥がれ物）
export const EYE_CELLS = { asphalt: 0, rail: 1, deck: 2, roof: 3, garden: 4, stone: 5, soil: 6, wall: 7 };
export const EYE_W = 2048, EYE_H = 1024, EYE_C = 512;
// 升の uv（[u0, v0, u1, v1]。Batch.quad の形）。sub＝升の中の [x0, y0, x1, y1]（0〜1）
export function eyeUV(cell, sub) { const cx = (cell % 4) * EYE_C, cy = Math.floor(cell / 4) * EYE_C, pad = 2; let x0 = (cx + pad) / EYE_W, x1 = (cx + EYE_C - pad) / EYE_W, y0 = 1 - (cy + EYE_C - pad) / EYE_H, y1 = 1 - (cy + pad) / EYE_H;
  if (sub) { const w = x1 - x0, h = y1 - y0; return [x0 + w * sub[0], y0 + h * (1 - sub[3]), x0 + w * sub[2], y0 + h * (1 - sub[1])]; } return [x0, y0, x1, y1]; }

export function paintEyeAtlas(doc = document) {
  const cv = doc.createElement('canvas'); cv.width = EYE_W; cv.height = EYE_H; const g = cv.getContext('2d');
  let sd = 20261214; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296), rr = (a, b) => a + (b - a) * r();
  const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  const cell = (k, fn) => { const x = (k % 4) * EYE_C, y = Math.floor(k / 4) * EYE_C; g.save(); g.beginPath(); g.rect(x, y, EYE_C, EYE_C); g.clip(); g.translate(x, y); fn(EYE_C); g.restore(); };
  const grain = (n, l0, l1, h = 215, s = 8, a = 0.5, sz = 2.2) => { for (let i = 0; i < n; i++) { g.fillStyle = hsl(h, s, rr(l0, l1), a); const w = rr(0.6, sz); g.fillRect(r() * EYE_C, r() * EYE_C, w, w); } };
  const blot = (n, col, r0, r1, a) => { for (let i = 0; i < n; i++) { g.fillStyle = col(a); g.beginPath(); const cx = r() * EYE_C, cy = r() * EYE_C, rad = rr(r0, r1); g.ellipse(cx, cy, rad * rr(0.6, 1.4), rad, r() * 3, 0, Math.PI * 2); g.fill(); } };
  const crack = (x, y, len, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); let a = r() * 6.28; for (let i = 0; i < len; i++) { a += rr(-0.7, 0.7); x += Math.cos(a) * rr(6, 14); y += Math.sin(a) * rr(6, 14); g.lineTo(x, y); if (r() < 0.12) { const s = g.lineWidth; g.stroke(); g.lineWidth = s * 0.6; crack(x, y, Math.floor(len / 3), col, s * 0.6); g.lineWidth = s; g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
  // 0 舗装：青灰の地、粒、継ぎの板（色の違う四角）、割れ（白線は升ごとに繰り返さないよう、eye.js が道の真ん中に別に貼る）
  cell(0, (S) => { g.fillStyle = hsl(214, 10, 35); g.fillRect(0, 0, S, S); blot(26, (a) => hsl(214, 9, rr(28, 42), a), 20, 70, 0.35); grain(9000, 20, 55);
    for (let i = 0; i < 3; i++) { g.fillStyle = hsl(214, 7, rr(39, 43), 0.5); g.fillRect(rr(0, S - 120), rr(0, S - 120), rr(60, 150), rr(50, 140)); }
    for (let i = 0; i < 9; i++) crack(rr(0, S), rr(0, S), 16, hsl(214, 16, 14, 0.85), 2.4); grain(1600, 70, 85, 210, 6, 0.35, 1.6);
    g.strokeStyle = hsl(214, 14, 20, 0.9); g.lineWidth = 3; for (const y of [rr(60, 200), rr(300, 460)]) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + rr(-6, 6)); g.stroke(); }   // 継ぎ目（舗装の打ち継ぎ）
    blot(14, (a) => hsl(30, 20, 18, a), 8, 30, 0.35); blot(6, (a) => hsl(210, 30, 12, a), 10, 26, 0.3);   // 汚れ・油の染み
    for (let i = 0; i < 160; i++) { const x = r() * S, y = r() * S; g.strokeStyle = hsl(rr(80, 100), 40, rr(30, 45), 0.9); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-3, 3), y - rr(4, 9)); g.stroke(); } });   // 割れの草
  // 1 枕木と砂利：砂利の粒、枕木の板（横）、2 本の軌条（縦、上が光る）
  cell(1, (S) => { g.fillStyle = hsl(30, 8, 40); g.fillRect(0, 0, S, S); for (let i = 0; i < 16000; i++) { g.fillStyle = hsl(rr(20, 220), rr(3, 12), rr(26, 64)); const w = rr(2, 6); g.fillRect(r() * S, r() * S, w, w * rr(0.6, 1)); }
    for (let y = 18; y < S; y += 64) { g.fillStyle = hsl(24, 22, rr(24, 32)); g.fillRect(40, y, S - 80, 30); g.fillStyle = hsl(24, 20, 40, 0.6); g.fillRect(40, y, S - 80, 4); for (let k = 0; k < 6; k++) { g.fillStyle = hsl(24, 20, 18, 0.5); g.fillRect(rr(40, S - 60), y + rr(4, 26), rr(20, 60), 1.5); } }
    for (const x of [S * 0.3, S * 0.7]) { g.fillStyle = hsl(210, 6, 28); g.fillRect(x - 9, 0, 18, S); g.fillStyle = hsl(205, 12, 82); g.fillRect(x - 5, 0, 10, S); g.fillStyle = hsl(20, 40, 30, 0.5); g.fillRect(x - 9, 0, 3, S); } });
  // 2 板張り：縦の板、隙間、木目、すり減り
  cell(2, (S) => { const bw = 42; for (let x = 0; x < S; x += bw) { const l = rr(42, 58); g.fillStyle = hsl(rr(28, 38), rr(9, 17), l);   /* v4：日に焼けた板（橙を落とす） */ g.fillRect(x, 0, bw - 3, S); for (let k = 0; k < 9; k++) { g.strokeStyle = hsl(24, 34, l - rr(6, 12), 0.6); g.lineWidth = 1.2; g.beginPath(); const xx = x + rr(4, bw - 7); g.moveTo(xx, 0); for (let y = 0; y < S; y += 32) g.lineTo(xx + Math.sin(y * 0.02 + k) * 2, y); g.stroke(); }
      g.fillStyle = hsl(20, 30, 14); g.fillRect(x + bw - 3, 0, 3, S); for (let y = rr(0, 120); y < S; y += rr(90, 200)) { g.fillStyle = hsl(20, 30, 16); g.fillRect(x, y, bw - 3, 2); g.fillStyle = hsl(210, 5, 70); g.fillRect(x + 6, y + 6, 3, 3); g.fillRect(x + bw - 12, y + 6, 3, 3); } }
    blot(30, (a) => hsl(35, 18, 70, a), 10, 40, 0.18); });
  // 3 瓦：青灰の丸瓦の列（横の段、上が光る丸み）
  cell(3, (S) => { g.fillStyle = hsl(216, 12, 26); g.fillRect(0, 0, S, S); const th = 32, tw = 36; for (let y = 0; y < S; y += th) for (let x = (y / th) % 2 ? -tw / 2 : 0; x < S; x += tw) { const l = rr(36, 46); const gr = g.createLinearGradient(x, 0, x + tw, 0); gr.addColorStop(0, hsl(216, 12, l - 10)); gr.addColorStop(0.45, hsl(214, 14, l + 12)); gr.addColorStop(1, hsl(216, 12, l - 14)); g.fillStyle = gr; g.fillRect(x + 1, y + 2, tw - 2, th - 3); g.fillStyle = hsl(216, 14, 16, 0.8); g.fillRect(x, y + th - 3, tw, 3); }
    blot(16, (a) => hsl(90, 20, 34, a), 8, 26, 0.3); });
  // 4 庭の土と苔：土の地、苔の斑、草の株、小石
  cell(4, (S) => { g.fillStyle = hsl(28, 28, 32); g.fillRect(0, 0, S, S); grain(6000, 20, 44, 28, 26, 0.6, 3); blot(40, (a) => hsl(rr(80, 110), rr(28, 40), rr(28, 40), a), 14, 60, 0.75);
    for (let i = 0; i < 900; i++) { const x = r() * S, y = r() * S; g.strokeStyle = hsl(rr(80, 105), 40, rr(30, 52), 0.85); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-4, 4), y - rr(5, 12)); g.stroke(); }
    for (let i = 0; i < 120; i++) { g.fillStyle = hsl(30, 6, rr(50, 72)); g.beginPath(); g.ellipse(r() * S, r() * S, rr(2, 6), rr(2, 4), r() * 3, 0, 6.3); g.fill(); } });
  // 5 石畳：四角の敷石、目地、石ごとの色、欠け
  cell(5, (S) => { g.fillStyle = hsl(30, 8, 20); g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 64) for (let x = (y / 64) % 2 ? -48 : 0; x < S; x += 96) { const l = rr(46, 62); g.fillStyle = hsl(rr(25, 215), 6, l); g.fillRect(x + 3, y + 3, 90, 58); g.fillStyle = hsl(30, 6, l + 8, 0.6); g.fillRect(x + 3, y + 3, 90, 5); g.fillStyle = hsl(30, 6, l - 10, 0.5); g.fillRect(x + 3, y + 54, 90, 7); }
    grain(5000, 30, 70, 30, 6, 0.35); blot(20, (a) => hsl(95, 25, 32, a), 4, 14, 0.45); });
  // 6 裏の土の層と根：横に続く層（上が草の根、暗い土、赤土、礫）、垂れる根、埋まった石（横の継ぎ目が無いように x を折り返す）
  cell(6, (S) => { const layers = [[0, 0.07, hsl(95, 30, 30)], [0.07, 0.3, hsl(26, 34, 26)], [0.3, 0.52, hsl(18, 40, 34)], [0.52, 0.75, hsl(30, 22, 24)], [0.75, 1, hsl(22, 20, 16)]];
    for (const [a, b, c] of layers) { g.fillStyle = c; g.beginPath(); g.moveTo(0, a * S); for (let x = 0; x <= S; x += 16) g.lineTo(x, a * S + Math.sin(x / S * Math.PI * 4 + a * 9) * 6); g.lineTo(S, b * S + 6); g.lineTo(0, b * S + 6); g.fill(); }
    grain(7000, 12, 40, 24, 24, 0.5, 3); for (let i = 0; i < 60; i++) { const x = r() * S, y = rr(0.3, 0.95) * S, rad = rr(5, 16); g.fillStyle = hsl(30, 6, rr(40, 60)); g.beginPath(); g.ellipse(x, y, rad, rad * 0.7, r() * 3, 0, 6.3); g.fill(); g.fillStyle = hsl(30, 6, 78, 0.4); g.beginPath(); g.ellipse(x - rad * 0.2, y - rad * 0.3, rad * 0.5, rad * 0.25, 0, 0, 6.3); g.fill(); }
    for (let i = 0; i < 34; i++) { let x = r() * S, y = rr(0, 0.15) * S; g.strokeStyle = hsl(28, 30, rr(14, 26), 0.9); g.lineWidth = rr(1.2, 3); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 10; k++) { x += rr(-8, 8); y += rr(10, 30); g.lineTo(x, y); } g.stroke(); } });
  // 7 剥がれ物の面（4 つの四分）：左上 漆喰の壁と窓、右上 縦の看板、左下 線路の切れ端（枕木と軌条）、右下 金網の柵
  cell(7, (S) => { const h = S / 2;
    g.fillStyle = hsl(40, 16, 82); g.fillRect(0, 0, h, h); for (let i = 0; i < 30; i++) { g.fillStyle = hsl(30, 10, 50, 0.12); g.fillRect(rr(0, h), rr(0, h * 0.3), rr(2, 5), rr(40, 160)); } g.fillStyle = hsl(24, 30, 22); g.fillRect(0, 0, 12, h); g.fillRect(h - 12, 0, 12, h); g.fillRect(0, 0, h, 10);
    g.fillStyle = hsl(205, 30, 28); g.fillRect(h * 0.25, h * 0.28, h * 0.5, h * 0.36); g.fillStyle = hsl(205, 40, 62, 0.85); g.fillRect(h * 0.27, h * 0.3, h * 0.21, h * 0.32); g.fillRect(h * 0.52, h * 0.3, h * 0.21, h * 0.32); g.fillStyle = hsl(30, 26, 38); g.fillRect(rr(10, h - 70), h * 0.72, 60, 40);
    const sc = [[355, 62, 44], [205, 55, 36], [44, 80, 50]][Math.floor(r() * 3)]; g.fillStyle = hsl(sc[0], sc[1], sc[2]); g.fillRect(h + 40, 8, h - 80, h - 16); g.fillStyle = hsl(0, 0, 96); g.fillRect(h + 52, 20, h - 104, h - 40); g.fillStyle = hsl(sc[0], sc[1], sc[2] - 10);
    for (let k = 0; k < 4; k++) { const y = 36 + k * 52; g.fillRect(h + 70, y, h - 140, 9); g.fillRect(h + h / 2 - 5, y - 8, 10, 40); if (k % 2) g.fillRect(h + 80, y + 18, h - 160, 7); }   // 字に見える太い画
    g.fillStyle = hsl(30, 8, 38); g.fillRect(0, h, h, h); for (let i = 0; i < 3000; i++) { g.fillStyle = hsl(rr(20, 220), 8, rr(28, 60)); g.fillRect(r() * h, h + r() * h, 3, 3); } for (let y = h + 10; y < S; y += 50) { g.fillStyle = hsl(24, 22, 28); g.fillRect(12, y, h - 24, 24); } for (const x of [h * 0.3, h * 0.7]) { g.fillStyle = hsl(205, 12, 80); g.fillRect(x - 5, h, 10, h); }
    g.save(); g.beginPath(); g.rect(h, h, h, h); g.clip(); g.fillStyle = hsl(210, 10, 30); g.fillRect(h, h, h, h); g.fillStyle = hsl(210, 8, 40, 1); g.fillRect(h, h, 8, h); g.fillRect(S - 8, h, 8, h); g.fillRect(h, h, h, 8); g.fillRect(h, S - 8, h, 8); g.strokeStyle = hsl(205, 10, 62); g.lineWidth = 2; for (let k = -h; k < h; k += 18) { g.beginPath(); g.moveTo(h + k, h); g.lineTo(h + k + h, S); g.stroke(); g.beginPath(); g.moveTo(h + k + h, h); g.lineTo(h + k, S); g.stroke(); } g.restore(); });
  return cv;
}
