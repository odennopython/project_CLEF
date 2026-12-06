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
import { U, NOON, STAGE2 } from './mat.js';

const R = window.RIDE = window.RIDE || {};
const Q = R.query || new URLSearchParams(location.search);
const W = { level: 0, target: 0, start: 0, steps: 10, tau: 2.5, cloudT: 0, lastTick: 0, log: [], auto: (NOON || STAGE2) && Q.get('windauto') !== '0' };
if (Q.has('wind')) W.start = Math.max(0, Math.min(1, +Q.get('wind') || 0));
W.level = W.target = W.start;
const clamp01 = (v) => Math.max(0, Math.min(1, +v || 0));
const apply = () => {
  U.uWindLvl.value = W.level;
  U.uCloudT.value = W.cloudT;
  U.uHaze.value = NOON ? 1 - smooth(0.06, 0.22, W.level) : 0;   // 陽炎は段 1〜2 で消える（docs/87 §5.1 段 2）
};
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 毎コマ（ambient.js の update から。?noamb で ambient が無い時は、値を書いた時にすぐ当てる）
W.tick = (rdt) => {
  W.lastTick = performance.now();
  if (W.level !== W.target) { const k = 1 - Math.exp(-rdt / (W.tau / 3)); W.level += (W.target - W.level) * k; if (Math.abs(W.target - W.level) < 1e-3) W.level = W.target; }
  W.cloudT += rdt * Math.max(0, (W.level - 0.35) / 0.65);   // 雲の時計：段 4（0.35）を越えてから風に比例（凪＝止まる。雲の影が流れ出すのは段 5、docs/87 §5.1）
  apply();
};
const ticking = () => performance.now() - W.lastTick < 500;
W.set = (v, o = {}) => { const to = clamp01(v); if (to === W.target && !o.instant) return W.target; const from = W.level; W.target = to; if (o.instant || !ticking()) W.level = to; W.log.push({ t: +((R.time && R.time.real) || 0).toFixed(2), from: +from.toFixed(3), to }); apply(); if (R.bus) R.bus.emit('wind', { from, to, step: Math.round(to * W.steps) }); return to; };
W.step = (n = 1) => W.set(W.target + n / W.steps);
W.reset = () => W.set(W.start, { instant: true });
W.get = () => W.level;
R.wind = W;
Object.defineProperty(R, 'windLevel', { get: () => W.level, set: (v) => W.set(v), configurable: true });
if (R.bus) {
  R.bus.on('finisher:resume', (d) => { if (W.auto && d && d.kill) W.step(1); });   // 倒した後の間（とどめの静けさが明ける時）。戦いの最中ではない
  R.bus.on('title', () => { if (W.auto) W.reset(); });                              // タイトル・やり直しで始めの値へ
}
apply();
