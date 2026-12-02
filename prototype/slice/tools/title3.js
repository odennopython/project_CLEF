// タイトルから（音を起こす経路）3戦を通す：コンソールのエラー・警告を数える（docs/76 テ6）。node tools/title3.js
const { open, launch } = require('./harness');
(async () => { const b = await launch(); const { p, errs } = await open(b, 844, 390, 1, 'bot=human&seed=11&q=high');
  for (let i = 0; i < 3; i++) await p.evaluate(() => { const L = window.__slice; for (let k = 0; k < 20; k++) L.tick(1 / 60, k === 19); });
  await p.mouse.click(420, 200);
  let r; for (let k = 0; k < 600; k++) { r = await p.evaluate(() => { const L = window.__slice, S = L.R.combat.debug(); for (let i = 0; i < 30; i++) { L.tick(1 / 60, false); if (S.mode === 'clear' || S.mode === 'over') break; } return { mode: S.mode, duel: S.duel, theme: L.THEME.name, audio: !!(L.R.audio && L.R.audio.ctx) }; }); if (r.mode === 'clear' || r.mode === 'over') break; }
  console.log(JSON.stringify({ r, errs })); await b.close(); })();
