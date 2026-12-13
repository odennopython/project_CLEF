// エンドの縦切り（docs/150 §8）を 1 回通し、要所を 0.1 秒刻みで撮って並べ画にする。
//   node tools/end_run.js [出力のフォルダ] [seed]   （KZ_SHELL=1 で殻を通す）
//   区間 1（S1）を bot で通す → とどめの後の札（授け）→ 分かれ道 → 区間 2（S2）の始め → 主の戦い → 主のとどめ。?god=1（無敵）で通す（流れと画を見るため。強さは別に測る）
//   出力：<出力>/end_<要所>.jpg（0.1 秒ごとの並べ画）と end_run.json（区間・授け・時刻・描く回数・三角形・エラー）
const { open, launch } = require('./harness'), path = require('path'), fs = require('fs');
const OUT = process.argv[2] || path.join(__dirname, '..', 'shots', 'end'), SEED = process.argv[3] || '42';
fs.mkdirSync(OUT, { recursive: true });
const sheet = (files, out, cols, label) => {   // 並べ画（Python の PIL。1600px 以下）
  const py = `import sys,json\nfrom PIL import Image,ImageDraw\nfs=json.loads(sys.argv[1]);cols=${cols};w=1600//cols;ims=[Image.open(f).convert('RGB') for f in fs]\nh=int(ims[0].height*w/ims[0].width);rows=(len(ims)+cols-1)//cols\nS=Image.new('RGB',(w*cols,h*rows+28),(20,22,30));d=ImageDraw.Draw(S);d.text((8,6),${JSON.stringify(label)},fill=(255,255,255))\nfor i,im in enumerate(ims):\n  S.paste(im.resize((w,h)),((i%cols)*w,28+(i//cols)*h));d.text(((i%cols)*w+4,30+(i//cols)*h),'%.1f'%(i*0.1),fill=(255,255,80))\nS.save(sys.argv[2],quality=84)`;
  require('child_process').execFileSync('python3', ['-c', py, JSON.stringify(files), out]); };
(async () => {
  const b = await launch(), log = { seed: SEED, steps: [], errs: [], budget: [] };
  const q0 = `stage=1&end=1&es=${SEED}&autostart&bot=human&seed=7&q=high&god=1`;
  let { p, errs } = await open(b, 390, 844, 1, q0, { log: true });
  const st = () => p.evaluate(() => { const L = window.__slice, R = L.R, S = R.combat.sim(); return { phase: R.state.phase, ei: S ? S.ei : -1, n: R.combat.FIGHTS.length, mode: S && S.mode, end: R.end && R.end.on ? { leg: R.end.run.leg, boons: R.end.run.boons, gim: R.end.cur.gim, state: R.end.cur.state } : null, ui: R.end && R.end.ui ? R.end.ui.kind : '', calls: (L.info || {}).calls | 0, tris: (L.info || {}).tris | 0 }; });
  const tick = (n, draw) => p.evaluate(([n, draw]) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, draw && i === n - 1); }, [n, draw]);
  const shots = async (key, count, between) => { const fs2 = []; for (let i = 0; i < count; i++) { if (between) await between(i); const f = path.join(OUT, `_${key}_${String(i).padStart(3, '0')}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 80 }); fs2.push(f); } return fs2; };
  const s0 = await st(); log.steps.push(['leg1', s0]);
  // 区間 1：最後の戦いのとどめまで進める（60 秒ごとに描いて予算を測る）
  let t = 0; for (; t < 900; t++) { await tick(60, t % 5 === 0); const s = await st(); if (t % 5 === 0) log.budget.push([1, s.ei, s.calls, s.tris]); if (s.ei >= s.n - 1) break; }
  for (t = 0; t < 3000; t++) { await tick(6, false); const s = await st(); if (s.mode === 'broken' || s.mode === 'falling' || s.mode === 'victory' || s.phase === 'clear') break; }
  // 区間 1 のとどめの 3 秒（0.1 秒ごと）
  const fin1 = await shots('fin1', 26, () => tick(6, true));
  log.steps.push(['leg1-clear', await st()]);
  // 札と分かれ道（遊びの外の画面。実時間 0.1 秒ごと）
  const offer = []; const snap = async (k) => { const f = path.join(OUT, `_offer_${String(offer.length).padStart(3, '0')}.jpg`); try { await p.screenshot({ path: f, type: 'jpeg', quality: 80, timeout: 8000 }); offer.push(f); } catch (e) { /* 移った */ } };
  for (let i = 0; i < 80; i++) { await tick(6, true); const k = await p.evaluate(() => (window.RIDE.end.ui ? window.RIDE.end.ui.kind : '')).catch(() => 'gone'); if (k === 'offer') break; }
  for (let i = 0; i < 14; i++) { await snap(); await p.waitForTimeout(100); }
  log.offer = await p.evaluate(() => window.RIDE.end.ui.cards);
  await p.evaluate(() => window.RIDE.end.ui.pick(0)); for (let i = 0; i < 10; i++) { await snap(); await p.waitForTimeout(100); }
  for (let i = 0; i < 40; i++) { const k = await p.evaluate(() => window.RIDE.end.ui.kind).catch(() => 'gone'); if (k === 'fork') break; await p.waitForTimeout(100); }
  for (let i = 0; i < 14; i++) { await snap(); await p.waitForTimeout(100); }
  await p.evaluate(() => window.RIDE.end.ui.pick(1)); for (let i = 0; i < 16; i++) { await snap(); await p.waitForTimeout(100); }
  // 次のページ（区間 2）
  for (let i = 0; i < 120; i++) { const ok = await p.evaluate(() => /[?&]el=1/.test(location.search) && !!(window.__slice && window.__slice.ready)).catch(() => false); if (ok) break; await new Promise((r) => setTimeout(r, 1000)); }
  const s2 = await st().catch(() => null); log.steps.push(['leg2', s2]);
  const start2 = await shots('start2', 30, () => tick(6, true));
  for (t = 0; t < 1500; t++) { await tick(60, t % 5 === 0); const s = await st(); if (t % 5 === 0) log.budget.push([2, s.ei, s.calls, s.tris]); if (s.ei >= s.n - 1) break; }
  const boss = await shots('boss', 40, () => tick(6, true));
  for (t = 0; t < 900; t++) { await tick(60, t % 5 === 0); const s = await st(); if (s.mode === 'falling' || s.mode === 'victory' || s.phase === 'clear') break; }
  const fin2 = await shots('fin2', 30, () => tick(6, true));
  log.steps.push(['leg2-clear', await st()]);
  log.errs = errs.slice(0, 20);
  sheet(fin1, path.join(OUT, 'end_1_leg1_finish.jpg'), 10, 'leg1 finish -> (0.1s)');
  if (offer.length) sheet(offer, path.join(OUT, 'end_2_offer_fork.jpg'), 10, 'boon offer -> fork -> shell (0.1s real)');
  sheet(start2, path.join(OUT, 'end_3_leg2_start.jpg'), 10, 'leg2 start (0.1s)');
  sheet(boss, path.join(OUT, 'end_4_boss.jpg'), 10, 'leg2 boss (0.1s)');
  sheet(fin2, path.join(OUT, 'end_5_boss_finish.jpg'), 10, 'boss finish (0.1s)');
  for (const f of fs.readdirSync(OUT)) if (f.startsWith('_')) fs.unlinkSync(path.join(OUT, f));
  fs.writeFileSync(path.join(OUT, 'end_run.json'), JSON.stringify(log, null, 1));
  console.log(JSON.stringify({ steps: log.steps, errs: log.errs, peak: log.budget.reduce((m, x) => [Math.max(m[0], x[2]), Math.max(m[1], x[3])], [0, 0]) }, null, 1));
  await b.close();
})();
