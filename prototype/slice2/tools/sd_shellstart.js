// sd_shellstart.js（音の担当 SD、docs/170 §3.2・§6.3）：殻の中で、ホームから別のステージの iframe へ移った時、最初の触れなしに音が鳴り始めるかを測る。
//   node tools/sd_shellstart.js [mix]   （mix＝1 か 2。既定 2）
//   流れ：殻（shell.html）でホームを開く → ホームの iframe に 1 回触れる（ここで殻の文脈ができる）→ R.home.leaveTo で S3 へ → 新しい iframe で、触れないまま
//         文脈・曲・床・出口の大きさを 0.5 秒ごとに見る。普段の自動再生の決まり（触れが要る）で開く。
const { open } = require('./harness');
const mix = process.argv[2] || '2';
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const { p, errs } = await open(b, 390, 844, 1, 'mix=' + mix + '&q=low', { shell: true, live: true });
  const sh = p.shellPage;
  await p.waitForTimeout(2000);
  await sh.mouse.click(195, 300);   // ホームの iframe への触れ（殻の上の座標＝iframe の中）
  await p.waitForTimeout(1500);
  const before = await p.evaluate(() => { const A = window.RIDE.audio; return { ctx: A.ctx ? A.ctx.state : null, shared: !!(window.parent.KZShell.audio && window.parent.KZShell.audio.ctx), mix: A.mix }; });
  await p.evaluate(() => window.RIDE.home.leaveTo('index.html?stage=3&q=low&mix=' + window.RIDE.audio.mix, 3));
  const t0 = Date.now(), rows = [];
  for (let i = 0; i < 60; i++) {
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const A = window.RIDE && window.RIDE.audio, R = window.RIDE; if (!A) return null; const d = A._debug ? A._debug() : {}; return { st: R.state && R.state.phase, stage: new URLSearchParams(location.search).get('stage'), ctx: A.ctx ? A.ctx.state : null, auto: !!A.shAuto, track: d.track, deck: A._deck ? A._deck() : null, beds: d.beds }; }).catch(() => null);
    rows.push(Object.assign({ t: +((Date.now() - t0) / 1000).toFixed(1) }, r || {}));
    if (r && r.stage === '3' && r.deck && r.deck.t > 2) break;
  }
  const first = rows.find((r) => r.stage === '3'), sounding = rows.find((r) => r.stage === '3' && r.deck && !r.deck.paused && r.deck.t > 0);
  console.log(JSON.stringify({ mix, before, firstS3: first, sounding, last: rows[rows.length - 1], errs: errs.filter((e) => !/ScriptProcessor/.test(e)).slice(0, 5) }, null, 1));
  await b.close();
})();
