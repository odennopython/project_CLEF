// ステージの勝ちの画を撮る（RV、docs/175 §9）：node tools/rv_clear_shot.js [stage=1] [名=clear_now]。devKill で全部倒し、'stage:clear' から 0.5 秒ごとに 8 枚
const Q = require('./qa_lib'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const [stg = '1', name = 'clear_now'] = process.argv.slice(2), OUT = path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'rv'), TMP = process.env.RVTMP || path.join(require('os').tmpdir(), 'rvclear'); fs.mkdirSync(TMP, { recursive: true });
(async () => { const b = await Q.launch();
  const r = await Q.openQA(b, `stage=${stg}&autostart&bot=human&seed=7&q=low&noteach` + (process.env.RVQ || ''), { init: Q.seed(Q.PROG({ cleared: { 1: 1 } }), Q.META()) }); const p = r.p; await Q.wait(p, 1000);
  await p.evaluate(() => { window.__clr = null; window.RIDE.bus.on('stage:clear', () => { window.__clr = window.RIDE.time.real; }); window.RIDE.combat.bot(true, 'human'); });
  for (let i = 0; i < 4000; i++) { if (await p.evaluate(() => window.__clr != null)) break; if (i % 20 === 0) await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.devKill && !/intro|arrive|clear/.test(S.mode)) S.devKill(); }); await Q.tick(p, 3, i % 4 === 3); }
  const fr = [];
  for (let k = 0; k < (+process.env.RVN || 8); k++) { for (let j = 0; j < 200; j++) { if (await p.evaluate((t) => window.RIDE.time.real - window.__clr >= t, k * 0.5)) break; await Q.tick(p, 1, false); } await Q.tick(p, 1, true); const f = path.join(TMP, `${name}_${k}.png`); await (p.shellPage || p).screenshot({ path: f }); fr.push(f); }
  const st = await p.evaluate(() => ({ txt: (document.getElementById('ui') || document.body).innerText.slice(0, 400), rw: window.RIDE.rewind && window.RIDE.rewind.stat() }));
  const o = path.join(OUT, `${name}.jpg`), png = o.replace(/\.jpg$/, '.png'); execFileSync('python3', [path.join(__dirname, 'sheet.py'), png, ...fr], { env: Object.assign({}, process.env, { H: '420', COLS: '8' }) });
  execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${png}').convert('RGB'); s=min(1,1600/im.width); im.resize((round(im.width*s),round(im.height*s))).save('${o}', quality=82)`]); fs.unlinkSync(png);
  console.log(JSON.stringify(st), r.errs.length ? r.errs.slice(0, 3) : ''); await b.close(); })();
