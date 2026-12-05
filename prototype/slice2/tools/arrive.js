// 戦いの間の移り（docs/78 §25）を撮って測る：とどめ → 倒れ・転がり → 次の相手の登場 → 構え。暗転が無いこと・登場・倒れを目で見る用と、明るさ・重さの数値。
//   node tools/arrive.js [duel=1] [型=（既定）|front|pass] [コマ間隔=6] [秒=16] [名前]
//   duel＝倒す相手（1＝定速会→猫足、2＝猫足→無風）。とどめまでは早送り（相手を崩れへ置いて一閃）。以後は 1/60 秒ずつ進め、コマ間隔ごとに描いて撮る。
//   出力：shots/arrive_<名前>.jpg（撮った画を 8 枚ずつ並べた 1 枚。全部は多いので 0.5 秒ごと）・shots/arrive_<名前>.json（毎コマの明るさ・描画・三角形・テクスチャ・模擬の状態・1 コマの時間）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const b = await launch(); const duel = +(process.argv[2] || 1), kind = process.argv[3] && process.argv[3] !== '-' ? process.argv[3] : '', step = +(process.argv[4] || 6), secs = +(process.argv[5] || 16), name = process.argv[6] || `d${duel}${kind ? '_' + kind : ''}`;
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=7&q=high&noteach&duel=${duel}${kind ? '&arrive=' + kind : ''}${process.env.QX || ''}`);
  const until = (cond, max = 3000) => p.evaluate(([c, max]) => { const L = window.__slice, f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, false); if (f(L.R.combat.sim())) return i; } return -1; }, [cond, max]);
  await until("S.mode === 'stalk'", 900);
  // 早送り：崩れへ置いて一閃（最後の形）
  await p.evaluate(() => { const S = window.__slice.R.combat.sim(); S.phase = S.E.phases; S.queue = []; S.action = null; S.mode = 'broken'; S.modeStart = S.gt; S.modeUntil = S.gt + 2.3; S.e.B = 100; S.touch(); });
  const rows = [], files = []; let n = 0;
  const tmp = path.join(SLICE2, 'shots', `_arr_${process.pid}`); fs.mkdirSync(tmp, { recursive: true });
  const total = Math.round(secs * 60 / step);
  for (let i = 0; i < total; i++) {
    const r = await p.evaluate((step) => { const L = window.__slice, R = L.R, S = R.combat.sim(); let tmax = 0;
      for (let k = 0; k < step; k++) { const t0 = performance.now(); L.tick(1 / 60, k === step - 1); if (k < step - 1) tmax = Math.max(tmax, performance.now() - t0); }
      const m = L.mem(), en = L.enemy, ks = L.present.stat.kill, wipe = L.WIPE ? +(parseFloat((document.querySelector('div[style*="0f0c22"]') || {}).style ? document.querySelector('div[style*="0f0c22"]').style.opacity : 0) || 0).toFixed(2) : 0;
      const cp = L.corpse && !L.corpse.disposed ? L.corpse : null;
      return { rt: +R.time.real.toFixed(2), mode: S.mode, lmode: R.combat.debug().mode, ei: S.ei, d: +S.dirPE().d.toFixed(1), ex: +S.e.x.toFixed(1), ez: +S.e.z.toFixed(1), px: +S.p.x.toFixed(1), pz: +S.p.z.toFixed(1), calls: L.info && L.info.calls, tris: L.info && L.info.tris, gpuTex: L.info && L.info.textures,
        texMB: +(m.worldTexMB + m.skyMB + m.shadowMB + m.heroAtlasMB + m.enemyAtlasMB + (m.corpseAtlasMB || 0) + m.thMapMB * (m.corpseAtlasMB ? 3 : 2)).toFixed(1), two: !!(cp && cp !== en && cp.root.visible && en.root.visible), held: m.enemiesHeld, theme: m.theme, wipe, kill: ks ? { st: ks.st, gone: ks.gone, doneAt: ks.doneAt, offAt: ks.offAt, rolls: ks.rolls, dissolve: ks.dissolve } : null, tmax: +tmax.toFixed(1), eVis: en.root.visible, role: en.role, cam: (() => { const c = L.ride.worldToLocal(L.camera.position.clone()); return [+c.x.toFixed(1), +c.y.toFixed(1), +c.z.toFixed(1)]; })(), cine: !!L.cam.cine, fw: +(L.cam.fw || 0).toFixed(2), win: +L.cam.win.toFixed(2), yaw: +(S.camYaw * 57.3).toFixed(0), hero: [+L.hero.root.position.x.toFixed(1), +L.hero.root.position.z.toFixed(1)] }; }, step);
    const f = path.join(tmp, String(n++).padStart(3, '0') + '.png'); await p.screenshot({ path: f }); files.push(f); rows.push(r);
  }
  // 明るさ（画面全体の平均の輝度 0〜255。暗転があれば落ちる）
  const lum = JSON.parse(execFileSync('python3', ['-c', `import sys,json\nfrom PIL import Image, ImageStat\nprint(json.dumps([round(ImageStat.Stat(Image.open(f).convert('L')).mean[0],1) for f in sys.argv[1:]]))`, ...files]).toString());
  rows.forEach((r, i) => { r.lum = lum[i]; });
  const pk = +(process.env.PICK || Math.max(1, Math.round(30 / step))), p0 = +(process.env.FROM || 0), pick = files.filter((_, i) => i >= p0 && (i - p0) % pk === 0).slice(0, +(process.env.MAXP || 999));
  const sheet = path.join(SLICE2, 'shots', `arrive_${name}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...pick], { env: Object.assign({}, process.env, { COLS: '8', H: '420' }) });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${sheet}.png').save('${sheet}', quality=80)`]); fs.unlinkSync(sheet + '.png');
  const fin = await p.evaluate(() => { const L = window.__slice; return { seam: L.SEAM && L.SEAM.log, nightMs: L.SEAM && L.SEAM.nightMs, wipeLog: L.wipeLog, switchLog: L.switchLog, anims: L.present.stat.anims, err: document.getElementById('err').textContent }; });
  const lm = rows.map((r) => r.lum), minL = Math.min(...lm), at = rows[lm.indexOf(minL)];
  const sum = { name, frames: rows.length, step, lumMin: minL, lumMinAt: at && at.rt, lumMed: lm.slice().sort((a, b) => a - b)[lm.length >> 1], maxCalls: Math.max(...rows.map((r) => r.calls || 0)), maxTris: Math.max(...rows.map((r) => r.tris || 0)), maxTexMB: Math.max(...rows.map((r) => r.texMB)), twoFrames: rows.filter((r) => r.two).length,
    twoMax: rows.filter((r) => r.two).reduce((a, r) => ({ calls: Math.max(a.calls, r.calls || 0), tris: Math.max(a.tris, r.tris || 0), tex: Math.max(a.tex, r.texMB) }), { calls: 0, tris: 0, tex: 0 }), tmax: Math.max(...rows.map((r) => r.tmax)), wipeMax: Math.max(...rows.map((r) => r.wipe)), fin, errs };
  fs.writeFileSync(path.join(SLICE2, 'shots', `arrive_${name}.json`), JSON.stringify({ sum, rows }, null, 0));
  files.forEach((f) => fs.unlinkSync(f)); fs.rmdirSync(tmp);
  console.log(JSON.stringify(sum)); await b.close(); })();
