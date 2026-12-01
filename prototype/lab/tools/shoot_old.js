// 旧 ride（three r128）の夕方を、同じ大きさで撮る（比較用）。 node tools/shoot_old.js outdir
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const THREE = fs.readFileSync(process.env.THREE_OLD || '/tmp/claude-0/-home-user-project-clef/ddc361ce-c7be-5fbf-be6c-1404685823b9/scratchpad/vendor/package/build/three.min.js');
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const errs = [];
  for (const [tag, q] of [['chase', ''], ['side', '&cam=side']]) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => errs.push('PAGE ' + e.message));
    await p.route('https://cdnjs.cloudflare.com/**', (r) => r.fulfill({ body: THREE, contentType: 'application/javascript' }));
    await p.goto('file://' + path.join(__dirname, '../../ride/index.html') + '?autostart&manual&bot=human&hq&theme=' + (process.env.THEME || 'eve') + q); await p.waitForTimeout(2500);
    for (let i = 0; i < 260; i++) { await p.evaluate(() => __ride.tick(1 / 20)); if (i === 40 || i === 250) { await p.evaluate(() => { for (const el of document.querySelectorAll('body > *:not(canvas)')) el.style.visibility = 'hidden'; }); await p.screenshot({ path: path.join(out, `old_${tag}_${i}.png`) }); await p.evaluate(() => { for (const el of document.querySelectorAll('body > *:not(canvas)')) el.style.visibility = ''; }); await p.screenshot({ path: path.join(out, `old_${tag}_${i}_ui.png`) }); } }
    const st = await p.evaluate(() => { const r = __ride.gfx && __ride.gfx.renderer; return r ? { calls: r.info.render.calls, tris: r.info.render.triangles } : null; }); console.log(tag, JSON.stringify(st)); await p.close();
  }
  console.log('ERR', JSON.stringify(errs.slice(0, 4))); await b.close();
})();
