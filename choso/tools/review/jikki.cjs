// 実機に出る画を撮る（決まり docs/stage/実機に出る画.md、場面 docs/stage/jikki_views.json、判定 jikki.py han）
//   tools/heavy.sh node tools/review/jikki.cjs <gameのある所/game> <置き場> [--tasu 名:倍率:細かさ:縁:陰/…] [--shu 止|動|効|始] [--karui 軽い設定で始めた端末] [--only ③a,⑤b] [--secs 280] [--mbps 20]
// iPhone と同じ画面（852×393、画素3倍）で、試しの入口（?test）を使わずに開く。?test は縁ならしを切り、描く大きさも変えるので、実機の画にならない。
// 描く大きさの状態は手で決めない。遅い時の決め方（engine.js の adapt）を実際に回して、落ちうる所まで落とした値を使う。
// 同じ瞬間を、理想（画面と同じ画素・縁ならし4倍・鮮明さ無し）と、起こりうる状態で続けて撮る。時計は撮る間だけ止める。撮った場面は飛ばす。
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright'), L = require('./lib.cjs'), { INIT, OX, OZ } = require('../check_stage.cjs');
const VW = 852, VH = 393, MT = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', json: 'application/json', webp: 'image/webp', wasm: 'application/wasm', m4a: 'audio/mp4', mp3: 'audio/mpeg', ogg: 'audio/ogg' };
const a = L.args(), root = path.resolve(a._[0]), out = path.resolve(a._[1]), T0 = Date.now(), sec = () => (Date.now() - T0) / 1000, LIM = +(a.secs ?? 280), JF = out + '/撮った記録.json', V = JSON.parse(fs.readFileSync(L.ROOT + '/docs/stage/jikki_views.json')), nap = ms => new Promise(k => setTimeout(k, ms));
fs.mkdirSync(out, { recursive: true }); const REC = fs.existsSync(JF) ? JSON.parse(fs.readFileSync(JF)) : [], put = e => { const i = REC.findIndex(q => q.id === e.id && q.状態 === e.状態); i < 0 ? REC.push(e) : REC[i] = e; fs.writeFileSync(JF, JSON.stringify(REC, null, 1)); };

// 頁の中の道具
const TOOLS = () => {
  const g = window.__g, R = g.R, W = g.W, S = window.S, J = window.J = {}, K0 = R.mSh?.uniforms?.k?.value ?? null;
  // 遅い端末・とても遅い端末・「なめらか」を選んだ端末で、描く大きさがどこまで落ちるか
  J.states = () => { const k0 = { scale: R.scale, half: R.half, tier: R.tier, pref: R.pref, ad: R.ad }, seen = new Map(), base = { dpr: R.dpr, out: +(R.oW ? R.oW / R.w : R.dpr).toFixed(3), ms: R.msaa ?? 4 }, log = n => { const s = { ...base, sc: +R.scale.toFixed(3), tier: R.tier, half: R.half ? 1 : 0 }; seen.set(JSON.stringify(s), { ...s, どの端末: n }); };
    if (typeof R.adapt === 'function') for (const [n, ms, pref] of [['少し遅い', 22, 0], ['遅い', 45, 0], ['とても遅い', 120, 0], ['なめらか', 45, 2]]) { R.ad = undefined; R.scale = 1; R.half = 0; R.tier = k0.tier; R.pref = pref; log('速い'); for (let i = 0; i < 45 * 60; i++) { R.adapt(ms); if (i % 45 === 44) log(n); } }
    Object.assign(R, k0); R.setScale(k0.scale, true); return [...seen.values()]; };
  J.set = s => { R.msaa = s.ms; R.tier = s.tier; R.scale = s.sc; if (K0 !== null) R.mSh.uniforms.k.value = s.理想 ? 0 : K0; R.resize(852, 393, s.dpr, s.out); };
  J.draw = (s, dt) => { J.set(s); R.render(g.P.pos, dt); };
  J.hud = on => { for (const e of document.body.children) if (!e.contains(R.r.domElement)) e.style.visibility = on ? '' : 'hidden'; };
  // 画に出ている一番小さい文字（画素の倍率を掛ける前の大きさ）
  J.moji = () => { let m = null; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const t = w.currentNode.data.trim(), e = w.currentNode.parentElement; if (!t || /SCRIPT|STYLE/.test(e.tagName)) continue; const c = getComputedStyle(e), b = e.getBoundingClientRect(); if (c.visibility === 'hidden' || !e.checkVisibility?.({ checkOpacity: true }) || b.width < 1 || b.bottom < 0 || b.top > innerHeight) continue; const z = parseFloat(c.fontSize) * (b.height / (e.offsetHeight || b.height)); if (!m || z < m[0]) m = [+z.toFixed(1), t.slice(0, 16)]; } return m; };
  // まだ半分の大きさで貼られている質感の数。足もとの層は engine.js の数え、体は近い25m の色の絵の大きさで数える
  J.utsushi = async () => { let st = {}; try { st = globalThis.__stat ? __stat() : (await import(new URL('js/engine.js', location.href).href)).layerStat(); } catch { } let half = 0, all = 0; const near = [g.P.body.root, ...g.foes.filter(f => !f.dead && f.pos.distanceTo(g.P.pos) < 25).map(f => f.body?.root)].filter(Boolean), done = new Set(); for (const r of near) r.traverse(m => { const t = m.material?.map; if (!t || done.has(t)) return; done.add(t); all++; if ((t.image?.width ?? 0) <= 512) half++; }); return { 層: st.半分の絵 ?? null, 体の半分: half, 体の絵: all }; };
  // effect と見なす物：点・板の印・奥行きを書かない透けた物（水・空・草・主のマントは除く）
  J.effect = on => { if (on) { for (const o of J.off ?? []) o.visible = true; J.off = null; return []; } const soft = S.soft(), cp = new Set(Object.values(g.P.cape ?? {}).filter(q => q?.isMesh)), q = []; R.scene.traverseVisible(o => { if (soft.has(o) || cp.has(o) || o === W.water || o === W.riftWater) return; if (o.isPoints || o.isSprite || (o.isMesh && [].concat(o.material).every(m => m?.transparent && !m.depthWrite))) q.push(o); }); for (const o of q) o.visible = false; J.off = q; return q.map(o => o.name || o.type); };
  // 動き：0.1秒ぶん進める（1/30 を3回）
  J.go = (v, a, t, n) => { const m = v.動き ?? {}; for (let i = 0; i < n; i++) { const s = t + i / 30; S.calm(); g.IN.my = m.前 ?? 0; g.IN.mx = 0; g.IN.run = m.走る ?? 0; g.cam.yaw = a + (m.回す ?? 0) * Math.max(0, s); g.cam.pitch = v.pitch ?? .08; for (const [q, k] of m.釦 ?? []) if (Math.abs(s - q) < 1 / 61) g.want(k); g.step(1 / 30); } };
};
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[f.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'no-store' }); /* 一つにまとめた版では中の数え（まだ半分の質感の数）が外から読めないので、写しを送る時だけ、読む口を末尾に足す。遊びの中身は変えない */ if (!e && f.endsWith('js/all.js') && /\blayerStat\b/.test(d)) d = Buffer.concat([d, Buffer.from('\n;globalThis.__stat=()=>layerStat();globalThis.__go=()=>texGo();')]); r.end(q.method === 'HEAD' ? '' : d); }); });

(async () => {
  await new Promise(k => srv.listen(0, k)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), cx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await cx.newPage(), bad = []; p.setDefaultTimeout(900000); p.on('pageerror', e => bad.push(String(e.stack).slice(0, 300)));
  const shu = String(a.shu ?? '止'), LITE = !!a.karui, tag = LITE ? '軽い設定・' : ''; if (LITE) await p.addInitScript(() => { try { localStorage.setItem('choso.fell2', '2'); localStorage.setItem('choso.fell', '2'); } catch { } });
  let nav = 0; p.on('framenavigated', f => { if (f === p.mainFrame() && ++nav > 1) { console.log('失敗：頁が開き直された（撮った物は使わない）。dmesg で chrome の記憶不足を確かめる事'); process.exit(3); } });
  if (shu === '始') { const c = await cx.newCDPSession(p); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: +(a.mbps ?? 20) * 125000, uploadThroughput: 5 * 125000 }); }
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction('window.__g&&__g.ready', null, { polling: 250 }); await p.evaluate(INIT, { W: VW, H: VH }).catch(e => { throw e; });
  // INIT は描く大きさを1倍に書き替えるので、窓の大きさの知らせを送って、ゲーム自身に決め直させてから読む
  await p.evaluate(() => dispatchEvent(new Event('resize'))); await p.evaluate(TOOLS); const ST = await p.evaluate(() => J.states()), px = s => s.dpr * s.sc, low = h => ST.filter(s => s.half === h).sort((x, y) => px(x) - px(y) || x.tier - y.tier)[0];
  if (a.tasu) for (const t of String(a.tasu).split('/')) { const [n, dpr, sc, ms, tier] = t.split(':'); ST.push({ ...ST[0], dpr: +dpr, sc: +sc, ms: +ms, tier: +tier, half: 9, 足した名: n }); } // 別に開かないと出ない状態を、描き方だけ真似て足す
  const best = ST[0], RI = { dpr: 3, out: 3, sc: 1, ms: 4, tier: 2, half: 0, 理想: 1 }, all = [['ふだん', best], ['60枚の底', low(0)], ['30枚の底', low(1)], ...ST.filter(s => s.足した名).map(s => [s.足した名, s])].filter(q => q[1]), US = all.filter(([n, s], i) => all.findIndex(q => JSON.stringify({ ...q[1], どの端末: 0, half: 0 }) === JSON.stringify({ ...s, どの端末: 0, half: 0 })) === i); // 同じ描き方の状態は一度だけ
  console.log('起動', sec().toFixed(0) + '秒', US.map(([n, s]) => `${tag}${n}：${s.dpr}倍×${s.sc}（画面の画素の${(100 * (px(s) / 3) ** 2).toFixed(0)}%）縁${s.ms} 陰${s.tier}`).join('／'));
  const shot = async f => { await p.screenshot({ path: `${out}/${f}`, timeout: 180000 }); return f; }, fact = s => ({ 描く倍率: +px(s).toFixed(3), 画面倍率: 3, 縁ならし: s.ms, 陰: s.tier, 出口: s.out }), snap = async (s, dt, f) => { await p.evaluate(([s, dt]) => J.draw(s, dt), [s, dt]); return shot(f); };
  const place = v => p.evaluate(async ({ v, OX, OZ }) => { const g = __g, W = g.W, x = v.w ? v.w[0] : v.at[0] + OX, z = v.w ? v.w[1] : v.at[1] + OZ, y = v.w ? W.raw(x, z) + 2.7 : v.at[2], a = v.w ? v.a : Math.atan2(v.to[0] - v.at[0], v.to[1] - v.at[1]); W.tide = W.tideTo = v.tide ?? -.55; const t0 = performance.now(); window.__go?.(); await S.put(x, y, z, a); const hold = () => { g.IN.mx = g.IN.my = g.IN.run = 0; g.P.pos.x = x; g.P.pos.z = z; g.cam.yaw = a; g.cam.pitch = v.pitch ?? .08; }, st = await S.settle(hold, 20); g.R.resize(320, 148, 1, 1); const t1 = performance.now(); for (let i = 0; i < 300 && performance.now() - t1 < 60000; i++) { S.calm(); hold(); g.step(1 / 30); g.R.render(g.P.pos, .1); if (i > 12 && i % 10 === 0) { const u = await J.utsushi(); if (!u.層 && !u.体の半分) break; } await new Promise(k => setTimeout(k, 10)); } return { a, st, 秒: Math.round((performance.now() - t0) / 1000), 写し: await J.utsushi() }; }, { v, OX, OZ });
  await p.evaluate(() => J.hud(false));

  if (shu === '始') { // 始めた直後：物語の始まりの所で世界を止め、質感だけが届いていくのを撮る。比べる相手は、全部そろった後の同じ設定の画
    await p.evaluate(() => { const g = __g; for (let i = 0; i < 30; i++) { S.calm(); g.cam.intro = 0; g.IN.mx = g.IN.my = 0; g.step(1 / 30); } J.t0 = performance.now(); J.n = 0; J.run = async s => { while (performance.now() - J.t0 < s * 1000) { g.R.resize(320, 148, 1, 1); g.W.update(g.P.pos, g.R.cam, .033, 5); g.R.render(g.P.pos, 0); J.n++; await new Promise(k => setTimeout(k, 4)); } return { コマ: J.n, 写し: await J.utsushi() }; }; });
    const R0 = []; for (const [n, s] of [['始めて10秒', 10], ['始めて30秒', 30], ['始めて2分', 120]]) { const i = await p.evaluate(s => J.run(s), s); R0.push([n, await snap(best, 0, `${tag}${n}.png`), i]); console.log(n, JSON.stringify(i)); }
    let i, k = 120; do { k += 15; i = await p.evaluate(s => J.run(s), k); } while ((i.写し.層 || i.写し.体の半分) && k < 300); const z = await snap(best, 0, `${tag}始め_そろった後.png`); if (i.写し.層 || i.写し.体の半分) console.log('★5分たっても、半分の大きさの質感が残っている', JSON.stringify(i));
    for (const [n, f, q] of R0) put({ id: tag + '始まり', 場面: '始めた直後', 種: '始', 状態: n, 画: [f], 理想: [z], ...fact(best), 描いた回数: q.コマ, 写し: q.写し, そろったか: !(i.写し.層 || i.写し.体の半分), 通信Mbps: +(a.mbps ?? 20) });
  } else {
    const key = { 止: '止まった画', 動: '動く画', 効: 'effect' }[shu]; let LV = V[key]; if (a.only) LV = LV.filter(v => String(a.only).split(',').includes(v.id)); const use = shu === '止' ? US : US.filter((q, i) => i === 0 || i === US.length - 1);
    for (const v of LV) {
      if (!v.at && !v.w) { console.log(v.id, '撮れない：', v.待ち); continue; } if (use.every(([n]) => REC.some(q => q.id === v.id && q.状態 === tag + n))) continue; if (sec() > LIM) { console.log('続きあり'); break; }
      const o = await place(v), fn = (n, i = '') => `${v.id}_${tag}${n}${i}.png`, E = Object.fromEntries(use.map(([n, s]) => [n, { id: v.id, 場面: v.何を見る, 種: shu, 状態: tag + n, 画: [], 理想: [], ...fact(s), 写し: o.写し, そろうまで: o.st }]));
      if (shu === '止') { const r = await snap(RI, .03, fn('理想')); for (const [n, s] of use) { E[n].画.push(await snap(s, 0, fn(n))); E[n].理想.push(r); } if (!REC.some(q => q.種 === '字')) { await p.evaluate(() => J.hud(true)); const m = await p.evaluate(() => J.moji()); await snap(best, 0, `${tag}字.png`); await p.evaluate(() => J.hud(false)); E[use[0][0]].文字の小ささ = m?.[0]; E[use[0][0]].一番小さい文字 = m?.[1]; } }
      else { const N = 6, pre = v.動き?.先に ?? 0; if (pre) await p.evaluate(([v, a, n]) => J.go(v, a, -n / 30, n), [v, o.a, Math.round(pre * 30)]);
        for (let i = 0; i < N; i++) { await p.evaluate(([v, a, t]) => J.go(v, a, t, 3), [v, o.a, i * .1]); const r = await snap(RI, .1, fn('理想', i)); for (const [n, s] of use) { E[n].画.push(await snap(s, 0, fn(n, i))); E[n].理想.push(r); }
          if (shu === '効' && i === 3) { const names = await p.evaluate(() => J.effect(false)); for (const [n, s] of use) { E[n].effectなし = await snap(s, 0, fn(n, 'なし')); E[n].effect番 = i; E[n].消した物 = [...new Set(names)].slice(0, 20); } await p.evaluate(() => J.effect(true)); } } }
      for (const n in E) put(E[n]); console.log(v.id, v.何を見る, JSON.stringify(o.写し), '置くまで' + o.秒 + '秒', sec().toFixed(0) + '秒'); } }
  if (bad.length) console.log('頁の誤り', [...new Set(bad)].slice(0, 5)); await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.log('失敗', e.stack.slice(0, 700)); process.exit(2); });
