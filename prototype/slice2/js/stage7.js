// stage7.js：ステージ7「甍の道」（寺町の瓦屋根を上り、丘の上の本堂の大屋根へ。宵の終わり → 月と速い雲の夜、雨の前。docs/137 の ST7 の節）。?stage=7 の時だけ働く。
//   (1) 舞台（buildStage7、world.js が呼ぶ）：街の区間の代わりに、屋根の上の道。遊ぶ幅いっぱいに瓦の上へ渡した板の通り道（板・継ぎ目・釘の列）、その縁に箱棟の熨斗瓦、外は瓦の斜面と軒、
//       家と家の間は路地（下は暗い地面と小さな灯）で、板の道は渡り板で跨ぐ。屋根の上の物：物干し台と洗濯物（揺れ kind 1・3）・天水桶・テレビのアンテナ・天窓・煙出し。
//       両脇は甍の海（遠いほど単純な家の箱と切妻、窓の灯）。形は箱と板（新しいテクスチャ 0）、街の部品と同じバッチ（B.p）＝描画回数は増えない。区間の長さ（period）で繰り返す。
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
const NIGHT = [0.985, 0.988, 0.99, 0.992, 0.994, 0.996, 0.997, 0.998, 0.999, 1.0, 1.0];   // 夕の階調は値が 10 倍明るいので、わずかに残すだけ（地平の名残）
const COVER = [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0];   // 段 3「雲が月にかかり、また外れる」・段 7（docs/137 ST7 §6）
const DIST = [300, 285, 270, 255, 238, 220, 200, 182, 165, 150, 135, 130];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;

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

// ───────────────────────── 舞台 ─────────────────────────
export function buildStage7({ B, WH, mulberry, WIDE, period }) {
  const r = mulberry(5150707), stat = { planks: 0, tiles: 0, houses: 0, gaps: 0, drying: 0, buckets: 0, antennas: 0, windows: 0, tris0: B.p.i.length / 3, period, at: { gap: [], drying: [] } };
  const inv = (x) => (Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);
  const P = (x, y, z) => [inv(x), y, z];
  const box = (x0, y0, z0, x1, y1, z1, col, em = 0) => B.p.box(inv(Math.min(x0, x1)), y0, Math.min(z0, z1), inv(Math.max(x0, x1)), y1, Math.max(z0, z1), { all: WH }, col, em);
  const cyl = (x, y0, z, r0, r1, h, seg, col, em = 0) => B.p.cyl(inv(x), y0, z, r0, r1, h, seg, WH, col, em);
  const quad = (a, b, c, d, col, em = 0) => B.p.quad(P(...a), P(...b), P(...c), P(...d), WH, col, em);
  const vary = (c, k) => c.map((v) => v * k);
  const cloth = (a, ux, uz, w, h, nx, ny, kind, col, stiffTop = 1) => {   // 揺れる布（吊り元の上の辺から下へ。kind 1 幟・3 短冊）
    const ph = r() * 6.28, V = (i, j) => { const u = i / nx, v = j / ny, rr = h * v; return { p: P(a[0] + ux * w * u, a[1] - h * v, a[2] + uz * w * u), s: [Math.pow(Math.min(1, rr / Math.max(0.3, h * stiffTop)), 0.8), kind * 10 + ph, u, rr] }; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), V(i, j)];
      B.p.quad(q[0].p, q[1].p, q[2].p, q[3].p, WH, col, 0, undefined, q.map((o) => o.s)); B.p.quad(q[1].p, q[0].p, q[3].p, q[2].p, WH, col.map((c) => c * 0.85), 0, undefined, [q[1].s, q[0].s, q[3].s, q[2].s]); } };
  const Z0 = 26, Z1 = Z0 - period;
  // 屋根の断面（x＝広げた後の横の位置、片側）：板の道の縁 3.2m → 箱棟の熨斗瓦 → 緩い面（遊ぶ面の縁 5.9m で −0.37m）→ 急な面 → 軒（10.5m で −2.5m）
  const XW = 5.9, XF = 6.5, XE = 11.2, yRoof = (x) => (x <= XW ? -0.08 : x <= XF ? -0.10 - (x - XW) * 0.30 : -0.28 - (x - XF) * 0.48);   // 板の道は遊ぶ幅いっぱい（二人は |x|≤5.6 まで横へ動く。板の外に立たせない）
  const YE = yRoof(XE), YG = -9.5;   // 軒の高さ・下の地面

  // ── 家の区切り：16〜26m ごとに路地（幅 1.3m）。板の道は渡り板で跨ぐ ──
  const cuts = []; for (let z = Z0 - 6 - r() * 6; z > Z1 + 8; z -= 16 + r() * 10) cuts.push(z);
  const inGap = (z) => cuts.some((c) => Math.abs(z - c) < 0.65);
  const segs = []; { let za = Z0; for (const c of cuts) { segs.push([za, c + 0.65]); za = c - 0.65; } segs.push([za, Z1]); }

  // ── 板の通り道（|x|≤5.9）：板は z に沿って 14 枚、継ぎ目を互い違いに。下は暗い（板の隙間から見える）──
  box(-XW, -0.34, Z1, XW, -0.10, Z0, DARK);
  const NPL = 14, PW = (2 * XW) / NPL;
  for (let i = 0; i < NPL; i++) { const x0 = -XW + i * PW + 0.025, x1 = x0 + PW - 0.05; let z = Z0 - (i % 3) * 1.3;
    while (z > Z1 + 0.01) { const L = 3.0 + ((i * 7 + stat.planks) % 4) * 0.4, zb = Math.max(Z1, z - L), k = 0.86 + 0.24 * (((i * 13 + stat.planks * 7) % 9) / 8);
      box(x0, -0.07, zb + 0.02, x1, 0.0, z, vary(i % 2 ? WOOD : WOOD2, k)); stat.planks++;
      box(x0 + 0.08, 0.0, zb + 0.12, x0 + 0.12, 0.006, zb + 0.16, [0.18, 0.17, 0.17]); box(x1 - 0.12, 0.0, zb + 0.12, x1 - 0.08, 0.006, zb + 0.16, [0.18, 0.17, 0.17]);   // 釘の頭
      z = zb; } }
  // 渡り板の下の支え（路地の上で板を受ける梁）と、渡り板の縁の手すり（低い。相手の輪郭にかからない高さ 0.5m）
  for (const c of cuts) { for (const dz of [-0.7, 0.7]) box(-XW - 0.2, -0.5, c + dz - 0.09, XW + 0.2, -0.08, c + dz + 0.09, WOOD2);
    for (const s of [-1, 1]) { box(s * (XW + 0.05), -0.08, c - 1.1, s * (XW + 0.15), 0.5, c - 1.0, WOOD2); box(s * (XW + 0.05), -0.08, c + 1.0, s * (XW + 0.15), 0.5, c + 1.1, WOOD2); box(s * (XW + 0.04), 0.42, c - 1.1, s * (XW + 0.16), 0.5, c + 1.1, WOOD); }
    stat.gaps++; stat.at.gap.push(+c.toFixed(1)); }

  // ── 両脇の屋根：箱棟の熨斗瓦（板の縁）、瓦の面（丸瓦の列は斜面を下る向き、0.3m ごと）、軒の鼻隠し、妻の壁と鬼瓦 ──
  for (const [za, zb] of segs) for (const s of [-1, 1]) {
    const k = 0.92 + 0.14 * r();
    // 面（二枚：緩い面と急な面）
    if (s > 0) { quad([s * XW, yRoof(XW), za], [s * XF, yRoof(XF), za], [s * XF, yRoof(XF), zb], [s * XW, yRoof(XW), zb], vary(TILE, k)); quad([s * XF, yRoof(XF), za], [s * XE, YE, za], [s * XE, YE, zb], [s * XF, yRoof(XF), zb], vary(TILE, k * 0.95)); }
    else { quad([s * XF, yRoof(XF), za], [s * XW, yRoof(XW), za], [s * XW, yRoof(XW), zb], [s * XF, yRoof(XF), zb], vary(TILE, k)); quad([s * XE, YE, za], [s * XF, yRoof(XF), za], [s * XF, yRoof(XF), zb], [s * XE, YE, zb], vary(TILE, k * 0.95)); }   // 面は上を向く（左は並びを逆に）
    // 丸瓦の列（斜面を下る細い畝）：上の面と側面
    for (let z = za - 0.15; z > zb + 0.1; z -= 0.3) { const w = 0.055, h = 0.06, c = vary(TILE2, k * (0.94 + 0.12 * r()));
      for (const [xa, xb] of [[XW + 0.25, XF], [XF, XE]]) { const ya = yRoof(xa) + h, yb = (xb === XE ? YE : yRoof(xb)) + h;
        const A = [s * xa, ya, z + w], Bq = [s * xb, yb, z + w], C = [s * xb, yb, z - w], D = [s * xa, ya, z - w];
        if (s > 0) quad(D, C, Bq, A, c); else quad(A, Bq, C, D, c);
        if (s > 0) quad([s * xa, ya - h, z + w], [s * xb, yb - h, z + w], [s * xb, yb, z + w], [s * xa, ya, z + w], vary(c, 0.8)); else quad([s * xb, yb - h, z + w], [s * xa, ya - h, z + w], [s * xa, ya, z + w], [s * xb, yb, z + w], vary(c, 0.8)); }
      stat.tiles++; }
    // 箱棟の熨斗瓦（板の道の縁に沿う低い棟。月の光を拾う銀の線）
    box(s * (XW + 0.02), -0.10, zb, s * (XW + 0.34), 0.16, za, vary(RIDGE, k)); box(s * (XW - 0.02), 0.16, zb, s * (XW + 0.38), 0.22, za, vary(RIDGE, k * 1.12));
    // 軒：鼻隠しと軒瓦の列
    box(s * XE, YE - 0.34, zb, s * (XE + 0.12), YE + 0.04, za, WOOD2); box(s * (XE - 0.1), YE - 0.04, zb, s * (XE + 0.22), YE + 0.1, za, vary(TILE2, k));
    // 下の壁（軒から地面まで。路地と通りに面した漆喰と板張り）と、灯る窓
    box(s * (XE - 0.6), YG, zb + 0.05, s * (XE - 0.4), YE - 0.3, za - 0.05, vary(r() < 0.5 ? PLASTER : WALLW, 0.55));
    for (let z = za - 2.5; z > zb + 1.5; z -= 4.5 + r() * 3) if (r() < 0.55) { const y = YG + 2.2 + (r() < 0.5 ? 3.2 : 0); box(s * (XE - 0.42), y, z - 0.6, s * (XE - 0.36), y + 1.0, z + 0.6, WIN, 2.2); stat.windows++; }
    // 妻の壁（路地の側の端）と、棟の端の鬼瓦
    for (const ze of [za, zb]) { if (ze === Z0 || ze === Z1) continue;
      quad([s * XW, -0.08, ze], [s * XE, YE, ze], [s * XE, YG, ze], [s * XW, YG, ze], vary(PLASTER, 0.45 + 0.1 * r()));
      quad([s * XE, YE, ze], [s * XW, -0.08, ze], [s * XW, YG, ze], [s * XE, YG, ze], vary(PLASTER, 0.45));
      box(s * (XW + 0.0), -0.1, ze - 0.1, s * (XW + 0.42), 0.5, ze + 0.1, vary(RIDGE, 0.8)); box(s * (XW + 0.04), 0.5, ze - 0.08, s * (XW + 0.38), 0.62, ze + 0.08, vary(RIDGE, 0.7)); } }
  // 路地の底（暗い地面）と、路地の小さな灯（下を覗くと遠い）
  box(-400, YG - 0.2, Z1, 400, YG, Z0, GND);
  for (const c of cuts) { box(-1.2, YG + 2.6, c - 0.12, -0.9, YG + 3.0, c + 0.12, WIN, 3.0); stat.windows++; }

  // ── 屋根の上の物（遊ぶ面の外 |x|≥6.2：相手の輪郭の周りに背の高い物を置かない）──
  let zi = 0;
  for (const [za, zb] of segs) { const len = za - zb; if (len < 8) continue; const s = zi++ % 2 ? 1 : -1;
    // 物干し台：急な面の上に柱で水平の台、手すり、竿に洗濯物（浴衣・手拭い。揺れる）
    { const zc = za - len * (0.3 + 0.4 * r()), x0 = 7.0, x1 = 9.8, y = 0.1, hz = 1.6;
      for (const xx of [x0, x1]) for (const zz of [zc - hz, zc + hz]) box(s * xx - 0.06, yRoof(xx) - 0.1, zz - 0.06, s * xx + 0.06, y, zz + 0.06, WOOD2);
      box(s * x0, y - 0.08, zc - hz, s * x1, y, zc + hz, WOOD);
      for (const zz of [zc - hz, zc + hz]) box(s * x0, y, zz - 0.03, s * x1, y + 0.8, zz + 0.03, WOOD2);
      box(s * x1 - 0.03, y, zc - hz, s * x1 + 0.03, y + 0.8, zc + hz, WOOD2);
      const yp = y + 1.75; box(s * (x0 + 0.2) - 0.03, y, zc - hz, s * (x0 + 0.2) + 0.03, yp, zc - hz + 0.06, WOOD2); box(s * (x0 + 0.2) - 0.03, y, zc + hz - 0.06, s * (x0 + 0.2) + 0.03, yp, zc + hz, WOOD2);
      box(s * (x0 + 0.2) - 0.02, yp - 0.04, zc - hz, s * (x0 + 0.2) + 0.02, yp, zc + hz, [0.55, 0.56, 0.58]);   // 竿
      const CL = [[0.86, 0.88, 0.92], [0.20, 0.27, 0.48], [0.88, 0.86, 0.80], [0.62, 0.30, 0.28]];
      for (let i = 0; i < 4; i++) { const z0 = zc - hz + 0.25 + i * 0.78; cloth([s * (x0 + 0.2), yp - 0.02, z0], 0, -1, 0.62, i % 2 ? 1.25 : 0.7, 2, 3, 3, CL[(i + zi) % 4], 0.6); }
      stat.drying++; stat.at.drying.push([s * 7.8, +zc.toFixed(1)]); }
    // 天水桶（棟の近く、遊ぶ面の外）：台と三段の桶
    { const zc = za - len * (0.15 + 0.2 * r()), x = 7.1 * -s; const y0 = yRoof(7.1); box(x - 0.45, y0, zc - 0.45, x + 0.45, y0 + 0.35, zc + 0.45, WOOD2);
      cyl(x, y0 + 0.35, zc, 0.42, 0.42, 0.55, 10, WOOD); cyl(x - 0.18, y0 + 0.9, zc, 0.22, 0.22, 0.3, 8, WOOD); cyl(x + 0.18, y0 + 0.9, zc, 0.22, 0.22, 0.3, 8, WOOD); cyl(x, y0 + 1.2, zc, 0.22, 0.22, 0.3, 8, WOOD); stat.buckets++; }
    // テレビのアンテナ（軒の近く。細い柱と横木）
    { const zc = zb + len * (0.25 + 0.5 * r()), x = s * (10.0 + r() * 0.6), y0 = yRoof(Math.abs(x)); const M = [0.42, 0.43, 0.46];
      cyl(x, y0, zc, 0.03, 0.025, 3.0, 5, M); for (let i = 0; i < 3; i++) { const y = y0 + 2.2 + i * 0.32, w = 0.9 - i * 0.18; box(x - 0.015, y, zc - w, x + 0.015, y + 0.025, zc + w, M); }
      box(x - 0.6, y0 + 2.95, zc - 0.015, x + 0.6, y0 + 2.98, zc + 0.015, M); stat.antennas++; }
    // 天窓・煙出し
    { const zc = zb + len * (0.6 + 0.3 * r()), x = s * 8.7, y0 = yRoof(8.7); box(x - 0.5, y0 - 0.1, zc - 0.6, x + 0.5, y0 + 0.35, zc + 0.6, [0.30, 0.32, 0.36]); box(x - 0.42, y0 + 0.35, zc - 0.52, x + 0.42, y0 + 0.37, zc + 0.52, [0.20, 0.26, 0.34]); } }

  // ── 甍の海（両脇 |x| 12〜110）：家の箱と切妻。遠いほど大きく単純、窓の灯は少し ──
  const COLS = [14.5, 23, 33, 45, 59, 76, 96];
  for (const s of [-1, 1]) COLS.forEach((xc, ci) => { const far = ci / (COLS.length - 1);
    for (let z = Z0 - r() * 4; z > Z1 + 2; ) { const w = 6 + r() * 4 + far * 4, d = 7 + r() * 3 + far * 4, zc = z - w / 2, x = s * (xc + (r() - 0.5) * 2);
      const ridge = -1.2 - r() * 2.4 - far * 1.5 + (ci === 0 ? 0.6 : 0), eave = ridge - 1.6 - r() * 0.6, alongZ = r() < 0.55, k = 0.85 + 0.25 * r();
      // 壁
      box(x - d / 2 + 0.3, YG, zc - w / 2 + 0.3, x + d / 2 - 0.3, eave, zc + w / 2 - 0.3, vary(r() < 0.5 ? PLASTER : WALLW, 0.42 + 0.1 * r()));
      // 切妻（棟が z 向きか x 向きか）
      const xa = x - d / 2, xb = x + d / 2, za2 = zc + w / 2, zb2 = zc - w / 2, c = vary(TILE, k), c2 = vary(TILE, k * 0.8);
      if (alongZ) { B.p.quad(P(xa, eave, za2), P(x, ridge, za2), P(x, ridge, zb2), P(xa, eave, zb2), WH, c); B.p.quad(P(x, ridge, za2), P(xb, eave, za2), P(xb, eave, zb2), P(x, ridge, zb2), WH, c2);
        B.p.quad(P(xa, eave, za2), P(xb, eave, za2), P(x, ridge, za2), P(x, ridge, za2), WH, vary(PLASTER, 0.35)); box(x - 0.15, ridge - 0.05, zb2, x + 0.15, ridge + 0.14, za2, vary(RIDGE, k)); }
      else { B.p.quad(P(xa, eave, za2), P(xb, eave, za2), P(xb, ridge, zc), P(xa, ridge, zc), WH, c); B.p.quad(P(xb, eave, zb2), P(xa, eave, zb2), P(xa, ridge, zc), P(xb, ridge, zc), WH, c2);
        B.p.quad(P(xa, eave, zb2), P(xa, eave, za2), P(xa, ridge, zc), P(xa, ridge, zc), WH, vary(PLASTER, 0.35)); B.p.quad(P(xb, eave, za2), P(xb, eave, zb2), P(xb, ridge, zc), P(xb, ridge, zc), WH, vary(PLASTER, 0.35));
        box(xa, ridge - 0.05, zc - 0.15, xb, ridge + 0.14, zc + 0.15, vary(RIDGE, k)); }
      // 窓の灯（道の側の壁。近い列ほど多い）
      if (r() < 0.45 - far * 0.25) { const xw = s > 0 ? x - d / 2 + 0.28 : x + d / 2 - 0.28, yw = eave - 1.6 - r() * 2.5; box(xw - 0.04, yw, zc - 0.5, xw + 0.04, yw + 0.9, zc + 0.5, WIN, 2.0); stat.windows++; }
      if (r() < 0.5 - far * 0.2) { const zw = zc + w / 2 - 0.26, yw = eave - 1.3 - r() * 2.0, xw = x + (r() - 0.5) * d * 0.4; box(xw - 0.55, yw, zw - 0.04, xw + 0.55, yw + 0.85, zw + 0.03, WIN, 2.0); stat.windows++; }   // 手前（+z）の壁の障子の灯：道から見える
      stat.houses++; z -= w + 0.4 + r() * 1.5; } });

  stat.tris = B.p.i.length / 3 - stat.tris0; delete stat.tris0;
  return { stat, attach: (root, mats) => attachStage7(root, mats, WH) };
}

// ───────────────────────── 遠くの丘：本堂の大屋根・五重塔・丘を上る家並み（カメラについてくる遠景）─────────────────────────
// boards（main.js がカメラの z に合わせて動かす群）に入れる。位置は丘までの距離 S7.dist で、組を倒すごとに近づく。月を背に塔の影が立つ（光らせない）
const HILL = { mesh: null };
function attachStage7(root, mats, WH) {
  const b = { p: [], n: [], u: [], c: [], e: [], i: [] };
  const push = (a, bb, c, d, col, em = 0) => { const k = b.p.length / 3; b.p.push(...a, ...bb, ...c, ...d);
    const ux = bb[0] - a[0], uy = bb[1] - a[1], uz = bb[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
    for (let j = 0; j < 4; j++) { b.n.push(...n); b.c.push(...col); b.e.push(em); } b.u.push(WH[0], WH[3], WH[2], WH[3], WH[2], WH[1], WH[0], WH[1]); b.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const bx = (x0, y0, z0, x1, y1, z1, col, em = 0) => { push([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, em); push([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, em);
    push([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, em); push([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, em); push([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, em); };
  // 寄棟・入母屋の屋根（四方へ反る。xz の中心・半幅・軒の高さ・棟の高さ・反り）
  const hip = (cx, cz, hw, hd, ye, yr, col, ridgeK = 0.45) => { const rw = hw * ridgeK, o = 1.6;
    push([cx - hw - o, ye, cz + hd + o], [cx + hw + o, ye, cz + hd + o], [cx + rw, yr, cz], [cx - rw, yr, cz], col);
    push([cx + hw + o, ye, cz - hd - o], [cx - hw - o, ye, cz - hd - o], [cx - rw, yr, cz], [cx + rw, yr, cz], col.map((v) => v * 0.8));
    push([cx - hw - o, ye, cz - hd - o], [cx - hw - o, ye, cz + hd + o], [cx - rw, yr, cz], [cx - rw, yr, cz], col.map((v) => v * 0.7));
    push([cx + hw + o, ye, cz + hd + o], [cx + hw + o, ye, cz - hd - o], [cx + rw, yr, cz], [cx + rw, yr, cz], col.map((v) => v * 0.9)); };
  const SIL = [0.06, 0.065, 0.085], SIL2 = [0.09, 0.095, 0.12], ROOFC = [0.14, 0.15, 0.19];
  // 丘：前（z＝0）から奥へ上る斜面。家並みの段（遠いほど高い）
  push([-260, -12, 0], [260, -12, 0], [260, 20, -140], [-260, 20, -140], [0.022, 0.024, 0.034]);
  // 丘を上る家並み：段々に（行ごとに高く）、屋根は月の側が少し明るい。窓の灯は手前の壁に、まばらに。寺の森は暗い塊
  let sd = 7; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let row = 0; row < 10; row++) for (let x = -230 + rn() * 12; x < 230; x += 11 + rn() * 7) { const z = -6 - row * 13 - rn() * 4, y = -12 + (row * 13 + 6) * (32 / 140), hw = 3.5 + rn() * 2, hd = 3 + rn();
    if (Math.abs(x - (-18)) < 34 && row > 6) continue;   // 本堂の前は境内（空ける）
    bx(x - hw, y - 3, z - hd, x + hw, y + 3, z + hd, SIL2); hip(x, z, hw, hd, y + 3, y + 5.5, ROOFC.map((v) => v * (0.8 + 0.4 * rn())), 0.5);
    if (rn() < 0.28) bx(x - 0.9, y - 0.6, z + hd + 0.01, x + 0.9, y + 0.8, z + hd + 0.05, WIN, 1.8); }
  for (let i = 0; i < 26; i++) { const x = -90 + rn() * 200, z = -90 - rn() * 50, y = 9 + rn() * 6; bx(x - 6, y, z - 6, x + 6, y + 9 + rn() * 5, z + 6, [0.02, 0.028, 0.03]); }   // 寺の森
  // 本堂の大屋根（丘の上。道の正面、やや左）
  const HX = -18, HZ = -150, HY = 22;
  bx(HX - 22, HY - 4, HZ - 14, HX + 22, HY + 7, HZ + 14, SIL); hip(HX, HZ, 24, 15, HY + 7, HY + 22, ROOFC, 0.55);
  bx(HX - 13, HY + 21.6, HZ - 0.8, HX + 13, HY + 23.2, HZ + 0.8, SIL2);   // 大棟
  for (const s of [-1, 1]) bx(HX + s * 13 - 0.9, HY + 21.6, HZ - 0.9, HX + s * 13 + 0.9, HY + 25.5, HZ + 0.9, SIL2);   // 鴟尾の塊
  // 五重塔（月を背に立つ。道の先の右。docs/137 ST7：塔は影の形で呼ぶ）
  const TX = 92, TZ = -120, TY = 12;   // 月（方位 14°・高さ 8°）の下に、組の中ほど（距離 200m 前後）で塔の影が重なる位置
  bx(TX - 7, TY - 6, TZ - 7, TX + 7, TY + 1, TZ + 7, SIL);   // 基壇
  for (let k = 0; k < 5; k++) { const w = 5.2 - k * 0.55, y = TY + 1 + k * 6.2; bx(TX - w * 0.62, y, TZ - w * 0.62, TX + w * 0.62, y + 3.3, TZ + w * 0.62, SIL); hip(TX, TZ, w, w, y + 3.3, y + 5.6, SIL2, 0.05); }
  bx(TX - 0.32, TY + 1 + 5 * 6.2, TZ - 0.32, TX + 0.32, TY + 1 + 5 * 6.2 + 11, TZ + 0.32, [0.10, 0.10, 0.12]);   // 相輪
  for (let k = 0; k < 9; k++) bx(TX - 0.75, TY + 33 + k * 0.95, TZ - 0.75, TX + 0.75, TY + 33.18 + k * 0.95, TZ + 0.75, [0.12, 0.12, 0.14]);   // 九輪
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(b.e, 1)); g.setIndex(b.i);
  for (const o of root.children) if (o.userData.board && o.geometry && o.geometry.type === 'CylinderGeometry') o.visible = false;   // 描いた遠景の輪（夕の街・山・ビル）は出さない：遠くは甍の海と丘
  const m = new THREE.Mesh(g, mats.p); m.frustumCulled = false; m.userData.board = true; m.userData.cast = false; m.position.set(0, 0, -S7.dist); root.add(m); HILL.mesh = m; HILL.tris = b.i.length / 3;
}

// ───────────────────────── 毎コマ（ambient.js から）─────────────────────────
// 光：月明かり（S5 の眼の値を基準に、銀を少し明るく）。月が雲に呑まれると直射が弱まる。下の町の灯で地平がわずかに暖かい
const tmpC = new THREE.Color(), SUN7 = new THREE.Color(0.34, 0.39, 0.60), SKY7 = new THREE.Color(0.016, 0.024, 0.066), GND7 = new THREE.Color(0.015, 0.015, 0.026), WARM7 = new THREE.Color(0.10, 0.06, 0.035);
export function stage7Tick(rdt) {
  if (!STAGE7) return;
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
  U.uFogDen.value = mix(0.0026, 0.0040, rk); U.uEmis.value = 2.6;
  U.uS7.value.set(mv, S7.night, rk, 0);
  if (HILL.mesh) HILL.mesh.position.set(0, -2, -(S7.dist - 12));
  const PG = L && L.post && L.post.shotGrade; if (PG) { PG.flare *= 0.15; PG.ray *= 0.5; }   // 月は日の光芒・十字のフレアを出さない（main.js が毎コマ決めた値を、描く前に弱める）
}
