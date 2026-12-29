// 本物の頁を立てたままにする：node tatsu.cjs <組んだ形> [幅 高さ 倍率] [&url]　→ CDP 9333。撮るのは toru.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [root, w = 844, h = 390, k = 1, q = '', port = 9333] = process.argv.slice(2), MT = { js: 'text/javascript', html: 'text/html', json: 'application/json', webp: 'image/webp', svg: 'image/svg+xml', wasm: 'application/wasm' };
(async () => {
  const s = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u.startsWith('/moto/') ? path.join(__dirname, '../../js/movie', u.slice(6)) : path.join(root, decodeURIComponent(u).replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r); }); await new Promise(o => s.listen(0, o));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--remote-debugging-port=' + port, '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, hasTouch: true, deviceScaleFactor: +k, serviceWorkers: 'block' });
  p.on('pageerror', e => console.log('誤り', (e.stack ?? e.message).slice(0, 500))); p.on('console', m => /error|warn/.test(m.type()) && !/GL Driver|GPU stall/.test(m.text()) && console.log(m.type(), m.text().slice(0, 300)));
  // KARA=1 の間は描かない（計算だけ）
  await p.addInitScript(() => { window.KARA = 1; { const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { const w = t => window.TOMERU ? r(w) : f(t); return r(w); }; } /* TOMERU=1 の間は頁の輪を止め、撮る側が一コマずつ進める */ const Q = WebGL2RenderingContext.prototype; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'blitFramebuffer']) { const f = Q[k]; Q[k] = function (...a) { if (window.KARA) return; return f.apply(this, a); }; } });
  await p.goto(`http://localhost:${s.address().port}/?nosw${q}`); await p.waitForFunction('window.__g&&__g.mode=="title"', null, { timeout: 180000, polling: 300 }); console.log('題名まで来た');
})();
