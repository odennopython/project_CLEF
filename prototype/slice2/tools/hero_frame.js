// 戦いの既定の画で、主人公の体（骨の箱）が画の端から 8% を割る割合を測る（統括 2026-12-11、docs/137 §8.16）。node tools/hero_frame.js <stage> [maxSec=240] [seed=7]
//   bot human で通し、0.25 秒ごとに描いて、主人公の骨の位置の画の上の箱の端からの余白を出す。決めの画（cam.cine）・勝ちの後・とどめ・負け・登場の前（title/intro）は除く。
//   出力（JSON）：標本の数、8% を割った割合、模擬の状態（S.mode）ごとの数と割合、最小の余白
const { open, launch } = require('./harness');
(async () => { const st = process.argv[2] || '1', maxSec = +(process.argv[3] || 240), seed = process.argv[4] || '7', TH = +(process.env.TH || 0.08);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${seed}&q=high&stage=${st}${process.env.X || ''}`);
  await p.evaluate(() => { const L = window.__slice; L.tick(1 / 60, false); window.__hf = { n: 0, low: 0, byMode: {}, min: 9, minAt: null, t: 0 }; });
  for (let t = 0; t < maxSec; t += 0.25) {
    const done = await p.evaluate((TH) => { const L = window.__slice, R = L.R, H = window.__hf;
      for (let i = 0; i < 14; i++) { L.tick(1 / 60, false); H.t += 1 / 60; } L.tick(1 / 60, true); H.t += 1 / 60;
      const el = document.querySelector('#ui .res'); if (R.state.phase === 'over' && el && el._go && R.time.real - R.ui._resAt > 1.0) el._go();
      if (R.state.phase === 'clear') return true;
      const S = R.combat.sim && R.combat.sim(); if (!S || R.state.phase !== 'duel' || (L.cam && L.cam.cine) || ['victory', 'falling', 'defeat', 'title', 'intro'].includes(S.mode)) return false;
      const cam = L.camera, V = L.THREE.Vector3, bp = []; L.hero.root.updateMatrixWorld(true); L.hero.root.traverse((o) => { if (o.isBone) { const w = new V(); o.getWorldPosition(w); w.project(cam); bp.push([w.x * 0.5 + 0.5, 0.5 - w.y * 0.5]); } });
      if (!bp.length) return false; const m = Math.min(Math.min(...bp.map((q) => q[0])), Math.min(...bp.map((q) => q[1])), 1 - Math.max(...bp.map((q) => q[0])), 1 - Math.max(...bp.map((q) => q[1])));
      const k = S.mode + (S.mode === 'attack' && S.action && S.action.move && S.action.move.rush ? ':rush' : ''), bm = H.byMode[k] = H.byMode[k] || { n: 0, low: 0 }; H.n++; bm.n++; if (m < TH) { H.low++; bm.low++; } if (m < H.min) { H.min = m; H.minAt = { t: +H.t.toFixed(1), mode: k, dz: +(S.e.z - S.p.z).toFixed(1), dx: +(S.e.x - S.p.x).toFixed(1) }; }
      return false; }, TH);
    if (done) break; }
  const r = await p.evaluate(() => window.__hf); const byMode = {}; for (const k in r.byMode) byMode[k] = { n: r.byMode[k].n, low: r.byMode[k].low, pct: +(100 * r.byMode[k].low / r.byMode[k].n).toFixed(1) };
  console.log(JSON.stringify({ stage: st, n: r.n, low: r.low, pct: +(100 * r.low / Math.max(1, r.n)).toFixed(1), min: +r.min.toFixed(3), minAt: r.minAt, byMode, simT: +r.t.toFixed(0), errs: errs.length }));
  await b.close(); })();
