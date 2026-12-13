// 辻風の縦切り（docs/150 §16）の報告の画を撮る。node tools/tsuji_shots.js [出力のフォルダ] [どれ=types,boons,tsuji,lose]
//   types：嵐の型 4 つ（風の帯・拍・停電・待ち手）を、型が乗った区切りの戦いで 3 秒、0.1 秒ごと（型の順を ?tsujitypes で決め打ち。型は重なるので、後の型ほど前の型も乗っている）
//   boons：授け 8 枚の札の動き 1.6 秒を 0.1 秒ごと。tsuji：辻の札（型の幟・授けの 3 枚・選んだ後）。lose：負け（誓い一太刀で倒れる）→ 負けの画面の上の札（最深まであと何辻・2 秒の巻き戻し）
const { open, launch } = require('./harness'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'shots', 'tsuji')), ONLY = (process.argv[3] || 'types,boons,tsuji,lose').split(',');
fs.mkdirSync(OUT, { recursive: true });
const sheet = (files, out, cols, label, dt) => {
  const py = `import sys,json\nfrom PIL import Image,ImageDraw\nfs=json.loads(sys.argv[1]);cols=${cols};w=1600//cols;ims=[Image.open(f).convert('RGB') for f in fs]\nh=int(ims[0].height*w/ims[0].width);rows=(len(ims)+cols-1)//cols\nS=Image.new('RGB',(w*cols,h*rows+26),(20,22,30));d=ImageDraw.Draw(S);d.text((8,6),${JSON.stringify(label)},fill=(255,255,255))\nfor i,im in enumerate(ims):\n  S.paste(im.resize((w,h)),((i%cols)*w,26+(i//cols)*h));d.text(((i%cols)*w+4,28+(i//cols)*h),'%.1f'%(i*${dt || 0.1}),fill=(255,255,80))\nS.save(sys.argv[2],quality=82)`;
  cp.execFileSync('python3', ['-c', py, JSON.stringify(files), out]); files.forEach((f) => fs.unlinkSync(f)); };
const B = 'stage=1&tsuji=1&autostart&bot=human&seed=7&q=high&es=42';
(async () => { const b = await launch(), log = {};
  const tick = (p, n, draw) => p.evaluate(([n, draw]) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, draw && i === n - 1); }, [n, draw]);
  const st = (p) => p.evaluate(() => { const R = window.RIDE, S = R.combat.sim(), L = window.__slice; return { ei: S ? S.ei : -1, mode: S && S.mode, phase: R.state.phase, ui: R.end.ui ? R.end.ui.kind : '', tsuji: R.end.run.tsuji, types: R.end.run.types, boons: R.end.run.boons, calls: (L.info || {}).calls | 0, tris: (L.info || {}).tris | 0 }; });
  const grab = async (p, key, n, between) => { const fl = []; for (let i = 0; i < n; i++) { if (between) await between(i); const f = path.join(OUT, `_${key}_${String(i).padStart(3, '0')}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 78 }); fl.push(f); } return fl; };
  if (ONLY.includes('types')) { const TY = ['wind', 'beat', 'mob', 'yomi'], NM = {};
    for (let i = 0; i < 4; i++) { const { p, errs } = await open(b, 390, 844, 1, `${B}&god=1&tsujitypes=${TY.join(',')}`);
      await p.evaluate((st) => { const C = window.RIDE.combat, j = C.FIGHTS.findIndex((f) => f.set === st); C.gotoDuel(Math.max(0, j)); }, (i + 1) * 5 + 1);   /* 区切り i+1 の 2 組目（組で数える） */
      await tick(p, 150, true); const fl = await grab(p, 'ty' + i, 30, () => tick(p, 6, true)); const s = await st(p); log['type_' + TY[i]] = { s, errs: errs.slice(0, 5) };
      sheet(fl, path.join(OUT, `tsuji_type${i + 1}_${TY[i]}.jpg`), 10, `type ${i + 1} ${TY[i]} (on: ${s.types.join('+')}) fight ${s.ei + 1}, 0.1s`); await p.close(); } }
  if (ONLY.includes('boons')) { const { p, errs } = await open(b, 390, 844, 1, 'stage=1&tsuji=1&es=42&q=low');
    await p.evaluate(() => { const c = document.querySelector('canvas'); for (const e of document.body.querySelectorAll('*')) if (e !== c && !e.contains(c)) e.style.visibility = 'hidden'; window.RIDE.end.showAll().style.visibility = 'visible'; });
    await p.waitForTimeout(500); const fl = await grab(p, 'bn', 16, () => p.waitForTimeout(100)); sheet(fl, path.join(OUT, 'tsuji_boons8.jpg'), 8, 'boons x8 card motion, ~0.1s real'); log.boons = { errs: errs.slice(0, 5) }; await p.close(); }
  if (ONLY.includes('tsuji')) { const { p, errs } = await open(b, 390, 844, 1, `${B}&god=1&tsujitypes=yomi,beat&duel=5`);
    let s; for (let t = 0; t < 1200; t++) { await tick(p, 30, t % 4 === 0); s = await st(p); if (s.ui === 'tsuji') break; }
    await p.waitForTimeout(700); const fl = await grab(p, 'tj', 12, () => p.waitForTimeout(100)); log.tsuji = { s, cards: await p.evaluate(() => window.RIDE.end.ui.cards) };
    await p.evaluate(() => window.RIDE.end.ui.pick(0)); const fl2 = await grab(p, 'tj2', 18, async () => { await p.waitForTimeout(60); await tick(p, 6, true); }); log.tsuji.after = await st(p); log.tsuji.errs = errs.slice(0, 5);
    sheet(fl.concat(fl2), path.join(OUT, 'tsuji_tsuji.jpg'), 10, 'tsuji 1: flag+cards -> pick -> resume (0.1s)'); await p.close(); }
  if (ONLY.includes('lose')) { const { p, errs } = await open(b, 390, 844, 1, `${B}&tsujitypes=wind,beat&duel=11&eb=ichi`, { init: "try{localStorage.setItem('kazekiri.tsuji.v1', JSON.stringify({v:1,best:5,tries:3,seen:{wind:1},combos:{}}))}catch(e){}" });
    let s; for (let t = 0; t < 1500; t++) { await tick(p, 30, true); s = await st(p); if (s.ui === 'tsuji') { await p.waitForTimeout(1500); await p.evaluate(() => window.RIDE.end.ui && window.RIDE.end.ui.pick(2)); } if (s.mode === 'defeat' || s.phase === 'over') break; }
    const fl = await grab(p, 'ls', 40, async () => { await tick(p, 6, true); await p.waitForTimeout(100); }); log.lose = { s, errs: errs.slice(0, 5), lose: await p.evaluate(() => !!window.RIDE.end.loseEl) };
    sheet(fl, path.join(OUT, 'tsuji_lose.jpg'), 10, 'lose (vow ichi) -> overlay: tsuji left + 2s rewind (0.1s)'); await p.close(); }
  fs.writeFileSync(path.join(OUT, 'tsuji_shots.json'), JSON.stringify(log, null, 1)); console.log(JSON.stringify(log, null, 1).slice(0, 3000)); await b.close(); })();
