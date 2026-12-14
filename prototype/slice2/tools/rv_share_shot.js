// 「残す」の画を確かめる（RV、docs/175 §9）：node tools/rv_share_shot.js [stage=1]。?share=1 で、最後の戦いまで devKill で進め、最後の相手を倒して、
//   勝った後の画面（「残す」の釦）と、書き出す 2 枚（4 コマの縦の画・札）を docs/shots/rv/share_*.jpg に置く。RVBOT=1 で最後の相手を自動の遊び手に倒させる（既定は devKill）
const Q = require('./qa_lib'), path = require('path'), fs = require('fs');
const [stg = '1'] = process.argv.slice(2), OUT = path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'rv');
(async () => { const b = await Q.launch();
  const r = await Q.openQA(b, `stage=${stg}&autostart&bot=human&seed=7&q=high&noteach&share=1` + (process.env.RVQ || ''), { dpr: +(process.env.RVDPR || 1), init: Q.seed(Q.PROG({ cleared: { 1: 1 } }), Q.META()) }); /* RVDPR=2：画の細かさを iPhone に近づける */ const p = r.p; await Q.wait(p, 1000);
  await p.evaluate(() => { const R = window.RIDE; window.__clr = null; R.bus.on('stage:clear', () => { window.__clr = R.time.real; }); R.combat.bot(true, 'human'); });
  const last = () => p.evaluate(() => { const S = window.RIDE.combat.sim(), F = window.RIDE.combat.FIGHTS; return S && S.ei === F.length - 1; });
  for (let i = 0; i < 4000 && !(await last()); i++) { if (i % 20 === 0) await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.devKill && !/intro|arrive|clear/.test(S.mode)) S.devKill(); }); await Q.tick(p, 3, i % 4 === 3); }
  let k0 = 0; for (let i = 0; i < 3000; i++) { if (await p.evaluate(() => window.__clr != null)) break; await Q.tick(p, 1, true); k0++;
    if (!process.env.RVBOT && k0 > 150 && k0 % 30 === 0) await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.devKill && /attack|stalk|open|staggered|broken|retreat/.test(S.mode)) S.devKill(); }); }
  for (let j = 0; j < 600; j++) { if (await p.evaluate(() => window.RIDE.time.real - window.__clr >= 4.5)) break; await Q.tick(p, 1, true); }
  const st = await p.evaluate(() => ({ share: window.RIDE.share.stat(), btn: !!document.querySelector('.mt-res.clear .acts .keep'), acts: [...document.querySelectorAll('.mt-res.clear .acts button')].map((e) => e.innerText.trim()) }));
  console.log(JSON.stringify(st));
  await (p.shellPage || p).screenshot({ path: path.join(OUT, 'share_btn.png') });
  const im = await p.evaluate(() => { const a = window.RIDE.share.strip(), c = window.RIDE.share.card(); return { a: a && a.toDataURL('image/jpeg', 0.85), c: c && c.toDataURL('image/jpeg', 0.85) }; });
  if (im.a) fs.writeFileSync(path.join(OUT, 'share_strip.jpg'), Buffer.from(im.a.split(',')[1], 'base64')); if (im.c) fs.writeFileSync(path.join(OUT, 'share_card.jpg'), Buffer.from(im.c.split(',')[1], 'base64'));
  console.log(r.errs.length ? r.errs.slice(0, 3) : 'errs 0'); await b.close(); })();
