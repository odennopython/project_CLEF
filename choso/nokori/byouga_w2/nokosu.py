"""二回目の読み込みを速く保つ：題名までに使った物を、題名の後すぐ、一つずつ端末へ残す。残りは列のいちばん後ろか、頁が隠れた時に。
使い方：python3 nokosu.py <js のフォルダ> <sw.js>（合わせた版の上に当てる）"""
import sys,os,shutil
J,SW=sys.argv[1].rstrip('/'),sys.argv[2]; O={}
def ed(f,rs):
    s=O.get(f) or open(f).read()
    for a,b in rs:
        if s.count(a)!=1: raise SystemExit(f'当たらない {os.path.basename(f)} {s.count(a)}か所：{a[:110]}')
        s=s.replace(a,b)
    O[f]=s
# ---- 端末に残す係
ed(SW,[
("async function serve(e, p) {","""// 棚に包みのまま在る物は、包みから切り出して渡す（ほどき終える前に閉じた人の、二回目のため）。包みは棚の中に置いたまま、要る所だけを読む
const PACKS = ['assets/start_a.pack', 'assets/start_b.pack'], toc = new Map();
const tocOf = async (f, c) => { const h = list?.[f]; if (!h) return null; let k = toc.get(h); if (k) return k; const r = await c.match(key(f, h)); if (!r) return null; const b = await r.blob(), n = new DataView(await b.slice(0, 8).arrayBuffer()).getUint32(4, true); toc.set(h, k = { b, o: 8 + n, m: new Map(JSON.parse(await b.slice(8, 8 + n).text()).map(([q, a, l, z]) => [q, [a, l, z]])) }); return k; };
const cutOf = (k, p) => { const [a, l, z] = k.m.get(p), s = k.b.slice(k.o + a, k.o + a + l); return new Response(z ? s.stream().pipeThrough(new DecompressionStream('deflate-raw')) : s, { headers: { 'content-type': TYPE[p.split('.').pop()] ?? 'application/octet-stream' } }); };
// 包みは中身を確かめずに置いてあるので、渡す時に、一つずつ札と合わせる。合わなければ取り寄せる
const inPack = async (p, c) => { for (const f of PACKS) { const k = await tocOf(f, c); if (!k?.m.has(p)) continue; const r = cutOf(k, p), b = await r.arrayBuffer(); return hex(await crypto.subtle.digest('SHA-1', b)) === list[p] ? new Response(b, { headers: r.headers }) : null; } return null; };
// 残す仕事は、必ず一つずつ。raw：包みをほどかずに置く（題名の後すぐ）。raw でなければ、ほどいて、ばらで残す
let work = Promise.resolve();
const shelve = async (u, raw, have) => { if (!list) await load(); const c = await caches.open(BOX), p = u.split(/[?#]/)[0].slice(base.length) || 'index.html', h = list[p], pk = p.endsWith('.pack'); if (!h) return; const hit = await c.match(key(p, h)); if (hit ? raw || !pk : have) return; if (!pk) { if (!raw && PACKS.some(f => toc.get(list[f])?.m.has(p))) return; /* 包みに在る物は、包みをほどく時に残る */ const r = await fetch(u, { cache: 'force-cache' }); if (r.status === 200) { const [b] = await keep(p, h, r); b.transfer?.(0); } return; }
  // 包みは、記憶に載せずに流して棚へ置く（9.6MB を裏方の手元に広げると、その分が後の山に乗ったままになる）。ほどく時も、棚の上の物を少しずつ切り出す
  if (!hit) { const r = await fetch(u, { cache: 'force-cache' }); if (r.status !== 200) return; await c.put(key(p, h), r); } if (raw) return;
  const k = await tocOf(p, c); for (const q of k?.m.keys() ?? []) { const w = list[q]; if (!w || await c.match(key(q, w))) continue; const [b] = await keep(q, w, cutOf(k, q)); b.transfer?.(0); } await c.delete(key(p, h)); toc.delete(h); };
async function serve(e, p) {"""),
("if (hit) return hit;\n  const r = await fetch(e.request.url, { cache: 'no-cache' });","if (hit) return hit; const pk = await inPack(p, c).catch(() => null); if (pk) return pk;\n  const r = await fetch(e.request.url, { cache: 'no-cache' });"),
])
s=O[SW]; i=s.index('const unpack = async (r, c) =>'); s=s[:i]+s[s.index('\n',i)+1:]; i=s.index("self.addEventListener('message',"); j=s.index("\n",i) if "\n" in s[i:] else len(s)
O[SW]=s[:i]+"self.addEventListener('message', e => { const L = e.data?.keep, port = e.ports?.[0]; if (!L) return; const n = work = work.then(async () => { for (const u of L) try { await shelve(u, e.data.raw, e.data.have); } catch { } port?.postMessage(1); }); e.waitUntil(n); });"+s[j:]
# ---- 頁
g=J+'/game.js'; s=open(g).read(); i=s.index("if (!sw0) W.keep = async () => {"); j=s.index("W.later = [[",i)
O[g]=s[:i]+"""if (!sw0 && navigator.serviceWorker && document.documentElement.hasAttribute('data-trial')) { // 端末に残す（sw.js）。初めての回だけ
    const here = new URL('./', location.href).href, done = new Set(), all = () => { const L = new Set([here + 'index.html']); for (const q of performance.getEntriesByType('resource')) L.add(q.name); for (const u of globalThis.NET?.seen ?? []) L.add(new URL(u, location.href).href); return [...L].filter(u => u.startsWith(here) && !done.has(u)); };
    const rank = u => /index\\.html$|\\/js\\/|\\/vendor\\//.test(u) ? 0 : /\\.pack$/.test(u) ? 1 : 2, first = all().sort((a, b) => rank(a) - rank(b));
    const ask = (w, L, raw) => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; setTimeout(ok, 30000); w.postMessage({ keep: L, raw }, [c.port2]); });
    // 次に題名まで行くのに要る物（題名までに読んだ物の全部）を、題名の後すぐ、一つ済んだら次と残す。包みはほどかずに置く
    const now = navigator.serviceWorker.ready.then(async r => { for (const u of first) { await ask(r.active, [u], 1); done.add(u); } });
    // 残り（題名の後に読んだ物）と、包みをほどく仕事は、列のいちばん後ろで。先に頁が隠れたら、その場で全部頼む（頁が閉じた後も、端末が許す間は続く）
    const packs = first.filter(u => /\\.pack$/.test(u)), rest = () => [...all(), ...packs]; let sent = 0;
    W.keep = async () => { const w = (await navigator.serviceWorker.ready).active; await now; if (sent) return; for (const u of rest()) { await ask(w, [u]); done.add(u); } sent = 1; };
    const bye = () => { const w = navigator.serviceWorker.controller; navigator.serviceWorker.getRegistration().then(r => { const a = r?.active ?? w; if (sent || !a) return; sent = 1; a.postMessage({ keep: first.filter(u => !done.has(u)), raw: 1 }); a.postMessage({ keep: rest() }); }); }; document.addEventListener('visibilitychange', () => { if (document.hidden) bye(); else sent = 0; }); addEventListener('pagehide', bye);
  } else if (sw0) W.keep = () => navigator.serviceWorker.controller?.postMessage({ keep: ['a', 'b'].map(k => new URL(`assets/start_${k}.pack`, location.href).href), have: 1 }); // 前の回にほどき終えていない包みが棚に在れば、ほどいておく（無ければ何もしない。取り寄せもしない）
  """+s[j:]
for f,s in O.items(): open(f+'.t','w').write(s); shutil.copymode(f,f+'.t'); os.replace(f+'.t',f)
print('当てた',J,SW)
