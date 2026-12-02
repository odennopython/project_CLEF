const { open, launch } = require('./harness'); const out = process.argv[2] || '/tmp/claude-0/-home-user-project-clef/ddc361ce-c7be-5fbf-be6c-1404685823b9/scratchpad/SL';
(async () => { const b = await launch(); const { p, errs, loadMs } = await open(b, 960, 540, 1, process.argv[3] || 'autostart');
  console.log('load', loadMs, errs.slice(0, 10));
  const r = await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, false); L.tick(1 / 60, true); return { info: L.info, mem: L.mem(), mode: L.R.combat.debug().mode, z: L.ride.position.z }; }, +(process.argv[4] || 30));
  console.log(JSON.stringify(r)); const t1=Date.now(); await p.evaluate(()=>window.__slice.tick(1/60,true)); console.log("frame ms", Date.now()-t1); await p.screenshot({ path: out + "/smoke.png" }); console.log(errs.slice(0, 10)); await b.close(); })();
