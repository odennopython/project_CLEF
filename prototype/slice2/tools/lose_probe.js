// 負けの画の確かめ（cam.js の負けの画）：lose_shot.js と同じ手順で負けさせ、負けの直前 1 秒と負けの後 1.6 秒のカメラ（向き・見下ろし・置き場・模擬の mode）を 0.1 秒ごとに出す。node tools/lose_probe.js [seed=5] [遊ぶ秒=45]
const { open, launch } = require('./harness');
(async () => { const b = await launch(); const seed = process.argv[2] || '5', PLAY = +(process.argv[3] || 45);
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${seed}&q=high&noteach&fresh`);
  const st = () => p.evaluate(() => { const L = window.__slice, C = L.cam, S = L.R.combat.sim(), cam = L.camera, d = new (cam.position.constructor)(); cam.getWorldDirection(d);
    return { mode: S.mode, yaw: +(Math.atan2(-d.x, -d.z) * 57.3).toFixed(1), pitch: +(Math.asin(d.y) * 57.3).toFixed(1), fov: +cam.fov.toFixed(1), cam: [+C.px.toFixed(2), +C.py.toFixed(2), +C.pz.toFixed(2)], hero: [+L.hero.root.position.x.toFixed(2), +(-L.hero.root.position.z).toFixed(2)], fz: +C.fz.toFixed(2), cine: !!C.cine, sh: C.sh.k, ls: !!C.ls, dyaw: C.ls ? +(C.ls.dyaw * 57.3).toFixed(0) : null, aim: !!C.loseAim, arm: [+C.armX.toFixed(2), +C.armK.toFixed(2)], ext: +C.ext.toFixed(2) }; });
  const tick = (n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); return L.R.combat.sim().mode; }, n);
  await tick(60); for (let t = 0; t < PLAY; t++) { if ((await tick(60)) === 'defeat') break; }
  await p.evaluate(() => { const C = window.__slice.R.combat; C.CFG.K.dmg = 400; C.bot(true, 'runner'); });
  const hist = []; let m = ''; for (let i = 0; i < 2400 && m !== 'defeat'; i++) { m = await tick(1); if (i % 6 === 0) { hist.push(await st()); if (hist.length > 10) hist.shift(); } }
  await p.evaluate(() => window.__slice.R.combat.bot(false));
  console.log('before'); for (const h of hist) console.log(JSON.stringify(h));
  console.log('after'); for (let k = 0; k < 16; k++) { console.log(JSON.stringify(await st())); await tick(6); }
  console.log(errs.length); await b.close(); })();
