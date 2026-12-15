// 負けの後に画面に何かが残らないか（RV、docs/183）：node tools/rv_lose_after.js <cont|retry|home> [秒=5]
//   S1 の 2 戦目で負ける（命なし・傷 60 倍）→ 倒れた瞬間から 0.1 秒ごとに撮る → 2.0 秒で「復活する」（cont）／「もう一度」（retry）／「ホーム」（home）→ そのまま撮り続ける。
//   毎コマ、残りうる覆い（.kz-lose・画面の半分以上を覆う固定の層）を数えて記録する。帯は docs/shots/rv/lose_after_<道>.jpg（1600px 以下）
const Q = require('./qa_lib'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const [way = 'retry', SEC = '5'] = process.argv.slice(2), OUT = path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'rv'), TMP = path.join(require('os').tmpdir(), 'rvlafter_' + way); fs.mkdirSync(TMP, { recursive: true });
const covers = () => { const W = innerWidth, H = innerHeight, out = []; for (const e of document.querySelectorAll('body *')) { const cs = getComputedStyle(e); if ((cs.position !== 'fixed' && cs.position !== 'absolute') || cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = e.getBoundingClientRect(); if (r.width * r.height < W * H * 0.5) continue; let o = 1, n = e; while (n && n !== document.body) { o *= +getComputedStyle(n).opacity; n = n.parentElement; } if (o < 0.05) continue;
    const id = e.id ? '#' + e.id : '.' + String(e.className || e.tagName).split(' ').filter(Boolean).slice(0, 2).join('.'); if (/^#(game|ui)$/.test(id) || e.tagName === 'CANVAS' && e.parentElement && e.parentElement.id === 'game') continue; out.push(id + ':' + o.toFixed(2)); } return out; };
(async () => { const b = await Q.launch();
  const r = await Q.openQA(b, 'stage=1&duel=2&autostart&bot=masher&seed=3&q=low&noteach&life=0&cont=1', { init: Q.seed(Q.PROG({ cleared: { 1: 1 } }), Q.META()) }); const p = r.p, page = p.shellPage || p; await Q.wait(p, 800);
  await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; window.__d = null; window.RIDE.bus.on('k', (e) => { if (e && e.type === 'defeat') window.__d = window.RIDE.time.real; }); });
  for (let i = 0; i < 9000; i++) { if (await p.evaluate(() => window.__d != null)) break; await Q.tick(p, 1, i % 6 === 5); }
  const fr = [], tl = []; let acted = false, t = 0, navT0 = null;
  for (let k = 0; k * 0.1 <= +SEC; k++) {
    if (!acted && k * 0.1 >= 2.0) { acted = true;
      if (way === 'cont') tl.push({ act: await p.evaluate(() => window.RIDE.home.loseCont()) });
      else if (way === 'retry') tl.push({ act: await p.evaluate(() => { const L = document.querySelector('.kz-lose'); return !!(L && L._go && L._go()); }) });
      else { tl.push({ act: await p.evaluate(() => { const b = document.querySelector('.kz-lose .acts .home'); if (b) { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); b.click(); } return !!b; }) }); navT0 = Date.now(); } }
    let ok = true; try { await Q.tick(p, 1, true); } catch (e) { ok = false; }
    if (!ok || way === 'home' && acted) { for (let w = 0; w < 120; w++) { const rd = await p.evaluate(() => !!(window.__slice && window.__slice.ready)).catch(() => false); if (rd) break; await page.waitForTimeout(250); } try { await Q.tick(p, 6, true); } catch (e) { /* 読み直しの途中 */ } }
    const f = path.join(TMP, `${String(k).padStart(2, '0')}.png`); await page.screenshot({ path: f }).catch(() => {}); if (fs.existsSync(f)) fr.push(f);
    const s = await p.evaluate(covers).catch(() => ['(読み直し中)']), ph = await p.evaluate(() => (window.RIDE && window.RIDE.state ? window.RIDE.state.phase : '?') + (document.querySelector('.kz-home') ? '/home' : '')).catch(() => '?');
    tl.push(`${(k * 0.1).toFixed(1)} ${ph} ${s.join(',') || '-'}`);
    if (!(way === 'home' && acted)) for (let j = 0; j < 30; j++) { const tt = await p.evaluate(() => window.RIDE.time.real - window.__d).catch(() => 99); if (tt >= (k + 1) * 0.1) break; try { await Q.tick(p, 1, false); } catch (e) { break; } } }
  const o = path.join(OUT, `lose_after_${way}.jpg`), png = o.replace(/\.jpg$/, '.png'); execFileSync('python3', [path.join(__dirname, 'sheet.py'), png, ...fr], { env: Object.assign({}, process.env, { H: '250', COLS: '10' }) });
  execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${png}').convert('RGB'); s=min(1,1600/im.width,1600/im.height); im.resize((round(im.width*s),round(im.height*s))).save('${o}', quality=82)`]); fs.unlinkSync(png);
  console.log(JSON.stringify({ way, frames: fr.length, out: o, errs: r.errs.slice(0, 3) })); console.log(tl.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join('\n')); await b.close(); })().catch((e) => { console.error(e); process.exit(1); });
