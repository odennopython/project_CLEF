// 素体の確認用の撮影：node tools/charbuild/preview.js <glb|vrm の道> <出力.jpg> [視点の組＝body|face|all]
// ゲームと同じセル塗り（shade.js）で、全身の三面・斜め・顔の寄りを並べて 1 枚にする。KIND=1 で全部を肌として塗る（素体の形を見る）。
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const PROTO = path.join(__dirname, '..', '..', '..');
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary', '.png': 'image/png' };
const VIEWS = {
  front: [0, 0.8, 4.2, 0, 0.76, 0, 24], side: [4.2, 0.8, 0, 0, 0.76, 0, 24], back: [0, 0.8, -4.2, 0, 0.76, 0, 24], q: [2.6, 1.1, 3.3, 0, 0.76, 0, 24],
  face: [0.0, 1.40, 0.62, 0, 1.385, 0, 24], faceq: [0.33, 1.42, 0.55, 0, 1.385, 0.0, 24], faces: [0.64, 1.40, 0.0, 0, 1.385, 0, 24],
  hand: [0.62, 1.55, 0.25, 0.6, 1.2, 0, 26], top: [0.3, 2.4, 1.2, 0, 1.0, 0, 30],
};
// 任意の視点：'x:y:z:tx:ty:tz:fov'（寄りの正方形の画）
const SETS = { body: ['front', 'side', 'back', 'q'], face: ['face', 'faceq', 'faces'], all: ['front', 'side', 'back', 'q', 'face', 'faceq', 'faces'] };
(async () => {
  const src = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]), set = (process.argv[4] || 'all').split(',').flatMap((k) => SETS[k] || [k]);
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const errs = []; const files = [];
  for (const v of set) {
    const tall = !/^face|hand|:/.test(v), W = tall ? 360 : 400, H = tall ? 720 : 400;
    const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.route('http://cb.local/**', (r) => { const u = decodeURIComponent(new URL(r.request().url()).pathname); const f = u === '/model' ? src : u === '/preview.html' ? path.join(__dirname, 'preview.html') : path.join(PROTO, u.replace(/^\/slice2/, 'slice2'));
      if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); });
    await p.goto('http://cb.local/preview.html'); await p.waitForFunction('window.ready');
    await p.evaluate(async ([k, c, w]) => { await window.load('/model', Object.assign(k != null ? { kind: k } : {}, { clay: c, wire: w })); }, [process.env.KIND != null ? +process.env.KIND : null, !!process.env.CLAY, !!process.env.WIRE]);
    await p.evaluate((vw) => window.shot(vw), VIEWS[v] || v.split(':').map(Number));
    const f = out + '_' + v.replace(/[:.]/g, '_') + '.png'; await p.screenshot({ path: f }); files.push(f); await p.close(); }
  execFileSync('python3', [path.join(__dirname, '..', 'sheet.py'), out, ...files], { env: Object.assign({}, process.env, { H: process.env.H || 720 }) });
  for (const f of files) fs.unlinkSync(f);
  console.log(JSON.stringify({ out, errs })); await b.close(); })();
