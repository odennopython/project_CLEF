// ステージ7 の通しの絵（docs/137 ST7 §21）。node tools/stage7_run.js <名前> [組の並び=2,5,7,10] [戦いに入ってからの秒=3.5] [上限秒=420]
//  bot（BOT＝human）で通し、指定の組の戦いが始まってから決めた秒の所を、遊ぶカメラで撮る。撮る前の 0.5 秒は毎コマ描く（描かないコマが続いた直後の 1 コマは、刀の跡の履歴が飛んで斜めの筋が出る）。
//  出力：shots/run7_<名前>_<組>.jpg と、その時の二人の高さの差（R.terrain.dh()）・相手の高さ（En.hy）
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => {
  const name = process.argv[2] || 'v', sets = (process.argv[3] || '2,5,7,10').split(',').map(Number), AT = +(process.argv[4] || 3.5), LIM = +(process.argv[5] || 420);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=' + (process.env.BOT || 'human') + '&seed=7&q=high&stage=7&fresh' + (process.env.SET ? '&set=' + process.env.SET : ''));
  await p.evaluate(() => { const R = window.__slice.R; window.__r = { set: -1, t0: 0, end: 0 }; R.bus.on('duel:start', (d) => { if (d && d.set !== window.__r.set) { window.__r.set = d.set; window.__r.t0 = R.time.real; } }); R.bus.on('stage:clear', () => { window.__r.end = 1; }); });
  const out = [], done = {}; let t = 0;
  while (t < LIM) {
    const r = await p.evaluate(([sets, AT, done]) => { const L = window.__slice, R = L.R, W = window.__r; let n = 0;
      for (let i = 0; i < 30 && n < 6; i++) { const want = sets.includes(W.set) && !done[W.set] && R.time.real - W.t0 > AT - 0.5; L.tick(1 / 60, want); if (want) n++; if (want && R.time.real - W.t0 >= AT) break; }
      return { set: W.set, dt: R.time.real - W.t0, end: W.end, ph: R.state.phase, t: R.time.real }; }, [sets, AT, done]);
    t = r.t;
    if (sets.includes(r.set) && !done[r.set] && r.dt >= AT) { done[r.set] = 1;
      const info = await p.evaluate(() => { const L = window.__slice, T = L.R.terrain; return { dh: +(T.dh ? T.dh() : 0).toFixed(2), ref: +T.ref.toFixed(2), s: +T.sOf(L.ride.position.z).toFixed(0) }; });
      const f = `run7_${name}_${r.set + 1}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 }); out.push({ f, 組: r.set + 1, ...info }); }
    if (r.end || Object.keys(done).length === sets.length) break;
  }
  console.log(JSON.stringify({ t: +t.toFixed(0), out, errs: errs.slice(0, 5) })); await b.close();
})();
