// 遊びの中の刀の姿を、遊ぶ距離で比べる（docs/126）。node tools/sw126_shots.js <名前> [look=…] [刀の id,…] [stage=1]
//   刀ごとに、ボス戦の構え（始まって 4 秒）を 390×844・倍率 2 で撮り、全体（縮めた物）と主人公の周りの切り抜きを並べる。
//   look＝swords.js の R.swords.LOOK へ入れる値（例：glow=2,fit=1,shape=0）。出力：shots/sw126/<名前>.jpg と、描く回数・三角形
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const name = process.argv[2] || 'x', look = process.argv[3] || '', IDS = (process.argv[4] || 'mumei,shigure,nagi,kunikuzushi,tsukihami,murakumo').split(','), stage = process.argv[5] || '1';
const OUT = path.join(SLICE2, 'shots', 'sw126'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch(), fl = []; let calls = 0, tris = 0, nerr = 0;
  for (const id of IDS) {
    const { p, errs } = await open(b, 390, 844, 2, `stage=${stage}&set=boss&autostart&seed=7&q=high&noteach&nosave=1`);
    const tick = (n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
    await tick(8);
    await p.evaluate(([id, look]) => { const S = window.RIDE.swords; if (S.LOOK) for (const kv of look.split(',')) { const [k, v] = kv.split('='); if (k) S.LOOK[k] = +v; } if (!S.has(id)) S.add(id); S.equip(id); const h = window.__slice.hero; if (h) h._sw = null; const Sm = window.RIDE.combat.sim(); if (Sm && Sm.dev) Sm.dev.god = true; }, [id, look]);
    for (let i = 0; i < +(process.env.HALF || 5); i++) await tick(30);
    const f = path.join(OUT, `_${name}_${id}.png`); await p.screenshot({ path: f }); fl.push(f);
    const info = await p.evaluate(() => window.__slice.info); calls = Math.max(calls, info.calls); tris = Math.max(tris, info.tris); nerr += errs.length; if (errs.length) console.log(id, errs.slice(0, 2).join(' / ').slice(0, 300));
    await p.context().close(); }
  const py = `import sys
from PIL import Image
L=sys.argv[2:]; W=Image.new('RGB',(len(L)*398-8,844+8+520),(255,255,255))
for i,f in enumerate(L):
    im=Image.open(f).convert('RGB'); W.paste(im.resize((390,844)),(i*398,0)); W.paste(im.crop((${process.env.CROP || '100,760,580,1400'})).resize((390,520)),(i*398,852))
W.save(sys.argv[1],quality=88)`;
  execFileSync('python3', ['-c', py, path.join(OUT, name + '.jpg'), ...fl]); fl.forEach((f) => fs.unlinkSync(f));
  console.log(name, JSON.stringify({ ids: IDS, look, calls, tris, errs: nerr })); await b.close(); })();
