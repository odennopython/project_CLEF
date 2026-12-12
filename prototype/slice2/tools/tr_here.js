// TR（docs/149 §3）：読み直さずに戻ったホームから、もう一度遊べるかの確かめ。node tools/tr_here.js [lose|pause|clear]
//   遊ぶ → 負け（またはクリア・一時停止）→「ホーム」→ ステージ選択 → このページのステージ →「はじめる」→ 戦いが進む。相手が見えている・エラー 0・画を撮る（shots/tr/here_<道>.jpg）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const WAY = process.argv[2] || 'lose', OUT = path.join(SLICE2, 'shots', 'tr'); fs.mkdirSync(OUT, { recursive: true });
const init = `if (!sessionStorage.getItem('tr.init')) { sessionStorage.setItem('tr.init', '1'); try { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1 }, st: { 1: { tries: 1, maxSet: 11 } }, skills: { mawari: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); localStorage.setItem('kazekiri.home.v1', '1'); localStorage.setItem('kazekiri.seen.card', '1'); } catch (e) {} }`;
(async () => { const b = await launch(); const q = WAY === 'clear' ? 'stage=1&set=boss&autostart&bot=human&seed=7&q=low&noteach' : 'stage=1&duel=2&autostart&bot=runner&seed=3&q=low&noteach';
  const { p, errs } = await open(b, 390, 844, 1, q, { init }); const files = []; console.error('[here] open', errs.slice(0, 2));
  const tick = (n, draw) => p.evaluate(([n, d]) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, d && i === n - 1); return window.RIDE.state.phase; }, [n, draw]);
  const shot = async (lb) => { await tick(1, true); const f = path.join(OUT, `_h_${WAY}_${files.length}.png`); await p.screenshot({ path: f }); files.push(f); };
  const click = (sel, re) => p.evaluate(([sel, re]) => { const b = [...document.querySelectorAll(sel)].filter((x) => x.offsetParent !== null && (!re || new RegExp(re).test(x.textContent))).pop(); if (!b) return false; b.click(); return true; }, [sel, re]);
  const st = () => p.evaluate(() => { const R = window.RIDE, L = window.__slice; return { phase: R.state.phase, kind: R.home.kind(), stage: R.stages.n, en: !!(L.enemy && L.enemy.root.visible), over: (document.querySelector('.kz-home .kz-over') || {}).textContent || '' }; });
  const log = {}; const say = (k) => console.error('[here]', k, ((Date.now() - T00) / 1000).toFixed(0)); const T00 = Date.now();
  if (WAY === 'clear') { for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }); if (ok) break; await tick(30); } for (let k = 0; k < 20 && (await tick(60)) !== 'clear'; k++); await tick(400); await p.evaluate(() => window.RIDE.meta.resultSkip && window.RIDE.meta.resultSkip()); await tick(120); await shot(); log.home = await click('.acts .go.home'); }
  else { await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; const S = window.RIDE.combat.sim(); if (S) S.lifeLeft = () => 0; });   // 命の起き上がり（docs/134 の後の RV）を切って負けまで進める let ph = ''; for (let t = 0; t < 200 && ph !== 'over'; t++) { ph = await tick(16); if (t % 20 === 0) console.error('[here] t', t, ph); } await tick(300); await shot();
    say('over');
    if (WAY === 'pause') { await p.evaluate(() => window.RIDE.ui.doPause && window.RIDE.ui.doPause()); await tick(30); log.home = await click('.kz-pause button', 'ホーム'); }
    else log.home = await click('.kz-exit, .kz-lose button, [data-kind] button', 'ホーム'); }
  say('home'); await tick(30); await shot(); await tick(60); log.atHome = await st(); await shot();
  log.sel = await click('.kz-home .ent', 'ステージ'); await tick(60); log.pick = await p.evaluate(() => { const b = document.querySelector('.kz-map .bd[data-k="1"]'); if (!b) return false; b.click(); return true; }); await tick(60);
  say('go'); log.go = await click('.kz-map .go, .kz-sel .go'); for (let i = 0; i < 30; i++) { await tick(20); if ((await st()).phase === 'duel') break; } await shot();
  await tick(240); log.play = await st(); await shot();
  const sheet = path.join(OUT, `here_${WAY}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...files], { env: Object.assign({}, process.env, { COLS: String(files.length), H: '420' }) });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${sheet}.png').convert('RGB').save('${sheet}', quality=80)`]); fs.unlinkSync(sheet + '.png'); for (const f of files) fs.unlinkSync(f);
  const ok = log.home && log.atHome.kind === 'home' && log.play.phase === 'duel' && log.play.en && !errs.length;
  console.log(JSON.stringify({ way: WAY, ok, log, errs: errs.slice(0, 6) })); await b.close(); })();
