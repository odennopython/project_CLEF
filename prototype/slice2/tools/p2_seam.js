// P2（docs/128）：場面の切り替えをコマで撮る。node tools/p2_seam.js <印> [場面,…]   場面：lose（負け→もう一度）・card（章の札→1 戦目）・next（クリア→次のステージ＝読み直し）
//   QX='&seam=0' で前の切り替え。出力：shots/p2/<印>_<場面>.jpg（コマを横に並べた一覧）と JSON（コマの時間・描く回数・三角形・エラー）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const TAG = process.argv[2] || 'after', ONLY = process.argv[3] ? process.argv[3].split(',') : ['lose', 'card', 'next'], QX = process.env.QX || '';
const OUT = path.join(SLICE2, 'shots', 'p2'); fs.mkdirSync(OUT, { recursive: true });
const sheet = (name, files, cols) => { const o = path.join(OUT, `${TAG}_${name}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), o + '.png', ...files], { env: Object.assign({}, process.env, { COLS: String(cols || files.length), H: '420' }) });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${o}.png').convert('RGB').save('${o}', quality=82)`]); fs.unlinkSync(o + '.png'); for (const f of fs.readdirSync(OUT)) if (f.startsWith(`_${TAG}_`)) fs.unlinkSync(path.join(OUT, f)); return o; };
const tickFn = (p) => (n, draw = true) => p.evaluate(([n, draw]) => { const L = window.__slice, ms = []; for (let i = 0; i < n; i++) { const d = draw && i === n - 1, t0 = performance.now(); L.tick(1 / 60, d); if (d) { L.renderer.getContext().finish(); } ms.push(performance.now() - t0); }
  const S = L.R.combat.sim(), i = L.info || {}; return { rt: +L.R.time.real.toFixed(2), mode: S && S.mode, ei: S ? S.ei : -1, ph: L.R.state.phase, wait: L.R.ui.waiting(), calls: i.calls, tris: i.tris, wipe: L.WIPE && L.WIPE.st, xf: L.SEAM && +(L.SEAM.xf || 0).toFixed(2), ms: +Math.max(...ms).toFixed(1) }; }, [n, draw]);
const res = {};
(async () => { const b = await launch();
  // 負け → 記録 →「もう一度」：触れた所から 0.1 秒ごと
  if (ONLY.includes('lose')) { const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=5&q=high&noteach&fresh&duel=1${QX}`); const tick = tickFn(p); let r = await tick(60);
    await p.evaluate(() => { const L = window.__slice, C = L.R.combat; C.CFG.K.dmg = 400; C.bot(true, 'runner'); });
    for (let i = 0; i < 3000 && r.mode !== 'defeat'; i++) r = await tick(1, false);
    await p.evaluate(() => window.__slice.R.combat.bot(false));
    for (let i = 0; i < 60 * 5; i++) r = await tick(1, i % 20 === 0);   // 記録の一枚まで（5 秒）
    const files = [], log = []; const shot = async (lb) => { const f = path.join(OUT, `_${TAG}_l${files.length}.png`); await p.screenshot({ path: f }); files.push(f); log.push(Object.assign({ lb }, r)); };
    await shot('rec'); const ok = await p.evaluate(() => window.__slice.R.ui.go()); log.push({ go: ok });
    for (let k = 0; k < 14; k++) { for (let j = 0; j < 6; j++) { r = await tick(1); log.push({ f: 1, ms: r.ms, wipe: r.wipe, xf: r.xf }); } await shot('+' + ((k + 1) * 0.1).toFixed(1)); }
    const fin = await p.evaluate(() => { const L = window.__slice; return { wipeLog: L.wipeLog.slice(-3), softN: L.SEAM.softN || 0, ei: L.R.combat.sim().ei, mode: L.R.combat.sim().mode, err: document.getElementById('err').textContent }; });
    res.lose = { sheet: sheet('lose', files.filter((_, i) => i % 2 === 0 || i < 4).slice(0, 6), 6), maxMs: Math.max(...log.filter((x) => x.f).map((x) => x.ms)), log: log.filter((x) => !x.f), fin, errs }; await p.close(); }
  // 章の札 → 触れて 1 戦目
  if (ONLY.includes('card')) { const { p, errs } = await open(b, 390, 844, 1, `stage=2&card=1&q=high&seed=7${QX}`); const tick = tickFn(p); let r = await tick(90);
    const files = [], log = []; const shot = async (lb) => { const f = path.join(OUT, `_${TAG}_c${files.length}.png`); await p.screenshot({ path: f }); files.push(f); log.push(Object.assign({ lb }, r)); };
    await shot('card'); await p.evaluate(() => window.__slice.R.home.go()); log.push({ go: 1 });
    for (let k = 0; k < 10; k++) { for (let j = 0; j < 12; j++) { r = await tick(1); log.push({ f: 1, ms: r.ms }); } await p.waitForTimeout(40); await shot('+' + ((k + 1) * 0.2).toFixed(1)); }
    res.card = { sheet: sheet('card', files.filter((_, i) => [0, 1, 2, 4, 7, 10].includes(i)), 6), maxMs: Math.max(...log.filter((x) => x.f).map((x) => x.ms)), log: log.filter((x) => !x.f), errs }; await p.close(); }
  // クリア → 次のステージ（読み直し）：触れる前・読み直しの最初のコマ・起動の一枚目・新しい景
  if (ONLY.includes('next')) { const { p, errs } = await open(b, 390, 844, 1, `stage=1&autostart&bot=human&seed=7&q=high&noteach&fresh${QX}`, { live: true }); await p.waitForTimeout(4000);
    const files = []; const shot = async () => { const f = path.join(OUT, `_${TAG}_n${files.length}.png`); await p.screenshot({ path: f }); files.push(f); };
    await shot(); await p.evaluate(() => { const R = window.RIDE; try { sessionStorage.setItem('kz.card', '1'); } catch (e) { /* */ } R.skFlow.next({ stage: 1 }); });   /* クリアの時と同じく、読み直した先で章の札を出す（home.js の stage:clear） */
    const t0 = Date.now(); let hand = null; for (let k = 0; k < 40; k++) { await p.waitForTimeout(k < 6 ? 150 : 700).catch(() => {}); try { await shot(); if (hand === null) hand = await p.evaluate(() => !!document.querySelector('#splash.hand')).catch(() => null); } catch (e) { /* 読み直しの途中 */ } if (k > 6 && await p.evaluate(() => !!(window.__slice && window.__slice.ready && document.getElementById('splash').style.display === 'none')).catch(() => false)) { await p.waitForTimeout(800); await shot(); break; } }
    const pick = files.length <= 6 ? files : [files[0], files[1], files[2], files[Math.floor(files.length / 2)], files[files.length - 2], files[files.length - 1]];
    for (const f of files) if (!pick.includes(f)) fs.unlinkSync(f);
    res.next = { sheet: sheet('next', pick, 6), hand, url: p.url(), sec: (Date.now() - t0) / 1000, errs }; await p.close(); }
  fs.writeFileSync(path.join(OUT, `${TAG}.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, (k, v) => (k === 'log' ? undefined : v))); await b.close(); })();
