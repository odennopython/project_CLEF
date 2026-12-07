// 遊びの画の 1 秒ごと（統括の監査の形）：seed・human・q=high・390×844 で、0〜SEC 秒（既定 48）を 1 秒に 1 枚撮り、1 枚に並べる。
//   各コマの構図も測る：二人の身長の画面比・空の割合（地平の高さ）・二人の中点の縦位置・カメラの高さと横の角（道の向きから）。
//   NAME=before node tools/sec60.js → shots/sec60/<NAME>/sheet.jpg・log.json
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const NAME = process.env.NAME || 'now', SEED = process.env.SEED || '7', SEC = +(process.env.SEC || 48), OUT = path.join(SLICE2, 'shots', 'sec60', NAME); fs.mkdirSync(OUT, { recursive: true });
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, process.env.Q || `autostart&bot=human&seed=${SEED}&fresh&q=high`); const log = [], files = [];
  for (let s = 1; s <= SEC; s++) {
    const m = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 60; i++) L.tick(1 / 60, i === 59);
      const cam = L.cam.camera || L.camera, S = L.R.combat.sim(), V = (x, y, z) => new (cam.position.constructor)(x, y, z), pr = (v) => { const q = v.clone().project(cam); return [+(q.x * 0.5 + 0.5).toFixed(3), +(0.5 - q.y * 0.5).toFixed(3)]; };
      const hp = L.hero.root.getWorldPosition(V()), ep = L.enemy.root.getWorldPosition(V()); const hh = pr(hp.clone().setY(hp.y + 1.6)), hf = pr(hp), eh = pr(ep.clone().setY(ep.y + 1.6)), ef = pr(ep);
      const f = V(); cam.getWorldDirection(f); const pitch = Math.asin(f.y), hz = 0.5 - Math.tan(-pitch) / Math.tan(cam.fov * Math.PI / 360) * 0.5;   // 地平の高さ（画の上から）＝空のおおよその割合
      return { d: S && S.e ? +Math.hypot(S.e.x - S.p.x, S.e.z - S.p.z).toFixed(2) : null, side: +(L.cam.C ? 0 : 0), mode: S && S.mode, ei: S ? S.ei : -1, hH: +(hf[1] - hh[1]).toFixed(3), eH: +(ef[1] - eh[1]).toFixed(3), hf, ef, sky: +Math.max(0, Math.min(1, hz)).toFixed(3), camY: +(cam.position.y - hp.y).toFixed(2), fov: +cam.fov.toFixed(1), info: L.info };
    });
    const fn = path.join(OUT, `s${String(s).padStart(2, '0')}.jpg`); await p.screenshot({ path: fn, type: 'jpeg', quality: 80 }); files.push(fn); m.s = s; log.push(m);
  }
  fs.writeFileSync(path.join(OUT, 'log.json'), JSON.stringify({ NAME, SEED, errs, log }, null, 1));
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, 'sheet.jpg'), ...files], { env: { ...process.env, COLS: '12', H: '300' } });
  const fight = log.filter((m) => m.mode && !['arrive', 'victory', 'falling', 'title', 'intro', 'defeat'].includes(m.mode)), med = (a) => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : null;
  console.log(JSON.stringify({ NAME, n: log.length, fightN: fight.length, hHmed: med(fight.map((m) => m.hH)), eHmed: med(fight.map((m) => m.eH)), skyMed: med(fight.map((m) => m.sky)), modes: [...new Set(log.map((m) => m.mode))], errs: errs.length }));
  await b.close(); })();
