// 長く遊び続ける回（docs/102）：同じページのまま（読み直しなし）ゲーム秒で 30 分以上流し、増え続ける物を数える。既定は環（?ring＝果てのない戦い。負けたら駅から）。
//   node tools/stab_long.js [ゲーム秒=1800] [問い=ring]     環境変数 DRAW（何コマに 1 回描くか、既定 30）・SNAP（何ゲーム秒ごとに数えるか、既定 150）・Q（low）・SEED（7）・BOT（human）・OUT（JSON）
//   数える物：GC 後の JS ヒープ・DOM・リスナ・renderer.info（geometries／textures／programs）・GPU の生きた確保（gpu_track の足し上げ）・canvas の生成数と生きた canvas の画素・
//   AudioNode を作った数・start して止めていない音源・<audio> の束の使用中・未解決のタイマー・効果音の展開 MB・人物の数・tickErr／subErr。
//   leak_run.js の横取り（INIT）をそのまま使う。
const { open, launch } = require('./harness'), { GPU_INIT } = require('./gpu_track'), fs = require('fs');
const LEAK = fs.readFileSync(require.resolve('./leak_run.js'), 'utf8').match(/const INIT = (\(\) => \{[\s\S]*?\n\});/)[1];
(async () => {
  const LIMIT = +(process.argv[2] || 1800), qx = process.argv[3] || 'ring', DW = +(process.env.DRAW || 30), SNAP = +(process.env.SNAP || 150);
  const b = await launch();
  const init = `(${GPU_INIT.toString()})(); (${LEAK})(); (() => { const cs = new Set(); window.__cvs = cs; const o = document.createElement; document.createElement = function (t) { const e = o.apply(document, arguments); if (String(t).toLowerCase() === 'canvas') cs.add(new WeakRef(e)); return e; }; })();`;
  const { p, errs } = await open(b, 390, 844, 1, `autostart&fresh&bot=${process.env.BOT || 'human'}&seed=${process.env.SEED || 7}&q=${process.env.Q || 'low'}&${qx}`, { init });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.enable');
  await p.evaluate(() => document.getElementById('game').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  const snap = async (tag, t) => { await cdp.send('HeapProfiler.collectGarbage'); const m = {}; for (const x of (await cdp.send('Performance.getMetrics')).metrics) m[x.name] = x.value;
    const s = await p.evaluate(() => { const L = window.__slice, R = L.R, I = L.renderer.info, S = window.__leak, A = R.audio, g = window.__gpu && window.__gpu.sum ? window.__gpu.sum() : null;
      let cvN = 0, cvMP = 0; for (const w of window.__cvs) { const c = w.deref(); if (!c) continue; if (c.width * c.height > 4) { cvN++; cvMP += c.width * c.height; } }
      const am = A && A.mem ? A.mem() : {}, Sm = R.combat.sim();
      return { geo: I.memory.geometries, tex: I.memory.textures, progs: I.programs.length, gpuMB: g ? +g.liveMB.toFixed(1) : null, cvLive: cvN, cvMB: +(cvMP * 4 / 1048576).toFixed(1), cvMade: S.canvas, aNodes: S.nodes, srcNoStop: S.srcNoStop.size, streams: am.streams, sfxMB: am.decodedMB, timers: S.timers.size, enemies: Object.keys(L.enemies).length, ei: Sm ? Sm.ei : -1, losses: Sm ? Sm.losses : 0, ringBest: R.stages && R.stages.ringBest ? R.stages.ringBest() : null, tickErr: L.tickErr || 0, subErr: L.subErr || 0, phase: R.state.phase }; });
    const row = Object.assign({ tag, t: Math.round(t), heap: +(m.JSHeapUsedSize / 1048576).toFixed(1), dom: m.Nodes, listeners: m.JSEventListeners }, s); console.log(JSON.stringify(row)); return row; };
  const rows = [await snap('start', 0)]; let t = 0, next = SNAP, fights = 0, lastEv = 0; const t0 = Date.now();
  while (t < LIMIT) {
    const r = await p.evaluate(([steps, lastEv]) => { const L = window.__slice, R = L.R, C = R.combat; let f = 0;
      for (let i = 0; i < steps; i++) { L.tick(1 / 60, i === steps - 1); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { if (S.events[lastEv++].type === 'fightEnd') f++; } } }
      const ph = R.state.phase, el = document.querySelector('#ui .res'); if (ph === 'over' && el && el._go && R.time.real - R.ui._resAt > 1.0) el._go(); else if (ph === 'over' && R.ui.waiting && R.ui.waiting() === 'defeat') R.ui.go();
      if (ph === 'clear' && el && el._go) el._go();
      return { f, lastEv, ph }; }, [DW, lastEv]);
    lastEv = r.lastEv; t += DW / 60; fights += r.f;
    if (t >= next) { next += SNAP; const row = await snap('t' + Math.round(t), t); row.fights = fights; row.wall = Math.round((Date.now() - t0) / 1000); rows.push(row); }
  }
  rows.push(await snap('end', t));
  // 長く伸びる配列・Map・Set を探す（window.__slice と window.RIDE から深さ 5 まで。200 を超える物だけ）
  const big = await p.evaluate(() => { const out = [], seen = new WeakSet(); const walk = (o, path, d) => { if (!o || typeof o !== 'object' || seen.has(o) || d > 5) return; seen.add(o);
      if (o.isObject3D || o.isMaterial || o.isTexture || o.isBufferGeometry || ArrayBuffer.isView(o) || o instanceof Node || o instanceof Window) return;
      const n = Array.isArray(o) ? o.length : (o instanceof Map || o instanceof Set) ? o.size : -1; if (n > 200) out.push([path, n]);
      if (Array.isArray(o)) { if (o.length) walk(o[o.length - 1], path + '[-1]', d + 1); return; }
      if (o instanceof Map || o instanceof Set) return;
      for (const k of Object.keys(o)) { let v; try { v = o[k]; } catch (e) { continue; } if (v && typeof v === 'object') walk(v, path + '.' + k, d + 1); } };
    walk(window.__slice, 'L', 0); walk(window.RIDE, 'R', 0); return out.sort((a, b) => b[1] - a[1]).slice(0, 25); });
  console.log('big', JSON.stringify(big));
  const a = rows[1] || rows[0], z = rows[rows.length - 1], d = {}; for (const k of ['heap', 'dom', 'listeners', 'geo', 'tex', 'progs', 'gpuMB', 'cvLive', 'cvMB', 'cvMade', 'aNodes', 'srcNoStop', 'streams', 'sfxMB', 'timers', 'enemies']) d[k] = [a[k], z[k]];
  const out = { big, q: qx, gameSec: Math.round(t), fights, first: a.tag, d, rows, errs: errs.slice(0, 10) };
  console.log('summary', JSON.stringify({ gameSec: out.gameSec, fights, d, errs: out.errs }));
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
  await b.close();
})();
