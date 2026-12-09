// 刀が画で大きく映る瞬間を、刀ごとに撮って並べる（docs/126 §9）。node tools/sw126_big.js <名前> [look=…] [刀の id,…] [場面,…]
//   場面：fin2＝ボスでない組の最後のとどめ／start＝ステージの始め（T 秒まで STEP コマごと）／fin＝ボスへの最後のとどめ（寄りのカメラ → 残心）／iai＝居合切り（ステージ 4、bot）
//   環境変数：T0・T1（秒）・STEP（コマ）・CROP（'x0,y0,x1,y1'。倍率 2 の画での切り抜き。無ければ全体）
//   出力：shots/sw126/<名前>_<場面>.jpg（行＝刀、列＝時刻）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const name = process.argv[2] || 'x', look = process.argv[3] || '', IDS = (process.argv[4] || 'mumei,kunikuzushi,tsukihami,murakumo').split(','), SC = (process.argv[5] || 'start,fin').split(',');
const OUT = path.join(SLICE2, 'shots', 'sw126'); fs.mkdirSync(OUT, { recursive: true });
const DEF = { start: [0.2, 3.2, 18], fin: [0.3, 1.7, 6] };
(async () => { const b = await launch(); let calls = 0, tris = 0, nerr = 0;
  for (const sc of SC) { const d = DEF[sc] || [0, 3, 18], T0 = +(process.env.T0 || d[0]), T1 = +(process.env.T1 || d[1]), STEP = +(process.env.STEP || d[2]), fl = []; let cols = 0;
    for (const id of IDS) {
      const lq = look.split(',').filter((x) => x && !/^line=/.test(x)).map((kv) => '&sw' + kv).join('');
      let duelQ = '&set=boss'; if (sc === 'fin2') { const pr = await open(b, 390, 844, 1, 'autostart&seed=7&q=low&noteach&fresh&stage=1'); const nF = await pr.p.evaluate(() => window.__slice.R.combat.FIGHTS.length); await pr.p.context().close(); duelQ = '&duel=' + (nF - 1); }   // fin2＝ボスでない組の最後のとどめ（ボスの 1 つ前の相手）
      const q = sc === 'start' ? `stage=1&autostart&seed=7&q=high&noteach&fresh&nosave=1&swtry=${id}${lq}` : `stage=${process.env.STAGE || 1}${duelQ}&autostart&seed=7&q=high&noteach&fresh&nosave=1&swtry=${id}${lq}`;
      const { p, errs } = await open(b, 390, 844, 2, q);
      const tick = (n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
      if (/line=1/.test(look)) await p.evaluate(() => { const L = window.__slice, f0 = L.fx.slash, S = window.RIDE.swords; L.fx.slash = (pos, W, H, life, k, push) => { const t = S.equipped().tier, m = [[0.35, 0.6, 0.8], [0.55, 0.8, 0.9], [0.8, 1, 1], [1, 1.25, 1], [1, 1.6, 1]][t]; return f0(pos, W, H * m[0], life * m[1], k * m[2], push); }; });   // 比べた案 C：一文字の線の質を格で（太さ・残る長さ。面積は今より増やさない）
      if (sc === 'fin' || sc === 'fin2') { await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 1500; i++) { L.tick(1 / 60, false); const S = L.R.combat.sim(); if (S && S.mode === 'stalk') break; } for (let i = 0; i < 20; i++) L.tick(1 / 60, false); const S = L.R.combat.sim(); if (S.E && S.E.phases) S.phase = S.E.phases; S.devKill(); }); }
      for (let n = Math.round(T0 * 60); n > 0; n -= 30) await tick(Math.min(30, n));
      cols = 0; for (let f = Math.round(T0 * 60); f <= T1 * 60; f += STEP) { await tick(f === Math.round(T0 * 60) ? 1 : STEP); const fp = path.join(OUT, `_${name}_${sc}_${id}_${String(cols).padStart(2, '0')}.png`); await p.screenshot({ path: fp }); fl.push(fp); cols++;
        const info = await p.evaluate(() => window.__slice.info); calls = Math.max(calls, info.calls); tris = Math.max(tris, info.tris);
        if (process.env.ZW) { const z = await p.evaluate(() => window.RIDE.swords.sujiState()); console.log(id, (f / 60).toFixed(2), 'k', z.zanK, '刃の幅(等倍の画素)', (z.zanW * 2).toFixed(1), 'y', z.zanY); } }
      nerr += errs.length; if (errs.length) console.log(id, errs.slice(0, 2).join(' / ').slice(0, 300)); await p.context().close(); }
    const py = `import sys
from PIL import Image
out=sys.argv[1]; cols=int(sys.argv[2]); crop=sys.argv[3]; L=sys.argv[4:]; rows=len(L)//cols
ims=[]
for f in L:
    im=Image.open(f).convert('RGB')
    if crop: im=im.crop(tuple(int(x) for x in crop.split(',')))
    else: im=im.resize((im.width//2,im.height//2))
    ims.append(im)
w,h=ims[0].size; k=min(1.0,2400.0/(cols*(w+6)))
w2,h2=int(w*k),int(h*k); W=Image.new('RGB',(cols*(w2+6)-6,rows*(h2+6)-6),(255,255,255))
for i,im in enumerate(ims): W.paste(im.resize((w2,h2)),((i%cols)*(w2+6),(i//cols)*(h2+6)))
W.save(out,quality=88)`;
    execFileSync('python3', ['-c', py, path.join(OUT, `${name}_${sc}.jpg`), String(cols), process.env.CROP || '', ...fl]); fl.forEach((f) => fs.unlinkSync(f)); }
  console.log(name, JSON.stringify({ ids: IDS, look, scenes: SC, calls, tris, errs: nerr })); await b.close(); })();
