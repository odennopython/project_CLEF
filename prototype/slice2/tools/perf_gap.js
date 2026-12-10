// 戦いの間の走りの長さ（docs/127 §3.14・§5.3）：勝った時（victory）から、次の相手が着いて構える（intro）までの遊びの秒を、ステージの通しで数える。
//   node tools/perf_gap.js [stage=1] [game秒=上限 900]   環境変数 Q（足す問い。例 'perf=0'・'prebuild=fight'）、CPU（遅くする倍、既定 4）、DRAW（何コマに 1 回描くか、既定 4）
//   ・A（倒れる画の後の走りで作る）は、作り終えるまで登場が待つ＝走りが延びる。その延びを、前（?perf=0）・B のみ・C で比べる。
//   ・時計は遊びの時間（1 コマ 1/60 秒で回す）。組み立ての重さは CPU を遅くした実時間で決まるので、作りに掛かるコマ数は機械の重さで変わる（目安）。
//   ・出力：shots/perf/gap_s<stage><名>.json（継ぎ目ごとの {ei, win, intro, gap}、合計、RUN.log）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const ST = process.argv[2] || '1', LIMIT = +(process.argv[3] || 900), CPU = +(process.env.CPU || 4), DRAW = +(process.env.DRAW || 4), Q = process.env.Q || '';
const OUT = path.join(SLICE2, 'shots', 'perf'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await launch(); const { p, errs } = await open(b, 195, 422, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}${Q ? '&' + Q : ''}`);
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const res = await p.evaluate(async ({ LIMIT, DRAW }) => {
    const L = window.__slice, R = L.R, out = { gaps: [], end: 'limit' }; let prev = null, win = null, k = 0;
    const yieldT = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
    while (R.time.real < LIMIT) {
      L.tick(1 / 60, k++ % DRAW === 0); await yieldT();
      const S = R.combat.sim(), m = S && S.mode, t = +R.time.real.toFixed(2);
      if (m === 'victory' && prev !== 'victory') win = { ei: S.ei, t };
      if (m === 'intro' && prev !== 'intro' && win) { out.gaps.push({ ei: win.ei, win: win.t, intro: t, gap: +(t - win.t).toFixed(2) }); win = null; }
      if (m === 'defeat' && prev !== 'defeat') out.gaps.push({ defeat: S.ei, t });
      prev = m; if (R.state.phase === 'clear') { out.end = 'clear'; break; }
    }
    out.t = +R.time.real.toFixed(1); out.run = L.RUN && { mode: L.RUN.mode, fb: L.RUN.fb, log: L.RUN.log };
    return out; }, { LIMIT, DRAW });
  const gs = res.gaps.filter((g) => g.gap !== undefined); res.sum = +gs.reduce((a, g) => a + g.gap, 0).toFixed(2); res.n = gs.length; res.errs = errs;
  const name = Q.replace(/\W/g, '') || 'def'; fs.writeFileSync(path.join(OUT, `gap_s${ST}_${name}.json`), JSON.stringify(res, null, 1));
  console.log(JSON.stringify({ stage: ST, q: Q, end: res.end, t: res.t, n: res.n, sum: res.sum, gaps: gs.map((g) => g.gap), run: res.run, errs: errs.length }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
