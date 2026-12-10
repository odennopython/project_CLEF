// 印の一覧の画（docs/01 2026-12-10）：js/icons.js の印を全部、20px と 64px で並べ、下に名前。node tools/icons_sheet.js [出力=shots/p4/icons_sheet.png]
//   遊びの画の色（夕暮れの濃い紫）の上に置く。選び札は国宝（紅）と神器（水色）の 2 色も並べる
const { launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const OUT = process.argv[2] || path.join(SLICE2, 'shots', 'p4', 'icons_sheet.png');
global.window = {}; eval(fs.readFileSync(path.join(SLICE2, 'js', 'icons.js'), 'utf8')); const I = window.RIDE.icons;
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;   // 名を絞る（例 tama,pow,life,guard,fight）
const items = I.names.filter((k) => !ONLY || ONLY.includes(k)).flatMap((k) => (k === 'card' ? [[k, '選び札（国宝）', '#ff3d4e'], [k, '選び札（神器）', '#8fe3ff']] : [[k, I.NAME[k], k === 'tama' ? '#f0c870' : k === 'cont' ? '#ffb070' : '#f4eee2']]));
const cell = ([k, nm, c]) => `<div class="c" style="color:${c}"><div class="big">${I.svg(k)}</div><div class="row"><span class="s20">${I.svg(k)}</span><span class="s16">${I.svg(k)}</span></div><div class="nm">${nm}</div></div>`;
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:linear-gradient(180deg,#1c1640,#2a1d4a 60%,#3a2350);font-family:'Hiragino Sans','Noto Sans CJK JP',sans-serif;color:#f4eee2}
.g{display:grid;grid-template-columns:repeat(5,150px);gap:22px 14px;padding:28px}.c{display:flex;flex-direction:column;align-items:center;gap:10px}
.big svg{width:64px;height:64px;display:block}.row{display:flex;gap:14px;align-items:center}.s20 svg{width:20px;height:20px;display:block}.s16 svg{width:16px;height:16px;display:block}
.nm{font-size:13px;letter-spacing:.06em;color:#d8d0c4}.h{padding:22px 28px 0;font-size:12px;color:#a89cc0;letter-spacing:.08em}</style>
<div class="h">64px ／ 下に 20px・16px。線 1.7・角は丸・面は 1 か所</div><div class="g">${items.map(cell).join('')}</div>`;
(async () => { const b = await launch(); const p = await b.newPage({ viewport: { width: 840, height: 520 }, deviceScaleFactor: 2 }); await p.setContent(html);
  const h = await p.evaluate(() => document.body.scrollHeight); await p.setViewportSize({ width: 840, height: h + 10 }); await p.screenshot({ path: OUT }); console.log(OUT, h); await b.close(); })();
