// 審査の土台：その時点の game/ と design/ を写し取り、写しだけを撮る（撮影中に誰かが保存しても混ざらない）
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), MT = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', json: 'application/json', webp: 'image/webp', bin: 'application/octet-stream', jpg: 'image/jpeg', png: 'image/png', ogg: 'audio/ogg', m4a: 'audio/mp4', wav: 'audio/wav', wasm: 'application/wasm' };
const sha = f => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12);
function walk(d, o = []) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p, o) : o.push(p); } return o; }
exports.ROOT = ROOT; exports.sha = sha;
exports.args = () => { const a = process.argv.slice(2), o = { _: [] }; for (let i = 0; i < a.length; i++) a[i].startsWith('--') ? o[a[i].slice(2)] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true : o._.push(a[i]); return o; };
// --snap <場所> で前に写した物をもう一度使う（直す前後を同じ条件で撮るとき）
let mine = null; exports.snapshot = (dir) => { if (dir) return path.resolve(dir); const d = mine = fs.mkdtempSync(path.join(os.tmpdir(), 'choso-review-')); fs.cpSync(ROOT + '/game', d + '/game', { recursive: true }); fs.cpSync(ROOT + '/design', d + '/design', { recursive: true });
  // 誰かが書いている最中の写しは、部品どうしの版が食い違う（偽の欠陥になる）。直前90秒の変更を知らせる
  const now = Date.now(), hot = walk(ROOT + '/game').filter(f => /\/(js|world)\//.test(f) && now - fs.statSync(f).mtimeMs < 9e4).map(f => path.relative(ROOT, f)); if (hot.length) console.log('★直前に書き換えられた部品がある。色や形の壊れ方が食い違いのせいかもしれない。落ち着いてから撮り直すこと：', hot.join(' ')); return d; };
exports.hashes = snap => Object.fromEntries(walk(snap + '/game').filter(f => !f.includes('/vendor/')).map(f => [path.relative(snap, f), sha(f)]));
exports.open = async (snap, w, h, url, log = [], init) => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]), f; if (u === '/__studio.html') f = path.join(__dirname, 'studio.html'); else if (u.startsWith('/__review/')) f = path.join(__dirname, u.slice(10)); else if (u.startsWith('/design/')) f = path.join(snap, u); else f = path.join(snap, 'game', u.replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[f.split('.').pop()] || 'text/plain', 'cache-control': 'no-store' }); r.end(d); }); });
  await new Promise(k => srv.listen(0, k)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('console', m => { if (['error', 'warning'].includes(m.type()) && log.length < 60) log.push(`${m.type()} ${m.text().slice(0, 500)}`); }); p.on('pageerror', e => log.push('例外 ' + String(e.stack).slice(0, 500))); p.setDefaultTimeout(900000); if (init) await p.addInitScript(o => Object.assign(window, o), init);
  await p.goto(`http://localhost:${srv.address().port}${url}`); return { p, log, close: async () => { await b.close(); srv.close(); } };
};
exports.save = (f, dataUrl) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(dataUrl.split(',')[1], 'base64')); };
exports.names = (snap, d, need) => { const q = `${snap}/game/assets/${d}`; return fs.existsSync(q) ? fs.readdirSync(q).filter(f => f.endsWith('.json') && need.every(x => fs.existsSync(`${q}/${f.slice(0, -5)}${x}`))).map(f => f.slice(0, -5)) : []; };
// 自分で写した物は、--keep が無ければ終わりに消す
exports.drop = keep => { if (mine && !keep) fs.rmSync(mine, { recursive: true, force: true }); };
exports.stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '').replace(/(\d{8})/, '$1-');
