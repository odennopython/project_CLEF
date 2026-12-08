// 描く量の内訳（docs/01 2026-12-07 の 4：S4 は一対一でも上限を越える、の原因の切り分け）：node tools/budget_probe.js [stage=4] [mob=0] [seed=7] [limit=110] [q=high]
//   戦いのコマ（様子見〜差）ごとに、全体（L.info）・雨の夜の映り込みの描画（night.pre）・街の塊（本描き、L.cityBudget）・後処理の描画（post.render − 本描き）に分け、全体が一番多いコマの内訳を出す。
//   環境変数 Q で問いを足す（例 nobudget＝描く量の上限の手を切る）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => {
  const [stage = '4', mob = '0', seed = '7', limit = '110', q = 'high'] = process.argv.slice(2);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${seed}&stage=${stage}&mob=${mob}&q=${q}&fresh${process.env.Q ? '&' + process.env.Q : ''}`);
  let t = 0; const top = { calls: null, tris: null }, n = { f: 0 };
  while (t < +limit) {
    const r = await p.evaluate(() => { const L = window.__slice, C = L.R.combat; for (let i = 0; i < 8; i++) L.tick(1 / 60, i === 7); const S = C.sim(), ui = L.R.state.phase;
      if ((ui === 'over' || ui === 'clear') && document.querySelector('#ui .res')) { const el = document.querySelector('#ui .res'); if (el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go(); }
      const fight = S && /stalk|approach|attack|open|retreat|turn|staggered/.test(S.mode) && !(L.corpse && !L.corpse.disposed && L.corpse.root.visible && L.corpse !== L.R.enemy);
      if (!fight || !L.info) return { fight: false, phase: ui };
      const R = L.renderer, I = R.info, sc = L.scene, cam = L.camera; let mir = { calls: 0, tris: 0 };
      if (L.night && L.R.state && document.body && L.U && L.night.pre && !L.noMirror && L.mem().theme === 'night') { I.reset(); L.night.pre(sc, cam); mir = { calls: I.render.calls, tris: I.render.triangles }; }
      I.reset(); R.setRenderTarget(null); R.render(sc, cam); const main = { calls: I.render.calls, tris: I.render.triangles };
      const cb = L.cityBudget || {}; let chars = { calls: 0, tris: 0 }; const roots = [L.hero, L.R.enemy, ...Object.values(L.enemies || {})].filter((c, i, a) => c && a.indexOf(c) === i && !c.disposed && c.root.visible);
      for (const c of roots) c.root.traverse((o) => { if (!(o.isMesh || o.isSkinnedMesh)) return; for (let x = o; x; x = x.parent) { if (!x.visible) return; if (x === c.root) break; } const g = o.geometry; const k = Array.isArray(o.material) ? (g.groups.length || 1) : 1; chars.calls += k; chars.tris += Math.round((g.index ? g.index.count : g.attributes.position.count) / 3) * (Array.isArray(o.material) ? 1 : 1); });
      return { fight: true, info: L.info, mir, main, city: { calls: cb.calls, tris: cb.tris, cut: cb.cut }, chars, mode: S.mode, phase: ui };
    });
    t += 8 / 60; if (r.phase === 'clear') break; if (!r.fight) continue; n.f++;
    if (!top.calls || r.info.calls > top.calls.info.calls) top.calls = Object.assign({ t: +t.toFixed(1) }, r);
    if (!top.tris || r.info.tris > top.tris.info.tris) top.tris = Object.assign({ t: +t.toFixed(1) }, r);
  }
  const out = { stage, mob, q, Q: process.env.Q || '', frames: n.f, errs: errs.length, errList: errs.slice(0, 5), top };
  fs.writeFileSync(path.join(SLICE2, 'shots', `budget_probe_s${stage}_m${mob}_${q}${process.env.Q ? '_' + process.env.Q.replace(/[^a-z0-9]+/gi, '') : ''}.json`), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); await b.close();
})();
