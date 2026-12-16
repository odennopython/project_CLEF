// stage7.js：ステージ7「甍の道」（寺町の瓦屋根を上り、丘の上の本堂の大屋根へ。宵の終わり → 月と速い雲の夜、雨の前。docs/137 の ST7 の節）。?stage=7 の時だけ働く。
//   (1) 舞台（buildStage7、world.js が呼ぶ）：街の区間の代わりに、屋根の上の道。遊ぶ幅いっぱいに瓦の上へ渡した板の通り道（板・継ぎ目・釘の列）、その縁に箱棟の熨斗瓦、外は瓦の斜面と軒、
//       家と家の間は路地（下は暗い地面と小さな灯）で、板の道は渡り板で跨ぐ。屋根の上の物：物干し台と洗濯物（揺れ kind 1・3）・天水桶・テレビのアンテナ・天窓・煙出し。
//       両脇は甍の海（遠いほど単純な家の箱と切妻、窓の灯）。街の部品と同じバッチ（B.p）＝描画回数は増えない。区間の長さ（period）で繰り返す。
//   画（AR7 の作り直し、docs/148）：新しい絵は作らず、共通の物を使う。壁と窓は街の部品の絵（AT.tex[2] の wallPlain・room）、瓦の質は mat.js の STAGE7 の節
//       （瓦一枚ごとの色・継ぎ目・地衣、いぶし瓦に映る空と月への照り返しの筋、流れる雲の影、提灯の灯の溜まり）、空は mat.js・sky.js の月夜（群青の空・明るい雲・地平まで瞬く星・
//       丘の下の遠い町の灯）。祭りの提灯の綱（両脇）と大きくした低い提灯。低い提灯の置き場所は mat.js の s7Lamp と同じ式（区間の元の z で 3.2m ごと）
//       別の描画：遠くの丘（本堂の大屋根と五重塔、丘を上る家並み）＝カメラについてくる遠景（boards）。描画 +1。塔は光でなく影の形で呼ぶ（月を背に立つ。統括の注文、docs/137 ST7 §11）
//   (2) 進み（stage7Tick、ambient.js が毎コマ呼ぶ）：夜の深さ（main.js の EVE と空の uS7.y）、月の見え（雲が月にかかる。倒した後の間だけ動かす＝予兆の最中に明るさを変えない）、
//       丘までの距離（組を倒すごとに近づく）、主の後は雨の前の暗さ（uS7.z）。光は main.js の EVE の計算の後に月明かりへ上書きする（main.js を編集しない）。
//   座標：world.js は最後に道幅を広げる（wideX）。ここでは「広げた後の座標」で形を決め、x を逆に写して入れる（stage5.js と同じ）。遊ぶ面は |x|≤5.6、高さ 0。
//   高低差（上り・段・跳び上がり）は ST6 の仕組みが来てから足す。今は平らな屋根の道（docs/137 ST7 §9）。
import * as THREE from 'three';
import { U, STAGE7 } from './mat.js';

const R = window.RIDE = window.RIDE || {};

// ステージ7は区画を跳ばない：夕方の区画のまま（雨の夜の NIGHT を入れない）、夜の深さは EVE と uS7 で動かす
if (STAGE7 && R && R.combat && R.combat.CFG && R.combat.CFG.rounds) for (const rd of R.combat.CFG.rounds) rd.theme = 'dusk';

// ───────────────────────── 状態（確かめ用に R.s7 へ）─────────────────────────
const q7 = new URLSearchParams(location.search), FORCE = q7.get('s7') || '';   // ?s7=moon|cloud|rain：月の状態を固定（確かめ用）
const S7 = R.s7 = { set: 0, night: 0.99, moon: 1, moonTo: 1, rain: 0, dist: 300, hold: 0, nCover: 0 };
// 組（0〜9、主＝10）ごと：夜の深さ・月が雲に呑まれるか（倒した後の間に動く）・丘までの距離
const NIGHT = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];   // AR7（docs/148 §4）：夕の階調（10 倍明るい）の名残は霞を灰紫に濁らせたので混ぜない。地平の暖みは s7Night の町の灯の帯で出す   // 夕の階調は値が 10 倍明るいので、わずかに残すだけ（地平の名残）
const COVER = [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0];   // 段 3「雲が月にかかり、また外れる」・段 7（docs/137 ST7 §6）
const DIST = [300, 285, 270, 255, 238, 220, 200, 182, 165, 150, 135, 130];
const WARMF = new URLSearchParams(location.search).get('warm7') !== '0';   // AR7（docs/148 §7）：暖の面（路地の障子・一列目の家の大きな障子）
const RIB7 = new URLSearchParams(location.search).get('ribs7') !== 'geo';   // AR7（docs/148 §6）：遊ぶ面の丸瓦は塗りで 0.20m ごと（?ribs7=geo で前の立体の 0.4m）
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, vary = (c, k) => c.map((v) => v * k), Q = R.query || new URLSearchParams(location.search);

if (STAGE7 && R.bus) {
  R.bus.on('duel:start', (d) => { const si = clamp((d && d.set) | 0, 0, 10); S7.set = si; if (si === 0 && (!d || !d.arrive || d.restart)) { S7.rain = 0; S7.moonTo = 1; } });
  // 倒した後の間：段ごとの風景（月が雲にかかる・外れる）。戦いの最中には月の見えを動かさない
  R.bus.on('set:clear', (d) => { const k = d && d.set != null ? d.set : S7.set; if (COVER[k + 1] || COVER[k]) { S7.moonTo = COVER[k + 1] ? 0.35 : 1; S7.nCover++; } else S7.moonTo = 1;
    if (d && d.boss) { S7.rain = 1; S7.moonTo = 0; } });   // 主の後：月が雲に呑まれ、雨の前の暗さ（S4 へ）
  R.bus.on('title', () => { S7.set = 0; S7.rain = 0; S7.moonTo = 1; });
}

// ───────────────────────── 色 ─────────────────────────
const TILE = [0.25, 0.27, 0.31], TILE2 = [0.32, 0.34, 0.38], RIDGE = [0.36, 0.38, 0.43], WOOD = [0.36, 0.30, 0.24], WOOD2 = [0.28, 0.23, 0.19], DARK = [0.05, 0.05, 0.06],
  PLASTER = [0.62, 0.60, 0.56], WALLW = [0.34, 0.27, 0.21], WIN = [1.0, 0.66, 0.34], GND = [0.07, 0.07, 0.08];

// ───────────────────────── 世界の口（stage_x.js の XSTAGE[7]。docs/137 §2.7.1）─────────────────────────
// 街の部品は world.js が作って捨てる（replaceCity）。共通の口は地面と路面を残すが、ステージ7 は走る面が瓦なので、路面（y＝0）と地面の板（y＝−0.03）も捨てる（丸瓦の溝より上に来るため）
export const STAGE7X = {
  replaceCity: true,
  build(ctx) { const B = ctx.B; B.road = new ctx.Batch(); B.gnd = new ctx.Batch(); if (B.sg) B.sg = new ctx.Batch(); return buildStage7(ctx); },
};

// ───────────────────────── 瓦屋根の部品（他のステージも呼べる。ST6 の S6 の谷の家。docs/137 ST7 §20）─────────────────────────
// const K = makeRoofKit({ B, WH, mulberry, WIDE, wide: true, seed })：B.p へ足す。x は「広げた後の座標」（wide: false なら写さない）。高低差のステージで頂点ごとに沿うよう、進む向きは 1.5m 以下に割る。
//   K.marugawara(x0, x1, za, zb, { y＝背の高さ 0, pitch＝列の間隔 0.4, k＝明るさ, h＝背の高さ 0.036, stat })：平瓦の溝の地と、丸い背の丸瓦の列（進む向き z）。差し替え・茶み・苔・欠けを数 % 混ぜる
//   K.noshi(x0, x1, za, zb, { y, k, col })：熨斗瓦 3 段と冠（進む向きに通る棟）／ K.onigawara(x0, x1, z, { y, k })：棟の端の鬼瓦
//   K.slope(s, xa, ya, xb, yb, za, zb, { k, col＝地の色（無ければ ROOF_COL）, pitch＝畝の間隔 0.3, cx＝棟の横の位置 0, face＝'keep' で直す前の向き（既定は表を上へ） })：横へ下がる瓦の面（s＝±1 の側）と、斜面を下る丸瓦の畝 0.3m ごと
export const ROOF_COL = { TILE: [0.25, 0.27, 0.31], TILE2: [0.32, 0.34, 0.38], RIDGE: [0.36, 0.38, 0.43] };
export function makeRoofKit({ B, WH, mulberry, WIDE, wide = true, seed = 5150708, rand }) {
  const r = rand || mulberry(seed), { TILE, TILE2, RIDGE } = ROOF_COL;
  const inv = (x) => (!wide ? x : Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);
  const P = (x, y, z) => [inv(x), y, z], vary = (c, k) => c.map((v) => v * k);
  const quad = (a, b, c, d, col) => B.p.quad(P(...a), P(...b), P(...c), P(...d), WH, col);
  const box = (x0, y0, z0, x1, y1, z1, col) => B.p.box(inv(Math.min(x0, x1)), y0, Math.min(z0, z1), inv(Math.max(x0, x1)), y1, Math.max(z0, z1), { all: WH }, col);
  const boxL = (x0, y0, z0, x1, y1, z1, col) => { const za = Math.max(z0, z1), zb = Math.min(z0, z1), n = Math.max(1, Math.ceil((za - zb) / 1.5)), X0 = inv(Math.min(x0, x1)), X1 = inv(Math.max(x0, x1));
    for (let i = 0; i < n; i++) { const a = za - (za - zb) * i / n, b = za - (za - zb) * (i + 1) / n; B.p.box(X0, y0, b, X1, y1, a, { px: WH, nx: WH, py: WH, pz: i === 0 ? WH : null, nz: i === n - 1 ? WH : null, ny: null, all: null }, col); } };
  const quadL = (pa, pb, za, zb, col) => { const n = Math.max(1, Math.ceil((za - zb) / 1.5)); for (let i = 0; i < n; i++) { const a = za - (za - zb) * i / n, b = za - (za - zb) * (i + 1) / n; quad([pa[0], pa[1], a], [pb[0], pb[1], a], [pb[0], pb[1], b], [pa[0], pa[1], b], col); } };
  // o.flat（AR7、docs/148 §6）：丸瓦の列を立体にせず、平らな面（瓦の色）だけを敷く。列（0.20m ごと）・継ぎ目・照りは mat.js の STAGE7 の塗りが描く（縮尺を本物の瓦へ。三角形は減る）
  const flatTiles = (x0, x1, za, zb, o) => { const y = (o.y || 0) - 0.006, k = o.k || 1, n = Math.max(1, Math.ceil((za - zb) / 1.5)), X0 = inv(x0), X1 = inv(x1);
    for (let i = 0; i < n; i++) { const a = za - (za - zb) * i / n, b = za - (za - zb) * (i + 1) / n; B.p.quad([X0, y, a], [X1, y, a], [X1, y, b], [X0, y, b], WH, vary(TILE, k)); } };
  const marugawara = (x0, x1, za, zb, o = {}) => { if (o.flat) return flatTiles(x0, x1, za, zb, o); const y = o.y || 0, H = o.h || 0.036, kseg = o.k || 1, st = o.stat || {}, NC = Math.max(1, Math.round((x1 - x0) / (o.pitch || 0.4))), CW = (x1 - x0) / NC;
    boxL(x0, y - 0.30, zb, x1, y - H, za, vary(TILE, 0.36 * kseg));   // 平瓦の地（溝）：暗く
    for (let c = 0; c < NC; c++) { const xc = x0 + (c + 0.5) * CW, rw = CW * 0.29, kc = 0.9 + 0.2 * r();
      for (let z = za - ((c * 7) % 5) * 0.4; z > zb + 0.01; ) { const zb2 = Math.max(zb, z - 1.5), u = r();   // 区切り 1.5m（高低差の段・波に沿う長さ）
        if (u < 0.02) { box(xc - rw * 0.6, y - 0.07, zb2 + 0.4, xc + rw * 0.3, y - 0.035, zb2 + 0.75, vary(TILE2, 0.7)); z = zb2 - 0.03; st.chips = (st.chips || 0) + 1; continue; }   // 欠け
        let base = vary(TILE2, kseg * kc * (0.86 + 0.24 * r()));
        if (u > 0.965) base = [0.42, 0.40, 0.38].map((v) => v * (0.9 + 0.2 * r()));       // 差し替えの新しい瓦
        else if (u > 0.94) base = [0.30, 0.25, 0.21].map((v) => v * (0.9 + 0.2 * r()));   // 焼きの違う瓦（茶み）
        const moss = u > 0.90 && u <= 0.94, mz = moss ? 0.6 + 0.3 * r() : 1;              // 苔
        const TH = [0, Math.PI / 3, 2 * Math.PI / 3, Math.PI], pt = (t, zz) => P(xc + rw * Math.cos(t), y - H + H * Math.sin(t), zz), nm = (t) => { const nx = Math.cos(t) * H, ny = Math.sin(t) * rw, l = Math.hypot(nx, ny) || 1; return [nx / l, ny / l, 0]; };
        const colAt = (t, end) => { const k = (0.5 + 0.5 * Math.sin(t)) * (end ? 1.06 : 0.94); const cc = base.map((v) => v * k); return moss && end ? [cc[0] * 0.7, cc[1] * 0.95, cc[2] * 0.62].map((v) => v * mz) : cc; };
        for (let q = 0; q < 3; q++) { const t0 = TH[q], t1 = TH[q + 1]; B.p.quad(pt(t1, z), pt(t0, z), pt(t0, zb2), pt(t1, zb2), WH, [colAt(t1, 1), colAt(t0, 1), colAt(t0, 0), colAt(t1, 0)], 0, [nm(t1), nm(t0), nm(t0), nm(t1)]); }
        st.tiles = (st.tiles || 0) + 1; z = zb2 - 0.03; } } };
  const noshi = (x0, x1, za, zb, o = {}) => { const y = o.y || 0, k = o.k || 1, d = Math.abs(x1 - x0), sg = x1 > x0 ? 1 : -1, ix = (t) => x0 + sg * t, RIDGE = o.col || ROOF_COL.RIDGE;
    boxL(x0, y - 0.06, zb, x1, y + 0.12, za, vary(RIDGE, k * 0.8)); boxL(ix(0.03), y + 0.12, zb, ix(d - 0.03), y + 0.22, za, vary(RIDGE, k * 0.95)); boxL(ix(0.07), y + 0.22, zb, ix(d - 0.07), y + 0.31, za, vary(RIDGE, k * 1.25)); };
  const onigawara = (x0, x1, z, o = {}) => { const y = o.y || 0, sg = x1 > x0 ? 1 : -1, RIDGE = o.col || ROOF_COL.RIDGE; box(x0 - sg * 0.02, y - 0.06, z - 0.09, x1 + sg * 0.05, y + 0.62, z + 0.09, vary(RIDGE, 0.72)); box(x0 + sg * 0.05, y + 0.62, z - 0.07, x1 - sg * 0.02, y + 0.74, z + 0.07, vary(RIDGE, 0.62)); };
  // 面の向き：どの面も表を上（縦の面は手前 +z）へ向け直す（材質は片面。三角形は同じ）。face: 'keep' で直す前の向き（畝の上の面が下向き＝描かれない）
  const quadK = quad, quadLK = quadL, upN = (a, b, d) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
  const quadUp = (a, b, c, d, col) => { const n = upN(a, b, d), flip = Math.abs(n[1]) > 1e-6 * Math.hypot(...n) * 10 ? n[1] < 0 : n[2] < 0; return flip ? quad(a, d, c, b, col) : quad(a, b, c, d, col); };
  const quadLUp = (pa, pb, za, zb, col) => { const n = Math.max(1, Math.ceil((za - zb) / 1.5)); for (let i = 0; i < n; i++) { const a = za - (za - zb) * i / n, b = za - (za - zb) * (i + 1) / n; quadUp([pa[0], pa[1], a], [pb[0], pb[1], a], [pb[0], pb[1], b], [pa[0], pa[1], b], col); } };
  const slope = (s, xa, ya, xb, yb, za, zb, o = {}) => { const k = o.k || 1, TILE = o.col || ROOF_COL.TILE, TILE2 = o.col ? o.col.map((v) => v * 1.25) : ROOF_COL.TILE2, PT = o.pitch || 0.3, cx = o.cx || 0, quad = o.face === 'keep' ? quadK : quadUp, quadL = o.face === 'keep' ? quadLK : quadLUp;   /* 前は畝の上の面が下を向き、片面の材質で描かれていなかった（2026-12-10 に見つけた）。'keep' で前の向き */
    if (s > 0) quadL([(cx + s * xa), ya], [(cx + s * xb), yb], za, zb, vary(TILE, k * 0.95)); else quadL([(cx + s * xb), yb], [(cx + s * xa), ya], za, zb, vary(TILE, k * 0.95));
    for (let z = za - PT / 2; z > zb + 0.1; z -= PT) { const w = 0.055, h = 0.06, c = vary(TILE2, k * (0.94 + 0.12 * r())), xa2 = xa + 0.05, ya2 = ya + (yb - ya) * 0.05 / (xb - xa) + h, yb2 = yb + h;
      const A = [(cx + s * xa2), ya2, z + w], Bq = [(cx + s * xb), yb2, z + w], C = [(cx + s * xb), yb2, z - w], D = [(cx + s * xa2), ya2, z - w];
      if (s > 0) quad(D, C, Bq, A, c); else quad(A, Bq, C, D, c);
      if (s > 0) quad([(cx + s * xa2), ya2 - h, z + w], [(cx + s * xb), yb2 - h, z + w], [(cx + s * xb), yb2, z + w], [(cx + s * xa2), ya2, z + w], vary(c, 0.8)); else quad([(cx + s * xb), yb2 - h, z + w], [(cx + s * xa2), ya2 - h, z + w], [(cx + s * xa2), ya2, z + w], [(cx + s * xb), yb2, z + w], vary(c, 0.8)); } };
  return { marugawara, noshi, onigawara, slope, boxL, quadL };
}

// ───────────────────────── 舞台 ─────────────────────────
export function buildStage7({ B, WH, GL, mulberry, WIDE, period, CELL, uvc, card }) {
  // AR7（docs/148 §3）：共通の絵（街の部品の絵、AT.tex[2]）の区画を使う＝漆喰の壁のむら・灯った部屋の中。無ければ従来の無地
  const PLANKUV = CELL && uvc && CELL.plank && Q.get('plank7') !== '0' ? uvc(CELL.plank) : null, WALLUV = CELL && uvc && CELL.wallPlain ? uvc(CELL.wallPlain) : WH, ROOMUV = CELL && uvc && CELL.room ? uvc(CELL.room) : GL, WINR = [1.0, 0.92, 0.82];
  const r = mulberry(5150707), stat = { planks: 0, tiles: 0, houses: 0, gaps: 0, drying: 0, buckets: 0, antennas: 0, windows: 0, tris0: B.p.i.length / 3, period, at: { gap: [], drying: [] } };
  const inv = (x) => (Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);
  const P = (x, y, z) => [inv(x), y, z];
  const box = (x0, y0, z0, x1, y1, z1, col, em = 0) => B.p.box(inv(Math.min(x0, x1)), y0, Math.min(z0, z1), inv(Math.max(x0, x1)), y1, Math.max(z0, z1), { all: em > 0 ? GL : WH }, col, em);   // 光る物は光の区画（GL）の uv：発光は絵の a に掛かる
  const cyl = (x, y0, z, r0, r1, h, seg, col, em = 0) => B.p.cyl(inv(x), y0, z, r0, r1, h, seg, em > 0 ? GL : WH, col, em);
  const quad = (a, b, c, d, col, em = 0) => B.p.quad(P(...a), P(...b), P(...c), P(...d), em > 0 ? GL : WH, col, em);
  const vary = (c, k) => c.map((v) => v * k);
  // 高低差（R.terrain）は頂点ごとに高さを足すので、進む向きに長い面は 3m 以下に割る（長い一枚の面は端と端を直線で結ぶ＝段や波で丸瓦の上に浮いて覆い隠した）。割った間の面（前後の小口）は描かない
  const boxL = (x0, y0, z0, x1, y1, z1, col, em = 0) => { const za = Math.max(z0, z1), zb = Math.min(z0, z1), n = Math.max(1, Math.ceil((za - zb) / 1.5)), X0 = inv(Math.min(x0, x1)), X1 = inv(Math.max(x0, x1)), uv = em > 0 ? GL : WH;
    for (let i = 0; i < n; i++) { const a = za - (za - zb) * i / n, b = za - (za - zb) * (i + 1) / n; B.p.box(X0, y0, b, X1, y1, a, { px: uv, nx: uv, py: uv, pz: i === 0 ? uv : null, nz: i === n - 1 ? uv : null, ny: null, all: null }, col, em); } };
  const quadL = (pa, pb, za, zb, col) => { const n = Math.max(1, Math.ceil((za - zb) / 1.5)); for (let i = 0; i < n; i++) { const a = za - (za - zb) * i / n, b = za - (za - zb) * (i + 1) / n; quad([pa[0], pa[1], a], [pb[0], pb[1], a], [pb[0], pb[1], b], [pa[0], pa[1], b], col); } };   // 横の 2 点 pa→pb の帯を z で割る
  const cloth = (a, ux, uz, w, h, nx, ny, kind, col, stiffTop = 1) => {   // 揺れる布（吊り元の上の辺から下へ。kind 1 幟・3 短冊）
    const ph = r() * 6.28, V = (i, j) => { const u = i / nx, v = j / ny, rr = h * v; return { p: P(a[0] + ux * w * u, a[1] - h * v, a[2] + uz * w * u), s: [Math.pow(Math.min(1, rr / Math.max(0.3, h * stiffTop)), 0.8), kind * 10 + ph, u, rr] }; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), V(i, j)];
      B.p.quad(q[0].p, q[1].p, q[2].p, q[3].p, WH, col, 0, undefined, q.map((o) => o.s)); B.p.quad(q[1].p, q[0].p, q[3].p, q[2].p, WH, col.map((c) => c * 0.85), 0, undefined, [q[1].s, q[0].s, q[3].s, q[2].s]); } };
  const Z0 = 26, Z1 = Z0 - period, KIT = makeRoofKit({ B, WH, mulberry, WIDE, rand: r });   // 瓦屋根の部品（他のステージも同じ物を呼ぶ）
  // 屋根の断面（x＝広げた後の横の位置）：走る面＝棟が道に直角の瓦屋根（統括の判定 2026-12-10：板の床は桟橋に見える。走る面そのものを瓦にする）。
  //   |x|≤6.0：平瓦の上に丸瓦の列が「進む向き」に通る（足元から屋根と読める筋）。横は平ら（二人は |x|≤5.6 まで動く＝足は浮かない）。上り（棟へ向かう傾き）は ST6 の h(z) が来てから
  //   縁 6.0〜6.55：熨斗瓦を積んだ降り棟（進む向きに通る銀の段）。その外：隅の面が軒（11m で −2.2m）へ下がる（丸瓦は斜面を下る向き）
  const XL = 6.0, XR = 6.55, XE = 11.0, yRoof = (x) => (x <= XR ? -0.02 : -0.05 - (x - XR) * 0.48);
  const YE = yRoof(XE), YG = -9.5, GAPW = 1.35;   // 軒の高さ・下の地面・路地の半幅

  (stat.sec = stat.sec || {})['gap'] = B.p.i.length / 3;
  // ── 家の区切り：16〜26m ごとに路地（幅 2.2m）。渡り板 2 本が跨ぐ ──
  const cuts = []; for (let z = Z0 - 6 - r() * 6; z > Z1 + 8; z -= 16 + r() * 10) cuts.push(z);
  const segs = []; { let za = Z0; for (const c of cuts) { segs.push([za, c + GAPW]); za = c - GAPW; } segs.push([za, Z1]); }
  if (U.uS7Cut) U.uS7Cut.value = cuts.slice(0, 12).concat(new Array(Math.max(0, 12 - cuts.length)).fill(1e5));   // AR7：路地から立ち上る灯（mat.js の s7Lamp）

  (stat.sec = stat.sec || {})['road'] = B.p.i.length / 3;
  // ── 走る面：平瓦（暗い地）と丸瓦の列（進む向き、0.32m ごと。3.6m ごとに色を揺らす＝瓦の並び）──
  for (const [za, zb] of segs) { const kseg = 0.9 + 0.18 * r();
    KIT.marugawara(-XL, XL, za, zb, { k: kseg, stat, flat: RIB7 });   // 平瓦の溝の地と丸瓦の列（0.4m ごと、背 0.036m、区切り 1.5m。統括の判定：縞の板・波板・太い管に見えた、への直し）
    // 軒先（路地の側の端）：瓦の小口と鼻隠し
    for (const ze of [za, zb]) { if (ze === Z0 || ze === Z1) continue; const sg = ze === za ? 1 : -1;
      box(-XR, -0.42, ze - (sg > 0 ? 0.16 : 0), XR, 0.0, ze + (sg > 0 ? 0 : 0.16), vary(WOOD2, 0.9)); } }
  (stat.sec = stat.sec || {})['planks'] = B.p.i.length / 3;
  // ── 筋：渡り板 2 本（進む向き。路地も跨ぐ）。下に梁 ──
  for (const xb of [-1.75, 2.3]) { let z = Z0, n = 0;
    while (z > Z1 + 0.01) { const zb2 = Math.max(Z1, z - 1.4 - (n % 3) * 0.05), k = 0.86 + 0.24 * (n % 4) / 3;   // 板 1.5m（段で引き伸ばされても蓋の下に入る長さ）
      if (PLANKUV) B.p.box(inv(xb - 0.22), 0.0, zb2 + 0.015, inv(xb + 0.22), 0.05, z, { px: WH, nx: WH, py: PLANKUV, pz: WH, nz: WH }, vary([1.6, 1.42, 1.18], k)); else box(xb - 0.17, 0.0, zb2 + 0.015, xb + 0.17, 0.045, z, vary(WOOD, k));   // AR7：渡り板は幅 0.44m、共通の絵の板（木目・継ぎ）で明るく（統括：通り道が見えるように） box(xb - 0.1, 0.045, zb2 + 0.1, xb - 0.06, 0.05, zb2 + 0.14, [0.16, 0.15, 0.15]); box(xb + 0.06, 0.045, zb2 + 0.1, xb + 0.1, 0.05, zb2 + 0.14, [0.16, 0.15, 0.15]);
      stat.planks++; n++; z = zb2; } }
  for (const c of cuts) { for (const dz of [-0.75, 0, 0.75]) box(-2.3, -0.45, c + dz - 0.07, 2.9, -0.0, c + dz + 0.07, WOOD2); stat.gaps++; stat.at.gap.push(+c.toFixed(1)); }

  (stat.sec = stat.sec || {})['lanterns'] = B.p.i.length / 3;
  // ── 降り棟の外の縁に、祭りの提灯（低い竹の柱、3.2m ごと、左右互い違い）：画面の両端に暖の灯の列（月の銀の対。統括の判定：暖と寒の対を画の中に必ず一つ）。遊ぶ範囲の外・高さ 1.1m 以下 ──
  // AR7（docs/148 §3）：置き場所は区間の元の z で 3.2m ごと・左右互い違い（mat.js の s7Lamp が同じ式で灯の溜まりを瓦に落とす）。路地の上は飛ばす。1.3 倍に大きく、紙の白い縁と朱の帯
  const inGap = (z, m) => cuts.some((c) => Math.abs(z - c) < GAPW + m);
  for (let n = 0, z = Z0 - 1.0; z > Z1 + 0.8; n++, z = Z0 - 1.0 - 3.2 * n) { if (inGap(z, 0.5)) continue; const sx = (n % 2 ? 1 : -1) * (XR + 0.22), zz = z;
    cyl(sx, -0.1, zz, 0.035, 0.03, 1.3, 5, [0.30, 0.27, 0.18]); box(sx - (sx > 0 ? 0.32 : 0), 1.12, zz - 0.02, sx + (sx > 0 ? 0 : 0.32), 1.16, zz + 0.02, [0.30, 0.27, 0.18]);
    const lx = sx + (sx > 0 ? -0.28 : 0.28); cyl(lx, 0.50, zz, 0.18, 0.21, 0.26, 8, [1.0, 0.52, 0.22], 1.3); cyl(lx, 0.76, zz, 0.21, 0.18, 0.26, 8, [1.0, 0.52, 0.22], 1.3);
    cyl(lx, 0.68, zz, 0.215, 0.215, 0.07, 8, [0.95, 0.22, 0.10], 1.2);
    cyl(lx, 1.02, zz, 0.11, 0.11, 0.06, 6, [0.12, 0.1, 0.1]); cyl(lx, 0.46, zz, 0.11, 0.11, 0.05, 6, [0.12, 0.1, 0.1]); box(lx - 0.008, 1.08, zz - 0.008, lx + 0.008, 1.12, zz + 0.008, [0.1, 0.1, 0.1]); stat.lanterns = (stat.lanterns || 0) + 1; }
  // AR7（docs/148 §3）：祭りの提灯の綱（両脇 |x|＝7.35、竹の柱 6.4m ごと、綱は弛み、提灯 1.6m ごと）＝画面の両端に暖の灯の列が奥へ連なる（S1・S2 の提灯の列と同じ役）。
  //   相手の輪郭の周り（画面の上の中ほど）に掛からないよう、道の外・高さ 2.3m 以下。紙の提灯は揺れる（揺れ kind 3、上が吊り元）
  { const XS = 7.35, PH = 2.75, SAG = 0.38, SP = 6.4, W = B.wire;
    const wseg = (a, b) => { let prev = null; for (let i = 0; i <= 8; i++) { const t = i / 8, pt = [inv(a[0] + (b[0] - a[0]) * t), a[1] + (b[1] - a[1]) * t - SAG * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
      if (prev) { const k = W.p.length / 3, nx = [pt[0] * 2 - prev[0], pt[1] * 2 - prev[1], pt[2] * 2 - prev[2]]; W.p.push(...prev, ...prev, ...pt, ...pt); W.n.push(...pt, ...pt, ...nx, ...nx); W.s.push(-1, 1, -1, 1); W.w.push(0.012, 0.012, 0.012, 0.012); W.k.push(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0); W.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } prev = pt; } };
    for (const s of [-1, 1]) for (let n = 0, z = Z0 - 2.6 - (s > 0 ? 3.2 : 0); z - SP > Z1 + 0.5; n++, z -= SP) { const zb = z - SP, x = s * XS, y0 = yRoof(XS);
      if (!inGap(z, 0.3)) { cyl(x, y0 - 0.1, z, 0.045, 0.04, PH - y0 + 0.15, 5, [0.30, 0.27, 0.18]); stat.poles7 = (stat.poles7 || 0) + 1; }
      wseg([x, PH, z], [x, PH, zb]);
      for (let k = 1; k < 4; k++) { const t = k / 4, zz = z - SP * t, yc = PH - SAG * 4 * t * (1 - t) - 0.16, h = 0.48, rr = 0.2, ph = ((zz * 1.7) % 6.28 + 6.28) % 6.28;
        const lc = (k + n) % 3 === 0 ? [1.0, 0.86, 0.55] : [1.0, 0.50, 0.20];
        const SWK = (yy) => [Math.min(1, (yc - yy) / 0.8) * 0.5, 30 + ph, 0, yc - yy];   // 揺れ（kind 3、吊り元からの距離で重み）
        const lant = (y0l, y1l, r0, r1, col, em) => { for (let i = 0; i < 8; i++) { const a0 = i / 8 * 6.2832, a1 = (i + 1) / 8 * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
          B.p.quad(P(x + c0 * r0, y0l, zz + s0 * r0), P(x + c1 * r0, y0l, zz + s1 * r0), P(x + c1 * r1, y1l, zz + s1 * r1), P(x + c0 * r1, y1l, zz + s0 * r1), em > 0 ? GL : WH, col, em, [[c0, 0, s0], [c1, 0, s1], [c1, 0, s1], [c0, 0, s0]], [SWK(y0l), SWK(y0l), SWK(y1l), SWK(y1l)]); } };
        lant(yc - h, yc - h * 0.5, rr * 0.8, rr, lc, 0.7); lant(yc - h * 0.5, yc, rr, rr * 0.8, lc, 0.7); lant(yc, yc + 0.05, rr * 0.5, rr * 0.5, [0.12, 0.1, 0.1], 0); stat.hung7 = (stat.hung7 || 0) + 1; } } }   // 三角形の峰（qa_occ 129.6k）を下げるため帯と下の口は無し（1 つ 48 三角形）
  // AR7（docs/148 §3）：屋根の上の暮らし（共通の街の部品の葉の絵＝植木鉢の寄せ・草）。降り棟の外の斜面、遊ぶ面の外・高さ 0.8m 以下。
  //   植木鉢は 4〜6m ごと左右互い違い（提灯の柱を避ける）、棟の根の草（瓦の間に生えたぺんぺん草）はまばらに。色は月夜の光と提灯の溜まりで決まる（頂点色は少し落とす）
  if (card && Q.get('life7') !== '0') { let n = 0; for (let z = Z0 - 2.0; z > Z1 + 1; z -= 4.2 + r() * 1.8, n++) { if (inGap(z, 0.8)) continue;
      const sd = n % 2 ? 1 : -1, x = sd * (7.0 + r() * 0.3), y = yRoof(Math.abs(x)) - 0.05;   // 道のすぐ脇（遊ぶ面の外 |x|≥6.9。戦いのカメラに入る）
      card('pots', inv(x), y, z, 1.15 + r() * 0.4, 0.62 + r() * 0.2, 'x', [0.82, 0.86, 0.9]); stat.pots7 = (stat.pots7 || 0) + 1;
      if (r() < 0.55) { const x2 = -sd * (6.62 + r() * 0.1); card('weeds', inv(x2), 0.0, z - 1.3, 0.7 + r() * 0.4, 0.22 + r() * 0.12, 'z', [0.62, 0.74, 0.55]); stat.weeds7 = (stat.weeds7 || 0) + 1; } } }
  // AR7（docs/148 §6、統括の差し戻し「戦いのカメラに入る距離に物を」）：道のすぐ脇（|x| 6.95〜7.3、遊ぶ面の外、高さ 1.1m 以下）に石灯籠と天水桶を間を空けて。
  //   石灯籠は火袋に灯（暖の点）、天水桶は桶と台。互い違い・路地の上は飛ばす
  if (Q.get('near7') !== '0') { const ST = [0.42, 0.42, 0.44], STD = [0.30, 0.30, 0.32]; let n = 0;
    for (let z = Z0 - 5.5; z > Z1 + 2; z -= 9.5 + r() * 5, n++) { if (inGap(z, 1.0)) continue; const sd = n % 2 ? -1 : 1, x = sd * 7.0, y0 = yRoof(7.0) - 0.04;
      if (n % 3 !== 2) {   // 石灯籠
        box(x - 0.2, y0, z - 0.2, x + 0.2, y0 + 0.1, z + 0.2, STD); cyl(x, y0 + 0.1, z, 0.07, 0.07, 0.42, 6, ST);
        box(x - 0.17, y0 + 0.52, z - 0.17, x + 0.17, y0 + 0.58, z + 0.17, ST);
        box(x - 0.12, y0 + 0.58, z - 0.12, x + 0.12, y0 + 0.82, z + 0.12, [1.0, 0.62, 0.28], 2.2);
        for (const dx of [-1, 1]) box(x + dx * 0.12 - 0.025, y0 + 0.58, z - 0.13, x + dx * 0.12 + 0.025, y0 + 0.82, z + 0.13, STD);
        cyl(x, y0 + 0.82, z, 0.27, 0.06, 0.18, 4, STD); cyl(x, y0 + 1.0, z, 0.05, 0.02, 0.08, 4, STD); stat.toro7 = (stat.toro7 || 0) + 1; }
      else {   // 天水桶
        box(x - 0.35, y0, z - 0.35, x + 0.35, y0 + 0.22, z + 0.35, WOOD2); cyl(x, y0 + 0.22, z, 0.3, 0.3, 0.42, 8, WOOD); cyl(x, y0 + 0.64, z, 0.31, 0.31, 0.03, 8, [0.2, 0.18, 0.16]);
        cyl(x - 0.12, y0 + 0.67, z, 0.15, 0.15, 0.2, 6, WOOD); cyl(x + 0.13, y0 + 0.67, z, 0.15, 0.15, 0.2, 6, WOOD); stat.okeN = (stat.okeN || 0) + 1; } } }
  (stat.sec = stat.sec || {})['sides'] = B.p.i.length / 3;
  // ── 両脇：降り棟（熨斗瓦の段、進む向き）、隅の面（丸瓦は斜面を下る）、軒、下の壁、鬼瓦 ──
  for (const [za, zb] of segs) for (const s of [-1, 1]) {
    const k = 0.92 + 0.14 * r();
    // 降り棟：熨斗瓦 3 段と冠の丸瓦。上の面が月の銀を拾う
    KIT.noshi(s * XL, s * XR, za, zb, { k });
    // 鬼瓦（降り棟の両端。走る面の外）
    for (const ze of [za, zb]) { if (ze === Z0 || ze === Z1) continue; KIT.onigawara(s * XL, s * XR, ze); }
    // 隅の面
    KIT.slope(s, XR, yRoof(XR), XE, YE, za, zb, { k, pitch: Q.has('ribs') ? +Q.get('ribs') : 0.45 });   // 既定 0.45（統括 2026-12-11、?ribs=0.3 で前の形）：隅の面の丸瓦の畝の間（三角形の余りの案、§32）
    // 軒：鼻隠しと軒瓦の列
    boxL(s * XE, YE - 0.34, zb, s * (XE + 0.12), YE + 0.04, za, WOOD2); boxL(s * (XE - 0.1), YE - 0.04, zb, s * (XE + 0.22), YE + 0.1, za, vary(TILE2, k));
    // 下の壁と窓
    { const X0 = inv(Math.min(s * (XE - 0.6), s * (XE - 0.4))), X1 = inv(Math.max(s * (XE - 0.6), s * (XE - 0.4))), wcol = vary(r() < 0.5 ? PLASTER : WALLW, 0.7); for (let zz = za - 0.05; zz > zb + 0.06; zz -= 6) B.p.box(X0, YG, Math.max(zb + 0.05, zz - 6), X1, YE - 0.3, zz, { px: WALLUV, nx: WALLUV, py: WH }, wcol); }
    for (let z = za - 2.5; z > zb + 1.5; z -= 4.5 + r() * 3) if (r() < 0.55) { const y = YG + 2.2 + (r() < 0.5 ? 3.2 : 0); B.p.box(inv(Math.min(s * (XE - 0.42), s * (XE - 0.36))), y, z - 0.6, inv(Math.max(s * (XE - 0.42), s * (XE - 0.36))), y + 1.0, z + 0.6, { all: ROOMUV }, WINR, 2.2); stat.windows++; }
    // 妻の壁（路地の側）
    for (const ze of [za, zb]) { if (ze === Z0 || ze === Z1) continue;
      quad([s * XR, -0.04, ze], [s * XE, YE, ze], [s * XE, YG, ze], [s * XR, YG, ze], vary(PLASTER, 0.45 + 0.1 * r()));
      quad([s * XE, YE, ze], [s * XR, -0.04, ze], [s * XR, YG, ze], [s * XE, YG, ze], vary(PLASTER, 0.45)); } }
  (stat.sec = stat.sec || {})['alley'] = B.p.i.length / 3;
  // ── 路地：底の地面、両側の壁（奥の壁＝手前を向く面に障子の灯が並ぶ＝画面の下の谷に暖の色）──
  for (let z = Z0; z > Z1 + 0.01; z -= 10) box(-75, YG - 0.2, Math.max(Z1, z - 10), 75, YG, z, GND);   // AR7：甍の海（〜60m）の下まで。その外は空の球の遠い町の灯（sky.js）が見える   // 下の地面（高低差で頂点ごとに上下するので 10m ごと）
  for (const c of cuts) { const zf = c - GAPW, zn = c + GAPW;
    B.p.quad(P(-XR, YG, zf), P(XR, YG, zf), P(XR, -0.42, zf), P(-XR, -0.42, zf), WH, vary(PLASTER, 0.3));   // 奥の家の壁（+z を向く）
    B.p.quad(P(XR, YG, zn), P(-XR, YG, zn), P(-XR, -0.42, zn), P(XR, -0.42, zn), WH, vary(PLASTER, 0.25));   // 手前の家の壁（−z を向く）
    // 障子の灯：格子（縦の桟 3〜4 本・横の桟 1 本、暗い木）を前に入れ、発光を 1.5 に（統括の判定 2026-12-11：上から見ると白く飛んだ四角で何か分からなかった）。shoji(x0, y0, x1, y1, z, em, 下の灯の溜まり)
    const shoji = (x0, y0, x1, y1, z, em) => { box(x0, y0, z, x1, y1, z + 0.04, WIN, em); const nv = Math.max(2, Math.round((x1 - x0) / 0.24)); for (let k = 1; k < nv; k++) { const xk = x0 + (x1 - x0) * k / nv; box(xk - 0.016, y0, z + 0.04, xk + 0.016, y1, z + 0.07, WOOD2); }
      box(x0, (y0 + y1) / 2 - 0.016, z + 0.04, x1, (y0 + y1) / 2 + 0.016, z + 0.07, WOOD2); box(x0 - 0.04, y0 - 0.04, z + 0.04, x1 + 0.04, y0, z + 0.08, WOOD2); box(x0 - 0.04, y1, z + 0.04, x1 + 0.04, y1 + 0.04, z + 0.08, WOOD2); stat.windows++; };
    for (let x = -5.6 + r() * 0.4; x < 5.3; x += 1.25 + r() * 0.6) if (r() < (WARMF ? 0.95 : 0.8)) { const y0 = -1.6 - r() * 0.25 - (WARMF ? 0.35 : 0); shoji(x, y0, x + 0.85 + r() * 0.35, y0 + (WARMF ? 1.0 : 0.62), zf, WARMF ? 1.7 : 1.1); }   /* AR7（docs/148 §7）：路地の奥の障子を大きく明るく＝灯の溝が面として読める（?warm7=0 で前） */   // 軒から 1.6m 下へ・灯 1.1（SP の指摘 2026-12-11：遊ぶカメラの高さでは、二階の障子の帯が主人公の胸の後ろに横一列に重なり、暗い着物が溶けて隠れて見えた）   // 二階の障子（軒のすぐ下。上から覗くと見える高さ）
    B.p.quad(P(-XR, -0.42, zf + 0.05), P(XR, -0.42, zf + 0.05), P(XR, -0.3, zf + 0.05), P(-XR, -0.3, zf + 0.05), GL, [0.9, 0.55, 0.30], 0.3);   // 軒裏に映る灯（谷の橙の線）
    for (let x = -5 + r(); x < 5; x += 2.6 + r()) if (r() < 0.6) { shoji(x, YG + 1.0, x + 1.2, YG + 2.4, zf, 1.6);
      quad([x - 0.4, YG + 0.02, zf + 1.6], [x + 1.6, YG + 0.02, zf + 1.6], [x + 1.6, YG + 0.02, zf + 0.05], [x - 0.4, YG + 0.02, zf + 0.05], [0.42, 0.27, 0.15], 0.6); }   // 窓の下の地面に漏れた灯の溜まり（路地の底が見える）
    for (let x = -5.4; x < 5.4; x += 0.9) quad([x, YG + 0.01, zn - 0.1], [x + 0.8, YG + 0.01, zn - 0.1], [x + 0.8, YG + 0.01, zf + 0.1], [x, YG + 0.01, zf + 0.1], vary([0.16, 0.15, 0.14], 0.8 + 0.4 * r())); }   // 路地の敷石（帯の色の揺れ）

  (stat.sec = stat.sec || {})['props'] = B.p.i.length / 3;
  // ── 屋根の上の物（遊ぶ面の外 |x|≥6.2：相手の輪郭の周りに背の高い物を置かない）──
  let zi = 0;
  for (const [za, zb] of segs) { const len = za - zb; if (len < 8) continue; const s = zi++ % 2 ? 1 : -1;
    // 物干し台：急な面の上に柱で水平の台、手すり、竿に洗濯物（浴衣・手拭い。揺れる）
    { const zc = za - len * (0.3 + 0.4 * r()), x0 = 7.2, x1 = 10.0, y = 0.1, hz = 1.6;
      for (const xx of [x0, x1]) for (const zz of [zc - hz, zc + hz]) box(s * xx - 0.06, yRoof(xx) - 0.1, zz - 0.06, s * xx + 0.06, y, zz + 0.06, WOOD2);
      box(s * x0, y - 0.08, zc - hz, s * x1, y, zc + hz, WOOD);
      for (const zz of [zc - hz, zc + hz]) box(s * x0, y, zz - 0.03, s * x1, y + 0.8, zz + 0.03, WOOD2);
      box(s * x1 - 0.03, y, zc - hz, s * x1 + 0.03, y + 0.8, zc + hz, WOOD2);
      const yp = y + 1.75; box(s * (x0 + 0.2) - 0.03, y, zc - hz, s * (x0 + 0.2) + 0.03, yp, zc - hz + 0.06, WOOD2); box(s * (x0 + 0.2) - 0.03, y, zc + hz - 0.06, s * (x0 + 0.2) + 0.03, yp, zc + hz, WOOD2);
      box(s * (x0 + 0.2) - 0.02, yp - 0.04, zc - hz, s * (x0 + 0.2) + 0.02, yp, zc + hz, [0.55, 0.56, 0.58]);   // 竿
      const CL = [[0.86, 0.88, 0.92], [0.20, 0.27, 0.48], [0.88, 0.86, 0.80], [0.62, 0.30, 0.28]];
      for (let i = 0; i < 4; i++) { const z0 = zc - hz + 0.25 + i * 0.78; cloth([s * (x0 + 0.2), yp - 0.02, z0], 0, -1, 0.62, i % 2 ? 1.25 : 0.7, 2, 3, 3, CL[(i + zi) % 4], 0.6); }
      for (const zz of [zc - hz + 0.05, zc + hz - 0.05]) { const xl = s * (x0 + 0.2); box(xl - 0.01, yp - 0.45, zz - 0.01, xl + 0.01, yp, zz + 0.01, [0.2, 0.2, 0.2]); cyl(xl, yp - 0.86, zz, 0.15, 0.17, 0.42, 8, [1.0, 0.52, 0.24], 2.6); cyl(xl, yp - 0.9, zz, 0.1, 0.1, 0.04, 6, [0.12, 0.1, 0.1]); }   // 提灯（暖の灯。月の銀の対）
      stat.drying++; stat.at.drying.push([s * 7.8, +zc.toFixed(1)]); }
    // 天水桶（棟の近く、遊ぶ面の外）：台と三段の桶
    { const zc = za - len * (0.15 + 0.2 * r()), x = 7.4 * -s; const y0 = yRoof(7.4); box(x - 0.45, y0, zc - 0.45, x + 0.45, y0 + 0.35, zc + 0.45, WOOD2);
      cyl(x, y0 + 0.35, zc, 0.42, 0.42, 0.55, 10, WOOD); cyl(x - 0.18, y0 + 0.9, zc, 0.22, 0.22, 0.3, 8, WOOD); cyl(x + 0.18, y0 + 0.9, zc, 0.22, 0.22, 0.3, 8, WOOD); cyl(x, y0 + 1.2, zc, 0.22, 0.22, 0.3, 8, WOOD); stat.buckets++; }
    // テレビのアンテナ（軒の近く。細い柱と横木）
    { const zc = zb + len * (0.25 + 0.5 * r()), x = s * (10.0 + r() * 0.6), y0 = yRoof(Math.abs(x)); const M = [0.42, 0.43, 0.46];
      cyl(x, y0, zc, 0.03, 0.025, 3.0, 5, M); for (let i = 0; i < 3; i++) { const y = y0 + 2.2 + i * 0.32, w = 0.9 - i * 0.18; box(x - 0.015, y, zc - w, x + 0.015, y + 0.025, zc + w, M); }
      box(x - 0.6, y0 + 2.95, zc - 0.015, x + 0.6, y0 + 2.98, zc + 0.015, M); stat.antennas++; }
    // 天窓・煙出し
    { const zc = zb + len * (0.6 + 0.3 * r()), x = s * 8.7, y0 = yRoof(8.7); box(x - 0.5, y0 - 0.1, zc - 0.6, x + 0.5, y0 + 0.35, zc + 0.6, [0.30, 0.32, 0.36]); box(x - 0.42, y0 + 0.35, zc - 0.52, x + 0.42, y0 + 0.37, zc + 0.52, [0.20, 0.26, 0.34]); } }

  (stat.sec = stat.sec || {})['sea'] = B.p.i.length / 3;
  // ── 甍の海（両脇 |x| 12〜110）：家の箱と切妻。遠いほど大きく単純、窓の灯は少し ──
  // sealite（三角形の余り、統括 2026-12-11）：道から見えない面（屋根の下の上面・道の反対側・棟と窓の薄い箱の裏と脇）を描かない。?sealite=0 で前の形（6 面の箱）
  const LITE = Q.get('sealite') !== '0', boxF = (x0, y0, z0, x1, y1, z1, fs, col, em = 0, uvO = null) => { const uv = uvO || (em > 0 ? GL : WH), F = {}; for (const k of fs) F[k] = uv; B.p.box(inv(Math.min(x0, x1)), y0, Math.min(z0, z1), inv(Math.max(x0, x1)), y1, Math.max(z0, z1), F, col, em); };
  const COLS = [14.5, 23, 33, 45, 59, 76, 96].slice(0, Q.has('seacols') ? +Q.get('seacols') : 5);   // 既定で遠い 2 列（76・96m）を外す（統括 2026-12-11、?seacols=7 で前の形）（三角形の余りの案、§32）
  for (const s of [-1, 1]) COLS.forEach((xc, ci) => { const far = ci / (COLS.length - 1);
    for (let z = Z0 - r() * 4; z > Z1 + 2; ) { const w = 6 + r() * 4 + far * 4, d = 7 + r() * 3 + far * 4, zc = z - w / 2, x = s * (xc + (r() - 0.5) * 2); B.p.anchored(zc, () => {   // 家は据える所の高さでまるごと上下する（歪めない）
      const ridge = -1.2 - r() * 2.4 - far * 1.5 + (ci === 0 ? 0.6 : 0) - (ci >= 1 && Q.get('sealow') !== '0' ? 1.2 + 0.9 * ci : 0),   /* AR7（docs/148 §3）：二列目から外は町が谷へ下る（低い屋根）＝遊ぶカメラの上の帯に、遠い町の灯と霞の層が見える。?sealow=0 で前 */ eave = ridge - 1.6 - r() * 0.6, alongZ = r() < 0.55, k = 0.85 + 0.25 * r();
      // 壁
      const near = s > 0 ? 'nx' : 'px', wc = vary(r() < 0.5 ? PLASTER : WALLW, 0.42 + 0.1 * r()); if (LITE) boxF(x - d / 2 + 0.3, YG, zc - w / 2 + 0.3, x + d / 2 - 0.3, eave, zc + w / 2 - 0.3, [near, 'pz', 'nz'], vary(wc, 1.35), 0, WALLUV); else box(x - d / 2 + 0.3, YG, zc - w / 2 + 0.3, x + d / 2 - 0.3, eave, zc + w / 2 - 0.3, wc);
      // 切妻（棟が z 向きか x 向きか）
      const xa = x - d / 2, xb = x + d / 2, za2 = zc + w / 2, zb2 = zc - w / 2, c = vary(TILE, k), c2 = vary(TILE, k * 0.8);
      if (alongZ) { B.p.quad(P(xa, eave, za2), P(x, ridge, za2), P(x, ridge, zb2), P(xa, eave, zb2), WH, c); B.p.quad(P(x, ridge, za2), P(xb, eave, za2), P(xb, eave, zb2), P(x, ridge, zb2), WH, c2);
        B.p.quad(P(xa, eave, za2), P(xb, eave, za2), P(x, ridge, za2), P(x, ridge, za2), WH, vary(PLASTER, 0.35)); if (LITE) boxF(x - 0.15, ridge - 0.05, zb2, x + 0.15, ridge + 0.14, za2, ['py', near], vary(RIDGE, k)); else box(x - 0.15, ridge - 0.05, zb2, x + 0.15, ridge + 0.14, za2, vary(RIDGE, k)); }
      else { B.p.quad(P(xa, eave, za2), P(xb, eave, za2), P(xb, ridge, zc), P(xa, ridge, zc), WH, c); B.p.quad(P(xb, eave, zb2), P(xa, eave, zb2), P(xa, ridge, zc), P(xb, ridge, zc), WH, c2);
        B.p.quad(P(xa, eave, zb2), P(xa, eave, za2), P(xa, ridge, zc), P(xa, ridge, zc), WH, vary(PLASTER, 0.35)); B.p.quad(P(xb, eave, za2), P(xb, eave, zb2), P(xb, ridge, zc), P(xb, ridge, zc), WH, vary(PLASTER, 0.35));
        if (LITE) boxF(xa, ridge - 0.05, zc - 0.15, xb, ridge + 0.14, zc + 0.15, ['py', 'pz'], vary(RIDGE, k)); else box(xa, ridge - 0.05, zc - 0.15, xb, ridge + 0.14, zc + 0.15, vary(RIDGE, k)); }
      // 窓の灯（道の側の壁。近い列ほど多い）
      if (r() < 0.45 - far * 0.25) { const xw = s > 0 ? x - d / 2 + 0.28 : x + d / 2 - 0.28, yw = eave - 1.6 - r() * 2.5; if (LITE) boxF(xw - 0.04, yw, zc - 0.5, xw + 0.04, yw + 0.9, zc + 0.5, [near], WINR, 2.0, ROOMUV); else box(xw - 0.04, yw, zc - 0.5, xw + 0.04, yw + 0.9, zc + 0.5, WIN, 2.0); stat.windows++; }
      if (WARMF && ci === 0 && r() < 0.6) { const zw = zc + w / 2 - 0.25, xw = x + (r() - 0.5) * d * 0.2, hw = Math.min(d * 0.38, 2.4); boxF(xw - hw, eave - 1.75, zw - 0.04, xw + hw, eave - 0.35, zw + 0.03, ['pz'], WINR, 2.2, ROOMUV);   // AR7：一列目の家の道を向く壁に大きな灯った障子（低い屋根の窓の灯が面で読める）
        for (let k = 1; k < 6; k++) boxF(xw - hw + 2 * hw * k / 6 - 0.025, eave - 1.75, zw + 0.03, xw - hw + 2 * hw * k / 6 + 0.025, eave - 0.35, zw + 0.06, ['pz'], WOOD2); stat.bigWin7 = (stat.bigWin7 || 0) + 1; }
      if (r() < 0.5 - far * 0.2) { const zw = zc + w / 2 - 0.26, yw = eave - 1.3 - r() * 2.0, xw = x + (r() - 0.5) * d * 0.4; if (LITE) boxF(xw - 0.55, yw, zw - 0.04, xw + 0.55, yw + 0.85, zw + 0.03, ['pz'], WINR, 2.0, ROOMUV); else box(xw - 0.55, yw, zw - 0.04, xw + 0.55, yw + 0.85, zw + 0.03, WIN, 2.0); stat.windows++; }   // 手前（+z）の壁の障子の灯：道から見える
      }); stat.houses++; z -= w + 0.4 + r() * 1.5; } });

  (stat.sec = stat.sec || {})['end'] = B.p.i.length / 3; window.__s7sec = stat.sec;
  stat.tris = B.p.i.length / 3 - stat.tris0; delete stat.tris0;
  return { stat, attach: (root, mats) => attachStage7(root, mats, WH, GL) };
}

// ───────────────────────── 遠くの丘：本堂の大屋根・五重塔・丘を上る家並み（カメラについてくる遠景）─────────────────────────
// boards（main.js がカメラの z に合わせて動かす群）に入れる。位置は丘までの距離 S7.dist で、組を倒すごとに近づく。月を背に塔の影が立つ（光らせない）
const HILL = { mesh: null };
function attachStage7(root, mats, WH, GL) {
  const b = { p: [], n: [], u: [], c: [], e: [], i: [] };
  const push = (a, bb, c, d, col, em = 0) => { const k = b.p.length / 3; b.p.push(...a, ...bb, ...c, ...d);
    const ux = bb[0] - a[0], uy = bb[1] - a[1], uz = bb[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
    const UV = em > 0 ? GL : WH; for (let j = 0; j < 4; j++) { b.n.push(...n); b.c.push(...col); b.e.push(em); } b.u.push(UV[0], UV[3], UV[2], UV[3], UV[2], UV[1], UV[0], UV[1]); b.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const bx = (x0, y0, z0, x1, y1, z1, col, em = 0) => { push([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, em); push([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, em);
    push([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, em); push([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, em); push([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, em); };
  // 寄棟・入母屋の屋根（四方へ反る。xz の中心・半幅・軒の高さ・棟の高さ・反り）
  const hip = (cx, cz, hw, hd, ye, yr, col, ridgeK = 0.45) => { const rw = hw * ridgeK, o = 1.6;
    push([cx - hw - o, ye, cz + hd + o], [cx + hw + o, ye, cz + hd + o], [cx + rw, yr, cz], [cx - rw, yr, cz], col);
    push([cx + hw + o, ye, cz - hd - o], [cx - hw - o, ye, cz - hd - o], [cx - rw, yr, cz], [cx + rw, yr, cz], col.map((v) => v * 0.8));
    push([cx - hw - o, ye, cz - hd - o], [cx - hw - o, ye, cz + hd + o], [cx - rw, yr, cz], [cx - rw, yr, cz], col.map((v) => v * 0.7));
    push([cx + hw + o, ye, cz + hd + o], [cx + hw + o, ye, cz - hd - o], [cx + rw, yr, cz], [cx + rw, yr, cz], col.map((v) => v * 0.9)); };
  const HK = Q.get('hill7') === '0' ? 1 : 1.7;   // AR7（docs/148 §7）：丘の町の稜線を一段明るい板に（中景と遠景を分ける。?hill7=0 で前）
  const SIL = [0.06, 0.065, 0.085].map((v) => v * HK), SIL2 = [0.09, 0.095, 0.12].map((v) => v * HK), ROOFC = [0.14, 0.15, 0.19].map((v) => v * HK);
  // 丘：前（z＝0）から奥へ上る斜面。家並みの段（遠いほど高い）
  push([-260, -12, 0], [260, -12, 0], [260, 20, -140], [-260, 20, -140], [0.022, 0.024, 0.034]);
  // 丘を上る家並み：段々に（行ごとに高く）、屋根は月の側が少し明るい。窓の灯は手前の壁に、まばらに。寺の森は暗い塊
  let sd = 7; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const HL = Q.get('hilllite') === '0' ? 1 : 1.8;   // 既定で入（統括 2026-12-11、?hilllite=0 で前の形）：奥の行（4 行目から）の家の間を 1.8 倍に（三角形の余りの案、§32）
  for (let row = 0; row < 10; row++) for (let x = -230 + rn() * 12; x < 230; x += (11 + rn() * 7) * (row >= 4 ? HL : 1)) { const z = -6 - row * 13 - rn() * 4, y = -12 + (row * 13 + 6) * (32 / 140), hw = 3.5 + rn() * 2, hd = 3 + rn();
    if (Math.abs(x - 18) < 34 && row > 6) continue;   // 本堂の前は境内（空ける）
    bx(x - hw, y - 3, z - hd, x + hw, y + 3, z + hd, SIL2); hip(x, z, hw, hd, y + 3, y + 5.5, ROOFC.map((v) => v * (0.8 + 0.4 * rn())), 0.5);
    if (rn() < 0.62) bx(x - 0.9, y - 0.6, z + hd + 0.01, x + 0.9, y + 0.8, z + hd + 0.05, WIN, 2.8);   // AR7：丘の町は灯が多い（下の町の灯の層。docs/148 §4）
    if (rn() < 0.35) bx(x + 1.4, y + 0.2, z + hd + 0.01, x + 2.6, y + 1.3, z + hd + 0.05, [1.0, 0.75, 0.45], 2.4); }
  for (let i = 0; i < 26; i++) { const x = -90 + rn() * 200, z = -90 - rn() * 50, y = 9 + rn() * 6; bx(x - 6, y, z - 6, x + 6, y + 9 + rn() * 5, z + 6, [0.02, 0.028, 0.03]); }   // 寺の森
  // 本堂の大屋根（丘の上。道の正面、やや左）
  const HX = 18, HZ = -150, HY = 22;   // AR7：月を −6° へ移したので本堂は右、塔は左（月の前）
  bx(HX - 22, HY - 4, HZ - 14, HX + 22, HY + 7, HZ + 14, SIL); hip(HX, HZ, 24, 15, HY + 7, HY + 22, ROOFC, 0.55);
  bx(HX - 13, HY + 21.6, HZ - 0.8, HX + 13, HY + 23.2, HZ + 0.8, SIL2);   // 大棟
  for (const s of [-1, 1]) bx(HX + s * 13 - 0.9, HY + 21.6, HZ - 0.9, HX + s * 13 + 0.9, HY + 25.5, HZ + 0.9, SIL2);   // 鴟尾の塊
  // 五重塔（月を背に立つ。道の先の右。docs/137 ST7：塔は影の形で呼ぶ）
  const TX = -37, TZ = -120, TY = 25.6;   // 組 4〜6（カメラから約 350m）で相輪と最上層が月（方位 6°・高さ 9.5°・半径 1.55°）の円盤に重なる：x＝350·tan6°、相輪の中ほど＝350·tan9.5°＋カメラ 3m（統括の注文：塔の上の方が月の前）
  bx(TX - 7, TY - 12, TZ - 7, TX + 7, TY + 1, TZ + 7, SIL); bx(TX - 12, TY - 16, TZ - 12, TX + 12, TY - 9, TZ + 12, [0.02, 0.028, 0.03]);   // 基壇と、塔の立つ高み（森）
  for (let k = 0; k < 5; k++) { const w = 5.2 - k * 0.55, y = TY + 1 + k * 6.2; bx(TX - w * 0.62, y, TZ - w * 0.62, TX + w * 0.62, y + 3.3, TZ + w * 0.62, SIL); hip(TX, TZ, w, w, y + 3.3, y + 5.6, SIL2, 0.05); }
  bx(TX - 0.32, TY + 1 + 5 * 6.2, TZ - 0.32, TX + 0.32, TY + 1 + 5 * 6.2 + 11, TZ + 0.32, [0.10, 0.10, 0.12]);   // 相輪
  for (let k = 0; k < 9; k++) bx(TX - 0.75, TY + 33 + k * 0.95, TZ - 0.75, TX + 0.75, TY + 33.18 + k * 0.95, TZ + 0.75, [0.12, 0.12, 0.14]);   // 九輪
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(b.e, 1)); g.setIndex(b.i);
  g.setAttribute('aAnc', new THREE.Float32BufferAttribute(new Float32Array(b.p.length / 3).fill(1e5), 1));   // 高低差：丘は地形で曲げない（据える z を始まりより後ろへ＝高さ 0。ずれる −ref は毎コマ位置で戻す）。曲げると先の道の高さで空へ持ち上がった
  for (const o of root.children) if (o.userData.board && o.geometry && o.geometry.type === 'CylinderGeometry') o.visible = false;   // 描いた遠景の輪（夕の街・山・ビル）は出さない：遠くは甍の海と丘
  const m = new THREE.Mesh(g, mats.p); m.frustumCulled = false; m.userData.board = true; m.userData.cast = false; m.position.set(0, 0, -S7.dist); root.add(m); HILL.mesh = m; HILL.tris = b.i.length / 3;
  attachSteps(root, mats, WH, GL);
  attachLedges(root, mats, WH, GL);
  attachRidge(root, mats, WH, GL);
  attachLane(root, mats, WH, GL);
}

// ───────────────────────── 段（上の屋根へ跳び上がる所）の据え物：上の家の端の壁（docs/137 ST7 §15）─────────────────────────
// 高低差の段（R.terrain の steps、dh＞0）は道のりで決まり、繰り返さない。街の区間（繰り返す）の瓦は段の 0.5m で縦に引き伸ばされるので、その手前に上の家の端の壁を立てて覆う。
//   頂点は道のり s の相対（z＝−s）で作り、毎コマ mesh.position.z＝R.terrain.zs（負けて戻る時の付け直しにも合う）。高さは頂点ごと（段の手前の低い側の地面）＋ y
const STEPS = { mesh: null };
// 道のり s の相対で作る据え物の面の束（段の壁・越屋根）：四角の面 push と箱 bx（下の面は無し）、mesh で一つの形にする
function quadBuf(WH, GL) {
  const b = { p: [], n: [], u: [], c: [], e: [], i: [] };
  const push = (a, bb, c, d, col, em = 0, nrm) => { const k = b.p.length / 3; b.p.push(...a, ...bb, ...c, ...d);   /* col・nrm は頂点ごとの並び（4 つ）でもよい（瓦の部品 makeRoofKit から呼ぶ時） */
    const ux = bb[0] - a[0], uy = bb[1] - a[1], uz = bb[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
    const UV = em > 0 ? GL : WH, pc = Array.isArray(col[0]), pn = nrm && Array.isArray(nrm[0]); for (let j = 0; j < 4; j++) { b.n.push(...(pn ? nrm[j] : nrm || n)); b.c.push(...(pc ? col[j] : col)); b.e.push(em); } b.u.push(UV[0], UV[3], UV[2], UV[3], UV[2], UV[1], UV[0], UV[1]); b.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const bx = (x0, y0, z0, x1, y1, z1, col, em = 0) => { push([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, em); push([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, em);
    push([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, em); push([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, em); };
  const mesh = (mats) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(b.e, 1)); g.setIndex(b.i); const m = new THREE.Mesh(g, mats.p); m.frustumCulled = false; m.userData.cast = false; return m; };
  const B = { p: { quad: (a, bb, c, d, uv, col, em, nrm) => push(a, bb, c, d, col, em || 0, nrm), box: (x0, y0, z0, x1, y1, z1, uv, col) => bx(x0, y0, z0, x1, y1, z1, col) } };   // makeRoofKit が呼ぶ口（Batch の quad・box の形）
  return { b, push, bx, mesh, B };
}
function attachSteps(root, mats, WH, GL) {
  const T = R.terrain; if (!T || !T.on || !T.steps) return;
  const { b, push, bx, mesh } = quadBuf(WH, GL);
  const W = 6.9; let nk = 0;
  for (const st of T.steps) { if (!(st.dh > 0.3)) continue; const z = -(st.s - 1.2), dh = st.dh;   // 段の 1.2m 手前（低い側）。瓦の区切り（1.5m）が段で引き伸ばされた坂は、壁と蓋の裏と、手前の水切りの下に入る。跳ぶ板が壁の上端をかすめないよう段に寄せた（docs/137 ST7 §17）
    bx(-W, -0.6, z, W, dh - 0.16, z + 0.12, [0.20, 0.19, 0.18]);                                        // 端の壁（漆喰の暗がり）
    bx(-W, dh - 0.06, z - 1.05, W, dh + 0.0, z, [0.24, 0.25, 0.29]); push([-W, dh, z], [W, dh, z], [W, dh, z - 1.05], [-W, dh, z - 1.05], [0.27, 0.28, 0.32]);   // 蓋（上の屋根の軒の続き。段の 0.15m 手前まで＝蓋の頂点は低い側の地面に乗る）
    bx(-W, -0.1, z + 0.12, W, 0.32 * dh, z + 0.5, [0.22, 0.23, 0.27]); push([-W, 0.32 * dh, z + 0.5], [W, 0.32 * dh, z + 0.5], [W, 0.32 * dh, z + 0.12], [-W, 0.32 * dh, z + 0.12], [0.26, 0.27, 0.31]);   // 水切り（壁の裾の低い瓦の帯）：段の 1.5m 手前から始まる瓦の坂の残りを覆う
    bx(-W - 0.1, dh - 0.2, z, W + 0.1, dh + 0.02, z + 0.22, [0.24, 0.19, 0.15]);                         // 鼻隠し（板）
    bx(-W - 0.15, dh + 0.0, z - 0.05, W + 0.15, dh + 0.09, z + 0.28, [0.30, 0.31, 0.35]);                // 軒瓦の列の小口
    if (dh > 1.0) for (let x = -5.5; x < 5.5; x += 2.2 + ((nk * 7) % 3) * 0.3, nk++) if (nk % 3) bx(x, dh * 0.35, z + 0.12, x + 0.7, dh * 0.35 + Math.min(0.5, dh * 0.3), z + 0.15, [1.0, 0.64, 0.34], 1.3);   // 障子の灯（暖）
  }
  const m = mesh(mats); m.position.z = T.zs; root.add(m); STEPS.mesh = m; STEPS.tris = b.i.length / 3; S7.stepMesh = m;
  if (T.onAnchor) T.onAnchor.push((d) => { m.position.z = T.zs0 + d; });   // 帯の伸び縮み・付け直し（terrain.js）：段の先の道のりは伸びた分 E だけ先へずれる＝壁も zs − E へ（ST6 の据え物と同じ口）
}

// ───────────────────────── 峠の屋根（急な坂の区間を一枚の瓦屋根で覆う。docs/137 ST7 §23）─────────────────────────
// 街の区間（繰り返す）の路地は道のりに対して決まらない所に来るので、急な坂（|g|≥0.2）にかかると、路地の壁が坂で階段のように曲がり、
//   瓦の読めない暗い面になった（統括の判定 2026-12-10）。急な坂の区間（前後 4m 込み）だけ、路面の少し上に丸瓦の屋根を道のりの相対で敷いて路地を覆う。?ridge=0 で敷かない
const RIDGEC = { mesh: null };
function attachRidge(root, mats, WH, GL) {
  const T = R.terrain; if (!T || !T.on || !T.def || Q.get('ridge') === '0') return;
  const spans = []; { let s = 0; for (const sg of T.def.segs) { if (sg.k === 'step') { s += sg.dh <= -1 && sg.stairs !== false ? Math.max(1, Math.round(-sg.dh / 0.3)) * 0.36 : 0.5; continue; }
    if (Math.abs(sg.g || 0) >= 0.2) { const L = spans[spans.length - 1]; if (L && L[1] >= s - 0.01) L[1] = s + sg.len; else spans.push([s, s + sg.len]); } s += sg.len; } }
  if (!spans.length) return;
  const { b, push, mesh, B } = quadBuf(WH, GL), XW = 6.55, Y = 0.04;   // 丸瓦の背を下の瓦の背（y 0）より 4cm 上に（地の上面 Y−0.036 も下の背より上＝透けない）
  let x = 7; const K = makeRoofKit({ B, WH, mulberry: null, WIDE: null, wide: false, rand: () => (x = (x * 16807) % 2147483647) / 2147483647 });   // 街の瓦と同じ部品・同じ列（|x|≤6.0 に 0.4m ごと）
  for (const [sa, sb] of spans) { const zN = -(sa - 4), zF = -(sb + 4);
    K.marugawara(-6.0, 6.0, zN, zF, { y: Y, k: 1.0, flat: RIB7 });
    for (const sg of [-1, 1]) K.noshi(sg * 6.0, sg * XW, zN, zF, { y: Y });   // 縁の降り棟（路地の上でも途切れない）
    push([-XW, Y - 0.34, zN], [XW, Y - 0.34, zN], [XW, Y, zN], [-XW, Y, zN], vary(ROOF_COL.TILE, 0.3)); }   // 手前の小口（覆いの始まりの厚み）
  const m = mesh(mats); m.position.z = T.zs; root.add(m); RIDGEC.mesh = m; RIDGEC.tris = b.i.length / 3; S7.ridgeMesh = m; RIDGEC.spans = spans;
  if (T.onAnchor) T.onAnchor.push((d) => { m.position.z = T.zs0 + d; });
}

// ───────────────────────── 並走の高い屋根（組 6：相手が一段上を走る。docs/137 ST7 §26）─────────────────────────
// 表の lanes（{ fight, side, x, w, dy }）の帯に沿って、道の脇に一段高い屋根（二階の屋根の軒）を並べる。帯は戦いが長引くと伸びる（stretchAll）ので、
//   形は帯の始まりから 5m ごとの同じ形の区切りで、帯の終わり＋300m まで作り、毎コマ「帯の終わり＋伸び E」までだけ描く（drawRange）。位置は T.zs に付ける（伸び E では動かない＝足元は滑らない）
const LANE = R.s7lane = { mesh: null, list: [] };
function attachLane(root, mats, WH, GL) {
  const T = R.terrain; if (!T || !T.on || !T.def || !(T.def.lanes || []).length || Q.get('lane7') === '0') return;
  const { b, push, bx, mesh, B } = quadBuf(WH, GL), PC = 5, ROOF = ROOF_COL.TILE, RIB = ROOF_COL.TILE2, WALL = [0.12, 0.10, 0.085], LIT = [1.0, 0.62, 0.32];
  for (const l of T.def.lanes) { const bd = T.bands[l.fight]; if (!bd) continue; const sg = l.side, xa = sg * l.x, xb = sg * (l.x + l.w), X0 = Math.min(xa, xb), X1 = Math.max(xa, xb), NR = Math.max(2, Math.round(l.w / 0.35)), CW = l.w / NR, sR = l.dyAfter != null ? bd.a + (l.pre || 0) + (l.ridgeAt != null ? l.ridgeAt : 1e9) : 1e9;   // sR＝棟（ここから先は dyAfter。terrain.js の ridgeS と同じ）
    const i0 = b.i.length, ends = []; let n = 0, xr = 7; const K = makeRoofKit({ B, WH, mulberry: null, WIDE: null, wide: false, rand: () => (xr = (xr * 16807) % 2147483647) / 2147483647 });
    const sA = bd.a - 60;   // 覆いは帯の 60m 手前から（戦いは帯の手前で始まることがある）。並走の屋根は帯の始まりから
    for (let s0 = sA; s0 < bd.b + 300; s0 += PC, n++) { const inLane = s0 >= bd.a - 0.01;
      const z1 = -s0, z0 = -(s0 + PC);
      if (inLane) { const dy = s0 >= sR - 0.01 ? l.dyAfter : l.dy, hi = dy > 0;
      push([X0, dy - 0.03, z1], [X1, dy - 0.03, z1], [X1, dy - 0.03, z0], [X0, dy - 0.03, z0], vary(ROOF, 0.4));   // 平瓦の地
      for (let c = 0; c < NR; c++) { const xc = X0 + (c + 0.5) * CW, rw = CW * 0.3, col = vary(RIB, 0.95 + 0.1 * ((c + n) % 3) / 2);   // 丸瓦の列（進む向き）
        push([xc - rw * 0.5, dy + 0.02, z1], [xc + rw * 0.5, dy + 0.02, z1], [xc + rw * 0.5, dy + 0.02, z0], [xc - rw * 0.5, dy + 0.02, z0], col);
        push([xc - rw, dy - 0.03, z1], [xc - rw * 0.5, dy + 0.02, z1], [xc - rw * 0.5, dy + 0.02, z0], [xc - rw, dy - 0.03, z0], vary(col, 0.7));
        push([xc + rw * 0.5, dy + 0.02, z1], [xc + rw, dy - 0.03, z1], [xc + rw, dy - 0.03, z0], [xc + rw * 0.5, dy + 0.02, z0], vary(col, 0.82)); }
      const xin = sg > 0 ? X0 : X1, xw = xin - sg * 0.02;   // 道の側の壁（板壁）と、軒先の線、障子の灯（区切りごとに 1 つ、灯るのは 3 つに 2 つ）
      const wy0 = hi ? -0.3 : dy - 0.05, wy1 = hi ? dy - 0.05 : -0.05;   // 上の帯＝道の側から見える板壁。下の帯＝道の縁の下がる壁（外を向く）
      if (sg > 0) push([xw, wy0, z0], [xw, wy0, z1], [xw, wy1, z1], [xw, wy1, z0], WALL); else push([xw, wy0, z1], [xw, wy0, z0], [xw, wy1, z0], [xw, wy1, z1], WALL);
      const ly = hi ? dy : 0.02; bx(Math.min(xin, xin - sg * 0.18), ly - 0.12, z0, Math.max(xin, xin - sg * 0.18), ly, z1, vary(ROOF_COL.RIDGE, 0.85));   // 軒先の線（下の帯では道の縁の棟）
      const xl = xin - sg * 0.025, za = z1 - 1.4, zb = z1 - 3.4, on = hi && n % 3 !== 2, em = on ? 0.55 : 0, lc = on ? LIT : vary(WALL, 0.8);   // 灯は上の帯の壁だけ（下の帯は道から見えない面）
      if (sg > 0) push([xl, dy * 0.25, zb], [xl, dy * 0.25, za], [xl, dy * 0.7, za], [xl, dy * 0.7, zb], lc, em); else push([xl, dy * 0.25, za], [xl, dy * 0.25, zb], [xl, dy * 0.7, zb], [xl, dy * 0.7, za], lc, em); }
      // 帯の間の道を瓦の屋根で覆う（路地を塞ぐ）：路地の壁の障子の灯が、主人公の前に重なった（統括の判定 2026-12-11、30_eb_lane の左）。街と同じ瓦の部品・同じ列。路面の 4cm 上。?lanecover=0 で覆わない
      if (Q.get('lanecover') !== '0') { K.marugawara(-6.0, 6.0, z1, z0, { y: 0.04, flat: RIB7 }); K.noshi(-sg * 6.0, -sg * 6.55, z1, z0, { y: 0.04 }); if (n === 0) push([-6.55, -0.3, z1], [6.0, -0.3, z1], [6.0, 0.04, z1], [-6.55, 0.04, z1], vary(ROOF, 0.3)); }
      ends.push(b.i.length); }
    LANE.list.push({ i0, ends, n, a: sA, b: bd.b, PC, sR }); }
  if (!LANE.list.length) return;
  const m = mesh(mats); m.position.z = T.zs; root.add(m); LANE.mesh = m; LANE.tris = b.i.length / 3; S7.laneMesh = m;
}
const LFIT = Q.get('ledgefit') !== '0';   /* 帯を描く区切りは主人公の世界の z（乗り物＋乗り物の中の主人公）から（docs/161 §17、QA Q25）。前は乗り物の z だけで、主人公が乗り物の中で前後すると区切りがずれ、並走の屋根の上の敵の足元が描かれていなかった。?ledgefit=0 で前 */
function ledgeTick() {   // 越屋根の位置（T.ledges と同じ：表の s が伸びの切れ目 cut より先なら E だけ先へ）と、描くのは主人公の前 150m〜後ろ 20m の物だけ（?ledgecull=0 で全部）
  const T = R.terrain, Lg = LEDGES; if (!Lg.list.length || !T || !T.stretch) return; const X = T.stretch, L0 = window.__slice, hz = LFIT && L0 && L0.hero && L0.hero.root ? L0.hero.root.position.z : 0, sw = L0 && L0.ride ? T.sOf(L0.ride.position.z + hz) : null;
  for (const o of Lg.list) { o.m.position.z = T.zs - (o.s > X.cut ? o.s + X.E : o.s); o.m.visible = !Lg.near || sw == null || (o.s > sw - 20 && o.s < sw + 150); }
}
function laneTick() {   // 帯の終わり＋伸び E までだけ描く（帯が一つの時。二つ以上は全部を描く）
  const T = R.terrain; if (!LANE.mesh || !T) return;
  const L = LANE.list[0], X = T.stretch || { cut: 1e9, E: 0 }, L0 = window.__slice, hz = LFIT && L0 && L0.hero && L0.hero.root ? L0.hero.root.position.z : 0, hzw = L0 && L0.ride ? L0.ride.position.z + hz : null;
  /* 描く棟の位置（docs/161 §17.6）：相手の高さは主人公の所の表の dy（主人公が表の棟の手前なら高い屋根）。描く棟も主人公に合わせる＝主人公が棟の手前の間は主人公の 9m 先、越えたら 6m 後ろ。帯を出たら元の位置。?ledgefit=0 で前（世界の道のりのまま・伸びの間は E まで） */
  let sh = 0; if (LFIT && LANE.list.length === 1 && hzw != null && L.sR < 1e8) { const hw = T.zs - hzw, ht = T.sOf(hzw); if (ht >= L.a + 60 && ht <= L.b + 2) sh = ht < L.sR ? Math.max(0, hw + 9 - L.sR) : Math.min(0, hw - 6 - L.sR); }
  LANE.mesh.position.z = T.zs - sh;
  const end = LFIT ? Math.max(L.b, (hzw != null ? T.zs - hzw - sh : L.b) + 25) : L.b + (Math.abs(X.cut - L.b) < 0.5 ? X.E : 0), k = Math.max(0, Math.min(L.n, Math.ceil((end - L.a) / L.PC)));
  const sw = (hzw != null ? T.zs - hzw : L.a) - sh, k0 = Math.max(0, Math.min(k, Math.floor((sw - 4 - L.a) / L.PC))), k1 = Math.max(k0, Math.min(k, Math.ceil((sw + 25 - L.a) / L.PC))); LANE.dbg = S7.laneDbg = { sw: +sw.toFixed(1), a: L.a, b: L.b, E: +X.E.toFixed(1), cut: X.cut, k, k0, k1, sh: +sh.toFixed(1) };   // 主人公の後ろ 8m 〜前 45m の区切りだけ（覆いの瓦は 1 区切り約 800 三角形）
  if (LANE.list.length === 1) { const st = k0 > 0 ? L.ends[k0 - 1] : L.i0, en = k1 > 0 ? L.ends[k1 - 1] : L.i0; LANE.mesh.geometry.setDrawRange(st, Math.max(0, en - st)); }
}

// ───────────────────────── 脇の高い段（降り打ち）：越屋根（docs/137 ST7 §21）─────────────────────────
// 表の ledges（{ s, side, h, len, x0, x1 }）ごとに、屋根の上の煙出しの小屋根を置く。降りる相手が上に立つ（棟の高さ＝h）。中の囲炉裏の灯が格子から漏れる（降りて来る所が先に読める）
//   段の壁と同じく道のり s の相対で作り、帯の伸び縮みに付いて動く。x は世界の座標（人物と同じ。広げる写しは掛けない）
const LEDGES = { mesh: null, n: 0, list: [] };   // 越屋根は 1 つずつ別の形（帯の伸び E を、越屋根ごとに T.ledges と同じ規則で掛ける＝伸びている帯の手前の越屋根はずらさない。EB の指摘 2026-12-11）
function attachLedges(root, mats, WH, GL) {
  const T = R.terrain; if (!T || !T.on || !T.def || !(T.def.ledges || []).length || Q.get('ledge') === '0') return;
  const PC = 1.25;
  const WALL = [0.13, 0.105, 0.085], SLAT = [0.07, 0.06, 0.05], ROOF = ROOF_COL.TILE.map((v) => v * 0.95), RID = ROOF_COL.RIDGE, LIT = [1.0, 0.6, 0.3];
  for (const l of T.def.ledges) { const xa = Math.min(l.side * l.x0, l.side * l.x1), xb = Math.max(l.side * l.x0, l.side * l.x1), xm = (xa + xb) / 2, h = l.h, zN = 0, zF = -l.len; const { b, push, bx, mesh } = quadBuf(WH, GL);   // 頂点は越屋根の手前の端を 0 に
    const xin = l.side > 0 ? xa : xb, sgIn = l.side > 0 ? -1 : 1, yE = h - 0.42, ov = 0.2;   // xin＝道の側の壁、yE＝軒の高さ
    for (let z1 = zN; z1 > zF + 0.01; z1 -= PC) { const z0 = Math.max(zF, z1 - PC);   // 1.25m ごとに割る（頂点ごとの高さに沿う）
      bx(xa, -0.3, z0, xb, yE, z1, WALL);                                                       // 板壁
      push([xa - ov, yE, z1], [xm, h, z1], [xm, h, z0], [xa - ov, yE, z0], ROOF); push([xm, h, z1], [xb + ov, yE, z1], [xb + ov, yE, z0], [xm, h, z0], vary(ROOF, 0.8));   // 切妻の瓦の面
      bx(xm - 0.09, h - 0.08, z0, xm + 0.09, h + 0.05, z1, RID); }                              // 棟（熨斗）＝立つ所
    push([xa - ov, yE, zN + ov], [xb + ov, yE, zN + ov], [xm, h, zN + ov], [xm, h, zN + ov], vary(WALL, 1.2));   // 手前の妻（三角）
    bx(xa - ov, yE - 0.06, zF - ov, xb + ov, yE, zN + ov, vary(RID, 0.8));                     // 軒先の線
    for (const zz of [zN + ov, zF - ov]) bx(xm - 0.14, h - 0.12, zz - 0.08, xm + 0.14, h + 0.3, zz + 0.08, vary(RID, 0.7));   // 鬼瓦
    // 格子の灯：道の側の壁に、暖かい帯（光の区画）と、その前の暗い縦格子
    const xg = xin + sgIn * 0.01, xs = xin + sgIn * 0.05; bx(Math.min(xg, xin), yE - 0.62, zF + 0.4, Math.max(xg, xin) + 0.0, yE - 0.12, zN - 0.4, LIT, 0.9);
    for (let z = zN - 0.5; z > zF + 0.45; z -= 0.24) bx(Math.min(xs, xin), yE - 0.66, z - 0.05, Math.max(xs, xin), yE - 0.08, z, SLAT);
    const m = mesh(mats); m.position.z = T.zs - l.s; root.add(m); LEDGES.list.push({ m, s: l.s }); LEDGES.n++; LEDGES.tris = (LEDGES.tris || 0) + b.i.length / 3; }
  LEDGES.mesh = LEDGES.list.length ? LEDGES.list[0].m : null; LEDGES.near = Q.get('ledgecull') !== '0'; S7.ledgeMesh = LEDGES.mesh; S7.ledgeList = LEDGES.list; ledgeTick();
}

// ───────────────────────── 毎コマ（ambient.js から）─────────────────────────
// 光：月明かり（S5 の眼の値を基準に、銀を少し明るく）。月が雲に呑まれると直射が弱まる。下の町の灯で地平がわずかに暖かい
// AR7（docs/148 §4）：月の直射を強め（銀青）、陰＝空の群青（黒を置かない）。下からの照り返しは町の灯の暖み
const tmpC = new THREE.Color(), SUN7 = new THREE.Color(0.40, 0.56, 0.98), SKY7 = new THREE.Color(0.030, 0.072, 0.250), GND7 = new THREE.Color(0.045, 0.035, 0.040), WARM7 = new THREE.Color(0.16, 0.085, 0.045);
export function stage7Tick(rdt) {
  if (!STAGE7) return;
  laneTick(); ledgeTick();
  { const T = R.terrain, L0 = window.__slice; if (RIDGEC.mesh && T && T.sOf && L0 && L0.ride) { const sh = T.sOf(L0.ride.position.z); RIDGEC.mesh.visible = RIDGEC.spans.some(([a, b]) => sh > a - 160 && sh < b + 12); } }   // 峠の屋根は近い間だけ描く（三角形 約 7.5k。道の先 160m から、越えて 12m まで）
  const L = window.__slice, cam = R.gfx && R.gfx.camera; if (!cam) return;
  const si = clamp(S7.set, 0, 10);
  // 月の見え：倒した後の間だけ動く（戦いの最中＝予兆が出うる間は止める）
  const fighting = R.combat && R.combat.debug && R.combat.debug().mode === 'fight' && !(R.state && R.state.clearT);
  let moonTo = FORCE === 'cloud' ? 0.3 : FORCE === 'rain' ? 0 : FORCE === 'moon' ? 1 : S7.moonTo; const rainTo = FORCE === 'rain' ? 1 : FORCE ? 0 : S7.rain;
  if (!fighting || FORCE) S7.moon += (moonTo - S7.moon) * (1 - Math.exp(-rdt / 1.6));
  S7.rainK = (S7.rainK || 0) + (rainTo - (S7.rainK || 0)) * (1 - Math.exp(-rdt / 4));
  S7.night += (NIGHT[si] - S7.night) * (1 - Math.exp(-rdt / 6));
  S7.dist += (DIST[si] - S7.dist) * (1 - Math.exp(-rdt * 0.3));
  // main.js の EVE（宵の進み）：夜（外から書く）
  const E = L && L.EVE; if (E) { E.on = true; E.from = E.to = 1; E.t = 1; E.dur = 1; }
  const mv = S7.moon, rk = S7.rainK;
  U.uSunCol.value.copy(tmpC.copy(SUN7).multiplyScalar(mix(0.35, 1.0, mv) * (1 - 0.6 * rk)));
  U.uSkyCol.value.copy(tmpC.copy(SKY7).multiplyScalar(mix(0.85, 1.0, mv)));
  U.uGndCol.value.copy(GND7); U.uWarmCol.value.copy(WARM7);
  U.uFogDen.value = mix(0.0048, 0.0058, rk); U.uEmis.value = 2.6;
  U.uS7.value.set(mv, S7.night, rk, 0);
  U.uS7K.value.set(Q.has('sheen') ? +Q.get('sheen') : 1, (Q.has('lamp7') ? +Q.get('lamp7') : 1.6) * (1 - 0.3 * rk), (Q.has('cshade') ? +Q.get('cshade') : 0.85) * mv, RIB7 ? 1 : 0);   // AR7：瓦の照り・提灯の溜まり・雲の影（?sheen=0・?lamp7=0・?cshade=0 で切る。数で強さも変えられる）
  if (HILL.mesh) { const T = R.terrain, on = T && T.on, bY = on ? Math.min(0, 0.6 * ((T.hEnd ? T.hEnd() : T.hS(T.total)) - T.ref)) : 0;   /* main.js 749 行と同じ式（帯の伸び gE・畳んだ足し C を含む T.hEnd()。上りでは 0） */   // main.js 749 行：地形のある時、遠景の群れ（boards）を残りの高さ × 0.6 だけ上下させる（S6 の下りの町の影絵のため）。上りの S7 では丘が空へ持ち上がったので打ち消す
    HILL.mesh.position.set(0, -2 + (on ? T.ref : 0) - bY, -(S7.dist - 12)); }   // 丘は月と塔の構図を保つ（地形の曲げ −ref と群れの上げ下げを打ち消す）
  if (STEPS.mesh && R.terrain) STEPS.mesh.position.z = R.terrain.zs - ((R.terrain.stretch && R.terrain.stretch.E) || 0);   // 段の壁：道のりの始まりに付ける（帯の伸び E の分だけ先へ）
  const EV = L && L.ENV; if (EV) { EV.rimCol.setRGB(1.45, 1.60, 2.15).multiplyScalar(mix(0.45, 1.0, mv)); EV.sunCol.setRGB(0.42, 0.48, 0.70).multiplyScalar(mix(0.5, 1.0, mv)); }   // 人物：月の側の縁に銀（統括の判定：明暗の差を作る）
  const PG = L && L.post && L.post.shotGrade; if (PG) { PG.flare *= 0.15; PG.ray *= Q.has('s7ray') ? +Q.get('s7ray') : 0.5; }   // 月は日の光芒・十字のフレアを出さない（main.js が毎コマ決めた値を、描く前に弱める）
}
