// 命 ＋1 の起き上がりの止め絵（RV、docs/153）。刀ごとに 4 枚：暗転・触れる合図・起きる瞬間・走りへ戻る を撮り、横に並べて 1 枚にする（1600px 以下）。
//   node tools/rv_shots.js [刀=kunikuzushi,yata,yasakani,murakumo] [stage=1] [duel=2]   → docs/shots/rv/rvk1_{刀}.jpg（1 枚ずつの png は RVTMP）
//   SEQ=1：暗転から走りへ戻るまでを 0.1 秒ごとに撮って並べる（連続のコマ）→ docs/shots/rv/seq_rvk{案}_{刀}.jpg
const { open, launch } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const swords = (process.argv[2] || 'kunikuzushi,yata,yasakani,murakumo').split(','), stage = process.argv[3] || '1', duel = process.argv[4] || '2', k = '1';
const OUT = path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'rv'), TMP = process.env.RVTMP || path.join(require('os').tmpdir(), 'rvshots'); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
const tick = (p, n, draw = true) => p.evaluate(([n, draw]) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, draw && i === n - 1); }, [n, draw]);
const init = `(() => { if (window.name === 'kz-rvs') return; window.name = 'kz-rvs'; try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} })()`;
(async () => { const b = await launch();
  for (const sword of swords) {
    const { p, errs } = await open(b, 390, 844, 1, `stage=${stage}&duel=${duel}&autostart&bot=runner&seed=5&noteach&sword=${sword}&cont=0` + (process.env.RVQ || ''), { init });
    await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 1; });
    // 5 秒は普通に戦い（画を落ち着かせる）、そこから傷を大きくして倒れを待つ。倒れたら bot を止める（待ちの間に bot のはじきで起きないように）
    await tick(p, 120); await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; });
    let got = false; for (let i = 0; i < 60 * 90 && !got; i += 2) { await tick(p, 2, false); got = await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.rv) { window.RIDE.combat.bot(false); return true; } return false; }); }
    if (!got) { console.log('k' + k, '倒れに届かない', errs.slice(0, 3)); await p.context().close(); continue; }
    const shots = [], shot = async (name) => { const f = path.join(TMP, `rvk${k}_${sword}_${name}.png`); await p.screenshot({ path: f }); shots.push(f); if (process.env.RVLOG) console.log(name, JSON.stringify(await p.evaluate(() => { const S = window.RIDE.combat.sim(), L = window.__slice; return { rt: +S.rt.toFixed(2), ei: S.ei, px: +S.p.x.toFixed(2), road: +(S.roadS || 0).toFixed(1), cam: L.camera.position.toArray().map((v) => +v.toFixed(1)) }; }))); };
    const rt = () => p.evaluate(() => { const S = window.RIDE.combat.sim(); return S ? S.rt : 0; });
    const until = async (sec) => { const t0 = await rt(); let t = t0; while (t - t0 < sec) { await tick(p, 2, false); t = await rt(); } await tick(p, 1); };
    if (process.env.SEQ === '1') {
      for (let i = 0; i < 10; i++) { await until(0.2); await shot('s' + String(shots.length).padStart(2, '0')); }   // 倒れ → 待ち（2 秒）
      await p.evaluate(() => window.RIDE.combat.rvTouch());
      for (let i = 0; i < 14; i++) { await until(0.1); await shot('s' + String(shots.length).padStart(2, '0')); }   // 触れてから 1.4 秒
      for (let i = 0; i < 4; i++) { await until(0.25); await shot('s' + String(shots.length).padStart(2, '0')); }
      const out = path.join(OUT, `seq_rvk${k}_${sword}.jpg`);
      execFileSync('python3', [path.join(__dirname, 'sheet.py'), out.replace(/\.jpg$/, '.png'), ...shots], { env: Object.assign({}, process.env, { H: '420', COLS: '7' }) });
      execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${out.replace(/\.jpg$/, '.png')}').convert('RGB'); s=min(1,1600/im.width); im=im.resize((round(im.width*s),round(im.height*s))); im.save('${out}', quality=86)`]); fs.unlinkSync(out.replace(/\.jpg$/, '.png'));
      console.log('k' + k, out, errs.length ? errs.slice(0, 3) : 'errs 0'); await p.context().close(); continue; }
    await until(1.0); await shot('1dark');
    await until(1.25); await shot('2cue');   // 倒れから 2.25 秒：合図の拍の頭
    await p.evaluate(() => window.RIDE.combat.rvTouch());
    await until(0.2); await shot('3rise');   // 斬れた直後（触れて 0.18 秒で斬れる）
    let up = false; for (let i = 0; i < 200 && !up; i++) { await tick(p, 2, false); up = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && !S.rv; }); }
    await until(0.35); await shot('4run');
    const out = path.join(OUT, `rvk${k}_${sword}.jpg`), png = out.replace(/\.jpg$/, '.png');
    execFileSync('python3', [path.join(__dirname, 'sheet.py'), png, ...shots], { env: Object.assign({}, process.env, { H: '844' }) });
    execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${png}').convert('RGB'); s=min(1,1600/im.width); im=im.resize((round(im.width*s),round(im.height*s))); im.save('${out}', quality=86)`]); fs.unlinkSync(png);
    console.log('k' + k, out, errs.length ? errs.slice(0, 3) : 'errs 0');
    await p.context().close(); }
  await b.close(); })();
