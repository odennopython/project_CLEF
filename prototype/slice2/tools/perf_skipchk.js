// 人物の元の絵（GLTF の中の png）を作らずに飛ばす直し（js/vrm_skiptex.js）の確かめ（docs/127）。
//   node tools/perf_skipchk.js [stage=1]   ?skiptex=0 と =1 で、人物（主人公・今の相手・4 人目）の全部の材質の program の鍵と defines、絵の口の種類、飛ばした数を比べる
const { open, launch } = require('./harness');
(async () => { const b = await launch(); const res = {};
  const QA = process.env.QA || 'skiptex=0', QB = process.env.QB || 'skiptex=1';   // QA=QB で同じ設定どうし（揺れの床）
  for (const q of [QA, QB]) { const { p, errs } = await open(b, 195, 422, 1, 'autostart&bot=human&seed=7&q=low&fresh&stage=' + (process.argv[2] || 1) + '&' + q);
    res[q === QA && !res.A ? 'A' : 'B'] = await p.evaluate(async () => { const L = window.__slice, R = L.renderer; for (let i = 0; i < 30; i++) L.tick(1 / 60, true); const ks = L.R.combat.CFG.rounds.map((r) => r.key); const e3 = await L.ensureEnemy(ks[3], null, [ks[3]]); await Promise.all([e3._pre, e3.poncho && e3.poncho.ready]);
      const S = (await import('./js/vrm_skiptex.js')).SKIPTEX.stat, out = { stat: S, mats: [], slots: {} };
      out.geo = []; for (const C of [L.hero, L.enemy, e3]) C.root.traverse((o) => { const g = o.geometry; if (!g || !g.attributes || !g.attributes.position) return; let h = 0; const c = g.attributes.color; if (c) for (let i = 0; i < c.array.length; i++) h = (h * 31 + Math.round(c.array[i] * 1e4)) | 0;   /* 形（索引の数・頂点の数）と頂点の色の指紋（代役の色・隠れた肌の削り） */
        out.geo.push(C.role + '|' + o.name + '|' + (g.index ? g.index.count : 0) + '|' + g.attributes.position.count + '|' + h); });
      for (const C of [L.hero, L.enemy, e3]) { C.root.traverse((o) => { if (!o.material) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { const pr = R.properties.get(m), prog = pr && pr.currentProgram; out.mats.push(C.role + '|' + m.name + '|' + (prog ? prog.cacheKey.length + ':' + prog.cacheKey.slice(0, 40) : 'noprog') + '|' + JSON.stringify(m.defines || {}));
          if (m.uniforms) for (const [k, u] of Object.entries(m.uniforms)) if (u && u.value && u.value.isTexture) { const t = u.value, kind = t.userData.kzSkipped ? 'SKIPPED' : t.isCompressedTexture ? 'ktx2' : t.isCanvasTexture ? 'canvas' : t.image ? 'img' : 'empty'; const key = k + ':' + kind; out.slots[key] = (out.slots[key] || 0) + 1; } } }); }
      out.mats.sort(); return out; });
    (res.B || res.A).errs = errs.length; await p.close(); }
  const a = res.A, c = res.B; console.log('stat', JSON.stringify(a.stat), JSON.stringify(c.stat)); console.log('slots0', JSON.stringify(a.slots)); console.log('slots1', JSON.stringify(c.slots));
  const diff = a.mats.filter((x, i) => x !== c.mats[i]); console.log('mats', a.mats.length, c.mats.length, 'diff', diff.length, diff.slice(0, 5)); const gd = a.geo.filter((x, i) => x !== c.geo[i]); console.log('geo', a.geo.length, c.geo.length, 'diff', gd.length, gd.slice(0, 4), c.geo.filter((x, i) => x !== a.geo[i]).slice(0, 4)); console.log('errs', a.errs, c.errs); await b.close(); })();
