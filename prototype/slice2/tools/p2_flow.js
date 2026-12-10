// P2（docs/128 §9）：殻を通して、起動 → タイトル（章の札またはホーム）→ S1 の遊び → クリア → S2 が止まらないかを通しで見る。node tools/p2_flow.js
//   live で開き、触れて始め、S1 を少し遊んでからクリアの口（R.skFlow.next）で次へ。各段で遊びの状態を記録し、最後に S2 で遊びが進む（戦いの時間が増える）事を確かめる
const { open, launch } = require('./harness');
(async () => { const b = await launch(), steps = [];
  const { p, errs } = await open(b, 390, 844, 1, `q=high&seed=7&bot=human&noteach`, { shell: true, live: true, init: `(() => { if (window.top === window && !sessionStorage.getItem('p2f')) { sessionStorage.setItem('p2f', '1'); try { localStorage.clear(); } catch (e) {} } })();` });
  const pg = p.shellPage, st = async (lb) => { const r = await p.evaluate(() => { const R = window.RIDE, S = R.combat.sim && R.combat.sim(); return { kind: R.home.kind(), phase: R.state.phase, stage: R.stages.n, ei: S ? S.ei : -1, gt: S ? +S.gt.toFixed(1) : 0 }; }).catch((e) => ({ err: String(e.message).slice(0, 80) })); r.lb = lb; r.url = pg.url().replace(/^.*slice2\//, ''); steps.push(r); return r; };
  await pg.waitForTimeout(3000); await st('boot');
  const until = async (f) => { for (let i = 0; i < 60; i++) { const r = await p.evaluate(() => window.RIDE.state.phase).catch(() => ''); if (/intro|duel/.test(r)) return true; await pg.waitForTimeout(1000); } return false; };   // 最初の相手を作り終えるまで待つ（swiftshader で起動から約 18 秒）
  await pg.mouse.click(195, 500); await until(); await st('started');
  await p.evaluate(() => { try { sessionStorage.setItem('kz.card', '1'); } catch (e) { /* */ } window.RIDE.skFlow.next({ stage: window.RIDE.stages.n }); });
  for (let i = 0; i < 90; i++) { await pg.waitForTimeout(1000); if (i > 3 && await pg.evaluate(() => !window.KZShell.busy)) break; }
  await pg.waitForTimeout(1500); await st('S2 card'); await pg.mouse.click(195, 500); await until(); const a = await st('S2 play'); await pg.waitForTimeout(4000); const c = await st('S2 later');
  const ok = steps[1].phase !== 'title' && a.stage === 2 && a.phase !== 'title' && c.gt > a.gt && !a.err;
  console.log(JSON.stringify({ ok, steps, shellLog: await pg.evaluate(() => window.KZShell.log), errs: errs.slice(0, 6) })); await b.close(); })();
