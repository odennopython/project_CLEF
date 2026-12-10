// 測りの道具（node -r tools/det_clock.js tools/curve_bot.js …）：Math.random・Date.now・performance.now を決まった値にする。curve_bot は ?seed の無い所（囲みの人数など）で Date.now を使うので、同じ種でも走るたびに数が変わる。前と後の比べ（docs/137 §2.8）に使う
let s = 987654321; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
Date.now = () => 1765000000000; const _pn = { t: 0 }; if (global.performance) { try { Object.defineProperty(global.performance, 'now', { value: () => (_pn.t += 0.01) }); } catch (e) {} }
