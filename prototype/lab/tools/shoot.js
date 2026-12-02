// 基準の絵を headless で撮る。 node tools/shoot.js [--out dir] [--q "a=0&c=0"] [--shots 1,2,3] [--size 1280x720 | 844x390@2] [--tag name]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const LAB = path.join(__dirname, '..');
const THREE_DIR = process.env.THREE_DIR || '/tmp/claude-0/-home-user-project-clef/ddc361ce-c7be-5fbf-be6c-1404685823b9/scratchpad/three_new/package';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const SC = '/tmp/claude-0/-home-user-project-clef/ddc361ce-c7be-5fbf-be6c-1404685823b9/scratchpad/LC';
const VRM_LIB = process.env.VRM_LIB || SC + '/vrmpkg/lib/three-vrm.module.min.js', VRM_FILE = process.env.VRM_FILE || SC + '/models/madjin_vrm-samples_master_vroid_stable_AvatarSample_B.vrm';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json' };
async function open(browser, w, h, dpr, q) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }); const errs = [];
  p.on('pageerror', (e) => errs.push('PAGE ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text().slice(0, 300)); });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', (r) => { const f = path.join(THREE_DIR, new URL(r.request().url()).pathname.replace('/npm/three@0.187.0/', '')); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } } : { status: 404, body: '' }); });
  // ?nagi：three-vrm と VRM は手元の写しを返す（作業用。リポジトリには置かない）。lab_char は隣のフォルダ
  await p.route('https://cdn.jsdelivr.net/npm/@pixiv/three-vrm@3.6.1/**', (r) => { const f = VRM_LIB; r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } } : { status: 404, body: '' }); });
  await p.route('https://raw.githubusercontent.com/**', (r) => { const f = VRM_FILE; r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'model/gltf-binary', headers: { 'access-control-allow-origin': '*' } } : { status: 404, body: '' }); });
  await p.route('http://lab.local/**', (r) => { const pn = decodeURIComponent(new URL(r.request().url()).pathname); const f = pn.startsWith('/lab_char/') ? path.join(LAB, '..', pn) : path.join(LAB, pn); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); });
  await p.goto('http://lab.local/index.html?manual&' + q); await p.waitForFunction('window.__lab && window.__lab.ready', null, { timeout: 180000 }).catch(() => errs.push('timeout'));
  return { p, errs };
}
module.exports = { open, LAB };
if (require.main === module) (async () => {
  const out = arg('out', path.join(LAB, 'shots')), q = arg('q', ''), tag = arg('tag', ''), size = arg('size', '1280x720'), m = size.match(/(\d+)x(\d+)(?:@(\d+))?/), w = +m[1], h = +m[2], dpr = +(m[3] || 1);
  const list = arg('shots', '1,2,3,4,5,6,7,8,9,10').split(',').map(Number); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const t0 = Date.now(); const { p, errs } = await open(b, w, h, dpr, q); const stats = {};
  for (const n of list) { const r = await p.evaluate((n) => { __lab.setShot(n); __lab.frame(12); return { name: __lab.shots[n - 1].name, info: __lab.frame(12) }; }, n); stats[r.name] = r.info; await p.screenshot({ path: path.join(out, (tag ? tag + '_' : '') + r.name + '.png'), timeout: 180000 }); }
  const s0 = Object.values(stats)[0]; console.log(JSON.stringify({ q, size, ms: Date.now() - t0, calls: Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, v.calls])), tris: Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, v.tris])), mem: s0 && { texMB: s0.texMB, skyMB: s0.skyMB, shadowMB: s0.shadowMB, rtMB: s0.rtMB, textures: s0.tex, glb: s0.glb }, errs: errs.slice(0, 8) }));
  fs.writeFileSync(path.join(out, (tag ? tag + '_' : '') + 'stats.json'), JSON.stringify({ q, size, stats, errs }, null, 1)); await b.close();
})();
