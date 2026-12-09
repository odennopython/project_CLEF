// 確かめ用の小さな静的サーバ（127.0.0.1 の空いた番号）。www/ をアプリの根（capacitor://localhost/）と同じ形で出す。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.opus': 'audio/ogg', '.wav': 'audio/wav' };

export function serve(root, extra = {}) {
  const hits = [];
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); const pn = decodeURIComponent(u.pathname);
    hits.push(pn);
    if (extra[pn]) { res.writeHead(200, { 'content-type': MIME[path.extname(pn)] || 'text/html; charset=utf-8', 'cache-control': 'no-store' }); return res.end(extra[pn]); }
    const f = path.join(root, pn.endsWith('/') ? pn + 'index.html' : pn);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ origin: 'http://127.0.0.1:' + srv.address().port, hits, close: () => new Promise((r) => srv.close(r)) })));
}
