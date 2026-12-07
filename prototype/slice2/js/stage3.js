// stage3.js：ステージ3「ねぐらの川」（河川敷と鉄橋・宵 → 一番星。docs/87 §5.3、docs/78 §35）。?stage=3 の時だけ働く。
//   (1) 舞台（buildStage3、world.js が呼ぶ）：道の左は川。護岸の柵 → 草の斜面 → 河原（薄・草）→ 川面 → 向こう岸。道の上と川の上を渡る鉄橋（z≈−70。踏切の代わり）＝道の上は桁の下をくぐり、川の上はトラス、
//       右は家並みの切れ目を高架で抜ける。土手の街灯・橋の灯り（吊りランプ・トラスの灯）・万国旗・幟。全部「風で揺れる物」（mat.js の GLSL_SWAY：幟 1・短冊 3・木と草 4/5・吊りランプ 6・薄 10）で、揺れは風の強さ（R.windLevel）一つで動く。
//       川面は mat.js の FRAG（kind 11 の印）：空を映し、風の強さで波が立って映り込みが割れる。街・橋の映り込みは合成パスの折り返し（post.js の水たまりと同じ口）。
//       形は箱と板（新しいテクスチャ 0）、街の部品と同じバッチ（B.p）＝描画回数は増えない。電車とムクドリ・一番星・稲光だけは別の物（attach が root に足す。描画 +3）。
//   (2) 時の進み（stage3Tick。ambient.js が毎コマ呼ぶ）：宵の進み（main.js の EVE）をセットごとに沈める（日没直後 → ブルーアワー → 一番星）。橋の灯り・街灯は U.uLit の進みで一つずつ灯る。
//       電車は 30〜45 秒ごとに橋を渡る（音は audio.js が bus 's3:train' で鳴らす）。ムクドリの群れはセットを倒すごとに大きくなり、ボスを倒すと一斉にねぐらの木へ降りる。
//   座標：world.js は最後に道幅を広げる（wideX）。ここでは「広げた後の座標」で形を決め、x を逆に写して入れる（stage2.js と同じ）。道は |x|≤5.6。
import * as THREE from 'three';
import { U, STAGE3 } from './mat.js';

const R = window.RIDE = window.RIDE || {};

// ───────────────────────── 時の進み ─────────────────────────
// セット番号（0〜9、ボス＝10）ごとの宵の進み 0〜1（main.js の EVE の目標）。戦いの時間（約 25 秒）かけてなじむ
const EVE_OF = [0.46, 0.50, 0.55, 0.60, 0.66, 0.72, 0.78, 0.84, 0.90, 0.95, 1.0];
// 橋の灯り（位相 0〜1.8）は 0.30 から、土手の街灯（位相 2.8〜6.2）は 0.45〜1 で一つずつ（段 7＝0.60 付近で街灯が灯る、docs/87 §5.3）
const LIT_OF = [0, 0, 0, 0, 0.30, 0.30, 0.50, 0.66, 0.80, 0.92, 1.0];
// 群れの大きさ（0〜1。0＝いない）：段 4 で最初の小さな群れ、段 6 で大きく、段 9 で一つの大きな形（docs/87 §5.3）
const FLOCK_OF = [0, 0, 0, 0, 0.18, 0.2, 0.45, 0.55, 0.7, 1.0, 1.0];
const S3 = R.s3 = { dusk: 0.46, lit: 0, set: 0, flock: 0, train: { on: false, x: 0, dir: 1, z: -70, t: 0, next: 9, speed: 24, len: 82 }, land: 0, nTrain: 0, bridgeZ: -70, period: 190, star: 0, flash: 0, flashT: 0 };
if (STAGE3 && R.bus) {
  R.bus.on('duel:start', (d) => {
    const si = Math.max(0, Math.min(EVE_OF.length - 1, (d && d.set) | 0)); S3.set = si; S3.land = 0;
    const L = window.__slice, E = L && L.EVE; if (!E) return;
    const to = EVE_OF[si];
    if (si === 0) { E.on = true; E.v = to; E.from = to; E.to = to; E.t = 0; E.dur = 1; return; }   // 始め（負けて最初からも）：日没直後
    E.on = true; E.from = d && d.restart ? to : (E.v || EVE_OF[si - 1]); E.to = to; E.t = 0; E.dur = si === 10 ? 34 : 24;
  });
  R.bus.on('set:clear', (d) => { if (d && d.boss) S3.land = 1; });
  R.bus.on('mod:on', (d) => { if (d && d.kind === 'joust' && !S3.train.on) S3.train.next = Math.min(S3.train.next, 1.2); });   // 燕の擦れ違い（docs/92）：電車が鉄橋を渡る間に、擦れ違いの突進が来る（音も電車の唸りに重なる）   // ボスを倒す：群れが一斉にねぐらの木へ降りる
}

// ───────────────────────── 舞台の小物 ─────────────────────────
export function buildStage3({ B, lots, yards, poles, WH, GL, CELL, uvc, mulberry, WIDE, card, tree, lights, Batch, period }) {
  const r = mulberry(5150303), stat = { terrain: 0, tufts: 0, weeds: 0, rail: 0, lamps: 0, bridge: 0, piers: 0, flags: 0, banners: 0, trees: 0, hang: 0, tris0: B.p.i.length / 3, at: {} };
  const inv = (x) => (Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);
  const P = (x, y, z) => [inv(x), y, z];
  const box = (x0, y0, z0, x1, y1, z1, col, em = 0, sw) => {
    const a = inv(Math.min(x0, x1)), b = inv(Math.max(x0, x1));
    if (!sw) { B.p.box(a, y0, z0, b, y1, z1, { all: WH }, col, em); return; }
    const q = (p0, p1, p2, p3) => B.p.quad(p0, p1, p2, p3, WH, col, em, undefined, [sw, sw, sw, sw]);   // 揺れの印つき（灯りの位相・川の印）。重みは sw[0]
    q([b, y0, z1], [b, y0, z0], [b, y1, z0], [b, y1, z1]); q([a, y0, z0], [a, y0, z1], [a, y1, z1], [a, y1, z0]); q([a, y0, z1], [b, y0, z1], [b, y1, z1], [a, y1, z1]);
    q([b, y0, z0], [a, y0, z0], [a, y1, z0], [b, y1, z0]); q([a, y1, z1], [b, y1, z1], [b, y1, z0], [a, y1, z0]); if (y0 > 0.001) q([a, y0, z0], [b, y0, z0], [b, y0, z1], [a, y0, z1]);
  };
  const PERIOD = period;
  const ZT = 26 + 1, ZB = 26 - PERIOD - 1;   // 区間の端（前後を 1m ずつ重ねる＝継ぎ目で地面が切れない）
  const G = (c, k) => c.map((v) => v * k);
  const jit = (c, a = 0.12) => { const k = 1 + (r() - 0.5) * a * 2; return [c[0] * k, c[1] * (1 + (r() - 0.5) * a), c[2] * k]; };

  // ── 地形（道の左）：断面 [x, y, 色] を z の区間ごとに板にする ──
  //   護岸の肩（路肩）→ 草の斜面 → 河原（広い開け）→ 水際の斜面 → 川面（y −1.1）→ 向こう岸 → 遠くの野
  const YW = -1.1;   // 水面の高さ（合成パスの折り返しは y=0 の面で映す。深くすると映り込みの位置がずれる＝浅い土手にした）
  const SEC = [[-5.6, 0, [0.30, 0.31, 0.27]], [-6.9, 0, [0.30, 0.38, 0.20]], [-9.8, -0.7, [0.24, 0.36, 0.19]], [-17.0, -0.76, [0.27, 0.36, 0.17]], [-19.4, YW + 0.08, [0.20, 0.27, 0.18]], [-20.0, YW, [0.36, 0.34, 0.30]]];
  const FAR = [[-103, YW, null], [-105, YW + 0.45, [0.14, 0.17, 0.12]], [-112, YW + 0.45, [0.13, 0.16, 0.13]], [-400, YW + 0.45, [0.12, 0.14, 0.13]]];
  const SZ = 12, nz = Math.ceil((ZT - ZB) / SZ);
  for (let k = 0; k < nz; k++) {
    const zn = ZT - k * SZ, zf = Math.max(ZB, zn - SZ), ph = r() * 6;
    for (let i = 0; i < SEC.length - 1; i++) {   // 岸の断面（細かい板。z も 3 つに割って色むらを出す）
      const [xa, ya, ca] = SEC[i], [xb, yb, cb] = SEC[i + 1], nzz = 3;
      for (let j = 0; j < nzz; j++) { const z0 = zn + (zf - zn) * j / nzz, z1 = zn + (zf - zn) * (j + 1) / nzz, c = jit(G(ca, 0.5).map((v, q) => v + G(cb, 0.5)[q]), 0.22);
        B.p.quad(P(xb, yb, z0), P(xa, ya, z0), P(xa, ya, z1), P(xb, yb, z1), WH, c); stat.terrain++; } }   // x が増える向き・手前（+z）から奥へ＝上から見て表（ground の quad と同じ向き）
    // 川面（印 kind 11）：水際から向こう岸まで。頂点の色は水の深さ（印の位相 ph は色むらのため）
    const wsw = (p) => [0, 110 + p, 0, 0];
    B.p.quad(P(-103, YW, zn), P(-20.0, YW, zn), P(-20.0, YW, zf), P(-103, YW, zf), WH, [1, 1, 1], 0, undefined, [wsw(ph), wsw(ph), wsw(ph), wsw(ph)]);
    B.p.quad(P(-105, FAR[1][1], zn), P(-103, YW, zn), P(-103, YW, zf), P(-105, FAR[1][1], zf), WH, [0.18, 0.18, 0.15]);
    B.p.quad(P(-400, FAR[1][1], zn), P(-105, FAR[1][1], zn), P(-105, FAR[1][1], zf), P(-400, FAR[1][1], zf), WH, [0.12, 0.14, 0.13]);
    stat.terrain += 4;
  }

  // ── 護岸の柵（路肩に白い支柱と二本の横木）と土手の街灯 ──
  const nearBridge = (z, d) => Math.abs(z - (-70)) < d;
  for (let z = ZT - 1.0; z > ZB; z -= 3.6) { if (nearBridge(z, 6)) continue; const GR = [0.66, 0.66, 0.64];
    box(-6.45, 0, z - 0.04, -6.35, 0.95, z + 0.04, GR);
    stat.rail++; }
  for (let z = ZT - 1.0; z > ZB; z -= 3.6) { if (nearBridge(z, 6)) continue; const z2 = z - 3.6; if (z2 < ZB || nearBridge(z2, 6)) continue; box(-6.46, 0.52, z2, -6.34, 0.58, z, [0.55, 0.55, 0.55]); box(-6.46, 0.86, z2, -6.34, 0.92, z, [0.6, 0.6, 0.58]); }
  const LAMPPH = []; { const lampAt = (z, k) => {
      const ph = 2.8 + (k % 7) * 0.5 + r() * 0.2;   // 街灯の位相（uLit が上がると位相の順に一つずつ灯る）
      box(-6.5, 0, z - 0.06, -6.38, 5.5, z + 0.06, [0.20, 0.22, 0.22]);                       // 柱
      box(-6.5, 5.42, z - 0.04, -4.5, 5.52, z + 0.04, [0.20, 0.22, 0.22]);                    // 腕（道へ張り出す）
      box(-5.0, 5.25, z - 0.17, -4.4, 5.42, z + 0.17, [0.5, 0.5, 0.5], 1.9, [0, 60 + ph, 0, 0]);   // 灯（位相の順に灯る）
      box(-5.05, 5.42, z - 0.2, -4.35, 5.5, z + 0.2, [0.16, 0.17, 0.17]);                      // 笠
      lights.push({ kind: 'lamp', p: [-4.7, 5.2, z] }); stat.lamps++; LAMPPH.push([z, ph]); };
    let k = 0; for (let z = ZT - 4; z > ZB; z -= 14, k++) { if (nearBridge(z, 11)) continue; lampAt(z, k); }
    // 右の道端にも少し（家の側。低い）
    for (let z = ZT - 11; z > ZB; z -= 28) { if (nearBridge(z, 11)) continue; const ph = 3.1 + r() * 2.8;
      box(5.95, 0, z - 0.05, 6.05, 4.6, z + 0.05, [0.2, 0.22, 0.22]); box(4.6, 4.52, z - 0.04, 6.05, 4.6, z + 0.04, [0.2, 0.22, 0.22]);
      box(4.5, 4.36, z - 0.16, 5.1, 4.52, z + 0.16, [0.5, 0.5, 0.5], 1.9, [0, 60 + ph, 0, 0]); box(4.46, 4.52, z - 0.19, 5.14, 4.6, z + 0.19, [0.16, 0.17, 0.17]); stat.lamps++; } }

  // ── 草：薄（kind 10）の株と、草の板（weeds・fol の kind 5）。河原と斜面と道の右の縁 ──
  const blade = (x, y, z, h, lean, wd, ang, c0, c1, ph, ear) => {   // 1 本（両面）。根元 2 点→頂 1 点（三角）。頂の重みだけ揺れる
    const cs = Math.cos(ang), sn = Math.sin(ang), ax = -sn * wd, az = cs * wd, tx = x + cs * lean, tz = z + sn * lean, ty = y + h;
    const sw = (w) => [w, 100 + ph, 0, 0], b0 = [inv(x - ax), y, z - az], b1 = [inv(x + ax), y, z + az], t0 = [inv(tx), ty, tz];
    const hw = 0.12 + 0.88 * (h / 1.5);
    B.p.quad(b0, b1, t0, t0, WH, c0.map((v, i) => (v + c1[i]) * 0.5), 0, undefined, [sw(0), sw(0), sw(hw), sw(hw)]);   // 色は一色（頂点色は四隅同じ）
    B.p.quad(b1, b0, t0, t0, WH, c0.map((v, i) => (v + c1[i]) * 0.5), 0, undefined, [sw(0), sw(0), sw(hw), sw(hw)]);
    if (ear) { const e0 = [inv(tx - ax * 0.7), ty - 0.05, tz - az * 0.7], e1 = [inv(tx + ax * 0.7), ty - 0.05, tz + az * 0.7], e2 = [inv(tx + cs * 0.05), ty + 0.30, tz + sn * 0.05];   // 穂（淡い銀）
      B.p.quad(e0, e1, e2, e2, WH, ear, 0.5, undefined, [sw(hw), sw(hw), sw(hw * 1.05), sw(hw * 1.05)]); B.p.quad(e1, e0, e2, e2, WH, ear, 0.5, undefined, [sw(hw), sw(hw), sw(hw * 1.05), sw(hw * 1.05)]); }
  };
  const tuft = (x, y, z, h, n, pale) => { const ph = r() * 9.9;
    for (let i = 0; i < n; i++) { const a = r() * 6.283, d = r() * 0.28, hh = h * (0.7 + r() * 0.5), g = 0.85 + r() * 0.3, base = [0.07 * g, 0.12 * g, 0.06 * g], tip = [0.30 * g, 0.36 * g, 0.18 * g];
      blade(x + Math.cos(a) * d, y, z + Math.sin(a) * d, hh, (r() - 0.3) * 0.35, 0.035 + r() * 0.02, r() * 3.14, base, tip, ph + r() * 0.5, r() < pale ? [0.78, 0.74, 0.62] : null); }
    stat.tufts++; };
  // 河原（x −10〜−19）：薄の大きな株（丈 1.1〜1.7）と低い草。斜面（−7〜−10）は低い草
  for (let z = ZT - 0.5; z > ZB; z -= 0.95) {
    if (r() < 0.55) tuft(-(10.3 + r() * 6.3), -0.75, z + r() * 0.8, 1.25 + r() * 0.5, 5, 0.65);
    if (r() < 0.45) tuft(-(10.0 + r() * 8.2), -0.75, z + r() * 0.8, 0.55 + r() * 0.3, 4, 0.1);
    if (r() < 0.38) { const x = -(7.2 + r() * 2.6); tuft(x, -0.7 * (Math.abs(x) - 6.9) / 2.9, z + r() * 0.8, 0.5 + r() * 0.35, 4, 0.05); }
    if (r() < 0.22) { const x = -(6.6 + r() * 0.35); tuft(x, 0, z + r() * 0.8, 0.5 + r() * 0.3, 3, 0.05); }   // 護岸の際
    if (r() < 0.20) tuft(-(18.2 + r() * 0.8), -0.85, z, 0.9 + r() * 0.4, 4, 0.5);   // 水際の薄
  }
  // 草の板（fol の weeds。揺れは kind 5）：河原と道の右の縁
  for (let z = ZT - 1; z > ZB; z -= 3.1) { card('weeds', inv(-(11 + r() * 6)), -0.76, z, 3.4, 0.5 + r() * 0.5, r() < 0.5 ? 'z' : 'x', [0.7, 0.85, 0.65]); stat.weeds++;
    if (r() < 0.8) { card('weeds', inv(5.9 + r() * 0.5), 0, z, 3.2, 0.5 + r() * 0.5, 'z', [0.7, 0.85, 0.62]); stat.weeds++; } }
  // 道の右の縁（家の側）：低い草の株
  for (let z = ZT - 0.5; z > ZB; z -= 1.7) if (r() < 0.55) { if (nearBridge(z, 5)) continue; tuft(5.8 + r() * 0.5, 0, z + r() * 0.8, 0.5 + r() * 0.45, 4, 0.2); }

  // ── 向こう岸と河原の木（ねぐらの木。群れが降りる所）。fol の木の板（揺れは kind 4）──
  for (let z = ZT - 6; z > ZB; z -= 15 + r() * 10) { tree(inv(-(112 + r() * 22)), z, 3.0 + r() * 1.6, [0.35 + r() * 0.15, 0.42, 0.34]); stat.trees++; }
  // 向こう岸の街灯（19 m ごと、10 本。川面の逆さ映りの元＝mat.js の uS3F と同じ位置：x −111・z ZT−6 から 19 m おき。高さ 3.4）。細い柱と暖かい灯だけ（三角形 約 360）
  for (let k = 0, z = ZT - 6; z > ZB + 2; z -= 19, k++) { const x = -111, ph = 3.0 + (k % 5) * 0.4;
    box(x - 0.05, YW + 0.45, z - 0.05, x + 0.05, 3.3, z + 0.05, [0.16, 0.17, 0.18]); box(x - 0.2, 3.3, z - 0.2, x + 0.2, 3.52, z + 0.2, [0.5, 0.48, 0.42], 1.9, [0, 60 + ph, 0, 0]); box(x - 0.26, 3.52, z - 0.26, x + 0.26, 3.58, z + 0.26, [0.14, 0.15, 0.16]); stat.lamps++; }
  { const roost = [[-27, -112], [-30, -108], [-24, -121]];   // 河原の端の大きな木（ねぐら）
    for (const [x, zz] of roost) { tree(inv(x), zz, 4.2 + r() * 0.8, [0.5, 0.55, 0.42]); stat.trees++; } stat.at.roost = [-27, -112]; }

  // ── 鉄橋：道の上（桁）→ 川の上（トラス）と、右の高架。z −70（レールの二本は z −68.75・−71.25）──
  const BZ = -70, ZR = [-68.75, -71.25], YB0 = 5.6, YD = 6.6;   // 桁の下端・レールの座面
  const IRON = [0.17, 0.25, 0.27], IRON2 = [0.23, 0.31, 0.32], CONC = [0.38, 0.38, 0.40], CONC2 = [0.30, 0.30, 0.33];
  const prism = (a, b, hw, hh, col, em = 0) => {   // 斜めの部材（a→b、断面 hw×hh）。外向きの 4 面
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, n = d.map((v) => v / L);
    let u = [n[1] * 0 - n[2] * 1, n[2] * 0 - n[0] * 0, n[0] * 1 - n[1] * 0]; const lu = Math.hypot(...u) || 1; u = u.map((v) => v / lu);   // n × (0,1,0) ではなく z 軸に直交する横
    const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, t]) => [u[0] * hw * s + v[0] * hh * t, u[1] * hw * s + v[1] * hh * t, u[2] * hw * s + v[2] * hh * t]);
    const cen = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    for (let i = 0; i < 4; i++) { const c0 = C[i], c1 = C[(i + 1) % 4], A0 = [a[0] + c0[0], a[1] + c0[1], a[2] + c0[2]], A1 = [a[0] + c1[0], a[1] + c1[1], a[2] + c1[2]], B0 = [b[0] + c0[0], b[1] + c0[1], b[2] + c0[2]], B1 = [b[0] + c1[0], b[1] + c1[1], b[2] + c1[2]];
      const nn = [(B0[1] - A0[1]) * (A1[2] - A0[2]) - (B0[2] - A0[2]) * (A1[1] - A0[1]), (B0[2] - A0[2]) * (A1[0] - A0[0]) - (B0[0] - A0[0]) * (A1[2] - A0[2]), (B0[0] - A0[0]) * (A1[1] - A0[1]) - (B0[1] - A0[1]) * (A1[0] - A0[0])];
      const mid = [(A0[0] + A1[0] + B0[0] + B1[0]) / 4 - cen[0], (A0[1] + A1[1] + B0[1] + B1[1]) / 4 - cen[1], (A0[2] + A1[2] + B0[2] + B1[2]) / 4 - cen[2]];
      const out = nn[0] * mid[0] + nn[1] * mid[1] + nn[2] * mid[2] >= 0;
      if (out) B.p.quad(A0, B0, B1, A1, WH, col, em); else B.p.quad(B0, A0, A1, B1, WH, col, em); }
  };
  const pr = (a, b, hw, hh, col, em) => prism(P(a[0], a[1], a[2]), P(b[0], b[1], b[2]), hw, hh, col, em);
  // 桁（道の上〜川岸〜高架。solid な箱の桁＝下から見た時の天井）：x −17 〜 +131、下端 YB0・上端 YD
  box(-17, YB0, BZ - 4.3, 131, YD - 0.12, BZ + 4.3, CONC2);                           // 桁の下の面（暗い鉄）
  box(-17, YD - 0.12, BZ - 4.3, 131, YD, BZ + 4.3, [0.22, 0.20, 0.19]);                // 床（バラスト）
  for (const s of [-1, 1]) box(-17, YB0 - 0.35, BZ + s * 4.3 - 0.12, 131, YD + 0.5, BZ + s * 4.3 + 0.12, IRON);   // 桁の側面の鋼板（道の上と高架）
  for (const zr of ZR) for (const s of [-0.37, 0.37]) box(-17, YD, zr + s - 0.04, 131, YD + 0.14, zr + s + 0.04, [0.45, 0.46, 0.5], 0.05);   // レール（二本ずつ）
  for (let x = -17; x < 131; x += 0.9) box(x, YD, BZ - 3.4, x + 0.28, YD + 0.1, BZ + 3.4, [0.2, 0.17, 0.14]);        // 枕木
  stat.bridge += 4;
  // 橋脚：道の脇（x −6.9・+6.9）と高架（14m ごと）。z −66.3 と −73.7 の二本。上は桁の下端まで
  const pier = (x, zs) => { for (const z of zs) { box(x - 0.5, 0, z - 0.5, x + 0.5, YB0, z + 0.5, CONC); box(x - 0.62, 0, z - 0.62, x + 0.62, 0.35, z + 0.62, CONC2); box(x - 0.7, YB0 - 0.28, z - 0.7, x + 0.7, YB0, z + 0.7, CONC2); stat.piers++; } };
  pier(-7.0, [BZ - 3.7, BZ + 3.7]); pier(7.0, [BZ - 3.7, BZ + 3.7]);
  for (let x = 21; x < 130; x += 14) pier(x, [BZ - 3.7, BZ + 3.7]);
  // 橋台（川岸。トラスの両端）と川の中の橋脚
  const abut = (x0, x1, yb) => { box(x0, yb, BZ - 4.8, x1, YB0 + 0.2, BZ + 4.8, CONC); box(x0 - 0.3, yb, BZ - 5.1, x1 + 0.3, yb + 0.5, BZ + 5.1, CONC2); };
  abut(-21.5, -17, YW - 0.4); abut(-107.5, -103, YW - 0.2); stat.at.abut = [-19, BZ];
  // トラス：x −21.5 〜 −107.5 を 8 m の 11 区間。ワーレン＋垂直材。下弦＝桁の高さ、上弦＝+5.3 m。二面（z −74.1 と −65.9）
  { const XA = -21.5, XB = -107.5, NP = 11, dx = (XB - XA) / NP, YT = YD + 5.6, ZS = [BZ - 4.2, BZ + 4.2];
    for (const zs of ZS) {
      box(XB, YB0 - 0.2, zs - 0.16, XA, YB0 + 0.45, zs + 0.16, IRON);                    // 下弦
      box(XB, YT, zs - 0.18, XA, YT + 0.5, zs + 0.18, IRON2);                            // 上弦
      for (let i = 0; i <= NP; i++) { const x = XA + dx * i; box(x - 0.15, YB0, zs - 0.14, x + 0.15, YT, zs + 0.14, IRON);   // 垂直材
        if (i < NP) { const xn = XA + dx * (i + 1), up = i % 2 === 0; pr(up ? [x, YB0 + 0.2, zs] : [x, YT + 0.1, zs], up ? [xn, YT + 0.1, zs] : [xn, YB0 + 0.2, zs], 0.07, 0.13, IRON2); }   // 斜材（互い違い）
        stat.bridge += 3; }
    }
    for (let i = 0; i <= NP; i++) { const x = XA + dx * i; box(x - 0.14, YT - 0.2, ZS[0], x + 0.14, YT + 0.35, ZS[1], IRON2); }   // 上の横つなぎ
    for (let i = 0; i < NP; i++) { const x = XA + dx * i; pr([x, YT, ZS[0]], [x + dx, YT, ZS[1]], 0.06, 0.1, IRON); }                  // 上の筋交い
    // 橋の灯（トラスの垂直材の頂上の白い灯：位相 0〜1.8＝uLit 0.30 で灯る）
    for (let i = 1; i < NP; i++) for (const zs of ZS) { const x = XA + dx * i, ph = (i % 5) * 0.35 + r() * 0.3; box(x - 0.14, YT + 0.5, zs - 0.12, x + 0.14, YT + 0.78, zs + 0.12, [0.5, 0.5, 0.5], 1.9, [0, 60 + ph, 0, 0]); stat.bridge++; }
    // 川の中の橋脚（トラスの中ほど。細い二本脚）
    for (const x of [XA + dx * 4, XA + dx * 8]) for (const zs of ZS) { box(x - 0.55, YW - 0.5, zs - 0.55, x + 0.55, YB0 - 0.2, zs + 0.55, CONC); box(x - 0.8, YW - 0.5, zs - 0.8, x + 0.8, YW + 0.35, zs + 0.8, CONC2); stat.piers++; }
    stat.at.truss = [(XA + XB) / 2, BZ]; }
  // 橋の下の吊りランプ（道の上。kind 6＝風で振れる。位相 0.2〜1.6＝uLit 0.30 で灯る）と、桁の下の鎖の旗
  { const hangLamp = (x, z, ph0) => { const ph = ph0, y0 = YB0 - 0.02, rr = 0.55, S = (yy) => [1, 60 + ph, 0, y0 - yy], top = y0 - 0.5, h = 0.34;
      for (const [dx2, dz2] of [[0.012, 0], [0, 0.012]]) { const a = P(x - dx2, y0, z - dz2), b = P(x + dx2, y0, z + dz2), c = P(x + dx2, top, z + dz2), d = P(x - dx2, top, z - dz2);
        B.p.quad(d, c, b, a, WH, [0.12, 0.12, 0.12], 0, undefined, [S(top), S(top), S(y0), S(y0)]); B.p.quad(a, b, c, d, WH, [0.12, 0.12, 0.12], 0, undefined, [S(y0), S(y0), S(top), S(top)]); }
      const rw = 0.17, ys = [top, top - h * 0.5, top - h], rs = [rw * 0.6, rw, rw * 0.6];   // 笠付きの球形の灯（6 角）
      for (let j = 0; j < 2; j++) for (let k = 0; k < 6; k++) { const a0 = k / 6 * 6.2832, a1 = (k + 1) / 6 * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        B.p.quad(P(x + c1 * rs[j], ys[j], z + s1 * rs[j]), P(x + c0 * rs[j], ys[j], z + s0 * rs[j]), P(x + c0 * rs[j + 1], ys[j + 1], z + s0 * rs[j + 1]), P(x + c1 * rs[j + 1], ys[j + 1], z + s1 * rs[j + 1]), WH, [0.55, 0.55, 0.5], 1.7, undefined, [S(ys[j]), S(ys[j]), S(ys[j + 1]), S(ys[j + 1])]); }
      stat.hang++; };
    for (let i = 0; i < 7; i++) { const x = -4.8 + i * 1.6; hangLamp(x, BZ - 0.9 - (i % 2) * 0.5, 0.2 + (i * 0.23) % 1.5); hangLamp(x + 0.5, BZ + 1.2 + (i % 2) * 0.5, 0.3 + (i * 0.31) % 1.5); } }
  // 万国旗の綱（道を横切る。柱 → 柱。短冊の旗 kind 3＝風が小さくても揺れる）と、幟（護岸の柱に付けた縦長の布 kind 1）
  const cloth = (a, ux, uz, w, h, nx, ny, kind, col, stiff = 1, em = 0) => {
    const ph = r() * 6.28, V = (i, j) => { const u = i / nx, v = j / ny, rr = h * v; return { p: P(a[0] + ux * w * u, a[1] - h * v, a[2] + uz * w * u), s: [Math.pow(Math.min(1, rr / Math.max(0.3, h * stiff)), 0.8), kind * 10 + ph, u, rr] }; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), V(i, j)];
      B.p.quad(q[0].p, q[1].p, q[2].p, q[3].p, WH, col, em, undefined, q.map((o) => o.s)); B.p.quad(q[1].p, q[0].p, q[3].p, q[2].p, WH, G(col, 0.9), em, undefined, [q[1].s, q[0].s, q[3].s, q[2].s]); } };
  const FLAGC = [[0.92, 0.30, 0.22], [0.96, 0.94, 0.86], [0.2, 0.4, 0.86], [0.96, 0.78, 0.2], [0.3, 0.7, 0.45]];
  for (const zc of [-18, -42, -97, -130]) { const y = 5.1;
    box(-6.5, y - 0.02, zc - 0.012, 6.0, y + 0.02, zc + 0.012, [0.14, 0.12, 0.12]);   // 綱
    box(5.95, 0, zc - 0.06, 6.05, y + 0.15, zc + 0.06, [0.24, 0.24, 0.26]);           // 右の柱
    for (let i = 0; i < 17; i++) { const x = -6.0 + i * 0.72 + (r() - 0.5) * 0.1; cloth([x - 0.14, y - 0.02, zc], 1, 0, 0.28, 0.4, 1, 2, 3, FLAGC[(i + Math.abs(zc)) % 5], 0.8); stat.flags++; } }
  for (let z = ZT - 9; z > ZB; z -= 38) { if (nearBridge(z, 10)) continue;   // 護岸の幟（藍に白の帯）
    box(-6.62, 0, z - 0.04, -6.54, 4.2, z + 0.04, [0.3, 0.3, 0.32]); box(-6.62, 4.1, z - 0.03, -6.54 + 0.05, 4.2, z + 1.0, [0.3, 0.3, 0.32]);
    cloth([-6.58, 4.12, z + 0.1], 0, 1, 0.78, 3.0, 2, 6, 1, [0.13, 0.20, 0.55], 0.9, 0.04); stat.banners++; }
  // 川釣りの人（河原の端。座る姿を箱で。動かない）
  { const x = -17.6, z = -45, y = -0.8; box(x - 0.2, y, z - 0.18, x + 0.2, y + 0.5, z + 0.18, [0.16, 0.18, 0.32]); box(x - 0.11, y + 0.5, z - 0.1, x + 0.11, y + 0.74, z + 0.1, [0.82, 0.66, 0.54]); box(x - 0.18, y + 0.72, z - 0.15, x + 0.18, y + 0.8, z + 0.15, [0.7, 0.62, 0.4]);
    B.p.quad(P(x - 0.2, y + 0.55, z - 0.1), P(x - 0.2, y + 0.58, z - 0.1), P(x - 3.2, y + 1.55, z - 0.1), P(x - 3.2, y + 1.52, z - 0.1), WH, [0.12, 0.12, 0.12]); B.p.quad(P(x - 3.2, y + 1.52, z - 0.1), P(x - 3.2, y + 1.55, z - 0.1), P(x - 0.2, y + 0.58, z - 0.1), P(x - 0.2, y + 0.55, z - 0.1), WH, [0.12, 0.12, 0.12]); stat.at.angler = [x, z]; }

  stat.at.lamp = LAMPPH.length ? LAMPPH[0][0] : -4; stat.at.bridge = [0, BZ]; stat.at.flag = [0, -42];
  stat.tris = B.p.i.length / 3 - stat.tris0; delete stat.tris0;
  S3.period = PERIOD; S3.bridgeZ = BZ; S3.railZ = ZR[0];

  // ───────── 別の物（描画 +3）：電車・ムクドリの群れと一番星・稲光 ─────────
  const attach = (root, pmat) => {
    // 電車：4 両（各 19.5m）。銀の車体に藍の帯、窓は発光。レールの座面（y 6.6）の上を走る。毎コマ位置を決める（stage3Tick）
    const T = new Batch(), CL = 19.5, GAP = 0.5, tz = 0, YR = YD + 0.18;   // 形は z=0 の線路の上に作る（線路の z は毎コマ position で決める）
    for (let c = 0; c < 4; c++) { const x0 = c * (CL + GAP), x1 = x0 + CL, zf = tz + 1.4, zb = tz - 1.4;
      const bx = (xa, ya, za, xb, yb, zb2, col, em = 0) => T.box(xa, ya, za, xb, yb, zb2, { all: WH }, col, em);
      bx(x0, YR + 0.5, zb, x1, YR + 3.3, zf, [0.62, 0.64, 0.68]);                      // 車体
      bx(x0 + 0.02, YR + 1.0, zb - 0.01, x1 - 0.02, YR + 1.34, zf + 0.01, [0.1, 0.18, 0.55]);   // 藍の帯
      bx(x0 + 0.3, YR + 0.2, zb + 0.3, x1 - 0.3, YR + 0.5, zf - 0.3, [0.15, 0.15, 0.17]);        // 床下
      bx(x0 + 1.6, YR + 3.3, zb + 0.4, x1 - 1.6, YR + 3.55, zf - 0.4, [0.5, 0.5, 0.52]);         // 屋根の機器
      for (let k = 0; k < 7; k++) { const wx = x0 + 1.3 + k * 2.55; for (const [zz, sg] of [[zf + 0.012, 1], [zb - 0.012, -1]]) {
        T.quad(sg > 0 ? [wx, YR + 1.9, zz] : [wx + 1.7, YR + 1.9, zz], sg > 0 ? [wx + 1.7, YR + 1.9, zz] : [wx, YR + 1.9, zz], sg > 0 ? [wx + 1.7, YR + 2.9, zz] : [wx, YR + 2.9, zz], sg > 0 ? [wx, YR + 2.9, zz] : [wx + 1.7, YR + 2.9, zz], GL, [1.0, 0.92, 0.7], 1.6); } }   // 窓（暖かい白）
      for (const zz of [zf, zb]) for (const xs of [x0 + 2.2, x1 - 2.2]) bx(xs - 0.8, YR, zz - (zz > tz ? 0.5 : 0), xs + 0.8, YR + 0.5, zz + (zz > tz ? 0 : 0.5), [0.1, 0.1, 0.12]); }   // 台車
    T.box(-0.1, YR + 1.2, tz - 1.0, 0.0, YR + 2.6, tz + 1.0, { all: WH }, [1.0, 0.95, 0.8], 1.8);   // 先頭の灯
    const tm = T.mesh(pmat); tm.visible = false; tm.userData.cast = false; tm.renderOrder = 1; root.add(tm); S3.trainMesh = tm;
    // ムクドリの群れ（点）：暗い小さな点。位置は CPU で毎コマ決める。一番星・稲光は同じ物に足さず、別の小さな板
    const NB = 900, pos = new Float32Array(NB * 3), seed = new Float32Array(NB * 4);
    for (let i = 0; i < NB; i++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1), rad = Math.cbrt(r()); seed[i * 4] = Math.sin(b) * Math.cos(a) * rad; seed[i * 4 + 1] = Math.cos(b) * rad; seed[i * 4 + 2] = Math.sin(b) * Math.sin(a) * rad; seed[i * 4 + 3] = r(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setDrawRange(0, 0);
    const uRes = { value: new THREE.Vector2(390, 844) };
    const OVER = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };
    const mat = new THREE.ShaderMaterial(Object.assign({ uniforms: { uRes, uTime: { value: 0 }, uCol: { value: new THREE.Color(0.035, 0.03, 0.06) } },
      vertexShader: 'uniform vec2 uRes; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(0.30 * uRes.y / -mv.z, 1.6, 4.6); vA = 1.0; }',
      fragmentShader: 'uniform vec3 uCol; uniform float uTime; varying float vA; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float a = smoothstep(1.0, 0.35, length(q * vec2(1.0, 1.9))); gl_FragColor = vec4(uCol, a * 0.9); }' }, OVER));
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 14; root.add(pts);
    // 一番星と遠い空の稲光：加算の点（星）と、地平の低い所の大きな淡い面（稲光）
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
    const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };
    const smat = new THREE.ShaderMaterial(Object.assign({ uniforms: { uK: { value: 0 }, uRes }, vertexShader: 'uniform vec2 uRes; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 0.030 * uRes.y; }',
      fragmentShader: 'uniform float uK; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float d = length(q); float core = exp(-d * d * 60.0), halo = exp(-d * 5.0) * 0.12, cross = (exp(-abs(q.x) * 28.0) * exp(-abs(q.y) * 3.0) + exp(-abs(q.y) * 28.0) * exp(-abs(q.x) * 3.0)) * 0.22; gl_FragColor = vec4(vec3(0.95, 0.97, 1.35) * (core * 1.4 + halo + cross) * uK, 0.0); }' }, ADD));
    const star = new THREE.Points(g2, smat); star.frustumCulled = false; star.renderOrder = 14; root.add(star);
    const fg = new THREE.PlaneGeometry(520, 150), fm = new THREE.ShaderMaterial(Object.assign({ uniforms: { uK: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uK; varying vec2 vU; void main(){ vec2 q = vU * 2.0 - 1.0; float a = exp(-dot(q * vec2(1.0, 1.6), q * vec2(1.0, 1.6)) * 3.2); gl_FragColor = vec4(vec3(0.42, 0.50, 0.95) * a * uK, 0.0); }' }, ADD));
    const fl = new THREE.Mesh(fg, fm); fl.frustumCulled = false; fl.renderOrder = -3; fl.visible = false; root.add(fl);
    Object.assign(S3, { pts, pos, seed, NB, star, smat, flash: 0, fl, fm, uRes, g });
  };
  return { stat, attach };
}

// ───────────────────────── 毎コマ ─────────────────────────
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let tAll = 0;
// 区間の繰り返し（周期 P）の中で、z0 の物のうち、主人公（hz）より min 以上前（−z）にある一番近い物の z
const ahead = (z0, hz, min, P) => z0 - Math.max(0, Math.ceil((z0 - (hz - min)) / P)) * P;
export function stage3Tick(rdt) {
  if (!STAGE3) return;
  const L = window.__slice; if (!L) return; tAll += rdt;
  const E = L.EVE, ride = L.ride, hz = ride ? ride.position.z : 0, si = S3.set, P = S3.period;
  S3.dusk = E ? E.v : S3.dusk;
  // 灯り：位相の順に一つずつ（uLit）。群れの大きさ
  const lit = LIT_OF[si]; S3.lit = lit; U.uLit.value += (lit - U.uLit.value) * (1 - Math.exp(-rdt * 0.8));
  S3.flock += (FLOCK_OF[si] - S3.flock) * (1 - Math.exp(-rdt * 0.25));
  // 電車：30〜45 秒ごと。前方のいちばん近い橋を、横から横へ（24 m/s）。走り出す時に bus で知らせる（音）
  const T = S3.train;
  if (!T.on) { T.next -= rdt;
    if (T.next <= 0) { T.on = true; T.dir = Math.random() < 0.5 ? 1 : -1; T.t = 0; T.z = ahead(S3.bridgeZ, hz, 24, P); T.x = T.dir > 0 ? -150 : 150; S3.nTrain++;
      if (R.bus) R.bus.emit('s3:train', { z: T.z, dir: T.dir, speed: T.speed, dist: Math.abs(hz - T.z) }); } }
  else { T.t += rdt; T.x += T.dir * T.speed * rdt; if (T.dir > 0 ? T.x > 150 + T.len + 10 : T.x < -150 - T.len - 10) { T.on = false; T.next = 30 + Math.random() * 15; } }
  if (S3.trainMesh) { const m = S3.trainMesh; m.visible = T.on; if (T.on) { m.rotation.y = T.dir > 0 ? Math.PI : 0; m.position.set(T.x, 0, T.z - S3.bridgeZ + S3.railZ); } }
  // ムクドリの群れ：道の先の空（大きさはセットで、形は常に変わる）。ボスを倒したら河原の端のねぐらの木へ降りる
  const pts = S3.pts; if (pts) {
    const NB = S3.NB, n = Math.round(NB * Math.min(1, S3.flock)), pos = S3.pos, sd = S3.seed, t = tAll; pts.geometry.setDrawRange(0, n);
    S3.landT = S3.land > 0 ? (S3.landT || 0) + rdt : 0; const lk = smooth(0, 7, S3.landT);
    const cx0 = -14 + 16 * Math.sin(t * 0.11), cy0 = 27 + 5 * Math.sin(t * 0.17 + 1), cz0 = hz - 110 + 30 * Math.sin(t * 0.07);
    const ax = 11 + 7 * Math.sin(t * 0.37) + 12 * S3.flock, ay = 3.5 + 2.2 * Math.sin(t * 0.53 + 1.0), az = 9 + 5 * Math.sin(t * 0.29 + 2.0), rot = 0.22 * t + 1.2 * Math.sin(t * 0.13), cr = Math.cos(rot), sr = Math.sin(rot);
    const rz = ahead(-112, hz, 20, P);
    for (let i = 0; i < n; i++) { const a = sd[i * 4], b = sd[i * 4 + 1], c = sd[i * 4 + 2], q = sd[i * 4 + 3];
      let x = a * ax * (1 + 0.18 * Math.sin(t * 1.7 + b * 5 + q * 3)); const y = b * ay + 1.3 * Math.sin(t * 0.9 + a * 4.0 + q * 6.28), z = c * az;   // 群れの形（扁平な楕円体。うねる）
      const X = cx0 + x * cr - z * sr + 0.5 * Math.sin(t * 7 + q * 40), Z = cz0 + x * sr + z * cr, Y = cy0 + y + 0.25 * Math.sin(t * 13 + q * 60);
      const k = smooth(q * 0.5, q * 0.5 + 0.5, lk), lx = -27 + a * 5, ly = 9 + b * 3.5 + 2, lz = rz + c * 6;   // ねぐらの木の枝のあたり
      pos[i * 3] = X + (lx - X) * k; pos[i * 3 + 1] = Y + (ly - Y) * k; pos[i * 3 + 2] = Z + (lz - Z) * k; }
    pts.geometry.attributes.position.needsUpdate = true;
    const gl = L.renderer; if (gl && S3.uRes) { const sz = gl.getSize(new THREE.Vector2()), pr = gl.getPixelRatio(); S3.uRes.value.set(sz.x * pr, sz.y * pr); }
  }
  // 一番星（段 10 〜 ボス）：道の先の空の高い所に一つ。稲光（ボス：音の無い遠い光、10〜25 秒に一度）
  if (S3.smat) { S3.smat.uniforms.uK.value = smooth(8.7, 10, si + (si < 10 && E ? Math.min(1, E.t / (E.dur || 1)) : 0)); S3.star.position.set(-30, 90, hz - 380); }
  if (S3.fl) { S3.flashT -= rdt; if (si >= 10 && S3.flashT <= 0) { S3.flashT = 10 + Math.random() * 15; S3.flash = 1; } S3.flash = Math.max(0, S3.flash - rdt * 1.6);
    const f = S3.flash * (0.5 + 0.5 * Math.sin(S3.flash * 38)); S3.fm.uniforms.uK.value = f * 0.18; S3.fl.visible = f > 0.002; S3.fl.position.set(40, 22, hz - 420); }
}
