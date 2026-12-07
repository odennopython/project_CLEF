// 火花の前後：弾き（parry）と一拍（perfect）の前後 0.5 秒を 30fps で撮る。node tools/spark_shot.js $PWD <出力ディレクトリ> [seed]（BOT=pro WANT=perfect POST=25 ZN=20。docs/78 §55）
const SL = process.argv[2], OUT = process.argv[3], SEED = process.argv[4] || '7';
const { open, launch } = require(SL + '/tools/harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=${process.env.BOT || 'human'}&seed=${SEED}&fresh&q=high${process.env.Q ? '&' + process.env.Q : ''}`);
  await p.evaluate(() => { const L = window.__slice; L._fev = []; L.R.bus.on('k', (e) => { if (e && (e.type === 'parry' || e.type === 'perfect')) L._fev.push(e.type); }); });
  if (process.env.OFF) await p.evaluate((o) => o.split(',').forEach((k) => { window.__slice.fx.off[k] = true; }), process.env.OFF);   // 部品ごとの寄与を見る（OFF=flares,ring など）
  const res = {};
  for (const want of (process.env.WANT || 'parry,perfect').split(',')) {
    const r = await p.evaluate(async ([want, POST]) => {
      const L = window.__slice, cv = L.renderer.domElement, ring = [], post = []; let hit = null, k = 0, info = [], sp = [];
      const grab = () => cv.toDataURL('image/jpeg', 0.9);
      for (let i = 0; i < 60 * 400; i++) {
        const S = L.R.combat.sim(); const pre = !hit && S && S.mode === 'attack' && S.action && !S.action.resolved;
        L._fev.length = 0;
        const draw = (pre && (k++ % 2 === 0)) || (hit && ((i - hit.i) % 2 === 0));
        L.tick(1 / 60, draw);
        if (draw && !hit) { ring.push(grab()); if (ring.length > 15) ring.shift(); }
        if (!pre && !hit) { ring.length = 0; k = 0; }
        if (!hit && L._fev.includes(want)) {
          hit = { i };
          // 当たりのコマ（描き直して撮る）
          L.tick(1 / 60, true); i++; hit.i = i;
          const T = L.THREE, c = L.fx.light[0].p.clone().project(L.camera);
          hit.px = [(c.x + 1) / 2 * cv.width, (1 - c.y) / 2 * cv.height]; post.push(grab()); info.push(L.info); sp.push([L.fx.stat.sparks, L.fx.stat.chips]); continue;
        }
        if (hit && draw) { post.push(grab()); info.push(L.info); sp.push([L.fx.stat.sparks, L.fx.stat.chips]); if (post.length >= +POST) break; }
      }
      return { ring, post, px: hit && hit.px, info, sp, W: cv.width, H: cv.height };
    }, [want, process.env.POST || 16]);
    if (!r.px) { res[want] = { error: 'not seen' }; continue; }
    const files = [], zf = [];
    [...r.ring, ...r.post].forEach((d, i) => { const f = path.join(OUT, `${want}_${String(i).padStart(2, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); files.push(f); });
    // 等倍の寄り（当たりの点を中心に 420×420 の画素）
    const cx = Math.round(r.px[0]), cy = Math.round(r.px[1]);
    for (const f of files) { const z = f.replace('.jpg', '_z.png'); execFileSync('python3', ['-c', `from PIL import Image\nim=Image.open('${f}');W,H=im.size;x=max(0,min(W-420,${cx}-210));y=max(0,min(H-420,${cy}-210));im.crop((x,y,x+420,y+420)).save('${z}')`]); zf.push(z); }
    const env = Object.assign({}, process.env, { COLS: '10', H: '400' });
    execFileSync('python3', [SL + '/tools/sheet.py', path.join(OUT, `${want}_sheet.jpg`), ...files], { env });
    execFileSync('python3', [SL + '/tools/sheet.py', path.join(OUT, `${want}_zoom.jpg`), ...zf.slice(13, 13 + +(process.env.ZN || 15))], { env: Object.assign({}, process.env, { COLS: '5', H: '420' }) });
    // 遊ぶ距離（既定のカメラのままの全画面を CSS の大きさ 390×844 へ）：当たりの 1 コマ前から 12 コマ（0.4 秒）を 6 列で
    { const pf = files.slice(Math.max(0, r.ring.length - 1), r.ring.length + 11).map((f) => { const q = f.replace('.jpg', '_p.png'); execFileSync('python3', ['-c', `from PIL import Image\nim=Image.open('${f}');im.resize((390,844),Image.LANCZOS).save('${q}')`]); return q; });
      execFileSync('python3', [SL + '/tools/sheet.py', path.join(OUT, `${want}_play.jpg`), ...pf], { env: Object.assign({}, process.env, { COLS: '6', H: '844' }) }); }
    res[want] = { pre: r.ring.length, post: r.post.length, px: r.px, info: r.info, sparks: r.sp };
  }
  console.log(JSON.stringify({ res, errs: errs.slice(0, 8) }));
  fs.writeFileSync(path.join(OUT, 'res.json'), JSON.stringify({ res, errs }, null, 1));
  await b.close();
})();
