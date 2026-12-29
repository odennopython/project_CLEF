// 立てた頁で式を動かす・撮る：node toru.cjs 式.js [出力の置き場]　式は async で、最後の値を返す。撮るのは await SHOT('名')
const { chromium } = require('playwright'), fs = require('fs'); (async () => {
  const [src, out = '.', port = 9333] = process.argv.slice(2), b = await chromium.connectOverCDP(`http://127.0.0.1:${port}`, { timeout: 60000 }), p = b.contexts()[0].pages()[0];
  await p.evaluate(fs.readFileSync(__dirname + '/dougu.js', 'utf8')); const r = await p.evaluate(`(async()=>{${fs.existsSync(src) ? fs.readFileSync(src, 'utf8') : src}\n})()`).catch(e => e.stack.slice(0, 1500));
  console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1)); fs.mkdirSync(out, { recursive: true }); const N = await p.evaluate('Object.keys(OUT)'); for (const n of N) { const d = await p.evaluate(n => { const d = OUT[n]; delete OUT[n]; return d; }, n); fs.writeFileSync(`${out}/${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')); } if (N.length) console.log('撮った', N.join(' ')); process.exit(0); })();
