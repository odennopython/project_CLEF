// ea_sheet.js：docs/139 の設計画（assets/design/139_*.svg）を PNG に焼く。
//   node tools/ea_sheet.js [a.svg b.svg ...]   引数なしなら 139_*.svg 全部
// 大きさは SVG の width/height のまま（deviceScaleFactor 1）。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const dir = path.join(__dirname, '..', 'assets', 'design');
  let files = process.argv.slice(2);
  if (!files.length) files = fs.readdirSync(dir).filter((f) => /^139_.*\.svg$/.test(f)).map((f) => path.join(dir, f));
  const br = await chromium.launch();
  for (const f of files) {
    const svg = fs.readFileSync(f, 'utf8');
    const W = +(/width="(\d+)"/.exec(svg) || [])[1], H = +(/height="(\d+)"/.exec(svg) || [])[1];
    const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await pg.setContent(`<html><body style="margin:0">${svg}</body></html>`);
    await pg.waitForTimeout(150);
    const out = f.replace(/\.svg$/, '.png');
    await pg.screenshot({ path: out, clip: { x: 0, y: 0, width: W, height: H } });
    await pg.close();
    console.log(path.basename(f), '->', path.basename(out), W + 'x' + H);
  }
  await br.close();
})();
