// 高低差のステージを bot で通し、拍合わせを測る（docs/137 §2.5）。node tools/terrain_run.js [stage=6] [bot=human] [seed=7] [maxSec=420]
//   段（steps）を越えた時に戦いの最中だったか、組ごとの流れの倍の最小・帯の終わりを越えた量、宙の回数、着地の速さ、クリアまでの秒を出す
const { open, launch } = require('./harness');
(async () => { const st = process.argv[2] || '6', bot = process.argv[3] || 'human', seed = process.argv[4] || '7', maxSec = +(process.argv[5] || 420);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${bot}&seed=${seed}&q=low&stage=${st}`);
  const r = await p.evaluate((maxSec) => { const L = window.__slice, T = L.R.terrain, R = L.R; const log = { steps: [], sets: {}, air: 0, land: [], clear: null, over: 0 };
    let inFight = false, set = -1; R.bus.on('duel:start', (d) => { inFight = true; set = d.set; }); R.bus.on('set:clear', () => { inFight = false; }); R.bus.on('terrain:land', (d) => log.land.push(+d.v.toFixed(2)));
    L.tick(1 / 60, false); let prevS = T.sOf(R.roll.z), wasAir = false; const N = Math.round(maxSec * 60);
    for (let i = 0; i < N; i++) { L.tick(1 / 60, i % 8 === 0); const s = T.sOf(R.roll.z);
      for (const x of T.steps) if (prevS < x.s && s >= x.s) log.steps.push({ s: +x.s.toFixed(0), dh: x.dh, fight: inFight && R.state.phase !== 'clear', set, t: +(i / 60).toFixed(1) });
      const k = log.sets[set] = log.sets[set] || { kMin: 9, kMax: 0, over: 0 }; k.kMin = Math.min(k.kMin, T.flow.k); k.kMax = Math.max(k.kMax, T.flow.k); const bd = T.bands[Math.max(0, set)]; if (inFight && bd) k.over = Math.max(k.over, +(s - bd.b).toFixed(1));
      if (T.body.air && !wasAir) log.air++; wasAir = T.body.air; prevS = s;
      if (R.state.phase === 'clear' && !log.clear) { log.clear = +(i / 60).toFixed(1); break; } if (R.state.phase === 'over') log.over++; }
    for (const k in log.sets) { log.sets[k].kMin = +log.sets[k].kMin.toFixed(2); log.sets[k].kMax = +log.sets[k].kMax.toFixed(2); }
    log.sEnd = +T.sOf(R.roll.z).toFixed(0); return log; }, maxSec);
  console.log(JSON.stringify(r)); console.log('errs', errs.slice(0, 5)); await b.close(); })();
