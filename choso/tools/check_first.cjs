// 初めて遊ぶ人の最初の30秒を、本当の手順（保存なし→題名→始める→歩く）で撮る。
//   tools/heavy.sh node tools/check_first.cjs <gameのある所/game> <置き場> [ポート]
// 見る物：主人公が隠れないか、足もとが甲板の上か、歩き出せるか。数字だけで合格にせず、画を見る。
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), path = require('path');
(async () => {
  const [, , game, out, port = '8391'] = process.argv; fs.mkdirSync(out, { recursive: true });
  const sv = spawn('python3', ['-m', 'http.server', port, '-d', game], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1200)); if (sv.exitCode !== null || await (await fetch(`http://localhost:${port}/index.html`)).text() !== fs.readFileSync(game + '/index.html', 'utf8')) { console.log('不合格：指した版を配れていない（口が塞がっている）'); process.exit(1); }
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const c = await b.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(), er = [];
    p.on('pageerror', e => { er.push(e.message); console.log('ERR', e.stack.slice(0, 400)); });
    await p.addInitScript(() => { const i = setInterval(() => { if (window.__g && __g.R) { const R = __g.R; window.draw = R.render.bind(R); R.render = () => { }; clearInterval(i); } }, 5); });
    await p.goto(`http://localhost:${port}/`); await p.waitForFunction('window.__g&&__g.mode=="title"', null, { timeout: 300000, polling: 500 });
    const cd = await c.newCDPSession(p), T = (type, pts) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
    const shot = async n => { const r = await p.evaluate(() => { const g = __g, R = g.R, P = g.P, W = g.W, cv = document.getElementById('c'); R.resize(320, 148, 1); for (let i = 0; i < 7; i++) draw(P.pos, .12); R.resize(852, 393, 1); for (let i = 0; i < 2; i++) draw(P.pos, .05); R.r.getContext().finish(); const k = document.createElement('canvas'); k.width = 852; k.height = 393; k.getContext('2d').drawImage(cv, 0, 0, 852, 393); const c = R.cam.position, e = P.pos.clone(); e.y += 1.2; return { u: k.toDataURL('image/jpeg', .9), d: { 主: P.pos.toArray().map(v => +v.toFixed(1)), 目: c.toArray().map(v => +v.toFixed(1)), 離れ: +g.cam.d.toFixed(2), 潮: +W.tide.toFixed(2), 動き: P.cn || '', 見: +W.ray(c, e, .02).toFixed(2), 筒: !!R.tube, mode: g.mode } }; }); fs.writeFileSync(path.join(out, n + '.jpg'), Buffer.from(r.u.split(',')[1], 'base64')); console.log(n, JSON.stringify(r.d)); };
    await p.tap('#go'); await p.waitForTimeout(1200); await shot('1目覚め');
    await p.waitForTimeout(6000); await shot('2起きた後');
    await T('touchStart', [[150, 260, 1]]); await T('touchMove', [[150, 208, 1]]);
    for (const [n, w] of [['3歩き出し', 2500], ['4歩き5秒', 3000], ['5歩き12秒', 7000]]) { await p.waitForTimeout(w); await shot(n); }
    await T('touchEnd', []); console.log('errors', JSON.stringify(er));
  } finally { await b.close(); sv.kill(); }
  process.exit();
})().catch(e => { console.error(e); process.exit(1); });
