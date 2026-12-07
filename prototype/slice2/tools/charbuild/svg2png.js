// SVG を PNG に（Chromium で描く）。node tools/charbuild/svg2png.js in.svg out.png [倍率]
const fs = require('fs'), path = require('path');
(async () => {
  const src = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]), k = +(process.argv[4] || 1);
  const svg = fs.readFileSync(src, 'utf8'); const m = svg.match(/width="([\d.]+)" height="([\d.]+)"/); const W = Math.ceil(+m[1]), H = Math.ceil(+m[2]);
  const b = await require('playwright').chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: k });
  await p.setContent('<!doctype html><html><body style="margin:0">' + svg + '</body></html>'); await p.screenshot({ path: out, clip: { x: 0, y: 0, width: W, height: H }, omitBackground: /\.png$/.test(out) && !!process.env.ALPHA });
  await b.close(); console.log(out);
})();
