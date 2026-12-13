// 遊ぶ順と「ステージ ◯」の番号（docs/154 §24）：?ready を付けない普通の入り方で、保存の段ごとに
//   ホームの「ステージ ◯ 名」・章の札の「ステージ◯ 名」・一時停止の「ステージ ◯ 名」・ステージの一覧の並びを読む。
//   PLAY=1 で、保存なしから S1 を遊んで（無敵の bot）クリア →「次のステージ」→ 札を読む → 遊ぶ → … を CHAIN 回（既定 2：S1→S6→S2）。
//   KZ_SHELL=0|1 node tools/qa_order.js → shots/qa/order/*.png・order.json
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '..', 'shots/qa/order'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.KZ_SHELL === '1' ? 'shell' : 'plain';
const SAVES = [['none', null], ['c1', [1]], ['c16', [1, 6]], ['c162', [1, 6, 2]], ['c1623', [1, 6, 2, 3]], ['c16234', [1, 6, 2, 3, 4]], ['c12345', [1, 2, 3, 4, 5]]];
(async () => { const b = await Q.launch(), out = { saves: [], chain: [] };
  const txt = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel).catch(() => null);
  const shellWait = async (p) => { if (!p.shellPage) return; for (let i = 0; i < 160; i++) { if (!(await p.shellPage.evaluate(() => !!(window.KZShell && window.KZShell.busy)).catch(() => false))) break; await Q.wait(p, 250); } await Q.wait(p, 800); };
  const cardTitle = async (p) => { for (let i = 0; i < 60; i++) { const t = await txt(p, '.ttl'); if (t) return t; await Q.wait(p, 250); } return null; };
  const pauseLabel = async (r, p) => { await Q.tapSel(r, '[aria-label="一時停止"]', null, { must: false }); await Q.wait(p, 900); const t = await p.evaluate(() => { const L = document.querySelector('.kz-pause'); if (!L) return null; const m = L.innerText.match(/ステージ\s*\S+\s*\S+/); return m ? m[0] : L.innerText.slice(0, 60); }); await Q.tapSel(r, '.kz-pause button', ['再開する', '再開'], { must: false }); await Q.wait(p, 600); return t; };
  if (process.env.PLAY !== '1') for (const [tag, cl] of SAVES) {
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(cl ? Q.PROG({ cleared: Object.fromEntries(cl.map((k) => [k, 1])), st: {} }) : null, cl ? Q.META() : null) }); const p = r.p; await Q.wait(p, 2500); await shellWait(p);
    const o = { tag, cleared: cl, kind: (await Q.uiProbe(p)).kind, order: await p.evaluate(() => window.RIDE.stages.order ? window.RIDE.stages.order() : null) };
    o.home = await p.evaluate(() => { const H = document.querySelector('.kz-home'); if (!H) return null; const m = H.innerText.match(/ステージ\s*\S+\s*\S+/); return m ? m[0] : null; }); o.primary = await txt(p, '.kz-home .primary');
    await Q.shot(p, OUT, `${TAG}_${tag}_home`);
    if (o.kind === 'home') { await Q.tapSel(r, '.kz-home .ent', 'ステージ', { must: false }); await Q.wait(p, 1500); o.list = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300)); await Q.shot(p, OUT, `${TAG}_${tag}_list`); await Q.tapSel(r, 'button', '戻る', { must: false }); await Q.wait(p, 1200);
      await Q.tapSel(r, '.kz-home .primary', null, { must: false }); await Q.wait(p, 2500); await shellWait(p); }
    o.card = await cardTitle(p); o.stage = await p.evaluate(() => window.RIDE.stages && window.RIDE.stages.n).catch(() => null); await Q.shot(p, OUT, `${TAG}_${tag}_card`);
    await Q.tap(r, 195, 620); await Q.wait(p, 2500); await Q.tick(p, 120, true); o.pause = await pauseLabel(r, p); o.errs = r.errs.slice(0, 3);
    out.saves.push(o); console.log('save', JSON.stringify(o).slice(0, 700)); await p.context().close(); }
  else { const r = await Q.openQA(b, 'q=low&seed=7', { init: '' }); const p = r.p; await Q.wait(p, 3000); await shellWait(p);
    for (let c = 0; c <= +(process.env.CHAIN || 2); c++) { const o = { kind: (await Q.uiProbe(p)).kind, card: await cardTitle(p), stage: await p.evaluate(() => window.RIDE.stages && window.RIDE.stages.n).catch(() => null) }; await Q.shot(p, OUT, `${TAG}_chain${c}_card`);
      if (c === +(process.env.CHAIN || 2)) { out.chain.push(o); console.log('chain', JSON.stringify(o)); break; }
      await Q.tap(r, 195, 620); for (let i = 0; i < 40; i++) { await Q.wait(p, 500); if (await p.evaluate(() => !!(window.RIDE.combat.sim && window.RIDE.combat.sim())).catch(() => false)) break; }
      await Q.tick(p, 120, true); o.pause = await pauseLabel(r, p);
      await p.evaluate(() => { window.RIDE.combat.bot(true, 'human'); }); let g = 0, done = false;
      for (; g < 900 && !done; g++) { await Q.tick(p, 60, false); await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; }); done = await p.evaluate(() => window.__slice.R.state.phase === 'clear'); }
      o.clearSec = done ? g : null; await Q.wait(p, 4000); o.btns = await p.evaluate(() => [...document.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.textContent.trim().slice(0, 10))); await Q.shot(p, OUT, `${TAG}_chain${c}_clear`);
      out.chain.push(o); console.log('chain', JSON.stringify(o).slice(0, 600)); if (!o.btns.some((x) => /次のステージ/.test(x))) break;
      await Q.tapSel(r, 'button', '次のステージ'); await Q.wait(p, 3500); await shellWait(p); }
    out.save = await Q.saveSnap(p).then((x) => x.prog && x.prog.cleared).catch(() => null); out.errs = r.errs.slice(0, 5); await p.context().close(); }
  console.log('end', JSON.stringify({ save: out.save, errs: out.errs }));
  fs.writeFileSync(path.join(OUT, `order_${TAG}${process.env.PLAY === '1' ? '_play' : ''}.json`), JSON.stringify(out, null, 1)); await b.close(); })();
