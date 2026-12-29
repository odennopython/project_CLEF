// 具足を遊び手の体に着せて撮る：node gu.cjs 名,名 出力の頭 '{ang,W,H,D,cy,pose}'（ban.cjs が動いている事）。絵は一枚ずつ png
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const b = await chromium.connectOverCDP('http://127.0.0.1:9333'), p = b.contexts()[0].pages()[0]; await p.evaluate('window.KARA=0;' + fs.readFileSync(path.join(__dirname, '../../dougu/studio.js'), 'utf8')); const o = JSON.parse(process.argv[4] || '{}');
  for (const id of process.argv[2].split(',')) { const O = await p.evaluate(([i, o]) => studio([i], o.W, o.H, o).catch(e => ({ ng: e.message })), [id, o]); if (O.ng) { console.log(id, O.ng); continue; } fs.writeFileSync(process.argv[3] + id + '.png', Buffer.from(O[id], 'base64')); } await p.evaluate('window.KARA=1'); process.exit(0); })();
