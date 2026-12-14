// 修練の戦いの種（docs/154 §30 (a)、docs/149 §22）：ホームから技の一覧→試す で修練へ入り（qa_regress の enterDojo と同じ道）、URL の seed が修練へ引き継がれるか、木人の初めの打ちが 2 回で同じかを見る。
// node tools/dj_seed.js [回数=2] [技=kuzushi]
const Q = require('./qa_lib.js');
const N = +(process.argv[2] || 2), TECH = process.argv[3] || 'kuzushi';
(async () => { const b = await Q.launch(), out = [];
  for (let i = 0; i < N; i++) { const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } }), Q.META()) }   /* qa_regress の ALL と同じ */); const p = r.p; await Q.wait(p, 1500);
    await Q.tapSel(r, '.kz-home .ent', ['技', '修練']); await Q.wait(p, 1200);
    await p.evaluate((id) => { const t = document.querySelector('.kz-dojo .tile.t-' + id); if (t) t.scrollIntoView({ block: 'center' }); }, TECH); await Q.tapSel(r, '.kz-dojo .tile.t-' + TECH, null); await Q.wait(p, 500);
    await Q.tapSel(r, '.kz-dojo .go', null); await Q.wait(p, 2500); await Q.waitReady(p);
    const x = await p.evaluate(() => { const L = window.__slice, S0 = L.R.combat.sim(), names = [], seen = new Set(); let t = 0;
      for (let k = 0; k < 60 * 40 && names.length < 3; k++) { L.tick(1 / 60, false); t++; const S = L.R.combat.sim(), a = S && S.action; if (a && !seen.has(a)) { seen.add(a); names.push(a.name + '@' + S.gt.toFixed(2)); } }
      return { url: location.search.replace(/&?manual/, ''), seed: new URLSearchParams(location.search).get('seed'), simSeed: S0 && S0.seed, first: names }; });
    out.push(x); console.log(i + 1, JSON.stringify(x), 'errs=' + r.errs.length); await p.context().close(); }
  console.log('same', out.every((o) => JSON.stringify(o.first) === JSON.stringify(out[0].first)));
  await b.close(); })();
