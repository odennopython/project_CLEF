// 流れ物と灯の波（js/signs.js の FLOW・道の灯）の確かめ：T 秒から DT 秒おきに N 枚を続けて撮り、1 枚に並べる（止め絵では向きが分からないので、続きで見る）。
//   D＝倒した数へ寄せる（既定は遊びのまま）。NAME=x T=5 N=4 DT=0.15 Q=... node tools/flow_shot.js → shots/signs/<NAME>_seq.jpg
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const NAME = process.env.NAME || 'flow', OUT = path.join(SLICE2, 'shots', 'signs'); fs.mkdirSync(OUT, { recursive: true });
  const T = +(process.env.T || 5), N = +(process.env.N || 4), DT = +(process.env.DT || 0.15), D = process.env.D;
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, process.env.Q || 'autostart&bot=human&seed=7&fresh&q=high'); let t = 0;
  const go = async (to) => { while (t < to - 1e-6) { const n = Math.max(1, Math.min(60, Math.round((to - t) * 60))); await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n); t += n / 60; } };
  await go(T); if (D !== undefined) await p.evaluate((d) => { const s = window.__slice.present.signs.st; s.done = d; s.fest = d / s.of; s.tanz = d; }, +D);
  const fs2 = []; for (let i = 0; i < N; i++) { await go(T + i * DT); const f = path.join(OUT, `${NAME}_${i}.png`); await p.screenshot({ path: f }); fs2.push(f); }
  const info = await p.evaluate(() => ({ info: window.__slice.info, mode: window.__slice.R.combat.sim() && window.__slice.R.combat.sim().mode }));
  execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nims=[Image.open(f).convert("RGB") for f in sys.argv[2:]]\no=Image.new("RGB",(sum(i.width+4 for i in ims),ims[0].height),(20,20,30));x=0\nfor i in ims:\n  o.paste(i,(x,0));x+=i.width+4\no.save(sys.argv[1],quality=88)', path.join(OUT, `${NAME}_seq.jpg`), ...fs2]);
  for (const f of fs2) fs.unlinkSync(f);
  console.log(JSON.stringify({ errs, info })); await b.close(); })();
