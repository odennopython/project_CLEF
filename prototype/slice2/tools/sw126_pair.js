// 刀の一覧の絵（2D）と、残心の刀（3D、sw126_big.js の fin を 1 コマ・切り抜き）を横に並べる（docs/126 §10）。
//   node tools/sw126_pair.js <残心の画（刀ごとに 1 行の縦並び）> <出力> [刀の id,…]
//   左＝一覧の絵の刃（鍔元を左、切先を右に返す）、中＝残心の画の等倍、右＝4 倍に拡大
const { open, launch } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const zan = process.argv[2], out = process.argv[3], IDS = (process.argv[4] || 'mumei,shigure,kunikuzushi,murakumo').split(',');
(async () => { const b = await launch(); const { p } = await open(b, 390, 844, 2, 'q=low&fresh&nosave=1'); const fl = [];
  for (const id of IDS) { const url = await p.evaluate((id) => { const S = window.RIDE.swords, s = S.get(id), c = document.createElement('canvas'); c.width = 1200; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#18112e'; x.fillRect(0, 0, 1200, 200);
      x.translate(1200, 0); x.scale(-1, 1); S.drawSword(x, s, 1010, 92, 900, { glow: 0 }); return c.toDataURL('image/png'); }, id);
    const f = path.join(path.dirname(out), `_pair_${id}.png`); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); fl.push(f); }
  await b.close();
  const py = `import sys
from PIL import Image
zan=Image.open(sys.argv[1]).convert('RGB'); out=sys.argv[2]; L=sys.argv[3:]; n=len(L); rh=(zan.height+6)//n
W=Image.new('RGB',(1200+12+zan.width+12+zan.width*4,n*(max(200,(rh-6)*4)+10)-10),(255,255,255)); y=0
for i,f in enumerate(L):
    a=Image.open(f).convert('RGB'); z=zan.crop((0,i*rh,zan.width,i*rh+rh-6)); z=z.resize((z.width*4,z.height*4),Image.LANCZOS); h=max(200,z.height)
    W.paste(a,(0,y)); W.paste(zan.crop((0,i*rh,zan.width,i*rh+rh-6)),(1212,y)); W.paste(z,(1224+zan.width,y)); y+=h+10
W.save(out,quality=90)`;
  execFileSync('python3', ['-c', py, zan, out, ...fl]); fl.forEach((f) => fs.unlinkSync(f)); console.log('pair', out); })();
