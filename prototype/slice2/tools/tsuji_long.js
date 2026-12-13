// 辻風を部品の世界（?tworld=1）で長く通す（docs/150 §18.9）：30 辻（約 28km）まで、bot human・無敵で。z の精度と転がす窓（辻ごとの地形の作り直し）が崩れないかを見る。
//   node tools/tsuji_long.js [辻の数=30] [出力の json]
//   記録（辻ごと）：区間と 5×辻 のずれ（drift）、並びの終わり（planEnd）、5 コマごとに数えた「口の書かない部品（P4・P5）の上にいたコマ（off）」と「並びと違う部品のコマ（mis）」、戦いのコマ（fightF）のうち今の組の帯が地形の表に無いコマ（noBand＝段の留め・流れの合わせが黙って止まる。docs/160 §11）、流れが 0.6 を割ったコマ（low）、主人公の z・区間・部品、口の並び（partAtZ）と end.js の並び（PLAN）が合うか、作り直しの ms、カメラの 1 コマの最大の移動（3m を越える跳びの数）、頁のエラー。
//   描くのは 20 コマに 1 回（速さのため）。辻の札は 1 枚目を自動で取る（?endpick=0）
const { open, launch } = require('./harness'), fs = require('fs'), path = require('path');
const N = +(process.argv[2] || 30), OUT = process.argv[3] || path.join(__dirname, '..', 'shots', 'tsuji', 'tsuji_long.json');
(async () => { const b = await launch(), t0 = Date.now(), log = { n: N, rows: [] };
  const { p, errs } = await open(b, 390, 844, 1, 'stage=1&tsuji=1&tworld=1&autostart&bot=human&seed=7&q=low&god=1&es=77&endpick=0&endpickms=300');
  await p.evaluate(() => { const W = window; W.__lg = { jumps: 0, maxStep: 0, last: null, frames: 0, off: 0, mis: 0, fightF: 0, noBand: 0, low: 0 }; });
  let lastT = -1; p.on('crash', () => { log.crash = 'page crash ' + Math.round((Date.now() - t0) / 1000) + 's'; console.log(log.crash); }); b.on && b.on('disconnected', () => { log.disconnected = true; });
  for (let it = 0; it < 200000; it++) {
    let s; try { s = await p.evaluate(() => { const L = window.__slice, R = window.RIDE, G = window.__lg; for (let i = 0; i < 20; i++) { L.tick(1 / 60, i === 19); const c = L.camera.position, q = [c.x, c.y, c.z]; if (G.last) { const d = Math.hypot(q[0] - G.last[0], q[1] - G.last[1], q[2] - G.last[2]); if (d > 3) G.jumps++; else if (d > G.maxStep) G.maxStep = d; } G.last = q; if (i % 5 === 0 && R.tsuji && R.tsuji.partAtZ && R.roll) { const pz0 = R.tsuji.partAtZ(R.roll.z), P0 = R.endWorld.PLAN.parts; G.frames++; if (pz0.k >= 2 && !/^P[123]$/.test(pz0.part)) G.off++; if (pz0.k >= 2 && P0[pz0.k] != null && ['P1', 'P2', 'P3'][P0[pz0.k]] !== pz0.part) G.mis++;  const TR = R.terrain, F = TR && TR.flow; if (F && F.inFight && R.state.phase === 'duel') { G.fightF++; if (!(TR.bands && TR.bands[Math.max(0, F.set)])) G.noBand++; } if (F && F.k < 0.6 - 1e-6 && R.state.phase !== 'title') G.low++; } }
      const S = R.combat.sim(), T = R.tsuji, z = R.roll ? R.roll.z : 0, pz = T && T.partAtZ ? T.partAtZ(z) : {}, PL = R.endWorld.PLAN.parts, want = pz.k >= 2 && PL[pz.k] != null ? ['P1', 'P2', 'P3'][PL[pz.k]] : null;
      return { tsuji: R.end.run.tsuji, ui: R.end.ui ? R.end.ui.kind : '', ei: S ? S.ei : -1, mode: S ? S.mode : '', z: +z.toFixed(1), sec: pz.k, part: pz.part, want, ms: (T.rebuildMs || []).slice(-1)[0], jumps: G.jumps, maxStep: +G.maxStep.toFixed(2), drift: pz.k - 5 * R.end.run.tsuji, planEnd: PL.length, frames: G.frames, off: G.off, mis: G.mis, fightF: G.fightF, noBand: G.noBand, low: G.low, bandBase: T.bandBase, base: T.base, heroY: +L.hero.root.position.y.toFixed(2), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : -1, geo: L.renderer && L.renderer.info ? L.renderer.info.memory.geometries : -1, tex: L.renderer && L.renderer.info ? L.renderer.info.memory.textures : -1 }; }); } catch (e) { log.fail = String(e.message).slice(0, 200); console.log('fail', log.fail); break; }
    if (s.ui === 'tsuji') { await p.waitForTimeout(400); continue; }
    if (s.tsuji !== lastT) { lastT = s.tsuji; s.realSec = Math.round((Date.now() - t0) / 1000); log.rows.push(s); console.log(JSON.stringify(s)); if (s.tsuji >= N) break; }
    if (Date.now() - t0 > 6600 * 1000) { log.timeout = true; break; }
  }
  log.errs = errs.slice(0, 20); log.mismatch = log.rows.filter((r) => r.want && r.part !== r.want).length;
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(log, null, 1)); console.log('done', JSON.stringify({ rows: log.rows.length, mismatch: log.mismatch, errs: log.errs.length, timeout: !!log.timeout }));
  await b.close(); })();
