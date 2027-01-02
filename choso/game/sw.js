// 端末に残す仕組み：一度読んだ物は端末に置き、次からは変わった物だけを取り寄せる。
// 物の新旧は、公開の時に作る files.json（道 → 中身の sha1 の頭16桁。tools/release.sh）だけで決める。中身を必ず確かめてから残すので、公開直後の古い写しを掴まない。
// 困った時は ?nosw を付けて開く（登録を消し、置いた物も消す）
const BOX = 'choso-files-1', base = new URL('./', self.location).href; let list = null, asked = 0, going = null;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16), key = (p, h) => base + '__f/' + h + '/' + p;
const load = () => going ??= fetch(base + 'files.json', { cache: 'no-store' }).then(async r => { if (!r.ok) throw 0; const j = await r.json(); list = j.f; asked = Date.now(); const c = await caches.open(BOX); await c.put(base + '__list', new Response(JSON.stringify(j))); return list; }).catch(async () => { if (!list) { const h = await (await caches.open(BOX)).match(base + '__list'); list = h ? (await h.json()).f : {}; } asked = Date.now(); return list; }).finally(() => { going = null; });
const tidy = async () => { const c = await caches.open(BOX), ok = new Set(Object.entries(list ?? {}).map(([p, h]) => key(p, h))); if (ok.size < 50) return; for (const r of await c.keys()) if (r.url.includes('/__f/') && !ok.has(decodeURI(r.url)) && !ok.has(r.url)) await c.delete(r); };
// 残せなくても（容量の上限など）、遊びは止めない
const keep = async (p, h, r) => { const b = await r.arrayBuffer(); if (hex(await crypto.subtle.digest('SHA-1', b)) === h) { try { await (await caches.open(BOX)).put(key(p, h), new Response(b, { headers: { 'content-type': r.headers.get('content-type') ?? '', 'content-length': b.byteLength } })); } catch { } return [b, 1]; } return [b, 0]; };
// 一包み（tools/pack_start.mjs。形は net.js の NET.open と同じ）は、ほどいて一つずつ残す：二回目からは包みを開かず、ばらの物を棚から読む。変わった物だけ取り寄せる決まりもそのまま効く
const TYPE = { json: 'application/json', webp: 'image/webp', wasm: 'application/wasm' };
const unpack = async (r, c) => { const b = new Uint8Array(await r.arrayBuffer()), n = new DataView(b.buffer).getUint32(4, true), o = 8 + n; for (const [q, a, l, z] of JSON.parse(new TextDecoder().decode(b.subarray(8, o)))) { const h = list[q]; if (!h || await c.match(key(q, h))) continue; const d = b.slice(o + a, o + a + l); const [x] = await keep(q, h, new Response(z ? new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw')) : d, { headers: { 'content-type': TYPE[q.split('.').pop()] ?? 'application/octet-stream' } })); x.transfer?.(0); d.buffer.transfer?.(0); } b.buffer.transfer?.(0); };
async function serve(e, p) {
  if (!list) await load(); const h = list[p]; if (!h) return fetch(e.request);
  const c = await caches.open(BOX), hit = await c.match(key(p, h)); if (hit) return hit;
  const r = await fetch(e.request.url, { cache: 'no-cache' }); if (r.status !== 200) return r;
  const type = r.headers.get('content-type') ?? ''; let [b, ok] = await keep(p, h, r); if (!ok) { const r2 = await fetch(e.request.url, { cache: 'reload' }).catch(() => null); if (r2?.status === 200) [b, ok] = await keep(p, h, r2); }
  return new Response(b, { headers: { 'content-type': type } });
}
self.addEventListener('install', () => self.skipWaiting());
// 初めての回は、開いている頁を受け持たない（claim しない）：読み込みの最中に保存も重なると、記憶の山が200MB上がった。初回の分は、遊び始めた後に頁から頼まれて、一つずつ残す
self.addEventListener('activate', e => e.waitUntil(0));
self.addEventListener('fetch', e => {
  const q = e.request, u = q.url.split('#')[0]; if (q.method !== 'GET' || !u.startsWith(base) || q.headers.has('range') || u.includes('?nosw') || u.includes('?hatsu') || q.referrer.includes('?hatsu')) return; /* ?hatsu：初めての回の裏方（engine.js の FIRST）。ここで写すと、読み込みの最中に記憶が 200MB 近く増える */ let p = u.slice(base.length); if (p.includes('__')) return;
  if (q.mode === 'navigate' && !/^(index\.html)?(\?|$)/.test(p)) return; /* 別の頁（hakaru/ など）は、そのまま通す。前は、どの頁を開いてもゲームの表紙を返していて、重さを測る頁が開けなかった */
  if (q.mode === 'navigate') { e.respondWith((async () => { await load(); e.waitUntil(tidy()); const h = list['index.html'], c = await caches.open(BOX), hit = h && await c.match(key('index.html', h)); if (hit) return hit; try { const r = await fetch(base + 'index.html', { cache: 'no-cache' }); if (h && r.status === 200) { const [b] = await keep('index.html', h, r); return new Response(b, { headers: { 'content-type': 'text/html; charset=utf-8' } }); } return r; } catch (x) { return new Response('通信できません', { status: 503 }); } })()); return; }
  p = p.split('?')[0]; if (p === 'files.json' || p === 'sw.js' || p.startsWith('assets/eiga/')) return; /* 録画は素通し：端末に残さない（大きく、途中からの取り寄せで読まれる。docs/88 §102） */ e.respondWith(serve(e, p).catch(() => fetch(q)));
});
// 初めての回は、登録より先に読み終えた物がある。遊び始めた後で、それも残しておく（ブラウザの写しから取るので、ふつう通信しない）
self.addEventListener('message', e => { if (e.data?.keep) e.waitUntil((async () => { if (!list) await load(); const c = await caches.open(BOX); for (const u of e.data.keep) { const p = u.split(/[?#]/)[0].slice(base.length), h = list[p]; if (!h || await c.match(key(p, h))) continue; try { const r = await fetch(u, { cache: 'force-cache' }); if (r.status === 200 && p.endsWith('.pack')) await unpack(r, c); else if (r.status === 200) { const [b] = await keep(p, h, r); b.transfer?.(0); /* 溜めずに、一つずつ手放す */ } } catch { } } })()); });
