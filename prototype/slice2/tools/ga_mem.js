// GA：鍛冶場で神器・雷を引いた後に 1 面を始めた時の、効果音の展開の合計（A.mem）を測る。殻あり（iframe の入れ替え）。node tools/ga_mem.js
const { open, launch } = require('./harness');
const init = `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1 }, st: {}, skills: { mawari: 1 } })); localStorage.setItem('kazekiri.home.v1', '1'); } catch (e) { /* */ } })();`;
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7', { init, live: true, shell: true }); await p.waitForTimeout(3000);
  const S = p.shellPage, mem = (f) => f.evaluate(() => { const A = window.RIDE && window.RIDE.audio; const m = A && A.mem ? A.mem() : null; return m ? { MB: m.decodedMB, n: m.sounds, thunder: !!(A.log || []).find((x) => x.file === 'thunder_a') } : null; });
  await S.mouse.click(195, 600); await p.waitForTimeout(400);   // 音を起こす（触れる）
  const g0 = p.gameFrame(); await g0.evaluate(() => window.RIDE.forge.demo([4], { ids: ['yata'] })); await p.waitForTimeout(6500);
  const afterForge = await mem(g0);
  const lv = await S.evaluate(() => { const ok = window.KZShell.leave({ url: 'index.html?q=low&seed=7&stage=1&autostart&bot=human' }); return { ok, busy: window.KZShell.busy, n: document.querySelectorAll('iframe').length }; }); 
  let g1 = null; for (let i = 0; i < 80 && !g1; i++) { await p.waitForTimeout(500); const fs = S.frames().filter((f) => /index\.html.*stage=1/.test(f.url())); if (fs.length) g1 = fs[0]; }
  for (let i = 0; i < 30; i++) { await p.waitForTimeout(1000); await S.mouse.click(195, 600); const m = g1 ? await mem(g1).catch(() => null) : null; if (m && m.MB > 0) break; } await p.waitForTimeout(10000); const frames = await S.evaluate(() => document.querySelectorAll('iframe').length);
  const inStage = g1 ? await mem(g1) : null; const phase = g1 ? await g1.evaluate(() => { const s = window.__slice; return s ? (s.phase || (s.st && s.st.phase) || null) : null; }) : null;
  console.log(JSON.stringify({ afterForge, inStage, phase, frames, errs: errs.slice(0, 4) })); await b.close(); })();
