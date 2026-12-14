// EN（docs/133 §8）：起動の一枚目 5 本の撮影。node tools/en_load5.js [本の番号,…=1,2,3,4,5] [印=load5]
//   本編（main.js）を読ませずに起動の一枚目だけを出し、本番と同じ道で読み込みを進める：
//     0〜1.2 秒で人物の読み込み（R.bus 'load'）が 0→1、1.0 秒で遊べる（R.home.boot）、2.05 秒から 3D のコマ（R.home.frame）＝一枚目が退く。
//   画は CDP の画面の流し（Page.startScreencast）で取り、0.1 秒ごとに一番近いコマを選ぶ（0〜2.0 秒の 21 コマ）。
//   出す物：shots/en/load5_<印>_<n>.jpg（0.1 秒の帯、7 列×3 段）・load5_<印>_<n>_last.jpg（1.95 秒＝退く前の最後のコマ、390×844 の倍率 2）。
//   SHORT=1：読み込みが短い時（0.5 秒で遊べる・0.6 秒で退く）を撮る（途中で切れた時の見え方）。
const { launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const PROTO = path.join(__dirname, '..', '..');
const NS = (process.argv[2] || '1,2,3,4,5').split(',').map(Number), TAG = process.argv[3] || 'load5', SHORT = !!process.env.SHORT;
const OUT = path.join(SLICE2, 'shots', 'en'), TMP = path.join(os.tmpdir(), 'en_load5'); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/json' };
const T_BOOT = SHORT ? 0.5 : 1.0, T_DONE = SHORT ? 0.6 : 2.05, T_VRM = SHORT ? 0.45 : 1.2;
(async () => {
  const b = await launch();
  for (const n of NS) {
    for (const dpr of SHORT ? [1] : [1, 2]) {   // 短い時は最後のコマ（1.95 秒）がもう退いた後なので撮らない
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr }), p = await ctx.newPage(), errs = [];
      p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      await p.route('http://slice.local/**', (r) => { const pn = decodeURIComponent(new URL(r.request().url()).pathname); if (/\/js\/main\.js$/.test(pn)) return r.fulfill({ body: 'export {};', contentType: 'application/javascript' });
        const f = path.join(PROTO, pn); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); });
      // 読み込みの進みを、頁が開いた時から時刻どおりに（本番と同じ口）
      await p.addInitScript(([TV, TB, TD]) => { const t0 = performance.now(); const go = () => { const R = window.RIDE; if (!R || !R.bus || !R.home) return requestAnimationFrame(go); window.__ld0 = t0;
        const step = () => { const t = (performance.now() - t0) / 1000; const v = Math.min(1, t / TV); R.bus.emit('load', { who: 'hero', p: v }); R.bus.emit('load', { who: 'enemy', p: v });
          if (t >= TB && !window.__booted) { window.__booted = 1; R.home.boot(); } if (t >= TD && R.home.frame) R.home.frame(); if (t < 4) requestAnimationFrame(step); }; step(); }; go(); }, [T_VRM, T_BOOT, T_DONE]);
      const cdp = await ctx.newCDPSession(p), frames = [];
      if (dpr === 1) { cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); }); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, everyNthFrame: 1 }); }
      const wall0 = Date.now() / 1000;
      await p.goto('http://slice.local/slice2/index.html?shell=0&nosw&stage=' + (n === 4 ? 4 : n === 5 ? 5 : n === 2 ? 2 : 1) + '&load=' + n);
      if (dpr === 2) { await p.waitForFunction(() => window.__ld0 != null); const left = 1.95 * 1000 - (await p.evaluate(() => performance.now() - window.__ld0)); if (left > 0) await p.waitForTimeout(left); const f = path.join(OUT, `load5_${TAG}_${n}_last.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 88 }); await ctx.close(); continue; }
      await p.waitForTimeout(3200); await cdp.send('Page.stopScreencast');
      const ld0 = await p.evaluate(() => window.__ld0 / 1000 + performance.timeOrigin / 1000);   // 頁の 0 秒（壁の時計）
      const pick = [], files = [];
      for (let k = 0; k <= 20; k++) { const want = ld0 + k * 0.1; let best = null; for (const f of frames) if (f.t >= ld0 && f.t <= want + 0.02 && (!best || f.t > best.t)) best = f; if (!best) best = frames.find((f) => f.t >= ld0);   // 頁より前（about:blank）のコマは使わない。まだ描かれていなければ最初の描き pick.push(best ? +(best.t - ld0).toFixed(2) : null);
        const fp = path.join(TMP, `${TAG}_${n}_${k}.jpg`); fs.writeFileSync(fp, Buffer.from(best.data, 'base64')); files.push(fp); }
      const py = `from PIL import Image, ImageDraw\nfs=${JSON.stringify(files)}\nH=360\nims=[Image.open(f).convert('RGB') for f in fs]\nims=[im.resize((round(im.width*H/im.height),H),Image.LANCZOS) for im in ims]\nW=ims[0].width\ncols=7\nrows=(len(ims)+cols-1)//cols\nsh=Image.new('RGB',(cols*W+(cols-1)*4,rows*H+(rows-1)*4),(20,16,40))\nd=ImageDraw.Draw(sh)\nfor i,im in enumerate(ims):\n  x,y=(i%cols)*(W+4),(i//cols)*(H+4)\n  sh.paste(im,(x,y))\n  d.text((x+4,y+H-14),'%.1f'%(i*0.1),fill=(255,255,255))\nsh.save('${path.join(OUT, `load5_${TAG}_${n}.jpg`)}',quality=86)\nprint(sh.size)`;
      const sz = cp.execFileSync('python3', ['-c', py]).toString().trim();
      console.log(n, 'frames', frames.length, 'picked', JSON.stringify(pick), sz, 'errs', errs.length, errs.slice(0, 3), 'wall', (Date.now() / 1000 - wall0).toFixed(1));
      await ctx.close();
    }
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
