// K8（docs/125 §16）：3D の終幕を確かめる。node tools/k8_ending.js [first|replay|all]
//   first：S5 の初回クリア → 触れる → 終幕。コマを撮り（shots/k8/end_XX.jpg）、毎コマ「描く回数・三角形の最大」「主人公の外の人物が見えたコマ」「結果・HUD の見えたコマ」を数える。
//   replay：ホームで「終幕を見る」（R.s5.playEnding）→ ?stage=5&ending へ読み直し → 終幕 → ホーム。前後で保存（進み・meta）が変わらない事を確かめる。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const OUT = path.join(SLICE2, 'shots', 'k8'); fs.mkdirSync(OUT, { recursive: true });
const PROG = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1, 4: 1 }, st: {}, skills: { mawari: 1, kazenori: 1, kuzushi: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const META = JSON.stringify({ v: 1, lv: 26, xp: 20, total: 9000, tama: 1240, first: { 1: 1, 2: 1, 3: 1, 4: 1 }, ms: { 5: 1, 10: 1 }, ringBest: 0, bought: 0, tipStat: 1 });
const mode = process.argv[2] || 'all', SHOT_AT = [0.6, 2.4, 4.6, 6.4, 8.0, 9.8, 11.4, 13.0];
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const probe = (p) => p.evaluate(() => { const L = window.__slice, R = window.RIDE, s5 = R.s5, ui = document.getElementById('ui');
  const others = [L.enemy, L.corpse, R.enemy, ...Object.values(L.enemies || {})].filter((c) => c && c !== L.hero && c.root && !c.disposed && c.root.visible).length;
  const vis = (el) => { for (let q = el; q && q !== document.documentElement; q = q.parentElement) { const c = getComputedStyle(q); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.02) return false; } return true; };
  const uiOn = ui ? [...ui.querySelectorAll('*')].filter((e) => e.offsetWidth > 0 && vis(e) && (e.textContent.trim() || /hud|bar|res|exit/.test(e.className))).length : 0;
  const vl = document.querySelector('.kz-end3d'); return { veil: vl ? +(+getComputedStyle(vl).opacity).toFixed(2) : -1, t: s5.endT, end: !!s5.end3d, info: L.info, others, uiOn, cine: !!(L.cam.cine && L.cam.cine.end3d), eve: s5.eve }; });
async function first(b, out) {
  const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(PROG)}); localStorage.setItem('kazekiri.meta.v1', ${JSON.stringify(META)}); sessionStorage.setItem('__k', '1'); } } catch (e) {} })()`;
  const { p, errs } = await open(b, 390, 844, 1, 'q=low&stage=5&set=boss&autostart&seed=7&noteach', { init });
  await tick(p, 8); await tick(p, 200);
  for (let i = 0; i < 2; i++) { for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }); if (ok) break; await tick(p, 15); } await tick(p, 240); }
  for (let i = 0; i < 40; i++) { if (await p.evaluate(() => window.RIDE.state.phase) === 'clear') break; await tick(p, 30); }
  for (let i = 0; i < 20; i++) { await tick(p, 30); await p.waitForTimeout(80); }
  let nav = false; p.on('framenavigated', (f) => { if (f === p.mainFrame()) nav = true; });
  await p.mouse.click(195, 500);
  const st = { n: 0, maxCalls: 0, maxTris: 0, othersF: 0, uiF: 0, cineOff: 0, shots: [] }; const done = {}; const t0 = Date.now();
  let lastT = Date.now();
  while (!nav && Date.now() - t0 < 40000) { let r; try { const n = Math.max(1, Math.min(12, Math.round((Date.now() - lastT) / 1000 * 60))); lastT = Date.now(); await tick(p, n); r = await probe(p); }   /* 遊びの時計を実時間に近づける（眩しさのなじみ post.js の cap は遊びの時計で進む） */ catch (e) { break; }
    if (r.end && r.t > 0) { st.n++; st.maxCalls = Math.max(st.maxCalls, r.info.calls); st.maxTris = Math.max(st.maxTris, r.info.tris); if (r.others) st.othersF++; if (r.uiOn) st.uiF++; if (!r.cine) st.cineOff++;
      for (const s of SHOT_AT) if (!done[s] && r.t >= s) { done[s] = 1; const f = `end_${String(s).replace('.', '_')}.jpg`; await p.screenshot({ path: path.join(OUT, f), type: 'jpeg', quality: 85 }); st.shots.push([s, +r.t.toFixed(2), r.info.calls, r.info.tris, r.veil]); } } }
  st.navSec = +((Date.now() - t0) / 1000).toFixed(1); st.navigated = nav; out.first = st; out.firstErrs = errs.slice(0, 8); await p.close();
}
async function replay(b, out) {
  const P5 = JSON.parse(PROG); P5.cleared[5] = 1; const M5 = JSON.parse(META); M5.first[5] = 1;
  const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(JSON.stringify(P5))}); localStorage.setItem('kazekiri.meta.v1', ${JSON.stringify(JSON.stringify(M5))}); sessionStorage.setItem('__k', '1'); } } catch (e) {} })()`;
  const { p, errs } = await open(b, 390, 844, 1, 'q=low', { init }); await tick(p, 30);
  const snap = () => p.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => /progress|meta/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
  const before = await snap(); const urls = []; p.on('framenavigated', (f) => { if (f === p.mainFrame()) urls.push(f.url().replace(/^.*\?/, '?')); });
  await p.evaluate(() => window.RIDE.s5.playEnding(() => {}, { skip: true }));
  const t0 = Date.now(); while (Date.now() - t0 < 300000 && !(urls.length >= 2)) await p.waitForTimeout(500);
  await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000, polling: 1000 }).catch(() => errs.push('timeout'));
  await p.waitForTimeout(1500); const after = await snap();
  out.replay = { urls, sec: +((Date.now() - t0) / 1000).toFixed(1), same: before === after, home: await p.evaluate(() => window.RIDE.home.kind()) };
  if (!out.replay.same) out.replay.diff = [before, after]; out.replayErrs = errs.slice(0, 8); await p.close();
}
(async () => { const b = await launch(), out = {};
  if (mode !== 'replay') await first(b, out);
  if (mode !== 'first') await replay(b, out);
  console.log(JSON.stringify(out)); await b.close(); })();
