// eye.js：飆の専用の世界・案 A「眼の中の浮き街」の 1 版目（白い昼の辻、docs/150 §19、docs/173）。?tworld=1&eye=1（stage=1）の時だけ働く。
//   区間＝宙に浮いた 1 枚の長い欠片（約 184m）。欠片と欠片の間は 6m の割れ目で、組の間に跳んで渡る（地形の段の型 jump。落ちない）。
//   部品（P1〜P5）は欠片の上の面と縁の物の違い：P1 舗装、P2 線路が埋まった道、P3 板張り、P4 庭と石畳、P5 屋根の上。
//   土台（舗装・縁の割れ・裏の土・縁の剥がれ物）は B.p、部品の重ねは B.t2〜t5（辻風の部品の枠・影・口をそのまま使う。docs/160）。
//   絵は前もって焼いた assets/eye/atlas.webp（tools/eye_bake.js）。空は眼の shader（絵を持たない）。光は uniform だけで切り替える（defines を変えない）。
import * as THREE from 'three';
import { TSUJI } from './tsuji.js';
import { eyeUV, EYE_CELLS as C } from './eyepaint.js';

const R = window.RIDE = window.RIDE || {}, Q = R.query || new URLSearchParams(location.search);
export const EYE = TSUJI && Q.get('eye') === '1';
export const EYE_GAP = 6;   // 欠片の間の割れ目（m）

// 絵の地図：読み込みは import の時に始める（世界を組む時には読み終わっていない事がある。三の絵は読み終わった時に GPU へ送る）
export const EYE_TEX = EYE ? new THREE.TextureLoader().load('assets/eye/atlas.webp') : null;
if (EYE_TEX) { EYE_TEX.colorSpace = THREE.SRGBColorSpace; EYE_TEX.anisotropy = 8; EYE_TEX.userData.bytes = 2048 * 1024 * 4 * 1.33; }

// ── 光（白い昼）：日は真上寄り（眼の穴から）。雲の海の照り返しで陰は明るい青灰 ──
export const EYE_LOOK = {
  noon: { sunDir: [0.3, 0.86, -0.42], sun: [2.2, 2.15, 2.0], sky: [0.3, 0.38, 0.55], gnd: [0.32, 0.36, 0.43], warm: [0.1, 0.1, 0.12], fog: 0.0016,
    top: '#2f73c8', mid: '#86b6ea', hor: '#e8f1f8', seaL: '#ffffff', seaS: '#b8c9df', wallL: '#ffffff', wallS: '#9db3d2', wallK: 0.15 },
};

// ── 欠片の形 ──
const mul = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// 回した箱：中心 c、半長 h、向き（y・x・z の順）。上の面 uvT、横の面 uvS
function obox(b, c, h, ry, rx, rz, uvT, uvS, col) {
  const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
  const T = (x, y, z) => { x *= h[0]; y *= h[1]; z *= h[2]; let x1 = x * cz - y * sz, y1 = x * sz + y * cz; let y2 = y1 * cx - z * sx, z2 = y1 * sx + z * cx; return [c[0] + x1 * cy + z2 * sy, c[1] + y2, c[2] - x1 * sy + z2 * cy]; };
  const F = [[[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], uvS, 0.82], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], uvS, 0.7], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], uvS, 0.92],
    [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], uvS, 0.66], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], uvT, 1.06], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], uvS, 0.45]];
  for (const [a, bb, cc, d, uv, k] of F) b.quad(T(...a), T(...bb), T(...cc), T(...d), uv, col.map((v) => v * k));
}

// 1 区間ぶんの欠片（区間の頭 z0＝26 から長さ P−GAP）。土台は B.p、部品の重ねは B.t2〜t5
//   v2（統括 2026-12-14）：浮いて見えるように、欠片の幅を約 10m に（道の芯から縁まで 4.6m 以上＝主人公の道 |x|≤1.5 から 3m 以上）、道の外（|x|＞3.2）の面を縁へ向けて下へ削ぐ（走りのカメラの左右に縁と下の空が入る）。
//   面に宙の欠片の影の縞、縁に描いた面の剥がれ物（看板・壁・線路の切れ端・柵・瓦の板）を 5〜9m おき
export const EYE_XC = 1.2;
export function buildEyeWorld({ B, period }) {
  const BS = [B.p, B.t2, B.t3, B.t4, B.t5], N0 = BS.map((b) => b.p.length);   // 組み終えてから欠片ごと x を XC へ寄せる（下）
  const P = period, Z0 = 26, ZB = Z0 - P + EYE_GAP, r = mul(9147), rr = (a, b) => a + (b - a) * r(), stat = { tris0: B.p.i.length / 3, debris: 0 };
  const DZ = 4, nz = Math.ceil((Z0 - ZB) / DZ); const zs = []; for (let i = 0; i <= nz; i++) zs.push(Math.max(ZB, Z0 - i * DZ));
  const wave = (z, ph) => Math.sin(z * 0.031 + ph) * 0.7 + Math.sin(z * 0.083 + ph * 2.3) * 0.35;
  const WL = zs.map((z, i) => Math.max(4.6, 5.1 + wave(z, 1.3) + (i % 2 ? rr(-0.35, 0.1) : rr(-0.1, 0.35)))), WR = zs.map((z, i) => Math.max(4.6, 5.1 + wave(z, 4.1) + (i % 2 ? rr(-0.35, 0.1) : rr(-0.1, 0.35))));
  const zi0 = (z) => Math.min(nz, Math.max(0, Math.round((Z0 - z) / DZ)));
  const KEEL = zs.map((z) => 13 + Math.sin(z * 0.05) * 3 + rr(-1.5, 1.5));
  // 面の高さ：道（|x|≤3.2）は 0、外は縁へ向けて 0.8m まで下がる（割れて沈んだ縁）
  const yTop = (x, w) => { const ax = Math.abs(x); return ax <= 3.2 ? 0 : -0.8 * Math.pow(Math.min(1, (ax - 3.2) / Math.max(0.3, w - 3.2)), 1.3); };
  // 影の縞（頭の上の宙の欠片の影）：10〜17m ごとに 2〜6m の暗い帯
  const bands = []; for (let z = Z0 - rr(4, 12); z > ZB; z -= rr(10, 17)) bands.push([z, z - rr(2, 6)]);
  const shade = (z) => { for (const [a, b] of bands) if (z <= a && z >= b) return 0.4; return 1; };
  // 上の面：2m の列ごと（絵の升は 4m）。各頂点の高さは yTop、色は升ごとのむら×影の縞
  const top = (b, cell, z0i, z1i, xl, xr, dy) => { for (let i = z0i; i < z1i; i++) { const za = zs[i], zb = zs[i + 1], aL = -WL[i], aR = WR[i], bL = -WL[i + 1], bR = WR[i + 1];
      const lo = Math.max(xl, Math.min(aL, bL)), hi = Math.min(xr, Math.max(aR, bR)); for (let x0 = Math.floor(lo / 2) * 2; x0 < hi; x0 += 2) { const x1 = x0 + 2;
        const ca = Math.max(x0, xl, aL), cb = Math.min(x1, xr, aR), da = Math.max(x0, xl, bL), db = Math.min(x1, xr, bR); if (cb - ca < 0.05 && db - da < 0.05) continue;
        const t0 = Math.floor(x0 / 4) * 4, u0 = (Math.min(ca, da) - t0) / 4, u1 = (Math.max(cb, db) - t0) / 4, v0 = ((Z0 - za) % 4) / 4, v1 = v0 + (za - zb) / 4;
        let su = [Math.max(0, u0), Math.max(0, Math.min(0.999, 1 - v1)), Math.min(1, u1), Math.min(1, 1 - v0)]; const hh = ((t0 * 73856093) ^ (i * 19349663)) >>> 0; if (hh & 1) su = [1 - su[2], su[1], 1 - su[0], su[3]]; if (hh & 2) su = [su[0], 1 - su[3], su[2], 1 - su[1]];
        const uv = eyeUV(cell, su); if (hh & 1) { const t = uv[0]; uv[0] = uv[2]; uv[2] = t; } if (hh & 2) { const t = uv[1]; uv[1] = uv[3]; uv[3] = t; }
        const xc = Math.abs((ca + cb + da + db) / 4), ef = xc > 3.2 ? 1 - 0.32 * Math.min(1, (xc - 3.2) / 1.8) : 1, k = (0.78 + ((hh >>> 3) % 7) * 0.05) * shade((za + zb) / 2) * ef, col = [k, k, k * 1.01];   // ef：削いだ縁へ向けて暗く（日は上から、斜面は陰る）
        b.quad([ca, yTop(ca, WL[i] > -ca ? WL[i] : WR[i]) + dy, za], [cb, yTop(cb, cb > 0 ? WR[i] : WL[i]) + dy, za], [db, yTop(db, db > 0 ? WR[i + 1] : WL[i + 1]) + dy, zb], [da, yTop(da, da > 0 ? WR[i + 1] : WL[i + 1]) + dy, zb], uv, col); } } };
  top(B.p, C.asphalt, 0, nz, -99, 99, 0);
  for (let z = Z0 - 2; z > ZB + 3; z -= 8) { if (r() < 0.3) continue; const L = rr(1.2, 3), w = 0.09, k = shade(z - L / 2); B.p.quad([-w, 0.008, z], [w, 0.008, z], [w, 0.008, z - L], [-w, 0.008, z - L], eyeUV(C.wall, [0.02, 0.02, 0.1, 0.1]), [0.78 * k, 0.77 * k, 0.75 * k], 0, [0, 1, 0]); }   // 剥げた白線
  // 横断歩道の切れ端（白い太い縞。所々欠ける）：28〜44m おき。明暗の幅と、足元を過ぎる横の縞
  for (let z = Z0 - rr(10, 20); z > ZB + 8; z -= rr(28, 44)) { const x0 = -rr(2.5, 3.6), x1 = rr(2.2, 3.6), k = 0.56 * shade(z); for (let q = 0; q < 5; q++) { const zq = z - q * 0.9; if (r() < 0.2) continue; const a0 = x0 + (r() < 0.3 ? rr(0, 1.5) : 0), a1 = x1 - (r() < 0.3 ? rr(0, 1.5) : 0);
      for (let x = a0; x < a1 - 0.2;) { const xe = Math.min(a1, x + rr(0.3, 1.1)), d = rr(0, 0.12); if (r() > 0.25) B.p.quad([x, 0.009, zq - d], [xe, 0.009, zq - d * 0.5], [xe, 0.009, zq - 0.4], [x, 0.009, zq - 0.38], eyeUV(C.wall, [0.02, 0.02, 0.1, 0.1]), [k * 0.6, k * 0.59, k * 0.57], 0, [0, 1, 0]); x = xe + rr(0.05, 0.3); } } }   // v4：掠れた切れ切れの灰白（前は絵の地図の窓の所を引いて青かった）
  // 縁の側面と下へ細る腹（断面の輪を z ごとに繋ぐ。外向き）
  const soil = (sub) => eyeUV(C.soil, sub);
  const ring = (i) => { const L = -WL[i], Rr = WR[i], K = KEEL[i], yl = yTop(L, WL[i]), yr = yTop(Rr, WR[i]); return [[L, yl], [L + 0.2, yl - 2.2], [L * 0.72, -5.5], [L * 0.38, -K * 0.7], [0, -K], [Rr * 0.38, -K * 0.7], [Rr * 0.72, -5.5], [Rr - 0.2, yr - 2.2], [Rr, yr]]; };
  for (let i = 0; i < nz; i++) { const a = ring(i), b = ring(i + 1), za = zs[i], zb = zs[i + 1];
    for (let j = 0; j < a.length - 1; j++) { const side = j === 0 || j === a.length - 2, sub = side ? [0, 0, 1, 0.42] : [0, 0.4 + (j % 3) * 0.18, 1, 0.58 + (j % 3) * 0.18], k = side ? 1 : 0.62 - Math.abs(j - 3.5) * 0.04;
      B.p.quad([b[j][0], b[j][1], zb], [b[j + 1][0], b[j + 1][1], zb], [a[j + 1][0], a[j + 1][1], za], [a[j][0], a[j][1], za], soil(sub), [k, k, k]); } }
  for (const [i, zz, s] of [[0, Z0, 1], [nz, ZB, -1]]) { const a = ring(i); for (let j = 0; j < a.length - 1; j++) { const p0 = [a[j][0], a[j][1], zz], p1 = [a[j + 1][0], a[j + 1][1], zz], c0 = [0, -2.4, zz]; if (s > 0) B.p.quad(p1, p0, c0, c0, soil([0, 0.1, 1, 0.5]), [0.85, 0.85, 0.85]); else B.p.quad(p0, p1, c0, c0, soil([0, 0.1, 1, 0.5]), [0.85, 0.85, 0.85]); } }
  // 縁の剥がれ物：描いた面の板（壁・看板・線路の切れ端・柵・瓦）。縁に半分かかって外へ垂れる・斜めに刺さる。3.5〜6.5m おきに左右交互
  const Q7 = { wall: eyeUV(C.wall, [0, 0, 0.5, 0.5]), sign: eyeUV(C.wall, [0.5, 0, 1, 0.5]), rail: eyeUV(C.wall, [0, 0.5, 0.5, 1]), fence: eyeUV(C.wall, [0.5, 0.5, 1, 1]) }, EDGE = eyeUV(C.soil, [0, 0, 1, 0.1]);
  const ROOF = eyeUV(C.roof);
  let side = 1; for (let z = Z0 - 5; z > ZB + 4; z -= rr(3.5, 6.5)) { side = r() < 0.75 ? -side : side; const i = Math.min(nz, Math.max(0, Math.round((Z0 - z) / DZ))), w = side < 0 ? WL[i] : WR[i], ex = side * w, k = r(), sh = shade(z);
    const col = [sh, sh, sh];
    if (k < 0.24) obox(B.p, [ex + side * rr(-0.2, 0.6), rr(-0.4, 0.6), z], [rr(1.6, 2.8), rr(1.4, 2.3), 0.06], side * rr(1.2, 1.9), rr(-0.25, 0.25), side * rr(0.2, 0.7), EDGE, Q7.wall, col);   // 壁の欠け（窓つき）が縁から外へ傾く
    else if (k < 0.44) { obox(B.p, [ex - side * rr(0.3, 0.9), rr(0.9, 1.6), z], [0.6, rr(1.6, 2.3), 0.05], side * rr(1.2, 1.9), 0, side * rr(0.1, 0.45), EDGE, Q7.sign, col); }   // 縦の看板（縁に刺さる）
    else if (k < 0.6) obox(B.p, [ex + side * 0.6, -0.5, z], [rr(1.0, 1.5), 0.08, rr(2.2, 3.4)], rr(-0.3, 0.3), rr(-0.15, 0.15), side * rr(0.35, 0.8), Q7.rail, EDGE, col);   // 線路の切れ端が縁から垂れる
    else if (k < 0.78) obox(B.p, [ex - side * 0.2, 0.3, z], [0.04, rr(0.8, 1.1), rr(1.6, 2.6)], 0, rr(-0.1, 0.1), side * rr(0.15, 0.5), EDGE, Q7.fence, [0.9 * sh, 0.9 * sh, 0.95 * sh]);   // 金網の柵（外へ傾く）
    else obox(B.p, [ex + side * rr(0.2, 0.8), rr(-0.6, 0.3), z], [rr(1.4, 2.2), 0.07, rr(1.2, 2.0)], rr(0, 3), rr(-0.4, 0.4), side * rr(0.4, 0.9), ROOF, EDGE, col);   // 瓦の板（屋根の欠け）
    if (r() < 0.5) obox(B.p, [ex - side * rr(0.6, 1.2), 0.06 + yTop(ex - side, w), z + rr(-1.5, 1.5)], [rr(0.2, 0.5), 0.06, rr(0.2, 0.6)], rr(0, 3), 0, 0, eyeUV(C.asphalt), eyeUV(C.asphalt, [0, 0, 1, 0.1]), [0.8, 0.8, 0.82]);   // 縁の割れた舗装のかけら
    stat.debris++; }
  // v3（統括 2026-12-14「脇の物を大きく・暗く・近くへ」）：縁に立つ折れた電柱（高さ 4〜6.5m、外へ傾く、腕木つき）と、大きな看板の板（2.4×1.6m、縁に立つ）。
  //   9〜14m おきに左右交互（S1 の電柱の並びに近い間）。走りのカメラ（x≈3.4）の右の縁は 3m 先＝画の縁を 0.3 秒ほどで抜ける
  const DK = [0.34, 0.33, 0.35], POLE = eyeUV(C.asphalt, [0, 0, 0.12, 1]);
  let ps = r() < 0.5 ? -1 : 1; for (let z = Z0 - rr(3, 8); z > ZB + 3; z -= rr(9, 14)) { ps = -ps; const i = zi0(z), w = ps < 0 ? WL[i] : WR[i], ex = ps * (w - 0.35), sh = shade(z), col = DK.map((c) => c * (0.7 + 0.3 * sh));
    if (r() < 0.68) { const H = rr(2.0, 3.2), lean = ps * rr(0.12, 0.5), sx = Math.sin(lean), cy = Math.cos(lean);   // H：半分の高さ。根は (ex, −0.4)、軸に沿って外へ傾く
      obox(B.p, [ex + sx * H, -0.4 + cy * H, z], [0.13, H, 0.13], 0, 0, -lean, POLE, POLE, col);
      obox(B.p, [ex + sx * H * 1.75, -0.4 + cy * H * 1.75, z], [0.95, 0.06, 0.07], rr(-0.3, 0.3), 0, -lean * 0.6 + rr(-0.15, 0.15), POLE, POLE, col); }   // 折れた電柱と腕木
    else { const hy = rr(1.4, 2.1); obox(B.p, [ex + ps * 0.1, hy, z], [0.05, rr(0.75, 0.95), rr(1.1, 1.4)], 0, rr(-0.06, 0.06), ps * rr(0.05, 0.25), EDGE, Q7.sign, [0.62 * sh + 0.1, 0.6 * sh + 0.1, 0.62 * sh + 0.1]);   // 大きな看板の板（縁に立つ）
      obox(B.p, [ex + ps * 0.12, (hy - 0.8 - 0.4) / 2 - 0.2, z], [0.07, (hy - 0.8 + 0.4) / 2 + 0.2, 0.07], 0, 0, 0, POLE, POLE, col); }
    stat.debris++; }
  // v4（統括「P1 はまだ一様」）：舗装の上の大きいむら。補修の継ぎ（暗い舗装）・剥げて出た下の石畳・土と草の溜まり（縁寄り）を 7〜15m おき。上の面の 0.6cm 上（重ねの面より下）
  for (let z = Z0 - rr(4, 10); z > ZB + 4; z -= rr(7, 15)) { const k = r(), L = rr(1.6, 4.5), sh = shade(z), y = 0.006;
    if (k < 0.45) { const x0 = rr(-3.0, 1.0), w = rr(1.4, 3.2), c = 0.6 * sh; B.p.quad([x0, y, z], [x0 + w, y, z], [x0 + w, y, z - L], [x0, y, z - L], eyeUV(C.asphalt, [rr(0, 0.5), rr(0, 0.5), rr(0.6, 1), rr(0.6, 1)]), [c, c, c * 1.02], 0, [0, 1, 0]); }   // 補修の継ぎ
    else if (k < 0.75) { const xc = rr(-2.6, 2.6), zc = z - L / 2, rx = rr(0.7, 1.4), rz = L / 2, N = 9, pts = [], c = 0.5 * sh, e = 0.38 * sh;   // 剥げて出た下の石畳：崩れた多角形、周りより一段暗く沈ませ、縁に割れた舗装の暗い帯（v4 の 2 回目：統括「黄色い四角の敷物に見える」）
      for (let q = 0; q < N; q++) { const t = (q / N) * 6.283, f = rr(0.65, 1.15); pts.push([xc + Math.cos(t) * rx * f, zc + Math.sin(t) * rz * f]); }
      const su = [rr(0, 0.3), rr(0, 0.3)], uvp = (x, zz) => { const u = eyeUV(C.stone, [0, 0, 1, 1]); return [u[0] + (u[2] - u[0]) * (su[0] + ((x - xc) / 4 + 0.5) * 0.5), u[1] + (u[3] - u[1]) * (su[1] + ((zz - zc) / 4 + 0.5) * 0.5)]; };
      for (let q = 0; q < N; q++) { const A = pts[q], Bq = pts[(q + 1) % N], ua = uvp(A[0], A[1]), ub = uvp(Bq[0], Bq[1]), uc = uvp(xc, zc);   // 扇の三角（a,b,c,c）。絵は多角形の中で連続
        B.p.quad([xc, y, zc], [Bq[0], y, Bq[1]], [A[0], y, A[1]], [A[0], y, A[1]], [0, 0, 0, 0], [c, c, c * 1.03], 0, [0, 1, 0]); const n = B.p.u.length; B.p.u.splice(n - 8, 8, uc[0], uc[1], ub[0], ub[1], ua[0], ua[1], ua[0], ua[1]);
        const o = 1.18, oa = [xc + (A[0] - xc) * o, zc + (A[1] - zc) * o], ob = [xc + (Bq[0] - xc) * o, zc + (Bq[1] - zc) * o];   // 縁の暗い帯（割れた舗装の切り口）
        B.p.quad([A[0], y + 0.0005, A[1]], [Bq[0], y + 0.0005, Bq[1]], [ob[0], y + 0.0005, ob[1]], [oa[0], y + 0.0005, oa[1]], eyeUV(C.asphalt, [0.1, 0.1, 0.3, 0.3]), [e, e, e], 0, [0, 1, 0]); } }
    else { const sd = r() < 0.5 ? -1 : 1, x1 = sd * rr(2.2, 3.1), x2 = sd * 3.25, c = 0.6 * sh, a = sd > 0 ? [x1, x2] : [x2, x1]; B.p.quad([a[0], y, z], [a[1], y, z], [a[1], y, z - L], [a[0], y, z - L], eyeUV(C.garden, [0, 0, 0.5, rr(0.4, 0.9)]), [c, c, c], 0, [0, 1, 0]); } }   // 縁寄りの土と草
  // v4（統括「足元の高さを抜ける物」）：縁に沿う手すりの残り（高さ 0.9m の支柱と横木、2〜5m の切れ端）と、縁に跳ね上がった剥がれた板。6〜11m おきに左右交互。走りのカメラの画の下半分の左右を抜ける
  const RAIL = eyeUV(C.wall, [0.02, 0.55, 0.12, 0.95]), PLK = eyeUV(C.deck); let hs = r() < 0.5 ? -1 : 1;
  for (let z = Z0 - rr(2, 6); z > ZB + 4; z -= rr(6, 11)) { hs = -hs; const i = zi0(z), w = hs < 0 ? WL[i] : WR[i], ex = hs * (w - 0.9), sh = shade(z), cm = [0.46 * sh + 0.08, 0.43 * sh + 0.08, 0.42 * sh + 0.08];
    if (r() < 0.55) { const L = rr(2, 5), n = Math.max(2, Math.round(L / 1.4)), tilt = hs * rr(0, 0.25); for (let q = 0; q < n; q++) { const zq = z - (q / (n - 1)) * L; obox(B.p, [ex + Math.sin(tilt) * 0.45, 0.45 + yTop(ex, w), zq], [0.04, 0.45, 0.04], 0, 0, -tilt, RAIL, RAIL, cm); }
      obox(B.p, [ex + Math.sin(tilt) * 0.88, 0.86 + yTop(ex, w) + rr(-0.08, 0.08), z - L / 2], [0.035, 0.035, L / 2 + 0.2], 0, rr(-0.06, 0.06), 0, RAIL, RAIL, cm); }   // 手すりの残り
    else for (let q = 0; q < 3; q++) obox(B.p, [ex + hs * rr(-0.3, 0.4), rr(0.15, 0.55) + yTop(ex, w), z + rr(-1.2, 1.2)], [0.11, 0.03, rr(0.7, 1.3)], rr(-0.6, 0.6), rr(-0.5, 0.5), hs * rr(0.1, 0.7), PLK, PLK, [0.8 * sh + 0.1, 0.78 * sh + 0.1, 0.76 * sh + 0.1]);   // 跳ね上がった剥がれた板
    stat.debris++; }
  // ── 部品の重ね（区間の中ほど 12〜150m に、別の面を 1.5cm 上に貼る）──
  const zi = (z) => Math.min(nz, Math.max(0, Math.round((Z0 - z) / DZ))), mid0 = zi(Z0 - 12), mid1 = zi(Z0 - 150);
  top(B.t2, C.rail, mid0, mid1, -2, 2, 0.015);   // P2：道の真ん中に線路
  for (const z of [Z0 - 40, Z0 - 110]) { const sd = z > Z0 - 70 ? 1 : -1, i = zi(z), x = sd * ((sd > 0 ? WR[i] : WL[i]) + 0.6); obox(B.t2, [x, -0.3, z], [1.3, 1.4, 6.0], rr(-0.2, 0.2), 0, sd * 0.5, eyeUV(C.wall, [0, 0, 0.5, 0.06]), Q7.wall, [0.62, 0.74, 0.86]); }   // 縁から落ちかけた車両の欠け
  top(B.t3, C.deck, mid0, mid1, -99, 99, 0.015);   // P3：板張り＋縁の板の山
  for (let z = Z0 - 30; z > Z0 - 140; z -= 36) for (const sd of [-1, 1]) { const i = zi(z), x = sd * ((sd > 0 ? WR[i] : WL[i]) - 0.6); for (let q = 0; q < 4; q++) obox(B.t3, [x + rr(-0.3, 0.3), -0.4 + q * 0.14, z + rr(-0.4, 0.4)], [0.5, 0.06, 1.8], rr(-0.3, 0.3), 0, sd * 0.3, eyeUV(C.deck), eyeUV(C.deck), [1, 1, 1]); }
  top(B.t4, C.garden, mid0, mid1, -99, -1.3, 0.015); top(B.t4, C.garden, mid0, mid1, 1.3, 99, 0.015); top(B.t4, C.stone, mid0, mid1, -1.3, 1.3, 0.015);   // P4：庭と石畳の小径
  for (let z = Z0 - 24; z > Z0 - 146; z -= 22) for (const sd of [-1, 1]) { const i = zi(z), x = sd * ((sd > 0 ? WR[i] : WL[i]) - 1.0); obox(B.t4, [x, 0.0, z], [0.6, 0.4, 0.6], rr(0, 3), 0, 0, eyeUV(C.stone), eyeUV(C.stone), [0.95, 0.95, 0.95]); }
  top(B.t5, C.roof, mid0, mid1, -99, 99, 0.015);   // P5：屋根の上＋棟
  for (const sd of [-1, 1]) for (let i = mid0; i < mid1; i++) { const za = zs[i], zb = zs[i + 1]; obox(B.t5, [sd * 3.0, 0.16, (za + zb) / 2], [0.22, 0.16, (za - zb) / 2], 0, 0, 0, eyeUV(C.roof, [0, 0, 1, 0.2]), eyeUV(C.roof, [0, 0, 1, 0.2]), [0.8, 0.82, 0.86]); }
  // 欠片の芯を x＝XC へ：走りの主人公は x≈2.4、相手は x≈0（測り：docs/173 §8）。芯を二人の間に置き、両方から縁まで 3.4m 以上
  BS.forEach((b, j) => { for (let q = N0[j]; q < b.p.length; q += 3) b.p[q] += EYE_XC; });
  stat.P = P; stat.Z0 = Z0;
  stat.tris = (B.p.i.length / 3) - stat.tris0; stat.WL = WL; stat.WR = WR; stat.zs = zs;
  R.eyeEdge = (zl) => { const i = Math.min(nz, Math.max(0, Math.round((Z0 - zl) / DZ))); return { L: EYE_XC - WL[i], R: EYE_XC + WR[i] }; };   // 測りの道具の口：区間の中の z（26〜26−P）の縁の x
  return stat;
}

// ── 空：眼の穴（真上の青）、円く立つ雲の壁、地平の下の雲の海（その場で描く。絵を持たない）。docs/150 §19 の A、ED の試しの画（tools/eye_mock.js）の塗りを元にした ──
export function makeEyeSky(look = EYE_LOOK.noon) {
  const col = (c) => new THREE.Color(c), sd = new THREE.Vector3(...look.sunDir).normalize();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    uniforms: { top: { value: col(look.top) }, mid: { value: col(look.mid) }, hor: { value: col(look.hor) }, lit: { value: col(look.wallL) }, sh: { value: col(look.wallS) }, sea: { value: col(look.seaL) }, seaSh: { value: col(look.seaS) }, sd: { value: sd }, k: { value: look.wallK }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vd; void main(){ vd = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top, mid, hor, lit, sh, sea, seaSh, sd; uniform float k, uT; varying vec3 vd;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0., w = 0.5; for (int i = 0; i < 5; i++){ a += w * n2(p); p *= 2.03; w *= 0.5; } return a; }
      void main(){ vec3 d = normalize(vd); float y = d.y, a = atan(d.z, d.x) + uT * 0.004;
        // v2（統括 2026-12-14）：眼を真上でなく前の上（仰角 15°）へ。縦画面の走りのカメラ（上端 +26°、地平は画の上から 44%）の、地平の上 25〜40% の高さに青い穴が常に入る
        //   穴の外は一面の雲の壁（日の当たる盛り上がりと青灰の陰）、穴の内は奥へ深まる青。穴の縁はぎざぎざ（角度の fbm）と白い照り、縁の内側に陰の帯（眼の壁の厚み）
        // v4（統括 2026-12-14）：眼を小さく（画の上 1/4 を塞がない。仰角 13°、横 ±11°・縦 ±4°）、放射の筋はやめる（集中線・人工の直線を足さない）。
        //   大きさは、雲の層が眼の縁へ向かって渦を巻いて吸い込まれる濃淡の曲線で出す。穴は中心へ向かって暗くなる階調、彩度を一段落とし、縁を雲が所々覆う
        vec3 E = normalize(vec3(0.0, 0.23, -1.0)), X = normalize(cross(E, vec3(0., 1., 0.))), Y = cross(X, E); float de = dot(d, E);
        vec2 pr = vec2(dot(d, X), dot(d, Y)) / max(de, 0.08), qs = pr / vec2(0.2, 0.07); float r = length(qs); vec2 dv = qs / max(r, 1e-4);   // dv：穴の芯からの向き（角の継ぎ目が出ないよう、角でなく向きで模様を引く）
        float lr = log(max(r, 0.05)), ph = 1.6 * lr - uT * 0.01, cp = cos(ph), sp = sin(ph); vec2 sv = vec2(dv.x * cp - dv.y * sp, dv.x * sp + dv.y * cp);   // 渦の座標：芯からの向きを log(r) で回す（対数の渦＝まっすぐな所が無い）
        float rim = 1.0 + 0.34 * (fbm(dv * 1.6 + vec2(3.1)) - 0.5) + 0.14 * (fbm(dv * 6.0 + vec2(7.7)) - 0.5); if (de < 0.1) r = 9.0;
        float hole = smoothstep(rim + 0.03, rim - 0.03, r);
        float u = clamp(r / rim, 0., 1.); vec3 deep = mix(top, vec3(dot(top, vec3(0.33))), 0.3);   // 彩度を一段落とした青
        vec3 c = mix(deep * 0.42, mix(mid, hor, 0.25), smoothstep(0.15, 1.0, u)); c = mix(c, c * 0.8, smoothstep(0.05, -0.1, pr.y / 0.07) * (1.0 - u));   // 穴の奥：中心へ向かって暗く（奥行き）
        float sw = fbm(sv * 2.4 + vec2(lr * 0.9, 1.3)), cover = smoothstep(0.52, 0.66, fbm(sv * 3.2 + vec2(lr * 1.4, 5.1))) * smoothstep(0.55, 1.0, u);   // 縁を所々覆う渦の雲の舌
        c = mix(c, mix(sh, lit, 0.55 + 0.4 * sw), cover * 0.9);
        // 雲の壁（穴の外、地平の上）。遠くは綿雲のむら、穴に近いほど渦の濃淡の曲線（眼の縁へ吸い込まれる層）
        vec2 q = vec2(a * 7.0, y * 22.0); float f0 = fbm(q) * 0.65 + fbm(q * 2.7) * 0.35, f1 = fbm(q + vec2(0.0, 0.22)) * 0.65 + fbm((q + vec2(0.0, 0.22)) * 2.7) * 0.35;
        float wsw = smoothstep(rim + 3.5, rim + 0.2, r), swl = (sw - 0.5) * 2.4 + (fbm(sv * 5.5 + vec2(lr * 2.0, 9.2)) - 0.5) * 1.0;
        float l = clamp(0.5 + mix((f0 - f1) * 5.5, swl, wsw) - 0.3 * smoothstep(rim + 1.2, rim, r) + 0.22 * smoothstep(rim + 0.25, rim, r) - 0.25 * smoothstep(0.25, 0.02, y), 0., 1.);
        vec3 wc = l > 0.6 ? lit : (l > 0.36 ? mix(sh, lit, 0.6) : mix(sh, lit, 0.2));
        float wall = (1.0 - hole) * smoothstep(-0.03, 0.005, y);
        c = mix(c, wc, wall);
        c += vec3(1.0, 0.98, 0.92) * 0.18 * smoothstep(0.12, 0.0, abs(r - rim)) * step(0.0, y) * (1.0 - cover);   // 縁の照り（弱く）
        c = mix(c, hor, 0.55 * smoothstep(0.06, 0.0, abs(y)) * (1.0 - hole));   // 地平の霞
        // 雲の海（地平の下）：明るい地と、うねりの影の塊
        if (y < 0.0) { float g = fbm(vec2(d.x, d.z) / (-y + 0.04) * 1.4 + vec2(0.0, uT * 0.002)); vec3 s = g > 0.56 ? sea : (g > 0.45 ? mix(seaSh, sea, 0.6) : seaSh); c = mix(c, mix(hor, s, smoothstep(0.0, -0.07, y)), smoothstep(0.0, -0.02, y)); }
        float s2 = max(dot(d, sd), 0.); c += vec3(1.0, 0.97, 0.9) * (pow(s2, 900.) * 3. + pow(s2, 30.) * 0.22);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m); mesh.frustumCulled = false; mesh.renderOrder = 10; mesh.userData.eyeSky = true; return { mesh, mat: m };
}

// ── 宙の欠片：近い（20〜60m）・遠い群れ。インスタンスの箱（3 つの大きさ）。カメラの z に合わせて巡らせる（視差で速さが出る） ──
export function makeEyeDebris(look = EYE_LOOK.noon, ws = null) {
  const sd = new THREE.Vector3(...look.sunDir).normalize(), r = mul(4242), rr = (a, b) => a + (b - a) * r(), grp = new THREE.Group(), sets = [];
  const mat = new THREE.ShaderMaterial({ uniforms: { sd: { value: sd }, fogC: { value: new THREE.Color(look.hor) }, map: { value: EYE_TEX } },
    vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec2 vU; attribute vec4 aUV; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vP = w.xyz; vU = aUV.xy + uv * aUV.zw; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 sd, fogC; uniform sampler2D map; varying vec3 vN; varying vec3 vP; varying vec2 vU; void main(){ vec3 a = texture2D(map, vU).rgb; float l = 0.55 + 0.6 * max(dot(vN, sd), 0.0) + 0.15 * max(-vN.y, 0.0); vec3 c = a * l; float f = 1.0 - exp(-length(vP - cameraPosition) * 0.0045); gl_FragColor = vec4(mix(c, fogC, clamp(f, 0.0, 0.85)), 1.0);\n#include <colorspace_fragment>\n}' });
  const cells = [eyeUV(C.wall), eyeUV(C.roof), eyeUV(C.soil), eyeUV(C.asphalt), eyeUV(C.deck)];
  const panels = [eyeUV(C.wall, [0, 0, 0.5, 0.5]), eyeUV(C.wall, [0.5, 0, 1, 0.5]), eyeUV(C.wall, [0, 0.5, 0.5, 1]), eyeUV(C.wall, [0.5, 0.5, 1, 1]), eyeUV(C.roof), eyeUV(C.asphalt)];
  // v2：いちばん近い群れ（道の脇 5.2〜13m・高さ 0.8〜9m の薄い描いた板。芯から 6.5m の内は高さ 4.5m より上（主人公と相手に掛からない））。脇を過ぎる物の数を S1 の店先並みに
  for (const [n, s0, s1, rad0, rad1, y0, y1, spin, thin] of [[110, 0.7, 2.0, 5.2, 13, 0.8, 9, 0.7, 1], [26, 2, 6, 22, 70, -18, 30, 0.25], [40, 4, 12, 80, 220, -60, 70, 0.08], [14, 12, 26, 240, 420, -120, 140, 0.03]]) {
    const g = new THREE.BoxGeometry(1, 1, 1), uvA = new Float32Array(n * 4), im = new THREE.InstancedMesh(g, mat, n); im.frustumCulled = false;
    const items = []; for (let i = 0; i < n; i++) { const side = r() < 0.5 ? -1 : 1, cs = thin ? panels : cells, c = cs[Math.floor(r() * cs.length)]; uvA.set([c[0], c[1], c[2] - c[0], c[3] - c[1]], i * 4);
      const x = side * rr(rad0, rad1); items.push({ x, y: thin && Math.abs(x) < 6.5 ? rr(4.5, y1) : rr(y0, y1), z: rr(0, 900), s: thin ? [rr(s0, s1), 0.05, rr(s0, s1)] : [rr(s0, s1), rr(s0, s1) * rr(0.25, 0.8), rr(s0, s1)], rot: new THREE.Euler(rr(0, 6), rr(0, 6), rr(0, 6)), w: rr(-spin, spin) }); }
    g.setAttribute('aUV', new THREE.InstancedBufferAttribute(uvA, 4)); grp.add(im); sets.push({ im, items }); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  // 走り出しの区間の割れ目に渡した橋（tsuji.js の n＝0 は跳ばない）：落ちた看板の板 1 枚と、線路の切れ端 1 本。世界に据える（動かさない）
  if (ws && ws.P) { const zg = ws.Z0 - ws.P + EYE_GAP / 2, bu = [eyeUV(C.wall, [0.5, 0, 1, 0.5]), eyeUV(C.wall, [0, 0.5, 0.5, 1])], g = new THREE.BoxGeometry(1, 1, 1), uvA = new Float32Array(8), im = new THREE.InstancedMesh(g, mat, 2); im.frustumCulled = false;
    bu.forEach((c, i) => uvA.set([c[0], c[1], c[2] - c[0], c[3] - c[1]], i * 4)); g.setAttribute('aUV', new THREE.InstancedBufferAttribute(uvA, 4));
    im.setMatrixAt(0, m4.compose(v.set(EYE_XC + 1.0, -0.09, zg), q.setFromEuler(new THREE.Euler(0.02, 0.06, -0.03)), sc.set(4.8, 0.16, EYE_GAP + 4.5)));
    im.setMatrixAt(1, m4.compose(v.set(EYE_XC - 2.6, -0.35, zg + 0.4), q.setFromEuler(new THREE.Euler(0.12, -0.2, 0.1)), sc.set(1.1, 0.12, EYE_GAP + 3.2))); grp.add(im); }
  const update = (camZ, t) => { for (const { im, items } of sets) { items.forEach((it, i) => { const z = camZ + 150 - ((((camZ + 150 - it.z) % 900) + 900) % 900);   /* 世界に据えた z（900m ごとに巡る）。カメラの前 750m〜後ろ 150m */ v.set(it.x, it.y + Math.sin(t * 0.3 + i) * 0.6, z); q.setFromEuler(new THREE.Euler(it.rot.x + t * it.w, it.rot.y + t * it.w * 0.7, it.rot.z)); sc.set(...it.s); im.setMatrixAt(i, m4.compose(v, q, sc)); }); im.instanceMatrix.needsUpdate = true; } };
  return { group: grp, update, mat };
}
