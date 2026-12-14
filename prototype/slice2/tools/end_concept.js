// 飆の見た目の案の仮の画を撮る（docs/150 §19）。tools/end_concept.html を案（A・B・C）× 振り（v）で開いて撮る。
//   node tools/end_concept.js <出力のフォルダ> [案=A,B,C] [振りの数=4]  → <案><v>.png
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const PROTO = path.join(__dirname, '..', '..'), THREE_DIR = path.join(__dirname, '..', 'vendor', 'three@0.187.0');
(async () => { const out = path.resolve(process.argv[2] || 'shots/endconcept'), cs = (process.argv[3] || 'A,B,C').split(','), nv = +(process.argv[4] || 4); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const c of cs) for (let v = 0; v < nv; v++) { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', (r) => { const f = path.join(THREE_DIR, new URL(r.request().url()).pathname.replace('/npm/three@0.187.0/', '')); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } } : { status: 404, body: '' }); });
    await p.route('http://slice.local/**', (r) => { const f = path.join(PROTO, decodeURIComponent(new URL(r.request().url()).pathname)); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'text/html' } : { status: 404, body: '' }); });
    await p.goto(`http://slice.local/slice2/tools/end_concept.html?c=${c}&v=${v}`); await p.waitForFunction(() => window.__done, null, { timeout: 120000 }).catch(() => errs.push('timeout'));
    await p.screenshot({ path: path.join(out, `${c}${v}.png`) }); console.log(c, v, errs.join(' | ') || 'ok'); await p.close(); }
  await b.close(); })();
