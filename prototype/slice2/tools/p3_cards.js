// P3（docs/129 §10）：章の札（S1〜S5）を撮り、地名（.ttl .t）の箱の明るさの比を測る。node tools/p3_cards.js <印>   QX=ui3=0 で前
//   置き場は shots/p3/、名は <印>_card<n>.jpg。最後に 5 枚を横に並べた <印>_cards.jpg（幅 1600 以内）を python で作る
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'p3a', OUT = path.join(SLICE2, 'shots', 'p3'); fs.mkdirSync(OUT, { recursive: true });
const PROG = (n) => JSON.stringify({ v: 1, cleared: Object.fromEntries([...Array(n - 1)].map((_, i) => [i + 1, 1])), st: {}, skills: { mawari: 1, kazenori: 1, kuzushi: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const tick = (p, k) => p.evaluate((k) => { const L = window.__slice; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, k);
(async () => { const b = await launch();
  for (let n = 1; n <= 5; n++) {
    const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(PROG(n))}); localStorage.setItem('kazekiri.seen.card', '1'); sessionStorage.setItem('__k', '1'); } } catch (e) {} })()`;
    const { p, errs } = await open(b, 390, 844, 2, `q=low&stage=${n}&card=1` + (process.env.QX ? '&' + process.env.QX : ''), { init });
    await tick(p, 8); await p.waitForTimeout(2600); await tick(p, 1);
    const f = path.join(OUT, `${TAG}_card${n}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 86 });
    const r = await p.evaluate(() => { const e = document.querySelector('.kz-card .ttl .t'); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height, t: e.textContent }; });
    fs.writeFileSync(f.replace('.jpg', '.box.json'), JSON.stringify(r));
    console.log('card' + n, 'errs=' + errs.length, JSON.stringify(r)); await p.context().close(); }
  await b.close(); })();
