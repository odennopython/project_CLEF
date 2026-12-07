// アイコンと iOS の起動画像を SVG から PNG に書き出す（docs/78 §47）。Chromium（playwright）で描く。
//   node tools/icons.js
// 元の絵（UI 担当が置く）：assets/brand/icon.svg（正方形。角丸は OS が付けるので付けない）、
//   assets/brand/icon-maskable.svg（任意。無ければ icon.svg を 80% に縮めて背景で囲む＝Android の円・角丸の切り抜きに耐える）、
//   assets/brand/splash.svg（任意。起動画像の中央に置く絵。無ければ icon.svg を幅の 28% で中央に）。
//   どれも無ければ、下の仮の絵（PLACEHOLDER）で作る。差し替えたらもう一度実行し、node tools/swlist.js も実行する。
// 書き出し：icons/ の favicon-32.png・apple-touch-icon.png（180）・icon-192.png・icon-512.png・icon-maskable-512.png・favicon.svg、
//   iOS の起動画像 icons/splash-<幅>x<高さ>.png（縦の iPhone の主な解像度。index.html の apple-touch-startup-image と対）。
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), BRAND = path.join(ROOT, 'assets', 'brand'), OUT = path.join(ROOT, 'icons');
const BG = '#0d0a1c';   // index.html の背景・manifest の background_color と同じ
// 仮の絵：藍の地に、風を切る細い弧が 1 本（文字なし）
const PLACEHOLDER = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23245a"/><stop offset="1" stop-color="#0d0a1c"/></linearGradient>
<linearGradient id="s" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f6e7c8" stop-opacity="0"/><stop offset=".55" stop-color="#f6e7c8"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#g)"/><path d="M92 372 C 196 300, 300 214, 420 132 C 318 230, 214 318, 92 372 Z" fill="url(#s)"/><circle cx="378" cy="150" r="5" fill="#fff" opacity=".85"/></svg>`;
// 縦の iPhone（CSS の幅×高さ、画素比）。起動画像は画素の大きさで作る
const PHONES = [[430, 932, 3], [393, 852, 3], [428, 926, 3], [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [414, 736, 3], [375, 667, 2], [320, 568, 2], [440, 956, 3], [402, 874, 3]];
const read = (f) => (fs.existsSync(path.join(BRAND, f)) ? fs.readFileSync(path.join(BRAND, f), 'utf8') : null);
(async () => {
  const icon = read('icon.svg') || PLACEHOLDER, mask = read('icon-maskable.svg'), splash = read('splash.svg');
  const src = read('icon.svg') ? 'assets/brand/icon.svg' : '仮の絵（tools/icons.js の PLACEHOLDER）';
  fs.mkdirSync(OUT, { recursive: true });
  const b = await require('playwright').chromium.launch(), p = await b.newPage();
  const uri = (svg) => 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
  async function shot(file, w, h, html) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<!doctype html><html><body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${BG}">${html}</body></html>`);
    await p.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))));
    await p.screenshot({ path: path.join(OUT, file), clip: { x: 0, y: 0, width: w, height: h }, omitBackground: false });
  }
  const full = (svg, s) => `<img src="${uri(svg)}" width="${s}" height="${s}" style="display:block">`;
  for (const [f, s] of [['favicon-32.png', 32], ['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) await shot(f, s, s, full(icon, s));
  await shot('icon-maskable-512.png', 512, 512, mask ? full(mask, 512) : `<div style="width:512px;height:512px;display:flex;align-items:center;justify-content:center">${full(icon, 410)}</div>`);
  fs.writeFileSync(path.join(OUT, 'favicon.svg'), icon);
  const tags = [];
  for (const [w, h, r] of PHONES) {
    const W = w * r, H = h * r, f = `splash-${W}x${H}.png`, s = Math.round(W * 0.28);
    await shot(f, W, H, `<div style="width:${W}px;height:${H}px;display:flex;align-items:center;justify-content:center">${splash ? `<img src="${uri(splash)}" style="width:${W}px;height:${H}px;object-fit:contain">` : full(icon, s).replace('display:block', 'display:block;border-radius:' + Math.round(s * 0.22) + 'px')}</div>`);
    tags.push(`<link rel="apple-touch-startup-image" media="(device-width:${w}px) and (device-height:${h}px) and (-webkit-device-pixel-ratio:${r}) and (orientation:portrait)" href="icons/${f}">`);
  }
  // 共有時のカード（OGP 1200×630）：assets/brand/og.svg があればそれ、無ければ logo.svg か icon を中央に
  const og = read('og.svg'), logo = read('logo.svg');
  await shot('og.png', 1200, 630, og ? `<img src="${uri(og)}" width="1200" height="630" style="display:block">` : `<div style="width:1200px;height:630px;display:flex;align-items:center;justify-content:center">${logo ? `<img src="${uri(logo)}" style="max-width:760px;max-height:420px">` : full(icon, 360)}</div>`);
  await b.close();
  const IX = path.join(ROOT, 'index.html'), ix = fs.readFileSync(IX, 'utf8');   // index.html の <!--startup-->…<!--/startup--> の間を書き換える
  if (/<!--startup-->[\s\S]*?<!--\/startup-->/.test(ix)) fs.writeFileSync(IX, ix.replace(/<!--startup-->[\s\S]*?<!--\/startup-->/, '<!--startup-->' + tags.join('') + '<!--/startup-->'));
  fs.writeFileSync(path.join(OUT, 'startup.html'), '<!-- tools/icons.js が作る。index.html の <head> に同じ物を置く（起動画像） -->\n' + tags.join('\n') + '\n');
  const kb = fs.readdirSync(OUT).reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0) / 1024;
  console.log(`元の絵：${src}。icons/ に ${fs.readdirSync(OUT).length} 個、${kb.toFixed(0)}KB`);
})();
