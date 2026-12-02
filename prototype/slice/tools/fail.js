// 失敗する場合を確かめる：(1) 負け（でたらめな bot）→ 倒れる → 結果 → 「もう一度」でやり直し、(2) タイトル画面、(3) ?nopost（後処理なし）、(4) 低い画素比（?dpr=1、スマホ横 844×390）、(5) 縦持ち（390×844）
const fs = require('fs'), path = require('path'); const { open, launch } = require('./harness');
const out = process.argv[2] || '/tmp/slice_fail'; fs.mkdirSync(out, { recursive: true });
const run = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); return { mode: L.R.combat.debug().mode, hp: L.R.combat.debug().hp, calls: L.info.calls }; }, n);
(async () => {
  const b = await launch(); const res = {};
  { const { p, errs } = await open(b, 960, 540, 1, 'autostart&bot=random&seed=3');
    res.lose = []; res.lose.push(await run(p, 2980)); await p.screenshot({ path: out + '/l1_before_last_hit.png' });
    res.lose.push(await run(p, 8)); await p.screenshot({ path: out + '/l2_hit.png' });
    res.lose.push(await run(p, 40)); await p.screenshot({ path: out + '/l3_fall.png' });
    res.lose.push(await run(p, 120)); await p.screenshot({ path: out + '/l4_result.png' });
    await p.evaluate(() => { const bt = document.querySelector('#ui .res button'); if (bt) bt.click(); window.__slice.R.combat.bot(false); });
    res.lose.push(await run(p, 150)); await p.screenshot({ path: out + '/l5_retry.png' });
    res.lose.push(await run(p, 200)); await p.screenshot({ path: out + '/l6_retry_fight.png' });
    res.loseErrs = errs.slice(); await p.close(); }
  { const { p, errs } = await open(b, 960, 540, 1, ''); await run(p, 30); await p.screenshot({ path: out + '/t1_title.png' });
    await p.mouse.click(480, 270); res.titleAfter = await run(p, 200); await p.screenshot({ path: out + '/t2_after_tap.png' }); res.titleErrs = errs.slice(); await p.close(); }
  { const { p, errs } = await open(b, 960, 540, 1, 'autostart&bot=human&seed=7&nopost'); await run(p, 266); await p.screenshot({ path: out + '/n1_nopost_parry.png' }); res.nopost = await run(p, 30); await p.screenshot({ path: out + '/n2_nopost_slash.png' }); res.nopostErrs = errs.slice(); await p.close(); }
  { const { p, errs } = await open(b, 844, 390, 2, 'autostart&bot=human&seed=7'); res.phone = await run(p, 990); await p.screenshot({ path: out + '/m1_phone_thrust.png' }); res.phoneSize = await p.evaluate(() => window.__slice.size); res.phoneErrs = errs.slice(); await p.close(); }
  { const { p, errs } = await open(b, 390, 844, 2, 'autostart&bot=human&seed=7&dpr=1'); res.portrait = await run(p, 300); await p.screenshot({ path: out + '/m2_portrait.png' }); res.portraitErrs = errs.slice(); await p.close(); }
  fs.writeFileSync(out + '/fail.json', JSON.stringify(res, null, 1)); console.log(JSON.stringify(res)); await b.close();
})();
