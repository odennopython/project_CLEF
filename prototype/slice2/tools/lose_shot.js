// 負けの流れを撮る（docs/100 §5）：bot で数戦ぶん遊んで数（弾き・一拍・とどめ・距離）を貯め、受ける被害を上げて負けさせ、負けの瞬間から再開まで 0.25 秒ごとに撮る。
//   node tools/lose_shot.js [bot=human] [seed=5] [遊ぶ秒=45] [触れる秒=4.0]
//   出力：shots/lose/lose_XX.png（390×844 等倍。KEEP=1 の時だけ残す）、shots/lose/sheet.jpg（並べた一覧）、shots/lose/chi.png（一字）、shots/lose/rec.png（記録）。JSON に描画・三角形・エラー・数を出す
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const b = await launch(); const bot = process.argv[2] || 'human', seed = process.argv[3] || '5', PLAY = +(process.argv[4] || 45), TAP = +(process.argv[5] || 4.0);
  const OUT = path.join(SLICE2, 'shots', 'lose'); fs.mkdirSync(OUT, { recursive: true });
  const best = process.env.BEST ? `localStorage.setItem('kazekiri.best.v1', ${JSON.stringify(process.env.BEST)});` : "localStorage.removeItem('kazekiri.best.v1');";
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${bot}&seed=${seed}&q=high&noteach&fresh`, { init: `try { ${best} } catch (e) {}` });
  const tick = (n, draw = true) => p.evaluate(([n, draw]) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, draw && i === n - 1); const S = L.R.combat.sim(), i = L.info || {};
    return { rt: +L.R.time.real.toFixed(2), mode: S && S.mode, ei: S ? S.ei : -1, ph: L.R.state.phase, wait: L.R.ui.waiting(), calls: i.calls, tris: i.tris, run: Object.assign({}, L.R.home.run), lose: L.R.home.loseState(), scale: +L.R.time.scale.toFixed(2), wipe: L.WIPE && L.WIPE.st }; }, [n, draw]);
  let r = await tick(60);
  // 1) 遊ぶ（数を貯める）
  for (let t = 0; t < PLAY; t += 1) { r = await tick(60, false); if (r.mode === 'defeat') break; }
  const before = r;
  // 2) 負けさせる：被害を極端に上げ、bot を守らない型へ
  await p.evaluate(() => { const L = window.__slice, C = L.R.combat; C.CFG.K.dmg = 400; C.bot(true, 'runner'); });
  for (let i = 0; i < 2400 && r.mode !== 'defeat'; i++) r = await tick(1, false);
  await p.evaluate(() => { window.__slice.R.combat.bot(false); }); r = await tick(1);   /* 負けた瞬間のコマを描いてから撮る（1/60 秒後） */
  const frames = [], log = []; let t = 0, k = 0, tapped = false, back = -1, peak = { calls: 0, tris: 0 };
  while (k < 80) {
    const f = path.join(OUT, 'lose_' + String(k).padStart(2, '0') + '.png'); await p.screenshot({ path: f }); frames.push(f);
    log.push({ t: +t.toFixed(2), mode: r.mode, ph: r.ph, wait: r.wait, lose: r.lose && r.lose.t, scale: r.scale, calls: r.calls, tris: r.tris, wipe: r.wipe });
    if (r.calls) { peak.calls = Math.max(peak.calls, r.calls); peak.tris = Math.max(peak.tris, r.tris); }
    if (Math.abs(t - 2.5) < 0.01) fs.copyFileSync(f, path.join(OUT, 'chi.png'));
    if (Math.abs(t - TAP + 0.25) < 0.01) fs.copyFileSync(f, path.join(OUT, 'rec.png'));
    if (!tapped && t >= TAP - 1e-6) { tapped = true; await p.mouse.click(195, 600); log.push({ t, tap: true }); }
    if (back < 0 && tapped && r.ph === 'duel' && !r.lose) back = t;
    if (back >= 0 && t - back > 1.0) break;
    r = await tick(15); t += 0.25; k++;
  }
  // 3) 早く触れた時（2 秒より前は効かない・2 秒からは記録へ飛ぶ）を確かめる
  await p.evaluate(() => { const L = window.__slice, C = L.R.combat; C.bot(true, 'runner'); });
  for (let i = 0; i < 3000 && r.mode !== 'defeat'; i++) r = await tick(1, false);
  await p.evaluate(() => window.__slice.R.combat.bot(false));
  const early = []; for (const at of [1.0, 2.05, 2.3, 2.5]) { while ((r.lose ? r.lose.t : 0) < at) r = await tick(3, at > 2.2); const ok = await p.evaluate(() => window.__slice.R.ui.go()); r = await tick(1); early.push({ at, go: ok, skip: r.lose && r.lose.skip, gone: r.lose && r.lose.gone, ph: r.ph }); if (at === 2.3) await p.screenshot({ path: path.join(OUT, 'skip_rec.png') }); }
  const sheet = path.join(OUT, 'sheet.jpg'); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet, ...frames], { env: Object.assign({}, process.env, { COLS: '8', H: '420' }) }); if (!process.env.KEEP) for (const f of frames) fs.unlinkSync(f);   // 一コマずつの画は消す（KEEP=1 で残す）
  console.log(JSON.stringify({ before: { ei: before.ei, run: before.run }, run: r.run, lose: log.filter((x) => x.lose != null).slice(-1)[0], back, peak, early, log, errs }, null, 0)); await b.close(); })();
