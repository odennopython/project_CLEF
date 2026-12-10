// GA：forge_show.js の 3D の 1 コマを撮る（寄りの絵の確かめ）。node tools/ga_still.js <印> <刀の id> '<場面の値 JSON>' [t]
//   場面の値：{ heat, heatCol, fire, head, hamA, cam:[x,y,z], look:[x,y,z], anvil }
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'still', ID = process.argv[3] || 'yamadachi', T = +(process.argv[5] || 1);
const PH = Object.assign({ heat: 0, fire: 0.8, head: 0.45, hamA: 1, cam: [0.95, 0.06, 0.32], look: [0.62, -0.02, 0], anvil: 0 }, JSON.parse(process.argv[4] || '{}'));
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, 'q=low&seed=7', { live: true }); await p.waitForTimeout(2000);
  const r = await p.evaluate(([ID, PH, T]) => { const L = window.__slice; L.tick = () => {}; document.querySelectorAll('#ui, .kz-home').forEach((e) => { e.style.visibility = 'hidden'; });
    const st = window.RIDE.forgeShow.stage(window.RIDE.swords.get(ID)); window.RIDE.forgeShow.render(st, PH, T); return { len: st.B.len, newFS: st.blade.material.fragmentShader.includes('dot(N, V) < 0.0'), key: st.blade.material.fragmentShader.includes('* 1.2 + pow'), prog: (() => { const r = window.__slice.renderer; const pr = r.info.programs; return pr ? pr.length : -1; })() }; }, [ID, PH, T]);
  await p.waitForTimeout(200); const OUT = path.join(SLICE2, 'shots', 'ga'); fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: path.join(OUT, `${TAG}.png`) }); console.log(JSON.stringify({ tag: TAG, r, errs: errs.slice(0, 3) })); await b.close(); })();
