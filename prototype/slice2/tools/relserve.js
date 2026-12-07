// 検査用の小さな配信器（docs/78 §47。tools/rel_check.js・boot_perf.js が使う）：GitHub Pages と同じ道（/project_CLEF/…）、ETag（中身の sha1）・Last-Modified・304・Cache-Control max-age=600・無い物は 404（リポジトリ直下の 404.html）。
//   serve(port, { root, rewrite(body, rel) }) … root：配る木（既定はこのリポジトリ）。rewrite：文字の中身を差し替える（比べる用に、古い版の CDN の URL を手元へ向ける等）
//   OVERRIDE[道] に文字列を入れると、その物の末尾に足して配る（版の差し替えの検査）
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const REPO = path.join(__dirname, '..', '..', '..'), BASE = '/project_CLEF/';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2', '.glb': 'model/gltf-binary', '.vrm': 'application/octet-stream', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.wav': 'audio/wav' };
const OVERRIDE = {};   // 道（/project_CLEF/… の後ろ）→ 足す文字列
function serve(port, opt = {}) {
  const ROOT = opt.root || REPO, base = opt.base || BASE;
  const sockets = new Set(), log = [];
  const srv = http.createServer((q, s) => {
    const u = new URL(q.url, 'http://x'); log.push(u.pathname);
    if (!u.pathname.startsWith(base)) { s.writeHead(404); return s.end('not found'); }
    const rel = decodeURIComponent(u.pathname.slice(base.length)); let f = path.join(ROOT, rel);
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { const nf = path.join(REPO, '404.html'); s.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); return s.end(fs.existsSync(nf) ? fs.readFileSync(nf) : 'not found'); }
    let body = fs.readFileSync(f); if (opt.rewrite && /\.(html|js|mjs|css)$/.test(f)) body = Buffer.from(opt.rewrite(body.toString('utf8'), rel));
    if (OVERRIDE[rel]) body = Buffer.concat([body, Buffer.from(OVERRIDE[rel])]);
    const et = '"' + crypto.createHash('sha1').update(body).digest('hex') + '"', lm = fs.statSync(f).mtime.toUTCString();
    const h = { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', etag: et, 'last-modified': lm, 'cache-control': 'max-age=600', 'access-control-allow-origin': '*' };
    if (q.headers['if-none-match'] === et) { s.writeHead(304, h); return s.end(); }
    s.writeHead(200, Object.assign(h, { 'content-length': body.length })); s.end(body);
  });
  srv.on('connection', (c) => { sockets.add(c); c.on('close', () => sockets.delete(c)); });
  return new Promise((res) => srv.listen(port, '127.0.0.1', () => res({ log, close: () => new Promise((r) => { for (const c of sockets) c.destroy(); srv.close(() => r()); }) })));
}
module.exports = { serve, OVERRIDE, BASE, REPO, MIME };
