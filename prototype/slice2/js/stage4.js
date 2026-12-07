// stage4.js：ステージ4「灯の消える街」（再開発の足場と高架・夜の雨と強風。docs/87 §5.4、docs/78 §36）。?stage=4 の時だけ働く。
//   (1) 舞台の小物（buildStage4、world.js が呼ぶ）：高架（街を跨ぐ 2 本。柱は道の縁、床の下に工事灯）・足場（家の正面に組む細い管・板・斜材）・足場のシート（風で大きく膨らんではためく＝mat.js の揺れ kind 8）・
//       更地の仮囲いと骨組みだけのビル（足場とシート、工事灯）・タワークレーン・吊り物（看板・傘・ロープ・旗＝揺れ kind 9 と既存の kind 1）。全部「風で揺れる物」で、風の強さ（R.windLevel）が 0.6〜1 の範囲で動く。
//       形は箱と細い板（新しいテクスチャ 0）、街の部品と同じバッチ（B.p）＝描画回数は増えない。ネオンの袖看板と濡れた路面・水たまりの映り込みは、既存の雨の夜（night.js、区画 'night'）のまま使う（作り直さない）。
//   (2) 進み（stage4Tick。ambient.js が毎コマ呼ぶ）：セットを倒すごとに「停電」が進む（U.uOut：街区＝22m ごとの乱数が進みを超えない街区から、窓・ネオン・街灯が消える。工事灯だけが残る）。
//       稲光（U.uFlash）は、倒した後の「間」にだけ光らせる（予兆と重ねない）。遠雷は R.bus の 's4:flash'（audio.js が拾う）。
//   座標：world.js は最後に道幅を広げる（wideX）。ここでは「広げた後の座標」で形を決め、x を逆に写して入れる（stage1.js・stage2.js と同じ）。道は |x|≤5.6、家の正面は |x|≥5.65。街は 189.8m の周期で繰り返す（z 26 〜 −164）。
import { U, STAGE4 } from './mat.js';

const R = window.RIDE = window.RIDE || {};

// ステージ4は区画を跳ばない：最初から雨の夜（combat.js の rounds の theme を 'night' へ。stage1.js と同じ流儀）
if (STAGE4 && R && R.combat && R.combat.CFG && R.combat.CFG.rounds) for (const rd of R.combat.CFG.rounds) rd.theme = 'night';

// ───────────────────────── 進み（停電・稲光）─────────────────────────
// セット番号（0〜9、ボス＝10）ごとの停電の進み 0〜1（U.uOut の目標）。街区が一つずつ消える。戦いの時間（約 25 秒）かけてなじむ
const OUT_OF = [0.0, 0.0, 0.07, 0.12, 0.2, 0.28, 0.38, 0.5, 0.6, 0.7, 0.9];
const S4 = R.s4 = { set: 0, out: 0, target: 0, flash: 0, nFlash: 0, flashT: -1, flashA: 0, pend: null };
if (STAGE4 && R.bus) {
  R.bus.on('duel:start', (d) => {
    const si = Math.max(0, Math.min(OUT_OF.length - 1, (d && d.set) | 0)); S4.set = si; S4.target = OUT_OF[si];
    if (si === 0) { S4.out = 0; U.uOut.value = 0; }
    else if (d && d.restart) { S4.out = OUT_OF[si - 1] || 0; U.uOut.value = S4.out; }   // 負けて最初からなら、街の灯は全部戻る
  });
  // 稲光の読み（docs/92）：闇の区間だけは、戦いの最中に光らせる＝予兆と同じ時刻（打ちの 0.62 秒前）。光の設定が「切る」なら光らせない（present.js が相手を見せたままにする）
  R.bus.on('mod:flash', () => { const f = R.cfg && R.cfg.motion && R.cfg.motion.flash; if (f === 'off') return; S4.flashT = 0; S4.flashA = f === 'low' ? 0.3 : 0.6; S4.nFlash++; });
  // 倒した後の「間」：稲光を一つ（偶数のセットの後と、ボスの後）。光った 0.3〜1.6 秒後に遠い雷（audio.js）。戦いの最中には光らせない
  R.bus.on('set:clear', (d) => { const k = d && d.set != null ? d.set : S4.set;
    if (k >= 1 && (k % 2 === 1 || (d && d.boss))) S4.pend = { at: 0.9, a: d && d.boss ? 1 : 0.55 + 0.25 * Math.random(), delay: 0.35 + Math.random() * 1.3 + (k < 6 ? 0.5 : 0) }; });
}
// ambient.js が毎コマ呼ぶ
export function stage4Tick(rdt) {
  if (!STAGE4) return;
  S4.out += (S4.target - S4.out) * (1 - Math.exp(-rdt / 7)); if (Math.abs(S4.target - S4.out) < 1e-3) S4.out = S4.target; U.uOut.value = S4.out;
  const P = S4.pend; if (P) { P.at -= rdt; if (P.at <= 0) { S4.pend = null; S4.flashT = 0; S4.flashA = P.a; S4.nFlash++; if (R.bus) R.bus.emit('s4:flash', { a: P.a, delay: P.delay }); } }
  if (S4.flashT >= 0) { const t = S4.flashT += rdt, a = S4.flashA;   // 一度強く光り、少し置いて小さく二度目（稲光のちらつき）
    S4.flash = a * (Math.exp(-t * 9) + (t > 0.16 ? 0.55 * Math.exp(-(t - 0.16) * 11) : 0)); if (t > 1.2) { S4.flashT = -1; S4.flash = 0; } }
  U.uFlash.value = S4.flash;
}

// ───────────────────────── 舞台の小物 ─────────────────────────
export function buildStage4({ B, lots, yards, poles, WH, GL, mulberry, WIDE, card, tree, lights }) {
  const r = mulberry(5150404), stat = { by: {}, scaffold: 0, sheet: 0, site: 0, crane: 0, over: 0, hang: 0, sign: 0, flag: 0, umbrella: 0, rope: 0, lamp: 0, tris0: B.p.i.length / 3, at: { scaffold: [], sheet: [], site: [], crane: [], over: [], sign: [], umbrella: [], rope: [], flag: [] } };
  const inv = (x) => (Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);
  const out = (x) => (Math.abs(x) <= WIDE.band ? x * (WIDE.band + WIDE.add) / WIDE.band : x + Math.sign(x) * WIDE.add);
  const P = (x, y, z) => [inv(x), y, z];
  const box = (x0, y0, z0, x1, y1, z1, col, em = 0) => B.p.box(inv(Math.min(x0, x1)), y0, z0, inv(Math.max(x0, x1)), y1, z1, { all: WH }, col, em);
  const quad2 = (a, b, c, d, col, em = 0, sw) => { B.p.quad(a, b, c, d, WH, col, em, undefined, sw); B.p.quad(b, a, d, c, WH, col.map((v) => v * 0.88), em, undefined, sw && [sw[1], sw[0], sw[3], sw[2]]); };
  const lamp = (kind, x, y, z, keep = true) => { lights.push({ kind, p: [inv(x), y, z], keep }); stat.lamp++; };
  const STEEL = [0.30, 0.31, 0.34], STEEL2 = [0.22, 0.23, 0.26], CONC = [0.34, 0.34, 0.36], CONC2 = [0.26, 0.26, 0.29], WOOD = [0.36, 0.27, 0.17], RUST = [0.34, 0.2, 0.12];
  const T = (k, f) => (...a) => { const n0 = B.p.i.length; const v = f(...a); stat.by[k] = (stat.by[k] || 0) + (B.p.i.length - n0) / 3; return v; };   // 部品ごとの三角形の数（予算の確かめ）

  // 細い管（立つ・横・斜め）。画面で細くなる物は板 2 枚の十字（4 三角形）で足りる
  const pipeV = (x, y0, y1, z, w = 0.05, col = STEEL) => { for (const [dx, dz] of [[w, 0], [0, w]]) B.p.quad(P(x - dx, y0, z - dz), P(x + dx, y0, z + dz), P(x + dx, y1, z + dz), P(x - dx, y1, z - dz), WH, col); };
  const pipeH = (x0, x1, y, z0, z1, w = 0.05, col = STEEL) => { const t = Math.abs(z1 - z0) > Math.abs(x1 - x0);   // 横の管：上面と側面（下から見える面は無視して 2 枚）
    if (t) { B.p.quad(P(x0 - w, y + w, z0), P(x0 + w, y + w, z0), P(x0 + w, y + w, z1), P(x0 - w, y + w, z1), WH, col); B.p.quad(P(x0 - w, y - w, z1), P(x0 - w, y - w, z0), P(x0 - w, y + w, z0), P(x0 - w, y + w, z1), WH, col); B.p.quad(P(x0 + w, y - w, z0), P(x0 + w, y - w, z1), P(x0 + w, y + w, z1), P(x0 + w, y + w, z0), WH, col); }
    else { B.p.quad(P(x0, y + w, z0 - w), P(x1, y + w, z0 - w), P(x1, y + w, z0 + w), P(x0, y + w, z0 + w), WH, col); B.p.quad(P(x0, y - w, z0 + w), P(x1, y - w, z0 + w), P(x1, y + w, z0 + w), P(x0, y + w, z0 + w), WH, col); B.p.quad(P(x1, y - w, z0 - w), P(x0, y - w, z0 - w), P(x0, y + w, z0 - w), P(x1, y + w, z0 - w), WH, col); } };
  const brace = (xa, ya, za, xb, yb, zb, w = 0.035, col = STEEL) => { const dx = zb - za, dz = xa - xb, l = Math.hypot(dx, dz) || 1, nx = dx / l * w, nz = dz / l * w;   // 斜材（壁面と平行な板 1 枚、両面）
    quad2(P(xa - nx, ya, za - nz), P(xa + nx, ya, za + nz), P(xb + nx, yb, zb + nz), P(xb - nx, yb, zb - nz), col); };

  // 揺れるシート（kind 8）：吊り元の上辺（v=0）と横の縁は留まり、中ほどが面の向きの側へ大きく膨らんではためく。face＝+1 なら +x 側（道の左の家の前）、−1 なら −x 側
  //   頂点の s＝[振れの大きさ（m）, 80＋位相（面が −x を向くなら位相に 5 を足す）, 横 0〜1, 上から 0〜1]（mat.js の GLSL_SWAY）
  const sheet = T('sheet', (xp, z0, z1, ytop, hgt, face, col, amp = 0.9, nx = 4, ny = 3, em = 0) => {
    const ph = r() * 4.9 + (face < 0 ? 5 : 0), V = (i, j) => { const u = i / nx, v = j / ny; return { p: P(xp, ytop - hgt * v, z0 + (z1 - z0) * u), s: [amp, 80 + ph, u, v] }; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), V(i, j)], sh = 0.92 + 0.1 * ((i + j) % 2);
      B.p.quad(q[0].p, q[1].p, q[2].p, q[3].p, WH, col.map((c) => c * sh), em, undefined, q.map((o) => o.s));
      B.p.quad(q[1].p, q[0].p, q[3].p, q[2].p, WH, col.map((c) => c * 0.82 * sh), em, undefined, [q[1].s, q[0].s, q[3].s, q[2].s]); }
    stat.sheet++; });
  // 吊り物（kind 9）：吊り元（上辺）から下へ。看板・傘・ロープ・旗が風下へ大きく振れる。s＝[軽さ 0〜1, 90＋位相, 横 0〜1, 吊り元からの距離（m）]。面は x 一定（道を向く）か z 一定
  const hang = T('hang', (xa, ya, za, ux, uz, w, h, nx, ny, col, lite, em = 0) => {
    const ph = r() * 6.2, V = (i, j) => { const u = i / nx, v = j / ny; return { p: P(xa + ux * w * u, ya - h * v, za + uz * w * u), s: [lite, 90 + ph, u, h * v] }; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), V(i, j)];
      B.p.quad(q[0].p, q[1].p, q[2].p, q[3].p, WH, col, em, undefined, q.map((o) => o.s)); B.p.quad(q[1].p, q[0].p, q[3].p, q[2].p, WH, col.map((c) => c * 0.85), em, undefined, [q[1].s, q[0].s, q[3].s, q[2].s]); }
    stat.hang++; });

  // ── 高架（街を跨ぐ 2 本）：床（厚み 1.1m・幅 14m）・欄干・道の縁の橋脚・床下の工事灯。道の上は梁だけ見えるのではなく床で覆う（雨は床の下では当たらない＝見た目だけ） ──
  const OVER = [{ z: -40, w: 14 }, { z: -135, w: 10 }], Y0 = 8.4, Y1 = 9.5;
  for (const o of OVER) { const zc = o.z, a = zc - o.w / 2, b = zc + o.w / 2;
    box(-9.6, Y0, a, 9.6, Y1, b, CONC2);                                       // 床
    box(-9.6, Y1, a, 9.6, Y1 + 0.9, a + 0.28, CONC); box(-9.6, Y1, b - 0.28, 9.6, Y1 + 0.9, b, CONC);   // 欄干
    for (const x of [-3.2, 0, 3.2]) box(x - 0.18, Y0 - 0.7, a + 0.2, x + 0.18, Y0, b - 0.2, CONC);        // 床下の梁（頭の上を横切る）
    for (const s of [-1, 1]) { box(s * 5.2 - 0.6, 0, zc - 1.2, s * 5.2 + 0.6, Y0 - 0.7, zc + 1.2, CONC); box(s * 5.2 - 1.0, Y0 - 0.9, zc - 1.7, s * 5.2 + 1.0, Y0 - 0.5, zc + 1.7, CONC2);   // 橋脚と頭
      box(s * 5.2 - 0.68, 0, zc - 1.28, s * 5.2 + 0.68, 0.35, zc + 1.28, [0.45, 0.4, 0.1]);   // 根巻きの注意色（黄）
      for (const dz of [-1.7, 1.7]) { box(s * 4.55 - 0.1, 0.0, zc + dz - 0.1, s * 4.55 + 0.1, 1.0, zc + dz + 0.1, [0.5, 0.18, 0.1]); box(s * 4.55 - 0.12, 0.7, zc + dz - 0.12, s * 4.55 + 0.12, 0.9, zc + dz + 0.12, [0.7, 0.7, 0.68]); } }   // 三角コーン
    for (const x of [-4.2, -1.4, 1.4, 4.2]) { box(x - 0.35, Y0 - 0.16, zc - 0.14, x + 0.35, Y0 - 0.02, zc + 0.14, [0.9, 0.95, 1.0], 4.2); lamp('work', x, Y0 - 0.3, zc); }   // 床下の工事灯（停電しても消えない）
    stat.over++; stat.at.over.push([0, zc]); }
  const zOver = OVER.map((o) => o.z), nearOver = (z, pad = 0) => OVER.some((o) => Math.abs(o.z - z) < o.w / 2 + 6 + pad);

  // ── 足場とシート：家の正面に組む。ネオンの袖看板を持つ区画（既存の 'neon' の灯り）には組まない（ネオンの映り込みを残す） ──
  const neons = lights.filter((l) => l.kind === 'neon').map((l) => ({ z: l.p[2], s: Math.sign(l.p[0]) }));
  const SHEETS = [[0.18, 0.30, 0.52], [0.34, 0.36, 0.40], [0.46, 0.48, 0.50], [0.16, 0.38, 0.30], [0.55, 0.30, 0.12], [0.22, 0.26, 0.42]];
  const scaff = (s, xFace, z0, z1, hh, withSheet, key) => {
    const xf = xFace - s * 0.95, xb = xFace - s * 0.2, top = hh + 1.6, zs = []; for (let z = z0 + 0.6; z <= z1 - 0.5; z += 2.4) zs.push(z);
    for (const z of zs) { pipeV(xf, 0, top, z); pipeV(xb, 0, top, z); }                         // 立つ管（手前・奥）
    for (let y = 2.0; y <= top; y += 2.0) { pipeH(xf, xf, y, zs[0], zs[zs.length - 1]); pipeH(xb, xb, y, zs[0], zs[zs.length - 1], 0.04);   // 横の管
      if (y < top - 1.0) { const q = [P(xf, y + 0.06, zs[0]), P(xf, y + 0.06, zs[zs.length - 1]), P(xb, y + 0.06, zs[zs.length - 1]), P(xb, y + 0.06, zs[0])]; B.p.quad(q[0], q[1], q[2], q[3], WH, WOOD); } }   // 足場板（床）
    for (let i = 0; i + 1 < zs.length; i += 2) { brace(xf, 0, zs[i], xf, Math.min(top, 4.0), zs[i + 1]); brace(xf, 0, zs[i + 1], xf, Math.min(top, 4.0), zs[i]); }   // 斜材
    if (withSheet) { const c = SHEETS[(r() * SHEETS.length) | 0], pw = Math.max(2.4, (z1 - z0 - 0.4) / Math.ceil((z1 - z0 - 0.4) / 4.2));   // 面の向き：道の側（左の家 s＝−1 は +x、右の家は −x）
      for (let z = z0 + 0.3; z + pw <= z1 - 0.1 + 1e-3; z += pw) { const hgt = Math.max(2.4, Math.min(top - 1.5, hh + 0.4) - 1.5), yt = 1.5 + hgt; sheet(xf - s * 0.02, z + 0.05, z + pw - 0.05, yt, hgt, -s, c, 0.55 + 0.45 * r(), 3, 2);
      } }
    for (const [z, y] of [[z0 + 1.0, 3.2], [(z0 + z1) / 2, top - 0.2], [z1 - 1.0, 3.2]]) { box(xf - s * 0.02 - 0.07, y, z - 0.07, xf - s * 0.02 + 0.07, y + 0.14, z + 0.07, [0.95, 0.97, 1.0], 4.2); lamp('work', xf - s * 0.4, y + 0.1, z); }   // 投光器（3 か所）
    stat.scaffold++; stat.at.scaffold.push([+xf.toFixed(1), +((z0 + z1) / 2).toFixed(1)]); return { xf, top, zs }; };
  const ropes = (xf, s, zs, top) => { for (let k = 0; k < 2; k++) { const z = zs[(r() * zs.length) | 0] + 0.2; hang(xf - s * 0.3, top, z, 0, 1, 0.05, 3.6 + r() * 1.6, 1, 4, [0.1, 0.1, 0.12], 1); stat.rope++; stat.at.rope.push([+xf.toFixed(1), +z.toFixed(1)]); } };   // 足場の上から垂れるロープ（先に重り）
  const lotsAt = (side) => lots.filter((L) => Math.sign(L.xs) === side).sort((a, b) => b.zc - a.zc);
  for (const L of lots) {
    if (L.zc > 24 || L.zc < -160 || nearOver(L.zc, L.w / 2)) continue;
    const s = Math.sign(L.xs), hasNeon = neons.some((n) => n.s === s && Math.abs(n.z - L.zc) < L.w / 2 + 0.5), p = L.kind === 'house' || L.kind === 'glb' ? 0.85 : L.kind === 'apart' ? 0.6 : 0.25;
    if (hasNeon && L.kind !== 'apart' && L.kind !== 'house' && L.kind !== 'glb') continue; if (hasNeon && r() < 0.6) continue; if (r() > p) continue;
    const sc = scaff(s, out(L.xs), L.zc - L.w / 2 + 0.2, L.zc + L.w / 2 - 0.2, L.h, true, L); if (r() < 0.6) ropes(sc.xf, s, sc.zs, sc.top);
    if (r() < 0.55) { const z = L.zc + (r() - 0.5) * (L.w - 3); box(sc.xf - 0.02, sc.top + 0.0, z, sc.xf + 0.02, sc.top + 2.3, z + 0.04, STEEL2); hang(sc.xf - s * 0.0, sc.top + 2.3, z + 0.04, 0, 1, 1.0, 0.62, 3, 1, r() < 0.5 ? [0.1, 0.5, 0.25] : [0.92, 0.92, 0.9], 0.9); stat.flag++; stat.at.flag.push([+sc.xf.toFixed(1), +z.toFixed(1)]); }   // 安全旗（竿の先）
  }

  // ── 更地（家の途切れ）：仮囲いと、骨組みだけのビル（柱・床・足場・シート・工事灯）。クレーンは更地の奥に ──
  const GAP = 8.0;
  for (const s of [-1, 1]) { const ls = lotsAt(s).filter((L) => L.zc <= 24 && L.zc >= -162); let prev = 26;
    const cut = (zA, zB) => { if (zA - zB < GAP) return; const zc = (zA + zB) / 2, w = zA - zB - 0.8; if (nearOver(zc, w / 2 - 6)) return; const xFace = s * 5.75, D = 8.5;
      box(xFace - s * 0.9 - 0.04, 0, zB + 0.4, xFace - s * 0.9 + 0.04, 2.4, zA - 0.4, [0.28, 0.32, 0.36]);                 // 仮囲いの鋼板（道へ 0.9m 出す）
      for (let z = zB + 0.4; z < zA - 0.4; z += 2.4) { box(xFace - s * 0.9 - 0.06, 0, z, xFace - s * 0.9 + 0.06, 2.45, z + 0.08, STEEL2); }
      box(xFace - s * 0.9 - 0.1, 2.4, zB + 0.4, xFace - s * 0.9 + 0.1, 2.46, zA - 0.4, [0.5, 0.5, 0.48]);
      // 骨組み：4 層（床 3.2m）、柱 3 本×奥行 3 列
      const nF = 4, hF = 3.2, xi = xFace + s * 0.3, xo = xFace + s * (D - 0.3);
      for (let f = 1; f <= nF; f++) box(Math.min(xi, xo), f * hF - 0.2, zB + 0.8, Math.max(xi, xo), f * hF, zA - 0.8, CONC);
      const nc = Math.max(2, Math.round((zA - zB - 1.6) / 4.2)); for (let i = 0; i <= nc; i++) for (const x of [xi + s * 0.4, (xi + xo) / 2, xo - s * 0.4]) { const z = zB + 0.9 + (zA - zB - 1.8) * i / nc; box(x - 0.22, 0, z - 0.22, x + 0.22, nF * hF + 1.4, z + 0.22, CONC2); }
      for (let i = 0; i <= nc; i += 1) { const z = zB + 0.9 + (zA - zB - 1.8) * i / nc, x = xi + s * 0.4; box(x - 0.03, nF * hF + 1.4, z - 0.03, x + 0.03, nF * hF + 2.8, z + 0.03, RUST); }   // 突き出した鉄筋
      const sc = scaff(s, xFace, zB + 0.6, zA - 0.6, nF * hF - 1.4, true, null); stat.site++; stat.at.site.push([+xFace.toFixed(1), +zc.toFixed(1)]);
      lamp('work', xFace + s * 2.5, 4.5, zc); lamp('work', xFace + s * 2.5, 10.5, zc + 3); ropes(sc.xf, s, sc.zs, sc.top);
      // クレーン（更地の奥）：マスト 4 本の弦と斜材、ジブ、カウンターウェイト、頂の赤い警告灯
      if (r() < 0.5) crane(s * (xFace + D + 5), zc + (r() - 0.5) * 3, 30 + r() * 4); };
    for (const L of ls) { cut(prev, L.zc + L.w / 2 + 0.6); prev = L.zc - L.w / 2 - 0.6; } cut(prev, -162); }
  function crane(x, z, hgt) { const w = 0.9, bay = 4.0, n = Math.floor(hgt / bay), s = Math.sign(x) || 1;
    for (const [dx, dz] of [[-w, -w], [w, -w], [w, w], [-w, w]]) pipeV(x + dx, 0, n * bay, z + dz, 0.07, [0.62, 0.5, 0.12]);
    for (let i = 0; i < n; i++) { const y0 = i * bay, y1 = y0 + bay; for (const [a, b, c, d] of [[-w, -w, w, -w], [w, -w, w, w]]) { brace(x + a, y0, z + b, x + c, y1, z + d, 0.03, [0.55, 0.45, 0.1]); brace(x + c, y0, z + d, x + a, y1, z + b, 0.03, [0.55, 0.45, 0.1]); } }
    const yt = n * bay; box(x - 1.2, yt, z - 1.2, x + 1.2, yt + 1.4, z + 1.2, [0.5, 0.42, 0.1]);                                    // 運転室
    box(x - s * 18, yt + 1.4, z - 0.12, x + s * 5, yt + 1.7, z + 0.12, [0.55, 0.46, 0.1]); box(x + s * 3, yt + 0.4, z - 0.9, x + s * 6.2, yt + 2.1, z + 0.9, [0.3, 0.3, 0.32]);   // ジブとカウンターウェイト
    for (const dz of [-0.35, 0.35]) box(x - s * 18, yt + 1.7, z + dz - 0.03, x + s * 5, yt + 2.4, z + dz + 0.03, [0.5, 0.42, 0.1]);
    box(x - 0.06, yt + 1.4, z - 0.06, x + 0.06, yt + 4.2, z + 0.06, STEEL); box(x - 0.2, yt + 4.2, z - 0.2, x + 0.2, yt + 4.5, z + 0.2, [1.0, 0.2, 0.15], 4.5); lamp('amber', x, yt + 4.4, z);   // 頂の赤い灯
    stat.crane++; stat.at.crane.push([+x.toFixed(1), +z.toFixed(1)]); }

  // ── 吊り物：袖看板が壊れかけて振れる（片側の鎖が切れた形）・ビニール傘（足場に引っ掛かる）・ロープ ──
  { const picks = lots.filter((L) => L.zc < 22 && L.zc > -158 && !nearOver(L.zc, 3) && L.kind !== 'glb'), want = 14, used = [];
    for (const L of picks) { if (used.length >= want || r() < 0.55 || used.some((q) => Math.abs(q - L.zc) < 8)) continue; used.push(L.zc);
      const s = Math.sign(L.xs), xf = out(L.xs) - s * 1.05, z = L.zc + (r() - 0.5) * (L.w - 3), y = 3.4 + r() * 1.2, col = [[1.0, 0.25, 0.55], [0.3, 0.9, 1.0], [1.0, 0.75, 0.2], [0.4, 1.0, 0.55]][(r() * 4) | 0];
      box(xf - 0.03, y + 0.05, z - 0.5, xf + 0.03, y + 0.09, z + 0.5, STEEL2);                                                              // 腕木
      hang(xf, y + 0.05, z - 0.5, 0, 1, 1.0, 0.55, 3, 2, col.map((v) => v * 0.55), 0.85, 1.6); stat.sign++; stat.at.sign.push([+xf.toFixed(1), +z.toFixed(1)]); }   // 光る看板（発光 1.6：電源の来ている物＝街区の停電で消える）
    for (let i = 0; i < 6; i++) { const L = picks[(r() * picks.length) | 0]; if (!L) continue; const s = Math.sign(L.xs), x = out(L.xs) - s * 1.05, z = L.zc + (r() - 0.5) * (L.w - 3), y = 5.2 + r() * 2.0, col = [[0.1, 0.1, 0.14], [0.55, 0.12, 0.1], [0.12, 0.2, 0.4]][(r() * 3) | 0];
      // 傘：柄の取っ手を足場の管に引っ掛けた、骨の折れた開いた傘（逆さの椀。先が下）。吊り元から一枚の物として振れる（kind 9）
      const rad = 0.5, ph = 90 + r() * 6, N = 8, S = (rr) => [0.9, ph, 0, rr], ya = y - 0.95, yr = y - 0.72;
      for (let k = 0; k < N; k++) { const a0 = k / N * 6.2832, a1 = (k + 1) / N * 6.2832, c = P(x, ya, z), p0 = P(x + Math.cos(a0) * rad, yr, z + Math.sin(a0) * rad), p1 = P(x + Math.cos(a1) * rad, yr, z + Math.sin(a1) * rad);
        B.p.quad(c, p1, p0, c, WH, col, 0, undefined, [S(0.95), S(0.72), S(0.72), S(0.95)]); B.p.quad(c, p0, p1, c, WH, col.map((v) => v * 0.8), 0, undefined, [S(0.95), S(0.72), S(0.72), S(0.95)]); }
      for (const [dx, dz] of [[0.012, 0], [0, 0.012]]) { B.p.quad(P(x - dx, y, z - dz), P(x + dx, y, z + dz), P(x + dx, ya, z + dz), P(x - dx, ya, z - dz), WH, [0.15, 0.15, 0.17], 0, undefined, [[0.9, ph, 0, 0], [0.9, ph, 0, 0], [0.9, ph, 0, 0.95], [0.9, ph, 0, 0.95]]); }   // 柄
      stat.umbrella++; stat.at.umbrella.push([+x.toFixed(1), +z.toFixed(1)]); } }
  stat.tris = B.p.i.length / 3 - stat.tris0;
  return { stat };
}
