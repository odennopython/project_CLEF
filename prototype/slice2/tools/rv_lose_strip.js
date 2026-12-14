// 負けの流れの帯（RV、docs/175）：倒れた瞬間（'defeat'）から、0.1 秒ごと（実時間 R.time.real）に撮って並べる。各コマで「もう一度」が押せるか（.kz-lose .acts の pointer-events）も記録する。
//   node tools/rv_lose_strip.js [stage=1] [duel=2] [秒=4.2] [出力の名=lose_now]   旗は RVQ（例 '&lose2=0'）
const Q = require('./qa_lib'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const [stg = '1', duel = '2', secS = '4.2', name = 'lose_now'] = process.argv.slice(2), SEC = +secS;
const OUT = path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'rv'), TMP = process.env.RVTMP || path.join(require('os').tmpdir(), 'rvlose'); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
(async () => { const b = await Q.launch();
  const r = await Q.openQA(b, `stage=${stg}&duel=${duel}&autostart&bot=human&seed=7&q=low&noteach&life=0` + (process.env.RVQ || ''), { init: Q.seed(Q.PROG({ cleared: { 1: 1 } }), Q.META()) }); const p = r.p; if (process.env.RVVP) { const [vw, vh] = process.env.RVVP.split('x').map(Number); await (p.shellPage || p).setViewportSize({ width: vw, height: vh }); }   // RVVP=375x667（低い画面で釦に重ならないか）
  await Q.wait(p, 1000);
  await p.evaluate(() => { window.__dft = null; window.RIDE.bus.on('k', (e) => { if (e && e.type === 'defeat' && window.__dft == null) window.__dft = window.RIDE.time.real; }); });
  for (let k = 0, n = +(process.env.RVKILL || 0); k < n * 40 && n > 0; k++) { const c = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S.fs ? 0 : 0; }); const ei = await p.evaluate(() => window.RIDE.combat.sim().ei); if (ei >= +(process.env.RVKILL) + (+process.env.RVKILL0 || 0)) break; await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.devKill && !/intro|arrive/.test(S.mode)) S.devKill(); }); await Q.tick(p, 30, false); }   // RVKILL＝先に倒す数（結果の欄に経験値・玉鋼が入る形を見る）
  await Q.tick(p, 90, false); await p.evaluate((d) => { window.RIDE.combat.bot(false); window.RIDE.combat.CFG.K.dmg = d; }, +(process.env.RVDMG || 2));   // 傷の倍（既定 2：何度か受けて倒れる＝倒れうる間の巻き戻しが写る）
  for (let i = 0; i < 3000; i++) { if (await p.evaluate(() => window.__dft != null)) break; await Q.tick(p, 1, i % 6 === 5); }   // 遊びの中はふだん毎コマ描く。巻き戻しの写しは描いた直後に撮るので、0.1 秒ごとに描く
  const rw = await p.evaluate(() => window.RIDE.rewind && window.RIDE.rewind.stat());
  const fr = [], tl = []; let btnAt = null;
  for (let k = 0; ; k++) { const t0 = await p.evaluate(() => window.RIDE.time.real - window.__dft); if (t0 > SEC) break;
    const f = path.join(TMP, `${name}_${String(k).padStart(2, '0')}.png`); await Q.tick(p, 1, true); await (p.shellPage || p).screenshot({ path: f }); fr.push(f);
    const s = await p.evaluate(() => { const b = document.querySelector('.kz-lose .acts'), ch = document.querySelector('.kz-lose .chi'), rp = document.querySelector('.kz-lose .rp'); return { t: +(window.RIDE.time.real - window.__dft).toFixed(2), btn: !!(b && getComputedStyle(b).pointerEvents === 'auto'), chi: ch ? +(+ch.style.opacity || 0).toFixed(2) : null, rp: !!rp, ov: !!(rp && b && rp.getBoundingClientRect().height > 0 && rp.getBoundingClientRect().bottom > b.getBoundingClientRect().top) }; });
    if (s.btn && btnAt == null) btnAt = s.t; tl.push(s);
    for (let j = 0; j < 30; j++) { const t = await p.evaluate(() => window.RIDE.time.real - window.__dft); if (t >= (k + 1) * 0.1) break; await Q.tick(p, 1, false); } }
  if (process.env.RVDUMP) console.log(JSON.stringify(await p.evaluate(() => { const q = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), Math.round(r.width)]; }; return { rec: q('.kz-lose .rec'), rp: q('.kz-lose .rp'), rv: q('.kz-lose .rv'), where: q('.kz-lose .where'), hero: q('.kz-lose .hero'), prog: q('.kz-lose .prog'), slot: q('.kz-lose .slot'), acts: q('.kz-lose .acts'), ih: innerHeight }; })));   // RVDUMP=1：記録の一枚の並び（上・下・幅）
  if (process.env.RVRING) { const rf = []; for (let k = 0; k < 20; k++) { const u = await p.evaluate(() => { const c = document.querySelector('.kz-lose .rp .rv'); return c ? c.toDataURL('image/png') : null; }); if (u) { const f = path.join(TMP, `${name}_rv${k}.png`); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); rf.push(f); } await new Promise((z) => setTimeout(z, 200)); }   // RVRING=1：巻き戻しの絵だけを 0.2 秒ごと（輪の形を見る）
    const ro = path.join(OUT, `${name}_ring.png`); if (rf.length) execFileSync('python3', [path.join(__dirname, 'sheet.py'), ro, ...rf], { env: Object.assign({}, process.env, { H: '260', COLS: '10' }) }); }
  const o = path.join(OUT, `${name}.jpg`), png = o.replace(/\.jpg$/, '.png');
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), png, ...fr], { env: Object.assign({}, process.env, { H: '250', COLS: '10' }) });
  execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${png}').convert('RGB'); s=min(1,1600/im.width); im.resize((round(im.width*s),round(im.height*s))).save('${o}', quality=82)`]); fs.unlinkSync(png);
  console.log(JSON.stringify({ stage: stg, duel, frames: fr.length, btnAt, rewind: rw && { on: rw.on, shots: rw.shots, n: rw.n, fallT: rw.fallT }, out: o, errs: r.errs.length ? r.errs.slice(0, 3) : 0 }));
  console.log(tl.map((s) => `${s.t}${s.btn ? ' btn' : ''}${s.chi ? ' 敗北' + s.chi : ''}${s.rp ? ' rp' : ''}${s.ov ? ' 重なり' : ''}`).join(' | '));
  await b.close(); })();
