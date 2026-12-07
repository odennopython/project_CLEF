// 囲み（多対一、docs/100 §2）を描いて測る：node tools/mob_run.js [stage=4] [mob=3] [seed=7] [shoot=0|30] [limit=240] [q=high]
//   1/60 秒ずつ進め、8 コマに 1 回描いて数える。画に居る相手の数（番＋描いた待ち手）ごとに、描画の数・三角形・相手の絵の MB（共有を重ねない）の最大、GPU の生きたメモリ（gpu_track）、隠れ率（L.occ）。
//   shoot=30：最初に 3 人の囲みが様子見に入ったら、0.5 秒おきに 30 コマ撮る（shots/mob/）。エラーは全部数える。
const { open, launch, SLICE2 } = require('./harness'), { GPU_INIT } = require('./gpu_track'), path = require('path'), fs = require('fs');
(async () => {
  const [stage = '4', mob = '3', seed = '7', shoot = '0', limit = '240', q = 'high'] = process.argv.slice(2), NS = +shoot;
  const b = await launch(); const { p, errs, loadMs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${seed}&stage=${stage}&mob=${mob}&q=${q}&fresh`, { init: GPU_INIT });
  const dir = path.join(SLICE2, 'shots', 'mob'); if (NS) fs.mkdirSync(dir, { recursive: true });
  const by = {}, occ = { 1: [], 2: [], 3: [] }, shots = []; let t = 0, shotAt = -1, nShot = 0, gpuMax = 0, turns = 0, feints = 0, groups = 0, lastEv = 0;
  while (t < +limit) {
    const steps = shotAt >= 0 ? 30 : 8;
    const r = await p.evaluate(([steps, lastEv]) => { const L = window.__slice, C = L.R.combat; let tu = 0, fe = 0, gr = 0;
      for (let i = 0; i < steps; i++) { L.tick(1 / 60, i === steps - 1); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { const e = S.events[lastEv++]; if (e.type === 'turn') tu++; else if (e.type === 'wfeint') fe++; else if (e.type === 'group') gr++; } } }
      const S = C.sim(), m = L.mem(), PR = L.present, ws = S && S.waiters ? S.waiters() : [], cOf = L.R.char.charOf;
      const drawnW = ws.filter((w) => { const c = cOf(w.ei); return c && c.root.visible; }).length, act = L.enemy && L.R.enemy && L.R.enemy.root.visible ? 1 : 0;
      const inF = ws.filter((w) => PR.inFrame(w.x, w.z)).length, actIn = S && PR.inFrame(S.e.x, S.e.z);
      const ui = L.R.state.phase; if ((ui === 'over' || ui === 'clear') && document.querySelector('#ui .res')) { const el = document.querySelector('#ui .res'); if (el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go(); }
      const cost = (root) => { let d = 0, t = 0; const vis = (o) => { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q === root) return true; } return true; }; root.traverse((o) => { if (!(o.isMesh || o.isSkinnedMesh) || !vis(o)) return; const g = o.geometry; if (!g) return; const n = g.index ? g.index.count : g.attributes.position.count; const gr = g.groups && g.groups.length ? g.groups.length : 1; d += Array.isArray(o.material) ? gr : 1; t += Math.round((g.drawRange && isFinite(g.drawRange.count) ? Math.min(n, g.drawRange.count) : n) / 3); }); return [d, t]; };
      const chars = [...new Set([L.R.enemy, L.corpse, ...Object.values(L.enemies)])].filter((c) => c && !c.disposed && c.root.visible), cc = chars.map((c) => [c === L.R.enemy ? 'act' : c.standOn ? 'stand' : 'other', ...cost(c.root)]);
      const corpseVis = !!(L.corpse && !L.corpse.disposed && L.corpse.root.visible && L.corpse !== L.R.enemy);
      let oc = null; if (S && S.G && Math.random() < 0.25) { oc = L.occ(); }
      return { lastEv, tu, fe, gr, info: L.info, uniq: m.enemyUniqueMB, enemyMB: m.enemyAtlasMB, heroMB: m.heroAtlasMB, base: +(m.worldTexMB + m.skyMB + m.shadowMB).toFixed(1), gpu: window.__gpu ? +(window.__gpu.live / 1048576).toFixed(1) : 0,
        n: (S && S.G ? 1 : 0) + drawnW, g: S && S.G ? S.G.mem.filter((w) => w.alive).length : 0, mode: S && S.mode, inF, actIn, ws: ws.length, oc: oc && oc.charPx > 300 ? oc.ratioD : null, cc, corpseVis, phase: ui, ei: S ? S.ei : -1, stand: ws.map((w) => { const c = cOf(w.ei); return c ? !!c.standOn : null; }) };
    }, [steps, lastEv]);
    lastEv = r.lastEv; turns += r.tu; feints += r.fe; groups += r.gr; t += steps / 60; gpuMax = Math.max(gpuMax, r.gpu);
    const k = Math.max(1, r.n), B = by[k] || (by[k] = { frames: 0, calls: 0, tris: 0, uniq: 0, gpu: 0, actOut: 0, wOut: 0, wN: 0, fight: { n: 0, calls: 0, tris: 0 }, part: {} });
    const fightF = /stalk|approach|attack|open|retreat|turn|staggered/.test(r.mode || '') && !r.corpseVis; if (fightF && r.info) { B.fight.n++; B.fight.calls = Math.max(B.fight.calls, r.info.calls); B.fight.tris = Math.max(B.fight.tris, r.info.tris); }
    for (const [kd, d, tr] of r.cc) { const q = B.part[kd] || (B.part[kd] = { d: 0, t: 0 }); q.d = Math.max(q.d, d); q.t = Math.max(q.t, tr); }
    B.frames++; if (r.info) { B.calls = Math.max(B.calls, r.info.calls); B.tris = Math.max(B.tris, r.info.tris); } B.uniq = Math.max(B.uniq, r.uniq); B.gpu = Math.max(B.gpu, r.gpu);
    if (r.g && /stalk|approach|open|retreat|turn|attack/.test(r.mode || '')) { if (!r.actIn) B.actOut++; B.wOut += r.ws - r.inF; B.wN += r.ws; }
    if (r.oc != null && occ[k]) occ[k].push(r.oc);
    if (NS && shotAt < 0 && nShot === 0 && r.g >= 3 && r.mode === 'stalk') shotAt = t;
    if (shotAt >= 0) { const f = `mob_s${stage}_${String(nShot).padStart(2, '0')}_${r.mode}_${r.n}.png`; await p.screenshot({ path: path.join(dir, f) }); shots.push(f); if (++nShot >= NS) shotAt = -2; }
    if (r.phase === 'clear') break;
  }
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? +s[s.length >> 1].toFixed(3) : null; }, p95 = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? +s[Math.floor(s.length * 0.95)].toFixed(3) : null; };
  const out = { stage, mob, seed, q, loadMs, t: +t.toFixed(1), errs: errs.length, errList: errs.slice(0, 8), turns, feints, groups, gpuMaxMB: gpuMax, by, occ: Object.fromEntries(Object.entries(occ).map(([k, a]) => [k, { n: a.length, med: med(a), p95: p95(a), max: a.length ? +Math.max(...a).toFixed(3) : null }])), shots: shots.length };
  fs.writeFileSync(path.join(SLICE2, 'shots', `mob_run_s${stage}_m${mob}_${seed}_${q}.json`), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); await b.close();
})();
