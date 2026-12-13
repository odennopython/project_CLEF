// wind_state.js：風の強さ（docs/87 §7.1「世界の法則としての風の強さ」、docs/78 §26）。0〜1 の一つの値で、揺れる物・雲・音を一斉に動かす。
//   読む側：mat.js の uWindLvl（幟・洗濯物・風鈴の短冊・草・木・電線の揺れ）、uCloudT（雲と雲の影の時計＝風が無ければ止まる）、uHaze（逃げ水。風が出ると消える）、
//           sky.js（海の照り返しの砕け・白い波頭）、audio.js（風鈴・風・葉擦れ・蝉の遠のき）、ambient.js（舞う葉）。マフラー（主人公側）は読まない＝要望（docs/78 §27）
//   公開の口（呼ぶ側は main.js・combat.js・present.js を編集せずに使える）：
//     R.windLevel             今の値（読む）／目標の値（書く。0〜1。2.5 秒かけてなじむ）
//     R.wind.set(v, {instant}) 目標を決める（instant＝すぐ）
//     R.wind.step(n=1)        段を n 上げる（1 段＝1/steps。既定 steps=10＝1 ステージ 10 組、docs/87 §5）
//     R.wind.reset()          ステージの始めの値へ（?wind= の値か 0）
//     R.wind.auto             true（既定、?stage=1 の時）：相手を倒した後の「間」（present.js が出す 'finisher:resume' の kill）で 1 段上げる。戦いの最中には変えない（docs/87 §7.1）
//     R.bus 'wind'            値が動き出した時に { from, to, step } を出す（音・画の別担当が拾える）
//   ?wind=0.6 で始めの値を決められる（確かめ用）。?windauto=0 で自動の段上げを切る
//   風の向き（docs/93 §4.3・§7.3 P0-2）：'wind:dir' {dir, along, level}（組の始め。dir＝主人公の進む向き −z に対する追い +1／向かい −1）で、揺れ物・草・雲の影・マフラー・髪が
//     同じ向きへそろう。合図が来ない間は各ステージの元の向き（＝向かい風 dir −1 相当）のまま。'wind:gust' {lead}：lead 秒後に突風（強さを 1.6 秒ほど上乗せ）
//   凪（docs/93 §5.3・§7.3 P0-3）：'nagi' {depth}で、二人の中ほどを中心に半径約 6m の球の中だけ揺れ物と雨の時計を 0.25 秒で止める（空中で止まる。外の街は流れたまま）。
//     'nagi:end' で 0.35 秒かけて戻す。'nagi:end' {why:'cut'}・'cut' {nagi:true}（凪返し）では止めた分を一気に戻し、刃の向き（主人公→相手）へ 0.8 秒押し流す。合図が無ければ何もしない
//     読む側の口：U.uWDir・U.uWDir4（向き）、U.uGust（0〜1）、U.uNagi（中心 xyz・止まり具合 w）、U.uNagiT（球の中の時計）、U.uNagiPush（押す向き xyz・量 w）、U.uCloudOff（雲の流れの積み）
import * as THREE from 'three';
import { U, NOON, STAGE2 } from './mat.js';

const R = window.RIDE = window.RIDE || {};
const Q = R.query || new URLSearchParams(location.search);
const W = { level: 0, target: 0, start: 0, steps: 10, tau: 2.5, cloudT: 0, lastTick: 0, log: [], auto: (NOON || STAGE2) && Q.get('windauto') !== '0' };
if (Q.has('wind')) W.start = Math.max(0, Math.min(1, +Q.get('wind') || 0));
W.level = W.target = W.start;
const clamp01 = (v) => Math.max(0, Math.min(1, +v || 0));
// 向き：既定のベクトル D（ステージの元の向き＝坂の先から手前へ＝見た目は向かい風）。dir ≤ 0（向かい・無し）は既定のまま、dir > 0（追い風）で z を裏返していく（+0.5 で真横、+1 で逆）。
//   模擬は向きの無い組を dir 0 で出す（docs/93 §10：S1 は 0）ので、0 を真横にはしない。D4 はステージ4の雨と吊り物の斜めの風
const D1 = [0.21, 0.978], D4 = [0.62 / Math.hypot(0.62, 0.78), 0.78 / Math.hypot(0.62, 0.78)];
const vecOf = (D, d) => { const f = d <= 0 ? 1 : 1 - 2 * d, x = D[0] * (Math.abs(f) < 0.5 ? 1 + (0.5 - Math.abs(f)) * 6 : 1), z = f * D[1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };   // 真横に近い時は x を強めて長さ 0 を避ける
Object.assign(W, { dir: -1, dirSet: false, v1: D1.slice(), v4: D4.slice(), t1: D1.slice(), t4: D4.slice(), gust: 0, gustAt: -1, clock: 0, cloudOff: [0, 0],
  nagi: 0, nagiOn: false, nagiT: 0, nagiK: 0, push: 0, pushDir: [0, 0, 0], center: [0, 0, 0] });
for (const k of ['uWDir', 'uWDir4']) if (!U[k]) U[k] = { value: new THREE.Vector3() };
if (!U.uGust) U.uGust = { value: 0 }; if (!U.uNagi) U.uNagi = { value: new THREE.Vector4(0, 0, 0, 0) }; if (!U.uNagiT) U.uNagiT = { value: 0 };
if (!U.uNagiPush) U.uNagiPush = { value: new THREE.Vector4(0, 0, 0, 0) }; if (!U.uCloudOff) U.uCloudOff = { value: new THREE.Vector2(0, 0) };
// マフラー・髪へ渡す、世界の向きの風の力 [x, z]：既定の向きからのずれ×強さ（突風込み）と、突風そのものの上乗せ。合図が無ければ 0＝前のマフラーと同じ
//   （マフラーの形はオーナーが詰めた物（docs/78 §27）。既定の向きの風は、走りの向かい風 s.wind として元から入っている）
W.force = () => { const L = Math.min(1, W.level * (1 + 0.45 * W.gust) + 0.08 * W.gust); return [(W.v1[0] - D1[0]) * L + W.v1[0] * W.gust * 0.35, (W.v1[1] - D1[1]) * L + W.v1[1] * W.gust * 0.35]; };
const _c = new THREE.Vector3(), _d = new THREE.Vector3();
const center = () => { const h = R.hero && R.hero.root, e = R.enemy && R.enemy.root; if (!h) return false; h.getWorldPosition(_c);
  if (e && e.visible && e.parent) { e.getWorldPosition(_d); if (_d.distanceTo(_c) < 12) _c.lerp(_d, 0.5); } _c.y += 0.9; W.center = [_c.x, _c.y, _c.z]; return true; };
const apply = () => {
  U.uWindLvl.value = W.level;
  U.uCloudT.value = W.cloudT;
  U.uWDir.value.set(W.v1[0], 0, W.v1[1]); U.uWDir4.value.set(W.v4[0], 0, W.v4[1]); U.uGust.value = W.gust;
  U.uCloudOff.value.set(W.cloudOff[0], W.cloudOff[1]);
  U.uNagi.value.set(W.center[0], W.center[1], W.center[2], W.nagiK); U.uNagiT.value = W.nagiT;
  U.uNagiPush.value.set(W.pushDir[0], W.pushDir[1], W.pushDir[2], W.push);
  U.uHaze.value = NOON ? 1 - smooth(0.06, 0.22, W.level) : 0;   // 陽炎は段 1〜2 で消える（docs/87 §5.1 段 2）
};
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 毎コマ（ambient.js の update から。?noamb で ambient が無い時は、値を書いた時にすぐ当てる）
W.tick = (rdt) => {
  W.lastTick = performance.now();
  if (W.level !== W.target) { const k = 1 - Math.exp(-rdt / (W.tau / 3)); W.level += (W.target - W.level) * k; if (Math.abs(W.target - W.level) < 1e-3) W.level = W.target; }
  const dc = rdt * Math.max(0, (W.level - 0.35) / 0.65); W.cloudT += dc;   // 雲の時計：段 4（0.35）を越えてから風に比例（凪＝止まる。雲の影が流れ出すのは段 5、docs/87 §5.1）
  W.clock += rdt;
  // 向き：組の始めに来るので 1.2 秒でなじませる（戦いの最中には来ない前提。来ても跳ばない）
  const kd = 1 - Math.exp(-rdt / 0.4); for (const [v, t] of [[W.v1, W.t1], [W.v4, W.t4]]) { v[0] += (t[0] - v[0]) * kd; v[1] += (t[1] - v[1]) * kd; const l = Math.hypot(v[0], v[1]) || 1; v[0] /= l; v[1] /= l; }
  // 雲（と雲の影）の流れ：向きが変わっても位置が跳ばないよう、速さ×向きを積む（合図が無ければ uWind × uCloudT と同じ）
  { const u = U.uWind.value, m = Math.hypot(u.x, u.y); const vx = W.dirSet ? W.v1[0] * m : u.x, vz = W.dirSet ? W.v1[1] * m : u.y; W.cloudOff[0] += vx * dc; W.cloudOff[1] += vz * dc; }
  // 突風：予告から lead 秒後に 0.25 秒で立ち、1.4 秒で引く
  if (W.gustAt >= 0) { const g = W.clock - W.gustAt; W.gust = g < 0 ? 0 : g < 0.25 ? g / 0.25 : g < 1.65 ? Math.pow(1 - (g - 0.25) / 1.4, 1.5) : 0; if (g >= 1.65) { W.gust = 0; W.gustAt = -1; } }
  // 凪：球の中の時計は止まり具合に応じて遅れる。戻る時は遅れを早送りで取り戻す（止めていた風が一気に吹き抜ける）
  if (W.nagiOn || W.nagiK > 0) { if (W.nagiOn) center(); const tgt = W.nagiOn ? 1 : 0, tau = W.nagiOn ? 0.25 : W.fast ? 0.12 : 0.35;
    W.nagiK = tgt ? Math.min(1, W.nagiK + rdt / tau) : Math.max(0, W.nagiK - rdt / tau);
    if (W.nagiOn) W.nagiT += rdt * (1 - W.nagiK); else W.nagiT += rdt + (W.clock - W.nagiT) * Math.min(1, rdt / tau * 1.5);
    if (W.nagiK <= 0) { W.nagiT = W.clock; W.fast = false; } } else W.nagiT = W.clock;
  if (W.push > 0) W.push = Math.max(0, W.push - rdt / 0.8);
  apply();
};
const ticking = () => !!(R && R.det) || performance.now() - W.lastTick < 500;   // 検査の決まった進め方（R.det、core.js）では、コマの間の実時間で振る舞いを変えない（用意を待つ間に 0.5 秒空くと、なじませずに一度で変わっていた＝回ごとに mm の差。docs/156 §18）
W.set = (v, o = {}) => { const to = clamp01(v); if (to === W.target && !o.instant) return W.target; const from = W.level; W.target = to; if (o.instant || !ticking()) W.level = to; W.log.push({ t: +((R.time && R.time.real) || 0).toFixed(2), from: +from.toFixed(3), to }); apply(); if (R.bus) R.bus.emit('wind', { from, to, step: Math.round(to * W.steps) }); return to; };
W.step = (n = 1) => W.set(W.target + n / W.steps);
W.reset = () => W.set(W.start, { instant: true });
W.get = () => W.level;
R.wind = W;
Object.defineProperty(R, 'windLevel', { get: () => W.level, set: (v) => W.set(v), configurable: true });
if (R.bus) {
  R.bus.on('finisher:resume', (d) => { if (W.auto && d && d.kill) W.step(1); });   // 倒した後の間（とどめの静けさが明ける時）。戦いの最中ではない
  R.bus.on('title', () => { if (W.auto) W.reset(); W.endNagi(true); });               // タイトル・やり直しで始めの値へ
  R.bus.on('wind:dir', (d) => { if (d && Number.isFinite(+d.dir)) W.setDir(+d.dir); });
  R.bus.on('wind:gust', (d) => { const lead = d && Number.isFinite(+d.lead) ? +d.lead : 0.4; W.gustAt = W.clock + Math.max(0, Math.min(2, lead)); });
  R.bus.on('nagi', (d) => W.startNagi(d && d.depth));
  R.bus.on('nagi:end', (d) => { if (d && d.why === 'cut') W.release(d); else W.endNagi(); });   // combat.js：why＝cut（凪返し）なら刃の向きへ一気に流す（docs/93 §10）
  const cutRel = (d) => { if (W.nagiOn || W.nagiK > 0.05) W.release(d); };
  R.bus.on('cut', (d) => { if (d && d.nagi) cutRel(d); });   // 凪返しの太刀（模擬の 'cut' {nagi:true}）。普通の斬りでは凪は解けない（解くのは模擬の 'nagi:end'）
}
// 受け口（呼ぶ側が bus を使わなくても叩ける）。どれも合図が無ければ呼ばれず、見た目は前のまま
W.setDir = (d) => { W.dir = Math.max(-1, Math.min(1, d)); W.dirSet = true; W.t1 = vecOf(D1, W.dir); W.t4 = vecOf(D4, W.dir); if (!ticking()) { W.v1 = W.t1.slice(); W.v4 = W.t4.slice(); apply(); } };
W.startNagi = (depth) => { if (!center()) return; if (!W.nagiOn && W.nagiK <= 0) W.nagiT = W.clock; W.nagiOn = true; W.nagiDepth = depth || 1; W.fast = false; };
W.endNagi = (now) => { W.nagiOn = false; if (now) { W.nagiK = 0; W.nagiT = W.clock; W.push = 0; apply(); } };
W.release = (d) => { const h = R.hero && R.hero.root, e = R.enemy && R.enemy.root; let x = W.v1[0], z = W.v1[1];
  if (d && d.dir && Number.isFinite(d.dir.x)) { x = d.dir.x; z = d.dir.z; } else if (h && e) { h.getWorldPosition(_c); e.getWorldPosition(_d); x = _d.x - _c.x; z = _d.z - _c.z; }   // 刃の向き＝主人公から相手へ（模擬に向きが無い時）
  const l = Math.hypot(x, z); if (l > 1e-4) W.pushDir = [x / l, 0.15, z / l]; W.push = 1; W.nagiOn = false; W.fast = true; };
apply();
