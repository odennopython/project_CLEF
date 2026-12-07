// 監査（docs/89）：実時間（manual でない＝本当の rAF）で、起動・遷移・終幕を一定の間隔で撮る。読み込み中の黒画面や継ぎ目を見る。
//   MODE=boot  Q='' node tools/audit_live.js        起動（読み込み前から）を 0.25 秒ごと SEC 秒（既定 14）。最初に触れられる画（題名）までの時間を出す
//   MODE=clear N=1 node tools/audit_live.js         ステージ N のボスを開発者モードで倒し、クリア → 触れる → 次のステージの読み直し → 題名までを撮る（N=5 は終幕）
//   SAVE='{"v":1,...}' で保存を先に入れる。CPU=4 で CDP の CPU を 4 倍遅く（実機の遅さの真似。目安でしかない）
const { SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const H = require('./harness');
const MODE = process.env.MODE || 'boot', N = +(process.env.N || 1), SEC = +(process.env.SEC || 14), NAME = process.env.NAME || ('live_' + MODE + (MODE === 'clear' ? N : ''));
const OUT = path.join(SLICE2, 'shots', 'audit', NAME); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await H.launch();
  // harness.open は ready まで待つので、ここでは goto を待たずに撮れるよう、open の経路の差し替えだけ借りる（o.init で保存を入れる）
  const save = process.env.SAVE || '';
  const init = save ? `try{ if(!sessionStorage.getItem('__a')){sessionStorage.setItem('__a','1');localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(save)});} }catch(e){}` : '';
  const q = MODE === 'clear' ? `stage=${N}&set=boss&god=1&q=${process.env.QQ || 'mid'}&seed=3` : (process.env.Q || `q=${process.env.QQ || 'mid'}`);
  const pr = H.open(b, 390, 844, 1, q, { live: true, touch: true, init });
  // open の中の page を拾う
  let p = null; for (let i = 0; i < 200 && !p; i++) { const ps = b.contexts().flatMap((c) => c.pages()); if (ps.length) p = ps[0]; else await new Promise((r) => setTimeout(r, 20)); }
  const t0 = Date.now(), shots = [], marks = []; let k = 0;
  const snap = async (tag) => { const s = (Date.now() - t0) / 1000; const f = `t_${s.toFixed(2).padStart(6, '0')}${tag ? '_' + tag : ''}.jpg`; try { await p.screenshot({ path: path.join(OUT, f), type: 'jpeg', quality: 70 }); shots.push(f); } catch (e) { /* 遷移中 */ } };
  const state = () => p.evaluate(() => ({ ready: !!(window.__slice && window.__slice.ready), phase: window.RIDE && window.RIDE.state && window.RIDE.state.phase, wait: window.RIDE && window.RIDE.ui && window.RIDE.ui.waiting && window.RIDE.ui.waiting(), url: location.search, mode: window.RIDE && window.RIDE.combat && window.RIDE.combat.sim && window.RIDE.combat.sim() && window.RIDE.combat.sim().mode })).catch(() => ({ nav: true }));
  if (MODE === 'boot') {
    while ((Date.now() - t0) / 1000 < SEC) { await snap(); const s = await state(); if (s.wait === 'title' && !marks.find((m) => m.k === 'title')) marks.push({ k: 'title', s: (Date.now() - t0) / 1000 }); if (s.ready && !marks.find((m) => m.k === 'ready')) marks.push({ k: 'ready', s: (Date.now() - t0) / 1000 }); await new Promise((r) => setTimeout(r, 250)); }
    // 題名に触れてから、最初に戦いが動く（相手の最初の予兆）まで
    const tt = Date.now(); await p.touchscreen.tap(195, 500); let first = null;
    while ((Date.now() - tt) / 1000 < 25) { const s = await state(); if (!first && s.mode && s.mode !== 'intro' && s.mode !== 'arrive') first = (Date.now() - tt) / 1000; if (k++ % 2 === 0) await snap('play'); await new Promise((r) => setTimeout(r, 250)); }
    marks.push({ k: 'tap→first non-intro mode', s: first });
  } else {
    await pr; marks.push({ k: 'ready', s: (Date.now() - t0) / 1000 });
    await p.evaluate(() => { const D = window.RIDE.dev; });
    // 開発者モードの「相手を倒す」：第一形 → 第二形 → 倒れる
    for (let i = 0; i < 40; i++) { const r = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }); await snap('k'); await new Promise((r) => setTimeout(r, 600)); const s = await state(); if (s.phase === 'clear') break; }
    marks.push({ k: 'clear', s: (Date.now() - t0) / 1000 });
    const tc = Date.now(); let tapped = false, nav = false; p.on('framenavigated', (f) => { if (f === p.mainFrame()) { nav = true; marks.push({ k: 'navigated', s: (Date.now() - t0) / 1000 }); } });
    while ((Date.now() - tc) / 1000 < SEC + 40) { await snap(); const s = await state(); if (!tapped && (Date.now() - tc) / 1000 > 4) { tapped = true; marks.push({ k: 'tap clear', s: (Date.now() - t0) / 1000 }); try { await p.touchscreen.tap(195, 500); } catch (e) { } }
      if (nav && s.wait === 'title' && !marks.find((m) => m.k === 'title2')) { marks.push({ k: 'title2', s: (Date.now() - t0) / 1000, url: s.url }); await snap('title'); break; }
      await new Promise((r) => setTimeout(r, 250)); }
  }
  fs.writeFileSync(path.join(OUT, 'log.json'), JSON.stringify({ q, marks, shots: shots.length }, null, 1));
  try { const pick = shots.length > 56 ? shots.filter((_, i) => i % Math.ceil(shots.length / 56) === 0) : shots; execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, 'sheet.jpg'), ...pick.map((f) => path.join(OUT, f))], { env: Object.assign({}, process.env, { COLS: '8', H: '360' }) }); } catch (e) { console.error('sheet', e.message); }
  console.log(JSON.stringify({ NAME, marks }));
  await b.close();
})();
