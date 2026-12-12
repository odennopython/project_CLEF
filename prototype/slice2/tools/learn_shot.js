// 技を覚えたクリアの画（dojo.js の .kz-learn、docs/154 Q8・docs/149 §13）。node tools/learn_shot.js [ステージ=1,2] [出す所] [印]
//   ステージ N の前までクリアの保存で、最後の戦い（ボス）から始め、とどめを入れてクリア → 結果の画が出揃うまで進めて撮る
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const ST = (process.argv[2] || '1,2').split(','), OUT = process.argv[3] || path.join(SLICE2, 'shots', 'learn'), TAG = process.argv[4] || 'now'; fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch();
  for (const st of ST) { const n = +st, cleared = {}; for (let i = 1; i < n; i++) cleared[i] = 1;
    const save = JSON.stringify({ v: 1, cleared, st: {}, skills: {}, shown: { cut: 1 } });
    const init = `(() => { try { if (!sessionStorage.getItem('ls')) { sessionStorage.setItem('ls', '1'); localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(save)}); localStorage.setItem('kazekiri.home.v1', '1'); } } catch (e) {} })();`;
    const { p, errs } = await open(b, 390, 844, 1, `stage=${n}&autostart&seed=7&q=high&noteach`, { init });
    await p.evaluate(() => { const L = window.__slice, C = L.R.combat; C.gotoDuel(C.FIGHTS.length - 1); for (let i = 0; i < 60 * 40 && L.R.state.phase !== 'clear'; i++) { L.tick(1 / 60, false); const S = C.sim(); if (S) { S.p.P = 0; if (i > 60 && S.devKill) S.devKill(); } } });
    for (let k = 0; k < 12; k++) { await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 30; i++) L.tick(1 / 60, i === 29); }); await p.waitForTimeout(300); }
    const box = await p.evaluate(() => { const e = document.querySelector('.kz-learn'); if (!e) return null; const r = e.getBoundingClientRect(), t = e.querySelector('.nm').getBoundingClientRect(); return { box: [r.left, r.top, r.width, r.height].map(Math.round), name: [t.left, t.top, t.width, t.height].map(Math.round), text: e.textContent.slice(0, 30) }; });
    const f = path.join(OUT, `learn_s${n}_${TAG}.png`); await p.screenshot({ path: f }); console.log(n, JSON.stringify(box), errs.length); await p.context().close(); }
  await b.close(); })();
