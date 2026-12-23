// 通信の守り：詰まったら切ってやり直す・同時に開く数を絞る・読んだ量を数える。素の script なので、画面側と作業者の両方で最初に読む（作業者は importScripts）
(() => {
  const S = self, F = S.fetch.bind(S), wait = ms => new Promise(r => setTimeout(r, ms)), page = typeof document !== 'undefined', N = S.NET = { bytes: 0, done: 0, run: 0, retry: 0, last: '', at: Date.now() }, Q = [], MAX = page ? 8 : 5;
  let ch; try { ch = new BroadcastChannel('choso-net'); if (page) ch.onmessage = e => { N.bytes += e.data.b; N.done += e.data.d; N.retry += e.data.r; N.at = Date.now(); }; } catch { }
  const say = (b, d, r) => { N.bytes += b; N.done += d; N.retry += r; N.at = Date.now(); if (!page) ch?.postMessage({ b, d, r }); }, next = () => { while (N.run < MAX && Q.length) { N.run++; Q.shift()(); } };
  S.fetch = async (u, o = {}) => {
    const url = new URL(typeof u === 'string' ? u : u.url ?? u, S.location.href); if ((o.method ?? 'GET') !== 'GET' || url.origin !== S.location.origin || !/^http/.test(url.protocol) || url.pathname.includes('/audio/')) return F(u, o);
    await new Promise(r => { Q.push(r); next(); });
    try { for (let k = 0; ; k++) { const c = new AbortController(); let t; const arm = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 20000); };
      try { arm(); N.last = url.pathname.split('/').pop(); const r = await F(url.href, { ...o, signal: c.signal, ...(k ? { cache: 'reload' } : {}) }); if (r.status === 429 || r.status >= 500) throw Error('HTTP ' + r.status); if (!r.ok || !r.body) { clearTimeout(t); return r; }
        const rd = r.body.getReader(), P = []; let n = 0; for (; ;) { arm(); const { done, value } = await rd.read(); if (done) break; P.push(value); n += value.length; if (n > 131072) { say(n, 0, 0); n = 0; } } clearTimeout(t); say(n, 1, 0); const h = new Headers(r.headers); h.delete('content-encoding'); h.delete('content-length'); return new Response(new Blob(P, { type: h.get('content-type') ?? '' }), { status: r.status, headers: h });
      } catch (e) { clearTimeout(t); if (k >= 5) throw Error(url.pathname.split('/').pop() + ' を読めない（' + (e.message ?? e) + '）'); say(0, 0, 1); await wait(700 * 1.8 ** k); } } } finally { N.run--; next(); }
  };
})();
