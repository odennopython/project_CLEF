// EN（演出、docs/133）の撮影。node tools/en_shots.js splash|forge [query] [印]
//   splash：本編（main.js）を読ませずに起動の一枚目だけを出し、時刻を進めて撮る（ステージの空 1〜5・継ぎ目の画あり）
//   forge ：段ごとに鍛冶の演出を seek(t) で止めて撮る（十振りも）。置き場は shots/en/（目で見る用。1 枚 1600px 以内に並べる）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), cp = require('child_process');
const PROTO = path.join(__dirname, '..', '..');
const MODE = process.argv[2] || 'splash', QX = process.argv[3] || '', TAG = process.argv[4] || 'new';
const OUT = path.join(SLICE2, 'shots', 'en'); fs.mkdirSync(OUT, { recursive: true });
const TMP = path.join(require('os').tmpdir(), 'en_shots'); fs.mkdirSync(TMP, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/json' };
const sheet = (out, files, cols, h) => cp.execFileSync('python3', [path.join(__dirname, 'sheet.py'), out, ...files], { env: Object.assign({}, process.env, { COLS: String(cols), H: String(h) }) });

async function splash() {
  const b = await launch(), files = [];
  for (const sky of ['1', '2', '4', '5', 'hand']) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.route('http://slice.local/**', (r) => { const pn = decodeURIComponent(new URL(r.request().url()).pathname); if (/\/js\/main\.js$/.test(pn)) return r.fulfill({ body: 'export {};', contentType: 'application/javascript' });
      const f = path.join(PROTO, pn); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); });
    if (sky === 'hand') {   // 継ぎ目の画（前のページの最後の画）：既にある撮影を渡す
      const im = fs.readFileSync(process.env.HAND || path.join(SLICE2, 'shots', 'smoke.png')).toString('base64');
      await p.addInitScript((d) => { try { if (!sessionStorage.getItem('kz.once')) { sessionStorage.setItem('kz.once', '1'); sessionStorage.setItem('kz.hand', d); } } catch (e) { /* */ } }, 'data:image/png;base64,' + im);
    }
    const st = sky === 'hand' ? '3' : sky;
    await p.goto('http://slice.local/slice2/index.html?nosw&stage=' + st + (QX ? '&' + QX : ''));
    const prog = [0.27, 0.47, 0.92];
    for (let i = 0; i < prog.length; i++) {
      await p.waitForTimeout(i === 0 ? 900 : 1300);
      await p.evaluate((v) => { const R = window.RIDE; if (R && R.bus) { R.bus.emit('load', { who: 'hero', p: v }); R.bus.emit('load', { who: 'enemy', p: v }); } }, prog[i]);
      await p.waitForTimeout(400);
      const f = path.join(TMP, `sp_${TAG}_${sky}_${i}.png`); await p.screenshot({ path: f }); files.push(f);
    }
    if (errs.length) console.log(sky, errs);
    await p.close();
  }
  sheet(path.join(OUT, `splash_${TAG}.jpg`), files, 6, 520);
  await b.close();
}

async function forge() {
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7' + (QX ? '&' + QX : ''));
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 8; i++) L.tick(1 / 60, i === 7); window.RIDE.forge.D.unlockAll = true; });
  const shot = async (name) => { const f = path.join(TMP, name + '.png'); await p.screenshot({ path: f }); return f; };
  const rows = [];
  for (const tier of [0, 1, 2, 3, 4]) {
    const pl = await p.evaluate((t) => { const R = window.RIDE; const st = R.forge.demo([t], { promo: false }); const pl = st.pl; return { strikes: pl.strikes.map((s) => s.t), tq: pl.tq, tr: pl.tr, tk: pl.tk, tm: pl.tm, tjEnd: pl.tjEnd, tEnd: pl.tEnd, marks: pl.en ? [0.4, pl.strikes[0].t + 0.05, pl.tl - 0.12, pl.tl + 0.02, pl.tl + 0.06, pl.tl + 0.22, pl.tq + 0.25, pl.tk + 0.22, pl.tm + 0.5, (pl.jingi ? pl.tj + 2 : pl.tr + 0.5), (pl.jingi ? pl.tjEnd : pl.tr) + 1.6] : null }; }, tier);
    const S = pl.strikes, last = S[S.length - 1];
    const ts = pl.marks || [0.35, S[1] != null ? S[1] + 0.03 : 0.9, last - 0.25, last + 0.04, last + 0.3, pl.tq + 0.08, pl.tq + 0.6, pl.tr + 0.5, (pl.tjEnd > pl.tr ? pl.tjEnd : pl.tr) + 1.9];
    const fs1 = [];
    for (let i = 0; i < ts.length; i++) { await p.evaluate((t) => window.RIDE.forge.seek(t), ts[i]); await p.waitForTimeout(i === ts.length - 1 ? 900 : 60); fs1.push(await shot(`fg_${TAG}_${tier}_${i}`)); }
    await p.evaluate(() => { const s = window.RIDE.forge.cur(); if (s) s.end(true); });
    const out = path.join(OUT, `forge_${TAG}_t${tier}.jpg`); sheet(out, fs1, fs1.length, 1600 * 844 / 390 / fs1.length | 0); rows.push(out);
    console.log('tier', tier, JSON.stringify(ts.map((v) => +v.toFixed(2))));
  }
  // 十振り（宝刀 1・国宝刀 1）
  { const pl = await p.evaluate(() => { const W = window.RIDE.swords, tiers = [0, 1, 0, 2, 0, 1, 3, 0, 1, 0], used = {}; const res = tiers.map((t, i) => { const L = W.TABLE.filter((s) => s.tier === t); const k = used[t] = (used[t] || 0) + 1; const s = L[(k - 1) % L.length]; const dup = i === 0 || i === 4 || i === 9; return { tier: t, id: s.id, isNew: !dup, togi: dup && i !== 9 ? 2 : 0, refund: i === 9 ? 10 : 0, prev: dup ? 1 : -1 }; }); const st = window.RIDE.forge.demo(tiers, { res }); const pl = st.pl; return { tGrid: pl.tGrid, tEnd: pl.tEnd, strikes: pl.strikes.map((s) => s.t), tq: pl.tq, tr: pl.tr, tBest: pl.tBest, cellAt: pl.cellAt }; });
    const S = pl.strikes, ts = [0.6, 1.25, S[S.length - 1] - 0.15, S[S.length - 1] + 0.03, S[S.length - 1] + 0.25, pl.tq + 0.3, pl.tr + 0.6, pl.cellAt[3] + 0.1, (pl.tBest[0] || pl.tGrid) + 0.3, pl.tEnd + 0.4], fs1 = [];
    for (let i = 0; i < ts.length; i++) { await p.evaluate((t) => window.RIDE.forge.seek(t), ts[i]); await p.waitForTimeout(120); fs1.push(await shot(`fg_${TAG}_ten_${i}`)); }
    await p.evaluate(() => { const s = window.RIDE.forge.cur(); if (s) s.end(true); });
    const out = path.join(OUT, `forge_${TAG}_ten.jpg`); sheet(out, fs1, fs1.length, 1600 * 844 / 390 / fs1.length | 0); console.log('ten', JSON.stringify(pl)); }
  console.log('errs', errs.length, errs.slice(0, 5));
  await b.close();
}
// se：iPhone SE（375×667）で、最後のコマ（国宝刀・侍刀）と十振りのまとめが画に収まるか
async function se() {
  const b = await launch(); const { p, errs } = await open(b, 375, 667, 2, 'q=low&seed=7' + (QX ? '&' + QX : ''));
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 8; i++) L.tick(1 / 60, i === 7); window.RIDE.forge.D.unlockAll = true; });
  const files = [], fit = [];
  const check = () => p.evaluate(() => { const H = innerHeight, out = []; document.querySelectorAll('.kz-show .ui *').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && r.height && getComputedStyle(e).opacity !== '0' && (r.bottom > H + 0.5 || r.top < -0.5)) out.push(e.className || e.tagName); }); const g = document.querySelector('.kz-show .grid.tc'), bar = document.querySelector('.kz-show .res .bar'), sum = document.querySelector('.kz-show .sum');
    return { out: out.slice(0, 8), sumBottom: sum ? Math.round(sum.getBoundingClientRect().bottom) : null, barTop: bar ? Math.round(bar.getBoundingClientRect().top) : null, skip: (() => { const k = document.querySelector('.kz-show .skip'); return k ? getComputedStyle(k).display + '/' + getComputedStyle(k).opacity : null; })() }; });
  for (const t of [3, 0]) { await p.evaluate((t) => { const st = window.RIDE.forge.demo([t], { promo: false }); window.RIDE.forge.seek(st.pl.tr + 1.6); }, t); await p.waitForTimeout(900); const f = path.join(TMP, `se_${TAG}_${t}.png`); await p.screenshot({ path: f }); files.push(f); fit.push(['t' + t, await check()]); await p.evaluate(() => window.RIDE.forge.cur().end(true)); }
  await p.evaluate(() => { const W = window.RIDE.swords, tiers = [0, 1, 0, 2, 0, 1, 3, 0, 1, 0], used = {}; const res = tiers.map((t, i) => { const L = W.TABLE.filter((s) => s.tier === t); const k = used[t] = (used[t] || 0) + 1; const s = L[(k - 1) % L.length]; const dup = i === 0 || i === 4 || i === 9; return { tier: t, id: s.id, isNew: !dup, togi: dup && i !== 9 ? 2 : 0, refund: i === 9 ? 10 : 0, prev: dup ? 1 : -1 }; }); const st = window.RIDE.forge.demo(tiers, { res }); window.RIDE.forge.seek(st.pl.tEnd + 0.6); });
  await p.waitForTimeout(900); { const f = path.join(TMP, `se_${TAG}_ten.png`); await p.screenshot({ path: f }); files.push(f); fit.push(['ten', await check()]); }
  console.log(JSON.stringify(fit)); console.log('errs', errs.length, errs.slice(0, 4));
  sheet(path.join(OUT, `se_${TAG}.jpg`), files, files.length, 667); await b.close();
}
(MODE === 'se' ? se() : MODE === 'forge' ? forge() : splash()).catch((e) => { console.error(e); process.exit(1); });
