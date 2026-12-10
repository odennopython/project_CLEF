// 人物の元の絵（GLTF の中の png）を作らずに飛ばす直し（js/vrm_skiptex.js）の確かめ（docs/127）。
//   node tools/perf_skipchk.js [stage=1]   ?skiptex=0 と =1 で、人物（主人公・今の相手・4 人目）の全部の材質の program の鍵と defines、絵の口の種類、飛ばした数を比べる
const { open, launch } = require('./harness');
(async () => { const b = await launch(); const res = {};
  for (const q of ['skiptex=0', 'skiptex=1']) { const { p, errs } = await open(b, 195, 422, 1, 'autostart&bot=human&seed=7&q=low&fresh&stage=' + (process.argv[2] || 1) + '&' + q);
    res[q] = await p.evaluate(async () => { const L = window.__slice, R = L.renderer; for (let i = 0; i < 30; i++) L.tick(1 / 60, true); const ks = L.R.combat.CFG.rounds.map((r) => r.key); const e3 = await L.ensureEnemy(ks[3], null, [ks[3]]); await Promise.all([e3._pre, e3.poncho && e3.poncho.ready]);
      const S = (await import('./js/vrm_skiptex.js')).SKIPTEX.stat, out = { stat: S, mats: [], slots: {} };
      for (const C of [L.hero, L.enemy, e3]) { C.root.traverse((o) => { if (!o.material) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { const pr = R.properties.get(m), prog = pr && pr.currentProgram; out.mats.push(C.role + '|' + m.name + '|' + (prog ? prog.cacheKey.length + ':' + prog.cacheKey.slice(0, 40) : 'noprog') + '|' + JSON.stringify(m.defines || {}));
          if (m.uniforms) for (const [k, u] of Object.entries(m.uniforms)) if (u && u.value && u.value.isTexture) { const t = u.value, kind = t.userData.kzSkipped ? 'SKIPPED' : t.isCompressedTexture ? 'ktx2' : t.isCanvasTexture ? 'canvas' : t.image ? 'img' : 'empty'; const key = k + ':' + kind; out.slots[key] = (out.slots[key] || 0) + 1; } } }); }
      out.mats.sort(); return out; });
    res[q].errs = errs.length; await p.close(); }
  const a = res['skiptex=0'], c = res['skiptex=1']; console.log('stat', JSON.stringify(a.stat), JSON.stringify(c.stat)); console.log('slots0', JSON.stringify(a.slots)); console.log('slots1', JSON.stringify(c.slots));
  const diff = a.mats.filter((x, i) => x !== c.mats[i]); console.log('mats', a.mats.length, c.mats.length, 'diff', diff.length, diff.slice(0, 5)); console.log('errs', a.errs, c.errs); await b.close(); })();
