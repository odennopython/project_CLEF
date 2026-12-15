// 命 ＋2 と負けの画面の画（RV、docs/183）：node tools/rv_life_shots.js [strip|lose|card]…（無ければ全部）
//   strip：神器刀（八咫）で 2 回起き上がる所。起き上がりの出来事（'revive'）から 0.1 秒ごとに 2.0 秒ずつ（頭上の菱形が 2 → 1 → 0）
//   lose：巻き戻しの無い負けの画面（0.5 秒ごとに 0〜3 秒、既定＝巻き戻し切）。card：刀の一覧の札と詳細（国宝刀 ＋1・神器刀 ＋2）と主人公の画面
//   出力は docs/shots/rv/life2_*.jpg（1600px 以下）
const Q = require('./qa_lib'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const OUT = path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'rv'), TMP = path.join(require('os').tmpdir(), 'rvlife2'); fs.mkdirSync(TMP, { recursive: true });
const want = process.argv.slice(2).length ? process.argv.slice(2) : ['strip', 'lose', 'card'];
const sheet = (name, fr, H, COLS) => { const o = path.join(OUT, `${name}.jpg`), png = o.replace(/\.jpg$/, '.png'); execFileSync('python3', [path.join(__dirname, 'sheet.py'), png, ...fr], { env: Object.assign({}, process.env, { H: String(H), COLS: String(COLS) }) });
  execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${png}').convert('RGB'); s=min(1,1600/im.width,1600/im.height); im.resize((round(im.width*s),round(im.height*s))).save('${o}', quality=84)`]); fs.unlinkSync(png); for (const f of fr) fs.unlinkSync(f); return o; };
const init = Q.seed(Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1 } }), Q.META());
(async () => { const b = await Q.launch(), res = {};
  if (want.includes('strip')) { const r = await Q.openQA(b, 'stage=1&duel=2&autostart&bot=masher&seed=3&q=low&noteach&sword=yata&cont=1', { init }); const p = r.p, page = p.shellPage || p; await Q.wait(p, 800);
    await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; window.__rv = []; window.RIDE.bus.on('k', (e) => { if (e && e.type === 'revive') window.__rv.push(window.RIDE.time.real); }); });
    const fr = [], marks = []; let seen = 0;
    for (let i = 0; i < 9000 && seen < 2; i++) { const n = await p.evaluate(() => window.__rv.length); if (n > seen) { seen = n; const t0 = await p.evaluate(() => window.RIDE.time.real);
        for (let k = 0; k < 20; k++) { await Q.tick(p, 1, true); const f = path.join(TMP, `strip_${seen}_${String(k).padStart(2, '0')}.png`); await page.screenshot({ path: f }); fr.push(f); marks.push(await p.evaluate(() => window.RIDE.combat.lifeLeft()));
          if (k === 9) await p.evaluate(() => window.RIDE.combat.rvTouch());   // 1 秒待って触れる（起き上がる）
          for (let j = 0; j < 30; j++) { const t = await p.evaluate(() => window.RIDE.time.real); if (t - t0 >= (k + 1) * 0.1) break; await Q.tick(p, 1, false); } } }
      await Q.tick(p, 1, i % 6 === 5); }
    res.strip = { revives: seen, left: marks.join(''), out: fr.length ? sheet('life2_revive_strip', fr, 250, 10) : null, errs: r.errs.length }; await page.close(); }
  if (want.includes('lose')) { const r = await Q.openQA(b, 'stage=1&duel=2&autostart&bot=masher&seed=3&q=low&noteach&life=0', { init }); const p = r.p, page = p.shellPage || p; await Q.wait(p, 800);
    await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; window.__d = null; window.RIDE.bus.on('k', (e) => { if (e && e.type === 'defeat') window.__d = window.RIDE.time.real; }); });
    for (let i = 0; i < 9000; i++) { if (await p.evaluate(() => window.__d != null)) break; await Q.tick(p, 1, false); }
    const fr = []; for (let k = 0; k <= 6; k++) { for (let j = 0; j < 60; j++) { if (await p.evaluate((x) => window.RIDE.time.real - window.__d >= x, k * 0.5)) break; await Q.tick(p, 1, false); } await Q.tick(p, 1, true); const f = path.join(TMP, `lose_${k}.png`); await page.screenshot({ path: f }); fr.push(f); }
    const st = await p.evaluate(() => ({ rew: !!(window.RIDE.rewind && window.RIDE.rewind.on), rp: !!document.querySelector('.kz-lose .rp'), rp2: !!document.querySelector('.kz-lose .rec.rp2'), shots: window.RIDE.rewind && window.RIDE.rewind.stat ? window.RIDE.rewind.stat().shots || 0 : 0, btn: (() => { const b = document.querySelector('.kz-lose .acts'); return !!(b && getComputedStyle(b).pointerEvents === 'auto'); })() }));
    res.lose = Object.assign(st, { out: sheet('life2_lose_norew', fr, 600, 7), errs: r.errs.length }); await page.close(); }
  if (want.includes('card')) { const r = await Q.openQA(b, 'q=low&seed=7', { init }); const p = r.p, page = p.shellPage || p; await Q.wait(p, 1500);
    await p.evaluate(() => { const S = window.RIDE.swords; for (const id of ['kunikuzushi', 'yata']) if (!S.has(id)) S.add(id); S.equip('yata'); S.save(); });
    const fr = [], shot = async (n) => { for (let i = 0; i < 12; i++) { await Q.tick(p, 6, true); await page.waitForTimeout(80); } const f = path.join(TMP, `card_${n}.png`); await page.screenshot({ path: f }); fr.push(f); };
    const clear = () => p.evaluate(() => { document.querySelectorAll('#ui > .kz-sheet, .kz-show').forEach((e) => (e._back ? e._back() : e.remove())); });
    await p.evaluate(() => window.RIDE.forge.openDetail('yata')); await shot('detail_yata'); await clear();
    await p.evaluate(() => window.RIDE.forge.openDetail('kunikuzushi')); await shot('detail_kuni'); await clear();
    await p.evaluate(() => window.RIDE.forge.openSwords()); await shot('list');
    const txt = await p.evaluate(() => [...document.querySelectorAll('.lf')].map((e) => e.textContent.trim()).slice(0, 6));
    res.card = { lf: txt, out: sheet('life2_card', fr, 800, 3), errs: r.errs.length }; await page.close(); }
  console.log(JSON.stringify(res)); await b.close(); })().catch((e) => { console.error(e); process.exit(1); });
