// stage2.js：ステージ2「西日の通り」（アーケードの商店街 → 神社の参道、夕 → かたわれ時。docs/87 §5.2、docs/78 §33）。?stage=2 の時だけ働く。
//   (1) 舞台の小物（buildStage2、world.js が呼ぶ）：アーケードの骨組み（柱・弧の梁・脇の天窓。真ん中は空へ開ける＝遊びのカメラの空と西日を殺さない）・提灯の列（風で振れ、夕から宵へ一つずつ灯る）・
//       吊り飾りの短冊・店先の暖簾・風鈴屋の棚・参道の鳥居（3 本）・石灯籠・夜店の骨組みと幟・賽銭箱と鈴・参道の木。全部「風で揺れる物」（mat.js の GLSL_SWAY、kind 6 提灯・7 暖簾）
//       で、揺れは風の強さ（R.windLevel、wind_state.js）一つで動く。形は箱と板（新しいテクスチャ 0）、街の部品と同じバッチ（B.p）＝描画回数は増えない。
//   (2) 時の進み（下の stage2Tick。ambient.js が毎コマ呼ぶ）：夕 → かたわれ時を、main.js の EVE（宵の進み、U.uEve）へ、セットを倒すごとの目標で当てる（main.js を編集しない）。提灯の灯る数（U.uLit）も同じ進みで増える。
//   座標：world.js は最後に道幅を広げる（wideX）。ここでは「広げた後の座標」で形を決め、x を逆に写して入れる（stage1.js と同じ）。道は |x|≤5.6、家の正面は |x|≥5.65。
import { U, STAGE2 } from './mat.js';

const R = window.RIDE = window.RIDE || {};

// ───────────────────────── 時の進み（夕 → かたわれ時）─────────────────────────
// セット番号（0〜9、ボス＝10）ごとの宵の進み 0〜1（main.js の EVE の目標）。戦いの時間（約 25 秒）かけてなじむ。提灯の灯る割合は進みから。
const EVE_OF = [0.0, 0.0, 0.04, 0.10, 0.18, 0.28, 0.40, 0.54, 0.68, 0.82, 1.0];
const S2 = R.s2 = { dusk: 0, lit: 0.12, set: 0, nLit: 0 };
if (STAGE2 && R.bus) {
  R.bus.on('duel:start', (d) => {
    const L = window.__slice, E = L && L.EVE; if (!E) return;
    const si = Math.max(0, Math.min(EVE_OF.length - 1, (d && d.set) | 0)); S2.set = si;
    const to = R.end && R.end.on && R.end.eve ? R.end.eve(si) : EVE_OF[si], restart = si === 0;   // エンド（js/end.js）：時刻の状態（西日・かたわれ時）ごとの進み
    if (restart) { E.v = 0; E.from = 0; E.to = 0; E.on = false; E.t = 0; return; }   // 負けて最初からなら、夕へ戻る
    E.on = true; E.from = d && d.restart ? to : E.v; E.to = to; E.t = 0; E.dur = si === 10 ? 34 : 24;
  });
}
// ambient.js が毎コマ呼ぶ。提灯の灯る割合（U.uLit）：0.12（夕のうちは数個）→ 1（ボス：全部灯る）。進みの値は音（audio.js）が読む
export function stage2Tick(rdt) {
  if (!STAGE2) return;
  const L = window.__slice, e = L && L.EVE ? L.EVE.v : 0;
  S2.dusk = e; S2.lit = Math.min(1, 0.12 + 0.95 * Math.pow(e, 0.85));
  U.uLit.value += (S2.lit - U.uLit.value) * (1 - Math.exp(-rdt * 1.5));
}

// ───────────────────────── 舞台の小物 ─────────────────────────
export function buildStage2({ B, lots, yards, poles, WH, GL, mulberry, WIDE, card, tree }) {
  let r = mulberry(5150202); const stat = { near: 0, chochin: 0, noren: 0, furin: 0, streamer: 0, torii: 0, toro: 0, stall: 0, nobori: 0, trees: 0, bays: 0, tris0: B.p.i.length / 3, at: { torii: [], toro: [], stall: [], furin: [], chochin: [], furin2: [], noren2: [] } };
  const inv = (x) => (Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);
  const out = (x) => (Math.abs(x) <= WIDE.band ? x * (WIDE.band + WIDE.add) / WIDE.band : x + Math.sign(x) * WIDE.add);
  const P = (x, y, z) => [inv(x), y, z];
  const box = (x0, y0, z0, x1, y1, z1, col, em = 0) => B.p.box(inv(Math.min(x0, x1)), y0, z0, inv(Math.max(x0, x1)), y1, z1, { all: WH }, col, em);
  const poleZ = poles.map((p) => p.z);
  const nearPole = (z, d = 1.0) => poleZ.some((pz) => Math.abs(pz - z) < d);
  const quad2 = (a, b, c, d, col, em = 0, sw) => { B.p.quad(a, b, c, d, WH, col, em, undefined, sw); B.p.quad(b, a, d, c, WH, col.map((v) => v * 0.9), em, undefined, sw && [sw[1], sw[0], sw[3], sw[2]]); };

  // 揺れる布（吊り元の上の辺から下へ垂れる。stage1.js の cloth と同じ作り。kind 1 幟・2 吊り飾り・3 風鈴の短冊・7 暖簾）
  const cloth = (a, ux, uz, w, h, nx, ny, kind, col, stiffTop = 1, em = 0, r0 = 0) => {   // r0＞0：もっと上の吊り元から吊られている（揺れの距離に足す。重みは 1＝上辺も一緒に振れる）
    const ph = r() * 6.28, V = (i, j) => { const u = i / nx, v = j / ny, rr = h * v;
      return { p: P(a[0] + ux * w * u, a[1] - h * v, a[2] + uz * w * u), s: [r0 > 0 ? 1 : Math.pow(Math.min(1, rr / Math.max(0.3, h * stiffTop)), 0.8), kind * 10 + ph, u, rr + r0] }; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = [V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), V(i, j)];
      B.p.quad(q[0].p, q[1].p, q[2].p, q[3].p, WH, col, em, undefined, q.map((o) => o.s));
      B.p.quad(q[1].p, q[0].p, q[3].p, q[2].p, WH, col.map((c) => c * 0.9), em, undefined, [q[1].s, q[0].s, q[3].s, q[2].s]);
    }
  };
  // 提灯：吊り元（綱の上の点 y0）から細い紐、その先に楕円の胴（6 角・3 段）と上下の黒い蓋。kind 6（硬い振り子）。灯りは位相で決まる順に灯る（mat.js の uLit）
  const lamp = (x, y0, z, rad, len, col, em, drop = 0.28) => {
    const ph = r() * 6.2, S = (y) => [1, 60 + ph, 0, y0 - y], top = y0 - drop, N = 6, prof = [[0, 0.55], [0.3, 0.95], [0.7, 0.95], [1, 0.55]];
    // 紐（細い十字の板）
    for (const [dx, dz] of [[0.008, 0], [0, 0.008]]) { const a = P(x - dx, y0, z - dz), b = P(x + dx, y0, z + dz), c = P(x + dx, top, z + dz), d = P(x - dx, top, z - dz);
      B.p.quad(d, c, b, a, WH, [0.2, 0.18, 0.18], 0, undefined, [S(top), S(top), S(y0), S(y0)]); B.p.quad(a, b, c, d, WH, [0.2, 0.18, 0.18], 0, undefined, [S(y0), S(y0), S(top), S(top)]); }
    for (let j = 0; j < 3; j++) for (let k = 0; k < N; k++) {
      const a0 = k / N * 6.2832, a1 = (k + 1) / N * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), y1 = top - len * prof[j][0], y2 = top - len * prof[j + 1][0], r1 = rad * prof[j][1], r2 = rad * prof[j + 1][1];
      B.p.quad(P(x + c1 * r1, y1, z + s1 * r1), P(x + c0 * r1, y1, z + s0 * r1), P(x + c0 * r2, y2, z + s0 * r2), P(x + c1 * r2, y2, z + s1 * r2), WH, col, em, undefined, [S(y1), S(y1), S(y2), S(y2)]);   // 上から下へ（外向き）
    }
    for (const [yy, up] of [[top, 1], [top - len, -1]]) { const rr = rad * 0.55, h = 0.025;   // 黒い蓋（上下）
      const a = [P(x - rr, yy, z - rr), P(x + rr, yy, z - rr), P(x + rr, yy, z + rr), P(x - rr, yy, z + rr)], b = a.map((p) => [p[0], yy + h * up, p[2]]), sw = (y) => S(y);
      B.p.quad(b[0], b[1], b[2], b[3], WH, [0.08, 0.07, 0.07], 0, undefined, [sw(yy + h * up), sw(yy + h * up), sw(yy + h * up), sw(yy + h * up)]);
      B.p.quad(b[0], b[1], a[1], a[0], WH, [0.08, 0.07, 0.07], 0, undefined, [sw(yy + h * up), sw(yy + h * up), sw(yy), sw(yy)]);
      B.p.quad(b[2], b[3], a[3], a[2], WH, [0.08, 0.07, 0.07], 0, undefined, [sw(yy + h * up), sw(yy + h * up), sw(yy), sw(yy)]);
      B.p.quad(b[1], b[2], a[2], a[1], WH, [0.08, 0.07, 0.07], 0, undefined, [sw(yy + h * up), sw(yy + h * up), sw(yy), sw(yy)]);
      B.p.quad(b[3], b[0], a[0], a[3], WH, [0.08, 0.07, 0.07], 0, undefined, [sw(yy + h * up), sw(yy + h * up), sw(yy), sw(yy)]); }
    stat.chochin++;
  };
  const LAMPC = [[0.98, 0.22, 0.10], [0.98, 0.30, 0.12], [1.0, 0.62, 0.22], [0.95, 0.18, 0.12], [1.0, 0.80, 0.50]];
  // ガラスの風鈴（stage1.js と同じ形。八角の鐘と短冊）
  // sway＝true：遊びのカメラの手前（目線の高さ）に吊る版。紐・鐘・短冊を全部、吊り元（yt）からの距離で揺らす（kind 7＝風下＋横へ大きく振れる。docs/78 §40）。鐘は硬いまま振り子
  const furinAt = (xf, yt, z, S = 1, kind3 = 3, sway = false) => {
    const ph = r() * 6.2, SW = (y) => sway ? [1, 70 + ph, 0, yt - y] : undefined;
    if (sway) { for (const [dx, dz] of [[0.006 * S, 0], [0, 0.006 * S]]) { const yl = yt - 0.16 * S, a = P(xf - dx, yt, z - dz), b = P(xf + dx, yt, z + dz), c = P(xf + dx, yl, z + dz), d = P(xf - dx, yl, z - dz);
        B.p.quad(d, c, b, a, WH, [0.3, 0.3, 0.32], 0, undefined, [SW(yl), SW(yl), SW(yt), SW(yt)]); B.p.quad(a, b, c, d, WH, [0.3, 0.3, 0.32], 0, undefined, [SW(yt), SW(yt), SW(yl), SW(yl)]); } }
    else box(xf - 0.004, yt - 0.16 * S, z - 0.004, xf + 0.004, yt, z + 0.004, [0.3, 0.3, 0.32]);
    const yb = yt - 0.16 * S, rb = 0.045 * S, hb = 0.05 * S, gc = [0.62, 0.84, 0.95];
    for (let k = 0; k < 8; k++) { const a0 = k / 8 * 6.2832, a1 = (k + 1) / 8 * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), w0 = SW(yb - hb), w1 = SW(yb), w2 = SW(yb + 0.012);
      B.p.quad(P(xf + c0 * rb, yb - hb, z + s0 * rb), P(xf + c1 * rb, yb - hb, z + s1 * rb), P(xf + c1 * rb * 0.75, yb, z + s1 * rb * 0.75), P(xf + c0 * rb * 0.75, yb, z + s0 * rb * 0.75), WH, gc, 0, undefined, sway && [w0, w0, w1, w1]);
      B.p.quad(P(xf + c0 * rb * 0.75, yb, z + s0 * rb * 0.75), P(xf + c1 * rb * 0.75, yb, z + s1 * rb * 0.75), P(xf, yb + 0.012, z), P(xf, yb + 0.012, z), WH, gc.map((c) => c * 1.05), 0, undefined, sway && [w1, w1, w2, w2]); }
    cloth([xf - 0.028 * S, yb - hb - 0.07 * S, z], 1, 0, 0.056 * S, 0.2 * S, 1, 2, sway ? 7 : kind3, [[0.55, 0.78, 0.96], [0.9, 0.5, 0.5], [0.95, 0.9, 0.7], [0.6, 0.8, 0.6]][(r() * 4) | 0], 1, 0, sway ? yt - (yb - hb - 0.07 * S) : 0);
    if (!sway) box(xf - 0.002, yb - hb - 0.07 * S, z - 0.002, xf + 0.002, yb - 0.01, z + 0.002, [0.3, 0.3, 0.32]);
    stat.furin++;
  };

  // ── アーケード（z 24 〜 −58、6m ごとの梁）。柱は道の脇（|x|=5.5）、梁は弧、脇の天窓（|x|>3.1）は暖かい色の板、真ん中は空へ開ける ──
  const IRON = [0.13, 0.22, 0.20], IRON2 = [0.20, 0.30, 0.27], GLASS = [0.96, 0.62, 0.30], XA = 5.5, YB = 5.0, RISE = 1.5, arcY = (x) => YB + RISE * (1 - (x / XA) * (x / XA));
  const bays = []; for (let z = 22; z >= -58; z -= 6) bays.push(z);
  for (const zc of bays) {
    stat.bays++;
    for (const s of [-1, 1]) if (!nearPole(zc, 0.9)) { box(s * XA - 0.07, 0, zc - 0.07, s * XA + 0.07, YB + 0.05, zc + 0.07, IRON); box(s * XA - 0.14, 0, zc - 0.14, s * XA + 0.14, 0.18, zc + 0.14, [0.3, 0.3, 0.3]); }   // 柱と台
    const N = 12;   // 弧の梁（細い帯。上下・前後の面）
    for (let i = 0; i < N; i++) { const x0 = -XA + 2 * XA * i / N, x1 = -XA + 2 * XA * (i + 1) / N, y0 = arcY(x0), y1 = arcY(x1), h = 0.07, z0 = zc - 0.09, z1 = zc + 0.09;
      B.p.quad(P(x0, y0 + h, z0), P(x1, y1 + h, z0), P(x1, y1 + h, z1), P(x0, y0 + h, z1), WH, IRON2); B.p.quad(P(x0, y0 - h, z1), P(x1, y1 - h, z1), P(x1, y1 - h, z0), P(x0, y0 - h, z0), WH, IRON);
      B.p.quad(P(x0, y0 - h, z1), P(x1, y1 - h, z1), P(x1, y1 + h, z1), P(x0, y0 + h, z1), WH, IRON); B.p.quad(P(x1, y1 - h, z0), P(x0, y0 - h, z0), P(x0, y0 + h, z0), P(x1, y1 + h, z0), WH, IRON); }
    box(-XA, YB - 0.9, zc - 0.015, XA, YB - 0.87, zc + 0.015, [0.1, 0.12, 0.12]);   // 吊り飾りと提灯の綱（直線）
    // 脇の天窓（z 方向は次の梁まで。板 3 枚ずつ、両面）
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const xa = s * (3.1 + 0.8 * k), xb = s * (3.1 + 0.8 * (k + 1)), za = zc - 2.9, zb = zc + 2.9;
      const a = P(xa, arcY(xa) + 0.02, za), b = P(xb, arcY(xb) + 0.02, za), c = P(xb, arcY(xb) + 0.02, zb), d = P(xa, arcY(xa) + 0.02, zb);
      quad2(a, b, c, d, GLASS.map((v, i) => v * (k === 1 ? 0.9 : 1)), 0.22); }
    // 提灯の列（綱から 7 つ。一列おきに互い違い）
    const nL = 7; for (let i = 0; i < nL; i++) { const x = -4.5 + 9 * i / (nL - 1) + (r() - 0.5) * 0.3; if (Math.abs(x) < 0.2) continue;
      lamp(x, YB - 0.88, zc + (r() - 0.5) * 0.15, 0.17 + r() * 0.03, 0.34 + r() * 0.08, LAMPC[(r() * LAMPC.length) | 0], 1.6); stat.at.chochin.push([+x.toFixed(1), +zc.toFixed(1)]); }
    // 吊り飾り（短冊の房。奇数の梁だけ、中ほどの高い所）
    if (bays.indexOf(zc) % 2 === 1) for (let i = 0; i < 5; i++) { const x = -2.6 + i * 1.3 + (r() - 0.5) * 0.3, y = arcY(x) - 0.12, h = 1.4 + r() * 0.8;
      cloth([x - 0.09, y, zc], 1, 0, 0.18, h, 1, 4, 2, [[0.96, 0.55, 0.42], [0.55, 0.62, 0.9], [0.97, 0.85, 0.5], [0.92, 0.58, 0.72], [0.52, 0.82, 0.78]][(r() * 5) | 0], 0.8, 0.08); stat.streamer++; }
    // 手前の吊り物（遊びのカメラの正面＝道の真ん中の上：カメラ（高さ 2.65、梁の 5 m 手前）に近く目線に近い 3.0〜4.1 m に、大きめの提灯・風鈴・吊り暖簾を吊る。docs/78 §40：
    //   旧は提灯が高さ 4 m 以上・|x|≥1.5 の小さな物と脇の店先だけで、揺れが画面の端の数画素にしかならなかった。乱数は別の列（既存の見た目をずらさない）。揺れは mat.js の kind 6・7（横へ大きく振れる）
    { const r0 = r; r = mulberry(8800 + bays.indexOf(zc) * 31); const yr = YB - 0.88, k = bays.indexOf(zc);
      for (const sx of [-1, 1]) { lamp(sx * (1.15 + r() * 0.2), yr, zc + (r() - 0.5) * 0.4, 0.27, 0.5, LAMPC[(r() * LAMPC.length) | 0], 1.7, 0.5); stat.near++; stat.at.chochin.push([+(sx * 1.2).toFixed(1), +zc.toFixed(1)]); }
      if (k % 2 === 0) { for (let i = 0; i < 5; i++) furinAt(-2.0 + i * 1.0 + (r() - 0.5) * 0.2, yr, zc + 1.2 + (r() - 0.5) * 0.3, 2.6, 7, true); stat.at.furin2.push([0, +(zc + 1.2).toFixed(1)]); }
      if (k % 4 === 1) { const NCc = [[0.62, 0.14, 0.10], [0.10, 0.14, 0.34], [0.90, 0.84, 0.66]]; for (let i = 0; i < 3; i++) cloth([-1.65 + i * 1.1, yr - 0.1, zc - 1.2], 1, 0, 0.96, 0.85, 1, 3, 7, NCc[i], 1, 0.18, 0.1); stat.at.noren2.push([0, +(zc - 1.2).toFixed(1)]); }
      r = r0; }
  }
  // 屋根の縁（アーケードの両端に、短い切妻の飾り枠：入口の目印）
  for (const zc of [24, -60]) for (const s of [-1, 1]) box(s * XA - 0.2, 0, zc - 0.2, s * XA + 0.2, YB + 0.5, zc + 0.2, [0.55, 0.14, 0.1]);

  // ── 店先：暖簾（店・居酒屋・シャッターの正面。3 枚の垂れ）と風鈴屋の棚（風鈴の列）──
  const NC = [[0.10, 0.14, 0.34], [0.62, 0.14, 0.10], [0.90, 0.84, 0.66], [0.14, 0.30, 0.34], [0.78, 0.55, 0.20]];
  for (const L of lots) {
    if (!(L.kind === 'shop' || L.kind === 'izakaya' || L.kind === 'shutter' || L.kind === 'clinic') || L.zc > 22 || L.zc < -158 || r() < 0.18) continue;
    const s = L.side, xf = out(L.xs) - s * 0.14, z = L.zc + (r() - 0.5) * Math.max(0, L.w - 3.4), yt = 2.55, col = NC[(r() * NC.length) | 0];
    box(xf - 0.02, yt, z - 0.8, xf + 0.02, yt + 0.04, z + 0.8, [0.3, 0.22, 0.14]);   // 竿
    for (let k = 0; k < 3; k++) cloth([xf, yt, z - 0.78 + k * 0.54], 0, 1, 0.48, 0.9, 1, 3, 7, col, 0.7);   // 3 枚の垂れ（隙間）
    stat.noren++;
  }
  // 風鈴屋の棚：アーケードの中の店先（家以外の区画）から離れた 5 か所を選び、軒先の横棒に風鈴を 9 つ
  { const cand = lots.filter((L) => L.zc < 18 && L.zc > -60 && L.kind !== 'apart' && L.kind !== 'glb' && L.w >= 4.5), picked = [];
    for (const L of cand) { if (picked.length >= 6) break; if (picked.every((q) => Math.abs(q.zc - L.zc) > 14 || q.side !== L.side) && r() < 0.6) picked.push(L); }
    for (const L of picked) { const s = L.side, zs = L.zc + (r() - 0.5) * Math.max(0, L.w - 5), xs = out(L.xs) - s * 0.5;
      box(xs - 0.02, 2.62, zs - 1.1, xs + 0.02, 2.65, zs + 1.1, [0.3, 0.22, 0.14]);
      for (let i = 0; i < 9; i++) furinAt(xs, 2.62, zs - 1.0 + i * 0.25, 1.15);
      stat.at.furin.push([+xs.toFixed(1), +zs.toFixed(1)]); } }

  // ── 参道（z −80 〜 −158）：鳥居 3 本・石灯籠・夜店の骨組み・幟・賽銭箱と鈴・木 ──
  const VER = [0.80, 0.20, 0.09], BLK = [0.07, 0.06, 0.07];
  const torii = (zc) => { const xp = 5.95, hp = 6.0;
    for (const s of [-1, 1]) { box(s * xp - 0.22, 0, zc - 0.22, s * xp + 0.22, hp, zc + 0.22, VER); box(s * xp - 0.3, 0, zc - 0.3, s * xp + 0.3, 0.45, zc + 0.3, BLK); }   // 柱と台石（黒）
    box(-xp - 0.3, hp - 1.35, zc - 0.1, xp + 0.3, hp - 1.1, zc + 0.1, VER);          // 貫
    box(-xp - 1.5, hp, zc - 0.28, xp + 1.5, hp + 0.22, zc + 0.28, VER);             // 笠木の下（島木）
    box(-xp - 1.7, hp + 0.22, zc - 0.34, xp + 1.7, hp + 0.42, zc + 0.34, BLK);       // 笠木（黒）
    box(-0.4, hp - 1.1, zc - 0.07, 0.4, hp, zc + 0.07, [0.1, 0.1, 0.12]);              // 額束の板（奉納の板の入れ物）
    stat.torii++; stat.at.torii.push([0, zc]); };
  for (const z of [-92, -117, -142]) torii(z);
  const toro = (x, z) => { const G = [0.52, 0.50, 0.46], GD = [0.40, 0.39, 0.36];
    box(x - 0.28, 0, z - 0.28, x + 0.28, 0.22, z + 0.28, GD); box(x - 0.1, 0.22, z - 0.1, x + 0.1, 1.05, z + 0.1, G); box(x - 0.24, 1.05, z - 0.24, x + 0.24, 1.14, z + 0.24, G);
    box(x - 0.17, 1.14, z - 0.17, x + 0.17, 1.52, z + 0.17, GD, 0); box(x - 0.15, 1.18, z - 0.15, x + 0.15, 1.48, z + 0.15, [1.0, 0.72, 0.38], 1.5);   // 火袋（灯る）
    const a = P(x - 0.34, 1.52, z - 0.34), b = P(x + 0.34, 1.52, z - 0.34), c = P(x + 0.34, 1.52, z + 0.34), d = P(x - 0.34, 1.52, z + 0.34), t = P(x, 1.78, z);   // 笠（四方）
    for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) quad2(p, q, t, t, G); box(x - 0.05, 1.78, z - 0.05, x + 0.05, 1.9, z + 0.05, G);
    stat.toro++; stat.at.toro.push([x, z]); };
  const stallAt = []; { let k = 0; for (let z = -84; z > -156; z -= 7.5) { if (nearPole(z, 1.8)) continue; stallAt.push([k++ % 2 ? 1 : -1, z]); } }   // 夜店の置き場（先に決めて、石灯籠と重ねない）
  for (let z = -84; z > -158; z -= 8.5) for (const s of [-1, 1]) { if (Math.abs(((z + 92) % 25)) < 3) continue; const zt = z - (s > 0 ? 1.5 : 0); if (stallAt.some(([ss, zz]) => ss === s && Math.abs(zz - zt) < 1.8)) continue; toro(s * 5.3, zt); }   // 夜店の中に灯籠が刺さっていた
  // 夜店の骨組み：4 本の柱・上の枠・奥の台・手前の暖簾の縞・中の提灯 2 つ。道の脇（|x| 4.95〜5.9）。戦いの帯（道の幅 9m＝|x|≤4.5 と体の幅）の外に置く（docs/89 S-3：人物が台と柱をすり抜けていた。旧 4.0〜5.5）
  const stall = (s, z) => { const x0 = s * 4.95, x1 = s * 5.9, h = 2.4;
    for (const [px, pz] of [[x0, z - 1.3], [x0, z + 1.3], [x1, z - 1.3], [x1, z + 1.3]]) box(px - 0.04, 0, pz - 0.04, px + 0.04, h, pz + 0.04, [0.72, 0.62, 0.45]);
    box(x0, h, z - 1.34, x1, h + 0.05, z - 1.26, [0.72, 0.62, 0.45]); box(x0, h, z + 1.26, x1, h + 0.05, z + 1.34, [0.72, 0.62, 0.45]); box(x0 - 0.02, h, z - 1.3, x0 + 0.02, h + 0.05, z + 1.3, [0.72, 0.62, 0.45]);
    box(x0 + s * 0.12, 0.8, z - 1.2, x1 - s * 0.1, 0.86, z + 1.2, [0.6, 0.45, 0.28]); box(x0 + s * 0.12, 0, z - 1.2, x0 + s * 0.17, 0.8, z + 1.2, [0.5, 0.38, 0.24]);   // 売り台
    const cs = [[0.88, 0.2, 0.14], [0.94, 0.92, 0.88], [0.12, 0.2, 0.42]];
    for (let k = 0; k < 6; k++) cloth([x0, h, z - 1.3 + k * 0.43], 0, 1, 0.43, 0.6, 1, 2, 7, cs[(k + (r() * 2 | 0)) % 3], 0.6);   // 庇の縞布
    lamp(s * 5.4, h - 0.02, z - 0.5, 0.15, 0.3, LAMPC[(r() * 3) | 0], 1.6, 0.2); lamp(s * 5.4, h - 0.02, z + 0.5, 0.15, 0.3, LAMPC[(r() * 3) | 0], 1.6, 0.2);
    stat.stall++; stat.at.stall.push([s * 5.4, z]); };
  for (const [s, z] of stallAt) stall(s, z);
  // 参道の提灯綱（鳥居の間を渡す綱。道の上、高い所）
  for (const z of [-100, -108, -125, -133, -150]) { const y = 5.5; box(-5.6, y, z - 0.01, 5.6, y + 0.025, z + 0.01, [0.12, 0.1, 0.1]);
    for (let i = 0; i < 6; i++) { const x = -4.2 + i * 1.68 + (r() - 0.5) * 0.25; if (Math.abs(x) < 0.3) continue; lamp(x, y, z, 0.2, 0.4, LAMPC[(r() * 3) | 0], 1.6, 0.3); } }
  // 幟：鳥居の脇に、白と朱の縦長（奉納の幟）。参道の入口と奥
  for (const z of [-89, -139]) for (const s of [-1, 1]) { const xp = s * 4.7;
    box(xp - 0.04, 0, z - 0.04, xp + 0.04, 6.3, z + 0.04, [0.5, 0.45, 0.32]); box(Math.min(xp, xp - s * 0.8), 6.05, z - 0.02, Math.max(xp, xp - s * 0.8), 6.1, z + 0.02, [0.5, 0.45, 0.32]);
    cloth([xp - s * 0.78, 6.07, z], s, 0, 0.7, 3.2, 3, 8, 1, s > 0 ? [0.95, 0.94, 0.9] : [0.82, 0.22, 0.12], 0.9, 0.04); stat.nobori++; }
  // 賽銭箱と鈴（参道の突き当たりの脇。道の脇 |x|≈5.0。鈴は鈴緒の先で風に鳴る）
  { const z = -150, x = -5.0; box(x - 0.55, 0, z - 0.35, x + 0.55, 0.85, z + 0.35, [0.5, 0.36, 0.22]); box(x - 0.5, 0.85, z - 0.3, x + 0.5, 0.9, z + 0.3, [0.3, 0.2, 0.12]);
    for (let k = 0; k < 8; k++) box(x - 0.5 + k * 0.13, 0.9, z - 0.3, x - 0.5 + k * 0.13 + 0.03, 0.95, z + 0.3, [0.15, 0.1, 0.07]);
    box(x - 0.04, 3.6, z - 1.0, x + 0.04, 3.7, z + 1.0, [0.45, 0.32, 0.2]);
    cloth([x - 0.06, 3.58, z], 1, 0, 0.12, 1.5, 1, 4, 3, [0.92, 0.9, 0.86], 0.5);   // 鈴緒（白）
    const by = 2.12, rb = 0.1; for (let k = 0; k < 8; k++) { const a0 = k / 8 * 6.2832, a1 = (k + 1) / 8 * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      B.p.quad(P(x + c0 * rb, by - 0.1, z + s0 * rb), P(x + c1 * rb, by - 0.1, z + s1 * rb), P(x + c1 * rb * 0.7, by, z + s1 * rb * 0.7), P(x + c0 * rb * 0.7, by, z + s0 * rb * 0.7), WH, [0.9, 0.7, 0.2], 0.1); }
    stat.at.suzu = [x, z]; }
  // 参道の木（家並みの後ろ。高く、夕の暖かい緑）。card の木は mat.js の SWAYK（種類 4）で揺れる＝風の強さで葉が動く
  for (let z = -78; z > -160; z -= 6.5 + r() * 3) for (const s of [-1, 1]) { const x = s * (12 + r() * 6), sc = 1.9 + r() * 1.2; tree(inv(x), z + (r() - 0.5) * 3, sc, [0.82 + r() * 0.25, 0.9 + r() * 0.1, 0.62 + r() * 0.2]); stat.trees++; }

  stat.tris = B.p.i.length / 3 - stat.tris0; delete stat.tris0;
  return { stat };
}
