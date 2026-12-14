// TR（docs/156 §19.11）：起動で canvas・JS で描いていた町の絵を、同じ関数で描いて生の RGBA を焼く（assets/paint/<名>.rgba.gz と meta.json）。
//   node tools/bake_paint.js           … 焼き直す（tools/bake_paint.html を headless で開き、js/s6paint.js・js/sky.js の関数をそのまま呼ぶ）
//   node tools/bake_paint.js --check   … 元の js が焼いた時から変わっていないか（変わっていれば 1 で終わる＝焼き直す）
//   焼く物：noise（sky.js makeNoise、256²）・s6road（s6paint.js makeStoneRoad、1024×2048）・s6atlas（s6paint.js makeS6Atlas、1024²）。どれも固定の種＝何度描いても同じ画素。
//   文字（端末の書体で描く看板）は焼かない（焼くと端末の書体と違う絵になる）。
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const { serve } = require('./relserve');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'assets', 'paint');
const SRC = ['js/s6paint.js', 'js/sky.js', 'js/paint.js'];   // 絵の中身を決める js（変わったら焼き直す）
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const srcSha = () => Object.fromEntries(SRC.map((f) => [f, sha(fs.readFileSync(path.join(ROOT, f)))]));
if (process.argv.includes('--check')) { let m = null; try { m = JSON.parse(fs.readFileSync(path.join(OUT, 'meta.json'), 'utf8')); } catch (e) { m = null; }
  const now = srcSha(), bad = !m ? SRC : SRC.filter((f) => m.src[f] !== now[f]); console.log(bad.length ? '焼き直しが要る：' + bad.join(' ') : '焼いた絵は今の js と同じ'); process.exit(bad.length ? 1 : 0); }
(async () => {
  const port = 9300 + Math.floor(Math.random() * 100), R = await serve(port);
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${port}/project_CLEF/prototype/slice2/tools/bake_paint.html`); await p.waitForFunction(() => window.__bake, null, { timeout: 120000 });
  if (errs.length) throw new Error(errs.join(' / '));
  fs.mkdirSync(OUT, { recursive: true }); const meta = { v: 1, made: 'tools/bake_paint.js', src: srcSha(), files: {} };
  for (const k of ['noise', 's6road', 's6atlas']) { const [w, h, b64] = await p.evaluate((k) => { const o = window.__bake[k], u = new Uint8Array(o.data); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return [o.w, o.h, btoa(s)]; }, k);
    const raw = Buffer.from(b64, 'base64'); if (raw.length !== w * h * 4) throw new Error(k + ' の大きさ');
    const gz = zlib.gzipSync(raw, { level: 9 }); fs.writeFileSync(path.join(OUT, k + '.rgba.gz'), gz); meta.files[k] = { w, h, sha256: sha(raw), gzBytes: gz.length };
    console.log(k, w + 'x' + h, (gz.length / 1048576).toFixed(2) + 'MB'); }
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
  await b.close(); await R.close();
})().catch((e) => { console.error(e); process.exit(1); });
