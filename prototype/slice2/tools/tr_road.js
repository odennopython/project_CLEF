// TR（docs/156 §4）：道を走って出ていく間（R.rideOut、docs/128 §11〜16）を、遊びの時間の同じ刻みで撮って前（?trfast=0）と後を並べる。
//   node tools/tr_road.js [from=1] [to=2] [印]   → shots/tr/road_<from><to>_<印>.jpg（上の段＝前、下の段＝後。1 枚 195×422 の縮み）
//   殻は使わない（道の画は遊びの中で描くので同じ）。手で 1 コマずつ進める（headless でも遊びの時間で撮れる）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const FROM = process.argv[2] || '1', TO = process.argv[3] || '2', TAG = process.argv[4] || 'cmp', OUT = path.join(SLICE2, 'shots', 'tr'); fs.mkdirSync(OUT, { recursive: true });
const AT = (process.env.AT || '0,0.5,1,1.5,2,2.5,3,4,5.5,7.5').split(',').map(Number);
(async () => { const b = await launch(); const rows = [];
  for (const fast of ['0', '1']) {
    const { p, errs } = await open(b, 390, 844, 1, `stage=${FROM}&autostart&bot=human&seed=7&q=low&noteach&trfast=${fast}`);
    await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 240; i++) L.tick(1 / 60, i % 10 === 9); });
    const t1 = await p.evaluate((to) => { const L = window.__slice, a = performance.now(); window.RIDE.rideOut({ to }); const b = performance.now(); L.tick(1 / 60, true); return { rideOutMs: Math.round(b - a), firstFrameMs: Math.round(performance.now() - b) }; }, TO);   // 押した時の重さ：rideOut の同期の時間と、その後の最初のコマ（道の材質を初めて描く）
    let t = 0; const files = [];
    for (const at of AT) { const n = Math.round((at - t) * 60); if (n > 0) await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i % 6 === 5 || i === n - 1); }, n); else await p.evaluate(() => window.__slice.tick(1 / 60, true)); t = at;
      const f = path.join(OUT, `_rd_${fast}_${files.length}.png`); await p.screenshot({ path: f }); files.push(f); }
    const ro = await p.evaluate(() => { const R = window.__slice.RO; return { end: R.end, T0: R.T0, TD: R.TD, t: +R.t.toFixed(2) }; });
    const sh = path.join(OUT, `_rd_${fast}.png`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sh, ...files], { env: Object.assign({}, process.env, { COLS: String(files.length), H: '422' }) }); for (const f of files) fs.unlinkSync(f);
    rows.push(sh); console.log(JSON.stringify({ fast, ro, t1, errs: errs.slice(0, 4) })); await p.context().close(); }
  const out = path.join(OUT, `road_${FROM}${TO}_${TAG}.jpg`);
  execFileSync('python3', ['-c', `from PIL import Image\na=[Image.open(f) for f in ${JSON.stringify(rows)}]\nW=max(i.width for i in a)\nW2=min(W,1600)\nk=W2/W\nim=Image.new('RGB',(W2,sum(round(i.height*k) for i in a)+4),(20,16,40))\ny=0\nfor i in a:\n  r=i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS); im.paste(r,(0,y)); y+=r.height+4\nim.save('${out}',quality=82)`]);
  for (const f of rows) fs.unlinkSync(f); console.log(out, 'at', AT.join(',')); await b.close(); })();
