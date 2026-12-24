// 通信の守り：詰まったら切ってやり直す・同時に開く数を絞る・急ぎの物を先に通す・読んだ量を数える。素の script なので、画面側と作業者の両方で最初に読む（作業者は importScripts）
// 急ぎの札：fetch(u, { pri })。0 いま幕の向こうで待っている物、1 近くで要る物（何も付けなければこれ）、2 裏で読む物（遠景・馬・本物の質感・光の残り）
// NET.setHold(1, 名の一覧) の間（幕の向こうで待っている間）は、0 の物だけを通す。一覧（/world/k/○.bin のような道の終わり）にある物は、前に 1 や 2 で頼んだ物でも 0 とみなす。音も待つ。画面側で呼べば、作業者にも伝わる
(() => {
  const S = self, F = S.fetch.bind(S), wait = ms => new Promise(r => setTimeout(r, ms)), page = typeof document !== 'undefined', N = S.NET = { bytes: 0, done: 0, run: 0, retry: 0, last: '', at: Date.now(), hold: 0 }, Q = [], up = u => { for (const k of N.keep ?? []) if (u.endsWith(k)) return true; return false; }, set = (h, keep) => { N.hold = h; N.keep = keep ?? []; if (h) for (const q of Q) if (up(q.u)) q.p = 0; next(); }, MAX = page ? 8 : 5;
  const next = () => { while (N.run < MAX && Q.length) { let b = 0; for (let i = 1; i < Q.length; i++) if (Q[i].p < Q[b].p) b = i; if (N.hold && Q[b].p >= 1) break; N.run++; Q.splice(b, 1)[0].r(); } };
  let ch; try { ch = new BroadcastChannel('choso-net'); ch.onmessage = ({ data: d }) => { if ('hold' in d) set(d.hold, d.keep); else if (page) { N.bytes += d.b; N.done += d.d; N.retry += d.r; N.at = Date.now(); } }; } catch { }
  N.setHold = (v, keep = []) => { try { ch?.postMessage({ hold: v ? 1 : 0, keep }); } catch { } set(v ? 1 : 0, keep); };
  const say = (b, d, r) => { N.bytes += b; N.done += d; N.retry += r; N.at = Date.now(); if (!page) ch?.postMessage({ b, d, r }); };
  S.fetch = async (u, { pri, ...o } = {}) => {
    const url = new URL(typeof u === 'string' ? u : u.url ?? u, S.location.href); if ((o.method ?? 'GET') !== 'GET' || url.origin !== S.location.origin || !/^http/.test(url.protocol)) return F(u, o); pri ??= /\/chars\/|\/foeprops|\/arsenal\//.test(url.pathname) ? .5 : 1; /* 人と敵の体・持ち物・得物は、景色の細部より先 */ const au = url.pathname.includes('/audio/'); if (au) pri = 2; // 音は裏で読む。量の数え（読み込みの帯）には入れない
    await new Promise(r => { Q.push({ r, u: url.pathname, p: N.hold && up(url.pathname) ? 0 : pri }); next(); });
    try { for (let k = 0; ; k++) { const c = new AbortController(); let t; const arm = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 20000); };
      try { arm(); N.last = url.pathname.split('/').pop(); const r = await F(url.href, { ...o, signal: c.signal, ...(k ? { cache: 'reload' } : {}) }); if (r.status === 429 || r.status >= 500) throw Error('HTTP ' + r.status); if (!r.ok || !r.body) { clearTimeout(t); return r; }
        const rd = r.body.getReader(), P = []; let n = 0; for (; ;) { arm(); const { done, value } = await rd.read(); if (done) break; P.push(value); if (!au) n += value.length; if (n > 131072) { say(n, 0, 0); n = 0; } } clearTimeout(t); if (!au) say(n, 1, 0); const h = new Headers(r.headers); h.delete('content-encoding'); h.delete('content-length'); return new Response(new Blob(P, { type: h.get('content-type') ?? '' }), { status: r.status, headers: h });
      } catch (e) { clearTimeout(t); if (k >= 5) throw Error(url.pathname.split('/').pop() + ' を読めない（' + (e.message ?? e) + '）'); say(0, 0, 1); await wait(700 * 1.8 ** k); } } } finally { N.run--; next(); }
  };
})();
