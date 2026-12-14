// s6paint.js：ステージ 6「影追いの石段」の絵（docs/147）。起動時に canvas で描く（paint2.js と同じ筆の流儀：塗りむら・雨だれ・かすれ・粒）。
//   (1) makeStoneRoad()：路面の石畳。world.js の路面と同じ大きさ（wm 6.4・hm 12.8、縦に繰り返す）。絵の x は「道幅を広げた後の世界の 11.2m」で描く
//       （路面の四角は両端の頂点だけが広がる＝絵は一様に 1.75 倍に伸びる。広げた後の石の形で描いておけば、伸びた後に正しい形になる）。
//       アルファ＝濡れ（mat.js の ROAD：水たまりと目地の湿り。空と夕日を映す）。
//   (2) makeS6Atlas()：1024×1024 の小さな地図。間知石の擁壁（谷積み）・コンクリート・御影石・笠石・段の土と草・白。CELL6 に区画（m の大きさ付き）
import * as THREE from 'three';
import { Pair, pairTex, grunge, drip, mulberry, hsl, canvas } from './paint.js';
import { takePaint } from './bakedpaint.js';

export const CELL6 = {};
const RW_PAINT = 11.2;   // 広げた後の路面の幅（world.js の WIDE：±3.2 → ±5.6）

// 石畳：御影石の長方形の敷石を互い違いに。石ごとに色・明るさ・すり減り。目地は暗く、苔と落ち葉。両端に石の側溝。
// 路面の絵の設定（焼いた画素から作る時も同じ物にする）
function roadTex(u8, W, H) { const t = new THREE.DataTexture(u8, W, H, THREE.RGBAFormat, THREE.UnsignedByteType); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 16; t.needsUpdate = true;
  t.userData.bytes = W * H * 4 * 1.333; return t; }
export function makeStoneRoad() {
  { const pre = takePaint('s6road', 1024, 2048); if (pre) return { tex: roadTex(pre, 1024, 2048), wm: 6.4, hm: 12.8 }; }   // 焼いた物（tools/bake_paint.js）があれば描かない（docs/156 §19.11）
  const W = 1024, H = 2048, wm = 6.4, hm = 12.8, c = canvas(W, H), g = c.getContext('2d'), ec = canvas(W, H), e = ec.getContext('2d'), r = mulberry(60601);
  const sx = W / RW_PAINT, sy = H / hm; g.setTransform(sx, 0, 0, sy, 0, 0); e.setTransform(sx, 0, 0, sy, 0, 0);
  e.fillStyle = '#000'; e.fillRect(0, 0, RW_PAINT, hm);
  const X0 = 0.45, X1 = RW_PAINT - 0.45, GW = 0.36;   // 敷石の範囲（谷側の柵の帯 0.45m と、山側の擁壁の下を除く）と側溝の幅
  g.fillStyle = '#2a2830'; g.fillRect(0, 0, RW_PAINT, hm);   // 目地の色（暗い紫灰）
  const wrapY = (fn) => { for (const o of [-hm, 0, hm]) { g.save(); g.translate(0, o); fn(); g.restore(); } };
  // 列の高さを決めて、合計を hm に合わせる（縦に継ぎ目なく繰り返す）
  const rows = []; { let y = 0; while (y < hm - 0.2) { const h = 0.17 + r() * 0.13; rows.push(h); y += h; } const k = hm / rows.reduce((a, b) => a + b, 0); for (let i = 0; i < rows.length; i++) rows[i] *= k; }
  const stone = (x, y, w, h, tone) => {   // 1 枚の敷石：角を少しずつ揺らした四角（不揃いの切り石）、上の縁の明るい欠け、下の縁の影、中のすり減り
    const j = 0.012 + r() * 0.02, q = () => (r() - 0.5) * 0.035, P = [[x + j + q(), y + j + q()], [x + w - j + q(), y + j + q()], [x + w - j + q(), y + h - j + q()], [x + j + q(), y + h - j + q()]];
    const path = () => { g.beginPath(); g.moveTo(...P[0]); for (let k = 1; k < 4; k++) g.lineTo(...P[k]); g.closePath(); };
    g.fillStyle = tone; path(); g.fill(); g.save(); path(); g.clip();
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,246,232,0.12)'); gr.addColorStop(0.35, 'rgba(255,246,232,0)'); gr.addColorStop(0.75, 'rgba(18,16,34,0)'); gr.addColorStop(1, 'rgba(18,16,34,0.26)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    if (r() < 0.6) { const cx = x + w * (0.2 + r() * 0.6), cy = y + h * (0.2 + r() * 0.6), rad = Math.max(w, h) * (0.4 + r() * 0.5), wr = g.createRadialGradient(cx, cy, 0, cx, cy, rad), lt = r() < 0.7; wr.addColorStop(0, lt ? `rgba(255,248,236,${0.05 + r() * 0.08})` : `rgba(30,26,44,${0.06 + r() * 0.1})`); wr.addColorStop(1, 'rgba(255,248,236,0)'); g.fillStyle = wr; g.fillRect(x, y, w, h); }   // すり減り・染み（石ごとに違う）
    if (r() < 0.25) { g.fillStyle = `rgba(${r() < 0.5 ? '120,90,60' : '60,70,90'},${0.06 + r() * 0.08})`; g.fillRect(x, y, w, h); }   // 鉄分の赤み・青み（石の産地の違い）
    g.restore();
    g.fillStyle = `rgba(255,244,228,${0.10 + r() * 0.14})`; g.fillRect(P[0][0] + 0.02, P[0][1], (w - 0.06) * (0.3 + r() * 0.7), 0.01);   // 上の縁の照り（欠けた明るい角）
    if (r() < 0.15) { g.strokeStyle = 'rgba(20,18,30,0.55)'; g.lineWidth = 0.006; g.beginPath(); let px = x + w * r(), py = y + j; g.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * w * 0.35; py += h / 4; g.lineTo(px, py); } g.stroke(); }   // ひび
  };
  let y = 0;
  for (const h of rows) { let x = X0 + GW + 0.04 - r() * 0.3;
    while (x < X1 - GW - 0.04) { const w = r() < 0.08 ? 0.6 + r() * 0.25 : 0.2 + r() * 0.34, xa = Math.max(X0 + GW + 0.04, x), xb = Math.min(X1 - GW - 0.04, x + w);
      if (xb - xa > 0.12) { const L = 37 + r() * 17 + (r() < 0.1 ? -10 : 0) + (r() < 0.06 ? 9 : 0), hue = r() < 0.55 ? 25 + r() * 25 : 210 + r() * 50, sat = 3 + r() * 10; stone(xa, y, xb - xa, h, hsl(hue, sat, L)); }
      x += w; }
    y += h; }
  // 鉄の蓋（水道・消火栓）と石の継ぎ当て：生活の気配。縦の繰り返し 12.8m に 2 つ
  for (const [cx, cy, rr, sq] of [[X0 + 2.3 + r() * 1.5, 3.1 + r() * 2, 0.3, false], [X1 - 2.4 - r() * 1.2, 9.2 + r() * 2, 0.22, true]]) {
    g.fillStyle = '#2a2a30'; g.beginPath(); if (sq) g.rect(cx - rr, cy - rr, rr * 2, rr * 2); else g.arc(cx, cy, rr + 0.04, 0, 7); g.fill();
    g.fillStyle = '#4a4648'; g.beginPath(); if (sq) g.rect(cx - rr + 0.03, cy - rr + 0.03, rr * 2 - 0.06, rr * 2 - 0.06); else g.arc(cx, cy, rr, 0, 7); g.fill();
    g.strokeStyle = 'rgba(20,20,26,0.7)'; g.lineWidth = 0.012; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(cx - rr * 0.8, cy + k * rr * 0.22); g.lineTo(cx + rr * 0.8, cy + k * rr * 0.22); g.stroke(); }
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rr * 1.4); rg.addColorStop(0, 'rgba(140,80,40,0.25)'); rg.addColorStop(1, 'rgba(140,80,40,0)'); g.fillStyle = rg; g.fillRect(cx - rr * 1.4, cy - rr * 1.4, rr * 2.8, rr * 2.8); }   // 錆の滲み
  // 側溝：両端に石の溝（縁石・暗い底・溜まった落ち葉と苔）
  for (const [xa, side] of [[X0, -1], [X1 - GW, 1]]) {
    g.fillStyle = '#3c3a42'; g.fillRect(xa, 0, GW, hm);
    g.fillStyle = '#1d1c24'; g.fillRect(xa + 0.08, 0, GW - 0.16, hm);
    const gr = g.createLinearGradient(xa + 0.08, 0, xa + GW - 0.08, 0); gr.addColorStop(side < 0 ? 0 : 1, 'rgba(10,10,20,0.5)'); gr.addColorStop(side < 0 ? 1 : 0, 'rgba(60,56,70,0.2)'); g.fillStyle = gr; g.fillRect(xa + 0.08, 0, GW - 0.16, hm);
    for (let yy = 0; yy < hm; yy += 0.6 + r() * 0.3) { g.fillStyle = hsl(35, 6, 30 + r() * 8); g.fillRect(xa + 0.01, yy + 0.01, 0.07, 0.56); g.fillRect(xa + GW - 0.08, yy + 0.01, 0.07, 0.56); }   // 溝の縁石（短い石を並べる）
    for (let i = 0; i < 360; i++) { g.fillStyle = hsl(80 + r() * 50, 25 + r() * 20, 14 + r() * 16, 0.85); g.beginPath(); g.ellipse(xa + 0.08 + r() * (GW - 0.16), r() * hm, 0.01 + r() * 0.025, 0.02 + r() * 0.04, r() * 3, 0, 7); g.fill(); }   // 苔
    for (let i = 0; i < 60; i++) { g.fillStyle = hsl(18 + r() * 25, 45 + r() * 25, 28 + r() * 20, 0.9); g.beginPath(); g.ellipse(xa + 0.06 + r() * (GW - 0.12), r() * hm, 0.02 + r() * 0.02, 0.035 + r() * 0.03, r() * 3, 0, 7); g.fill(); }   // 落ち葉
    e.fillStyle = 'rgba(255,255,255,0.3)'; e.fillRect(xa + 0.1, 0, GW - 0.2, hm);   // 溝の底は湿る
  }
  // 御影石の粒（黒雲母の黒い点と、長石の白い点）
  for (let i = 0; i < 52000; i++) { const v = r(); g.fillStyle = v < 0.42 ? `rgba(225,220,214,${0.06 + r() * 0.16})` : `rgba(14,12,22,${0.08 + r() * 0.22})`; const s = 0.006 + r() * 0.016; g.fillRect(r() * RW_PAINT, r() * hm, s, s * 0.9); }
  // 大きなむら（雨の染み・油・陽の焼け）。縦に継ぎ目なく
  for (let i = 0; i < 70; i++) { const cx = X0 + r() * (X1 - X0), cy = r() * hm, rad = 0.4 + r() * 1.8, d = r() < 0.62, al = 0.06 + r() * 0.1; wrapY(() => { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); const col = d ? '22,20,40' : '168,156,150'; gr.addColorStop(0, `rgba(${col},${al})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }); }
  // 目地の苔（道の端ほど多い）と、目地から出る小さな草
  y = 0; for (const h of rows) { for (let i = 0; i < 26; i++) { const t = r(), x = t < 0.5 ? X0 + GW + r() * 1.6 : X1 - GW - r() * 1.6; if (r() < 0.6) { g.fillStyle = hsl(85 + r() * 40, 22 + r() * 18, 16 + r() * 12, 0.7); g.fillRect(x, y - 0.012, 0.06 + r() * 0.25, 0.022); } } y += h; }
  for (let i = 0; i < 40; i++) { const x = r() < 0.5 ? X0 + GW + r() * 0.8 : X1 - GW - r() * 0.8, yy = r() * hm; for (let k = 0; k < 7; k++) { g.strokeStyle = hsl(80 + r() * 40, 35, 22 + r() * 16, 0.85); g.lineWidth = 0.008; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (r() - 0.5) * 0.08, yy - 0.04 - r() * 0.07); g.stroke(); } }
  // 落ち葉（生活の気配：桜と楓の枯れ葉。少し）
  for (let i = 0; i < 46; i++) { const x = X0 + r() * (X1 - X0), yy = r() * hm; g.fillStyle = hsl(15 + r() * 30, 40 + r() * 30, 30 + r() * 22, 0.9); g.beginPath(); g.ellipse(x, yy, 0.02 + r() * 0.02, 0.03 + r() * 0.03, r() * 3, 0, 7); g.fill(); }
  // 濡れ（アルファ）：目地のくぼみに残る水と、2〜3 の浅い水たまり
  y = 0; for (const h of rows) { e.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.06})`; e.fillRect(X0, y - 0.012, X1 - X0, 0.024); y += h; }
  for (let i = 0; i < 3; i++) { const cx = (r() < 0.5 ? X0 + GW + 0.4 + r() * 1.8 : X1 - GW - 0.4 - r() * 1.8), cy = 1 + r() * (hm - 2), n = 3 + (r() * 3 | 0);
    for (let k = 0; k < n; k++) { const px = cx + (r() - 0.5) * 0.6, py = cy + (r() - 0.5) * 1.2, rx = 0.12 + r() * 0.2, ry = 0.2 + r() * 0.35; e.save(); e.translate(px, py); e.scale(rx, ry); const gr = e.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); e.fillStyle = gr; e.fillRect(-1, -1, 2, 2); e.restore();
      g.save(); g.translate(px, py); g.scale(rx, ry); const g3 = g.createRadialGradient(0, 0, 0, 0, 0, 1); g3.addColorStop(0, 'rgba(20,18,36,0.35)'); g3.addColorStop(1, 'rgba(20,18,36,0)'); g.fillStyle = g3; g.fillRect(-1, -1, 2, 2); g.restore(); } }
  const A = g.getImageData(0, 0, W, H).data, E = e.getImageData(0, 0, W, H).data; for (let i = 0; i < A.length; i += 4) A[i + 3] = E[i];
  return { tex: roadTex(new Uint8Array(A.buffer), W, H), wm, hm };
}

// 間知石の谷積み：45° に傾けた四角い石の面。角は隣と共有して揺らす（石の大きさが不揃いに見える）。面は少し膨らむ＝上が明るく下が暗い。
function kenchi(P, r, W, H) {
  const g = P.a, s = W / 12, j = s * 0.16;   // s：菱の対角の間隔（横に 12 個で継ぎ目なく繰り返す）
  g.fillStyle = '#2c2a30'; g.fillRect(0, 0, W, H);
  const hsh = (i, k) => { const v = Math.sin(((i % 12) + 12) % 12 * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const pt = (i, k) => [i * s / 2 + (hsh(i, k) - 0.5) * 2 * j, k * s / 2 + (hsh(i + 7, k + 3) - 0.5) * 2 * j];   // 菱の頂点の格子（半分の間隔）
  for (let k = -1; k < H / (s / 2) + 2; k++) for (let i = -1; i < 25; i++) { if ((i + k) % 2 !== 0) continue;
    const top = pt(i, k - 1), rt = pt(i + 1, k), bot = pt(i, k + 1), lt = pt(i - 1, k), L = 34 + r() * 16 + (r() < 0.1 ? -10 : 0), hue = r() < 0.6 ? 28 + r() * 22 : 210 + r() * 40, sat = 4 + r() * 8;
    for (const ox of [0, -W, W]) { g.save(); g.translate(ox, 0); g.beginPath(); g.moveTo(...top); g.lineTo(...rt); g.lineTo(...bot); g.lineTo(...lt); g.closePath(); g.save(); g.clip();
      g.fillStyle = hsl(hue, sat, L); g.fillRect(lt[0] - 0.1, top[1] - 0.1, rt[0] - lt[0] + 0.2, bot[1] - top[1] + 0.2);
      const gr = g.createLinearGradient(lt[0], top[1], rt[0], bot[1]); gr.addColorStop(0, 'rgba(255,240,222,0.16)'); gr.addColorStop(0.45, 'rgba(255,240,222,0)'); gr.addColorStop(0.7, 'rgba(16,14,30,0)'); gr.addColorStop(1, 'rgba(16,14,30,0.34)'); g.fillStyle = gr; g.fillRect(lt[0] - 0.1, top[1] - 0.1, rt[0] - lt[0] + 0.2, bot[1] - top[1] + 0.2);
      for (let q = 0; q < 26; q++) { g.fillStyle = r() < 0.5 ? `rgba(230,224,216,${0.05 + r() * 0.12})` : `rgba(14,12,22,${0.06 + r() * 0.16})`; g.fillRect(lt[0] + r() * (rt[0] - lt[0]), top[1] + r() * (bot[1] - top[1]), 0.012, 0.012); }
      g.restore(); g.strokeStyle = 'rgba(18,16,26,0.8)'; g.lineWidth = 0.028; g.stroke(); g.strokeStyle = 'rgba(255,240,226,0.10)'; g.lineWidth = 0.008; g.beginPath(); g.moveTo(...lt); g.lineTo(...top); g.lineTo(...rt); g.stroke(); g.restore(); } }
  // 雨だれ（笠石の下から）・苔（下ほど多い）・目地の草
  for (let i = 0; i < 60; i++) { const x = r() * W, len = 0.4 + r() * r() * 2.6, w = 0.04 + r() * 0.16; const gr = g.createLinearGradient(0, 0, 0, len); const al = 0.12 + r() * 0.2; gr.addColorStop(0, `rgba(22,22,30,${al})`); gr.addColorStop(1, 'rgba(22,22,30,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, len); }
  for (let i = 0; i < 1400; i++) { const t = r(), yy = H - t * t * H * 0.85, x = r() * W; g.fillStyle = hsl(75 + r() * 45, 22 + r() * 22, 16 + r() * 16, 0.35 + r() * 0.4); g.beginPath(); g.ellipse(x, yy, 0.02 + r() * 0.05, 0.012 + r() * 0.03, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { const x = r() * W, yy = H * (0.35 + r() * 0.62); for (let k = 0; k < 9; k++) { g.strokeStyle = hsl(80 + r() * 40, 35, 24 + r() * 18, 0.9); g.lineWidth = 0.012; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (r() - 0.5) * 0.25, yy - 0.06 - r() * 0.18); g.stroke(); } }
  // 面を割る大きな揺らぎ（docs/147 統括の判定 5）：苔の帯（緑の暗がり）・水垂れ（縦の濡れ色）・白い石灰の滲み
  for (let i = 0; i < 16; i++) { const x = r() * W, w = 0.25 + r() * 0.6, len = 1.2 + r() * (H - 1.2), y0 = r() < 0.6 ? 0 : r() * 1.2; for (const ox of [0, -W, W]) { const gr = g.createLinearGradient(0, y0, 0, y0 + len); const wet = r() < 0.5; gr.addColorStop(0, wet ? 'rgba(20,24,30,0.32)' : 'rgba(40,62,30,0.34)'); gr.addColorStop(1, 'rgba(20,24,30,0)'); g.fillStyle = gr; g.fillRect(x + ox, y0, w, len); } }
  for (let i = 0; i < 7; i++) { const cx = r() * W, cy = H * (0.45 + r() * 0.5), rad = 0.5 + r() * 0.9; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, 'rgba(70,96,48,0.45)'); gr.addColorStop(1, 'rgba(70,96,48,0)'); g.fillStyle = gr; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
  for (let i = 0; i < 8; i++) { const x = r() * W, y0 = r() * H * 0.7, len = 0.3 + r() * 0.9; const gr = g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, 'rgba(235,232,222,0.28)'); gr.addColorStop(1, 'rgba(235,232,222,0)'); g.fillStyle = gr; g.fillRect(x, y0, 0.05 + r() * 0.08, len); }
  grunge(g, r, 0, 0, W, H, { k: 0.5, base: true, streaks: 0, strokes: 300 });
}

export function makeS6Atlas() {
  const pre = takePaint('s6atlas', 1024, 1024);   // 焼いた物があれば、区画（CELL6）だけ登録して描かない（docs/156 §19.11）
  const P = pre ? null : new Pair(1024, 1024), g = P ? P.a : null, r = mulberry(60602), C = (name, x, y, w, h, wm, hm, fn) => { CELL6[name] = { x, y, w, h, wm, hm }; if (!P) return; P.cell(x, y, w, h, wm, hm); fn(wm, hm); };
  C('ishi', 0, 0, 512, 512, 4, 4, (W, H) => kenchi(P, r, W, H));
  C('conc', 512, 0, 512, 512, 4, 4, (W, H) => { g.fillStyle = '#a7a39c'; g.fillRect(0, 0, W, H); for (let yy = 0.9; yy < H; yy += 0.9) { g.fillStyle = 'rgba(20,20,36,0.18)'; g.fillRect(0, yy, W, 0.014); } for (let xx = 0; xx < W; xx += 2) { g.fillStyle = 'rgba(20,20,36,0.25)'; g.fillRect(xx, 0, 0.016, H); }
    for (let i = 0; i < 9; i++) { const x = r() * W; g.fillStyle = 'rgba(30,28,40,0.6)'; g.beginPath(); g.arc(x, H - 0.6 - r() * 1.6, 0.05, 0, 7); g.fill(); drip(g, r, x, H - 0.6, 0.6 + r(), 0.08, 0.35); }   // 水抜きの穴と染み
    grunge(g, r, 0, 0, W, H, { k: 1.2, streaks: 60, strokes: 1200 }); for (let i = 0; i < 700; i++) { const t = r(); g.fillStyle = hsl(80 + r() * 40, 24, 18 + r() * 14, 0.4); g.fillRect(r() * W, H - t * t * 1.4, 0.03 + r() * 0.06, 0.02); } });
  C('gran', 0, 512, 256, 256, 1, 1, (W, H) => { g.fillStyle = '#8f8a86'; g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { const v = r(); g.fillStyle = v < 0.45 ? `rgba(235,230,222,${0.08 + r() * 0.2})` : `rgba(14,12,22,${0.1 + r() * 0.25})`; g.fillRect(r() * W, r() * H, 0.008, 0.008); } grunge(g, r, 0, 0, W, H, { k: 0.4, streaks: 14, strokes: 200 }); });
  C('kasa', 256, 512, 512, 64, 4, 0.5, (W, H) => { g.fillStyle = '#9a948e'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 0.9 + r() * 0.3) { g.fillStyle = 'rgba(20,18,28,0.6)'; g.fillRect(x, 0, 0.02, H); } g.fillStyle = 'rgba(255,244,230,0.25)'; g.fillRect(0, 0, W, 0.04); g.fillStyle = 'rgba(16,14,26,0.4)'; g.fillRect(0, H - 0.08, W, 0.08); for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(235,230,222,0.15)' : 'rgba(14,12,22,0.2)'; g.fillRect(r() * W, r() * H, 0.01, 0.01); } });
  C('tsuchi', 256, 576, 512, 192, 4, 1.5, (W, H) => { g.fillStyle = '#3d4030'; g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { g.fillStyle = hsl(70 + r() * 50, 20 + r() * 25, 12 + r() * 22, 0.6); g.beginPath(); g.ellipse(r() * W, r() * H, 0.02 + r() * 0.05, 0.01 + r() * 0.03, r() * 3, 0, 7); g.fill(); } for (let i = 0; i < 300; i++) { g.fillStyle = hsl(25 + r() * 15, 18, 22 + r() * 10, 0.5); g.fillRect(r() * W, r() * H, 0.05 + r() * 0.1, 0.02 + r() * 0.03); } });
  C('itabei', 0, 768, 512, 256, 4, 2, (W, H) => { g.fillStyle = '#3a2c24'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 0.18 + r() * 0.04) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(255,220,180,${v * 0.08})` : `rgba(8,6,12,${(v - 0.5) * 0.35})`; g.fillRect(x, 0, 0.17, H); g.fillStyle = 'rgba(8,6,12,0.5)'; g.fillRect(x, 0, 0.012, H); } for (const yy of [0.25, 1.7]) { g.fillStyle = 'rgba(8,6,12,0.55)'; g.fillRect(0, yy, W, 0.05); } grunge(g, r, 0, 0, W, H, { k: 0.6, streaks: 30 }); });
  C('white', 768, 512, 32, 32, 1, 1, () => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1, 1); });
  C('glow', 800, 512, 32, 32, 1, 1, () => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1, 1); P.e.fillStyle = '#fff'; P.e.fillRect(0, 0, 1, 1); });
  if (!P) return { tex: pairTex(pre, 1024, 1024), S: 1024 };
  P.end(); const t = P.texture(); return { tex: t, S: 1024 };
}
