// 通信の守り：詰まったら切ってやり直す・同時に開く数を絞る・急ぎの物を先に通す・読んだ量を数える。素の script なので、画面側と作業者の両方で最初に読む（作業者は importScripts）
// 急ぎの札：fetch(u, { pri })。0 いま幕の向こうで待っている物、1 近くで要る物（何も付けなければこれ）、2 裏で読む物（遠景・馬・本物の質感・光の残り）
// NET.setHold(1, 名の一覧) の間（幕の向こうで待っている間）は、0 の物だけを通す。一覧（/world/k/○.bin のような道の終わり）にある物は、前に 1 や 2 で頼んだ物でも 0 とみなす。音も待つ。画面側で呼べば、作業者にも伝わる
(() => {
  const S = self, F = S.fetch.bind(S), wait = ms => new Promise(r => setTimeout(r, ms)), page = typeof document !== 'undefined', N = S.NET = { bytes: 0, done: 0, run: 0, retry: 0, last: '', at: Date.now(), hold: 0 }, Q = [], up = u => { for (const k of N.keep ?? []) if (u.endsWith(k)) return true; return false; }, set = (h, keep) => { N.hold = h; N.keep = keep ?? []; if (h) for (const q of Q) if (up(q.u)) q.p = 0; next(); }, MAX = page ? 8 : 5;
  const next = () => { while (N.run < MAX && Q.length) { let b = 0; for (let i = 1; i < Q.length; i++) if (Q[i].p < Q[b].p) b = i; if (N.hold && Q[b].p >= 1) break; N.run++; Q.splice(b, 1)[0].r(); } };
  let ch; try { ch = new BroadcastChannel('choso-net'); ch.onmessage = ({ data: d }) => { if ('hold' in d) set(d.hold, d.keep); else if (page) { if (d.u) N.seen.add(d.u); N.bytes += d.b; N.done += d.d; N.retry += d.r; N.at = Date.now(); } }; } catch { }
  N.setHold = (v, keep = []) => { try { ch?.postMessage({ hold: v ? 1 : 0, keep }); } catch { } set(v ? 1 : 0, keep); };
  N.seen = new Set(); /* 裏方が読み終えた道。初めての回に、遊び始めた後で端末に残すため（game.js の keep） */ const say = (b, d, r, u) => { N.bytes += b; N.done += d; N.retry += r; N.at = Date.now(); if (!page) ch?.postMessage({ b, d, r, u }); };
  // 一包み（tools/pack_start.mjs）：始まりに要る物を使う順に並べた1つのファイル。流しながら読み、中の一つが届くたびに、待っている所へ渡す。
  // 形：'CHP1'、目次の長さ u32、目次 [[道, 場所, 長さ, 縮めてあるか], …]、中身。途中で切れたら、残りは今までどおり一つずつ取り寄せる
  const PK = [], root = S.location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  N.open = u => { const k = { m: new Map(), dead: 0 }; let hr; k.head = new Promise(r => hr = r); PK.push(k); (async () => { const L = []; let i = 0; try {
    const r = await F(new URL(u, root).href, { priority: 'high' }); if (!r.ok || !r.body) throw Error('HTTP ' + r.status); const rd = r.body.getReader(); let buf = new Uint8Array(0), at = 0, base = 0, n = 0, q = [], ql = 0;
    // いま要る長さが溜まるまで、届いた切れ端を並べておく（毎回つなぐと、写しばかりになる）
    const need = async c => { while (buf.length + ql < c) { let t; const { done, value } = await Promise.race([rd.read(), new Promise((_, ng) => t = setTimeout(() => ng(Error('届かない')), 20000))]); clearTimeout(t); if (done) throw Error('途中で切れた'); q.push(value); ql += value.length; n += value.length; if (n > 131072) { say(n, 0, 0); n = 0; } } if (buf.length < c) { const b = new Uint8Array(buf.length + ql); b.set(buf); let o = buf.length; for (const x of q) { b.set(x, o); o += x.length; } buf = b; q = []; ql = 0; } }, cut = c => { const b = buf.slice(0, c); buf = buf.subarray(c); return b; };
    await need(8); const h = cut(8), len = new DataView(h.buffer).getUint32(4, true); if (h[0] !== 67 || h[3] !== 49) throw Error('包みの形が違う'); await need(len); for (const [p, , c, z] of JSON.parse(new TextDecoder().decode(cut(len)))) { const e = { c, z }; e.p = new Promise(r => e.ok = r); k.m.set(p, e); L.push(e); } hr();
    for (; i < L.length; i++) { const e = L[i]; await need(e.c); const b = cut(e.c); e.ok(e.z ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() : b.buffer); } say(n, 1, 0);
  } catch (e) { console.warn('包みを最後まで読めない（残りは一つずつ取り寄せる）', u, e.message); k.dead = 1; for (; i < L.length; i++) L[i].ok(null); hr(); } })(); };
  // 包みに在れば中身（ArrayBuffer）を、無ければ null を返す。一度渡した物は手放す
  N.take = async u => { if (!PK.length) return null; const p = new URL(u, S.location.href).href; if (!p.startsWith(root)) return null; const k = p.slice(root.length); for (const q of PK) { await q.head; const e = q.m.get(k); if (e) { q.m.delete(k); return e.p; } } return null; };
  // 包みに在る道のうち、re に合う物
  N.list = async re => { const L = []; for (const q of PK) { await q.head; for (const k of q.m.keys()) if (re.test(k)) L.push(k); } return L; };
  // 包みの残りを捨てる（題名の後）。もう頼まれない物を持ち続けない
  N.shut = () => { PK.length = 0; };
  S.fetch = async (u, { pri, ...o } = {}) => {
    if (PK.length && !o.headers && (o.method ?? 'GET') === 'GET') { const p = typeof u === 'string' ? u : u.url ?? String(u), b = await N.take(p); if (b) return new Response(b, { headers: { 'content-type': /\.json$/.test(p) ? 'application/json' : /\.webp$/.test(p) ? 'image/webp' : /\.wasm$/.test(p) ? 'application/wasm' : 'application/octet-stream' } }); }
    const url = new URL(typeof u === 'string' ? u : u.url ?? u, S.location.href); if ((o.method ?? 'GET') !== 'GET' || url.origin !== S.location.origin || !/^http/.test(url.protocol)) return F(u, o); pri ??= /\/chars\/|\/foeprops|\/arsenal\//.test(url.pathname) ? .5 : 1; /* 人と敵の体・持ち物・得物は、景色の細部より先 */ const au = url.pathname.includes('/audio/'); if (au) pri = 2; // 音は裏で読む。量の数え（読み込みの帯）には入れない
    await new Promise(r => { Q.push({ r, u: url.pathname, p: N.hold && up(url.pathname) ? 0 : pri }); next(); });
    try { for (let k = 0; ; k++) { const c = new AbortController(); let t; const arm = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 20000); };
      try { arm(); N.last = url.pathname.split('/').pop(); const r = await F(url.href, { ...o, signal: c.signal, ...(k ? { cache: 'reload' } : {}) }); if (r.status === 429 || r.status >= 500) throw Error('HTTP ' + r.status); if (!r.ok || !r.body) { clearTimeout(t); return r; }
        const rd = r.body.getReader(), P = []; let n = 0; for (; ;) { arm(); const { done, value } = await rd.read(); if (done) break; P.push(value); if (!au) n += value.length; if (n > 131072) { say(n, 0, 0); n = 0; } } clearTimeout(t); if (!au) say(n, 1, 0, url.pathname); const h = new Headers(r.headers); h.delete('content-encoding'); h.delete('content-length'); return new Response(new Blob(P, { type: h.get('content-type') ?? '' }), { status: r.status, headers: h });
      } catch (e) { clearTimeout(t); if (k >= (performance.now() > 60000 ? 40 : 5)) /* 遊びの最中に切れた時は、5 分ほど待ち続ける（前は 15 秒で諦め、物が欠けたままになった） */ throw Error(url.pathname.split('/').pop() + ' を読めない（' + (e.message ?? e) + '）'); say(0, 0, 1); await wait(Math.min(8000, 700 * 1.8 ** k)); } } } finally { N.run--; next(); }
  };
})();
