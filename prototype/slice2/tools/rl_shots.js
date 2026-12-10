// rl_shots.js（docs/134 §6）：続けた直後のカメラ。続ける／もう一度 を押してから 0.5 秒・1.5 秒・3 秒の画と、カメラの位置・主人公の画の中の位置を撮る。
//   node tools/rl_shots.js [tag]  → shots/rl/<tag>_{cont,again}_{05,15,30}.png と rl_shots.json
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const OUT = path.join(SLICE2, 'shots', 'rl'), TAG = process.argv[2] || 'cam';
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const view = (p) => p.evaluate(() => { const L = window.__slice, R = window.RIDE, S = R.combat.sim(), c = L.camera || (L.cam && L.cam.camera); let hero = null;
  try { const T = window.THREE || null; const pp = S.p, e = S.e; hero = { p: [+pp.x.toFixed(2), +pp.z.toFixed(2)], e: [+e.x.toFixed(2), +e.z.toFixed(2)], mode: S.mode }; } catch (er) { /* */ }
  return { phase: R.state.phase, ei: S.ei, hero, cam: c ? [c.position.x, c.position.y, c.position.z].map((v) => +v.toFixed(2)) : null, kind: R.home.kind && R.home.kind() }; });
async function loseNow(p) { let t = 0, ph = ''; while (t < 150) { await tick(p, 16); t += 16 / 60; ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'over') break; } for (let i = 0; i < 40; i++) { await tick(p, 10); await p.waitForTimeout(40); } }
const press = (p, re) => p.evaluate((src) => { const b = [...document.querySelectorAll('.kz-lose .acts button')].find((x) => new RegExp(src).test(x.textContent)); if (!b) return false; b.click(); return true; }, re.source);
(async () => { const b = await launch(), res = {};
  for (const [k, re] of [['cont', /続ける/], ['again', /もう一度/]]) {
    const { p, errs } = await open(b, 390, 844, 1, 'stage=1&set=7&cpnorm=1&' + (process.env.BOT ? 'bot=' + process.env.BOT + '&' : 'autostart&') + 'seed=3&q=low&noteach&cont=1');
    await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; }); await loseNow(p);
    await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 1; });   // 続けた後は負けない（画を撮るだけ）
    const ok = await press(p, re); const r = { pressed: ok, at: [] }; let t = 0;
    for (const [ms, nm] of [[500, '05'], [1500, '15'], [3000, '30']]) { while (t < ms) { await tick(p, 3); t += 50; await p.waitForTimeout(16); }
      const v = await view(p); r.at.push(Object.assign({ t: ms }, v)); await p.screenshot({ path: path.join(OUT, `${TAG}_${k}_${nm}.png`) }); }
    r.errs = errs.slice(0, 6); res[k] = r; console.log(k, JSON.stringify(r)); await p.context().close(); }
  fs.writeFileSync(path.join(OUT, `${TAG}_shots.json`), JSON.stringify(res, null, 1)); await b.close(); })();
