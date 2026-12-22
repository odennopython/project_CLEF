// stage5.js：ステージ5「防波堤と灯台」（海沿いの防波堤、深夜の嵐 → 台風の眼 → 吹き返し → 朝焼け。docs/87 §5.5、docs/78 §37）。?stage=5 の時だけ働く。最終ステージ。
//   (1) 舞台（buildStage5、world.js が呼ぶ）：街の区間の代わりに、両側が海の一本道。波返しの壁（|x|=5.75〜6.55）・外側の消波ブロック（テトラ）・街灯・海辺の鳥居と注連縄・
//       柵に結ばれた襷（これまでのステージの色）・係船柱・漁具。形は箱と板（新しいテクスチャ 0）、街の部品と同じバッチ（B.p）。区間の長さ（period）で繰り返す。
//       別の描画：海（波と泡、嵐では暗く朝は金に光る）・灯台（道の先に常に見える遠景。進むほど近づく）・飛沫（高波が壁で砕ける）・雨（斜めの筋）＝描画 +4。
//   (2) 時の進み（stage5Tick、ambient.js が毎コマ呼ぶ）：嵐 → 眼（セット 6 は一瞬の静けさ、ボスの第二形は眼の中）→ 朝。main.js の EVE（宵の進み）と空の uS5 を外から書く（main.js を編集しない）。
//       灯台の光は二本の帯が回り、霞と雲の中で見える光芒として空に描かれ（sky.js の STAGE5）、通った時に海・雨・世界が少し明るくなる。稲光は嵐の間だけ、まれに（安全設定に従う）。
//   (3) 音（A.ctx に自前の枝を足す。audio.js は編集しない）：波・風・雨・雷 → 眼の静寂（波だけ）→ 朝の鳥と風鈴。全部 A.sfxBus へ＝効果音の音量と消音に従う。
//   (4) 終幕：ステージ5クリアの後（画面に触れたら）、文字なしの短い画（朝の坂を駆け下りるマフラーの黄色、風が戻る）を重ねてタイトルへ。
//   座標：world.js は最後に道幅を広げる（wideX）。ここでは「広げた後の座標」で形を決め、x を逆に写して入れる（stage1.js・stage2.js と同じ）。道は |x|≤5.6。
import * as THREE from 'three';
import { U, STAGE5, GLSL_SKY, GLSL_FOG } from './mat.js';

const R = window.RIDE = window.RIDE || {};

// ───────────────────────── 状態（確かめ用に R.s5 へ）─────────────────────────
// phase：'storm'（嵐）／'lull'（セット 6：眼のかすめ）／'eye'（ボスの第二形：眼の中）／'dawn'（ボスを倒した後）。値は目標へなじむ
const S5 = R.s5 = { phase: 'storm', set: 0, storm: 1, eye: 0, rain: 1, sea: 1, eve: 0.86, flash: 0, wave: 1, calm: 0, dawn: 0, dist: 250, beam: 0, beamK: 0, thunder: 0, nFlash: 0, nCrash: 0, nBird: 0, nFurin: 0, ending: false, quiet: 0 };
const TGT = {
  storm: { storm: 1, eye: 0, rain: 1, eve: 0.86, wave: 1 },
  lull: { storm: 1, eye: 0.72, rain: 0.06, eve: 0.95, wave: 0.5 },
  eye: { storm: 1, eye: 1, rain: 0, eve: 0.97, wave: 0.28 },
  dawn: { storm: 0, eye: 0, rain: 0, eve: 0, wave: 0.2 },
};
// 灯台までの距離（セット 0〜10＝ボス、朝）：進むほど近づく（docs/87 §5.5 段 7「灯台が近づく」）
const DIST = [260, 240, 220, 200, 180, 160, 135, 110, 90, 72, 56, 52];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const flashK = () => { const m = R.cfg && R.cfg.motion, v = m && m.flash; return v === 'off' ? 0 : v === 'low' ? 0.5 : 1; };
const q5 = new URLSearchParams(location.search), FORCE = q5.get('s5') || '';   // ?s5=storm|lull|eye|dawn：その状態に固定（確かめ用）
const END2D = q5.has('end2d'), REPLAY = STAGE5 && q5.has('ending');   // ?end2d=1：前の 2D の終幕へ戻す。?stage=5&ending：設定の「終幕を見る」の読み直し先（docs/125 §16）
if (REPLAY) Object.assign(S5, { phase: 'dawn', dawn: 30, storm: 0, eye: 0, rain: 0, eve: 0, wave: 0.2, dist: DIST[11], breeze: 2 });   // 読み込みの間に嵐を作らない（夜明けの状態から始める）

if (STAGE5 && R.bus) {
  const to = (ph) => { S5.phase = ph; };
  R.bus.on('duel:start', (d) => {
    const si = (d && d.set) | 0; S5.set = si; S5.bossForm = 1;
    if (FORCE) return;
    if (si === 0 && (!d.arrive || d.restart || S5.phase === 'dawn')) { to('storm'); S5.dawn = 0; if (R.wind) R.wind.set(0.7); S5.ending = false; }
    else if (si === 5) { to('lull'); if (R.wind) R.wind.set(0.04); S5.gust = 0; }              // 台風の眼のかすめ：風と雨が一瞬止まる
    else if (S5.phase === 'lull') { to('storm'); S5.gust = 1; if (R.wind) R.wind.set(0.95); }   // 吹き返し：風が戻る（突風）
    else if (S5.phase !== 'dawn') to('storm');
  });
  R.bus.on('enemy:phase', () => { if (FORCE || S5.set < 10) return; S5.bossForm = 2; to('eye'); if (R.wind) R.wind.set(0); if (R.audio && R.audio.duck) R.audio.duck(5, 0.08); });   // ボス第二形＝居合：眼の中。風が止み、雨が止み、雲が開いて星
  R.bus.on('stage:clear', (d) => {
    if (!d || !d.win || R.stages.n !== 5 || R.stages.ring) return;
    to('dawn'); S5.dawn = 0; S5.dawnAt = performance.now();
    if (R.wind) R.wind.set(0);   // 凪へ。朝の微風は stage5Tick が足す
    const prev = R.stages.advance; if (!S5.wrapped) { S5.wrapped = true; R.stages.advance = (dd) => { if (R.stages.n === 5 && !R.stages.ring) playEnding(prev ? () => prev(dd) : () => R.combat.toTitle()); else if (prev) prev(dd); }; }
  });
  R.bus.on('title', () => { if (!FORCE && !REPLAY && !S5.end3d) { S5.phase = 'storm'; S5.dawn = 0; S5.set = 0; } });
}

// ───────────────────────── 舞台の小物 ─────────────────────────
export function buildStage5({ B, WH, GL, mulberry, WIDE, Batch, period }) {
  const r = mulberry(5150505), stat = { jacks: 0, lamps: 0, torii: 0, sashes: 0, bollards: 0, crates: 0, flags: 0, tris0: B.p.i.length / 3, period, at: { torii: [], lamp: [], sash: [] } };
  const inv = (x) => (Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);
  const P = (x, y, z) => [inv(x), y, z];
  const box = (x0, y0, z0, x1, y1, z1, col, em = 0) => B.p.box(inv(Math.min(x0, x1)), y0, z0, inv(Math.max(x0, x1)), y1, z1, { all: WH }, col, em);
  const cyl = (x, y0, z, r0, r1, h, seg, col, em = 0) => B.p.cyl(inv(x), y0, z, r0, r1, h, seg, WH, col, em);
  // 回した箱（消波ブロックの腕）：中心 c、半長 h（x,y,z）、回転（y→x の順）。面の向きは Batch.box と同じ並び
  const FACES = [[[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]];
  const rbox = (cx, cy, cz, hx, hy, hz, ry, rx, col) => {
    const cyw = Math.cos(ry), syw = Math.sin(ry), cxw = Math.cos(rx), sxw = Math.sin(rx);
    const T = ([a, b, c]) => { let x = a * hx, y = b * hy, z = c * hz; const y1 = y * cxw - z * sxw, z1 = y * sxw + z * cxw; y = y1; z = z1; const x2 = x * cyw + z * syw, z2 = -x * syw + z * cyw; return P(cx + x2, cy + y, cz + z2); };
    FACES.forEach((f, i) => B.p.quad(T(f[0]), T(f[1]), T(f[2]), T(f[3]), WH, col.map((v) => v * (i === 4 ? 1.12 : i === 5 ? 0.7 : 0.9 + 0.05 * i))));
  };
  const cloth = (a, ux, uz, w, h, nx, ny, kind, col, stiffTop = 1, em = 0) => {   // 揺れる布（吊り元の上の辺から下へ。kind 1 幟・2 吊り飾り・3 短冊）
    const ph = r() * 6.28, V = (i, j) => { const u = i / nx, v = j / ny, rr = h * v; return { p: P(a[0] + ux * w * u, a[1] - h * v, a[2] + uz * w * u), s: [Math.pow(Math.min(1, rr / Math.max(0.3, h * stiffTop)), 0.8), kind * 10 + ph, u, rr] }; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), V(i, j)];
      B.p.quad(q[0].p, q[1].p, q[2].p, q[3].p, WH, col, em, undefined, q.map((o) => o.s)); B.p.quad(q[1].p, q[0].p, q[3].p, q[2].p, WH, col.map((c) => c * 0.9), em, undefined, [q[1].s, q[0].s, q[3].s, q[2].s]); } };
  const CON = [0.46, 0.47, 0.50], CON2 = [0.55, 0.56, 0.58], CON3 = [0.30, 0.31, 0.34], Z0 = 26, Z1 = Z0 - period;
  // ── 波返しの壁（両側。12m ごとの継ぎ目）と内側の縁石、外側の庇 ──
  const SEG = 12; let zi = 0;
  for (let z = Z0; z > Z1 + 0.01; z -= SEG, zi++) { const za = z, zb = Math.max(Z1, z - SEG + 0.05), t = 0.94 + 0.08 * ((zi * 7) % 5) / 4;
    for (const s of [-1, 1]) {
      box(s * 5.75, -3.4, zb, s * 6.55, 1.05, za, CON.map((v) => v * t));                // 壁
      box(s * 6.55, 0.62, zb, s * 7.05, 1.12, za, CON2.map((v) => v * t));               // 波を返す庇（海側）
      box(s * 5.62, 0, zb, s * 5.76, 0.14, za, CON3);                                    // 縁石
      B.p.quad(P(s * 6.55, 0.62, za), P(s * 6.55, 0.62, zb), P(s * 12.0, -3.4, zb), P(s * 12.0, -3.4, za), WH, [0.20, 0.21, 0.24]);   // 消波ブロックの下の斜面（暗いコンクリート）
      if (s < 0) B.p.quad(P(s * 6.55, 0.62, zb), P(s * 6.55, 0.62, za), P(s * 12.0, -3.4, za), P(s * 12.0, -3.4, zb), WH, [0.20, 0.21, 0.24]);
    } }
  // ── 消波ブロック：三本の腕を交わらせた形（三脚）。壁の外の斜面に 2 段 ──
  for (const s of [-1, 1]) for (let z = Z0 - r() * 1.5; z > Z1 + 0.5; z -= 1.9 + r() * 0.5) for (let i = 0; i < 3; i++) {
    const x = 7.5 + i * 1.5 + (r() - 0.5) * 0.5, y = 0.62 - (x - 6.55) * 0.60 + 0.35, ry = r() * 3.14, rx = (r() - 0.5) * 0.8, c = CON.map((v) => v * (0.8 + 0.2 * r())), zz = z + (r() - 0.5) * 0.4;
    rbox(s * x, y, zz, 0.62, 0.17, 0.17, ry, rx, c); rbox(s * x, y, zz, 0.17, 0.62, 0.17, ry + 0.6, rx + 0.5, c); rbox(s * x, y, zz, 0.17, 0.17, 0.62, ry + 1.2, rx - 0.4, c); stat.jacks++; }
  // ── 街灯（壁の上。6.8m の柱と腕、灯は橙。幟＝漁協の旗がつく）：22m ごと、左右互い違い ──
  const LAMP = 22; for (let k = 0, z = Z0 - 6; z > Z1 + 2; z -= LAMP, k++) { const s = k % 2 ? 1 : -1, x = s * 6.15;
    cyl(x, 1.05, z, 0.11, 0.08, 6.8, 8, [0.30, 0.31, 0.34]); box(x - s * 1.7, 7.7, z - 0.05, x, 7.8, z + 0.05, [0.30, 0.31, 0.34]); cyl(x, 7.0, z, 0.14, 0.14, 0.9, 8, [0.30, 0.31, 0.34]);
    box(x - s * 2.1, 7.58, z - 0.18, x - s * 1.5, 7.72, z + 0.18, [0.28, 0.28, 0.30]); box(x - s * 2.0, 7.52, z - 0.14, x - s * 1.6, 7.58, z + 0.14, [1.0, 0.62, 0.28], 2.8);   // 灯（橙）
    cloth([x + s * 0.12, 6.4, z - 0.03], 0, 1, 0.5, 1.2, 1, 3, 1, [[0.86, 0.34, 0.24], [0.9, 0.9, 0.86], [0.2, 0.32, 0.58]][k % 3], 0.7); stat.flags++;   // 旗
    stat.lamps++; stat.at.lamp.push([+x.toFixed(1), +z.toFixed(1)]); }
  // ── 海辺の鳥居（道をまたぐ。朱）：柱は壁の上、笠木・島木・貫、注連縄と紙垂 ──
  for (const zt of [Z0 - 50, Z0 - 140]) { const VER = [0.78, 0.18, 0.10], DK = [0.14, 0.12, 0.12];
    for (const s of [-1, 1]) { cyl(s * 6.1, -3.2, zt, 0.38, 0.32, 9.4, 10, VER); box(s * 6.1 - 0.52, 1.05, zt - 0.52, s * 6.1 + 0.52, 1.35, zt + 0.52, [0.20, 0.18, 0.18]); }
    box(-7.7, 6.0, zt - 0.38, 7.7, 6.28, zt + 0.38, DK); box(-7.4, 6.28, zt - 0.5, 7.4, 6.5, zt + 0.5, VER); box(-6.5, 5.1, zt - 0.2, 6.5, 5.42, zt + 0.2, VER);
    // 注連縄（貫の上、二つの柱の間。たるむ）と紙垂
    for (let i = 0; i < 12; i++) { const x0 = -5.6 + i * (11.2 / 12), x1 = x0 + 11.2 / 12, sag = (x) => -0.35 * (1 - Math.pow(x / 5.6, 2)); box(x0, 5.02 + sag(x0), zt - 0.1, x1, 5.14 + sag(x1), zt + 0.1, [0.82, 0.76, 0.58]); }
    for (let i = 0; i < 6; i++) { const x = -4.6 + i * 1.84; cloth([x, 5.0 - 0.3 * (1 - Math.pow(x / 5.6, 2)), zt - 0.02], 0, 1, 0.16, 0.55, 1, 3, 3, [0.96, 0.96, 0.94]); }
    stat.torii++; stat.at.torii.push([0, zt]); }
  // ── 柵に結ばれた襷（docs/87 §5.5 段 5：これまで倒した者の色が防波堤に並ぶ）：壁の内側の面に、5 色の布を数本ずつ ──
  const SASH = [[0.86, 0.22, 0.18], [0.45, 0.68, 0.30], [0.20, 0.34, 0.68], [0.78, 0.40, 0.66], [0.90, 0.88, 0.82]];   // 朱（定速会）・萌黄・藍・桃（猫足）・褪せた白（師）
  for (const zs of [Z0 - 28, Z0 - 78, Z0 - 112, Z0 - 160]) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = zs + (s > 0 ? 0 : 6) + i * 0.7;
    box(s * 5.78 - 0.02, 0.92, z - 0.035, s * 5.78 + 0.02, 1.06, z + 0.035, [0.2, 0.2, 0.22]);
    cloth([s * 5.74, 0.98, z - 0.07], 0, 1, 0.14, 0.95 + 0.4 * ((i * 5) % 3) / 2, 1, 4, 2, SASH[(i + (s > 0 ? 2 : 0)) % 5], 0.5); stat.sashes++; }
  stat.at.sash.push([-5.74, Z0 - 28]);
  // ── 係船柱・漁具：壁の内側に寄せる ──
  for (let z = Z0 - 5; z > Z1 + 1; z -= 12) { const s = ((z * 0.37) | 0) % 2 ? 1 : -1; cyl(s * 6.15, 1.12, z, 0.16, 0.20, 0.34, 8, [0.18, 0.19, 0.21]); cyl(s * 6.15, 1.46, z, 0.24, 0.16, 0.1, 8, [0.18, 0.19, 0.21]); stat.bollards++; }
  for (let i = 0; i < 16; i++) { const s = r() < 0.5 ? -1 : 1, z = Z0 - 4 - r() * (period - 8), x = s * (5.0 + r() * 0.35), kind = r();
    if (kind < 0.5) { box(x - 0.34, 0, z - 0.26, x + 0.34, 0.5, z + 0.26, [0.78, 0.50, 0.14]); box(x - 0.3, 0.5, z - 0.22, x + 0.3, 0.9, z + 0.22, [0.74, 0.48, 0.16]); stat.crates++; }   // 魚箱
    else if (kind < 0.8) { cyl(x, 0, z, 0.3, 0.3, 0.85, 10, [0.18, 0.28, 0.40]); }                                                                                                   // ドラム缶
    else { cyl(x, 0, z, 0.22, 0.22, 0.5, 8, [0.9, 0.42, 0.12]); cyl(x, 0.5, z, 0.22, 0.05, 0.14, 8, [0.9, 0.42, 0.12]); } }                                                          // 浮き（橙）
  stat.tris = B.p.i.length / 3 - stat.tris0; delete stat.tris0;
  return { stat, attach: (root, mats) => attachStage5(root, mats) };
}

// 海（S5 の材質）を作る。P2（docs/128 §11）：ほかのステージの殻の入れ替え（前の遊びが海沿いの道を走って出ていく）でも同じ海を使うので、作る所だけを外へ出した。S5 の作りは前と同じ
// 嵐の朝の光（殻の道、docs/128 §16）：円盤は出さない。日の方角の地平に、雲の切れ目からにじむ鈍い光（横に広く、上へ早く消える。雲の濃淡でむらを付ける）
export const RIDE_GLOW_GLSL = 'vec3 rideGlow(vec3 d, vec3 sd){ vec2 a = normalize(vec2(d.x, d.z) + 1e-5), b = normalize(vec2(sd.x, sd.z) + 1e-5); float az = acos(clamp(dot(a, b), -1.0, 1.0)); float h = exp(-pow(az / 0.75, 2.0)) * exp(-max(d.y - 0.01, 0.0) / 0.16); float gap = 0.55 + 0.45 * sin(az * 9.0 + d.y * 40.0) * sin(az * 4.0 - 1.3); return vec3(0.95, 0.93, 0.88) * h * mix(0.55, 1.0, gap); }';
export function makeSea(o = {}) {   // o.fine：道の近くの格子を細かく（殻の入れ替えの道で、昼の光の下で波の面が三角に見えた。S5 は前のまま）
  const uni = (extra) => Object.assign({}, U, extra || {});
  // カメラの周りの格子（近くは細かく、遠くは粗く）。壁の内側（|x|<6）は道の下＝描かない。波は世界の座標で動く
  const lin = (a, b, st) => { const o = []; for (let v = a; v <= b + 1e-6; v += st) o.push(v); return o; };
    const xs1 = [...lin(-6.1, -6.1, 1), ...lin(-7.6, -24, -1.5).map((v) => v), ...lin(-30, -80, -6), -120, -200, -320], zs = (o.fine ? [-520, -380, -280, ...lin(-220, -100, 10), ...lin(-96, 40, 1.4)] : [-520, -380, -280, ...lin(-220, -100, 20), ...lin(-84, -40, 11), ...lin(-30, 40, 3.2).map((v) => v)]).sort((a, b) => a - b);
    const side = (xs) => xs.slice().sort((a, b) => a - b), pos = [], idx = [];
    for (const s of [-1, 1]) { const xr = side(o.fine ? [6.1, ...lin(6.6, 30, 0.6), ...lin(33, 80, 3), 100, 140, 200, 320] : [6.1, ...lin(7.6, 24, 1.5), ...lin(30, 80, 6), 120, 200, 320]).map((v) => v * s).sort((a, b) => a - b), base = pos.length / 3;
      for (let j = 0; j < zs.length; j++) for (let i = 0; i < xr.length; i++) pos.push(xr[i], 0, zs[j]);
      for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xr.length - 1; i++) { const a = base + j * xr.length + i, b = a + 1, c = a + xr.length, d = c + 1; idx.push(a, c, b, b, c, d); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ uniforms: uni({ uWaveK: { value: 1 }, uBeamK: { value: 0 }, uSeaFlash: { value: 0 }, uLampW: { value: new THREE.Vector3() }, uLampI: { value: 1 } }),
      vertexShader: /* glsl */`
        uniform float uTime, uWaveK; varying vec3 vW; varying vec3 vN; varying float vH; varying float vFoam;
        void wv(vec2 p, out float h, out vec2 gr){
          h = 0.0; gr = vec2(0.0); float t = uTime;
          vec2 d1 = normalize(vec2(-0.92, -0.38)), d2 = normalize(vec2(-0.7, 0.7)), d3 = normalize(vec2(-1.0, 0.18)), d4 = normalize(vec2(-0.6, -0.8));
          float k1 = 0.17, k2 = 0.42, k3 = 1.0, k4 = 1.9, a1 = 0.85, a2 = 0.34, a3 = 0.13, a4 = 0.05;
          float ph1 = k1 * dot(d1, p) + t * 1.15, ph2 = k2 * dot(d2, p) + t * 1.8, ph3 = k3 * dot(d3, p) + t * 2.9, ph4 = k4 * dot(d4, p) + t * 4.3;
          h = a1 * sin(ph1) + a2 * sin(ph2) + a3 * sin(ph3) + a4 * sin(ph4);
          gr = a1 * k1 * cos(ph1) * d1 + a2 * k2 * cos(ph2) * d2 + a3 * k3 * cos(ph3) * d3 + a4 * k4 * cos(ph4) * d4;
        }
        void main(){
          vec3 p = position; p.xz += vec2(floor(cameraPosition.x / 1.5) * 1.5, floor(cameraPosition.z / 3.2) * 3.2);   // 格子の位置は動くが、波は世界の座標で読む（格子の継ぎ目と同じ幅で追う）
          float ax = abs(p.x), near = 1.0 + 0.9 * exp(-pow((ax - 9.0) / 4.5, 2.0));   // 壁の前で波が立ち上がる
          float h; vec2 gr; wv(p.xz, h, gr); h *= uWaveK * near; gr *= uWaveK * near;
          p.y = -2.7 + h; vH = h / max(0.001, 0.85 * near + 0.3);
          vN = normalize(vec3(-gr.x, 1.0, -gr.y)); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform float uBeamK, uSeaFlash, uTime, uLampI; uniform vec3 uLampW; uniform sampler2D uNoise; varying vec3 vW; varying vec3 vN; varying float vH;
        ${GLSL_SKY}
        #ifndef STAGE5
        uniform vec4 uS5, uS5b;   // S5 の外で作る時（docs/128 §11）は、嵐の濃さ等をこの材質の uniform で持つ
        uniform vec3 uSunCol; uniform sampler2D uRideSky; uniform float uRideOp, uRideDawn, uRideGlow, uRideHasMap; uniform vec3 uRideNavy;
        ${RIDE_GLOW_GLSL}   // 殻の道（docs/128 §15）：映る空も道の上の空（行き先の空の絵）に従わせる
        vec3 rideSky(vec3 d){ d = normalize(d); vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5); vec3 c = uRideHasMap > 0.5 ? pow(texture2D(uRideSky, uv).rgb, vec3(2.2)) * 4.0 : uRideNavy;
          float k = clamp(uRideDawn * 3.1 - max(d.y, 0.0) * 1.4, 0.0, 1.0); return mix(uRideNavy, c, k) + rideGlow(d, uSunDir) * uRideGlow * uRideDawn * 1.6; }   // 海に落ちる鈍い光の帯（にじみの映り。波で縦に伸びる）
        #endif
        ${GLSL_FOG}
        void main(){
          vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
          float st = uS5.x, eye = uS5.y;
          float fr = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
          vec3 Rf = reflect(-V, N); Rf.y = max(Rf.y, 0.03);
          vec3 sky = skyBase(Rf) * mix(0.9, 0.55, st) + vec3(0.0);
          #ifndef STAGE5
          if (uRideOp > 0.0) sky = mix(sky, rideSky(Rf) * 0.9, uRideOp);
          #endif
          vec3 deep = mix(vec3(0.020, 0.075, 0.13), vec3(0.008, 0.016, 0.030), st), crest = mix(vec3(0.06, 0.20, 0.27), vec3(0.030, 0.050, 0.075), st);
          vec3 col = mix(deep, crest, smoothstep(-0.2, 0.9, vH) * 0.8);
          col = mix(col, sky, fr * mix(0.85, 0.55, st));
          // 泡：頂の白波、壁の前の砕け波（帯が脈打つ）、斜面の渦
          vec4 nz = texture2D(uNoise, vW.xz * 0.045 + vec2(uTime * 0.02, 0.0)), nz2 = texture2D(uNoise, vW.xz * 0.13 - vec2(uTime * 0.04, uTime * 0.01));
          float ax = abs(vW.x), crestF = smoothstep(0.52, 0.95, vH + (nz.r - 0.5) * 0.5);
          float surf = exp(-pow((ax - 8.0) / 2.6, 2.0)) * (0.55 + 0.45 * sin(uTime * 1.6 + vW.z * 0.22 + nz.g * 6.0));
          float foam = clamp(crestF * 0.9 + surf * smoothstep(0.3, 0.7, nz2.r + surf * 0.5), 0.0, 1.0) * mix(0.35, 1.0, st);
          float lit = mix(1.0, 0.12, st) * mix(1.0, 0.8, eye) + uBeamK * 0.55 + uSeaFlash * 0.9 + 0.05;
          col += vec3(0.50, 0.58, 0.72) * foam * lit;
          // 灯台の灯の映り（水面に縦に伸びる）と、朝の日の道
          vec3 Lw = normalize(uLampW - vW), H = normalize(Lw + V);
          col += vec3(1.2, 0.95, 0.6) * pow(max(dot(N, H), 0.0), 140.0) * 0.5 * uLampI * st;
          #ifdef STAGE5
          vec3 gc = vec3(2.2, 1.3, 0.7);
          #else
          vec3 gc = uSunCol * 0.42;   // S5 の外（殻の道）：日の道の色は今の日の色に従う（夜は 0＝出ない）
          #endif
          float g = pow(max(dot(Rf, uSunDir), 0.0), 60.0); col += gc * g * (1.0 - st) * 0.8;
          vec3 outC = applyFog(col, vW);
          #ifndef STAGE5
          if (uRideOp > 0.0) { vec3 v = vW - cameraPosition; float dd = length(v); v /= dd; float f = min(1.0 - exp(-dd * uFogDen * 0.7), 0.93); vec3 fd = normalize(vec3(v.x, 0.0, v.z)); fd.y = 0.06; outC = mix(outC, mix(col, rideSky(fd) * 0.8, f), uRideOp); }   // 霧の色も道の上の空から（夜の霧は街の灯の色＝朝の海に残すと桃色になる）
          #endif
          gl_FragColor = vec4(outC, 1.0);
        }`, depthWrite: true, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.cast = false; mesh.renderOrder = -1; return { mesh, mat: m }; }

// ───────────────────────── 海・灯台・飛沫・雨 ─────────────────────────
const SEA = { mesh: null, lh: null, spray: null, rain: null, mats: [] };
function attachStage5(root) {
  const uni = (extra) => Object.assign({}, U, extra || {});
  { const sm = makeSea(); SEA.mesh = sm.mesh; root.add(SEA.mesh); SEA.mats.push(sm.mat); }
  // 灯台：白と赤の縞、回廊、灯室（光る）、屋根。道の右（x=+9）の防波堤の突端。boards＝カメラについてくる遠景の群（main.js）に入れる＝常に道の先に見え、近づく
  { const pos = [], nor = [], col = [], em = [], addG = (geo, mx, color, e = 0) => { const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(mx); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(color[0], color[1], color[2]); em.push(e); } };
    const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), WHT = [0.82, 0.83, 0.86], RED = [0.62, 0.10, 0.08], DK = [0.14, 0.14, 0.17], CONC = [0.34, 0.35, 0.38];
    addG(new THREE.BoxGeometry(11, 2.2, 11), T(0, 0.9, 0), CONC);                                                    // 突端の台
    const bands = [[0, 5, 2.55, 2.3, WHT], [5, 10, 2.3, 2.05, RED], [10, 15, 2.05, 1.85, WHT], [15, 20, 1.85, 1.65, RED]];
    for (const [y0, y1, r0, r1, c] of bands) addG(new THREE.CylinderGeometry(r1, r0, y1 - y0, 20, 1, false), T(0, 2 + (y0 + y1) / 2, 0), c);
    addG(new THREE.CylinderGeometry(2.4, 1.7, 0.5, 20), T(0, 22.25, 0), DK);                                           // 回廊
    addG(new THREE.CylinderGeometry(2.3, 2.3, 0.18, 20), T(0, 22.6, 0), DK);
    addG(new THREE.CylinderGeometry(1.15, 1.15, 2.4, 14), T(0, 23.9, 0), [1.0, 0.9, 0.7], 1);                          // 灯室（ガラス＝光る）
    addG(new THREE.ConeGeometry(1.6, 1.4, 14), T(0, 25.8, 0), DK); addG(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 6), T(0, 26.9, 0), DK);
    addG(new THREE.BoxGeometry(0.9, 1.8, 0.2), T(0, 3.1, 2.5), DK);                                                    // 戸
    addG(new THREE.BoxGeometry(0.16, 0.9, 0.04), T(0.55, 2.8, 2.58), [0.86, 0.86, 0.82]);                              // 戸の脇に結ばれた色の抜けた白い襷（師の。docs/87 §3.2）
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(em, 1));
    const m = new THREE.ShaderMaterial({ uniforms: uni({ uLampI: { value: 1 } }),
      vertexShader: `attribute vec3 color; attribute float aE; varying vec3 vC; varying float vE; varying vec3 vN; varying vec3 vW; void main(){ vC = color; vE = aE; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`uniform vec3 uSunCol, uSkyCol, uGndCol; uniform float uLampI, uTime; varying vec3 vC; varying float vE; varying vec3 vN; varying vec3 vW;
        ${GLSL_SKY}
        ${GLSL_FOG}
        void main(){
          vec3 n = normalize(vN); vec3 amb = mix(uGndCol, uSkyCol, n.y * 0.5 + 0.5) * 2.2 + vec3(0.05, 0.055, 0.075) * mix(1.0, 0.2, 1.0 - uS5.x);
          float sun = max(dot(n, uSunDir), 0.0);
          vec3 col = vC * (amb + uSunCol * sun * 0.6);
          // 嵐の夜：灯の光の帯が回って来る側の面だけ、うっすら明るい（自分の灯が壁を照らすのではなく、霞を通した反射）
          col += vC * vec3(0.10, 0.09, 0.07) * uS5.x * smoothstep(0.0, 1.0, n.y);
          col = mix(col, vec3(1.7, 1.5, 1.0) * uLampI, vE * (0.75 + 0.25 * sin(uTime * 6.2832 / 4.2)));
          gl_FragColor = vec4(applyFog(col, vW), 1.0);
        }`, depthWrite: true });
    SEA.lh = new THREE.Mesh(g, m); SEA.lh.frustumCulled = false; SEA.lh.userData.board = true; SEA.lh.userData.cast = false; SEA.lh.position.set(9, -1.2, -240); SEA.mats.push(m); root.add(SEA.lh); }
  // 飛沫：高波が壁で砕け、風に流されて道へ吹き込む。クラスターごとに周期と場所を持ち、時計だけで動く（CPU は uniform を書くだけ）
  { const NC = 34, NP = 26, seed = [], corner = [], idx = []; let a = 17;
    const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    for (let c = 0; c < NC; c++) { const cs = [rnd(), rnd(), rnd(), rnd()]; for (let k = 0; k < NP; k++) { const o = [rnd(), rnd(), rnd(), rnd()]; for (let q = 0; q < 4; q++) { seed.push(...cs, ...o); corner.push(q & 1 ? 1 : -1, q >> 1 ? 1 : -1); } const b = (c * NP + k) * 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NC * NP * 12), 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 8)); g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ uniforms: uni({ uSprayK: { value: 1 }, uBeamK: { value: 0 }, uSeaFlash: { value: 0 }, uWindDir: { value: new THREE.Vector2(-0.95, -0.3) }, uRes: { value: new THREE.Vector2(390, 844) } }),
      vertexShader: /* glsl */`
        attribute vec4 aSeed; attribute vec4 aSeed2; attribute vec2 aCorner; uniform float uTime, uSprayK, uWindLvl; uniform vec2 uWindDir, uRes; varying float vA; varying vec2 vQ; varying float vL;
        void main(){
          vec4 cs = aSeed, o = aSeed2;
          float T = 2.6 + 3.4 * cs.y, ph = fract(uTime / T + cs.z), side = cs.x < 0.5 ? -1.0 : 1.0;
          float zc0 = cs.w * 200.0, camZ = cameraPosition.z, zc = camZ - 150.0 + mod(zc0 - (camZ - 150.0), 200.0);
          float t = ph * 2.2, life = 1.0 - ph;
          float up = 4.0 + 7.0 * o.x * (0.6 + 0.4 * cs.y), spread = (o.y - 0.5) * 3.0;
          vec3 p = vec3(side * 6.75 + (o.z - 0.5) * 0.8, 1.0, zc + spread);
          p.y += up * t - 3.2 * t * t; p.x += uWindDir.x * (3.0 + 7.0 * uWindLvl) * t * (0.6 + 0.8 * o.w) - side * 0.0; p.z += uWindDir.y * (2.0 + 4.0 * uWindLvl) * t;
          float fx = side * 6.75; if (ph > 0.995 || p.y < 0.2) life = 0.0;
          float sz = (0.28 + 0.5 * o.w) * (0.5 + 0.9 * ph) * (0.55 + 0.45 * smoothstep(0.0, 0.1, ph));
          vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += aCorner * sz; gl_Position = projectionMatrix * mv;
          vA = life * life * uSprayK * smoothstep(0.0, 0.05, ph) * (0.5 + 0.5 * o.x); vQ = aCorner; vL = 1.0;
        }`,
      fragmentShader: /* glsl */`uniform float uBeamK, uSeaFlash; uniform vec4 uS5; varying float vA; varying vec2 vQ; varying float vL;
        void main(){ float d = dot(vQ, vQ); if (d > 1.0) discard; float a = (1.0 - d) * (1.0 - d); float lit = mix(1.0, 0.20, uS5.x) + uBeamK * 1.5 + uSeaFlash * 1.2 + 0.05; gl_FragColor = vec4(vec3(0.66, 0.74, 0.88) * a * vA * lit * 0.55, 0.0); }`,
      transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    g.setAttribute('aSeed2', new THREE.Float32BufferAttribute(seed.filter((_, i) => i % 8 >= 4), 4)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed.filter((_, i) => i % 8 < 4), 4));
    SEA.spray = new THREE.Mesh(g, m); SEA.spray.frustumCulled = false; SEA.spray.renderOrder = 18; SEA.spray.userData.cast = false; root.add(SEA.spray); SEA.mats.push(m); }
  // 雨：斜めの細い筋（カメラの前の箱の中で降る）。風が止まれば真っ直ぐ・細く・消える。灯台の光が通ると一瞬明るい
  { const NR = 2200, seed = [], corner = [], idx = []; let a = 91; const rnd = () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
    for (let i = 0; i < NR; i++) { const s = [rnd(), rnd(), rnd(), rnd()]; for (let q = 0; q < 4; q++) { seed.push(...s); corner.push(q & 1 ? 1 : -1, q >> 1); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NR * 12), 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4)); g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ uniforms: uni({ uRainK: { value: 1 }, uBeamK: { value: 0 }, uSeaFlash: { value: 0 }, uRes: { value: new THREE.Vector2(390, 844) }, uSlant: { value: 0.6 } }),
      vertexShader: /* glsl */`
        attribute vec4 aSeed; attribute vec2 aCorner; uniform float uTime, uRainK, uSlant; uniform vec2 uRes; varying float vA, vS, vT;
        void main(){
          vec3 fwd = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); vec3 box = vec3(24.0, 14.0, 44.0);
          float spd = 11.0 + 5.0 * aSeed.w; vec3 vel = vec3(-9.0 * uSlant, -spd, -2.5 * uSlant);
          vec3 c = cameraPosition + normalize(vec3(fwd.x, 0.0, fwd.z) + 1e-4) * (box.z * 0.42); c.y = cameraPosition.y + box.y * 0.22;
          vec3 p = aSeed.xyz * box * 7.0 + vel * uTime; p = c + mod(p - c + box * 0.5, box) - box * 0.5;
          vec3 tail = p - vel * 0.04; vec4 c0 = projectionMatrix * viewMatrix * vec4(p, 1.0), c1 = projectionMatrix * viewMatrix * vec4(tail, 1.0);
          float a = step(0.05, c0.w) * step(0.05, c1.w) * smoothstep(0.9, 2.2, c0.w) * smoothstep(-0.3, 0.6, p.y + 2.0) * step(aSeed.x, uRainK);
          vec2 s0 = c0.xy / max(c0.w, 0.05) * uRes, s1 = c1.xy / max(c1.w, 0.05) * uRes; vec2 dir = normalize(s1 - s0 + vec2(1e-4)), nrm = vec2(-dir.y, dir.x);
          float px = 0.0032 * projectionMatrix[1][1] / max(c0.w, 0.05) * uRes.y * 0.5, w = max(px, 1.1); a *= clamp(px / 1.1, 0.0, 1.0);
          vec4 cp = mix(c0, c1, aCorner.y); cp.xy += nrm * aCorner.x * w * 0.5 / uRes * cp.w * 2.0; gl_Position = cp;
          vA = a * exp(-c0.w * 0.025); vS = aCorner.x; vT = aCorner.y;
        }`,
      fragmentShader: /* glsl */`uniform float uBeamK, uSeaFlash; uniform vec4 uS5; varying float vA, vS, vT;
        void main(){ float e = 1.0 - smoothstep(0.35, 1.0, abs(vS)); vec3 base = vec3(0.34, 0.42, 0.60) * (0.30 + 1.3 * uBeamK + 1.2 * uSeaFlash) + vec3(0.03, 0.035, 0.05); gl_FragColor = vec4(base * vA * e * mix(1.0, 0.3, vT) * 0.9, 0.0); }`,
      transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    SEA.rain = new THREE.Mesh(g, m); SEA.rain.frustumCulled = false; SEA.rain.renderOrder = 20; SEA.rain.userData.cast = false; root.add(SEA.rain); SEA.mats.push(m); }
}

// ───────────────────────── 毎コマ（ambient.js から）─────────────────────────
const tmpC = new THREE.Color(), SUNS = new THREE.Color(0.40, 0.52, 0.80), SKYS = new THREE.Color(0.030, 0.042, 0.090), GNDS = new THREE.Color(0.030, 0.032, 0.055), WARMS = new THREE.Color(0.20, 0.10, 0.08);
const FOGS = q5.get('s5look') === '0' ? 0.0048 : 0.0022;   // 嵐の霧。0.0048 は路面の黒まで青く浮かせ、人物が溶けた（統括 2026-12-22、docs/127 §8.38）
const EYE_SUN = new THREE.Color(0.30, 0.45, 0.95), EYE_SKY = new THREE.Color(0.03, 0.06, 0.20);
let tFlash = 8, flashT = 0, flashA = 0, thunderAt = -1, gustT = 0, lastT = 0;
export function stage5Tick(rdt) {
  if (!STAGE5) return;
  const L = window.__slice, cam = R.gfx && R.gfx.camera; if (!cam) return;
  const f = FORCE || S5.phase, tg = TGT[f] || TGT.storm, now = performance.now() / 1000;
  // 朝：ボスを倒した後。経過 d（秒）で嵐が引いていく（0〜16 秒）。風は凪（0）→ 6 秒後から朝の微風 0.28
  if (f === 'dawn') { S5.dawn += rdt; const d = S5.dawn, p = sm(0, 16, d); S5.storm = 1 - sm(1, 11, d); S5.eye = (1 - sm(0, 3, d)) * S5.eye; S5.rain = Math.max(0, S5.rain - rdt * 0.5); S5.eve = 0.9 * (1 - sm(3, 18, d)); S5.wave += (tg.wave - S5.wave) * (1 - Math.exp(-rdt * 0.25));
    if (d > 6 && !S5.breeze) { S5.breeze = 1; if (R.wind) R.wind.set(0.3); } if (d > 14 && S5.breeze === 1) { S5.breeze = 2; if (R.wind) R.wind.set(0.42); } }
  else { const k = 1 - Math.exp(-rdt / (f === 'lull' ? 2.4 : f === 'eye' ? 1.6 : 1.2)); S5.storm += (tg.storm - S5.storm) * k; S5.eye += (tg.eye - S5.eye) * (1 - Math.exp(-rdt / 2.2)); S5.rain += (tg.rain - S5.rain) * (1 - Math.exp(-rdt / 1.8)); S5.eve += (tg.eve - S5.eve) * k; S5.wave += (tg.wave - S5.wave) * (1 - Math.exp(-rdt / 2.0)); S5.breeze = 0; }
  if (S5.end3d) endTick();   // 終幕（3D）：夜明け前から夜明けへ・倒れた体を隠す・カメラを終幕の画に保つ
  // 灯台の距離（セットの進みで近づく）。朝はやや近く
  const di = f === 'dawn' ? 11 : clamp(S5.set, 0, 10), dTo = DIST[di]; S5.dist += (dTo - S5.dist) * (1 - Math.exp(-rdt * 0.35));
  // 灯台の光：二本の帯が回る（周期 8.4 秒）。カメラへ向く度合い beamK（海・雨・飛沫が一瞬明るくなる）
  S5.beam += rdt * 0.75;
  const lhx = 9, lhy = 24.2, lhz = cam.position.z - S5.dist, ex = cam.position.x - lhx, ez = cam.position.z - lhz, el = Math.hypot(ex, ez) || 1, bx = Math.cos(S5.beam), bz = Math.sin(S5.beam);
  const toCam = Math.max((ex * bx + ez * bz) / el, (-ex * bx - ez * bz) / el); S5.beamK = Math.pow(Math.max(0, toCam), 14) * (0.25 + 0.75 * S5.storm) * (1 - 0.6 * S5.eye);
  // 稲光（嵐の間だけ。まれに。安全設定に従う。戦いの予兆と重ならない）
  tFlash -= rdt; if (f === 'storm' && S5.rain > 0.5 && flashK() > 0 && tFlash <= 0 && S5.set > 0) { const tell = R.state && R.state.tell; if (!tell) { flashT = 0; flashA = 0.5 * flashK(); thunderAt = now + 0.9 + Math.random() * 1.6; S5.nFlash++; tFlash = 9 + Math.random() * 9; } else tFlash = 1.5; }
  if (flashA > 0) { flashT += rdt; const t = flashT; S5.flash = flashA * Math.max(0, (t < 0.07 ? t / 0.07 : t < 0.12 ? 0.35 : t < 0.2 ? 0.35 + (t - 0.12) / 0.08 * 0.65 : Math.exp(-(t - 0.2) * 7))); if (t > 1.0) { flashA = 0; S5.flash = 0; } } else S5.flash = 0;
  // 風の強さ（R.windLevel）に合わせた雨の傾き・飛沫
  const wl = R.windLevel || 0, slant = 0.15 + 0.75 * clamp(wl, 0, 1);
  // main.js の EVE へ（宵の進み＝全体の暗さ。外から書く＝main.js を編集しない）
  const E = L && L.EVE; if (E) { E.on = true; E.from = E.to = S5.eve; E.t = 1; E.dur = 1; }
  // 世界の光（main.js の EVE の計算の後に上書き）：嵐は冷たく暗く、眼は群青の月明かり、朝は main の値（金）のまま
  const st = S5.storm, ey = S5.eye;
  if (st > 0.001) { const sun = tmpC.copy(SUNS).lerp(EYE_SUN, ey); U.uSunCol.value.lerp(sun.multiplyScalar(0.55 + 0.5 * ey), st);
    U.uSkyCol.value.lerp(tmpC.copy(SKYS).lerp(EYE_SKY, ey).addScalar(S5.flash * 0.10 + S5.beamK * 0.018), st); U.uGndCol.value.lerp(GNDS, st); U.uWarmCol.value.lerp(WARMS, st);
    U.uFogDen.value = mix(U.uFogDen.value, mix(FOGS, 0.0016, ey), st); U.uEmis.value = mix(U.uEmis.value, 3.0, st); }
  // 空と海と雨
  U.uS5.value.set(st, ey, S5.flash, S5.beam);
  U.uS5b.value.set(lhx - cam.position.x, lhy - cam.position.y, -S5.dist, 1);
  if (SEA.mesh) { const m = SEA.mats[0]; m.uniforms.uWaveK.value = 0.35 + 0.8 * S5.wave; m.uniforms.uBeamK.value = S5.beamK; m.uniforms.uSeaFlash.value = S5.flash; m.uniforms.uLampW.value.set(lhx, lhy, lhz); m.uniforms.uLampI.value = 1; }
  if (SEA.lh) { SEA.lh.position.set(lhx, -1.2, -(S5.dist - 12)); SEA.mats[1].uniforms.uLampI.value = 1.0 + 0.4 * S5.beamK; SEA.lh.visible = true; }
  if (SEA.spray) { const m = SEA.mats[2]; m.uniforms.uSprayK.value = clamp(0.2 + 0.9 * wl, 0, 1) * (0.25 + 0.75 * S5.wave) * (f === 'dawn' ? 0.5 : 1); m.uniforms.uBeamK.value = S5.beamK; m.uniforms.uSeaFlash.value = S5.flash; m.uniforms.uWindDir.value.set(-0.95, -0.3); }
  if (SEA.rain) { const m = SEA.mats[3]; m.uniforms.uRainK.value = S5.rain * 0.95; m.uniforms.uBeamK.value = S5.beamK; m.uniforms.uSeaFlash.value = S5.flash; m.uniforms.uSlant.value = slant; SEA.rain.visible = S5.rain > 0.02; }
  s5Audio();
}

// ───────────────────────── 音 ─────────────────────────
// 音は audio.js が鳴らす（床・雷・鯉口・結末の風鈴。docs/90）。ここは雷の時刻だけを知らせる。
//   旧の合成の床（海の唸り・風・風笛・雨・朝の微風・砕ける波・雷・鳥・風鈴・鯉口・終幕の風鈴）は 2026-12-09 に消した：audio.js の handlesS5 で一度も鳴っていなかった（docs/122 §4.1 の 3〜9、決まり 1）
function s5Audio() {
  const A = R.audio; if (!A || !A.ctx || !A.sfxBus) return; const ctx = A.ctx; if (ctx.state !== 'running' && !A._offline) return;
  if (thunderAt > 0 && performance.now() / 1000 >= thunderAt) { thunderAt = -1; S5.thunder++; R.bus.emit('s5:thunder', {}); }
}

// ───────────────────────── 終幕（文字なし）─────────────────────────
// 朝の坂を駆け下りる：低い朝日、遠い海、坂の道。マフラーの黄色が**前へ**流れる（追い風。ずっと後ろへ流れていた向かい風の答え、docs/87 §1.4）。風が戻る（草と洗濯物と風鈴が揺れる）。
//   Canvas 2D の短い画（約 13 秒）。終わったらタイトルへ。クリア画面に触れた後（advance）から始まる。
//   docs/125 §14（案 A）：終わりは白へなじみ、題字「風切」だけを 2 秒置いてから done（ホームへ）。スタッフロールは無い（クレジットは設定の中）。
//   o.skip＝触れたら飛ばせる（設定の「終幕を見る」から）。初回（S5 のクリアの後）は飛ばさない。裏へ回って描けなかった間も、戻れば必ず done まで進む（rAF が止まっても時計で進む＋見張りの時計）
function playEnding2d(done, o) {
  o = o || {};
  if (S5.ending) return; S5.ending = true; if (R.bus) R.bus.emit('ending', {});   // 音：終幕の曲・吹き返しの風・一度だけの風鈴（audio.js）
  const host = document.body, cv = document.createElement('canvas'), W = Math.max(2, host.clientWidth || innerWidth), H = Math.max(2, innerHeight), dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:30;background:#000;opacity:0;transition:opacity 1.6s ease;touch-action:none';
  host.appendChild(cv); requestAnimationFrame(() => { cv.style.opacity = '1'; }); cv.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); });   // 下の画面へ触れを通さない
  const c = cv.getContext('2d'); c.scale(dpr, dpr); let t0 = performance.now(), fin = false, raf = 0;
  const rnd = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
  const leaves = Array.from({ length: 46 }, () => ({ x: rnd(), y: rnd(), z: 0.3 + rnd() * 0.9, ph: rnd() * 6.28, c: rnd() < 0.5 ? 0 : 1 }));
  const birds = Array.from({ length: 6 }, (_, i) => ({ x: -0.2 - i * 0.07, y: 0.18 + rnd() * 0.14, v: 0.05 + rnd() * 0.02, ph: rnd() * 6 }));
  const DUR = 13.5, vx = W * 0.5, hy = H * 0.46;   // 消失点
  const road = (u) => { const w0 = W * 0.9, w1 = W * 0.04; return { y: hy + (H - hy) * u, w: w1 + (w0 - w1) * u * u }; };
  // 題字：起動の一枚目の題字を写し、白の上に墨で置く
  let logo = null, titled = false, gone = false;
  const end = () => { if (gone) return; gone = true; clearTimeout(watch); document.removeEventListener('visibilitychange', onVis); cancelAnimationFrame(raf); if (logo) { logo.style.transition = 'opacity .9s ease'; logo.style.opacity = '0'; }   // 白は残したまま題字だけ引く（下の画面を透かして戻さない。次は読み直し）
    setTimeout(() => { if (logo) logo.remove(); S5.ending = false; let ok = true; try { done && done(); } catch (e) { ok = false; console.error('[stage5] 終幕の後', e); }
      setTimeout(() => { cv.style.transition = 'opacity 1.2s ease'; cv.style.opacity = '0'; setTimeout(() => cv.remove(), 1300); }, ok ? 2500 : 0); }, 1000); };   // 読み直しに入らなかった時だけ白が引く
  const finish = () => { if (fin) return; fin = true; cancelAnimationFrame(raf);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgb(255,244,222)'; c.fillRect(0, 0, cv.width, cv.height);   // 白へなじみ切った画のまま止める
    if (titled || o.skip) return end(); titled = true;
    const src = document.querySelector('#splash .logo'); if (src) { logo = src.cloneNode(true); logo.removeAttribute('id');
      logo.style.cssText = 'position:fixed;left:50%;top:50%;height:min(30vh,240px);width:auto;transform:translate(-50%,-50%);z-index:31;fill:#2b2540;filter:none;opacity:0;transition:opacity 1.1s ease;animation:none;pointer-events:none'; document.body.appendChild(logo);
      requestAnimationFrame(() => requestAnimationFrame(() => { if (logo) logo.style.opacity = '1'; })); }
    setTimeout(end, 3100); };   // 1.1 秒で現れて 2 秒置く
  const watch = setTimeout(() => { if (!fin) finish(); }, (DUR + 8) * 1000);   // rAF が来ない（裏・描けない）時の見張り
  const onVis = () => { if (document.visibilityState === 'visible' && !fin && (performance.now() - t0) / 1000 >= DUR) finish(); };   // 裏から戻った：終わりの時刻を過ぎていれば先へ
  document.addEventListener('visibilitychange', onVis);
  if (o.skip) cv.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (!fin) finish(); else end(); });
  const frame = (now) => { try { draw(now); } catch (e) { console.error('[stage5] 終幕の描画で例外（描けない端末でも次へ進む）', e); finish(); } };   // 描けなくても、終幕で止まらない（旧：例外で次の rAF が無く、黒い画のまま動かなかった）
  const draw = (now) => {
    const t = (now - t0) / 1000, p = Math.min(1, t / DUR), wind = Math.min(1, t / 6);   // 風は 6 秒かけて戻る
    c.clearRect(0, 0, W, H);
    // 空：桃 → 金 → 淡い水色（朝焼けから朝へ）
    const sk = c.createLinearGradient(0, 0, 0, hy); const m = sm(0, DUR * 0.8, t);
    sk.addColorStop(0, `rgb(${mix(110, 120, m) | 0},${mix(130, 175, m) | 0},${mix(196, 230, m) | 0})`); sk.addColorStop(0.6, `rgb(${mix(238, 246, m) | 0},${mix(170, 196, m) | 0},${mix(160, 170, m) | 0})`); sk.addColorStop(1, `rgb(255,${mix(205, 224, m) | 0},${mix(150, 168, m) | 0})`);
    c.fillStyle = sk; c.fillRect(0, 0, W, hy + 2);
    // 朝日（低く大きい）と光の輪
    const sx = W * 0.62, sy = hy - H * (0.02 + 0.07 * m), sr = W * 0.075; const gl = c.createRadialGradient(sx, sy, 0, sx, sy, W * 0.7); gl.addColorStop(0, 'rgba(255,240,200,0.95)'); gl.addColorStop(0.12, 'rgba(255,214,150,0.55)'); gl.addColorStop(0.5, 'rgba(255,170,130,0.14)'); gl.addColorStop(1, 'rgba(255,170,130,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, hy + 2);
    c.fillStyle = '#fff5dc'; c.beginPath(); c.arc(sx, sy, sr, 0, 6.2832); c.fill();
    // 雲（筋）
    for (let i = 0; i < 5; i++) { const cy = H * (0.1 + i * 0.07), cx = ((i * 0.37 + t * 0.006 * (0.6 + wind)) % 1.4 - 0.2) * W, wd = W * (0.4 + 0.1 * i); const cg = c.createLinearGradient(cx - wd / 2, 0, cx + wd / 2, 0); cg.addColorStop(0, 'rgba(255,214,200,0)'); cg.addColorStop(0.5, `rgba(255,${200 + i * 8},${190 + i * 6},0.55)`); cg.addColorStop(1, 'rgba(255,214,200,0)'); c.fillStyle = cg; c.fillRect(cx - wd / 2, cy, wd, H * 0.012 + i); }
    // 海（地平の下の帯。日の道の光）
    const sea = c.createLinearGradient(0, hy, 0, hy + H * 0.08); sea.addColorStop(0, '#f3c9a6'); sea.addColorStop(1, '#6f94b0'); c.fillStyle = sea; c.fillRect(0, hy, W, H * 0.09);
    for (let i = 0; i < 26; i++) { const yy = hy + 2 + (i / 26) * H * 0.08, w = (6 + (i % 5) * 7) * (1 + i / 26), xx = sx + Math.sin(t * 1.3 + i * 1.9) * (4 + i * 0.8) - w / 2; c.fillStyle = `rgba(255,236,200,${0.55 - i / 60})`; c.fillRect(xx, yy, w, 1.4); }
    const gd = c.createLinearGradient(0, hy, 0, H); gd.addColorStop(0, '#caa08e'); gd.addColorStop(1, '#4a4660'); c.fillStyle = gd; c.fillRect(0, hy + H * 0.085, W, H);   // 坂の下の地面
    // 坂の家並み（両側。屋根の影）：下るほど大きく
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const u = 0.1 + i * 0.1, r0 = road(u), h = (H * 0.05 + u * H * 0.16) * (0.8 + 0.4 * ((i * 7 + (s > 0 ? 3 : 0)) % 5) / 4), w = 24 + u * 120, x = vx + s * (r0.w * 0.5 + w * 0.5 + 6 + u * 10);
      c.fillStyle = `rgb(${mix(70, 40, u) | 0},${mix(70, 44, u) | 0},${mix(92, 62, u) | 0})`; c.fillRect(x - w / 2, r0.y - h, w, h); c.fillStyle = `rgb(${mix(88, 56, u) | 0},${mix(70, 50, u) | 0},${mix(86, 64, u) | 0})`; c.beginPath(); c.moveTo(x - w * 0.62, r0.y - h); c.lineTo(x, r0.y - h - w * 0.28); c.lineTo(x + w * 0.62, r0.y - h); c.fill();
      if (i % 2 === 0) { const wx = x - s * w * 0.4, sw = Math.sin(t * (2 + wind * 3) + i) * 3 * wind; c.fillStyle = ['#f4f0e4', '#e98d7a', '#8fb7d9'][i % 3]; c.fillRect(wx - 8, r0.y - h * 0.8, 16 + sw, 10 + u * 12); } }   // 洗濯物が風に膨らむ
    // 道：路面の帯と中央の破線（こちらへ流れる）
    c.beginPath(); const rb = road(0), rf = road(1); c.moveTo(vx - rb.w / 2, rb.y); c.lineTo(vx + rb.w / 2, rb.y); c.lineTo(vx + rf.w / 2, rf.y); c.lineTo(vx - rf.w / 2, rf.y); c.closePath();
    const rg = c.createLinearGradient(0, hy, 0, H); rg.addColorStop(0, '#d9a58f'); rg.addColorStop(0.5, '#8d7f8c'); rg.addColorStop(1, '#5a5870'); c.fillStyle = rg; c.fill();
    c.save(); c.beginPath(); c.moveTo(vx - rb.w / 2, rb.y); c.lineTo(vx + rb.w / 2, rb.y); c.lineTo(vx + rf.w / 2, rf.y); c.lineTo(vx - rf.w / 2, rf.y); c.closePath(); c.clip();
    for (let i = 0; i < 14; i++) { const u0 = ((i / 14 + t * 0.32) % 1), u1 = u0 + 0.025, a = road(u0 * u0), b = road(Math.min(1, u1 * u1 + 0.004)); c.fillStyle = `rgba(255,248,230,${0.25 + 0.5 * u0})`; c.beginPath(); c.moveTo(vx - a.w * 0.018, a.y); c.lineTo(vx + a.w * 0.018, a.y); c.lineTo(vx + b.w * 0.018, b.y); c.lineTo(vx - b.w * 0.018, b.y); c.fill(); }
    c.restore();
    // 風に舞う葉と花びら（風が戻るほど増え、速くなる）
    for (const l of leaves) { const k = wind * (0.4 + l.z), x = ((l.x - t * 0.06 * l.z * (0.4 + wind)) % 1 + 1) % 1, y = (l.y + t * 0.012 * l.z + Math.sin(t * 1.2 + l.ph) * 0.02) % 1; if (rnd() > 2) continue; c.save(); c.translate(x * W, (hy * 0.55 + y * (H - hy * 0.55)) | 0); c.rotate(t * 2 * l.z + l.ph); c.fillStyle = l.c ? `rgba(255,214,208,${0.25 + 0.6 * k})` : `rgba(180,214,150,${0.2 + 0.5 * k})`; c.beginPath(); c.ellipse(0, 0, 3.4 * l.z + 1, 1.8 * l.z + 0.6, 0, 0, 6.2832); c.fill(); c.restore(); }
    // 鳥（遠い空を横切る）
    for (const b of birds) { b.x += b.v * 0.016; if (b.x > 1.2) b.x = -0.2; const bx = b.x * W, by = b.y * H + Math.sin(t * 1.4 + b.ph) * 6, wg = Math.sin(t * 12 + b.ph) * 4; c.strokeStyle = '#4a4560'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(bx - 6, by + wg); c.quadraticCurveTo(bx - 2, by - 2, bx, by); c.quadraticCurveTo(bx + 2, by - 2, bx + 6, by + wg); c.stroke(); }
    // ナギ（後ろ姿。板で坂を駆け下りる）。大きさは下へ向けて少し大きく。紺の上着、白い袖、背の風鈴（舌が無い＝鳴らない→最後に鳴る）、マフラーの黄色が前へ流れる
    const fx = vx + Math.sin(t * 0.9) * W * 0.035, fy = H * 0.74, sc = H / 844 * (1 + 0.04 * p), lean = Math.sin(t * 0.9 + 0.6) * 0.07;
    c.save(); c.translate(fx, fy); c.scale(sc, sc); c.rotate(lean);
    c.fillStyle = 'rgba(40,30,50,0.28)'; c.beginPath(); c.ellipse(0, 62, 62, 9, 0, 0, 6.2832); c.fill();                            // 影
    c.fillStyle = '#e9dcc0'; c.beginPath(); c.roundRect(-52, 50, 104, 11, 5); c.fill(); c.fillStyle = '#7b5a8c'; c.fillRect(-52, 57, 104, 3);   // 板
    c.fillStyle = '#1d2754'; c.beginPath(); c.moveTo(-18, 52); c.lineTo(-22, 8); c.lineTo(22, 8); c.lineTo(18, 52); c.closePath(); c.fill();   // 脚（紺）
    c.fillStyle = '#26356b'; c.beginPath(); c.roundRect(-26, -34, 52, 50, 12); c.fill();                                               // 胴
    c.fillStyle = '#f2efe6'; c.beginPath(); c.roundRect(-44, -30, 20, 12, 6); c.fill();                                                 // 白い右袖
    c.fillStyle = '#26356b'; c.beginPath(); c.roundRect(24, -30, 20, 12, 6); c.fill();
    c.fillStyle = '#3a2b33'; c.beginPath(); c.arc(0, -52, 17, 0, 6.2832); c.fill(); c.fillStyle = '#5a4150'; c.beginPath(); c.arc(0, -56, 15, 3.5, 6.0); c.fill();   // 頭と髪
    c.fillStyle = '#e8d6a0'; c.beginPath(); c.arc(0, -4, 3.2, 0, 6.2832); c.fill(); c.fillStyle = 'rgba(180,200,220,0.9)'; c.beginPath(); c.arc(0, 4, 4.4, 0, 6.2832); c.fill();   // 背の風鈴（舌なし）
    // マフラー：首から前（上へ・奥へ）へ流れる黄の帯。風が戻るほど長く、波打つ
    const len = 120 + 140 * wind, y0 = -34; c.fillStyle = '#f2c230'; c.beginPath(); c.moveTo(-14, y0);
    for (let i = 0; i <= 18; i++) { const u = i / 18, x = -14 + u * 6 + Math.sin(t * 7 - u * 5) * 9 * u * wind, y = y0 - u * len + Math.sin(t * 5 + u * 3) * 4 * u; c.lineTo(x, y); }
    for (let i = 18; i >= 0; i--) { const u = i / 18, w = 14 * (1 - 0.75 * u), x = -14 + u * 6 + Math.sin(t * 7 - u * 5) * 9 * u * wind + w, y = y0 - u * len + Math.sin(t * 5 + u * 3) * 4 * u + 3; c.lineTo(x, y); }
    c.closePath(); c.fill(); c.fillStyle = 'rgba(255,240,170,0.45)'; c.beginPath(); c.moveTo(-8, y0 - 6); c.lineTo(-4, y0 - len * 0.7); c.lineTo(2, y0 - len * 0.7); c.lineTo(0, y0 - 6); c.fill();
    c.restore();
    // 吹き返しの光（最初の風）と、最後の白へのなじみ
    const wash = p > 0.86 ? sm(0.86, 1, p) : 0; if (t < 1.2) { c.fillStyle = `rgba(255,236,200,${0.5 * (1 - t / 1.2)})`; c.fillRect(0, 0, W, H); } if (wash > 0) { c.fillStyle = `rgba(255,244,222,${wash})`; c.fillRect(0, 0, W, H); }
    if (t >= DUR + 0.2) finish();
    if (!fin) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  // 終幕の音は audio.js（R.bus の ending で、吹き返しの風と一度だけの風鈴）
}
// ───────────────────────── 終幕（3D。docs/125 §16、K8）─────────────────────────
// 遊びの場面のまま、カメラを演出として動かす（cam.js の cine に 1 本の画を置き、実時間で 4 つの画を切り替える）。主人公・装い・刀・板・景は遊びと同じ物。
//   筋は前の 2D と同じ「夜明けの道を、日の出へ向かって滑っていく。風が戻る」。夜明け前（藍）→ 夜明け（金）。文字なし、約 13.5 秒。
//   ① 0〜3.8 秒：背から追う。先に灯台と日の出（夜明け前の藍）。② 3.8〜7.2 秒：海の上から肩より上の高さで引いて横へ流す（灯台・日の出・全身）。③ 7.2〜10.4 秒：正面寄りから顔と肩（滑りの構え。風が戻る）。
//   ④ 10.4〜13.5 秒：引きながら上がり、長い道の先の日の出へ小さく → 白へなじむ → 題字「風切」2 秒 → done。
//   入口と出口は 2D と同じ：playEnding(done, o)、o.skip＝触れて飛ばす、裏へ回っても見張りの時計と visibilitychange で必ず done まで進む。
//   S5 の場面が無い所（ホームの設定から）では ?stage=5&ending へ読み直してから流す（進み・玉鋼・経験値・記録は触らない＝戦いを始めない）。
const END = { DUR: 13.5, CUT: [3.8, 7.2, 10.4] };
const endUrl = () => { const p = new URLSearchParams(); p.set('stage', '5'); p.set('ending', '1'); for (const k of ['q', 'dpr', 'stats']) if (q5.has(k)) p.set(k, q5.get(k)); return location.pathname + '?' + p.toString(); };
function playEnding(done, o) {
  o = o || {};
  if (END2D) return playEnding2d(done, o);
  const L = window.__slice;
  if (!STAGE5 || !L || !L.cam || !L.hero) { const H = R.home, u = endUrl(); if (H && H.leaveTo) H.leaveTo(u); else location.replace(u); return; }   // S5 の場面が無い：S5 を読み直して流す
  return playEnding3d(done, o);
}
const eio = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// 画（模擬の座標：x、高さ、前＝+z）。h＝主人公の位置、u＝その画の中の割合 0〜1、t＝終幕の時刻
const SHOTS = [
  (h, u) => ({ pos: [h.x - 0.5 + 0.3 * u, 1.05 + 1.1 * eio(u), h.z - 4.4 - 0.9 * u], look: [h.x + 1.2, 2.3 + 0.9 * eio(u), h.z + 40], fov: 50 }),
  (h, u) => { const B = B2; return { pos: [h.x - 4.6 + 0.5 * eio(u), 1.8, h.z - B], look: [h.x + 1.9, 1.45, h.z + 22 - B], fov: 40 }; },   // 道の左の端（壁の内側）、肩より上の高さで見上げない。後ろ 14m の引きで横へ流す：灯台・日の出・全身の主人公を 1 画に。左の壁は画の外（K8b：壁の外からだと、手前の壁がディザで透け、内側の襷が縦の色の帯に見えた）。鳥居は endShiftFor2 で外す
  (h, u) => { const d = h.hd || { x: h.x, y: 1.5, z: h.z }; return { pos: [d.x + 0.5 - 0.1 * u, d.y + 0.1, d.z + 1.3 - 0.15 * eio(u)], look: [d.x, d.y - 0.08, d.z], fov: 27 - 2 * u }; },   // 正面寄りから顔と肩まで（腹の前は入れない。頭を追う）。日の出（前）の光で顔と髪の縁が光る（endTick の rimT）
  (h, u) => { const e = eio(u * 1.15); return { pos: [h.x - 0.2 + 0.4 * e, 2.4 + 5.0 * e, h.z - 4.6 - 6.0 * e], look: [h.x + 0.6, 1.2 - 0.2 * e, h.z + 50 - 30 * e], fov: 50 + 4 * e }; },   // 上がっても主人公が画の下 1/3 に残る（注視を近くへ）
];
// ②の鳥居：鳥居（道の上 5〜6.5m、x ±7.7m、1 区間に 2 つ）がカメラの前 45m の内を通ると、梁が画の上を横切る。②へ切る瞬間に、画の間ずっと近くに来ない所まで街の流れを先へ送る（切り替えのコマなので見えない）
const ENDV = 0.55, B2 = 14;   // 終幕の間の流れ（ホームと同じゆっくりの滑り）・②の引きの距離
function endShiftFor2(L) { const W = L.world, st = W && W.stat && W.stat.stage5, at = st && st.at && st.at.torii; if (!at || !L.inst || !L.shiftTravel) return 0;
  const hz = L.ride.position.z + L.hero.root.position.z, sweep = R.cfg.speed * ENDV * (END.CUT[1] - END.CUT[0]) + 2, ds = [];
  for (const g of L.inst) for (const [, zt] of at) ds.push(hz - (g.position.z + zt));   // 主人公から見て前へ何 m
  for (let sh = 0; sh < 110; sh += 2) if (!ds.some((d) => { const c = d - sh + B2; return c - sweep < 45 && c > -4; })) { if (sh) L.shiftTravel(sh); return sh; }
  return 0; }
function endShot(t) { const C = END.CUT; return t < C[0] ? [0, t / C[0]] : t < C[1] ? [1, (t - C[0]) / (C[1] - C[0])] : t < C[2] ? [2, (t - C[1]) / (C[2] - C[1])] : [3, Math.min(1, (t - C[2]) / (END.DUR - C[2]))]; }
// 毎コマ（stage5Tick から＝描く前）：空と海を夜明け前 → 夜明けへ、主人公の外の人物と効果を隠す、カメラを終幕の画に保つ
function endTick() {
  const E = S5.end3d, L = window.__slice; if (!E || !L) return;
  const t = E.t0 ? (performance.now() - E.t0) / 1000 : 0; S5.endT = t;
  S5.phase = 'dawn'; S5.storm = 0; S5.eye = 0; S5.rain = 0; S5.dawn = Math.max(S5.dawn, 20); S5.eve = 0.4 * (1 - sm(0.3, 10.5, t));   // 夜明け前（藍が 4 割。人物の輪郭が読める所まで）→ 夜明け
  if (!E.gust && t > END.CUT[1] - 0.2) { E.gust = true; if (R.wind) R.wind.set(0.85); }   // 顔の画の手前で風が戻る（髪・合羽・襷が前へ）
  if (E.gust && t > END.CUT[2] + 1 && E.gust !== 2) { E.gust = 2; if (R.wind) R.wind.set(0.5); }
  for (const c of endOthers(L)) { if (c.root.visible) c.root.visible = false; if (c.cloth && c.cloth.group) c.cloth.group.visible = false; if (c.streamers) c.streamers.forEach((x) => { x.group.visible = false; }); }
  if (R.speedMul !== ENDV) R.speedMul = ENDV;   // ゆっくり滑る（次のコマの流れに効く。戦いの後の combat.js の書き直しより後で書く）
  if (t >= END.CUT[0] && E.sh2 === undefined) E.sh2 = endShiftFor2(L);
  { const rk = (t > END.CUT[1] && t < END.CUT[2]) || t < END.CUT[0] ? 0.3 : 0; if (L.hero.rimT !== rk) L.hero.rimT = rk; }   // 背から追う画と顔の画の間、縁の光（日の出の縁取り）を強める：逆光の背でも人物の輪郭が読める
  if (L.cam.cine !== E.cine) { L.cam.cine = E.cine; L.cam.init = false; }
}
const endOthers = (L) => { const out = new Set([L.enemy, L.corpse, R.enemy, ...Object.values(L.enemies || {})]); out.delete(L.hero); out.delete(undefined); out.delete(null); return [...out].filter((c) => c && c.root && !c.disposed); };
function playEnding3d(done, o) {
  if (S5.ending) return; S5.ending = true;
  const L = window.__slice, ui = document.getElementById('ui');
  const veil = document.createElement('div'); veil.className = 'kz-end3d';
  veil.style.cssText = 'position:fixed;inset:0;z-index:30;background:#16132a;opacity:' + (o.replay ? '0' : '0') + ';transition:opacity .6s ease;touch-action:none';
  document.body.appendChild(veil); veil.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); });   // 下の画面へ触れを通さない
  const E = S5.end3d = { t0: 0, gust: false, cine: null, uiVis: ui ? ui.style.visibility : '' };
  let fin = false, raf = 0, logo = null, titled = false, gone = false, shotI = -1;
  const hv = new THREE.Vector3(); let hd = null, hdT = 0;
  const heroAt = () => { const p = L.hero.root.position, o = { x: p.x, z: -p.z };   // 体の根元（模擬の座標）と、頭（滑りの構えで揺れる。なじませて追う＝顔の画で顔が画から出ない）
    if (L.hero.head) { L.hero.head(hv); L.ride.updateMatrixWorld(); L.ride.worldToLocal(hv); const now = performance.now(), k = hd ? 1 - Math.exp(-Math.min(0.1, (now - hdT) / 1000) * 5) : 1; hdT = now;
      hd = hd || { x: hv.x, y: hv.y, z: -hv.z }; hd.x += (hv.x - hd.x) * k; hd.y += (hv.y - hd.y) * k; hd.z += (-hv.z - hd.z) * k; o.hd = hd; }
    return o; };
  const cine = E.cine = { t: 0, idx: -1, end3d: true, free: true, shots: [{ dur: 9999, pos: [0, 2, -5], look: [0, 2, 40], fov: 50, still: true, track: (u, tt, sh) => {
    const t = S5.endT || 0, [i, v] = endShot(t), s = SHOTS[i](heroAt(), v, t); sh.pos = s.pos; sh.look = s.look; sh.fov = s.fov;
    if (i !== shotI) { shotI = i; L.cam.init = false; } } }] };   // 画の切り替えはなじませずに切る
  const start = () => {   // 覆いが下りた所で：結果の文字・HUD を隠し、倒れた体を隠し、効果を消し、最初の画へ切る
    if (ui) ui.style.visibility = 'hidden';
    try { if (L.clearFx) L.clearFx(); } catch (e) { /* 消せなくても進む */ }
    to3dDawn(); try { L.hero.play('ride'); } catch (e) { /* 構えを変えられなくても進む */ } E.t0 = performance.now();   // 勝ちの構え（両手が腹の前）から、滑りの自然な構え（腕を下ろし、刀は片手に下げる）へ
    S5.endT = 0; endTick(); if (R.wind) R.wind.set(0.12);
    if (R.bus) R.bus.emit('ending', {});   // 音：終幕の曲・吹き返しの風・一度だけの風鈴（audio.js）
    requestAnimationFrame(() => { veil.style.transition = 'opacity 0.6s ease'; veil.style.opacity = '0'; });
    raf = requestAnimationFrame(frame); };
  const end = () => { if (gone) return; gone = true; clearTimeout(watch); document.removeEventListener('visibilitychange', onVis); cancelAnimationFrame(raf); if (logo) { logo.style.transition = 'opacity .9s ease'; logo.style.opacity = '0'; }   // 白は残したまま題字だけ引く（次は読み直し）
    setTimeout(() => { if (logo) logo.remove(); S5.ending = false; let ok = true; try { done && done(); } catch (e) { ok = false; console.error('[stage5] 終幕の後', e); }
      setTimeout(() => { S5.end3d = null; if (L.cam.cine === cine) { L.cam.cine = null; L.cam.init = false; } if (ui) ui.style.visibility = E.uiVis; veil.style.transition = 'opacity 1.2s ease'; veil.style.opacity = '0'; setTimeout(() => veil.remove(), 1300); }, ok ? 2500 : 0); }, 1000); };   // 読み直しに入らなかった時だけ覆いが引く
  const finish = () => { if (fin) return; fin = true; cancelAnimationFrame(raf);
    veil.style.transition = 'none'; veil.style.background = 'rgb(255,244,222)'; veil.style.opacity = '1';   // 白へなじみ切った画のまま止める
    if (titled || o.skip) return end(); titled = true;
    const src = document.querySelector('#splash .logo'); if (src) { logo = src.cloneNode(true); logo.removeAttribute('id');
      logo.style.cssText = 'position:fixed;left:50%;top:50%;height:min(30vh,240px);width:auto;transform:translate(-50%,-50%);z-index:31;fill:#2b2540;filter:none;opacity:0;transition:opacity 1.1s ease;animation:none;pointer-events:none'; document.body.appendChild(logo);
      requestAnimationFrame(() => requestAnimationFrame(() => { if (logo) logo.style.opacity = '1'; })); }
    setTimeout(end, 3100); };   // 1.1 秒で現れて 2 秒置く
  const T0 = performance.now(), lead = o.replay ? 0 : 650;   // 結果の画からは 0.65 秒で覆いを下ろしてから始める（読み直しの時は起動の一枚目が覆いの代わり）
  const watch = setTimeout(() => { if (!fin) finish(); }, (END.DUR + 8) * 1000 + lead);   // rAF が来ない（裏・描けない）時の見張り
  const onVis = () => { if (document.visibilityState === 'visible' && !fin && (performance.now() - T0) / 1000 >= END.DUR + lead / 1000) { if (!E.t0) start(); finish(); } };   // 裏から戻った：終わりの時刻を過ぎていれば先へ
  document.addEventListener('visibilitychange', onVis);
  if (o.skip) veil.addEventListener('pointerdown', () => { if (!fin) finish(); else end(); });
  const frame = () => { try { const t = (performance.now() - E.t0) / 1000, p = t / END.DUR;
      if (p > 0.89) { veil.style.transition = 'none'; veil.style.background = 'rgb(255,244,222)'; veil.style.opacity = String(sm(0.89, 1, p)); }   // 最後の白へのなじみ
      if (t >= END.DUR + 0.2) finish(); } catch (e) { console.error('[stage5] 終幕で例外（次へ進む）', e); finish(); }
    if (!fin) raf = requestAnimationFrame(frame); };
  const XFE = !o.replay && q5.get('trfast') !== '0' && L.XF;   // TR（docs/156 §17）：暗い覆いを下ろさず、クリアの文字を 0.3 秒で薄くし、今の画を写して終幕の最初の画へ 0.8 秒で溶かす（走りの画のまま）。?trfast=0 で前
  if (XFE) { if (ui) { ui.style.transition = 'opacity 0.3s ease'; ui.style.opacity = '0'; } setTimeout(() => { if (fin) return; if (L.XF.st === 'off' && !L.XF.want) L.XF.want = { dur: 0.8, fn: () => { if (!fin) start(); if (ui) { ui.style.opacity = ''; ui.style.transition = ''; } } }; else start(); }, 300); }
  else if (lead) { requestAnimationFrame(() => { veil.style.opacity = '1'; }); setTimeout(() => { if (!fin) start(); }, lead); } else start();
}
function to3dDawn() { S5.phase = 'dawn'; S5.dawn = Math.max(S5.dawn, 20); S5.storm = 0; S5.eye = 0; S5.rain = 0; S5.wave = Math.min(S5.wave, 0.3); if (SEA.rain) SEA.rain.visible = false; }
S5._shots = SHOTS;   // 確かめ用（画の試し）
S5.endNext = () => !!S5.wrapped && R.stages && R.stages.n === 5 && !R.stages.ring;   // main.js のクリアの画が聞く：次が終幕か（docs/156 §17）
S5.playEnding = playEnding;   // 確かめ用（tools/stage5.js）・設定の「終幕を見る」（home.js）
