// 囲み（多対一、docs/100 §2）を描いて測る：node tools/mob_run.js [stage=4] [mob=3] [seed=7] [shoot=0|30] [limit=240] [q=high]
//   1/60 秒ずつ進め、8 コマに 1 回描いて数える。画に居る相手の数（番＋描いた待ち手）ごとに、描画の数・三角形・相手の絵の MB（共有を重ねない）の最大、GPU の生きたメモリ（gpu_track）、隠れ率（L.occ）。
//   塞ぎ（L.block）：描いたコマごとに、主人公より手前の街の物が画面に占める割合。0.5 以上のコマを数える（blk.over）。環境変数 Q＝足す問い（例 nocut）、TAG＝撮る所と出力の名の後ろ。
//   shoot=30：最初に 3 人の囲みが様子見に入ったら、0.5 秒おきに 30 コマ撮る（shots/mob/）。エラーは全部数える。
const { open, launch, SLICE2 } = require('./harness'), { GPU_INIT } = require('./gpu_track'), path = require('path'), fs = require('fs');
(async () => {
  const [stage = '4', mob = '3', seed = '7', shoot = '0', limit = '240', q = 'high'] = process.argv.slice(2), NS = +shoot;
  const b = await launch(); const { p, errs, loadMs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${seed}&stage=${stage}&mob=${mob}&q=${q}&fresh${process.env.Q ? '&' + process.env.Q : ''}`, { init: GPU_INIT });
  const tag = process.env.TAG || '', dir = path.join(SLICE2, 'shots', 'mob' + (tag ? '_' + tag : '')); if (NS) fs.mkdirSync(dir, { recursive: true });
  const by = {}, occ = { 1: [], 2: [], 3: [] }, shots = [], blk = { n: 0, over: 0, max: 0, at: [] }; let t = 0, shotAt = -1, nShot = 0, gpuMax = 0, turns = 0, feints = 0, groups = 0, lastEv = 0;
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
      const cam = L.camera, T = L.THREE, pr = (v) => { const q = v.clone().project(cam); return [q.x * 0.5 + 0.5, 0.5 - q.y * 0.5, q.z]; }, hh = (c) => { if (!c || !c.root.visible || c.disposed) return null; const a = pr(c.head(new T.Vector3()).add(new T.Vector3(0, 0.15, 0))), b = pr(c.root.getWorldPosition(new T.Vector3())); return a[2] < 1 && b[2] < 1 ? [+(b[1] - a[1]).toFixed(3), +b[0].toFixed(2), +b[1].toFixed(2)] : null; };
      const hS = hh(L.hero), eS = L.R.enemy ? hh(L.R.enemy) : null, wPart = PR.inFrameM ? ws.filter((w) => PR.inFrameM(w.x, w.z, 0.3)).length : -1, sndAgo = PR.mobSound ? +((L.R.time.real || 0) - PR.mobSound.last).toFixed(2) : 99;
      const blk = S && L.R.state.phase !== 'title' && L.block ? L.block() : null, cine = L.cam.cine ? (L.cam.cine.close ? 'close' : 'cine') : L.cam.sh && L.cam.sh.k ? 'sh' : '';
      return { lastEv, tu, fe, gr, info: L.info, uniq: m.enemyUniqueMB, enemyMB: m.enemyAtlasMB, heroMB: m.heroAtlasMB, base: +(m.worldTexMB + m.skyMB + m.shadowMB).toFixed(1), gpu: window.__gpu ? +(window.__gpu.live / 1048576).toFixed(1) : 0,
        n: (S && S.G ? 1 : 0) + drawnW, g: S && S.G ? S.G.mem.filter((w) => w.alive).length : 0, mode: S && S.mode, inF, actIn, ws: ws.length, oc: oc && oc.charPx > 300 ? oc.ratioD : null, cc, corpseVis, phase: ui, ei: S ? S.ei : -1, cb: L.cityBudget ? { cut: L.cityBudget.cut, lim: Math.round(L.cityBudget.lim), mir: Math.round(L.cityBudget.mir), c: L.cityBudget.calls, t: L.cityBudget.tris } : null, hS, eS, wPart, sndAgo, blk, cine, gY: +((L.cam.gY || 0) * 57.3).toFixed(1), stand: ws.map((w) => { const c = cOf(w.ei); return c ? !!c.standOn : null; }) };
    }, [steps, lastEv]);
    lastEv = r.lastEv; turns += r.tu; feints += r.fe; groups += r.gr; t += steps / 60; gpuMax = Math.max(gpuMax, r.gpu);
    const k = Math.max(1, r.n), B = by[k] || (by[k] = { frames: 0, calls: 0, tris: 0, uniq: 0, gpu: 0, actOut: 0, wOut: 0, wN: 0, fight: { n: 0, calls: 0, tris: 0 }, part: {} });
    const fightF = /stalk|approach|attack|open|retreat|turn|staggered/.test(r.mode || '') && !r.corpseVis; if (fightF && r.info) { B.fight.n++; B.fight.calls = Math.max(B.fight.calls, r.info.calls); B.fight.tris = Math.max(B.fight.tris, r.info.tris); }
    for (const [kd, d, tr] of r.cc) { const q = B.part[kd] || (B.part[kd] = { d: 0, t: 0 }); q.d = Math.max(q.d, d); q.t = Math.max(q.t, tr); }
    B.frames++; if (r.info) { if (r.info.tris > B.tris) B.trisAt = [+t.toFixed(1), r.mode, r.cine, r.corpseVis, r.cb]; if (r.info.calls > B.calls) B.callsAt = [+t.toFixed(1), r.mode, r.cine, r.corpseVis, r.cb]; B.calls = Math.max(B.calls, r.info.calls); B.tris = Math.max(B.tris, r.info.tris); } B.uniq = Math.max(B.uniq, r.uniq); B.gpu = Math.max(B.gpu, r.gpu);
    if (r.g && /stalk|approach|open|retreat|turn|attack/.test(r.mode || '')) { if (!r.actIn) B.actOut++; B.wOut += r.ws - r.inF; B.wN += r.ws; }
    if (r.oc != null && occ[k]) occ[k].push(r.oc);
    if (fightF) { (B.hH = B.hH || []).push(r.hS ? r.hS[0] : 0); (B.eH = B.eH || []).push(r.eS ? r.eS[0] : 0); B.pres = (B.pres || 0) + (r.wPart > 0 || r.sndAgo < 1.0 ? 1 : 0); B.wP = (B.wP || 0) + (r.wPart > 0 ? 1 : 0); B.pN = (B.pN || 0) + 1; }
    if (r.blk) { blk.n++; if (r.blk.frac >= 0.5) { blk.over++; if (blk.at.length < 12) blk.at.push([+t.toFixed(1), r.blk.frac, r.mode, r.cine]); } blk.max = Math.max(blk.max, r.blk.frac); }
    if (NS && shotAt < 0 && nShot === 0 && r.g >= 3 && /stalk|approach|attack|open|retreat/.test(r.mode || '')) shotAt = t;
    if (shotAt >= 0) { const f = `mob_s${stage}_${String(nShot).padStart(2, '0')}_${r.mode}_${r.n}${r.cine ? '_' + r.cine : ''}.png`; await p.screenshot({ path: path.join(dir, f) }); shots.push({ f, t: +t.toFixed(1), mode: r.mode, cine: r.cine, hS: r.hS, eS: r.eS, wPart: r.wPart, ws: r.ws, sndAgo: r.sndAgo, blk: r.blk && r.blk.frac, gY: r.gY }); if (++nShot >= NS) shotAt = -2; }
    if (r.phase === 'clear') break;
  }
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? +s[s.length >> 1].toFixed(3) : null; }, p95 = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? +s[Math.floor(s.length * 0.95)].toFixed(3) : null; };
  const out = { stage, mob, seed, q, loadMs, t: +t.toFixed(1), errs: errs.length, errList: errs.slice(0, 8), turns, feints, groups, gpuMaxMB: gpuMax, blk, by, occ: Object.fromEntries(Object.entries(occ).map(([k, a]) => [k, { n: a.length, med: med(a), p95: p95(a), max: a.length ? +Math.max(...a).toFixed(3) : null }])), shots };
  for (const B of Object.values(by)) if (B.hH) { B.hH = med(B.hH); B.eH = med(B.eH); B.presFrac = +(B.pres / B.pN).toFixed(3); B.wPartFrac = +(B.wP / B.pN).toFixed(3); }
  fs.writeFileSync(path.join(SLICE2, 'shots', `mob_run_s${stage}_m${mob}_${seed}_${q}${tag ? '_' + tag : ''}.json`), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); await b.close();
})();
