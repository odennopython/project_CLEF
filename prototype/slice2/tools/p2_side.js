// P2（docs/128 §11）：遊びの画と、道を走って出ていく画を左右に並べる（倍率 2）。node tools/p2_side.js [stage=1] → shots/p2/side_s<n>.jpg
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ST = process.argv[2] || '1', OUT = path.join(SLICE2, 'shots', 'p2');
(async () => { const b = await launch(); const { p } = await open(b, 390, 844, 2, `stage=${ST}&autostart&bot=human&seed=7&q=high&noteach&set=boss`, { shell: true, live: true }); const pg = p.shellPage;
  const ff = (n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, false); return window.RIDE.state.phase; }, n).catch(() => '');
  await ff(200); await pg.waitForTimeout(2500); const A = path.join(OUT, `_side_a.png`), B = path.join(OUT, `_side_b.png`); await pg.screenshot({ path: A });
  for (let i = 0; i < 3 && (await ff(1)) !== 'clear'; i++) { for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }).catch(() => false); if (ok) break; await ff(30); } for (let k = 0; k < 12 && (await ff(60)) !== 'clear'; k++); }
  await ff(240); await pg.waitForTimeout(800); await p.evaluate(() => { const el = document.querySelector('#ui .stclear'); return !!(el && el._go && el._go()); });
  await pg.waitForTimeout(4000); await pg.screenshot({ path: B });
  const o = path.join(OUT, `side_s${ST}.jpg`); execFileSync('python3', ['-c', `from PIL import Image\na=Image.open('${A}').convert('RGB');b=Image.open('${B}').convert('RGB')\nw=a.width;o=Image.new('RGB',(w*2+16,a.height),(16,14,30));o.paste(a,(0,0));o.paste(b,(w+16,0))\nif o.width>1600: o=o.resize((1600,int(o.height*1600/o.width)))\no.save('${o}',quality=86)`]);
  fs.unlinkSync(A); fs.unlinkSync(B); console.log(o); await b.close(); })();
