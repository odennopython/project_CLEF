// 画素の比べ（docs/137 §8.5）：ステージを同じ条件で撮る。node tools/pixel_same.js <slice2 の場所> <出力の場所> [stages=1,2,3,4,5] [秒=5]
//   条件：Math.random・performance.now・Date.now を決まった値にする（addInitScript）。?autostart&bot=human&seed=7&q=high&fresh&stage=n、390×844・倍率 1。
//   L.tick(1/60) を 秒×60 回（最後の 1 回だけ描く）。撮る前に canvas 以外の DOM を隠す（一時停止のボタン・輪など UI の時計で揺れる物を外す）。
//   環境変数 Q で URL に足す（例 Q=moves=0：EB の型の表を読まない旧の挙動）。比べる：main の写し（git worktree）と自分の版をそれぞれ撮り、python3 tools/pixel_cmp.py <A> <B> で差の画素数と枠を出す
const path = require('path'); const dir = path.resolve(process.argv[2] || path.join(__dirname, '..')), outd = path.resolve(process.argv[3] || '.'), st = (process.argv[4] || '1,2,3,4,5').split(','), sec = +(process.argv[5] || 5);
const { open, launch } = require(path.join(dir, 'tools', 'harness'));
const init = `(() => { let s = 12345; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const t0 = 1000; let k = 0; performance.now = () => t0 + (k += 0.001); Date.now = () => 1765000000000 + Math.floor(k); })();`;
(async () => { require('fs').mkdirSync(outd, { recursive: true }); const b = await launch(); const res = {};
  for (const n of st) { const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=high&fresh&stage=' + n + (process.env.Q ? '&' + process.env.Q : ''), { init });
    const r = await p.evaluate((sec) => { const L = window.__slice; const N = Math.round(sec * 60); for (let i = 0; i < N; i++) L.tick(1 / 60, i === N - 1); return { calls: L.info.calls, tris: L.info.tris, z: L.R.roll.z }; }, sec);
    await p.evaluate(() => { const c = document.querySelector('canvas'); for (const e of document.body.querySelectorAll('*')) if (e !== c && !e.contains(c)) e.style.visibility = 'hidden'; });
    await p.screenshot({ path: path.join(outd, 's' + n + '.png') }); res[n] = Object.assign(r, { errs: errs.length }); await p.close(); }
  console.log(JSON.stringify(res)); await b.close(); })();
