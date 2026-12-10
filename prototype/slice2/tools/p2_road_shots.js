// P2（docs/128 §10）：殻の道の見た目を撮る。node tools/p2_road_shots.js [from=1] [印=road]
//   殻を live で開き、S<from> からクリアの口で次へ。道に入って 2.5 秒の所から 0.1 秒ごとに 6 コマ（動き）、4.5 秒の所で 1 枚（静止画、倍率 2）を撮る
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const FROM = process.argv[2] || '1', TAG = process.argv[3] || 'road', OUT = path.join(SLICE2, 'shots', 'p2'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch(); const { p } = await open(b, 390, 844, 2, `stage=${FROM}&autostart&bot=human&seed=7&q=high&noteach`, { shell: true, live: true }); const pg = p.shellPage;
  await pg.waitForTimeout(4000); await p.evaluate(() => { try { sessionStorage.setItem('kz.card', '1'); } catch (e) { /* */ } window.RIDE.skFlow.next({ stage: window.RIDE.stages.n }); });
  const t0 = Date.now(), at = (s) => pg.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t0))), files = [];
  await at(2.5); for (let i = 0; i < 6; i++) { const f = path.join(OUT, `_rd_${TAG}_${i}.png`); await pg.screenshot({ path: f }); files.push(f); await pg.waitForTimeout(100); }
  await at(+(process.env.AT || 4.5)); await pg.screenshot({ path: path.join(OUT, `road_${TAG}_still.jpg`), type: 'jpeg', quality: 88 });
  const o = path.join(OUT, `road_${TAG}_motion.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), o + '.png', ...files], { env: Object.assign({}, process.env, { COLS: '6', H: '560' }) });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${o}.png').convert('RGB').save('${o}', quality=84)`]); fs.unlinkSync(o + '.png'); for (const f of files) fs.unlinkSync(f);
  console.log(JSON.stringify({ still: `road_${TAG}_still.jpg`, motion: `road_${TAG}_motion.jpg`, log: await pg.evaluate(() => window.KZShell.log) })); await b.close(); })();
