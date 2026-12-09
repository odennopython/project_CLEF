// qa_frames.js：ステージを通しながら、大きい瞬間（登場・組の入り・崩し切り・とどめ・勝ち・斬り・弾き）と、画に入る人物の数が変わった後を毎コマ描き、
//   描く回数・三角形の上限越えのコマの中身（scene の上の階層ごと・人物ごと・町）を出す（docs/115）。ほかの時は 8 コマに 1 回描く。
//   node tools/qa_frames.js [stage=4] [seed=7] [LIMIT 秒=600] [足す引数（例 'skills=all'）]   環境 QA_OUT
const fs = require('fs'), path = require('path');
const { open, launch } = require('./harness');
(async () => {
  const stage = process.argv[2] || '4', seed = process.argv[3] || '7', LIMIT = +(process.argv[4] || 600), extra = process.argv[5] || '', OUT = process.env.QA_OUT || path.join(__dirname, '..', 'shots');
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, `stage=${stage}&autostart&bot=human&seed=${seed}&fresh&q=high&noteach${extra ? '&' + extra : ''}`);
  p.on('console', (m) => { if (m.text().startsWith('[qa_frames]')) console.error(m.text()); });   // 途中経過
  await p.evaluate(() => { const L = window.__slice; L._qev = []; L.R.bus.on('k', (e) => { if (e && e.type) L._qev.push(e.type); }); });
  const res = await p.evaluate(async ([LIMIT, ALL]) => {
    const L = window.__slice, R = L.R, CALLS = 145, TRIS = 130000;
    const BIG = ALL ? { arrive: 40, arrived: 40, arriveGo: 40, fightStart: 40, group: 60, kuzushi: 40, issen: 100, finish: 60, victory: 60, iaigiri: 30, cut: 20, parry: 20, perfect: 30 } : { arrive: 40, arrived: 40, arriveGo: 40, fightStart: 40, group: 60 };   // 既定は登場と組の入りだけ毎コマ（ALL=1 で大きい瞬間も。重い）
    const o = { t: 0, frames: 0, drawn: 0, calls: 0, tris: 0, top: { calls: null, tris: null }, over: [], restarts: 0, end: null };
    let left = 0, last = '', since = 0, prevVis = -1, i = 0;
    const visChars = () => [L.hero, R.enemy, L.corpse, ...Object.values(L.enemies || {})].filter((c, k, a) => c && a.indexOf(c) === k && !c.disposed && c.root && c.root.visible);
    const meshCost = (o2) => { const g = o2.geometry; if (!g) return [0, 0]; const k = Array.isArray(o2.material) ? (g.groups.length || 1) : 1; const n = g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0); const inst = o2.isInstancedMesh ? o2.count : 1; return [k, Math.round(n / 3) * inst]; };
    const shownUp = (o2, top) => { for (let x = o2; x; x = x.parent) { if (!x.visible) return false; if (x === top) break; } return true; };
    const detail = () => {   // そのコマの中身（三角形と描く回数は形の数からの見積り。視錐台の外も含む＝上限の比べには L.info を使う）
      const by = {}, chars = [];
      for (const top of L.scene.children) { if (!top.visible) continue; let c = 0, tr = 0, m = 0; top.traverse((x) => { if (!(x.isMesh || x.isSkinnedMesh || x.isPoints || x.isLine || x.isSprite) || !shownUp(x, top)) return; const [k, n] = meshCost(x); c += k; tr += n; m++; }); if (m) { const key = (top.name || top.type) + (by[top.name || top.type] ? '#' + Object.keys(by).length : ''); by[key] = { calls: c, tris: tr, n: m }; } }
      for (const ch of visChars()) { let c = 0, tr = 0; ch.root.traverse((x) => { if (!(x.isMesh || x.isSkinnedMesh) || !shownUp(x, ch.root)) return; const [k, n] = meshCost(x); c += k; tr += n; }); chars.push({ role: ch === L.hero ? 'hero' : ch === L.corpse ? 'corpse' : (ch.role || ch.kind || ch.name || 'enemy'), calls: c, tris: tr }); }
      const cb = L.cityBudget || {}; const S = R.combat.sim();
      return { by, chars, city: cb.D || { calls: cb.calls, tris: cb.tris }, waiters: S && S.waiters ? S.waiters().length : null, fx: L.fx && L.fx.stat ? L.fx.stat : null, mem: (() => { try { const m = L.mem(); return { corpseAtlasMB: m.corpseAtlasMB }; } catch (e) { return null; } })() };
    };
    while (o.t < LIMIT) {
      const vis = visChars().length; if (vis !== prevVis) { if (prevVis >= 0) { left = Math.max(left, 40); last = 'vis' + prevVis + '>' + vis; since = 0; } prevVis = vis; }
      const draw = left > 0 || (i % 8) === 7; i++;
      L.tick(1 / 60, draw); o.t += 1 / 60; o.frames++; if (left > 0) left--; since++;
      for (const e of L._qev.splice(0)) if (BIG[e]) { left = Math.max(left, BIG[e]); last = e; since = 0; }
      const S = R.combat.sim(), ph = R.state.phase;
      if (draw && L.info) {
        o.drawn++; const inf = L.info, ctx = { t: +o.t.toFixed(2), calls: inf.calls, tris: inf.tris, ev: last + '+' + since, ei: S ? S.ei : -1, mode: S && S.mode, phase: ph, vis };
        if (inf.calls > o.calls) { o.calls = inf.calls; o.top.calls = ctx; }
        if (inf.tris > o.tris) { o.tris = inf.tris; o.top.tris = ctx; }
        if (inf.calls > CALLS || inf.tris > TRIS) { o.overN = (o.overN || 0) + 1; if (o.over.length < 12) o.over.push(Object.assign(ctx, { detail: detail() })); }
      }
      if (ph === 'clear') { o.end = ph; break; }
      if (ph === 'over') { const el = document.querySelector('#ui .res'); if (el && el._go && R.time.real - R.ui._resAt > 1.0) { el._go(); o.restarts++; } }
      if (i % 8 === 0) await new Promise((ok) => setTimeout(ok, 0));
      if (i % 3600 === 0) console.log('[qa_frames] t=' + o.t.toFixed(0) + ' drawn=' + o.drawn + ' calls=' + o.calls + ' tris=' + o.tris);
      while (Object.keys(L.building || {}).length > 0) await new Promise((ok) => setTimeout(ok, 50));
    }
    o.t = +o.t.toFixed(1); return o;
  }, [LIMIT, !!process.env.ALL]);
  const out = { stage, seed, extra, ...res, errs: errs.slice(0, 5), pass: !errs.length && !res.overN && !!res.end };
  fs.writeFileSync(path.join(OUT, `qa_frames_${stage}_${seed}${extra ? '_' + extra.replace(/[^a-z0-9]+/gi, '') : ''}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out).slice(0, 3000)); await b.close();
})();
