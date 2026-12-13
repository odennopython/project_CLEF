// 授け 8 枚の画（docs/150 §8.3）：札の形で全部並べ、動きの 4 コマ（0・0.4・0.8・1.2 秒）を横に並べる。node tools/end_cards.js [出力.jpg]
const { open, launch } = require('./harness'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = process.argv[2] || path.join(__dirname, '..', 'shots', 'end', 'end_boons.jpg');
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, 'stage=1&end=1&es=42&q=low');
  await p.evaluate(() => { const c = document.querySelector('canvas'); for (const e of document.body.querySelectorAll('*')) if (e !== c && !e.contains(c)) e.style.visibility = 'hidden'; window.RIDE.end.showAll().style.visibility = 'visible'; });
  const fsx = []; for (let i = 0; i < 4; i++) { await p.waitForTimeout(i ? 400 : 600); const f = OUT + '.' + i + '.png'; await p.screenshot({ path: f }); fsx.push(f); }
  const py = "import sys,json\nfrom PIL import Image\nfs=json.loads(sys.argv[1]);ims=[Image.open(f).convert('RGB') for f in fs];w=400;h=int(ims[0].height*w/ims[0].width)\nS=Image.new('RGB',(w*len(ims),h))\nfor i,im in enumerate(ims): S.paste(im.resize((w,h)),(i*w,0))\nS.save(sys.argv[2],quality=86)";
  cp.execFileSync('python3', ['-c', py, JSON.stringify(fsx), OUT]); fsx.forEach((f) => fs.unlinkSync(f));
  console.log(JSON.stringify({ out: OUT, errs: errs.slice(0, 5) })); await b.close(); })();
