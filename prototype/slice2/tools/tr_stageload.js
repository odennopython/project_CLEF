// TR（docs/156 §19）：ステージ選択で選んでから、最初に操作できるまでの秒と、始まり 10 秒のかくつき。初回（sw のキャッシュ無し・回線を絞る）と 2 回目（sw のキャッシュあり）。
//   node tools/tr_stageload.js <ステージ 1..7|ring> [印]
//   環境変数：KZ_SHELL=1（殻を通す）・RUNS=first,second（既定は両方）・LAT=100（ms、要求ごとの遅れ）・DOWN=1.1（MB/s、全部の接続で分け合う）・SHOTS=1（0.1 秒ごとの画の帯）・Q=（足す問い。既定 q=low&seed=7&noteach）・HOLD=4（ホームを見ている秒）
//   配り方：tools/relserve.js（GitHub Pages と同じ道。127.0.0.1＝service worker が動く）の前に、遅れと帯域を掛ける中継を置く（sw の取りにも効く。CDP の回線の絞りは sw の取りに効かない）。
//   初回：新しい文脈（sw なし）でホームを開き、HOLD 秒見てから、ステージ選択 → 選ぶ → はじめる。
//   2 回目：同じ文脈で sw が資産を入れ終えるのを待ち（最長 10 分）、窓を閉じて開き直し、同じ手順。
//   出す物：press から react（画が変わる）・play（自分で動かせる）までの秒、その間の取り（MB・要求の数・最後の取りの終わり）、起動の内訳（ゲームの文書の loadInfo・GL・音）、
//           SHOTFROM=card・SPAN=4：画の帯を札を押した時から 4 秒に。play から 10 秒の rAF の間（100ms 超の数・最大・その時に増えた GL の仕事）。shots/tr/stageload_<stage>_<印>.json。SHOTS=1 で shots/tr/stageload_<stage>_<印>_<run>.jpg
//   機械は headless の Chromium＋swiftshader（描画も CPU）。iPhone の秒ではない。前と後を同じ条件で比べるための物。
const http = require('http'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { serve } = require('./relserve');
const ST = process.argv[2] || '1', TAG = process.argv[3] || 'run', SHELL = process.env.KZ_SHELL === '1', SHOTS = !!process.env.SHOTS;
const RUNS = (process.env.RUNS || 'first,second').split(','), LAT = +(process.env.LAT || 100), DOWN = +(process.env.DOWN || 1.1) * 1048576, HOLD = +(process.env.HOLD || 4);
const OUT = path.join(__dirname, '..', 'shots', 'tr'); fs.mkdirSync(OUT, { recursive: true });
const PR = 8790 + Math.floor(Math.random() * 100), PT = PR + 100;   // relserve と中継の口（同時に何本も走らせられるよう散らす）
const NA = (() => { const m = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8').match(/const ASSETS = \[([\s\S]*?)\];/); return m ? (m[1].match(/'[^']+'/g) || []).length : 13; })();   // sw の大きい資産の一覧の数（fill がこれを全部入れる）
const say = (...a) => { if (process.env.V !== '0') console.error('[stageload]', ...a); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// ── 回線の絞り：要求ごとに LAT ms 遅らせ、本体は全部の接続で DOWN バイト/秒を分け合う ──
const NET = { on: true, bytes: 0, reqs: 0, log: [] };
function throttle() {
  let tokens = 0, last = Date.now(); const waiters = [];
  const pump = () => { const now = Date.now(); tokens = Math.min(DOWN * 0.05, tokens + (now - last) / 1000 * DOWN); last = now; while (waiters.length && tokens > 0) { const w = waiters[0]; const n = Math.min(w.left, Math.ceil(tokens), 16384); tokens -= n; w.left -= n; w.give(n); if (w.left <= 0) waiters.shift(); } };
  setInterval(pump, 5).unref();
  return http.createServer((q, s) => {
    const t0 = Date.now(); NET.reqs++;
    const fwd = http.request({ host: '127.0.0.1', port: PR, path: q.url, method: q.method, headers: q.headers }, (r) => {
      const chunks = []; r.on('data', (c) => chunks.push(c)); r.on('end', () => {
        const body = Buffer.concat(chunks); NET.log.push({ u: q.url.replace(/^.*\/slice2\//, ''), b: body.length, st: r.statusCode, t: t0, ua: (q.headers['user-agent'] || '').slice(0, 0), sw: q.headers['service-worker'] || '', dest: q.headers['sec-fetch-dest'] || '', mode: q.headers['sec-fetch-mode'] || '', inm: !!q.headers['if-none-match'] }); if (process.env.NETDUMP) fs.appendFileSync(process.env.NETDUMP, JSON.stringify(NET.log[NET.log.length - 1]) + '\n');
        setTimeout(() => { s.writeHead(r.statusCode, r.headers);
          if (!NET.on || !body.length) { NET.bytes += body.length; return s.end(body); }
          let off = 0; waiters.push({ left: body.length, give: (n) => { s.write(body.subarray(off, off + n)); off += n; NET.bytes += n; if (off >= body.length) s.end(); } }); }, NET.on ? LAT : 0); }); });
    fwd.on('error', () => { s.writeHead(502); s.end(); }); q.pipe(fwd); }).listen(PT, '127.0.0.1');
}
// ── 全部の文書に入れる：GL・音の時間、__slice の生まれと ready、押した時・画が変わった時・動かせる時、play から 10 秒の rAF の間 ──
const INIT = `(() => {
  if (!sessionStorage.getItem('tr.init')) { sessionStorage.setItem('tr.init', '1'); try { localStorage.clear(); ${process.env.SWFILL0 ? "localStorage.setItem('kz.swfill', '0');" : ''}${process.env.LS ? process.env.LS.split(',').map((kv) => `localStorage.setItem('${kv.split('=')[0]}', '${kv.split('=')[1]}');`).join('') : ''} localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1 }, st: { 1: { tries: 1, maxSet: 11 } }, skills: { mawari: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); localStorage.setItem('kazekiri.devall', '1'); localStorage.setItem('kazekiri.home.v1', '1'); localStorage.setItem('kazekiri.seen.card', '1'); localStorage.setItem('kazekiri.seen.snd', '1'); } catch (e) {} }
  const ep = () => performance.timeOrigin + performance.now();
  const T = window.__trT = { buf: 0, draw: 0, link: 0, gpp: 0, comp: 0, tex: 0, ctex: 0, texN: 0, ctexN: 0, linkN: 0, compN: 0, gppN: 0, audio: 0, audioN: 0, audioDone: 0, sliceAt: null, readyAt: null, t0: performance.timeOrigin };
  const wrap = (P, k, key) => { const f = P && P[k]; if (!f) return; P[k] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { T[key] += performance.now() - t; T[key + 'N'] = (T[key + 'N'] || 0) + 1; } }; };
  if (window.WebGL2RenderingContext) { const P = WebGL2RenderingContext.prototype; wrap(P, 'linkProgram', 'link'); wrap(P, 'getProgramParameter', 'gpp'); wrap(P, 'compileShader', 'comp'); for (const k of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'texImage3D', 'texSubImage3D', 'texStorage3D']) wrap(P, k, 'tex'); for (const k of ['compressedTexImage2D', 'compressedTexSubImage2D']) wrap(P, k, 'ctex'); for (const k of ['bufferData', 'bufferSubData']) wrap(P, k, 'buf'); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) wrap(P, k, 'draw'); }
  if (window.BaseAudioContext) { const f = BaseAudioContext.prototype.decodeAudioData; BaseAudioContext.prototype.decodeAudioData = function (...a) { const t = performance.now(); T.audioN++; const p = f.apply(this, a); Promise.resolve(p).then(() => { T.audio += performance.now() - t; T.audioDone++; }, () => {}); return p; }; }
  let sl; Object.defineProperty(window, '__slice', { configurable: true, get: () => sl, set: (v) => { sl = v; if (T.sliceAt == null) T.sliceAt = ep(); let rd = v.ready; try { Object.defineProperty(v, 'ready', { configurable: true, get: () => rd, set: (x) => { rd = x; if (x && T.readyAt == null) T.readyAt = ep(); } }); } catch (e) {} } });
  addEventListener('pointerdown', () => { if (sessionStorage.getItem('tr.want') === 'play' && sessionStorage.getItem('tr.card') && !sessionStorage.getItem('tr.cpress')) { sessionStorage.setItem('tr.cpress', String(ep())); return; } if (sessionStorage.getItem('tr.want') !== 'play' || sessionStorage.getItem('tr.press')) return; sessionStorage.setItem('tr.press', String(ep())); requestAnimationFrame(() => requestAnimationFrame(() => { if (!sessionStorage.getItem('tr.react')) sessionStorage.setItem('tr.react', String(ep())); })); }, true);
  const vis = () => { if (window.parent === window) return true; const f = window.frameElement; return !!(f && !f.classList.contains('wait') && f.style.visibility !== 'hidden'); };
  const play = () => { const R = window.RIDE; return vis() && R && R.state && /^(ride|intro|duel)$/.test(R.state.phase) && !(R.home && R.home.kind && R.home.kind()) && !document.querySelector('.kz-lose, .kz-card, .kz-home') && !(document.querySelector('#splash') && !document.querySelector('#splash.done')); };
  // play から 10 秒：rAF ごとの間と、その間に増えた GL の仕事（ms）と音の解きの数
  const F = window.__trF = { on: false, rows: [], t0: 0 };
  const snap = () => [T.tex + T.ctex, T.link + T.gpp + T.comp, T.audioDone, T.linkN || 0];
  let prev = null, lastT = 0;
  const fr = (t) => { if (F.on) { const s = snap(); if (lastT) F.rows.push([+(t - F.t0).toFixed(1), +(t - lastT).toFixed(1), +(s[0] - prev[0]).toFixed(1), +(s[1] - prev[1]).toFixed(1), s[2] - prev[2], s[3] - prev[3], (window.RIDE && window.RIDE.state && window.RIDE.state.phase) || '', (() => { try { const S = window.RIDE.combat.sim(); return S ? S.mode : ''; } catch (e) { return ''; } })()]); prev = s; lastT = t; if (t - F.t0 > 10000) { F.on = false; F.done = true; } } requestAnimationFrame(fr); };
  requestAnimationFrame(fr);
  // 時間割：局面・札・一枚目・相手の型が変わった時を、壁の時刻・遊びの時計（R.time.real）・この文書のコマ数つきで残す（headless は遊びの時計が 1 コマ 0.05 秒で頭打ち＝遊びの時間の待ちは実時間で延びる）
  const TL = window.__trTL = []; let tlKey = '', nF = 0; const cntF = () => { nF++; requestAnimationFrame(cntF); }; requestAnimationFrame(cntF);
  const tf = (f) => { try { const v = f(); return v == null || v === false ? '' : v === true ? 1 : v; } catch (e) { return '!'; } };
  const tlTick = () => { try { const R = window.RIDE, L = window.__slice, sp = document.querySelector('#splash');
    const k = [tf(() => R.state.phase), tf(() => R.home.kind()), sp ? (sp.classList.contains('done') ? 'done' : 'on') : '-', tf(() => R.combat.sim().mode), tf(() => L.ready && 'ready'), tf(() => L.loadInfo.enemyDeferMs != null && 'foe'), tf(() => document.querySelector('.kz-card.in') && 'cardIn'), tf(() => L.precompile && (L.precompile.ms != null ? 'pcDone' : 'pc'))].join('|');
    if (k !== tlKey) { tlKey = k; TL.push([ep(), R && R.time ? +(+R.time.real).toFixed(2) : null, nF, k, +(T.link + T.gpp + T.comp).toFixed(0), +(T.tex + T.ctex).toFixed(0), T.linkN || 0, T.audioDone, +T.buf.toFixed(0), +T.draw.toFixed(0), T.drawN || 0]); } } catch (e) {} };
  setInterval(tlTick, 20); const tlRaf = () => { tlTick(); requestAnimationFrame(tlRaf); }; requestAnimationFrame(tlRaf);   // 時計の呼び出しが遅れる時（重い仕事の間）も、コマごとに見る
  setInterval(() => { if (sessionStorage.getItem('tr.want') !== 'play' || !sessionStorage.getItem('tr.press')) return; let ok = false; try { ok = play(); } catch (e) { ok = false; }
    try { const R = window.RIDE; if (!sessionStorage.getItem('tr.card') && vis() && R && R.home && R.home.kind && R.home.kind() === 'card' && document.querySelector('.kz-card.in')) sessionStorage.setItem('tr.card', String(ep())); } catch (e) {}   // 章の札（面のどこに触れても始まる）が出た＝読み込みの待ちの終わり
    if (ok && !sessionStorage.getItem('tr.play')) sessionStorage.setItem('tr.play', String(ep()));
    if (ok && !F.on && !F.done && window.RIDE) { F.on = true; F.t0 = performance.now(); prev = snap(); lastT = 0; } }, 20);
})();`;
async function oneRun(ctx, run) {
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  const game = () => { const fs2 = page.frames().filter((f) => /\/slice2\/index\.html/.test(f.url())); return fs2[fs2.length - 1] || page.mainFrame(); };
  const ev = (fn, a) => game().evaluate(fn, a);
  const url = `http://127.0.0.1:${PT}/project_CLEF/prototype/slice2/` + (SHELL ? 'shell.html?' : 'index.html?shell=0&') + (process.env.Q || 'q=low&seed=7&noteach');
  const tOpen = Date.now(); NET.bytes = 0; NET.log.length = 0;
  await page.goto(url, { waitUntil: 'commit' });
  const waitFor = async (fn, ms, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(fn, a).catch(() => false)) return true; await sleep(150); } return false; };
  const okHome = await waitFor(() => !!document.querySelector('.kz-home.in') && !!(window.__slice && window.__slice.ready), 600000);
  const homeS = +((Date.now() - tOpen) / 1000).toFixed(1), homeMB = +(NET.bytes / 1048576).toFixed(1);
  const homeNet = (() => { const by = {}; for (const x of NET.log) { const k = x.u.replace(/\?.*$/, '').replace(/^\/project_CLEF\/prototype\//, '../').split('/').slice(0, 3).join('/'); by[k] = (by[k] || 0) + x.b; } return { by: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, b]) => [k, +(b / 1048576).toFixed(2)]), top: NET.log.slice().sort((a, b) => b.b - a.b).slice(0, 12).map((x) => [x.u.replace(/^.*\//, '').slice(0, 40), +(x.b / 1048576).toFixed(2)]) }; })(); say(run, 'home', okHome, homeS + 's', homeMB + 'MB', NET.reqs + 'req');
  const homeBrk = await ev(() => { const T = window.__trT || {}, L = window.__slice || {}, li = L.loadInfo || {}, s = (x) => (x == null ? null : +(x / 1000).toFixed(2)); const res = performance.getEntriesByType('resource');
    return { sliceAt: T.sliceAt ? s(T.sliceAt - T.t0) : null, readyAt: T.readyAt ? s(T.readyAt - T.t0) : null, worldMs: li.worldMs, vrmMs: li.vrmMs, charsMs: li.charsMs, tex: li.tex, gl: { shaderS: s(T.link + T.gpp + T.comp), texS: s(T.tex + T.ctex) }, audio: { n: T.audioN, decodeS: s(T.audio) },
      fetch: res.filter((e) => (e.encodedBodySize || 0) > 100000 || /wasm|basis/.test(e.name)).map((e) => [e.name.replace(/^.*\/(slice2?)\//, '').slice(0, 44), s(e.startTime), s(e.responseEnd), +((e.encodedBodySize || 0) / 1048576).toFixed(2)]).sort((a, b) => a[1] - b[1]) }; }).catch((e) => ({ err: String(e.message).slice(0, 100) }));
  if (process.env.HOMEONLY) return { out: { stage: ST, run, homeS, homeMB, homeBrk }, page };
  await sleep(HOLD * 1000);
  const rect = (sel, re) => ev(([sel, re]) => { const b = [...document.querySelectorAll(sel)].filter((x) => x.offsetParent !== null && (!re || new RegExp(re).test(x.textContent))).pop(); if (!b) return null; try { b.scrollIntoView({ block: 'center', inline: 'center' }); } catch (e) {} const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, [sel, re]);
  const click = async (sel, re) => { const r = await rect(sel, re); if (!r) return false; await page.mouse.click(r.x, r.y); return true; };
  await click('.kz-home .ent', 'ステージ'); await waitFor(() => !!document.querySelector('.kz-map.in, .kz-sel.in'), 30000); await sleep(1200);
  say(run, 'select open'); const picked = await click(`.kz-map .bd[data-k="${ST}"]`); await sleep(1200);
  const beforeMB = +(NET.bytes / 1048576).toFixed(1);
  await page.evaluate(() => { for (const k of ['tr.press', 'tr.react', 'tr.play', 'tr.card', 'tr.cpress']) sessionStorage.removeItem(k); sessionStorage.setItem('tr.want', 'play'); }).catch(() => {});
  for (const f of page.frames()) await f.evaluate(() => { for (const k of ['tr.press', 'tr.react', 'tr.play', 'tr.card', 'tr.cpress']) sessionStorage.removeItem(k); sessionStorage.setItem('tr.want', 'play'); }).catch(() => {});
  // 画の帯：CDP の screencast（撮るのに描きを止めない）。時刻つきで受け、0.1 秒ごとに一番近い物を選ぶ
  const shots = []; let cdp = null;
  if (SHOTS) { cdp = await ctx.newCDPSession(page); cdp.on('Page.screencastFrame', (f) => { shots.push([Date.now(), f.data]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); }); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 390, maxHeight: 844, everyNthFrame: 1 }); }
  const profRes = {}; let prof = null; const profOn = async () => { const c = await ctx.newCDPSession(page); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 1000 }); await c.send('Profiler.start'); return c; }; if (process.env.PROF === '1') { prof = await ctx.newCDPSession(page); await prof.send('Profiler.enable'); await prof.send('Profiler.setSamplingInterval', { interval: 1000 }); await prof.send('Profiler.start'); }   // PROF=1：押してから札が出るまで／PROF=2：札を押してから動けるまでの CPU の見本（関数ごとの自分の時間）
  const NB0 = NET.bytes, NR0 = NET.reqs, tPress = Date.now(); const logFrom = NET.log.length;
  say(run, 'picked', picked); const go = await click('.kz-map .go, .kz-sel .go'); say(run, 'go', go); if (!go) return { run, err: 'はじめるが無い', picked, errs };
  let v = null, cardClicked = false, tCard = 0; for (;;) { await sleep(100); v = await page.evaluate(() => ['tr.press', 'tr.react', 'tr.play', 'tr.card', 'tr.cpress'].map((k) => sessionStorage.getItem(k))).catch(() => null); if (v && v[2]) { if (prof) { const { profile: P } = await prof.send('Profiler.stop'); profRes.P = P; prof = null; } break; }
    if (v && v[3] && !cardClicked && prof) { const { profile: P } = await prof.send('Profiler.stop'); profRes.P = P; prof = null; }
    if (v && v[3] && !cardClicked) { await sleep(+(process.env.CARDWAIT || 0)); tCard = Date.now(); cardClicked = await click('.kz-card.in'); say(run, 'card', cardClicked); if (process.env.PROF === '2') prof = await profOn(); }   /* PROF=2：札を押してから動けるまでの CPU の見本 */ /* 札が出たらすぐ押す（CARDWAIT ms 待ってから押す＝札を読む間） */
    if (process.env.V === '2' && (Date.now() - tPress) % 5000 < 120) say(run, 'wait', await ev(() => { const R = window.RIDE; return { u: location.search.slice(0, 60), kind: R && R.home && R.home.kind && R.home.kind(), ph: R && R.state && R.state.phase, layers: [...document.querySelectorAll('[data-kind]')].map((e) => e.dataset.kind + ':' + e.className.slice(0, 40)), splash: (document.querySelector('#splash') || {}).className, card: sessionStorage.getItem('tr.card'), go: !!document.querySelector('.kz-card.in .go'), btns: [...document.querySelectorAll('.kz-card button')].map((b) => b.className).join(' '), want: sessionStorage.getItem('tr.want'), press: sessionStorage.getItem('tr.press'), trT: !!window.__trT, fe: window.frameElement ? window.frameElement.className : 'top' }; }).catch((e) => String(e.message).slice(0, 80)));
    if (Date.now() - tPress > +(process.env.TMAX || 600000)) { v = v || []; v.timeout = 1; break; } }
  say(run, 'play', v); const NB1 = NET.bytes, NR1 = NET.reqs, netLog = NET.log.slice(logFrom);
  // play から 10 秒待って rAF の記録を取る
  await waitFor(() => !!(window.__trF && window.__trF.done), 120000);
  if (cdp) { await cdp.send('Page.stopScreencast').catch(() => {}); }
  const sec = (x) => (x && v[0] ? +((+x - +v[0]) / 1000).toFixed(2) : null);
  const out = { stage: ST, shell: SHELL, run, homeS, homeMB, homeNet, homeBrk, beforePressMB: beforeMB, picked, react: sec(v[1]), card: sec(v[3]), cardPress: sec(v[4]), play: sec(v[2]), playAfterCard: v[4] && v[2] ? +((+v[2] - +v[4]) / 1000).toFixed(2) : null, timeout: v.timeout || 0 };
  out.net = { MB: +((NB1 - NB0) / 1048576).toFixed(1), reqs: NR1 - NR0, top: netLog.filter((x) => x.b > 200000).sort((a, b) => b.b - a.b).slice(0, 8).map((x) => [x.u.slice(0, 60), +(x.b / 1048576).toFixed(2)]) };
  out.brk = await ev((press) => { const T = window.__trT || {}, L = window.__slice || {}, li = L.loadInfo || {}, ep0 = performance.timeOrigin, s = (x) => (x == null ? null : +(x / 1000).toFixed(2));
    const res = performance.getEntriesByType('resource'), nav = performance.getEntriesByType('navigation')[0], A = window.RIDE && window.RIDE.audio;
    const big = res.filter((e) => e.responseEnd > 0).map((e) => [e.name.replace(/^.*\/slice2\//, '').slice(0, 50), s(e.startTime + ep0 - press), s(e.responseEnd + ep0 - press), +((e.encodedBodySize || 0) / 1048576).toFixed(2)]).filter((x) => x[3] > 0.2).sort((a, b) => b[2] - a[2]).slice(0, 10);
    return { newDoc: ep0 > press, navStart: s(ep0 - press), fetchN: res.length, lastFetch: s(res.reduce((a, e) => Math.max(a, e.responseEnd), 0) + ep0 - press), domInteractive: nav ? s(nav.domInteractive + ep0 - press) : null,
      sliceAt: T.sliceAt ? s(T.sliceAt - press) : null, readyAt: T.readyAt ? s(T.readyAt - press) : null, worldMs: li.worldMs, vrmMs: li.vrmMs, charsMs: li.charsMs, texMs: li.tex && li.tex.ms, enemyDeferMs: li.enemyDeferMs, enemyEarly: li.enemyEarly || null, enemyWait: !!li.enemyWait, enemyInfo: Object.keys(li).filter((k) => /^enemy_/.test(k)).map((k) => [k, li[k] && li[k].ms]), precompile: L.precompile || null,
      gl: { texS: s(T.tex + T.ctex), texN: (T.texN || 0) + (T.ctexN || 0), shaderS: s(T.link + T.gpp + T.comp), linkN: T.linkN || 0 }, audio: { n: T.audioN, done: T.audioDone, decodeS: s(T.audio), loadMs1: A && A.loadMs1, loadMs: A && A.loadMs }, big }; }, +v[0]).catch((e) => ({ err: String(e.message).slice(0, 160) }));
  out.tl = await ev((press) => (window.__trTL || []).map((r) => [+((r[0] - press) / 1000).toFixed(2), r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10]]), +v[0]).catch(() => null);   // [押してからの秒, 遊びの時計, この文書のコマ, 局面|ホームの層|一枚目|型|ready|相手|札|先の組み立て, GL の組み立ての累計 ms, テクスチャの上げの累計 ms, link の数, 音の解き終わりの数]
  const F = await ev(() => window.__trF && window.__trF.rows).catch(() => null) || [];
  const dts = F.map((r) => r[1]).sort((a, b) => a - b), med = dts.length ? dts[dts.length >> 1] : 0;
  out.frames = { n: F.length, medMs: med, over100: F.filter((r) => r[1] > 100).length, overMed100: F.filter((r) => r[1] > med + 100).length, maxMs: dts.length ? dts[dts.length - 1] : 0,
    worst: F.slice().sort((a, b) => b[1] - a[1]).slice(0, 8).map((r) => ({ t: +(r[0] / 1000).toFixed(2), ms: r[1], texMs: r[2], shaderMs: r[3], audioDone: r[4], links: r[5], phase: r[6], mode: r[7] })) };
  if (process.env.PROF && profRes.P) { const P = profRes.P, byId = new Map(P.nodes.map((n) => [n.id, n])), self = new Map(); const dt = P.timeDeltas || [];
    for (let i = 0; i < P.samples.length; i++) { const n = byId.get(P.samples[i]); const cf = n.callFrame; const key = (cf.functionName || '(anon)') + ' ' + (cf.url || '').replace(/^.*\//, '') + ':' + (cf.lineNumber + 1); self.set(key, (self.get(key) || 0) + (dt[i] || 0) / 1000); }
    out.prof = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, ms]) => [k, Math.round(ms)]); }
  out.trlog = await ev(() => { try { return JSON.parse(sessionStorage.getItem('kz.trlog') || '[]')[0] || null; } catch (e) { return null; } }).catch(() => null);   // 実機の時間割（home.js が書く。?perfhud のまとめの画が読む）
  out.errs = errs.slice(0, 5);
  if (SHOTS && shots.length) { const dir = fs.mkdtempSync(path.join(OUT, '_sl')); const pick = []; const A0 = process.env.SHOTFROM === 'card' && tCard ? tCard : tPress, NK = Math.round(+(process.env.SPAN || 10) * 10); for (let k = 0; k <= NK; k++) { const want = A0 + k * 100; let best = null; for (const s of shots) if (s[0] <= want && (!best || s[0] > best[0])) best = s; if (best) { const f = path.join(dir, String(k).padStart(3, '0') + '.jpg'); fs.writeFileSync(f, Buffer.from(best[1], 'base64')); pick.push(f); } }
    const sheet = path.join(OUT, `stageload_${ST}_${TAG}_${run}${SHELL ? '_shell' : ''}${process.env.SHOTFROM === 'card' ? '_card' : ''}.jpg`);
    execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...pick], { env: Object.assign({}, process.env, { COLS: '10', H: '180' }) });
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${sheet}.png').convert('RGB').save('${sheet}', quality=75)`]); fs.unlinkSync(sheet + '.png'); fs.rmSync(dir, { recursive: true }); out.sheet = path.relative(path.join(__dirname, '..'), sheet); out.shotN = shots.length; }
  return { out, page };
}
(async () => {
  const R = await serve(PR); const T = throttle();
  const VW = +(process.env.VW || 195), VH = +(process.env.VH || 422);   // 既定は PF の pf_stagestart と同じ 195×422（headless の描き＝swiftshader の待ちを小さく）
  const ARGS = ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--host-resolver-rules=MAP fonts.googleapis.com 127.0.0.1:9, MAP fonts.gstatic.com 127.0.0.1:9'],   // 書体の宛先は行き止まり（route を使うと Playwright はブラウザの HTTP キャッシュを切る＝ホームで取った物をステージの文書が取り直していた）
    COPT = { viewport: { width: VW, height: VH }, deviceScaleFactor: 1, serviceWorkers: 'allow' };
  // PERSIST=1：ディスクの HTTP キャッシュを持つ文脈（ふつうのブラウザに近い）。既定の文脈はシークレットと同じでメモリのキャッシュが小さく、ホームで取った大きい物をステージの文書が取り直す
  const PD = process.env.PERSIST ? fs.mkdtempSync(path.join(require('os').tmpdir(), 'kzsl-')) : null;
  const b = PD ? null : await require('playwright').chromium.launch({ args: ARGS });
  const ctx = PD ? await require('playwright').chromium.launchPersistentContext(PD, Object.assign({ args: ARGS }, COPT)) : await b.newContext(COPT);
  await ctx.addInitScript(INIT);
  const all = { stage: ST, shell: SHELL, persist: !!PD, vw: VW, vh: VH, lat: LAT, downMBs: DOWN / 1048576, runs: [] };
  try {
    let page = null;
    if (RUNS.includes('first')) { const r = await oneRun(ctx, 'first'); all.runs.push(r.out || r); console.log(JSON.stringify(r.out || r)); page = r.page; }
    if (RUNS.includes('second')) {
      if (page) {   // sw が資産を入れ終えるまで待つ（人が一度遊び終えて閉じた後に近い）。回線は絞らずに待つ（待ちの秒を縮めるだけ。中身は同じ）
        NET.on = false; const t0 = Date.now(); let st = null; while (Date.now() - t0 < 600000) { st = await page.evaluate(() => (window.__kzsw && window.__kzsw.state ? window.__kzsw.state() : null)).catch(() => null); if (st && st.then) st = await st; if (st && st.caches && st.caches['kz-assets'] >= NA) break; await sleep(3000); }
        all.swWait = { s: Math.round((Date.now() - t0) / 1000), st }; await page.close(); NET.on = true; }
      else {   // 2 回目だけ：一度ホームを開いて sw を入れ終えてから
        NET.on = false; const p0 = await ctx.newPage(); await p0.goto(`http://127.0.0.1:${PT}/project_CLEF/prototype/slice2/index.html?shell=0&q=low`); await p0.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 600000 }).catch(() => {});
        const t0 = Date.now(); while (Date.now() - t0 < 600000) { const st = await p0.evaluate(() => (window.__kzsw && window.__kzsw.state ? window.__kzsw.state() : null)).catch(() => null); if (st && st.caches && st.caches['kz-assets'] >= NA) break; await sleep(3000); } await p0.close(); NET.on = true; }
      await sleep(1000); const r = await oneRun(ctx, 'second'); all.runs.push(r.out || r); console.log(JSON.stringify(r.out || r)); }
  } finally { if (b) await b.close(); else await ctx.close(); if (PD) fs.rmSync(PD, { recursive: true, force: true }); T.close(); await R.close(); }
  fs.writeFileSync(path.join(OUT, `stageload_${ST}_${TAG}${SHELL ? '_shell' : ''}.json`), JSON.stringify(all, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
