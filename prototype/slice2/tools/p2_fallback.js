// P2（docs/128 §11）：殻の逃げ道を確かめる。node tools/p2_fallback.js
//   ①前の遊びが道を走っている間に、その WebGL の文脈を失わせる → 殻が行き先（S2）へ読み直す事
//   ②次の遊びが立ち上がらない（ready が来ない）時 → 殻の待ち（短くした 8 秒）で行き先へ読み直す事
const { open, launch } = require('./harness');
const run = async (b, mode) => { const { p, errs } = await open(b, 390, 844, 1, 'stage=1&autostart&bot=human&seed=7&q=high&noteach', { shell: true, live: true }); const pg = p.shellPage;
  await pg.waitForTimeout(3000); if (process.env.DBG) console.error(pg.frames().map((f) => f.url()));
  if (mode === 'timeout') await pg.evaluate(() => { const K = window.KZShell; K.ready = () => {}; const l0 = K.leave; K.leave = (o) => { const r = l0(o); clearTimeout(K.waitT); K.waitT = setTimeout(() => K.fallbackNow('timeout', o.url), 8000); return r; }; });   // 待ちを 8 秒に・ready を止める
  await p.evaluate(() => { try { sessionStorage.setItem('kz.card', '1'); } catch (e) { /* */ } window.RIDE.skFlow.next({ stage: window.RIDE.stages.n }); });
  if (mode === 'ctx') { await pg.waitForTimeout(1500); await pg.evaluate(() => { const f = document.querySelector('iframe:not(.wait)'); const c = f.contentDocument.querySelector('canvas'), gl = c.getContext('webgl2'), x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); else c.dispatchEvent(new Event('webglcontextlost')); }); }
  let url = '', ok = false; for (let i = 0; i < 120; i++) { await pg.waitForTimeout(1000); url = pg.url(); ok = await p.evaluate(() => !!(window.__slice && window.__slice.ready && window.RIDE.stages.n === 2)).catch(() => false); if (ok && /stage=2/.test(url) && await pg.evaluate(() => !window.KZShell.busy).catch(() => false)) break; }
  const log = await pg.evaluate(() => window.KZShell.log).catch(() => null); await pg.close(); return { mode, url: url.replace(/^.*slice2\//, ''), stage2Ready: ok, shellLogAfter: log, errs: errs.filter((e) => !/lose_context|文脈が失われ/.test(e)).slice(0, 3) }; };
(async () => { const b = await launch(); const ONLY = process.argv[2]; const out = []; for (const m of ['ctx', 'timeout']) if (!ONLY || ONLY === m) out.push(await run(b, m)); console.log(JSON.stringify(out)); await b.close(); })();
