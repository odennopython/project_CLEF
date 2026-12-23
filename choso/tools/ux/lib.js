// 計測の共通部分：写しの game/ を配って Chromium(SwiftShader) で開く。使い方は measure.js を見る
// ROOT=写しの game/ への道（git archive HEAD choso/game | tar x で作る）
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.ROOT || path.join(__dirname, '../../game');
const mt = { js: 'text/javascript', html: 'text/html', json: 'application/json', webp: 'image/webp', bin: 'application/octet-stream' };
exports.open = (w, h, { q = '?test=1&dpr=1', touch = true, safe, ready = true } = {}) => new Promise(done => {
  const s = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': mt[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0, async () => {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }), p = await c.newPage(), er = [];
    p.on('pageerror', e => er.push(e.message)); p.on('console', m => m.type() === 'error' && er.push(m.text().slice(0, 200)));
    if (safe) { const cd = await c.newCDPSession(p); await cd.send('Emulation.setSafeAreaInsetsOverride', { insets: safe }).catch(e => console.log('safe area 不可:', e.message)); }
    await p.goto(`http://localhost:${s.address().port}/${q}`); if (ready) await p.waitForFunction('window.__g&&__g.ready', undefined, { timeout: 60000 });
    if (ready) await p.evaluate(() => { const o = __g.W.origin ?? { x: 0, z: 0 }; window.OX = o.x; window.OZ = o.z; }); // 最初の島の原点。場面はすべてここからの位置で書く
    done({ p, c, b, er, close: async () => { await b.close(); s.close(); } });
  });
});
