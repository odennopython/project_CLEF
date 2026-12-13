// budget.js：重い組み立てを、1 コマにつき決まった ms（時間の予算）だけ進める道具（docs/127 P1 の 3 周目）。
//   使い方：組み立ての async 関数の中で `await step()` を細かく置く。そのコマで使った時間が予算（既定 5ms）を越えていたら、次のコマまで待つ。
//   コマの区切りは main.js の L.tick が frame() で知らせる。コマが回っていない間（読み込み・タイトルの前）は待たない（task を区切るだけ。殻の中で次の遊びを読む時は、前の遊びの道のコマがその間に回る）。
//   ?perf=0 で切る（待たない）。?budget=<ms> で予算を変える（確かめ用）。
const QS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
export const BUDGET = { on: !(QS && QS.get('perf') === '0'), ms: QS && QS.has('budget') ? +QS.get('budget') : 5, t0: 0, lastFrame: 0, frames: 0, waits: [], waited: 0, maxSlice: 0 };
const B = BUDGET;
// コマの頭（L.tick）で呼ぶ：前のコマで待っていた組み立てを、このコマを描いた後（次の task）に放す
export function frame() {
  B.frames++; B.lastFrame = performance.now(); B.t0 = 0;
  if (B.waits.length) { const w = B.waits; B.waits = []; setTimeout(() => { B.t0 = performance.now(); for (const f of w) f(); }, 0); }
}
// 区切り：予算を越えていれば次のコマまで待つ。コマが 100ms 以上来ていない時（読み込みの中など）は、task を区切るだけ
export function step() {
  if (!B.on || (typeof window !== 'undefined' && window.RIDE && window.RIDE.det)) return null; const now = performance.now();   // R.det（検査の決まった進め方、core.js）：コマで切らない
  if (!B.t0) { B.t0 = now; return null; }
  const used = now - B.t0; if (used > B.maxSlice) B.maxSlice = used; if (used < B.ms) return null;
  B.waited++;
  if (now - B.lastFrame > 100) return new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => { B.t0 = performance.now(); r(); }; ch.port2.postMessage(0); });   // コマが来ていない（読み込みの中・殻の裏で次の遊びを読む間）：task を区切るだけ（setTimeout は入れ子で 4ms 待たされるので MessageChannel）
  return new Promise((r) => B.waits.push(r));
}
