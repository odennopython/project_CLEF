// 立てた頁で式を動かす・撮る：node toru.cjs 式.js [出力の置き場]　式は async で、最後の値を返す。撮るのは await SHOT('名')
const { chromium } = require('playwright'), fs = require('fs'); (async () => {
  const [src, out = '.', port = 9333] = process.argv.slice(2), b = await chromium.connectOverCDP(`http://127.0.0.1:${port}`, { timeout: 60000 }), p = b.contexts()[0].pages()[0];
  fs.mkdirSync(out, { recursive: true }); for (const f of ['dougu', 'kensa']) await p.evaluate(fs.readFileSync(`${__dirname}/${f}.js`, 'utf8')); let owari = 0, n = 0;
  const toridasu = async () => { for (const [k, d] of Object.entries(await p.evaluate('(()=>{const o={...OUT};for(const k in o)delete OUT[k];return o})()'))) { fs.writeFileSync(`${out}/${k}.jpg`, Buffer.from(d.split(',')[1], 'base64')); n++; } };
  const run = p.evaluate(`(async()=>{${fs.existsSync(src) ? fs.readFileSync(src, 'utf8') : src}\n})()`).catch(e => e.stack.slice(0, 1500)).finally(() => owari = 1); while (!owari) { await Promise.race([run, new Promise(o => setTimeout(o, 3000))]); await toridasu(); } // 撮れた物から、その場で書き出す
  const r = await run; console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1)); await toridasu(); console.log('撮った', n); process.exit(0); })();
